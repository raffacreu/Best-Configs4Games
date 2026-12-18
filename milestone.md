# Milestone — Beta 1.7 (desktop shell + installers)

**Goal:** Usable desktop app window on Windows + Linux, with installers for popular Linux distros and Windows, documented and pushed on PR #1.

## In scope

- [x] Electron shell wrapping Next.js standalone (loopback server + BrowserWindow)
- [x] Linux: AppImage, `.deb`, Arch PKGBUILD / `.pkg.tar.zst`
- [x] Windows: NSIS setup + portable via CI matrix (local wine optional)
- [x] README install sections (Windows, Ubuntu/Debian, Arch/CachyOS, AppImage, rpm/CI)
- [x] Windows best-effort hardware probe; Linux probe + Steam/Ollama paths preserved
- [x] ADR 0010 + AGENTS / milestone / todo updates
- [x] GitHub Actions desktop release workflow

## Definition of done

1. Branch `cursor/best-configs4games-beta-8a25` has desktop packaging committed
2. Local Linux artifacts under store `media/releases/` (+ SHA256)
3. README explains how to install on Windows / Ubuntu / Arch
4. PR #1 updated; release workflow can attach desktop assets on tag
