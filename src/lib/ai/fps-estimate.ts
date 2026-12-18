import { hardwareTier } from "../hardware";
import type {
  FpsEstimate,
  HardwareProfile,
  RecommendMode,
  SettingRecommendation,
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
  return /ultra|psycho|máximo|maximo|overdrive|ray.?trac|path.?trac|ligado|on|high|alto|8x|qualidade\s*máx/i.test(
    value,
  );
}

function valueLooksLight(value: string): boolean {
  return /desligado|off|baixo|low|performance|médio|medium|2x/i.test(value);
}

function upscalerBoost(settings: SettingRecommendation[]): number {
  const up = settings.find((s) => /FSR|DLSS|upscaler|anti-?alias/i.test(s.name));
  if (!up) return 0;
  if (/performance/i.test(up.value)) return 28;
  if (/balanced|equilibrado/i.test(up.value)) return 18;
  if (/quality|qualidade/i.test(up.value)) return 10;
  if (/desligado|off|native|nativo/i.test(up.value)) return -4;
  return 6;
}

/**
 * Honest FPS band estimate from recommended settings + hardware.
 * Not a measurement — labeled for the UI.
 */
export function estimateFpsBand(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  settings: SettingRecommendation[];
}): FpsEstimate {
  const tier = hardwareTier(input.hardware);
  const guidance = input.pack.modes[input.mode];
  let center = TIER_BASE[tier][input.pack.demanding];

  // Mode intent
  if (input.mode === "desempenho") {
    center = Math.min(center + 12, (input.targetFps || 60) + 20);
  } else if (input.mode === "maximo-sem-perder") {
    center = Math.min(center, input.targetFps || input.hardware.refreshHz);
  } else {
    center = Math.round(center * 0.55);
  }

  // Penalty from setting costs that are still "heavy" in the recommendation
  let penalty = 0;
  for (const row of guidance.settings) {
    const chosen = input.settings.find((s) => s.name === row.name);
    if (!chosen) continue;
    if (valueLooksHeavy(chosen.value)) penalty += COST_PENALTY[row.cost];
    else if (valueLooksLight(chosen.value)) penalty -= Math.round(COST_PENALTY[row.cost] * 0.35);
  }

  center = center - penalty + upscalerBoost(input.settings);

  const vram = input.hardware.vramGb ?? 6;
  if (vram < 6) center -= 18;
  else if (vram < 8) center -= 10;
  else if (vram >= 16) center += 8;

  // Resolution from real probe (pixels matter more than marketing tier alone)
  const res = input.hardware.resolution?.match(/(\d+)x(\d+)/i);
  if (res) {
    const pixels = Number(res[1]) * Number(res[2]);
    if (pixels <= 1920 * 1080) center += 10;
    else if (pixels <= 2560 * 1440) center -= 8;
    else center -= 22;
  }

  if (input.hardware.refreshHz >= 144 && input.mode !== "maximo-grafico") {
    center = Math.min(center, input.hardware.refreshHz + 15);
  }

  center = Math.max(24, Math.round(center));

  // Band width reflects uncertainty (wider for extreme titles / max graphics)
  const spread =
    input.pack.demanding === "extreme" || input.mode === "maximo-grafico" ? 18 : 12;
  let min = Math.max(20, center - spread);
  let max = center + spread;

  if (input.mode === "desempenho" && input.targetFps > 0) {
    // Soft pull toward target — never a promise
    const pull = input.targetFps;
    min = Math.round((min + Math.max(pull - 25, 28)) / 2);
    max = Math.round((max + pull + 10) / 2);
  }
  if (input.mode === "maximo-sem-perder" && input.targetFps > 0) {
    // Cap narrative around refresh without promising a hold
    max = Math.min(max, input.targetFps + 10);
    min = Math.min(min, Math.max(20, input.targetFps - 18));
  }

  if (max < min + 8) max = min + 8;

  const confidence: FpsEstimate["confidence"] =
    input.pack.fpsHints?.[input.mode]?.[tier] != null ? "medium" : "low";

  const ctx = [
    input.hardware.resolution ?? null,
    `${input.hardware.refreshHz} Hz`,
    input.hardware.vulkan ? "Vulkan ok" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return {
    min,
    max,
    band: `${min}–${max} FPS`,
    label: "Estimativa (não medido)",
    method: "heuristic-settings-v1",
    confidence,
    notes: `Heurística (tier + settings + resolução/Hz${ctx ? `: ${ctx}` : ""}) — não é benchmark nem garantia de FPS.`,
  };
}
