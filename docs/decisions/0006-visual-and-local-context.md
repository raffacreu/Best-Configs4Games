# ADR 0006 — Visual hierarchy + automated local context

**Status:** Accepted  
**Date:** 2026-12-17

## Context

The beta UI still felt text/card-heavy. Users want real game art, clearer controls, and justifications on demand. Hardware context must drive recommendations without pasting neofetch or inventing specs.

## Decision

1. **UI:** Cover-led stage (Steam CDN library art), brand mark, compact hardware strip, mode chips, settings with rationale revealed on click. Search + favorites preserved.
2. **Probe:** `/etc/os-release`, `/proc`, `glxinfo`/`nvidia-smi`, `xrandr`, `vulkaninfo` → distro, driver, GPU/VRAM, CPU, resolution, Hz, Vulkan flag. No hostname/username.
3. **Linux + Vulkan:** For PoE2/RDR2 (and Renderer/Graphics API knobs), prefer **Vulkan** when `hardware.vulkan === true`. Do not suggest DX12 as a Linux default.
4. **FPS:** Estimate remains labeled **Estimativa (não medido)**; resolution/Hz feed the heuristic; never a promise.

## Consequences

- Recommendations change when switching games/modes and when display/Vulkan context changes.
- Cover URLs depend on Steam CDN availability.
- Windows path still deferred for deep probe.
