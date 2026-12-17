# Corgi Farm art v1: hand-painted pictures for a cozy 2.5D farming game (generate bitmap images)

Corgi Farm is a browser farming game (`C:\Temp\LesProjets\corgi-farm`). Today every object is a plain 3D shape built in
code and it looks cheap. The game is moving to **hand-painted 2.5D art**: every character, animal, crop, building and
prop becomes a painted picture standing upright in the 3D world (a "billboard"), and the ground becomes painted,
seamlessly tiling textures. The game adds real lighting, day/night tint, weather and shadows on top.

You make ONE section (the letter you were started with). Use your **built-in image generation tool** for every
picture: do NOT draw art with code and do not fake images. You may use code only to measure, crop, scale, remove a
flat background, convert, composite and save. Other processes work on other sections at the same time: touch only your
own files and your own scratch folder. Never overwrite an existing file; if a file of your name exists, stop and report.

## The look (all sections)
- **Cozy hand-painted storybook game art**, ORIGINAL: it must not imitate or copy any existing game (no Harvest Moon,
  Stardew Valley or Animal Crossing look-alikes, characters, logos or UI). Soft painterly shading with gentle texture,
  clean confident **warm dark-brown outlines** (not black), rounded chunky cute shapes, warm saturated but not neon
  colours (meadow greens, butter yellow, terracotta, sky blue, cream), a little rim light. Family friendly.
- **Camera**: every picture is seen from the game's camera: a **high three-quarter view, about 45° above the ground,
  looking north**, the way a top-down farming RPG shows the world. Objects show their front face and some of their top
  (roofs, crates and crop leaves are visibly seen from above at that angle). Never a flat side elevation, never a pure
  top-down view (except the ground textures).
- **Light**: soft neutral daylight from the upper left. No cast shadow on the ground and no ground patch under objects
  (the game draws real shadows). No text, letters, numbers, logos, signatures or watermarks anywhere.
