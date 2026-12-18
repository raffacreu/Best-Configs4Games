# ADR 0005 — Optional Ollama (CPU-first) + honest FPS estimate

**Status:** Accepted  
**Date:** 2026-12-17  
**Amends:** [0003](0003-hybrid-sources-light-ai.md)

## Context

Users want an optional local LLM path and a clearer FPS number per config, without requiring GPU VRAM for the model (VRAM should stay available for the game).

## Decision

1. **Optional Ollama interpreter** (`src/lib/ai/ollama.ts`), opt-in via `BCG_USE_OLLAMA=1` and/or `OLLAMA_MODEL`.
   - Default `OLLAMA_NUM_GPU=0` → **CPU-only**.
   - Small model default: `qwen2.5:0.5b`.
   - GPU layer offload (`OLLAMA_NUM_GPU>0`) is optional for benches / quality; **never required**.
   - If Ollama is down or JSON is bad → structured interpreter (unchanged).
2. Interpreter priority: **Ollama (if enabled+reachable) → Groq (if keyed) → structured**.
3. **FPS estimate** (`src/lib/ai/fps-estimate.ts`, method `heuristic-settings-v1`):
   - Band from hardware tier, game demand, recommended setting costs, upscaler.
   - UI label: **“Estimativa (não medido)”** — not a measurement.
4. Showcase knowledge packs include **Path of Exile 2** and **Red Dead Redemption 2** (plus existing titles).

## Consequences

- App still works with zero LLM (structured + packs).
- Local quality/latency depends on host CPU; tiny models may paraphrase poorly — structured remains the reliable baseline.
- FPS band is more informative than a static pack hint alone, but still heuristic.

## Nero note (this beta)

- Ollama install: **native** package (`cachyos-extra-v3` / `/usr/bin/ollama`), not Docker.
- Service unit may be inactive; `ollama serve` as user process is fine for local retest.
