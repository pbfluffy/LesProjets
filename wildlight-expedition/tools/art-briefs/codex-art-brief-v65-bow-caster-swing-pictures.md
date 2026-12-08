# Art v65: draw / release pictures for bows and gather pictures for staffs and tomes (hero pictures + armor layers) (generate bitmap images)

In Wildlight Expedition the archer (Tavi) draws her bow for a quarter of a second and shoots; the healer (Iona) and the mage (Elric) cast a spell. Until now every weapon of these three heroes has only a standing picture and ONE attack picture (the bow at full draw; the staff or tome with the spell leaving it). This job adds the missing pictures of the sequence, so the motion reads as an animation: for every BOW two pictures, W (the half draw: the string pulled about half way) and F (the release: the shot has just left, the string has snapped forward); for every STAFF and TOME one picture, W (gathering the spell, a moment before the cast). Each new picture also needs its three armor layers (leather, chain, plate), except where a section says the layers of another weapon are reused. You make ONE section (the letter you were started with: A to F). Use your built-in image generation tool: do NOT draw anything with code and do not fake images (you may use code only to measure, crop, mask, composite, convert and save images). Other processes work on the other sections at the same time: do not touch their files or scratch folders. Do NOT edit or overwrite any existing file (write new files with exclusive writes; if a file of your name exists, stop and report).

