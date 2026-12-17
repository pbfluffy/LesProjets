---
name: corgi-farm
description: Run, verify and ship changes to Corgi Farm (3D farming game: crops, animals, day/night, Three.js). Use when editing anything under corgi-farm/.
---

Read `corgi-farm/CLAUDE.md` first.

## Run
`preview_start` with name `corgi-farm` (port 5186) → `http://localhost:5186/corgi-farm/`.
In the dev server `window.__farm` exposes `state`, `corgi`, `refresh()`, `spawnAnimal()`, `act()` and `sleep()`, so a
check can set `__farm.state.time = 21 * 60` (night), `__farm.state.weather = 'rain'`, move `__farm.corgi.position`,
or edit plots and call `__farm.refresh()` instead of playing for minutes. Clear `localStorage["corgiFarm.save.v1"]`
afterwards.

## Verify
- `npm test` in `corgi-farm/` for any rule change (`src/state.js`); add a test for new rules.
- Look at day (10:00), dusk (19:00), night (21:30) and rain; check console errors.
- Check a phone viewport (`resize_window` mobile): joystick, paw button, vertical hotbar, camera pull-back.
- New crop/animal/item: add it in `state.js`, a model in `models.js` (and its icon key in `main.js`), EN+TH names in
  `i18n.js`.

## Ship
1. `npm run build`, then the ESLint `no-undef` gate (root `CLAUDE.md`).
2. Merge to `main`: `deploy.yml` runs `npm test`, builds, and copies `dist/` to `_site/corgi-farm/`.
   No Firestore rules or Worker.
