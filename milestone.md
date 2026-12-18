# Milestone — Beta 1 (web)

**Goal:** Ship a usable web beta of Best Configs4Games that a CachyOS user can open, see hardware + games, and get credible recommendations across three modes.

## In scope

- [x] Next.js web UI (pt-BR), distinctive visual direction
- [x] Auto hardware probe (Linux best-effort) + demo fallback
- [x] Game discovery (Steam folders on Linux) + demo library
- [x] Three modes: Desempenho / Máximo sem perder / Máximo gráfico
- [x] At least one deep game profile (Cyberpunk 2077) + catalog generics
- [x] Methodology: `AGENTS.md`, `todo.md`, `milestone.md`, `docs/decisions/`
- [x] Tests for recommendation core (`npm test`)
- [x] README with how to run

## Out of scope (later)

- Native desktop shell (Windows + Linux) — see ADR 0001
- Writing settings into game config files
- Account / cloud sync
- Full multi-game expert database

## Definition of done

1. `npm run build` and `npm test` pass
2. Dev server shows hardware + games + recommendations without manual setup
3. ADR documents web-first decision
4. Branch pushed + PR opened for review
