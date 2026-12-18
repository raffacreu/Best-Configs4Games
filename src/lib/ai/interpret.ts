import { applyMenuPostProcess } from "./apply-menu";
import { balanceTowardTarget, clarifyValue } from "./balance-hold";
import {
  estimateCenterFps,
  estimateFpsBand,
} from "./fps-estimate";
import {
  isOllamaEnabled,
  ollamaChatJson,
  ollamaConfigSummary,
  ollamaIsReachable,
} from "./ollama";
import { hardwareTier, preferredGraphicsApi } from "../hardware";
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

function buildPrompt(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  tier: ReturnType<typeof hardwareTier>;
}): { system: string; user: string } {
  const modeLabel =
    input.mode === "desempenho"
      ? "Desempenho"
      : input.mode === "maximo-sem-perder"
        ? "Máximo sem perder FPS"
        : "Máximo gráfico";

  const baseline = input.pack.modes[input.mode].settings.map((s) => ({
    name: s.name,
    value: s.byTier[input.tier],
    rationale: s.why,
  }));

  return {
    system:
      'Responda APENAS um objeto JSON com chaves "summary" (string curta em pt-BR) e "settings" (array). Cada setting: name, value, rationale. Use APENAS os name da baseline; values devem estar entre os válidos implícitos. Sem inventar opções. Sem reticências. Não invente Frame Generation nem versão de DLSS.',
    user: `Ajuste a baseline ao hardware. Mantenha TODOS os name do JSON; mude value só se VRAM/FPS exigir.

Jogo: ${input.pack.name}
Modo: ${modeLabel}
FPS alvo: ${input.mode === "maximo-grafico" ? "ignorar" : input.targetFps}
SO: ${input.hardware.distro ?? input.hardware.platform} | GPU: ${input.hardware.gpu} | Driver: ${input.hardware.driver ?? "?"} | VRAM: ${input.hardware.vramGb ?? "?"} GB
Display: ${input.hardware.resolution ?? "?"} @ ${input.hardware.refreshHz} Hz | Vulkan: ${input.hardware.vulkan ? "sim" : "não"} | tier: ${input.tier}
No Linux com Vulkan=sim, prefira Vulkan (não sugira DX12). Se GPU RTX e o jogo lista DLSS, prefira DLSS Super Resolution (sem versão 4.x nem Frame Gen). Senão FSR/NIS/No Upscale. Se VRAM < 8: baixe texturas High/Ultra. Não prometa FPS.

baseline_json=${JSON.stringify({ summary: input.pack.modes[input.mode].summaryHint, settings: baseline })}`,
  };
}

type RemoteJson = {
  summary?: string;
  settings?: SettingRecommendation[];
  expectedFpsBand?: string;
};

function llmQualityOk(
  settings: SettingRecommendation[],
  summary: string,
  minSettings: number,
): boolean {
  if (settings.length < Math.min(3, minSettings)) return false;
  if (!summary || /^(\.\.\.|…)$/.test(summary.trim())) return false;
  const bad = settings.filter(
    (s) =>
      !s.name?.trim() ||
      !s.value?.trim() ||
      /^(\.\.\.|…)$/.test(s.name.trim()) ||
      /^(\.\.\.|…)$/.test(s.value.trim()),
  );
  return bad.length === 0;
}

/** Map LLM values onto pack baseline names — blocks cross-game copy (e.g. PoE2 ARPG on RDR2). */
function alignSettingsToPack(
  llmSettings: SettingRecommendation[],
  fallback: InterpretedSettings,
): { settings: SettingRecommendation[]; matched: number } {
  const byName = new Map(
    llmSettings.map((s) => [s.name.trim().toLowerCase(), s] as const),
  );
  let matched = 0;
  const settings = fallback.settings.map((base) => {
    const hit = byName.get(base.name.trim().toLowerCase());
    if (
      hit &&
      hit.value?.trim() &&
      !/^(\.\.\.|…)$/.test(hit.value.trim())
    ) {
      matched += 1;
      return {
        name: base.name,
        value: hit.value.trim(),
        rationale: hit.rationale?.trim() || base.rationale,
      };
    }
    return base;
  });
  return { settings, matched };
}

