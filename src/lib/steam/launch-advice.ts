import type {
  HardwareProfile,
  RecommendationSource,
  SteamLaunchAdvice,
  SteamLaunchOption,
  SteamRunMode,
} from "../types";
import {
  fetchProtonDbSummary,
  valveProtonRuntimeDocsUrl,
} from "./protondb";
import { fetchSteamPlatforms } from "./steam-platforms";
import { VERIFIED_GAME_ARGV } from "./verified-argv";

export type { SteamLaunchAdvice };

const VALVE_PROTON_LOG_DOCS = valveProtonRuntimeDocsUrl();
const MANGOHUD_DOCS =
  "https://github.com/flightlessmango/MangoHud/blob/master/README.md";

function resolveAppId(input: {
  steamAppId?: number | null;
}): number | null {
  const id = input.steamAppId;
  if (id == null || !Number.isFinite(id) || id <= 0) return null;
  return Math.round(id);
}

function resolveRunMode(input: {
  platform: HardwareProfile["platform"];
  linuxListed: boolean | null;
}): { mode: SteamRunMode; label: string; note: string } {
  if (input.platform === "windows") {
    return {
      mode: "windows",
      label: "Windows nativo",
      note: "Proton e MangoHud não se aplicam. Só argv do jogo se houver fonte verificada.",
    };
  }
  if (input.platform !== "linux") {
    return {
      mode: "unknown",
      label: "Indeterminado",
      note: "Plataforma não confirmada — deixe o campo vazio até saber se é Linux ou Windows.",
    };
  }
  if (input.linuxListed === true) {
    return {
      mode: "native",
      label: "Linux nativo",
      note: "Steam lista build Linux. Use Proton só se você forçar na aba Compatibilidade.",
    };
  }
  if (input.linuxListed === false) {
    return {
      mode: "proton",
      label: "Proton",
      note: "Steam não lista Linux — no Linux o caminho típico é a ferramenta Proton.",
    };
  }
  return {
    mode: "unknown",
    label: "Desconhecido",
    note: "Sem dado confiável de plataforma na loja — não assumimos Proton nem nativo.",
  };
}

function buildOptions(input: {
  platform: HardwareProfile["platform"];
  runMode: SteamRunMode;
  steamAppId: number | null;
  mangoHud: boolean;
}): SteamLaunchOption[] {
  const options: SteamLaunchOption[] = [
    {
      id: "empty",
      kind: "empty",
      label: "Campo vazio",
      value: "",
      summary: "Padrão — nada a adicionar nas opções de lançamento.",
      detail:
        "Use vazio quando o jogo já sobe bem. Só escolha outra opção se precisar de diagnóstico, medição ou argv documentado.",
      applicable: true,
      defaultSelected: true,
      sourceUrl: "https://help.steampowered.com/",
      sourceTitle: "Steam — propriedades do jogo",
    },
  ];

  const linux = input.platform === "linux";
  const protonLikely =
    linux && (input.runMode === "proton" || input.runMode === "unknown");

  options.push({
    id: "proton-log",
    kind: "proton-log",
    label: "Diagnóstico Proton (temporário)",
    value: "PROTON_LOG=1 %command%",
    summary: protonLikely
      ? "Gera log de debug do Proton. Remova depois."
      : input.runMode === "native"
        ? "Só se você forçar Proton — build Linux nativa na loja."
        : "Indisponível neste SO.",
    detail:
      "Documentado pela Valve (PROTON_LOG). Escreve em $PROTON_LOG_DIR/steam-$APPID.log (padrão: pasta home). Pode ocupar disco e deixar o jogo mais lento — use só para diagnosticar e apague a opção em seguida.",
    warning: protonLikely
      ? "Custo: log grande no disco + possível impacto de desempenho. Remova após o diagnóstico."
      : undefined,
    applicable: protonLikely,
    defaultSelected: false,
    sourceUrl: VALVE_PROTON_LOG_DOCS,
    sourceTitle: "Valve Proton — Runtime Config Options",
  });

  const mangoApplicable =
    linux &&
    input.mangoHud &&
    (input.runMode === "proton" ||
      input.runMode === "native" ||
      input.runMode === "unknown");

  options.push({
    id: "mangohud",
    kind: "mangohud",
    label: "Medir FPS (MangoHud)",
    value: "mangohud %command%",
    summary: input.mangoHud
      ? "Overlay de FPS/métricas. Não promete ganho de desempenho."
      : "MangoHud não está no PATH deste host.",
    detail: input.mangoHud
      ? `Documentado no README do MangoHud para Steam. Compatível com ${
          input.runMode === "native"
            ? "Linux nativo"
            : input.runMode === "proton"
              ? "Proton"
              : "caminho ainda indeterminado"
        }. Só mede — não inventamos ganho de FPS.`
      : "Instale o pacote mangohud da sua distro e rode a sonda de novo. Não assumimos suporte sem o binário.",
    warning: input.mangoHud
      ? "Overlay tem custo pequeno de CPU/GPU. Não é otimização."
      : undefined,
    applicable: mangoApplicable,
    defaultSelected: false,
    sourceUrl: MANGOHUD_DOCS,
    sourceTitle: "MangoHud — Normal usage (Steam)",
  });

  const verified =
    input.steamAppId != null
      ? VERIFIED_GAME_ARGV[input.steamAppId]
      : undefined;
  if (verified) {
    const value =
      input.platform === "linux"
        ? `%command% ${verified.argv}`.trim()
        : verified.argv;
    options.push({
      id: `game-argv-${input.steamAppId}`,
      kind: "game-argv",
      label: verified.label,
      value,
      summary: verified.summary,
      detail: verified.detail,
      applicable: true,
      defaultSelected: false,
      sourceUrl: verified.sourceUrl,
      sourceTitle: verified.sourceTitle,
    });
  }

  return options;
}

