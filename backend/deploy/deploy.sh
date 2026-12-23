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
REMOTE_DIR="\$HOME/${DEPLOY_PATH}"

echo "==> Checking SSH to ${SSH_TARGET}..."
if ! ssh "${SSH_OPTS[@]}" -o ConnectTimeout=20 "$SSH_TARGET" "echo connected"; then
  echo "ERROR: Cannot reach ${SSH_TARGET}. Check VPS IP/port in deploy/config.sh and click Save in Hostinger SSH panel."
  exit 1
fi

echo "==> Building backend..."
cd "$ROOT"
npm run build

echo "==> Bootstrapping server (Node + PM2 if needed)..."
ssh "${SSH_OPTS[@]}" "$SSH_TARGET" "bash -s" < "$ROOT/deploy/setup-server.sh"

echo "==> Syncing to ${SSH_TARGET}:${DEPLOY_PATH}..."
ssh "${SSH_OPTS[@]}" "$SSH_TARGET" "mkdir -p ${REMOTE_DIR}/uploads/logos ${REMOTE_DIR}/uploads/backgrounds ${REMOTE_DIR}/uploads/assets"

RSYNC_OPTS=(-avz --no-times --no-perms --omit-dir-times)

rsync "${RSYNC_OPTS[@]}" \
  -e "ssh ${SSH_OPTS[*]}" \
  --exclude node_modules \
  --exclude .env \
  --exclude uploads \
  --exclude '*.tsbuildinfo' \
  "$ROOT/dist/" "$SSH_TARGET:${REMOTE_DIR}/" || {
  code=$?
  if [[ "$code" -ne 23 ]]; then exit "$code"; fi
}

rsync "${RSYNC_OPTS[@]}" \
  -e "ssh ${SSH_OPTS[*]}" \
  "$ROOT/package.json" \
  "$ROOT/package-lock.json" \
  "$ROOT/deploy/ecosystem.config.cjs" \
  "$ROOT/deploy/.env.production.example" \
  "$SSH_TARGET:${REMOTE_DIR}/" || {
  code=$?
  if [[ "$code" -ne 23 ]]; then exit "$code"; fi
}

rsync "${RSYNC_OPTS[@]}" \
  -e "ssh ${SSH_OPTS[*]}" \
  "$ROOT/src/db/schema.sql" \
  "$SSH_TARGET:${REMOTE_DIR}/schema.sql" || {
  code=$?
  if [[ "$code" -ne 23 ]]; then exit "$code"; fi
}

rsync "${RSYNC_OPTS[@]}" \
  -e "ssh ${SSH_OPTS[*]}" \
  "$ROOT/scripts/" \
  "$SSH_TARGET:${REMOTE_DIR}/scripts/" || {
  code=$?
  if [[ "$code" -ne 23 ]]; then exit "$code"; fi
}

# TypeScript sources needed to run db/import scripts on the server via npx tsx.
rsync "${RSYNC_OPTS[@]}" \
  -e "ssh ${SSH_OPTS[*]}" \
  --exclude '*.tsbuildinfo' \
  "$ROOT/src/" "$SSH_TARGET:${REMOTE_DIR}/src/" || {
  code=$?
  if [[ "$code" -ne 23 ]]; then exit "$code"; fi
}

rsync "${RSYNC_OPTS[@]}" \
  -e "ssh ${SSH_OPTS[*]}" \
  "$ROOT/tsconfig.json" \
  "$SSH_TARGET:${REMOTE_DIR}/tsconfig.json" || {
  code=$?
  if [[ "$code" -ne 23 ]]; then exit "$code"; fi
}

if [ -d "$ROOT/uploads" ] && [ "${SYNC_UPLOADS:-0}" = "1" ]; then
  echo "==> Syncing uploads..."
  rsync -avz -e "ssh ${SSH_OPTS[*]}" "$ROOT/uploads/" "$SSH_TARGET:${REMOTE_DIR}/uploads/"
fi

echo "==> Ensuring production .env on server..."
ssh "${SSH_OPTS[@]}" "$SSH_TARGET" bash -s <<REMOTE
set -euo pipefail
cd "\$HOME/${DEPLOY_PATH}"
if [ ! -f .env ]; then
  cp .env.production.example .env
  echo "Created .env from template — update DATABASE_URL and JWT secrets on server if needed."
fi
REMOTE

# Optional: push local production overrides (never committed)
if [ -f "$ROOT/deploy/.env.production" ]; then
  rsync -avz -e "ssh ${SSH_OPTS[*]}" "$ROOT/deploy/.env.production" "$SSH_TARGET:${REMOTE_DIR}/.env"
  echo "==> Uploaded deploy/.env.production to server."
fi

echo "==> Installing production dependencies & restarting..."
ssh "${SSH_OPTS[@]}" "$SSH_TARGET" bash -s <<REMOTE
set -euo pipefail
export NVM_DIR="\$HOME/.nvm"
[ -s "\$NVM_DIR/nvm.sh" ] && . "\$NVM_DIR/nvm.sh"

cd "\$HOME/${DEPLOY_PATH}"
npm ci --omit=dev
pm2 delete brand-mirror-api 2>/dev/null || true
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save

echo "==> Health check..."
sleep 2
PORT=\$(grep -E '^PORT=' .env | head -1 | cut -d= -f2 | tr -d '"' | tr -d "'")
PORT=\${PORT:-3003}
curl -sf "http://127.0.0.1:\${PORT}/api/health" && echo " API healthy" || echo "WARN: health check failed — run: pm2 logs ${APP_NAME}"
REMOTE

if [ "${RUN_DB_MIGRATIONS:-1}" = "1" ]; then
  echo "==> Running database migrations on server..."
  ssh "${SSH_OPTS[@]}" "$SSH_TARGET" bash -s <<REMOTE
set -euo pipefail
export NVM_DIR="\$HOME/.nvm"
[ -s "\$NVM_DIR/nvm.sh" ] && . "\$NVM_DIR/nvm.sh"
cd "\$HOME/${DEPLOY_PATH}"

run_migration() {
  npx --yes tsx "\$1"
}

run_migration scripts/apply-schema.ts
run_migration scripts/migrate-address-fields.ts
run_migration scripts/migrate-drop-country.ts
run_migration scripts/migrate-retailer-name.ts
run_migration scripts/migrate-activity-events.ts
run_migration scripts/backfill-retailer-address-columns.ts
run_migration scripts/backfill-retailer-names.ts
run_migration scripts/backfill-activity-events.ts
run_migration scripts/migrate-exhibition-leads.ts
run_migration scripts/migrate-templates-index.ts
run_migration scripts/migrate-audit-logs.ts
run_migration scripts/seed-house-of-print-bharat-tex-thank-you.ts

echo "==> Database migrations complete."
REMOTE
fi

if [ "${RUN_DB_IMPORT:-0}" = "1" ]; then
  echo "==> Importing jeweller retailers (this may take several minutes)..."
  ssh "${SSH_OPTS[@]}" "$SSH_TARGET" bash -s <<REMOTE
set -euo pipefail
export NVM_DIR="\$HOME/.nvm"
[ -s "\$NVM_DIR/nvm.sh" ] && . "\$NVM_DIR/nvm.sh"
cd "\$HOME/${DEPLOY_PATH}"
IMPORT_SKIP_EXPORT=1 npx --yes tsx scripts/import-jewellers.ts
REMOTE
fi

echo "==> Backend deploy complete."
