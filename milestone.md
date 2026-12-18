# Milestone — Beta 1.5 (Steam init options)

**Goal:** Universal **Inicialização no Steam** with selectable/copyable useful options (not empty-only clones), verified sources, Proton/native/unknown distinction, empty default.

## In scope

- [x] Catalog: empty (default), PROTON_LOG (temp), MangoHud if probed, verified AppID argv
- [x] Steam Store platforms → run mode; ProtonDB tier unchanged
- [x] Concise UI + details on demand; no execute / no invented FPS gain
- [x] Tests (non-empty options + fallbacks) + docs + capture `steam-inicializacao.png`
- [x] Same branch + :3001; no new PR

## Definition of done

1. `npm test` includes launch-advice cases (Proton title, native CS2, no AppID, Windows, no MangoHud)
2. UI shows a useful selectable option for a non-pack Proton title
3. Default copy field remains empty until the user selects
4. Media: `steam-inicializacao.png` in Project store
