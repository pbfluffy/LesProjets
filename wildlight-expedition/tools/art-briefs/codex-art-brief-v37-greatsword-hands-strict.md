# Art v37: correct ONLY the hands (fingers, thumbs, grip) in Bren's greatsword pictures, without touching the arms (generate bitmap images)

The previous attempt (v36, folder `assets\heroes-v12`) made the hands worse in places: it redrew the arms with them, so the near forearm became too long and too muscular, the supporting hand became smaller than the dominant hand, and in one picture the supporting fist floats with no forearm attached. DO NOT use `assets\heroes-v12` as a base. The base is the CURRENT pictures in `C:\Temp\Game\assets\heroes\` (`bren-great-idle`, `-attackW`, `-attackU`, `-attackM`, `-attackD`, `-attackI`, `-attack`; Bren's canvas 812 x 512, feet at x 50% and y 97.46%, facing RIGHT, transparent). Use your built-in image generation tool: do NOT draw anything with code and do not fake images (code only to crop, scale, mask, composite, measure, convert and save). Do NOT overwrite any existing file: everything goes to the NEW folder `C:\Temp\Game\assets\heroes-v13\`. Other sections work at the same time: do not touch their files or scratch folders. Scratch only in `C:\Temp\Game\.art-scratch-v37-<section>\`.
READ FIRST: `C:\Temp\Game\codex-art-brief-v36-greatsword-hands.md` (the goal and the grip rules; they still apply) and look at the old, new and current pictures of every hand at 4x zoom.

## The task, precisely
Make the hands look correct and keep EVERYTHING ELSE pixel-identical: the arms (their outline, length, thickness, muscle shading and sleeves), shoulders, torso, head, legs, outfit, the sword (blade, crossguard, handle, pommel), the gold slash effect, the canvas, the registration and (for `attackU`) its drawn scale. Only the hand pixels may change (the fingers, thumbs, knuckles and the grip contact with the handle, and at most the last 15% of the forearm next to the wrist where the hand attaches).

## The method (a zoomed local edit, to keep the arms exactly as they are)
For each picture: (1) cut out the grip region (both hands, the handle between them and about 30 px of margin around them) and scale it up 4x; (2) edit this enlarged crop with the image tool so the hands become correct (the instructions below), asking for the arms, sleeves, handle, sword parts and the background to stay exactly as they are; (3) scale the result back down and composite it back into the picture through a soft mask that covers only the hands and the grip contact, so that the outline of both arms outside the hands is the ORIGINAL pixels (verify by comparing the original and the result outside the mask: they must be identical); (4) look at the whole picture at 1x and at the hands at 4x. Make 2 candidates per picture and keep the better one.

## What a correct hand is
- Each hand is a closed fist around the handle, the same size as the other hand (within 10%), about 0.6 of the head's height from the heel of the hand to the knuckles across the handle and about 0.5 of the head's height wide along the handle; the hands of one picture have the same size, the same skin colour and the same shading.
- Four fingers per hand, individually drawn, each finger a separate shape with a knuckle, two finger joints and a rounded tip, all curled AROUND the handle (the tips pressing into the palm or showing on the far side of the handle where the camera can see them); no fused fingers, no extra or missing fingers, no floating fingers that do not touch the handle.
- The thumb wraps around the opposite side of the handle from the fingers, OPPOSING them; show it where the camera sees it (over the index finger on the near side) and tuck it out of sight where it would be hidden; never missing, never a sixth finger.
- The wrist continues the line of its forearm with at most a slight natural bend; no twisted, broken or boneless wrists.
- BOTH hands are attached to a visible forearm that reaches the elbow or goes behind the body; the supporting hand is never floating. If the supporting forearm is hidden behind the near arm, the part of it that shows between the near arm and the hand must be drawn (a wrist and a short forearm) so the fist is clearly attached to an arm.
- Dominant hand (his right, the near arm) = the UPPER hand, one finger-width below the crossguard; supporting hand (his left, the far arm) = the LOWER hand just above the pommel (the pommel fully visible). The two fists do not overlap and do not merge: a gap of about one finger-width to one hand-width between them (the handle visible in between), whichever the current picture allows without moving the arms.
- If a current picture already has a good hand (correct finger count, wrapped fingers, thumbs, attached wrist), change it as little as possible: improve it, do not redraw it from scratch.

## Sections
- A: `idle`, `attackW`, `attackU` (U: the two fists overlap now and must be separated; keep its 0.883 drawn scale)
- B: `attackM`, `attackD` (these two had decent hands before the failed redraw: only clean up and make the two hands equal in size, the thumbs clear, the fingers separate)
- C: `attackI`, `attack`
Output: `C:\Temp\Game\assets\heroes-v13\bren-great-<name>.png|webp` (the names as in `assets\heroes`).

## Checks (each section, and report the numbers)
1. Outside the hand mask the result is identical to the original picture (report the number of different pixels outside the mask; it must be 0).
2. Per picture: the size of both fists in pixels, the finger count of each, whether each thumb is visible, whether each wrist is attached to a visible forearm.
3. Put the seven pictures (those of the other sections too, as far as they exist, else the originals) in swing order and compare the grip: same sizes, same style.
4. Contact sheet `C:\Temp\Game\assets-preview-v37-<section>.html`: original and new side by side, dark and light, and a 4x close-up of the hands.
Look at every picture before finishing; redo bad ones; finish with the list of files, the numbers and an honest note on what is still imperfect.
