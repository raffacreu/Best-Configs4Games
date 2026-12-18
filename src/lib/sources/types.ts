import type { FpsEstimate, RecommendMode, SettingRecommendation } from "../types";
import type { MenuCoverage, SettingCondition, TierValues } from "./menu-types";

export type { MenuCoverage, MenuSettingDef, SettingCondition, TierValues } from "./menu-types";

/** One cited public/community knowledge unit used to drive settings. */
export type SourceCitation = {
  id: string;
  title: string;
  kind: "community" | "review" | "wiki" | "store" | "guide";
  url?: string;
  note: string;
};

export type ModeSettingGuidance = {
  name: string;
  section?: string;
  validValues?: string[];
  byTier: TierValues;
  why: string;
  cost: "low" | "medium" | "high" | "extreme";
  costGroup?: string;
  requires?: SettingCondition;
  exclusiveWith?: string[];
  citationIds?: string[];
};

export type ModeGuidance = {
  summaryHint: string;
  settings: ModeSettingGuidance[];
};

export type GameKnowledgePack = {
  gameId: string;
  name: string;
  steamAppId?: number;
  demanding: "low" | "medium" | "high" | "extreme";
  genre: string;
  engine: string;
  settingKeys: string[];
  citations: SourceCitation[];
  modes: Record<RecommendMode, ModeGuidance>;
  /** Verified in-game menu coverage (Graphics tab etc.) — never overclaim. */
  menuCoverage?: MenuCoverage[];
  /**
   * Declared upscaler support from verified sources (names only — no version inventing).
   * Frame generation must be explicit; absence means do not recommend FG.
   */
  upscalerSupport?: {
    dlssSuperResolution?: boolean;
    fsr?: boolean;
    xess?: boolean;
    nis?: boolean;
    /** Only true when a cited source confirms FG for this title. */
    frameGeneration?: boolean;
    notes?: string;
  };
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
