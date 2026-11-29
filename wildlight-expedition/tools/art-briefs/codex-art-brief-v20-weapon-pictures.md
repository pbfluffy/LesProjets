# Art v20: hero pictures and armor layers for the 30 new weapons (generate bitmap images)

Wildlight Expedition has 30 new weapons. In battle the hero is drawn with the picture of the OLDER weapon each one is modelled on (its `pose`); they need their own pictures. Work is split per hero into two parts: **part 1** (idle + attack pictures of the hero holding the new weapon) and **part 2** (armor layers that fit the new attack pictures). Your section letter says which: `A1` = Tavi pictures, `A2` = Tavi armor layers, `B1`/`B2` = Iona, `C1`/`C2` = Milo, `D1`/`D2` = Rook, `E1`/`E2` = Elric, `F1`/`F2` = Maren, `G1`/`G2` = Tobin. (Part 2 only starts when part 1 of the same hero is finished.)
Use your built-in image generation tool for every picture: do NOT draw anything with code and do not fake images (code only to measure, compare, cut out, convert and save). Do NOT overwrite any existing file (all names below are new). Other sections work at the same time: do not touch their files or scratch folders. READ FIRST for the rules and methods: `C:\Temp\Game\codex-art-brief-v12-armor-layers.md` and `C:\Temp\Game\codex-art-brief-v15-armor-attack-layers.md` (armor), and `C:\Temp\Game\codex-art-brief-v16-twin-hands.md` (how a new pose is made from an existing picture in edit mode).

