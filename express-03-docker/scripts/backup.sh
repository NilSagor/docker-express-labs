#!/usr/bin/env bash
set -euo pipefail

VOL="${1:-notes-data}"
OUT="${2:-./backups}"

mkdir -p "$OUT"
FILE="${VOL}-$(date +%Y%m%d-%H%M%S).tar.gz"

docker run --rm \
  -v "${VOL}":/data:ro \
  -v "$(cd "$OUT" && pwd)":/backup \
  alpine tar czf "/backup/${FILE}" -C /data .

echo "${OUT}/${FILE}"