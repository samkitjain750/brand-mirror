#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=deploy/config.sh
source "$ROOT/deploy/config.sh"

SSH_OPTS=(
  -i "$DEPLOY_KEY"
  -p "$DEPLOY_PORT"
  -o StrictHostKeyChecking=accept-new
  -o IdentitiesOnly=yes
)
SSH_TARGET="${DEPLOY_USER}@${DEPLOY_HOST}"
REMOTE_WEB="\$HOME/${WEB_ROOT}"

echo "==> Building frontend for production..."
cd "$ROOT"
set -a
# shellcheck source=deploy/.env.production
source "$ROOT/deploy/.env.production"
set +a
npm run build
bash "$ROOT/scripts/copy-spa-fallbacks.sh"

echo "==> Syncing to ${SSH_TARGET}:${WEB_ROOT}..."
ssh "${SSH_OPTS[@]}" "$SSH_TARGET" "mkdir -p ${REMOTE_WEB}"

rsync -avz --delete --no-times \
  -e "ssh ${SSH_OPTS[*]}" \
  "$ROOT/dist/" "$SSH_TARGET:${REMOTE_WEB}/" || {
  code=$?
  if [[ "$code" -ne 23 ]]; then exit "$code"; fi
}

rsync -avz --no-times \
  -e "ssh ${SSH_OPTS[*]}" \
  "$ROOT/deploy/.htaccess" "$SSH_TARGET:${REMOTE_WEB}/.htaccess"

echo "==> Frontend deploy complete → https://brandmirror.socialsolicitor.tech"
