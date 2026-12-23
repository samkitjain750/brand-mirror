#!/usr/bin/env bash
# One-time server bootstrap (run ON the VPS as Brand_Mirror_Backend)
set -euo pipefail

APP_DIR="${1:-$HOME/htdocs/brandmirror-api.socialsolicitor.tech}"

echo "==> Setting up Node.js via nvm (if needed)..."
export NVM_DIR="$HOME/.nvm"
if [ ! -s "$NVM_DIR/nvm.sh" ]; then
  curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
fi
# shellcheck source=/dev/null
. "$NVM_DIR/nvm.sh"
nvm install 20
nvm alias default 20

echo "==> Installing PM2..."
npm install -g pm2

mkdir -p "$APP_DIR/uploads/logos" "$APP_DIR/uploads/backgrounds" "$APP_DIR/uploads/assets"

if [ ! -f "$APP_DIR/.env" ]; then
  echo "==> Copy deploy/.env.production.example to $APP_DIR/.env and fill in values."
fi

echo "==> Server bootstrap complete."
echo "    Next: deploy from your machine with npm run deploy"
