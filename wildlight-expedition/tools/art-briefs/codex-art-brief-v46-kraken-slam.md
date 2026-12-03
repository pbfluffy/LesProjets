# Art v46: a real slam for the Tidal Kraken's attack picture (generate a bitmap image)

The Tidal Kraken (stage boss of the Stormcoast) has an idle picture and an attack picture, but the attack barely differs from the idle: the head lowers a little and some splashes appear. Redo ONLY the attack picture as a big, clear slam. Use your built-in image generation tool: do NOT draw anything with code and do not fake images (code only to measure, crop, scale, composite, convert and save). Do NOT overwrite any existing file: write to the NEW folder `C:\Temp\Game\assets\monsters-v3\` (exclusive writes; if a file of that name exists, stop and report).

## Read first
`C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` and `references\workflows.md` (monster order of work, canvas rules, edit method, self-check, report table, honest "What is still imperfect"). Look at the current pictures: `C:\Temp\Game\assets\monsters\tidalkraken-idle.webp` and `tidalkraken-attack.webp` (canvas 640 x 640, feet line at y 97.5% = 624 px, centre x 50%, the monster faces LEFT, transparent, boss: the standing figure about 78% of the height). Also compare with the finished boss attacks `sandtyrant-attack`, `hollowlich-attack` and `elderwyrm-attack` in the same folder: those change a lot from their idle.

## What to draw
Make the new `tidalkraken-attack` in EDIT mode from `tidalkraken-idle.webp` (so the same creature: the same purple tentacles with cream suckers, teal head with the big yellow eye, the rusty chain, the broken mast with the torn flag, the barnacles, the water ring) and only the pose changes:
- Two big front tentacles rise high over the Kraken's head and come crashing DOWN toward the LEFT (toward the heroes), one slightly after the other (draw the moment of the slam: the nearer tentacle already hitting the water in front with a big splash, the other one high and about to follow), the suckers visible on the underside.
- The head lowers and leans forward to the left, the eye narrowed, the mouth-tentacles flared.
- Big stylised water splashes and a ring of foam where the tentacle hits; droplets flying; the other tentacles stay in the water behind.
- The mast, flag and chain stay on the head and swing with the motion, as in the idle.
- It must be CLEARLY different from the idle at a glance (compare the two side by side at the size they are drawn in the game, about 250 px wide).
- Family game: no gore, the Kraken is fierce but storybook.
Keep the same canvas (640 x 640), the same ground ring position (feet line at y 624), the same scale of the body, a small transparent margin: nothing may be cut off (the raised tentacles and the splashes need room: if needed make the body part a little smaller, but report the scale exactly; the game draws the idle at 1.0, so the body must keep about the same size: at most 5% smaller). Transparent background, no halo, no text, no ground shadow.
Output PNG and WebP (quality 92, alpha kept) as `C:\Temp\Game\assets\monsters-v3\tidalkraken-attack.png` and `.webp`. Make 2 candidates and keep the better; say why.

## Checks
1. Decode both pictures: same width and height as the old attack picture (640 x 640), transparent corners, no halo on a dark and a light background, nothing cut off at any edge, the body about the same size as in the idle (report the head width of idle and attack in pixels).
2. A contact sheet `C:\Temp\Game\assets-preview-v46-kraken.html`: idle, old attack and new attack side by side on dark and light, with the feet line marked, plus a pixel-difference between idle and new attack (the new one must differ clearly).
3. Scratch only in `C:\Temp\Game\.art-scratch-v46-A\`. Look at the picture before finishing. Finish with the files and sizes and **What is still imperfect**, filled in honestly.
