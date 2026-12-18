# ADR 0004 — Type-to-search + favorites; defer auto game detection

**Status:** Accepted  
**Date:** 2026-12-17

## Context

Auto-detecting installed games (Steam folders) was unreliable in the beta UX and not what the user wanted to lead with. They asked to type a game name, search/recommend from that, and save favorites for later.

## Decision

1. **Primary game entry:** search field → `/api/games/search?q=` (local knowledge catalog + Steam storesearch).
2. **Favorites:** client `localStorage` (`bcg:favorites:v1`) — enough for beta; no account.
3. **Auto discovery of installed games:** deferred. `GET /api/games` returns `{ deferred: true }`. Hardware auto-detect stays.

## Consequences

- Clear search UX on the hero
- Favorites reopen without retyping
- Steam/library scanning can return later without blocking the beta
