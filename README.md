# FUJIDITS

Fujifilm film simulations in the browser. Drop a frame, pick a film, export — every grade runs on your device in WebGL. Nothing is uploaded.

## Develop

```sh
npm install   # or: bun install
bun run dev
```

Open http://localhost:5173 — append `?demo` to load a bundled test frame.

## Build

```sh
bun run build   # typecheck + bundle to dist/
bun run lint    # oxlint
```

## What's inside

- **14 film simulations** — Provia, Velvia, Astia, Classic Chrome, Reala Ace, Pro Neg. Hi/Std, Classic Neg., Nostalgic Neg., Acros, Monochrome, Sepia, Eterna, Eterna Bleach Bypass
- **Recipe adjusters** (Fuji Q-menu style) — grain Off/Weak/Strong + size, Color ±4, Highlight/Shadow tone, WB shift R·B / M·G, Color Chrome FX Blue
- **Shareable recipes** — the current look lives in the URL hash (`#r=…`), copy it from the Recipe section
- **Compare** — hold-to-compare or draggable split view
- **Crop** (free / 3:2 / 4:3 / 1:1 / 16:9), **resize** on export, JPEG or PNG

## How it works

Each simulation is a parametric grade (tone curve, channel mix, split tone, grain, vignette) defined in `src/lib/filmsims.ts` and applied by a single GLSL fragment shader (`src/lib/gl/`). User adjustments are merged on top in `src/lib/adjust.ts`. Preview, dial thumbnails and export all share the same render path, so what you see is what you get.
