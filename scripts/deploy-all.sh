#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "========== Brand Mirror — full deploy =========="
echo ""
echo ">>> Backend"
bash "$ROOT/backend/deploy/deploy.sh"
echo ""
echo ">>> Frontend"
bash "$ROOT/frontend/deploy/deploy.sh"
echo ""
echo "========== Done =========="
