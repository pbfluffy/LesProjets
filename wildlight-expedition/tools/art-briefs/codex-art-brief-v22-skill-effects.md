# Art v22: skill effect pictures (generate bitmap images)

The battle skills of Wildlight Expedition (two per hero) are drawn today with simple code-made shapes (plain rings, spark dots, thin lines) and look poor. You paint real effect pictures; the game will draw them over the battle scene, moving, scaling, turning and fading them with code. You make ONE section (the letter you were started with: A, B, C or D).
Use your built-in image generation tool for every picture: do NOT draw anything with code and do not fake images (code only to measure, cut out, convert, check and save). Other processes work on the other sections at the same time: do not touch their files or scratch folders. Do NOT edit or overwrite any existing file; everything goes to NEW files named below.

## Style
Painted storybook fantasy, the same finish as the heroes and monsters in `C:\Temp\Game\assets\heroes\` and `assets\monsters\` (open a few; convert a copy to PNG in your scratch folder if your tools cannot open WebP) and as the item icons in `assets\items\`: clean cel-shading, rich saturated colour, a hot white core with a coloured rim, soft glow, crisp bold shapes. Solid things (an arrow, a meteor, smoke) get a thin dark outline like the monsters; pure light and energy (glows, rings, sparks, bolts) have NO outline. No text, no characters, no hands (except where listed), no ground, no background. Every picture must read well at about 1/3 of its size (the battle scene is small on a phone) and look clearly different from the others.
Hero colours: milo sandy gold `#c9b27a`, bren orange `#c98a2b`, tavi green `#4c9a5c`, iona lilac `#b69ce0`, rook teal `#4fa6a0`, elric indigo `#7078d8` with orange fire, maren crimson `#c8504a`, tobin saffron `#e08a2c`.

## Technical rules for every picture
- Transparent PNG AND WebP (quality 92, alpha kept), exactly the pixel size listed, `C:\Temp\Game\assets\fx\<name>.png|webp` (create the folder if it is missing).
- Make glowing pictures on a flat PURE BLACK background and convert to alpha with alpha = the brightest colour channel and the colour un-multiplied by that alpha (so glows blend softly, with no black halo); make solid pictures (arrow, meteor, smoke, rock) on a flat key colour that does not occur in the picture (for example magenta `#ff00ff`) and cut them out with clean edges (decontaminate the edge colour). Say in your final notes which method each picture used.
- Check every picture over a dark background, a light background and a mid-grey background at full size and at 1/3 size: no black or magenta fringe, no hard cut at the edges of the canvas (every glow must fade to nothing before the border), nothing cropped.
- Direction: directional pictures face RIGHT (a flying thing moves to the right; the game turns it). "Centre" means the centre of the canvas is the anchor point (where the game puts it). For projectiles the anchor is the TIP at the middle of the right edge. For things that fall, the anchor is the TIP at the middle of the bottom edge.
- Make them with edit/reference mode where it helps consistency inside your section (same colours, same lighting from the top left, same outline weight).

## Section A: Bren and Tavi (6 pictures)
- `whirlwind-swirl` 768 x 384, centre: a flat spiral of sword wind seen from slightly above, three white-gold crescent slash trails chasing each other round an oval, orange rim, a few small wind streaks and sparkles, empty in the middle (the hero stands there). Light energy, no outline.
- `ironguard-dome` 512 x 512, centre: a see-through golden shield dome (a half-sphere bubble of light that stands on the ground, bottom edge near the lower border): bright rim, faint hex or rune pattern, a soft highlight on the upper left, the inside almost clear so the hero behind stays visible. Light energy.
- `arrowrain-arrow` 128 x 384, anchor bottom tip: one arrow falling straight down, point at the bottom, feathers at the top, a pale green motion streak above it and a few green sparkles. Solid arrow with a thin outline, glowing streak without.
- `arrowrain-hit` 256 x 256, centre: a small ground impact seen from the side: dust and torn grass puff, three little arrow-shaft splinters, green sparkles, bright white flash in the middle.
- `snipe-arrow` 768 x 192, anchor tip at the right edge: a huge glowing piercing arrow flying right, white-gold core, green rim, a corkscrew of shock rings and air streaks behind it that fade out to the left, bright tip.
- `snipe-hit` 384 x 384, centre: a piercing starburst: a bright white star flash with a thin shock ring, long shard-shaped rays, green-gold sparks.

