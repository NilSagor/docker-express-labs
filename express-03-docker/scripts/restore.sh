#!/usr/bin/env bash
set -euo pipefail

ARCHIVE="${1:?usage: $0 <archive.tar.gz> [target-volume]}"
VOL="${2:-notes-data-restored}"

[ -f "$ARCHIVE" ] || { echo "archive not found: $ARCHIVE" >&2; exit 1; }

docker volume create "$VOL" >/dev/null
docker run --rm \
  -v "${VOL}":/data \
  -v "$(cd "$(dirname "$ARCHIVE")" && pwd)":/backup:ro \
  alpine sh -c "tar xzf /backup/$(basename "$ARCHIVE") -C /data"

echo "restored into ${VOL}"