import type { HardwareProfile, RecommendMode, SettingRecommendation } from "../types";
import type { GameKnowledgePack, ModeSettingGuidance } from "../sources/types";
import { conditionMatches, resolveUpscaler } from "./upscaler";
import { clarifyValue } from "./balance-hold";

/**
 * Apply verified upscaler pick + hardware/setting conditions + target sync.
 * Drops unavailable conditional rows instead of inventing values.
 */
export function applyMenuPostProcess(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
  guidance: ModeSettingGuidance[];
  settings: SettingRecommendation[];
}): SettingRecommendation[] {
  const up = resolveUpscaler({
    pack: input.pack,
    hardware: input.hardware,
    mode: input.mode,
    targetFps: input.targetFps,
  });

  let settings = input.settings.map((s) => {
    const row = input.guidance.find((g) => g.name === s.name);
    let value = s.value;
    let rationale = s.rationale;
    let conditionNote: string | undefined;

    if (/^Upscale Mode$|^Upscaler$/i.test(s.name)) {
      value = up.modeValue;
      rationale = `${up.rationale} Alternativa: ${up.alternative}`;
      if (up.frameGeneration === "unsupported-by-title") {
        conditionNote = "Frame Generation não recomendado neste título (fonte: pack).";
      }
    }
    if (/^Image Quality$|^DLSS \/ FSR Quality$/i.test(s.name) && up.qualityValue) {
      value = up.qualityValue;
      rationale = `Qualidade do upscaler alinhada a ${up.modeValue} (${up.qualityValue}).`;
    }
    if (/^Latency Mode$|^NVIDIA Reflex$/i.test(s.name)) {
      // Keep On / On+Boost from tier; ensure we never label as Frame Gen
      if (/frame\s*gen/i.test(value)) value = "On";
    }
    if (
      input.targetFps > 0 &&
      /^(Foreground FPS Cap|Target Framerate)$/i.test(s.name)
    ) {
      const allowed = row?.validValues ?? [];
      const asStr = String(input.targetFps);
      if (!allowed.length || allowed.includes(asStr) || allowed.includes("Off")) {
        value = asStr;
        rationale = `${s.rationale} Alinhado à meta de ${input.targetFps} FPS (não é medição).`;
      }
    }

    // Clamp to validValues when present
    if (row?.validValues?.length && !row.validValues.includes(value)) {
      const fuzzy = row.validValues.find(
        (v) => v.toLowerCase() === value.toLowerCase(),
      );
      if (fuzzy) value = fuzzy;
      else {
        // Prefer closest quality word in valid list
        const prefer = row.validValues.find((v) =>
          new RegExp(value.split(/\s+/)[0] ?? "^$", "i").test(v),
        );
        if (prefer) value = prefer;
      }
    }

    return {
      name: s.name,
      value: clarifyValue(value),
      rationale,
      section: row?.section ?? s.section,
      available: true as boolean | undefined,
      conditionNote,
    };
  });

  // Second pass: conditions need sibling values
  settings = settings
    .map((s) => {
      const row = input.guidance.find((g) => g.name === s.name);
      if (!row?.requires) return s;
      const ok = conditionMatches(row.requires, input.hardware, settings);
      if (!ok) {
        return {
          ...s,
          available: false,
          conditionNote:
            s.conditionNote ??
            "Oculto neste hardware/contexto (condição do menu verificada).",
        };
      }
      return s;
    })
    .filter((s) => s.available !== false);

  // Exclusive: if DLSS upscaler, force MSAA Off already filtered via requires;
  // ensure TAA not listed when DLSS (handled by hideWhenSetting).

  return settings;
}
