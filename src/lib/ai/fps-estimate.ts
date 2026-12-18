import { hardwareTier } from "../hardware";
import type {
  FpsEstimate,
  HardwareProfile,
  RecommendMode,
  SettingRecommendation,
  TargetHoldStatus,
} from "../types";
import type { GameKnowledgePack } from "../sources/types";

const COST_PENALTY = { low: 2, medium: 6, high: 12, extreme: 22 } as const;

const TIER_BASE: Record<
  ReturnType<typeof hardwareTier>,
  Record<GameKnowledgePack["demanding"], number>
> = {
  entry: { low: 140, medium: 100, high: 70, extreme: 48 },
  mid: { low: 180, medium: 140, high: 100, extreme: 72 },
  high: { low: 220, medium: 180, high: 140, extreme: 105 },
  ultra: { low: 280, medium: 220, high: 175, extreme: 135 },
};

function valueLooksHeavy(value: string): boolean {
  return /ultra|psycho|máximo|maximo|overdrive|ray.?trac|path.?trac|ligado|on|high|alto|8x/i.test(
    value,
  );
}

function valueLooksLight(value: string): boolean {
  return /desligado|off|baixo|low|performance|médio|medium|2x/i.test(value);
}

function upscalerBoost(settings: SettingRecommendation[]): number {
  const mode = settings.find((s) =>
    /^Upscale Mode$|^Upscaler$/i.test(s.name),
  );
  const quality = settings.find((s) =>
    /^Image Quality$|^DLSS \/ FSR Quality$/i.test(s.name),
  );
  const modeVal = mode?.value ?? "";
  const qVal = quality?.value ?? modeVal;
  if (/no upscale|off|desligado|native|nativo|taa$/i.test(modeVal) && !/DLSS|FSR|XeSS|NIS/i.test(modeVal)) {
    return /taa/i.test(modeVal) ? 2 : -2;
  }
  if (/DLSS|FSR|XeSS|NIS/i.test(modeVal) || /DLSS|FSR|XeSS|NIS/i.test(qVal)) {
    if (/ultra\s*performance/i.test(qVal)) return 30;
    if (/performance/i.test(qVal)) return 24;
    if (/balanced|equilibrado|67%/i.test(qVal)) return 16;
    if (/quality|qualidade|77%/i.test(qVal)) return 10;
    return 12;
  }
  return 0;
}

function rawCenter(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  settings: SettingRecommendation[];
}): number {
  const tier = hardwareTier(input.hardware);
  const guidance = input.pack.modes[input.mode];
  let center = TIER_BASE[tier][input.pack.demanding];

  if (input.mode === "desempenho") {
    center = Math.min(center + 8, (input.targetFps || 60) + 12);
  } else if (input.mode === "maximo-sem-perder") {
    // Do not inflate toward the target — estimate from settings only, then compare
    center = Math.min(center, (input.targetFps || 60) + 5);
  } else {
    center = Math.round(center * 0.55);
  }

  let penalty = 0;
  const seenGroups = new Set<string>();
  for (const row of guidance.settings) {
    const chosen = input.settings.find((s) => s.name === row.name);
    if (!chosen) continue;
    // One penalty per costGroup — Water Quality + Water Physics don't triple-count
    const groupKey = row.costGroup ?? `solo:${row.name}`;
    if (seenGroups.has(groupKey)) continue;
    const heavy = valueLooksHeavy(chosen.value);
    const light = valueLooksLight(chosen.value);
    if (!heavy && !light) continue;
    seenGroups.add(groupKey);
    if (heavy) penalty += COST_PENALTY[row.cost];
    else penalty -= Math.round(COST_PENALTY[row.cost] * 0.35);
  }

  // Upscaler boost once (costGroup upscaler already skipped duplicates above)
  center = center - penalty + upscalerBoost(input.settings);

  const vram = input.hardware.vramGb ?? 6;
  if (vram < 6) center -= 18;
  else if (vram < 8) center -= 10;
  else if (vram >= 16) center += 8;

  const res = input.hardware.resolution?.match(/(\d+)x(\d+)/i);
  if (res) {
    const pixels = Number(res[1]) * Number(res[2]);
    if (pixels <= 1920 * 1080) center += 10;
    else if (pixels <= 2560 * 1440) center -= 8;
    else center -= 22;
  }

  return Math.max(24, Math.round(center));
}

