---
name: corgi-farm
description: Run, verify and ship changes to Corgi Farm (hand-painted 2.5D farming game: crops, animals, day/night, Three.js), including making new art with Codex. Use when editing anything under corgi-farm/.
---

Read `corgi-farm/CLAUDE.md` first (files, and the art rules the code depends on).

## Run
`preview_start` with name `corgi-farm` (port 5186) → `http://localhost:5186/corgi-farm/`. After switching branches
or changing `vite.config.js`, stop and start it again (a stale server 500s on `virtual:pwa-register`).
In the dev server `window.__farm` exposes `state`, `corgi`, `scene`, `camera`, `refresh()`, `spawnAnimal()`, `act()`
and `sleep()`, so a check can set `__farm.state.time = 21 * 60` (night), `__farm.state.weather = 'rain'`, move
`__farm.corgi.position`, or edit plots and call `__farm.refresh()` instead of playing for minutes. Keep a copy of
`localStorage["corgiFarm.save.v1"]` in a variable that survives reloads (an edit reloads the page) or clear it after.
Key presses for walking tests: dispatch `keydown`/`keyup` with `code: 'KeyW'` etc. on `window`; zoom with `WheelEvent`.

## Verify
- `npm test` in `corgi-farm/` for any rule change (`src/state.js`); add a test for new rules.
- Look at day (10:00), dusk (19:00), night (21:30: window and lantern glow) and rain; check console errors
  (`art missing:` warnings name a picture that is in `meta.json` but not in `src/art/`).
- Walk in all four directions (front/back/side frames, mirrored when walking left) and press the paw (work pose).
- Check a phone viewport (`resize_window` mobile): joystick, paw button, vertical hotbar, camera pull-back.
- Built app / PWA: `preview_start` name `corgi-farm-build` (`vite preview` on 5187); the service worker must control
  `/corgi-farm/` and precache the art. Unregister it and clear its caches afterwards.
- New crop/animal/item: rules in `state.js`, EN+TH names in `i18n.js`, its icon key in `main.js`, and pictures (below);
  a fallback model in `models.js` is optional.

## Art (Codex)
All pictures are painted by **Codex CLI** with its image tool; never draw art with code. The brief that made the set is
`corgi-farm/tools/art-briefs/corgi-farm-art-brief-v1.md` (style rules, camera angle, canvases, the ground line at
x 50% / y 94%, sections A anchor, B Pumba frames, C crops, D animals, E buildings and props, F textures, G icons).
1. Before any Codex batch show the Codex usage table (`node "C:\Users\Pumba\Documents\AI documents\Montreal
   French\codex-usage.mjs"`), and again after it.
2. Write a new brief by copying v1 (keep "The look", "The main character" and the measurement rules; add only the new
   pictures; point at existing pictures in `C:\Temp\CorgiArt\out\<section>\` as references for style and scale).
   Work folder: `C:\Temp\CorgiArt` (refs in `ref\`, output in `out\<section>\`, contact sheets `preview-<section>.html`).
3. Run Codex from a Terminal tab whose cwd is the repo (the tab cannot start in `C:\Temp\CorgiArt`), with `-C`:
   `codex exec -m gpt-6.2-sol -s workspace-write --skip-git-repo-check -C C:\Temp\CorgiArt "Read C:\Temp\CorgiArt\<brief>.md and do exactly what it says. Your section is <X>."`
   Run a style anchor first and look at it before starting the rest; then up to 6 tabs in parallel (chain two
   sections in one tab with `;`). A section writes its files only at the very end (20-40 min); watch for
   `out\<X>\meta.json` + `preview-<X>.html` with a `Monitor`. The v1 set (76 pictures, 10 sections) used about 55% of
   one 5-hour Codex window.
4. Look at the pictures (Read the PNGs), then `node tools/import-art.cjs` (copies WebP sprites + JPG textures into
   `src/art/` and merges `meta.json`; a later section overrides an earlier one with the same name). The game picks
   each picture up by name; anything still missing falls back to the 3D model.
5. Tune scale in code, not by repainting: `CORGI_M` / `ANIMAL_M` in `actors.js`, `CROP_M` in `main.js`, the widths
   passed to `building()` / `fit()` in `world.js`.

## Ship
1. `npm run build`, then the ESLint `no-undef` gate (root `CLAUDE.md`).
2. Merge to `main`: `deploy.yml` runs `npm test`, builds, and copies `dist/` to `_site/corgi-farm/`.
   No Firestore rules or Worker.
