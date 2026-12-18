import { hardwareTier } from "./hardware";
import type {
  HardwareProfile,
  RecommendMode,
  RecommendationResult,
  SettingRecommendation,
} from "./types";
import { getGameById } from "./games";

function clampTarget(fps: number): number {
  if (!Number.isFinite(fps) || fps < 30) return 60;
  if (fps > 360) return 360;
  return Math.round(fps);
}

function cyberpunkSettings(
  mode: RecommendMode,
  tier: RecommendationResult["hardwareTier"],
  targetFps: number,
  refreshHz: number,
): { settings: SettingRecommendation[]; expected: string; summary: string } {
  const upscaler =
    tier === "entry" || tier === "mid"
      ? { name: "FSR / DLSS", value: "Qualidade (Quality)", rationale: "Recupera FPS sem destruir nitidez em 1440p/1080p." }
      : { name: "FSR / DLSS", value: "Equilibrado (Balanced)", rationale: "Margem de FPS para manter o alvo estável sob carga de path tracing leve." };

  if (mode === "desempenho") {
    const aggressive = targetFps >= 120 || tier === "entry" || tier === "mid";
    return {
      expected: aggressive
        ? `${Math.max(targetFps - 15, 45)}–${targetFps + 10} FPS`
        : `${targetFps - 10}–${targetFps + 20} FPS`,
      summary: `Prioriza ${targetFps} FPS estáveis. Corta RT pesado e densidades caras; mantém texturas decentes para não parecer “low feio”.`,
      settings: [
        {
          name: "Preset gráfico",
          value: aggressive ? "Médio / High com overrides" : "Alto",
          rationale: `Base ${aggressive ? "média" : "alta"} para chegar perto de ${targetFps} FPS no seu hardware (${tier}).`,
        },
        {
          name: "Ray Tracing",
          value: "Desligado",
          rationale: "RT é o maior vilão de FPS em Night City; desligar é o atalho mais eficiente ao alvo.",
        },
        {
          name: "Path Tracing",
          value: "Desligado",
          rationale: "Path tracing exige GPU topo; incompatível com meta de desempenho neste perfil.",
        },
        upscaler,
        {
          name: "Reflexões",
          value: "Médio",
          rationale: "Reflexões screen-space baratas ainda vendem Neon sem o custo de RT reflections.",
        },
        {
          name: "Sombras",
          value: aggressive ? "Médio" : "Alto",
          rationale: "Sombras altas escalam mal em multidões; médio/alto é o sweet spot custo/benefício.",
        },
        {
          name: "Densidade de multidão",
          value: "Baixo / Médio",
          rationale: "Crowds batem CPU+GPU juntos; reduzir estabiliza 1% lows perto do alvo.",
        },
        {
          name: "Névoa volumétrica / Clouds",
          value: "Médio",
          rationale: "Volumetrics caros; médio preserva atmosfera com custo previsível.",
        },
      ],
    };
  }

  if (mode === "maximo-sem-perder") {
    const hold = Math.min(targetFps, refreshHz >= 120 ? 120 : refreshHz >= 100 ? 100 : 60);
    const canRt = tier === "high" || tier === "ultra";
    const canPt = tier === "ultra" && hold <= 60;
    return {
      expected: `${hold - 10}–${hold + 15} FPS (alvo ${hold} Hz)`,
      summary: `Máxima beleza que ainda segura ~${hold} Hz. ${canPt ? "Path tracing possível com upscaler forte." : canRt ? "RT seletivo ligado." : "Sem RT — GPU não sustenta o alvo com traçado."}`,
      settings: [
        {
          name: "Preset gráfico",
          value: tier === "ultra" ? "Ultra" : "Alto / Psycho com cortes",
          rationale: `Empurra qualidade global e só recua nos itens que quebram ${hold} Hz.`,
        },
        {
          name: "Ray Tracing",
          value: canRt ? (hold >= 100 ? "Lighting Only" : "Psycho") : "Desligado",
          rationale: canRt
            ? `RT parcial cabe em ${tier} se o alvo for ${hold} Hz e o upscaler ajudar.`
            : "Com este hardware, RT derruba abaixo do alvo de refresh.",
        },
        {
          name: "Path Tracing",
          value: canPt ? "Ligado + upscaler" : "Desligado",
          rationale: canPt
            ? "Só em GPU ultra e alvo ≤60 Hz o PT fica jogável."
            : "Path tracing e refresh alto não convivem bem fora de GPUs extremas.",
        },
        {
          name: "FSR / DLSS",
          value: hold >= 100 ? "Equilibrado / Performance" : "Qualidade",
          rationale: `Upscaler é a alavanca para manter ${hold} Hz sem cair o preset inteiro.`,
        },
        {
          name: "Reflexões",
          value: canRt ? "Ray Traced" : "Alto (SSR)",
          rationale: "Se RT lighting estiver on, reflexões RT fecham o look; senão SSR alto.",
        },
        {
          name: "Sombras",
          value: "Alto / Ultra",
          rationale: "Sombras premium são baratas perto de RT — mantenha altas.",
        },
        {
          name: "Densidade de multidão",
          value: hold >= 100 ? "Médio" : "Alto",
          rationale: `Em ${hold} Hz, crowds altos arriscam CPU; médio/alto conforme margem.`,
        },
        {
          name: "Volumetrics / Local shadows",
          value: "Alto",
          rationale: "Mantém o clima de Night City sem o custo do path tracing.",
        },
      ],
    };
  }

  // maximo-grafico
  return {
    expected: tier === "ultra" ? "45–70 FPS" : tier === "high" ? "35–55 FPS" : "25–40 FPS",
    summary:
      "Beleza máxima — FPS é consequência. Path tracing / RT Psycho quando a GPU aguenta; texturas e volumetrics no teto.",
    settings: [
      {
        name: "Preset gráfico",
        value: "Psycho / Ray Tracing: Overdrive",
        rationale: "Teto visual oficial do jogo; ignore meta de FPS.",
      },
      {
        name: "Ray Tracing",
        value: "Psycho",
        rationale: "Iluminação, reflexões e sombras RT no máximo reconhecível pelos jogadores.",
      },
      {
        name: "Path Tracing",
        value: tier === "entry" ? "Desligado (GPU limitada)" : "Ligado",
        rationale:
          tier === "entry"
            ? "Entry-level não roda PT de forma jogável; Psycho RT já é o teto útil."
            : "Path tracing é o showpiece de Cyberpunk — prioridade neste modo.",
      },
      {
        name: "FSR / DLSS",
        value: "Qualidade / DLAA se disponível",
        rationale: "Ainda use upscaler/AA de qualidade para limpar aliasing sem baixar preset.",
      },
      {
        name: "Reflexões",
        value: "Ray Traced Psycho",
        rationale: "Reflexões de Neon e veículos são o cartão-postal do jogo.",
      },
      {
        name: "Sombras",
        value: "Ultra / RT",
        rationale: "Sombras contact-hardening e RT fecham o realismo urbano.",
      },
      {
        name: "Densidade de multidão",
        value: "Alto",
        rationale: "Cidade viva; custo aceito porque o modo ignora FPS.",
      },
      {
        name: "Volumetrics / Screen Space Reflections",
        value: "Máximo",
        rationale: "Névoa, god rays e SSR/RT no teto para screenshots e imersão.",
      },
    ],
  };
}

