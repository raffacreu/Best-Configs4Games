# ADR 0002 — Practical settings + hardware-tied rationale

**Status:** Accepted  
**Date:** 2026-12-17

## Context

Players do not want raw FPS formulas. They want names they see in-game: presets, shadows, RT, DLSS/FSR, crowds.

## Decision

1. Recommendations are **named settings** with short **rationale** referencing detected tier (entry/mid/high/ultra from VRAM/RAM/refresh).
2. Three modes map to intent, not to a single slider:
   - Desempenho → user FPS goal
   - Máximo sem perder → beauty under a refresh target (defaults from monitor Hz)
   - Máximo gráfico → ignore FPS
3. **Cyberpunk 2077** gets a deep hand-authored profile; other catalog games use a structured generic model until expanded.

## Consequences

- Easy to extend per-game modules without rewriting UI
- Accuracy is heuristic (not a benchmark lab) — always label demo vs probe
- Future: feed real benchmark tables per GPU SKU
