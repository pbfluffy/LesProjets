# Art v53: fix the armor layers of Bren's three new standing pictures (generate bitmap images)

Art v52 moved the sword into Bren's other hand in his standing (idle) pictures of the sword, the falchion and the saber (new pictures in `C:\Temp\Game\assets\heroes-v19\bren-<weapon>-idle.png|webp`; the old ones are `C:\Temp\Game\assets\heroes\bren-<weapon>-idle.webp`). The game draws his three armor sets (leather, chainmail, plate) as transparent LAYERS over the hero picture. The current layers were cut around the OLD weapon, so with the new pictures a patch of bare cream tunic (and sometimes bare trousers) shows through at the place where the old weapon used to hang and cover the gap in the armor. You make the layer cover that patch. Use your built-in image generation tool: do NOT draw anything with code and do not fake images (code only to measure, crop, scale, mask, composite, convert and save). Other sections work at the same time: do not touch their files or scratch folders. Do NOT overwrite any existing file: everything goes to the NEW folder `C:\Temp\Game\assets\armor-v4\` (exclusive writes; if a file of your name exists, stop and report).

## FIRST: read these and follow them
1. `C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` and `references\workflows.md` (the Codex skill `wildlight-art-codex`): the zoomed local edit composited through a soft mask, the zero-changed-pixels check outside the mask, `scripts\local-edit.cjs`, `export-webp.cjs`, `review.cjs`, the report table and the honest "What is still imperfect" section.
2. `C:\Temp\Game\codex-art-brief-v12-armor-layers.md` and `v49-kaia-armor` (what an armor layer is: a transparent picture, SAME canvas as the hero pictures, containing only the armor pieces; the game draws it over the hero picture).

## The files (canvas 812 x 512, feet at x 50% and y 97.46%, transparent)
Sections (each does the THREE tiers of ONE weapon):
- A: sword. Current layers `C:\Temp\Game\assets\armor\bren-leatherarmor-idle.webp`, `bren-chainmail-idle.webp`, `bren-platearmor-idle.webp`. New base `assets\heroes-v19\bren-sword-idle.png`. Outputs `assets\armor-v4\bren-<tier>-idle.png|webp` (same names as the current layers).
- B: falchion. Current layers `assets\armor\bren-<tier>-falchion-idle.webp` (tiers `leatherarmor`, `chainmail`, `platearmor`). New base `assets\heroes-v19\bren-falchion-idle.png`. Outputs `assets\armor-v4\bren-<tier>-falchion-idle.png|webp`.
- C: saber. Current layers `assets\armor\bren-<tier>-saber-idle.webp`. New base `assets\heroes-v19\bren-saber-idle.png`. Outputs `assets\armor-v4\bren-<tier>-saber-idle.png|webp`.
Each section has a prepared mask `C:\Temp\Game\.art-scratch-v53-<weapon>\changed-region.png` (white = the area where the new base picture differs from the old one, grown by 6 px). You may edit the layer ONLY inside this mask.

## What to change (only inside the mask)
1. Make a composite of the CURRENT layer over the NEW base picture, for each tier, and look at it at 3x. Find the patch inside the mask where the base shows bare cream tunic, bare brown trousers or skin because the layer has no armor there (the old weapon used to hide it).
2. Extend the layer there with the SAME armor, continuing the pieces that are already in the layer (the same tier, material, colours, outline and shading): leather straps and faulds of the leather armor, the chainmail hem and rings, the plates and tassets of the plate armor. The armor must look like it continues naturally across the old gap: hem lines, belt, plate edges and seams carry on without a break, a seam or a different colour. Only add armor pieces (opaque pixels) where the body is: the layer stays transparent elsewhere.
3. The layer must stay TRANSPARENT where the new picture has the weapon (blade, guard, grip, pommel), the two gloves and the hands: they must show on top of the armor, as they do in the picture. Do not add anything over the gloves, the cuffs or the weapon. Where the new blade crosses the hip or thigh, the layer there is transparent so the blade stays visible (keep it that way; if the current layer covers the new blade anywhere, cut the layer away there).
4. Outside the mask the layer must be pixel-identical to the current one (the number of changed RGBA pixels outside the mask is **0**: reopen the saved PNG and count; report it).
5. All three tiers of one weapon must use the same patch shape so the picture is the same under each armor; all three sections must look alike.

## Checks and output
1. Files: `assets\armor-v4\...` as above (PNG, and WebP quality 92 with alpha, same 812 x 512).
2. A contact sheet `C:\Temp\Game\assets-preview-v53-<letter>.html`: for each tier, the composite with the OLD layer and with the NEW layer over the new base on dark and light (2x), a 4x close-up of the patch, and a difference map of the layer.
3. Report table (one row per layer): changed pixels outside the mask (0), changed pixels inside, and whether any bare cream or brown patch is left (must be none). Then **What is still imperfect**, filled in honestly.
4. Scratch only in `C:\Temp\Game\.art-scratch-v53-<letter>\` (the mask file lives in `.art-scratch-v53-<weapon>`, read it from there and write your work under a subfolder `work`). Look at every composite before finishing and redo bad ones (a visible seam, a patch left, a colour that differs, armor over the weapon or the glove, a halo).
