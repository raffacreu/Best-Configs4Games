#!/usr/bin/env bash
# Build Next.js standalone and pack a runnable tarball into dist/.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

VERSION="$(node -p "require('./package.json').version")"
NAME="best-configs4games-${VERSION}-standalone"
OUT_DIR="$ROOT/dist"
STAGE="$OUT_DIR/$NAME"
ARCHIVE="$OUT_DIR/${NAME}.tar.gz"

echo "==> npm run build (standalone)"
npm run build

echo "==> staging standalone tree"
rm -rf "$STAGE"
mkdir -p "$STAGE"
cp -a "$ROOT/.next/standalone/." "$STAGE/"

# Next standalone expects static assets beside the server.
mkdir -p "$STAGE/.next"
cp -a "$ROOT/.next/static" "$STAGE/.next/static"
if [[ -d "$ROOT/public" ]]; then
  cp -a "$ROOT/public" "$STAGE/public"
fi

# Helpful files for operators
cp "$ROOT/README.md" "$STAGE/README.md"
cp "$ROOT/.env.example" "$STAGE/.env.example" 2>/dev/null || true
cat > "$STAGE/RUN.txt" <<EOF
Best Configs4Games ${VERSION} — standalone

Requires Node.js 20+.

  PORT=3000 node server.js

Optional env: copy .env.example to .env.local (or export vars) for Ollama/Groq.
See README.md for full docs.
EOF

echo "==> creating $ARCHIVE"
mkdir -p "$OUT_DIR"
tar -C "$OUT_DIR" -czf "$ARCHIVE" "$NAME"
rm -rf "$STAGE"

# Checksums for release notes
(
  cd "$OUT_DIR"
  sha256sum "${NAME}.tar.gz" > "${NAME}.tar.gz.sha256"
)

ls -lh "$ARCHIVE" "$ARCHIVE.sha256"
echo "OK: $ARCHIVE"
