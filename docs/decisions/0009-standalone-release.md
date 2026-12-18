# ADR 0009 — Standalone Node release (not static export)

## Status

Accepted (2026-12-17)

## Context

Beta needs a downloadable build. `next export` / static-only hosting cannot run `/api/hardware`, `/api/games/search`, or `/api/recommend`.

## Decision

1. Use Next.js `output: "standalone"` for production builds.
2. `npm run release:pack` stages `.next/standalone` + `.next/static` (+ `public`) into `dist/best-configs4games-<version>-standalone.tar.gz`.
3. Publish that tarball on a GitHub Release tag (e.g. `v0.1.0-beta.1`) with checksum and run instructions.
4. Document Operator path: `PORT=3000 node server.js` (Node 20+).

## Consequences

- Release needs a Node runtime on the host (not a pure CDN zip of HTML).
- Ollama/Groq remain optional env on the host running `server.js`.