function bandSpread(input: {
  pack: GameKnowledgePack;
  mode: RecommendMode;
}): number {
  return input.pack.demanding === "extreme" || input.mode === "maximo-grafico"
    ? 16
    : 11;
}

export function estimateMaxFps(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  settings: SettingRecommendation[];
}): number {
  return rawCenter(input) + bandSpread(input);
}

/** Floor of the estimate band. */
export function estimateMinFps(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  settings: SettingRecommendation[];
}): number {
  return Math.max(20, rawCenter(input) - bandSpread(input));
}

/**
 * Center of the estimate — balance target for "plausible hold":
 * chase this toward the meta without requiring the floor to clear (too aggressive)
 * or only the max (leaves Ultra knobs while still below).
 */
export function estimateCenterFps(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  settings: SettingRecommendation[];
}): number {
  return rawCenter(input);
}

function readForegroundCap(
  settings: SettingRecommendation[],
): number | null {
  const row = settings.find((s) => /^Foreground FPS Cap$/i.test(s.name));
  if (!row) return null;
  if (/^off$/i.test(row.value.trim())) return null;
  const n = Number(row.value);
  return Number.isFinite(n) && n >= 30 ? Math.round(n) : null;
}

/**
 * Honest FPS band estimate from recommended settings + hardware.
 * Primary band = potencial sem Foreground FPS Cap.
 * withLimiterBand = mesma incerteza no piso, teto cortado pelo cap recomendado.
 * Never promises a hold; vsTarget compares potencial to meta de FPS (not Hz).
 */
export function estimateFpsBand(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  settings: SettingRecommendation[];
  cutFirst?: string[];
}): FpsEstimate {
  const tier = hardwareTier(input.hardware);
  const center = rawCenter(input);
  const spread =
    input.pack.demanding === "extreme" || input.mode === "maximo-grafico"
      ? 16
      : 11;
  let min = Math.max(20, center - spread);
  let max = center + spread;
  if (max < min + 8) max = min + 8;

  const limiterFps = readForegroundCap(input.settings);
  const limitedMax =
    limiterFps != null ? Math.min(max, limiterFps) : max;
  const limitedMin = min; // cap never raises the floor
  const withLimiterBand =
    limiterFps != null ? `${limitedMin}–${limitedMax} FPS` : null;

  const target =
    input.mode === "maximo-grafico" || !input.targetFps
      ? null
      : input.targetFps;

  // vsTarget uses potencial (uncapped) — cap does not mask uncertainty
  let vsTarget: TargetHoldStatus | null = null;
  let vsTargetLabel = "";
  if (target != null) {
    if (min >= target) {
      vsTarget = "holds";
      vsTargetLabel = `Potencial no piso ≥ meta de ${target} FPS (não é medição)`;
    } else if (max >= target && min < target) {
      vsTarget = "uncertain";
      vsTargetLabel = `Incerto frente à meta de ${target} FPS — o potencial cruza a meta`;
    } else {
      vsTarget = "below";
      vsTargetLabel = `Abaixo da meta de ${target} FPS (potencial máx. ${max})`;
    }
  }

  const confidence: FpsEstimate["confidence"] =
    input.pack.fpsHints?.[input.mode]?.[tier] != null ? "medium" : "low";

  const ctx = [
    input.hardware.resolution ?? null,
    `monitor ${input.hardware.refreshHz} Hz`,
    input.hardware.vulkan ? "Vulkan ok" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  let bandNote = `Potencial sem limitador: ${min}–${max} FPS.`;
  let limiterLabel = "";
  if (limiterFps != null) {
    limiterLabel = `Foreground FPS Cap ${limiterFps}`;
    bandNote = `Potencial sem limitador ${min}–${max} FPS; com ${limiterLabel} a saída fica ≤${limiterFps} (${limitedMin}–${limitedMax}) — o cap não sobe o piso nem remove a incerteza.`;
  }

  return {
    min,
    max,
    band: `${min}–${max} FPS`,
    label: "Potencial sem limitador (não medido)",
    method: "heuristic-settings-v1",
    confidence,
    notes: `Heurística (settings + ${ctx}). Meta é em FPS; Hz do monitor é só contexto de display — sem garantia. ${bandNote}`,
    targetFps: target,
    vsTarget,
    vsTargetLabel,
    cutFirst: input.cutFirst ?? [],
    limiterFps,
    limiterLabel,
    withLimiterBand,
    bandNote,
  };
}
