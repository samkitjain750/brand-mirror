#!/usr/bin/env bash
# Compress landing page images for reliable delivery over HTTP/2 (Hostinger/nginx).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LANDING="$ROOT/public/landing"
LOGOS_OUT="$LANDING/retailer-logos"
CREATIVES="$LANDING/creatives"
LEGACY_LOGOS="$LANDING/retailer logo"

mkdir -p "$LOGOS_OUT"

optimize_logo() {
  local src="$1"
  local dest="$2"
  if [[ ! -f "$src" ]]; then
    echo "skip missing logo: $src" >&2
    return
  fi
  sips -Z 256 -s format jpeg -s formatOptions 82 "$src" --out "$dest" >/dev/null
  echo "logo: $(basename "$dest") ($(wc -c <"$dest" | tr -d ' ') bytes)"
}

optimize_creative() {
  local src="$1"
  local dest="$2"
  if [[ ! -f "$src" ]]; then
    echo "skip missing creative: $src" >&2
    return
  fi
  sips -Z 1200 -s format jpeg -s formatOptions 85 "$src" --out "$dest" >/dev/null
  echo "creative: $(basename "$dest") ($(wc -c <"$dest" | tr -d ' ') bytes)"
}

if [[ -d "$LEGACY_LOGOS" ]]; then
  optimize_logo "$LEGACY_LOGOS/silvorium.jpg" "$LOGOS_OUT/silvorium.jpg"
  optimize_logo "$LEGACY_LOGOS/Silvarado Jewellers.jpg" "$LOGOS_OUT/silvarado-jewellers.jpg"
  optimize_logo "$LEGACY_LOGOS/kiran fashion.png" "$LOGOS_OUT/kiran-fashion.jpg"
  optimize_logo "$LEGACY_LOGOS/metro.jpg" "$LOGOS_OUT/metro.jpg"
  optimize_logo "$LEGACY_LOGOS/rajat.jpg" "$LOGOS_OUT/rajat.jpg"
  optimize_logo "$LEGACY_LOGOS/vogue.jpg" "$LOGOS_OUT/vogue.jpg"
fi

for name in ganesha elegant-series necklace-1 tops; do
  src="$CREATIVES/${name}.png"
  dest="$CREATIVES/${name}.jpg"
  if [[ -f "$src" ]]; then
    optimize_creative "$src" "$dest"
    rm -f "$src"
  elif [[ -f "$dest" ]]; then
    optimize_creative "$dest" "$dest"
  fi
done

echo "Landing assets optimized."
