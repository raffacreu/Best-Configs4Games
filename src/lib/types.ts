export type PlatformHint = "linux" | "windows" | "unknown";

export type HardwareProfile = {
  source: "probe" | "demo";
  platform: PlatformHint;
  cpu: string;
  gpu: string;
  vramGb: number | null;
  ramGb: number;
  refreshHz: number;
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
};

export type RecommendationSource = {
  id: string;
  title: string;
  kind: "cache" | "community" | "review" | "wiki" | "store" | "ai";
  url?: string;
  note?: string;
};

export type RecommendationResult = {
  mode: RecommendMode;
  targetFps: number;
  expectedFpsBand: string;
  summary: string;
  settings: SettingRecommendation[];
  hardwareTier: "entry" | "mid" | "high" | "ultra";
  gameName: string;
  gameId: string;
  interpreter: "structured" | "remote-free";
  sources: RecommendationSource[];
  offline: boolean;
};
