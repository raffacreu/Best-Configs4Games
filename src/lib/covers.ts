/** Steam CDN artwork — public store assets keyed by app id. */
export function steamCoverUrl(steamAppId?: number): string | null {
  if (!steamAppId) return null;
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamAppId}/library_600x900.jpg`;
}

export function steamHeroUrl(steamAppId?: number): string | null {
  if (!steamAppId) return null;
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamAppId}/library_hero.jpg`;
}

export function steamCapsuleUrl(steamAppId?: number): string | null {
  if (!steamAppId) return null;
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamAppId}/capsule_616x353.jpg`;
}
