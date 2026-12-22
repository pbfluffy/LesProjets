#!/usr/bin/env bash
# Puts the Shorts and carousel pictures named in schedule.json into KV, where /media/<file> serves them to Instagram.
# Already uploaded files are skipped (KV writes are limited on the free plan); FORCE=1 uploads them again.
# Usage: ./upload-media.sh [--local]      (--local = the wrangler dev copy of KV, for testing)
# Videos come from the series folder's out/, carousel pictures from promo/carousels/<id>/NN.jpg (schedule name
# "<id>-NN.jpg"); override with MEDIA_DIR=... / CAROUSEL_DIR=...
set -euo pipefail
cd "$(dirname "$0")"
DIR="${MEDIA_DIR:-$HOME/Documents/AI documents/Montreal French/out}"
CAR="${CAROUSEL_DIR:-$HOME/Documents/AI documents/Montreal French/promo/carousels}"
WHERE="--remote"; [ "${1:-}" = "--local" ] && WHERE="--local"
HAVE="$(npx wrangler kv key list --binding REELS --prefix media: $WHERE 2>/dev/null || echo '[]')"
node -e "for (const x of require('./schedule.json')) for (const f of x.images || [x.file]) console.log(f)" | while read -r f; do
  if [ -z "${FORCE:-}" ] && grep -q "\"media:$f\"" <<<"$HAVE"; then echo "have $f"; continue; fi
  case "$f" in
    s[0-9]*.jpg) src="${STORY_DIR:-$HOME/Documents/AI documents/Montreal French/promo/stories}/$f" ;;   # stories
    p[0-9]*.jpg) src="${FEED_DIR:-$HOME/Documents/AI documents/Montreal French/promo/feed}/$f" ;;   # single feed pictures
    *.jpg) id="${f%-*}"; src="$CAR/$id/${f##*-}" ;;
    *) src="$DIR/$f" ;;
  esac
  echo "uploading $f"
  npx wrangler kv key put --binding REELS "media:$f" --path "$src" $WHERE </dev/null   # keep it off the file list
done