/**
 * Build Steam initialization advice for ANY searched game (pack or dynamic).
 * Never invents flags; never copies ProtonDB free-text; never executes anything.
 * Default recommendation remains empty; useful options are selectable/copyable.
 */
export async function buildSteamLaunchAdvice(input: {
  gameName: string;
  steamAppId?: number | null;
  hardware: HardwareProfile;
  /** Tests: skip network. */
  allowNetwork?: boolean;
}): Promise<SteamLaunchAdvice> {
  const steamAppId = resolveAppId({ steamAppId: input.steamAppId });
  const platform = input.hardware.platform;
  const valveDocs = valveProtonRuntimeDocsUrl();

  const [protondb, steamPlatforms] = await Promise.all([
    fetchProtonDbSummary(steamAppId, { allowNetwork: input.allowNetwork }),
    fetchSteamPlatforms(steamAppId, { allowNetwork: input.allowNetwork }),
  ]);

  const { mode: runMode, label: runModeLabel, note: runModeNote } =
    resolveRunMode({
      platform,
      linuxListed: steamPlatforms.available ? steamPlatforms.linux : null,
    });

  const sources: RecommendationSource[] = [
    {
      id: "valve-proton-runtime",
      title: "Valve Proton — Runtime Config Options",
      kind: "wiki",
      url: valveDocs,
      note: "PROTON_* documentados (ex. PROTON_LOG). Não são argumentos do jogo.",
    },
    {
      id: "mangohud-readme",
      title: "MangoHud — Steam launch option",
      kind: "wiki",
      url: MANGOHUD_DOCS,
      note: "mangohud %command% — medição, não otimização.",
    },
  ];

  if (steamAppId != null) {
    sources.push({
      id: "protondb-page",
      title: `ProtonDB — AppID ${steamAppId}`,
      kind: "community",
      url: protondb.url,
      note: protondb.note,
    });
    sources.push({
      id: "steam-store-platforms",
      title: `Steam Store — plataformas (AppID ${steamAppId})`,
      kind: "community",
      url: `https://store.steampowered.com/app/${steamAppId}/`,
      note: steamPlatforms.note,
    });
  } else {
    sources.push({
      id: "protondb-no-appid",
      title: "ProtonDB (sem AppID)",
      kind: "community",
      url: "https://www.protondb.com/",
      note: "Sem AppID confiável não há página de jogo específica para citar.",
    });
  }

  let protonTool: SteamLaunchAdvice["protonTool"];
  if (platform === "windows") {
    protonTool = {
      label: "Não aplicável (Windows)",
      recommendation: "Proton fica na aba Compatibilidade só no Linux.",
      confidence: "none",
    };
  } else if (platform === "linux") {
    protonTool = {
      label:
        runMode === "native"
          ? "Compatibilidade (opcional)"
          : "Ferramenta Proton",
      recommendation:
        runMode === "native"
          ? "Build Linux na loja — deixe Compatibilidade desligada salvo problema conhecido."
          : steamAppId != null && protondb.tier
            ? `Escolha o Proton em Compatibilidade. Tier ProtonDB: ${protondb.tier}${
                protondb.confidence ? ` · ${protondb.confidence}` : ""
              }. A versão não entra na string de lançamento.`
            : "Escolha o Proton em Compatibilidade (padrão Steam ou o que você já usa). Sem build preferida inventada.",
      confidence:
        steamAppId != null && protondb.tier && protondb.available
          ? "low"
          : "none",
    };
  } else {
    protonTool = {
      label: "Indeterminado",
      recommendation: "Confirme o SO antes de alterar Compatibilidade.",
      confidence: "none",
    };
  }

  const verified =
    steamAppId != null ? VERIFIED_GAME_ARGV[steamAppId] : undefined;
  if (verified) {
    sources.push({
      id: `game-argv-${steamAppId}`,
      title: verified.sourceTitle,
      kind: "community",
      url: verified.sourceUrl,
      note: verified.summary,
    });
  }

  const options = buildOptions({
    platform,
    runMode,
    steamAppId,
    mangoHud: Boolean(input.hardware.mangoHud),
  });

  const explanation =
    platform === "windows"
      ? verified
        ? "Windows: campo vazio por padrão. Há argv verificado selecionável abaixo."
        : "Windows: deixe vazio — sem Proton e sem argv verificado para este título."
      : platform !== "linux"
        ? "SO não confirmado — deixe vazio."
        : "Padrão: campo vazio. Selecione e copie uma opção útil só se precisar — não executamos nada daqui.";

  return {
    steamAppId,
    platform,
    runMode,
    runModeLabel,
    runModeNote,
    protonTool,
    options,
    launchOptionsField: {
      value: "",
      emptyRecommended: true,
      explanation,
    },
    protondb,
    sources,
  };
}