- **Transparent background** (true alpha) for every sprite: no halo, no white or coloured fringe, no leftover
  background specks. Check every sprite on a dark (#1d2a1a) and a light (#f4efe2) background at 1x and at 4x on the edges.
- **The ground line**: for every sprite the point where it stands on the ground is at **x = 50% and y = 94%** of the
  canvas (feet, legs, stalk base, building base). Nothing may be cut off at any canvas edge; leave a few px of margin.
- Same subject in several pictures (poses, frames, growth stages): generate the FIRST picture from the description,
  then make every other picture in **edit mode** from that first picture (plus any other picture named), so the design,
  colours, proportions and scale stay identical; only the pose or stage changes. Same canvas, same scale.
- Save each picture as **PNG and WebP** (WebP quality 90, alpha kept), same name, in your section's output folder
  `C:\Temp\CorgiArt\out\<letter>\`. Scratch files ONLY in `C:\Temp\CorgiArt\.scratch-<letter>\`.

## The main character: Pumba the corgi (sections A and B)
Pumba is the owner's real corgi and already has an official cartoon design: look at
`C:\Temp\CorgiArt\ref\corgi-happy.png` and `C:\Temp\CorgiArt\ref\corgi-idle.png` and keep that **face, fur colours
(golden tan with a darker sable saddle, cream-white chest, muzzle, blaze and paws), big upright ears with pink
insides, big shiny brown eyes, black nose and huge fluffy tail**, the same outline and painting style. Differences for
the farm: Pumba stands and walks on **all four legs** like a real corgi (long low body, short legs), and wears a
**woven straw farmer's hat with a red band** instead of the red beanie. No backpack. Happy, curious expression.
Pumba is the hero: cute, clear at small size (the game shows Pumba about 90-120 px tall on a phone).

## The world (for scale and colour)
`C:\Temp\CorgiArt\ref\current-game-layout.jpg` is today's game seen from the game camera (ignore its plain look; use
it for the layout, the camera angle and relative sizes): a field of 10x6 crop plots, a farmhouse, a red barn with a
silo, an animal pen with a wooden fence, a market stall, a shipping crate with a blue flag, a pond, trees and lanterns.
Relative sizes in the world: corgi about 1 m long; chicken 0.5 m; sheep and goat 1.1 m; cow 1.8 m long; one crop plot
1 m wide; house 7 m wide; barn 7 m wide.

---

## Section A: the style anchor (do this one with extra care: every other section copies it)
Output `C:\Temp\CorgiArt\out\A\`.
1. `corgi-idle-front` 512x512: Pumba standing on four legs facing the viewer (walking "down"/south), head slightly
   tilted, tail visible behind. The body is about 55-65% of the canvas width.
2. `corgi-idle-side` 512x512: Pumba standing, facing RIGHT (east), seen from the side at the camera angle, full long
   body, fluffy tail on the left. Edit mode from 1.
3. `corgi-idle-back` 512x512: Pumba standing, facing away (walking "up"/north): back, hat brim and crown, ears from
   behind, fluffy tail and fluffy bottom. Edit mode from 1.
4. `crop-seeds` 256x384: a freshly sown seed spot: a tiny mound of dark soil with a few seeds and one or two tiny green
   specks (stage 0 of every crop). Ground line rule applies; it is small and sits at the bottom of the canvas.
5. `crop-turnip-1` 256x384: a turnip sprout: two to three small round leaves. 6. `crop-turnip-2`: a young turnip
   plant, bigger leafy rosette, a hint of white top in the soil. 7. `crop-turnip-3`: a READY turnip: a big leafy green
   top and a plump white-and-purple turnip bulging out of the soil, clearly harvestable and appetising. 5-7: all
   256x384, same scale, edit mode from each other. A plant never fills more than about 85% of the width.
8. `ground-grass.jpg` 1024x1024: a **seamlessly tiling** meadow grass texture seen straight from above (this one IS
   top-down), painted in the same style: short soft grass with subtle clumps, tiny clover and a few tiny flowers, low
   contrast so that it does not look busy when repeated 20 times. No shadows, no objects, no paths. Prove it tiles: make
   a 2x2 repeat and check there are no seams or obvious repeating spots; fix it if there are.
9. A contact sheet `C:\Temp\CorgiArt\preview-A.html`: every picture on dark and light backgrounds, the ground line
   marked; the three corgi views next to each other at the same scale; the turnip stages in a row on a soil strip;
   the corgi standing on the grass tile next to the ready turnip at their world sizes (corgi 1 m long, plot 1 m).

---

## Section B: Pumba's other frames (needs section A finished; use A's three corgi pictures as references)
Output `C:\Temp\CorgiArt\out\B\`. All 512x512, same scale and ground line as section A, edit mode from the matching
`C:\Temp\CorgiArt\out\A\corgi-idle-<dir>.png` (and the A front picture as a second reference for the face).
- `corgi-walk-front-1`, `corgi-walk-front-2`: walking toward the viewer, two opposite steps (left front + right back
  leg forward, then the other pair); ears bounce a little; tail sways.
- `corgi-walk-side-1`, `corgi-walk-side-2`: walking to the RIGHT, two opposite steps of a trot.
- `corgi-walk-back-1`, `corgi-walk-back-2`: walking away, two opposite steps; tail and fluffy bottom wiggle.
- `corgi-act-front`, `corgi-act-side`, `corgi-act-back`: the "work" pose used for every farm action: front paws
  planted, head and shoulders dipped down toward the ground, tail up and wagging, a cheerful effort. No tool in the
  picture (the game shows the tool separately).
Contact sheet `C:\Temp\CorgiArt\preview-B.html`: the 3x3 grid of frames + the A idles, flip-book animation of each walk
cycle (idle, 1, idle, 2) at 6 fps, dark and light backgrounds.

---

## Section C1 / C2: crops (needs section A finished; match `out\A\crop-turnip-*` exactly in scale, soil and style)
Every crop: three pictures `crop-<id>-1` (sprout), `-2` (young plant, growing), `-3` (READY: clearly ripe, the
produce big, colourful and readable at 60 px), 256x384, ground line rule, edit mode within one crop. Plants must be
clearly different from each other at a glance. Tall crops may use the full height; none may be cut off.
- **C1** (output `out\C1\`): `carrot` (feathery fronds; ready: bright orange shoulders showing), `potato` (bushy
  dark-green leaves; ready: small white-violet flowers and a few golden potatoes peeking from the soil), `strawberry`
  (low runners; ready: white flowers and several glossy red berries), `tomato` (staked plant tied to a little wooden
  stake; ready: clusters of round red tomatoes).
- **C2** (output `out\C2\`): `eggplant` (broad leaves, purple stems; ready: two or three glossy deep-purple eggplants
  hanging), `corn` (tall stalk, the ready one about 1.8x as tall as a ready tomato, cobs with golden kernels peeking out
  of the husks and silky tassels), `pumpkin` (big vine leaves and curly tendrils; ready: one large round orange pumpkin
  with a stem, the biggest crop).
Contact sheet `C:\Temp\CorgiArt\preview-<C1|C2>.html`: rows = crops, columns = seeds (from A) + stages 1-3, on a soil
strip, plus the A ready turnip for scale.

---

## Section D1 / D2: farm animals (needs section A finished; match its style; animals are as cute as Pumba)
Every animal: `<id>-idle` facing RIGHT standing, then `<id>-walk-1` and `<id>-walk-2` (two opposite steps, facing
RIGHT), edit mode from the idle picture. Ground line rule. Seen from the camera angle (some of the back visible).
- **D1** (output `out\D1\`): `chicken` 384x384 (plump white hen, red comb), `duck` 384x384 (white farm duck with an
  orange bill and feet), `sheep` 512x512 (round fluffy cream wool, dark face and legs).
- **D2** (output `out\D2\`): `goat` 512x512 (white-and-tan goat, small horns, a little beard), `cow` 640x512 (black and
  white dairy cow with a pink nose, a small brass bell on a red collar).
Make sure relative sizes work in the world (chicken half the corgi's length, cow almost twice). Contact sheet
`C:\Temp\CorgiArt\preview-<D1|D2>.html`: all pictures, flip-book walk cycles, and every animal next to the A corgi at
world scale.

---

## Section E1: buildings (needs section A finished; output `out\E1\`)
Buildings are painted at the camera angle (front wall + roof seen from above), base on the ground line, centred.
- `house` 1536x1280: a cosy farmhouse: cream plaster walls with timber corners, a red-brown tiled roof, a chimney, a
  green front door with a little porch and step in the middle of the front, two windows with flower boxes. Windows
  must be clearly visible glass panes (daytime: light blue reflections).
- `house-lights` 1536x1280: the SAME canvas, transparent everywhere EXCEPT the window panes and the door's small
  window, which are filled with a warm glowing yellow-orange lamplight (as at night). Make it by editing `house`, then
  cut out only the lit pane pixels so it lines up pixel-exactly over `house`.
- `barn` 1536x1280: a classic red barn with white trim and a big white-crossed double door at the front, a hay loft
  door above with hay showing, and a small round window.
- `barn-lights` 1536x1280: same idea as house-lights (only the round window and a warm glow in the door gap).
- `silo` 512x1024: a round silo next to the barn (grey-blue metal or brick with a domed cap); same style.
- `shop` 1024x896: a cheerful little market stall: wooden counter, a striped cream-and-green awning, crates of
  vegetables on the counter, a hanging blank wooden sign board (NO text on it).
Contact sheet `C:\Temp\CorgiArt\preview-E1.html`: each building alone on dark/light, house and barn with the lights
layer on top over a dark blue night tint, and everything next to the A corgi at world scale (house 7 m wide).

## Section E2: props and nature (needs section A finished; output `out\E2\`)
- `bin` 384x384: a wooden shipping crate with a little blue pennant flag on a pole.
- `trough` 512x256: a wooden feeding trough with some hay.
- `lantern` 256x512: a wooden post with a hanging black iron lantern; `lantern-light` same canvas, only the glowing
  glass and a soft warm glow around it (glow fades fully to transparent).
- `tree-1`, `tree-2`, `tree-3` 768x1024: three different round leafy broadleaf trees (one with a few red apples, one
  taller oak-like, one smaller and bushier), trunk base on the ground line.
- `bush` 384x320, `rock-1` and `rock-2` 256x256 (mossy grey stones of different shapes), `reeds` 256x256 (pond reeds
  and cattails).
- `flowers-1`, `flowers-2`, `flowers-3` 128x128: small wildflower clumps (yellow, pink, blue).
- `tuft-1`, `tuft-2`, `tuft-3` 128x128: small grass tufts in the green of `out\A\ground-grass.jpg`, to scatter on it.
Contact sheet `C:\Temp\CorgiArt\preview-E2.html`: all props on dark/light, and a little scene on the A grass tile with
the A corgi for scale.

## Section F: ground and material textures (needs section A finished; output `out\F\`)
Seamlessly tiling 1024x1024 JPG textures, seen straight from above, same painted style and palette as
`out\A\ground-grass.jpg`, low contrast (they repeat many times). Prove each tiles with a 2x2 repeat.
- `ground-path.jpg`: a packed earth farm path, warm light brown, a few small pebbles.
- `soil-dry.jpg`: freshly tilled garden soil in neat furrows running left-right, medium brown, crumbly.
- `soil-wet.jpg`: the same furrows watered: darker, richer brown, slightly glossy. Edit mode from soil-dry so the
  furrows line up exactly (the game cross-fades between them).
- `wood.jpg`: weathered warm wooden planks running left-right (for fences and the field edging).
- `water.jpg`: a calm pond surface seen from above, soft teal-green with gentle painted ripples and a few highlights.
Contact sheet `C:\Temp\CorgiArt\preview-F.html`: each texture 2x2 repeated, plus the grass from A, side by side.

## Section G: HUD item icons (needs section A finished; output `out\G\`)
256x256 transparent icons, the object large and centred (about 80% of the canvas), seen at a slight three-quarter
angle, same painted style and outline, readable at 40 px. No ground line rule for icons.
`hoe`, `can` (a green watering can), `seeds` (a small paper seed packet, no text), `turnip`, `carrot`, `potato`,
`strawberry`, `tomato`, `eggplant`, `corn`, `pumpkin` (the harvested produce, matching the crop pictures),
`egg` (brown hen egg), `duckEgg` (a larger pale blue-green egg), `milk` (a glass milk bottle with a red cap),
`goatMilk` (a small clay jug of milk), `wool` (a fluffy ball of cream wool), `fodder` (a bundle of hay tied with string),
`coin` (a shiny gold coin with a paw print).
Contact sheet `C:\Temp\CorgiArt\preview-G.html`: all icons at 256, 64 and 40 px on dark and light backgrounds.

---

## Measurements (every sprite section)
Write `C:\Temp\CorgiArt\out\<letter>\meta.json`: one entry per sprite `{"<name>": {"w":..,"h":..,"left":..,"top":..,
"right":..,"bottom":..}}` where left/top/right/bottom are the bounding box of pixels with alpha > 16, measured on the
final PNG. Textures: `{"<name>": {"w":1024,"h":1024,"tiles":true}}`.

## Checks before you finish
Look at every picture yourself (dark and light, 4x close-ups of edges). Regenerate a picture with: a halo or fringe,
something cut off at an edge, the wrong facing, the wrong camera angle (flat side view or pure top view), a different
design between frames or stages, text or a signature, a ground shadow, a size that breaks the world scale, a style that
does not match section A. Finish with: the files with their sizes, the contents of meta.json, and a section
**What is still imperfect**, honestly filled in (which picture, what is wrong, how visible).
