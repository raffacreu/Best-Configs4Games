# AGENTS.md — Best Configs4Games

## Product

Web app that auto-detects hardware + installed games and recommends graphics settings in three modes:

1. **Desempenho** — hit a user FPS target
2. **Máximo sem perder** — prettiest settings that still hold 120 / 100 / 60 Hz
3. **Máximo gráfico** — max beauty, ignore FPS

Primary user: CachyOS / Linux gamer. Windows support is designed for later (see `docs/decisions`).

## Stack

- Next.js (App Router) + TypeScript + Tailwind
- Portuguese UI copy (`pt-BR`)
- Recommendation logic in `src/lib/recommend.ts` (pure, testable)
- Hardware / game discovery: Linux probe with demo fallback (`src/lib/hardware.ts`, `src/lib/games.ts`)

## Commands

```bash
npm install
npm run dev      # http://localhost:3000
npm test        # recommendation unit tests
npm run lint
npm run build
```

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

## Methodology files

| File | Role |
| --- | --- |
| `milestone.md` | Current milestone goal / DoD |
| `todo.md` | Working checklist |
| `docs/decisions/` | ADRs |
| `AGENTS.md` | This file |

## Visual direction

> Atelier de performance — deep ink canvas, acid-mint accent, Syne display + IBM Plex body. No purple-indigo SaaS look, no cream+terracotta, no glow spam.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
