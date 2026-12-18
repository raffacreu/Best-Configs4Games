# ADR 0003 — Public sources + cache + light AI (no GPU LLM)

**Status:** Accepted  
**Date:** 2026-12-17  
**Supersedes (partially):** [0002](0002-recommendation-model.md) hand-authored heuristics as the *primary* path

## Context

The first beta used hand-authored local heuristics as the main recommendation path. User feedback: that felt thin, and any path that needs a heavy local LLM (Ollama / large VRAM) excludes people with GPUs under 8 GB VRAM.

## Decision

1. **Primary knowledge** comes from **public sources documented in seeded knowledge packs** (`src/lib/sources/packs.ts`), cached in process memory (`src/lib/sources/cache.ts`). Citations include Digital Foundry–style RT cost consensus, PCGamingWiki setting names, and Steam community preset talk — synthesized into structured packs, not live HTML scrapes in this beta.
2. **Live public enrichment (optional):** Steam Store `storesearch` (no API key) for type-to-search hits beyond the seeded catalog.
3. **Light interpretation layer** (`src/lib/ai/interpret.ts`):
   - **Default:** CPU-only structured interpreter that shapes pack baselines by hardware tier, target FPS, and VRAM (&lt;8 GB rules).
   - **Optional local:** Ollama (CPU-first via `OLLAMA_NUM_GPU=0`) when `BCG_USE_OLLAMA` / `OLLAMA_MODEL` is set — see [0005](0005-ollama-optional-fps-estimate.md).
   - **Optional remote:** free Groq (`llama-3.1-8b-instant`) when `GROQ_API_KEY` is set. Never required.
4. **Do not** require Ollama, local GPU LLMs, or paid APIs for the app to work. Offline/demo always falls back to cached packs + structured interpreter.

## Sources documented in packs (examples)

| Source class | Role |
| --- | --- |
| Digital Foundry–style analyses | Relative cost of RT / path tracing / upscalers |
| PCGamingWiki | Official setting names and PC quirks |
| Steam community discussions | Common performance cuts (crowds, shadows, AO) |
| Steam Store API | Game identity for search (not settings text) |

## Consequences

- Recommendations cite sources in the UI (`result.sources`)
- New games without a deep pack still get a **generic** structured pack
- Expanding coverage = add/edit packs + citations, not train a local model
- Optional Groq improves phrasing/selection when keyed; zero cost path remains default

## Follow-ups

- Periodic refresh jobs for packs from curated public dumps
- Optional second free remote (e.g. Gemini free tier) behind the same interface
