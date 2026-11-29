# Art v17: armor layers for the right-hand and left-hand attack pictures (generate bitmap images)

Wildlight Expedition heroes wear armor as a transparent layer drawn over the hero picture (see `C:\Temp\Game\codex-art-brief-v12-armor-layers.md` and `C:\Temp\Game\codex-art-brief-v15-armor-attack-layers.md`, READ BOTH FIRST: they explain what a layer is, the three armors `leatherarmor`, `chainmail`, `platearmor`, the method and the rules; they all apply here).
New: the twin weapons now have two attack pictures, one for the RIGHT hand and one for the LEFT hand. Each needs its own armor layers, because the body is in a different pose.
Use your built-in image generation tool for the armor pictures (never draw armor with code; code only to measure, compare, cut out and save). Do NOT edit or overwrite any existing file. Other processes work on other heroes at the same time: do not touch their files or scratch folders.

## Sections (the letter you were started with)
- A: Bren, weapon `twin`: base pictures `C:\Temp\Game\assets\heroes\bren-twin-attackR.webp` and `bren-twin-attackL.webp`. Style reference for the three armors: `C:\Temp\Game\assets\armor\bren-<armor>-twin-attack.webp` (the layers of the old single attack picture).
- B: Rook, weapon `twindaggers`: base pictures `rook-twindaggers-attackR.webp` and `rook-twindaggers-attackL.webp`. Style reference: `C:\Temp\Game\assets\armor\rook-<armor>-twindaggers-attack.webp`.
- C: Tobin, weapon `wraps`: base pictures `tobin-wraps-attackR.webp` and `tobin-wraps-attackL.webp`. Style reference: `C:\Temp\Game\assets\armor\tobin-<armor>-attack.webp` (no weapon in the name: his first weapon uses the generic layers) and `-idle.webp`.
(If your tools cannot open WebP, convert copies to PNG in your scratch folder.)

## What to make: 6 layers for your hero
For each of the two base pictures (`attackR`, `attackL`) and each armor in `leatherarmor`, `chainmail`, `platearmor`: ONE transparent layer with the SAME canvas size as that base picture, containing only the armor pieces placed exactly over that picture's body (chest piece, shoulders, bracers, belt, greaves/boots as in the style reference; never over the face, hair, hands, weapons or their trails). The three armors must look exactly like the style reference (same design, same colours), only fitted to this pose.
Method (as in v12 / v15): in edit mode take the base picture and make the full picture of the same figure wearing the armor (same pose, face, weapons, effects, canvas), then cut the layer out by comparing it with the base picture (keep only the armor pixels, clean specks, fill small holes, smooth edges, fully transparent elsewhere, no fringe).
Verify each: put the layer over the base picture on a dark and a light background and look: the hero must look armored, no floating pieces, nothing over the face or the weapons, no clothes poking through. Redo bad ones.

## Output
- `C:\Temp\Game\assets\armor\<hero>-<armor>-<weapon>-attackR.png` and `.webp`, and the same with `attackL` (quality 92, alpha kept), exactly this naming (the weapon id between the armor and `attackR` / `attackL`; for Tobin the weapon id is `wraps`).
- A contact sheet `C:\Temp\Game\assets-preview-armor-hands-<hero>.html`: for each armor and each hand: the base picture, the layer alone on a checkerboard, and the layer over the base.
- Scratch files only in `C:\Temp\Game\.art-scratch-v17-<hero>\`.
- Finish with the list of files and sizes and an honest note on how well each fits.
