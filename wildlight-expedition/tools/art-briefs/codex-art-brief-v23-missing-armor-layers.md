# Art v23: the twelve armor layers that are still missing (generate bitmap images)

Wildlight Expedition heroes wear armor as a transparent layer drawn over the hero picture. READ FIRST: `C:\Temp\Game\codex-art-brief-v12-armor-layers.md` (what a layer is, the three armors `leatherarmor`, `chainmail`, `platearmor`, the method and the rules) and `C:\Temp\Game\codex-art-brief-v15-armor-attack-layers.md` (layers that fit one weapon's attack picture; the same method and checks apply here).
These twelve layers were not made earlier because the image generator ran out of quota. Use your built-in image generation tool for the armor pictures (never draw armor with code; code only to measure, compare, cut out and save). Do NOT edit or overwrite any existing file. Another process works on the other section at the same time: do not touch its files or scratch folders.

## What to make
Each layer has the SAME canvas size as the base picture it fits, contains only the armor pieces (chest piece, shoulders, bracers, belt, greaves and boots as in the existing layers; never over the face, hair, hands or the weapon and its effects) and is fully transparent elsewhere. The armor must look exactly like the existing layers of that hero and armor (same design, same colours): look at `C:\Temp\Game\assets\armor\<hero>-<armor>-attack.webp` and at the layers of the same hero's other weapons (`<hero>-<armor>-<weapon>-attack.webp`), then fit the design to the pose of the base picture.
Method (as in v12 and v15): in edit mode take the base picture and make the full picture of the same figure wearing the armor (same pose, face, weapon, effects, canvas), then cut the layer out by comparing it with the base picture (keep only the armor pixels, clean specks, fill small holes, smooth edges, no fringe). Verify each layer over its base picture on a dark and a light background: the hero must look armored, no floating pieces, nothing over the face, no clothes poking through. Redo bad ones.

## Files
Output into `C:\Temp\Game\assets\armor\` as PNG AND WebP (quality 92, alpha kept), exactly these names (these files do not exist yet):
- Section E (6 layers):
  - `elric-leatherarmor-solar-attack`, `elric-chainmail-solar-attack`, `elric-platearmor-solar-attack`: base `assets\heroes\elric-solar-attack.webp`
  - `elric-platearmor-tempest-attack`: base `assets\heroes\elric-tempest-attack.webp` (the leather and chain layers of this picture already exist: copy their design)
  - `tavi-platearmor-recurve-attack`: base `assets\heroes\tavi-recurve-attack.webp` (the leather and chain layers already exist)
  - `tavi-platearmor-repeater-idle`: base `assets\heroes\tavi-repeater-idle.webp` (the leather and chain idle layers of the repeater already exist)
- Section F (6 layers):
  - `maren-leatherarmor-lance-attack`, `maren-chainmail-lance-attack`, `maren-platearmor-lance-attack`: base `assets\heroes\maren-lance-attack.webp`
  - `tobin-leatherarmor-sunfist-attack`, `tobin-chainmail-sunfist-attack`, `tobin-platearmor-sunfist-attack`: base `assets\heroes\tobin-sunfist-attack.webp`
- A contact sheet `C:\Temp\Game\assets-preview-v23-<letter>.html`: for each layer the base picture, the layer alone on a checkerboard and the layer over the base (dark and light backgrounds).
- Scratch files only in `C:\Temp\Game\.art-scratch-v23-<letter>\`.
- Finish with the list of files and sizes and an honest note on how well each fits.
