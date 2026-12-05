# Bunge Graph

A graph visualization of Kenya's 13th Parliament: every member and everything they spoke on.

Live at **[bunge-graph.mwananchi.tech](https://bunge-graph.mwananchi.tech)**.

## How it works

`site/` is a static page with no framework and no build step: `index.html`, `style.css` and vanilla JS in `site/js/`, drawn on a canvas with [d3](https://d3js.org) for zoom and animation, plus pre-built data. Nothing runs on the server. The JS files are classic scripts loaded in order and share top-level scope, so a file may only call later files' functions from inside functions, not at load time.

`scripts/update.sh` rebuilds `site/` from the database:

| Step | Script | Output |
|---|---|---|
| Export (read-only) | `export.sh` | `build/csv/` |
| Join into per-member files | `build.py` | `site/data/index.json`, `site/data/s/*.json` |
| Download photos | `photos.sh` | `build/photos/` |
| Pack photos into one sprite | `atlas.mjs` | `site/faces.jpg` |
| Precompute the force layout, shard bill and topic detail | `layout.mjs` | `site/data/all.json`, `site/data/i/*.json` |

## Run locally

```bash
npm run serve            # http://localhost:8000
```

To refresh the data you need Node 22, Python 3, `psql` and Playwright's Chromium:

```bash
npm ci && npx playwright install chromium-headless-shell
DATABASE_URL=postgres://… npm run data
```