function parseLlmSettings(
  raw: string,
  fallback: InterpretedSettings,
  interpreter: InterpretedSettings["interpreter"],
  latencyMs?: number,
  gameName?: string,
): InterpretedSettings | null {
  try {
    const parsed = JSON.parse(raw) as RemoteJson;
    if (!parsed.settings?.length) return null;
    const rawSettings = parsed.settings.map((s) => ({
      name: String(s.name),
      value: String(s.value),
      rationale: String(s.rationale ?? ""),
    }));
    if (!llmQualityOk(rawSettings, parsed.summary?.trim() || "x", fallback.settings.length)) {
      return null;
    }

    const { settings, matched } = alignSettingsToPack(rawSettings, fallback);
    // Require real overlap with this pack's knobs — otherwise treat as wrong-game hallucination.
    if (matched < Math.min(3, fallback.settings.length)) return null;

    let summary = parsed.summary?.trim() || fallback.summary;
    // Tiny models sometimes paste another title's blurb; keep pack summary if game name absent.
    if (gameName && !summary.toLowerCase().includes(gameName.toLowerCase().slice(0, 12))) {
      summary = fallback.summary;
    }

    return {
      settings,
      summary,
      expectedFpsBand: fallback.expectedFpsBand,
      fpsEstimate: fallback.fpsEstimate,
      interpreter,
      latencyMs,
    };
  } catch {
    return null;
  }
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

  const apiPref = preferredGraphicsApi(input.hardware);

  let settings: SettingRecommendation[] = guidance.settings.map((row) => {
    let value = clarifyValue(row.byTier[tier]);
    let why = row.why;

    if (
      apiPref &&
      /renderer|graphics api|api gr[aá]fica/i.test(row.name)
    ) {
      value = apiPref.value;
      why = apiPref.rationale;
    }

    if (lowVram && /texture|textura/i.test(row.name) && tier !== "entry") {
      value = clarifyValue(row.byTier.mid);
    }
    if (
      input.mode === "desempenho" &&
      input.targetFps >= 144 &&
      row.cost === "high" &&
      /crowd|multid[aã]o|foliage|grass|particle|efeito|lights|fur/i.test(row.name)
    ) {
      value = clarifyValue(
        tier === "ultra" ? row.byTier.mid : row.byTier.entry,
      );
    }

    const vramNote =
      lowVram && /texture|textura|FSR|DLSS/i.test(row.name)
        ? " GPU <8 GB VRAM: priorizamos opções que não estouram memória."
        : "";

    return {
      name: row.name,
      value,
      rationale: `${why}${vramNote}`,
      section: row.section,
    };
  });

  settings = applyMenuPostProcess({
    pack: input.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: input.targetFps,
    guidance: guidance.settings,
    settings,
  });

  let cutFirst: string[] = [];
  let cutsApplied: string[] = [];

  if (
    (input.mode === "maximo-sem-perder" || input.mode === "desempenho") &&
    input.targetFps > 0
  ) {
    const balanced = balanceTowardTarget({
      pack: input.pack,
      mode: input.mode,
      settings,
      targetFps: input.targetFps,
      estimateMax: (s) =>
        estimateCenterFps({
          pack: input.pack,
          hardware: input.hardware,
          mode: input.mode,
          targetFps: input.targetFps,
          settings: s,
        }),
    });
    settings = balanced.settings;
    cutFirst = balanced.cutFirst;
    cutsApplied = balanced.cutsApplied;
  }

  // Re-apply upscaler after balance so cuts don't replace DLSS with random FSR hedges
  settings = applyMenuPostProcess({
    pack: input.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: input.targetFps,
    guidance: guidance.settings,
    settings,
  });

  const fpsEstimate = estimateFpsBand({
    pack: input.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: input.targetFps,
    settings,
    cutFirst,
  });

  const ctxBits = [
    input.hardware.distro,
    input.hardware.resolution,
    `monitor ${input.hardware.refreshHz} Hz`,
  ]
    .filter(Boolean)
    .join(" · ");

  const holdNote = fpsEstimate.vsTargetLabel
    ? ` ${fpsEstimate.vsTargetLabel}.`
    : "";
  const cutNote =
    fpsEstimate.vsTarget === "below" || fpsEstimate.vsTarget === "uncertain"
      ? cutFirst.length
        ? ` Baixar primeiro: ${cutFirst.slice(0, 3).join(", ")}.`
        : cutsApplied.length
          ? ` Já reduzimos: ${cutsApplied.slice(0, 3).join(", ")}.`
          : ""
      : cutsApplied.length
        ? ` Ajustes para a meta: ${cutsApplied.slice(0, 3).join(", ")}.`
        : "";

  const summary =
    input.mode === "desempenho"
      ? `Equilíbrio para meta de ${input.targetFps} FPS · ${ctxBits || tier}.${holdNote}${cutNote}`
      : input.mode === "maximo-sem-perder"
        ? `Melhor visual plausível com meta de ${input.targetFps} FPS · ${ctxBits || input.hardware.gpu}.${holdNote}${cutNote}`
        : `Beleza no teto; FPS é consequência (sem garantia). ${ctxBits}`;

  return {
    settings,
    summary,
    expectedFpsBand: fpsEstimate.band,
    fpsEstimate,
    interpreter: "structured",
  };
}

