# Art v28b: three missing attack poses for the Sunscorch Dunes monsters (generate bitmap images)

Wildlight Expedition has a desert region with four monsters. Their idle pictures exist; the ATTACK pictures of three of them are missing (the game currently uses copies of the idle pictures). You make ONE section (the letter you were started with: E, F or G). Use your built-in image generation tool in EDIT mode: do NOT draw anything with code and do not fake images (you may use code only to measure, crop, convert and save images). Other processes work on the other sections at the same time: do not touch their files or scratch folders. Scratch files go in `C:\Temp\Game\.art-scratch-v28b-<letter>\` ONLY.
Read first `C:\Temp\Game\codex-art-brief-v28-sunscorch-dunes.md` (the descriptions of the creatures and the rules about canvas, feet line, transparency and halos) and `C:\Temp\Game\codex-art-brief-v13-goblins-orcs.md`. Look at a finished pair for how much the pose changes: `C:\Temp\Game\assets\monsters\sandjackal-idle.webp` and `sandjackal-attack.webp`, `ogrunt-idle.webp` and `ogrunt-attack.webp`.

## Method (all sections)
- The reference is the current idle picture. Edit it so the creature, colours, outline style and every detail stay IDENTICAL; only the pose changes to the attack pose described below. The attack picture must clearly differ from the idle one (a real changed pose, not a copy).
- The creature faces **LEFT**. Full body, transparent background, no ground shadow, no text, no halo or fringe (check on a dark and a light background).
- The attack picture uses EXACTLY the same canvas size as the idle picture, the same scale and the same feet line (the creature's base stays at the same x and y as in the idle picture). If the attack pose reaches outside the canvas, scale the pose slightly down in the picture but keep the base where it is; nothing may be cut off.
- Output PNG AND WebP (same name, quality 92, alpha kept) as NEW files `C:\Temp\Game\assets\monsters-v28b\<id>-attack.png` and `.webp` (create that folder if it does not exist). Do NOT edit or overwrite any file in `assets\monsters\`. Verify the dimensions with a small script and look at the result next to the idle picture (a side-by-side image in your scratch folder, on dark and light backgrounds).
- Write a contact sheet `C:\Temp\Game\assets-preview-dunes-attacks-<letter>.html` showing the idle and the new attack picture on dark and light backgrounds with the feet baseline (97.46%, the boss 97.5%) marked.
- Verify by looking; regenerate bad results (halo, cut-off parts, a different creature, wrong size, wrong facing, the pose unchanged).
- Finish with the file list with sizes and dimensions.

## E: `dunescorpion` (idle: `C:\Temp\Game\assets\monsters\dunescorpion-idle.webp`, canvas 944x512)
Attack: the tail stabbing forward over the head with the stinger pointing at the heroes (left), the claws spread wide open, the body lunging a little forward and low, the green venom drop glowing brighter.

## F: `dustwraith` (idle: `C:\Temp\Game\assets\monsters\dustwraith-idle.webp`, canvas 512x512)
Attack: both arms thrown forward (to the left), a spiral burst of sand leaving the hands, the hood and cloth blown back, the amber eyes glowing brighter, the whirl at the bottom stronger.

## G: `sandtyrant` (idle: `C:\Temp\Game\assets\monsters\sandtyrant-idle.webp`, canvas 640x640, boss)
Attack: the head thrown down and forward toward the heroes (left), the maw wide open with the rows of teeth bared, the body arched, sand flying off it. Its sand mound at the bottom stays as in the idle picture and the base stays on the same feet line.
