# Art v52: Bren holds the sword in the SAME hand in his standing and his attack picture (generate bitmap images)

In Bren's one-handed sword pictures the standing (idle) picture shows the sword in the hand on the LEFT of the figure (the arm on the left side of the picture), but the attack picture shows the sword in the hand on the RIGHT of the figure (the arm that reaches forward to the right; the other, empty, glove swings back on the left). So the sword jumps from one hand to the other when he attacks. Fix it in the STANDING pictures only: move the weapon into the right-hand (picture right) hand, the one that holds it in the attack picture. The attack pictures stay exactly as they are. Use your built-in image generation tool: do NOT draw anything with code and do not fake images (code only to crop, scale, mask, composite, measure, convert and save).
Other sections work at the same time: do not touch their files or scratch folders. Do NOT overwrite any existing file: everything goes to the NEW folder `C:\Temp\Game\assets\heroes-v19\` (write with exclusive writes; if a file of your name exists, stop and report).

## FIRST: read these and follow them
1. `C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` and `references\workflows.md` (the Codex skill `wildlight-art-codex`): the zoomed local edit composited through a soft mask, the zero-changed-pixels check outside the mask, `scripts\local-edit.cjs`, `export-webp.cjs`, `review.cjs`, the report table and the honest "What is still imperfect" section.
2. `C:\Temp\Game\codex-art-brief-v45-bren-gloves.md` (the glove: warm brown leather MITTEN with no visible fingers, a darker cuff band, a plain rounded thumb; Bren's gloves must look exactly like that) and `v37-greatsword-hands-strict` (the method of editing only small parts and leaving every other pixel identical).
3. For every section look at the CURRENT pair, standing and attack, at 3x: `C:\Temp\Game\assets\heroes\bren-<weapon>-idle.webp` and `bren-<weapon>-attack.webp` (canvas 812 x 512, feet at x 50% and y 97.46%, facing RIGHT, transparent).

## The pictures (ONE standing picture per section)
- A: `bren-sword-idle` (the sword hangs low in the left-side hand, blade pointing forward and down to the right; the right-side hand hangs empty)
- B: `bren-falchion-idle` (the curved falchion hangs low in the left-side hand; the right-side hand hangs empty)
- C: `bren-saber-idle` (the saber is held in the left-side hand, the forearm raised to the chest, blade up and forward; the right-side hand hangs empty)
Do NOT touch the attack pictures, the buckler, the rapier, the twin swords or the greatsword.

## What to change (ONLY the two hands and the weapon)
- Take the weapon (blade, guard, grip, pommel: exactly the same design, size and angle) out of the left-side hand and put it into the RIGHT-side hand: the grip is wrapped by that glove, the blade and the guard come out of the glove the same way they did from the other hand (for the sword and the falchion: blade pointing forward and down to the right at about the same angle and length as now; for the saber: blade pointing up and forward at about the same angle). The weapon must clearly be GRIPPED (the grip emerges from both ends of the mitten), nothing floats beside the hand, and the blade must not cross in front of his face or hide the body more than it does now.
- The left-side hand (which held the weapon) becomes the empty relaxed mitten of the right-side hand today: the same glove, a loose relaxed fist or open mitten hanging in the same place; no weapon part left in it (no grip stub, no pommel).
- Both gloves keep the Bren glove (brown leather mitten, no finger shapes, darker cuff). Keep the glove size within 10% of the current gloves.
- Do not move any arm, shoulder, sleeve, the body, the head, the legs or the boots, and do not change the armor-relevant area: the forearms keep their shape and position (the game draws armor layers over them). Only the hand pixels, a glove cuff of at most 15% of the forearm, and the weapon may change.
- Where the new blade passes in front of his leg or hip, draw it in FRONT of the body with a clean outline; where it would pass behind an arm, keep the arm in front. No halo, no ghost of the old position.

## Keep EVERYTHING else pixel-identical
Verify for every picture: the number of changed RGBA pixels OUTSIDE your soft mask is **0** (reopen the saved PNG and count; report the number). Audit the mask at 4x: it covers only the two hands, the old weapon area and the new weapon area. Make 2 candidates if the first is not clean, keep the better and say why. Check that no part of the weapon is cut off by the canvas.

## Checks and output
1. Files: `C:\Temp\Game\assets\heroes-v19\bren-<weapon>-idle.png` and `.webp` (WebP quality 92 with alpha, same 812 x 512 canvas).
2. A contact sheet `C:\Temp\Game\assets-preview-v52-<letter>.html`: current idle, new idle and the attack picture side by side at 2x on dark and light, with a 4x close-up of both hands in the new idle and in the attack (to show it is the same hand), and a difference map that shows only the hands and the weapon changed.
3. Report table: canvas size, changed pixels outside the mask (0), changed pixels inside, weapon length in pixels before and after, and which hand holds the weapon now. Then **What is still imperfect**, filled in honestly.
4. Scratch only in `C:\Temp\Game\.art-scratch-v52-<letter>\`. Look at every picture before finishing and redo bad ones (a weapon that floats, fingers, a changed arm or body, a different glove, a halo).