async function tryOllamaInterpret(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  fallback: InterpretedSettings;
  numGpuOverride?: number;
}): Promise<InterpretedSettings | null> {
  if (!isOllamaEnabled()) return null;
  if (!(await ollamaIsReachable())) return null;

  const tier = hardwareTier(input.hardware);
  const prompt = buildPrompt({ ...input, tier });
  const result = await ollamaChatJson({
    system: prompt.system,
    user: prompt.user,
    numGpuOverride: input.numGpuOverride,
  });
  if (!result.ok) return null;

  const cfg = ollamaConfigSummary();
  const parsed = parseLlmSettings(
    result.content,
    input.fallback,
    "ollama-local",
    result.totalMs,
    input.pack.name,
  );
  if (!parsed) return null;

  const guidance = input.pack.modes[input.mode].settings;
  let settings = applyMenuPostProcess({
    pack: input.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: input.targetFps,
    guidance,
    settings: parsed.settings.map((s) => ({
      ...s,
      value: clarifyValue(s.value),
    })),
  });
  let cutFirst: string[] = [];

  if (
    (input.mode === "maximo-sem-perder" || input.mode === "desempenho") &&
    input.targetFps > 0
  ) {
    const balanced = balanceTowardTarget({
      pack: input.pack,
      mode: input.mode,
      settings,
      targetFps: input.targetFps,
      estimateMax: (s) =>
        estimateCenterFps({
          pack: input.pack,
          hardware: input.hardware,
          mode: input.mode,
          targetFps: input.targetFps,
          settings: s,
        }),
    });
    settings = balanced.settings;
    cutFirst = balanced.cutFirst;
  }

  settings = applyMenuPostProcess({
    pack: input.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: input.targetFps,
    guidance,
    settings,
  });

  const fpsEstimate = estimateFpsBand({
    pack: input.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: input.targetFps,
    settings,
    cutFirst,
  });

  // Tiny models sometimes crank every knob to Ultra and collapse the band —
  // prefer structured when the LLM estimate is unrealistically worse.
  if (fpsEstimate.max < input.fallback.fpsEstimate.max * 0.55) {
    return null;
  }

  return {
    ...parsed,
    settings,
    summary: parsed.summary,
    expectedFpsBand: fpsEstimate.band,
    fpsEstimate,
    latencyMs: result.totalMs,
    ollamaMeta: { model: result.model, numGpu: result.numGpu, host: cfg.host },
  };
}

async function tryGroqInterpret(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  fallback: InterpretedSettings;
}): Promise<InterpretedSettings | null> {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) return null;

  const tier = hardwareTier(input.hardware);
  const prompt = buildPrompt({ ...input, tier });

  try {
    const started = Date.now();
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
          { role: "system", content: prompt.system },
          { role: "user", content: prompt.user },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return null;
    const parsed = parseLlmSettings(
      raw,
      input.fallback,
      "remote-free",
      Date.now() - started,
      input.pack.name,
    );
    if (!parsed) return null;

    const guidance = input.pack.modes[input.mode].settings;
    let settings = applyMenuPostProcess({
      pack: input.pack,
      hardware: input.hardware,
      mode: input.mode,
      targetFps: input.targetFps,
      guidance,
      settings: parsed.settings.map((s) => ({
        ...s,
        value: clarifyValue(s.value),
      })),
    });
    let cutFirst: string[] = [];
    if (
      (input.mode === "maximo-sem-perder" || input.mode === "desempenho") &&
      input.targetFps > 0
    ) {
      const balanced = balanceTowardTarget({
        pack: input.pack,
        mode: input.mode,
        settings,
        targetFps: input.targetFps,
        estimateMax: (s) =>
          estimateCenterFps({
            pack: input.pack,
            hardware: input.hardware,
            mode: input.mode,
            targetFps: input.targetFps,
            settings: s,
          }),
      });
      settings = balanced.settings;
      cutFirst = balanced.cutFirst;
    }

    settings = applyMenuPostProcess({
      pack: input.pack,
      hardware: input.hardware,
      mode: input.mode,
      targetFps: input.targetFps,
      guidance,
      settings,
    });

    const fpsEstimate = estimateFpsBand({
      pack: input.pack,
      hardware: input.hardware,
      mode: input.mode,
      targetFps: input.targetFps,
      settings,
      cutFirst,
    });
    return {
      ...parsed,
      settings,
      expectedFpsBand: fpsEstimate.band,
      fpsEstimate,
    };
  } catch {
    return null;
  }
}

/**
 * Optional AI layer: Ollama (local, opt-in) → Groq (free remote) → structured.
 * Structured path always works offline; GPU LLM is never required.
 */
export async function interpretWithOptionalRemote(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  /** Bench helper: force Ollama num_gpu (0=CPU). */
  ollamaNumGpuOverride?: number;
}): Promise<InterpretedSettings> {
  const fallback = interpretStructured(input);

  const ollama = await tryOllamaInterpret({
    ...input,
    fallback,
    numGpuOverride: input.ollamaNumGpuOverride,
  });
  if (ollama) return ollama;

  const groq = await tryGroqInterpret({ ...input, fallback });
  if (groq) return groq;

  return fallback;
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
