import type { RecommendMode } from "../types";

/** Hardware / sibling-setting gates for conditional menu rows. */
export type SettingCondition = {
  nvidia?: boolean;
  /** RTX class (DLSS Super Resolution path). */
  rtx?: boolean;
  amd?: boolean;
  intel?: boolean;
  /** Prefer when Linux + Vulkan probe is true (Proton/native Vulkan path). */
  linuxVulkan?: boolean;
  whenSetting?: { name: string; valueMatches: RegExp | string };
  hideWhenSetting?: { name: string; valueMatches: RegExp | string };
};

export type TierValues = {
  entry: string;
  mid: string;
  high: string;
  ultra: string;
};

export type MenuSettingDef = {
  name: string;
  /** In-game menu section label (Display / Detail / Advanced…). */
  section: string;
  /** Verified discrete values from the cited menu guide — never invent extras. */
  validValues: string[];
  byTier: TierValues;
  why: string;
  cost: "low" | "medium" | "high" | "extreme";
  /**
   * Settings that share a costGroup only contribute once to the FPS heuristic
   * (e.g. Volumetrics Quality + Near/Far Volumetric).
   */
  costGroup?: string;
  requires?: SettingCondition;
  /** Sibling names that cannot be heavy together (e.g. MSAA vs DLSS). */
  exclusiveWith?: string[];
  citationIds?: string[];
};

export type MenuCoverage = {
  tab: string;
  /** ISO date when the menu list was verified against sources. */
  verifiedAsOf: string;
  sourceIds: string[];
  note: string;
  /** Honest gaps — do not imply full launcher coverage. */
  incomplete?: string;
};

export type ModeValueOverrides = Partial<
  Record<RecommendMode, Partial<Record<string, TierValues | string>>>
>;
