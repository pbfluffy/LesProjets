#!/usr/bin/env bash
# Puts the Shorts named in schedule.json into KV, where /media/<file> serves them to Instagram.
# Usage: ./upload-media.sh [--local]      (--local = the wrangler dev copy of KV, for testing)
# Videos come from the series folder; override with MEDIA_DIR=...
set -euo pipefail
cd "$(dirname "$0")"
DIR="${MEDIA_DIR:-$HOME/Documents/AI documents/Montreal French/out}"
WHERE="--remote"; [ "${1:-}" = "--local" ] && WHERE="--local"
for f in $(node -e "for (const x of require('./schedule.json')) console.log(x.file)"); do
  echo "uploading $f"
  npx wrangler kv key put --binding REELS "media:$f" --path "$DIR/$f" $WHERE
done
