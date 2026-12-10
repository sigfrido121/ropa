#!/usr/bin/env bash
# Simple server-side backup of the SQLite DB + images.
# Usage: ./scripts/backup.sh [/path/to/projects/ropa]
set -euo pipefail
BASE="${1:-/home/ubuntu/projects/ropa}"
DATA="$BASE/data"
OUT="$DATA/backups"
TS="$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT"

if [ -f "$DATA/ropa.sqlite" ]; then
  cp "$DATA/ropa.sqlite" "$OUT/ropa-$TS.sqlite"
fi

# Keep last 30 DB backups
ls -1t "$OUT"/ropa-*.sqlite 2>/dev/null | tail -n +31 | xargs -r rm -f

# Optional daily tar of images (cheap dedupe by date name)
if [ -d "$DATA/images" ]; then
  tar -czf "$OUT/images-$TS.tar.gz" -C "$DATA" images
  ls -1t "$OUT"/images-*.tar.gz 2>/dev/null | tail -n +8 | xargs -r rm -f
fi

echo "Backup OK -> $OUT"
