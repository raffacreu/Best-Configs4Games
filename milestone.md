# Milestone — Beta 1.3 (visual + local context)

**Goal:** Cover-led UI + real machine context (CachyOS/driver/res/Hz/Vulkan) guiding settings and FPS estimates for PoE2/RDR2 without promising FPS.

## In scope

- [x] Deep visual pass (covers, brand, hierarchy, why-on-demand)
- [x] Probe: SO, driver, GPU/VRAM, CPU, resolution, Hz, Vulkan
- [x] Vulkan-first PoE2/RDR2 on Linux when supported
- [x] Validate game/mode switch; RDR2 quality @ 1080p/100 Hz context
- [x] Preserve search + favorites; Ollama/fallback/cache intact
- [x] Docs + tests + same PR branch + :3001 + screenshots

## Definition of done

1. `npm test` / `npm run build` pass
2. Probe on Nero shows CachyOS + RTX 5050 + 1920x1080 @ ~100 Hz + Vulkan
3. RDR2/PoE2 recommend Vulkan (not DX12) on that probe
4. Media: `visual-rdr2.png`, `visual-poe2.png` in Project store
