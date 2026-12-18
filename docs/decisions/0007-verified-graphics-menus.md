# ADR 0007 — Verified in-game graphics menus

## Status

Accepted (2026-12-18)

## Context

Showcase packs listed a short knob list that did not match the real Options → Graphics menus. Users on RTX expected DLSS Super Resolution when the game exposes it, without invented DLSS version numbers or Frame Generation inferred from the GPU alone.

## Decision

1. **Menu catalogs** for Path of Exile 2 and Red Dead Redemption 2 list verified setting names, sections, and discrete `validValues`, with `menuCoverage` + citations. Prefer omission over inventing rows.
2. **Conditionals** (`requires` / `hideWhenSetting`) drop hardware- or sibling-dependent rows (e.g. Latency Mode / NVIDIA Reflex on non-NVIDIA; TAA/MSAA when DLSS is active).
3. **Upscaler resolver** (`resolveUpscaler`): RTX + pack `dlssSuperResolution` → DLSS + Quality/Balanced; clear alternative (FSR/NIS/No Upscale). Never recommend Frame Generation unless `upscalerSupport.frameGeneration` is true. Never emit “DLSS 4.5” as a menu value.
4. **FPS heuristic** charges each `costGroup` once (water/volumetrics/upscaler/lighting) to avoid double-counting Advanced splits.
5. **UI** groups recommendations by menu section; rationale stays on-demand.

## Consequences

- Ollama / Groq / structured / cache all run through `applyMenuPostProcess` after alignment.
- Coverage is explicitly incomplete for RDR2 Advanced sliders not yet cited value-by-value.
- Linux/Proton: DLSS is preferred when the title supports it, with a launcher/Proton caveat — we do not claim the option is always visible.
