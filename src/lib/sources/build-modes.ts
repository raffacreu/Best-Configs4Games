import type { RecommendMode } from "../types";
import type { MenuSettingDef, TierValues } from "./menu-types";
import type { ModeGuidance, ModeSettingGuidance } from "./types";

function cloneTier(t: TierValues): TierValues {
  return { entry: t.entry, mid: t.mid, high: t.high, ultra: t.ultra };
}

/** Shift quality one step down for desempenho (when value is a known quality word). */
function soften(value: string): string {
  const map: Record<string, string> = {
    Ultra: "High",
    Alto: "Médio",
    High: "Medium",
    Médio: "Baixo",
    Medium: "Low",
    "Shadows + Global Illumination": "Shadows",
    "On + Boost": "On",
  };
  return map[value] ?? value;
}

function harden(value: string): string {
  const map: Record<string, string> = {
    Low: "High",
    Baixo: "Alto",
    Medium: "High",
    Médio: "Alto",
    High: "Ultra",
    Alto: "Ultra",
    Shadows: "Shadows + Global Illumination",
  };
  return map[value] ?? value;
}

function mapTier(
  base: TierValues,
  fn: (v: string) => string,
): TierValues {
  return {
    entry: fn(base.entry),
    mid: fn(base.mid),
    high: fn(base.high),
    ultra: fn(base.ultra),
  };
}

function toGuidance(def: MenuSettingDef, byTier: TierValues): ModeSettingGuidance {
  return {
    name: def.name,
    section: def.section,
    validValues: def.validValues,
    byTier,
    why: def.why,
    cost: def.cost,
    costGroup: def.costGroup,
    requires: def.requires,
    exclusiveWith: def.exclusiveWith,
    citationIds: def.citationIds,
  };
}

/**
 * Build the three recommend modes from one verified menu catalog.
 * Desempenho softens expensive knobs; máximo gráfico hardens where values allow.
 */
export function buildModesFromMenu(
  menu: MenuSettingDef[],
  summaries: Record<RecommendMode, string>,
): Record<RecommendMode, ModeGuidance> {
  const desempenho: ModeSettingGuidance[] = menu.map((def) =>
    toGuidance(
      def,
      def.cost === "low" || def.cost === "medium"
        ? cloneTier(def.byTier)
        : mapTier(def.byTier, soften),
    ),
  );
  const hold: ModeSettingGuidance[] = menu.map((def) =>
    toGuidance(def, cloneTier(def.byTier)),
  );
  const grafico: ModeSettingGuidance[] = menu.map((def) =>
    toGuidance(
      def,
      def.cost === "extreme" || def.cost === "high"
        ? mapTier(def.byTier, harden)
        : cloneTier(def.byTier),
    ),
  );

  return {
    desempenho: { summaryHint: summaries.desempenho, settings: desempenho },
    "maximo-sem-perder": {
      summaryHint: summaries["maximo-sem-perder"],
      settings: hold,
    },
    "maximo-grafico": {
      summaryHint: summaries["maximo-grafico"],
      settings: grafico,
    },
  };
}
