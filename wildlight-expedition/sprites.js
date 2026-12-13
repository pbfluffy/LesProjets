/* Wildlight Expedition – bitmap sprite renderer.
 *
 * Loaded after art.js and before game.js. When assets/meta.json and the images exist it replaces
 *   drawHero(c,id,x,y,o)   drawMon(c,type,x,y,o)   drawBackground(c)   and adds   drawMap(c,st,t)
 * with illustrated versions; anything that is missing falls back to the vector art in art.js (or to
 * game.js's SVG map), so the game always runs.
 *
 * Conventions (see codex-art-brief-v4.md): hero sprites face right, monster sprites face left, and every
 * frame of one character shares one canvas size with the feet at (feetX, feetY) of that canvas.
 */
(function () {
  'use strict';

  const script = document.currentScript;
  const ver = script && script.src.includes('?') ? script.src.slice(script.src.indexOf('?')) : '';
  const url = p => 'assets/' + p + ver;
  window.assetUrl = url;                       // game.js uses the same (versioned) URLs for the stage art on the home cards

  const meta = { loaded: false, data: null };
  const imgs = new Map();            // path -> HTMLImageElement (only when fully decoded)
  const flashes = new WeakMap();     // image -> white-silhouette canvas
  const vec = { hero: window.drawHero, mon: window.drawMon, bg: window.drawBackground };

  /* Logical height (in the 400x260 battle space) of each standing idle figure, feet to head. */
  const HEIGHT = { milo: 90, bren: 98, tavi: 98, iona: 94, rook: 92, elric: 96, maren: 101, tobin: 100, kaia: 92, brushfang: 46, beetle: 54, spitter: 66, boar: 130,
    bogtoad: 44, reedwisp: 58, mossturtle: 46, bogking: 130, frostwolf: 48, icegolem: 78, frostgiant: 150, emberimp: 54, magmacrab: 38, stormdrake: 96,
    hornet: 40, barkbear: 62, mireadder: 36, mistheg: 60, rimesprite: 50, snowyeti: 82, cinderbat: 44, sentinel: 80,
    gscrapper: 48, garcher: 52, gshaman: 56, gking: 120, ogrunt: 106, oberserker: 108, obrute: 134, owarlord: 156,
    sandjackal: 44, dunescorpion: 70, dustwraith: 82, sandtyrant: 150, hydra: 660,
    brinecrab: 56, gullraider: 64, siren: 90, tidalkraken: 145,
    bonewalker: 98, wailingghost: 100, graveknight: 124, hollowlich: 150,
    geodebeetle: 84, glowbat: 66, crystalgolem: 130, prismcolossus: 152,
    cogdrone: 72, steamarcher: 104, boltcrusher: 130, ironwarden: 152,
    ashwhelp: 70, drakeguard: 118, emberseer: 104, elderwyrm: 140,
    voidwisp: 96, riftstalker: 82, starwarden: 128, hollowstar: 150,
    glowmoth: 92, thornstag: 100, galeharpy: 108, cloudgolem: 124, hivedrone: 86, amberbeetle: 120 };

  // Every weapon has its own picture of the hero (idle + attack). The first five are PNG, the newer ones WebP.
  const HERO_FILES = {
    bren: ['sword', 'twin', 'great', 'falchion', 'saber', 'rapier', 'buckler', 'muramasa', 'excalibur'],
    tavi: ['bow', 'shortbow', 'longbow', 'crossbow', 'recurve', 'repeater', 'stormbow', 'gandiva', 'failnaught'],
    iona: ['staff', 'heartwood', 'stormstaff', 'frostwand', 'moonstaff', 'bloomstaff', 'emberstaff', 'asclepius', 'caduceus'],
    milo: ['pitchfork', 'woodaxe', 'shovel', 'hoe', 'scythe', 'mallet', 'mjolnir', 'goldensickle'],
    rook: ['dagger', 'twindaggers', 'maingauche', 'stiletto', 'kukri', 'triple', 'assassin', 'kris', 'misericorde'],
    elric: ['tome', 'grimoire', 'spark', 'frosttome', 'missile', 'tempest', 'solar', 'voynich', 'thoth'],
    maren: ['spear', 'halberd', 'banner', 'pike', 'trident', 'glaive', 'lance', 'gungnir', 'gaebolg'],
    tobin: ['wraps', 'gauntlets', 'knuckles', 'beads', 'claws', 'thunder', 'sunfist', 'vajra', 'cestus'],
    kaia: ['kartar', 'hookkartar', 'splitkartar', 'serratedkartar', 'venomkartar', 'moonkartar', 'shadowkartar', 'kalifangs', 'tigerclaw'],
  };
  const PHASE = { bren: 0, tavi: 1.3, iona: 2.6, milo: 3.9, rook: 5.2, elric: 6.5, maren: 7.8, tobin: 9.1, kaia: 10.4 };
  const HERO_PNG = [];                 // every hero picture is a WebP now (the first three heroes used PNG before the simple-outfit redraw)
  /* Armor is drawn over the hero as a transparent layer with the same canvas as the hero pictures (idle and attack, one per tier). 'garb' is the base outfit: no layer. */
  const ARMOR_TIERS = ['leatherarmor', 'chainmail', 'platearmor'];
  const lookOf = a => { const A = typeof ARMORS !== 'undefined' ? ARMORS[a] : null; return A && A.look ? A : null; };          // raid armor wears an older tier's layers, tinted (game.js ARMORS.look / .tint)
  const armorPath = (id, a, p, w) => `armor/${id}-${a}${w ? '-' + w : ''}-${p}.webp`;            // with w: the layer made for that weapon's picture
  /* The generic layers (no weapon in the name) fit the hero's FIRST weapon. The other weapons' attack pictures stand differently, so each has its own layers (v15 art);
     until a weapon's own layer exists the armor is left out during that attack instead of floating in the wrong place. */
  const ARMOR_FIT = { bren: ['twin', 'great', 'falchion', 'saber', 'rapier', 'buckler', 'muramasa'], tavi: ['shortbow', 'longbow', 'crossbow', 'recurve', 'repeater', 'stormbow'], iona: ['heartwood', 'stormstaff', 'frostwand', 'moonstaff', 'bloomstaff', 'emberstaff'],
    milo: ['woodaxe', 'shovel', 'hoe', 'scythe', 'mallet'], rook: ['twindaggers', 'maingauche', 'stiletto', 'kukri', 'triple', 'assassin'], elric: ['grimoire', 'spark', 'frosttome', 'missile', 'tempest', 'solar'],
    maren: ['halberd', 'banner', 'pike', 'trident', 'glaive', 'lance'], tobin: ['gauntlets', 'knuckles', 'beads', 'claws', 'thunder', 'sunfist', 'vajra'] };
  /* Standing pictures that need their own layers (the generic idle layers do not fit), and layers still to be made (the armor is left out of that picture until they exist; no file is requested).
     ARMOR_GAPS lists layers that do not exist yet (none now): add "hero:armor:weapon:pose" there when a weapon is added before its layers are made. */
  const ARMOR_IDLE_FIT = { bren: ['rapier', 'saber', 'great', 'twin', 'falchion', 'buckler', 'muramasa'], tavi: ['repeater', 'crossbow'], milo: ['mallet'], rook: ['triple'], elric: ['tempest', 'solar', 'grimoire'], tobin: ['beads', 'claws', 'thunder', 'sunfist', 'gauntlets', 'vajra'] };       // saber, great, twin, falchion, buckler, crossbow, grimoire and gauntlets were missing: their standing pictures were drawn with the first weapon's generic layer (a floating bracer, armor off the arm); their own layers existed
  /* Weapons whose pictures show the hero's body exactly like the first weapon's (only the weapon is different): they use the generic attack layers too (Kaia's six other Kartars). */
  /* the armor layers of a weapon whose picture shows the body like the hero's first weapon are the first weapon's layers (also the right / left hand ones) */
  const armW = (id, w) => ((BODY_SAME[id] || []).includes(w) && (HERO_FILES[id] || [])[0]) || LEGEND_BODY[w] || w;
  const BODY_SAME = { kaia: ['hookkartar', 'splitkartar', 'serratedkartar', 'venomkartar', 'moonkartar', 'shadowkartar', 'kalifangs', 'tigerclaw'], iona: ['asclepius', 'caduceus'], rook: ['kris', 'misericorde'], maren: ['gungnir'], bren: ['excalibur'], tavi: ['failnaught'], elric: ['thoth'] };
  /* The legendary weapons (Raid shop) are drawn on the body of an older weapon of the hero and use that weapon's armor layers (those whose base is the hero's first weapon are in BODY_SAME). */
  const LEGEND_BODY = { gandiva: 'longbow', mjolnir: 'mallet', voynich: 'grimoire', goldensickle: 'scythe', gaebolg: 'trident', cestus: 'knuckles' };
  const ARMOR_GAPS = new Set([]);
  const armorFitPaths = () => {
    const out = [];
    for (const [id, ws] of Object.entries(ARMOR_FIT)) for (const w of ws) for (const a of ARMOR_TIERS) if (!ARMOR_GAPS.has(id + ':' + a + ':' + w + ':attack')) out.push(armorPath(id, a, 'attack', w));
    for (const [id, ws] of Object.entries(ARMOR_IDLE_FIT)) for (const w of ws) for (const a of ARMOR_TIERS) if (!ARMOR_GAPS.has(id + ':' + a + ':' + w + ':idle')) out.push(armorPath(id, a, 'idle', w));
    return out;
  };
  const heroPath = (id, w, p) => `heroes/${id}-${w}-${p}.${HERO_PNG.includes(w) ? 'png' : 'webp'}`;

  /* A hero picture that fails to load (a flaky phone connection) is tried again twice; before this one failure left that hero drawn with the old vector art until the next reload. */
  function loadTry(path, tries) {
    return new Promise(resolve => {
      const im = new Image();
      im.onload = () => { imgs.set(path, im); resolve(true); };
      im.onerror = () => { if (tries > 0) setTimeout(() => loadTry(path, tries - 1).then(resolve), 700 * (3 - tries)); else resolve(false); };
      const u = url(path); im.src = tries < 2 ? u + (u.includes('?') ? '&' : '?') + 'r=' + tries : u;
    });
  }
  const load = path => loadTry(path, path.startsWith('heroes/') ? 2 : 0);          // (used as paths.map(load): it takes the path only)
  window.spriteHas = path => imgs.has(path);
  /* Skill effect pictures (assets/fx/<name>.webp, skills.js): the picture when it is loaded, null while it is not (asking for it starts the loading, once), so a skill falls back to its old vector effect. */
  const fxAsked = new Set();
  window.fxImage = name => { const p = 'fx/' + name + '.webp'; if (imgs.has(p)) return imgs.get(p); if (!fxAsked.has(p)) { fxAsked.add(p); load(p); } return null; };
  window.spriteCount = () => imgs.size;                                        // for tests: how many pictures are loaded
  window.spriteBoot = () => ({ done: boot$.done, total: boot$.total, shown: boot$.shown, finished: boot$.finished });                                  // for tests: is this picture loaded?
  /* Everything needed to draw one hero holding a weapon in an armor: the weapon's idle and attack pictures (and the right / left hand ones), the hero's first weapon as the fallback,
     and the armor layers for them. Heroes are loaded when they are needed (hired, equipped, in a fight), not all at the start. */
  const gapped = (id, a, w, pose) => ARMOR_GAPS.has(id + ':' + a + ':' + w + ':' + pose);
  function heroArtPaths(id, weapon, armor) {
    { const lk = lookOf(armor); if (lk) armor = lk.look; }
    const files = HERO_FILES[id] || [], out = [], ws = new Set(files.slice(0, 1));
    if (weapon && files.includes(weapon)) ws.add(weapon);
    for (const w of ws) {
      out.push(heroPath(id, w, 'idle'), heroPath(id, w, 'attack'));
      const hands = HAND_PICS.some(([h, x]) => h === id && x === w);
      if (hands) { out.push(heroPath(id, w, 'attackR'), heroPath(id, w, 'attackL')); for (const x of HAND_EXTRA[id + ':' + w] || []) out.push(heroPath(id, w, 'attack' + x)); }
      for (const x of SEQ[id + ':' + w] || []) out.push(heroPath(id, w, 'attack' + x));
      for (const sp of SWING_PIC[id + ':' + w] || '') { out.push(heroPath(id, w, 'attack' + sp)); if (ARMOR_TIERS.includes(armor)) out.push(armorPath(id, armor, 'attack' + sp, armW(id, w))); }          // the weapon's extra swing picture
      if (ARMOR_TIERS.includes(armor)) {
        if (w === files[0]) out.push(armorPath(id, armor, 'idle'), armorPath(id, armor, 'attack'));
        else out.push(armorPath(id, armor, 'idle'));                                       // the generic standing layer
        const aw = armW(id, w);                                                              // the weapon whose layers this picture uses (itself, or the older weapon a legendary is drawn on)
        if ((ARMOR_FIT[id] || []).includes(aw) && !gapped(id, armor, aw, 'attack')) out.push(armorPath(id, armor, 'attack', aw));
        if ((ARMOR_IDLE_FIT[id] || []).includes(aw) && !gapped(id, armor, aw, 'idle')) out.push(armorPath(id, armor, 'idle', aw));
        if (hands && armW(id, w) === w) { out.push(armorPath(id, armor, 'attackR', w), armorPath(id, armor, 'attackL', w)); for (const x of HAND_EXTRA[id + ':' + w] || []) out.push(armorPath(id, armor, 'attack' + x, w)); }          // (a weapon with the first weapon's body uses the first weapon's layers, which are loaded with it)
        for (const x of SEQ[id + ':' + w] || []) out.push(armorPath(id, armor, 'attack' + x, w));
      }
    }
    return out;
  }
  /* Load (once) what a hero needs for a weapon and armor; the portraits repaint when something new arrived. */
  window.ensureHeroArt = (id, weapon, armor) => {
    const need = [...new Set(heroArtPaths(id, weapon, armor))].filter(p => !imgs.has(p));
    if (!need.length) return Promise.resolve(false);
    return Promise.all(need.map(load)).then(() => { if (typeof paintPortraits === 'function') paintPortraits(); return true; });
  };
  const wanted = new Set();                                                    // a hero picture or layer missing when it is drawn: ask for it once
  const needHero = (id, weapon, armor) => { const k = id + '|' + weapon + '|' + armor; if (!wanted.has(k)) { wanted.add(k); window.ensureHeroArt(id, weapon, armor); } };
  const healed = new Map();                                                    // path -> when it was last retried: a hero picture or layer still missing when it is drawn is loaded again (at most every 8 s), then the portraits repaint
  const heal = path => { const now = Date.now(); if (imgs.has(path) || now - (healed.get(path) || 0) < 8000) return; healed.set(path, now); loadTry(path, 2).then(ok => { if (ok && typeof paintPortraits === 'function') paintPortraits(); }); };
  const get = path => imgs.get(path) || null;

  /* ------------------------------ helpers ----------------------------- */
  function shadow(c, x, y, w, h, a) {
    c.save();
    c.translate(x, y);
    c.scale(1, h / w);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, w);
    g.addColorStop(0, `rgba(10,8,12,${a || 0.42})`);
    g.addColorStop(1, 'rgba(10,8,12,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, w, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function flashOf(im) {
    let f = flashes.get(im);
    if (!f) {
      f = document.createElement('canvas');
      f.width = im.naturalWidth; f.height = im.naturalHeight;
      const g = f.getContext('2d');
      g.drawImage(im, 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fillRect(0, 0, f.width, f.height);
      flashes.set(im, f);
    }
    return f;
  }

  const tints = new Map();
  function tintOf(im, color) {                                       // the layer multiplied by a colour (same outline, new material colour), cached
    let per = tints.get(color); if (!per) { per = new Map(); tints.set(color, per); }
    let t = per.get(im);
    if (!t) {
      t = document.createElement('canvas'); t.width = im.naturalWidth; t.height = im.naturalHeight;
      const g = t.getContext('2d');
      g.drawImage(im, 0, 0);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = color; g.fillRect(0, 0, t.width, t.height);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(im, 0, 0);                 // keep the layer's own shape
      per.set(im, t);
    }
    return t;
  }

  /* Draw `im` so its ground contact point (feetX/feetY fractions) lands on (x,y); returns scale. */
  function stand(c, im, m, targetH, x, y, flash) {
    // targetH is the standing figure's height; the whole frame is figureH-times taller than that.
    const s = (targetH / m.figureH) / im.naturalHeight;
    const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    c.drawImage(flash ? flashOf(im) : im, x - m.feetX * dw, y - m.feetY * dh, dw, dh);
    return s;
  }

  /* ------------------------------- heroes ------------------------------ */
  /* How each weapon moves. p = how far the attack is (0 to 1, about a quarter of a second); every weapon returns a small offset, tilt and squash of the figure
     (dx forward, dy up, rot tilt forward, sx / sy squash) and 'ghost' = how strongly a motion trail is drawn behind a very fast attack. */
  const pulse = (p, a, b) => (p <= a || p >= b ? 0 : Math.sin((p - a) / (b - a) * Math.PI));
  const HEAVY = { great: 1, halberd: 1, woodaxe: 0.9, falchion: 0.6, club: 0.7 };
  const THRUST = { spear: 13, pitchfork: 9 };
  const LUNGE = { rapier: 30 };                                // a fencer's lunge: drive forward in the lunge picture, hold it, then recover to the stance (how far, in picture units)
  const QUICK = { saber: 3 };
  /* Short weapons (dash: true in WEAPONS) are used up close: the hero steps in twice (how far, in picture units), strikes on the second step, then slides back. */
  const DASH = { dagger: 56, twindaggers: 64, twin: 60, wraps: 50 };
  /* Twin weapons strike with the right hand first, then the left: pictures <hero>-<weapon>-attackR / attackL (the plain attack picture is the fallback). */
  const HANDS = { tigerclaw: 1, kalifangs: 1, twin: 1, twindaggers: 1, wraps: 1, kartar: 1, hookkartar: 1, splitkartar: 1, serratedkartar: 1, venomkartar: 1, moonkartar: 1, shadowkartar: 1 };
  const HAND_PICS = [['bren', 'twin'], ['rook', 'twindaggers'], ['tobin', 'wraps'], ['kaia', 'kartar'], ['kaia', 'hookkartar'], ['kaia', 'splitkartar'], ['kaia', 'serratedkartar'], ['kaia', 'venomkartar'], ['kaia', 'moonkartar'], ['kaia', 'shadowkartar'], ['kaia', 'kalifangs'], ['kaia', 'tigerclaw']];                       // [hero, weapon] pairs that have right-hand / left-hand attack pictures (heroes/<hero>-<weapon>-attackR|attackL.webp) and armor layers (armor/<hero>-<armor>-<weapon>-attackR|attackL.webp)
  /* In-between pictures of a twin attack (heroes/<hero>-<weapon>-attack<X>.webp and armor/<hero>-<armor>-<weapon>-attack<X>.webp): W = wind-up, MR = middle of the right slash, ML = middle of the left slash. A weapon listed here plays the whole swing W, MR, R, ML, L; without them (or until they are loaded) only R and L. */
  const HAND_EXTRA = { 'bren:twin': ['W', 'MR', 'ML'], 'rook:twindaggers': ['W', 'MR', 'ML'], 'tobin:wraps': ['W', 'MR', 'ML'], 'kaia:kartar': ['W', 'MR', 'ML'], 'kaia:hookkartar': ['W', 'MR', 'ML'], 'kaia:splitkartar': ['W', 'MR', 'ML'], 'kaia:serratedkartar': ['W', 'MR', 'ML'], 'kaia:venomkartar': ['W', 'MR', 'ML'], 'kaia:moonkartar': ['W', 'MR', 'ML'], 'kaia:shadowkartar': ['W', 'MR', 'ML'], 'kaia:kalifangs': ['W', 'MR', 'ML'], 'kaia:tigerclaw': ['W', 'MR', 'ML'] };
  /* A heavy weapon with its own swing pictures (heroes/<hero>-<weapon>-attack<X>.webp, armor/<hero>-<armor>-<weapon>-attack<X>.webp): W = wind-up (blade up and back), U = the sword straight up overhead, M = middle of the swing (blade up and forward), D = the sword coming down, I = impact; the plain attack picture is the follow-through. The swing lasts 1/GREAT_RATE seconds (game.js): W 0-0.18, U 0.18-0.24, M 0.24-0.31, D 0.31-0.37, I 0.37-0.52 (the hit lands at 0.40), attack 0.52-0.72, then standing. SEQ_SCALE: a picture that was drawn smaller than its neighbours is drawn bigger by that factor (around the feet). Drawn only when all of them (and the armor layers) are loaded. */
  const SEQ = { 'bren:great': ['W', 'U', 'M', 'D', 'I'] };
  const SEQ_SCALE = { 'bren:great': { U: 1.13 } };
  const seqFrame = ph => (ph < 0.18 ? 'W' : ph < 0.24 ? 'U' : ph < 0.31 ? 'M' : ph < 0.37 ? 'D' : ph < 0.52 ? 'I' : '');
  /* One extra swing picture for a melee weapon that winds up (meleeTiming in game.js): heroes/<hero>-<weapon>-attackW|attackI.webp and armor/<hero>-<armor>-<weapon>-attackW|attackI.webp.
     W = the wind-up, shown from the start of the swing until the hit (instead of the standing picture); I = the impact, shown from the hit on, after the raised attack picture (which shows for 0.11 s before the hit). Until the picture and the armor layer are both loaded the weapon uses the old lean. The dash weapons in the list (knuckles, claws) show W on the second step, before the strike (0.38 to 0.6 of the swing left). */
  const SWING_PIC = { 'bren:sword': 'W', 'bren:falchion': 'I', 'bren:saber': 'W', 'bren:rapier': 'W', 'bren:buckler': 'W', 'milo:pitchfork': 'W', 'milo:woodaxe': 'I', 'milo:shovel': 'I', 'milo:hoe': 'I', 'milo:scythe': 'I', 'milo:mallet': 'I', 'maren:spear': 'W',
    'maren:halberd': 'I', 'maren:banner': 'W', 'maren:pike': 'W', 'maren:trident': 'W', 'maren:glaive': 'I', 'maren:lance': 'W', 'tobin:gauntlets': 'W', 'tobin:knuckles': 'W', 'tobin:beads': 'W', 'tobin:claws': 'W', 'tobin:thunder': 'W', 'tobin:sunfist': 'W',
    'bren:muramasa': 'W', 'bren:excalibur': 'W', 'milo:mjolnir': 'I', 'milo:goldensickle': 'I', 'maren:gungnir': 'W', 'maren:gaebolg': 'W', 'tobin:cestus': 'W', 'tobin:vajra': 'I',
    'tavi:bow': 'WF', 'tavi:shortbow': 'WF', 'tavi:longbow': 'WF', 'tavi:crossbow': 'WF', 'tavi:recurve': 'WF', 'tavi:repeater': 'WF', 'tavi:stormbow': 'WF', 'tavi:gandiva': 'WF', 'tavi:failnaught': 'WF', 'iona:staff': 'W', 'iona:heartwood': 'W', 'iona:stormstaff': 'W', 'iona:frostwand': 'W', 'iona:moonstaff': 'W', 'iona:bloomstaff': 'W', 'iona:emberstaff': 'W', 'iona:asclepius': 'W', 'iona:caduceus': 'W', 'elric:tome': 'W', 'elric:grimoire': 'W', 'elric:spark': 'W', 'elric:frosttome': 'W', 'elric:missile': 'W', 'elric:tempest': 'W', 'elric:solar': 'W', 'elric:voynich': 'W', 'elric:thoth': 'W', };          // the legendaries: drawn on the body of an ordinary weapon (armW), so they use that weapon's new layers (Vajra has its own). Tavi's bows are WF (half draw, release), staffs and tomes W (gathering the spell)
  const swingPicOk = (id, w, armor) => { const k = SWING_PIC[id + ':' + w] || ''; return k && [...k].every(x => get(heroPath(id, w, 'attack' + x)) && (!ARMOR_TIERS.includes(armor) || get(armorPath(id, armor, 'attack' + x, armW(id, w))))) ? k : ''; };          // all of the weapon's extra pictures (and layers) are loaded
  const swingPicPaths = () => Object.entries(SWING_PIC).flatMap(([k, xs]) => { const [id, w] = k.split(':'); return [...xs].flatMap(x => [heroPath(id, w, 'attack' + x), ...ARMOR_TIERS.map(a => armorPath(id, a, 'attack' + x, armW(id, w)))]); });
  const seqPaths = () => Object.entries(SEQ).flatMap(([k, xs]) => { const [id, w] = k.split(':'); return xs.flatMap(x => [heroPath(id, w, 'attack' + x), ...ARMOR_TIERS.map(a => armorPath(id, a, 'attack' + x, w))]); });
  const handPaths = () => HAND_PICS.flatMap(([id, w]) => ['attackR', 'attackL', ...(HAND_EXTRA[id + ':' + w] || []).map(x => 'attack' + x)].flatMap(p => [heroPath(id, w, p), ...ARMOR_TIERS.map(a => armorPath(id, a, p, armW(id, w)))]));
  const ease = x => x * x * (3 - 2 * x);
  const seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
  /* a newer weapon moves like the older one it is modelled on (WEAPONS[w].like) */
  const likeW = w => (typeof WEAPONS !== 'undefined' && WEAPONS[w] && WEAPONS[w].like) || w;
  /* Melee weapons that wind up (meleeTiming in game.js): the standing picture leans back until the hit, the figure snaps forward as the attack picture appears, the follow-up hits of a multi-hit weapon each kick it forward a little,
     then it settles and recovers. p is the swing (0 to 1), the seconds come from the weapon's own timing. back / fwd = how far (picture units), rb / rf = lean back / forward, sq = squash on the hit, lift = how far a heavy weapon is raised, ghost = trail. */
  const MPAR = { blade: { back: 7, fwd: 9, rb: 0.1, rf: 0.06, sq: 0.05, lift: 0, ghost: 0 }, thrust: { back: 8, fwd: 15, rb: 0.06, rf: 0.04, sq: 0.04, lift: 0, ghost: 0.2 },
    punch: { back: 7, fwd: 11, rb: 0.08, rf: 0.05, sq: 0.07, lift: 0, ghost: 0.16 }, heavy: { back: 9, fwd: 13, rb: 0.15, rf: 0.13, sq: 0.09, lift: 3.5, ghost: 0 } };
  function meleeMotion(mt, p, soft) {
    const P0 = MPAR[mt.cls], k = soft ? 0.45 : 1, P = soft ? Object.assign({}, P0, { back: P0.back * k, rb: P0.rb * k, lift: P0.lift * k }) : P0, t = p * mt.T,          // soft: the weapon has its own swing picture, so the body leans back less
 H = mt.H, m = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, ghost: 0 };
    const wind = ease(seg(t, 0, H)), snap = ease(seg(t, H - 0.035, H + 0.04)), out = 1 - ease(seg(t, mt.last + 0.2, mt.T)), hitp = pulse(t, H - 0.03, H + 0.14);
    let kick = 0; for (let i = 1; i < mt.n; i++) kick += pulse(t, H + i * 0.12 - 0.04, H + i * 0.12 + 0.06);          // each follow-up hit pushes forward again
    m.dx = out * (-P.back * wind * (1 - snap) + P.fwd * snap * (1 - 0.3 * ease(seg(t, H + 0.12, mt.last + 0.2))) + 3.5 * kick);
    m.rot = out * (-P.rb * wind * (1 - snap) + P.rf * snap);
    m.dy = out * (P.lift * wind * (1 - snap) + 0.8 * snap);
    m.sx = 1 + P.sq * hitp; m.sy = 1 - P.sq * 0.8 * hitp - 0.04 * wind * (1 - snap) * out;
    m.ghost = P.ghost * pulse(t, H - 0.02, H + 0.09);
    return m;
  }
  function motion(w0, p, dist, soft) {
    const mt = typeof meleeTiming === 'function' ? meleeTiming(w0) : null;
    if (mt) return meleeMotion(mt, p, soft);
    const w = likeW(w0), m = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, ghost: 0 }, W = (typeof WEAPONS !== 'undefined' && WEAPONS[w0]) || {}, fam = W.fam;
    if (DASH[w]) {                                            // step, step, strike, back
      const s1 = ease(seg(p, 0, 0.34)), s2 = ease(seg(p, 0.38, 0.64)), back = ease(seg(p, 0.88, 1));         // step (0 - 0.34), a beat, step again (0.38 - 0.64) and strike (the first hit at 0.64, the second at about 0.82), back
      m.dx = (dist || DASH[w]) * ((s1 * 0.5 + s2 * 0.5) * (1 - back));
      const hop1 = Math.sin(Math.PI * seg(p, 0, 0.34)), hop2 = Math.sin(Math.PI * seg(p, 0.38, 0.64));
      m.dy = 4.5 * (hop1 + hop2);                                                                            // a clear little hop with each step
      m.rot = 0.07 * ease(seg(p, 0.5, 0.64)) * (1 - back); m.ghost = 0.26 * (hop1 + hop2);
    } else if (w === 'great') {                               // an overhead swing: lean back (W), step in and whip over (M), slam (I), hold, recover
      const back = ease(seg(p, 0, 0.16)) * (1 - ease(seg(p, 0.16, 0.3))), step = ease(seg(p, 0.16, 0.38)), slam = ease(seg(p, 0.3, 0.42)) * (1 - ease(seg(p, 0.52, 0.8)));
      m.dx = -13 * back + 14 * step * (1 - ease(seg(p, 0.52, 0.8))) + 20 * slam; m.rot = -0.15 * back + 0.17 * slam; m.dy = 5 * back + 3 * slam; m.sy = 1 - 0.11 * slam; m.sx = 1 + 0.09 * slam; m.ghost = 0;                                          // no motion trail: the swing pictures have their own painted trail, and a ghost copy of the whole figure only looked like a double image
    } else if (HEAVY[w]) {                                    // wind up and slam
      const k = HEAVY[w], back = pulse(p, 0, 0.42), slam = pulse(p, 0.3, 0.85);
      m.dx = -5 * k * back + 11 * k * slam; m.rot = -0.1 * k * back + 0.13 * k * slam; m.dy = 2 * back * k; m.sy = 1 - 0.07 * slam * k; m.sx = 1 + 0.06 * slam * k;
    } else if (LUNGE[w]) {                                    // the lunge: a quick drive forward (0 - 0.18), hold the extended pose (to 0.5), then recover
      const drive = ease(seg(p, 0, 0.18)), rec = ease(seg(p, 0.5, 1));
      m.dx = LUNGE[w] * drive * (1 - rec); m.rot = 0.03 * drive * (1 - rec); m.ghost = 0.2 * Math.sin(Math.PI * seg(p, 0, 0.3));
    } else if (THRUST[w]) {                                   // pull back, then a long jab
      const back = pulse(p, 0, 0.3), jab = pulse(p, 0.2, 0.7);
      m.dx = -3.5 * back + THRUST[w] * jab; m.rot = 0.04 * jab; m.sx = 1 + 0.03 * jab;
    } else if (QUICK[w]) {                                    // fast darting cuts, one hop per hit
      const n = QUICK[w], hop = Math.abs(Math.sin(p * n * Math.PI));
      m.dx = 5.5 * hop; m.dy = 2.2 * hop; m.rot = 0.05 * hop; m.ghost = 0.22 * hop;
    } else if (w === 'gauntlets') {                           // a heavy straight punch
      const back = pulse(p, 0, 0.3), hit = pulse(p, 0.25, 0.75);
      m.dx = -3 * back + 10 * hit; m.sx = 1 + 0.06 * hit; m.sy = 1 - 0.05 * hit; m.rot = 0.05 * hit;
    } else if (w === 'buckler') {                             // a shield bash
      const hit = pulse(p, 0.1, 0.7); m.dx = 6 * hit; m.sx = 1 + 0.05 * hit; m.rot = 0.03 * hit;
    } else if (fam === 'sword') {                             // a clean forward cut
      const f = pulse(p, 0, 0.75); m.dx = 8 * f; m.rot = 0.06 * f; m.dy = 0.8 * f;
    } else if (fam === 'staff' || fam === 'tome') {           // casters rise a little and lean back as they gather the spell
      const up = pulse(p, 0, 1); m.dy = 3 * up; m.rot = -0.05 * up; m.sy = 1 + 0.02 * up;
    }
    return m;
  }
  /* each hero idles in their own way: breathing speed and size, a weight shift or a hover */
  const IDLE = {
    milo: { sp: 3.2, a: 0.018, sway: 0.7, bob: 0 },       // nervous, shifts his weight
    bren: { sp: 2.2, a: 0.012, sway: 0, bob: 0 },         // steady
    tavi: { sp: 2.8, a: 0.014, sway: 0.5, bob: 0 },
    iona: { sp: 2.4, a: 0.014, sway: 0.4, bob: 0.4 },
    rook: { sp: 3.6, a: 0.016, sway: 0.9, bob: 0 },       // restless, ready to spring
    elric: { sp: 2.0, a: 0.01, sway: 0, bob: 1.4 },       // hovers a little
    maren: { sp: 2.0, a: 0.011, sway: 0, bob: 0 },        // planted
    tobin: { sp: 1.6, a: 0.02, sway: 0, bob: 0 },         // slow, deep breaths
    kaia: { sp: 3.2, a: 0.015, sway: 0.7, bob: 0 },       // light on her feet, ready to spring
  };
  function drawHeroSprite(c, id, x, y, o) {
    const lk = lookOf(o.armor); if (lk) o = Object.assign({}, o, { armor: lk.look });
    const m = meta.data && meta.data[id];
    if (!m) return false;
    const sw = o.swing || 0, ph = 1 - sw, extra = HAND_EXTRA[id + ':' + o.weapon];
    const fullHands = !!extra && extra.every(x => get(heroPath(id, o.weapon, 'attack' + x)) && (!ARMOR_TIERS.includes(o.armor) || get(armorPath(id, o.armor, 'attack' + x, armW(id, o.weapon)))));       // the in-between pictures (and their armor layers) are loaded: draw the whole swing
    const seq = SEQ[id + ':' + o.weapon];
    const fullSeq = !!seq && seq.every(x => get(heroPath(id, o.weapon, 'attack' + x)) && (!ARMOR_TIERS.includes(o.armor) || get(armorPath(id, o.armor, 'attack' + x, o.weapon))));       // the swing pictures (and their armor layers) are loaded
    const MT = id !== 'tavi' && typeof meleeTiming === 'function' ? meleeTiming(o.weapon) : null, tt = MT ? ph * MT.T : 0;          // a melee weapon that winds up: the standing picture until the hit, the attack picture while it lands
    const dashPic = !MT && id !== 'tavi' && !HANDS[o.weapon] && !!DASH[likeW(o.weapon)];          // a dash weapon (knuckles, claws): its wind-up picture is the second step, before the strike
    const rangedPic = !MT && !dashPic && typeof WEAPONS !== 'undefined' && !!(WEAPONS[o.weapon] && WEAPONS[o.weapon].ranged), lean = o.lean || 0;          // a bow, staff or tome: bows W (half draw, lean 0 to 0.5), the full draw (the attack picture, lean over 0.5), F (the release, after the shot); staffs and tomes W (gathering the spell, before the cast)
    const SP = (MT || dashPic || rangedPic) && !o.dead ? swingPicOk(id, o.weapon, o.armor) : '', swingHand = rangedPic ? (SP === 'WF' ? (lean > 0.03 && lean <= 0.5 ? 'W' : lean > 0.5 ? '' : sw > 0.5 ? 'F' : '') : SP === 'W' ? (lean > 0.02 && sw <= 0.3 ? 'W' : '') : '') : dashPic ? (SP === 'W' && sw > 0.38 && sw < 0.6 ? 'W' : '') : SP === 'W' ? (sw > 0 && tt < MT.H - 0.03 ? 'W' : '') : SP === 'I' ? (sw > 0 && tt >= MT.H - 0.01 && tt <= MT.last + 0.26 ? 'I' : '') : '';          // the weapon's own swing picture: W until the hit, I from the hit on (after the raised attack picture)
    const attacking = id === 'tavi' ? (SP ? (!!swingHand || lean > 0.5) : ((o.lean || 0) > 0.2 || sw > 0.7)) : MT ? (sw > 0 && (swingHand === 'W' || (tt >= MT.H - (SP === 'I' ? 0.12 : 0.03) && tt <= MT.last + 0.26))) : fullSeq ? (sw > 0.28 && sw <= 1) : HANDS[o.weapon] ? (fullHands ? (sw > 0.02 && sw < 0.6) : (sw > 0.03 && sw < 0.5)) : DASH[likeW(o.weapon)] ? (sw > 0.1 && sw < 0.6) : sw > 0.3;       // a short weapon walks the first step in the standing picture and strikes (attack picture) on the second step
    const files = HERO_FILES[id] || [], hand = swingHand ? swingHand : attacking && fullSeq ? seqFrame(ph) : attacking && HANDS[o.weapon] ? (fullHands ? (ph < 0.54 ? 'W' : ph < 0.64 ? 'MR' : ph < 0.76 ? 'R' : ph < 0.82 ? 'ML' : 'L') : (ph < 0.73 ? 'R' : 'L')) : '', kind = attacking ? 'attack' : 'idle';       // twin weapons: right hand (the first hit lands at 0.64 of the swing), then left (the second at about 0.82); each picture is on screen for about 0.15 s
    const pick = w => files.includes(w) && ((hand && get(heroPath(id, w, 'attack' + hand))) || get(heroPath(id, w, kind)) || get(heroPath(id, w, 'idle')));
    const near = (typeof WEAPONS !== 'undefined' && WEAPONS[o.weapon] && WEAPONS[o.weapon].pose) || o.weapon;     // the nearest older picture, if a new one is missing
    const pw = [o.weapon, near, files[0]].find(w => pick(w));                                                 // the weapon whose picture is drawn
    const im = pw ? pick(pw) : null;
    if (!im) { needHero(id, o.weapon, o.armor); for (const w of [o.weapon, files[0]]) if (w && files.includes(w)) { heal(heroPath(id, w, kind)); heal(heroPath(id, w, 'idle')); } return false; }
    if (pw !== o.weapon && files.includes(o.weapon)) needHero(id, o.weapon, o.armor);        // drawn with the fallback picture while the weapon's own one is on its way
    const t = o.t || 0, phase = PHASE[id] || 0;
    const fs = (hand && (SEQ_SCALE[id + ':' + o.weapon] || {})[hand]) || 1;                 // a swing picture drawn smaller than its neighbours is scaled up (SEQ_SCALE)

    shadow(c, x, y + 1, 26, 6.5);
    c.save();
    c.translate(x, y);
    let mv = null;
    if (o.dead) { c.globalAlpha = 0.45; c.rotate(-0.9); c.translate(-10, 6); }
    else {
      const I = IDLE[id] || IDLE.bren, breathe = 1 + I.a * Math.sin(t * I.sp + phase);
      c.translate(I.sway * Math.sin(t * 1.3 + phase), -I.bob * (0.5 + 0.5 * Math.sin(t * 1.7 + phase)));
      c.scale(1 / breathe, breathe);                                   // grows up from the feet
      if (o.brace) c.scale(1.05, 0.93);
      if (id === 'tavi') { if ((o.lean || 0) > 0) c.translate(-(o.lean) * 2.5, 0); c.rotate(-(o.lean || 0) * 0.03); }     // lean back while drawing the bow
      else if ((o.swing || 0) > 0) {
        mv = motion(o.weapon, 1 - Math.min(1, o.swing), o.dash, !!SP);
        c.translate(mv.dx, -mv.dy); c.rotate(mv.rot); c.scale(mv.sx, mv.sy);
      }
      if (o.hit > 0) c.translate(-Math.min(1, o.hit / 0.25) * 4 + (Math.random() - 0.5) * 2.2, 0);     // knocked back a little
    }
    let layer = null;
    if (ARMOR_TIERS.includes(o.armor)) {
      const poseKey = hand && get(heroPath(id, pw, 'attack' + hand)) ? 'attack' + hand : kind;     // the right-hand / left-hand picture has its own layers
      layer = get(armorPath(id, o.armor, poseKey, armW(id, pw)));                                            // made for this weapon's picture
      const ownIdle = kind === 'idle' && (ARMOR_IDLE_FIT[id] || []).includes(armW(id, pw));                 // this standing picture has its own layers: the generic one does not fit its arms (it showed a bare arm and bracers hanging down), so wait for the right one
      if (!layer && poseKey === kind && ((kind === 'idle' && !ownIdle) || pw === files[0] || (BODY_SAME[id] || []).includes(pw))) layer = get(armorPath(id, o.armor, kind)) || get(armorPath(id, o.armor, 'idle'));       // the generic layer (first weapon; standing pictures)
    }
    if (!layer && ARMOR_TIERS.includes(o.armor)) { needHero(id, o.weapon, o.armor); for (const p of heroArtPaths(id, o.weapon, o.armor)) if (p.startsWith('armor/')) heal(p); }              // the armor layer may not have arrived yet (or its load failed: try again)
    const putLayer = flash => {                                       // the armor, placed exactly like the hero picture
      if (!layer) return;
      const sc = (HEIGHT[id] * fs / m.figureH) / im.naturalHeight, dw = im.naturalWidth * sc, dh = im.naturalHeight * sc;
      c.drawImage(flash ? flashOf(layer) : lk ? tintOf(layer, lk.tint) : layer, -m.feetX * dw, -m.feetY * dh, dw, dh);
    };
    if (mv && mv.ghost > 0.02) {                                      // a motion trail behind very fast attacks (with the armor, like the hero)
      c.save(); c.globalAlpha = mv.ghost; c.translate(-9, 0); stand(c, im, m, HEIGHT[id] * fs, 0, 0, false); putLayer(false); c.restore();
    }
    stand(c, im, m, HEIGHT[id] * fs, 0, 0, o.hit > 0.12 && !o.dead);
    putLayer(o.hit > 0.12 && !o.dead);
    c.restore();
    return true;
  }

  function drawHero(c, id, x, y, o) {
    if (!drawHeroSprite(c, id, x, y, o) && vec.hero) vec.hero(c, id, x, y, o);
  }

  /* ------------------------------ monsters ----------------------------- */
  function drawMonSprite(c, type, x, y, o) {
    const m = meta.data && meta.data[type];
    if (!m) return false;
    const lunge = o.lunge || 0, wind = o.dead ? 0 : (o.wind || 0), scrape = o.dead ? 0 : (o.scrape || 0);
    const info = (typeof MON !== 'undefined' && MON[type]) || {}, boss = !!info.boss, ranged = info.tgt === 'back', ext = m.ext || 'png';
    let pose = 'idle';
    if (!o.dead) {
      if (boss) pose = (scrape > 0.05 || lunge > 4) ? 'attack' : 'idle';
      else if (ranged) pose = wind > 0.35 ? 'attack' : 'idle';
      else pose = (wind > 0.3 || lunge > 2) ? 'attack' : 'idle';
    }
    const im = get(`monsters/${type}-${pose}.${ext}`) || get(`monsters/${type}-idle.${ext}`);
    if (!im) return false;
    const fade = o.dead ? Math.max(0, 1 - (o.fade || 0) * 1.5) : 1;
    if (!fade) return true;
    const t = o.t || 0;

    shadow(c, x - lunge, y + 1, boss ? 52 : Math.max(20, HEIGHT[type] * 0.5), boss ? 11 : 6, 0.45 * fade);
    c.save();
    c.translate(x - lunge, y);
    c.globalAlpha *= fade;
    if (o.dead) { c.rotate(0.22); c.scale(1, 0.92); }
    else {
      const bob = Math.sin(t * 4 + x) * (boss ? 0.5 : 0.9);
      c.translate(0, bob);
      if (type === 'spitter' || type === 'reedwisp' || type === 'emberimp' || type === 'mistheg' || type === 'rimesprite') { const s = 1 + 0.16 * wind; c.scale(s, s); }
      if (type === 'brushfang' || type === 'frostwolf' || type === 'mireadder' || type === 'hornet' || type === 'cinderbat') c.scale(1 + wind * 0.05, 1 - wind * 0.08);
      if (boss && scrape > 0) c.translate((Math.random() - 0.5) * 1.4 * scrape, 0);   // trembling before the charge
    }
    stand(c, im, m, HEIGHT[type], 0, 0, o.flash > 0.06 && !o.dead);
    c.restore();
    if (o.flash > 0.06 && !o.dead && typeof drawHit === 'function') {
      drawHit(c, x - lunge - (boss ? 16 : 4), y - (boss ? 43 : 24), 0.15 - o.flash);
    }
    return true;
  }

  function drawMon(c, type, x, y, o) {
    if (!drawMonSprite(c, type, x, y, o) && vec.mon) vec.mon(c, type, x, y, o);
  }

  /* ---------------------------- battle scenery ------------------------- */
  function cover(c, im, w, h, alignY) {
    const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
    const dw = im.naturalWidth * k, dh = im.naturalHeight * k;
    c.drawImage(im, (w - dw) / 2, (h - dh) * (alignY == null ? 0.5 : alignY), dw, dh);
  }

  const motes = Array.from({ length: 14 }, (_, i) => ({ x: (i * 97) % 400, y: 40 + (i * 53) % 150, s: 0.5 + (i % 4) * 0.35, p: i * 1.7 }));

  function drawBackground(c) {
    const battle = typeof B === 'undefined' ? null : B;
    const im = get(`bg/${(battle && battle.spec && battle.spec.bg) || 'path'}.jpg`) || get('bg/path.jpg');
    const cam = battle && battle.cam;
    if (!im) {
      if (!vec.bg) return;
      if (!cam) { vec.bg(c); return; }
      const s = Math.max(cam.w / 400, cam.h / 260);
      c.save(); c.translate(cam.x + (cam.w - 400 * s) / 2, cam.y + cam.h - 260 * s); c.scale(s, s); vec.bg(c); c.restore(); return;
    }
    if (cam) {                                                       // portrait phone: the picture fills the tall window, anchored at the bottom
      const k = Math.max(cam.w / im.naturalWidth, cam.h / im.naturalHeight), dw = im.naturalWidth * k, dh = im.naturalHeight * k;
      c.drawImage(im, cam.x + (cam.w - dw) / 2, cam.y + cam.h - dh, dw, dh);
    } else cover(c, im, 400, 260, 1);
    const t = battle ? battle.t : 0;
    // drifting light motes for a little life
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (const m of motes) {
      let px = (m.x + t * 6 * m.s) % 420 - 10, py = m.y + Math.sin(t * 0.8 + m.p) * 6;
      if (cam) { px = cam.x + px * cam.w / 400; py = cam.y + cam.h * 0.3 + (py - 40) * 1.4; }
      c.fillStyle = `rgba(255,240,190,${0.10 + 0.08 * Math.sin(t * 1.6 + m.p)})`;
      c.beginPath(); c.arc(px, py, 1.1 * m.s, 0, Math.PI * 2); c.fill();
    }
    c.restore();
    if (battle && typeof artBattleGround === 'function') artBattleGround(c, battle);   // boar charge lane + cracks (art.js)
  }

  /* --------------------------------- map ------------------------------- */
  /* Draw a map overlay so its ground point (baseX/baseY fractions) lands on (x,y); targetH is the whole frame's height. */
  function place(c, im, m, x, y, targetH) {
    const s = targetH / im.naturalHeight;
    const dw = im.naturalWidth * s, dh = im.naturalHeight * s;
    c.drawImage(im, x - (m.baseX != null ? m.baseX : 0.5) * dw, y - (m.baseY != null ? m.baseY : 1) * dh, dw, dh);
  }

  function glow(c, x, y, r, rgb, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function label(c, text, x, y, size) {
    c.save();
    c.font = `700 ${size || 9}px Georgia, serif`;
    c.textAlign = 'center'; c.lineJoin = 'round';
    c.lineWidth = 3; c.strokeStyle = 'rgba(20,14,10,.85)'; c.strokeText(text, x, y);
    c.fillStyle = '#fbe9c0'; c.fillText(text, x, y);
    c.restore();
  }

  /* Three small stars centred on (cx, cy): `n` filled gold, the rest dark outlines. Three gold stars (farming open) shine softly. */
  function starRow(c, n, cx, cy, t) {
    const R = 3.4, GAP = 7.6;
    c.save();
    if (n >= 3) { c.globalCompositeOperation = 'lighter'; glow(c, cx, cy, 13 + Math.sin(t * 4), '255,214,110', 0.26 + 0.08 * Math.sin(t * 4)); c.globalCompositeOperation = 'source-over'; }
    c.lineJoin = 'round';
    for (let i = 0; i < 3; i++) {
      const x = cx + (i - 1) * GAP, y = cy - (i === 1 ? 1.2 : 0), on = i < n;
      c.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * 0.45 : R;
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      c.closePath();
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(20,14,10,.9)'; c.stroke();
      c.fillStyle = on ? '#ffd45a' : 'rgba(92,80,70,.85)'; c.fill();
      if (on) { c.lineWidth = 0.6; c.strokeStyle = '#fff3b8'; c.stroke(); }
    }
    c.restore();
  }

  /* Draws one region's map on a 360 x 150 canvas.
     st = { map: 'map/mire.jpg', pins: [{ x, y, n, state: 'locked' | 'open' | 'cleared', id, stars: -1 (none shown) | 0..3 }], tower: { x, y, lit },
            farming: stage id | null, home: 'Village' | undefined, more: bool (dim distant towers: the road goes on) }
     x / y are fractions of the map. */
  function drawMap(c, st, t) {
    const bg = get(st.map);
    t = t || 0;
    c.clearRect(0, 0, 360, 150);
    if (!bg) {                                       // this region's map has not arrived yet
      const g = c.createLinearGradient(0, 0, 0, 150); g.addColorStop(0, '#1c2e24'); g.addColorStop(1, '#101a15');
      c.fillStyle = g; c.fillRect(0, 0, 360, 150);
      label(c, 'Unrolling the map…', 180, 78, 10);
      return;
    }
    cover(c, bg, 360, 150, 0.5);
    const mm = meta.data, X = f => f * 360, Y = f => f * 150;
    const tw = { x: X(st.tower.x), y: Y(st.tower.y) }, lit = !!st.tower.lit;

    if (st.more) {                                   // dim distant towers beyond: "later roads"
      const tu = get('map/tower-unlit.png');
      if (tu && mm.tower) { c.save(); c.globalAlpha = 0.3; place(c, tu, mm.tower, 352, 36, 28); place(c, tu, mm.tower, 340, 22, 18); c.restore(); }
    }
    const tower = get(lit ? 'map/tower-lit.png' : 'map/tower-unlit.png');
    if (tower && mm.tower) {
      if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, tw.x, tw.y - 46, 70 + 4 * Math.sin(t * 5), '255,190,90', 0.22 + 0.05 * Math.sin(t * 7)); c.restore(); }
      place(c, tower, mm.tower, tw.x, tw.y + 4, 66);
      if (lit) {
        c.save(); c.globalCompositeOperation = 'lighter';
        glow(c, tw.x, tw.y - 52, 18 + 2 * Math.sin(t * 9), '255,214,120', 0.5);
        for (let i = 0; i < 6; i++) {
          const u = (t * 0.8 + i * 0.17) % 1;
          c.fillStyle = `rgba(255,200,110,${(1 - u) * 0.8})`;
          c.fillRect(tw.x - 3 + Math.sin(i * 5 + t * 3) * 6, tw.y - 54 - u * 24, 1.2, 1.2);
        }
        c.restore();
      }
    }

    // stage markers
    for (const p of st.pins) {
      const px = X(p.x), py = Y(p.y), open = p.state === 'open', done = p.state === 'cleared';
      const im = get(`map/marker-${p.state}.png`);
      if (open) {
        c.save(); c.globalCompositeOperation = 'lighter';
        glow(c, px, py - 6, 22 + 3 * Math.sin(t * 3), '255,200,90', 0.30 + 0.12 * Math.sin(t * 3));
        c.restore();
      }
      const MH = 42, baseY = py + 6;
      if (im && mm.marker) place(c, im, mm.marker, px, baseY, MH);
      else {
        c.fillStyle = done ? '#6cc37c' : open ? '#f2b84b' : '#53635a';
        c.beginPath(); c.arc(px, py - 6, 8, 0, Math.PI * 2); c.fill();
      }
      label(c, String(p.n), px, baseY - 0.665 * MH + 4, 12);   // the number sits on the signpost plaque
      if (p.stars >= 0) starRow(c, p.stars, px, baseY - 0.665 * MH - 11, t);   // cleared stage: best stars above the plaque (3 = open for farming)
    }

    // the party's camp where they are farming
    if (st.farming) {
      const p = st.pins.find(q => q.id === st.farming), im = get('map/camp.png');
      if (p && im && mm.camp) {
        const px = X(p.x), py = Y(p.y);
        c.save(); c.globalCompositeOperation = 'lighter';
        glow(c, px + 24, py + 4, 18 + 2 * Math.sin(t * 8), '255,170,70', 0.28 + 0.08 * Math.sin(t * 11));
        c.restore();
        place(c, im, mm.camp, px + 26, py + 12, 36);
      }
    }

    if (st.home) label(c, st.home, 34, 140, 9);
    label(c, lit ? 'Relit!' : 'Watchtower', tw.x - 6, tw.y + 18, 9);

    // soft vignette
    const v = c.createRadialGradient(180, 75, 70, 180, 75, 230);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(8,10,8,.38)');
    c.fillStyle = v; c.fillRect(0, 0, 360, 150);
  }

  /* -------------------------------- boot ------------------------------- */
  // game.js shows a loading placeholder (never the drawn fallback art) while a state is 'loading'.
  //   map:   the region maps and their pieces      units: heroes, weapon pictures, and the first region's monsters and backgrounds
  // Every other region's monsters and backgrounds load on demand (ensureRegion), so a new player does not download them all.
  window.spriteState = { map: 'loading', units: 'loading' };
  const refresh = () => { if (typeof render === 'function') render(); };

  const REGION_ART = {
    vale:  { mon: ['brushfang', 'beetle', 'spitter', 'boar', 'hornet', 'barkbear'], bg: ['path', 'hollow', 'ford', 'barkridge', 'crossing'] },
    mire:  { mon: ['bogtoad', 'reedwisp', 'mossturtle', 'bogking', 'mireadder', 'mistheg'], bg: ['mirewood', 'shallows', 'causeway', 'orchard', 'toadking'] },
    frost: { mon: ['frostwolf', 'icegolem', 'frostgiant', 'rimesprite', 'snowyeti'], bg: ['frostfall', 'whiteout', 'glimmer', 'cairn', 'rimecrown'] },
    ember: { mon: ['emberimp', 'magmacrab', 'stormdrake', 'cinderbat', 'sentinel'], bg: ['cinder', 'quarry', 'magmagate', 'obsidian', 'skyreach'] },
    warrens: { mon: ['gscrapper', 'garcher', 'gshaman', 'gking'], bg: ['scrapheap', 'rustpit', 'gobmines', 'tunnels', 'kinghall'] },
    highlands: { mon: ['ogrunt', 'oberserker', 'obrute', 'owarlord'], bg: ['ridge', 'palisade', 'warcamp', 'banner', 'throne'] },
    dunes: { mon: ['sandjackal', 'dunescorpion', 'dustwraith', 'sandtyrant'], bg: ['drywash', 'obelisk', 'glassflats', 'buriedgate', 'tyrantpit'] },
    storm: { mon: ['brinecrab', 'gullraider', 'siren', 'tidalkraken'], bg: ['wreckbeach', 'lighthouse', 'smugglers', 'tidecave', 'krakenmaw'] },
    grave: { mon: ['bonewalker', 'wailingghost', 'graveknight', 'hollowlich'], bg: ['coldlanterns', 'chapelyard', 'hollowcrypt', 'boneorchard', 'mausoleum'] },
    amethyst: { mon: ['geodebeetle', 'glowbat', 'crystalgolem', 'prismcolossus'], bg: ['glowvein', 'echohall', 'mirrorlake', 'geodecathedral', 'prismheart'] },
    foundry: { mon: ['cogdrone', 'steamarcher', 'boltcrusher', 'ironwarden'], bg: ['scrapgate', 'boilerhall', 'gearwalk', 'assemblyline', 'wardensforge'] },
    wyrmspire: { mon: ['ashwhelp', 'drakeguard', 'emberseer', 'elderwyrm'], bg: ['scorchedstair', 'nestledge', 'bonebridge', 'hoardcavern', 'wyrmroost'] },
    starfall: { mon: ['voidwisp', 'riftstalker', 'starwarden', 'hollowstar'], bg: ['shatteredlanding', 'fallinggarden', 'mirrorbridge', 'eventedge', 'starheart'] },
    wilds: { mon: ['glowmoth', 'thornstag', 'galeharpy', 'cloudgolem', 'hivedrone', 'amberbeetle'], bg: ['moonglade', 'skyharbor', 'honeyhollow'] },
    raid: { mon: ['hydra'], bg: ['hydralair'] },          // the Raid boss and its arena (no region map)
  };
  /* the skill buttons' painted icons and the hero portraits next to them (skills.js) */
  const SKILL_ART = [...['whirlwind', 'ironguard', 'arrowrain', 'snipe', 'bloom', 'storm', 'hardswing', 'rally', 'backstab', 'smoke', 'fireball', 'meteor', 'lance', 'bulwark', 'ironpalm', 'innerpeace', 'deathmark', 'execute'].map(id => `skills/${id}.webp`),
    ...['milo', 'bren', 'tavi', 'iona', 'rook', 'elric', 'maren', 'tobin', 'kaia'].map(id => `ui/hero-${id}.webp`)];
  const REGION_MAP = { vale: 'map/map.jpg', mire: 'map/mire.jpg', frost: 'map/frost.jpg', ember: 'map/ember.jpg', warrens: 'map/warrens.jpg', highlands: 'map/highlands.jpg', dunes: 'map/dunes.jpg', storm: 'map/storm.jpg', grave: 'map/gravewood.jpg', amethyst: 'map/amethyst.jpg', foundry: 'map/foundry.jpg', wyrmspire: 'map/wyrmspire.jpg', starfall: 'map/starfall.jpg', wilds: 'map/wilds.jpg' };
  const MAP_PIECES = ['map/tower-unlit.png', 'map/tower-lit.png', 'map/marker-locked.png', 'map/marker-open.png', 'map/marker-cleared.png', 'map/camp.png'];
  const MAP_PATHS = [...Object.values(REGION_MAP), ...MAP_PIECES];                  // everything (the offline cache); the first screen loads only map/map.jpg and the pieces
  window.regionArt = { vale: 'loading', mire: 'idle', frost: 'idle', ember: 'idle', warrens: 'idle', highlands: 'idle', dunes: 'idle', storm: 'idle', grave: 'idle', amethyst: 'idle', foundry: 'idle', wyrmspire: 'idle', starfall: 'idle', wilds: 'idle', raid: 'idle' };       // idle | loading | ready
  const regionLoads = {};

  // Only the first four monsters are PNG; every newer one is WebP (meta.json says so too, but it may not have loaded yet on the first screen).
  const monExt = id => (meta.data && meta.data[id] && meta.data[id].ext) || (['brushfang', 'beetle', 'spitter', 'boar'].includes(id) ? 'png' : 'webp');
  const monPaths = id => ['idle', 'attack'].map(p => `monsters/${id}-${p}.${monExt(id)}`);
  /* Loads a region's monsters and battle backgrounds once; resolves when they are ready (missing pictures fall back to the drawn art). */
  window.monIdleUrl = id => url(monPaths(id)[0]);                 // the picture of a monster for the home cards
  /* Every picture of the game (used by pwa.js so the installed app can run offline). */
  window.artUrls = () => Object.values(REGION_ART).flatMap(a => [...a.mon.flatMap(monPaths), ...a.bg.map(b => `bg/${b}.jpg`)])
    .concat(MAP_PATHS, ['meta.json', 'sfx/index.json', 'sfx/pack.bin', ...SKILL_ART, 'music/village1.mp3', 'music/village2.mp3', 'music/fight.mp3', 'music/boss.mp3'], (typeof WEAPONS !== 'undefined' ? Object.keys(WEAPONS).filter(w => !WEAPONS[w].noicon) : ['sword', 'twin', 'great', 'bow', 'staff']).map(w => `items/${w}.webp`),
      Object.entries(HERO_FILES).flatMap(([id, ws]) => ws.flatMap(w => ['idle', 'attack'].map(p => heroPath(id, w, p)))),
      Object.keys(HERO_FILES).flatMap(id => ARMOR_TIERS.flatMap(a => ['idle', 'attack'].map(p => armorPath(id, a, p)))),
      armorFitPaths(), handPaths(), swingPicPaths(),
      ['garb', ...ARMOR_TIERS.map(a => a)].map(a => `items/${a === 'garb' ? 'garb' : a}.webp`)).map(url);
  window.ensureRegion = (id, counted) => {
    if (!REGION_ART[id] || !meta.data) return Promise.resolve(false);
    if (window.regionArt[id] === 'ready') return Promise.resolve(true);
    if (regionLoads[id]) return regionLoads[id];
    window.regionArt[id] = 'loading';
    const a = REGION_ART[id];
    regionLoads[id] = Promise.all([...a.mon.flatMap(monPaths), ...a.bg.map(b => `bg/${b}.jpg`), REGION_MAP[id]].filter(Boolean).map(p => (counted ? track([load(p)])[0] : load(p)))).then(() => {
      window.regionArt[id] = 'ready';
      refresh();                                   // the home cards can show this region's pictures now
      return true;
    });
    return regionLoads[id];
  };

  /* The loading screen (index.html #boot): shown only when starting takes longer than a moment, so a cached start never flashes it. */
  const boot$ = { done: 0, total: 0, shown: false, timer: 0, finished: false };
  const bootEl = id => document.getElementById(id);
  const track = ps => { boot$.total += ps.length; return ps.map(p => p.then(r => { boot$.done++; const b = bootEl('boot-bar'); if (b) b.style.width = Math.min(100, Math.round(100 * boot$.done / Math.max(1, boot$.total))) + '%'; return r; })); };
  const bootShow = () => { const el = bootEl('boot'); if (!el || boot$.finished) return; el.hidden = false; boot$.shown = true; requestAnimationFrame(() => el.classList.add('on')); setTimeout(() => { const s = bootEl('boot-skip'); if (s && !boot$.finished) s.hidden = false; const m = bootEl('boot-msg'); if (m && !boot$.finished) m.textContent = 'Slow connection: still loading…'; }, 15000); };
  const bootHide = () => { boot$.finished = true; clearTimeout(boot$.timer); const el = bootEl('boot'); if (!el || !boot$.shown) { if (el) el.hidden = true; return; } el.classList.remove('on'); setTimeout(() => { el.hidden = true; }, 400); };
  boot$.timer = setTimeout(bootShow, 350);
  document.addEventListener('DOMContentLoaded', () => { const s = bootEl('boot-skip'); if (s) s.addEventListener('click', () => { window.spriteState.units = window.spriteState.units === 'loading' ? 'ready' : window.spriteState.units; bootHide(); refresh(); }); });
  /* what the first screen needs: every recruit card's hero (first picture), the heroes you have with their weapon and armor, and the region you are in */
  function firstScreenPaths() {
    const out = new Set(), S = typeof save !== 'undefined' ? save : null;
    for (const id of Object.keys(HERO_FILES)) out.add(heroPath(id, HERO_FILES[id][0], 'idle'));
    const hired = S && Array.isArray(S.hired) && S.hired.length ? S.hired : ['milo'];
    for (const id of hired) { const h = (S && S.heroes && S.heroes[id]) || {}; if (HERO_FILES[id]) for (const p of heroArtPaths(id, h.weapon, h.armor)) out.add(p); }
    return [...out];
  }
  function currentRegion() { try { return (typeof featuredStage === 'function' && featuredStage().region) || 'vale'; } catch (e) { return 'vale'; } }
  /* afterwards, quietly: the other weapons the heroes own */
  function backgroundHeroArt() {
    const S = typeof save !== 'undefined' ? save : null; if (!S || !S.items) return;
    for (const id of S.hired || []) {
      const h = S.heroes[id], files = HERO_FILES[id] || [];
      for (const w of files) if (w !== h.weapon && (S.items[w] || []).some(n => n > 0)) window.ensureHeroArt(id, w, h.armor);
    }
  }

  async function boot() {
    // The first screen is the map, so fetch its pictures straight away, alongside meta.json.
    const mapLoads = Promise.all(track(['map/map.jpg', ...MAP_PIECES].map(load)));
    let data;
    try {
      const r = await fetch(url('meta.json'));
      if (!r.ok) throw new Error('meta.json ' + r.status);
      data = await r.json();
    } catch (e) {                                  // no assets: fall back to the drawn art
      window.spriteState.map = window.spriteState.units = 'failed';
      bootHide();
      refresh();
      return;
    }
    meta.data = data; meta.loaded = true;

    await mapLoads;
    if (get('map/map.jpg') && data.tower && data.marker) { window.drawMap = drawMap; window.spriteState.map = 'ready'; }
    else window.spriteState.map = 'failed';
    refresh();                                     // the map can show now; the rest keeps loading

    const paths = firstScreenPaths();
    const regions = [...new Set(['vale', currentRegion()])];
    // (item icons, skill icons and portraits are plain <img> elements: the browser fetches them as the screens use them)                                                                  // skill icons and hero portraits (battle buttons, hero sheet)                                   // armor pictures (forge, hero cards, drops)
    await Promise.all([...track(paths.map(load)), ...regions.map(r => window.ensureRegion(r, true))]);

    window.drawHero = drawHero;
    window.drawMon = drawMon;
    window.drawBackground = drawBackground;
    window.spriteHeight = id => HEIGHT[id] || 0;       // lets game.js put health bars and numbers above the sprite
    window.spriteHalfWidth = id => { const m = meta.data && meta.data[id]; return m && HEIGHT[id] ? 0.35 * m.frameW * HEIGHT[id] / (m.figureH * m.frameH) : 0; };       // about how far a picture's body reaches to each side (game.js stops a charging monster short of the party)
    window.spriteState.units = 'ready';
    bootHide();
    refresh();                                     // repaint the hero portraits
    setTimeout(backgroundHeroArt, 1500);
  }
  boot();
})();
