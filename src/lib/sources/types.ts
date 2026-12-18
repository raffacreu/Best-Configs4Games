import type { FpsEstimate, RecommendMode, SettingRecommendation } from "../types";

/** One cited public/community knowledge unit used to drive settings. */
export type SourceCitation = {
  id: string;
  title: string;
  kind: "community" | "review" | "wiki" | "store" | "guide";
  url?: string;
  note: string;
};

export type ModeGuidance = {
  summaryHint: string;
  /** Named in-game settings with baseline values before hardware shaping. */
  settings: Array<{
    name: string;
    byTier: {
      entry: string;
      mid: string;
      high: string;
      ultra: string;
    };
    /** Why this knob matters, grounded in the cited sources. */
    why: string;
    /** Cost signal used by the light interpreter (CPU/GPU/VRAM). */
    cost: "low" | "medium" | "high" | "extreme";
  }>;
};

export type GameKnowledgePack = {
  gameId: string;
  name: string;
  steamAppId?: number;
  demanding: "low" | "medium" | "high" | "extreme";
  genre: string;
  engine: string;
  settingKeys: string[];
  /** Public sources that informed this pack (documented, not scraped live). */
  citations: SourceCitation[];
  modes: Record<RecommendMode, ModeGuidance>;
  /** Optional FPS band hints keyed by mode + tier. */
  fpsHints?: Partial<
    Record<RecommendMode, Partial<Record<"entry" | "mid" | "high" | "ultra", string>>>
  >;
};

export type ResolvedKnowledge = {
  pack: GameKnowledgePack;
  fromCache: boolean;
  fetchedAt: string;
};

export type InterpretedSettings = {
  settings: SettingRecommendation[];
  summary: string;
  expectedFpsBand: string;
  fpsEstimate: FpsEstimate;
  interpreter: "structured" | "remote-free" | "ollama-local";
  latencyMs?: number;
  ollamaMeta?: { model: string; numGpu: number; host: string };
};
