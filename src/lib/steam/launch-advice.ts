import type {
  HardwareProfile,
  RecommendationSource,
  SteamLaunchAdvice,
} from "../types";
import {
  fetchProtonDbSummary,
  valveProtonRuntimeDocsUrl,
} from "./protondb";

export type { SteamLaunchAdvice };

/**
 * Curated game argv only when a cited source confirms the client accepts them
 * for THAT title. PoE2 is intentionally absent (GGG docs are PoE1; PoE2 reports
 * of UNRECOGNIZED flags exist). Prefer empty over inventing.
 */
const VERIFIED_GAME_ARGV: Record<
  number,
  { argv: string; note: string; sourceUrl: string; sourceTitle: string }
> = {
  // Intentionally empty for now — add only with title-specific verified sources.
};

function resolveAppId(input: {
  steamAppId?: number | null;
}): number | null {
  const id = input.steamAppId;
  if (id == null || !Number.isFinite(id) || id <= 0) return null;
  return Math.round(id);
}

/**
 * Build Steam initialization advice for ANY searched game (pack or dynamic).
 * Never invents flags; never copies ProtonDB free-text; never executes anything.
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

  const protondb = await fetchProtonDbSummary(steamAppId, {
    allowNetwork: input.allowNetwork,
  });

  const sources: RecommendationSource[] = [
    {
      id: "valve-proton-runtime",
      title: "Valve Proton — Runtime Config Options",
      kind: "wiki",
      url: valveDocs,
      note: "Variáveis de ambiente documentadas (PROTON_*). Não são argumentos do jogo.",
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
  } else {
    sources.push({
      id: "protondb-no-appid",
      title: "ProtonDB (sem AppID)",
      kind: "community",
      url: "https://www.protondb.com/",
      note: "Sem AppID confiável não há página de jogo específica para citar.",
    });
  }

  // --- Proton / compatibility tool (UI dropdown, not launch string) ---
  let protonTool: SteamLaunchAdvice["protonTool"];
  if (platform === "windows") {
    protonTool = {
      label: "Não aplicável (Windows nativo)",
      recommendation:
        "No Windows, a ferramenta Proton não se aplica. Use o cliente nativo Steam; opções de lançamento só se o jogo documentar argv.",
      confidence: "none",
    };
  } else if (platform === "linux") {
    protonTool = {
      label: "Ferramenta de compatibilidade Steam (Proton)",
      recommendation:
        steamAppId != null && protondb.tier
          ? `Escolha a versão do Proton em Propriedades → Compatibilidade (padrão Steam, Experimental ou GE/CachyOS se você já usa). Tier ProtonDB atual: ${protondb.tier}${protondb.confidence ? ` · confiança ${protondb.confidence}` : ""}. A versão NÃO entra na string de Launch Options.`
          : "Escolha a versão do Proton em Propriedades → Compatibilidade. Sem dados suficientes para preferir uma build específica — deixe o padrão Steam ou a que você já usa. A versão NÃO entra na string de Launch Options.",
      confidence:
        steamAppId != null && protondb.tier && protondb.available
          ? "low"
          : "none",
    };
  } else {
    protonTool = {
      label: "Plataforma indeterminada",
      recommendation:
        "Não foi possível afirmar Linux vs Windows. Deixe Launch Options vazio até confirmar a plataforma.",
      confidence: "none",
    };
  }

  // --- Valve env: never auto-fill PROTON_* without curated title rule ---
  const valveEnv: SteamLaunchAdvice["valveEnv"] = {
    suggested: null,
    documentationUrl: valveDocs,
    note:
      platform === "linux"
        ? "Referência Valve para PROTON_* (ex.: PROTON_LOG=1). Não preenchemos o campo automaticamente — só sob necessidade documentada."
        : "Variáveis Proton são irrelevantes no Windows nativo.",
  };

  // --- Game argv: only verified allowlist ---
  const verified =
    steamAppId != null ? VERIFIED_GAME_ARGV[steamAppId] : undefined;
  if (verified) {
    sources.push({
      id: `game-argv-${steamAppId}`,
      title: verified.sourceTitle,
      kind: "community",
      url: verified.sourceUrl,
      note: verified.note,
    });
  }

  const gameArgv: SteamLaunchAdvice["gameArgv"] = verified
    ? {
        suggested: verified.argv,
        note: verified.note,
        verified: true,
      }
    : {
        suggested: null,
        note:
          steamAppId == null
            ? "Sem AppID confiável — não sugerimos argumentos específicos do executável."
            : `Sem argv verificado para este título (AppID ${steamAppId}). Relatos comunitários não bastam para preencher o campo; deixe vazio ou leia a fonte citada.`,
        verified: false,
      };

  // --- Launch Options field composition ---
  let launchValue = "";
  let emptyRecommended = true;
  let explanation: string;

  if (platform === "windows") {
    if (verified?.argv) {
      launchValue = verified.argv;
      emptyRecommended = false;
      explanation = `Windows: apenas argv do jogo verificados. Valor sugerido: ${verified.argv}`;
    } else {
      explanation =
        "Windows: recomendamos deixar Launch Options vazio (sem Proton). Sem argv verificado para este título.";
    }
  } else if (platform !== "linux") {
    explanation =
      "Plataforma não confirmada — deixe Launch Options vazio. Não inventamos flags.";
  } else if (steamAppId == null) {
    explanation =
      "Linux sem Steam AppID confiável: não montamos string de lançamento. Deixe o campo vazio e use a busca Steam/ProtonDB quando tiver o AppID.";
  } else if (verified?.argv) {
    launchValue = `%command% ${verified.argv}`.trim();
    emptyRecommended = false;
    explanation = `Linux: argv do jogo verificados após %command%. Versão do Proton fica só na aba Compatibilidade.`;
  } else {
    explanation =
      `Linux · AppID ${steamAppId}: sem flags verificadas para este título. Deixe Launch Options vazio. Consulte ProtonDB (tier${protondb.tier ? ` ${protondb.tier}` : ""}) só como leitura — não copiamos texto de relatos.`;
  }

  return {
    steamAppId,
    platform,
    protonTool,
    valveEnv,
    gameArgv,
    launchOptionsField: {
      value: launchValue,
      emptyRecommended,
      explanation,
    },
    protondb,
    sources,
  };
}
