---
name: wildlight-art
description: Make or redo Wildlight Expedition pictures (heroes, weapon poses, armor layers, monsters, item icons, backgrounds) with Codex image generation, check them and put them into the game. Use when the game needs new or changed art.
---

All game pictures are bitmaps made by **Codex CLI** with its built-in image tool (never draw art with code or fake it). Claude writes a brief, starts Codex processes, checks the results and wires them in.
Templates: `wildlight-expedition/tools/art-briefs/` (`codex-art-brief-v10-heroes.md` new heroes, `-v11-outfits.md` redraw all heroes + item icons, `-v12-armor-layers.md` armor layers, `-v66-armor-top-and-bottom.md` + `-v66-fix.md` + `-v66-rollout-<hero>.md` full-body armor sets). Copy the closest one and change the sections.

## Picture rules the game depends on
- Heroes face RIGHT; full body, feet visible, no ground shadow, transparent background, no halo or text.
- **Every picture of one hero shares one canvas**: feet at x = 50% and y = 97.46% of the height, same scale. `assets/meta.json` stores `{frameW, frameH, feetX: 0.5, feetY: 0.97461, figureH}` per hero (figureH = standing figure height as a share of the canvas); canvases: Bren 812x512, Tavi 526, Iona 606, Milo 560, Rook 620, Elric 640, Maren 820, Tobin 600 (all 512 high). Monsters: height 512 (bosses 640).
- Names: heroes `assets/heroes/<hero>-<weapon>-<idle|attack|attackW|attackI>.webp` (W and I: the extra swing picture of a melee weapon, `SWING_PIC` in sprites.js); armor layers `assets/armor/<hero>-<leatherarmor|chainmail|platearmor>-<weapon>-<pose>.webp` (transparent, SAME canvas as the hero pictures, only the armor pieces; one layer for every hero picture, so a weapon with swing pictures has one per pose: attackW, attackI, attackF (bows: release), attackD/M/U/L/R/ML/MR for the twin blades and the greatsword; the hero's standard weapon uses the short names `<hero>-<tier>-idle|attack.webp` and a weapon without an idle layer of its own borrows that standard idle layer, so the standard idle layer must fit those idle pictures too); icons `assets/items/<id>.png` 256x256 transparent; monsters `assets/monsters/<id>-<idle|attack>.webp`; backgrounds `assets/bg/<stage>.jpg` 1200x800.
- A new hero or weapon also needs `HERO_FILES`, `HEIGHT`, `PHASE`, `IDLE` (sprites.js) and the meta entry; see `wildlight-add-content`.
- Style: clean anime cel-shading, confident dark-brown outlines, soft shading. Simple base outfits so armor reads clearly when added.

## Brief checklist (what made Codex output usable)
- Say exactly what stays (pose, weapon, canvas, face) and what changes. Name the existing pictures as references (full paths).
- **Consistency method**: first picture of a character from the description (or edit of the current one), then EVERY other picture in edit mode from its own current picture plus the first new picture as a second reference.
- One section per hero; each Codex process only touches its own files. Output to a NEW folder (`assets/heroes-v2/`), never overwrite existing files; scratch only in `.art-scratch-<id>/`. Ask for PNG and WebP (quality 92, alpha kept) and a contact sheet HTML (old/new, dark/light, feet line at 97.46%).
- Armor layers: Codex makes the full armored picture in edit mode from the base picture, then cuts the layer out by comparing it with the base (only armor pixels opaque). One layer per hero and pose is reused over all that hero's weapon pictures, so ask Codex to check the other weapon pictures.

## Armor that covers the whole body (the v66 rollout; Bren, Tavi done, then Iona, Milo, Rook, Elric, Maren, Tobin, Kaia)
- The older layers covered only the top; v66 adds the bottom (legs or skirt, feet) in each tier's material: leather = stitched brown with round pads and buckled straps, chainmail = steel ring-mesh with plain rounded steel pieces, plate = bright steel with gold trim, articulated and segmented. **The design follows the hero's outfit** (trousers: leggings and knee pieces; Iona's long dress: skirt panels, a hem band and foot guards, the dress stays visible). The old pieces must not change by one pixel; new and old join at the belt with no gap, specks or double outline.
- Order that worked (one pull request per hero): 1. write `tools/art-briefs/codex-art-brief-v66-rollout-<hero>.md` from the Tavi or Iona one (hero outfit, the file list by picture, sections); 2. run the **anchor section first** (standing and attack pictures, 6 layers) and look at it over the plain pictures before anything else; 3. run the other sections in parallel (up to 5, each 4-5 pictures = 12-15 layers; they wait for the anchor files themselves); 4. review, copy, test, PR. Bren needed a pilot and a fix pass first (`-v66-fix.md`: specks, holes, a squeezed buckle, heavy knee seams).
- Layer counts: Bren 87 (81 + the 6 sword idle/attack from the fix pass), Tavi 72, Iona 45, Milo 42, Rook 42, Elric 54, Maren 45, Tobin 81, Kaia 21. List the layer names from `assets/armor/<hero>-*` (they already exist; keep them) and split them by weapon family.
- Output goes to `assets/armor-v66-<hero>/` (png + webp); each section also writes a contact sheet `assets-preview-v66-<letter><n>.html`. **A section saves its files only at the very end**: the file count stays at 0 for 15-25 minutes and then jumps (Tavi: 6 at the start, 57 after 20 minutes more). Monitor the number of webp files; do not report "0" as a problem, read the tab (`read_terminal`) if it takes more than 40 minutes.
- Codex reports "What is still imperfect" per section (joins visible at 4x, strips of old trouser between plate and knee, staff idle overlaps); copy the real ones into the PR and CLAUDE.md.

## Run Codex
One terminal tab per process (the session may open only **6 tabs**; reusable tabs show `reusable: true` in `list_terminal_tabs`; chain two commands with `;` in one tab to run 8-9 sections):
```
codex exec -m gpt-6.2-sol -s workspace-write --skip-git-repo-check "Read C:\Temp\Game\<brief>.md and do exactly what it says. Your section is A (Bren, id bren)."
```
(`--full-auto` is not accepted by this Codex version.) Runs take 20-60 minutes. Watch progress with a `Monitor` that counts the output files (heroes 50 files, a whole-body armor set 21 to 87 layers) instead of polling; a monitor expires after 30 minutes, re-arm it. Opened tabs stay: reuse them (`list_terminal_tabs`, `reusable: true`).

## Check before using
1. Dimensions: every new file must have the SAME width/height as the file it replaces (parse the WebP/PNG headers in a small node script) and `meta.json` must still be right.
2. Look at them: for armor, build **one sheet per weapon with a script (`sharp`; the Codex folder `.art-scratch-v2-milo/node_modules` has it, use `NODE_PATH`): hero picture + layer composited, rows = poses, columns = the three tiers** at about 0.6-0.8x, then a 1x crop of the legs or skirt for the poses Codex flagged (sharp applies `resize` BEFORE `composite`: composite to a buffer first, resize that). A contact sheet of the first idle picture of every hero (outfit consistent, weapon right), the attack pictures, and for armor an overlay page (`<img>` of the base with the layer absolutely positioned on top; also over the other weapon pictures). Check on dark and light backgrounds for halos.
3. Back up the old pictures (`.heroes-v1-backup/`, `.armor-v65-<hero>-backup/`) outside the repo, copy the new WebP over, `git rm` pictures that are no longer used (the first three heroes used PNG before the outfit redraw; `HERO_PNG` in sprites.js is now empty).
4. Run the game (phone size), open the Party tab, a fight and the Forge; confirm no 404 (`artUrls()` HEAD check, see the `wildlight-expedition` skill). For armor: run a stepped fight with the hero in **every weapon x every tier** (`h.weapon`, `h.armor`, `h.armorG`, `save.armors[tier][g]`) and look for 404s of `armor/<hero>-...` in `read_network_requests`; the game requests only the layers it needs, so a missing name shows up there.
5. Mention in the PR what was generated and how it was checked; art is judged by looking, say what you looked at.

## Raid boss art (the hydra, brief v57)
- Template: `wildlight-expedition/tools/art-briefs/codex-art-brief-v57-raid-boss-hydra.md` (section A the two monster poses, section B the arena; they run as two parallel Codex processes). A raid boss must be a **new creature, never a re-colour** of an existing monster; say what it is NOT (dragon, worm, kraken) and name its palette so it differs from other bosses.
- Boss canvas: 640 high, as wide as the body needs (hydra 1040 x 640), feet at x 50% / y 97.5% in the file; the measurement file goes in a separate `monsters-meta-raid-A.json` that you merge into `meta.json` yourself. Because the body is far wider than tall, check both poses at phone and desktop size in the game and tune `HEIGHT`, `feetX` and the zoom (see `wildlight-add-content`, "Raid boss") rather than regenerating the picture.
- The arena image is a normal 1200 x 800 `assets/bg/<id>.jpg` with an open lower 40%; it loads through the pseudo-region `raid` in `REGION_ART`.
