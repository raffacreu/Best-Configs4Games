# todo.md

## Now / beta 1.7

- [x] Electron desktop shell (`desktop/main.cjs`)
- [x] `npm run desktop:pack` → AppImage / deb / Arch package
- [x] Windows probe best-effort + CI Windows installers
- [x] README + ADR 0010 + methodology files
- [ ] Tag `v0.1.0-beta.2` + publish desktop GitHub Release assets (after PR green)

## Next

- [ ] Apply settings to game config files (Linux paths first)
- [ ] Expand verified argv allowlist (title-cited only)
- [ ] Optional Steam library discovery
- [ ] Deeper Windows probe (Hz / Vulkan)
- [ ] Code signing for Windows installers
- [ ] Merge PR #1 → main quando CI/review OK

## Parked

- Required GPU LLM
- Promising FPS numbers as measurements
- Auto-copying ProtonDB launch option strings
- Auto-filling Launch Options with unverified community text
- Tauri migration (revisit when thinner host matters)
