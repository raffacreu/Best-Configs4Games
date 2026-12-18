import type { FavoriteGame, GameSearchHit } from "./types";

const STORAGE_KEY = "bcg:favorites:v1";

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadFavorites(): FavoriteGame[] {
  if (!canUseStorage()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FavoriteGame[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((f) => f && typeof f.id === "string" && typeof f.name === "string");
  } catch {
    return [];
  }
}

function saveFavorites(list: FavoriteGame[]): void {
  if (!canUseStorage()) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

export function isFavorite(id: string, list?: FavoriteGame[]): boolean {
  const favs = list ?? loadFavorites();
  return favs.some((f) => f.id === id);
}

export function toggleFavorite(game: GameSearchHit | FavoriteGame): FavoriteGame[] {
  const current = loadFavorites();
  const exists = current.find((f) => f.id === game.id);
  let next: FavoriteGame[];
  if (exists) {
    next = current.filter((f) => f.id !== game.id);
  } else {
    next = [
      {
        id: game.id,
        name: game.name,
        steamAppId: game.steamAppId,
        genre: "genre" in game ? game.genre : undefined,
        demanding: "demanding" in game ? game.demanding : undefined,
        savedAt: new Date().toISOString(),
      },
      ...current,
    ];
  }
  saveFavorites(next);
  return next;
}

export function favoriteToHit(fav: FavoriteGame): GameSearchHit {
  return {
    id: fav.id,
    name: fav.name,
    steamAppId: fav.steamAppId,
    genre: fav.genre,
    demanding: fav.demanding,
    source: "favorite",
  };
}