## Part 1: hero pictures (sections A1 to G1)
For each weapon of the hero, make TWO pictures of the SAME hero holding the new weapon:
- `C:\Temp\Game\assets\heroes\<hero>-<id>-idle.png|webp` and `<hero>-<id>-attack.png|webp` (PNG and WebP quality 92, alpha kept).
- Method: edit mode from the hero's existing pictures of the weapon in the column "base" (`<hero>-<base>-idle.webp` and `-attack.webp` in `C:\Temp\Game\assets\heroes\`): keep EVERYTHING the same (pose, face, hair, outfit, colours, camera, **canvas size**, feet at x 50% and y 97.46% of the height, same scale) and change only the weapon: its shape, size and colours as described, the way the hero holds it, and the attack effect / trail colour and shape so they suit the weapon (ice for frost, lightning for storm, fire for ember, gold for sun...). The attack picture keeps the base attack's pose and energy; a trail or effect stays fully inside the canvas.
- If `C:\Temp\Game\assets\items\<id>.png` exists, use it as the design reference of the weapon (same weapon, same colours); otherwise follow the description.
- The idle picture has the weapon held calmly; the weapon never covers the face; no text, no halo, transparent background.
- Check every picture by looking: same hero, only the weapon changed, nothing cut off, feet in the same place as the base picture. Redo bad ones.
- A contact sheet `C:\Temp\Game\assets-preview-weapons-<hero>.html`: for each weapon the base idle, base attack, new idle, new attack on dark and light backgrounds with the feet line (97.46%) and centre line marked.
- Scratch only in `C:\Temp\Game\.art-scratch-v20-<hero>1\`.

## Part 2: armor layers (sections A2 to G2)
For each weapon of the hero and each armor in `leatherarmor`, `chainmail`, `platearmor`: ONE transparent layer that fits the new ATTACK picture `C:\Temp\Game\assets\heroes\<hero>-<id>-attack.webp` exactly (same canvas), containing only the armor pieces over the body (never the face, hair, hands or the weapon and its effects), made exactly as in v15 (edit mode: full armored picture, then cut the layer out by comparing with the base picture). The three armors must look exactly like the hero's existing layers (style reference: `C:\Temp\Game\assets\armor\<hero>-<armor>-attack.webp` and `<hero>-<armor>-<base>-attack.webp`).
- Output: `C:\Temp\Game\assets\armor\<hero>-<armor>-<id>-attack.png|webp` (quality 92, alpha kept).
- Also check the new IDLE picture of each weapon with the generic idle layers (`<hero>-<armor>-idle.webp` over `<hero>-<id>-idle.webp`): if a combination looks wrong, make `<hero>-<armor>-<id>-idle.png|webp` for it and say which.
- Verify each layer over its base picture on dark and light backgrounds (no floating pieces, nothing over the face or weapon). Contact sheet `C:\Temp\Game\assets-preview-armor-weapons-<hero>.html` (base, layer alone on a checkerboard, layer over the base).
- Scratch only in `C:\Temp\Game\.art-scratch-v20-<hero>2\`.

## The weapons (id: description; base picture to edit)
**Tavi** (canvas 526x512, bows; faces right, draws a bow):
- `recurve`: a sleek recurved bow in pale wood with a green string; base `bow`.
- `repeater`: a compact repeating crossbow with a box magazine of bolts on top; base `crossbow`.
- `stormbow`: a dark bow with blue-white lightning wrapped around the limbs, lightning on the arrow; base `longbow`.
**Iona** (canvas 606x512, staves):
- `moonstaff`: a silver staff topped with a crescent moon, pale silver-blue bolts; base `staff`.
- `bloomstaff`: a wooden staff with a blooming pink flower on top, pink petals as the effect; base `heartwood`.
- `emberstaff`: a staff with a glowing red-orange ember crystal, fiery bolts; base `stormstaff`.
**Milo** (canvas 560x512, farm tools; weapons are held two-handed or one-handed like the base):
- `shovel`: a farm shovel with a worn wooden handle; base `pitchfork`.
- `hoe`: a garden hoe with a wooden handle and a small iron blade; base `pitchfork` (the attack is a quick chop with the hoe).
- `scythe`: a long curved scythe, a wide sweeping cut; base `pitchfork`.
- `mallet`: a huge wooden-handled iron maul, a heavy overhead slam like the axe; base `woodaxe`.
**Rook** (canvas 620x512, daggers):
- `maingauche`: a parrying dagger with a swept guard and a bell hilt; base `dagger`.
- `stiletto`: a very thin needle-like dagger; base `dagger`.
- `kukri`: a curved Gurkha-style knife; base `dagger`.
- `triple`: three small dirks fanned out between the fingers of each hand like the twin daggers; base `twindaggers`.
- `assassin`: a dark, wicked dirk with a red gem in the hilt; base `dagger`.
**Elric** (canvas 640x512, tomes):
- `spark`: a rolled scroll with sparks and tiny lightning; base `tome`.
- `frosttome`: a book with a blue icy cover and frost crystals, icy blue magic; base `tome`.
- `missile`: a book with three glowing violet bolts flying out; base `tome`.
- `tempest`: a heavy book with a storm swirl and lightning on the cover; base `grimoire`.
- `solar`: a golden book with a radiant sun on the cover, golden-white blaze; base `grimoire`.
**Maren** (canvas 820x512, spears):
- `banner`: a spear with a red war banner under the blade; base `spear`.
- `pike`: a very long pike with a small steel head; base `spear`.
- `trident`: a three-pronged trident; base `spear`.
- `glaive`: a pole weapon with a long curved blade, a wide sweep; base `halberd`.
- `lance`: a long heavy lance with a conical guard, a charging thrust; base `spear`.
**Tobin** (canvas 600x512, fists):
- `knuckles`: a pair of iron knuckle dusters on both fists; base `wraps`.
- `beads`: a string of wooden prayer beads wound round the fists, a calm strong stance; base `gauntlets`.
- `claws`: a pair of clawed gloves with four steel claws each; base `wraps`.
- `thunder`: a pair of heavy gauntlets with blue lightning; base `gauntlets`.
- `sunfist`: a pair of golden gloves with a sun symbol, golden shockwave; base `gauntlets`.

## Finish
Finish with the list of files and sizes and an honest note on how well each picture fits.
