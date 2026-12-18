# AGENTS.md — Best Configs4Games

## Product

Web app that recommends graphics settings from **typed game search** + detected hardware, in three modes:

1. **Desempenho** — hit a user FPS target
2. **Máximo sem perder** — prettiest settings that still hold 120 / 100 / 60 Hz
3. **Máximo gráfico** — max beauty, ignore FPS

Primary user: CachyOS / Linux gamer. Windows support is designed for later (see `docs/decisions`).

**Beta UX (post-feedback):** no auto game detection in the UI. User searches by name, can **favorite** games (localStorage), and gets recommendations from **public sources + cache** with a **light** interpreter — never a heavy local LLM / no Ollama requirement. GPUs under 8 GB VRAM must still use the app.

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Portuguese UI copy (`pt-BR`)
- Hybrid recommend: `src/lib/sources/*` + `src/lib/ai/interpret.ts` + `src/lib/recommend.ts`
- FPS estimate: `src/lib/ai/fps-estimate.ts` (heuristic, labeled “não medido”)
- Search: `src/lib/search.ts` → `/api/games/search`
- Hardware probe: distro, driver, GPU/VRAM, CPU, resolution, Hz, Vulkan (`src/lib/hardware.ts`) — no neofetch paste / no PII
- Covers: Steam CDN via `src/lib/covers.ts`
- Linux + Vulkan: prefer Vulkan for PoE2/RDR2 when probe confirms it (never invent DX12 on Linux)
- Graphics menus: PoE2/RDR2 packs use verified in-game names/sections/validValues (ADR 0007); do not invent options; RTX → DLSS Super Resolution when the title supports it (no DLSS 4.x / Frame Gen inferred from GPU alone)
- Steam init (any searched game): `src/lib/steam/*` — AppID → ProtonDB + Steam platforms cache; default Launch Options **empty**; selectable/copyable options by objective (PROTON_LOG temp diagnostic, MangoHud if probed, verified AppID argv). Distinguishes Proton / native / unknown. Never auto-copy ProtonDB free-text; never execute; never invent FPS gains (ADR 0008).
- Optional local AI: Ollama CPU-first (`BCG_USE_OLLAMA`, `OLLAMA_MODEL`, `OLLAMA_NUM_GPU=0`)
- Optional free remote AI: `GROQ_API_KEY` (Groq); graceful offline fallback
- Showcase packs: Cyberpunk, **Path of Exile 2**, **Red Dead Redemption 2**, plus Elden Ring / CS2 / BG3

## Commands

```bash
npm install
npm run dev      # http://localhost:3000 (or -p 3001)
npm test        # recommendation unit tests
npm run lint
npm run build         # production (standalone)
npm run release:pack  # tarball in dist/ for GitHub Release
```

Optional: copy `.env.example` → `.env.local` and set `GROQ_API_KEY` for the free remote interpreter.

Release: Next `output: "standalone"` — Node 20+ server (`PORT=3000 node server.js`). Not a static export (APIs need runtime).

## Agent skills

Use playbooks from the personal skills repo [`skills-rafael`](https://github.com/raffacreu/skills-rafael) when available locally (e.g. `/agent/repos/skills-rafael` or `~/Projects/skills-rafael`):

- UI craft: `anti-ai-ui`, `visual-direction`, `typography-color`, `spacing-rhythm`, `layout-flex`
- Product UI: `ui-slice`, `mobile-first-pass`, `ui-states-pass`, `a11y-pass`, `ui-copy`, `product-flow-ux`
- Quality: `verify-before-done`, `security-pass`, `pr-review`

Do **not** copy skill text into this repo.

## Never do

- Commit secrets, tokens, or real `.env` values
- Deploy or force-push `main` without explicit user ask
- Invent Windows-native installers in this beta unless scoped
- Fake “AI chatbot” chrome — this is a config tool, not a chat product
- Require Ollama / local GPU LLM / paid API for core recommendations

## Methodology files

| File | Role |
| --- | --- |
| `milestone.md` | Current milestone goal / DoD |
| `todo.md` | Working checklist |
| `docs/decisions/` | ADRs |
| `AGENTS.md` | This file |

## Visual direction

> Bancada de FPS — asphalt canvas, signal-yellow accent, cool steel secondary, Bebas Neue display + Outfit body + JetBrains Mono. Gauge “4” brand mark. No purple-indigo SaaS look, no cream+terracotta, no glow spam, no card-heavy hero.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
