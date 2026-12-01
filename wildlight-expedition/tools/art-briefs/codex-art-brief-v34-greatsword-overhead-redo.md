# Art v34: redraw the "sword straight up" picture of Bren's greatsword swing (generate bitmap images)

Bren's greatsword swing plays: idle, `attackW` (wind-up, blade up and back), `attackU` (the sword straight up overhead), `attackM` (blade up and forward, hands above the head), `attackD`, `attackI`, `attack`, idle. The current `attackU` (`C:\Temp\Game\assets\heroes\bren-great-attackU.webp`) looks wrong, so you redraw it. Use your built-in image generation tool: do NOT draw anything with code and do not fake images (code only to measure, compare, cut out, convert and save). Do NOT overwrite any existing file: everything goes to NEW folders named below. Another section may work at the same time: do not touch its files or scratch folders.
READ FIRST: `C:\Temp\Game\codex-art-brief-v33-greatsword-overhead.md` (what the picture is for), `C:\Temp\Game\codex-art-brief-v32-greatsword-middle-pose.md`, `C:\Temp\Game\codex-art-brief-v30-greatsword-arms.md` and `C:\Temp\Game\codex-art-brief-v27-greatsword-swing.md` (pose rules, arm anatomy, flow check, armor layer method), `C:\Temp\Game\codex-art-brief-v12-armor-layers.md` and `C:\Temp\Game\codex-art-brief-v15-armor-attack-layers.md`.

## What is wrong with the current `attackU` (look at it next to `attackW` and `attackM` first)
1. The hands are jammed against the head: the pommel almost touches the forehead and the sword looks held against the face.
2. The arms are bunched into a diamond: the elbows flare out and both forearms cross in front of the head, with the shoulders shrugged up to the ears (it looks hunched, not stretched).
3. The head is smaller than in `attackW` and `attackM`, and sunk between the shoulders.
4. One foot looks lifted off the ground.

## The correct picture (Bren's canvas 812 x 512, feet at x 50% and y 97.46%, facing RIGHT, transparent)
The sword straight up overhead, the instant before it tips forward:
- BOTH arms reaching up and slightly forward, elbows nearly straight (only slightly bent) and NOT flared; the forearms parallel, side by side, never crossing in front of the face; the shoulders pulled DOWN and open (not shrugged), so there is a visible neck and a clear gap of about one third of a head height between the top of the head and the lowest hand.
- The hands high on the handle, the rear hand about one head-height above the top of his head, the front hand a hand-width above it, the pommel ABOVE his head (never touching it), the crossguard above the hands.
- The blade vertical, tilted a few degrees forward at most (the angle sits between `attackW`, where it leans back, and `attackM`, where it leans forward about 50 degrees).
- The torso upright with a slight arch backwards, the chest open, the head UPRIGHT looking forward, drawn at the SAME size relative to the body as the head in `attackW` and `attackM` (measure the head width in those two and match it).
- The legs in a stance between `attackW` and `attackM`: BOTH feet flat on the ground on the feet line (no lifted foot), knees slightly bent, weight on the back foot, the front foot a little forward.
- A gold arc trail starting behind the head and rising along the back of the blade (same style and colour as in `attackM`, a little longer than the current one).
Keep the same hero (face, hair, red scarf, white tunic, belt, brown trousers and boots), the same sword (shape, size, colours, gold crossguard) and the same lighting and line style. Make it in EDIT mode from `attackM` (arms and sword) with `attackW` as an extra reference (head and stance), and make 3 candidates; keep the best.

## Scale
The vertical blade makes the whole picture tall. If the figure plus the raised sword does not fit the 512 px canvas at the SAME scale as the other pictures, draw the figure a little smaller in the file (at most 15%, keeping the body proportions and the head size relative to the body exactly right), keep the feet line, and write down the exact scale factor you used compared with `attackW` (measure the distance from the feet line to the top of the head in both pictures). Nothing may be cut off: the blade tip and the trail stay fully inside the canvas. Do not shorten the sword.

## Section A: the picture (output `C:\Temp\Game\assets\heroes-v10\bren-great-attackU.png|webp`, same 812 x 512 canvas)
Check the pictures together in this order: idle, W, U (new), M, D, I, attack: the hands and the sword tip must travel in one smooth path with no jump larger than about a quarter of the travel between neighbours; the blade angle must go from W (up and back) through U (vertical) to M (up and forward) in even steps. Say honestly where a jump is larger, and report the head-width of W, U and M in pixels and the scale factor.

## Section B: armor layers (after A; output `C:\Temp\Game\assets\armor-v10\bren-<armor>-great-attackU.png|webp`)
For `leatherarmor`, `chainmail`, `platearmor` (3 layers): a transparent layer fitting the new `attackU` exactly (same canvas), only the armor pieces (never face, hair, hands, the sword or the trail), designed exactly like the existing `C:\Temp\Game\assets\armor\bren-<armor>-great-attackM.webp` layers, made by the v12 / v15 method. The armor must cover the raised arms correctly. Verify each over its picture on dark and light backgrounds.

## Output
- Contact sheet `C:\Temp\Game\assets-preview-v34-<section>.html`: for A the filmstrip W, old U, new U, M (dark and light, feet line and centre line marked); for B the picture, the layer alone on a checkerboard and the layer over the picture.
- Scratch only in `C:\Temp\Game\.art-scratch-v34-<section>\`.
- Look at every picture before finishing; redo bad ones. Finish with the list of files and sizes and an honest note on how well each fits.
