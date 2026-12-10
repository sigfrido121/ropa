#!/usr/bin/env bash
# Ships the built shell to the VPS over the existing Cloudflare tunnel.
#
#   bun run build && ./deploy/deploy.sh
#
# One-time setup on the VPS (already done): the tunnel ingress has a
# ropa.elchuloflaco.org entry pointing at http://ropa-web:80.
set -euo pipefail

HOST="${HOST:-vps}"
TARGET="${TARGET:-/home/ubuntu/projects/ropa}"

cd "$(dirname "$0")/.."

if [ ! -d dist ]; then
  echo "dist/ is missing. Run 'bun run build' first." >&2
  exit 1
fi

rsync -az --delete dist/ "$HOST:$TARGET/site/"
rsync -az docker-compose.yml nginx.conf "$HOST:$TARGET/"

ssh "$HOST" "cd $TARGET && docker compose up -d --remove-orphans && docker compose ps"

echo "Deployed. https://ropa.elchuloflaco.org/"
