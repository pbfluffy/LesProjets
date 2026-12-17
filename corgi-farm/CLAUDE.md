# Corgi Farm

A cozy 3D farming game in the browser: a corgi in a straw hat tills, plants, waters and harvests 8 crops, keeps
chickens, ducks, sheep, goats and cows, ships produce for gold, and sleeps through a day/night cycle with weather.
EN/TH. Vite + vanilla JS + Three.js (no React). Live at `/corgi-farm/`.

## Files

| File | What |
|---|---|
| `src/state.js` | **All game rules**, pure (no DOM / Three.js): crops, animals, prices, energy, shipping, `sleep()`. Tested by `test/state.test.js` (`npm test`). |
| `src/layout.js` | Where everything sits on the farm (field grid, house, barn, pen, pond, shop, bin, paths) + colliders. |
| `src/models.js` | Every model, built from primitives at runtime (corgi, animals, crops × 4 stages, items) + `renderIcons()` which renders HUD icons from the same models. |
| `src/world.js` | Terrain, instanced grass with wind shader, trees, buildings, pond shader, sky dome, stars, clouds, fireflies, rain; `update()` drives the day/night palette. |
| `src/main.js` | Renderer + bloom composer, input (keys, touch joystick, pinch/wheel zoom), movement/collisions, the "paw" action, sleep, save. |
| `src/ui.js`, `src/i18n.js`, `src/fx.js` | HUD + sheets (shop, bag, morning report, settings), EN/TH strings, particles/floating text. |

## Notes

- **No downloaded assets**: models are code. Geometries/materials are cached in `models.js` and shared; never
  dispose them per object.
- **Save** is `localStorage["corgiFarm.save.v1"]` only (no Firebase yet). Bump `SAVE_VERSION` in `state.js` and
  extend `loadGame()` when the save shape changes; `loadGame()` must keep repairing old/partial saves.
- **Graphics quality** `localStorage["corgiFarm.quality"]` = `high` (bloom, 2048 shadows, more grass) or `low`
  (default on touch devices). Change it in Settings; it applies after reload.
- Time: `SEC_PER_GAME_MIN = 0.5`, so a day (6:00 → 2:00) is 10 real minutes. Staying up past 2:00 = pass out.
- The camera looks toward -z, so buildings face +z. The shop is between the house and the barn for that reason.
- Grass blades use both triangle windings, not `DoubleSide`: double-sided Lambert flips the normal on back faces
  and turned half the blades black.
- **PWA**: `vite-plugin-pwa` (generateSW, prompt-to-reload toast in `src/registerPwaUpdate.js`, same as
  village-77). Manifest is `public/manifest.json`; the service worker is off in dev, so check it with the
  `corgi-farm-build` launch entry (`vite preview` on 5187).
- `public/icon-*.png`, `apple-touch-icon.png` and `thumb.jpg` (home-page card, og:image, manifest screenshot) are
  renders of the game itself (`makeCorgi()` / a 1280×720 frame), not drawn art. Redo them the same way if the
  corgi or the farm changes a lot.
- `window.__farm` (dev server only, stripped from builds) jumps the clock/position for browser checks.
