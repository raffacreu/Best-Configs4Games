import { KNOWLEDGE_PACKS } from "./sources/packs";
import type { GameSearchHit } from "./types";

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function scoreName(query: string, name: string): number {
  const q = normalize(query);
  const n = normalize(name);
  if (!q) return 0;
  if (n === q) return 100;
  if (n.startsWith(q)) return 80;
  if (n.includes(q)) return 60;
  const qTokens = q.split(" ");
  const hits = qTokens.filter((t) => n.includes(t)).length;
  return hits > 0 ? 20 + hits * 10 : 0;
}

type SteamStoreItem = {
  id: number;
  name: string;
  tiny_image?: string;
};

/**
 * Search local knowledge catalog + optional Steam Store public API.
 * No API key required for Steam storesearch.
 */
export async function searchGames(
  query: string,
  opts?: { includeSteam?: boolean; limit?: number },
): Promise<GameSearchHit[]> {
  const q = query.trim();
  if (q.length < 1) return [];

  const limit = opts?.limit ?? 12;
  const includeSteam = opts?.includeSteam !== false;

  const catalogHits: Array<GameSearchHit & { _score: number }> = KNOWLEDGE_PACKS.map(
    (pack) => ({
      id: pack.gameId,
      name: pack.name,
      steamAppId: pack.steamAppId,
      genre: pack.genre,
      engine: pack.engine,
      demanding: pack.demanding,
      settingKeys: pack.settingKeys,
      source: "catalog" as const,
      _score: scoreName(q, pack.name),
    }),
  ).filter((h) => h._score > 0);

  catalogHits.sort((a, b) => b._score - a._score);

  const byId = new Map<string, GameSearchHit & { _score?: number }>();
  for (const hit of catalogHits) {
    byId.set(hit.id, hit);
  }

  if (includeSteam) {
    try {
      const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(q)}&l=portuguese&cc=BR`;
      const res = await fetch(url, {
        signal: AbortSignal.timeout(4000),
        headers: { Accept: "application/json" },
        next: { revalidate: 3600 },
      });
      if (res.ok) {
        const data = (await res.json()) as { items?: SteamStoreItem[] };
        for (const item of data.items ?? []) {
          if (!item?.id || !item?.name) continue;
          const id = `steam-${item.id}`;
          const existing = [...byId.values()].find(
            (h) => h.steamAppId === item.id || normalize(h.name) === normalize(item.name),
          );
          if (existing) {
            if (!existing.steamAppId) existing.steamAppId = item.id;
            continue;
          }
          byId.set(id, {
            id,
            name: item.name,
            steamAppId: item.id,
            source: "steam",
            _score: scoreName(q, item.name) || 40,
          });
        }
      }
    } catch {
      /* offline / blocked — catalog-only is fine */
    }
  }

  return [...byId.values()]
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0))
    .slice(0, limit)
    .map(({ _score: _ignored, ...hit }) => hit);
}
