# ADR 0008 — Steam initialization advice (any title)

## Status

Accepted (2026-12-17); amended (2026-12-17) for selectable universal options.

## Context

Users want launch-option guidance (Proton / Steam) for searched games, not only showcase packs. An empty-only allowlist left every title looking identical. ProtonDB free-text invents conflicting flags. GGG documents `--waitforpreload` for Path of Exile **1**, not PoE 2.

## Decision

1. Every recommendation includes a **Inicialização no Steam** payload keyed by **reliable Steam AppID** when available (catalog or Steam search hit).
2. **Default remains empty** — nothing is necessary until the user picks an option.
3. Offer a **selectable / copyable catalog** of useful options by objective and compatibility, each with a cited official source:
   - **Empty** (default)
   - **`PROTON_LOG=1 %command%`** on Linux when Proton is likely or unknown — temporary diagnostic; warn about disk/cost and removal (Valve Proton README)
   - **`mangohud %command%`** on Linux when MangoHud is detected — measurement only; no FPS-gain claim (MangoHud README)
   - **Verified game argv by AppID** when developer docs confirm the client accepts them (e.g. PoE 1 `--waitforpreload`, CS2 `-console`)
4. Resolve **run mode** from host platform + Steam Store `platforms` (native Linux vs Proton-likely vs unknown vs Windows).
5. ProtonDB: fetch/cache **summary tier** by AppID only; **never** copy report launch strings.
6. Never execute community commands; never assume title support without a cited source.

## Consequences

- PoE2/RDR2 are examples, not the only consumers.
- Expanding game argv requires a cited, title-specific source in `VERIFIED_GAME_ARGV`.
- UI stays short: one-line context + selectable options + details on demand.
- Undocumented ProtonDB / Store endpoints may break; UI always degrades to empty + links.
