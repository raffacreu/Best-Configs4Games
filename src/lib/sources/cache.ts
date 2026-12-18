import {
  buildGenericPack,
  findPackById,
  findPackByName,
  KNOWLEDGE_PACKS,
} from "./packs";
import type { GameKnowledgePack, ResolvedKnowledge } from "./types";

type CacheEntry = {
  pack: GameKnowledgePack;
  fetchedAt: string;
};

/** In-memory cache for this Node process (beta). Survives across requests while `npm run dev` is up. */
const memoryCache = new Map<string, CacheEntry>();

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

/** Seed memory cache from bundled public-knowledge packs. */
export function warmSourceCache(): void {
  const now = new Date().toISOString();
  for (const pack of KNOWLEDGE_PACKS) {
    memoryCache.set(pack.gameId, { pack, fetchedAt: now });
  }
}

warmSourceCache();

export function getCachedPack(gameId: string): ResolvedKnowledge | null {
  const hit = memoryCache.get(gameId);
  if (!hit) return null;
  return { pack: hit.pack, fromCache: true, fetchedAt: hit.fetchedAt };
}

export function putCachedPack(pack: GameKnowledgePack): ResolvedKnowledge {
  const fetchedAt = new Date().toISOString();
  memoryCache.set(pack.gameId, { pack, fetchedAt });
  return { pack, fromCache: false, fetchedAt };
}

/**
 * Resolve knowledge for a game: cache → seeded packs → generic fallback.
 * Optional Steam metadata can enrich a generic pack when provided.
 */
export function resolveKnowledge(input: {
  gameId?: string;
  gameName?: string;
  steamAppId?: number;
  genre?: string;
}): ResolvedKnowledge {
  if (input.gameId) {
    const cached = getCachedPack(input.gameId);
    if (cached) return cached;
    const seeded = findPackById(input.gameId);
    if (seeded) return putCachedPack(seeded);
  }

  if (input.gameName) {
    const byName = findPackByName(input.gameName);
    if (byName) {
      const cached = getCachedPack(byName.gameId);
      if (cached) return cached;
      return putCachedPack(byName);
    }
  }

  const id =
    input.gameId ||
    (input.steamAppId ? `steam-${input.steamAppId}` : `search-${slugify(input.gameName ?? "jogo")}`);
  const name = input.gameName ?? id;

  const generic = buildGenericPack({
    id,
    name,
    steamAppId: input.steamAppId,
    genre: input.genre,
  });
  return putCachedPack(generic);
}

export function listCachedGameIds(): string[] {
  return [...memoryCache.keys()];
}
