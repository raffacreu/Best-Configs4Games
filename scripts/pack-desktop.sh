#!/usr/bin/env bash
# Build Next.js standalone + Electron installers into dist/desktop/.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

VERSION="$(node -p "require('./package.json').version")"
PLATFORM="$(uname -s)"
TARGETS="${BCG_DESKTOP_TARGETS:-}"

echo "==> npm run build (standalone for Electron extraResources)"
npm run build

# Ensure static assets sit where Next standalone expects them (also copied by electron-builder).
mkdir -p .next/standalone/.next
rm -rf .next/standalone/.next/static
cp -a .next/static .next/standalone/.next/static
if [[ -d public ]]; then
  rm -rf .next/standalone/public
  cp -a public .next/standalone/public
fi

echo "==> electron-builder (${TARGETS:-auto})"
export CSC_IDENTITY_AUTO_DISCOVERY=false

if [[ -n "$TARGETS" ]]; then
  # shellcheck disable=SC2086
  npx electron-builder --config desktop/electron-builder.yml $TARGETS
elif [[ "$PLATFORM" == "Linux" ]]; then
  # AppImage + unpacked dir always; deb/rpm when tooling exists.
  BUILD_ARGS=(--linux AppImage dir)
  if command -v dpkg-deb >/dev/null 2>&1 || command -v fpm >/dev/null 2>&1; then
    BUILD_ARGS+=(--linux deb)
  else
    echo "note: dpkg-deb/fpm missing — will craft .deb from linux dir after build"
  fi
  if command -v rpmbuild >/dev/null 2>&1 || command -v fpm >/dev/null 2>&1; then
    BUILD_ARGS+=(--linux rpm)
  else
    echo "note: rpmbuild/fpm missing — skipping .rpm (CI matrix covers it)"
  fi
  npx electron-builder --config desktop/electron-builder.yml "${BUILD_ARGS[@]}"

  if ! ls dist/desktop/*.deb >/dev/null 2>&1; then
    echo "==> crafting .deb from linux-unpacked"
    bash "$ROOT/scripts/craft-deb.sh"
  fi

  # Cross-build Windows installers when wine/electron-builder tooling works (default on).
  if [[ "${BCG_DESKTOP_WIN:-1}" == "1" ]]; then
    echo "==> cross-building Windows targets"
    npx electron-builder --config desktop/electron-builder.yml --win nsis portable || {
      echo "warn: Windows cross-build failed — CI windows-latest job is the source of truth"
    }
  fi
elif [[ "$PLATFORM" == MINGW* || "$PLATFORM" == MSYS* || "$PLATFORM" == CYGWIN* || "$PLATFORM" == Windows_NT ]]; then
  npx electron-builder --config desktop/electron-builder.yml --win nsis portable
else
  echo "Unsupported host for pack-desktop: $PLATFORM" >&2
  exit 1
fi

# Arch PKGBUILD staging (AUR-ready sources pointer + local binary package helper)
bash "$ROOT/scripts/stage-arch-pkg.sh"

echo "==> desktop artifacts"
ls -lh dist/desktop/ || true
echo "OK: desktop pack for ${VERSION}"
