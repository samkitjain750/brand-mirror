#!/usr/bin/env bash
# Sync brand logos from backend/uploads into frontend/public/brand.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/../backend/uploads/Brand Logo"
DST="$ROOT/public/brand"
mkdir -p "$DST"
cp "$SRC/Brand Mirror.webp" "$DST/icon.webp"
cp "$SRC/Brand Mirror Logo.webp" "$DST/logo.webp"
cp "$SRC/Brand Mirror Logo.webp" "$DST/favicon.webp"
cp "$SRC/Brand Mirror Logo white.webp" "$DST/logo-white.webp"
cp "$SRC/Brand Mirror Name.webp" "$DST/name.webp"
echo "Synced brand assets to $DST"
