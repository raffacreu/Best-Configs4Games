import type { GameKnowledgePack } from "./types";
import { POE2_RDR2_PACKS } from "./packs-poe2-rdr2";

/**
 * Seeded public-knowledge packs for the beta.
 * Values synthesize commonly cited PC guide consensus (Digital Foundry-style
 * RT cost hierarchy, PCGamingWiki setting names, Steam community preset talk)
 * — not live scrapes. See docs/decisions/0003-hybrid-sources-light-ai.md.
 */
export const KNOWLEDGE_PACKS: GameKnowledgePack[] = [
  {
    gameId: "cyberpunk-2077",
    name: "Cyberpunk 2077",
    steamAppId: 1091500,
    demanding: "extreme",
    genre: "RPG / mundo aberto",
    engine: "REDengine 4 / Path Tracing",
    settingKeys: [
      "Preset gráfico",
      "Ray Tracing",
      "Path Tracing",
      "FSR / DLSS",
      "Reflexões",
      "Sombras",
      "Densidade de multidão",
      "Névoa volumétrica / Clouds",
    ],
    citations: [
      {
        id: "df-cp2077-pt",
        title: "Digital Foundry — Cyberpunk path tracing / RT cost analysis",
        kind: "review",
        url: "https://www.digitalfoundry.net/",
        note: "RT e path tracing são os maiores custos; upscaler é obrigatório em refresh alto.",
      },
      {
        id: "pcgw-cp2077",
        title: "PCGamingWiki — Cyberpunk 2077",
        kind: "wiki",
        url: "https://www.pcgamingwiki.com/wiki/Cyberpunk_2077",
        note: "Nomes oficiais de settings e quirks de PC.",
      },
      {
        id: "steam-cp2077-discuss",
        title: "Steam community — presets de desempenho Night City",
        kind: "community",
        url: "https://steamcommunity.com/app/1091500/discussions/",
        note: "Crowds + volumetrics + RT são os cortes mais citados para estabilizar FPS.",
      },
    ],
    modes: {
      desempenho: {
        summaryHint:
          "Prioriza FPS estável: corta RT/PT, usa upscaler Quality/Balanced, crowds médios.",
        settings: [
          {
            name: "Preset gráfico",
            byTier: {
              entry: "Médio",
              mid: "Médio / High com overrides",
              high: "Alto",
              ultra: "Alto",
            },
            why: "Preset médio/alto é o consenso comunitário para meta de FPS sem look 'low feio'.",
            cost: "medium",
          },
          {
            name: "Ray Tracing",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Desligado",
            },
            why: "Análises DF/comunidade: RT é o vilão #1 de FPS em Night City.",
            cost: "extreme",
          },
          {
            name: "Path Tracing",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Desligado",
            },
            why: "PT exige GPU topo; incompatível com meta de desempenho.",
            cost: "extreme",
          },
          {
            name: "FSR / DLSS",
            byTier: {
              entry: "Equilibrado (Balanced)",
              mid: "Qualidade (Quality)",
              high: "Qualidade (Quality)",
              ultra: "Qualidade (Quality)",
            },
            why: "Upscaler é a alavanca padrão em guias modernos para recuperar FPS.",
            cost: "low",
          },
          {
            name: "Reflexões",
            byTier: {
              entry: "Médio",
              mid: "Médio",
              high: "Alto (SSR)",
              ultra: "Alto (SSR)",
            },
            why: "SSR médio/alto vende neon sem custo de RT reflections.",
            cost: "medium",
          },
          {
            name: "Sombras",
            byTier: {
              entry: "Médio",
              mid: "Médio",
              high: "Alto",
              ultra: "Alto",
            },
            why: "Sombras altas escalam mal em multidões; médio/alto é o sweet spot citado.",
            cost: "high",
          },
          {
            name: "Densidade de multidão",
            byTier: {
              entry: "Baixo",
              mid: "Baixo / Médio",
              high: "Médio",
              ultra: "Médio",
            },
            why: "Crowds batem CPU+GPU; reduzir estabiliza 1% lows (consenso Steam/PCGW).",
            cost: "high",
          },
          {
            name: "Névoa volumétrica / Clouds",
            byTier: {
              entry: "Baixo",
              mid: "Médio",
              high: "Médio",
              ultra: "Médio",
            },
            why: "Volumetrics caros; médio preserva atmosfera com custo previsível.",
            cost: "high",
          },
        ],
      },
      "maximo-sem-perder": {
        summaryHint:
          "Empurra beleza até o refresh alvo; RT só em GPU high/ultra; upscaler conforme Hz.",
        settings: [
          {
            name: "Preset gráfico",
            byTier: {
              entry: "Alto",
              mid: "Alto / Psycho com cortes",
              high: "Alto / Psycho com cortes",
              ultra: "Ultra",
            },
            why: "Guias de 'max settings that hold X Hz' empurram preset e cortam só o que quebra o alvo.",
            cost: "high",
          },
          {
            name: "Ray Tracing",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Lighting Only",
              ultra: "Psycho",
            },
            why: "RT seletivo só quando a GPU aguenta o alvo de refresh (padrão DF).",
            cost: "extreme",
          },
          {
            name: "Path Tracing",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Ligado + upscaler (≤60 Hz)",
            },
            why: "PT jogável quase só em ultra + alvo ≤60 Hz.",
            cost: "extreme",
          },
          {
            name: "FSR / DLSS",
            byTier: {
              entry: "Equilibrado / Performance",
              mid: "Equilibrado",
              high: "Equilibrado / Performance",
              ultra: "Qualidade",
            },
            why: "Em 100–120 Hz o upscaler Balanced/Perf é o consenso para manter Hz.",
            cost: "low",
          },
          {
            name: "Reflexões",
            byTier: {
              entry: "Alto (SSR)",
              mid: "Alto (SSR)",
              high: "Ray Traced",
              ultra: "Ray Traced",
            },
            why: "Com RT lighting on, reflexões RT fecham o look; senão SSR alto.",
            cost: "high",
          },
          {
            name: "Sombras",
            byTier: {
              entry: "Alto",
              mid: "Alto / Ultra",
              high: "Alto / Ultra",
              ultra: "Ultra",
            },
            why: "Sombras premium são baratas perto de RT — mantenha altas.",
            cost: "medium",
          },
          {
            name: "Densidade de multidão",
            byTier: {
              entry: "Médio",
              mid: "Médio",
              high: "Médio",
              ultra: "Alto",
            },
            why: "Em refresh alto, crowds altos arriscam CPU.",
            cost: "high",
          },
          {
            name: "Volumetrics / Local shadows",
            byTier: {
              entry: "Médio",
              mid: "Alto",
              high: "Alto",
              ultra: "Alto",
            },
            why: "Mantém o clima de Night City sem o custo do path tracing.",
            cost: "medium",
          },
        ],
      },
      "maximo-grafico": {
        summaryHint:
          "Teto visual: Psycho/Overdrive, PT quando a GPU não é entry, texturas/volumetrics no máximo.",
        settings: [
          {
            name: "Preset gráfico",
            byTier: {
              entry: "Psycho / Ray Tracing: Overdrive",
              mid: "Psycho / Ray Tracing: Overdrive",
              high: "Psycho / Ray Tracing: Overdrive",
              ultra: "Psycho / Ray Tracing: Overdrive",
            },
            why: "Teto visual oficial citado em reviews e menus do jogo.",
            cost: "extreme",
          },
          {
            name: "Ray Tracing",
            byTier: {
              entry: "Psycho",
              mid: "Psycho",
              high: "Psycho",
              ultra: "Psycho",
            },
            why: "Iluminação/reflexões/sombras RT no máximo reconhecível.",
            cost: "extreme",
          },
          {
            name: "Path Tracing",
            byTier: {
              entry: "Desligado (GPU limitada)",
              mid: "Ligado",
              high: "Ligado",
              ultra: "Ligado",
            },
            why: "PT é o showpiece; entry-level não roda de forma jogável.",
            cost: "extreme",
          },
          {
            name: "FSR / DLSS",
            byTier: {
              entry: "Qualidade",
              mid: "Qualidade / DLAA se disponível",
              high: "Qualidade / DLAA se disponível",
              ultra: "Qualidade / DLAA se disponível",
            },
            why: "Ainda use upscaler/AA de qualidade para limpar aliasing.",
            cost: "low",
          },
          {
            name: "Reflexões",
            byTier: {
              entry: "Ray Traced Psycho",
              mid: "Ray Traced Psycho",
              high: "Ray Traced Psycho",
              ultra: "Ray Traced Psycho",
            },
            why: "Reflexões de neon/veículos são o cartão-postal do título.",
            cost: "extreme",
          },
          {
            name: "Sombras",
            byTier: {
              entry: "Ultra / RT",
              mid: "Ultra / RT",
              high: "Ultra / RT",
              ultra: "Ultra / RT",
            },
            why: "Contact-hardening + RT fecham o realismo urbano.",
            cost: "high",
          },
          {
            name: "Densidade de multidão",
            byTier: {
              entry: "Alto",
              mid: "Alto",
              high: "Alto",
              ultra: "Alto",
            },
            why: "Cidade viva; custo aceito porque o modo ignora FPS.",
            cost: "high",
          },
          {
            name: "Volumetrics / Screen Space Reflections",
            byTier: {
              entry: "Máximo",
              mid: "Máximo",
              high: "Máximo",
              ultra: "Máximo",
            },
            why: "Névoa, god rays e SSR/RT no teto para imersão.",
            cost: "high",
          },
        ],
      },
    },
    fpsHints: {
      desempenho: {
        entry: "45–75 FPS",
        mid: "70–110 FPS",
        high: "100–140 FPS",
        ultra: "120–160 FPS",
      },
      "maximo-sem-perder": {
        entry: "50–70 FPS",
        mid: "70–100 FPS",
        high: "90–130 FPS",
        ultra: "100–140 FPS",
      },
      "maximo-grafico": {
        entry: "25–40 FPS",
        mid: "30–50 FPS",
        high: "35–55 FPS",
        ultra: "45–70 FPS",
      },
    },
  },
  {
    gameId: "elden-ring",
    name: "Elden Ring",
    steamAppId: 1245620,
    demanding: "high",
    genre: "Action RPG",
    engine: "FromSoftware",
    settingKeys: [
      "Quality preset",
      "Shadows",
      "Anti-aliasing",
      "Effects quality",
      "Texture quality",
      "SSAO",
      "Motion blur",
      "Grass quality",
    ],
    citations: [
      {
        id: "pcgw-elden",
        title: "PCGamingWiki — Elden Ring",
        kind: "wiki",
        url: "https://www.pcgamingwiki.com/wiki/Elden_Ring",
        note: "Nomes de settings e limitações conhecidas do port PC.",
      },
      {
        id: "steam-elden",
        title: "Steam community — performance / stutter guides",
        kind: "community",
        url: "https://steamcommunity.com/app/1245620/discussions/",
        note: "Sombras, grass e efeitos são os cortes mais citados para estabilidade.",
      },
    ],
    modes: {
      desempenho: {
        summaryHint: "Preset médio, shadows/effects médios, AA + FSR se disponível.",
        settings: [
          {
            name: "Quality preset",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Preset médio/alto é o ponto de partida comunitário para FPS estável.",
            cost: "medium",
          },
          {
            name: "Shadows",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Sombras são o custo previsível mais citado em guias de Elden Ring.",
            cost: "high",
          },
          {
            name: "Anti-aliasing / Upscaler",
            byTier: {
              entry: "TAA + FSR Quality",
              mid: "TAA + FSR Quality",
              high: "TAA + FSR Quality",
              ultra: "TAA High",
            },
            why: "FSR/TAA estabiliza imagem e devolve FPS no port PC.",
            cost: "low",
          },
          {
            name: "Effects quality",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Efeitos de tela cheia escalam mal sob pressão de FPS.",
            cost: "high",
          },
          {
            name: "Texture quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Máximo" },
            why: "Texturas usam VRAM mais que FPS — sobe com VRAM.",
            cost: "medium",
          },
          {
            name: "SSAO",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "AO é caro em fill-rate; corte ajuda o alvo.",
            cost: "medium",
          },
          {
            name: "Motion blur",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Desligado",
            },
            why: "Preferência de clareza quase universal na comunidade.",
            cost: "low",
          },
          {
            name: "Grass quality",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Vegetação/draw distance batem CPU em open world.",
            cost: "high",
          },
        ],
      },
      "maximo-sem-perder": {
        summaryHint: "Alto/Ultra com FSR Balanced se o alvo for ≥100 Hz.",
        settings: [
          {
            name: "Quality preset",
            byTier: { entry: "Alto", mid: "Alto", high: "Máximo", ultra: "Máximo" },
            why: "Empurra o preset e corta só o que quebra o refresh.",
            cost: "high",
          },
          {
            name: "Shadows",
            byTier: { entry: "Alto", mid: "Alto", high: "Máximo", ultra: "Máximo" },
            why: "Sombras premium com margem de FPS.",
            cost: "high",
          },
          {
            name: "Anti-aliasing / Upscaler",
            byTier: {
              entry: "FSR Balanced",
              mid: "FSR Quality",
              high: "FSR Quality",
              ultra: "TAA High",
            },
            why: "Upscaler garante o alvo de Hz.",
            cost: "low",
          },
          {
            name: "Effects quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Máximo" },
            why: "Efeitos altos cabem se o preset base for estável.",
            cost: "medium",
          },
          {
            name: "Texture quality",
            byTier: { entry: "Alto", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "VRAM do perfil permite texturas no teto.",
            cost: "medium",
          },
          {
            name: "SSAO",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Máximo" },
            why: "AO alto melhora contato sombra/objeto.",
            cost: "medium",
          },
          {
            name: "Motion blur",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Opcional",
            },
            why: "Ainda desligado por clareza na maioria dos presets comunitários.",
            cost: "low",
          },
          {
            name: "Grass quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Máximo" },
            why: "Ajuste fino de CPU para segurar o Hz.",
            cost: "high",
          },
        ],
      },
      "maximo-grafico": {
        summaryHint: "Tudo no máximo; FPS é consequência.",
        settings: [
          {
            name: "Quality preset",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Teto visual do título.",
            cost: "extreme",
          },
          {
            name: "Shadows",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Sem compromisso com frame time.",
            cost: "high",
          },
          {
            name: "Anti-aliasing",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Imagem limpa para imersão.",
            cost: "medium",
          },
          {
            name: "Effects quality",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Efeitos no teto.",
            cost: "high",
          },
          {
            name: "Texture quality",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Máxima fidelidade de materiais.",
            cost: "medium",
          },
          {
            name: "SSAO",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Contato e profundidade máximos.",
            cost: "medium",
          },
          {
            name: "Motion blur",
            byTier: { entry: "Opcional", mid: "Opcional", high: "Opcional", ultra: "Opcional" },
            why: "Preferência estética neste modo.",
            cost: "low",
          },
          {
            name: "Grass quality",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Mundo o mais denso possível.",
            cost: "high",
          },
        ],
      },
    },
  },
  {
    gameId: "cs2",
    name: "Counter-Strike 2",
    steamAppId: 730,
    demanding: "medium",
    genre: "FPS competitivo",
    engine: "Source 2",
    settingKeys: [
      "Multisampling AA",
      "Global Shadow Quality",
      "Model/Texture Detail",
      "Shader Detail",
      "Particle Detail",
      "Ambient Occlusion",
      "High Dynamic Range",
      "FSR",
    ],
    citations: [
      {
        id: "steam-cs2",
        title: "Steam / pro community — CS2 competitive settings",
        kind: "community",
        url: "https://steamcommunity.com/app/730/discussions/",
        note: "Competitivo prioriza clareza e FPS alto; sombras/AO baixos são consenso.",
      },
      {
        id: "pcgw-cs2",
        title: "PCGamingWiki — Counter-Strike 2",
        kind: "wiki",
        url: "https://www.pcgamingwiki.com/wiki/Counter-Strike_2",
        note: "Nomes oficiais de settings Source 2.",
      },
    ],
    modes: {
      desempenho: {
        summaryHint: "Clareza competitiva: AA baixo/médio, sombras baixas, FPS no teto.",
        settings: [
          {
            name: "Multisampling AA",
            byTier: { entry: "2x", mid: "2x MSAA", high: "4x MSAA", ultra: "4x MSAA" },
            why: "AA alto custa FPS; 2x–4x é o sweet spot competitivo.",
            cost: "medium",
          },
          {
            name: "Global Shadow Quality",
            byTier: { entry: "Baixo", mid: "Baixo", high: "Médio", ultra: "Médio" },
            why: "Sombras baixas = mais FPS e menos distração visual.",
            cost: "high",
          },
          {
            name: "Model/Texture Detail",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Modelos altos ajudam leitura sem custo extremo.",
            cost: "low",
          },
          {
            name: "Shader Detail",
            byTier: { entry: "Baixo", mid: "Baixo", high: "Médio", ultra: "Médio" },
            why: "Shaders altos não ajudam competitivamente.",
            cost: "medium",
          },
          {
            name: "Particle Detail",
            byTier: { entry: "Baixo", mid: "Baixo", high: "Baixo", ultra: "Médio" },
            why: "Partículas baixas melhoram visibilidade em smokes/explodes.",
            cost: "medium",
          },
          {
            name: "Ambient Occlusion",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Médio",
            },
            why: "AO desligado é padrão em configs pro.",
            cost: "medium",
          },
          {
            name: "High Dynamic Range",
            byTier: {
              entry: "Performance",
              mid: "Performance",
              high: "Performance",
              ultra: "Quality",
            },
            why: "HDR Performance é o consenso para FPS.",
            cost: "low",
          },
          {
            name: "FSR",
            byTier: {
              entry: "Performance se precisar",
              mid: "Desligado / Quality",
              high: "Desligado",
              ultra: "Desligado",
            },
            why: "Em CS2, nativo > upscaler salvo GPU fraca.",
            cost: "low",
          },
        ],
      },
      "maximo-sem-perder": {
        summaryHint: "Visual mais limpo sem abrir mão do refresh alto.",
        settings: [
          {
            name: "Multisampling AA",
            byTier: { entry: "4x", mid: "4x MSAA", high: "8x MSAA", ultra: "8x MSAA" },
            why: "AA alto se o hardware segura o Hz alvo.",
            cost: "high",
          },
          {
            name: "Global Shadow Quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Sombras altas com margem de FPS.",
            cost: "high",
          },
          {
            name: "Model/Texture Detail",
            byTier: { entry: "Alto", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Detalhe máximo de modelos.",
            cost: "low",
          },
          {
            name: "Shader Detail",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Shaders altos cabem em refresh estável.",
            cost: "medium",
          },
          {
            name: "Particle Detail",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Partículas altas para fidelidade, se FPS aguentar.",
            cost: "medium",
          },
          {
            name: "Ambient Occlusion",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "AO alto melhora contato sem priorizar competitivo puro.",
            cost: "medium",
          },
          {
            name: "High Dynamic Range",
            byTier: {
              entry: "Quality",
              mid: "Quality",
              high: "Quality",
              ultra: "Quality",
            },
            why: "HDR Quality para imagem mais rica.",
            cost: "low",
          },
          {
            name: "FSR",
            byTier: {
              entry: "Quality",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Desligado",
            },
            why: "Prefira nativo quando possível.",
            cost: "low",
          },
        ],
      },
      "maximo-grafico": {
        summaryHint: "Tudo no máximo — raro em CS2, mas disponível.",
        settings: [
          {
            name: "Multisampling AA",
            byTier: { entry: "8x", mid: "8x MSAA", high: "8x MSAA", ultra: "8x MSAA" },
            why: "AA no teto.",
            cost: "high",
          },
          {
            name: "Global Shadow Quality",
            byTier: { entry: "Alto", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Sombras no teto.",
            cost: "high",
          },
          {
            name: "Model/Texture Detail",
            byTier: { entry: "Alto", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Modelos no teto.",
            cost: "low",
          },
          {
            name: "Shader Detail",
            byTier: { entry: "Alto", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Shaders no teto.",
            cost: "medium",
          },
          {
            name: "Particle Detail",
            byTier: { entry: "Alto", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "Partículas no teto.",
            cost: "medium",
          },
          {
            name: "Ambient Occlusion",
            byTier: { entry: "Alto", mid: "Alto", high: "Alto", ultra: "Alto" },
            why: "AO no teto.",
            cost: "medium",
          },
          {
            name: "High Dynamic Range",
            byTier: {
              entry: "Quality",
              mid: "Quality",
              high: "Quality",
              ultra: "Quality",
            },
            why: "HDR Quality.",
            cost: "low",
          },
          {
            name: "FSR",
            byTier: {
              entry: "Desligado",
              mid: "Desligado",
              high: "Desligado",
              ultra: "Desligado",
            },
            why: "Nativo para máxima nitidez.",
            cost: "low",
          },
        ],
      },
    },
  },
  {
    gameId: "baldurs-gate-3",
    name: "Baldur's Gate 3",
    steamAppId: 1086940,
    demanding: "high",
    genre: "CRPG",
    engine: "Divinity 4.0",
    settingKeys: [
      "Overall Quality",
      "Shadows",
      "Textures",
      "Model Quality",
      "Fog Quality",
      "Illumination",
      "FSR",
      "Crowd Density",
    ],
    citations: [
      {
        id: "pcgw-bg3",
        title: "PCGamingWiki — Baldur's Gate 3",
        kind: "wiki",
        url: "https://www.pcgamingwiki.com/wiki/Baldur%27s_Gate_3",
        note: "Settings oficiais e notas de desempenho.",
      },
      {
        id: "steam-bg3",
        title: "Steam community — BG3 graphics / FSR tips",
        kind: "community",
        url: "https://steamcommunity.com/app/1086940/discussions/",
        note: "FSR, shadows e crowd density são os knobs mais citados.",
      },
    ],
    modes: {
      desempenho: {
        summaryHint: "Overall médio/alto, FSR Quality, crowds médios.",
        settings: [
          {
            name: "Overall Quality",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Preset médio/alto para estabilidade em combates densos.",
            cost: "medium",
          },
          {
            name: "Shadows",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Sombras são custo relevante em atos urbanos.",
            cost: "high",
          },
          {
            name: "Textures",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Texturas sobem com VRAM.",
            cost: "medium",
          },
          {
            name: "Model Quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Modelos altos melhoram NPCs com custo moderado.",
            cost: "medium",
          },
          {
            name: "Fog Quality",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Fog/volumetrics caros em fill-rate.",
            cost: "high",
          },
          {
            name: "Illumination",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Iluminação define o look; corte só se precisar de FPS.",
            cost: "high",
          },
          {
            name: "FSR",
            byTier: {
              entry: "Quality",
              mid: "Quality",
              high: "Quality",
              ultra: "Quality / Off",
            },
            why: "FSR Quality é o consenso para recuperar FPS em BG3.",
            cost: "low",
          },
          {
            name: "Crowd Density",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Crowds altos batem CPU em Baldur's Gate / Lower City.",
            cost: "high",
          },
        ],
      },
      "maximo-sem-perder": {
        summaryHint: "Ultra com FSR Balanced se o alvo for ≥100 Hz.",
        settings: [
          {
            name: "Overall Quality",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Empurra overall e usa FSR para segurar Hz.",
            cost: "high",
          },
          {
            name: "Shadows",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Sombras premium com margem.",
            cost: "high",
          },
          {
            name: "Textures",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Texturas no teto se VRAM permitir.",
            cost: "medium",
          },
          {
            name: "Model Quality",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Modelos no alto/ultra.",
            cost: "medium",
          },
          {
            name: "Fog Quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Ultra", ultra: "Ultra" },
            why: "Fog alto com margem de FPS.",
            cost: "high",
          },
          {
            name: "Illumination",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Iluminação alta define o look cinematográfico.",
            cost: "high",
          },
          {
            name: "FSR",
            byTier: {
              entry: "Balanced",
              mid: "Quality",
              high: "Quality",
              ultra: "Off / Quality",
            },
            why: "Upscaler garante o alvo de Hz.",
            cost: "low",
          },
          {
            name: "Crowd Density",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Crowds altos se CPU aguentar o refresh.",
            cost: "high",
          },
        ],
      },
      "maximo-grafico": {
        summaryHint: "Ultra em tudo; FSR off se a GPU aguentar.",
        settings: [
          {
            name: "Overall Quality",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Teto visual.",
            cost: "extreme",
          },
          {
            name: "Shadows",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Sombras no teto.",
            cost: "high",
          },
          {
            name: "Textures",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Texturas no teto.",
            cost: "medium",
          },
          {
            name: "Model Quality",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Modelos no teto.",
            cost: "medium",
          },
          {
            name: "Fog Quality",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Fog no teto.",
            cost: "high",
          },
          {
            name: "Illumination",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Iluminação no teto.",
            cost: "high",
          },
          {
            name: "FSR",
            byTier: {
              entry: "Quality",
              mid: "Off",
              high: "Off",
              ultra: "Off",
            },
            why: "Nativo quando possível para nitidez máxima.",
            cost: "low",
          },
          {
            name: "Crowd Density",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Cidade/acampamentos no máximo.",
            cost: "high",
          },
        ],
      },
    },
  },
  ...POE2_RDR2_PACKS,
];

export function findPackById(id: string): GameKnowledgePack | undefined {
  return KNOWLEDGE_PACKS.find((p) => p.gameId === id);
}

export function findPackByName(name: string): GameKnowledgePack | undefined {
  const n = name.trim().toLowerCase();
  return KNOWLEDGE_PACKS.find(
    (p) =>
      p.name.toLowerCase() === n ||
      p.name.toLowerCase().includes(n) ||
      n.includes(p.name.toLowerCase()),
  );
}

/** Generic pack when Steam/search finds a game without a deep cache entry. */
export function buildGenericPack(input: {
  id: string;
  name: string;
  steamAppId?: number;
  genre?: string;
}): GameKnowledgePack {
  return {
    gameId: input.id,
    name: input.name,
    steamAppId: input.steamAppId,
    demanding: "medium",
    genre: input.genre ?? "PC",
    engine: "desconhecido",
    settingKeys: [
      "Quality preset",
      "Shadows",
      "Anti-aliasing / Upscaler",
      "Effects / Particles",
      "Textures",
      "Ambient Occlusion",
      "Reflections / Illumination",
      "Draw distance / Foliage",
    ],
    citations: [
      {
        id: "generic-pc-consensus",
        title: "Consenso genérico de guias PC (sombras, AA, upscaler, AO)",
        kind: "guide",
        note: "Pack genérico — sem perfil profundo cacheado para este título ainda.",
      },
      ...(input.steamAppId
        ? [
            {
              id: `steam-store-${input.steamAppId}`,
              title: `Steam Store — ${input.name}`,
              kind: "store" as const,
              url: `https://store.steampowered.com/app/${input.steamAppId}/`,
              note: "Metadados públicos da loja; settings ainda via modelo genérico.",
            },
          ]
        : []),
    ],
    modes: {
      desempenho: {
        summaryHint: `Perfil de desempenho genérico para ${input.name}.`,
        settings: [
          {
            name: "Quality preset",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Preset médio/alto é o ponto de partida padrão em guias PC.",
            cost: "medium",
          },
          {
            name: "Shadows",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Sombras são custo previsível com bom retorno visual.",
            cost: "high",
          },
          {
            name: "Anti-aliasing / Upscaler",
            byTier: {
              entry: "TAA + FSR Quality",
              mid: "TAA + FSR Quality",
              high: "TAA + FSR Quality",
              ultra: "TAA High / DLAA",
            },
            why: "Upscaler recupera FPS em praticamente todo título moderno.",
            cost: "low",
          },
          {
            name: "Effects / Particles",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Efeitos de tela cheia escalam mal sob pressão de FPS.",
            cost: "high",
          },
          {
            name: "Textures",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Texturas altas usam VRAM, não necessariamente FPS.",
            cost: "medium",
          },
          {
            name: "Ambient Occlusion",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "AO é caro em fill-rate; corte ajuda o alvo.",
            cost: "medium",
          },
          {
            name: "Reflections / Illumination",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Iluminação média/alta sem RT quando o alvo é FPS.",
            cost: "high",
          },
          {
            name: "Draw distance / Foliage",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Distância e vegetação batem CPU em mundo aberto.",
            cost: "high",
          },
        ],
      },
      "maximo-sem-perder": {
        summaryHint: `Beleza alta com teto de refresh em ${input.name}.`,
        settings: [
          {
            name: "Quality preset",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Empurra o preset e corta só o que quebra o refresh.",
            cost: "high",
          },
          {
            name: "Shadows",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Sombras premium com margem de FPS.",
            cost: "high",
          },
          {
            name: "Anti-aliasing / Upscaler",
            byTier: {
              entry: "FSR Balanced",
              mid: "FSR Quality",
              high: "FSR Quality",
              ultra: "Quality / Native",
            },
            why: "Upscaler garante o alvo de Hz.",
            cost: "low",
          },
          {
            name: "Effects / Particles",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Efeitos altos cabem se o preset base for estável.",
            cost: "medium",
          },
          {
            name: "Textures",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "VRAM do perfil permite texturas no teto.",
            cost: "medium",
          },
          {
            name: "Ambient Occlusion",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "AO alto melhora contato sombra/objeto.",
            cost: "medium",
          },
          {
            name: "Reflections / Illumination",
            byTier: { entry: "Alto", mid: "Alto", high: "Ultra", ultra: "Ultra" },
            why: "Iluminação alta define o look sem path tracing.",
            cost: "high",
          },
          {
            name: "Crowd / Foliage",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Ajuste fino de CPU para segurar o Hz.",
            cost: "high",
          },
        ],
      },
      "maximo-grafico": {
        summaryHint: `Tudo no máximo em ${input.name}.`,
        settings: [
          {
            name: "Quality preset",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Teto visual do título.",
            cost: "extreme",
          },
          {
            name: "Shadows",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Sem compromisso com frame time.",
            cost: "high",
          },
          {
            name: "Anti-aliasing",
            byTier: { entry: "Máximo", mid: "Máximo", high: "Máximo", ultra: "Máximo" },
            why: "Imagem limpa para screenshots e imersão.",
            cost: "medium",
          },
          {
            name: "Effects / Particles",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Efeitos no teto.",
            cost: "high",
          },
          {
            name: "Textures",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Máxima fidelidade de materiais.",
            cost: "medium",
          },
          {
            name: "Ambient Occlusion",
            byTier: { entry: "Ultra / HBAO+", mid: "Ultra / HBAO+", high: "Ultra / HBAO+", ultra: "Ultra / HBAO+" },
            why: "Contato e profundidade máximos.",
            cost: "medium",
          },
          {
            name: "Reflections / Illumination",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Iluminação e reflexões no topo.",
            cost: "high",
          },
          {
            name: "Crowd / Foliage",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Mundo o mais denso possível.",
            cost: "high",
          },
        ],
      },
    },
  };
}
