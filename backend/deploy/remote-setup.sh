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

ssh "${SSH_OPTS[@]}" "${DEPLOY_USER}@${DEPLOY_HOST}" "mkdir -p ~/${DEPLOY_PATH}"
ssh "${SSH_OPTS[@]}" "${DEPLOY_USER}@${DEPLOY_HOST}" "bash -s" < "$ROOT/deploy/setup-server.sh"
