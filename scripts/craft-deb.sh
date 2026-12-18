#!/usr/bin/env bash
# Build a .deb from electron-builder's linux-unpacked tree without dpkg-deb.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
VERSION="$(node -p "require('$ROOT/package.json').version")"
ARCH="amd64"
NAME="best-configs4games"
PRODUCT="Best Configs4Games"
UNPACKED="$ROOT/dist/desktop/linux-unpacked"
OUT="$ROOT/dist/desktop/${NAME}_${VERSION}_${ARCH}.deb"
STAGE="$(mktemp -d)"
cleanup() { rm -rf "$STAGE"; }
trap cleanup EXIT

if [[ ! -d "$UNPACKED" ]]; then
  echo "linux-unpacked missing at $UNPACKED" >&2
  exit 1
fi

mkdir -p "$STAGE/DEBIAN" \
  "$STAGE/usr/share/applications" \
  "$STAGE/usr/share/icons/hicolor/256x256/apps" \
  "$STAGE/opt/$NAME"

cp -a "$UNPACKED/." "$STAGE/opt/$NAME/"
BIN_NAME="$NAME"
if [[ ! -x "$STAGE/opt/$NAME/$BIN_NAME" ]]; then
  # Fall back to first executable in the unpacked tree.
  BIN_NAME="$(find "$STAGE/opt/$NAME" -maxdepth 1 -type f -executable | head -1 | xargs -r basename)"
fi
if [[ -z "$BIN_NAME" || ! -x "$STAGE/opt/$NAME/$BIN_NAME" ]]; then
  echo "Could not locate Electron binary under $UNPACKED" >&2
  ls -la "$UNPACKED" >&2 || true
  exit 1
fi

install -m 0644 "$ROOT/desktop/icons/icon-256.png" \
  "$STAGE/usr/share/icons/hicolor/256x256/apps/${NAME}.png"

cat > "$STAGE/usr/share/applications/${NAME}.desktop" <<EOF
[Desktop Entry]
Name=${PRODUCT}
Comment=Recomendações de settings gráficos
Exec=/opt/${NAME}/${BIN_NAME} %U
Icon=${NAME}
Terminal=false
Type=Application
Categories=Utility;Game;
StartupWMClass=${NAME}
EOF

# Wrapper so PATH users can launch it
mkdir -p "$STAGE/usr/bin"
cat > "$STAGE/usr/bin/${NAME}" <<EOF
#!/bin/sh
exec /opt/${NAME}/${BIN_NAME} "\$@"
EOF
chmod 0755 "$STAGE/usr/bin/${NAME}"
chmod 0755 "$STAGE/opt/$NAME/$BIN_NAME"
SIZE_KB="$(du -sk "$STAGE" | awk '{print $1}')"
cat > "$STAGE/DEBIAN/control" <<EOF
Package: ${NAME}
Version: ${VERSION}
Section: utils
Priority: optional
Architecture: ${ARCH}
Installed-Size: ${SIZE_KB}
Maintainer: Best Configs4Games <noreply@bestconfigs4games.local>
Depends: libgtk-3-0, libnotify4, libnss3, libxss1, libxtst6, xdg-utils
Homepage: https://github.com/raffacreu/Best-Configs4Games
Description: Best Configs4Games — bancada de FPS (desktop)
 Recomenda configurações gráficas a partir do hardware detectado.
EOF

# Build ar archive (Debian binary format) without dpkg-deb.
DEB_ROOT="$(mktemp -d)"
trap 'rm -rf "$STAGE" "$DEB_ROOT"' EXIT
(
  cd "$STAGE"
  tar --owner=0 --group=0 -czf "$DEB_ROOT/data.tar.gz" \
    usr opt
)
(
  cd "$STAGE/DEBIAN"
  tar --owner=0 --group=0 -czf "$DEB_ROOT/control.tar.gz" control
)
echo '2.0' > "$DEB_ROOT/debian-binary"
rm -f "$OUT"
(
  cd "$DEB_ROOT"
  ar r "$OUT" debian-binary control.tar.gz data.tar.gz
)

# Friendly electron-builder-like name
FRIENDLY="$ROOT/dist/desktop/${PRODUCT}-${VERSION}-linux-x64.deb"
cp -f "$OUT" "$FRIENDLY"
sha256sum "$FRIENDLY" > "${FRIENDLY}.sha256"
ls -lh "$FRIENDLY"
echo "OK: crafted $FRIENDLY"
