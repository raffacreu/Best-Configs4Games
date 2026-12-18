import { hardwareTier } from "../hardware";
import type {
  HardwareProfile,
  RecommendMode,
  SettingRecommendation,
} from "../types";
import type { GameKnowledgePack, InterpretedSettings } from "../sources/types";

function clampTarget(fps: number): number {
  if (!Number.isFinite(fps) || fps < 30) return 60;
  if (fps > 360) return 360;
  return Math.round(fps);
}

/**
 * CPU-only structured interpreter: shapes cached public guidance by hardware
 * tier, mode, and target FPS. No local LLM / no VRAM required.
 */
export function interpretStructured(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
}): InterpretedSettings {
  const tier = hardwareTier(input.hardware);
  const guidance = input.pack.modes[input.mode];
  const vram = input.hardware.vramGb ?? 4;
  const lowVram = vram < 8;

  const settings: SettingRecommendation[] = guidance.settings.map((row) => {
    let value = row.byTier[tier];

    // Light hardware shaping without a neural net.
    if (lowVram && /texture|textura/i.test(row.name) && tier !== "entry") {
      value = row.byTier.mid;
    }
    if (
      input.mode === "maximo-sem-perder" &&
      input.targetFps >= 120 &&
      row.cost === "extreme" &&
      /ray tracing|path tracing/i.test(row.name) &&
      tier !== "ultra"
    ) {
      value = "Desligado";
    }
    if (
      input.mode === "desempenho" &&
      input.targetFps >= 144 &&
      row.cost === "high" &&
      /crowd|multid[aã]o|foliage|grass|particle|efeito/i.test(row.name)
    ) {
      value = tier === "ultra" ? row.byTier.mid : row.byTier.entry;
    }

    const vramNote =
      lowVram && /texture|textura|FSR|DLSS/i.test(row.name)
        ? " GPU <8 GB VRAM: priorizamos opções que não estouram memória."
        : "";

    return {
      name: row.name,
      value,
      rationale: `${row.why}${vramNote}`,
    };
  });

  const fpsHint =
    input.pack.fpsHints?.[input.mode]?.[tier] ??
    (input.mode === "maximo-grafico"
      ? "variável (beleza > FPS)"
      : `${Math.max(input.targetFps - 15, 30)}–${input.targetFps + 15} FPS`);

  const summary =
    input.mode === "desempenho"
      ? `${guidance.summaryHint} Alvo ~${input.targetFps} FPS no tier ${tier} (${input.hardware.gpu}).`
      : input.mode === "maximo-sem-perder"
        ? `${guidance.summaryHint} Segurar ~${input.targetFps} Hz com o melhor visual possível.`
        : `${guidance.summaryHint} FPS não é restrição neste modo.`;

  return {
    settings,
    summary,
    expectedFpsBand: fpsHint,
    interpreter: "structured",
  };
}

type RemoteJson = {
  summary?: string;
  expectedFpsBand?: string;
  settings?: SettingRecommendation[];
};

/**
 * Optional free remote API (Groq). Only used when GROQ_API_KEY is set.
 * Never required — structured path always works offline.
 */
export async function interpretWithOptionalRemote(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
}): Promise<InterpretedSettings> {
  const fallback = interpretStructured(input);
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return fallback;

  const tier = hardwareTier(input.hardware);
  const modeLabel =
    input.mode === "desempenho"
      ? "Desempenho"
      : input.mode === "maximo-sem-perder"
        ? "Máximo sem perder FPS"
        : "Máximo gráfico";

  const prompt = `Você é um interpretador leve de configs de PC. Responda APENAS JSON válido:
{"summary":"...","expectedFpsBand":"...","settings":[{"name":"...","value":"...","rationale":"..."}]}

Jogo: ${input.pack.name}
Modo: ${modeLabel}
FPS alvo: ${input.mode === "maximo-grafico" ? "ignorar" : input.targetFps}
Hardware: ${input.hardware.cpu} / ${input.hardware.gpu} / VRAM ${input.hardware.vramGb ?? "?"} GB / RAM ${input.hardware.ramGb} GB / ${input.hardware.refreshHz} Hz
Tier: ${tier}
Fontes (use como base, não invente knobs fora delas):
${input.pack.citations.map((c) => `- ${c.title}: ${c.note}`).join("\n")}
Baseline do cache:
${input.pack.modes[input.mode].settings.map((s) => `- ${s.name}: ${s.byTier[tier]} (${s.why})`).join("\n")}

Regras: português BR; nomes de settings reconhecíveis no jogo; sem LLM local; se VRAM < 8, evite texturas Ultra e RT pesado em desempenho.`;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        temperature: 0.2,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Retorne só JSON com summary, expectedFpsBand e settings[]. Sem markdown.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) return fallback;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as RemoteJson;
    if (!parsed.settings?.length) return fallback;

    return {
      summary: parsed.summary?.trim() || fallback.summary,
      expectedFpsBand: parsed.expectedFpsBand?.trim() || fallback.expectedFpsBand,
      settings: parsed.settings.map((s) => ({
        name: String(s.name),
        value: String(s.value),
        rationale: String(s.rationale ?? ""),
      })),
      interpreter: "remote-free",
    };
  } catch {
    return fallback;
  }
}

export function resolveTargetFps(input: {
  mode: RecommendMode;
  hardware: HardwareProfile;
  targetFps?: number;
}): number {
  if (input.mode === "maximo-grafico") return 0;
  if (input.mode === "maximo-sem-perder") {
    const fromRefresh =
      input.hardware.refreshHz >= 120
        ? 120
        : input.hardware.refreshHz >= 100
          ? 100
          : 60;
    return clampTarget(input.targetFps ?? fromRefresh);
  }
  return clampTarget(input.targetFps ?? 60);
}