## FIRST: read the art skill and follow it
Read `C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` (also installed as the Codex skill `wildlight-art-codex`) and its `references\workflows.md` BEFORE you start: canvas numbers, the edit method, the armor-layer method (full armored edit, difference view, hand-cleaned armor-only mask, same pose file for overlay and fit check), the self-check, the measurement table and the honest "What is still imperfect" section. Use its helper scripts in `C:\Temp\Game\codex-skill-wildlight-art\scripts\` (`measure.cjs`, `export-webp.cjs`, `review.cjs`, `local-edit.cjs`); they do not modify game files. Also read the two finished briefs `C:\Temp\Game\tools\art-briefs\codex-art-brief-v63-swing-pictures.md` (an extra swing picture and its three armor layers for 24 weapons: this job is the same method) and `C:\Temp\Game\tools\art-briefs\codex-art-brief-v64-legendary-swing-pictures.md` (a legendary weapon drawn on the body of an ordinary weapon, reusing that weapon's armor layers). Look at the finished results in `C:\Temp\Game\assets\heroes\bren-sword-attackW.webp` and `bren-falchion-attackI.webp` and the armor layers `C:\Temp\Game\assets\armor\bren-chainmail-sword-attackW.webp`. Where this brief and the skill differ, this brief wins.

Match the existing art EXACTLY in style and finish: clean anime cel-shading, confident dark-brown outlines, soft shading, the SAME hero (face, hair, outfit, proportions, colours) and the SAME weapon design as in the existing pictures. Heroes face RIGHT. Family game: no gore, no blood.

## The pictures and how the game plays them
Every weapon below already has `C:\Temp\Game\assets\heroes\<hero>-<weapon>-idle.webp` (standing) and `...-attack.webp`. Look at BOTH first.
- **Bows** (file `...-attackW` and `...-attackF`): the game plays standing, then W (half draw), then the existing attack picture (full draw), then F (release), then standing. W: the front arm already extended with the bow, the arrow nocked, the string hand pulled back only about half way (to about the chest), the body half turned, the weight starting to settle: clearly between the standing and the full-draw picture. F: the instant after the shot: the arrow is gone (at most a very faint short painted streak where it left), the string snapped forward and still vibrating (a thin curved line), the string hand open and flung back past the cheek or ear, the bow arm still extended and the bow nudged forward, the body twisting through. It must clearly differ from the full-draw picture. For the CROSSBOWS (crossbow, repeater): W = the crossbow swung up about half way from the hip toward the shoulder, the support hand on the fore-end, the other hand on the grip and trigger; F = the shot has left: the crossbow kicked up a little from the recoil, the bolt gone, a small soft muzzle flash or glint (fading to transparent), the body rocked slightly back.
- **Staffs and tomes** (file `...-attackW` only): the game plays standing, then W (the spell gathers, for about a fifth of a second), then the existing attack picture (the spell leaves), then standing. Staff W: the staff lifted upright close to the body (head near shoulder height or above), the free hand raised palm out to channel, a small soft painted glow in the staff's own colour gathering around the staff head (fading to transparent), the dress and hair beginning to lift, the body leaning back slightly. Tome W: the open tome raised in the left hand at chest height, the free hand lifted palm over the page, small runes or a soft glow in the tome's own colour gathering above the page, the robe and hair starting to lift. It must clearly differ from the standing picture and from the existing attack picture.
- Each picture must clearly belong to the same weapon, in the same hands, as in the existing pictures.
Make each picture in EDIT mode: reference 1 = the weapon's own `-idle` picture (design, outfit, proportions), reference 2 = the weapon's existing `-attack` picture (canvas, scale, style, direction), then describe the new pose in words. Look at the result at 4x and redo bad ones (floating weapon, hands not on the grip, broken arm chain, extra fingers, different outfit, wrong facing, halo, changed weapon design, a bow that is not a bow).

## What every picture must satisfy
- Canvas: exactly the canvas of the hero's existing pictures (Tavi 526 x 512, Iona 606 x 512, Elric 640 x 512), feet at x = 50% and y = 97.46% of the height at the same scale as the existing pictures, transparent background, no ground shadow, no text, no halo or fringe (check on a dark and on a light background), nothing cut off at any edge (a long bow or glow must fit inside the canvas; fade painted glow fully to transparent before the edge). The standing foot should stay where the existing attack picture has it.
- The pose must read at a glance at a small size (the game shows it for about a tenth of a second at phone size): strong silhouette, weapon clearly visible.
- Armor layers: for EACH new picture that needs them make three layers, `leatherarmor`, `chainmail`, `platearmor`, with the same tier prompts as the skill describes (warm brown stitched leather and buckles; cool steel ring mesh with a dark belt; bright steel with gold trim), only the armor pixels opaque, same canvas and pose as the new picture, cut around face, hair, hands, weapon and effects, checked in isolation and overlaid on the new picture (and on dark and light). Each layer needs its own fit check (head, feet, torso contour, shoulders, belt line).

## Legendary weapons: the same body as an ordinary weapon
Failnaught, Gandiva, Staff of Asclepius, Caduceus, Book of Thoth and the Voynich Codex are drawn on the body of an ordinary weapon (named below as BASE) and the game reuses that weapon's armor layers over them. So the new legendary picture must be the BASE weapon's new picture (made earlier in your own section; if it does not exist yet, make it first) with only the weapon replaced by the legendary one, held in the same grip at the same place and angle, and the body unchanged to the pixel outside a hand-cleaned mask around the weapon, its glow and the hands holding it: edit in EDIT mode (reference 1 = the BASE picture, reference 2 = the legendary's `-idle`, reference 3 = the legendary's `-attack`), then composite the BASE picture's pixels everywhere outside the mask and the generated pixels inside it. Report the pixels changed outside the mask (the PNG must be 0). The legendary pictures need NO armor layers of their own.

## Output
- Pictures: `C:\Temp\Game\assets\heroes-v65\<hero>-<weapon>-attackW.png` (or `attackF`) and `.webp` (PNG and WebP quality 92 with alpha, same canvas as the old attack).
- Armor layers: `C:\Temp\Game\assets\armor-v65\<hero>-<tier>-<weapon>-attackW.png` (or `attackF`) and `.webp` (same canvas, tiers `leatherarmor`, `chainmail`, `platearmor`), for the ordinary weapons only.
- A contact sheet `C:\Temp\Game\assets-preview-v65-<letter>.html` (dark and light, feet line marked): per weapon a row with standing, the new picture(s), the existing attack (in the order they are played: standing, W, attack, F), and each new picture with each of the three armor layers (of its base for a legendary) overlaid.
- Scratch files only in `C:\Temp\Game\.art-scratch-v65-<letter>\`. If your sandbox forbids deleting scratch files, leave them.
- Finish with: the files and their sizes, the measurement table of the skill (one row per picture; N/A where it does not apply), and a section **What is still imperfect** filled in honestly (specific pictures and numbers). Say for every weapon how the new pose differs from the standing and the existing attack picture.

## Section A: Tavi's hunting bow and hawk bow (canvas 526 x 512), id `tavi`
1. `bow` W and F (armor layers for both; the plain hunting bow is Tavi's first weapon).
2. `shortbow` W and F (armor layers for both).
3. `failnaught` W and F, BASE = your own `bow` W and F (no armor layers).

## Section B: Tavi's longbow and storm bow (canvas 526 x 512), id `tavi`
1. `longbow` W and F (armor layers for both).
2. `stormbow` W and F (armor layers for both; keep its blue lightning design, and a faint spark at most).
3. `gandiva` W and F, BASE = your own `longbow` W and F (no armor layers).

## Section C: Tavi's crossbow, recurve bow and repeating crossbow (canvas 526 x 512), id `tavi`
1. `crossbow` W and F (armor layers for both).
2. `recurve` W and F (armor layers for both).
3. `repeater` W and F (armor layers for both; the repeating crossbow's magazine stays on top of the stock).

## Section D: Iona's staffs (canvas 606 x 512), id `iona`
1. `staff` W (armor layers; the plain wooden staff is her first weapon).
2. `heartwood` W (armor layers).
3. `stormstaff` W (armor layers).
4. `frostwand` W (armor layers; a short wand: keep its length).
5. `asclepius` W, BASE = your own `staff` W (no armor layers).
6. `caduceus` W, BASE = your own `staff` W (no armor layers).

## Section E: Iona's moon, bloom and ember staffs, and Elric's apprentice tome and spark scroll (canvases Iona 606 x 512, Elric 640 x 512), ids `iona`, `elric`
1. `iona` `moonstaff` W (armor layers).
2. `iona` `bloomstaff` W (armor layers).
3. `iona` `emberstaff` W (armor layers).
4. `elric` `tome` W (armor layers; the apprentice tome is his first weapon).
5. `elric` `spark` W (armor layers; a scroll: keep it a scroll).
6. `elric` `thoth` W, BASE = your own `tome` W (no armor layers).

## Section F: Elric's grimoire, frost tome, missile tome, tempest codex and solar tome (canvas 640 x 512), id `elric`
1. `grimoire` W (armor layers).
2. `frosttome` W (armor layers).
3. `missile` W (armor layers).
4. `tempest` W (armor layers).
5. `solar` W (armor layers).
6. `voynich` W, BASE = your own `grimoire` W (no armor layers).
