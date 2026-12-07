# Art v59: one region map for the new Wildlight Reach region (generate a bitmap image)

Wildlight Expedition gets a new region with three stages: **Moonpetal Glade** (a moonlit forest clearing), **Skyharbor Isles** (floating islands with a dock and an airship) and **Honeycomb Hollow** (a giant beehive cave). You make ONE picture: the painted region map. Use your built-in image generation tool: do NOT draw anything with code and do not fake images (you may use code only to measure, crop, convert and save images).
Do NOT edit or overwrite any existing file (write new files with exclusive writes; if a file of your name exists, stop and report).

## FIRST: read the art skill and look at the existing maps
Read `C:\Temp\Game\codex-skill-wildlight-art\SKILL.md` and its `references\workflows.md` BEFORE you start. Then look at the existing region maps in `C:\Temp\Game\assets\map\` (`gravewood.jpg`, `amethyst.jpg`, `foundry.jpg`, `wyrmspire.jpg`, `starfall.jpg`, `storm.jpg`) and the finished brief section D of `C:\Temp\Game\codex-art-brief-v44-starfall-rift.md` (same kind of job: its rules about the clear spots, the markers check and the contact sheet apply exactly). Also look at the three new arenas this region is made of: `C:\Temp\Game\assets\bg\moonglade.jpg`, `skyharbor.jpg`, `honeyhollow.jpg`, so the landmarks match them.
Match the existing maps EXACTLY in style and finish: painted storybook fantasy, a bit chunky, rich colour, soft light, seen from above and a little from the side. Family game: no gore, no scary faces.

## The map: `C:\Temp\Game\assets\map\wilds.jpg`, 1440x600 JPG (12:5), quality about 85-90
A wide painted map of the **Wildlight Reach**, a dreamy wonderland beyond the Starfall Rift, with three landmark areas along one winding golden-dust road that runs left to right and rises toward the upper right:
1. Far left (the first stop): a quiet moonlit forest clearing with silver-blue trees, glowing pale flowers, fireflies and a big soft moon glow.
2. Middle: a ridge where the land breaks into floating sky islands with windmills, rope bridges and a patched-sail airship moored at a wooden dock, bright cream clouds around them.
3. Right (the last stop, near the upper right): a huge hollow tree-hill or rocky mound covered in golden honeycomb cells with a dark glowing cave mouth and a few bees circling; the road ends just before it, at a spot where a watchtower will be overlaid later.
The three regions blend into each other (night on the left, golden day light on the right through a dusk-teal middle) so it reads as one connected land. Palette: midnight blue, teal and silver on the left, sky blue and cream in the middle, honey amber and warm gold on the right; no red, no purple blobs. Keep the top-right corner a bit hazy/empty (soft light haze).
Do NOT paint any watchtower, signposts, numbers, text, UI, characters or monsters.
The road must pass through fairly flat, clear, uncluttered spots at EXACTLY these positions (x%, y% of the image width/height), where signposts will be overlaid, and END at the watchtower spot:
(15%, 70%), (45%, 60%), (74%, 52%); the road ends at (91%, 38%).
Each clear spot must be a patch of plain road/ground at least about 6% of the image width wide with nothing painted on it (no trees, rocks, buildings, flowers, bees).
Verify the clear spots by overlaying small markers at those coordinates in a scratch copy and looking at it (never in the final image).

## Files, scratch and checks
- Create only: the map, and a contact sheet `C:\Temp\Game\assets-preview-wilds-map.html` (the map with translucent circles at the four required spots, next to `map\starfall.jpg` at the same size). Scratch files go in `C:\Temp\Game\.art-scratch-v59\` ONLY.
- Verify by looking at it: the road passes the four spots, the spots are clear, nothing painted in the top-right corner haze, no text/watchtower/signposts/characters, the same finish as the existing maps, the three areas recognisable. Regenerate if bad.
- Finish with: the file and its size, the measurement of each spot (is it clear: yes/no and how wide the clear patch is), and a section **What is still imperfect** that is filled in honestly (specific places and numbers).
