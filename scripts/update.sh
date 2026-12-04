#!/usr/bin/env bash
# Rebuild everything under site/ from the database. Needs DATABASE_URL,
# python3, node (npm ci) and Playwright's Chromium.
set -euo pipefail
cd "$(dirname "$0")/.."
bash scripts/export.sh
python3 scripts/build.py
bash scripts/photos.sh
node scripts/atlas.mjs
node scripts/layout.mjs
