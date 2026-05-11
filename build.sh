#!/usr/bin/env bash
#
# build.sh — Package the extension into a zip suitable for Chrome Web Store,
# Firefox AMO, or Edge Add-ons submission.
#
# Usage:  ./build.sh
# Output: Sorry-Dave-I-Cant-Do-That-vX.Y.Z.zip  (version read from src/manifest.json)

set -euo pipefail

cd "$(dirname "$0")"

# Extract version from manifest
VERSION=$(grep '"version"' src/manifest.json | head -1 | sed 's/[^0-9.]//g')
OUT="Sorry-Dave-I-Cant-Do-That-v${VERSION}.zip"

echo "Building ${OUT}…"

# Clean any existing build
rm -f "${OUT}"

# Zip only the contents of src/ (not src/ itself)
cd src
zip -r "../${OUT}" . \
  --exclude "*.DS_Store" \
  --exclude "Thumbs.db" \
  --exclude "*.swp"
cd ..

echo ""
echo "✓ Built: ${OUT}"
echo "  $(du -h "${OUT}" | cut -f1) — ready to upload to Chrome Web Store / AMO / Edge Add-ons"
