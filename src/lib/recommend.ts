import {
  interpretStructured,
  interpretWithOptionalRemote,
  resolveTargetFps,
} from "./ai/interpret";
import { hardwareTier } from "./hardware";
import { resolveKnowledge } from "./sources/cache";
import type {
  HardwareProfile,
  RecommendMode,
  RecommendationResult,
  RecommendationSource,
} from "./types";

/**
 * Hybrid recommendation:
 * 1) Resolve public knowledge pack (seeded cache + generic fallback)
 * 2) Light interpreter (structured CPU path, optional free Groq if keyed)
 * Never requires a local GPU LLM.
 */
export async function recommendSettings(input: {
  gameId?: string;
  gameName?: string;
  steamAppId?: number;
  genre?: string;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps?: number;
  /** When false, skip remote free API even if GROQ_API_KEY is set. */
  allowRemoteAi?: boolean;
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
  ];

  if (interpreted.interpreter === "remote-free") {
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
      note: "Sem LLM local; funciona offline e em GPUs <8 GB VRAM.",
    });
  }

  return {
    mode: input.mode,
    targetFps,
    expectedFpsBand: interpreted.expectedFpsBand,
    summary: interpreted.summary,
    settings: interpreted.settings,
    hardwareTier: hardwareTier(input.hardware),
    gameName: resolved.pack.name,
    gameId: resolved.pack.gameId,
    interpreter: interpreted.interpreter,
    sources,
    offline: interpreted.interpreter === "structured",
  };
}

/** Sync helper for unit tests (forces structured path). */
export function recommendSettingsSync(input: {
  gameId: string;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps?: number;
}): RecommendationResult {
  const resolved = resolveKnowledge({ gameId: input.gameId });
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
