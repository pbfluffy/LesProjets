---
name: wildlight-art-codex
description: Create, revise, or review Wildlight Expedition monster sprites, battle backgrounds, region maps, hero and weapon poses, swing frames, and fitted armor layers. Use at the start of a Wildlight art brief.
---

# Wildlight Expedition art

Read the assigned brief, `.claude/skills/wildlight-art/SKILL.md`, and the closest accepted game assets first. Check `assets/meta.json` and `sprites.js` when a brief changes sprite registration, pose sequences, or asset routing. Find historical briefs at the workspace root or in `wildlight-expedition/tools/art-briefs/`.

Use Codex image generation for artwork. Use code for crops, registration, masks, composites, conversion, and review. Work on one image at a time. Put candidates and review artifacts in a new `.art-scratch-<brief>-<section>/` and deliver to a new versioned output folder. Keep every previous version for comparison and use exclusive writes. Work on your assigned files only.

## Pick the workflow

| Asset | Order of work |
| --- | --- |
| Monster | Generate and approve idle first. Edit that idle into a visibly different attack with the same creature, proportions, colors, and equipment. Keep full silhouettes facing left. Review the pair at one scale alongside an accepted creature such as `ogrunt`. |
| Battle background | Match an accepted scene such as `drywash.jpg` or `krakenmaw.jpg`. Generate a distinct location at 3:2, export 1200×800 JPG at quality 85–90, and check the lower ~40% with a ground strip. Keep walking space open across the lower middle, with heroes on the left third and monsters on the right third. Place the horizon around 55–60% down and the landmarks at the edges or above the floor. Leave the scene free of actors, text, UI, and frames. |
| Region map | Plan a 1440×600 JPG (12:5) with a road through the brief's five flat signpost sites and ending at its watchtower site. Place landmarks beside the road and leave some haze at the upper right. Overlay all six coordinates on a scratch copy and look at the center of each marker. Publish the painting with open sites for the game's overlays. See [map example](references/workflows.md#map-markers). |
| Hero or weapon pose | Edit the closest accepted pose or the current version. Supply the approved character and weapon references and the neighboring frames as needed. Keep the same face, outfit, weapon design, camera, and scale. Heroes face right. Verify the ordered motion when the pose belongs to a sequence. |
| Armor layer | Wait for the exact hero pose to settle. Edit it into a fully armored picture, align it, then compare it against the base to isolate the armor. Clean the alpha, preserve foreground occlusions, and verify the layer over its actual base and every other weapon pose that reuses it. Use a weapon-specific layer where the generic layer fails. See [armor workflow](references/workflows.md#armor-layers). |

## Sprite canvases and export

- Anchor the feet or designated ground contact at **50% x**, **97.46% y** (metadata `0.97461`), or **97.5% y** for bosses (`0.975`). Keep one canvas per hero or monster across its poses and give new monsters enough width for the widest attack. Regular sprites are **512 px** tall and bosses **640 px**. Target a standing monster around **80%** of canvas height, or **78%** for bosses. For existing heroes use the registered canvas and proportions. Bren is 812×512.
- Use transparent RGBA, full body, clean edges, no halo, no ground shadow, and no lettering. Keep an edge margin around raised weapons, effects, tails, and tentacles. Match the accepted painted storybook/cel-shaded style and outline weight.
- Deliver PNG plus WebP for sprites and layers. The verified Sharp export is `.webp({ quality: 92, alphaQuality: 100 })`. Keep the PNG as the pixel-proof master. Verify final dimensions and alpha after decoding the WebP.
- Use `<id>-<idle|attack>` for monsters, `<hero>-<weapon>-<pose>` for heroes, `<hero>-<armor>-<pose>` for generic layers and `<hero>-<armor>-<weapon>-<pose>` for fitted layers. Keep pose suffix case, such as `attackU`. Backgrounds use the stage id and maps use the configured region basename.
- Put new measurements in a separate draft JSON. Example: `{"ogrunt":{"frameW":440,"frameH":512,"feetX":0.5,"feetY":0.97461,"figureH":0.80078,"ext":"webp"}}`. `figureH` is standing art height from the intended foot line to the body top divided by canvas height. Identify the body landmarks visually when effects, weapons, or wisps extend the alpha bounds. Preserve the existing hero entries and special `baseX`/`baseY` schema for map objects.

## Edit method

State the requested change and name the features to preserve. For small hands, faces, or other details, cut a tight native-resolution box with roughly 30 px of context where practical. Upscale 4× and edit that crop. Align the returned crop against the original using nearby features such as the hilt and sleeve seams, then downsample with Lanczos. Composite through a grayscale soft mask on the original canvas. Use black for protected pixels and feather within the allowed region. Keep the sword, head, and arms protected when the brief changes only hands. The v37 allowance was the last 15% of the forearm only where the wrist needed a join.

Use [local-edit.cjs](scripts/local-edit.cjs) to crop, composite, and count different RGBA pixels wherever the mask is zero. The count must be **0** on the PNG after reopening it. Audit the mask itself at 4× to confirm it covers only the authorized edit. Ordinary quality-92 WebP can change RGB throughout the canvas. When the brief requires exact pixels in the delivered WebP, verify an exact lossless WebP against the same decoded source and record the encoding exception. See [commands](references/workflows.md#helpers).

## Pose sequence checklist

1. Lay out the full sequence in game order at a shared foot anchor. Bren greatsword plays idle → W (back) → U (vertical) → M (forward/up) → D (coming down) → I (impact) → plain attack (follow-through) → idle. Twin-sword choreography uses W → MR → R → ML → L. Label the intentional reset to idle separately.
2. At native size annotate each fist center, crossguard, pommel, blade tip, head width, and actual feet anchor. Plot both hand paths and the tip. Compare neighbor distances against **¼ of the cumulative path length** for each landmark within the declared continuous motion. Flag every larger step and look for reversals, jumps across sections, and uneven increments in the unwrapped blade angle.
3. Match the head width across poses after scale compensation. Compare the grip positions along the hilt, blade length, and both arm segment lengths. Check the raised hands against the crown of the head. In U they belong above the head with visible neck and clearance below the lowest hand. M must read as part of an overhead chop.
4. When a vertical blade needs extra height, scale the whole pose and weapon uniformly around the feet on the fixed canvas. Keep the full sword and effect visible. Report the drawn scale and reciprocal runtime factor. v34 capped the reduction at 15% for U. Bren's accepted U uses about 0.883 drawn scale and the game applies `SEQ_SCALE['bren:great'].U = 1.13`. Fit armor to the stored picture, then review the pair at runtime size. Use [measure.cjs](scripts/measure.cjs) for sprite bounds and annotated sequence distances.

## Hands, arms, and parallel work

- For Bren, his right/near dominant fist sits about one finger-width below the crossguard. His left/far supporting fist sits immediately above the visible pommel. Read each position along the handle, regardless of blade orientation. Show the handle between the fists with roughly a finger-width to a hand-width gap, consistent with the approved pose. The handle should emerge from the grip at the proper angle.
- Trace each shoulder → upper arm → elbow → forearm → wrist. Compare the two upper arms and forearms with the accepted figure, allowing for perspective and occlusion. Use shoulder-to-elbow and elbow-to-wrist lengths as separate checks. A forearm stretched beyond its established proportion or suddenly thickened needs correction. In overhead poses, open and lower the shoulders, extend the elbows naturally and keep the forearms roughly parallel. Each fist needs a readable wrist and visible forearm attachment, even if the rest of the arm is occluded.
- Compare fist dimensions along and across the handle. Aim for both within 10% of each other after considering foreshortening. For Bren's bare fists, v37 used about 0.6 head-height across and 0.5 along the handle. Draw four curling fingers with readable knuckles and an opposing thumb. Count visible fingers separately from ones legitimately hidden by the angle. Review the grip at 1× and 4×.
- Keep a good existing hand and change only the defective detail. Try a simple one-color leather glove if bare fingers keep failing. If the finger divisions still read poorly at game size, use a smooth mitten fist with zero visible fingers. Copy the exact shared design wording from [glove prompts](references/workflows.md#shared-glove-prompts) into every parallel section.
- Share the same description verbatim for any cross-section character, armor, weapon, or glove. Use neighboring finished outputs as references as soon as they exist. Use the accepted current assets in the meantime and label those provisional comparisons. Put all sections' frames together once available. Use the same landmarks and table columns for every section.

## Review and report

Make an HTML contact sheet using [review.cjs](scripts/review.cjs). Label frames and dimensions. Show old/new side by side on dark and light, mark the 50% center and feet line, and include a 4× crop for local edits. Include the ordered neighboring frames and current accepted art for comparison. For armor show base, layer on checkerboard, and fitted composites. For maps review all six overlays and an unmarked view. For backgrounds inspect the mock ground strip. Open and look at all delivered images before finishing.

Report file paths and sizes, and use one row per pose. Use `N/A` for inapplicable measurements.

| Pose | Canvas / head width | Feet x/y | Dominant / support fist px | Visible fingers / thumbs / wrists | Pommel-to-fist px | Drawn / runtime scale | Blade angle / jumps >25% | Changed px outside mask |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |

Always fill in **What is still imperfect** with specific frames, measurements, or unverified comparisons. If everything checked passed, state which checks passed and any limits of the review.

## Common failures and fixes

| Failure | Fix |
| --- | --- |
| Idle reused as attack | Edit the idle into a distinct action silhouette. Compare decoded pixels as well as hashes, then inspect the two poses visually. |
| Halo or ground shadow | Inspect on both backgrounds, correct alpha edges, and check the export again. |
| Clipped tentacle, limb, trail, or sword | Reframe around the feet and leave a margin. For a new creature size the common canvas for both poses. For registered vertical poses use uniform scale compensation. |
| Wrong facing or identity drift | Check direction, outfit, colors, and gear against approved references before export. |
| Baked lettering or UI | Return to the image edit with a clean reference and remove the letterforms and UI. |
| Cluttered floor or road misses sites | Inspect a mock ground strip or coordinate overlays and fix the floor or road alignment before export. |
| Elbows or sleeves drift during a hand edit | Restart from the accepted original and restrict the soft mask. Prove zero changed RGBA pixels outside it. |
| Grip bunched, support fist floating, or scale mismatch | Recheck the gap, pommel, forearm attachment and head width in adjacent frames. Compare at runtime scale. |
| Redo regresses a good feature | Set the previous version beside the redo at 1× and 4× and keep or restore the better candidate. |

## Game integration

`assets/meta.json` drives anchor and sprite size. In `sprites.js`, `REGION_ART` lists each region's monsters and backgrounds. The renderer switches monster idle/attack assets by pose. `HERO_FILES`, `HEIGHT`, `PHASE`, and `IDLE` route new hero/weapon art. `SEQ` orders the swing variants and `SEQ_SCALE` applies runtime compensation around the feet. The renderer fits the pose's matching armor layer in the same geometry. Check actual map configuration for marker coordinates and asset basenames. When installation is part of the brief, verify the loaded poses and armor in battle and check `artUrls()` for missing assets. Install only accepted production files. Scratch previews and temporary stand-ins are for review.
