# Milestone — Beta 1.4 (Steam initialization)

**Goal:** For any searched game (pack or Steam dynamic), show a safe **Inicialização no Steam** section: AppID → ProtonDB summary, empty launch field unless verified, layers separated (Proton tool / Valve env / game argv).

## In scope

- [x] Steam launch advice for every recommend (not only PoE2/RDR2)
- [x] Reliable AppID path; empty + explain when missing
- [x] ProtonDB summary cache; no free-text flag copy; no execute
- [x] UI section + Windows/Linux/no-AppID states
- [x] Tests + docs (ADR 0008) + same branch + :3001 + capture `steam-inicializacao.png`

## Definition of done

1. `npm test` passes including launch-advice cases
2. UI shows section for a non-pack Steam search hit with AppID
3. No AppID / Windows → empty field explained
4. Media: `steam-inicializacao.png` in Project store
