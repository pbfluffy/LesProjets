# Art v24: in-between poses for Bren's twin-sword combo (generate bitmap images)

Bren's twin swords attack with the right sword first and the left sword second (an X). The game now plays only three pictures: the standing picture, `attackR` (the END of the right slash) and `attackL` (the END of the left slash). Between them the arms jump from one place to another in a single frame, which looks wrong. You paint the missing in-between poses so the arms visibly swing. Use your built-in image generation tool for every picture: do NOT draw anything with code and do not fake images (code only to measure, compare, cut out, convert and save). Do NOT overwrite any existing file: everything goes to NEW folders named below. Other sections work at the same time: do not touch their files or scratch folders. READ FIRST: `C:\Temp\Game\codex-art-brief-v21-rapier-twin-poses.md` (how the current twin pictures were made) and `C:\Temp\Game\codex-art-brief-v12-armor-layers.md` and `C:\Temp\Game\codex-art-brief-v15-armor-attack-layers.md` (armor layers).

## The pictures you start from (all on Bren's canvas, 812 x 512, feet at x 50% and y 97.46%, facing RIGHT, transparent)
- `C:\Temp\Game\assets\heroes\bren-twin-idle.webp`: standing, both swords held low at the sides.
- `C:\Temp\Game\assets\heroes\bren-twin-attackR.webp`: END of the right slash: the right arm swept forward and low with the right sword pointing forward-down, a gold arc trail above from high-back to the blade tip; the left sword held back and low (point down-back); wide low stance.
- `C:\Temp\Game\assets\heroes\bren-twin-attackL.webp`: END of the left slash: the left arm up and forward with the left sword high, a gold arc trail from low-front up to its tip; the right sword drawn back high behind the head (point up-back); body twisted the other way.

## How the arms should move (the choreography)
Right slash: the right arm starts HIGH and BACK (sword over the right shoulder), sweeps forward and down across the body, ends low-forward (= attackR). While it does, the left arm stays back and low, ready.
Left slash: the left arm starts LOW and BACK (already so in attackR), rises forward and up across the body, ends high-forward (= attackL). While it does, the right arm, which finished low-forward, travels back UP to a guard high behind the head (= attackL).
The three missing in-between poses are therefore:

## Section A: three pictures (output `C:\Temp\Game\assets\heroes-v4\bren-twin-<name>.png|webp`, same 812 x 512 canvas)
- `attackW` (wind-up before the right slash): the right arm raised HIGH and BACK, the right sword over the right shoulder pointing up-back; the left sword forward and low as a guard (point forward-down); the body coiled slightly away from the target (weight on the back foot), the stance between the standing picture and `attackR`. No trail.
- `attackMR` (the middle of the right slash): the right arm halfway through, the right sword in front of the face at shoulder height pointing forward-down, a gold arc trail from high-back to the blade (about half as long as in `attackR`); the left sword back and low; the body turning toward the target, the stance as in `attackR` but a little narrower and higher.
- `attackML` (the middle of the left slash, the arms crossing): the left arm rising at chest height with the left sword pointing forward-up at about 45 degrees and a gold trail starting from low-front; the right arm on its way back up, the right sword at shoulder height pointing up-back; the body turning from the `attackR` twist to the `attackL` twist; the stance halfway between `attackR` and `attackL`.
Rules: same hero and outfit, same swords (shape, size, colour), same trail colour and thickness as `attackR` / `attackL`, the feet on the same ground spot (the feet line at 97.46% and the centre at 50%), nothing cut off, no ground shadow, no halo. Make each one in edit mode from the nearest existing picture (W from idle and attackR, MR from attackR, ML from attackR and attackL), and check the three new ones together with the three old ones as a six-picture filmstrip in this order: idle, W, MR, R, ML, L: the arms must read as one continuous swing, with no jump larger than a quarter of the arm's travel between neighbours. Redo any picture that breaks the flow.

## Section B: armor layers for the three new pictures (after A; output `C:\Temp\Game\assets\armor-v4\bren-<armor>-twin-<name>.png|webp`)
For each armor in `leatherarmor`, `chainmail`, `platearmor` and each of `attackW`, `attackMR`, `attackML` (9 layers): a transparent layer fitting the new picture exactly (same canvas), only the armor pieces (never face, hair, hands, swords or trails), designed exactly like the existing `assets\armor\bren-<armor>-twin-attackR.webp` layers, made by the v12 / v15 method. Verify each over its picture on dark and light backgrounds.

## Output for every section
- Contact sheet `C:\Temp\Game\assets-preview-v24-<section>.html`: for A the six-picture filmstrip (dark and light backgrounds, feet line and centre line marked); for B the picture, the layer alone on a checkerboard and the layer over the picture.
- Scratch only in `C:\Temp\Game\.art-scratch-v24-<section>\`.
- Look at every picture before finishing; redo bad ones. Finish with the list of files and sizes and an honest note on how well each fits.
