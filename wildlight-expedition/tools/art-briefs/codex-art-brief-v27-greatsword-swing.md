# Art v27: a real swing for Bren's greatsword (generate bitmap images)

Bren's greatsword attack plays only two pictures: the standing picture (the big sword held upright in front) and the attack picture (a crouched lunge with the sword held out straight forward). It reads as a thrust or a pose, not as a swing. You paint three new pictures so the greatsword visibly swings overhead and down: a wind-up, the middle of the swing, and the impact. Use your built-in image generation tool for every picture: do NOT draw anything with code and do not fake images (code only to measure, compare, cut out, convert and save). Do NOT overwrite any existing file: everything goes to NEW folders named below. Another section may work at the same time: do not touch its files or scratch folders.
READ FIRST: `C:\Temp\Game\codex-art-brief-v24-twin-inbetweens.md` (the same kind of job for Bren's twin swords: how the pictures were made, the filmstrip check, the armor layer method) and `C:\Temp\Game\codex-art-brief-v12-armor-layers.md` and `C:\Temp\Game\codex-art-brief-v15-armor-attack-layers.md` (armor layers).

## Starting pictures (Bren's canvas 812 x 512, feet at x 50% and y 97.46%, facing RIGHT, transparent)
- `C:\Temp\Game\assets\heroes\bren-great-idle.webp`: standing, both hands on the grip, the broad steel greatsword (gold crossguard) held upright-diagonal in front.
- `C:\Temp\Game\assets\heroes\bren-great-attack.webp`: a deep crouched lunge with the sword held out forward at chest height.
Look at `C:\Temp\Game\assets\heroes\bren-twin-attackR.webp` for the style of the gold arc trail (thin, clean, warm white and gold); the greatsword trail is the same style but wider and heavier.

## The choreography (an overhead swing with a heavy follow-through)
Two hands on the grip. The sword goes UP and BACK over the right shoulder (wind-up), whips forward over the head (middle), slams DOWN and forward (impact), then settles forward at chest height (the existing attack picture, now the follow-through).

## Section A: three pictures (output `C:\Temp\Game\assets\heroes-v6\bren-great-<name>.png|webp`, same 812 x 512 canvas)
- `attackW` (wind-up): both hands on the grip, the sword raised high behind the head and over the right shoulder, the blade pointing up and back at about 60 degrees from horizontal, elbows bent, the torso arched back, weight on the back foot, knees slightly bent, between the standing picture and the lunge. No trail.
- `attackM` (middle of the swing): the sword coming down in front of the head, the blade pointing forward and up at about 30 degrees above horizontal, the arms extended forward and up, the torso rotating forward, the front foot stepping forward, a wide gold arc trail from behind the head over the top to the blade tip.
- `attackI` (impact): the sword driven down and forward, the blade pointing forward and down at about 25 degrees below horizontal, the arms extended forward and low, a deep lunge (front knee bent, back leg extended), a big gold arc trail sweeping from high behind the head down to the tip, and a few small sparks at the blade tip.
Rules: same hero, outfit and sword (shape, size, colour) as the existing pictures, the feet on the same ground spot (the feet line at 97.46%, the centre at 50%; the lunge frames may spread the feet like the existing attack picture), nothing cut off (the raised sword in `attackW` and the trail must stay fully inside the canvas), no ground shadow, no halo. Make each picture in edit mode from the nearest existing picture. Check the six pictures together in this order: idle, W, M, I, attack, idle: the arms and the sword must read as one continuous swing, with no jump of an arm larger than about a quarter of its travel between neighbours (say honestly in your notes where one is larger). Redo any picture that breaks the flow.

## Section B: armor layers for the three new pictures (after A; output `C:\Temp\Game\assets\armor-v6\bren-<armor>-great-attackW|attackM|attackI.png|webp`)
For each armor in `leatherarmor`, `chainmail`, `platearmor` and each of the three new pictures (9 layers): a transparent layer fitting the new picture exactly (same canvas), only the armor pieces (never face, hair, hands, the sword or the trail), designed exactly like the existing `C:\Temp\Game\assets\armor\bren-<armor>-great-attack.webp` layers, made by the v12 / v15 method. Verify each over its picture on dark and light backgrounds.

## Output
- Contact sheet `C:\Temp\Game\assets-preview-v27-<section>.html`: for A the six-picture filmstrip (dark and light, feet line and centre line marked); for B the picture, the layer alone on a checkerboard and the layer over the picture.
- Scratch only in `C:\Temp\Game\.art-scratch-v27-<section>\`.
- Look at every picture before finishing; redo bad ones. Finish with the list of files and sizes and an honest note on how well each fits.
