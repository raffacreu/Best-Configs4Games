# ADR 0010 — Electron desktop shell (Windows + Linux)

**Status:** Accepted  
**Date:** 2026-12-17

## Context

Rafael approved a real desktop window (not browser-only) for Windows and Linux, plus installers for popular Linux distros. The product UI remains the Next.js App Router app with API routes (hardware probe, search, recommend, Steam advice). ADR 0001 deferred desktop packaging; that deferral is lifted for beta desktop installers.

## Decision

**Ship an Electron shell that starts the Next.js `output: "standalone"` server on loopback and loads it in a BrowserWindow.**

- Prefer Electron over Tauri for this milestone because the UI already needs a Node runtime for APIs; bundling Chromium + spawning the standalone server with `ELECTRON_RUN_AS_NODE` is the fastest reliable path without a Rust toolchain.
- Keep one UI codebase (`src/`). Desktop is a thin host, not a rewrite.
- Package with `electron-builder`:
  - Linux: AppImage, `.deb`, `.rpm` (CI), Arch AUR-ready `packaging/arch/PKGBUILD` (+ local `.pkg.tar.zst` when `makepkg` works)
  - Windows: NSIS `.exe` installer + portable `.exe` (CI `windows-latest`; optional wine cross-build)
- Hardware probe: deep Linux path unchanged; Windows uses PowerShell/CIM + optional `nvidia-smi` (best-effort). Ollama/Groq remain optional env-based. Steam advice already branches on platform.

## Consequences

**Pros**

- Native window on both OSes without duplicating the recommend/search UI
- Distro installers users actually click
- Same APIs as `npm start` / standalone tarball

**Cons**

- Heavier than Tauri (~100MB+ Electron runtime)
- Code signing still unsigned in beta (SmartScreen / Gatekeeper friction later)

## Alternatives considered

| Option | Why not now |
| --- | --- |
| Tauri 2 + sidecar Node | Needs Rust; same Node payload; slower to land installers this week |
| Pure web + browser | Rejected by product ask — need a desktop window + installers |
| Rewrite UI in native toolkit | Duplicates Studio/recommend; out of beta scope |

## Follow-ups

- Optional: migrate shell to Tauri once apply-to-game-config needs a thinner host
- Code signing + notarization for Windows/macOS when demand justifies it
- Feed Windows refresh-Hz / Vulkan when cheap probes exist