function genericSettings(
  gameName: string,
  mode: RecommendMode,
  tier: RecommendationResult["hardwareTier"],
  targetFps: number,
  demanding: string,
): { settings: SettingRecommendation[]; expected: string; summary: string } {
  if (mode === "desempenho") {
    return {
      expected: `${targetFps - 10}–${targetFps + 15} FPS`,
      summary: `Perfil de desempenho para ${gameName}: preset médio, efeitos caros baixos, upscaler se existir.`,
      settings: [
        { name: "Quality preset", value: tier === "ultra" ? "Alto" : "Médio", rationale: `Demanda ${demanding}; ajustado ao tier ${tier} e meta ${targetFps} FPS.` },
        { name: "Shadows", value: "Médio", rationale: "Sombras são custo previsível com bom retorno visual." },
        { name: "Anti-aliasing / Upscaler", value: "TAA + FSR Quality", rationale: "Estabiliza imagem e devolve FPS." },
        { name: "Effects / Particles", value: "Baixo / Médio", rationale: "Efeitos de tela cheia escalam mal sob pressão de FPS." },
        { name: "Textures", value: tier === "entry" ? "Médio" : "Alto", rationale: "Texturas altas usam VRAM, não necessariamente FPS." },
        { name: "Ambient Occlusion", value: "Baixo / Médio", rationale: "AO é caro em fill-rate; corte ajuda o alvo." },
        { name: "Motion blur", value: "Desligado", rationale: "Preferência competitiva/clareza; ganho mínimo de FPS." },
        { name: "Draw distance / Foliage", value: "Médio", rationale: "Distância e vegetação batem CPU em mundo aberto." },
      ],
    };
  }
  if (mode === "maximo-sem-perder") {
    return {
      expected: `${targetFps - 8}–${targetFps + 12} FPS`,
      summary: `Beleza alta com teto ~${targetFps} Hz em ${gameName}.`,
      settings: [
        { name: "Quality preset", value: tier === "entry" ? "Alto" : "Ultra", rationale: "Empurra o preset e corta só o que quebra o refresh." },
        { name: "Shadows", value: "Alto / Ultra", rationale: "Sombras premium com margem de FPS." },
        { name: "Anti-aliasing / Upscaler", value: targetFps >= 100 ? "FSR Balanced" : "FSR Quality", rationale: "Upscaler garante o alvo de Hz." },
        { name: "Effects / Particles", value: "Alto", rationale: "Efeitos altos cabem se o preset base for estável." },
        { name: "Textures", value: "Ultra", rationale: "VRAM do perfil permite texturas no teto." },
        { name: "Ambient Occlusion", value: "Alto", rationale: "AO alto melhora contato sombra/objeto sem RT." },
        { name: "Reflections / Illumination", value: "Alto", rationale: "Iluminação alta define o look sem path tracing." },
        { name: "Crowd / Foliage", value: targetFps >= 100 ? "Médio" : "Alto", rationale: "Ajuste fino de CPU para segurar o Hz." },
      ],
    };
  }
  return {
    expected: "variável (beleza > FPS)",
    summary: `Tudo no máximo em ${gameName}. FPS não é restrição.`,
    settings: [
      { name: "Quality preset", value: "Ultra / Máximo", rationale: "Teto visual do título." },
      { name: "Shadows", value: "Ultra", rationale: "Sem compromisso com frame time." },
      { name: "Anti-aliasing", value: "Máximo disponível", rationale: "Imagem limpa para screenshots e imersão." },
      { name: "Effects / Particles", value: "Ultra", rationale: "Efeitos no teto." },
      { name: "Textures", value: "Ultra", rationale: "Máxima fidelidade de materiais." },
      { name: "Ambient Occlusion", value: "Ultra / HBAO+", rationale: "Contato e profundidade máximos." },
      { name: "Reflections / Illumination", value: "Ultra", rationale: "Iluminação e reflexões no topo." },
      { name: "Crowd / Foliage", value: "Ultra", rationale: "Mundo o mais denso possível." },
    ],
  };
}

