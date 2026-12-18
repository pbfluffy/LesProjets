# Corgi Farm

A cozy farming game in the browser: Pumba the corgi, in a straw hat, tills, plants, waters and harvests 8 crops, keeps
chickens, ducks, sheep, goats and cows, ships produce for gold, and sleeps through a day/night cycle with weather.
EN/TH. Vite + vanilla JS + Three.js (no React). Live at `/corgi-farm/`.

**Look: hand-painted 2.5D.** Every character, animal, crop, building, prop and HUD icon is a picture painted by Codex
(`src/art/`), shown on an upright panel in a real 3D world that adds the light, day/night tint, shadows, weather and
water. The ground, paths, soil, wood and pond are painted tiling textures. The old code-built 3D models (`models.js`)
remain only as the fallback for any picture that does not exist (so a half-imported art set still runs).

## Files

| File | What |
|---|---|
| `src/state.js` | **All game rules**, pure (no DOM / Three.js): crops, animals, prices, energy, shipping, `sleep()`. Tested by `test/state.test.js` (`npm test`). |
| `src/layout.js` | Where everything sits on the farm (field grid, house, barn, pen, pond, shop, bin, paths) + colliders. |
| `src/sprites.js` | Painted art: `sprite()` (one picture on a panel, ground point at the origin), `setPicture`/`setFlip` (frames), `spriteField()` (many copies in one draw call), `tex()` (textures), `hasArt()`, `artUrl()`, `blobShadow()`. |
| `src/actors.js` | Painted Pumba and animals: picks the frame from facing + movement (front/back/side, walk cycle, work pose). |
| `src/art/` | The pictures (WebP sprites, JPG textures) + `meta.json` (size and opaque bounding box of each). Filled by `tools/import-art.cjs`. |
| `src/world.js` | Terrain (grass texture + painted path mask shader), buildings, trees, props, pond, sky dome, stars, clouds, fireflies, rain; `update()` drives the day/night palette and the window/lantern glow layers. |
| `src/models.js` | Fallback 3D models built from primitives + `renderIcons()` for any icon without a painted picture. |
| `src/main.js` | Renderer + bloom composer, input (keys, touch joystick, pinch/wheel zoom), movement/collisions, the "paw" action, sleep, save. |
| `src/ui.js`, `src/i18n.js`, `src/fx.js` | HUD + sheets (shop, bag, morning report, settings), EN/TH strings, particles/floating text. |
| `tools/art-briefs/` | The Codex brief the art came from (sections A-G). Copy it for new art. |

## Art rules (the code depends on them)

- Sprite canvases have their **ground point at x 50% / y 94%**; `sprite()` puts that point at the object's origin.
- Pictures are painted from the game camera (high three-quarter view looking north). Panels stand **upright and are
  stretched by 1/cos(camera pitch)** instead of being tilted toward the camera: a tilted panel leans back into whatever
  stands behind it (Pumba's ears went through the porch). Panel normals point straight up so they light like the
  ground next to them.
- Scale is **metres per picture pixel, one value per family** (all frames of Pumba share one; all crops share
  `CROP_M`), set from the opaque width in `meta.json` (`fit()` in world.js). Pumba is drawn larger than life (1.6 m
  nose to tail) so he reads on a phone.
- Characters, animals and crops cast no real shadow (a panel's shadow is a smeared copy of the picture); they get a
  `blobShadow()`. Buildings, trees, rocks and props cast real shadows.
- Side-view pictures face RIGHT; walking left mirrors them with `setFlip()`. `spriteField()` batches never mirror (a
  negative instance scale flips the winding and the instance is culled).
- Night layers (`house-lights`, `barn-lights`, `lantern-light`) are the same canvas as their building with only the
  lit pixels, drawn additively; `update()` fades them in with `pal.night`.
- Names: `corgi-<idle|walk|act>-<front|side|back>[-1|-2]`, `<animal>-<idle|walk-1|walk-2>`, `crop-seeds`,
  `crop-<id>-<1|2|3>`, buildings `house barn silo shop bin trough lantern`, nature `tree-1..3 bush rock-1..2 reeds
  flowers-1..3 tuft-1..3`, textures `ground-grass ground-path soil-dry soil-wet wood water`, icons = the item id
  (`hoe can seeds turnip … egg duckEgg milk goatMilk wool fodder coin`).

## Notes

- **Save** is `localStorage["corgiFarm.save.v1"]` only (no Firebase yet). Bump `SAVE_VERSION` in `state.js` and
  extend `loadGame()` when the save shape changes; `loadGame()` must keep repairing old/partial saves.
- **Graphics quality** `localStorage["corgiFarm.quality"]` = `high` (bloom, 2048 shadows, more flowers and tufts) or
  `low` (default on touch devices). Change it in Settings; it applies after reload.
- Time: `SEC_PER_GAME_MIN = 0.5`, so a day (6:00 → 2:00) is 10 real minutes. Staying up past 2:00 = pass out.
- The camera looks toward -z and never turns, so buildings face +z and are painted from the front. The shop is
  between the house and the barn for that reason.
- **PWA**: `vite-plugin-pwa` (generateSW, skipWaiting). **Updates apply by themselves**, same as stock-ranges:
  each build writes `version.json`; `src/registerPwaUpdate.js` checks it on open, on return to the tab and every
  5 min, and when it differs reloads with an "Updating…" pill. It waits while a sheet is open or during the sleep
  fade; the autosave (every 2 s + pagehide) means nothing is lost. Manifest is `public/manifest.json`; the service worker is off in dev, so check it with the
  `corgi-farm-build` launch entry (`vite preview` on 5187). The precache includes the art (`webp`, `jpg`).
- `public/icon-*.png` and `apple-touch-icon.png` are the painted `corgi-idle-front` on a sky-and-meadow gradient
  (maskable: more padding); `thumb.jpg` (home-page card, og:image, manifest screenshot) is a 1280×720 frame of the
  painted game at 9:00 with the HUD hidden. Both were made in the dev preview (canvas `toDataURL`, saved through a
  small local receiver); the Browser pane must be on screen or the page draws no frames.
- `window.__farm` (dev server only, stripped from builds) exposes `state`, `corgi`, `scene`, `camera`, `refresh()`.
