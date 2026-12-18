# Milestone — Beta 1.1 (web rebuild)

**Goal:** Retestable web beta after user rejection of auto-detect + heuristic UI: search + favorites + hybrid public-source recommendations + distinctive brand.

## In scope

- [x] Drop auto game detection from primary UX; type-to-search
- [x] Favorites via localStorage
- [x] Hybrid recommend: public knowledge packs + cache + light interpreter (no GPU LLM)
- [x] Optional free remote AI (Groq) with offline fallback
- [x] Three modes: Desempenho / Máximo sem perder / Máximo gráfico
- [x] Hardware auto-detect when possible
- [x] Redesign: brand mark, favicon, expressive fonts, atmosphere, motion
- [x] Methodology: `AGENTS.md`, `todo.md`, `milestone.md`, `docs/decisions/` (0003, 0004)
- [x] Tests for recommendation core (`npm test`)
- [x] README with how to run + env

## Out of scope (later)

- Native desktop shell (Windows + Linux) — see ADR 0001
- Writing settings into game config files
- Account / cloud sync of favorites
- Auto Steam library discovery (deferred — ADR 0004)
- Heavy local LLM / Ollama

## Definition of done

1. `npm run build` and `npm test` pass
2. Dev server: search → recommend → favorite works without GPU LLM
3. ADRs 0003 + 0004 document the pivot
4. Same PR branch updated for review
