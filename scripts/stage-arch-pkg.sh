#!/usr/bin/env bash
# Keep packaging/arch/ AUR-ready and optionally build a local .pkg.tar.zst from AppImage.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(node -p "require('$ROOT/package.json').version")"
# Arch pkgver cannot contain hyphens.
PKGVER="${VERSION//-/.}"
PKGDIR="$ROOT/packaging/arch"
OUTDIR="$ROOT/dist/desktop"

mkdir -p "$PKGDIR"
cp -f "$ROOT/desktop/icons/icon-256.png" "$PKGDIR/best-configs4games.png"

cat > "$PKGDIR/best-configs4games.desktop" <<'EOF'
[Desktop Entry]
Name=Best Configs4Games
Comment=Recomendações de settings gráficos
Exec=best-configs4games %U
Icon=best-configs4games
Terminal=false
Type=Application
Categories=Utility;Game;
StartupWMClass=best-configs4games
EOF

cat > "$PKGDIR/PKGBUILD" <<EOF
# Maintainer: Best Configs4Games contributors
pkgname=best-configs4games-bin
pkgver=${PKGVER}
_appver=${VERSION}
pkgrel=1
pkgdesc="Bancada de FPS — recomendações de settings gráficos (desktop Electron)"
arch=('x86_64')
url="https://github.com/raffacreu/Best-Configs4Games"
license=('LicenseRef-Proprietary')
depends=('gtk3' 'nss' 'libxss' 'libnotify' 'xdg-utils')
optdepends=(
  'mangohud: opção de Launch Options no Steam'
  'vulkan-tools: confirma Vulkan na sonda'
  'ollama: interpretador local opcional (CPU-first)'
)
provides=('best-configs4games')
conflicts=('best-configs4games')
options=('!strip' '!debug')
source=(
  "Best-Configs4Games-\${_appver}-linux-x64.AppImage::https://github.com/raffacreu/Best-Configs4Games/releases/download/v\${_appver}/Best%20Configs4Games-\${_appver}-linux-x64.AppImage"
  "best-configs4games.desktop"
  "best-configs4games.png"
)
noextract=("Best-Configs4Games-\${_appver}-linux-x64.AppImage")
sha256sums=('SKIP' 'SKIP' 'SKIP')

package() {
  install -Dm755 "Best-Configs4Games-\${_appver}-linux-x64.AppImage" \\
    "\${pkgdir}/opt/best-configs4games/Best Configs4Games.AppImage"
  install -Dm755 /dev/stdin "\${pkgdir}/usr/bin/best-configs4games" <<'WRAP'
#!/bin/sh
exec "/opt/best-configs4games/Best Configs4Games.AppImage" "\$@"
WRAP
  install -Dm644 best-configs4games.desktop \\
    "\${pkgdir}/usr/share/applications/best-configs4games.desktop"
  install -Dm644 best-configs4games.png \\
    "\${pkgdir}/usr/share/icons/hicolor/256x256/apps/best-configs4games.png"
}
EOF

APPIMAGE="$(ls "$OUTDIR"/Best\ Configs4Games-*-linux-x64.AppImage "$OUTDIR"/Best\ Configs4Games-*-linux-x86_64.AppImage 2>/dev/null | head -1 || true)"
if [[ -z "$APPIMAGE" || ! -x /usr/bin/makepkg ]]; then
  echo "OK: AUR PKGBUILD staged at packaging/arch/ (no local makepkg run)"
  echo "     APPIMAGE='${APPIMAGE:-}' makepkg=$(command -v makepkg || true)"
  exit 0
fi

echo "==> building local Arch package with makepkg"
WORK="$(mktemp -d)"
cleanup() { rm -rf "$WORK"; }
trap cleanup EXIT

cp -a "$PKGDIR/." "$WORK/"
# Local offline source name must match source= basename
cp -f "$APPIMAGE" "$WORK/Best-Configs4Games-${VERSION}-linux-x64.AppImage"

# Rewrite source to local file (no URL) for offline makepkg
cat > "$WORK/PKGBUILD" <<EOF
pkgname=best-configs4games-bin
pkgver=${PKGVER}
_appver=${VERSION}
pkgrel=1
pkgdesc="Bancada de FPS — recomendações de settings gráficos (desktop Electron)"
arch=('x86_64')
url="https://github.com/raffacreu/Best-Configs4Games"
license=('LicenseRef-Proprietary')
depends=('gtk3' 'nss' 'libxss' 'libnotify' 'xdg-utils')
provides=('best-configs4games')
conflicts=('best-configs4games')
options=('!strip' '!debug')
source=(
  "Best-Configs4Games-\${_appver}-linux-x64.AppImage"
  "best-configs4games.desktop"
  "best-configs4games.png"
)
noextract=("Best-Configs4Games-\${_appver}-linux-x64.AppImage")
sha256sums=('SKIP' 'SKIP' 'SKIP')

package() {
  install -Dm755 "Best-Configs4Games-\${_appver}-linux-x64.AppImage" \\
    "\${pkgdir}/opt/best-configs4games/Best Configs4Games.AppImage"
  install -Dm755 /dev/stdin "\${pkgdir}/usr/bin/best-configs4games" <<'WRAP'
#!/bin/sh
exec "/opt/best-configs4games/Best Configs4Games.AppImage" "\$@"
WRAP
  install -Dm644 best-configs4games.desktop \\
    "\${pkgdir}/usr/share/applications/best-configs4games.desktop"
  install -Dm644 best-configs4games.png \\
    "\${pkgdir}/usr/share/icons/hicolor/256x256/apps/best-configs4games.png"
}
EOF

(
  cd "$WORK"
  makepkg -f --nodeps --skipinteg
  shopt -s nullglob
  for pkg in ./*.pkg.tar.*; do
    cp -f "$pkg" "$OUTDIR/"
    echo "Arch package: $OUTDIR/$(basename "$pkg")"
  done
)

echo "OK: Arch packaging staged at packaging/arch/"
