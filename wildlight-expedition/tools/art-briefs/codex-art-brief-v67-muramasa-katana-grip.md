# Art v67: Bren holds the Muramasa like a Japanese katana (generate bitmap images)

In Wildlight Expedition, Bren's legendary sword `muramasa` is drawn today with a ONE-handed saber grip (the left hand floats free). The owner wants it held like a real Japanese katana: TWO hands on the long hilt (tsuka), the way a swordsman holds a katana. This brief redraws Bren's three Muramasa pictures. A second job (not yours) makes the armor layers afterwards from your pictures, so keep the body clean and readable. Use your built-in image generation tool: do NOT draw anything with code and do not fake images (you may use code only to measure, crop, mask, composite, convert and save images). Do NOT edit or overwrite any existing file (write new files with exclusive writes; if a file of your name exists, stop and report).

## FIRST: read the art skill and follow it
Read `C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` and its `references\workflows.md` BEFORE you start (canvases, edit method, self-check, measurement table, honest "What is still imperfect"). Helper scripts: `C:\Temp\Game\codex-skill-wildlight-art\scripts\` (`measure.cjs`, `export-webp.cjs`, `review.cjs`, `local-edit.cjs`). Where this brief and the skill differ, this brief wins.

## The current pictures (look at all of them first, at 4x)
- `C:\Temp\Game\assets\heroes\bren-muramasa-idle.webp`, `bren-muramasa-attack.webp`, `bren-muramasa-attackW.webp` (the ones to replace; one-handed grip, free hand floating, a gold slash arc in the attack).
- The sword itself must stay THE SAME object: slim, slightly curved black blade with a thin crimson edge line, round gold tsuba (guard) with a pattern, red cord-wrapped hilt with a gold pommel cap. See the item icon `C:\Temp\Game\assets\items\muramasa.webp`. Make the hilt LONG enough for two hands, as on a katana (about 1/4 of the blade length), the way a katana's hilt is.
- Other Bren pictures for the body, outfit, face and style: `bren-sword-idle|attack|attackW.webp`, `bren-saber-*.webp`, `bren-twin-*.webp`, `bren-great-*.webp` (same folder). Heroes face RIGHT. Same Bren: cream tunic with rolled sleeves, brown belt with buckle, red neck scarf, brown trousers, boots, brown gloves, short red-brown hair. Do not change the outfit.

## What to make (canvas 812 x 512, Bren's canvas, feet at x = 50% and y = 97.46% of the height, same scale as his other pictures)
All three: BOTH hands grip the hilt: the right hand (front, nearest the guard) directly under the tsuba, the left hand at the pommel end about one fist-width behind it, both with fingers wrapped round the cord, the way a katana is held. Elbows slightly bent, the hands in front of the body, the blade leaving the hands straight along the line of the forearms. Keep the face, hair, scarf and clothes the same as the base picture (only the arms, hands and, where the sword needs it, the stance change).

1. `bren-muramasa-idle` (ready stance, "chudan"): Bren stands in a calm, alert katana stance, feet a little apart, knees slightly bent, the katana held in both hands in front of his belly with the point rising forward and slightly up to the right (about 30 to 40 degrees above horizontal), edge down. The blade must not leave the canvas.
2. `bren-muramasa-attackW` (wind-up): the katana raised high ("jodan"): both hands on the hilt above and slightly behind the head, the blade angled back and up over his right shoulder side, the front foot forward, weight on the back leg ready to cut. The whole raised blade stays inside the canvas.
3. `bren-muramasa-attack` (the cut and follow-through): a big two-handed diagonal cut finished low and forward: both hands together in front, the arms extended forward and slightly down, the blade pointing forward-right and down at about 20 to 30 degrees below horizontal, the legs in a deep lunge with the front knee bent. Keep the thin golden slash arc of the current picture (it fades fully to transparent before any edge).

## Method
For each picture use EDIT mode with the matching current Muramasa picture as reference 1 (so the sword, the colours and the style stay identical) and the plain Bren `bren-sword-*` picture of the same pose as reference 2 for the body. Ask for the two-handed katana grip as described and nothing else. Check that the sword in all three pictures is the same sword (same curve, same hilt wrap, same guard) and about the same size as the current one. Look at everything at 4x and redo bad ones: a third hand, extra fingers, a hand that does not touch the hilt, hands in the wrong order (the right hand must be nearer the guard), a blade that bends oddly, a changed outfit or face, a halo, a ground shadow, anything cut off by the canvas.

## What every picture must satisfy
Exactly 812 x 512, feet at x = 50% and y = 97.46%, transparent background, no ground shadow, no text, no halo or fringe (check on dark and light), nothing cut off, glow and slash arc fading to transparent before any edge. The idle and the attackW must stand on the same ground line and at the same scale as the existing pictures so they swap smoothly in the game. Family game: no gore, no blood.

## Output and report
- `C:\Temp\Game\assets\heroes-v67\bren-muramasa-idle.png|webp`, `bren-muramasa-attackW.png|webp`, `bren-muramasa-attack.png|webp` (PNG and WebP quality 92, alpha kept, 812 x 512).
- Contact sheet `C:\Temp\Game\assets-preview-v67-muramasa.html` (dark and light, feet line marked; old and new side by side for each of the three poses; also the three new pictures in a row, to check that it is one sword and one Bren).
- Scratch files only in `C:\Temp\Game\.art-scratch-v67-muramasa\`.
- Finish with the files and their sizes, the measurement table of the skill (one row per picture) and **What is still imperfect**, honest and specific.
