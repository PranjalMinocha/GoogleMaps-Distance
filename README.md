# GoogleMaps-Distance — Map Distance Detection

**[Explore the live demo](https://nearfield-map-lab.vercel.app/)**

An interactive browser adaptation of the original map-image computer vision project. Place an anchor and find the nearest detected road or building, with a visible distance line and explainable segmentation overlays.

## Features

- Nine original map samples, click/drag positioning and keyboard arrow controls.
- Road, building or either-feature targets; optionally skip the containing building.
- RGB palette segmentation, connected components and exact nearest-boundary search.
- Adjustable tolerance, region/boundary views, and optional meters-per-analysis-pixel calibration.
- Local image uploads. No backend, API key, server wake-up, OpenCV download or build step.

This is image analysis, not live Google Maps or routing. Color matching is intended for the original map palette and does not reliably recognize arbitrary maps or photos. Distances are pixels unless a known scale is supplied. The original notebook is retained. See [METHODOLOGY.md](METHODOLOGY.md) for algorithm changes, limitations and image handling.

## Run locally

```sh
python -m http.server 8080 --directory web
```

Open http://localhost:8080. Use HTTP rather than opening the HTML file directly so the local Web Worker can load.

## Checks

```sh
node --check web/app.js
node --test tests/engine.test.cjs
```

No npm dependencies are required. Tests verify color classes, exact geometry against brute force, containing-building exclusion, zero-distance results, noise filtering, footer exclusion and no-match cases. GitHub Actions runs these checks on pushes and pull requests.

## Deploy

Import the repository into Vercel, select **Other**, and leave Root Directory at the repository root. `vercel.json` sets static output to `web` with no build command or environment variables. Cloudflare Pages can likewise publish `web` without a build command. Linked GitHub pushes automatically redeploy on Vercel.
