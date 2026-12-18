import {
  interpretStructured,
  interpretWithOptionalRemote,
  resolveTargetFps,
} from "./ai/interpret";
import { hardwareTier } from "./hardware";
import { resolveKnowledge } from "./sources/cache";
import { buildSteamLaunchAdvice } from "./steam/launch-advice";
import type {
  HardwareProfile,
  RecommendMode,
  RecommendationResult,
  RecommendationSource,
} from "./types";

/**
 * Hybrid recommendation:
 * 1) Resolve public knowledge pack (seeded cache + generic fallback)
 * 2) Light interpreter: optional Ollama → optional Groq → structured CPU
 * Never requires a GPU LLM.
 */
export async function recommendSettings(input: {
  gameId?: string;
  gameName?: string;
  steamAppId?: number;
  genre?: string;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps?: number;
  /** When false, skip Ollama/Groq even if configured. */
  allowRemoteAi?: boolean;
  ollamaNumGpuOverride?: number;
}): Promise<RecommendationResult> {
  if (!input.gameId && !input.gameName) {
    throw new Error("Informe gameId ou gameName");
  }

  const resolved = resolveKnowledge({
    gameId: input.gameId,
    gameName: input.gameName,
    steamAppId: input.steamAppId,
    genre: input.genre,
  });

  const targetFps = resolveTargetFps({
    mode: input.mode,
    hardware: input.hardware,
    targetFps: input.targetFps,
  });

  const interpreted =
    input.allowRemoteAi === false
      ? interpretStructured({
          pack: resolved.pack,
          hardware: input.hardware,
          mode: input.mode,
          targetFps: targetFps || 60,
        })
      : await interpretWithOptionalRemote({
          pack: resolved.pack,
          hardware: input.hardware,
          mode: input.mode,
          targetFps: targetFps || 60,
          ollamaNumGpuOverride: input.ollamaNumGpuOverride,
        });

  const sources: RecommendationSource[] = [
    ...resolved.pack.citations.map((c) => ({
      id: c.id,
      title: c.title,
      kind: c.kind === "guide" ? ("community" as const) : c.kind,
      url: c.url,
      note: c.note,
    })),
    {
      id: "cache-local",
      title: resolved.fromCache
        ? "Cache local de conhecimento público"
        : "Pack resolvido e gravado no cache",
      kind: "cache",
      note: `Atualizado em ${resolved.fetchedAt}`,
    },
    {
      id: "fps-estimate",
      title: interpreted.fpsEstimate.label,
      kind: "ai",
      note: `${interpreted.fpsEstimate.band} · ${interpreted.fpsEstimate.method} · confiança ${interpreted.fpsEstimate.confidence}. ${interpreted.fpsEstimate.notes}`,
    },
  ];

  if (interpreted.interpreter === "ollama-local") {
    sources.push({
      id: "ollama-local",
      title: `Ollama local (${interpreted.ollamaMeta?.model ?? "modelo"})`,
      kind: "ai",
      note: `Opcional · num_gpu=${interpreted.ollamaMeta?.numGpu ?? "?"} · ${interpreted.latencyMs ?? "?"}ms. Não é obrigatório; fallback estruturado se offline.`,
    });
  } else if (interpreted.interpreter === "remote-free") {
    sources.push({
      id: "groq-light",
      title: "Camada AI leve (Groq llama-3.1-8b-instant)",
      kind: "ai",
      note: "Opcional via GROQ_API_KEY — sem VRAM local.",
    });
  } else {
    sources.push({
      id: "structured-interpreter",
      title: "Interpretador estruturado (CPU)",
      kind: "ai",
      note: "Sem LLM; funciona offline e em GPUs <8 GB VRAM.",
    });
  }

  const steamAppId =
    input.steamAppId ?? resolved.pack.steamAppId ?? null;
  const steamLaunch = await buildSteamLaunchAdvice({
    gameName: resolved.pack.name,
    steamAppId,
    hardware: input.hardware,
  });
  sources.push(...steamLaunch.sources);

  return {
    mode: input.mode,
    targetFps,
    expectedFpsBand: interpreted.expectedFpsBand,
    fpsEstimate: interpreted.fpsEstimate,
    summary: interpreted.summary,
    settings: interpreted.settings,
    hardwareTier: hardwareTier(input.hardware),
    gameName: resolved.pack.name,
    gameId: resolved.pack.gameId,
    interpreter: interpreted.interpreter,
    sources,
    offline: interpreted.interpreter === "structured",
    latencyMs: interpreted.latencyMs,
    steamLaunch,
  };
}

/** Sync helper for unit tests (forces structured path; no ProtonDB network). */
export function recommendSettingsSync(input: {
  gameId: string;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps?: number;
  steamAppId?: number;
}): RecommendationResult {
  const resolved = resolveKnowledge({
    gameId: input.gameId,
    steamAppId: input.steamAppId,
  });
  const targetFps = resolveTargetFps({
    mode: input.mode,
    hardware: input.hardware,
    targetFps: input.targetFps,
  });
  const interpreted = interpretStructured({
    pack: resolved.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: targetFps || 60,
  });

  return {
    mode: input.mode,
    targetFps,
    expectedFpsBand: interpreted.expectedFpsBand,
    fpsEstimate: interpreted.fpsEstimate,
    summary: interpreted.summary,
    settings: interpreted.settings,
    hardwareTier: hardwareTier(input.hardware),
    gameName: resolved.pack.name,
    gameId: resolved.pack.gameId,
    interpreter: "structured",
    sources: resolved.pack.citations.map((c) => ({
      id: c.id,
      title: c.title,
      kind: c.kind === "guide" ? ("community" as const) : c.kind,
      url: c.url,
      note: c.note,
    })),
    offline: true,
  };
}
