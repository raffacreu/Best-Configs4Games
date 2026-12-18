# ADR 0001 — Web first; desktop later

**Status:** Superseded in part by [0010](0010-electron-desktop-shell.md) (desktop shell shipped)  
**Date:** 2026-12-17

## Context

Best Configs4Games needs to detect hardware, discover games, and recommend graphics settings. The primary user is on CachyOS (Linux). Windows + Linux desktop apps were asked for if low friction.

Constraints for this beta:

- Ship something the user can open quickly
- Beautiful UI is a first-class requirement
- Real local probes (Steam folders, `/proc`, `glxinfo`) matter, but demo stubs must work in cloud/dev sandboxes

## Decision

**Ship a web app (Next.js) as the beta surface.** Defer a packaged desktop app (Tauri or Electron) until:

1. Recommendation quality and game coverage are validated in daily use
2. We need privileged filesystem write access to apply configs reliably across platforms
3. Packaging/signing cost is justified by demand

The web app still runs **local server-side probes** when started on the user’s machine (`npm run dev` / `npm start`), so Linux discovery is not fake-only. In constrained hosts, it falls back to a labeled demo profile.

## Consequences

**Pros**

- Fastest path to a beautiful, shareable beta
- One UI codebase; desktop can wrap the same routes later
- Easy publish/preview for review

**Cons**

- Browser alone cannot deep-scan arbitrary disks without a local backend
- Applying settings into game INIs will need a local agent or desktop shell eventually

## Alternatives considered

| Option | Why not now |
| --- | --- |
| Tauri desktop from day one | Extra packaging, icons, signing; slows beta UI |
| Electron | Heavier; same delay as Tauri for little beta value |
| Pure static site | Cannot probe `/proc` or Steam paths at all |

## Follow-ups

- When applying configs lands, revisit Tauri as a thin shell around this web UI
- Keep platform adapters behind `src/lib/hardware.ts` and `src/lib/games.ts`
