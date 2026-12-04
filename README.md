# Bunge Graph

Every member of Kenya's 13th Parliament and everything they spoke on, as one interactive graph. Faces are members, ringed by seat; dots are bills and topics; each line is one member speaking on one item. Click a face to pull out that member's own graph, with AI summaries of each contribution and links to [Bunge Hub](https://bunge-hub.mwananchi.tech).

An experimental side project built on the [msingi](https://github.com/mwananchi-tech/msingi) / Bunge Hub database.

## How it works

`site/` is a static page with no framework and no build step: `index.html`, `style.css` and vanilla JS in `site/js/`, drawn on a canvas with [d3](https://d3js.org) for zoom and animation, plus pre-built data. Nothing runs on the server. The JS files are classic scripts loaded in order and share top-level scope, so a file may only call later files' functions from inside functions, not at load time.

`scripts/update.sh` rebuilds `site/` from the database:

| Step | Script | Output |
|---|---|---|
| Export (read-only) | `export.sh` | `build/csv/` |
| Join into per-member files | `build.py` | `site/data/index.json`, `site/data/s/*.json` |
| Download photos | `photos.sh` | `build/photos/` |
| Pack photos into one sprite | `atlas.mjs` | `site/faces.jpg` |
| Precompute the force layout | `layout.mjs` | `site/data/all.json` |

## Run locally

```bash
npm run serve            # http://localhost:8000
```

To refresh the data you need Node 22, Python 3, `psql` and Playwright's Chromium:

```bash
npm ci && npx playwright install chromium-headless-shell
DATABASE_URL=postgres://… npm run data
```

## Deploy

Vercel serves `site/` as-is (see `vercel.json`). `npm run deploy` ships to production and `npm run deploy:preview` makes a preview URL; both use the Vercel CLI through `npx`, so run `npx vercel login` once first. With the GitHub repo connected in Vercel, pushes to `main` also deploy. The [Refresh data](.github/workflows/refresh-data.yml) workflow rebuilds the data on the 2nd and 16th of each month and commits it; the push redeploys. It needs a `DATABASE_URL` repository secret.

AI summaries can be wrong; the page links each one to its sitting on Bunge Hub.
