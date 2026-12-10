#!/usr/bin/env bash
# Ships the built shell + API to the VPS over the existing Cloudflare tunnel.
#
#   from the Mac:  bun run build && ./deploy/deploy.sh
#   on the VPS:    bun run build && HOST=local ./deploy/deploy.sh
#
# One-time setup (already done): the tunnel ingress has a
# ropa.elchuloflaco.org entry pointing at http://ropa-web:80.
set -euo pipefail

HOST="${HOST:-vps}"
TARGET="${TARGET:-/home/ubuntu/projects/ropa}"

cd "$(dirname "$0")/.."

if [ ! -d dist ]; then
  echo "dist/ is missing. Run 'bun run build' first." >&2
  exit 1
fi

if [ "$HOST" = "local" ]; then
  mkdir -p "$TARGET/site" "$TARGET/server/src" "$TARGET/data/images" "$TARGET/data/backups"
  rsync -az --delete dist/ "$TARGET/site/"
  rsync -az deploy/docker-compose.yml deploy/nginx.conf "$TARGET/"
  rsync -az --delete ../server/src/ "$TARGET/server/src/"
  rsync -az ../server/package.json "$TARGET/server/package.json"
  [ -f ../server/bun.lock ] && rsync -az ../server/bun.lock "$TARGET/server/bun.lock" || true
  (cd "$TARGET" && docker compose up -d --remove-orphans && docker compose ps)
else
  ssh "$HOST" "mkdir -p $TARGET/site $TARGET/server/src $TARGET/data/images $TARGET/data/backups"
  rsync -az --delete dist/ "$HOST:$TARGET/site/"
  rsync -az deploy/docker-compose.yml deploy/nginx.conf "$HOST:$TARGET/"
  rsync -az --delete ../server/src/ "$HOST:$TARGET/server/src/"
  rsync -az ../server/package.json "$HOST:$TARGET/server/package.json"
  [ -f ../server/bun.lock ] && rsync -az ../server/bun.lock "$HOST:$TARGET/server/bun.lock" || true
  ssh "$HOST" "cd $TARGET && docker compose up -d --remove-orphans && docker compose ps"
fi

echo "Deployed. https://ropa.elchuloflaco.org/"
