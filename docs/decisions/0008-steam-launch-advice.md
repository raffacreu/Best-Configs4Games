# ADR 0008 — Steam initialization advice (any title)

## Status

Accepted (2026-12-17)

## Context

Users want launch-option guidance (Proton / Steam) for searched games, not only showcase packs. ProtonDB is useful but has no official API; free-text reports invent conflicting flags. GGG documents `--waitforpreload` / `--nologo` for Path of Exile 1, not verified for PoE 2.

## Decision

1. Every recommendation includes a **Inicialização no Steam** payload keyed by **reliable Steam AppID** when available (catalog or Steam search hit).
2. Three layers stay separate: **Proton tool version** (Steam Compat UI), **Valve-documented `PROTON_*` env** (link only; no auto-fill), **game argv** (allowlist only when title-verified).
3. ProtonDB: fetch/cache **summary tier** by AppID only; **never** copy report launch strings into the Launch Options field.
4. No AppID, Windows native without verified argv, or unverified Linux title → **recommend empty field** and explain why.
5. Never execute community commands.

## Consequences

- PoE2/RDR2 are examples, not the only consumers.
- Expanding argv requires a cited, title-specific source in `VERIFIED_GAME_ARGV`.
- Undocumented ProtonDB endpoint may break; UI always degrades to empty + link.
