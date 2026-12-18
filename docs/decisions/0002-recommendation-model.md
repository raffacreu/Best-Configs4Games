# ADR 0002 — Practical settings + hardware-tied rationale

**Status:** Accepted (amended by [0003](0003-hybrid-sources-light-ai.md))  
**Date:** 2026-12-17

## Context

Players do not want raw FPS formulas. They want names they see in-game: presets, shadows, RT, DLSS/FSR, crowds.

## Decision

1. Recommendations are **named settings** with short **rationale** referencing detected tier (entry/mid/high/ultra from VRAM/RAM/refresh).
2. Three modes map to intent, not to a single slider:
   - Desempenho → user FPS goal
   - Máximo sem perder → beauty under a refresh target (defaults from monitor Hz)
   - Máximo gráfico → ignore FPS
3. ~~**Cyberpunk 2077** gets a deep hand-authored profile; other catalog games use a structured generic model until expanded.~~  
   **Amended (0003):** deep packs are **public-source knowledge caches**; a light interpreter (structured CPU, optional free remote) shapes them. Hand-authored heuristics are no longer the primary path.

## Consequences

- Easy to extend per-game modules without rewriting UI
- Accuracy is source-grounded + heuristic shaping (not a benchmark lab) — always label demo vs probe
- Future: feed real benchmark tables per GPU SKU; see ADR 0003 for hybrid AI constraints
