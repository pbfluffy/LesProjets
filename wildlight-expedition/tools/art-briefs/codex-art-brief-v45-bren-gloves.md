# Art v45: brown leather mitten gloves on Bren's hands in all his other weapon pictures (generate bitmap images)

Bren's greatsword pictures already wear simple brown leather mitten gloves with no visible fingers (they replaced messy bare fingers). His other weapons still show small bare hands that look different from picture to picture. Redo ONLY the hands of the 17 pictures below, in the same glove, so Bren looks the same in every weapon. Use your built-in image generation tool: do NOT draw anything with code and do not fake images (code only to crop, scale, mask, composite, measure, convert and save).
Other sections work at the same time: do not touch their files or scratch folders. Do NOT overwrite any existing file: everything goes to the NEW folder `C:\Temp\Game\assets\heroes-v16\` (write with exclusive writes; if a file of your name exists, stop and report).

## FIRST: read these and follow them
1. `C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` and `references\workflows.md` (the Codex skill `wildlight-art-codex`): the zoomed local edit, the soft mask, the zero-changed-pixels check, `scripts\local-edit.cjs`, `export-webp.cjs`, `review.cjs`, the report table and the honest "What is still imperfect" section.
2. `C:\Temp\Game\codex-art-brief-v39-greatsword-mitten-gloves.md`, `v38-greatsword-gloves` and `v37-greatsword-hands-strict` (the method that worked: crop a tight box around each hand, scale it up 4x, edit only the hand, scale it down, composite through a soft mask, and prove that everything outside the mask is identical).
3. The finished gloves to match: `C:\Temp\Game\assets\heroes\bren-great-idle.webp`, `bren-great-attackW.webp`, `bren-great-attackD.webp` (look at them at 4x: the glove colour, the smooth mitten shape, the cuff, the thumb). Your gloves must look like the same gloves.

## The pictures (base = the CURRENT files in `C:\Temp\Game\assets\heroes\`; all on the Bren canvas 812 x 512, feet at x 50% and y 97.46%, facing RIGHT, transparent)
Sections (each produces PNG and WebP, same names, in `assets\heroes-v16\`):
- A: `bren-sword-idle`, `bren-sword-attack`
- B: `bren-saber-idle`, `bren-saber-attack`
- C: `bren-rapier-idle`, `bren-rapier-attack`
- D: `bren-falchion-idle`, `bren-falchion-attack`, `bren-buckler-idle`, `bren-buckler-attack`
- E: `bren-twin-idle`, `bren-twin-attackW`, `bren-twin-attackMR`
- F: `bren-twin-attackR`, `bren-twin-attackML`, `bren-twin-attackL`, `bren-twin-attack`
Do NOT touch the greatsword pictures (`bren-great-*`): they are done. Ignore the stray `bren-twin-attackL.png` and `bren-twin-attackR.png` in that folder: use the `.webp` files as the base.

## The glove (the same in EVERY picture and on every visible hand)
- Colour: the same warm brown leather as his boots and as the greatsword gloves: ONE colour, the same shading in all pictures; the same confident dark-brown outline as the rest of Bren, a little thicker on the glove so the simple shape reads at small size.
- Shape: NO visible fingers: no finger shapes, no finger separation lines, no row of knuckle bumps. Each hand is ONE smooth rounded padded mitten mass of leather with at most one soft lighter highlight on top and one or two short darker crease lines (they may suggest the fingers curling but must NOT draw separate fingers), a small simple rounded thumb bump on the side where the camera sees the thumb (a plain rounded shape, no thumbnail, no joints) or none where it would be hidden, and a short darker cuff band at the wrist (about 2/5 of the glove's width) where the glove meets the sleeve or forearm.
- Hand holding a weapon (hilt, grip or shield strap): a rounded gripping mitten wrapped around it so that it clearly GRIPS: the hilt emerges from both ends of the glove mass; nothing floats beside the handle. Keep the weapon, the guard and the pommel exactly as they are.
- A free hand (open, spread, relaxed or held out for balance): the same mitten, relaxed: one smooth rounded mass with a separate simple thumb shape, in the same pose and direction as the bare hand it replaces (so the open hand stays open); still no finger shapes.
- Size: each glove about the size of the hand it replaces (never more than 15% bigger, never smaller than 85%); both gloves of one picture the same size (within 10%, allowing for perspective). A hand that is hidden behind the body or the weapon needs no glove: do not invent one.
- Do not move any arm, weapon, sleeve, shoulder, head or leg. Keep the slash and glow effects exactly as they are.

## Keep EVERYTHING else pixel-identical
Only the hand pixels (and a glove cuff of at most 15% of the forearm next to the wrist) may change. Verify for every picture: the number of changed RGBA pixels OUTSIDE your soft mask is **0** (reopen the saved PNG and count; report the number). Audit the mask itself at 4x so it covers only the hands. Make 2 candidates per hand if the first is not clean, keep the better, and say why. A picture whose hands are too small to edit well may use a 6x crop.

## Consistency across the parallel sections
All six sections describe the glove to the image tool with the SAME words (copy the glove text above). Compare your gloves with the finished pictures of the other sections as soon as they exist in `C:\Temp\Game\assets\heroes-v16\` and with the greatsword ones; fix a section whose glove colour, size or outline differs.

## Checks and output
1. Per picture: number of visible hands and how many got gloves, the glove size in pixels (each), whether any finger shape is visible (must be none), whether each cuff is attached to a visible forearm, and the changed pixels outside the mask (0). Put them in the report table of the skill, one row per picture.
2. Contact sheet `C:\Temp\Game\assets-preview-v45-<section>.html` (section letter): current and new side by side on dark and light, and a 4x close-up of every glove; include `bren-great-idle` as the glove reference.
3. Scratch only in `C:\Temp\Game\.art-scratch-v45-<section>\`.
4. Look at every picture before finishing; redo bad ones (a glove that shows fingers, a hand that moved, a weapon that changed, a halo, a different colour). Finish with the files and their sizes, the table and **What is still imperfect**, filled in honestly.
