/**
 * ProtonDB summary fetch — AppID only.
 * Undocumented public endpoint used by ProtonDB's own frontend.
 * We never scrape free-text launch options from reports into recommendations.
 */

export type ProtonDbSummary = {
  steamAppId: number;
  tier: string | null;
  trendingTier: string | null;
  confidence: string | null;
  score: number | null;
  total: number | null;
  url: string;
  fromCache: boolean;
  fetchedAt: string;
  available: boolean;
  note: string;
};

type CacheEntry = { summary: ProtonDbSummary; expiresAt: number };

const cache = new Map<number, CacheEntry>();
const TTL_MS = 6 * 60 * 60 * 1000; // 6h

const VALVE_PROTON_RUNTIME =
  "https://github.com/ValveSoftware/Proton/blob/master/README.md#runtime-config-options";

export function protondbUrl(appId: number): string {
  return `https://www.protondb.com/app/${appId}/`;
}

export function valveProtonRuntimeDocsUrl(): string {
  return VALVE_PROTON_RUNTIME;
}

/**
 * Fetch ProtonDB tier summary for a Steam AppID.
 * Returns available:false on missing AppID, 404, or network failure — never invents tiers.
 */
export async function fetchProtonDbSummary(
  steamAppId: number | null | undefined,
  opts?: { allowNetwork?: boolean },
): Promise<ProtonDbSummary> {
  const fetchedAt = new Date().toISOString();
  if (steamAppId == null || !Number.isFinite(steamAppId) || steamAppId <= 0) {
    return {
      steamAppId: 0,
      tier: null,
      trendingTier: null,
      confidence: null,
      score: null,
      total: null,
      url: "https://www.protondb.com/",
      fromCache: false,
      fetchedAt,
      available: false,
      note: "Sem Steam AppID confiável — não consultamos ProtonDB e não inventamos flags.",
    };
  }

  const cached = cache.get(steamAppId);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.summary, fromCache: true };
  }

  const url = protondbUrl(steamAppId);
  if (opts?.allowNetwork === false) {
    return {
      steamAppId,
      tier: null,
      trendingTier: null,
      confidence: null,
      score: null,
      total: null,
      url,
      fromCache: false,
      fetchedAt,
      available: false,
      note: "Rede desligada neste teste — link ProtonDB disponível; campo de launch options vazio.",
    };
  }

  try {
    const res = await fetch(
      `https://www.protondb.com/api/v1/reports/summaries/${steamAppId}.json`,
      {
        signal: AbortSignal.timeout(5000),
        headers: { Accept: "application/json" },
      },
    );
    if (res.status === 404) {
      const summary: ProtonDbSummary = {
        steamAppId,
        tier: null,
        trendingTier: null,
        confidence: null,
        score: null,
        total: 0,
        url,
        fromCache: false,
        fetchedAt,
        available: true,
        note: "ProtonDB sem relatos comunitários ainda — leia a página; não sugerimos flags.",
      };
      cache.set(steamAppId, { summary, expiresAt: Date.now() + TTL_MS });
      return summary;
    }
    if (!res.ok) {
      return {
        steamAppId,
        tier: null,
        trendingTier: null,
        confidence: null,
        score: null,
        total: null,
        url,
        fromCache: false,
        fetchedAt,
        available: false,
        note: `ProtonDB indisponível (HTTP ${res.status}). Campo de launch options vazio; use o link.`,
      };
    }
    const data = (await res.json()) as {
      tier?: string;
      trendingTier?: string;
      confidence?: string;
      score?: number;
      total?: number;
    };
    const summary: ProtonDbSummary = {
      steamAppId,
      tier: data.tier ?? null,
      trendingTier: data.trendingTier ?? null,
      confidence: data.confidence ?? null,
      score: typeof data.score === "number" ? data.score : null,
      total: typeof data.total === "number" ? data.total : null,
      url,
      fromCache: false,
      fetchedAt,
      available: true,
      note: "Resumo de tier comunitário apenas — não copiamos linhas de relatos para as opções de lançamento.",
    };
    cache.set(steamAppId, { summary, expiresAt: Date.now() + TTL_MS });
    return summary;
  } catch {
    return {
      steamAppId,
      tier: null,
      trendingTier: null,
      confidence: null,
      score: null,
      total: null,
      url,
      fromCache: false,
      fetchedAt,
      available: false,
      note: "Falha ao consultar ProtonDB. Campo de launch options vazio; consulte o link manualmente.",
    };
  }
}

/** Test helper: clear in-memory cache. */
export function clearProtonDbCache(): void {
  cache.clear();
}
