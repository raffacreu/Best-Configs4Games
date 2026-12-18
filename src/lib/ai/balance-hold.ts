import type { SettingRecommendation } from "../types";
import type { GameKnowledgePack, ModeGuidance } from "../sources/types";

const STEP_DOWN = [
  [/ultra|psycho|máximo|maximo|overdrive/i, "High"],
  [/^(alto|high)$/i, "Medium"],
  [/médio|medium|equilibrado|balanced/i, "Low"],
  [/baixo|low/i, "Low"],
  [/shadows\s*\+\s*global/i, "Shadows"],
  [/on\s*\+\s*boost/i, "On"],
  [/quality/i, "Balanced"],
  [/balanced/i, "Performance"],
] as const;

/** Pick a single unambiguous value (no "A / B" hedges). */
export function clarifyValue(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.includes("/")) return trimmed;
  // Prefer left token unless it's a known API pair we already resolved elsewhere
  const left = trimmed.split("/")[0]?.trim();
  return left || trimmed;
}

function stepDownValue(
  value: string,
  validValues?: string[],
): string | null {
  const clear = clarifyValue(value);
  if (validValues?.length) {
    const idx = validValues.findIndex(
      (v) => v.toLowerCase() === clear.toLowerCase(),
    );
    // Prefer stepping toward earlier (usually cheaper) entries when ordered Low→High
    if (idx > 0) return validValues[idx - 1];
    // Quality ladders often listed Performance→Quality — step toward Performance
    const qualityOrder = [
      "Ultra Performance",
      "Performance",
      "Balanced",
      "Quality",
    ];
    const qIdx = qualityOrder.findIndex(
      (q) => q.toLowerCase() === clear.toLowerCase(),
    );
    if (qIdx > 0 && validValues.includes(qualityOrder[qIdx - 1])) {
      return qualityOrder[qIdx - 1];
    }
    if (idx === 0) return null;
  }
  for (const [re, next] of STEP_DOWN) {
    if (re.test(clear) && next.toLowerCase() !== clear.toLowerCase()) {
      if (!validValues?.length || validValues.some((v) => v === next)) {
        return next;
      }
    }
  }
  if (/native|nativo|^off$|desligado|no upscale/i.test(clear)) return null;
  return null;
}

function costRank(cost: ModeGuidance["settings"][number]["cost"]): number {
  return { extreme: 4, high: 3, medium: 2, low: 1 }[cost];
}

/**
 * Cut the most expensive knobs first until the estimate can plausibly meet target,
 * or until nothing left to cut. Returns settings + ordered cut list for the UI.
 */
export function balanceTowardTarget(input: {
  pack: GameKnowledgePack;
  mode: "maximo-sem-perder" | "desempenho";
  settings: SettingRecommendation[];
  targetFps: number;
  estimateMax: (settings: SettingRecommendation[]) => number;
  maxPasses?: number;
}): {
  settings: SettingRecommendation[];
  cutFirst: string[];
  cutsApplied: string[];
} {
  const guidance = input.pack.modes[input.mode].settings;
  const byName = new Map(guidance.map((g) => [g.name, g]));
  let settings = input.settings.map((s) => ({
    ...s,
    value: clarifyValue(s.value),
  }));
  const cutsApplied: string[] = [];
  const maxPasses = input.maxPasses ?? 12;

  for (let pass = 0; pass < maxPasses; pass++) {
    if (input.estimateMax(settings) >= input.targetFps) break;

    const candidates = settings
      .map((s, idx) => {
        const meta = byName.get(s.name);
        if (!meta || meta.cost === "low") return null;
        if (/renderer|graphics api|api gr[aá]fica|multithreading/i.test(s.name)) {
          return null;
        }
        const next = stepDownValue(s.value, meta.validValues);
        if (!next) return null;
        return { idx, name: s.name, cost: meta.cost, next };
      })
      .filter(Boolean) as Array<{
      idx: number;
      name: string;
      cost: ModeGuidance["settings"][number]["cost"];
      next: string;
    }>;

    if (!candidates.length) break;

    candidates.sort((a, b) => costRank(b.cost) - costRank(a.cost));
    const pick = candidates[0];
    const prev = settings[pick.idx].value;
    settings = settings.map((s, i) =>
      i === pick.idx
        ? {
            ...s,
            value: pick.next,
            rationale: `${s.rationale} Reduzido de ${prev} → ${pick.next} para aproximar a meta de ${input.targetFps} FPS.`,
          }
        : s,
    );
    cutsApplied.push(pick.name);
  }

  // What to lower next if still short (for UI guidance)
  const cutFirst = settings
    .map((s) => {
      const meta = byName.get(s.name);
      if (!meta || meta.cost === "low") return null;
      if (!stepDownValue(s.value, meta.validValues)) return null;
      if (/renderer|graphics api|api gr[aá]fica/i.test(s.name)) return null;
      return { name: s.name, cost: meta.cost };
    })
    .filter(Boolean)
    .sort(
      (a, b) =>
        costRank(
          (b as { cost: ModeGuidance["settings"][number]["cost"] }).cost,
        ) -
        costRank(
          (a as { cost: ModeGuidance["settings"][number]["cost"] }).cost,
        ),
    )
    .slice(0, 4)
    .map((c) => (c as { name: string }).name);

  return { settings, cutFirst, cutsApplied };
}
