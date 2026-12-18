export type PlatformHint = "linux" | "windows" | "unknown";

export type HardwareProfile = {
  source: "probe" | "demo";
  platform: PlatformHint;
  /** e.g. CachyOS — never a username/hostname */
  distro: string | null;
  cpu: string;
  gpu: string;
  /** e.g. NVIDIA 620.85.02 */
  driver: string | null;
  vramGb: number | null;
  ramGb: number;
  /** Current mode, e.g. 1920x1080 */
  resolution: string | null;
  refreshHz: number;
  /** True only when vulkaninfo (or equivalent) confirms an instance */
  vulkan: boolean;
  /** True when `mangohud` binary is on PATH (Linux probe). */
  mangoHud: boolean;
  notes: string[];
};

export type GameCatalogEntry = {
  id: string;
  name: string;
  steamAppId?: number;
  genre: string;
  engine: string;
  demanding: "low" | "medium" | "high" | "extreme";
  settingKeys: string[];
};

/** Result from type-to-search (catalog + optional Steam). */
export type GameSearchHit = {
  id: string;
  name: string;
  steamAppId?: number;
  genre?: string;
  engine?: string;
  demanding?: GameCatalogEntry["demanding"];
  source: "catalog" | "steam" | "favorite";
  settingKeys?: string[];
};

export type FavoriteGame = {
  id: string;
  name: string;
  steamAppId?: number;
  genre?: string;
  demanding?: GameCatalogEntry["demanding"];
  savedAt: string;
};

export type DetectedGame = GameCatalogEntry & {
  installed: boolean;
  installPath?: string;
  source: "steam" | "demo";
};

export type RecommendMode =
  | "desempenho"
  | "maximo-sem-perder"
  | "maximo-grafico";

export type SettingRecommendation = {
  name: string;
  value: string;
  rationale: string;
  /** In-game menu section when known from a verified pack. */
  section?: string;
  /** False when the row is hidden by a hardware/setting condition. */
  available?: boolean;
  /** Short note when a conditional alternative was chosen. */
  conditionNote?: string;
  /**
   * Present in the menu but currently inert given sibling settings
   * (e.g. Target Framerate with Dynamic Resolution + Culling Off).
   */
  inactive?: boolean;
  inactiveReason?: string;
};

export type RecommendationSource = {
  id: string;
  title: string;
  kind: "cache" | "community" | "review" | "wiki" | "store" | "ai";
  url?: string;
  note?: string;
};

/** vs meta de FPS (não vs Hz do monitor). */
export type TargetHoldStatus = "holds" | "below" | "uncertain";

/** Honest FPS band — estimate only, never a measurement. */
export type FpsEstimate = {
  /** Uncapped potential floor (ignores Foreground FPS Cap). */
  min: number;
  /** Uncapped potential ceiling (ignores Foreground FPS Cap). */
  max: number;
  /** Primary band = potencial sem limitador. */
  band: string;
  label: string;
  method: "heuristic-settings-v1";
  confidence: "low" | "medium";
  notes: string;
  targetFps: number | null;
  vsTarget: TargetHoldStatus | null;
  vsTargetLabel: string;
  /** Settings to lower first if still short of the FPS meta */
  cutFirst: string[];
  /**
   * Recommended Foreground FPS Cap (numeric), if any.
   * Cap clips the ceiling only — it does not raise the floor or erase uncertainty.
   */
  limiterFps: number | null;
  limiterLabel: string;
  /** Band after applying the recommended limiter (min unchanged, max ≤ cap). */
  withLimiterBand: string | null;
  /** One-line explanation of potencial vs com limitador. */
  bandNote: string;
};

export type RecommendationResult = {
  mode: RecommendMode;
  targetFps: number;
  expectedFpsBand: string;
  fpsEstimate: FpsEstimate;
  summary: string;
  settings: SettingRecommendation[];
  hardwareTier: "entry" | "mid" | "high" | "ultra";
  gameName: string;
  gameId: string;
  interpreter: "structured" | "remote-free" | "ollama-local";
  sources: RecommendationSource[];
  offline: boolean;
  latencyMs?: number;
  /** Steam launch / Proton advice for any searched title (pack or dynamic). */
  steamLaunch?: SteamLaunchAdvice;
};

/** How the title is expected to run on this OS (Steam Store platforms + host). */
export type SteamRunMode = "windows" | "proton" | "native" | "unknown";

export type SteamLaunchOptionKind =
  | "empty"
  | "proton-log"
  | "mangohud"
  | "game-argv";

/** Selectable / copyable Launch Options candidate (never auto-executed). */
export type SteamLaunchOption = {
  id: string;
  kind: SteamLaunchOptionKind;
  label: string;
  /** Exact string for Steam Launch Options ("" = leave empty). */
  value: string;
  summary: string;
  detail?: string;
  warning?: string;
  applicable: boolean;
  defaultSelected: boolean;
  sourceUrl: string;
  sourceTitle: string;
};

/** Steam → Launch Options / Compat advice (never invents unverified flags). */
export type SteamLaunchAdvice = {
  steamAppId: number | null;
  platform: PlatformHint;
  runMode: SteamRunMode;
  runModeLabel: string;
  runModeNote: string;
  protonTool: {
    label: string;
    recommendation: string;
    confidence: "none" | "low" | "medium";
  };
  /** Catalog of useful options by objective; default is empty. */
  options: SteamLaunchOption[];
  launchOptionsField: {
    value: string;
    emptyRecommended: boolean;
    explanation: string;
  };
  protondb: {
    steamAppId: number;
    tier: string | null;
    trendingTier: string | null;
    confidence: string | null;
    score: number | null;
    total: number | null;
    url: string;
    fromCache: boolean;
    fetchedAt: string;
    available: boolean;
    note: string;
  };
  sources: RecommendationSource[];
};
