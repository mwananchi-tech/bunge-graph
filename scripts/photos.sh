#!/usr/bin/env bash
# Download member photos listed in build/photos.txt into build/photos/.
# A failed download is skipped; that member gets a plain placeholder face.
set -uo pipefail
DIR=build/photos
mkdir -p "$DIR"
while read -r id url; do
  [ -n "$url" ] || continue
  printf '%s\0%s\0' "$id" "$url"
done < build/photos.txt |
  xargs -0 -n 2 -P 6 sh -c 'curl -sfL --max-time 30 -o "'"$DIR"'/$0.img" "$1" || echo "photo failed: $0"'
echo "photos: $(ls "$DIR" | wc -l | tr -d ' ')"
