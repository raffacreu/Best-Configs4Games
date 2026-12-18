import type { HardwareProfile, RecommendMode } from "../types";
import type { GameKnowledgePack } from "../sources/types";

export type GpuVendor = "nvidia" | "amd" | "intel" | "other";

export function detectGpuVendor(gpu: string): GpuVendor {
  if (/nvidia|geforce|rtx|gtx|quadro|tesla/i.test(gpu)) return "nvidia";
  if (/amd|radeon|rx\s?\d/i.test(gpu)) return "amd";
  if (/intel|arc\s|uhd|iris/i.test(gpu)) return "intel";
  return "other";
}

export function isRtxGpu(gpu: string): boolean {
  return /\brtx\b/i.test(gpu);
}

export type UpscalerPick = {
  /** Value for Upscale Mode / Upscaler / DLSS row. */
  modeValue: string;
  /** Optional companion quality row (Image Quality). */
  qualityValue: string | null;
  rationale: string;
  /** Clear fallback if the preferred path is missing in-launcher. */
  alternative: string;
  /** Never invent FG — always false unless pack.upscalerSupport.frameGeneration. */
  frameGeneration: false | "unsupported-by-title" | "not-inferred";
};

/**
 * Pick an upscaler without inventing DLSS version numbers or frame gen from GPU alone.
 * RTX → DLSS Super Resolution when the pack verifies game support; else FSR/NIS/No Upscale.
 * Linux/CachyOS/Vulkan: still prefer DLSS when the title supports it, with Proton/launcher caveat.
 */
export function resolveUpscaler(input: {
  pack: GameKnowledgePack;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps: number;
}): UpscalerPick {
  const vendor = detectGpuVendor(input.hardware.gpu);
  const rtx = isRtxGpu(input.hardware.gpu);
  const support = input.pack.upscalerSupport ?? {};
  const linux = input.hardware.platform === "linux";
  const qualityForMode =
    input.mode === "desempenho"
      ? input.targetFps >= 120
        ? "Balanced"
        : "Quality"
      : input.mode === "maximo-sem-perder"
        ? "Quality"
        : "Quality";

  const protonNote = linux
    ? " No Linux/CachyOS+Vulkan/Proton: use DLSS só se o launcher/Proton expuser a opção NVIDIA — não inferimos versão DLSS nem Frame Generation."
    : "";

  if (rtx && support.dlssSuperResolution) {
    return {
      modeValue: "DLSS",
      qualityValue: qualityForMode,
      rationale: `RTX detectada (${input.hardware.gpu}): priorizamos DLSS Super Resolution (sem prometer versão DLSS 4.x nem Frame Generation).${protonNote}`,
      alternative: support.fsr
        ? "Se DLSS não aparecer no menu: FSR Quality"
        : support.nis
          ? "Se DLSS não aparecer: NIS (Default) ou No Upscale"
          : "Se DLSS não aparecer: No Upscale",
      frameGeneration: support.frameGeneration
        ? "not-inferred"
        : "unsupported-by-title",
    };
  }

  if (vendor === "amd" && support.fsr) {
    return {
      modeValue: "FSR",
      qualityValue: qualityForMode,
      rationale: "GPU AMD: FSR é o caminho verificado neste título (sem inventar Frame Generation).",
      alternative: support.nis ? "Alternativa: NIS / No Upscale" : "Alternativa: No Upscale",
      frameGeneration: "unsupported-by-title",
    };
  }

  if (vendor === "intel" && support.xess) {
    return {
      modeValue: "XeSS",
      qualityValue: qualityForMode,
      rationale: "GPU Intel: XeSS quando listado no menu deste título.",
      alternative: support.fsr ? "Alternativa: FSR Quality" : "Alternativa: No Upscale",
      frameGeneration: "unsupported-by-title",
    };
  }

  if (vendor === "nvidia" && !rtx && support.nis) {
    return {
      modeValue: "NIS",
      qualityValue: qualityForMode === "Quality" ? "77%" : "67%",
      rationale:
        "NVIDIA sem RTX: NIS (Image Scaling) é a opção segura — DLSS Super Resolution exige RTX.",
      alternative: support.fsr ? "Alternativa: FSR Quality" : "Alternativa: No Upscale",
      frameGeneration: "unsupported-by-title",
    };
  }

  if (support.fsr) {
    return {
      modeValue: "FSR",
      qualityValue: qualityForMode,
      rationale: "Fallback verificado: FSR neste título.",
      alternative: "Se FSR indisponível: No Upscale",
      frameGeneration: "unsupported-by-title",
    };
  }

  if (support.nis) {
    return {
      modeValue: "NIS",
      qualityValue: "77%",
      rationale: "Fallback verificado: NIS (Default) neste título.",
      alternative: "Alternativa: No Upscale",
      frameGeneration: "unsupported-by-title",
    };
  }

  return {
    modeValue: "No Upscale",
    qualityValue: null,
    rationale: "Sem upscaler verificado para este hardware/jogo — No Upscale.",
    alternative: "Ajuste Max Render Resolution / Resolution Scale se o menu oferecer.",
    frameGeneration: "unsupported-by-title",
  };
}

export function conditionMatches(
  requires: import("../sources/menu-types").SettingCondition | undefined,
  hardware: HardwareProfile,
  settings: Array<{ name: string; value: string }>,
): boolean {
  if (!requires) return true;
  const vendor = detectGpuVendor(hardware.gpu);
  const rtx = isRtxGpu(hardware.gpu);

  if (requires.nvidia === true && vendor !== "nvidia") return false;
  if (requires.nvidia === false && vendor === "nvidia") return false;
  if (requires.rtx === true && !rtx) return false;
  if (requires.rtx === false && rtx) return false;
  if (requires.amd === true && vendor !== "amd") return false;
  if (requires.intel === true && vendor !== "intel") return false;
  if (requires.linuxVulkan === true) {
    if (!(hardware.platform === "linux" && hardware.vulkan)) return false;
  }

  const matchValue = (rule: RegExp | string, value: string) =>
    typeof rule === "string" ? rule.toLowerCase() === value.toLowerCase() : rule.test(value);

  if (requires.whenSetting) {
    const sibling = settings.find((s) => s.name === requires.whenSetting!.name);
    if (!sibling || !matchValue(requires.whenSetting.valueMatches, sibling.value)) {
      return false;
    }
  }
  if (requires.hideWhenSetting) {
    const sibling = settings.find((s) => s.name === requires.hideWhenSetting!.name);
    if (sibling && matchValue(requires.hideWhenSetting.valueMatches, sibling.value)) {
      return false;
    }
  }
  return true;
}
