# Wildlight examples and helper commands

## Map markers

Coordinates are percentages from the top left. Use the assigned region's coordinates. Use these examples when comparing completed regions.

| Region | Signpost 1 | Signpost 2 | Signpost 3 | Signpost 4 | Signpost 5 | Watchtower |
| --- | --- | --- | --- | --- | --- | --- |
| Sunscorch Dunes | (14, 76) | (32, 68) | (50, 59) | (68, 50) | (84, 42) | (92, 34) |
| Stormcoast | (13, 74) | (31, 65) | (50, 62) | (69, 53) | (85, 44) | (92, 36) |
| Gravewood | (12, 70) | (30, 62) | (49, 66) | (68, 55) | (84, 46) | (92, 38) |

In the scratch sheet check the road under every marker center and enough flat space around each. Check the unmarked painting alongside it. The engine supplies the watchtower and signposts.

## Armor layers

1. Match the full armored edit to the base with head, feet, body contours, and hilt as landmarks. Keep the original canvas and weapon occlusions.
2. Use a difference view to locate edits, then clean an armor-only mask by hand. Preserve armor edges and fill accidental holes in opaque armor. Cut around hair, face, hands, weapon and effects, including foreground overlaps at the torso. Inspect the result in isolation and in place. Use the same pose file for the final overlay and for the fit check.
3. Generic layers typically use the first weapon as their fitting base. Attacks, distinctive idle stances, and sequence frames may need their own layers. Retest every existing tier layer if an accepted pose moves a limb. Reuse it in the new folder only if it fits at every visible edge.
4. Share the same tier prompt across sections. v12 used warm brown stitched leather and buckles for `leatherarmor`, cool steel ring mesh with a dark belt for `chainmail`, and bright steel with gold trim for `platearmor`. Keep the hero's face and hair readable.

## Shared glove prompts

Use one of these blocks verbatim for every assigned pose. Add pose-specific coordinates and occlusions after it.

**Simple leather, v38**

> One warm mid-brown leather color matching Bren's boots, with a light highlight across the knuckles and dark brown creases. A clean dark-brown outline and a short darker cuff band about two-fifths of a fist width. Four rounded finger segments with distinct knuckles and an opposing thumb visible only when the view allows. The right/near fist sits one finger-width below the crossguard. The left/far fist sits above the fully visible pommel. Keep a strip of handle visible between the fists and join both cuffs to visible forearms.

**Smooth mitten, v39**

> One warm mid-brown leather color matching Bren's boots, one soft highlight on top, a clean dark-brown outline and a darker cuff band about two-fifths of a fist width. Each fist is one smooth, slightly rounded padded mass around the handle with zero visible finger shapes, divisions, or knuckle rows. Use one or two short curved leather creases and a small rounded thumb bump only when the view allows. The right/near fist sits one finger-width below the crossguard. The left/far fist sits above the fully visible pommel. Leave about one hand-width of handle between mittens, with the handle emerging from the grip and both cuffs attached to visible forearms.

Use the same color, shading, and outline on both hands. For the mitten, aim for 0.55 head-height across and 0.5 along the handle, with both mittens within 10% of each other where perspective allows. Compare two candidates for difficult Bren grip edits and record why the chosen candidate reads better at game size.

## Helpers

Run from the game root with Node and Sharp. Each script starts with a usage comment. If Sharp is not on Node's normal module path, the existing Windows workspace has a copy from the earlier art runs. Use it for the current shell:

```powershell
$env:NODE_PATH = (Resolve-Path '.art-scratch-v2-milo/node_modules').Path
$artScripts = 'C:/Temp/Game/codex-skill-wildlight-art/scripts'
node "$artScripts/measure.cjs" sprite assets/monsters/ogrunt-idle.webp
node "$artScripts/measure.cjs" sprite assets/monsters/tidalkraken-idle.webp 0.975
```

For a real local edit, create a new scratch directory and name the crop, fitted edit, full-canvas grayscale mask, and master separately. The example box comes from Bren's idle grip. The mask may be hand-authored or rasterized from traced hand outlines. Use native canvas coordinates in `polygons.json`, with one polygon per allowed region in `include`. Use optional `protect` polygons for exposed hilt or cuffs inside those regions. A `feather` value such as 1.25 is measured in native pixels. Keep all pixels outside the allowed region black and audit the mask against the original. Use the old hilt and cuffs to register the returned crop to the exact 512×544 geometry in this example.

