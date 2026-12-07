# Art v63: one more swing picture for 24 melee weapons (hero pictures + armor layers) (generate bitmap images)

In Wildlight Expedition a melee attack is now a short animation: the hero winds up, the hit lands, the hero follows through and recovers. Until now every weapon had only ONE attack picture, so the wind-up was just the standing picture leaning back. This job adds the missing picture of the swing to 24 weapons, and the three armor layers (leather, chain, plate) that fit each new picture. You make ONE section (the letter you were started with: A to F). Use your built-in image generation tool: do NOT draw anything with code and do not fake images (you may use code only to measure, crop, mask, composite, convert and save images). Other processes work on the other sections at the same time: do not touch their files or scratch folders. Do NOT edit or overwrite any existing file (write new files with exclusive writes; if a file of your name exists, stop and report).

## FIRST: read the art skill and follow it
Read `C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` (also installed as the Codex skill `wildlight-art-codex`) and its `references\workflows.md` BEFORE you start: canvas numbers, the edit method, the armor-layer method (full armored edit, difference view, hand-cleaned armor-only mask, same pose file for overlay and fit check), the self-check, the measurement table and the honest "What is still imperfect" section. Use its helper scripts in `C:\Temp\Game\codex-skill-wildlight-art\scripts\` (`measure.cjs`, `export-webp.cjs`, `review.cjs`, `local-edit.cjs`); they do not modify game files. Where this brief and the skill differ, this brief wins. Also read the finished brief `C:\Temp\Game\tools\art-briefs\codex-art-brief-v60-weapon-attack-poses.md` (how a new attack picture and its three armor layers were made and checked): the method is the same, only the poses differ.

Match the existing art EXACTLY in style and finish: clean anime cel-shading, confident dark-brown outlines, soft shading, the SAME hero (face, hair, outfit, proportions, colours) and the SAME weapon design as in the existing pictures. Heroes face RIGHT. Family game: no gore, no blood.

## The two kinds of picture
Every weapon below already has `C:\Temp\Game\assets\heroes\<hero>-<weapon>-idle.webp` (standing) and `...-attack.webp` (the existing attack picture). Look at BOTH of them first. The game plays: standing, then the new WIND-UP picture, then the hit, then the attack picture. Or, for weapons whose existing attack picture is already a raised, in-flight pose: standing, the existing attack picture, then the new IMPACT picture, then back to standing. The section says which new picture each weapon gets:
- **W (wind-up, file `...-attackW`)**: the single most readable moment BEFORE the existing attack. The body is coiled and the weapon drawn back, ready to strike. It must clearly read as the preparation for the existing attack (same stance family, same direction, same weapon), but it must NOT look like the standing picture and must NOT look like the existing attack picture: the weapon is in a clearly different place from both.
- **I (impact / follow-through, file `...-attackI`)**: the moment the strike lands and carries through, AFTER the existing (raised) attack picture: the weapon swung down or through and forward, the body weight thrown into it. It must clearly follow from the existing raised pose and must differ from it.
Make each picture in EDIT mode: reference 1 = the weapon's own `-idle` picture (design, outfit, proportions), reference 2 = the weapon's existing `-attack` picture (canvas, scale, style, direction), then describe the new pose in words. Look at the result at 4x and redo bad ones (floating weapon, hands not on the grip, broken arm chain, extra fingers, different outfit, wrong facing, halo, changed weapon design).

## What every picture must satisfy
- Canvas: exactly the canvas of the hero's existing pictures (Bren 812 x 512, Milo 560 x 512, Maren 820 x 512, Tobin 600 x 512), feet at x = 50% and y = 97.46% of the height at the same scale as the existing pictures, transparent background, no ground shadow, no text, no halo or fringe (check on a dark and on a light background), nothing cut off at any edge (a long weapon or effect must fit inside the canvas; fade painted trails fully to transparent before the edge). The feet may move a little in a lunge but the standing foot should stay where the existing attack picture has it.
- The pose must read at a glance at a small size (the game shows it for about a tenth of a second at phone size): strong silhouette, weapon clearly visible, pointing the right way.
- Armor layers: for EACH new picture make three layers, `leatherarmor`, `chainmail`, `platearmor`, with the same tier prompts as the skill describes (warm brown stitched leather and buckles; cool steel ring mesh with a dark belt; bright steel with gold trim), only the armor pixels opaque, same canvas and pose as the new picture, cut around face, hair, hands, weapon and effects, checked in isolation and overlaid on the new picture (and on dark and light). Each layer needs its own fit check (head, feet, torso contour, shoulders, belt line).

## Output
- Pictures: `C:\Temp\Game\assets\heroes-v63\<hero>-<weapon>-attackW.png` (or `attackI`) and `.webp` (PNG and WebP quality 92 with alpha, same canvas as the old attack).
- Armor layers: `C:\Temp\Game\assets\armor-v63\<hero>-<tier>-<weapon>-attackW.png` (or `attackI`) and `.webp` (same canvas, tiers `leatherarmor`, `chainmail`, `platearmor`).
- A contact sheet `C:\Temp\Game\assets-preview-v63-<letter>.html` (dark and light, feet line marked): per weapon a row with standing, the new picture, the existing attack (in the order they are played), and the new picture with each of the three armor layers overlaid.
- Scratch files only in `C:\Temp\Game\.art-scratch-v63-<letter>\`. If your sandbox forbids deleting scratch files, leave them.
- Finish with: the files and their sizes, the measurement table of the skill (one row per picture; N/A where it does not apply), and a section **What is still imperfect** filled in honestly (specific pictures and numbers). Say for every weapon how the new pose differs from the standing and the existing attack picture.

## Section A: Bren (sword family, canvas 812 x 512), id `bren`
1. `sword` (W): the plain sword drawn back: the sword raised behind the right shoulder, blade angled back and up, the elbow cocked, torso turned slightly away from the monsters, weight on the back leg, front foot light. No trail.
2. `falchion` (I): the broad curved blade has come down: swung down and forward in a heavy diagonal chop, the blade low in front of the front knee, the body bent into the cut, the front knee bent, a short soft painted arc following the blade that fades fully to transparent.
3. `saber` (W): the curved saber pulled back low: the blade held low behind the hip pointing back and slightly down, the body crouched low and coiled like a fencer about to dart, the free arm raised for balance.
4. `rapier` (W): the fencer coiled: knees bent, weight far back on the rear leg, the rapier arm drawn back with the thin blade held low pointing forward at hip height, the free hand raised high behind, ready to lunge.

## Section B: Bren's shield, Milo's pitchfork, wood axe and shovel (canvases Bren 812 x 512, Milo 560 x 512), ids `bren`, `milo`
1. `bren` `buckler` (W): the sword and the round shield: the shield pulled back against the chest and shoulder, the sword arm drawn back low, the body coiled and leaning back, ready to bash.
2. `milo` `pitchfork` (W): the pitchfork drawn back: both hands on the shaft, the fork pulled back to the hip with the tines still pointing at the monsters, the weight on the back foot, a farmer about to jab.
3. `milo` `woodaxe` (I): the existing picture has the axe raised overhead. The axe has come down: chopped down and forward, the axe head low in front of the knees, both hands on the haft, the body bent forward at the waist, a farmer's solid chop.
4. `milo` `shovel` (I): the existing picture has the shovel raised. The shovel has come down: swung down and forward with the blade low in front of the knees, both hands on the shaft, the body leaning into the swing.

## Section C: Milo's hoe, scythe and mallet, Maren's spear (canvases Milo 560 x 512, Maren 820 x 512), ids `milo`, `maren`
1. `milo` `hoe` (I): the hoe has come down: swung down and forward in a pulling chop, the blade low in front of the front foot, the body bent forward, both hands on the handle.
2. `milo` `scythe` (I): the existing picture has the big scythe raised in an arc. The scythe has swept through: a low sideways sweep to the right at knee height, the curved blade fully extended ahead, the body twisted and bent into the sweep, a soft painted arc following the blade that fades fully to transparent.
3. `milo` `mallet` (I): the mallet has come down: slammed down in front, the head low near the ground, both hands on the handle, the body bent forward, knees bent.
4. `maren` `spear` (W): the spear drawn back: both hands on the shaft, the rear hand by the hip, the spear point still aimed at the monsters but pulled back, the body coiled low with the weight on the rear leg.

## Section D: Maren's halberd, banner, pike and trident (canvas 820 x 512), id `maren`
1. `halberd` (I): the existing picture has the halberd raised overhead. It has chopped down: the axe blade swung down and forward low in front of her, both hands on the long haft, the body bent into the chop, knees bent.
2. `banner` (W): the banner pole pulled back low: swung back behind her rear leg, both hands low on the pole, the red cloth trailing out forward-up over her, the body crouched and twisted back, ready to sweep.
3. `pike` (W): the very long pike raised upright: held nearly vertical in both hands at her shoulder, the tip high above her head, the body upright with the weight settling, about to be lowered into the brace.
4. `trident` (W): the trident raised high behind the head: both hands on the shaft, the three prongs pointing up and back, the body leaning back, the front arm extended forward for balance, ready for the downward stab.

## Section E: Maren's glaive and lance, Tobin's gauntlets and knuckles (canvases Maren 820 x 512, Tobin 600 x 512), ids `maren`, `tobin`
1. `maren` `glaive` (I): the existing picture has the glaive swung up in a wide arc. It has swept down across the front: the long curved blade swept low across her front to the right at knee height, the body low and turned into the sweep, a soft painted arc following the blade that fades fully to transparent.
2. `maren` `lance` (W): the lance held back before the charge: the gold-tipped lance held upright at her right side, tip up and slightly forward, weight on the back leg, front knee lifting, the cape and braid flaring, about to couch the lance and run.
3. `tobin` `gauntlets` (W): both steel gauntlets clasped together and raised high over the head, standing tall with the knees slightly bent and the body leaning back, ready for the overhead double hammer-fist.
4. `tobin` `knuckles` (W): the rear fist pulled back by the hip, the front hand loosely extended, the weight on the back foot, the shoulders turned away, ready to punch.

## Section F: Tobin's beads, claws, thunder and sunfist (canvas 600 x 512), id `tobin`
1. `beads` (W): the open palm drawn back: the front hand pulled back beside the chest, flat palm turned to the monsters, the prayer beads swinging loosely at the wrist, a calm wide stance, weight back.
2. `claws` (W): the wolf claws drawn back: both hands curled into hooked claws, the striking hand pulled back beside the head, the body crouched and coiled like a predator about to pounce.
3. `thunder` (W): the blue storm gauntlets: the rear fist cocked far back at the hip, a few small painted blue sparks gathering around it (fading to transparent), the front hand guarding, the body twisted back, ready for the long straight cross punch.
4. `sunfist` (W): the golden fists: the striking fist pulled low down by the hip, the body crouched deep with the knees bent, the other fist guarding the chin, a small painted ember glow gathering around the low fist (fading to transparent), ready for the rising uppercut.
