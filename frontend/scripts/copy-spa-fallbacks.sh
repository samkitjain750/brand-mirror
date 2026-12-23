#!/usr/bin/env bash
# Nginx (no try_files): serve index.html for client routes via path/index.html
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"
INDEX="$DIST/index.html"

if [[ ! -f "$INDEX" ]]; then
  echo "copy-spa-fallbacks: dist/index.html missing — run npm run build first" >&2
  exit 1
fi

ROUTES=(
  privacy
  terms
  login
  forgot-password
  scan
  manufacturer/editor
  manufacturer/dashboard
  manufacturer/templates
  manufacturer/retailers
  manufacturer/analytics/retailers
  manufacturer/analytics
  manufacturer/settings
  retailer/dashboard
  retailer/templates
  retailer/profile
  retailer/assets
  admin/dashboard
  admin/manufacturers
  admin/retailers
  admin/leads
  admin/analytics
  admin/audit
  admin/support
  admin/settings
)

for route in "${ROUTES[@]}"; do
  dir="$DIST/$route"
  mkdir -p "$dir"
  cp "$INDEX" "$dir/index.html"
done

# Legacy /linktree URL → home (nginx ignores .htaccess; needs a real path/index.html)
LINKTREE_REDIRECT="$DIST/linktree/index.html"
mkdir -p "$DIST/linktree"
cat > "$LINKTREE_REDIRECT" <<'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta http-equiv="refresh" content="0;url=/">
  <meta name="robots" content="noindex">
  <link rel="canonical" href="/">
  <title>Redirecting…</title>
  <script>window.location.replace('/');</script>
</head>
<body>
  <p><a href="/">Continue to Brand Mirror</a></p>
</body>
</html>
EOF

if [[ -f "$DIST/brand/favicon.webp" ]]; then
  cp "$DIST/brand/favicon.webp" "$DIST/favicon.ico"
fi

echo "copy-spa-fallbacks: ${#ROUTES[@]} route fallbacks + linktree redirect + favicon.ico"