```powershell
$scratchArt = '.art-scratch-vNEXT-A'
node "$artScripts/local-edit.cjs" crop assets/heroes/bren-great-idle.webp "$scratchArt/grip-4x.png" 346 166 128 136
node "$artScripts/local-edit.cjs" mask assets/heroes/bren-great-idle.webp "$scratchArt/polygons.json" "$scratchArt/mask.png"
node "$artScripts/local-edit.cjs" composite assets/heroes/bren-great-idle.webp "$scratchArt/edit-4x.png" "$scratchArt/mask.png" "$scratchArt/bren-great-idle.png" 346 166 128 136
node "$artScripts/local-edit.cjs" verify assets/heroes/bren-great-idle.webp "$scratchArt/bren-great-idle.png" "$scratchArt/mask.png"
node "$artScripts/export-webp.cjs" "$scratchArt/bren-great-idle.png" "$scratchArt/bren-great-idle.webp"
```

For a strict RGBA-identical WebP delivery, encode the PNG with Google's cwebp if available (`cwebp -lossless -exact MASTER.png -o NEW.webp`, use a fresh path), then run `local-edit.cjs verify` on the decoded WebP. The v37 scratch folder also contains an earlier exact encoder. Quality 92 uses lossy RGB even when alpha is preserved. Record which encoding passed which check.

For sequence measurements, pass a JSON array of frame records in swing order to `node "$artScripts/measure.cjs" sequence landmarks.json`. Annotate native pixels on each actual image using the same landmarks. One example record showing the keys:

```json
{"pose":"attackU","feet":[406,499],"dominant":[433,144],"support":[432,174],"guard":[434,129],"pommel":[431,189],"tip":[440,15],"headWidth":50,"drawnScale":0.883}
```

The coordinates in that record illustrate the format. The helper normalizes the hand and tip offsets around each foot anchor, computes path lengths and steps, and flags moves above one quarter. A sequence window with fewer than four moving transitions will naturally have a flag. Evaluate the full motion and use shorter windows for diagnosis. Compare the actual runtime timing and inspect the strip for reversals or shape changes.

For a sheet or filmstrip, pass `node "$artScripts/review.cjs" REVIEW.json NEW.html`. Image paths are relative to the config file or absolute. Arrange cells in motion order, or pair old/new in the same row. Use two rows with identical cells and `background` set to `dark` and `light`. Each row can scroll horizontally to review a long sequence.

```json
{
  "title": "Bren grip and region review",
  "rows": [
    {"title":"Old and new","background":"dark","cells":[
      {"file":"old.webp","label":"Old","feet":97.46,"crop":[346,166,128,136]},
      {"file":"new.png","label":"New","feet":97.46,"crop":[346,166,128,136]}
    ]},
    {"title":"Armor fit","background":"checker","cells":[
      {"file":"old.webp"},
      {"file":"layer.png"},
      {"file":"old.webp","overlay":"layer.png","label":"Fitted armor"}
    ]},
    {"title":"Map markers and walking zone","cells":[
      {"file":"dunes.jpg","markers":[[14,76],[32,68],[50,59],[68,50],[84,42],[92,34]]},
      {"file":"dunes.jpg","label":"Clean map"},
      {"file":"drywash.jpg","ground":60}
    ]}
  ]
}
```

## Decisions from the earlier briefs

- **v13, v28, v28b, v29, v31** established left-facing monster pairs, the real attack redo, open background floors, and region-specific marker overlays.
- **v12, v15** show why generic armor can fit standing while an alternate weapon attack needs its own cutout.
- **v24, v27, v30** added in-betweens to bridge position and blade-angle jumps. v30 also exposed a far arm with a broken shoulder-to-wrist chain.
- **v32–v35** raised the hands in M, bridged the large angle gap with U, opened the shoulders in the U redo, and separated bunched hands in M. Use all neighbors when choosing pose landmarks.
- **v36–v39** show the progression from arm drift and floating grips to masked hand edits, then simple gloves and eventually smooth mittens. The elimination of visible fingers was a design decision for this sequence.
