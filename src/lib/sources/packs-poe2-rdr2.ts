import type { GameKnowledgePack } from "./types";

/** Path of Exile 2 + Red Dead Redemption 2 — demo/search showcase packs. */
export const POE2_RDR2_PACKS: GameKnowledgePack[] = [
  {
    gameId: "path-of-exile-2",
    name: "Path of Exile 2",
    steamAppId: 2694490,
    demanding: "high",
    genre: "ARPG",
    engine: "Custom (GGG)",
    settingKeys: [
      "Renderer",
      "Dynamic Resolution / Upscaler",
      "Shadow Quality",
      "Texture Quality",
      "Water Quality",
      "Lighting",
      "Number of Lights",
      "Engine Multithreading",
    ],
    citations: [
      {
        id: "pcgw-poe2",
        title: "PCGamingWiki — Path of Exile 2",
        kind: "wiki",
        url: "https://www.pcgamingwiki.com/wiki/Path_of_Exile_2",
        note: "Nomes de settings e opções de renderer no cliente PC.",
      },
      {
        id: "steam-poe2",
        title: "Steam community — PoE2 performance / upscaler tips",
        kind: "community",
        url: "https://steamcommunity.com/app/2694490/discussions/",
        note: "Sombras, lights e dynamic resolution são os cortes mais citados em mapas densos.",
      },
      {
        id: "steam-store-poe2",
        title: "Steam Store — Path of Exile 2",
        kind: "store",
        url: "https://store.steampowered.com/app/2694490/",
        note: "Metadados públicos da loja.",
      },
    ],
    modes: {
      desempenho: {
        summaryHint:
          "ARPG estável: shadows/lights médios, upscaler Quality/Balanced, multithreading on.",
        settings: [
          {
            name: "Renderer",
            byTier: {
              entry: "Vulkan (Linux)",
              mid: "Vulkan (Linux)",
              high: "Vulkan (Linux)",
              ultra: "Vulkan (Linux)",
            },
            why: "No Linux/CachyOS com Vulkan disponível, prefira Vulkan — não sugerimos DX12 genérico.",
            cost: "low",
          },
          {
            name: "Dynamic Resolution / Upscaler",
            byTier: {
              entry: "Dynamic Resolution / FSR Performance",
              mid: "FSR Quality",
              high: "FSR Quality",
              ultra: "Off / Quality",
            },
            why: "Dynamic res / FSR recupera FPS em mapas com muitas skills.",
            cost: "low",
          },
          {
            name: "Shadow Quality",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Sombras altas escalam mal em fights densos — corte clássico de desempenho.",
            cost: "high",
          },
          {
            name: "Texture Quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Texturas sobem com VRAM sem custo de FPS proporcional.",
            cost: "medium",
          },
          {
            name: "Water Quality",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Água/reflexos caros em fill-rate em alguns biomas.",
            cost: "medium",
          },
          {
            name: "Lighting",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Lighting médio/alto equilibra leitura de skills e custo.",
            cost: "high",
          },
          {
            name: "Number of Lights",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Lights extras batem GPU em packs; reduzir estabiliza 1% lows.",
            cost: "high",
          },
          {
            name: "Engine Multithreading",
            byTier: {
              entry: "Ligado",
              mid: "Ligado",
              high: "Ligado",
              ultra: "Ligado",
            },
            why: "Multithreading on é quase universal nas dicas de performance PoE2.",
            cost: "low",
          },
        ],
      },
      "maximo-sem-perder": {
        summaryHint: "Visual alto com teto de refresh; FSR Balanced se alvo ≥100 Hz.",
        settings: [
          {
            name: "Renderer",
            byTier: {
              entry: "Vulkan (Linux)",
              mid: "Vulkan (Linux)",
              high: "Vulkan (Linux)",
              ultra: "Vulkan (Linux)",
            },
            why: "Mantenha Vulkan no Linux quando o launcher expuser a opção.",
            cost: "low",
          },
          {
            name: "Dynamic Resolution / Upscaler",
            byTier: {
              entry: "FSR Balanced",
              mid: "FSR Quality",
              high: "FSR Quality",
              ultra: "Off / Quality",
            },
            why: "Upscaler garante o alvo de Hz em mapas densos.",
            cost: "low",
          },
          {
            name: "Shadow Quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Sombras altas com margem de FPS.",
            cost: "high",
          },
          {
            name: "Texture Quality",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Texturas no teto se VRAM permitir.",
            cost: "medium",
          },
          {
            name: "Water Quality",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Água alta com margem.",
            cost: "medium",
          },
          {
            name: "Lighting",
            byTier: { entry: "Alto", mid: "Alto", high: "Ultra", ultra: "Ultra" },
            why: "Lighting alto define o look de skills/ambientes.",
            cost: "high",
          },
          {
            name: "Number of Lights",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Mais lights se o refresh aguentar.",
            cost: "high",
          },
          {
            name: "Engine Multithreading",
            byTier: {
              entry: "Ligado",
              mid: "Ligado",
              high: "Ligado",
              ultra: "Ligado",
            },
            why: "Mantém CPU aproveitada.",
            cost: "low",
          },
        ],
      },
      "maximo-grafico": {
        summaryHint: "Teto visual PoE2 — FPS é consequência.",
        settings: [
          {
            name: "Renderer",
            byTier: {
              entry: "Vulkan (Linux)",
              mid: "Vulkan (Linux)",
              high: "Vulkan (Linux)",
              ultra: "Vulkan (Linux)",
            },
            why: "Vulkan no teto visual em Linux.",
            cost: "low",
          },
          {
            name: "Dynamic Resolution / Upscaler",
            byTier: {
              entry: "Quality",
              mid: "Off",
              high: "Off",
              ultra: "Off",
            },
            why: "Nativo quando a GPU aguentar para nitidez máxima.",
            cost: "low",
          },
          {
            name: "Shadow Quality",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Sombras no teto.",
            cost: "extreme",
          },
          {
            name: "Texture Quality",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Texturas no teto.",
            cost: "medium",
          },
          {
            name: "Water Quality",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Água no teto.",
            cost: "high",
          },
          {
            name: "Lighting",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Lighting no teto.",
            cost: "extreme",
          },
          {
            name: "Number of Lights",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Máximo de lights.",
            cost: "extreme",
          },
          {
            name: "Engine Multithreading",
            byTier: {
              entry: "Ligado",
              mid: "Ligado",
              high: "Ligado",
              ultra: "Ligado",
            },
            why: "Multithreading on.",
            cost: "low",
          },
        ],
      },
    },
    fpsHints: {
      desempenho: {
        entry: "50–80 FPS",
        mid: "75–110 FPS",
        high: "100–140 FPS",
        ultra: "120–165 FPS",
      },
      "maximo-sem-perder": {
        entry: "45–70 FPS",
        mid: "70–100 FPS",
        high: "90–120 FPS",
        ultra: "100–144 FPS",
      },
      "maximo-grafico": {
        entry: "30–50 FPS",
        mid: "40–60 FPS",
        high: "50–75 FPS",
        ultra: "60–90 FPS",
      },
    },
  },
  {
    gameId: "red-dead-redemption-2",
    name: "Red Dead Redemption 2",
    steamAppId: 1174180,
    demanding: "extreme",
    genre: "Mundo aberto / ação",
    engine: "RAGE",
    settingKeys: [
      "Graphics API",
      "Quality preset",
      "Textures",
      "Shadows",
      "Far Shadow",
      "Water quality",
      "Volumetrics / Fog",
      "MSAA / TAA / FSR",
      "Geometry / Tree quality",
      "Grass / Fur",
    ],
    citations: [
      {
        id: "pcgw-rdr2",
        title: "PCGamingWiki — Red Dead Redemption 2",
        kind: "wiki",
        url: "https://www.pcgamingwiki.com/wiki/Red_Dead_Redemption_2",
        note: "Nomes oficiais de settings RAGE e quirks de PC.",
      },
      {
        id: "df-rdr2",
        title: "Digital Foundry — RDR2 PC analysis (shadows / volumetric cost)",
        kind: "review",
        url: "https://www.digitalfoundry.net/",
        note: "Far shadows, volumetrics e grass/fur são vilões clássicos de FPS.",
      },
      {
        id: "steam-rdr2",
        title: "Steam community — RDR2 optimal settings",
        kind: "community",
        url: "https://steamcommunity.com/app/1174180/discussions/",
        note: "Presets comunitários cortam MSAA, far shadows e water reflections primeiro.",
      },
    ],
    modes: {
      desempenho: {
        summaryHint:
          "Mundo aberto estável: corte far shadows / volumetrics / MSAA; FSR Quality; texturas conforme VRAM.",
        settings: [

          {
            name: "Graphics API",
            byTier: {
              entry: "Vulkan (Linux)",
              mid: "Vulkan (Linux)",
              high: "Vulkan (Linux)",
              ultra: "Vulkan (Linux)",
            },
            why: "RDR2 no Linux (Proton/native paths): prefira Vulkan quando suportado; não inventamos DX12 como default aqui.",
            cost: "low",
          },
          {
            name: "Quality preset",
            byTier: { entry: "Médio", mid: "Médio / Favor Performance", high: "Alto", ultra: "Alto" },
            why: "Preset médio/alto é o ponto de partida comunitário para FPS jogável.",
            cost: "medium",
          },
          {
            name: "Textures",
            byTier: { entry: "Médio (half/full)", mid: "Alto (full)", high: "Ultra (full)", ultra: "Ultra (full)" },
            why: "Texturas RDR2 são famintas por VRAM; ajuste ao orçamento.",
            cost: "medium",
          },
          {
            name: "Shadows",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Sombras altas custam; médio/alto é sweet spot citado em guias.",
            cost: "high",
          },
          {
            name: "Far Shadow",
            byTier: { entry: "Baixo", mid: "Baixo / Médio", high: "Médio", ultra: "Médio" },
            why: "Far shadows são um dos maiores vilões DF/comunidade — corte primeiro.",
            cost: "extreme",
          },
          {
            name: "Water quality",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Água/reflexões caras em rios; médio/alto no desempenho.",
            cost: "high",
          },
          {
            name: "Volumetrics / Fog",
            byTier: { entry: "Baixo", mid: "Médio", high: "Médio", ultra: "Alto" },
            why: "Volumetrics/fog pesam fill-rate; reduzir estabiliza forests.",
            cost: "extreme",
          },
          {
            name: "MSAA / TAA / FSR",
            byTier: {
              entry: "TAA + FSR Quality",
              mid: "TAA + FSR Quality",
              high: "TAA / FSR Quality",
              ultra: "TAA High",
            },
            why: "Evite MSAA alto; FSR/TAA é o consenso para recuperar FPS.",
            cost: "low",
          },
          {
            name: "Geometry / Tree / Grass / Fur",
            byTier: { entry: "Baixo / Médio", mid: "Médio", high: "Médio / Alto", ultra: "Alto" },
            why: "Vegetação e fur batem CPU+GPU no open world.",
            cost: "high",
          },
        ],
      },
      "maximo-sem-perder": {
        summaryHint: "Beleza alta sob o Hz alvo; far shadows e MSAA sob controle.",
        settings: [

          {
            name: "Graphics API",
            byTier: {
              entry: "Vulkan (Linux)",
              mid: "Vulkan (Linux)",
              high: "Vulkan (Linux)",
              ultra: "Vulkan (Linux)",
            },
            why: "RDR2 no Linux (Proton/native paths): prefira Vulkan quando suportado; não inventamos DX12 como default aqui.",
            cost: "low",
          },
          {
            name: "Quality preset",
            byTier: { entry: "Alto", mid: "Alto / Favor Quality", high: "Ultra", ultra: "Ultra" },
            why: "Empurra preset e corta só o que quebra o refresh.",
            cost: "high",
          },
          {
            name: "Textures",
            byTier: { entry: "Alto", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Texturas no teto se VRAM permitir.",
            cost: "medium",
          },
          {
            name: "Shadows",
            byTier: { entry: "Alto", mid: "Alto", high: "Ultra", ultra: "Ultra" },
            why: "Sombras premium com margem.",
            cost: "high",
          },
          {
            name: "Far Shadow",
            byTier: { entry: "Médio", mid: "Médio", high: "Alto", ultra: "Alto" },
            why: "Far shadows sobem só se o alvo de Hz sobrar.",
            cost: "extreme",
          },
          {
            name: "Water quality",
            byTier: { entry: "Alto", mid: "Alto", high: "Ultra", ultra: "Ultra" },
            why: "Água alta com margem.",
            cost: "high",
          },
          {
            name: "Volumetrics / Fog",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Volumetrics altos vendem atmosfera se o FPS aguentar.",
            cost: "extreme",
          },
          {
            name: "MSAA / TAA / FSR",
            byTier: {
              entry: "FSR Balanced",
              mid: "FSR Quality",
              high: "TAA / FSR Quality",
              ultra: "TAA High",
            },
            why: "Upscaler/TAA segura o Hz; MSAA alto continua caro.",
            cost: "low",
          },
          {
            name: "Geometry / Tree / Grass / Fur",
            byTier: { entry: "Médio", mid: "Alto", high: "Alto", ultra: "Ultra" },
            why: "Vegetação alta com ajuste fino de CPU.",
            cost: "high",
          },
        ],
      },
      "maximo-grafico": {
        summaryHint: "Teto RAGE — screenshot mode; FPS é consequência.",
        settings: [

          {
            name: "Graphics API",
            byTier: {
              entry: "Vulkan (Linux)",
              mid: "Vulkan (Linux)",
              high: "Vulkan (Linux)",
              ultra: "Vulkan (Linux)",
            },
            why: "RDR2 no Linux (Proton/native paths): prefira Vulkan quando suportado; não inventamos DX12 como default aqui.",
            cost: "low",
          },
          {
            name: "Quality preset",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Teto visual do título.",
            cost: "extreme",
          },
          {
            name: "Textures",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Texturas no teto (VRAM permitindo).",
            cost: "medium",
          },
          {
            name: "Shadows",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Sombras no teto.",
            cost: "extreme",
          },
          {
            name: "Far Shadow",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Far shadows no teto — caro e aceito neste modo.",
            cost: "extreme",
          },
          {
            name: "Water quality",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Água no teto.",
            cost: "extreme",
          },
          {
            name: "Volumetrics / Fog",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Volumetrics no teto.",
            cost: "extreme",
          },
          {
            name: "MSAA / TAA / FSR",
            byTier: {
              entry: "TAA High / MSAA se VRAM sobrar",
              mid: "TAA High / MSAA 2x",
              high: "MSAA 4x / TAA",
              ultra: "MSAA 4x / TAA",
            },
            why: "AA máximo para imagem limpa.",
            cost: "high",
          },
          {
            name: "Geometry / Tree / Grass / Fur",
            byTier: { entry: "Ultra", mid: "Ultra", high: "Ultra", ultra: "Ultra" },
            why: "Mundo o mais denso possível.",
            cost: "extreme",
          },
        ],
      },
    },
    fpsHints: {
      desempenho: {
        entry: "40–60 FPS",
        mid: "55–80 FPS",
        high: "70–100 FPS",
        ultra: "90–120 FPS",
      },
      "maximo-sem-perder": {
        entry: "35–55 FPS",
        mid: "50–70 FPS",
        high: "65–95 FPS",
        ultra: "80–110 FPS",
      },
      "maximo-grafico": {
        entry: "25–40 FPS",
        mid: "30–45 FPS",
        high: "40–55 FPS",
        ultra: "50–70 FPS",
      },
    },
  },
];