/**
 * Recommend graphics settings for a game + hardware + mode.
 * Cyberpunk 2077 has a detailed profile; other catalog games use a solid generic model.
 */
export function recommendSettings(input: {
  gameId: string;
  hardware: HardwareProfile;
  mode: RecommendMode;
  targetFps?: number;
}): RecommendationResult {
  const game = getGameById(input.gameId);
  if (!game) {
    throw new Error(`Jogo desconhecido: ${input.gameId}`);
  }

  const tier = hardwareTier(input.hardware);
  const defaultTarget =
    input.mode === "maximo-sem-perder"
      ? input.hardware.refreshHz >= 120
        ? 120
        : input.hardware.refreshHz >= 100
          ? 100
          : 60
      : input.mode === "maximo-grafico"
        ? 0
        : 60;

  const targetFps =
    input.mode === "maximo-grafico"
      ? 0
      : clampTarget(input.targetFps ?? defaultTarget);

  const built =
    game.id === "cyberpunk-2077"
      ? cyberpunkSettings(input.mode, tier, targetFps || 60, input.hardware.refreshHz)
      : genericSettings(game.name, input.mode, tier, targetFps || 60, game.demanding);

  return {
    mode: input.mode,
    targetFps,
    expectedFpsBand: built.expected,
    summary: built.summary,
    settings: built.settings,
    hardwareTier: tier,
  };
}
