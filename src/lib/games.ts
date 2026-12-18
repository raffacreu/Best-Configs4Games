import type { DetectedGame, GameCatalogEntry } from "./types";

/** Catalog of games with known, player-recognizable setting names. */
export const GAME_CATALOG: GameCatalogEntry[] = [
  {
    id: "cyberpunk-2077",
    name: "Cyberpunk 2077",
    steamAppId: 1091500,
    genre: "RPG / mundo aberto",
    engine: "REDengine 4 / Path Tracing",
    demanding: "extreme",
    settingKeys: [
      "Preset",
      "Ray Tracing",
      "Path Tracing",
      "DLSS/FSR",
      "Reflexões",
      "Sombras",
      "Crowds",
      "Volumetrics",
    ],
  },
  {
    id: "elden-ring",
    name: "Elden Ring",
    steamAppId: 1245620,
    genre: "Action RPG",
    engine: "FromSoftware",
    demanding: "high",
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
  },
  {
    id: "cs2",
    name: "Counter-Strike 2",
    steamAppId: 730,
    genre: "FPS competitivo",
    engine: "Source 2",
    demanding: "medium",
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
  },
  {
    id: "baldurs-gate-3",
    name: "Baldur's Gate 3",
    steamAppId: 1086940,
    genre: "CRPG",
    engine: "Divinity 4.0",
    demanding: "high",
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
  },
  {
    id: "path-of-exile-2",
    name: "Path of Exile 2",
    steamAppId: 2694490,
    genre: "ARPG",
    engine: "Custom (GGG)",
    demanding: "high",
    settingKeys: [
      "Renderer",
      "Upscale Mode",
      "Dynamic Resolution",
      "Triple-Buffering",
      "Dynamic Culling",
      "Latency Mode",
      "Sun Shadow Quality",
      "Lighting",
      "Number of Lights",
      "Engine Multithreading",
    ],
  },
  {
    id: "red-dead-redemption-2",
    name: "Red Dead Redemption 2",
    steamAppId: 1174180,
    genre: "Mundo aberto / ação",
    engine: "RAGE",
    demanding: "extreme",
    settingKeys: [
      "Graphics API",
      "Upscaler",
      "Shadow Quality",
      "Far Shadow Quality",
      "Water Quality",
      "Volumetrics Quality",
      "Lighting Quality",
      "Grass Level of Detail",
      "Fur Quality",
    ],
  },
];

const DEMO_INSTALLED_IDS = new Set([
  "cyberpunk-2077",
  "path-of-exile-2",
  "red-dead-redemption-2",
  "elden-ring",
  "cs2",
]);

async function listSteamCommonDirs(): Promise<string[]> {
  const home = process.env.HOME;
  if (!home) return [];
  const candidates = [
    `${home}/.local/share/Steam/steamapps/common`,
    `${home}/.steam/steam/steamapps/common`,
    `${home}/.var/app/com.valvesoftware.Steam/data/Steam/steamapps/common`,
  ];
  const { access } = await import("fs/promises");
  const found: string[] = [];
  for (const dir of candidates) {
    try {
      await access(dir);
      found.push(dir);
    } catch {
      /* skip */
    }
  }
  return found;
}

/**
 * Discover installed games (Steam folders / demo).
 * Deferred from primary UX — see ADR 0004. Prefer searchGames() instead.
 */
export async function discoverGames(): Promise<DetectedGame[]> {
  const dirs = await listSteamCommonDirs();
  let installedNames = new Set<string>();

  if (dirs.length > 0) {
    const { readdir } = await import("fs/promises");
    for (const dir of dirs) {
      try {
        const entries = await readdir(dir);
        for (const name of entries) installedNames.add(name.toLowerCase());
      } catch {
        /* skip */
      }
    }
  }

  const steamMatched = GAME_CATALOG.some((game) => {
    if (!game.steamAppId) return false;
    const needle = game.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (const folder of installedNames) {
      const folderNorm = folder.replace(/[^a-z0-9]/g, "");
      if (folderNorm.includes(needle.slice(0, 8)) || needle.includes(folderNorm.slice(0, 8))) {
        return true;
      }
    }
    return false;
  });

  const useDemo = !steamMatched && dirs.length === 0;

  return GAME_CATALOG.map((game) => {
    if (useDemo) {
      return {
        ...game,
        installed: DEMO_INSTALLED_IDS.has(game.id),
        source: "demo" as const,
        installPath: DEMO_INSTALLED_IDS.has(game.id)
          ? `~/Games/demo/${game.id}`
          : undefined,
      };
    }

    const needle = game.name.toLowerCase().replace(/[^a-z0-9]/g, "");
    let matchedPath: string | undefined;
    for (const dir of dirs) {
      for (const folder of installedNames) {
        const folderNorm = folder.replace(/[^a-z0-9]/g, "");
        if (
          folderNorm.includes(needle.slice(0, 8)) ||
          needle.includes(folderNorm.slice(0, 8))
        ) {
          matchedPath = `${dir}/${folder}`;
          break;
        }
      }
      if (matchedPath) break;
    }

    return {
      ...game,
      installed: Boolean(matchedPath) || DEMO_INSTALLED_IDS.has(game.id),
      installPath: matchedPath,
      source: matchedPath ? ("steam" as const) : ("demo" as const),
    };
  });
}

export function getGameById(id: string): GameCatalogEntry | undefined {
  return GAME_CATALOG.find((g) => g.id === id);
}
