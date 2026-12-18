/**
 * Steam Store platforms by AppID (official storefront API).
 * Used to distinguish native Linux vs Proton-likely titles — never invents support.
 */

export type SteamPlatforms = {
  steamAppId: number;
  windows: boolean | null;
  linux: boolean | null;
  mac: boolean | null;
  available: boolean;
  fromCache: boolean;
  fetchedAt: string;
  note: string;
};

type CacheEntry = { data: SteamPlatforms; expiresAt: number };

const cache = new Map<number, CacheEntry>();
const TTL_MS = 6 * 60 * 60 * 1000; // 6h

export function clearSteamPlatformsCache(): void {
  cache.clear();
}

/**
 * Fetch Steam Store platform flags for an AppID.
 * On failure returns available:false — caller treats run mode as unknown.
 */
export async function fetchSteamPlatforms(
  steamAppId: number | null | undefined,
  opts?: { allowNetwork?: boolean },
): Promise<SteamPlatforms> {
  const fetchedAt = new Date().toISOString();
  if (steamAppId == null || !Number.isFinite(steamAppId) || steamAppId <= 0) {
    return {
      steamAppId: 0,
      windows: null,
      linux: null,
      mac: null,
      available: false,
      fromCache: false,
      fetchedAt,
      note: "Sem AppID — não consultamos a Steam Store para plataformas.",
    };
  }

  const cached = cache.get(steamAppId);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, fromCache: true };
  }

  if (opts?.allowNetwork === false) {
    return {
      steamAppId,
      windows: null,
      linux: null,
      mac: null,
      available: false,
      fromCache: false,
      fetchedAt,
      note: "Rede desligada neste teste — modo de execução indeterminado.",
    };
  }

  try {
    const res = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${steamAppId}&filters=platforms`,
      {
        signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/json" },
      },
    );
    if (!res.ok) {
      return {
        steamAppId,
        windows: null,
        linux: null,
        mac: null,
        available: false,
        fromCache: false,
        fetchedAt,
        note: `Steam Store indisponível (HTTP ${res.status}).`,
      };
    }
    const json = (await res.json()) as Record<
      string,
      {
        success?: boolean;
        data?: {
          platforms?: { windows?: boolean; linux?: boolean; mac?: boolean };
        };
      }
    >;
    const entry = json[String(steamAppId)];
    if (!entry?.success || !entry.data?.platforms) {
      return {
        steamAppId,
        windows: null,
        linux: null,
        mac: null,
        available: false,
        fromCache: false,
        fetchedAt,
        note: "Steam Store sem dados de plataforma para este AppID.",
      };
    }
    const p = entry.data.platforms;
    const data: SteamPlatforms = {
      steamAppId,
      windows: Boolean(p.windows),
      linux: Boolean(p.linux),
      mac: Boolean(p.mac),
      available: true,
      fromCache: false,
      fetchedAt,
      note: p.linux
        ? "Steam lista build Linux (nativo disponível na loja)."
        : "Steam não lista build Linux — no Linux o caminho típico é Proton.",
    };
    cache.set(steamAppId, { data, expiresAt: Date.now() + TTL_MS });
    return data;
  } catch {
    return {
      steamAppId,
      windows: null,
      linux: null,
      mac: null,
      available: false,
      fromCache: false,
      fetchedAt,
      note: "Falha ao consultar plataformas na Steam Store.",
    };
  }
}