## Section B: Iona and Milo (6 pictures)
- `bloom-burst` 512 x 512, centre: a big radiant flower of light blooming (eight large soft petals opening outward, lilac to pink-white with a gold-green heart), a rising shower of green-gold sparkles and tiny hearts of light, a gentle healing mood. Light energy.
- `storm-bolt` 192 x 512, anchor bottom tip: one jagged lightning bolt from the top to the bottom, white-hot core, lilac-blue rim and glow, two small side branches, slightly crooked. (The game uses it several times, flipped, so it must not look like a copy when mirrored.)
- `storm-hit` 320 x 320, centre: lightning impact: a white flash, short crackling bolts spreading out in all directions along the ground, small lilac sparks.
- `hardswing-slash` 512 x 384, centre: one heavy chunky swing: a thick curved slash crescent with a wide motion smear (sandy gold to white at the core), flying wood chips, dust and tiny sparks; it should feel strong and clumsy-powerful, not sleek. 
- `hardswing-hit` 384 x 256, centre: a ground shock seen from the side: a flat dust ring bursting out, rocks and dirt clods flying, a white impact star on top.
- `rally-wave` 512 x 256, anchor centre: warm gold sound waves leaving a point just left of the centre: five curved arcs growing outward, a bright core, small gold sparks and two musical-note-like glints. Light energy.

## Section C: Rook and Elric (6 pictures)
- `backstab-slash` 384 x 192, centre: one very quick thin diagonal stab streak: a bright white-teal line sharpening to a point at both ends with a thin dark-teal edge streak, small sparks at the middle. (The game draws it three times at different angles.)
- `smoke-puff` 512 x 384, centre: a billowing smoke bomb cloud, round soft puffs in grey-teal and dark grey with lighter lit tops, a thin dark outline on the puffs, a few tiny sparks near the middle; ground level at the lower third; semi-solid so it can fade out.
- `fireball-ball` 256 x 256, anchor centre: a blazing fireball flying right: white-yellow core, orange body, red rim, a flame tail streaming to the left, a few embers.
- `fireball-boom` 512 x 512, centre: a fire explosion seen from the side: a round fireball bursting with a bright white core, orange and red flames, black-purple smoke curls on top, flying embers, a flat shock ring at the ground.
- `meteor-rock` 256 x 512, anchor bottom tip: a flaming meteor falling steeply: a cracked dark rock with glowing orange seams (thin outline), wrapped in fire, a long flame and smoke tail streaming up and to the left.
- `meteor-boom` 384 x 384, centre: a smaller fire explosion where a meteor lands: bright flash, flying burning rock bits, a fire ring, ember sparks; no big smoke.

## Section D: Maren, Tobin and the shared pieces (8 pictures)
- `lance-sweep` 768 x 384, centre: a long spear sweeping in a wide arc: a huge crescent slash of crimson and white light with a thin bright leading edge and a soft trailing fade, a few red sparks; light energy, no spear drawn.
- `bulwark-dome` 512 x 512, centre: a see-through crimson-and-gold barrier dome (half-sphere of light standing on the ground, bottom edge near the lower border) with a bold shield-like rim and a faint cross pattern, the inside almost clear. It must look clearly different from the golden `ironguard-dome` of Section A: crimson, with a heavier armoured rim.
- `ironpalm-impact` 512 x 512, centre: a palm strike impact: a big saffron-gold shockwave ring and a white starburst, a faint translucent hand-shaped shockwave in the middle, three little stun stars circling above, cracked-ground lines. Light energy except the little stars.
- `innerpeace-aura` 512 x 512, centre: a calm healing aura: a soft golden-white lotus of light (seven or eight petals, seen from slightly above) with two slow swirling ribbons of light and drifting motes, an ethereal peaceful mood. Light energy.
- `common-heal` 256 x 384, anchor centre: healing rising off a hero: a column of soft green-white light with rising tiny plus-shaped glints and leaf-shaped sparkles; transparent at the top and the bottom.
- `common-crit` 384 x 384, centre: a critical-hit burst: a bold gold-white star flash with eight sharp rays (four long, four short), a thin ring, and a few sparks.
- `common-ring` 256 x 256, centre: a clean expanding shockwave ring seen flat: a soft white-gold ring (the game scales it up and fades it), bright on the outside edge, fading toward the inside, almost no inner fill.
- `common-spark` 192 x 192, centre: a small impact spark: a crisp white-gold four-point glint with a small round glow, a few tiny sparks around it.

## Output for every section
- A contact sheet `C:\Temp\Game\assets-preview-v22-<letter>.html` showing every picture of your section at full size and at 1/3 size on dark, light and checkerboard backgrounds, with the anchor point marked.
- Scratch only in `C:\Temp\Game\.art-scratch-v22-<letter>\`.
- Look at every picture before you finish; redo any that is muddy, cropped, fringed or too like another one. Finish with the list of files and sizes and an honest note on how good each one is.
