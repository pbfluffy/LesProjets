'use strict';
/* Sound effects live in sfx.js (synthesised, no files). snd() never throws and does nothing until the first tap. */
/* what a monster is, for its sounds (growl, strike, death) */
const MON_CAT = { brushfang: 'beast', frostwolf: 'beast', barkbear: 'beast', boar: 'giant', snowyeti: 'giant', frostgiant: 'giant', stormdrake: 'dragon',
  hornet: 'insect', beetle: 'insect', bogtoad: 'frog', bogking: 'frog', mireadder: 'snake', mossturtle: 'crab', magmacrab: 'crab',
  icegolem: 'golem', sentinel: 'golem', cinderbat: 'bat', spitter: 'plant', reedwisp: 'spirit', mistheg: 'hag', rimesprite: 'ice', emberimp: 'fire',
  gscrapper: 'goblin', garcher: 'goblin', gshaman: 'hag', gking: 'goblin', ogrunt: 'orc', oberserker: 'orc', obrute: 'orc', owarlord: 'orc',
  sandjackal: 'beast', dunescorpion: 'crab', dustwraith: 'spirit', sandtyrant: 'dragon',
  brinecrab: 'crab', gullraider: 'bat', siren: 'spirit', tidalkraken: 'giant',
  bonewalker: 'goblin', wailingghost: 'hag', graveknight: 'golem', hollowlich: 'spirit',
  geodebeetle: 'insect', glowbat: 'bat', crystalgolem: 'golem', prismcolossus: 'giant',
  cogdrone: 'golem', steamarcher: 'golem', boltcrusher: 'golem', ironwarden: 'giant',
  ashwhelp: 'dragon', drakeguard: 'dragon', emberseer: 'hag', elderwyrm: 'dragon',
  voidwisp: 'spirit', riftstalker: 'beast', starwarden: 'golem', hollowstar: 'spirit', hydra: 'dragon',
  glowmoth: 'insect', thornstag: 'beast', galeharpy: 'bat', cloudgolem: 'golem', hivedrone: 'insect', amberbeetle: 'insect' };
const monCat = type => MON_CAT[type] || 'beast';
/* what a monster is made of, for the sound of the weapon landing on it */
const MON_MAT = { hornet: 'armored', beetle: 'armored', mossturtle: 'armored', magmacrab: 'armored', stormdrake: 'armored', bogtoad: 'slime', bogking: 'slime',
  icegolem: 'golem', sentinel: 'golem', spitter: 'plant', reedwisp: 'ghost', mistheg: 'ghost', rimesprite: 'ghost', emberimp: 'ghost',
  gking: 'armored', ogrunt: 'armored', obrute: 'armored', owarlord: 'armored', dunescorpion: 'armored', dustwraith: 'ghost', sandtyrant: 'armored', hydra: 'armored', brinecrab: 'armored', siren: 'ghost', tidalkraken: 'slime', bonewalker: 'armored', wailingghost: 'ghost', graveknight: 'armored', hollowlich: 'ghost', geodebeetle: 'armored', crystalgolem: 'golem', prismcolossus: 'golem', cogdrone: 'armored', steamarcher: 'armored', boltcrusher: 'armored', ironwarden: 'armored', ashwhelp: 'armored', drakeguard: 'armored', elderwyrm: 'armored', voidwisp: 'ghost', starwarden: 'armored', hollowstar: 'ghost', cloudgolem: 'golem', amberbeetle: 'armored', hivedrone: 'armored' };
const monMat = type => MON_MAT[type] || 'beast';
const HEAVY_WEAPONS = ['great', 'falchion', 'longbow', 'crossbow', 'buckler'];
const snd = (n, a) => { try { if (window.sfx) window.sfx.play(n, a); } catch (e) { /* ignore */ } };
/* =====================================================================
   Wildlight Expedition – first playable version
   Heroes: Milo (the starter), Bren, Tavi, Iona, Rook, Elric, Maren, Tobin, Kaia · Stages: Pinewood Path, Ironroot Hollow,
   Thornback Crossing · Weapons: standard sword, twin swords, greatsword,
   hunting bow, wooden staff.
   ===================================================================== */

/* ---------------------------- data ---------------------------------- */
const HERO = {
  milo: { hire: 0, name: 'Milo Dunn', role: 'Villager · Beginner', family: 'tool', start: 'pitchfork', row: 'front', spec: 'hp', hp: 70, atk: 5.5,
          blurb: 'A farmhand with a pitchfork and a lot of heart. Not strong yet, but he grows with every level.' },
  bren: { hire: 200, name: 'Bren Alder', role: 'Guardian · Front line', family: 'sword', start: 'sword', row: 'front', spec: 'hp', tank: true, hp: 120, atk: 8,
          blurb: 'Stands in front and takes most melee hits.' },
  tavi: { hire: 500, name: 'Tavi Reed', role: 'Archer · Ranged damage', family: 'bow', start: 'bow', row: 'back', spec: 'spd', draws: true, hp: 70, atk: 7,
          blurb: 'Fires from behind the front line. A quick backward lean before each shot.' },
  iona: { hire: 1200, name: 'Iona Moss', role: 'Herbalist · Healing', family: 'staff', start: 'staff', row: 'back', spec: 'atk', hp: 70, atk: 4,
          blurb: 'Casts bolts from the back and heals the weakest ally. A ring of petals shows who was healed.' },
  rook: { hire: 3000, name: 'Rook', role: 'Rogue · Quick crits', family: 'dagger', start: 'dagger', row: 'front', spec: 'crit', hp: 80, atk: 8.5,
          blurb: 'Fast hands and a sharp eye for weak spots: he crits a lot, but a few hits will put him down.' },
  elric: { hire: 8000, name: 'Elric Vane', role: 'Mage · Spell damage', family: 'tome', start: 'tome', row: 'back', spec: 'atk', hp: 68, atk: 12,
          blurb: 'A scholar who burns monsters from the back line. Fragile, but his spells hit hard.' },
  maren: { hire: 20000, name: 'Maren Ashe', role: 'Lancer · Long reach', family: 'spear', start: 'spear', row: 'front', spec: 'spd', tank: true, hp: 138, atk: 10.5,
          blurb: 'Her spear reaches past the first monster. Steady and hard to move.' },
  tobin: { hire: 50000, name: 'Brother Tobin', role: 'Monk · Sturdy brawler', family: 'fist', start: 'wraps', row: 'front', spec: 'crit', hp: 180, atk: 9,
          blurb: 'Takes a beating and hits back with both fists.' },
  kaia: { hire: 150000, name: 'Kaia Thorne', role: 'Assassin · Deadly crits', family: 'kartar', start: 'kartar', row: 'front', spec: 'crit', hp: 92, atk: 10,
          blurb: 'Steps in twice, then strikes where it hurts. She marks the toughest monster and finishes the weakest, but she is easy to hit.' },
};
const HERO_ORDER = ['milo', 'bren', 'tavi', 'iona', 'rook', 'elric', 'maren', 'tobin', 'kaia'];
const TRAIN_FULL = 10, TRAIN_CLAMP = 9999;                       // training has no top level: the first 10 levels of a stat give full value, later ones a little less each (hydrate needs these while the save loads, so they live up here)
const MAX_PARTY = 4;                                             // heroes in a fight; the others rest in camp
const SLOTS = [[138, 186], [102, 214], [72, 152], [58, 196]];    // where the party stands, front hero first
const FAMILY = { tool: 'Tool', sword: 'Sword', dagger: 'Dagger', spear: 'Spear', fist: 'Fist', bow: 'Bow', staff: 'Staff', tome: 'Tome', kartar: 'Kartar' };
const FAMILY_PLURAL = { tool: 'Tools', sword: 'Swords', dagger: 'Daggers', spear: 'Spears', fist: 'Fists', bow: 'Bows', staff: 'Staves', tome: 'Tomes', kartar: 'Kartars' };
const WEAPONS = {
  sword: { name: 'Standard sword', fam: 'sword', hits: [1], int: 1.0, starter: true,
           desc: 'Steady attacks with balanced speed and damage.' },
  twin:  { name: 'Twin swords', fam: 'sword', hits: [0.55, 0.55], int: 0.85, dash: true,
           desc: 'Two quick strikes per attack against one monster.' },
  great: { name: 'Greatsword', fam: 'sword', hits: [1.7], int: 1.9, splash: 0.6,
           desc: 'Slow, heavy swings that also hit nearby monsters.' },
  bow:   { name: 'Hunting bow', fam: 'bow', hits: [1], int: 1.0, ranged: true, starter: true,
           desc: 'Steady ranged attacks against one monster.' },
  staff: { name: 'Wooden staff', fam: 'staff', hits: [1], int: 1.2, ranged: true, heal: true, starter: true,
           desc: 'Casts bolts and periodically heals the weakest ally.' },
  // Weapons that only drop. pose = which hero picture is drawn in battle; pierce = share of armor ignored; shield = damage the wielder avoids;
  // healMult = stronger heals; splash on a ranged weapon hits every other monster for that share.
  falchion:   { name: 'Falchion', fam: 'sword', hits: [1.3], int: 1.1, pose: 'sword',
                desc: 'A heavy curved blade. Hits harder than the standard sword, a little slower.' },
  saber:      { name: 'Saber', fam: 'sword', hits: [0.4, 0.4, 0.4], int: 1.0, pose: 'twin',
                desc: 'Three fast slashes per attack. Great against unarmored monsters.' },
  rapier:     { name: 'Rapier', fam: 'sword', hits: [0.9], int: 0.9, pierce: 0.6, pose: 'sword',
                desc: 'A quick thrusting blade that slips past 60% of a monster\'s armor.' },
  buckler:    { name: 'Sword & shield', fam: 'sword', hits: [0.85], int: 1.0, shield: 0.25, pose: 'sword',
                desc: 'Less damage, but the wielder takes 25% less damage from every hit.' },
  shortbow:   { name: 'Hawk bow', fam: 'bow', hits: [0.55], int: 0.55, ranged: true,
                desc: 'A light bow that fires very fast, weaker arrows.' },
  longbow:    { name: 'Longbow', fam: 'bow', hits: [1.7], int: 1.5, ranged: true,
                desc: 'Slow, powerful shots that hit hard.' },
  crossbow:   { name: 'Crossbow', fam: 'bow', hits: [1.4], int: 1.4, ranged: true, pierce: 0.7,
                desc: 'Heavy bolts that ignore 70% of a monster\'s armor.' },
  heartwood:  { name: 'Heartwood staff', fam: 'staff', hits: [0.7], int: 1.2, ranged: true, heal: true, healMult: 1.5,
                desc: 'Weaker bolts, but its heals are 50% stronger.' },
  stormstaff: { name: 'Storm staff', fam: 'staff', hits: [1], int: 1.5, ranged: true, heal: true, splash: 0.5,
                desc: 'Lightning that also hits every other monster for half damage.' },
  pitchfork:  { name: 'Pitchfork', fam: 'tool', hits: [1], int: 1.1, starter: true,
                desc: 'A farm tool: a plain, steady jab.' },
  woodaxe:    { name: 'Wood axe', fam: 'tool', hits: [1.5], int: 1.7,
                desc: 'Slow, heavy chops.' },
  club:       { name: 'Club', fam: 'tool', hits: [1.2], int: 1.2, pose: 'woodaxe',
                desc: 'A gnarled club that hits a bit harder than a pitchfork.' },
  dagger:     { name: 'Dagger', fam: 'dagger', hits: [0.7], int: 0.6, starter: true, dash: true,
                desc: 'Very quick stabs.' },
  twindaggers: { name: 'Twin daggers', fam: 'dagger', hits: [0.45, 0.45], int: 0.7, dash: true,
                desc: 'Two quick cuts per attack.' },
  tome:       { name: 'Apprentice tome', fam: 'tome', hits: [1], int: 1.3, ranged: true, starter: true,
                desc: 'Throws small bursts of fire from its pages.' },
  grimoire:   { name: 'Grimoire', fam: 'tome', hits: [1.6], int: 1.9, ranged: true, splash: 0.4,
                desc: 'Slow fireballs that also scorch the monsters beside the target.' },
  spear:      { name: 'Spear', fam: 'spear', hits: [1.1], int: 1.1, behind: 0.6, starter: true,
                desc: 'Reaches past the first monster: the one behind it takes 60%.' },
  halberd:    { name: 'Halberd', fam: 'spear', hits: [1.6], int: 1.7, splash: 0.5,
                desc: 'A wide sweep that hits every monster for half damage.' },
  wraps:      { name: 'Hand wraps', fam: 'fist', hits: [0.45, 0.45], int: 0.8, starter: true, dash: true,
                desc: 'Two quick punches.' },
  gauntlets:  { name: 'Iron gauntlets', fam: 'fist', hits: [1.2], int: 1.0, shield: 0.1,
                desc: 'Heavy punches, and 10% less damage taken.' },
  frostwand:  { name: 'Frost wand', fam: 'staff', hits: [0.5], int: 0.6, ranged: true, heal: true,
                desc: 'Quick, light bolts of frost, and it still heals.' },
  // The second wave (every hero has 7 weapons). like = the older weapon whose sound, hit effect and movement it borrows; pose = the older weapon whose hero picture is drawn
  // (until its own picture exists); chill slows the target.
  recurve: { name: 'Recurve bow', fam: 'bow', hits: [0.9], int: 0.85, ranged: true, pierce: 0.15, like: 'bow', pose: 'bow',
    desc: 'A springy bow: faster than the hunting bow, sharper aim, and it slips past 15% of armor.' },
  repeater: { name: 'Repeating crossbow', fam: 'bow', hits: [0.4, 0.4, 0.4], int: 1.1, ranged: true, pierce: 0.3, like: 'crossbow', pose: 'crossbow',
    desc: 'Three bolts per volley, each ignoring 30% of a monster\'s armor.' },
  stormbow: { name: 'Storm bow', fam: 'bow', hits: [1.1], int: 1.3, ranged: true, splash: 0.4, like: 'longbow', pose: 'longbow',
    desc: 'Arrows that crackle on impact and also hit every other monster for 40%.' },
  moonstaff: { name: 'Moon staff', fam: 'staff', hits: [0.8], int: 0.9, ranged: true, heal: true, healMult: 1.2, like: 'staff', pose: 'staff',
    desc: 'Quick silver bolts and heals 20% stronger than the wooden staff.' },
  bloomstaff: { name: 'Bloom staff', fam: 'staff', hits: [0.4], int: 1.2, ranged: true, heal: true, healMult: 2.2, like: 'heartwood', pose: 'heartwood',
    desc: 'Almost no attack, but its heals are more than twice as strong.' },
  emberstaff: { name: 'Ember staff', fam: 'staff', hits: [1.2], int: 1.5, ranged: true, heal: true, splash: 0.35, like: 'stormstaff', pose: 'stormstaff',
    desc: 'Burning bolts that also scorch the other monsters for 35%, and it still heals.' },
  shovel: { name: 'Shovel', fam: 'tool', hits: [1], int: 0.9, shield: 0.12, like: 'pitchfork', pose: 'pitchfork',
    desc: 'A sturdy digger: a quick swing, and the wielder takes 12% less damage.' },
  hoe: { name: 'Garden hoe', fam: 'tool', hits: [0.55, 0.55], int: 1, like: 'club', pose: 'club',
    desc: 'Two quick chops per swing.' },
  scythe: { name: 'Scythe', fam: 'tool', hits: [0.9], int: 1, splash: 0.4, like: 'club', pose: 'club',
    desc: 'A wide harvest cut that also hits the other monsters for 40%.' },
  mallet: { name: 'Maul', fam: 'tool', hits: [2.2], int: 2.1, like: 'woodaxe', pose: 'woodaxe',
    desc: 'A huge, slow hammer blow that hits very hard.' },
  maingauche: { name: 'Main-gauche', fam: 'dagger', hits: [0.6], int: 0.7, dash: true, shield: 0.2, like: 'dagger', pose: 'dagger',
    desc: 'A parrying dagger: lighter hits, and the wielder takes 20% less damage.' },
  stiletto: { name: 'Stiletto', fam: 'dagger', hits: [0.7], int: 0.65, dash: true, pierce: 0.7, like: 'dagger', pose: 'dagger',
    desc: 'A thin blade that slips past 70% of a monster\'s armor.' },
  kukri: { name: 'Kukri', fam: 'dagger', hits: [0.95], int: 0.8, dash: true, like: 'dagger', pose: 'dagger',
    desc: 'A curved knife with a very high chance to crit.' },
  triple: { name: 'Triple dirks', fam: 'dagger', hits: [0.28, 0.28, 0.28], int: 0.7, dash: true, like: 'twindaggers', pose: 'twindaggers',
    desc: 'Three flicking cuts per attack.' },
  assassin: { name: 'Assassin\'s dirk', fam: 'dagger', hits: [1.5], int: 1.4, dash: true, like: 'dagger', pose: 'dagger',
    desc: 'A slow, deadly stab that crits almost one time in three.' },
  kartar: { name: 'Kartar', fam: 'kartar', hits: [0.4, 0.4], int: 0.62, starter: true, dash: true, like: 'dagger',
    desc: 'Punch daggers held in both fists: the wielder steps in twice, then stabs with the right hand and the left in a quick, deadly flurry, and crits one time in five.' },
  /* The other six Kartars (Kaia's second-wave weapons): the same two-step attack, the same picture of Kaia (only the weapon differs, so the generic armor layers fit: BODY_SAME in sprites.js). */
  hookkartar: { name: 'Hooked kartar', fam: 'kartar', hits: [0.425, 0.425], int: 0.6, dash: true, pierce: 0.3, like: 'dagger', pose: 'kartar',
    desc: 'The hooked tip finds the gaps in armor: it ignores 30% of it, and crits a little more often.' },
  splitkartar: { name: 'Scissor kartar', fam: 'kartar', hits: [0.5, 0.5], int: 0.7, dash: true, like: 'dagger', pose: 'kartar',
    desc: 'Two prongs in each fist: a quick right and left cut.' },
  serratedkartar: { name: 'Saw-edged kartar', fam: 'kartar', hits: [0.525, 0.525], int: 0.72, dash: true, like: 'dagger', pose: 'kartar',
    desc: 'Saw-toothed edges tear deep: a heavy stab.' },
  venomkartar: { name: 'Green-fang kartar', fam: 'kartar', hits: [0.475, 0.475], int: 0.68, dash: true, pierce: 0.5, like: 'dagger', pose: 'kartar',
    desc: 'Its venom seeps through armor: every stab ignores half of it.' },
  moonkartar: { name: 'Crescent kartar', fam: 'kartar', hits: [0.575, 0.575], int: 0.7, dash: true, like: 'dagger', pose: 'kartar',
    desc: 'A silver crescent edge with the best crit chance of any Kartar but the last.' },
  shadowkartar: { name: 'Shadow kartar', fam: 'kartar', hits: [0.8, 0.8], int: 0.85, dash: true, like: 'dagger', pose: 'kartar',
    desc: 'Slow, deadly stabs from the dark: a heavy hit that crits almost one time in three.' },
  spark: { name: 'Spark scroll', fam: 'tome', hits: [0.6], int: 0.8, ranged: true, like: 'tome', pose: 'tome',
    desc: 'Quick little sparks with a good chance to crit.' },
  frosttome: { name: 'Frost tome', fam: 'tome', hits: [0.8], int: 1.2, ranged: true, chill: true, like: 'tome', pose: 'tome',
    desc: 'Icy bolts that chill the target and slow it down.' },
  missile: { name: 'Missile tome', fam: 'tome', hits: [0.35, 0.35, 0.35], int: 1.2, ranged: true, like: 'tome', pose: 'tome',
    desc: 'Three arcane missiles per cast.' },
  tempest: { name: 'Tempest codex', fam: 'tome', hits: [1.2], int: 1.7, ranged: true, splash: 0.5, like: 'grimoire', pose: 'grimoire',
    desc: 'A storm of fire: the other monsters take 50% too.' },
  solar: { name: 'Solar tome', fam: 'tome', hits: [2.4], int: 2.5, ranged: true, like: 'grimoire', pose: 'grimoire',
    desc: 'A slow, blazing nova on one monster.' },
  banner: { name: 'Banner spear', fam: 'spear', hits: [0.9], int: 1, behind: 0.4, shield: 0.15, like: 'spear', pose: 'spear',
    desc: 'A spear with a war banner: the monster behind takes 40%, and the wielder takes 15% less damage.' },
  pike: { name: 'Pike', fam: 'spear', hits: [1.5], int: 1.5, behind: 0.8, like: 'spear', pose: 'spear',
    desc: 'Very long: the monster behind the first takes 80%.' },
  trident: { name: 'Trident', fam: 'spear', hits: [1.1], int: 1.1, behind: 0.5, pierce: 0.35, like: 'spear', pose: 'spear',
    desc: 'Three prongs that ignore 35% of armor; the monster behind takes 50%.' },
  glaive: { name: 'Glaive', fam: 'spear', hits: [1.2], int: 1.3, splash: 0.35, like: 'halberd', pose: 'halberd',
    desc: 'A curved blade on a pole that sweeps every monster for 35%.' },
  lance: { name: 'Cavalry lance', fam: 'spear', hits: [1.9], int: 1.8, pierce: 0.5, like: 'spear', pose: 'spear',
    desc: 'A heavy charging thrust that ignores half of a monster\'s armor.' },
  knuckles: { name: 'Iron knuckles', fam: 'fist', hits: [0.5, 0.5], int: 0.9, dash: true, pierce: 0.3, like: 'wraps', pose: 'wraps',
    desc: 'Two hard punches that ignore 30% of armor.' },
  beads: { name: 'Prayer beads', fam: 'fist', hits: [0.8], int: 0.9, shield: 0.2, like: 'gauntlets', pose: 'gauntlets',
    desc: 'Calm, steady punches, and the wielder takes 20% less damage.' },
  claws: { name: 'Tiger claws', fam: 'fist', hits: [0.25, 0.25, 0.25, 0.25], int: 0.9, dash: true, like: 'wraps', pose: 'wraps',
    desc: 'Four raking strikes per attack with a good chance to crit.' },
  thunder: { name: 'Thunder fists', fam: 'fist', hits: [0.9, 0.9], int: 1.7, like: 'gauntlets', pose: 'gauntlets',
    desc: 'Two crushing blows per attack.' },
  sunfist: { name: 'Sunfist gloves', fam: 'fist', hits: [1.8], int: 1.8, splash: 0.3, like: 'gauntlets', pose: 'gauntlets',
    desc: 'A shining punch whose shockwave hits the other monsters for 30%.' },
  /* Legendary weapons, phase 1 of the Raid Token shop (raid.js): bought with Raid Tokens (legend = the price), never dropped; one Legendary copy per purchase (three merge into a Mythic one).
     About 15 to 25% more damage per second than the best weapon of the family, plus one signature effect. The effects live in game.js (curse, partyAtk, killHaste, killCd, stunChance, random, healSplit);
     they work in stage fights and solo raids, not in duels or live co-op raids (those use only the damage numbers). noicon: until the picture exists, the older weapon's icon is shown tinted. */
  muramasa: { name: 'Muramasa', fam: 'sword', hits: [1.7], int: 1.0, pierce: 0.4, curse: 0.12, thirst: 4, like: 'falchion', pose: 'saber', legend: 450,
    desc: 'A black katana that thirsts to cut: one heavy, crimson-edged stroke that slips past 40% of armor and crits often, and every fourth cut is a Thirst Cut for double damage. The wielder takes 12% more damage.' },
  gandiva: { name: 'Gandiva', fam: 'bow', hits: [0.45, 0.45, 0.45], int: 1.0, ranged: true, pierce: 0.3, splash: 0.2, like: 'longbow', pose: 'longbow', legend: 300,
    desc: 'A divine bow: three arrows per shot, each ignoring 30% of armor and splashing the other monsters for 20%.' },
  asclepius: { name: 'Staff of Asclepius', fam: 'staff', hits: [0.4], int: 1.0, ranged: true, heal: true, healMult: 2.6, healSplit: 0.5, like: 'staff', pose: 'staff', legend: 200,
    desc: 'Almost no attack, but its heals are 2.6 times as strong and a second hurt friend is healed for half as much.' },
  mjolnir: { name: 'Mjolnir', fam: 'tool', hits: [2.8], int: 2.2, splash: 0.5, like: 'mallet', pose: 'mallet', legend: 300,
    desc: 'A huge, slow hammer blow, and the lightning leaps to every other monster for 50%.' },
  kris: { name: 'Kris of Mpu Gandring', fam: 'dagger', hits: [1.0], int: 0.65, dash: true, pierce: 0.5, killHaste: 3, like: 'dagger', pose: 'dagger', legend: 350,
    desc: 'A wavy cursed blade that slips past half of a monster\'s armor. Every kill makes the wielder strike 25% faster for 3 seconds.' },
  voynich: { name: 'Voynich Codex', fam: 'tome', hits: [1.8], int: 1.5, ranged: true, random: true, like: 'grimoire', pose: 'grimoire', legend: 300,
    desc: 'A book nobody can read. Every cast is a surprise: a fireball that scorches the others, a frost bolt that chills, or three missiles.' },
  gungnir: { name: 'Gungnir', fam: 'spear', hits: [1.5], int: 1.2, behind: 0.8, partyAtk: 0.05, like: 'spear', pose: 'spear', legend: 400,
    desc: 'Odin\'s spear: the monster behind the first takes 80%, and the whole party deals 5% more damage while it is held.' },
  vajra: { name: 'Vajra', fam: 'fist', hits: [1.0, 1.0], int: 1.4, splash: 0.3, stunChance: 0.15, like: 'gauntlets', pose: 'gauntlets', legend: 350,
    desc: 'Two thunderbolt rods: two blows per attack, a shockwave for 30% on the others, and a 15% chance to stun the target for 1.5 seconds.' },
  kalifangs: { name: 'Fangs of Kali', fam: 'kartar', hits: [0.8, 0.8], int: 0.75, dash: true, killCd: 0.35, like: 'dagger', pose: 'kartar', legend: 300,
    desc: 'Black fang-shaped kartars: the usual two-step flurry, and every kill takes 35% off the cooldown of every skill ("Kali\'s thirst!" shows when it happens).' },
  /* Phase 2 of the Raid shop: nine more. Effects: lifeHit (Excalibur heals 3% of max health per attack), nthCrit (Failnaught: every 4th arrow is a sure crit; Tiger Claw: every 3rd flurry), stunChance on a ranged hit (Caduceus), goldBonus (Golden Sickle: more gold from won stages),
     execute (Misericorde: monsters under that share of health take double), skillHaste (Thoth: skills recharge faster), pierce 1 (Gae Bolg ignores armor). noicon: until the picture exists, the older weapon's icon is shown tinted. */
  excalibur: { name: 'Excalibur', fam: 'sword', hits: [1.65], int: 1.1, splash: 0.3, lifeHit: 0.03, like: 'sword', pose: 'sword', legend: 400,
    desc: 'The king\'s sword: a bright blade whose swing also hits the other monsters for 30%, and every attack heals the wielder for 3% of their health.' },
  failnaught: { name: 'Failnaught', fam: 'bow', hits: [1.2], int: 1.0, ranged: true, nthCrit: 4, like: 'bow', pose: 'bow', legend: 300,
    desc: 'An elm bow that never fails: every fourth arrow is a guaranteed critical hit.' },
  caduceus: { name: 'Caduceus', fam: 'staff', hits: [1.2], int: 1.1, ranged: true, heal: true, healMult: 1.4, stunChance: 0.1, like: 'staff', pose: 'staff', legend: 250,
    desc: 'The herald\'s winged staff: it heals 1.4 times as much, strikes with a real attack, and each hit has a 10% chance to stun the target for 1.5 seconds.' },
  goldensickle: { name: 'Golden Sickle', fam: 'tool', hits: [1.15], int: 0.9, splash: 0.4, goldBonus: 0.12, like: 'scythe', pose: 'scythe', legend: 350,
    desc: 'The druids\' sickle: a quick curved cut that hits the other monsters for 40%, and won stages pay 12% more gold while it is in the party.' },
  misericorde: { name: 'Misericorde', fam: 'dagger', hits: [1.1], int: 0.8, dash: true, execute: 0.25, like: 'dagger', pose: 'dagger', legend: 300,
    desc: 'A thin mercy blade: a monster below 25% health takes double damage from it.' },
  thoth: { name: 'Book of Thoth', fam: 'tome', hits: [0.34, 0.34, 0.34, 0.34], int: 1.2, ranged: true, skillHaste: 0.1, like: 'tome', pose: 'tome', legend: 350,
    desc: 'The god of writing\'s book: four small bolts per cast, and every hero\'s skills recharge 10% faster while it is held.' },
  gaebolg: { name: 'Gae Bolg', fam: 'spear', hits: [1.5], int: 1.3, pierce: 1, behind: 0.6, like: 'spear', pose: 'trident', legend: 300,
    desc: 'A barbed spear that ignores all armor, and the monster behind the first takes 60%.' },
  cestus: { name: 'Cestus of Entellus', fam: 'fist', hits: [3.3], int: 2.4, stunChance: 0.4, like: 'gauntlets', pose: 'knuckles', legend: 300,
    desc: 'Huge, heavy boxing gloves: one very slow, very hard blow with a 40% chance to stun the target for 1.5 seconds.' },
  tigerclaw: { name: 'Tiger Claw', fam: 'kartar', hits: [0.75, 0.75], int: 0.7, dash: true, nthCrit: 3, like: 'dagger', pose: 'kartar', legend: 300,
    desc: 'Kartars with four claws each: a very fast flurry, the best crit chance of any kartar (35%), and every third flurry is a "Rend": both strikes are sure crits.' },
};
const LEGEND_GRADE = 4;                  // a purchase gives one Legendary copy (merge three for a Mythic one)
const legendOn = () => !!B && !(B.spec && (B.spec.coop || B.spec.duel));          // the legendary effects: not in duels or live co-op raids (both phones must play the same fight)

/* Monster fields (all optional): hp, armor, cd (seconds between attacks), wind (wind-up), dmg, tgt (front / back), scale, boss, crit.
   Tricks: charge {first, every, wind, dmg} (a hit on the whole party, bosses), breath {first, every, wind, dmg} (the same with fire), heal {every, mult}, cry {at, haste, dur}, rage (health share),
   poison {max, dur, share} (stacks on the hit hero, a tick a second, a heal cleans it), drench {dur, slow} (the hit hero attacks slower), silence {dur} (the hit hero cannot cast), hush {at, dur} (the whole party cannot cast),
   pierceArmor (share of armor reduction a hit ignores), hunt (a melee monster always strikes the back line), cleave (every normal hit also hits all the other heroes for that share), blink (the first strike goes to the back line), burrow {first, every, dur, mult} (untargetable, then erupts under a back-line hero), sweep (a second hero takes that share of the hit and the same drench: tentacles),
   nova {at, wind, dmg} (at those health shares it winds up for 'wind' seconds, then hits the whole party for dmg x CHARGE_SOFT: a one-off burst, the warning shows like a charge),
   rise {hp, delay} (falls once and gets up again with that health share), summon {at, mon, n, say} (calls helpers at those health shares), shield {share, reflect, at, start} (soaks that share of max health, throws a part back),
   plate {first, every, dur, mult, vent, bonus} (armor x mult for dur, then stands still for vent and takes +bonus damage). See mkEnemy / step / hitEnemy / strike in the battle code. */
/* The gold of a first clear is only half of the old table (farming and repeat runs are where gold comes from); lumber is unchanged. One place to tune. */
const FIRST_GOLD = 0.5;
const firstGold = s => Math.round((s.first.gold || 0) * FIRST_GOLD);
/* Bosses that hit all (cleave): their normal hit is lower, but every hero takes a share of it, so a full party takes about 10% more than before. */
const MON = {
  brushfang: { name: 'Brushfang', role: 'Pack melee', hp: 28, armor: 0, cd: 2.2, wind: 0.6, dmg: 6, tgt: 'front', scale: 1 },
  beetle: { name: 'Rustshell Beetle', role: 'Armored melee', hp: 80, armor: 3, cd: 2.4, wind: 0.5, dmg: 9, tgt: 'front', scale: 1 },
  spitter: { name: 'Pinecap Spitter', role: 'Ranged attacker', hp: 45, armor: 0, cd: 3, wind: 0.8, dmg: 10, tgt: 'back', scale: 1 },
  boar: { name: 'Thornback Boar', role: 'Stage boss', hp: 650, armor: 0, cd: 2.6, wind: 0.4, dmg: 7, tgt: 'front', scale: 1.5, boss: true, charge: { first: 6, every: 8, wind: 1.4, dmg: 55 } },
  bogtoad: { name: 'Bog Toad', role: 'Pack melee', hp: 70, armor: 1, cd: 2.5, wind: 0.55, dmg: 8, tgt: 'front', scale: 1.05 },
  reedwisp: { name: 'Reed Wisp', role: 'Ranged attacker', hp: 40, armor: 0, cd: 3, wind: 0.8, dmg: 9, tgt: 'back', scale: 1 },
  mossturtle: { name: 'Moss-shell Turtle', role: 'Armored melee', hp: 110, armor: 3, cd: 2.8, wind: 0.6, dmg: 10, tgt: 'front', scale: 1.1 },
  bogking: { name: 'Bog King', role: 'Stage boss', hp: 800, armor: 1, cd: 2.6, wind: 0.45, dmg: 12, tgt: 'front', scale: 1.6, boss: true, charge: { first: 6, every: 8, wind: 1.4, dmg: 55 } },
  frostwolf: { name: 'Frost Wolf', role: 'Pack melee', hp: 36, armor: 0, cd: 2, wind: 0.55, dmg: 7, tgt: 'front', scale: 1 },
  icegolem: { name: 'Ice Golem', role: 'Armored melee', hp: 160, armor: 4, cd: 3.2, wind: 0.7, dmg: 13, tgt: 'front', scale: 1.3 },
  frostgiant: { name: 'Frost Giant', role: 'Stage boss · hits all', hp: 1000, armor: 2, cd: 2.8, wind: 0.5, dmg: 7, tgt: 'front', scale: 1.75, boss: true, cleave: 0.4, charge: { first: 6, every: 8, wind: 1.3, dmg: 60 } },
  emberimp: { name: 'Ember Imp', role: 'Ranged attacker', hp: 42, armor: 0, cd: 2.8, wind: 0.8, dmg: 10, tgt: 'back', scale: 0.95 },
  magmacrab: { name: 'Magma Crab', role: 'Armored melee', hp: 120, armor: 4, cd: 2.6, wind: 0.6, dmg: 11, tgt: 'front', scale: 1.15 },
  hornet: { name: 'Thicket Hornet', role: 'Flanker', hp: 24, armor: 0, cd: 1.8, wind: 0.5, dmg: 6, tgt: 'front', hunt: true, scale: 0.95 },
  barkbear: { name: 'Barkbear', role: 'Armored melee', hp: 88, armor: 3, cd: 2.6, wind: 0.55, dmg: 9, tgt: 'front', scale: 1.1 },
  mireadder: { name: 'Mire Adder', role: 'Pack melee', hp: 52, armor: 0, cd: 2.0, wind: 0.5, dmg: 8, tgt: 'front', scale: 1 },
  mistheg: { name: 'Mist Hag', role: 'Ranged attacker', hp: 44, armor: 0, cd: 3, wind: 0.8, dmg: 9, tgt: 'back', scale: 1 },
  rimesprite: { name: 'Rime Sprite', role: 'Ranged attacker', hp: 34, armor: 0, cd: 2.8, wind: 0.75, dmg: 8, tgt: 'back', scale: 0.95 },
  snowyeti: { name: 'Snow Yeti', role: 'Armored melee', hp: 150, armor: 3, cd: 3.0, wind: 0.65, dmg: 13, tgt: 'front', scale: 1.25 },
  cinderbat: { name: 'Cinder Bat', role: 'Flanker', hp: 36, armor: 0, cd: 1.9, wind: 0.5, dmg: 10, tgt: 'front', hunt: true, scale: 0.95 },
  sentinel: { name: 'Obsidian Sentinel', role: 'Armored melee', hp: 130, armor: 4, cd: 2.8, wind: 0.65, dmg: 12, tgt: 'front', scale: 1.25 },
  stormdrake: { name: 'Storm Drake', role: 'Stage boss · hits all', hp: 1200, armor: 1, cd: 2.4, wind: 0.45, dmg: 8.6, tgt: 'front', scale: 1.8, boss: true, cleave: 0.35, charge: { first: 6, every: 8, wind: 1.3, dmg: 58 } },
  /* Goblin series (Goblin Warrens). Tricks: the scrappers come in swarms, the shaman heals the others (heal: every N seconds, mult x its own max HP), the king calls a war cry (cry: at = health shares, everyone acts haste x faster for dur seconds). */
  gscrapper: { name: 'Goblin Scrapper', role: 'Swarm fighter', hp: 30, armor: 0, cd: 1.9, wind: 0.5, dmg: 6, tgt: 'front', scale: 0.95 },
  garcher: { name: 'Goblin Archer', role: 'Ranged attacker', hp: 36, armor: 0, cd: 2.8, wind: 0.75, dmg: 9, tgt: 'back', scale: 0.95 },
  gshaman: { name: 'Goblin Shaman', role: 'Healer', hp: 48, armor: 0, cd: 3.2, wind: 0.8, dmg: 8, tgt: 'back', scale: 1, heal: { every: 4.5, mult: 0.1 } },
  gking: { name: 'Goblin King', role: 'Stage boss', hp: 900, armor: 1, cd: 2.4, wind: 0.45, dmg: 11, tgt: 'front', scale: 1.6, boss: true, charge: { first: 7, every: 9, wind: 1.4, dmg: 55 }, cry: { at: [0.5], haste: 1.5, dur: 8 } },
  /* Orc series (Orc Highlands). Tricks: the berserker gets faster when hurt (rage: below this health share it acts 1.6x faster), the warlord's war cries speed up the whole warband. */
  ogrunt: { name: 'Orc Grunt', role: 'Armored melee', hp: 90, armor: 2, cd: 2.5, wind: 0.55, dmg: 11, tgt: 'front', scale: 1.15 },
  oberserker: { name: 'Orc Berserker', role: 'Frenzied melee', hp: 70, armor: 0, cd: 1.9, wind: 0.5, dmg: 12, tgt: 'front', scale: 1.1, rage: 0.5 },
  obrute: { name: 'Orc Brute', role: 'Heavy tank', hp: 190, armor: 4, cd: 3.2, wind: 0.7, dmg: 14, tgt: 'front', scale: 1.35 },
  owarlord: { name: 'Orc Warlord', role: 'Stage boss · hits all', hp: 1300, armor: 2, cd: 2.6, wind: 0.5, dmg: 7.5, tgt: 'front', scale: 1.85, boss: true, cleave: 0.4, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, cry: { at: [0.7, 0.35], haste: 1.4, dur: 7 } },
  /* Dune series (Sunscorch Dunes). Tricks: the scorpion's sting poisons (up to 3 stacks, a heal cleans it), the Sand Tyrant digs under the sand (burrow: it cannot be hit, then erupts under a back-line hero). */
  sandjackal: { name: 'Sand Jackal', role: 'Flanker', hp: 46, armor: 0, cd: 1.8, wind: 0.5, dmg: 10, tgt: 'front', hunt: true, scale: 1 },
  dunescorpion: { name: 'Dune Scorpion', role: 'Armored melee', hp: 125, armor: 3, cd: 2.7, wind: 0.6, dmg: 11, tgt: 'front', scale: 1.2, poison: { max: 3, dur: 4, share: 0.06 } },
  dustwraith: { name: 'Dust Wraith', role: 'Ranged attacker', hp: 50, armor: 0, cd: 3, wind: 0.8, dmg: 12, tgt: 'back', scale: 1.05 },
  sandtyrant: { name: 'Sand Tyrant', role: 'Stage boss', hp: 1500, armor: 2, cd: 2.5, wind: 0.5, dmg: 16, tgt: 'front', scale: 1.9, boss: true, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, burrow: { first: 8, every: 9, dur: 2, mult: 1.6 } },
  /* Storm series (Stormcoast). Tricks: the siren's song drenches (the hit hero attacks 25% slower for 4 s), the Tidal Kraken's tentacles hit two heroes and drench both. */
  brinecrab: { name: 'Brine Crab', role: 'Armored melee', hp: 135, armor: 3, cd: 2.7, wind: 0.6, dmg: 12, tgt: 'front', scale: 1.15 },
  gullraider: { name: 'Gull Raider', role: 'Flanker', hp: 40, armor: 0, cd: 1.6, wind: 0.45, dmg: 10, tgt: 'front', hunt: true, scale: 1 },
  siren: { name: 'Siren', role: 'Ranged attacker', hp: 52, armor: 0, cd: 3, wind: 0.8, dmg: 12, tgt: 'back', scale: 1.05, drench: { dur: 4, slow: 0.25 } },
  tidalkraken: { name: 'Tidal Kraken', role: 'Stage boss', hp: 1700, armor: 2, cd: 2.4, wind: 0.5, dmg: 17, tgt: 'front', scale: 1.9, boss: true, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, drench: { dur: 4, slow: 0.25 }, sweep: 0.6 },
  /* Grave series (Gravewood). Tricks: the bone walker falls once and gets up again (rise: back at 30% health after 3 s), the ghost's hits ignore half the armor (pierceArmor 0.5), the Hollow Lich raises two bone walkers at 70% and 35% health (summon). */
  bonewalker: { name: 'Bone Walker', role: 'Pack melee', hp: 70, armor: 1, cd: 2.2, wind: 0.55, dmg: 11, tgt: 'front', scale: 1.05, rise: { hp: 0.3, delay: 3 } },
  wailingghost: { name: 'Wailing Ghost', role: 'Ranged attacker', hp: 55, armor: 0, cd: 3, wind: 0.8, dmg: 13, tgt: 'back', scale: 1.1, pierceArmor: 0.5 },
  graveknight: { name: 'Grave Knight', role: 'Heavy tank', hp: 200, armor: 5, cd: 3.2, wind: 0.7, dmg: 15, tgt: 'front', scale: 1.35 },
  hollowlich: { name: 'Hollow Lich', role: 'Stage boss', hp: 1800, armor: 2, cd: 2.5, wind: 0.5, dmg: 17, tgt: 'front', scale: 1.9, boss: true, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, summon: { at: [0.7, 0.35], mon: 'bonewalker', n: 2, say: 'Arise!' } },
  /* Crystal series (Amethyst Deep). Tricks: the Crystal Golem starts with a crystal shield (soaks 25% of its health and throws 15% of that back at the front hero), the Prism Colossus starts with one and grows two more at 66% and 33% health. */
  geodebeetle: { name: 'Geode Beetle', role: 'Armored melee', hp: 150, armor: 4, cd: 2.7, wind: 0.6, dmg: 13, tgt: 'front', scale: 1.1 },
  glowbat: { name: 'Glow Bat', role: 'Flanker', hp: 48, armor: 0, cd: 1.6, wind: 0.45, dmg: 11, tgt: 'front', hunt: true, scale: 1 },
  crystalgolem: { name: 'Crystal Golem', role: 'Heavy tank', hp: 210, armor: 5, cd: 3.2, wind: 0.7, dmg: 16, tgt: 'front', scale: 1.4, shield: { share: 0.25, reflect: 0.15 } },
  prismcolossus: { name: 'Prism Colossus', role: 'Stage boss · hits all', hp: 2000, armor: 2, cd: 2.5, wind: 0.5, dmg: 10.4, tgt: 'front', scale: 1.95, boss: true, cleave: 0.3, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, shield: { share: 0.2, reflect: 0.15, at: [0.66, 0.33] } },
  /* Foundry series (Clockwork Foundry). Tricks: the Bolt Crusher plates up (armor x2 for 5 s), then vents steam (stands still 1.5 s and takes +30% damage): wait for the vent. The Iron Warden plates up the same way and keeps the boss charge (its stomp). */
  cogdrone: { name: 'Cog Drone', role: 'Pack melee', hp: 55, armor: 1, cd: 1.9, wind: 0.5, dmg: 12, tgt: 'front', scale: 1 },
  steamarcher: { name: 'Steam Archer', role: 'Ranged attacker', hp: 58, armor: 0, cd: 3, wind: 0.8, dmg: 14, tgt: 'back', scale: 1.1 },
  boltcrusher: { name: 'Bolt Crusher', role: 'Heavy tank', hp: 230, armor: 4, cd: 3.2, wind: 0.7, dmg: 17, tgt: 'front', scale: 1.4, plate: { first: 3, every: 4, dur: 5, mult: 2, vent: 1.5, bonus: 0.3 } },
  ironwarden: { name: 'Iron Warden', role: 'Stage boss', hp: 2200, armor: 2, cd: 2.5, wind: 0.5, dmg: 19, tgt: 'front', scale: 1.95, boss: true, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, plate: { first: 6, every: 5, dur: 4, mult: 2, vent: 1.5, bonus: 0.3 } },
  /* Wyrm series (Wyrmspire). Tricks: the Ember Seer heals the dragons around it (heal: every 5 s, 10% of its own max health), the Elder Wyrm breathes fire on the whole party (breath: 1.5 s warning, every 12 s). */
  ashwhelp: { name: 'Ash Whelp', role: 'Flanker', hp: 60, armor: 0, cd: 1.7, wind: 0.45, dmg: 13, tgt: 'front', hunt: true, scale: 1 },
  drakeguard: { name: 'Drake Guard', role: 'Armored melee', hp: 170, armor: 4, cd: 2.7, wind: 0.6, dmg: 15, tgt: 'front', scale: 1.25 },
  emberseer: { name: 'Ember Seer', role: 'Ranged healer', hp: 65, armor: 0, cd: 3, wind: 0.8, dmg: 16, tgt: 'back', scale: 1.1, heal: { every: 5, mult: 0.1 } },
  elderwyrm: { name: 'Elder Wyrm', role: 'Stage boss', hp: 2400, armor: 3, cd: 2.4, wind: 0.5, dmg: 20, tgt: 'front', scale: 2, boss: true, breath: { first: 6, every: 12, wind: 1.5, dmg: 80 } },
  /* Rift series (Starfall Rift, the last region). Tricks: the Rift Stalker blinks to the back line with its first strike (blink), the Star Warden's hit silences one hero (silence: 4 s without skills), the Hollow Star silences the whole party at 50% health (hush) and keeps the boss charge. */
  voidwisp: { name: 'Void Wisp', role: 'Ranged attacker', hp: 62, armor: 0, cd: 3, wind: 0.8, dmg: 17, tgt: 'back', scale: 1.1 },
  riftstalker: { name: 'Rift Stalker', role: 'Pack melee', hp: 72, armor: 0, cd: 1.7, wind: 0.45, dmg: 15, tgt: 'front', scale: 1, blink: true },
  starwarden: { name: 'Star Warden', role: 'Heavy tank', hp: 250, armor: 5, cd: 3.2, wind: 0.7, dmg: 19, tgt: 'front', scale: 1.4, silence: { dur: 4 } },
  hollowstar: { name: 'The Hollow Star', role: 'Stage boss', hp: 2600, armor: 3, cd: 2.4, wind: 0.5, dmg: 22, tgt: 'front', scale: 1.9, boss: true, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, hush: { at: [0.5], dur: 4 }, nova: { at: [0.25], wind: 1.6, dmg: 300 } },
  /* The Wildlight Reach (bonus region after the ending): moonlit glade, sky harbor and a giant hive */
  glowmoth: { name: 'Glow Moth', role: 'Ranged attacker', hp: 65, armor: 0, cd: 3, wind: 0.8, dmg: 16, tgt: 'back', scale: 1.1, drench: { dur: 4, slow: 0.25 } },
  thornstag: { name: 'Thorn Stag', role: 'Armored melee', hp: 190, armor: 3, cd: 2.8, wind: 0.6, dmg: 17, tgt: 'front', scale: 1.3 },
  galeharpy: { name: 'Gale Harpy', role: 'Flanker', hp: 62, armor: 0, cd: 1.7, wind: 0.45, dmg: 14, tgt: 'front', hunt: true, scale: 1.05 },
  cloudgolem: { name: 'Cloud Golem', role: 'Heavy tank', hp: 240, armor: 4, cd: 3.2, wind: 0.7, dmg: 19, tgt: 'front', scale: 1.4 },
  hivedrone: { name: 'Hive Drone', role: 'Pack melee', hp: 72, armor: 1, cd: 1.8, wind: 0.45, dmg: 15, tgt: 'front', scale: 1 },
  amberbeetle: { name: 'Amberback Beetle', role: 'Stage boss', hp: 2700, armor: 3, cd: 2.5, wind: 0.5, dmg: 21, tgt: 'front', scale: 1.9, boss: true, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, plate: { first: 6, every: 6, dur: 4, mult: 2, vent: 1.5, bonus: 0.3 } },
  /* The Raid boss (raid.js only, in no stage): three heads whose bites poison (up to 3 stacks) and a stomp. Pictures: assets/monsters/hydra-*, region art 'raid' in sprites.js. */
  hydra: { name: 'Crownfang Hydra', role: 'Raid boss', hp: 1500, armor: 2, cd: 2.5, wind: 0.5, dmg: 16, tgt: 'front', scale: 1.9, zoom: { phone: 3.4, desk: 3.8, hero: 1.6 }, boss: true, charge: { first: 7, every: 9, wind: 1.3, dmg: 60 }, poison: { max: 3, dur: 4, share: 0.06 } },
};

/* Critical hits. A weapon's crit chance (plus 1% per grade of the best copy) and the monsters' crit chance are rolled on every hit;
   a crit does x1.7 (hero hits) or x1.5 (monster hits, never the telegraphed boss charge). */
const CRIT = { hero: 1.7, mon: 1.5, perGrade: 0.01 };
const WEAPON_CRIT = { sword: 0.06, twin: 0.08, great: 0.10, falchion: 0.08, saber: 0.10, rapier: 0.15, buckler: 0.04,
  bow: 0.08, shortbow: 0.12, longbow: 0.14, crossbow: 0.18, staff: 0.05, heartwood: 0.04, stormstaff: 0.07, frostwand: 0.10,
  pitchfork: 0.05, woodaxe: 0.08, club: 0.06, dagger: 0.15, twindaggers: 0.18, tome: 0.08, grimoire: 0.10, spear: 0.07, halberd: 0.09, wraps: 0.08, gauntlets: 0.10,
  recurve: 0.16, repeater: 0.14, stormbow: 0.12, moonstaff: 0.1, bloomstaff: 0.04, emberstaff: 0.08, shovel: 0.05, hoe: 0.06, scythe: 0.08, mallet: 0.12, maingauche: 0.1, stiletto: 0.17, kukri: 0.22, triple: 0.18, assassin: 0.3, spark: 0.15, frosttome: 0.08, missile: 0.1, tempest: 0.1, solar: 0.12, banner: 0.07, pike: 0.07, trident: 0.09, glaive: 0.09, lance: 0.1, knuckles: 0.08, beads: 0.08, claws: 0.16, thunder: 0.1, sunfist: 0.1, kartar: 0.2, hookkartar: 0.24, splitkartar: 0.22, serratedkartar: 0.2, venomkartar: 0.22, moonkartar: 0.28, shadowkartar: 0.32 };
Object.assign(WEAPON_CRIT, { muramasa: 0.3, gandiva: 0.16, asclepius: 0.05, mjolnir: 0.12, kris: 0.22, voynich: 0.12, gungnir: 0.08, vajra: 0.1, kalifangs: 0.3, excalibur: 0.15, failnaught: 0.2, caduceus: 0.05, goldensickle: 0.1, misericorde: 0.25, thoth: 0.1, gaebolg: 0.1, cestus: 0.12, tigerclaw: 0.35 });
for (const w of Object.keys(WEAPONS)) WEAPONS[w].crit = WEAPON_CRIT[w] || 0.05;
/* Attack pace: the weapon table above is written in the old, quick rhythm (a sword swung every 1.0 s, a dagger every 0.6 s: four heroes hit the same monster 4 to 6 times a second, while monsters act every 2 to 3 s).
   Every weapon is slowed by about ATK_SLOW and every hit made as much bigger, so the damage per second, the power meter, the balance and the crit chances (a crit is rolled per hit, so a crit is a rarer, bigger moment) do not change,
   only the rhythm: a starting sword now swings every 1.5 s, a dagger every 0.9 s. Everything that reads a weapon (heroStats, arena.js, raid.js) uses this table. */
const ATK_SLOW = 1.5, ATK_SLOW_HEAVY = 1.25;          // x1.5 for quick weapons, tapering to x1.25 from a 2 s swing on (a heavy weapon was already slow)
for (const w of Object.values(WEAPONS)) { const f = ATK_SLOW - (ATK_SLOW - ATK_SLOW_HEAVY) * Math.max(0, Math.min(1, (w.int - 1.2) / 0.8)); w.int = Math.round(w.int * f * 1000) / 1000; w.hits = w.hits.map(h => Math.round(h * f * 1000) / 1000); }
/* The quick dash weapons (daggers, kartars, twin blades, hand wraps) still swung every 0.9 to 1.0 s, with a swing picture that lasts 0.67 s (0.95 s for two hands): the hero was in mid-swing about three quarters of the time and looked frantic (Rook, Kaia).
   Every dash weapon quicker than DASH_MIN_INT is slowed to that interval and its hits made as much bigger (same damage per second, the same trick as ATK_SLOW): the starting dagger now swings every 1.25 s and hits 1.4 times harder. */
const DASH_MIN_INT = 1.25;
for (const w of Object.values(WEAPONS)) if (w.dash && w.int < DASH_MIN_INT) { const r = DASH_MIN_INT / w.int; w.int = DASH_MIN_INT; w.hits = w.hits.map(h => Math.round(h * r * 1000) / 1000); }
// every weapon has its own icon now (assets/items/<id>.webp); a weapon without one yet can be given `noicon: true` to show its `pose` weapon's icon, tinted (itemIcon), without requesting the missing file
const MON_CRIT = { brushfang: 0.08, hornet: 0.10, mireadder: 0.08, frostwolf: 0.08, cinderbat: 0.10,
  beetle: 0.04, barkbear: 0.05, mossturtle: 0.04, icegolem: 0.05, snowyeti: 0.06, magmacrab: 0.05, sentinel: 0.05,
  spitter: 0.07, reedwisp: 0.07, mistheg: 0.08, rimesprite: 0.08, emberimp: 0.08,
  boar: 0.08, bogking: 0.08, frostgiant: 0.08, stormdrake: 0.10, sandjackal: 0.10, dunescorpion: 0.05, dustwraith: 0.08, sandtyrant: 0.10, brinecrab: 0.05, gullraider: 0.12, siren: 0.08, tidalkraken: 0.08, bonewalker: 0.06, wailingghost: 0.08, graveknight: 0.05, hollowlich: 0.08, geodebeetle: 0.05, glowbat: 0.12, crystalgolem: 0.05, prismcolossus: 0.08, cogdrone: 0.08, steamarcher: 0.08, boltcrusher: 0.05, ironwarden: 0.08, ashwhelp: 0.10, drakeguard: 0.05, emberseer: 0.08, elderwyrm: 0.08, voidwisp: 0.08, riftstalker: 0.12, starwarden: 0.05, hollowstar: 0.08,
  glowmoth: 0.08, thornstag: 0.05, galeharpy: 0.12, cloudgolem: 0.05, hivedrone: 0.08, amberbeetle: 0.08 };
for (const m of Object.keys(MON)) MON[m].crit = MON_CRIT[m] || 0.05;

/* Regions: each has its own painted map. pins are the stage signposts (x, y as fractions of the map), towerPos is where
   the boss's watchtower stands. A region opens when the previous region's boss is beaten. */
const REGIONS = [
  { id: 'vale', name: 'Pinewood Vale', stages: ['path', 'hollow', 'crossing'], tower: 'crossing', map: 'map/map.jpg',
    pins: [[0.25, 0.72], [0.458, 0.667], [0.661, 0.6]], towerPos: [0.889, 0.367], home: 'Village' },
  { id: 'mire', name: 'Mirewood', stages: ['mirewood', 'causeway', 'toadking'], tower: 'toadking', map: 'map/mire.jpg',
    pins: [[0.22, 0.72], [0.47, 0.63], [0.70, 0.55]], towerPos: [0.90, 0.38] },
  { id: 'frost', name: 'Frostpeak', stages: ['frostfall', 'glimmer', 'rimecrown'], tower: 'rimecrown', map: 'map/frost.jpg',
    pins: [[0.20, 0.70], [0.45, 0.62], [0.70, 0.50]], towerPos: [0.90, 0.32] },
  { id: 'ember', name: 'Emberwaste', stages: ['cinder', 'quarry', 'magmagate', 'skyreach'], tower: 'skyreach', map: 'map/ember.jpg',
    pins: [[0.14, 0.74], [0.34, 0.64], [0.55, 0.56], [0.76, 0.46]], towerPos: [0.92, 0.34] },
  { id: 'warrens', name: 'Goblin Warrens', stages: ['scrapheap', 'gobmines', 'kinghall'], tower: 'kinghall', map: 'map/warrens.jpg',
    pins: [[0.20, 0.72], [0.46, 0.62], [0.72, 0.50]], towerPos: [0.90, 0.34] },
  { id: 'highlands', name: 'Orc Highlands', stages: ['ridge', 'warcamp', 'throne'], tower: 'throne', map: 'map/highlands.jpg',
    pins: [[0.18, 0.74], [0.44, 0.64], [0.70, 0.52]], towerPos: [0.91, 0.33] },
  { id: 'dunes', name: 'Sunscorch Dunes', stages: ['drywash', 'obelisk', 'glassflats', 'buriedgate', 'tyrantpit'], tower: 'tyrantpit', map: 'map/dunes.jpg',
    pins: [[0.14, 0.76], [0.32, 0.68], [0.50, 0.59], [0.68, 0.50], [0.84, 0.42]], towerPos: [0.92, 0.34], exactPins: true },       // exactPins: the five signposts stand on the measured clear spots of the painted road
  { id: 'storm', name: 'Stormcoast', stages: ['wreckbeach', 'lighthouse', 'smugglers', 'tidecave', 'krakenmaw'], tower: 'krakenmaw', map: 'map/storm.jpg',
    pins: [[0.13, 0.74], [0.31, 0.65], [0.50, 0.62], [0.69, 0.53], [0.85, 0.44]], towerPos: [0.92, 0.36], exactPins: true },
  { id: 'grave', name: 'Gravewood', stages: ['coldlanterns', 'chapelyard', 'hollowcrypt', 'boneorchard', 'mausoleum'], tower: 'mausoleum', map: 'map/gravewood.jpg',
    pins: [[0.12, 0.70], [0.30, 0.62], [0.49, 0.66], [0.68, 0.55], [0.84, 0.46]], towerPos: [0.92, 0.38], exactPins: true },
  { id: 'amethyst', name: 'Amethyst Deep', stages: ['glowvein', 'echohall', 'mirrorlake', 'geodecathedral', 'prismheart'], tower: 'prismheart', map: 'map/amethyst.jpg',
    pins: [[0.10, 0.68], [0.27, 0.60], [0.46, 0.65], [0.65, 0.53], [0.82, 0.45]], towerPos: [0.91, 0.36], exactPins: true, dropGrade: 5 },       // dropGrade 5: the Amethyst Deep, Foundry, Wyrmspire and Starfall Rift drop Mythic copies (Legendary is grade 4)
  { id: 'foundry', name: 'Clockwork Foundry', stages: ['scrapgate', 'boilerhall', 'gearwalk', 'assemblyline', 'wardensforge'], tower: 'wardensforge', map: 'map/foundry.jpg',
    pins: [[0.11, 0.72], [0.29, 0.64], [0.47, 0.68], [0.67, 0.57], [0.83, 0.47]], towerPos: [0.92, 0.39], exactPins: true, dropGrade: 5 },
  { id: 'wyrmspire', name: 'Wyrmspire', stages: ['scorchedstair', 'nestledge', 'bonebridge', 'hoardcavern', 'wyrmroost'], tower: 'wyrmroost', map: 'map/wyrmspire.jpg',
    pins: [[0.12, 0.71], [0.30, 0.63], [0.48, 0.67], [0.66, 0.55], [0.83, 0.46]], towerPos: [0.92, 0.37], exactPins: true, dropGrade: 5 },
  { id: 'starfall', name: 'Starfall Rift', stages: ['shatteredlanding', 'fallinggarden', 'mirrorbridge', 'eventedge', 'starheart'], tower: 'starheart', map: 'map/starfall.jpg',
    pins: [[0.10, 0.70], [0.28, 0.62], [0.47, 0.66], [0.65, 0.54], [0.82, 0.45]], towerPos: [0.91, 0.36], exactPins: true, dropGrade: 5 },
  /* The last region, open after The Hollow Star (three stages, the Amberback Beetle last, whose first clear is the ending): not part of the story's watchtowers (STORY_REGIONS). */
  { id: 'wilds', name: 'Wildlight Reach', stages: ['moonglade', 'skyharbor', 'honeyhollow'], tower: 'honeyhollow', map: 'map/wilds.jpg', bonus: true,
    pins: [[0.15, 0.70], [0.45, 0.60], [0.74, 0.52]], towerPos: [0.91, 0.38], exactPins: true, dropGrade: 5 },
];
const STORY_REGIONS = REGIONS.filter(r => !r.bonus);          // the regions of the story (the ending counts their watchtowers)

/* Stage power = monster HP and damage multipliers (armor scales with damage); rec = the hero level the area is balanced for
   (a party with that level, a weapon grade that fits the region, and its skills win comfortably). */
const STAGES = [
  { id: 'path', name: 'Pinewood Path', region: 'vale', req: null, enemies: ['brushfang', 'brushfang', 'hornet', 'hornet'],
    waves: { 1: ['brushfang', 'brushfang'], 2: ['brushfang', 'brushfang', 'brushfang'] },      // fewer monsters for a party of 1 or 2
    blurb: 'A pack of Brushfangs. Best for farming gold.', farm: { gold: 4, lumber: 0.3 }, best: 'Gold',
    first: { gold: 60, lumber: 5 }, drops: [['sword', 3], ['bow', 3], ['staff', 3], ['twin', 1], ['shortbow', 1], ['falchion', 1], ['pitchfork', 1], ['club', 1], ['dagger', 1], ['wraps', 1]], dropGrade: 0, repeat: { gold: 12, lumber: 0 }, sky: ['#2d5a45', '#14301f'],
    power: { hp: 1, dmg: 1 }, rec: 1 },
  { id: 'hollow', name: 'Ironroot Hollow', region: 'vale', req: 'path', enemies: ['beetle', 'barkbear', 'spitter'],
    waves: { 1: ['beetle', 'spitter'] },
    blurb: 'Rustshell Beetles screen a Pinecap Spitter. Best for farming lumber.', farm: { gold: 1.5, lumber: 1.5 }, best: 'Lumber',
    first: { gold: 120, lumber: 10 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 2], ['great', 1.5], ['heartwood', 1], ['saber', 1], ['longbow', 1], ['woodaxe', 1], ['tome', 1], ['spear', 1]], dropGrade: 0, repeat: { gold: 15, lumber: 1 }, sky: ['#27495a', '#102430'],
    power: { hp: 1, dmg: 1 }, rec: 2 },
  { id: 'crossing', name: 'Thornback Crossing', region: 'vale', req: 'hollow', enemies: ['boar'], boss: true,
    blurb: 'The Thornback Boar fights alone. Defeat it to relight the watchtower and open the next road.',
    farm: { gold: 6, lumber: 2.5 }, best: 'Gold + lumber',
    first: { gold: 300, lumber: 20, tower: true }, drops: [['twin', 2], ['great', 2], ['sword', 1], ['bow', 1], ['staff', 1], ['buckler', 1.5], ['rapier', 1], ['twindaggers', 1], ['halberd', 0.5]], dropGrade: 0, repeat: { gold: 40, lumber: 3 }, sky: ['#5a4a3a', '#2a1f17'],
    power: { hp: 1, dmg: 1 }, rec: 4 },
  { id: 'mirewood', name: 'Mirewood Edge', region: 'mire', req: 'crossing', enemies: ['bogtoad', 'mireadder', 'mireadder', 'reedwisp'],
    blurb: 'Bog Toads lurk in the reeds while a Reed Wisp lights their way.', farm: { gold: 7, lumber: 4.4 }, best: 'Lumber',
    first: { gold: 465, lumber: 30 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 2], ['great', 1.5], ['falchion', 1.5], ['shortbow', 1.5], ['heartwood', 1.5], ['pitchfork', 1.5], ['dagger', 1.5], ['wraps', 1.5], ['tome', 1.5]], dropGrade: 1, repeat: { gold: 60, lumber: 4 }, sky: ['#2f5a48','#12281f'],
    power: { hp: 3.18, dmg: 2.3, arm: 1.55 }, rec: 6 },
  { id: 'causeway', name: 'Sunken Causeway', region: 'mire', req: 'mirewood', enemies: ['mossturtle', 'mossturtle', 'reedwisp', 'mistheg'],
    blurb: 'Moss-shell Turtles guard a drowned stone road, with Reed Wisps drifting above it.', farm: { gold: 15.8, lumber: 3.9 }, best: 'Gold',
    first: { gold: 721, lumber: 45 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 2], ['great', 2], ['saber', 1.5], ['longbow', 1.5], ['stormstaff', 1], ['club', 1.5], ['spear', 1.5], ['woodaxe', 1.5]], dropGrade: 1, repeat: { gold: 90, lumber: 6 }, sky: ['#31584a','#14291f'],
    power: { hp: 3.27, dmg: 2.1, arm: 2.01 }, rec: 8 },
  { id: 'toadking', name: 'Toadking\'s Hollow', region: 'mire', req: 'causeway', enemies: ['bogking'], boss: true,
    blurb: 'The Bog King squats on his root throne. Defeat him to relight the Mirewood watchtower.', farm: { gold: 18.3, lumber: 6.9 }, best: 'Gold + lumber',
    first: { gold: 2234, lumber: 135, tower: true }, drops: [['sword', 1], ['bow', 1.5], ['staff', 1.5], ['twin', 2], ['great', 2.5], ['buckler', 2], ['crossbow', 1.5], ['rapier', 1.5], ['twindaggers', 2], ['grimoire', 1.5], ['gauntlets', 1.5], ['halberd', 1.5]], dropGrade: 1, repeat: { gold: 135, lumber: 8 }, sky: ['#3a4a2c','#17200f'],
    power: { hp: 3.63, dmg: 2.08, arm: 2.27 }, rec: 10 },
  { id: 'frostfall', name: 'Frostfall Pass', region: 'frost', req: 'toadking', enemies: ['frostwolf', 'frostwolf', 'frostwolf', 'rimesprite'],
    blurb: 'A Frost Wolf pack hunts through the snowy mountain pass.', farm: { gold: 33.2, lumber: 7.7 }, best: 'Gold',
    first: { gold: 1732, lumber: 101 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 2], ['great', 2], ['saber', 1.5], ['shortbow', 1.5], ['frostwand', 2], ['dagger', 2], ['tome', 2], ['wraps', 2], ['spear', 2]], dropGrade: 2, repeat: { gold: 203, lumber: 12 }, sky: ['#3f5f86','#16243a'],
    power: { hp: 9.37, dmg: 4.45, arm: 3.41 }, rec: 12 },
  { id: 'glimmer', name: 'Glimmer Cavern', region: 'frost', req: 'frostfall', enemies: ['icegolem', 'snowyeti', 'frostwolf'],
    blurb: 'Ice Golems stand guard among glowing crystals, with a Frost Wolf at their heels.', farm: { gold: 30.8, lumber: 16.8 }, best: 'Lumber',
    first: { gold: 2684, lumber: 152 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 2.5], ['great', 2], ['rapier', 1.5], ['crossbow', 1.5], ['frostwand', 2], ['stormstaff', 1.5], ['woodaxe', 2], ['twindaggers', 2], ['halberd', 1.5]], dropGrade: 2, repeat: { gold: 304, lumber: 16 }, sky: ['#2c4e86','#101a3a'],
    power: { hp: 6.62, dmg: 3.15, arm: 3.77 }, rec: 14 },
  { id: 'rimecrown', name: 'Rimecrown Summit', region: 'frost', req: 'glimmer', enemies: ['frostgiant'], boss: true,
    blurb: 'The Frost Giant rules the frozen peak, and every swing of his club hits your whole party. Defeat him to relight the Frostpeak watchtower.', farm: { gold: 55.8, lumber: 18.8 }, best: 'Gold + lumber',
    first: { gold: 8320, lumber: 456, tower: true }, drops: [['sword', 1], ['bow', 1.5], ['staff', 1.5], ['twin', 2], ['great', 3], ['buckler', 2], ['longbow', 2], ['stormstaff', 2], ['heartwood', 1.5], ['grimoire', 2], ['gauntlets', 2], ['halberd', 2], ['twindaggers', 2]], dropGrade: 2, repeat: { gold: 456, lumber: 23 }, sky: ['#4a5f86','#1a2038'],
    power: { hp: 5.07, dmg: 2.8, arm: 4.55 }, rec: 16 },
  { id: 'cinder', name: 'Cinder Fields', region: 'ember', req: 'rimecrown', enemies: ['cinderbat', 'cinderbat', 'emberimp', 'magmacrab'],
    blurb: 'Ember Imps hurl fire across the ashen plain while a Magma Crab blocks the road.', farm: { gold: 101.1, lumber: 21.1 }, best: 'Gold',
    first: { gold: 6448, lumber: 342 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 2.5], ['great', 2], ['falchion', 2], ['crossbow', 1.5], ['stormstaff', 2], ['pitchfork', 2], ['club', 2], ['dagger', 2], ['tome', 2], ['spear', 2], ['wraps', 2]], dropGrade: 3, repeat: { gold: 683, lumber: 32 }, sky: ['#6a3a2c','#241210'],
    power: { hp: 18.04, dmg: 6.26, arm: 6.13 }, rec: 18 },
  { id: 'quarry', name: 'Ashen Quarry', region: 'ember', req: 'cinder', enemies: ['magmacrab', 'sentinel', 'emberimp', 'emberimp'],
    blurb: 'Magma Crabs have claimed the old obsidian quarry, guarded by Ember Imps.', farm: { gold: 93.8, lumber: 46.1 }, best: 'Lumber',
    first: { gold: 9995, lumber: 513 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 2.5], ['great', 2.5], ['buckler', 2], ['longbow', 2], ['heartwood', 2], ['rapier', 1.5], ['woodaxe', 2], ['twindaggers', 2], ['gauntlets', 2], ['halberd', 2]], dropGrade: 3, repeat: { gold: 1025, lumber: 44 }, sky: ['#5a3830','#1c1012'],
    power: { hp: 13.84, dmg: 4.4, arm: 7.23 }, rec: 20 },
  { id: 'magmagate', name: 'Magma Gate', region: 'ember', req: 'quarry', enemies: ['sentinel', 'magmacrab', 'magmacrab', 'emberimp'],
    blurb: 'A claw-clacking pack of Magma Crabs holds the ancient gate over the lava.', farm: { gold: 212.5, lumber: 41.3 }, best: 'Gold',
    first: { gold: 15492, lumber: 769 }, drops: [['sword', 2], ['bow', 2], ['staff', 2], ['twin', 3], ['great', 3], ['saber', 2], ['crossbow', 2], ['frostwand', 2], ['falchion', 2], ['grimoire', 2], ['halberd', 2], ['gauntlets', 2], ['twindaggers', 2], ['woodaxe', 2]], dropGrade: 3, repeat: { gold: 1538, lumber: 62 }, sky: ['#7a3a22','#26100a'],
    power: { hp: 14.86, dmg: 4.72, arm: 7.76 }, rec: 22 },
  { id: 'skyreach', name: 'Skyreach Spire', region: 'ember', req: 'magmagate', enemies: ['stormdrake'], boss: true,
    blurb: 'The Storm Drake circles the last spire, and its lightning tail sweeps the whole party. Defeat it to light the final watchtower.', farm: { gold: 246.5, lumber: 72.3 }, best: 'Gold + lumber',
    first: { gold: 48025, lumber: 2307, tower: true }, drops: [['sword', 1], ['bow', 1.5], ['staff', 1.5], ['twin', 3], ['great', 3.5], ['rapier', 2], ['buckler', 2.5], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3]], dropGrade: 3, repeat: { gold: 2307, lumber: 87 }, sky: ['#3a3f5a','#14162a'],
    power: { hp: 10.22, dmg: 3.88, arm: 9.29 }, rec: 25 },
  /* Sunscorch Dunes (rec 39-43): the same method; they need Legendary weapons and plate (4 heroes with Legendary gear at rec: drywash 100%, obelisk 65%, glass flats 90%, buried gate 67%, Tyrant 87% health left in 230 s; Epic gear only wins Dry Wash). The Tyrant's burrow eruption one-shots a back-line hero above dmg 19, so its dmg stays at 18.
   Stormcoast (rec 45-49), same method (4 heroes, Legendary weapons + Legendary plate at rec, health left / fight length): Wreck Beach 61-97% / 85 s, Lighthouse Stair 60-95% / 77 s, Smugglers' Cove 56-75% / 60 s, Tide Cave 48-86% / 55 s, Kraken's Maw 78-91% / 243 s (two levels under rec: 65-79%); Epic gear loses even the first stage. The numbers are steep: a few points of dmg turn a win with half health into a wipe, so change them in small steps.
   Gravewood (rec 51-55), same method: Cold Lanterns 67-88% health left / 70 s, Chapel Yard 65-79% / 52 s, Hollow Crypt 96-100% / 90 s (the Grave Knight's armor makes it long, not dangerous), Bone Orchard 53-77% / 65 s, Lich's Mausoleum 58-94% / 210 s (two levels under rec 65-96%); Epic gear loses even the first stage. The ghosts' hits ignore half the armor, so a back-line hero dying is what turns a win into a wipe: change dmg in small steps.
   Goblin Warrens and Orc Highlands: power first = stage total HP and team damage rate divided by the monsters' base values, arm about 0.36 x rec, then tuned by stepped simulations
   (4 heroes at rec with grade 3 / 4 weapons: every stage is won with 60-100% health left, 3 levels under rec it often loses; see wildlight-balance). */
  { id: 'scrapheap', name: 'Scrapheap Trail', region: 'warrens', req: 'skyreach', enemies: ['gscrapper', 'gscrapper', 'gscrapper', 'garcher'],
    blurb: 'Goblin Scrappers swarm out of the junk heaps while an Archer picks targets from a rusty roof.', farm: { gold: 280, lumber: 82 }, best: 'Gold + lumber',
    first: { gold: 21000, lumber: 1000 }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 3, repeat: { gold: 2700, lumber: 100 }, sky: ['#5a4a2a', '#1c160c'],
    power: { hp: 78.6, dmg: 7.1, arm: 9.72 }, rec: 27 },
  { id: 'gobmines', name: 'Glowcap Mines', region: 'warrens', req: 'scrapheap', enemies: ['gscrapper', 'gscrapper', 'garcher', 'gshaman'],
    blurb: 'A mushroom-lit goblin mine: the Shaman heals the pack, so silence it first.', farm: { gold: 320, lumber: 94 }, best: 'Gold + lumber',
    first: { gold: 28000, lumber: 1300 }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 3, repeat: { gold: 3300, lumber: 120 }, sky: ['#2c5a3a', '#0e1c14'],
    power: { hp: 62, dmg: 7.2, arm: 10.44 }, rec: 29 },
  { id: 'kinghall', name: "Goblin King's Hall", region: 'warrens', req: 'gobmines', enemies: ['gking', 'gshaman', 'gscrapper'], boss: true,
    blurb: 'The Goblin King rules a hall of loot. His war cry whips the whole warren into a frenzy.', farm: { gold: 360, lumber: 106 }, best: 'Gold + lumber',
    first: { gold: 90000, lumber: 4200, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 3, repeat: { gold: 4000, lumber: 150 }, sky: ['#4a3a2a', '#150f0a'],
    power: { hp: 18.9, dmg: 8.6, arm: 11.16 }, rec: 31 },
  { id: 'ridge', name: "Raider's Ridge", region: 'highlands', req: 'kinghall', enemies: ['ogrunt', 'ogrunt', 'oberserker', 'oberserker'],
    blurb: 'Orc raiders hold the ridge. A Berserker fights faster the more it bleeds.', farm: { gold: 420, lumber: 124 }, best: 'Gold + lumber',
    first: { gold: 40000, lumber: 1900 }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 4800, lumber: 170 }, sky: ['#5a3a30', '#1c0f0c'],
    power: { hp: 45, dmg: 3.5, arm: 11.88 }, rec: 33 },
  { id: 'warcamp', name: 'Warcamp Gate', region: 'highlands', req: 'ridge', enemies: ['ogrunt', 'oberserker', 'obrute', 'ogrunt'],
    blurb: 'Drums thunder behind the gate of the orc war camp. A Brute stands in the way.', farm: { gold: 480, lumber: 141 }, best: 'Gold + lumber',
    first: { gold: 54000, lumber: 2500 }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 5800, lumber: 200 }, sky: ['#6a2c22', '#1e0c08'],
    power: { hp: 31, dmg: 5.2, arm: 12.6 }, rec: 35 },
  { id: 'throne', name: "Warlord's Throne", region: 'highlands', req: 'warcamp', enemies: ['owarlord', 'obrute', 'oberserker'], boss: true,
    blurb: 'The Orc Warlord calls war cry after war cry, and his axe sweeps everyone. Break his warband to light the last watchtower.', farm: { gold: 540, lumber: 159 }, best: 'Gold + lumber',
    first: { gold: 170000, lumber: 8000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 7000, lumber: 250 }, sky: ['#5a2a2a', '#180a0a'],
    power: { hp: 17.3, dmg: 6.3, arm: 13.32 }, rec: 37 },
  { id: 'tyrantpit', name: "Sand Tyrant's Pit", region: 'dunes', req: 'buriedgate', enemies: ['sandtyrant', 'sandjackal', 'sandjackal'], boss: true,
    blurb: 'The Sand Tyrant digs under the dunes and erupts beneath your back line. Defeat it to light the watchtower of the Sunscorch Dunes.', farm: { gold: 820, lumber: 240 }, best: 'Gold + lumber',
    first: { gold: 400000, lumber: 17500, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 12500, lumber: 390 }, sky: ['#6a4a22', '#241508'],
    power: { hp: 19, dmg: 18, arm: 16.5 }, rec: 43 },
  { id: 'krakenmaw', name: "Kraken's Maw", region: 'storm', req: 'tidecave', enemies: ['tidalkraken', 'siren'], boss: true,
    blurb: 'The Tidal Kraken rises from the whirlpool: its tentacles hit two heroes at once and soak them, slowing their attacks. Defeat it to light the Stormcoast watchtower.', farm: { gold: 1230, lumber: 350 }, best: 'Gold + lumber',
    first: { gold: 1000000, lumber: 40000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 22000, lumber: 640 }, sky: ['#2a4a52', '#0c1a20'],
    power: { hp: 19, dmg: 14, arm: 17.5 }, rec: 49 },
  { id: 'mausoleum', name: "Lich's Mausoleum", region: 'grave', req: 'boneorchard', enemies: ['hollowlich', 'wailingghost'], boss: true,
    blurb: 'The Hollow Lich raises Bone Walkers twice during the fight, and a fallen Bone Walker gets up once more. Burst the pack down, then the Lich. Defeat it to light the Gravewood watchtower.', farm: { gold: 1750, lumber: 500 }, best: 'Gold + lumber',
    first: { gold: 2400000, lumber: 90000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 40000, lumber: 1050 }, sky: ['#3a2a52', '#120c1c'],
    power: { hp: 19, dmg: 12.5, arm: 19.5 }, rec: 55 },
  { id: 'prismheart', name: 'Prism Heart', region: 'amethyst', req: 'geodecathedral', enemies: ['prismcolossus', 'glowbat'], boss: true,
    blurb: 'The Prism Colossus wears a crystal shield that throws damage back, and grows a new one at two thirds and one third of its health. Break the shield with a big hit, then strike; its blows reach the whole party. Defeat it to light the Amethyst Deep watchtower.', farm: { gold: 2500, lumber: 700 }, best: 'Gold + lumber',
    first: { gold: 5700000, lumber: 200000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2.5], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2.5], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 72000, lumber: 1700 }, sky: ['#3a1f5e', '#12081f'],
    power: { hp: 14, dmg: 16, arm: 20.5 }, rec: 61 },
  { id: 'wardensforge', name: "Warden's Forge", region: 'foundry', req: 'assemblyline', enemies: ['ironwarden', 'steamarcher'], boss: true,
    blurb: 'The Iron Warden plates itself in steel (double armor), then vents steam and stands still: wait for the vent, then strike. Its stomp hits the whole party. Defeat it to light the Clockwork Foundry watchtower.', farm: { gold: 3500, lumber: 950 }, best: 'Gold + lumber',
    first: { gold: 13500000, lumber: 440000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2.5], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2.5], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 130000, lumber: 2700 }, sky: ['#4a2a18', '#1a0e08'],
    power: { hp: 20, dmg: 27, arm: 21.5 }, rec: 67 },
  { id: 'wyrmroost', name: "Wyrm's Roost", region: 'wyrmspire', req: 'wardensforge', enemies: ['elderwyrm', 'emberseer'], boss: true,
    blurb: 'The Elder Wyrm warns for a moment, then breathes fire on your whole party every twelve seconds, and its Ember Seer heals it. Keep your health up and break the Seer first. Defeat it to light the Wyrmspire watchtower.', farm: { gold: 5000, lumber: 1300 }, best: 'Gold + lumber',
    first: { gold: 32000000, lumber: 1000000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2.5], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2.5], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 230000, lumber: 4000 }, sky: ['#3a1018', '#12060a'],
    power: { hp: 20, dmg: 27, arm: 22.5 }, rec: 73 },
  { id: 'starheart', name: 'The Hollow Star', region: 'starfall', req: 'wyrmroost', enemies: ['hollowstar', 'voidwisp'], boss: true,
    blurb: 'The Hollow Star charges like the old bosses and, at half health, silences your whole party for a few seconds: save your skills for after the silence. Defeat it to light the last watchtower of the Starfall Rift.', farm: { gold: 7000, lumber: 1800 }, best: 'Gold + lumber',
    first: { gold: 77000000, lumber: 2400000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2.5], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2.5], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 410000, lumber: 6000 }, sky: ['#0a1430', '#03060f'],
    power: { hp: 20, dmg: 23, arm: 23.5 }, rec: 79 },
  { id: 'honeyhollow', name: 'Honeycomb Hollow', region: 'wilds', req: 'skyharbor', enemies: ['amberbeetle', 'hivedrone'], boss: true,
    blurb: 'The Amberback Beetle guards the giant hive. Now and then its amber shell plates over (armor doubles): wait for it to vent, then hit it hard. Defeat it to light the watchtower of the Wildlight Reach.', farm: { gold: 9700, lumber: 2480 }, best: 'Gold + lumber',
    first: { gold: 161000000, lumber: 5300000, tower: true }, drops: [['sword', 1.5], ['bow', 1.5], ['staff', 1.5], ['twin', 2.5], ['great', 3], ['rapier', 2.5], ['buckler', 2], ['longbow', 2.5], ['stormstaff', 2.5], ['heartwood', 2], ['grimoire', 3], ['halberd', 3], ['gauntlets', 3], ['twindaggers', 3], ['saber', 2.5], ['crossbow', 2]], dropGrade: 4, repeat: { gold: 651000, lumber: 9000 }, sky: ['#3a2408', '#140a02'],
    power: { hp: 20, dmg: 25, arm: 24.2 }, rec: 83 },
];
/* Armor drops from the same table as weapons (about a third of all drops): the early areas give leather, the middle ones chainmail, the last ones plate. */
const ARMOR_DROPS = {
  path: [['leatherarmor', 4]], hollow: [['leatherarmor', 5]], crossing: [['leatherarmor', 6]],
  mirewood: [['leatherarmor', 4], ['chainmail', 2]], causeway: [['leatherarmor', 3], ['chainmail', 3]], toadking: [['leatherarmor', 2], ['chainmail', 5]],
  frostfall: [['leatherarmor', 2], ['chainmail', 5]], glimmer: [['chainmail', 6], ['platearmor', 1.5]], rimecrown: [['chainmail', 5], ['platearmor', 3]],
  cinder: [['chainmail', 4], ['platearmor', 4]],
  scrapheap: [['chainmail', 4], ['platearmor', 5]], gobmines: [['chainmail', 3], ['platearmor', 6]], kinghall: [['chainmail', 2], ['platearmor', 9]],
  ridge: [['chainmail', 2], ['platearmor', 8]], warcamp: [['chainmail', 1.5], ['platearmor', 9]], throne: [['chainmail', 1], ['platearmor', 11]], quarry: [['chainmail', 3], ['platearmor', 5]], magmagate: [['chainmail', 3], ['platearmor', 6]], skyreach: [['chainmail', 2], ['platearmor', 8]],
  tyrantpit: [['chainmail', 1], ['platearmor', 11]], krakenmaw: [['chainmail', 1], ['platearmor', 11]], mausoleum: [['chainmail', 1], ['platearmor', 11]], prismheart: [['chainmail', 1], ['platearmor', 11]], wardensforge: [['chainmail', 1], ['platearmor', 11]], wyrmroost: [['chainmail', 1], ['platearmor', 11]], starheart: [['chainmail', 1], ['platearmor', 11]], honeyhollow: [['chainmail', 1], ['platearmor', 11]],
};
/* Seven stages per region, the boss last. The 19 original stages keep their ids, recommended levels and numbers; 23 new regular stages are placed between them.
   A new stage is built from the original ones: its rewards (farming, first clear, repeat) and its monster totals (health, damage rate) are interpolated by recommended
   level between the original regular stages (log-linear), and its monsters' strength multipliers (power) are worked out from those totals for its own pack.
   Old saves keep their progress: a stage that was cleared stays cleared, and a boss that moved to the end stays cleared (the new stages in front of it are open to play,
   and the next region still opens with the old boss). Every stage has its own background now (assets/bg/<id>.jpg); a stage object may still carry `art` (the id of a neighbour's picture) to borrow one while a background is missing. */
const SEVEN = {                                  // (the name is old: it was 7 stages per region, now 5 with the boss fifth; the stages dropped are in STAGE_ALIAS)
  vale: { order: ['path', 'hollow', 'ford', 'barkridge', 'crossing'], recs: [1, 2, 2, 3, 4] },
  mire: { order: ['mirewood', 'shallows', 'causeway', 'orchard', 'toadking'], recs: [6, 7, 8, 9, 10] },
  frost: { order: ['frostfall', 'whiteout', 'glimmer', 'cairn', 'rimecrown'], recs: [12, 13, 14, 15, 16] },
  ember: { order: ['cinder', 'quarry', 'magmagate', 'obsidian', 'skyreach'], recs: [18, 20, 22, 23, 25] },
  warrens: { order: ['scrapheap', 'rustpit', 'gobmines', 'tunnels', 'kinghall'], recs: [27, 28, 29, 30, 31] },
  highlands: { order: ['ridge', 'palisade', 'warcamp', 'banner', 'throne'], recs: [33, 34, 35, 36, 37] },
  dunes: { order: ['drywash', 'obelisk', 'glassflats', 'buriedgate', 'tyrantpit'], recs: [39, 40, 41, 42, 43] },
  storm: { order: ['wreckbeach', 'lighthouse', 'smugglers', 'tidecave', 'krakenmaw'], recs: [45, 46, 47, 48, 49] },
  grave: { order: ['coldlanterns', 'chapelyard', 'hollowcrypt', 'boneorchard', 'mausoleum'], recs: [51, 52, 53, 54, 55] },
  amethyst: { order: ['glowvein', 'echohall', 'mirrorlake', 'geodecathedral', 'prismheart'], recs: [57, 58, 59, 60, 61] },
  foundry: { order: ['scrapgate', 'boilerhall', 'gearwalk', 'assemblyline', 'wardensforge'], recs: [63, 64, 65, 66, 67] },
  wyrmspire: { order: ['scorchedstair', 'nestledge', 'bonebridge', 'hoardcavern', 'wyrmroost'], recs: [69, 70, 71, 72, 73] },
  starfall: { order: ['shatteredlanding', 'fallinggarden', 'mirrorbridge', 'eventedge', 'starheart'], recs: [75, 76, 77, 78, 79] },
  wilds: { order: ['moonglade', 'skyharbor', 'honeyhollow'], recs: [81, 82, 83] },          // the bonus region: three stages, the boss last
};
/* Stages that existed for a while (7 per region) and were dropped: a save that was farming one is moved to the nearest stage that is left (hydrate). */
const STAGE_ALIAS = { meadow: 'path', thicket: 'barkridge', chapel: 'causeway', weir: 'orchard', icicle: 'glimmer', aurora: 'cairn', ashen: 'cinder', furnace: 'magmagate', bazaar: 'gobmines', den: 'tunnels', spikes: 'warcamp', pens: 'banner' };
// id: [name, blurb, enemies, x (the level used to interpolate the numbers), picture of the stage beside it, stage whose drops it copies, req (first stage of a region only), power (hand-tuned, replaces the computed one)]
const NEW_STAGES = {
  ford: ['Lantern Ford', 'Hornets circle the old lantern posts and a Spitter guards the crossing.', ['hornet', 'hornet', 'beetle', 'spitter'], 2.4, 'hollow', 'hollow'],
  barkridge: ['Barkbear Ridge', 'Two Barkbears block the ridge path with a Spitter behind them.', ['barkbear', 'barkbear', 'spitter'], 2.8, 'hollow', 'hollow'],
  shallows: ['Lily Pad Shallows', 'Bog Toads sit on the lily pads while a Reed Wisp flickers over the water.', ['bogtoad', 'bogtoad', 'reedwisp'], 7, 'mirewood', 'mirewood'],
  orchard: ['Drowned Orchard', 'A Moss-shell Turtle plods between the flooded trees, Wisps above.', ['mossturtle', 'bogtoad', 'reedwisp', 'reedwisp'], 8.8, 'causeway', 'causeway'],
  whiteout: ['Whiteout Pass', 'Frost Wolves race through the blizzard with a Snow Yeti at their back.', ['frostwolf', 'frostwolf', 'frostwolf', 'snowyeti'], 13, 'frostfall', 'frostfall'],
  cairn: ['Yeti Cairn', 'A Snow Yeti guards its stone cairn with wolves and a Sprite.', ['snowyeti', 'frostwolf', 'frostwolf', 'rimesprite'], 14.8, 'glimmer', 'glimmer'],
  obsidian: ['Obsidian Stair', 'Two Sentinels stand on the black glass steps.', ['sentinel', 'sentinel', 'cinderbat', 'emberimp'], 23.5, 'magmagate', 'magmagate'],
  rustpit: ['Rust Pit', 'Four Scrappers pour out of a pit of rusty scrap.', ['gscrapper', 'gscrapper', 'gscrapper', 'gscrapper'], 28, 'scrapheap', 'scrapheap'],
  tunnels: ['Torchlit Tunnels', 'Archers shoot down the tunnel, a Shaman keeps them alive.', ['gscrapper', 'garcher', 'garcher', 'gshaman'], 29.8, 'gobmines', 'gobmines'],
  palisade: ['Burnt Palisade', 'Three Orc Grunts hold the charred wooden wall.', ['ogrunt', 'ogrunt', 'ogrunt'], 34, 'ridge', 'ridge'],
  banner: ['Blood Banner Hill', 'A Grunt and two Berserkers defend the war banner.', ['ogrunt', 'oberserker', 'oberserker'], 35.8, 'warcamp', 'warcamp'],
  drywash: ['Dry Wash', 'Jackals stalk the cracked riverbed while a Dust Wraith throws sand from the bank.', ['sandjackal', 'sandjackal', 'dustwraith'], 39, 'warcamp', 'warcamp', 'throne', { hp: 95, dmg: 12, arm: 14 }],
  obelisk: ['Obelisk Row', 'A Dune Scorpion guards the leaning obelisks: its sting poisons, so bring a healer.', ['dunescorpion', 'sandjackal', 'sandjackal', 'dustwraith'], 40, 'warcamp', 'warcamp', null, { hp: 44.6, dmg: 11.2, arm: 14.5 }],
  glassflats: ['Glass Flats', 'Two Dune Scorpions patrol the shimmering glass with a Wraith behind them.', ['dunescorpion', 'dunescorpion', 'dustwraith'], 41, 'warcamp', 'warcamp', null, { hp: 38.6, dmg: 15, arm: 15 }],
  buriedgate: ['Buried Gate', 'A jackal pack and a Scorpion hold the half-buried gate.', ['sandjackal', 'sandjackal', 'sandjackal', 'dunescorpion'], 42, 'warcamp', 'warcamp', null, { hp: 42.9, dmg: 15, arm: 15.5 }],
  wreckbeach: ['Wreck Beach', 'Brine Crabs patrol the wrecked ship while Gull Raiders dive at anyone on the sand.', ['brinecrab', 'brinecrab', 'gullraider'], 45, 'warcamp', 'warcamp', 'tyrantpit', { hp: 40, dmg: 14.5, arm: 16 }],
  lighthouse: ['Lighthouse Stair', 'Crabs hold the cliff stair and a Siren sings from the rocks behind them: her song slows your attacks.', ['brinecrab', 'brinecrab', 'siren'], 46, 'warcamp', 'warcamp', null, { hp: 40, dmg: 18, arm: 16.5 }],
  smugglers: ['Smugglers\' Cove', 'A Crab, two Gulls and a Siren guard the smugglers\' loot.', ['brinecrab', 'gullraider', 'gullraider', 'siren'], 47, 'warcamp', 'warcamp', null, { hp: 50, dmg: 13.5, arm: 17 }],
  tidecave: ['Tide Cave', 'Only Gulls and Sirens: fast, fragile and soaking wet.', ['gullraider', 'gullraider', 'siren', 'siren'], 48, 'warcamp', 'warcamp', null, { hp: 90, dmg: 14.5, arm: 17.5 }],
  coldlanterns: ['Cold Lanterns', 'Three Bone Walkers shamble along the lantern path while a Wailing Ghost sings behind them: the ghost\'s hits ignore half your armor.', ['bonewalker', 'bonewalker', 'bonewalker', 'wailingghost'], 51, 'warcamp', 'warcamp', 'krakenmaw', { hp: 60, dmg: 14.5, arm: 18 }],
  chapelyard: ['Crooked Chapel Yard', 'Bone Walkers rise again once from the graves, so finish them twice. Two Ghosts wail from the headstones.', ['bonewalker', 'bonewalker', 'wailingghost', 'wailingghost'], 52, 'warcamp', 'warcamp', null, { hp: 60, dmg: 13.5, arm: 18.3 }],
  hollowcrypt: ['Hollow Crypt', 'A Grave Knight guards the crypt: heavy iron, and two Ghosts behind it.', ['graveknight', 'wailingghost', 'wailingghost'], 53, 'warcamp', 'warcamp', null, { hp: 50, dmg: 17, arm: 18.6 }],
  boneorchard: ['Bone Orchard', 'A Grave Knight leads three Bone Walkers through the pale orchard: area attacks shine here.', ['graveknight', 'bonewalker', 'bonewalker', 'bonewalker'], 54, 'warcamp', 'warcamp', null, { hp: 40, dmg: 11, arm: 19 }],
  glowvein: ['Glowvein Entry', 'Geode Beetles guard the cave mouth and Glow Bats dart between the glowing veins.', ['geodebeetle', 'geodebeetle', 'glowbat', 'glowbat'], 57, 'warcamp', 'warcamp', 'mausoleum', { hp: 40, dmg: 14, arm: 19.7 }],
  echohall: ['Echoing Hall', 'A Crystal Golem stands in the pillared hall behind a crystal shield that throws damage back: burst it down first.', ['crystalgolem', 'glowbat', 'glowbat'], 58, 'warcamp', 'warcamp', null, { hp: 40, dmg: 14, arm: 20 }],
  mirrorlake: ['Mirror Lake', 'Two Geode Beetles and a shielded Crystal Golem hold the shore of the still lake.', ['geodebeetle', 'geodebeetle', 'crystalgolem'], 59, 'warcamp', 'warcamp', null, { hp: 40, dmg: 14.2, arm: 20.2 }],
  geodecathedral: ['Geode Cathedral', 'Two Crystal Golems and a pair of Bats fill the giant geode: break each shield before you strike.', ['crystalgolem', 'crystalgolem', 'glowbat', 'glowbat'], 60, 'warcamp', 'warcamp', null, { hp: 40, dmg: 12, arm: 20.4 }],
  scrapgate: ['Scrap Gate', 'Three Cog Drones spin out of the scrap piles while a Steam Archer shoots from behind them.', ['cogdrone', 'cogdrone', 'cogdrone', 'steamarcher'], 63, 'warcamp', 'warcamp', 'prismheart', { hp: 130, dmg: 14, arm: 20.7 }],
  boilerhall: ['Boiler Hall', 'Drones guard the boilers and two Steam Archers fire through the steam.', ['cogdrone', 'cogdrone', 'steamarcher', 'steamarcher'], 64, 'warcamp', 'warcamp', null, { hp: 130, dmg: 15.5, arm: 20.9 }],
  gearwalk: ['Gear Walk', 'A Bolt Crusher plates itself in steel on the gantry: wait for it to vent, then hit it hard.', ['boltcrusher', 'cogdrone', 'steamarcher'], 65, 'warcamp', 'warcamp', null, { hp: 55, dmg: 22, arm: 21.1 }],
  assemblyline: ['Assembly Line', 'Two Bolt Crushers stand at the line with an Archer behind them: they plate and vent out of step.', ['boltcrusher', 'boltcrusher', 'steamarcher'], 66, 'warcamp', 'warcamp', null, { hp: 40, dmg: 23, arm: 21.3 }],
  scorchedstair: ['Scorched Stair', 'Ash Whelps swarm down the burnt stair while an Ember Seer heals them from behind.', ['ashwhelp', 'ashwhelp', 'ashwhelp', 'emberseer'], 69, 'warcamp', 'warcamp', 'wardensforge', { hp: 110, dmg: 11.5, arm: 21.7 }],
  nestledge: ['Nest Ledge', 'A Drake Guard shields the nests while Whelps dive and a Seer keeps them all alive.', ['ashwhelp', 'ashwhelp', 'drakeguard', 'emberseer'], 70, 'warcamp', 'warcamp', null, { hp: 80, dmg: 17, arm: 21.9 }],
  bonebridge: ['Bone Bridge', 'Two Drake Guards hold the rib bridge with a Seer behind them.', ['drakeguard', 'drakeguard', 'emberseer'], 71, 'warcamp', 'warcamp', null, { hp: 60, dmg: 19, arm: 22.1 }],
  hoardcavern: ['Hoard Cavern', 'A Guard and two Whelps watch the gold while a Seer heals them.', ['drakeguard', 'ashwhelp', 'ashwhelp', 'emberseer'], 72, 'warcamp', 'warcamp', null, { hp: 70, dmg: 12, arm: 22.3 }],
  shatteredlanding: ['Shattered Landing', 'Rift Stalkers pounce from the broken arches and a Void Wisp shoots from behind them: a Stalker blinks to your back line with its first strike.', ['riftstalker', 'riftstalker', 'voidwisp'], 75, 'warcamp', 'warcamp', 'wyrmroost', { hp: 170, dmg: 15.5, arm: 22.7 }],
  fallinggarden: ['Falling Garden', 'A Stalker and two Void Wisps drift through the floating garden.', ['riftstalker', 'voidwisp', 'voidwisp'], 76, 'warcamp', 'warcamp', null, { hp: 170, dmg: 17.5, arm: 22.9 }],
  mirrorbridge: ['Mirror Bridge', 'A Star Warden holds the glass bridge: its hit silences one hero, so cast before it strikes.', ['starwarden', 'riftstalker', 'voidwisp'], 77, 'warcamp', 'warcamp', null, { hp: 60, dmg: 17, arm: 23.1 }],
  moonglade: ['Moonpetal Glade', 'A Thorn Stag guards the moonlit clearing and two Glow Moths dust your party from behind: their glittering dust slows your attacks.', ['thornstag', 'glowmoth', 'glowmoth'], 81, 'warcamp', 'warcamp', 'starheart', { hp: 100, dmg: 16, arm: 24 }],
  skyharbor: ['Skyharbor Isles', 'A Cloud Golem holds the dock while two Gale Harpies swoop at your back line.', ['cloudgolem', 'galeharpy', 'galeharpy'], 82, 'warcamp', 'warcamp', null, { hp: 88, dmg: 11.9, arm: 24.1 }],
  eventedge: ['Event Edge', 'Two Star Wardens guard the edge of the world with a Void Wisp behind them.', ['starwarden', 'starwarden', 'voidwisp'], 78, 'warcamp', 'warcamp', null, { hp: 60, dmg: 16, arm: 23.3 }],
};
(() => {
  const byId = Object.fromEntries(STAGES.map(st => [st.id, st]));
  const hpSum = en => en.reduce((a, m) => a + MON[m].hp, 0), rate = en => en.reduce((a, m) => a + MON[m].dmg / MON[m].cd, 0);
  const regular = STAGES.filter(st => !st.boss).map(st => ({ x: st.rec, f: st.farm.gold, fl: st.farm.lumber, g: st.first.gold, gl: st.first.lumber, r: st.repeat.gold, rl: st.repeat.lumber,
    hp: hpSum(st.enemies) * st.power.hp, dm: rate(st.enemies) * st.power.dmg })).sort((a, b) => a.x - b.x);
  const armPts = STAGES.filter(st => st.power && st.power.arm).map(st => [st.rec, st.power.arm]).sort((a, b) => a[0] - b[0]);
  const logInterp = (x, key) => {                                   // log-linear between the two regular stages around x (extrapolated beyond the ends)
    let i = regular.findIndex(p => p.x >= x); if (i < 0) i = regular.length - 1; if (i === 0) i = 1;
    const a = regular[i - 1], b = regular[i], t = (x - a.x) / (b.x - a.x);
    return Math.exp(Math.log(a[key]) + t * (Math.log(b[key]) - Math.log(a[key])));
  };
  const linInterp = (x, pts) => { let i = pts.findIndex(p => p[0] >= x); if (i < 0) i = pts.length - 1; if (i === 0) i = 1; const a = pts[i - 1], b = pts[i]; return a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1]); };
  const round = (v, d) => Math.round(v * d) / d;
  for (const reg of REGIONS) {
    const cfg = SEVEN[reg.id];
    cfg.order.forEach((id, i) => {
      let st = byId[id];
      if (!st) {
        const [name, blurb, enemies, x, art, dropsFrom, req0, pw] = NEW_STAGES[id], src = byId[dropsFrom];
        const arm = armPts.length && reg.id !== 'vale' ? linInterp(x, armPts) : 0;
        const hpPow = logInterp(x, 'hp') / hpSum(enemies), dmPow = logInterp(x, 'dm') / rate(enemies);
        st = byId[id] = { id, name, region: reg.id, req: req0 || null, enemies, blurb, best: 'Gold + lumber',
          farm: { gold: round(logInterp(x, 'f'), 10), lumber: round(logInterp(x, 'fl'), 10) },
          first: { gold: Math.round(logInterp(x, 'g')), lumber: Math.round(logInterp(x, 'gl')) },
          drops: src.drops.map(d => d.slice()), dropGrade: src.dropGrade,
          repeat: { gold: Math.round(logInterp(x, 'r')), lumber: Math.round(logInterp(x, 'rl')) }, sky: src.sky.slice(),
          power: pw || (reg.id === 'vale' ? { hp: round(hpPow, 100), dmg: round(dmPow, 100) } : { hp: round(hpPow, 100), dmg: round(dmPow, 100), arm: round(arm, 100) }) };
        if (ARMOR_DROPS[dropsFrom]) ARMOR_DROPS[id] = ARMOR_DROPS[dropsFrom].map(d => d.slice());
      }
      st.rec = cfg.recs[i];
      if (reg.dropGrade != null) st.dropGrade = reg.dropGrade;                 // a region can drop a better grade than the stage it copied (Mythic from the Amethyst Deep on)
      if (i > 0) st.req = cfg.order[i - 1];                                   // the first stage of a region keeps its own req (the previous region's boss)
    });
    reg.stages = cfg.order.slice();
    if (reg.exactPins) continue;
    const P = reg.pins, T = reg.towerPos, n = P.length;
    const k0 = Math.min(0.6, (P[0][0] - 0.115) / (P[1][0] - P[0][0])), ext = [[P[0][0] - k0 * (P[1][0] - P[0][0]), P[0][1] - k0 * (P[1][1] - P[0][1])], ...P, [P[n - 1][0] + 0.45 * (T[0] - P[n - 1][0]), P[n - 1][1] + 0.45 * (T[1] - P[n - 1][1])]];
    const seg = ext.slice(1).map((p, k) => Math.hypot(p[0] - ext[k][0], p[1] - ext[k][1])), total = seg.reduce((a, b) => a + b, 0);
    reg.pins = Array.from({ length: 5 }, (_, k) => {                          // five signposts spread evenly along the road through the old ones
      let d = total * k / 4, j = 0; while (j < seg.length - 1 && d > seg[j]) { d -= seg[j]; j++; }
      const t = seg[j] ? d / seg[j] : 0; return [round(ext[j][0] + t * (ext[j + 1][0] - ext[j][0]), 1000), round(ext[j][1] + t * (ext[j + 1][1] - ext[j][1]), 1000)];
    });
  }
  const all = REGIONS.flatMap(reg => reg.stages.map(id => byId[id]));
  STAGES.length = 0; STAGES.push(...all);
})();
/* Second-wave weapons (7 per hero): they start dropping one after another, spread over the road from Hollow Run to Warcamp Gate (each hero's list goes from the plainer to the stronger),
   with weight 1 in every stage from there on. The armor weights are scaled by the same factor so armor stays about a third of the drops. */
const WAVE2 = {
  tavi: ['recurve', 'repeater', 'stormbow'], iona: ['moonstaff', 'bloomstaff', 'emberstaff'], milo: ['shovel', 'hoe', 'scythe', 'mallet'],
  rook: ['maingauche', 'stiletto', 'kukri', 'triple', 'assassin'], elric: ['spark', 'frosttome', 'missile', 'tempest', 'solar'],
  maren: ['banner', 'pike', 'trident', 'glaive', 'lance'], tobin: ['knuckles', 'beads', 'claws', 'thunder', 'sunfist'],
  kaia: ['hookkartar', 'splitkartar', 'serratedkartar', 'venomkartar', 'moonkartar', 'shadowkartar'],
};
STAGES.forEach(st => { if (st.rec >= 25) (st.drops = st.drops || []).push(['kartar', 2]); });          // the Kartar (Kaia's starter) drops from the Goblin Warrens on, like the other late heroes' weapons
(() => {
  const heroes = Object.keys(WAVE2), most = Math.max(...heroes.map(h => WAVE2[h].length)), order = [];
  for (let k = 0; k < most; k++) for (const h of heroes) if (WAVE2[h][k]) order.push(WAVE2[h][k]);
  const lastIdx = 28, base = STAGES.map(st => (st.drops || []).reduce((a, [, wt]) => a + wt, 0));
  order.forEach((w, i) => { const from = 1 + Math.floor(i * (lastIdx - 1) / order.length); STAGES.forEach((st, k) => { if (k >= from) (st.drops = st.drops || []).push([w, 1]); }); });
  STAGES.forEach((st, k) => { st.waveScale = base[k] ? (st.drops || []).reduce((a, [, wt]) => a + wt, 0) / base[k] : 1; });
})();
for (const s of STAGES) s.drops = (s.drops || []).concat((ARMOR_DROPS[s.id] || []).map(([a, wt]) => [a, Math.round(wt * (s.waveScale || 1) * 100) / 100]));
const STAGE = Object.fromEntries(STAGES.map(s => [s.id, s]));
const REGION = Object.fromEntries(REGIONS.map(r => [r.id, r]));
const regionOf = s => REGION[s.region];

const LAYOUT = {
  1: [[290, 192]],
  2: [[262, 176], [318, 206]],
  3: [[255, 170], [262, 214], [352, 190]],
  4: [[250, 190], [295, 160], [300, 216], [348, 186]],
};

/* Weapons are items. Craft copies, then merge MERGE_N copies of the same weapon or armor and grade into one of the next grade. */
const GRADES = [
  { name: 'Common',    mult: 1.00, color: '#c9d3c3' },
  { name: 'Fine',      mult: 1.20, color: '#7fd18a' },
  { name: 'Rare',      mult: 1.45, color: '#6db4f2' },
  { name: 'Epic',      mult: 1.80, color: '#c08af0' },
  { name: 'Legendary', mult: 2.30, color: '#f6bf4f' },
  { name: 'Mythic',    mult: 2.90, color: '#ff5a7a' },          // the road after the Orc Highlands: three Legendary copies merge into one (and the last regions drop it directly)
];
const MERGE_N = 3;
const HANDS_W = { tigerclaw: 1, kalifangs: 1, twin: 1, twindaggers: 1, wraps: 1, kartar: 1, hookkartar: 1, splitkartar: 1, serratedkartar: 1, venomkartar: 1, moonkartar: 1, shadowkartar: 1 };           // the weapons with a right-hand and a left-hand attack picture (keep in step with HANDS in sprites.js)
const HANDS_RATE = 1.05, HANDS_HIT = 0.61, HANDS_GAP = 0.17;        // they swing slower so each hand can be seen: the swing lasts 1/HANDS_RATE s (0.95), the right hand hits at HANDS_HIT (0.64 of the swing) and the left HANDS_GAP s later (0.82)
const GREAT_RATE = 1.25, GREAT_HIT = 0.32;                   // the greatsword's overhead swing lasts 1/GREAT_RATE s (0.8) and the hit (impact picture) lands GREAT_HIT s in (0.40 of the swing)
/* Melee weapons without swing pictures of their own (swords, spears, axes, fists...) are not instant any more: the hero winds up (the standing picture leans back), the hit lands at MELEE[class].H seconds, the attack picture shows
   while the hit and its follow-ups land, then the hero recovers; the whole swing lasts T seconds (long enough for every hit of a multi-hit weapon like the saber). sprites.js draws it from the same numbers (meleeTiming). */
const MELEE_CLASS = { sword: 'blade', falchion: 'blade', saber: 'blade', rapier: 'blade', buckler: 'blade', scythe: 'blade', spear: 'thrust', pitchfork: 'thrust', pike: 'thrust', trident: 'thrust', lance: 'thrust',
  glaive: 'heavy', halberd: 'heavy', woodaxe: 'heavy', club: 'heavy', mallet: 'heavy', shovel: 'heavy', hoe: 'heavy', gauntlets: 'punch', knuckles: 'punch', beads: 'punch', claws: 'punch', thunder: 'punch', sunfist: 'punch' };
const MELEE = { blade: { H: 0.10, T: 0.50 }, thrust: { H: 0.09, T: 0.45 }, punch: { H: 0.10, T: 0.50 }, heavy: { H: 0.22, T: 0.70 } };
const meleeTiming = wid => {
  const w = WEAPONS[wid]; if (!w || w.ranged || w.dash || w.heal || wid === 'great') return null;
  const cls = MELEE_CLASS[wid] || MELEE_CLASS[w.like] || ({ sword: 'blade', spear: 'thrust', fist: 'punch', tool: 'heavy' })[w.fam]; if (!cls) return null;
  const M = MELEE[cls], n = w.hits.length, last = M.H + (n - 1) * 0.12;
  return { cls, H: M.H, last, T: Math.max(M.T, last + 0.3), n };
};
const hitLag = wid => { const w = WEAPONS[wid]; return w && w.dash ? (HANDS_W[wid] ? HANDS_HIT : DASH_HIT) : wid === 'great' ? GREAT_HIT : (meleeTiming(wid) || { H: 0 }).H; };
const swingRate = wid => { const w = WEAPONS[wid]; if (w && w.dash) return HANDS_W[wid] ? HANDS_RATE : DASH_RATE; if (wid === 'great') return GREAT_RATE; const m = meleeTiming(wid); return m ? 1 / m.T : 4; };          // how fast a hero's swing counter runs down (1 / swing seconds)
const DASH_RATE = 1.5, DASH_HIT = 0.43;       // weapons with dash: true are too short to reach from where the hero stands, so the hero steps in twice (sprites.js motion) until they are next to the monster: the swing lasts 1/DASH_RATE s (0.67) and the first hit lands DASH_HIT s in, on the second step

/* A caster (staff, tome) gathers its spell in the last CAST_GATHER seconds before the cast: the extra picture W of its weapon (sprites.js) shows then; gatherLean = how far (0 to 1). Bows draw for 0.25 s (h.draw) instead. */
const CAST_GATHER = 0.18;
const gatherLean = (h, wid) => { const w = WEAPONS[wid]; return w && w.ranged && !HERO[h.id].draws && !h.dead && h.cd > 0 && h.cd < CAST_GATHER ? 1 - h.cd / CAST_GATHER : 0; };

/* Armor: one piece per hero (the hero's outfit changes with it, see sprites.js). It drops like a weapon (the same stage tables, the same grade) and merges in the Forge.
   Any hero can wear any armor, but a copy is worn by one hero at a time. hp / dr are the bonus of a Common copy (more health, less damage taken);
   better grades multiply them by GRADES[g].mult. 'garb' is the plain outfit every hero starts with (no bonus, never runs out). */
const ARMORS = {
  garb:         { name: "Traveler's garb", tier: 0, hp: 0, dr: 0, starter: true, desc: 'Plain travelling clothes. Every hero starts with them.' },
  leatherarmor: { name: 'Leather armor', tier: 1, hp: 0.12, dr: 0.03, desc: 'Light and quiet: a little more health and a little less damage.' },
  chainmail:    { name: 'Chainmail', tier: 2, hp: 0.22, dr: 0.06, desc: 'Steel rings over the chest: much tougher than leather.' },
  platearmor:   { name: 'Plate armor', tier: 3, hp: 0.35, dr: 0.10, desc: 'Heavy plates and pauldrons: the best protection there is.' },
  /* Raid armor: bought in the Raid tab with Raid Tokens (raid = the price of one copy), never dropped. A copy starts a little above a Mythic plate armor and three copies of one grade merge into the next,
     +10% stronger each time (RAID_STEP), with no top grade (the ladder stops at RAID_TOP only to keep the save small). It wears an older tier's layers tinted (look, tint) and icon (iconFilter) until it has pictures of its own. */
  hydrahide:    { name: 'Hydrahide', tier: 4, raid: 250, hp: 1.45, dr: 0.22, look: 'leatherarmor', tint: '#9fe3b0', iconFilter: 'sepia(0.6) hue-rotate(70deg) saturate(2.2)', desc: 'Hide of the Crownfang Hydra: the most health of the three, light on the shoulders.' },
  hydrascale:   { name: 'Hydrascale Mail', tier: 5, raid: 300, hp: 1.25, dr: 0.28, look: 'chainmail', tint: '#6fd9d0', iconFilter: 'sepia(0.9) hue-rotate(115deg) saturate(2.6)', desc: 'Teal hydra scales sewn over chain: health and protection in balance.' },
  crownfang:    { name: 'Crownfang Plate', tier: 6, raid: 350, hp: 1.05, dr: 0.34, look: 'platearmor', tint: '#f0869a', iconFilter: 'sepia(0.9) hue-rotate(305deg) saturate(2.8)', desc: 'Crimson plate with a fang crown: the most damage turned away (never more than 50%).' },
};
const ARMOR_IDS = Object.keys(ARMORS).filter(a => !ARMORS[a].starter);          // the pieces that merge (the plain ones drop; the raid ones are bought)
const RAID_STEP = 1.1, RAID_TOP = 60;                                           // each raid-armor grade is 10% stronger than the one below; the ladder has no real end
const isRaidArmor = a => !!(ARMORS[a] && ARMORS[a].raid);
const armTop = a => isRaidArmor(a) ? RAID_TOP : GRADES.length - 1;              // the highest grade index of a piece
const armGrade = (a, g) => {                                                    // name, stat multiplier and colour of grade g of a piece (raid armor: 'Raid', 'Raid +1', ... x1.1 each)
  if (!isRaidArmor(a)) return GRADES[Math.max(0, Math.min(GRADES.length - 1, g | 0))];
  g = Math.max(0, Math.min(RAID_TOP, g | 0));
  return { name: g ? 'Raid +' + g : 'Raid', mult: Math.pow(RAID_STEP, g), color: `hsl(${(28 + g * 43) % 360} 85% 62%)` };
};
const armTag = (a, g) => { const G = armGrade(a, g); return `<span class="grade" style="--g:${G.color}">${G.name}</span>`; };
const isArmor = id => !!ARMORS[id];
const itemInfo = id => WEAPONS[id] || ARMORS[id];                               // a weapon or an armor (drops are either)
const pct0 = x => Math.round(x * 100);

/* Weapons and armor cannot be bought: they only drop (each drop is one copy of a weapon or an armor from the stage's table, at the stage's grade).
   Winning a fight by hand is the best way to get one; auto-farming finds a steady number per hour away (see rollAutoDrops).
   manual: chance per won fight (pity: extra chance added per won fight without a drop, bad-luck protection);
   autoPerHour: gear found per hour of farming (a rate, not a chance: 0.5 = one every 2 hours, up to 24 hours), worked out when you claim. */
const DROP = { manual: 0.13, pity: 0.15, autoPerHour: 0.5 };           // farming: half a weapon or armor per hour away, steady (was an independent 30% roll per full hour, so a few hours could bring nothing)
const farmEvery = () => +(1 / DROP.autoPerHour).toFixed(1);                // hours away per gear find, for the texts
const farmDue = (mins, hard) => Math.min(24, Math.max(0, mins) / 60) * DROP.autoPerHour * (hard ? HARD.farmGear : 1);   // the gear a trip has earned so far (fractions count)
const FARM_GOLD = 0.3;                                                  // idle farming pays this share of a stage's farm.gold (was 0.5; lumber is unchanged)
const DAILY_GOLD = 0.5;                                                 // the daily bounty keeps the old share

const CHARGE_SOFT = 0.15;                              // a boss charge hits the whole party for this share of its damage (no barrier any more; simulated: the Bog King is beaten at the recommended level with about 75% health left)
const FARM_CAP_MIN = 24 * 60;

/* ---------------------------- save ---------------------------------- */
const SAVE_KEY = 'wildlight-expedition-v1';
const armRow = (a, from = []) => isRaidArmor(a)                                // raid armor keeps as many grades as you reached (at least one)
  ? Array.from({ length: Math.max(1, Math.min(RAID_TOP + 1, Array.isArray(from) ? from.length : 1)) }, (_, g) => Math.max(0, Math.floor(Number(from[g])) || 0))
  : gradeRow(from);
const gradeRow = (from = []) => Array.from({ length: GRADES.length }, (_, g) => Math.max(0, Math.floor(Number(from[g])) || 0));          // a row of copies per grade; an older save has fewer grades, the new ones start at 0
function newSave() {
  const heroes = {}, items = {};
  for (const id of HERO_ORDER) heroes[id] = { lvl: 1, xp: 0, rb: 0, up: 0, tr: { hp: 0, crit: 0, spd: 0 }, paid: { gold: 0, lumber: 0 }, weapon: HERO[id].start, armor: 'garb', armorG: 0, sk: {} };
  for (const w of Object.keys(WEAPONS)) items[w] = gradeRow();       // items[weapon][grade] = how many copies you own
  const armors = {};
  for (const a of ARMOR_IDS) armors[a] = armRow(a);                  // armors[armor][grade] = how many copies you own (worn ones included)
  items.pitchfork[0] = 1;                                                  // Milo starts with his pitchfork; every hero gets their basic weapon when hired
  return {
    gold: 0, lumber: 0, cleared: {}, stars: {}, towers: {}, pity: {}, party: ['milo'], hired: ['milo'],
    items, armors, heroes, farm: null, daily: { date: '', done: false }, tab: 'map',
    hardP: { cleared: {}, stars: {} },                                          // the Hard run keeps its own map progress (see HARD)
    stats: { wins: 0, kills: 0, bosses: 0, drops: 0, merges: 0, skills: 0, duels: 0, duelWins: 0, raidFast: 0, raidClose: 0, raidCoop: 0, raidTokens: 0 }, ach: {}, stages7: true, expv: 1,
    raid: { tokens: 0, week: '', best: {}, claimed: {}, kills: {}, tries: 0, boss: 'hydra', tier: 0, hero: '', helper: '', borrowed: {}, auto: false },                // Raid Boss (raid.js)
    arena: { on: false, code: '', name: '', marks: 0, day: '', first: false, vs: {}, locked: null, hist: [] },                // friend duels (arena.js)                // play counters and achievements (achievements.js)
  };
}
/* Every hero wears a piece they own, and nobody wears a copy somebody else already wears (a missing piece becomes the plain garb). */
function sanitizeArmor(sv) {
  const used = {};
  for (const id of HERO_ORDER) {
    const h = sv.heroes[id], a = h.armor, g = Math.max(0, Math.min(armTop(a), Number(h.armorG) || 0)), key = a + ':' + g;
    if (a !== 'garb' && (!ARMORS[a] || (used[key] || 0) >= ((sv.armors[a] || [])[g] || 0))) { h.armor = 'garb'; h.armorG = 0; continue; }
    h.armorG = a === 'garb' ? 0 : g;
    if (a !== 'garb') used[key] = (used[key] || 0) + 1;
  }
}
function hydrate(rawIn) {
  const base = newSave();
  const oldSave = !!(rawIn && typeof rawIn === 'object' && !rawIn.stages7);         // a save from before the seven-stage regions
  let raw = rawIn;
  if (raw && typeof raw === 'object') {
    /* a damaged or hand-edited save (cloud or local) must not crash the game: these fields have to be plain objects and the money a number */
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    raw = Object.assign({}, raw, { heroes: obj(raw.heroes), cleared: obj(raw.cleared), stars: obj(raw.stars) });
    for (const k of ['items', 'armors', 'crafted', 'recipes', 'pity', 'stats', 'ach']) if (raw[k] != null) raw[k] = obj(raw[k]);
    for (const k of ['gold', 'lumber', 'iron']) if (raw[k] != null && !Number.isFinite(Number(raw[k]))) delete raw[k]; else if (raw[k] != null) raw[k] = Number(raw[k]);
    Object.assign(base, raw);
    const st0 = base.stars; base.stars = {};                                // best star rating per cleared stage, 1 to 3 (see farmOpen)
    const hp0 = obj(raw.hardP), hc0 = obj(hp0.cleared), hs0 = obj(hp0.stars);                   // the Hard run's own progress, same rules
    base.hardP = { cleared: {}, stars: {} };
    for (const id of Object.keys(hc0)) if (STAGE[id] && hc0[id]) base.hardP.cleared[id] = true;
    for (const id of Object.keys(hs0)) if (STAGE[id] && base.hardP.cleared[id]) { const v = Math.max(0, Math.min(3, Math.floor(Number(hs0[id])) || 0)); if (v) base.hardP.stars[id] = v; }
    for (const id of Object.keys(st0)) if (STAGE[id] && base.cleared[id]) { const v = Math.max(0, Math.min(3, Math.floor(Number(st0[id])) || 0)); if (v) base.stars[id] = v; }
    const legacy = ['bren', 'tavi', 'iona'];                                // saves from before the roster: the heroes of the party were hired
    const oldParty = Array.isArray(raw.party) ? raw.party : legacy;
    base.hired = HERO_ORDER.filter(id => (Array.isArray(raw.hired) ? raw.hired : oldParty).includes(id));
    if (!base.hired.length) base.hired = ['bren'];
    base.party = oldParty.filter((id, i, a) => HERO[id] && base.hired.includes(id) && a.indexOf(id) === i).slice(0, MAX_PARTY);   // keeps the player's order (Positions menu)
    if (!base.party.length) base.party = [base.hired[0]];
    for (const id of HERO_ORDER) {
      const rp = ((raw.heroes || {})[id] || {}).paid;                              // read before the merge below (base.heroes is raw.heroes): a save without it is an old one
      base.heroes[id] = Object.assign(newSave().heroes[id], (raw.heroes || {})[id]);
      if (base.heroes[id].row !== 'front' && base.heroes[id].row !== 'back') delete base.heroes[id].row;      // the chosen line, else the hero's own
      const hh = base.heroes[id], t0 = hh.tr && typeof hh.tr === 'object' ? hh.tr : {}, ci = v => Math.max(0, Math.min(TRAIN_CLAMP, Math.floor(Number(v)) || 0));
      hh.tr = { hp: ci(t0.hp), crit: ci(t0.crit), spd: ci(t0.spd) };                                       // trained levels are whole numbers 0..10
      hh.up = Math.max(0, Math.floor(Number(hh.up)) || 0);
      hh.xp = Math.max(0, Math.floor(Number(hh.xp)) || 0);
      hh.rb = Math.max(0, Math.min(999, Math.floor(Number(hh.rb)) || 0));                                    // rebirths (see LEVEL_CAP)
      if (!rp || typeof rp !== 'object') { let g = 0, l = 0; const T = hh.up + hh.tr.hp + hh.tr.crit + hh.tr.spd; for (let t = 0; t < Math.min(T, 400); t++) { const c = oldUpCost(t); g += c.gold; l += c.lumber; } hh.paid = { gold: g, lumber: l }; }          // an old save: its training is valued at what it cost then
      hh.paid = { gold: Math.max(0, Math.floor(Number(hh.paid.gold)) || 0), lumber: Math.max(0, Math.floor(Number(hh.paid.lumber)) || 0) };
      const sk0 = hh.sk && typeof hh.sk === 'object' && !Array.isArray(hh.sk) ? hh.sk : {}, S0 = window.SKILLS || {}; hh.sk = {};                  // skill ranks 0..5 (skills.js): only this hero's skills and the passive
      for (const k of Object.keys(sk0)) if (k === 'passive' || (S0[k] && S0[k].hero === id)) { const r = Math.max(0, Math.min(5, Math.floor(Number(sk0[k])) || 0)); if (r) hh.sk[k] = r; }
    }
    if (!raw.expv) {                                                          // a save from before levels came from EXP: the gold it spent on levels (40 x level for each one) comes back once
      let back = 0; for (const id of HERO_ORDER) { const L = Math.min(150, Math.max(1, Math.floor(Number(base.heroes[id].lvl)) || 1)); if (base.hired.includes(id)) back += 20 * L * (L - 1); }
      base.gold = (Number(base.gold) || 0) + back; base.expRefund = back;
    }
    base.items = Object.assign(newSave().items, raw.items || {});
    base.armors = Object.assign(newSave().armors, raw.armors || {});
    if (!raw.items) {                       // older save: each crafted weapon becomes one Common copy
      base.items = newSave().items;
      for (const w of Object.keys(raw.crafted || {})) if (raw.crafted[w] && WEAPONS[w]) base.items[w] = gradeRow([1]);
    }
    for (const w of Object.keys(raw.recipes || {})) {             // recipes no longer exist: keep the weapon as a copy
      if (WEAPONS[w] && !(base.items[w] || []).some(n => n > 0)) base.items[w] = gradeRow([1]);
    }
    for (const id of base.hired) {                                // a hired hero always has something to wield
      const hw = base.heroes[id].weapon;
      if (!(base.items[hw] || []).some(n => n > 0)) { base.heroes[id].weapon = HERO[id].start; if (!base.items[HERO[id].start].some(n => n > 0)) base.items[HERO[id].start][0] = 1; }
    }
    delete base.crafted; delete base.recipes;
    if (raw.lumber == null && raw.iron != null) base.lumber = raw.iron;       // Iron was renamed Lumber
    delete base.iron;
  }
  base.lumber = base.lumber || 0;
  const st0 = base.stats && typeof base.stats === 'object' ? base.stats : {}, a0 = base.ach && typeof base.ach === 'object' ? base.ach : {};
  base.stats = {}; for (const k of ['wins', 'kills', 'bosses', 'drops', 'merges', 'skills', 'duels', 'duelWins', 'raidFast', 'raidClose', 'raidCoop', 'raidTokens']) base.stats[k] = Math.max(0, Math.floor(Number(st0[k])) || 0);
  base.ach = {}; for (const [k, v] of Object.entries(a0)) if (v === 1 || v === 2) base.ach[k] = v;       // 1 = done, 2 = reward taken
  const ar0 = base.arena && typeof base.arena === 'object' && !Array.isArray(base.arena) ? base.arena : {};
  base.arena = { on: !!ar0.on, code: typeof ar0.code === 'string' && /^WILD-[A-Z0-9]{4}$/.test(ar0.code) ? ar0.code : '', name: typeof ar0.name === 'string' ? ar0.name.slice(0, 40) : '',
    marks: Math.max(0, Math.floor(Number(ar0.marks)) || 0), day: typeof ar0.day === 'string' ? ar0.day : '', first: !!ar0.first,
    vs: ar0.vs && typeof ar0.vs === 'object' && !Array.isArray(ar0.vs) ? ar0.vs : {}, locked: Array.isArray(ar0.locked) ? ar0.locked.slice(0, 4) : null,
    hist: (Array.isArray(ar0.hist) ? ar0.hist : []).filter(h => h && typeof h === 'object').slice(0, 5)                                   // my last 5 duels: { foe, w: 'w' | 'l', hp, fh, at, p, seed, mine, ft, v }
      .map(h => ({ foe: String(h.foe || 'Friend').slice(0, 20), w: h.w === 'w' ? 'w' : 'l', hp: Math.max(0, Math.min(100, Math.round(Number(h.hp)) || 0)), fh: Math.max(0, Math.min(100, Math.round(Number(h.fh)) || 0)), at: Number(h.at) || 0, p: h.p ? 1 : 0,
        seed: Number.isInteger(h.seed) && h.seed >= 0 && h.seed < 4294967296 ? h.seed : null, mine: cleanSnapTeam(h.mine), ft: cleanSnapTeam(h.ft), v: String(h.v || '').slice(0, 12) })) };       // seed + both teams + build = the replay
  const rd0 = base.raid && typeof base.raid === 'object' && !Array.isArray(base.raid) ? base.raid : {}, rdObj = o => (o && typeof o === 'object' && !Array.isArray(o) ? o : {}), rdKeys = o => { const out = {}; for (const [k, v] of Object.entries(rdObj(o))) if (/^[a-z0-9_]{1,20}:\d$/.test(k)) out[k] = v; return out; };
  base.raid = { auto: !!rd0.auto, tokens: Math.max(0, Math.floor(Number(rd0.tokens)) || 0), week: typeof rd0.week === 'string' ? rd0.week.slice(0, 10) : '', tries: Math.max(0, Math.floor(Number(rd0.tries)) || 0),
    boss: typeof rd0.boss === 'string' ? rd0.boss.slice(0, 20) : 'hydra', tier: Math.max(0, Math.min(9, Math.floor(Number(rd0.tier)) || 0)), hero: typeof rd0.hero === 'string' && HERO[rd0.hero] ? rd0.hero : '',
    best: Object.fromEntries(Object.entries(rdKeys(rd0.best)).map(([k, v]) => [k, { dmg: Math.max(0, Math.min(1, Number(rdObj(v).dmg) || 0)), time: Math.max(0, Math.min(999, Number(rdObj(v).time) || 0)) }])),
    claimed: Object.fromEntries(Object.entries(rdKeys(rd0.claimed)).map(([k, v]) => [k, Object.fromEntries(Object.entries(rdObj(v)).filter(([m, x]) => /^[ds]\d{1,3}$/.test(m) && x).map(([m]) => [m, 1]))])),
    kills: Object.fromEntries(Object.entries(rdKeys(rd0.kills)).map(([k, v]) => [k, Math.max(0, Math.floor(Number(v)) || 0)])),
    helper: typeof rd0.helper === 'string' && /^[A-Za-z0-9_|-]{1,60}$/.test(rd0.helper) ? rd0.helper : '', borrowed: Object.fromEntries(Object.entries(rdObj(rd0.borrowed)).filter(([k, v]) => /^[A-Za-z0-9_|-]{1,60}$/.test(k) && typeof v === 'string' && /^[0-9-]{10}$/.test(v)).slice(0, 200)) };          // helper: '' (alone), 'merc' or friend|hero; borrowed: day each friend's hero last helped
  if (base.farm && typeof base.farm === 'object' && !STAGE[base.farm.stage]) {         // farming a stage that was dropped: carry on at the nearest one that is left
    const al = STAGE_ALIAS[base.farm.stage];
    base.farm = al && STAGE[al] ? Object.assign({}, base.farm, { stage: al }) : null;
  }
  if (oldSave) {                          // seven stages per region: new stages in front of a boss that was already beaten count as cleared, and their first-clear rewards are paid once
    let gold = 0, lumber = 0, n = 0;
    for (const r of REGIONS) if (base.cleared[r.tower]) for (const id of r.stages) if (id !== r.tower && !base.cleared[id]) { base.cleared[id] = true; gold += firstGold(STAGE[id]); lumber += STAGE[id].first.lumber || 0; n++; }
    base.stages7 = true;
    if (n) { base.gold = (Number(base.gold) || 0) + gold; base.lumber += lumber; base.stageGift = { gold, lumber, n }; }
  }
  for (const w of Object.keys(WEAPONS)) base.items[w] = gradeRow(base.items[w]);
  base.pity = base.pity || {};
  for (const a of ARMOR_IDS) base.armors[a] = armRow(a, base.armors[a]);
  sanitizeArmor(base);
  base.farmLog = Array.isArray(base.farmLog) ? base.farmLog.slice(0, 30) : [];
  return base;
}
/* A team snapshot kept for a replay (arena.js snapshot()): only known heroes, plain numbers, short strings. */
function cleanSnapTeam(t) {
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.floor(Number(v)) || 0));
  return (Array.isArray(t) ? t : []).slice(0, 4).filter(s => s && typeof s === 'object' && HERO[s.id]).map(s => {
    const tr = s.tr && typeof s.tr === 'object' ? s.tr : {};
    return { id: s.id, lvl: n(s.lvl, 1, 9999), rb: n(s.rb, 0, 999), up: n(s.up, 0, 9999), tr: { hp: n(tr.hp, 0, 9999), crit: n(tr.crit, 0, 9999), spd: n(tr.spd, 0, 9999) },
      weapon: typeof s.weapon === 'string' ? s.weapon.slice(0, 24) : '', grade: n(s.grade, 0, 9), armor: typeof s.armor === 'string' ? s.armor.slice(0, 24) : 'garb', armorG: n(s.armorG, 0, RAID_TOP), row: s.row === 'back' ? 'back' : 'front' };
  });
}
let save = (() => {
  try {
    let raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    /* Recovery: build 3dced340 could not read saves and put them under "-damaged" (and started a new game). Bring that save back when it has more progress than the current one. */
    try {
      const bak = JSON.parse(localStorage.getItem(SAVE_KEY + '-damaged') || 'null');
      const prog = r => (r && typeof r === 'object' ? Object.keys(r.cleared || {}).length * 1000 + Object.values(r.heroes || {}).reduce((a, h) => a + ((h && Number(h.lvl)) || 0) + 100 * ((h && Number(h.rb)) || 0), 0) : -1);
      if (bak && typeof bak === 'object' && prog(bak) > prog(raw)) { hydrate(bak); raw = bak; localStorage.setItem(SAVE_KEY, JSON.stringify(bak)); localStorage.removeItem(SAVE_KEY + '-damaged'); }
      else if (bak && typeof bak === 'object') localStorage.removeItem(SAVE_KEY + '-damaged');       // the current save is at least as far along: the backup is stale and must not come back later
    } catch (e) { /* keep the backup */ }
    return hydrate(raw);
  } catch (e) {
    try { const bad = localStorage.getItem(SAVE_KEY); if (bad) localStorage.setItem(SAVE_KEY + '-damaged', bad); } catch (e2) { /* ignore */ }   // keep what could not be read before a new game overwrites it
    return hydrate(null);
  }
})();

/* persist() stamps the save time (cloud sync compares it) and tells cloud.js there is something new to upload.
   persist(true) saves locally only, for changes that are not progress (like switching tab). */
function persist(quiet) {
  if (window.__wlReplay) return;                                           // a duel replay runs on a copy of the save: never write that copy
  if (!quiet) save.updatedAt = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  if (!quiet && window.cloud && cloud.saved) cloud.saved();
}
/* Replace the whole save with one from the cloud (cloud.js never does this while a fight is running). */
function adoptSave(raw) {
  save = hydrate(raw);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ }
  ensureArtFor(hired());
  render();
}

/* sprites.js reports whether the illustrated art is 'loading', 'ready' or 'failed' (then we use the drawn fallback). */
const artState = k => (window.spriteState ? window.spriteState[k] : 'failed');
/* Runs go() once the region's monsters and backgrounds have downloaded (they load on demand, and ahead of time for the next area). */
function withRegionArt(region, go) {
  if (!artReady()) return;
  if (regionReady(region)) { go(); return; }
  toast('Loading the area…');
  if (typeof window.ensureRegion === 'function') window.ensureRegion(region).then(ok => { if (ok) go(); });
}
const artReady = () => {
  if (artState('units') !== 'loading') return true;
  toast('Loading the art, one moment…');
  return false;
};

/* --------------------------- helpers -------------------------------- */
const $ = s => document.querySelector(s);
const fmt = n => Math.floor(n).toLocaleString();
/* Reward tiles (Welcome back, stage clear, raid result...) hold big numbers like +889,913: the numbers of one row of tiles get one font size, as large as fits (never under 11 px), so a long number never spills out of its card.
   fitTiles runs when tiles appear (a MutationObserver) and when the window is resized. */
const fitTiles = () => {
  const cv = fitTiles.cv || (fitTiles.cv = document.createElement('canvas').getContext('2d')), rows = new Set();
  document.querySelectorAll('.rtile > b').forEach(b => rows.add(b.parentElement.parentElement));
  for (const row of rows) {
    const bs = [...row.querySelectorAll(':scope > .rtile > b')]; let fit = Infinity, hidden = false;
    for (const b of bs) b.style.fontSize = '';
    for (const b of bs) {
      const tile = b.parentElement, cs = getComputedStyle(tile), avail = tile.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2;
      if (tile.clientWidth <= 0) { hidden = true; break; }
      const base = parseFloat(getComputedStyle(b).fontSize); cv.font = '800 ' + base + 'px Georgia, serif';
      const w = cv.measureText(b.dataset.to != null ? '+' + fmt(Number(b.dataset.to)) : b.textContent).width;
      if (w > avail) fit = Math.min(fit, Math.max(11, base * avail / w));
    }
    if (!hidden && fit < Infinity) for (const b of bs) b.style.fontSize = Math.floor(fit * 10) / 10 + 'px';
  }
};
{
  let fitRaf = 0; const later = () => { if (!fitRaf) fitRaf = requestAnimationFrame(() => { fitRaf = 0; fitTiles(); }); };
  const start = () => { new MutationObserver(later).observe(document.body, { childList: true, subtree: true }); addEventListener('resize', later); };
  if (document.body) start(); else addEventListener('DOMContentLoaded', start);
}
const today = () => new Date().toLocaleDateString('sv');
const normalUnlocked = s => !s.req || !!save.cleared[s.req];               // the daily hunt and its art follow the normal run, whatever run is on screen
const isUnlocked = s => !s.req || !!prog().cleared[s.req];
/* Farming opens for a stage once it has been won with 3 stars (nobody fell and the party kept 60% of its health, see starRating). save.stars[id] is the best rating, 1 to 3. A party already sent to farm keeps going. */
const starsOf = s => (prog().stars && prog().stars[s.id]) || 0, farmOpen = s => !!prog().cleared[s.id] && starsOf(s) >= 3;
const starTxt = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const hired = () => HERO_ORDER.filter(id => save.hired.includes(id));
const isHired = id => save.hired.includes(id);
/* the heroes in a fight, front row first (the first one takes the monsters' blows) */
/* A hero's line: the player's choice (Positions menu), else the hero's own. The party is stored in the player's order; the front line goes first, in that order. */
const rowOf = id => { const r = save.heroes[id] && save.heroes[id].row; return r === 'front' || r === 'back' ? r : HERO[id].row; };
const party = () => save.party.filter((id, i, a) => HERO[id] && a.indexOf(id) === i).map((id, i) => [id, i])
  .sort((a, b) => (rowOf(a[0]) === 'front' ? 0 : 1) - (rowOf(b[0]) === 'front' ? 0 : 1) || a[1] - b[1]).map(x => x[0]);
const inParty = id => save.party.includes(id);
const partySize = () => save.party.length;
/* Monsters are weaker (and packs smaller) for a smaller party, so the first fights are fair with one hero. */
const partyScale = () => [1, 0.55, 0.8, 1, 1.7][partySize()] || 1;
/* A smaller party faces a smaller pack: explicit waves if the stage has them, else half the pack for one hero and all but one for two. Bosses fight alone. */
const encounterFor = s => {
  const size = partySize(), n = s.enemies.length;
  if (s.waves && s.waves[size]) return s.waves[size];
  if (n < 3 || size >= 3) return s.enemies;
  return s.enemies.slice(0, size === 1 ? Math.ceil(n / 2) : n - 1);
};
/* Levels are no longer bought. A hero earns EXP in fights and while the party farms: expWin(rec) per won fight at a stage of that recommended level (x2 for a boss, 25% after a lost fight's kills is not paid),
   and the farm pays FARM_EXP of a win per minute away. Going from level L to L+1 takes expNeed(L), about 4 wins at a stage made for level L, so a hero who fights at the stage's pace is about at its level.
   A level is worth +1% of ALL the hero's stats on top of the last one (lvMult, no top level), and it is the cap of every trained stat (a stat can not pass the hero's level), skills unlock by level. */
const LVL_GAIN = 0.01, FARM_EXP = 0.04;
/* Level cap and rebirth: a hero stops at LEVEL_CAP (EXP is no longer earned there). A hero at the cap can be reborn: level, EXP and all training go back to the start (weapon, armor, skill ranks and gold stay), and every rebirth
   adds RB_GAIN to the hero's stat multiplier for good (rbMult: +100% of the base stats per rebirth, added, not compounded), so the second climb to 100 reaches higher than the first. A save that is already above the cap keeps its level and can be reborn at once. */
const LEVEL_CAP = 100, RB_GAIN = 1;
const rbMult = n => 1 + RB_GAIN * Math.max(0, n || 0);
const rbOf = id => (save.heroes[id] && save.heroes[id].rb) || 0;
/* Hard run: opens when the story is finished, that is when the Amberback Beetle (ENDING_LAST, the last stage of the game) has been beaten once (hardUnlocked). A switch on the Map (save.hard) starts a second trip through every adventure from the first one,
   with its own progress (save.hardP: cleared and stars, kept apart from the normal ones): clear a stage to open the next, win it with 3 stars to farm it. In a Hard run monsters have HARD.hp times the health and HARD.dmg times the damage; wins and farming pay
   HARD.reward times gold, lumber and EXP; gear drops one grade higher, HARD.dropChance times as often (and HARD.farmGear times as often when farming), and HARD.dropAmount copies at a time.
   HARD.need is how much more party power such a fight asks for (stageNeed, the Danger meter): measured by simulation like DANGER_NEED. The daily hunt, raids and the Arena are not affected. */
const HARD = { hp: 2, dmg: 1.5, reward: 2, need: 1.65, dropChance: 1.5, dropAmount: 2, farmGear: 1.5, floorNeed: 65, floorStep: 1, liftPow: 0.77, bossPow: 1.12, liftHp: 1.25 };
/* A Hard run is played with the party that finished the story, so the early stages would be a walk. They get a floor: stage n asks for at least HARD.floorNeed + HARD.floorStep x (n - 1) party power (the Danger meter's "needed power"),
   and the monsters are scaled to match: the lift L is that floor over the stage's own Hard need, and monster health is multiplied by L^liftHp and damage by L^(2 - liftHp) on top of the Hard x2 / x1.5
   (the need grows roughly like the square root of health x damage; liftPow 0.77 was found by simulation: a party with power a bit above the floor wins the first Hard stages with about 40 to 90% health left). From the stage where its own Hard need passes the floor on, L is 1 and nothing changes. */
const hardLift = s => Math.max(1, (HARD.floorNeed + HARD.floorStep * (STAGES.indexOf(s))) / (s.rec * (DANGER_NEED[s.id] || 1) * HARD.need));
const hardMult = s => { const L = hardLift(s), p = HARD.liftPow * (s.enemies.length === 1 ? HARD.bossPow : 1); return { hp: HARD.hp * Math.pow(L, p * HARD.liftHp), dmg: HARD.dmg * Math.pow(L, p * (2 - HARD.liftHp)), lift: L }; };          // a stage with one monster (a boss) gets a stronger lift: it is easier than a pack at the same need
const hardUnlocked = () => !!save.cleared[ENDING_LAST];
const hardMode = () => !!(save.hard && hardUnlocked());
const hardFor = s => !!(hardMode() && s);
const prog = () => (hardMode() && save.hardP) || save;                                    // where the stage progress of the run you are playing is kept ({cleared, stars})
const farmingIn = id => !!(save.farm && save.farm.stage === id && !!save.farm.hard === hardMode());   // the party is farming this stage in the run you are looking at
const HARD_NOTE = () => `Hard run: a second trip through every adventure, starting again at the first. Win one to open the next, and win it with 3 stars to farm it. Monsters have at least x${HARD.hp} health and x${HARD.dmg} damage, much more on the early stages (they ask for at least power Lv ${HARD.floorNeed}). Wins and farming pay x${HARD.reward} gold, lumber and EXP. Gear drops one grade higher, x${HARD.dropChance} as often, ${HARD.dropAmount} copies at a time.`;
const hardStage = s => Object.assign({}, s, { dropGrade: Math.min(GRADES.length - 1, (s.dropGrade || 0) + 1) });          // the stage as a hard win drops it
const lvTxt = id => 'Lv ' + save.heroes[id].lvl + (rbOf(id) ? ' ★' + rbOf(id) : '');                  // "Lv 40 ★2": level and rebirths
const lvMult = L => Math.pow(1 + LVL_GAIN, Math.max(1, L) - 1);
const expWin = rec => Math.round(10 + 4 * rec);
const expNeed = L => 4 * expWin(L);
/* Gives EXP to one hero and levels it up as far as it goes; returns { from, to } (levels). */
function giveExp(id, amt) {
  const h = save.heroes[id], from = h.lvl; if (!h || !(amt > 0)) return { from, to: from };
  if (h.lvl >= LEVEL_CAP) { h.xp = 0; return { from, to: h.lvl }; }                       // at the cap: no more EXP until the hero is reborn
  h.xp = (h.xp || 0) + amt;
  while (h.lvl < LEVEL_CAP && h.xp >= expNeed(h.lvl)) { h.xp -= expNeed(h.lvl); h.lvl++; }
  if (h.lvl >= LEVEL_CAP) h.xp = 0;
  return { from, to: h.lvl };
}
/* EXP for the whole company: the party gets all of it, a hired hero resting in camp half (so a swapped-out hero does not fall far behind). Returns [{ id, exp, from, to }] and plays the level-up sound when someone rose. */
function awardExp(amt) {
  amt = Math.round(amt); const inParty = party(), out = [];
  for (const id of HERO_ORDER.filter(isHired)) {
    const a = inParty.includes(id) ? amt : Math.round(amt * 0.5), r = giveExp(id, a);
    out.push({ id, exp: a, from: r.from, to: r.to, camp: !inParty.includes(id) });
  }
  if (out.some(u => u.to > u.from)) setTimeout(() => snd('levelup'), 350);
  return out;
}
const lvUps = ups => (ups || []).filter(u => u.to > u.from);
const lvUpText = ups => lvUps(ups).map(u => HERO[u.id].name + ' ' + u.from + ' → ' + u.to).join(', ');
const lvUpBar = ups => (lvUps(ups).length ? `<div class="unlockbar lvup"><i class="ico exp"></i><span><b>Level up!</b> ${lvUpText(ups)}. Every level adds 1% to all stats and lets you train a stat one level higher.</span></div>` : '');
const stageExp = s => expWin(s.rec) * (s.boss ? 2 : 1);
const farmExp = (st, mins) => Math.round(FARM_EXP * expWin(st.rec) * mins);
const oldUpCost = u => { const m = u >= 40 ? Math.pow(1.08, u - 40) : 1; return { gold: Math.round(80 * (u + 1) * m), lumber: Math.round(6 * (u + 1) * m) }; };          // the cost before levels stopped being bought: only used to value the training of an old save for the reset refund
/* One level of training: it grows 11% with every level already trained in the hero's four stats (fitted so that the gold of the stages up to the recommended level pays the training a hero needs to keep up with it). */
const upCost = u => { const g = Math.round(23 * Math.exp(0.11 * u)); return { gold: g, lumber: Math.max(1, Math.round(g * 0.01)) }; };          // u = levels already trained in all four stats of that hero (see trCost for the discount of a stat that is behind)
/* Training: four stats per hero. Power is the old weapon upgrade (save.heroes[id].up), the others live in save.heroes[id].tr. Each hero has one specialty
   that grows 1.5x per level (HERO[id].spec), so two heroes with the same gear still end up different. Every level costs more, whichever stat it goes into. */
const TRAIN_KEYS = ['atk', 'hp', 'crit', 'spd'];
const TRAIN = {
  atk:  { name: 'Power', per: 0.15, what: pc => `+${pc}% damage and healing` },
  hp:   { name: 'Vitality', per: 0.08, what: pc => `+${pc}% health` },
  crit: { name: 'Precision', per: 0.01, what: pc => `+${pc}% critical chance` },
  spd:  { name: 'Haste', per: 0.04, what: pc => `+${pc}% attack speed` },
};
const trLv = (id, k) => (k === 'atk' ? save.heroes[id].up : ((save.heroes[id].tr || {})[k] || 0));
const trTotal = id => TRAIN_KEYS.reduce((a, k) => a + trLv(id, k), 0);
/* The price of the next level of stat k: upCost of the hero's total training, minus TR_DISC for every level that stat is behind the average of the four (never dearer than before; an evenly trained hero pays exactly what it paid). */
const TR_DISC = 0.25;
const trCost = (id, k) => { const t = trTotal(id); return upCost(t - TR_DISC * Math.max(0, t / 4 - trLv(id, k))); };
const trPer = (id, k) => TRAIN[k].per * (HERO[id].spec === k ? 1.5 : 1);
/* No top level, but each level after the 10th is worth 4% less than the one before (so a stat's effect has a ceiling of about 34 full levels). Haste stops at +200% attack speed, crit at 80%. */
const trEff = lv => (lv <= TRAIN_FULL ? lv : TRAIN_FULL + 0.96 * (1 - Math.pow(0.96, lv - TRAIN_FULL)) / 0.04);
const trBonus = (id, k) => { const b = trPer(id, k) * trEff(trLv(id, k)); return k === 'spd' ? Math.min(2, b) : b; };
const trSpent = id => { const p = save.heroes[id].paid || {}; return { gold: p.gold || 0, lumber: p.lumber || 0 }; };          // what was really paid (the reset refunds 70% of it)
const trPay = (id, c) => { const h = save.heroes[id]; h.paid = h.paid || { gold: 0, lumber: 0 }; h.paid.gold += c.gold || 0; h.paid.lumber += c.lumber || 0; };
const canAfford = c => save.gold >= (c.gold || 0) && save.lumber >= (c.lumber || 0);
const pay = c => { save.gold -= c.gold || 0; save.lumber -= c.lumber || 0; };
const bestGrade = w => { const a = save.items[w] || []; for (let g = GRADES.length - 1; g >= 0; g--) if (a[g] > 0) return g; return -1; };
const owned = w => bestGrade(w) >= 0;
const heroGrade = id => Math.max(0, bestGrade(save.heroes[id].weapon));   // a hero always uses the best copy they own
const gradeTag = g => `<span class="grade" style="--g:${GRADES[g].color}">${GRADES[g].name}</span>`;

/* What the hero's armor gives: hp = extra health share, dr = share of damage not taken (capped). */
function armorBonus(id) {
  const s = save.heroes[id], A = ARMORS[s.armor] || ARMORS.garb, m = A.tier ? armGrade(s.armor, s.armorG || 0).mult : 1;
  return { hp: A.hp * m, dr: Math.min(0.5, A.dr * m) };
}
const wearers = (a, g) => HERO_ORDER.filter(id => save.heroes[id].armor === a && save.heroes[id].armorG === g);
const freeArmor = (a, g) => ((save.armors[a] || [])[g] || 0) - wearers(a, g).length;
const armorTotal = a => (save.armors[a] || []).reduce((x, y) => x + y, 0);
/* Golden Sickle: more gold from won stages while it is held by a hero in the party; Book of Thoth: skills recharge faster. Both only in stage fights and solo raids. */
const legendSum = key => { if (!legendOn()) return 0; let b = 0; for (const p of B.heroes.map(h => h.id)) { const W = WEAPONS[(save.heroes[p] || {}).weapon]; if (W && W[key]) b += W[key]; } return b; };
const goldBonus = () => legendSum('goldBonus'), skillHaste = () => legendSum('skillHaste');
const partyAtk = () => { if (!legendOn() && B) return 0; let b = 0; for (const p of (B ? B.heroes.map(h => h.id) : save.party)) { const W = WEAPONS[(save.heroes[p] || {}).weapon]; if (W && W.partyAtk) b += W.partyAtk; } return b; };          // Gungnir: the whole party hits harder while it is held
function heroStats(id) {
  const s = save.heroes[id], d = HERO[id];
  const lm = lvMult(s.lvl) * rbMult(s.rb), um = (1 + trBonus(id, 'atk')) * GRADES[heroGrade(id)].mult, ps = typeof passiveStat === 'function' ? passiveStat(id) : { atk: 1, crit: 0 };          // ps: hero passives (skills.js)
  return { maxHp: Math.round(d.hp * lm * (1 + armorBonus(id).hp) * (1 + trBonus(id, 'hp'))), atk: d.atk * lm * um * ps.atk * (1 + partyAtk()), heal: 14 * lm * um,
    crit: Math.max(0, Math.min(0.8, WEAPONS[s.weapon].crit + CRIT.perGrade * heroGrade(id) + trBonus(id, 'crit') + ps.crit)), spd: 1 + trBonus(id, 'spd') };
}

/* ---------------------------- farming ------------------------------- */
/* What a farm yields depends on the stage you farm and on how many heroes gather, never on hero levels (so a rebirth or a low level does not change the income).
   stageFarmScale(s) is what the old level formula gave a party of four at the stage's recommended level, 1 + 0.06 x (4 x rec - 4); the party size factor is 0.6x / 0.8x / 1x / 1.2x for 1 to 4 heroes (a bigger party gathers more). */
const stageFarmScale = s => 1 + 0.24 * (s.rec - 1);
const farmMult = s => stageFarmScale(s) * (0.4 + 0.2 * partySize());
function farmGain() {
  if (!save.farm) return null;
  const st = STAGE[save.farm.stage];
  const mins = Math.max(0, Math.min(FARM_CAP_MIN, (Date.now() - save.farm.since) / 60000));
  const m = farmMult(st), hard = !!save.farm.hard, hd = hard ? HARD.reward : 1;
  return { mins, hard, full: mins >= FARM_CAP_MIN, gold: Math.floor(mins * st.farm.gold * FARM_GOLD * m * hd), lumber: Math.floor(mins * st.farm.lumber * m * hd), exp: farmExp(st, mins) * hd };
}
/* Pick one item (a weapon or an armor) from a stage's weighted drop table and add a copy of it at the stage's grade. */
function dropWeapon(s, k = 1) {
  const table = s.drops || [], total = table.reduce((a, [, wt]) => a + wt, 0);
  let r = Math.random() * total, pick = table[table.length - 1][0];
  for (const [w, wt] of table) { if ((r -= wt) < 0) { pick = w; break; } }
  (isArmor(pick) ? save.armors : save.items)[pick][s.dropGrade || 0] += k;
  if (window.ach) ach.count('drops');
  return pick;
}
function rollManualDrop(s, hard) {
  const pity = save.pity[s.id] || 0;
  if (Math.random() < Math.min(1, DROP.manual * (hard ? HARD.dropChance : 1) + pity * DROP.pity)) {
    save.pity[s.id] = 0;
    return dropWeapon(s, hard ? HARD.dropAmount : 1);
  }
  save.pity[s.id] = pity + 1;
  return null;
}
/* Steady, not streaky: a trip earns farmDue(mins) finds, the whole number is certain and the fraction is one roll (3 hours = 1 or 2 finds, 24 hours = exactly 12), so a few hours away never come back empty by bad luck. */
function rollAutoDrops(s, mins, hard) {
  const found = [], due = farmDue(mins, hard), n = Math.floor(due) + (Math.random() < due - Math.floor(due) ? 1 : 0), sd = hard ? hardStage(s) : s, k = hard ? HARD.dropAmount : 1;
  for (let i = 0; i < n; i++) { const p = dropWeapon(sd, k); for (let j = 0; j < k; j++) found.push(p); }          // a Hard find is k copies of the same piece
  return found;
}
const dropNames = (list, grade = 0) => Object.entries(list.reduce((m, w) => (m[w] = (m[w] || 0) + 1, m), {}))
  .map(([w, n]) => (grade ? GRADES[grade].name + ' ' : '') + itemInfo(w).name + (n > 1 ? ` ×${n}` : '')).join(', ');

let lastFarmUps = [];                                       // who rose a level in the last claimFarm (the report shows it)
/* Collects farming loot; returns the weapons found (an array) so callers can announce them. */
function claimFarm(quiet) {
  const g = farmGain();
  if (!g) return [];
  save.gold += g.gold; save.lumber += g.lumber;
  const st = STAGE[save.farm.stage], found = rollAutoDrops(st, g.mins, g.hard), ups = awardExp(g.exp);
  const entry = { at: Date.now(), stage: st.id, mins: Math.floor(g.mins), gold: g.gold, lumber: g.lumber, exp: g.exp, found, grade: (g.hard ? hardStage(st) : st).dropGrade || 0, hard: g.hard };
  lastFarmUps = ups;
  const logged = logFarm(entry);
  save.farm.since = Date.now();
  persist(); hud();
  if (!quiet) { if (logged) showFarmReport(entry, ups); else toast('Nothing to collect yet. Give your party a little longer.'); }
  return found;
}

/* ---------------------------- daily hunt ---------------------------- */
function dailyPool() {                                                   // the monsters of the newest areas you can enter
  const pool = [];
  for (const s of STAGES.filter(normalUnlocked).slice(-8)) for (const m of s.enemies) if (!pool.includes(m)) pool.push(m);
  return pool;
}
function dailyMonster() {
  const pool = dailyPool(), d = today();
  let h = 0;
  for (const c of d) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}
function dailyDone() { return save.daily.date === today() && save.daily.done; }
/* The daily bounty pays like farming your best cleared area: 4 hours of its gold and 3 hours of its lumber (at your farming rate), plus one guaranteed gear drop from it,
   and a streak: every day in a row adds 10% (up to +50%). The monster you hunt does not change the pay. */
const DAILY_HOURS = { gold: 4, lumber: 3 };
const yesterday = () => new Date(Date.now() - 86400000).toLocaleDateString('sv');
const dailyStreak = () => (save.daily.date === today() ? (save.daily.streak || 1) : save.daily.date === yesterday() ? (save.daily.streak || 1) + 1 : 1);          // the day of the streak this hunt makes (1 = first day)
const dailyStreakBonus = () => Math.min(5, dailyStreak() - 1) * 0.1;
function dailyStage() { const done = STAGES.filter(s => save.cleared[s.id]); return (done.length ? done : [STAGES[0]]).reduce((a, b) => (b.farm.gold > a.farm.gold ? b : a)); }
function dailyReward() {
  const s = dailyStage(), m = farmMult(s) * (1 + dailyStreakBonus());
  return { gold: Math.round(s.farm.gold * DAILY_GOLD * 60 * DAILY_HOURS.gold * m), lumber: Math.round(s.farm.lumber * 60 * DAILY_HOURS.lumber * m), stage: s.id };
}

/* ---------------------------- UI shell ------------------------------ */
/* Header chips stay narrow: 12,345 -> 12.3k, 1,234,567 -> 1.2M (the info sheet shows the exact amount). */
function fmtShort(n) {
  n = Math.floor(n);
  if (n < 10000) return n.toLocaleString();
  const trim = x => x.replace(/\.0$/, '');
  return n < 999500 ? trim((n / 1e3).toFixed(n < 99950 ? 1 : 0)) + 'k' : trim((n / 1e6).toFixed(1)) + 'M';
}
function hud() {
  $('#gold').textContent = fmtShort(save.gold);
  $('#lumber').textContent = fmtShort(save.lumber);
  tabBadges();
}
let toastTimer = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}
const costHtml = c => {
  const parts = [];
  if (c.gold) parts.push(`<b class="${save.gold >= c.gold ? '' : 'short'}"><i class="ico gold"></i>${fmt(c.gold)}</b>`);
  if (c.lumber) parts.push(`<b class="${save.lumber >= c.lumber ? '' : 'short'}"><i class="ico lumber"></i>${fmt(c.lumber)}</b>`);
  return parts.join(' ');
};
const gainText = g => [g.gold ? `${fmt(g.gold)} gold` : '', g.lumber ? `${fmt(g.lumber)} lumber` : ''].filter(Boolean).join(' · ') || 'nothing yet';

function render() {
  hud();
  if (window.ach) ach.check();                                                    // newly reached achievements
  if (save.stageGift) { const g = save.stageGift; delete save.stageGift; toast(`New adventures were added to the regions you finished (${g.n}). Their first-clear rewards: ${fmt(g.gold)} gold and ${fmt(g.lumber)} lumber.`); persist(true); }
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.arg === save.tab));
  const sheet = $('.fsheet'), sheetTop = sheet ? sheet.scrollTop : 0;                          // an open sheet keeps its scroll position when it is redrawn
  const raidOk = !!(window.wlRaid && window.wlRaid.unlocked()), tabRaid = $('#tab-raid');
  if (tabRaid) tabRaid.hidden = !raidOk;
  if (save.tab === 'raid' && !raidOk) save.tab = 'map';
  const arenaOk = !!(window.wlArena && window.wlArena.unlocked()), tabArena = $('#tab-arena');
  if (tabArena) tabArena.hidden = !arenaOk;
  if (save.tab === 'arena' && !arenaOk) save.tab = 'map';
  $('#view').innerHTML = ({ map: renderMap, party: renderParty, forge: renderForge, arena: () => window.wlArena.view(), raid: () => window.wlRaid.view() })[save.tab]();
  document.body.classList.toggle('sheet-open', (save.tab === 'forge' && !!uiForge.open) || (save.tab === 'party' && !!uiHero.open));        // a detail sheet is open: do not scroll the page behind it
  const sheet2 = $('.fsheet'); if (sheet2 && sheetTop) sheet2.scrollTop = sheetTop;
  paintPortraits();
  tickFarm();
  startMapLoop();
  const chipRow = $('.regions'), chipOn = chipRow && chipRow.querySelector('.on');      // keep the active region chip in view
  if (chipOn) chipRow.scrollLeft = chipOn.offsetLeft - (chipRow.clientWidth - chipOn.offsetWidth) / 2;
  if (typeof window.ensureRegion === 'function') { window.ensureRegion(featuredStage().region); window.ensureRegion(selStage().region); const ds = STAGES.filter(normalUnlocked).slice(-8).find(x => x.enemies.includes(dailyMonster())); if (ds) window.ensureRegion(ds.region); }        // the next fight's art, ahead of time, the art of the adventure you are looking at and of the daily bounty's monster
}

/* ------------------------------ map --------------------------------- */
function mapSvg() {
  const s1 = save.cleared.path, s2 = save.cleared.hollow, s3 = save.cleared.crossing;
  const pin = (x, y, n, cleared, open) =>
    `<circle cx="${x}" cy="${y}" r="9" fill="${cleared ? '#6cc37c' : open ? '#f2b84b' : '#53635a'}" stroke="#0f1a15" stroke-width="2"/>` +
    `<text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="700" fill="#10201a">${n}</text>`;
  const tower = (x, y, lit, dim) =>
    `<g opacity="${dim ? 0.45 : 1}"><rect x="${x - 6}" y="${y - 22}" width="12" height="22" fill="#7d8791"/>` +
    `<polygon points="${x - 9},${y - 22} ${x + 9},${y - 22} ${x},${y - 33}" fill="#5a4a3a"/>` +
    (lit ? `<circle cx="${x}" cy="${y - 28}" r="14" fill="#ffd35a" opacity=".28"/><circle cx="${x}" cy="${y - 28}" r="5" fill="#ffd35a"/>`
         : `<circle cx="${x}" cy="${y - 28}" r="4" fill="#3b4048"/>`) + `</g>`;
  return `<svg class="map" viewBox="0 0 360 150" role="img" aria-label="Village map">
    <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27493a"/><stop offset="1" stop-color="#16291f"/></linearGradient></defs>
    <rect width="360" height="150" fill="url(#sk)"/>
    <polygon points="0,90 60,40 110,80 170,28 240,86 300,44 360,84 360,150 0,150" fill="#1d3a2c"/>
    <polygon points="0,110 80,70 150,108 230,64 300,106 360,80 360,150 0,150" fill="#18301f"/>
    <path d="M30 124 C 80 100, 110 124, 150 106 S 220 84, 250 92 S 300 70, 322 52" fill="none" stroke="#7b6a4a" stroke-width="6" stroke-linecap="round"/>
    <path d="M322 52 C 336 44, 346 38, 358 30" fill="none" stroke="#7b6a4a" stroke-width="4" stroke-dasharray="3 6" opacity=".6"/>
    <g fill="#8a5a3a"><rect x="14" y="108" width="14" height="12"/><rect x="30" y="112" width="12" height="10"/><rect x="20" y="120" width="12" height="9"/></g>
    <g fill="#4a2f22"><polygon points="12,108 21,100 30,108"/><polygon points="29,112 36,105 43,112"/><polygon points="19,120 26,113 33,120"/></g>
    ${pin(90, 108, 1, s1, true)}${pin(165, 100, 2, s2, !!s1)}${pin(236, 90, 3, s3, !!s2)}
    ${tower(322, 56, !!s3, false)}${tower(352, 34, false, true)}
    <text x="30" y="144" text-anchor="middle" font-size="10" fill="#c9d8c8">Village</text>
    <text x="322" y="72" text-anchor="middle" font-size="10" fill="#c9d8c8">${s3 ? 'Relit!' : 'Watchtower'}</text>
  </svg>`;
}

/* ------------------------------ home cards ---------------------------- */
// Which cards show on the home screen, in this order:
//   1. farming status (only when the party is out): loot so far and the Claim button
//   2. "Next up": ONE big card for the stage the player should do now (the first unlocked, uncleared stage;
//      once everything is cleared, the stage the party farms) with the main Fight button
//   3. the daily hunt, as a slim row
//   4. every other stage as a compact row. Details such as the possible weapon drops are folded until tapped.
const uiOpen = new Set();                       // folded sections the player opened (kept across redraws)
const uiClosed = new Set();                     // sections that start open but the player closed
document.addEventListener('toggle', e => {
  const el = e.target, k = el && el.dataset && el.dataset.key;
  if (!k) return;
  if (el.dataset.defopen === '1') (el.open ? uiClosed.delete(k) : uiClosed.add(k));
  else (el.open ? uiOpen.add(k) : uiOpen.delete(k));
}, true);

const assetSrc = p => (typeof window.assetUrl === 'function' ? window.assetUrl(p) : '');
const artIsReady = () => artState('units') === 'ready';
const monSrc = m => (typeof window.monIdleUrl === 'function' ? window.monIdleUrl(m) : assetSrc(`monsters/${m}-idle.png`));
const monArtReady = m => { const s = STAGES.find(x => x.enemies.includes(m)); return !s || (window.regionArt && window.regionArt[s.region] === 'ready'); };
const resChip = (kind, n) => `<span class="res"><i class="ico ${kind}"></i><b>${fmt(n)}${kind === 'exp' ? ' EXP' : ''}</b></span>`;
const nextStage = () => STAGES.find(s => isUnlocked(s) && !prog().cleared[s.id]) || null;
const featuredStage = () => nextStage() || (save.farm && STAGE[save.farm.stage]) || STAGES[STAGES.length - 1];
const stageNo = s => STAGES.indexOf(s) + 1;
const foeCounts = s => encounterFor(s).reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {});
const foesText = s => Object.entries(foeCounts(s)).map(([m, n]) => MON[m].name + (n > 1 ? ` ×${n}` : '')).join(' · ');

function stageBg(s) {                           // the painted stage art as a banner (a colour gradient until the art has loaded)
  const sky = `--sky1:${s.sky[0]};--sky2:${s.sky[1]};`;
  return stageArt(s) ? `${sky}--bg:url('${assetSrc(`bg/${s.art || s.id}.jpg`)}')` : sky;
}
function foesHtml(s) {
  if (!stageArt(s)) return '';
  return Object.entries(foeCounts(s)).map(([m, n]) =>
    `<span class="foe" title="${MON[m].name}"><img src="${monSrc(m)}" alt="${MON[m].name}" onerror="this.remove()" style="height:${Math.round(46 * MON[m].scale)}px">${n > 1 ? `<i>×${n}</i>` : ''}</span>`).join('');
}
function stagePill(s) {
  if (!isUnlocked(s)) return '<span class="pill lock"><i class="ico m lock sm"></i>Locked</span>';
  if (farmingIn(s.id)) return '<span class="pill farm"><i class="ico m tent sm"></i>Farming</span>';
  if (prog().cleared[s.id]) return `<span class="pill ok"><i class="ico m check sm"></i>Cleared${starsOf(s) ? ' ' + starTxt(starsOf(s)) : ''}</span>`;
  return s.boss ? '<span class="pill boss">Boss</span>' : '<span class="pill new">New</span>';
}
/* The average share of won fights that drop a weapon. Every win without a drop makes the next drop more likely
   (DROP.pity), so this is 1 / (average number of wins until a drop) and a bit above the plain DROP.manual. */
function dropRatePerWin() {
  let expected = 0, survive = 1;
  const base = DROP.manual * (hardMode() ? HARD.dropChance : 1);
  for (let k = 0; k < 40 && survive > 1e-9; k++) {
    expected += survive;
    survive *= 1 - Math.min(1, base + DROP.pity * k);
  }
  return 1 / expected;
}
const pctText = x => (x < 0.01 ? '<1%' : Math.round(x * 100) + '%');
/* A picture of a weapon (the item art), or nothing while the art loads or if the file is missing. */
/* A weapon without its own icon yet shows the icon of the older weapon it is modelled on (data-fb), tinted so the two are told apart. */
const itemIcon = (w, cls = '') => {
  if (!artIsReady()) return '';
  const AR = ARMORS[w];
  if (AR && AR.look) return `<img class="itemicon ${cls}" src="${assetSrc(`items/${AR.look}.webp`)}" alt="" style="filter:${AR.iconFilter || 'none'}" onerror="this.remove()">`;          // raid armor: the older tier's icon, tinted
  const fb = WEAPONS[w] && WEAPONS[w].noicon && WEAPONS[w].pose && WEAPONS[w].pose !== w ? WEAPONS[w].pose : '', hue = [...w].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 300, 0) + 30;
  if (fb) return `<img class="itemicon ${cls}" src="${assetSrc(`items/${fb}.webp`)}" alt="" style="filter:hue-rotate(${hue}deg) saturate(1.2)" onerror="this.remove()">`;       // no icon of its own yet: the older weapon's icon, tinted
  return `<img class="itemicon ${cls}" src="${assetSrc(`items/${w}.webp`)}" alt="" onerror="this.remove()">`;
};

function dropsHtml(s) {                         // folded by default
  if (!(s.drops || []).length) return '';
  const key = 'drops-' + s.id, total = s.drops.reduce((a, [, wt]) => a + wt, 0), rate = dropRatePerWin();
  const chips = s.drops.map(([w, wt]) => {
    const chance = rate * wt / total;                                   // the real chance, per fight you win
    const tier = chance >= 0.08 ? 'often' : chance >= 0.04 ? 'sometimes' : 'rarely';   // only used to colour the chip
    return `<div class="dropchip ${tier}">${itemIcon(w, 'sm')}<div><b>${itemInfo(w).name}${s.dropGrade ? ' ' + gradeTag(s.dropGrade) : ''}</b><small>${isArmor(w) ? 'Armor' : FAMILY[WEAPONS[w].fam]} · about ${pctText(chance)} per win</small></div></div>`;
  }).join('');
  return `<details class="drops" data-key="${key}" ${uiOpen.has(key) ? 'open' : ''}><summary><span>Possible weapon and armor drops</span><em>${s.drops.length}</em></summary>
    <div class="dropgrid">${chips}</div>
    <p class="fine">Chances are per fight you win, on average (every win without a drop makes the next one more likely). Farming finds a weapon or an armor about every ${hardMode() ? +(1 / (DROP.autoPerHour * HARD.farmGear)).toFixed(1) : farmEvery()} hours away, a steady rate (up to 24 hours, so about ${Math.round(farmDue(1440, hardMode()))} for a full day).${hardMode() ? ` On a Hard run each find is ${HARD.dropAmount} copies.` : ''}</p></details>`;
}
/* ---- the adventure card: the stage you are looking at (the next one by default; tap a pin on the map or a stop on the road to look at another) ---- */
let uiStage = null;
const selStage = () => (uiStage && STAGE[uiStage]) || featuredStage();
const stageFrontier = r => (!regionUnlocked(r) ? r.stages[0] : r.stages.find(id => isUnlocked(STAGE[id]) && !prog().cleared[id]) || r.stages[r.stages.length - 1]);

/* How dangerous: the party's average level against the level the stage was balanced for (the bar's tick is the recommended level). */
/* Power level of a hero: the level a hero with starter gear and no training would need to be as strong (sqrt of damage x effective health, so weapon grade, armor and training count).
   A hero with plain gear has power level = level. The Danger meter uses the party's average. */
const heroP0 = id => { const d = HERO[id], w = WEAPONS[d.start]; return Math.sqrt(d.atk * w.hits.reduce((a, b) => a + b, 0) / w.int * d.hp); };
const powerLevel = id => {
  const st = heroStats(id), dr = armorBonus(id).dr, lv = save.heroes[id].lvl;
  const raw = 1 + (Math.sqrt(heroDps(id) * st.maxHp / (1 - dr)) / heroP0(id) - 1) / 0.12;          // 0.12: the old +12% per level, so a stage's recommended level means the same strength as before
  return Math.max(1, raw);                        // a level is only +1% now, so the power comes from training, gear and the level together
};
const partyPower = () => { const ids = party(); return ids.length ? ids.reduce((a, id) => a + powerLevel(id), 0) / ids.length : 1; };
/* The party power a stage really asks for, as a multiple of its `rec` (the stage's recommended level, which still sets rewards and EXP). Measured, not guessed: for every stage from rec 14 on, a stepped
   simulation (Milo, Bren, Tavi, Iona; plate armor and a weapon of the stage's drop grade; two training mixes: Power-heavy and Vitality-heavy) found the lowest party power that wins twice with at least 45% health left.
   Stages not listed (the early ones, below rec 14) need exactly `rec`. The Danger meter, the "needed power" text and the goal line use this, so Easy means a stage that the party really wins. */
const DANGER_NEED = {glimmer:1.45,cairn:1.45,cinder:2.25,quarry:2.05,magmagate:2,obsidian:2.95,scrapheap:2,rustpit:1.75,gobmines:2.15,tunnels:2.6,kinghall:2.15,ridge:1.65,palisade:1.85,warcamp:1.8,banner:2.15,throne:2.25,drywash:3.5,obelisk:4.1,glassflats:3.2,buriedgate:3.3,tyrantpit:4.35,wreckbeach:3.15,lighthouse:3,smugglers:4.7,tidecave:4.3,krakenmaw:2.75,coldlanterns:3.05,chapelyard:3.4,hollowcrypt:4.15,boneorchard:2.8,mausoleum:3.6,glowvein:4,echohall:3.7,mirrorlake:2.5,geodecathedral:4.15,prismheart:2.4,scrapgate:3,boilerhall:3.25,gearwalk:3.75,assemblyline:3.65,wardensforge:3.05,scorchedstair:4.35,nestledge:4.05,bonebridge:3.15,hoardcavern:4.05,wyrmroost:3.05,shatteredlanding:2.85,fallinggarden:3.9,mirrorbridge:3.55,eventedge:2.9,starheart:4.15,moonglade:3.15,skyharbor:3.2,honeyhollow:3.2};
const stageNeed = s => Math.round(s.rec * (DANGER_NEED[s.id] || 1) * (hardFor(s) ? HARD.need * hardLift(s) : 1));
function difficulty(s) {
  const lv = partyPower(), need = stageNeed(s), r = lv / need;
  const [cls, txt] = r >= 1.25 ? ['easy', 'Easy'] : r >= 0.95 ? ['fair', 'Fair fight'] : r >= 0.75 ? ['risky', 'Risky'] : ['hard', 'Too strong: level up first'];
  return { cls, txt, lv: Math.floor(lv), need, pct: Math.max(6, Math.min(100, Math.round(r * 70))) };
}
/* When the adventure is Risky or Too strong: a hint (levels come from EXP now, so the fix is training or gear, or an easier stage first). */
function levelFixHtml(d) {
  if (d.cls !== 'risky' && d.cls !== 'hard') return '';
  const id = party().slice().sort((x, y) => powerLevel(x) - powerLevel(y))[0];
  if (!id) return '';
  return `<div class="dfix"><span><b>${firstName(id)}</b> is the weakest: train a stat, change gear, or win a few easier fights first for EXP.</span>
    <button class="btn good small" data-act="__party">Open Party</button></div>`;
}
/* From the middle areas on, plain garb loses fights that armor wins (simulations: Cinder Fields, Glowcap Mines, Warlord's Throne). */
function garbHint(s) {
  if (s.rec < 18) return '';
  const bare = party().filter(id => save.heroes[id].armor === 'garb');
  return bare.length ? `<p class="dgoal">${bare.length === 1 ? `${firstName(bare[0])} wears` : `${bare.length} heroes wear`} plain garb. Armor matters a lot here: put some on in the Party tab.</p>` : '';
}
function difficultyHtml(s) {
  const d = difficulty(s), size = Math.max(1, partySize());
  const aim = Math.ceil(0.95 * d.need);                                       // the party power for a fair fight
  const goal = (d.cls === 'risky' || d.cls === 'hard') && aim > d.lv ? `<p class="dgoal">Reach about power Lv ${aim} for a fair fight (you are at ${d.lv}).</p>` : '';
  return `<div class="diff ${d.cls}"><div class="dtop"><span class="dlabel">Danger</span><b>${d.txt}</b><small>Party power Lv ${d.lv} · needed Lv ${d.need}</small></div>
    <div class="dbar"><i style="width:${d.pct}%"></i><u></u></div>${goal}${garbHint(s)}${levelFixHtml(d)}</div>`;
}
/* the loot to hunt for: the most likely armor first, then the most likely weapons */
function lootRow(s) {
  const t = (s.drops || []).slice().sort((a, b) => b[1] - a[1]);
  if (!t.length) return '';
  const total = (s.drops || []).reduce((a, [, w]) => a + w, 0), rate = dropRatePerWin(), arm = t.find(([x]) => isArmor(x));
  const picks = [arm, ...t.filter(p => p !== arm)].filter(Boolean).slice(0, 4);
  const icons = picks.map(([x, w]) => `<span class="lootitem" title="${itemInfo(x).name} · about ${pctText(rate * w / total)} per win">${itemIcon(x, 'sm')}${isArmor(x) ? '<i>armor</i>' : ''}</span>`).join('');
  return `<div class="lootrow"><b>Loot</b><span class="lootlist">${icons}</span><small>${t.length > picks.length ? `+${t.length - picks.length}` : ''}${(hardFor(s) ? hardStage(s) : s).dropGrade ? gradeTag((hardFor(s) ? hardStage(s) : s).dropGrade) : ''}</small></div>`;
}
/* A round face of a hero: the painted portrait (assets/ui/hero-<id>.webp) over the hero's initial, which shows while the picture is missing. */
const heroFace = id => `<span class="face" style="--hc:${HERO_ACCENT[id]}" title="${HERO[id].name}"><b>${HERO[id].name.replace(/^Brother /, '')[0]}</b><img src="${assetSrc(`ui/hero-${id}.webp`)}" alt="" onerror="this.remove()"></span>`;
function partyMini() {
  const act = party();
  return `<button class="pmini" data-act="tab" data-arg="party"><span class="pminis">${act.map(heroFace).join('')}</span>
    <span class="pmtxt"><b>Your party</b><small>${act.map(firstName).join(', ')}</small></span><i class="chev">›</i></button>`;
}
/* What the Hard run changes on this stage, as small chips on the adventure card. */
function hardStatsHtml(s) {
  const c = (l, v) => `<span class="wchip"><em>${l}</em><b>${v}</b></span>`, g = hardStage(s).dropGrade || 0, hm = hardMult(s), x = v => 'x' + (v >= 10 ? Math.round(v) : +v.toFixed(1));
  return `<div class="hardstats"><b>Hard run</b><div class="wstats">${c('Monster health', x(hm.hp))}${c('Monster damage', x(hm.dmg))}${c('Gold, lumber, EXP', 'x' + HARD.reward)}${c('Gear grade', GRADES[g].name)}${c('Drop chance', 'x' + HARD.dropChance + ' (' + pctText(dropRatePerWin()) + ' per win)')}${c('Per drop', HARD.dropAmount + ' copies')}${c('Farming', 'x' + HARD.reward + ' pay, x' + HARD.farmGear + ' gear')}</div></div>`;
}
function adventureCard(s) {
  const open = isUnlocked(s), cleared = !!prog().cleared[s.id], farming = farmingIn(s.id), prev = STAGES[stageNo(s) - 2];
  const reward = cleared
    ? `<div class="advrew"><b>Each win</b>${resChip('gold', s.repeat.gold * (hardFor(s) ? HARD.reward : 1))}${resChip('lumber', s.repeat.lumber * (hardFor(s) ? HARD.reward : 1))}</div>`
    : `<div class="advrew first"><b>First clear</b>${resChip('gold', firstGold(s) * (hardFor(s) ? HARD.reward : 1))}${resChip('lumber', s.first.lumber * (hardFor(s) ? HARD.reward : 1))}${s.first.tower && !hardFor(s) ? '<span class="advtower"><i class="ico m flame sm"></i>relights the watchtower</span>' : ''}</div>`;
  const hardOn = hardFor(s), fight = (s.boss && !cleared ? 'Challenge the boss' : cleared ? 'Fight again' : 'Fight') + (hardOn ? ' (Hard)' : '');
  const modeRow = hardOn ? hardStatsHtml(s) : '';                         // the Normal / Hard switch is on the Map (hardSwitchHtml); a Hard run shows its numbers here
  const cta = open
    ? `<div class="actions"><button class="btn primary big" data-act="fight" data-arg="${s.id}"><i class="ico m swords"></i>${fight}</button>${cleared ? `<button class="btn alt" data-act="farm" data-arg="${s.id}" ${farming || !farmOpen(s) ? 'disabled' : ''}><i class="ico m ${farmOpen(s) ? 'tent' : 'lock'}"></i>${farming ? 'Farming here' : farmOpen(s) ? 'Send party to farm' : 'Farm: needs 3 stars'}</button>` : ''}</div>`
    : `<p class="advlock"><i class="ico m lock sm"></i>Clear ${prev ? prev.name : 'the stage before'} to open this adventure.</p>`;
  return `<article class="stagecard adv">
    <div class="banner" style="${stageBg(s)}">
      <div class="bhead"><span class="num">${stageNo(s)}</span>${stagePill(s)}</div>
      <div class="bfoot"><div><h3>${s.name}</h3><p>${s.blurb}</p></div><div class="foes">${foesHtml(s)}</div></div>
    </div>
    <div class="sbody">
      ${open ? difficultyHtml(s) : `<span class="rec mid">Needed power Lv <b>${stageNeed(s)}</b></span>`}
      ${modeRow}
      ${cta}
      ${open && !farmOpen(s) ? `<p class="fine">${cleared ? `Best win: ${starTxt(starsOf(s))}. ` : ''}Win it with 3 stars (nobody falls and the party keeps 60% of its health) to send your party farming here.</p>` : ''}
      ${reward}
      ${lootRow(s)}
      ${open ? partyMini() : ''}
      ${dropsHtml(s)}
    </div></article>`;
}

/* ---- reasons to look at another tab: a small dot on its tab button (never on the tab you are on) ---- */
function mergeReadyAny() {
  const top = GRADES.length - 1;
  return Object.keys(WEAPONS).some(w => save.items[w].some((n, k) => k < top && n >= MERGE_N)) || ARMOR_IDS.some(a => save.armors[a].some((n, k) => k < armTop(a) && freeArmor(a, k) >= MERGE_N));
}
const needsLevels = () => { const s = nextStage() || featuredStage(), c = difficulty(s).cls; return c === 'risky' || c === 'hard'; };       // the next adventure is not safe yet
const canLevelHero = id => TRAIN_KEYS.some(k => trLv(id, k) < save.heroes[id].lvl && canAfford(trCost(id, k)));          // this hero can afford a training level that its level allows
const canLevelAny = () => party().some(canLevelHero);
/* What the next hero costs: it depends on how many heroes you already have, not on which hero you pick (the 1st hire 200, then more each time). HERO[id].hire only sets the order the Party tab suggests. */
const HIRE_PRICES = [200, 500, 1200, 3000, 8000, 20000, 50000, 150000];
const hireCost = () => HIRE_PRICES[Math.min(HIRE_PRICES.length - 1, Math.max(0, hired().length - 1))];
const canHireNow = () => { const un = HERO_ORDER.filter(id => !isHired(id)).sort((a, b) => HERO[a].hire - HERO[b].hire)[0]; return !!un && save.gold >= hireCost(); };
function tabBadges() {
  const want = { party: (needsLevels() && canLevelAny()) || canHireNow(), forge: mergeReadyAny(), arena: !!(window.wlArena && window.wlArena.requests()) };         // Party: you need levels and can pay for one, or you can hire; Forge: a merge is possible
  document.querySelectorAll('#tabs button').forEach(b => {
    const on = !!want[b.dataset.arg] && save.tab !== b.dataset.arg;
    let d = b.querySelector('.tdot');
    if (on && !d) { d = document.createElement('i'); d.className = 'tdot'; d.setAttribute('aria-hidden', 'true'); b.appendChild(d); }
    else if (!on && d) d.remove();
  });
}

/* ---- the road: the stops of the region you are looking at, tap one to see it ---- */
function journeyRow(s, sel) {
  const open = isUnlocked(s), cleared = !!prog().cleared[s.id];
  return `<button class="jrow ${open ? '' : 'locked'} ${cleared ? 'done' : ''} ${sel ? 'on' : ''}" data-act="pickstage" data-arg="${s.id}">
    <span class="jnode">${cleared ? '✓' : open ? stageNo(s) : '<i class="ico m lock sm"></i>'}</span>
    <span class="jinfo"><b>${s.name}${s.boss ? ' <em>boss</em>' : ''}</b><small>${open ? `${foesText(s)} · Lv ${s.rec}` : 'Locked'}</small></span>${stagePill(s)}</button>`;
}
function journeyHtml(r, sel) {
  const boss = STAGE[r.tower], lit = !!prog().cleared[r.tower];
  return `<h2 class="sec">${r.name} <small>${regionCleared(r)} of ${r.stages.length} cleared</small></h2>
    <div class="journey">${r.stages.map(id => journeyRow(STAGE[id], STAGE[id] === sel)).join('')}</div>
    <p class="note">${lit ? `The ${r.name} watchtower is lit.` : `Beat the boss at ${boss.name} to relight the ${r.name} watchtower.`}</p>`;
}

function dailyCard() {
  const dm = dailyMonster(), dr = dailyReward(dm), done = dailyDone();
  const left = Math.max(1, Math.ceil((new Date().setHours(24, 0, 0, 0) - Date.now()) / 3600000));
  return `<div class="daily ${done ? 'done' : ''}">
    <span class="dthumb">${artIsReady() && monArtReady(dm) ? `<img src="${monSrc(dm)}" alt="" onerror="this.remove()">` : ''}</span>
    <div class="dinfo"><b>Daily bounty</b><span>${MON[dm].name} ${resChip('gold', dr.gold)}${resChip('lumber', dr.lumber)}<span class="res"><i class="ico m swords sm"></i><b>1 gear</b></span></span><span class="muted">${done ? 'Back tomorrow' : `Ends in ${left} h · day ${dailyStreak()}${dailyStreakBonus() ? ' (+' + Math.round(dailyStreakBonus() * 100) + '%)' : ''}`}</span></div>
    ${done ? '<span class="pill ok"><i class="ico m check sm"></i>Done today</span>' : '<button class="btn small" data-act="bonus">Hunt</button>'}</div>`;
}

/* The gear a farming trip has earned so far (farmDue: the whole number is certain, worked out when the loot is claimed). */
function farmRollText(g) {
  const rate = DROP.autoPerHour * (g.hard ? HARD.farmGear : 1), n = Math.floor(farmDue(g.mins, g.hard)), each = g.hard ? `, ${HARD.dropAmount} copies each` : '';
  if (g.full) return `Gear found: ${n} ready${each}. Claim them!`;
  const next = Math.max(1, Math.ceil(((n + 1) / rate) * 60 - g.mins));
  return `Gear: about 1 every ${+(1 / rate).toFixed(1)} h${each} · ${n} earned · next in ${next} min`;
}
function farmStrip() {
  const cur = save.farm ? STAGE[save.farm.stage] : null;
  if (!cur) {
    const any = STAGES.some(farmOpen);
    return `<div class="strip idle"><i class="ico m tent"></i><div><b>Your party is resting</b><span>${any ? 'Send them to farm a stage you won with 3 stars and collect the loot later.' : 'Win a fight with 3 stars (nobody falls, 60% health left) to unlock farming there.'}</span></div></div>`;
  }
  const g = farmGain();
  return `<div class="strip">
    <div class="shead"><i class="ico m tent"></i><b>Farming at ${cur.name}${save.farm.hard ? ' (Hard)' : ''}</b><span class="muted" id="farm-time"></span></div>
    <div class="gains" id="farm-gain">${resChip('gold', g.gold)}${resChip('lumber', g.lumber)}</div>
    <div class="bar"><i id="farm-bar" style="width:${(g.mins / FARM_CAP_MIN * 100).toFixed(1)}%"></i></div>
    <button class="btn good" data-act="claim" id="claim-btn">Claim</button>
    <p class="fine" id="farm-roll">${farmRollText(g)}</p></div>`;
}

/* ------------------------------- regions ------------------------------ */
// The map shows one region at a time (a painted map per region): the region of the adventure you are looking at (the next stage by default; a region chip, a flag on the map or a stop on the road picks another).
const regionUnlocked = r => isUnlocked(STAGE[r.stages[0]]);
const regionCleared = r => r.stages.filter(id => prog().cleared[id]).length;
function currentRegion() { return REGION[selStage().region]; }          // the region of the adventure you are looking at
function regionChips() {
  const cur = currentRegion();
  return `<div class="regions" role="tablist">${REGIONS.map(r => {
    const locked = !regionUnlocked(r), done = regionCleared(r) === r.stages.length;
    return `<button class="rchip ${r === cur ? 'on' : ''} ${locked ? 'lock' : ''}" role="tab" aria-selected="${r === cur}" data-act="region" data-arg="${r.id}">
      ${locked ? '<i class="ico m lock sm"></i>' : done ? '<i class="ico m check sm"></i>' : ''}<span>${r.name}</span><small>${regionCleared(r)}/${r.stages.length}</small></button>`;
  }).join('')}</div>`;
}
/* What the map canvas draws for a region (see drawMap in sprites.js). */
function mapState(r) {
  return {
    map: r.map,
    pins: r.stages.map((id, i) => ({ id, x: r.pins[i][0], y: r.pins[i][1], n: stageNo(STAGE[id]),
      state: prog().cleared[id] ? 'cleared' : isUnlocked(STAGE[id]) ? 'open' : 'locked',
      stars: prog().cleared[id] ? starsOf(STAGE[id]) : -1 })),            // best victory stars (3 = farming is open); -1 = not cleared yet, no stars shown
    tower: { x: r.towerPos[0], y: r.towerPos[1], lit: !!prog().cleared[r.tower] },
    farming: save.farm && !!save.farm.hard === hardMode() ? save.farm.stage : null,
    home: r.home,
    more: r !== REGIONS[REGIONS.length - 1],
  };
}
const regionReady = id => !!(window.regionArt && window.regionArt[id] === 'ready');
const stageArt = s => artIsReady() && regionReady(s.region);        // this stage's pictures have downloaded

/* A hint about how the party compares with the area (recommended level is what the area was balanced for). */
function partyLevel() { return party().reduce((a, id) => a + save.heroes[id].lvl, 0) / partySize(); }
function recBadge(s) {
  const lv = partyPower(), gap = stageNeed(s) - lv;
  const [cls, txt] = gap <= 0 ? ['ok', 'Ready'] : gap <= 2 ? ['mid', 'Close'] : ['hard', 'Too strong: level up first'];
  return `<span class="rec ${cls}">Needed Lv <b>${stageNeed(s)}</b><i>·</i>Party power Lv <b>${Math.floor(lv)}</b><em>${txt}</em></span>`;
}

/* The Normal / Hard run switch above the map (after the ending). The Hard run counts its own cleared stages. */
function hardSwitchHtml() {
  if (!hardUnlocked()) return '';
  const on = hardMode(), n = STAGES.filter(s => save.hardP.cleared[s.id]).length;
  return `<div class="modesw big" role="group" aria-label="Normal run or Hard run"><button type="button" class="${on ? '' : 'on'}" data-act="hard" ${on ? '' : 'disabled'}>Normal run</button><button type="button" class="${on ? 'on' : ''}" data-act="hard" ${on ? 'disabled' : ''}>Hard run${n ? ' · ' + n + '/' + STAGES.length : ''}</button></div>${on ? `<p class="fine hardnote">${HARD_NOTE()}</p>` : ''}`;
}
function renderMap() {
  // art.js paints the map on a canvas (animated); the SVG is the fallback when drawMap is missing.
  const map = typeof drawMap === 'function'
    ? `<canvas id="map-canvas" class="map" width="1080" height="450" role="img" aria-label="Village map: tap a flag to look at that adventure"></canvas>`
    : artState('map') === 'loading'
      ? `<div class="map placeholder" role="img" aria-label="Loading the village map"><span>Loading the village…</span></div>`
      : mapSvg();

  // Groups (.vg) keep the phone order (map, adventure, camp, bounty, road, notes); on a wide screen two columns (.vcol): map and adventure on the left, camp, bounty and road on the right.
  const sel = selStage(), reg = REGION[sel.region], next = nextStage();
  const title = sel === next ? (hardMode() ? 'Next adventure (Hard)' : 'Next adventure') : prog().cleared[sel.id] ? 'Replay or farm' : 'Adventure';
  let h = `<div class="vgrid"><div class="vcol"><div class="vg o1">${hardSwitchHtml()}${map}${regionChips()}</div>`;
  h += `<div class="vg o2"><h2 class="sec">${title}</h2>${adventureCard(sel)}</div></div>`;
  h += `<div class="vcol"><div class="vg o4">${farmStrip()}${farmLogCard()}</div><div class="vg o5">${dailyCard()}${window.pwaCard ? window.pwaCard() : ''}</div><div class="vg o6">${journeyHtml(reg, sel)}</div>`;   // pwaCard: "Install the game" (pwa.js)
  h += '<div class="vg o7">';
  if (window.ach) h += ach.card();
  if (!next) h += hardMode() ? '<p class="note">You cleared every adventure on the Hard run. Win them with 3 stars to farm the best loot.</p>' : save.cleared[ENDING_LAST] ? endingCardHtml() : '<p class="note">Every watchtower is lit.</p>';
  if (devMode()) h += `<div class="card testtools"><div class="row between"><h3>Test tools</h3><span class="tag">Test period</span></div>
    <p class="sub">Want to start over? This wipes your progress and begins a brand-new game.</p>
    <button class="btn danger" data-act="resetask">Reset game data</button>
    <p class="sub" style="margin-top:12px">Testing the new areas? These shortcuts help:</p>
    <div class="row"><button class="btn alt" data-act="testunlock">Unlock all areas</button><button class="btn alt" data-act="testgold">+10,000 gold &amp; 2,000 lumber</button></div></div>`;
  return h + '</div></div></div>';
}

/* Animated map: one rAF loop at a time, stops when the canvas leaves the page or a battle opens. */
let mapRaf = 0;
function startMapLoop() {
  cancelAnimationFrame(mapRaf);
  const cvs = $('#map-canvas');
  if (!cvs || typeof drawMap !== 'function') return;
  const c = cvs.getContext('2d');
  const t0 = performance.now();
  if (!cvs.dataset.tap) {                                             // tap a flag to look at that adventure
    cvs.dataset.tap = '1';
    cvs.addEventListener('click', ev => {
      const r = cvs.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 360, y = (ev.clientY - r.top) / r.height * 150;
      let best = null, bd = 30;
      for (const p of mapState(currentRegion()).pins) { const d = Math.hypot(p.x * 360 - x, p.y * 150 - y); if (d < bd) { bd = d; best = p.id; } }
      if (best) actions.pickstage(best);
    });
  }
  const frame = now => {
    if (!cvs.isConnected) return;
    if (!B) {
      c.setTransform(cvs.width / 360, 0, 0, cvs.height / 150, 0, 0);
      c.globalAlpha = 1;
      drawMap(c, mapState(currentRegion()), (now - t0) / 1000);
    }
    mapRaf = requestAnimationFrame(frame);
  };
  mapRaf = requestAnimationFrame(frame);
}

function tickFarm() {
  const g = farmGain();
  if (!g || save.tab !== 'map') return;
  const a = $('#farm-gain'); if (!a) return;
  a.innerHTML = resChip('gold', g.gold) + resChip('lumber', g.lumber);
  $('#farm-bar').style.width = (g.mins / FARM_CAP_MIN * 100).toFixed(1) + '%';
  const m = Math.floor(g.mins), hh = Math.floor(m / 60);
  $('#farm-time').textContent = g.full ? 'Full: claim it!' : `Out ${hh}h ${m % 60}m`;
  const fr = $('#farm-roll'); if (fr) { const t = farmRollText(g); if (fr.textContent !== t) fr.textContent = t; }
  const cb = $('#claim-btn');
  if (cb) { const any = g.gold > 0 || g.lumber > 0; cb.disabled = !any; cb.classList.toggle('ready', any); }
}
setInterval(tickFarm, 1000);

/* ------------------------------ party ------------------------------- */
// The party starts with one hero (Milo). The others are hired with gold from the Recruit section; up to four fight at a time and the rest rest in camp.
const HERO_ACCENT = { milo: '#c9b27a', bren: '#c98a2b', tavi: '#4c9a5c', iona: '#b69ce0', rook: '#4fa6a0', elric: '#7078d8', maren: '#c8504a', tobin: '#e08a2c', kaia: '#b43a52' };
const heroDps = id => {
  const w = WEAPONS[save.heroes[id].weapon], st = heroStats(id);
  return st.atk * w.hits.reduce((a, b) => a + b, 0) * st.spd / w.int;
};

/* The Party tab is a list of compact hero rows (portrait, name, level, HP, damage per second, weapon and armor icons); tapping a row opens that hero's sheet with the
   full details, the two equipment slots (tap a slot to see what the hero can put on there), level up, upgrades, camp and skills. uiHero is only screen state. */
let uiHero = { open: null, slot: null, rt: null, rb: null };
const heroStatList = id => {
  const st = heroStats(id), w = WEAPONS[save.heroes[id].weapon], ab = armorBonus(id);
  const stats = [['HP', st.maxHp], ['Damage/s', heroDps(id).toFixed(1)]];
  if (w.heal) stats.push(['Heal', Math.round(st.heal * (w.healMult || 1))]);
  stats.push(['Crit', Math.round(st.crit * 100) + '%']);
  if (st.spd > 1) stats.push(['Speed', '+' + Math.round((st.spd - 1) * 100) + '%']);
  if (w.pierce) stats.push(['Pierce', Math.round(w.pierce * 100) + '%']);
  if (w.shield) stats.push(['Guard', '-' + Math.round(w.shield * 100) + '%']);
  if (ab.dr > 0) stats.push(['Armor', '-' + pct0(ab.dr) + '%']);
  return stats;
};

function partyStrip() {
  const act = party(), slots = Array.from({ length: MAX_PARTY }, (_, i) => act[i]
    ? `<span class="slot full">${heroFace(act[i])}</span>` : '<span class="slot" title="Free place">+</span>').join('');
  const next = HERO_ORDER.filter(id => !isHired(id)).sort((a, b) => HERO[a].hire - HERO[b].hire)[0], camp = hired().length - act.length;
  return `<div class="strip idle pstrip"><div class="slots">${slots}</div>
    <div><b>Your party · ${act.length} of ${MAX_PARTY}</b>
    <span>${next ? `Hire more heroes with gold: ${HERO[next].name} costs ${fmt(hireCost())}.` : 'Everyone has joined you.'}${camp > 0 ? ` ${camp} resting in camp.` : ''}</span><div class="pbtns">${hired().length > 1 ? '<button type="button" class="btn alt small posbtn" data-act="formation">Manage party</button>' : ''}<button type="button" class="btn alt small posbtn" data-act="autoequip">Auto-equip</button></div></div></div>`;
}
/* Auto-equip. Heroes with "keep this gear" on (save.heroes[id].keep) are left alone: their weapon and armor stay and the armor they wear is not given to anyone else.
   Weapons: each other hero takes the weapon of their family with the best score (weaponScore): damage per second with crits, a little extra for pierce and splash, healing for healers
   and, for a hero in the front line, shields count as more health. A weapon is only swapped for a real gain (2%). Armor: the pieces are ranked by health bonus over damage taken, then given to the
   front line first, then the back line, then the camp; inside each group tanks go first, then the hero with the most health of their own. */
const keepGear = id => !!(save.heroes[id] && save.heroes[id].keep);
function weaponScore(id, w) {
  const h = save.heroes[id], keep = h.weapon, W = WEAPONS[w]; h.weapon = w;
  try {
    const st = heroStats(id), dps = heroDps(id) * (1 + (CRIT.hero - 1) * st.crit) * (1 + 0.15 * ((W.pierce || 0) + (W.splash || 0)));
    const heal = W.heal ? st.heal * (W.healMult || 1) / 4 : 0;
    return (dps + heal) / (rowOf(id) === 'front' && W.shield ? 1 - W.shield : 1);
  } finally { h.weapon = keep; }
}
function autoEquip() {
  const sig = () => JSON.stringify(HERO_ORDER.map(id => [save.heroes[id].weapon, save.heroes[id].armor, save.heroes[id].armorG]));
  const before = sig(), free = hired().filter(id => !keepGear(id));
  for (const id of free) {
    const h = save.heroes[id], keep = h.weapon, cands = Object.keys(WEAPONS).filter(w => WEAPONS[w].fam === HERO[id].family && owned(w));
    let best = keep, bv = weaponScore(id, keep) * 1.02;                        // only change for a real gain
    for (const w of cands) { const v = weaponScore(id, w); if (v > bv) { best = w; bv = v; } }
    h.weapon = best;
  }
  const pool = [];
  for (const a of ARMOR_IDS) (save.armors[a] || []).forEach((n, g) => {
    const worn = HERO_ORDER.filter(id => keepGear(id) && save.heroes[id].armor === a && save.heroes[id].armorG === g).length, m = armGrade(a, g).mult, A = ARMORS[a];
    for (let i = 0; i < n - worn; i++) pool.push({ a, g, v: (1 + A.hp * m) / (1 - Math.min(0.5, A.dr * m)) });
  });
  pool.sort((x, y) => y.v - x.v);
  for (const id of free) { save.heroes[id].armor = 'garb'; save.heroes[id].armorG = 0; }
  const own = id => heroStats(id).maxHp, tough = ids => ids.slice().sort((a, b) => (HERO[b].tank ? 1 : 0) - (HERO[a].tank ? 1 : 0) || own(b) - own(a));
  const act = party().filter(id => free.includes(id)), order = [...tough(act.filter(id => rowOf(id) === 'front')), ...tough(act.filter(id => rowOf(id) === 'back')), ...tough(free.filter(id => !inParty(id)))];
  order.forEach((id, i) => { const p = pool[i]; if (p) { save.heroes[id].armor = p.a; save.heroes[id].armorG = p.g; } });
  sanitizeArmor(save);
  return before !== sig();
}
/* Party menu: who is in the party (add a hero from camp, rest one in camp), who stands in the front line (monsters' melee attacks hit the first hero there) and who in the back line (ranged monsters aim there). */
let uiForm = { sel: null };                                        // the hero picked in the party menu (screen state, not saved)
function formHtml() {
  const act = party(), camp = hired().filter(id => !inParty(id)), full = act.length >= MAX_PARTY, front = act.filter(id => rowOf(id) === 'front'), back = act.filter(id => rowOf(id) === 'back');
  if (uiForm.sel && !isHired(uiForm.sel)) uiForm.sel = null;
  const sel = uiForm.sel, selIn = !!sel && inParty(sel), selCamp = !!sel && !selIn, swapping = selCamp && full;
  const hp = id => heroStats(id).maxHp, short = firstName, best = act.reduce((m, id) => (hp(id) > hp(m) ? id : m), act[0]);
  const lead = front[0] || act[0], risky = lead && lead !== best && hp(lead) < 0.8 * hp(best);
  const tile = (id, lane, i) => `<button type="button" class="ftp ${lane} ${sel === id ? 'sel' : ''} ${swapping ? 'swap' : ''}" style="--hc:${HERO_ACCENT[id]}" data-act="formsel" data-arg="${id}" aria-pressed="${sel === id}">${heroFace(id)}
      <span class="ftx"><b>${short(id)}</b><small>HP ${fmt(hp(id))}${HERO[id].tank ? ' · Tank' : ''}</small></span>${lane === 'front' && i === 0 ? '<em class="first">1st hit</em>' : ''}${swapping ? `<i class="fswap">Swap in ${short(sel)}</i>` : ''}</button>`;
  const col = (cls, title, sub, ids) => `<section class="fcol ${cls}"><h3>${title}<small>${sub}</small></h3>${ids.length ? ids.map((id, i) => tile(id, cls, i)).join('') : '<p class="fempty">Empty</p>'}</section>`;
  const ctile = id => `<button type="button" class="ftc ${sel === id ? 'sel' : ''}" style="--hc:${HERO_ACCENT[id]}" data-act="formsel" data-arg="${id}" aria-pressed="${sel === id}">${heroFace(id)}<b>${short(id)}</b><small>${lvTxt(id)}</small></button>`;
  let bar;
  if (selIn) {
    const line = act.filter(x => rowOf(x) === rowOf(sel)), i = line.indexOf(sel), back = rowOf(sel) === 'back';
    bar = `<div class="factbar"><div class="fwho"><b>${HERO[sel].name}</b><small>${back ? 'Back line' : 'Front line'}${!back && i === 0 ? ' · takes the first hit' : ''}</small></div>
      <div class="fab"><button type="button" class="btn alt small" data-act="formmove" data-arg="${sel}:-1" ${i === 0 ? 'disabled' : ''}>▲ Up</button><button type="button" class="btn alt small" data-act="formmove" data-arg="${sel}:1" ${i === line.length - 1 ? 'disabled' : ''}>▼ Down</button>
      <button type="button" class="btn alt small" data-act="formrow" data-arg="${sel}">${back ? 'To front ▸' : '◂ To back'}</button>
      <button type="button" class="btn alt small frest" data-act="formrest" data-arg="${sel}" ${act.length <= 1 ? 'disabled' : ''}>Rest in camp</button></div></div>`;
  } else if (selCamp) {
    bar = `<div class="factbar"><div class="fwho"><b>${HERO[sel].name}</b><small>${lvTxt(sel)} · HP ${fmt(hp(sel))} · resting in camp</small></div>
      ${full ? '<p class="fhint">The party is full: tap a hero above to swap places with them, or rest someone first.</p>' : `<div class="fab"><button type="button" class="btn good small" data-act="formadd" data-arg="${sel}">Add to the party</button></div>`}</div>`;
  } else bar = '<div class="factbar idle"><p class="fhint">Tap a hero to move them, change their line or send them to camp.</p></div>';
  return `<div class="box formbox"><div class="sethead"><h2>Your party <small class="fcount">${act.length}/${MAX_PARTY}</small></h2><button type="button" class="setx" data-act="formclose" aria-label="Close">×</button></div>
    ${risky ? `<p class="fwarn">⚠ ${short(lead)} (HP ${fmt(hp(lead))}) takes the first hit, but ${short(best)} has ${fmt(hp(best))} HP. <button type="button" class="btn alt small" data-act="formlead" data-arg="${best}">Put ${short(best)} first</button></p>` : ''}
    <div class="fboard">${col('back', 'Back line', 'ranged monsters aim here', back)}${col('front', 'Front line', 'melee monsters hit here', front)}<div class="fenemy" aria-hidden="true">Enemies</div></div>
    ${bar}
    ${camp.length ? `<h3 class="fcamph">In camp <small>${full ? 'the party is full' : 'tap to add'}</small></h3><div class="fcamp">${camp.map(ctile).join('')}</div>` : ''}
    <button type="button" class="btn primary small" data-act="formclose">Done</button></div>`;
}
function showFormation() {
  closeFormation(); uiForm.sel = null;
  const d = document.createElement('div');
  d.className = 'result dialog formdlg'; d.id = 'form-dialog'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Your party');
  d.innerHTML = formHtml();
  d.addEventListener('click', e => { if (e.target === d) closeFormation(); });
  document.body.appendChild(d);
}
function closeFormation() { const d = document.getElementById('form-dialog'); if (d) d.remove(); }
function refreshFormation() { const d = document.getElementById('form-dialog'); if (d) { const sc = d.querySelector('.formbox'); const top = sc ? sc.scrollTop : 0; d.innerHTML = formHtml(); const nb = d.querySelector('.formbox'); if (nb) nb.scrollTop = top; } }
/* send a hired hero to the party or to camp */
function campRow(id) {
  if (inParty(id)) return save.party.length > 1 ? `<div class="campbar"><button class="btn alt small" data-act="torest" data-arg="${id}">Rest in camp</button></div>` : '';
  const full = save.party.length >= MAX_PARTY;
  return `<div class="campbar"><span class="tag lock">In camp</span><button class="btn alt small" data-act="toparty" data-arg="${id}" ${full ? 'disabled' : ''}>Join the party</button>${full ? `<span class="hint">The party is full (${MAX_PARTY}): rest someone first.</span>` : ''}</div>`;
}

function heroRow(id) {
  const d = HERO[id], s = save.heroes[id], st = heroStats(id), w = WEAPONS[s.weapon], A = ARMORS[s.armor] || ARMORS.garb, camp = !inParty(id);
  const eq = (icon, name, color) => `<span class="heq" style="--g:${color}" title="${name}">${itemIcon(icon, 'sm')}</span>`;
  return `<button class="hrow ${camp ? 'camp' : ''}" style="--hc:${HERO_ACCENT[id]}" data-act="heroopen" data-arg="${id}">
    <canvas class="hrport" data-hero="${id}" data-scale="0.6" width="64" height="72"></canvas>
    <span class="hmain"><span class="hrow1"><b>${d.name}</b><em class="lvl">${lvTxt(id)}</em></span>
      <span class="hrow2"><span>${d.role}</span>${camp ? '<em class="tag lock">Camp</em>' : ''}</span><span class="hrow3">HP <b>${st.maxHp}</b> · Damage <b>${heroDps(id).toFixed(1)}</b>/s</span></span>
    <span class="hequip">${eq(s.weapon, w.name, GRADES[heroGrade(id)].color)}${eq(s.armor, A.name, A.tier ? armGrade(s.armor, s.armorG).color : '#6b7a66')}</span><i class="chev">›</i></button>`;
}

/* The lists a hero can choose from when a slot is open in the sheet. */
/* What this hero would get from a weapon: the same maths as the hero row, with this hero's level, training and the best grade of that weapon they own (the weapon is swapped for a moment, like weaponScore does). */
function weaponFacts(id, x) {
  const h = save.heroes[id], keep = h.weapon, W = WEAPONS[x]; h.weapon = x;
  try {
    const st = heroStats(id);
    return { dps: heroDps(id), crit: st.crit, every: W.int / st.spd, hit: st.atk * W.hits[0], hits: W.hits.length, heal: W.heal ? st.heal * (W.healMult || 1) : 0 };
  } finally { h.weapon = keep; }
}
/* The numbers and the effect of each weapon as small chips; the other weapons also show how their damage per second compares with the one in hand. */
function weaponStatChips(id, x) {
  const W = WEAPONS[x], f = weaponFacts(id, x), now = weaponFacts(id, save.heroes[id].weapon), diff = f.dps - now.dps, pc = v => Math.round(v * 100) + '%';
  const chip = (label, val, cls) => `<span class="wchip ${cls || ''}">${label ? `<em>${label}</em>` : ''}<b>${val}</b></span>`;
  const out = [chip('Damage', f.dps.toFixed(1) + '/s'), save.heroes[id].weapon === x ? '' : chip('', (diff >= 0 ? '+' : '') + diff.toFixed(1) + ' vs now', diff >= 0.05 ? 'up' : diff <= -0.05 ? 'dn' : ''),
    chip('Crit', pc(f.crit)), chip('Attacks', (1 / f.every).toFixed(2) + ' per sec'),
    chip('Each attack', f.hits > 1 ? `${f.hits} hits of ${Math.round(f.hit)}` : Math.round(f.hit) + ' damage')];
  if (f.heal) out.push(chip('Heals', String(Math.round(f.heal))));
  const fx = [W.ranged && 'Ranged', W.splash && `Hits the others for ${pc(W.splash)}`, W.behind && `Hits the one behind for ${pc(W.behind)}`, W.pierce && `Ignores ${pc(W.pierce)} armor`, W.shield && `You take ${pc(W.shield)} less damage`,
    W.curse && `You take ${pc(W.curse)} more damage`, W.stunChance && `${pc(W.stunChance)} chance to stun`].filter(Boolean);
  return `<span class="wstats">${out.join('')}</span>${fx.length ? `<span class="wstats fx">${fx.map(t => `<span class="wchip fxc">${t}</span>`).join('')}</span>` : ''}`;
}
function weaponPickRows(id) {
  const d = HERO[id], s = save.heroes[id];
  return Object.keys(WEAPONS).filter(x => WEAPONS[x].fam === d.family && owned(x)).map(x => {
    const n = save.items[x].reduce((a, b) => a + b, 0);
    return `<button class="weapon ${s.weapon === x ? 'on' : ''}" data-act="equip" data-arg="${id}:${x}">
      ${itemIcon(x, 'sm')}<span><b>${WEAPONS[x].name}</b><small>${WEAPONS[x].desc}</small>${weaponStatChips(id, x)}</span>
      <span class="wmeta">${gradeTag(bestGrade(x))}<small>${n > 1 ? `${n} owned` : ''}</small></span></button>`;
  }).join('') + '<p class="fine">Numbers are for this hero with the best grade of each weapon they own. A hero always wields the best grade they own. Merge copies in the Forge.</p>';
}
function armorPickRows(id) {
  const s = save.heroes[id], rows = [];
  const row = (a, g, act, note, on) => {
    const A = ARMORS[a], m = A.tier ? armGrade(a, g).mult : 1;
    rows.push(`<button class="weapon ${on ? 'on' : ''}" ${on ? 'disabled' : `data-act="${act}" data-arg="${id}:${a}:${g}"`}>${itemIcon(a, 'sm')}<span><b>${A.name}</b><small>${A.tier ? `HP +${pct0(A.hp * m)}% · -${pct0(Math.min(0.5, A.dr * m))}% damage.` : A.desc}</small></span>
      <span class="wmeta">${A.tier ? armTag(a, g) : ''}<small>${note}</small></span></button>`);
  };
  row('garb', 0, 'equiparmor', s.armor === 'garb' ? 'worn' : '', s.armor === 'garb');
  for (const a of ARMOR_IDS) for (let g = (save.armors[a] || []).length - 1; g >= 0; g--) {
    if (!((save.armors[a] || [])[g] > 0)) continue;
    const mine = s.armor === a && s.armorG === g, free = freeArmor(a, g), other = wearers(a, g).filter(x => x !== id);
    if (mine) row(a, g, '', 'worn', true);
    else if (free > 0) row(a, g, 'equiparmor', free > 1 ? free + ' free' : '', false);
    else row(a, g, 'takearmor', 'take it from ' + firstName(other[0]), false);
  }
  return rows.join('') + '<p class="fine">Armor comes from fights and farming. A copy is worn by one hero at a time; you can take it from another hero, who goes back to the plain garb.</p>';
}

/* Tapping the Specialty chip explains it with this hero's own numbers. */
function showSpecInfo(id) {
  closeSpecInfo();
  const k = HERO[id].spec, base = Math.round(TRAIN[k].per * 1000) / 10, boosted = Math.round(trPer(id, k) * 1000) / 10;
  const limit = k === 'spd' ? ' Haste can never go past +200% attack speed.' : k === 'crit' ? ' Critical chance can never go past 80% in total.' : '';
  const d = document.createElement('div');
  d.className = 'result dialog'; d.id = 'spec-info'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Specialty');
  d.innerHTML = `<div class="box"><h2>Specialty: ${TRAIN[k].name}</h2>
    <p class="note"><b>${firstName(id)}</b> is naturally best at <b>${TRAIN[k].name}</b>. Every level of it gives <b>${TRAIN[k].what(boosted)}</b> instead of the usual ${TRAIN[k].what(base)}: one and a half times as much.</p>
    <p class="note">You can train any of the four stats. A specialty just pays off more, so it is the best place for a hero's first levels.${limit}</p>
    <div class="stack"><button class="btn primary" data-act="specclose">Got it</button></div></div>`;
  d.addEventListener('click', ev => { if (ev.target === d) closeSpecInfo(); });
  document.body.appendChild(d);
}
function closeSpecInfo() { const d = document.getElementById('spec-info'); if (d) d.remove(); }
/* The Training card of a hero's sheet: four stats, one is the hero's specialty. */
/* The hero's EXP bar: levels come from fights and farming, not from gold. */
function rebirthHtml(id) {
  const h = save.heroes[id], n = h.rb || 0, ask = uiHero.rb === id, at = h.lvl >= LEVEL_CAP;
  if (!at && !n) return '';
  const now = Math.round(RB_GAIN * n * 100), next = Math.round(RB_GAIN * (n + 1) * 100), m = rbMult(n);
  const worth = n ? `<small class="rbnow">Rebirths multiply HP and damage by ${m.toFixed(1)}: HP ${heroStats(id).maxHp} instead of ${Math.round(heroStats(id).maxHp / m)}, damage ${heroDps(id).toFixed(1)}/s instead of ${(heroDps(id) / m).toFixed(1)}/s.</small>` : '';
  return `<div class="rebirth ${at ? 'ready' : ''}"><div><b>${n ? 'Reborn ' + n + (n > 1 ? ' times' : ' time') + ': +' + now + '% to all stats' : 'Rebirth'}</b>
    <small>${at ? `${HERO[id].name.split(' ')[0]} is at the top level. Rebirth sends Level and all training back to the start (weapon, armor, skills and gold stay) and adds +${Math.round(RB_GAIN * 100)}% to all stats for good (+${next}% in total).` : `At level ${LEVEL_CAP} a hero can be reborn: back to level 1 with +${Math.round(RB_GAIN * 100)}% to all stats for good.`}</small>${worth}</div>
    ${at ? `<button type="button" class="btn ${ask ? 'danger' : 'primary'} small" data-act="rebirth" data-arg="${id}">${ask ? 'Tap again to confirm: back to level 1, training is lost' : 'Rebirth'}</button>` : ''}</div>`;
}
function expBarHtml(id) {
  const h = save.heroes[id], need = expNeed(h.lvl);
  if (h.lvl >= LEVEL_CAP) return `<div class="expbar"><div class="exptop"><b>Level ${h.lvl}</b><small>Top level</small></div><div class="expfill"><i style="width:100%"></i></div></div>${rebirthHtml(id)}`;
  return `${rebirthHtml(id)}<div class="expbar"><div class="exptop"><b>Level ${h.lvl}</b><small>${fmt(h.xp || 0)} / ${fmt(need)} EXP</small></div>
    <div class="expfill"><i style="width:${Math.min(100, Math.round(100 * (h.xp || 0) / need))}%"></i></div>
    <small class="fine">Win fights and send the party farming to earn EXP. Each level adds 1% to all stats, lets you train every stat one level higher and unlocks skills.</small></div>`;
}
function trainHtml(id) {
  const spent = trSpent(id), anyTrained = trTotal(id) > 0, ask = uiHero.rt === id;
  const rows = TRAIN_KEYS.map(k => {
    const c = trCost(id, k), can = canAfford(c);
    const lv = trLv(id, k), per = trPer(id, k), gate = lv >= save.heroes[id].lvl, spec = HERO[id].spec === k;       // a stat can not pass the hero's level
    const per1 = Math.round(per * 1000) / 10, now = trBonus(id, k), atCap = (k === 'spd' && now >= 2) || (k === 'crit' && heroStats(id).crit >= 0.8);
    return `<div class="trow ${spec ? 'spec' : ''}"><div class="trname"><b>${TRAIN[k].name} <em class="trl">Lv ${lv}</em>${spec ? ` <button type="button" class="spectag" data-act="specinfo" data-arg="${id}" aria-label="What is a specialty?">Specialty <i>?</i></button>` : ''}</b>
      <small>${TRAIN[k].what(per1)} per level${lv >= TRAIN_FULL ? ' (a bit less each level now)' : ''}</small>${lv ? `<small class="now">Now ${TRAIN[k].what(Math.round(now * 1000) / 10)}${atCap ? ' (maximum)' : ''}</small>` : ''}</div>
      <span class="trbtns">${(() => { const mx = trainMaxCount(id, k); return `<button class="btn good small" data-act="trainmax" data-arg="${id}:${k}" title="Train as many levels as your gold and lumber allow" ${mx.n >= 1 ? '' : 'disabled'}>Max${mx.n >= 1 ? ' +' + mx.n : ''}</button>`; })()}<button class="btn ${spec ? 'primary' : 'alt'} small" data-act="train" data-arg="${id}:${k}" ${can && !gate && !atCap ? '' : 'disabled'}>${atCap ? 'Maximum' : gate ? `Needs hero Lv ${lv + 1} (EXP)` : `+1 <span class="cost">${costHtml(c)}</span>`}</button></span></div>`;
  }).join('');
  return `<div class="train"><h4>Training <small>the more you train, the more a level costs (a stat that is behind costs less), and a stat can't pass the hero's level (win fights to level up)</small></h4>${rows}
    ${anyTrained ? `<button type="button" class="btn alt small trreset" data-act="trainreset" data-arg="${id}">${ask ? `Tap again: refund ${fmt(Math.floor(spent.gold * 0.7))} gold and ${fmt(Math.floor(spent.lumber * 0.7))} lumber` : 'Reset training (70% refund)'}</button>` : ''}</div>`;
}
/* One level of one stat if the hero's level, the stat's cap and the gold and lumber in hand allow it (no sound, no saving: trainmax loops over it and trainMaxCount tries it on a copy). */
function trainStep(id, k) {
  const lv = trLv(id, k), c = trCost(id, k), st0 = heroStats(id);
  if (lv >= save.heroes[id].lvl || (k === 'spd' && trBonus(id, 'spd') >= 2) || (k === 'crit' && st0.crit >= 0.8) || !canAfford(c)) return false;
  pay(c); trPay(id, c);
  if (k === 'atk') save.heroes[id].up++; else { save.heroes[id].tr = save.heroes[id].tr || {}; save.heroes[id].tr[k] = lv + 1; }
  return true;
}
function trainMaxCount(id, k) {                                        // how many levels of that stat the gold and lumber in hand buy: tried on a copy, then put back
  const snap = JSON.stringify([save.gold, save.lumber, save.heroes[id]]); let n = 0;
  try { while (n < 500 && trainStep(id, k)) n++; } finally { const [g, l, h] = JSON.parse(snap); save.gold = g; save.lumber = l; save.heroes[id] = h; }
  return { n };
}
function heroSheet(id) {
  const d = HERO[id], s = save.heroes[id], st = heroStats(id), w = WEAPONS[s.weapon], A = ARMORS[s.armor] || ARMORS.garb, ab = armorBonus(id);
  const pickW = uiHero.slot === 'weapon', pickA = uiHero.slot === 'armor';
  const slot = (kind, icon, label, name, tag, note, on) => `<button class="hslot ${on ? 'on' : ''}" data-act="heroslot" data-arg="${kind}">${itemIcon(icon, 'sm')}<span class="hsinfo"><em>${label}</em><b>${name}</b><small>${note}</small></span>${tag}<i class="chev">${on ? '⌃' : '›'}</i></button>`;
  return `<div class="fsheet-wrap hsheet"><div class="fsheet-back" data-act="heroclose"></div>
    <div class="fsheet" role="dialog" aria-label="${d.name}" style="--hc:${HERO_ACCENT[id]}"><button class="fsheet-x" data-act="heroclose" aria-label="Close">×</button>
      <div class="hhead">
        <canvas class="hport" data-hero="${id}" width="240" height="260"></canvas>
        <div class="hinfo">
          <div class="hname"><h3>${d.name}</h3><span class="lvl">${lvTxt(id)}</span></div>
          <p class="hrole">${d.role}</p>
          <div class="stats">${heroStatList(id).map(([k, v]) => `<span class="stat"><em>${k}</em><b>${v}</b></span>`).join('')}</div>
        </div>
      </div>
      <p class="hblurb">${d.blurb}</p>
      <div class="hslots">
        ${slot('weapon', s.weapon, 'Weapon', w.name, gradeTag(heroGrade(id)), `${FAMILY[d.family]} · Power +${s.up} · Crit ${Math.round(st.crit * 100)}%`, pickW)}
        ${pickW ? `<div class="weapons hpick">${weaponPickRows(id)}</div>` : ''}
        ${slot('armor', s.armor, 'Armor', A.name, A.tier ? armTag(s.armor, s.armorG) : '', A.tier ? `HP +${pct0(ab.hp)}% · -${pct0(ab.dr)}% damage` : 'No bonus: tap to choose armor', pickA)}
        ${pickA ? `<div class="weapons hpick">${armorPickRows(id)}</div>` : ''}
      </div>
      <button type="button" class="btn alt small keepbtn ${keepGear(id) ? 'on' : ''}" data-act="herokeep" data-arg="${id}" aria-pressed="${keepGear(id)}">${keepGear(id) ? '🔒 Auto-equip keeps this gear' : 'Auto-equip may change this gear'}</button>
      ${expBarHtml(id)}
      ${trainHtml(id)}
      ${campRow(id)}
      ${typeof skillsCardHtml === 'function' ? skillsCardHtml(id) : ''}
    </div></div>`;
}

/* A hero hired later joins at 70% of your best hero's level (at least 1), so a 20,000 gold hero is useful at once instead of needing thousands of gold of levels. */
const JOIN_SHARE = 0.7;
function joinLevel() { return Math.max(1, Math.floor(JOIN_SHARE * Math.max(1, ...HERO_ORDER.filter(isHired).map(x => save.heroes[x].lvl)))); }
function recruitCard(id) {
  const d = HERO[id], short = hireCost() - save.gold, can = short <= 0, jl = joinLevel();
  return `<article class="herocard recruit" style="--hc:${HERO_ACCENT[id]}">
    <div class="hhead">
      <canvas class="hport" data-hero="${id}" width="240" height="260"></canvas>
      <div class="hinfo">
        <div class="hname"><h3>${d.name}</h3><span class="lvl hire">For hire</span></div>
        <p class="hrole">${d.role}</p>
        <p class="hblurb">${d.blurb}</p>
      </div>
    </div>
    <div class="hactions">
      <button class="btn primary sm" data-act="hire" data-arg="${id}" ${can ? '' : 'disabled'}>Hire <span class="cost">${costHtml({ gold: hireCost() })}</span></button>
      ${can ? '' : `<span class="hint">Need ${fmt(short)} more gold</span>`}
      ${jl > 1 ? `<span class="hint">Joins at Lv ${jl}</span>` : ''}
    </div>
  </article>`;
}

/* The orange dot on the Party tab button says "something to do here"; this card is the same dot with the sentence, at the top of the tab
   (same tests as tabBadges: a weak party that can pay for training, or enough gold to hire). */
function partyNudges() {
  const card = (title, text, btn, act, arg) => `<div class="nudge"><i class="ndot" aria-hidden="true"></i><div><b>${title}</b><span>${text}</span></div><button type="button" class="btn good small" data-act="${act}" ${arg ? `data-arg="${arg}"` : ''}>${btn}</button></div>`;
  let h = '';
  if (needsLevels() && canLevelAny()) {
    const id = party().filter(canLevelHero).sort((a, b) => powerLevel(a) - powerLevel(b))[0];
    h += card(`${firstName(id)} can train`, `The next adventure is too strong for the party. You have the gold to train: open ${firstName(id)} and tap a Train button.`, `Open ${firstName(id)}`, 'heroopen', id);
  }
  if (canHireNow()) {
    const next = HERO_ORDER.filter(x => !isHired(x)).sort((a, b) => HERO[a].hire - HERO[b].hire)[0];
    h += card(`You can hire ${HERO[next].name}`, `Hiring costs ${fmt(hireCost())} gold and you have ${fmt(save.gold)}. The Recruit cards are at the bottom of this tab: tap Hire on one.`, 'Go to Recruit', 'torecruit');
  }
  return h;
}
function renderParty() {
  const act = party(), camp = hired().filter(id => !inParty(id));
  let h = partyStrip() + partyNudges();
  h += `<h2 class="sec">Party <small>${act.length} of ${MAX_PARTY} · tap a hero</small></h2><div class="hlist">` + act.map(heroRow).join('') + '</div>';
  if (camp.length) h += `<h2 class="sec">In camp <small>resting: they still earn half the EXP and keep their gear</small></h2><div class="hlist">` + camp.map(heroRow).join('') + '</div>';
  const rec = HERO_ORDER.filter(id => !isHired(id)).sort((a, b) => HERO[a].hire - HERO[b].hire);
  if (rec.length) h += `<h2 class="sec" id="recruit">Recruit <small>pay with gold</small></h2><div class="cgrid">` + rec.map(recruitCard).join('') + '</div>';
  if (uiHero.open && isHired(uiHero.open)) h += heroSheet(uiHero.open);
  return h;
}

/* Draws every portrait canvas: the hero with the given weapon (data-weapon, default: what they wield). data-scale sizes the hero. */
function paintPortraits() {
  if (artState('units') === 'loading') return;      // wait for the illustrated heroes instead of flashing the drawn ones
  document.querySelectorAll('canvas[data-hero]').forEach(cv => {
    const id = cv.dataset.hero, c = cv.getContext('2d'), k = Number(cv.dataset.scale || 2);
    c.clearRect(0, 0, cv.width, cv.height);
    c.save(); c.scale(k, k);
    drawHero(c, id, cv.width / (2 * k), (cv.height - 10) / k, { weapon: cv.dataset.weapon || save.heroes[id].weapon, armor: save.heroes[id].armor, t: 0 });
    c.restore();
  });
}

/* ------------------------------ forge ------------------------------- */
// Weapons cannot be bought. The Forge lists every weapon, groups them by hero, and merges copies into higher grades.
const WIELDER = Object.fromEntries(HERO_ORDER.map(id => [HERO[id].family, id]));

/* Every stage where a weapon can drop, with the grade it drops at and the real chance per won fight (folded). */
function weaponDropsHtml(w) {                      // (also used by armor cards: it only reads the stage drop tables)
  const rows = [], rate = dropRatePerWin();
  for (const r of REGIONS) {
    const list = r.stages.map(id => STAGE[id]).filter(s => (s.drops || []).some(([x]) => x === w));
    if (!list.length) continue;
    rows.push(`<div class="wdregion">${r.name}</div>` + list.map(s => {
      const total = s.drops.reduce((a, [, wt]) => a + wt, 0), wt = s.drops.find(([x]) => x === w)[1];
      const label = `<span>${s.name}${s.boss ? ' <em>boss</em>' : ''}</span>${gradeTag(s.dropGrade || 0)}<b>${pctText(rate * wt / total)}</b>`;
      return isUnlocked(s)                                   // a stage you can already reach: tap to fight there
        ? `<button type="button" class="wdrow go" data-act="fight" data-arg="${s.id}" title="Fight at ${s.name}">${label}<i class="wdgo">Fight ›</i></button>`
        : `<div class="wdrow locked" title="Clear ${s.req && STAGE[s.req] ? STAGE[s.req].name : 'the stage before'} first">${label.replace('<span>', '<span><i class="ico m lock sm"></i> ')}</div>`;
    }).join(''));
  }
  const n = STAGES.filter(s => (s.drops || []).some(([x]) => x === w)).length, key = 'wdrop-' + w;
  return `<details class="drops wdrops" data-key="${key}" ${uiOpen.has(key) ? 'open' : ''}><summary><span>Where it drops</span><em>${n} stage${n === 1 ? '' : 's'}</em></summary>
    <div class="wdlist">${rows.join('')}</div><p class="fine">Chance per fight you win, on average. Later regions drop better grades. Tap a stage you have reached to fight there.</p></details>`;
}
const raidArmorNote = A => `<p class="fine">Raid armor: bought in the Raid tab for ${A.raid} Raid Tokens (it never drops). Merge three copies of one grade into the next: +10% stronger each time, and there is no top grade. Damage reduction stops at 50%.</p>`;
const legendNote = W => `<p class="fine">Legendary: bought in the Raid tab for ${W.legend} Raid Tokens (it never drops). Merge three copies into a Mythic one.</p>`;
function weaponCard(w) {
  const W = WEAPONS[w], items = save.items[w], total = items.reduce((a, b) => a + b, 0), who = WIELDER[W.fam], hero = HERO[who];
  if (!total) {
    return `<article class="weaponcard locked"><div class="wport">${itemIcon(w)}</div>
      <div class="winfo"><div class="wtop"><h4>${W.name}</h4><span class="pill lock"><i class="ico m lock sm"></i>${W.legend ? 'Raid shop' : 'Not found'}</span></div>
        <p class="wdesc">${W.desc} <span class="wcrit">Crit ${Math.round(W.crit * 100)}%</span></p>${W.legend ? legendNote(W) : weaponDropsHtml(w)}</div></article>`;
  }
  const best = bestGrade(w), ready = items.some((n, g) => g < GRADES.length - 1 && n >= MERGE_N);
  const rows = [];
  for (let gr = 0; gr < GRADES.length; gr++) {
    const n = items[gr] || 0;
    if (!n) continue;
    const last = gr === GRADES.length - 1, can = !last && n >= MERGE_N, inUse = gr === best && save.heroes[who].weapon === w && isHired(who);          // the hero uses the best copy: it is one of the ×N, not an extra
    const pips = last ? '' : `<span class="pips" aria-label="${Math.min(n, MERGE_N)} of ${MERGE_N}">${Array.from({ length: MERGE_N }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
    rows.push(`<div class="mergerow ${can ? 'can' : ''}"><span class="mleft">${gradeTag(gr)}<b>×${n}</b><small>${inUse ? 'in use · ' : ''}+${Math.round((GRADES[gr].mult - 1) * 100)}%</small></span>${
      last ? '<small>Max grade</small>' : `${pips}<button class="btn ${can ? 'good' : 'alt'} small" data-act="merge" data-arg="${w}:${gr}" ${can ? '' : 'disabled'}>Merge → ${GRADES[gr + 1].name}</button>`}</div>`);
  }
  const equipped = save.heroes[who].weapon === w, hired = isHired(who);
  const foot = !hired ? `<span class="hint">${hero.name} isn't in your party yet.</span>`
    : equipped ? `<span class="pill ok"><i class="ico m check sm"></i>${hero.name} wields this</span>`
    : `<button class="btn alt small" data-act="equip" data-arg="${who}:${w}">Equip on ${hero.name}</button>`;
  return `<article class="weaponcard ${ready ? 'ready' : ''}" style="--g:${GRADES[best].color}">
    <div class="wport">${itemIcon(w)}</div>
    <div class="winfo"><div class="wtop"><h4>${W.name}</h4>${gradeTag(best)}</div>
      <p class="wdesc">${W.desc} <span class="wcrit">Crit ${Math.round(W.crit * 100)}%</span></p>
      <div class="mergelist">${rows.join('')}</div>
      ${W.legend ? legendNote(W) : weaponDropsHtml(w)}
      <div class="wfoot">${foot}</div></div></article>`;
}

/* An armor in the Forge: grades owned with merge buttons, who wears each copy, and where it drops. Equipping is done on the Party tab. */
function armorCard(a) {
  const A = ARMORS[a], items = save.armors[a], total = armorTotal(a);
  const stat = (g) => `HP +${pct0(A.hp * armGrade(a, g).mult)}% · -${pct0(Math.min(0.5, A.dr * armGrade(a, g).mult))}% damage`;
  if (!total) {
    return `<article class="weaponcard locked"><div class="wport">${itemIcon(a)}</div>
      <div class="winfo"><div class="wtop"><h4>${A.name}</h4><span class="pill lock"><i class="ico m lock sm"></i>${A.raid ? 'Raid shop' : 'Not found'}</span></div>
        <p class="wdesc">${A.desc} <span class="wcrit">${stat(0)}</span></p>${A.raid ? raidArmorNote(A) : weaponDropsHtml(a)}</div></article>`;
  }
  const best = items.reduce((b, n, g) => (n > 0 ? g : b), 0), ready = items.some((n, g) => g < armTop(a) && freeArmor(a, g) >= MERGE_N);
  const rows = [];
  for (let gr = 0; gr < items.length; gr++) {
    const n = items[gr] || 0;
    if (!n) continue;
    const last = gr >= armTop(a), free = freeArmor(a, gr), can = !last && free >= MERGE_N, who = wearers(a, gr);
    const pips = last ? '' : `<span class="pips" aria-label="${Math.min(free, MERGE_N)} of ${MERGE_N} free copies">${Array.from({ length: MERGE_N }, (_, i) => `<i class="${i < free ? 'on' : ''}"></i>`).join('')}</span>`;          // pips: the copies nobody wears (only those can merge)
    rows.push(`<div class="mergerow ${can ? 'can' : ''}"><span class="mleft">${armTag(a, gr)}<b>×${n}</b><small>${who.length ? who.length + ' worn · ' : ''}${stat(gr)}</small></span>${
      last ? '<small>Max grade</small>' : `${pips}<button class="btn ${can ? 'good' : 'alt'} small" data-act="merge" data-arg="${a}:${gr}" ${can ? '' : 'disabled'}>Merge → ${armGrade(a, gr + 1).name}</button>`}</div>${
      who.length ? `<p class="fine">Worn by ${who.map(id => HERO[id].name).join(', ')}.</p>` : ''}`);
  }
  return `<article class="weaponcard ${ready ? 'ready' : ''}" style="--g:${armGrade(a, best).color}">
    <div class="wport">${itemIcon(a)}</div>
    <div class="winfo"><div class="wtop"><h4>${A.name}</h4>${armTag(a, best)}</div>
      <p class="wdesc">${A.desc}</p>
      <div class="mergelist">${rows.join('')}</div>
      ${A.raid ? raidArmorNote(A) : weaponDropsHtml(a)}</div></article>`;
}
/* The Forge shows every weapon and armor as a small tile (filter chips on top: Ready to merge, All, Armor, one per hero); a tap opens the full card (grades, merge,
   equip, where it drops) in a sheet. uiForge is only screen state (not saved). */
let uiForge = { filter: 'all', open: null };
const firstName = id => HERO[id].name.replace(/^Brother /, '').split(' ')[0];       // Brother Tobin -> Tobin
function forgeItems() {
  const list = [], top = GRADES.length - 1;
  for (const fam of Object.keys(FAMILY)) for (const w of Object.keys(WEAPONS).filter(x => WEAPONS[x].fam === fam)) {
    const items = save.items[w], who = WIELDER[fam], total = items.reduce((x, y) => x + y, 0);
    list.push({ id: w, armor: false, group: who, total, best: total ? bestGrade(w) : -1, ready: items.some((n, g) => g < top && n >= MERGE_N), used: isHired(who) && save.heroes[who].weapon === w ? 1 : 0 });
  }
  list.push({ id: 'garb', armor: true, garb: true, group: 'armor', total: 1, best: 0, ready: false, used: HERO_ORDER.filter(id => save.heroes[id].armor === 'garb').length });   // the plain outfit: always yours, lets a hero take armor off
  for (const a of ARMOR_IDS) {
    const items = save.armors[a], total = armorTotal(a);
    list.push({ id: a, armor: true, group: 'armor', total, best: total ? items.reduce((b, n, g) => (n > 0 ? g : b), 0) : -1, ready: items.some((n, g) => g < armTop(a) && freeArmor(a, g) >= MERGE_N),
      used: HERO_ORDER.filter(id => save.heroes[id].armor === a).length });
  }
  return list;
}
const forgeShown = (it, f) => f === 'all' || (f === 'ready' && it.ready) || (f === 'armor' && it.armor) || (!it.armor && it.group === f) || (it.armor && !!HERO[f]);          // a hero's filter shows their weapons and the armor they can wear
/* Copies per grade, one coloured dot per grade you own ("2" in the Rare colour...): three of the SAME grade can merge, ×3 over three grades cannot. */
function forgeDots(id) {
  const items = (isArmor(id) ? save.armors : save.items)[id] || [];
  const d = items.map((n0, g) => { const n = isArmor(id) ? freeArmor(id, g) : n0, G = isArmor(id) ? armGrade(id, g) : GRADES[g], top = isArmor(id) ? armTop(id) : GRADES.length - 1; return n > 0 ? `<i class="fdot ${n >= MERGE_N && g < top ? 'can' : ''}" style="--g:${G.color}" title="${n} ${G.name}${isArmor(id) ? ' not worn' : ''}">${n}</i>` : ''; }).join('');
  return d ? `<span class="fdots" aria-label="Copies per grade">${d}</span>` : '';
}
function forgeTile(it, hero) {                                  // hero = the hero filter in use: the check mark then means "this hero wears it"
  const info = itemInfo(it.id), has = it.total > 0, used = hero && it.armor ? (save.heroes[hero].armor === it.id ? 1 : 0) : (it.garb ? 0 : it.used);
  return `<button class="ftile ${has ? '' : 'locked'} ${it.ready ? 'ready' : ''}" style="--g:${has ? (it.armor ? armGrade(it.id, it.best) : GRADES[it.best]).color : '#53635a'}" data-act="forgeopen" data-arg="${it.id}" aria-label="${info.name}">
    ${it.ready ? '<i class="fbadge">Merge</i>' : ''}${has && it.total > 1 ? `<i class="fcount">×${it.total}</i>` : ''}
    <span class="ficon">${itemIcon(it.id)}</span><b class="fname">${info.name}</b>${has && !it.garb ? forgeDots(it.id) : ''}
    <span class="fmeta">${it.garb ? '<small>Starter</small>' : has ? (it.armor ? armTag(it.id, it.best) : gradeTag(it.best)) : '<i class="ico m lock sm"></i>Not found'}${used ? '<em class="fworn" title="In use">✓</em>' : ''}</span></button>`;
}
/* The armor sheet also lists the heroes, so a piece can be put on from the Forge (the best copy nobody wears). */
function armorWearRow(a) {
  const btns = hired().map(id => {
    const mine = save.heroes[id].armor === a;
    let g = a === 'garb' ? 0 : -1;                                // the plain garb never runs out
    for (let k = (save.armors[a] || []).length - 1; k >= 0 && g < 0; k--) if (freeArmor(a, k) > 0) g = k;
    const label = firstName(id);
    return mine ? `<button class="btn good small" disabled>✓ ${label}</button>`
      : `<button class="btn alt small" data-act="equiparmor" data-arg="${id}:${a}:${g}" ${g < 0 ? 'disabled' : ''}>${label}</button>`;
  }).join('');
  return `<div class="wearrow"><span class="wlabel">Put on</span><div class="wearbtns">${btns}</div></div>`;
}
function garbCard() {
  const A = ARMORS.garb, who = hired().filter(id => save.heroes[id].armor === 'garb');
  return `<article class="weaponcard"><div class="wport">${itemIcon('garb')}</div><div class="winfo"><div class="wtop"><h4>${A.name}</h4></div>
    <p class="wdesc">${A.desc} It gives no bonus; put it on to take armor off.</p>${who.length ? `<p class="fine">Worn by ${who.map(id => HERO[id].name).join(', ')}.</p>` : ''}</div></article>`;
}
function forgeSheet(id) {
  const arm = isArmor(id);
  return `<div class="fsheet-wrap"><div class="fsheet-back" data-act="forgeclose"></div>
    <div class="fsheet" role="dialog" aria-label="${itemInfo(id).name}"><button class="fsheet-x" data-act="forgeclose" aria-label="Close">×</button>
      ${id === 'garb' ? garbCard() : arm ? armorCard(id) : weaponCard(id)}${arm && (id === 'garb' || armorTotal(id)) ? armorWearRow(id) : ''}</div></div>`;
}
function renderForge() {
  const items = forgeItems(), readyN = items.filter(i => i.ready).length;
  if (uiForge.filter === 'ready' && !readyN) uiForge.filter = 'all';
  const f = uiForge.filter;
  const chip = (key, label, extra, cls, style) => `<button class="fchip ${f === key ? 'on' : ''} ${cls || ''}" data-act="forgefilter" data-arg="${key}" ${style ? `style="${style}"` : ''}>${label}${extra ? `<small>${extra}</small>` : ''}</button>`;
  const real = items.filter(i => !i.garb), owned = list => list.filter(i => i.total > 0 && !i.garb).length;
  let h = `<div class="strip idle fstrip"><i class="ico m swords"></i><div><b>${readyN ? `${readyN} merge${readyN > 1 ? 's' : ''} ready!` : 'The Forge'}</b>
    <span>${readyN ? `Tap an item for its details. ${MERGE_N} copies of one grade merge into 1 of the next.` : `Nothing to merge yet: you need ${MERGE_N} copies of the SAME grade. The coloured dots on each item show how many copies you have of each grade.`}</span></div>${readyN ? '<button class="btn good small" data-act="mergeall">Merge all</button>' : ''}</div>`;
  h += '<div class="fchips">' + (readyN ? chip('ready', 'Ready', readyN, 'ready') : '') + chip('all', 'All', owned(items) + '/' + real.length)
    + chip('armor', 'Armor', owned(items.filter(i => i.armor)) + '/' + ARMOR_IDS.length)
    + HERO_ORDER.map(id => { const l = items.filter(i => !i.armor && i.group === id); return chip(id, `<i class="dot"></i>${firstName(id)}`, owned(l) + '/' + l.length, isHired(id) ? '' : 'off', `--hc:${HERO_ACCENT[id]}`); }).join('') + '</div>';
  const groups = [...Object.keys(FAMILY).map(fam => ({ key: WIELDER[fam], title: FAMILY_PLURAL[fam], sub: HERO[WIELDER[fam]].name })), { key: 'armor', title: 'Armor', sub: 'any hero can wear it' }];
  let any = false;
  for (const g of groups) {
    let list = items.filter(i => (g.key === 'armor' ? i.armor : !i.armor && i.group === g.key) && forgeShown(i, f))
      .sort((x, y) => (y.ready - x.ready) || ((y.total > 0) - (x.total > 0)));              // ready to merge first, then what you own, then what is still missing
    if (!list.length) continue;
    any = true;
    let more = '';
    if (f === 'all') {                                                                       // the missing ones become one line
      const miss = list.filter(i => i.total === 0);
      list = list.filter(i => i.total > 0);
      if (miss.length) more = `<button class="fmissing" data-act="forgefilter" data-arg="${g.key}"><i class="ico m lock sm"></i>${miss.length} not found yet: ${miss.slice(0, 3).map(i => itemInfo(i.id).name).join(', ')}${miss.length > 3 ? '…' : ''}<span>see ›</span></button>`;
    }
    const sub = g.key === 'armor' && HERO[f] ? `${firstName(f)} wears ${ARMORS[save.heroes[f].armor].name}` : g.sub;
    h += `<h2 class="sec">${g.title} <small>${sub}</small></h2>${list.length ? `<div class="ftiles">${list.map(i => forgeTile(i, HERO[f] ? f : null)).join('')}</div>` : ''}${more}`;
  }
  if (!any) h += '<p class="note">Nothing here yet.</p>';
  h += `<p class="note">Later areas drop better grades of every weapon and armor, so keep merging.</p>`;
  if (uiForge.open && itemInfo(uiForge.open)) h += forgeSheet(uiForge.open);
  return h;
}

/* ------------------------------ test tools --------------------------------- */
// While the game is being tested, the Map tab has a "Test tools" card with a "Reset game data" button, but only in developer mode (see devMode below). Set TEST_PERIOD to false
// (or delete this block, the card in renderMap and the four test actions) when the game launches.
const TEST_PERIOD = true;

/* Developer mode: the test tools (Reset game data, unlock everything, free gold) are for the owner, not for players. Turn it on with ?dev=1 at the end of the game's address
   (?dev=0 turns it off) or by tapping the "Wildlight" title 7 times within a few seconds (again to turn it off). It is a flag in this browser's localStorage: it keeps the card away
   from players, it is not a security feature (the tools only change the player's own save). */
const DEV_KEY = 'wl-dev';
const devMode = () => { try { return TEST_PERIOD && localStorage.getItem(DEV_KEY) === '1'; } catch (e) { return false; } };
function setDevMode(on) { try { if (on) localStorage.setItem(DEV_KEY, '1'); else localStorage.removeItem(DEV_KEY); } catch (e) { /* ignore */ } }
(function devEntry() {
  try {
    const q = new URLSearchParams(location.search);
    if (q.has('dev')) { setDevMode(q.get('dev') !== '0'); q.delete('dev'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); }
  } catch (e) { /* ignore */ }
  const brand = document.querySelector('.brand');
  let taps = [];
  if (brand) brand.addEventListener('click', () => {
    const now = Date.now(); taps = taps.filter(t => now - t < 3500); taps.push(now);
    if (taps.length >= 7) { taps = []; const on = !devMode(); setDevMode(on); toast(on ? 'Developer tools are on.' : 'Developer tools are off.'); paintVer(); if (save.tab === 'map') render(); }
  });
})();

/* Which build is this? deploy.yml stamps the commit into the ?v= of the script links and the build time into <meta name="build">.
   In developer mode a small corner label shows both, so a stale cached copy is easy to tell from the new one. */
function parseBuild(src, stamp) {
  const m = /[?&]v=([^&#]+)/.exec(src || '');
  return { sha: m ? m[1] : 'dev', time: stamp && !stamp.startsWith('__') ? stamp : '' };
}
const BUILD = parseBuild(document.currentScript && document.currentScript.src, (document.querySelector('meta[name=build]') || {}).content);
function paintVer() {                                                   // only in developer mode, so players never see it
  const verEl = $('#ver');
  if (verEl) verEl.textContent = devMode() ? `v ${BUILD.sha}${BUILD.time ? ' · ' + BUILD.time : ''}` : '';
}
paintVer();

function closeResetDialog() { const d = document.getElementById('reset-dialog'); if (d) d.remove(); }
function showResetDialog() {
  closeResetDialog();
  const signedIn = !!(window.cloud && cloud.isSignedIn && cloud.isSignedIn());
  const d = document.createElement('div');
  d.className = 'result dialog'; d.id = 'reset-dialog';
  d.innerHTML = `<div class="box"><h2>Reset game data?</h2>
    <p class="note">This erases everything: your hero levels, weapons, gold, lumber and cleared stages${signedIn ? ', on this device and in your account' : ' on this device'}. You can't undo it.</p>
    <div class="stack"><button class="btn danger" data-act="resetdo">Yes, reset everything</button><button class="btn alt" data-act="resetcancel">Cancel</button></div></div>`;
  d.addEventListener('click', e => { if (e.target === d) closeResetDialog(); });   // tap outside to cancel
  document.body.appendChild(d);
}
function resetGame() {
  closeResetDialog(); closeResInfo();
  if (window.settings && window.settings.close) window.settings.close();                  // the Settings sheet it was opened from
  try { localStorage.removeItem(SAVE_KEY + '-damaged'); } catch (e) { /* ignore */ }      // a deliberate reset: no backup may bring the old game back
  save = hydrate(null);                 // a brand-new save: starter weapons, level 1 heroes, nothing cleared
  persist();                            // stamps the time, so a signed-in account is reset as well (cloud.js uploads it)
  toast('Game reset. A fresh start!');
  render();
  window.scrollTo(0, 0);
}

/* ------------------------- resource information ---------------------------- */
const perHour = (s, k) => fmt(s.farm[k] * (k === 'gold' ? FARM_GOLD : 1) * 60 * farmMult(s));
const RESOURCES = {
  gold: {
    name: 'Gold', what: 'The expedition\'s coin.',
    get: () => [
      'Win fights by hand: every win pays a little (and gives EXP), and the first time you clear a stage it pays a big bonus.',
      (() => { const open = STAGES.filter(farmOpen); if (!open.length) return 'Win a stage with 3 stars (nobody falls, 60% health left) and you can send your party to farm it and claim the gold later (up to 24 hours).'; const best = open.reduce((a, b) => (b.farm.gold > a.farm.gold ? b : a)); return `Send your party to farm a stage you won with 3 stars and claim it later (up to 24 hours). Your best right now is ${best.name}: about ${perHour(best, 'gold')} per hour. Later areas pay much more.`; })(),
      "Finish today's bonus hunt on the Map for extra.",
    ],
    use: () => [
      `Hire more heroes in the Party tab: ${(() => { const n = HERO_ORDER.filter(id => !isHired(id)).sort((a, b) => HERO[a].hire - HERO[b].hire)[0]; return n ? `${HERO[n].name} costs ${fmt(hireCost())} gold` : 'everyone has joined you'; })()}.`,
      `Train a hero's stats in the Party tab (it also needs lumber): the first level costs ${upCost(0).gold} gold.`,
    ],
  },
  lumber: {
    name: 'Lumber', what: 'Strong timber from the old roads, what weapon upgrades are built from.',
    get: () => {
      const cleared = STAGES.filter(farmOpen), best = cleared.length ? cleared.reduce((a, b) => (b.farm.lumber > a.farm.lumber ? b : a)) : null;
      return [
        best ? `Send your party to farm a stage you won with 3 stars: your best right now is ${best.name}, about ${perHour(best, 'lumber')} per hour (up to 24 hours while you're away). Later areas pay much more.` : 'Win a stage with 3 stars (nobody falls, 60% health left) and you can send your party to farm it for lumber (up to 24 hours).',
        'Winning fights and finishing the daily bonus hunt pay a little too.',
      ];
    },
    use: () => [
      `Train a hero in the Party tab: Power, Vitality, Precision or Haste. The first level costs ${upCost(0).lumber} lumber (and ${upCost(0).gold} gold).`,
      "Weapons themselves can't be bought: they drop from fights, and you merge copies in the Forge.",
    ],
  },
};
function closeResInfo() { const d = document.getElementById('res-info'); if (d) d.remove(); }
function showResInfo(kind) {
  const R = RESOURCES[kind];
  if (!R) return;
  closeResInfo();
  const d = document.createElement('div');
  d.className = 'result dialog'; d.id = 'res-info';
  d.innerHTML = `<div class="box resinfo">
    <div class="head"><i class="ico big ${kind}"></i><div><h2>${R.name}</h2><div class="note">You have <b>${fmt(save[kind])}</b></div></div></div>
    <p class="note">${R.what}</p>
    <h3>How to get it</h3><ul>${R.get().map(l => `<li>${l}</li>`).join('')}</ul>
    <h3>What it's for</h3><ul>${R.use().map(l => `<li>${l}</li>`).join('')}</ul>
    <button class="btn" data-act="closeinfo">Got it</button></div>`;
  d.addEventListener('click', e => { if (e.target === d) closeResInfo(); });   // tap outside to close
  document.body.appendChild(d);
}

/* ----------------------------- actions ------------------------------ */
const actions = {
  tab(t) { save.tab = t; uiForge.open = null; uiHero.open = null; uiHero.slot = null; persist(true); render(); if (t === 'arena' && window.wlArena) window.wlArena.enter(); if (t === 'raid' && window.wlRaid) window.wlRaid.enter(); },
  pickstage(id) { if (STAGE[id]) { uiStage = id; render(); const c = document.querySelector('.stagecard.adv'); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
  heroopen(id) { if (isHired(id)) { uiHero = { open: id, slot: null }; render(); } },
  heroclose() { uiHero.open = null; uiHero.slot = null; render(); },
  torecruit() { const e = document.getElementById('recruit'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); },       // the Party tab's "Go to Recruit" button
  heroslot(k) { uiHero.slot = uiHero.slot === k ? null : k; render(); },
  takearmor(arg) {                                                   // wear a copy another hero wears: they go back to the plain garb
    const [id, a, gs] = arg.split(':'), g = Number(gs);
    if (!isHired(id) || !ARMORS[a] || a === 'garb') return;
    const other = wearers(a, g).find(x => x !== id);
    if (!other || !((save.armors[a] || [])[g] > 0)) return;
    save.heroes[other].armor = 'garb'; save.heroes[other].armorG = 0;
    save.heroes[id].armor = a; save.heroes[id].armorG = g;
    uiHero.slot = null; snd('equip'); persist(); toast(`${HERO[id].name} takes it from ${HERO[other].name}.`); render();
  },
  forgefilter(f) { uiForge.filter = f; uiForge.open = null; render(); const r = document.querySelector('.fchips .on'); if (r) r.scrollIntoView({ inline: 'center', block: 'nearest' }); },
  forgeopen(id) { if (itemInfo(id)) { uiForge.open = id; render(); } },
  forgeclose() { uiForge.open = null; render(); },
  mergeall() {                                                       // every merge that is possible, lowest grades first (armor: only copies nobody wears)
    let n = 0, rk = 0; const top = GRADES.length - 1;
    for (const w of Object.keys(WEAPONS)) { const it = save.items[w]; for (let g = 0; g < top; g++) while (it[g] >= MERGE_N) { it[g] -= MERGE_N; it[g + 1]++; n++; } }
    for (const a of ARMOR_IDS) { const it = save.armors[a], at = armTop(a); for (let g = 0; g < at && g < it.length; g++) while (freeArmor(a, g) >= MERGE_N) { it[g] -= MERGE_N; it[g + 1] = (it[g + 1] || 0) + 1; n++; if (isRaidArmor(a)) rk = Math.max(rk, g + 1); } }
    if (!n) return;
    snd(rk ? 'rmerge' : 'merge', { k: rk }); persist(); toast(`Merged ${n} time${n > 1 ? 's' : ''}.`); render();
  },
  sound() { if (window.sfx) window.sfx.togglePanel(); },
  claim() { claimFarm(false); render(); },
  farm(id) {
    if (!STAGE[id] || !farmOpen(STAGE[id])) return;
    const prevGrade = save.farm ? ((save.farm.hard ? hardStage(STAGE[save.farm.stage]) : STAGE[save.farm.stage]).dropGrade || 0) : 0;
    const found = save.farm ? claimFarm(true) : [];
    save.farm = { stage: id, since: Date.now(), hard: hardMode() };
    snd('farm');
    persist();
    toast(`${found.length ? `Your party found: ${dropNames(found, prevGrade)}! ` : ''}Party sent to ${STAGE[id].name}.`);
    render();
  },
  hire(id) {
    const d = HERO[id];
    if (!d || isHired(id) || save.gold < hireCost()) return;
    const lvJoin = joinLevel();
    save.gold -= hireCost();
    save.hired = HERO_ORDER.filter(x => x === id || isHired(x));
    if (save.heroes[id].lvl < lvJoin) save.heroes[id].lvl = lvJoin;                             // late heroes do not start at level 1 (see joinLevel)
    if (save.party.length < MAX_PARTY) save.party = [...save.party, id];
    if (!(save.items[d.start] || []).some(n => n > 0)) save.items[d.start][0] = 1;                      // their basic weapon comes with them
    ensureArtFor([id]);
    snd('hire'); persist(); toast((inParty(id) ? `${d.name} joins your party` : `${d.name} waits in camp: your party is full`) + (save.heroes[id].lvl > 1 ? ` at Lv ${save.heroes[id].lvl}!` : '!')); render();
  },
  herokeep(id) { const h = save.heroes[id]; if (!h || B) return; if (h.keep) delete h.keep; else h.keep = true; snd('tap'); persist(); render(); },
  autoequip() {
    if (B) return;
    const changed = autoEquip();
    ensureArtFor(hired());
    persist(); const kept = hired().filter(keepGear).length, tail = kept ? ` ${kept} kept their gear.` : ''; toast((changed ? 'Best gear equipped: weapons by damage and crits, armor to the front line first.' : 'Everyone already wears the best gear you own.') + tail); render();
  },
  formation() { if (!B) showFormation(); },
  formclose() { closeFormation(); },
  formrow(id) {                                              // change line: front <-> back
    if (!inParty(id)) return;
    save.heroes[id].row = rowOf(id) === 'front' ? 'back' : 'front';
    persist(); render(); refreshFormation();
  },
  formmove(arg) {                                            // swap with the neighbour in the same line
    const [id, dir] = String(arg).split(':'), d = Number(dir) < 0 ? -1 : 1;
    const line = party().filter(x => rowOf(x) === rowOf(id)), i = line.indexOf(id), o = line[i + d];
    if (!o) return;
    const p = save.party.slice(), a = p.indexOf(id), b = p.indexOf(o);
    if (a < 0 || b < 0) return;
    p[a] = o; p[b] = id; save.party = p;
    persist(); render(); refreshFormation();
  },
  toparty(id) {
    if (!isHired(id) || inParty(id) || save.party.length >= MAX_PARTY) { snd('nope'); return; }
    save.party = [...save.party, id]; ensureArtFor([id]); persist(); render(); refreshFormation();
  },
  torest(id) {
    if (!inParty(id) || save.party.length <= 1) return;
    save.party = save.party.filter(x => x !== id); persist(); render(); refreshFormation();
  },
  formadd(id) { if (!B) actions.toparty(id); },                           // from the party menu: bring a hero out of camp
  formrest(id) { if (!B) { actions.torest(id); uiForm.sel = null; refreshFormation(); } },          // from the party menu: send a hero to camp (the last one cannot go)
  formlead(id) {                                                         // from the warning: this hero goes to the front line, first in line
    if (B || !inParty(id)) return;
    save.heroes[id].row = 'front'; save.party = [id, ...save.party.filter(x => x !== id)];
    persist(); render(); refreshFormation();
  },
  formsel(id) {                                                          // pick a hero in the party menu; with a camp hero picked and the party full, a party hero is swapped for it
    if (B || !isHired(id)) return;
    const s = uiForm.sel;
    if (s && s !== id && !inParty(s) && inParty(id) && save.party.length >= MAX_PARTY) {
      save.heroes[s].row = rowOf(id); save.party = save.party.map(x => x === id ? s : x); uiForm.sel = s;
      ensureArtFor([s]); snd('equip'); persist(); render(); refreshFormation(); return;
    }
    uiForm.sel = s === id ? null : id; refreshFormation();
  },
  trainmax(arg) {
    const [id, k] = String(arg).split(':');
    if (!isHired(id) || !TRAIN[k]) return;
    let n = 0; while (trainStep(id, k)) n++;
    if (!n) { snd('nope'); return; }
    uiHero.rt = null; snd('upgrade'); persist(); toast(`${TRAIN[k].name} +${n} level${n > 1 ? 's' : ''}.`); render();
  },
  train(arg) {
    const [id, k] = String(arg).split(':');
    if (!isHired(id) || !TRAIN[k]) return;
    const lv = trLv(id, k), c = trCost(id, k);
    const st0 = heroStats(id);
    if (lv >= save.heroes[id].lvl) { toast('This hero needs more EXP first: a stat can not be higher than the hero level.'); snd('nope'); return; }
    if ((k === 'spd' && trBonus(id, 'spd') >= 2) || (k === 'crit' && st0.crit >= 0.8)) { toast('That stat is at its maximum.'); snd('nope'); return; }
    if (!canAfford(c)) { snd('nope'); return; }
    pay(c); trPay(id, c);
    if (k === 'atk') save.heroes[id].up++; else { save.heroes[id].tr = save.heroes[id].tr || {}; save.heroes[id].tr[k] = lv + 1; }
    uiHero.rt = null; snd('upgrade'); persist(); render();
  },
  skillup(arg) {                                                                   // train one rank of a skill or of the passive (skills.js: skillTrain)
    const [id, key] = String(arg).split(':');
    if (!isHired(id) || typeof skillTrain !== 'function') return;
    const r = skillTrain(id, key);
    if (!r.ok) { if (r.why === 'level') toast('This hero needs more EXP first: this rank needs hero level ' + r.need + '.'); snd('nope'); return; }
    snd('upgrade'); persist(); render();
  },
  skillmax(arg) {                                                                  // train as many ranks of a skill or passive as the gold, lumber and hero level allow
    const [id, key] = String(arg).split(':');
    if (!isHired(id) || typeof skillTrainMax !== 'function') return;
    const n = skillTrainMax(id, key);
    if (!n) { snd('nope'); return; }
    snd('upgrade'); persist(); toast('Rank +' + n + '.'); render();
  },
  specinfo(id) { if (HERO[id]) showSpecInfo(id); },
  specclose() { closeSpecInfo(); },
  rebirth(id) {
    const h = save.heroes[id]; if (!isHired(id) || !h || h.lvl < LEVEL_CAP) return;
    if (uiHero.rb !== id) { uiHero.rb = id; render(); return; }                       // first tap asks, the second one does it
    h.rb = (h.rb || 0) + 1; h.lvl = 1; h.xp = 0; h.up = 0; h.tr = { hp: 0, crit: 0, spd: 0 }; h.paid = { gold: 0, lumber: 0 };
    uiHero.rb = null; uiHero.rt = null; snd('levelup'); persist();
    toast(`${HERO[id].name.split(' ')[0]} is reborn! +${Math.round(RB_GAIN * h.rb * 100)}% to all stats.`); render();
  },
  trainreset(id) {
    if (!isHired(id) || trTotal(id) === 0) return;
    if (uiHero.rt !== id) { uiHero.rt = id; render(); return; }                      // first tap asks, the second one does it
    const sp = trSpent(id); save.gold += Math.floor(sp.gold * 0.7); save.lumber += Math.floor(sp.lumber * 0.7);
    save.heroes[id].up = 0; save.heroes[id].tr = { hp: 0, crit: 0, spd: 0 }; save.heroes[id].paid = { gold: 0, lumber: 0 };
    uiHero.rt = null; persist(); toast('Training reset. 70% of the gold and lumber came back.'); render();
  },
  equip(arg) {
    const [id, w] = arg.split(':');
    if (isHired(id) && owned(w) && WEAPONS[w].fam === HERO[id].family) { save.heroes[id].weapon = w; uiHero.slot = null; snd('equip'); persist(); ensureArtFor([id]); render(); }
  },
  merge(arg) {
    const [w, gs] = arg.split(':'), gr = Number(gs), items = (isArmor(w) ? save.armors : save.items)[w];
    if (!items || !(gr >= 0 && gr < (isArmor(w) ? armTop(w) : GRADES.length - 1)) || !(items[gr] >= MERGE_N)) return;
    if (isArmor(w) && freeArmor(w, gr) < MERGE_N) { toast('Take the worn ones off first: only copies nobody wears can be merged.'); return; }
    items[gr] -= MERGE_N; items[gr + 1] = (items[gr + 1] || 0) + 1; if (window.ach) ach.count('merges');
    snd(isRaidArmor(w) ? 'rmerge' : 'merge', { k: gr + 1 }); persist(); toast(`Merged into a ${(isArmor(w) ? armGrade(w, gr + 1) : GRADES[gr + 1]).name} ${itemInfo(w).name}!`); render();
  },
  equiparmor(arg) {
    const [id, a, gs] = arg.split(':'), g = Number(gs);
    if (!isHired(id) || !ARMORS[a]) return;
    if (a !== 'garb' && (save.heroes[id].armor === a && save.heroes[id].armorG === g ? false : freeArmor(a, g) < 1)) { toast('Somebody else wears that one.'); return; }
    save.heroes[id].armor = a; save.heroes[id].armorG = a === 'garb' ? 0 : g;
    uiHero.slot = null; snd('equip'); persist(); render();
  },
  fight(id) {
    const s = STAGE[id];
    if (!isUnlocked(s)) return;
    const hard = hardFor(s);                                                            // chosen when the fight starts (a repeat run keeps it)
    withRegionArt(s.region, () => startBattle({ title: s.name + (hard ? ' (Hard)' : ''), sky: s.sky, enemies: encounterFor(s), hpMult: partyScale() * (hard ? hardMult(s).hp : 1), power: hard ? Object.assign({}, s.power, { dmg: s.power.dmg * hardMult(s).dmg, arm: s.power.arm || s.power.dmg }) : s.power, bg: s.art || s.id, rec: s.rec, repeatable: true, stageId: s.id, eliteChance: !s.boss && s.rec >= CHAMP_MIN_REC ? champChance(s) : 0, onWin: () => stageWin(s, hard) }));
  },
  hard() { if (!hardUnlocked()) return; save.hard = !save.hard; uiStage = null; snd('toggle'); persist(); render(); },
  bonus() {
    if (dailyDone()) return;
    const m = dailyMonster(), s = STAGES.filter(normalUnlocked).slice(-8).find(x => x.enemies.includes(m));
    withRegionArt(s.region, () => startBattle({ title: `Bonus hunt: ${MON[m].name}`, sky: s.sky, enemies: [m], hpMult: (MON[m].boss ? 1 : 1.5) * partyScale(), power: s.power, bg: s.art || s.id, rec: s.rec, onWin: () => bonusWin(m) }));
  },
  region(id) { if (REGION[id]) { uiStage = stageFrontier(REGION[id]); render(); } },
  testunlock() {                                          // test period: open every area (the last one stays to fight for its first-clear reward)
    if (!devMode()) return;
    const P = prog(); STAGES.slice(0, -1).forEach(s => { P.cleared[s.id] = true; P.stars[s.id] = 3; if (s.first.tower && !hardMode()) save.towers[s.id] = true; });
    persist(); toast('All areas unlocked.'); render();
  },
  testgold() { if (!devMode()) return; save.gold += 10000; save.lumber += 2000; persist(); toast('Added 10,000 gold and 2,000 lumber.'); render(); },
  resetask() { showResetDialog(); },
  resetdo() { resetGame(); },                  // the dialog is only opened from Settings (players) or the dev Test tools card, and it asks first
  resetcancel() { closeResetDialog(); },
  resinfo(kind) { showResInfo(kind); },
  closeinfo() { closeResInfo(); },
  account() { if (window.cloud) cloud.account(); },
  signout() { if (window.cloud) cloud.signOut(); },
  keepcloud() { if (window.cloud) cloud.choose('cloud'); },
  keepdevice() { if (window.cloud) cloud.choose('device'); },
  skill(id) { if (typeof castSkill === 'function' && !castSkill(id)) snd('nope'); },
  autoskill() { if (typeof setAutoSkill === 'function') { setAutoSkill(!autoSkillOn()); snd('toggle'); } },
  retreat() {
    if (!B) return;
    snd('retreat');
    if (B.over) { if (run && run.wins && $('#result').hidden) showRunSummary(); return; }       // between two repeated fights
    endBattle('retreat');
  },
};
const OWN_SOUND = new Set(['skill', 'autoskill', 'tab', 'region', 'retreat', 'lvl', 'train', 'hire', 'equip', 'merge', 'claim', 'farm', 'fight', 'bonus', 'repeat', 'sound',
  '__again', '__repeat', '__close', '__next', 'pwainstall']);          // these play a sound of their own (or the game does it for them)
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('summary')) snd('tick');                  // folding a list open or closed
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled || !actions[b.dataset.act]) return;
  if (!OWN_SOUND.has(b.dataset.act)) snd('tap');
  actions[b.dataset.act](b.dataset.arg);
});
document.addEventListener('keydown', e => {
  if (e.key === 'r' && B && !e.ctrlKey && !e.metaKey && !e.altKey) actions.repeat();
  if (B && /^[1-8]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && typeof castSkillSlot === 'function') castSkillSlot(Number(e.key) - 1);
  if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '')) { const off = window.sfx && window.sfx.toggleMute(); toast(off ? 'Sound off' : 'Sound on'); }
  if (e.key === 'Escape' && document.getElementById('ending')) { closeEnding(); return; }
  if (e.key === 'Escape' && uiForge.open) { actions.forgeclose(); return; }
  if (e.key === 'Escape' && uiHero.open) { actions.heroclose(); return; }
  if (e.key === 'Escape') {
    const dlg = document.getElementById('reset-dialog'), res = document.getElementById('result');
    if (dlg || document.getElementById('res-info') || document.getElementById('farm-report')) { closeResInfo(); closeResetDialog(); closeFarmReport(); }
    else if (B && res && res.hidden) actions.retreat();           // Esc leaves a fight (keyboard players)
  }
  else if (!B && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') && ['1', '2', '3', '4', '5'].includes(e.key) && !document.getElementById('reset-dialog')) {
    actions.tab(['map', 'party', 'forge', 'arena', 'raid'][Number(e.key) - 1] || save.tab);       // 1 to 5 switch tabs
  }
});

/* Stage wins return a structured result (what was earned) that showResult() turns into the reward screen. */
function stageWin(s, hard) {
  const r = { title: s.name, sub: 'Stage cleared', gold: 0, lumber: 0, first: false, tower: false, unlock: null, drop: null, again: true };
  const P = hard ? save.hardP : save, stars0 = (P.stars && P.stars[s.id]) || 0;            // a Hard win counts on the Hard run's own map
  const hadFarm = !!P.cleared[s.id] && stars0 >= 3, got = starRating();            // the best rating of each stage is kept; 3 stars open farming there
  if (!P.stars) P.stars = {};
  P.stars[s.id] = Math.max(stars0, got);
  if (!P.cleared[s.id]) {
    P.cleared[s.id] = true;
    r.first = true; r.sub = 'First clear!'; uiStage = null;          // the map then shows the next adventure
    r.gold = firstGold(s); r.lumber = s.first.lumber;
    if (s.first.tower && !hard) { save.towers[s.id] = true; r.tower = true; r.regionName = regionOf(s).name; }
    if (s.id === ENDING_LAST && !hard) r.ending = true;                          // the last boss: the ending screen follows the victory card
    const nxt = STAGES.find(x => x.req === s.id);
    if (nxt) r.unlock = nxt.name;
  } else {
    r.gold = s.repeat.gold; r.lumber = s.repeat.lumber;
  }
  r.farmOpened = !hadFarm && got >= 3; r.farmNeeds = got < 3 && P.stars[s.id] < 3;
  const nx = STAGES.find(x => x.req === s.id);                                           // the "Next stage" button on the victory card
  if (nx && isUnlocked(nx)) r.next = nx.id;
  if (hard) { r.gold *= HARD.reward; r.lumber *= HARD.reward; r.hardMode = true; }                    // a hard win
  const ch = B && B.enemies && B.enemies.find(e => e.champ && e.dead);                     // a champion fell: +50% gold and lumber and one more drop roll
  if (ch) { r.gold += Math.round(r.gold * 0.5); r.lumber += Math.round(r.lumber * 0.5); r.champ = ch.champ.name; }
  const pg = typeof passiveGold === 'function' ? passiveGold() : 1; if (pg > 1) { r.gold = Math.round(r.gold * pg); r.hard = Math.round((pg - 1) * 100); }          // Milo's Hard Worker
  const sg = goldBonus(); if (sg > 0) { r.sickle = Math.round(r.gold * sg); r.gold += r.sickle; }          // the Golden Sickle
  save.gold += r.gold; save.lumber += r.lumber;
  r.exp = stageExp(s) * (hard ? HARD.reward : 1); r.ups = awardExp(r.exp);
  const sd = hard ? hardStage(s) : s;
  r.drop = rollManualDrop(sd, hard); r.dropGrade = sd.dropGrade || 0;
  if (ch && !r.drop) r.drop = rollManualDrop(sd, hard);
  if (r.drop && hard) r.dropN = HARD.dropAmount;                                          // a Hard drop is several copies                           // random weapon drop, on every win (see DROP)
  persist();
  return r;
}
function bonusWin(m) {
  const d = dailyReward(), st = STAGE[d.stage], streak = dailyStreak();
  save.gold += d.gold; save.lumber += d.lumber;
  const exp = Math.round(2 * expWin(st.rec)), ups = awardExp(exp);
  const drop = dropWeapon(st);                                                          // one guaranteed gear drop of your best cleared area
  save.daily = { date: today(), done: true, streak };
  persist();
  return { title: 'Daily hunt', sub: MON[m].name + ' defeated' + (streak > 1 ? ' · day ' + streak : ''), gold: d.gold, lumber: d.lumber, exp, ups, first: false, tower: false, unlock: null, drop, dropGrade: st.dropGrade || 0, again: false };
}

/* ===================================================================
   BATTLE
   =================================================================== */
let B = null;
const cv = $('#stage'), ctx = cv.getContext('2d');

/* Phone in portrait: the battle gets a tall, zoomed view instead of the wide 400 x 260 one. The game still thinks in the 400 x 260 space;
   B.cam = { x, y, w, h } is the window of that space that is shown, and units are spread out for it (camPt). */
const CAM_W = 366, CAM_BOTTOM = 272, CAM_SCALE = 3.6;       // 366 (was 340): the view is a little wider so the party and the monsters have room between them
/* the bottom safe area (the home-indicator strip of a phone): #battle pads its bottom by it, so the arena must leave room for it */
function safeBottom() {
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(d); const v = parseFloat(getComputedStyle(d).paddingBottom) || 0; d.remove(); return v;
}
function makeCam(spec) {
  const iw = window.innerWidth, ih = window.innerHeight;
  if (!iw || !ih || iw >= 720 || ih < iw * 1.2) return null;
  const extra = (spec && spec.repeatable ? 56 : 0) + safeBottom();                      // the "wins so far" bar of a repeat run (it appears after the first win) and the safe area: the whole battle screen must fit without scrolling
  const sw = Math.min(480, iw - 20), rows = Math.ceil(Math.max(1, partySize()) / 2), avail = ih - (150 + extra + 104 * rows + 8 * (rows - 1)), ratio = Math.max(0.86, Math.min(1.35, avail / sw)), h = Math.round(CAM_W * ratio);          // the skill cards (two heroes per row) take the space under the scene
  return { x: 0, y: CAM_BOTTOM - h, w: CAM_W, h };
}
/* A zoomed fight (a raid boss drawn huge: MON[x].zoom): the background and the screen layout stay as they are, everything else (units, effects) is drawn in a world that is ZM.z times bigger
   and then shrunk about the boss's feet (ZM.ax, ZM.ay), so a figure 4x the usual size still fits. zp() turns a screen position into that world; names, health bars and floating numbers are
   drawn counter-scaled so they stay readable; the heroes are drawn ZM.hs times bigger (they would be tiny otherwise). Only the picture changes, no fight rule reads these numbers. */
let ZM = null, CAMFLAT = false;
const zp = (x, y) => (ZM ? [ZM.ax + (x - ZM.ax) * ZM.z, ZM.ay + (y - ZM.ay) * ZM.z] : [x, y]);
const zoomSpot = i => { const sx = ZM.ax * [0.30, 0.15, 0.2][i % 3], sy = ZM.ay + 6 + 11 * (i % 3); return zp(sx, sy); };      // where the heroes (0, 1) and the raid helper (2) stand in a zoomed fight
const camPt = (x, y, foe) => zp(...(CAMFLAT ? [x, y] : [foe ? 236 + (x - 250) * 0.8 : 44 + (x - 58), 208 + (y - 195) * 1.8]));      // heroes keep their spacing, monsters are packed a little closer
const zoomBy = (c, x, y, k, f) => { if (!ZM || k === 1) return f(); c.save(); c.translate(x, y); c.scale(k, k); c.translate(-x, -y); f(); c.restore(); };      // draw f() bigger about (x, y)
const viewRect = () => (B && B.cam ? [B.cam.x, B.cam.y, B.cam.w, B.cam.h] : [0, 0, 400, 260]);
function camSet(c) {
  const m = B && B.cam && !B.cam.flat ? B.cam : null, sx = (B && B.shakeX) || 0, sy = (B && B.shakeY) || 0;                       // sx, sy: a short shake after a critical hit (in world units)
  if (m) { const k = cv.width / m.w; c.setTransform(k, 0, 0, k, (-m.x + sx) * k, (-m.y + sy) * k); }
  else c.setTransform(cv.width / 400, 0, 0, cv.height / 260, sx * cv.width / 400, sy * cv.width / 400);
}

/* make sure the pictures of the heroes (and the armor) in use are loaded; sprites.js loads them on demand */
const ensureArtFor = ids => { if (typeof window.ensureHeroArt === 'function') for (const id of ids) { const h = save.heroes[id]; if (h && HERO[id]) window.ensureHeroArt(id, h.weapon, h.armor); } };
/* The rolls that decide a fight (crits, who is shot, first swing) come from sr(). A duel gets a seed, so the same seed with the same teams gives the same fight again
   (replays), and runs in fixed steps (loop below). Everything that only looks pretty (sparks, floating numbers) keeps using Math.random. */
const mulberry32 = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const sr = () => (B && B.rng ? B.rng() : Math.random());
const FIXED_STEP = 1 / 60;
function startBattle(spec) {
  const fighters = spec.fighters && spec.fighters.length ? spec.fighters.filter(id => HERO[id] && isHired(id)) : spec.only && HERO[spec.only] && isHired(spec.only) ? [spec.only] : party();          // a raid sends one hero (raid.js), a co-op raid two (spec.fighters)
  ensureArtFor(fighters);
  let cam = makeCam(spec);
  const zd = spec.raid && MON[spec.enemies[0]] && MON[spec.enemies[0]].zoom;                        // a raid boss that is drawn huge (zoom out)
  CAMFLAT = false; ZM = null;
  if (zd) {
    CAMFLAT = !cam; if (!cam) cam = { x: 0, y: 0, w: 400, h: 260, flat: true };
    const bp = (LAYOUT[1] || LAYOUT[4])[0], sp0 = CAMFLAT ? bp : camPt(bp[0], bp[1], true);
    ZM = { z: CAMFLAT ? zd.desk : zd.phone, hs: zd.hero || 1.5, ax: sp0[0], ay: sp0[1] };
  }
  const mp = p => (cam ? camPt(p[0], p[1]) : p), mpf = p => (cam ? camPt(p[0], p[1], true) : p);
  const slots = (LAYOUT[spec.enemies.length] || LAYOUT[4]).map(mpf);
  B = { spec, cam, zm: ZM, t: 0, over: false, result: null, endT: 0, heroes: [], enemies: [], fx: [], later: [], last: 0, raf: 0, acc: 0, rng: spec.seed != null ? mulberry32(spec.seed >>> 0) : null };
  fighters.forEach((id, i, all) => {
    const st = heroStats(id), spot = ZM ? zoomSpot(i) : mp(all.length === 1 ? [108, 184] : SLOTS[i]);
    B.heroes.push({ id, hp: st.maxHp, maxHp: st.maxHp, cd: 0.4 + sr() * 0.4, draw: 0, swing: 0, heal: 2.5, dead: false, hit: 0, x: spot[0], y: spot[1] });
  });
  B.spots = LAYOUT[4].map(mpf);                                                                // where a summoned monster can stand
  spec.enemies.forEach((type, i) => B.enemies.push(mkEnemy(type, slots[i][0], slots[i][1], i)));
  rollChampion();
  B.intro = INTRO; B.introDone = false;
  B.heroes.forEach(h => { h.hx = h.x; });
  B.enemies.forEach(e => { e.hx = e.x; });
  $('#battle-title').textContent = spec.title;
  const phoneCam = cam && !cam.flat;
  cv.width = phoneCam ? Math.round(cam.w * CAM_SCALE) : 800; cv.height = phoneCam ? Math.round(cam.h * CAM_SCALE) : 520;
  cv.style.aspectRatio = phoneCam ? cam.w + ' / ' + cam.h : '';
  $('#battle').classList.toggle('cam', !!phoneCam);
  $('#result').hidden = true;
  $('#battle').hidden = false;
  document.body.style.overflow = 'hidden';
  if (typeof initSkills === 'function') initSkills();
  if (window.__wlResume && spec.repeatable) { window.__wlResume = false; repeatOn = true; run = null; }      // picking a repeat run up again after an update
  repeatUi();
  if (window.music) window.music.set(spec.enemies.some(e => MON[e] && MON[e].boss) ? 'boss' : 'fight');
  introUi();
  B.raf = requestAnimationFrame(loop);
}

/* Champions. In an ordinary stage fight (not a boss, not the first areas) one monster is sometimes a champion with a random affix: more health, a bit more damage, and one extra trick.
   Defeating it pays +50% gold and lumber and rolls one more drop. swift: acts 1.2x faster. ironbound: armor x1.8. vampiric: heals 20% of the damage it deals. volatile: bursts on death and hurts the whole party.
   warded: starts with a shield worth 30% of its health. A stage with rec 6 or more can have one; the chance depends on how far ahead the party is (champChance): none while the party is below 95% of the
   recommended level, 10% at that level, 20% at 115%, up to 40%. A party that is behind never meets them, a party that is far ahead meets one in every third fight.
   Not every monster can be one: bosses and heavy tanks (armor 4 or more, or a silence) are left out. A champion has x1.4-1.6 health and its own trick, the same damage as before. */
const CHAMP_MIN_REC = 6;
const champChance = s => { const r = partyPower() / s.rec; return r < 0.95 ? 0 : Math.min(0.4, 0.1 + (r - 0.95) * 0.5); };
const AFFIXES = {
  swift: { name: 'Swift', hp: 1.4, dmg: 1, color: '#7fe3ff' },
  ironbound: { name: 'Ironbound', hp: 1.6, dmg: 1, arm: 1.8, color: '#cfd6df' },
  vampiric: { name: 'Vampiric', hp: 1.3, dmg: 1, color: '#ff7a8a' },
  volatile: { name: 'Volatile', hp: 1.5, dmg: 1, color: '#ffb347' },
  warded: { name: 'Warded', hp: 1.4, dmg: 1, color: '#d9b3ff' },
};
const champPool = () => B.enemies.filter(e => { const md = MON[e.type]; return !md.boss && !md.ghost && md.armor < 4 && !/tank/i.test(md.role) && !md.silence; });          // heavy tanks never become champions (more armor or speed on top of theirs wipes a party)
function rollChampion() {
  const sp = B.spec; if (!sp.eliteChance || sp.duel || Math.random() >= sp.eliteChance) return;
  const pool = champPool(); if (!pool.length) return;
  const e = pool[Math.floor(Math.random() * pool.length)], md = MON[e.type];
  const keys = Object.keys(AFFIXES).filter(k => !(k === 'warded' && md.shield) && !(k === 'ironbound' && md.plate));
  const key = keys[Math.floor(Math.random() * keys.length)], a = AFFIXES[key];
  e.champ = { key, name: a.name, color: a.color };
  e.maxHp = e.hp = Math.round(e.hp * a.hp); e.dmgMult *= a.dmg; if (a.arm) e.armMult *= a.arm;
  if (key === 'warded') { e.shieldMax = Math.round(e.maxHp * 0.3); e.shield = e.shieldMax; }
  later(0.5, () => { if (!e.dead) { floater(e.x, e.y - unitTop(e.type, 62 * md.scale) - 24, 'Champion: ' + a.name + '!', a.color, true); snd('warn'); } });
}

/* One monster of a fight. i is its place in the pack (later ones act a little later). The tricks of the newer regions (MON[].poison, burrow, drench, rise, summon, shield, plate, breath, silence, hush, blink) start here. */
const STAGE_DMG = 1.2;          // every monster of a stage fight hits 20% harder (not duels and raids, which have their own numbers)
function mkEnemy(type, x, y, i) {
  const spec = B.spec, d = MON[type], pw = spec.power || { hp: 1, dmg: 1 }, hp = Math.round(d.hp * (spec.hpMult || 1) * pw.hp * (typeof skillHp === 'function' && !spec.duel && !spec.raid ? skillHp(spec.rec) : 1));
  return { type, hp, maxHp: hp, x, y, cd: d.ghost ? Math.max(0.05, 0.4 + d.lead + 0.4 * sr() - d.wind) : d.cd * (0.35 + 0.5 * sr() + i * 0.08),   // a ghost's first strike comes as early as a hero's
    state: 'idle', kind: null, wt: 0, wd: 0, lunge: 0, lungeDur: 0.35, lungeDist: 0, flash: 0, dead: false, fade: 0,
    chargeT: d.charge ? d.charge.first : 0, dmgMult: pw.dmg * (spec.duel || spec.raid ? 1 : STAGE_DMG), armMult: pw.arm || pw.dmg,
    healT: d.heal ? (d.ghost ? 2.5 : d.heal.every * 0.7) : 0, haste: 0, hasteMul: 1, cryN: 0, raged: false,
    under: 0, burrowing: false, burrowT: d.burrow ? d.burrow.first : 0, rose: false, sumN: 0, hushN: 0, novaN: 0, shieldN: 0, blinked: false,
    shield: d.shield && d.shield.start !== false ? Math.round(hp * d.shield.share) : 0,
    plateT: d.plate ? d.plate.first : 0, plated: 0, vented: 0, breathT: d.breath ? d.breath.first : 0 };
}

function loop(ts) {
  if (!B) return;
  const dt = Math.min(0.05, ((ts - B.last) / 1000) || 0);
  B.last = ts;
  B.t += dt;
  if (!B.over) {
    if (B.t < B.intro) introStep(dt);
    else {
      if (!B.introDone) { B.introDone = true; for (const en of B.enemies) en.x = en.hx; for (const h of B.heroes.concat(B.allies || [])) h.x = h.hx; }
      if (B.spec.duel || B.spec.coop) { B.acc += dt; while (B.acc >= FIXED_STEP && !B.over) { step(FIXED_STEP); B.acc -= FIXED_STEP; } }          // a duel runs in fixed steps: the frame rate cannot change the fight
      else step(dt);
    }
  } else fxStep(dt);
  if (B.over && B.t > B.endT && $('#result').hidden) showResult();
  draw();
  warnUi();
  if (typeof skillsUi === 'function') skillsUi();
  B.raf = requestAnimationFrame(loop);
}

const aliveH = () => B.heroes.filter(h => !h.dead);
const aliveE = () => B.enemies.filter(e => !e.dead);
const targetE = () => B.enemies.filter(e => !e.dead && !(e.under > 0));              // a monster under the sand or lying down (rise again) cannot be hit
const heroById = id => B.heroes.find(h => h.id === id);

function step(dt) {
  if (B.spec.raid && window.wlRaid) window.wlRaid.tick(dt);                  // the raid clock and its enrage (raid.js)
  if (B.over) return;
  if (typeof skillsStep === 'function') skillsStep(dt);                  // skill cooldowns, auto-casting (skills.js)

  for (const h of B.heroes) {
    if (h.dead) continue;
    h.hit = Math.max(0, h.hit - dt);
    if (h.drench > 0) h.drench = Math.max(0, h.drench - dt);
    if (h.silence > 0) h.silence = Math.max(0, h.silence - dt);
    if (h.poison) {                                                      // poison: every second a tick for each stack, it ignores armor, a healer's heal cleans it
      h.poison.t -= dt; h.poison.tick -= dt;
      if (h.poison.tick <= 0) { h.poison.tick += 1; poisonTick(h); if (h.dead) continue; }
      if (h.poison.t <= 0) h.poison = null;
    }
    h.swing = Math.max(0, h.swing - dt * swingRate(save.heroes[h.id].weapon));
    const st = heroStats(h.id), w = WEAPONS[save.heroes[h.id].weapon];
    if (w.heal) {
      h.heal -= dt;
      if (h.heal <= 0) h.heal = doHeal(h, st) ? 4 : 0.5;
    }
    if (h.draw > 0) { h.draw -= dt; if (h.draw <= 0) fireHero(h, st, w); continue; }
    if (h.killHaste > 0) h.killHaste -= dt;
    h.cd -= dt * (B.haste > 0 ? 1.3 : 1) * (h.killHaste > 0 ? 1.25 : 1) * (h.drench > 0 ? 1 - (h.drenchSlow || 0.25) : 1);          // drenched by the sea: attacks come slower
    if (h.cd <= 0 && targetE().length) {
      h.cd = w.int / st.spd;                                          // Haste training shortens the wait
      if (HERO[h.id].draws && w.ranged) h.draw = 0.25; else fireHero(h, st, w);
    }
  }

  for (const e of B.enemies) {
    const d = MON[e.type];
    if (e.dead) { e.fade += dt; continue; }
    e.flash = Math.max(0, e.flash - dt);
    e.lunge = Math.max(0, e.lunge - dt);
    if (!aliveH().length) continue;
    if (e.under > 0) { e.under -= dt; if (e.under <= 0) surface(e, d); continue; }                 // under the sand, or down and about to rise again
    if (d.plate) {                                                                            // plating: armor up for a while, then it vents (stands still, takes more damage)
      if (e.vented > 0) { e.vented -= dt; if (e.vented <= 0) e.plateT = d.plate.every; }
      else if (e.plated > 0) { e.plated -= dt; if (e.plated <= 0) { e.vented = d.plate.vent; floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 10, 'Venting!', '#ffb36a', true); snd('warn'); B.fx.push({ k: 'burst', x: e.x, y: e.y - 20, kind: 'dust', n: 8, life: 0.7 }); } }
      else { e.plateT -= dt; if (e.plateT <= 0) { e.plated = d.plate.dur; floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 10, 'Plated!', '#c9d6e6', true); } }
    }
    while (d.summon && e.sumN < d.summon.at.length && e.hp / e.maxHp <= d.summon.at[e.sumN]) { e.sumN++; summon(e, d); }
    while (d.hush && e.hushN < d.hush.at.length && e.hp / e.maxHp <= d.hush.at[e.hushN]) { e.hushN++; hush(e, d); }
    if (d.shield && d.shield.at) while (e.shieldN < d.shield.at.length && e.hp / e.maxHp <= d.shield.at[e.shieldN]) { e.shieldN++; e.shield = Math.round(e.maxHp * d.shield.share); floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 10, 'Crystal shield!', '#d9b3ff', true); B.fx.push({ k: 'ring', x: e.x, y: e.y - 20, t: 0, life: 0.6, c: '#c79cff' }); snd('warn'); }
    let sp = e.stun > 0 || e.vented > 0 ? 0 : e.chill > 0 ? 0.55 : 1;                                        // chilled by a frost wand: acts slower
    if (d.rage && !e.raged && e.hp / e.maxHp < d.rage) { e.raged = true; floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 10, 'Enraged!', '#ff7a5a', true); snd('mwind', { c: monCat(e.type), s: d.scale * 1.3 }); }
    while (d.cry && e.cryN < d.cry.at.length && e.hp / e.maxHp <= d.cry.at[e.cryN]) { e.cryN++; warCry(e, d); }
    if (e.haste > 0) e.haste -= dt;
    sp *= (e.raged ? 1.6 : 1) * (e.haste > 0 ? e.hasteMul : 1) * (e.champ && e.champ.key === 'swift' ? 1.2 : 1);                                 // the berserker's rage and a war cry make a monster act faster
    if (d.ghost && d.heal) { e.healT -= dt * sp; if (e.healT <= 0) e.healT = healAlly(e, d) ? d.heal.every : 0.5; }          // a friend's healer heals on its own clock, also while it attacks (like the hero)
    if (e.state === 'idle') {
      if (d.heal && !d.ghost) { e.healT -= dt * sp; if (e.healT <= 0) e.healT = healAlly(e, d) ? d.heal.every : 1; }
      e.cd -= dt * sp;
      if (d.charge) e.chargeT -= dt * sp;
      if (d.breath) e.breathT -= dt * sp;
      if (d.burrow) e.burrowT -= dt * sp;
      if (d.nova && e.novaN < d.nova.at.length && e.hp / e.maxHp <= d.nova.at[e.novaN] && !(e.stun > 0)) { e.novaN++; startWind(e, 'nova'); }          // a one-off burst at low health
      else if (d.burrow && e.burrowT <= 0 && !(e.stun > 0)) { e.under = d.burrow.dur; e.burrowing = true; e.burrowT = d.burrow.every + d.burrow.dur; floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 10, 'Burrows!', '#e6c98a', true); B.fx.push({ k: 'burst', x: e.x, y: e.y - 6, kind: 'dust', n: 10, life: 0.8 }); snd('warn'); }
      else if (d.charge && e.chargeT <= 0) startWind(e, 'charge');
      else if (d.breath && e.breathT <= 0) startWind(e, 'breath');
      else if (e.cd <= 0) { startWind(e, 'attack'); if (d.ghost) e.wt = -e.cd; }                   // a ghost keeps the time it overshot, so its swing is as often as the hero's (a frame lost per phase adds up)
    } else {
      e.wt += dt * sp;
      if (e.wt >= e.wd) strike(e);
    }
  }

  B.later = B.later.filter(l => { l.t -= dt; if (l.t <= 0) { l.cb(); return false; } return true; });
  fxStep(dt);

  if (!aliveE().length) endBattle('win');
  else if (!aliveH().length) endBattle('lose');
}

/* A goblin shaman heals the most wounded monster (itself excluded) for a share of its own max HP. Returns false when nobody needs it. */
function healAlly(e, d) {
  const duel = !!B.spec.duel;                                                               // a ghost healer heals like the hero it copies: anyone hurt, itself included
  const cand = aliveE().filter(a => (duel || a !== e) && a.hp < a.maxHp * (duel ? 1 : 0.9)).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (!cand) return false;
  const amt = Math.round(e.maxHp * d.heal.mult * (duel ? (MON[cand.type].infl || 1) : 1));       // a ghost's armor is extra health, so a heal is worth that much more
  cand.hp = Math.min(cand.maxHp, cand.hp + amt);
  snd('healfx', 'staff');
  floater(cand.x, cand.y - unitTop(cand.type, 56 * MON[cand.type].scale) - 4, '+' + amt, '#8ff0a4');
  B.fx.push({ k: 'burst', x: cand.x, y: cand.y - 24, kind: 'leaf', n: 8, life: 0.8 });
  e.lungeDur = 0.3; e.lunge = 0.3; e.lungeDist = 6;
  return true;
}
/* A boss's war cry (at the health shares in MON[].cry.at): every monster acts faster for a while. */
function warCry(e, d) {
  for (const o of aliveE()) { o.haste = d.cry.dur; o.hasteMul = d.cry.haste; }
  floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 14, 'War cry!', '#ffd24a', true);
  B.fx.push({ k: 'ring', x: e.x, y: e.y - 20, t: 0, life: 0.6, c: '#ffb347' });
  snd('warn'); snd('mwind', { c: monCat(e.type), s: d.scale * 1.4 });
}

/* A monster comes back from under the sand (it erupts under the back line) or rises again after it was beaten (once, with part of its health). */
function surface(e, d) {
  if (e.burrowing) {
    e.burrowing = false; e.cd = Math.max(d.cd, 1.2);
    const back = aliveH().filter(h => rowOf(h.id) === 'back'), t = (back.length ? back : aliveH())[Math.floor(sr() * (back.length || aliveH().length))];
    B.fx.push({ k: 'burst', x: e.x, y: e.y - 6, kind: 'dust', n: 12, life: 0.8 }); snd('mhit', { c: monCat(e.type), s: d.scale * 1.3 });
    if (t) { floater(t.x, t.y - unitTop(t.id, 70) - 16, 'Erupts!', '#ffd24a', true); hurt(t, d.dmg * e.dmgMult * (d.burrow.mult || 1.6)); }
  } else {
    e.hp = Math.max(1, Math.round(e.maxHp * d.rise.hp)); e.cd = Math.max(0.8, d.cd * 0.5); e.state = 'idle'; e.kind = null; e.flash = 0.2;
    floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 10, 'Rises!', '#b9f0d0', true); B.fx.push({ k: 'ring', x: e.x, y: e.y - 20, t: 0, life: 0.6, c: '#9fe8c0' }); snd('warn');
  }
}
/* A boss calls helpers at the health shares in MON[].summon.at: they stand on free spots of the field (at most five monsters in all). */
function summon(e, d) {
  floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 14, d.summon.say || 'Arise!', '#b9f0d0', true);
  B.fx.push({ k: 'ring', x: e.x, y: e.y - 20, t: 0, life: 0.6, c: '#9fe8c0' }); snd('warn');
  for (let k = 0; k < d.summon.n; k++) {
    if (aliveE().length >= 5) return;
    const spot = (B.spots || []).find(p => !aliveE().some(o => Math.hypot(o.x - p[0], o.y - p[1]) < 34)); if (!spot) return;
    const m = mkEnemy(d.summon.mon, spot[0], spot[1], k + 1); m.hx = spot[0]; m.flash = 0.25; B.enemies.push(m);
    B.fx.push({ k: 'burst', x: spot[0], y: spot[1] - 6, kind: 'dust', n: 6, life: 0.6 });
  }
}
/* A boss silences the whole party for a while at the health shares in MON[].hush.at. */
function hush(e, d) {
  for (const h of aliveH()) h.silence = d.hush.dur;
  floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 14, 'Silence!', '#c9b8ff', true);
  B.fx.push({ k: 'ring', x: e.x, y: e.y - 20, t: 0, life: 0.7, c: '#b8a6ff' }); snd('warn');
}
function poisonTick(h) {
  const p = h.poison, d = Math.max(1, Math.round(p.dmg * p.n));
  h.hp -= d; h.hit = Math.max(h.hit, 0.12);
  floater(h.x + 8, h.y - unitTop(h.id, 70) * (B.zm ? B.zm.hs : 1) - 4 * (B.zm ? B.zm.z : 1), '-' + d, '#8fe04a');
  if (h.hp <= 0) { h.hp = 0; h.dead = true; snd('herodown'); }
}

function fxStep(dt) {
  B.fx = B.fx.filter(f => {
    f.t += dt;
    if (f.k === 'proj' && f.t >= f.dur && !f.done) { f.done = true; if (f.cb) f.cb(); }
    return f.t < (f.k === 'proj' ? f.dur + 0.01 : f.life);
  });
}
const later = (t, cb) => B.later.push({ t, cb });
const floater = (x, y, text, c, big, crit) => B.fx.push({ k: 'txt', x, y, text, c: c || '#fff', t: 0, life: big ? 1.1 : 0.9, big: !!big, crit: !!crit, dir: Math.random() < 0.5 ? -1 : 1 });

function firstEnemy() { return targetE()[0]; }

function doHeal(h, st) {
  const cand = aliveH().filter(a => a.hp < a.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  if (!cand) return false;
  const amt = Math.round(st.heal * ((WEAPONS[save.heroes[h.id].weapon] || {}).healMult || 1));
  cand.hp = Math.min(cand.maxHp, cand.hp + amt); cand.poison = null;                 // a heal also cleans poison
  snd('healfx', save.heroes[h.id].weapon);
  floater(cand.x, cand.y - unitTop(cand.id, 70) * (B.zm ? B.zm.hs : 1), '+' + amt, '#8ff0a4');
  B.fx.push({ k: 'petals', x: cand.x, y: cand.y - 24, t: 0, life: 0.9 });
  const hs = (WEAPONS[save.heroes[h.id].weapon] || {}).healSplit, c2 = hs && legendOn() ? aliveH().filter(a => a !== cand && a.hp < a.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] : null;          // Staff of Asclepius: a second hurt friend gets half
  if (c2) { const a2 = Math.round(amt * hs); c2.hp = Math.min(c2.maxHp, c2.hp + a2); c2.poison = null; floater(c2.x, c2.y - unitTop(c2.id, 70) * (B.zm ? B.zm.hs : 1), '+' + a2, '#8ff0a4'); B.fx.push({ k: 'petals', x: c2.x, y: c2.y - 24, t: 0, life: 0.9 }); }
  h.swing = 1;
  return true;
}

/* How far a short-weapon hero steps in: up to the monster they attack, stopping a weapon's length away (the picture units the motion uses). */
function dashDist(h) {
  const t = firstEnemy();
  if (!t) return 56;
  return Math.max(24, Math.min(130, t.x - h.x - (50 + 22 * MON[t.type].scale)));
}

/* A stunned monster loses 1.5 s (Vajra, Cestus, Caduceus). */
function stunEnemy(t) { snd('stun'); t.stun = Math.max(t.stun || 0, 1.5); floater(t.x, t.y - unitTop(t.type, 62 * MON[t.type].scale) - 14, 'Stunned!', '#ffe9a8', true); B.fx.push({ k: 'burst', x: t.x, y: t.y - 28, kind: 'spark', n: 8, life: 0.5 }); }
/* Excalibur: the wielder heals a share of their health with every attack. */
const bodyY = e => e.y - unitTop(e.type, 56 * MON[e.type].scale) * 0.5;          // the middle of a monster (a raid boss is far taller than the others)
function legendLife(h, share) { if (h.dead || h.hp >= h.maxHp) return; const a = Math.max(1, Math.round(h.maxHp * share)); h.hp = Math.min(h.maxHp, h.hp + a); floater(h.x, h.y - unitTop(h.id, 70) * (B.zm ? B.zm.hs : 1), '+' + a, '#8ff0a4'); }

function fireHero(h, st, w) {
  const backGhosts = B.spec.duel && w.ranged ? aliveE().filter(x => MON[x.type].row === 'back') : [];          // duels: ranged heroes shoot the back line, like the ghosts do
  const t = backGhosts.length ? backGhosts[Math.floor(sr() * backGhosts.length)] : firstEnemy();
  if (!t) return;
  h.swing = 1;
  const wid = save.heroes[h.id].weapon;
  const pa = typeof passiveAtk === 'function' ? passiveAtk(h, t) : 1; if (pa !== 1) st = Object.assign({}, st, { atk: st.atk * pa });          // Rook's Cheap Shot, Kaia's Cold Blood
  const lag = hitLag(wid), gap = HANDS_W[wid] ? HANDS_GAP : 0.12;
  if (typeof passiveFire === 'function') passiveFire(h, t, lag + 0.05);                                                                    // Tobin's Pressure Point                                                          // a short weapon first steps in twice, then strikes
  if (lag) later(lag - 0.05, () => snd('swing', wid)); else snd(w.ranged ? (w.fam === 'bow' ? 'release' : 'cast') : 'swing', wid);                      // every weapon has its own swing, shot or cast
  if (!w.ranged) {
    const rend = w.nthCrit && legendOn() && ((h.shotN = (h.shotN || 0) + 1) % w.nthCrit === 0), cm = rend ? 1 : st.crit;          // Tiger Claw: every 3rd flurry is a sure crit
    if (rend) later(lag - 0.02, () => { if (!B || B.over || h.dead) return; floater(h.x + 10, h.y - unitTop(h.id, 70) * (B.zm ? B.zm.hs : 1) - 6, 'Rend!', '#ffb347', true); B.fx.push({ k: 'burst', zs: B.zm ? B.zm.z * 1.5 : 1, x: t.x, y: bodyY(t), kind: 'spark', n: 8, life: 0.45, c: '#ffb347' }); });
    const thirst = w.thirst && legendOn() && ((h.thirstN = (h.thirstN || 0) + 1) % w.thirst === 0), tm = thirst ? 2 : 1;          // Muramasa: every 4th cut is a Thirst Cut for double damage
    if (thirst) later(lag - 0.02, () => { if (!B || B.over || h.dead) return; floater(h.x + 10, h.y - unitTop(h.id, 70) * (B.zm ? B.zm.hs : 1) - 6, 'Thirst Cut!', '#ff6b78', true); snd('warn'); });
    const twice = typeof passiveDouble === 'function' && w.fam === 'dagger' && passiveDouble(h, wid);          // Rook's Double Attack: the dagger strikes a second time 0.08 s after the first
    const round = (off, extra) => w.hits.forEach((m0, i) => {
      const m = m0 * (extra ? 1 : tm);
      later(lag + off + i * gap, () => {
        if (t.dead) return;
        if (thirst && !i && !extra) { B.fx.push({ k: 'slash', t: 0, zs: B.zm ? B.zm.z * 1.5 : 1, x: t.x, y: bodyY(t), a: -0.5, r: 40, w: 8, life: 0.34, c1: '#ffe0e0', c2: 'rgba(225,40,60,.9)' }); B.fx.push({ k: 'burst', zs: B.zm ? B.zm.z * 1.5 : 1, x: t.x, y: bodyY(t), kind: 'spark', n: 12, life: 0.5, c: '#ff6b78' }); B.fx.push({ k: 'flash', t: 0, life: 0.1, a: 0.2 }); B.shakeUntil = Math.max(B.shakeUntil || 0, B.t + 0.22); B.shakeAmp = Math.max(B.shakeAmp || 0, 4.4); }
        const su = B.shakeUntil, sa = B.shakeAmp;
        if (twice) B.skillHit = true;          // both hits of a Double Attack are skill hits: a gold number, never a crit
        hitEnemy(t, st.atk * m, i, w.pierce, twice ? 0 : cm, wid);
        if (twice) B.skillHit = false;
        if (extra) { B.shakeUntil = su; B.shakeAmp = sa; t.flash = Math.min(t.flash, 0.04); }          // the second hit of a double attack: no shake, a very short flash
        if (w.behind) { const o = aliveE().find(x => x !== t); if (o) { B.mute = true; hitEnemy(o, st.atk * m * w.behind, i, w.pierce, st.crit, wid); B.mute = false; } }       // a spear reaches past the first monster
        if (w.splash) for (const o of aliveE()) if (o !== t) hitEnemy(o, st.atk * m * w.splash, i, w.pierce, st.crit, wid);
        if (aliveE().length === 0 && B && !B.over) endBattle('win');
      });
    });
    round(0, false);
    if (twice) { const off = (w.hits.length - 1) * gap + 0.08; later(lag + off - 0.05, () => { if (B && !B.over && !t.dead) snd('swing', wid); }); round(off, true); }
    if (w.stunChance && legendOn()) later(lag + 0.08, () => { if (t.dead || !B || B.over || sr() >= w.stunChance) return; stunEnemy(t); });          // Vajra, Cestus
    if (w.lifeHit && legendOn()) later(lag + 0.08, () => legendLife(h, w.lifeHit));          // Excalibur
  } else {
    /* a ranged weapon shoots one projectile for every hit of its list, 0.1 s apart (the repeating crossbow and the missile tome were shooting only the first of their three); the Voynich Codex picks a spell at random */
    let hits = w.hits, splash = w.splash, chill = false;
    const sure = w.nthCrit && legendOn() && ((h.shotN = (h.shotN || 0) + 1) % w.nthCrit === 0), cc = sure ? 1 : st.crit;          // Failnaught: every 4th arrow is a sure crit
    const cue = (txt, col) => floater(h.x + 10, h.y - unitTop(h.id, 70) * (B.zm ? B.zm.hs : 1) - 6, txt, col, true);          // a legendary weapon says what it did
    if (sure) cue('Sure shot!', '#9dffb8');
    if (w.random && legendOn()) { const k = Math.floor(sr() * 3); if (k === 0) splash = 0.4; else if (k === 1) chill = true; else hits = [w.hits[0] / 3, w.hits[0] / 3, w.hits[0] / 3]; cue(['Fireball!', 'Frostbolt!', 'Missiles!'][k], ['#ffb066', '#9fe0ff', '#d9b3ff'][k]); }
    hits.forEach((m, i) => {
      const dm = st.atk * m, shoot = () => {
        if (!B || B.over) return;
        B.fx.push({ k: 'proj', glow: legendOn() && typeof legendGlow === 'function' ? legendGlow(wid) : null, x0: h.x + 22, y0: h.y - 30 + (i - (hits.length - 1) / 2) * 4, x1: t.x, y1: t.y - 22, t: 0, dur: w.fam === 'bow' || typeof projDur !== 'function' ? 0.25 : projDur(wid), kind: w.fam === 'bow' ? 'arrow' : (typeof projKind === 'function' ? projKind(wid) : 'bolt'),
          cb: () => {
            const tg = t.dead ? firstEnemy() : t;
            if (!tg) return;
            hitEnemy(tg, dm, i, w.pierce, cc, wid);
            if (chill && !tg.dead) tg.chill = 3;
            if (w.stunChance && legendOn() && !tg.dead && sr() < w.stunChance) stunEnemy(tg);          // Caduceus
            if (splash) for (const o of aliveE()) if (o !== tg) hitEnemy(o, dm * splash, i, w.pierce, cc, wid);
            if (aliveE().length === 0 && B && !B.over) endBattle('win');
          } });
      };
      if (i) later(i * 0.1, shoot); else shoot();
    });
  }
}

/* Kris of Mpu Gandring and the Fangs of Kali: a kill speeds the wielder up, or takes a share off every skill cooldown. */
function legendKill(wid) {
  const W = WEAPONS[wid]; if (!W || !(W.killHaste || W.killCd) || !legendOn()) return;
  const h = B.heroes.find(x => !x.dead && save.heroes[x.id].weapon === wid); if (!h) return;
  if (W.killHaste) h.killHaste = W.killHaste;
  floater(h.x + 10, h.y - unitTop(h.id, 70) * (B.zm ? B.zm.hs : 1) - 6, W.killHaste ? 'Bloodlust!' : 'Kali\'s thirst!', W.killHaste ? '#ff8a8a' : '#e6a0ff', true); B.fx.push({ k: 'burst', x: h.x, y: h.y - 30, kind: 'spark', n: 10, life: 0.5, c: W.killHaste ? '#ff8a8a' : '#e6a0ff' });
  if (W.killCd && B.skillCd && typeof SKILLS !== 'undefined') for (const k of Object.keys(B.skillCd)) if (SKILLS[k]) B.skillCd[k] = Math.max(0, B.skillCd[k] - SKILLS[k].cd * W.killCd);
}
function hitEnemy(e, raw, i, pierce, critChance, wid) {          // wid: the weapon that hit (for the sound)
  if (e.under > 0) return;                                          // under the sand or lying down: nothing to hit
  const md = MON[e.type], crit = critChance > 0 && sr() < critChance;
  if (crit) raw *= CRIT.hero;
  if (wid && WEAPONS[wid] && WEAPONS[wid].execute && legendOn() && e.maxHp && e.hp / e.maxHp < WEAPONS[wid].execute) { raw *= 2; if (!B.mute) { floater(e.x, e.y - unitTop(e.type, 62 * md.scale) - 14, 'Mercy!', '#e8f4ff', true); B.fx.push({ k: 'slash', t: 0, zs: B.zm ? B.zm.z * 1.5 : 1, x: e.x, y: bodyY(e), a: -0.3, r: 34, w: 6, life: 0.3, c1: '#ffffff', c2: 'rgba(160,215,255,.9)' }); } }          // Misericorde: the mercy stroke
  if (e.mark > 0) raw *= e.markMul || 1.35;                          // marked for death (Kaia): every hit on it does 35% more (50% with the Mastery)
  const armor = md.armor * (e.armMult || 1) * (1 - (pierce || 0)) * (e.plated > 0 ? md.plate.mult : 1);         // plating doubles the armor
  let d = Math.max(1, Math.round(Math.max(raw * 0.25, raw - armor)));       // armor can take at most 3/4 of a hit
  if (e.vented > 0) d = Math.round(d * (1 + md.plate.bonus));          // venting: it is open and takes more
  let through = d;
  if (e.shield > 0) {                                                // a crystal shield soaks the damage first and throws a share of it back at the front hero
    const ab = Math.min(e.shield, d); e.shield -= ab; through = d - ab;
    const back = Math.round(ab * ((md.shield || {}).reflect || 0)), fh = frontHero(); if (back > 0 && fh) hurt(fh, back);
    if (e.shield <= 0) { floater(e.x, e.y - unitTop(e.type, 62 * md.scale) - 10, 'Shield broken!', '#d9b3ff', true); B.fx.push({ k: 'burst', x: e.x, y: e.y - 24, kind: 'spark', n: 10, life: 0.5, c: '#e0c8ff' }); }
  }
  e.hp -= through; e.flash = 0.15;
  const fam = wid && WEAPONS[wid] ? WEAPONS[wid].fam : 'sword';
  if ((wid === 'frostwand' || (WEAPONS[wid] && WEAPONS[wid].chill)) && e.hp > 0) e.chill = 3;
  if (typeof fxOnHit === 'function') fxOnHit(e, wid || 'sword', crit);
  if (!B.mute) {                                                    // contact + material; a crit adds one accent on top and softens the contact by about 1.5 dB
    snd('wimpact', { w: wid || 'sword', m: monMat(e.type), g: crit ? 0.84 : 1 });
    if (crit) snd('crit', fam === 'staff' ? 'magic' : HEAVY_WEAPONS.includes((WEAPONS[wid] && WEAPONS[wid].like) || wid) ? 'heavy' : 'light');
  }
  floater(e.x + (i || 0) * 8, e.y - unitTop(e.type, 56 * MON[e.type].scale) * (B.zm ? 0.62 : 1) - 4, '-' + d, through < d ? '#c79cff' : crit ? '#ffd24a' : B.skillHit ? '#e8b000' : '#fff', crit, crit);          // a skill's damage number is gold (#e8b000)
  if (e.hp <= 0 && md.rise && !e.rose) { e.rose = true; e.hp = 1; e.under = md.rise.delay; e.state = 'idle'; e.kind = null; return; }       // a bone walker falls and gets up once more
  if (e.hp <= 0) { if (!e.dead && window.ach) { ach.count('kills'); if (MON[e.type].boss) ach.count('bosses'); } if (!e.dead && wid) legendKill(wid); e.hp = 0; e.dead = true; snd('mdie', { c: monCat(e.type), s: MON[e.type].scale });
    if (e.champ && e.champ.key === 'volatile' && !e.burst) { e.burst = true; later(0.15, () => { floater(e.x, e.y - 30, 'Bursts!', '#ffb347', true); B.fx.push({ k: 'ring', x: e.x, y: e.y - 20, t: 0, life: 0.6, c: '#ffb347' }); B.fx.push({ k: 'burst', x: e.x, y: e.y - 24, kind: 'ember', n: 12, life: 0.7 }); for (const h of aliveH()) hurt(h, md.dmg * e.dmgMult * 0.8); }); }          // a volatile champion's last act: a hit on everybody
  }
}

function startWind(e, kind) {
  const d = MON[e.type];
  e.state = 'wind'; e.kind = kind; e.wt = 0;
  if (kind === 'charge' || kind === 'breath' || kind === 'nova') snd('warn');             // the boss is about to charge (or breathe fire, or burst)
  else if (d.tgt === 'front') snd('mwind', { c: monCat(e.type), s: d.scale });          // a melee monster winds up in its own way (snarl, buzz, croak, grinding stone...)
  e.wd = kind === 'charge' ? d.charge.wind : kind === 'breath' ? d.breath.wind : kind === 'nova' ? d.nova.wind : d.wind;
}

/* how far a monster's centre stops from the hero it attacks: the bigger the monster, the further away (its body reaches towards the hero) */
const lungeCap = d => (B.zm ? Math.min(d, 24 * B.zm.z) : d);                 // a zoomed boss steps forward about as far on the screen as any other boss
const lungeGap = type => { const hw = typeof window.spriteHalfWidth === 'function' ? window.spriteHalfWidth(type) : 0; return Math.max(36, Math.min(120, hw ? 0.9 * hw : 36 + 42 * (MON[type].scale - 1))); };
function frontHero() { return aliveH()[0]; }

function hurt(h, dmg, crit, ignoreDr) {                                      // ignoreDr: the share of the armor's damage reduction this hit ignores (a ghost's hit)
  if (h.dead) return;
  if (typeof passiveEvade === 'function' && passiveEvade(h)) return;          // Rook's Shadow Step: the attack misses
  const sh = (WEAPONS[save.heroes[h.id].weapon] || {}).shield || 0, cu = legendOn() ? (WEAPONS[save.heroes[h.id].weapon] || {}).curse || 0 : 0;          // Sword & shield; Muramasa's curse
  const d = Math.round(dmg * (1 - sh) * (1 + cu) * (1 - armorBonus(h.id).dr * (1 - (ignoreDr || 0))) * (h.guard > 0 ? 0.6 : 1));          // armor takes its share off every hit          // Iron Guard: 40% less damage
  h.hp -= d; h.hit = 0.25;
  snd(crit ? 'hurtcrit' : 'hurt');
  floater(h.x, h.y - unitTop(h.id, 70) * (B.zm ? B.zm.hs : 1) - 4 * (B.zm ? B.zm.z : 1), '-' + d, crit ? '#ff5a3c' : '#ff8a7a', crit, crit);
  if (crit) h.hit = 0.4;
  if (h.hp <= 0) { h.hp = 0; h.dead = true; snd('herodown'); }
  else if (typeof passiveHurt === 'function') passiveHurt(h);               // Bren's Second Wind
}

/* A normal monster hit: it may crit (the boss charge below never does). */
function monHit(t, e, d) {
  const crit = sr() < (d.crit || 0);
  snd('mhit', { c: monCat(e.type), s: d.scale });                 // the strike itself, in the monster's own way (the hero's reaction follows in hurt())
  const hitDmg = d.dmg * e.dmgMult * (crit ? (d.ghost ? CRIT.hero : CRIT.mon) : 1);
  hurt(t, hitDmg, crit, d.pierceArmor || 0);          // a ghost crits like the hero it copies
  if (e.champ && e.champ.key === 'vampiric' && e.hp > 0) { const heal = Math.round(hitDmg * 0.2); e.hp = Math.min(e.maxHp, e.hp + heal); floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 6, '+' + heal, '#9fe8a0', false); }          // a vampiric champion heals
  if (t.dead) return;
  if (d.poison) { const n = Math.min(d.poison.max, ((t.poison && t.poison.n) || 0) + 1); t.poison = { n, t: d.poison.dur, tick: 1, dmg: d.dmg * e.dmgMult * (d.poison.share || 0.06) }; }
  if (d.drench) { t.drench = d.drench.dur; t.drenchSlow = d.drench.slow; }
  if (d.silence) t.silence = d.silence.dur;
}

function strike(e) {
  const d = MON[e.type];
  const kind = e.kind;
  e.state = 'idle'; e.kind = null;
  if (kind === 'charge') {
    const tc = frontHero();
    e.lungeDur = 0.55; e.lunge = 0.55; e.lungeDist = lungeCap(tc ? Math.max(10, e.x - tc.x - lungeGap(e.type)) : e.x - 150);      // a big boss stops short of the party, not on top of it
    later(0.2, () => {
      snd('mhit', { c: monCat(e.type), s: d.scale * 1.4 }); for (const h of aliveH()) hurt(h, d.charge.dmg * e.dmgMult * CHARGE_SOFT);
    });
    e.chargeT = d.charge.every;
    e.cd = Math.max(d.cd, 1.6);
    return;
  }
  if (kind === 'breath') {                                              // fire breath: the whole party is hit, like a charge
    e.lungeDur = 0.45; e.lunge = 0.45; e.lungeDist = 0;
    later(0.2, () => { snd('mhit', { c: monCat(e.type), s: d.scale * 1.4 }); B.fx.push({ k: 'burst', x: e.x - 60, y: e.y - 30, kind: 'ember', n: 14, life: 0.8 }); for (const h of aliveH()) hurt(h, d.breath.dmg * e.dmgMult * CHARGE_SOFT); });
    e.breathT = d.breath.every; e.cd = Math.max(d.cd, 1.6);
    return;
  }
  if (kind === 'nova') {                                                // the star bursts: the whole party is hit once
    e.lungeDur = 0.45; e.lunge = 0.45; e.lungeDist = 0;
    later(0.2, () => {
      snd('mhit', { c: monCat(e.type), s: d.scale * 1.6 }); floater(e.x, e.y - unitTop(e.type, 62 * d.scale) - 10, 'Nova!', '#bfeaff', true);
      B.fx.push({ k: 'ring', x: e.x, y: e.y - 30, t: 0, life: 0.9, c: '#bfeaff' }); B.fx.push({ k: 'burst', x: e.x - 20, y: e.y - 30, kind: 'spark', n: 18, life: 0.9, c: '#e6f7ff' });
      for (const h of aliveH()) hurt(h, d.nova.dmg * e.dmgMult * CHARGE_SOFT);
    });
    e.cd = Math.max(d.cd, 1.6);
    return;
  }
  e.cd = d.ghost ? d.cd - Math.max(0, e.wt - e.wd) : d.cd;
  if (d.tgt === 'front') {
    const bk = d.hunt || (d.blink && !e.blinked) ? aliveH().filter(h => rowOf(h.id) === 'back') : [];             // a stalker blinks to the back line with its first strike; a flanker always goes for the back line
    if (d.blink && bk.length) e.blinked = true;
    const t = bk.length ? bk[Math.floor(sr() * bk.length)] : frontHero();
    if (!t) return;
    e.lungeDur = 0.35; e.lunge = 0.35; e.lungeDist = lungeCap(Math.max(10, e.x - t.x - lungeGap(e.type)));
    later(d.ghost ? hitLag(d.ghost.weapon) : 0.15, () => {   // a ghost's wind-up already took the time a hero's swing takes (a short weapon still steps in first, like the hero's)
      monHit(t, e, d);
      if (d.cleave) { const os = aliveH().filter(x => x !== t); if (os.length) { B.fx.push({ k: 'ring', x: e.x - 30, y: e.y - 14, t: 0, life: 0.5, c: '#ffd9a0' }); for (const o of os) hurt(o, d.dmg * e.dmgMult * d.cleave); } }          // a sweeping blow: everybody else takes a share too
      if (d.sweep) { const o2 = aliveH().find(x => x !== t); if (o2) { hurt(o2, d.dmg * e.dmgMult * d.sweep); if (d.drench) { o2.drench = d.drench.dur; o2.drenchSlow = d.drench.slow; } } }          // tentacles: a second hero is hit and soaked too
      const g = d.ghost;
      if (g && (g.splash || g.behind)) {                                                    // a friend's spear reaches the hero behind, a halberd or greatsword hits the others too
        const others = aliveH().filter(x => x !== t);
        if (g.behind && others[0]) hurt(others[0], d.dmg * e.dmgMult * g.behind);
        if (g.splash) for (const o of others) hurt(o, d.dmg * e.dmgMult * g.splash);
      }
    });
  } else {
    const back = aliveH().filter(h => rowOf(h.id) === 'back');
    const t = (back.length ? back : aliveH())[Math.floor(sr() * (back.length || aliveH().length))];
    if (!t) return;
    snd('mshot', { c: monCat(e.type) });
    const gw = d.ghost ? WEAPONS[d.ghost.weapon] : null;                                    // a ghost's shot flies as long as the hero's own
    B.fx.push({ k: 'proj', x0: e.x - 10, y0: e.y - 28, x1: t.x, y1: t.y - 28, t: 0, dur: gw ? (gw.fam === 'bow' || typeof projDur !== 'function' ? 0.25 : projDur(d.ghost.weapon)) : 0.45, kind: 'seed', cb: () => monHit(t, e, d) });
  }
}

function endBattle(result) {
  if (!B || B.over) return;
  if (B.spec.raid && result === 'retreat') B.raidRetreat = true;
  if ((B.spec.duel || B.spec.raid) && result === 'retreat') result = 'lose';          // leaving a duel or a raid counts as giving up (a raid still counts the damage)
  B.over = true; B.result = result;
  if (result === 'win' && window.ach) ach.count('wins');
  B.endT = B.t + (result === 'retreat' ? 0 : 0.9);
  if (result === 'win' || result === 'lose') outroUi(result);
  if (result === 'retreat') { if (run && run.wins) showRunSummary(); else closeBattle(); }
}

/* ------------------- fight intro / end graphics (DOM overlay on the arena) ------------------- */
const INTRO = 0.85;                                   // seconds: the units walk in and nobody attacks yet
const arenaFx = () => document.getElementById('arena-fx');
function fxAdd(html, ms) {
  const L = arenaFx(); if (!L) return null;
  const d = document.createElement('div'); d.innerHTML = html;
  const el = d.firstElementChild; L.appendChild(el);
  if (ms) setTimeout(() => el.remove(), ms);
  return el;
}
function fxClear() { const L = arenaFx(); if (L) L.innerHTML = ''; }
function curtain(black, instant) {
  const c = $('#curtain'); if (!c) return;
  if (instant) { c.style.transition = 'none'; c.classList.toggle('black', black); void c.offsetWidth; c.style.transition = ''; }
  else c.classList.toggle('black', black);
}
const sparkHtml = n => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 6.283 + Math.random() * 0.5, d = 70 + Math.random() * 90;
  return `<i class="spark" style="--dx:${Math.round(Math.cos(a) * d * 1.4)}px;--dy:${Math.round(Math.sin(a) * d * 0.8 - 20)}px;animation-delay:${(Math.random() * 0.12).toFixed(2)}s"></i>`;
}).join('');
/* A new fight: fade in from black, a "Fight N" / "Fight!" banner, the heroes and monsters walk in. */
function introUi() {
  fxClear(); curtain(true, true);
  snd(B.spec.raid ? 'rhorn' : 'horn');                                        // the Raid boss arrives with a deeper horn
  setTimeout(() => curtain(false), 40);
  const n = repeatOn && run ? run.wins + 1 : 0;
  fxAdd(`<div class="ibanner"><b>${B.spec.duel ? 'Duel!' : n ? 'Fight ' + n : 'Fight!'}</b><small>${B.spec.title}</small></div>`, 1500);
}
function introStep(dt) {
  const k = Math.min(1, B.t / B.intro), e = 1 - Math.pow(1 - k, 3);
  const zk = B.zm ? B.zm.z : 1;
  for (const en of B.enemies) en.x = en.hx + 150 * zk * (1 - e);
  for (const h of B.heroes.concat(B.allies || [])) h.x = h.hx - 70 * zk * (1 - e);
  fxStep(dt);
}
/* The moment a fight is won or lost. */
function outroUi(result) {
  fxClear();
  if (result === 'win') {
    const n = starRating();
    fxAdd(`<div class="vbanner"><b>VICTORY!</b><div class="stars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div></div>`, 1900);
    fxAdd(`<div class="sparks">${sparkHtml(26)}</div>`, 1300);
    snd('victory');
    if (window.music) window.music.duck(2.6);                                  // let the fanfare be heard
    [350, 620, 890].slice(0, n).forEach(ms => setTimeout(() => { if (B) snd('star'); }, ms));
  } else {
    fxAdd('<div class="vbanner defeat"><b>Defeated</b></div>', 1900);
    snd('defeat');
    if (window.music) window.music.set(null);                                  // the fight music stops
  }
}
/* Repeat mode: what the win paid, as chips over the arena. */
function rewardsUi(w) {
  const chips = [];
  if (w.gold) chips.push(`<div style="animation-delay:0s,0s"><i class="ico gold"></i>+${fmt(w.gold)}</div>`);
  if (w.lumber) chips.push(`<div style="animation-delay:.12s,0s"><i class="ico lumber"></i>+${fmt(w.lumber)}</div>`);
  if (w.exp) chips.push(`<div style="animation-delay:.2s,0s"><i class="ico exp"></i>+${fmt(w.exp)} EXP</div>`);
  if (w.drop) chips.push(`<div class="vdrop" style="--g:${GRADES[w.dropGrade || 0].color};animation-delay:.25s,0s">${itemIcon(w.drop, 'sm')}<span><small>${isArmor(w.drop) ? 'New armor!' : 'New weapon!'}</small><b>${(w.dropGrade ? GRADES[w.dropGrade].name + ' ' : '') + itemInfo(w.drop).name}</b></span></div>`);
  if (chips.length) fxAdd(`<div class="vrewards">${chips.join('')}</div>`, 1500);
  if (w.gold || w.lumber) snd('coins');
  if (w.drop) setTimeout(() => snd('drop'), 250);
}

/* ------------------------- repeat fights (manual) ------------------------- */
// "∞ Repeat" keeps fighting the same stage by hand: after each win the rewards are paid and the next fight starts by itself.
// It stops on a defeat, on Retreat / switching it off, and after a first clear, a relit watchtower or a new area (those get the full screen).
let repeatOn = false, run = null;                     // run = what this streak of fights has earned
const newRun = () => ({ wins: 0, gold: 0, lumber: 0, exp: 0, ups: 0, drops: [] });
function addRun(r) {
  if (!run) run = newRun();
  run.wins++; run.gold += r.gold; run.lumber += r.lumber; run.exp += r.exp || 0; run.ups += lvUps(r.ups).length;
  if (r.drop) for (let i = 0; i < (r.dropN || 1); i++) run.drops.push([r.drop, r.dropGrade]);
}
/* The loot of a run or a trip as small chips: the item's picture and its name (with the grade and a count). list = [[id, grade], ...]; HTML, not text. */
function dropsText(list) {
  const m = {};
  for (const [w, g] of list) m[g + ':' + w] = (m[g + ':' + w] || 0) + 1;
  return Object.entries(m).map(([k, n]) => { const [g, w] = k.split(':'); return `<span class="dropbit">${itemIcon(w, 'xs')}${(Number(g) ? GRADES[g].name + ' ' : '') + itemInfo(w).name}${n > 1 ? ` ×${n}` : ''}</span>`; }).join('');
}
const dropsChips = (found, grade = 0) => dropsText(found.map(w => [w, grade]));
function runLogHtml(now) {
  const t = run;
  return `${now ? `<div class="rl-now">${now}</div>` : ''}<div class="rl-tot"><b>${t.wins}</b> win${t.wins > 1 ? 's' : ''} so far ${resChip('gold', t.gold)}${resChip('lumber', t.lumber)}${t.exp ? resChip('exp', t.exp) : ''}${t.ups ? `<span class="fl-find">${t.ups} level-up${t.ups > 1 ? 's' : ''}</span>` : ''}${t.drops.length ? `<span class="fl-find">Found: ${dropsText(t.drops)}</span>` : ''}</div>`;
}
function repeatUi() {
  const b = $('#repeat-btn'), L = $('#runlog');
  if (b) {
    const rd = !!(B && B.spec.raid && !B.spec.coop && window.wlRaid), on = rd ? wlRaid.autoOn() : repeatOn;          // a solo raid has the same button: it switches the raid's Auto repeat
    b.hidden = !(B && (B.spec.repeatable || rd));
    b.classList.toggle('on', on);
    b.textContent = on ? '∞ Repeat on' : '∞ Repeat';
    b.setAttribute('aria-pressed', String(on));
  }
  if (L) { L.hidden = !(B && B.spec.repeatable && run && run.wins); if (!L.hidden) L.innerHTML = runLogHtml(B.nowMsg); }
}
/* Keep the screen on while a repeat run is going (Screen Wake Lock, phones and tablets included), so the phone does not lock and freeze the fights. The browser drops the lock when the tab is hidden: it is asked for again when the game is back.
   Checked every 2 s so every way a repeat run ends (a loss, a first clear, the stop button, leaving the fight) lets go of it. A browser without the API, or one that refuses (battery saver), is left alone. */
let wakeLock = null;
const raidRepeatOn = () => !!(B && B.spec.raid && !B.spec.coop && window.wlRaid && wlRaid.autoOn());
async function wakeSync() {
  if (!navigator.wakeLock) return;
  const want = (repeatOn || raidRepeatOn()) && !!B && !document.hidden;
  try {
    if (want && !wakeLock) {
      const l = await navigator.wakeLock.request('screen');
      if (!((repeatOn || raidRepeatOn()) && B) || wakeLock) { l.release(); return; }
      wakeLock = l; l.addEventListener('release', () => { if (wakeLock === l) wakeLock = null; });
    } else if (!want && wakeLock) { const l = wakeLock; wakeLock = null; await l.release(); }
  } catch (e) { wakeLock = null; }
}
setInterval(wakeSync, 2000);
document.addEventListener('visibilitychange', wakeSync);
function restartBattle() { const s = B.spec; clearTimeout(B.autoT); clearTimeout(B.fadeT); cancelAnimationFrame(B.raf); B = null; startBattle(s); }
/* The end-of-run screen (Retreat, or Repeat switched off while waiting for the next fight). */
function showRunSummary() {
  if (!B) return;
  clearTimeout(B.autoT); clearTimeout(B.fadeT); fxClear(); curtain(false, true); if (window.music) window.music.set('village');
  if (B.result === 'win' && !B.resolved) addRun(B.spec.onWin());          // a win that was still counting down is paid, not lost
  B.resolved = true; B.resolvedAt = Date.now(); B.over = true; repeatOn = false;
  const t = run || newRun(), r = $('#result');
  r.innerHTML = `<div class="box rescard win"><div class="rhead"><h2 class="rtitle">Repeat run</h2><p class="rsub2">${B.spec.title} · ${t.wins} fight${t.wins === 1 ? '' : 's'} won</p></div>
    <div class="rbody"><div class="rtiles"><div class="rtile"><i class="ico gold"></i><b class="count" data-to="${t.gold}">+0</b><small>Gold</small></div>
      <div class="rtile"><i class="ico lumber"></i><b class="count" data-to="${t.lumber}">+0</b><small>Lumber</small></div>
      <div class="rtile"><i class="ico exp"></i><b class="count" data-to="${t.exp}">+0</b><small>EXP</small></div></div>
      ${t.ups ? `<div class="unlockbar lvup"><i class="ico exp"></i><span><b>${t.ups} level-up${t.ups > 1 ? 's' : ''}</b> in this run.</span></div>` : ''}
      ${t.drops.length ? `<div class="unlockbar"><i class="ico m swords"></i><span><b>Found:</b> ${dropsText(t.drops)}</span></div>` : '<p class="note">No weapons dropped this run.</p>'}
      <div class="rbtns"><button class="btn primary" data-act="__close">Back to the village</button><button class="btn alt" data-act="__again"><i class="ico m swords"></i>Fight again</button></div></div></div>`;
  r.hidden = false; repeatUi(); animateCounts(r);
}
const runSumHtml = (min = 2) => (run && run.wins >= min ? `<div class="runsum"><small>Repeat run</small>${runLogHtml()}</div>` : '');

/* ------------------------------ farm log ------------------------------ */
const fmtDur = m => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`);
/* Keeps the last 30 trips; returns false when there was nothing to log. */
function logFarm(e) {
  if (!(e.gold || e.lumber || e.exp || e.found.length)) return false;
  save.farmLog = [e].concat(save.farmLog || []).slice(0, 30);
  return true;
}
function farmLogCard() {
  const L = save.farmLog || [];
  if (!L.length) return '';
  const tot = L.reduce((a, e) => (a.gold += e.gold, a.lumber += e.lumber, a.n += e.found.length, a), { gold: 0, lumber: 0, n: 0 });
  const rows = L.map(e => {
    const s = STAGE[e.stage] || { name: e.stage };
    const when = new Date(e.at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return `<li><div class="fl-top"><b>${s.name}${e.hard ? ' (Hard)' : ''}</b><small>${when} · out ${fmtDur(e.mins)}</small></div>
      <div class="fl-got">${resChip('gold', e.gold)}${resChip('lumber', e.lumber)}${e.exp ? resChip('exp', e.exp) : ''}${e.found.length ? `<span class="fl-find">Found: ${dropsChips(e.found, e.grade)}</span>` : ''}</div></li>`;
  }).join('');
  return `<details class="card farmlog" data-key="farmlog" ${uiOpen.has('farmlog') ? 'open' : ''}><summary><span>Farm log</span><em>${L.length} trip${L.length > 1 ? 's' : ''}</em></summary>
    <p class="sub">All trips in this log: ${resChip('gold', tot.gold)}${resChip('lumber', tot.lumber)}${tot.n ? `<span class="fl-find">${tot.n} weapon${tot.n > 1 ? 's' : ''}</span>` : ''}</p><ul class="fl-list">${rows}</ul></details>`;
}
function closeFarmReport() { const d = document.getElementById('farm-report'); if (d) d.remove(); }

/* Away report: coming back after a while with the party out farming, a "Welcome back" card shows what is waiting and lets you collect it.
   The time you were last in the game is kept on this device (wl-seen), refreshed every minute and when the tab is hidden. */
const SEEN_KEY = 'wl-seen', AWAY_MIN = 15, AWAY_FARM_MIN = 10;
const markSeen = () => { try { localStorage.setItem(SEEN_KEY, String(Date.now())); } catch (e) { /* ignore */ } };
function closeAway() { const d = document.getElementById('away-report'); if (d) d.remove(); }
function awayReport(force) {
  const g = farmGain();
  if (!g || B || document.getElementById('away-report') || document.getElementById('farm-report') || document.querySelector('.tut')) return;
  let seen = 0; try { seen = Number(localStorage.getItem(SEEN_KEY)) || 0; } catch (e) { /* ignore */ }
  const away = seen ? (Date.now() - seen) / 60000 : 0;
  if (!force && (away < AWAY_MIN || g.mins < AWAY_FARM_MIN)) return;
  const st = STAGE[save.farm.stage], m = Math.floor(g.mins), rolls = Math.floor(farmDue(g.mins, g.hard));
  const d = document.createElement('div');
  d.className = 'result dialog'; d.id = 'away-report';
  d.innerHTML = `<div class="box"><h2>Welcome back!</h2><p class="note">Your party has been farming at <b>${st.name}${g.hard ? ' (Hard)' : ''}</b> for ${fmtDur(m)}.</p>
    <div class="rtiles"><div class="rtile"><i class="ico gold"></i><b>+${fmt(g.gold)}</b><small>Gold waiting</small></div><div class="rtile"><i class="ico lumber"></i><b>+${fmt(g.lumber)}</b><small>Lumber waiting</small></div>${g.exp ? `<div class="rtile"><i class="ico exp"></i><b>+${fmt(g.exp)}</b><small>EXP waiting</small></div>` : ''}</div>
    <p class="note">${rolls > 0 ? `That is at least ${rolls} weapon${rolls > 1 ? 's' : ''} or armor to collect (about one every ${farmEvery()} hours away).` : `You find a weapon or armor about every ${farmEvery()} hours away.`}${g.full ? ' Your camp is full: collect it and send the party out again.' : ''}</p>
    <div class="stack"><button class="btn primary" data-act="awaycollect">Collect</button><button class="btn alt" data-act="awaylater">Later</button></div></div>`;
  d.addEventListener('click', ev => { if (ev.target === d) closeAway(); });
  document.body.appendChild(d);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) markSeen(); else { awayReport(); markSeen(); } });
window.addEventListener('pagehide', markSeen);
setInterval(() => { if (!document.hidden) markSeen(); }, 60000);
setTimeout(() => { awayReport(); markSeen(); }, 1500);                              // when the game opens
function showFarmReport(e, ups) {
  closeFarmReport();
  snd(e.found.length ? 'drop' : 'coins');
  const d = document.createElement('div');
  d.className = 'result dialog'; d.id = 'farm-report';
  d.innerHTML = `<div class="box"><h2>Farm report</h2><p class="note">${STAGE[e.stage].name}${e.hard ? ' (Hard)' : ''} · out for ${fmtDur(e.mins)}</p>
    <div class="rtiles"><div class="rtile"><i class="ico gold"></i><b>+${fmt(e.gold)}</b><small>Gold</small></div><div class="rtile"><i class="ico lumber"></i><b>+${fmt(e.lumber)}</b><small>Lumber</small></div>${e.exp ? `<div class="rtile"><i class="ico exp"></i><b>+${fmt(e.exp)}</b><small>EXP</small></div>` : ''}</div>
    ${lvUpBar(ups)}
    ${e.found.length ? `<div class="unlockbar"><i class="ico m swords"></i><span><b>Weapons found:</b> ${dropsChips(e.found, e.grade)}</span></div>` : `<p class="note">No weapons or armor this time. You find one about every ${farmEvery()} hours away, so long trips pay best, and fighting by hand has the best chance.</p>`}
    <div class="stack"><button class="btn primary" data-act="farmreportok">Nice!</button></div></div>`;
  d.addEventListener('click', ev => { if (ev.target === d) closeFarmReport(); });
  document.body.appendChild(d);
}

/* ------------------------------ result screens ------------------------------ */
const STAR_RATINGS = ['', 'Narrow win', 'Well fought', 'Flawless'];
function starRating() {
  const hs = B.heroes, fallen = hs.filter(h => h.dead).length;
  const ratio = hs.reduce((a, h) => a + h.hp, 0) / hs.reduce((a, h) => a + h.maxHp, 0);
  return fallen ? 1 : ratio >= 0.6 ? 3 : 2;
}
function heroesRow() {
  return `<div class="vheroes">${B.heroes.map(h => {
    const pct = Math.round(100 * h.hp / h.maxHp);
    return `<div class="vhero ${h.dead ? 'down' : ''}"><canvas class="vport" data-hero="${h.id}" data-scale="1.05" width="112" height="122"></canvas>
      <div class="vbar"><i class="${pct < 35 ? 'low' : ''}" style="width:${pct}%"></i></div></div>`;
  }).join('')}</div>`;
}
function dropCardHtml(w, g, cnt = 1) {
  const W = itemInfo(w), n = (isArmor(w) ? save.armors : save.items)[w][g], ready = g < GRADES.length - 1 && n >= MERGE_N, next = GRADES[g + 1] && GRADES[g + 1].name;
  const pips = Array.from({ length: MERGE_N }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  return `<div class="dropcard" style="--g:${GRADES[g].color}">
    <div class="vport big">${itemIcon(w)}</div>
    <div class="dinfo2"><small>${isArmor(w) ? 'New armor!' : 'New weapon!'}${cnt > 1 ? ' x' + cnt : ''}</small><b>${W.name}</b>
      <div class="dline">${gradeTag(g)}<span class="pips">${pips}</span></div>
      <p>${next ? (ready ? `You have ${n} ${GRADES[g].name} copies: merge them into a ${next} ${W.name}.` : `${n} of ${MERGE_N} copies toward a ${next} ${W.name}.`) : `A ${GRADES[g].name} ${W.name}!`}</p>
      ${ready ? '<button class="btn good small" data-act="__forge">Open Forge</button>' : ''}</div></div>`;
}
function winHtml(r) {
  const stars = starRating();
  const tiles = [['gold', 'Gold', r.gold], ['lumber', 'Lumber', r.lumber], ['exp', 'EXP', r.exp]].filter(t => t[2] > 0)
    .map(([k, label, n]) => `<div class="rtile"><i class="ico ${k}"></i><b class="count" data-to="${n}">+0</b><small>${label}</small></div>`).join('');
  return `<div class="box rescard win">
    <div class="rhead"><h2 class="rtitle">Victory!</h2><p class="rsub2">${r.title} · ${r.sub}</p>
      <div class="stars">${[1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}"></i>`).join('')}</div>
      <p class="rrating">${STAR_RATINGS[stars]}</p></div>
    <div class="rbody">
      ${heroesRow()}
      ${tiles ? `<div class="rtiles">${tiles}</div>` : ''}
      ${lvUpBar(r.ups)}
      ${r.drop ? dropCardHtml(r.drop, r.dropGrade, r.dropN) : ''}
      ${r.hardMode ? `<div class="unlockbar"><i class="ico m swords"></i><span><b>Hard run:</b> gold, lumber and EXP x${HARD.reward}; gear one grade higher, x${HARD.dropChance} as often, ${HARD.dropAmount} copies at a time.</span></div>` : ''}
      ${r.champ ? `<div class="unlockbar"><i class="ico m swords"></i><span><b>${r.champ} champion defeated:</b> +50% gold and lumber, and one more drop roll.</span></div>` : ''}
      ${r.sickle ? `<div class="unlockbar"><i class="ico m swords"></i><span><b>Golden Sickle:</b> +${r.sickle} gold.</span></div>` : ''}
      ${r.hard ? `<div class="unlockbar"><i class="ico m swords"></i><span><b>Hard Worker:</b> Milo's passive paid +${r.hard}% gold.</span></div>` : ''}
      ${r.tower ? `<div class="unlockbar"><i class="ico m flame"></i><span><b>The ${r.regionName} watchtower is relit!</b> ${r.unlock ? '' : "That's every watchtower: your journey is complete!"}</span></div>` : ''}
      ${r.unlock ? `<div class="unlockbar"><i class="ico m unlock"></i><span><b>New area open:</b> ${r.unlock}</span></div>` : ''}
      ${r.farmOpened ? `<div class="unlockbar"><i class="ico m tent"></i><span><b>Farming unlocked:</b> ${r.title} can now be farmed from the Map.</span></div>` : ''}
      ${r.farmNeeds ? '<div class="unlockbar"><i class="ico m lock"></i><span><b>Farming here:</b> win with 3 stars (nobody falls and the party keeps 60% of its health) to unlock it.</span></div>' : ''}
      ${runSumHtml()}
      ${winButtons(r)}
    </div></div>`;
}
/* The buttons of the victory card. When the next stage is open it gets the big gold button (with its name and how hard it looks), and the village steps back. */
function winButtons(r) {
  const nx = r.next && STAGE[r.next], d = nx && difficulty(nx);
  const hint = d ? { easy: 'Easy', fair: 'Fair fight', risky: 'Risky', hard: 'Too strong' }[d.cls] : '';
  const again = r.again ? '<button class="btn alt" data-act="__again"><i class="ico m swords"></i>Fight again</button>' : '';
  const rep = r.again && B.spec.repeatable ? '<button class="btn alt" data-act="__repeat">∞ Repeat</button>' : '';
  const row = again && rep ? `<div class="brow">${again}${rep}</div>` : again + rep;
  if (!nx) return `<div class="rbtns"><button class="btn primary" data-act="__close">Back to the village</button>${row}</div>`;
  return `<div class="rbtns"><button class="btn primary nextbtn ${d.cls}" data-act="__next" data-arg="${nx.id}"><span class="ntxt"><b>Next stage</b><small>${nx.name}${hardMode() ? ' (Hard)' : ''} · ${hint}</small></span><i class="nchev" aria-hidden="true">›</i></button>${row}<button class="btn alt" data-act="__close">Back to the village</button></div>`;
}
function defeatTips() {
  const tips = [];
  if (B.spec.enemies.includes('boar')) tips.push({ t: 'The Thornback Boar scrapes the ground before it charges the whole party. Heal up, or use Iron Guard or Bulwark when you see the warning.' });
  const unhired = HERO_ORDER.filter(id => !isHired(id)).sort((a, b) => HERO[a].hire - HERO[b].hire)[0];
  const lvlId = party().find(id => TRAIN_KEYS.some(k => trLv(id, k) < save.heroes[id].lvl && canAfford(trCost(id, k))));
  const mergeReady = Object.keys(WEAPONS).some(w => save.items[w].some((n, g) => g < GRADES.length - 1 && n >= MERGE_N)) || ARMOR_IDS.some(a => save.armors[a].some((n, g) => g < armTop(a) && freeArmor(a, g) >= MERGE_N));
  if (unhired && save.gold >= hireCost()) tips.push({ t: `You have enough gold to hire ${HERO[unhired].name}. A bigger party hits harder.`, btn: ['Open Party', '__party'] });
  else if (lvlId) tips.push({ t: `You can afford to train ${HERO[lvlId].name}.`, btn: ['Open Party', '__party'] });
  else if (mergeReady) tips.push({ t: 'Some of your weapons or armor can be merged into a stronger grade.', btn: ['Open Forge', '__forge'] });
  if (!tips.length) tips.push({ t: 'Heroes recover fully in the village. Use your skills sooner, or farm some gold and EXP first.' });
  return tips.slice(0, 2);
}
function loseHtml() {
  const tips = defeatTips();
  return `<div class="box rescard lose">
    <div class="rhead"><h2 class="rtitle">Your party fell back</h2><p class="rsub2">${B.spec.title}</p></div>
    <div class="rbody">
      ${heroesRow()}
      ${B.repeatStopped ? '<p class="note repeatstop"><b>∞ Repeat stopped</b> because your party fell.</p>' : ''}
      ${runSumHtml(1)}
      <div class="tipcard">${tips.map(x => `<p>${x.t}${x.btn ? ` <button class="btn alt small" data-act="${x.btn[1]}">${x.btn[0]}</button>` : ''}</p>`).join('')}</div>
      <div class="rbtns"><button class="btn primary" data-act="__again"><i class="ico m swords"></i>Try again</button><button class="btn alt" data-act="__close">Back to the village</button></div>
    </div></div>`;
}
/* Numbers count up from 0 so rewards feel earned (instantly for people who prefer reduced motion). */
function animateCounts(root) {
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.querySelectorAll('.count').forEach((el, i) => {
    const to = Number(el.dataset.to), t0 = performance.now() + 350 + i * 150, dur = 700;
    if (still) { el.textContent = '+' + fmt(to); return; }
    const tick = now => {
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      el.textContent = '+' + fmt(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1 && el.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
function showResult() {
  const r = $('#result');
  if (!r.hidden || !B || B.resolved) return;
  B.resolved = true; B.resolvedAt = Date.now();
  if (B.spec.duel) { if (window.wlArena) window.wlArena.duelResult(r); r.hidden = false; return; }          // arena.js draws the duel result
  if (B.spec.raid) { if (window.wlRaid) window.wlRaid.result(r); r.hidden = false; return; }                // raid.js draws the raid result
  if (B.result === 'win') {
    const w = B.spec.onWin();
    B.lastR = w;
    if (repeatOn && B.spec.repeatable) {
      addRun(w);
      if (!(w.first || w.tower || w.unlock)) {                       // a plain win: pay it, show a line in the log and go again
        B.nowMsg = `Victory! +${fmt(w.gold)} gold, +${fmt(w.lumber)} lumber, +${fmt(w.exp)} EXP${lvUps(w.ups).length ? ' · Level up! ' + lvUpText(w.ups) : ''}${w.drop ? ` · Found ${dropsText([[w.drop, w.dropGrade]])}` : ''}. Next fight starting…`;
        repeatUi();
        rewardsUi(w);
        if (window.wlOnSafePoint) window.wlOnSafePoint();                   // a waiting update can be installed now: the win is paid and saved
        const cur = B;
        B.fadeT = setTimeout(() => { if (B === cur && repeatOn) curtain(true); }, 1000);          // fade to black, then the next fight
        B.autoT = setTimeout(() => { if (B === cur && repeatOn) restartBattle(); }, 1380);
        return;
      }
      repeatOn = false;                                              // a first clear, a watchtower or a new area gets the full screen
    }
    fxClear();
    r.innerHTML = winHtml(w);
    if (window.music) window.music.set('village');
    if (w.first || w.tower) { setTimeout(() => snd('fanfare'), 500); if (window.music) window.music.duck(3.6); } else if (w.drop) snd('drop'); else snd('coins');
    if (w.ending) setTimeout(showEnding, 2800);                          // the story pages open over the victory card once the rewards have been seen
  } else { B.repeatStopped = repeatOn; repeatOn = false; fxClear(); r.innerHTML = loseHtml(); if (window.music) window.music.set('village'); }          // losing a fight always ends a repeat run
  repeatUi();
  r.hidden = false;
  paintPortraits();
  animateCounts(r);
}
/* ---------------------------------- the ending ----------------------------------
   Beating the Amberback Beetle (stage 'honeyhollow', the last stage of the game, in the Wildlight Reach that opens after The Hollow Star) for the first time opens a short story screen of six pages
   on top of the victory card; the Map tab keeps a "Journey complete" card with a button to watch it again. Nothing is saved for it: the ending
   is shown when the first clear happens (r.ending) and whenever the player asks (actions.endwatch). */
const ENDING_LAST = 'honeyhollow';                                   // the last stage of the game: the Amberback Beetle, boss of the Wildlight Reach (it opens after The Hollow Star)
let ending = null;                                                    // { i, pages } while the screen is open
function endingPages() {
  const st = save.stats || {}, heroes = save.party.filter(id => HERO[id]);
  const tile = (n, v) => `<div class="rtile"><b>${fmt(v || 0)}</b><small>${n}</small></div>`;
  return [
    { bg: 'assets/bg/starheart.jpg', tag: 'Starfall Rift', title: 'The Hollow Star falls',
      body: '<p>Its cold eye closes. The great ring dims, and the falling stars slow in the dark.</p><p>For the first time in an age, the Rift is quiet.</p>' },
    { bg: 'assets/bg/honeyhollow.jpg', tag: 'Wildlight Reach', title: 'The hive falls silent',
      body: '<p>Beyond the Rift the moonlit Reach still hummed with danger. The Amberback Beetle\'s amber shell cracks, and the great hive goes still.</p><p>Now even the last wild corner of the world is safe.</p>' },
    { bg: 'assets/map/starfall.jpg', tag: 'The road home', title: `${STORY_REGIONS.length} watchtowers`,
      body: `<div class="endflames">${STORY_REGIONS.map((r, i) => `<i class="ico m flame" style="--d:${(0.5 + i * 0.16).toFixed(2)}s" title="${r.name}"></i>`).join('')}</div>
        <p>From the Pinewood Vale to the edge of the world, every watchtower burns again. The roads are open and the villages sleep without fear.</p>` },
    { bg: 'assets/bg/path.jpg', tag: 'Your company', title: 'Side by side',
      body: `<div class="vheroes endparty">${heroes.map(id => `<div class="vhero"><canvas class="vport" data-hero="${id}" data-scale="1.05" width="112" height="122"></canvas><small>${HERO[id].name}</small></div>`).join('')}</div>
        <div class="rtiles endstats">${tile('Fights won', st.wins)}${tile('Monsters defeated', st.kills)}${tile('Bosses defeated', st.bosses)}</div>
        <p>Every road, every boss, and every hard-earned weapon: you did it together.</p>` },
    { bg: 'assets/ending.jpg', bgOp: 1, light: true, panel: true, tag: 'Wildlight Expedition', title: 'The End', more: 'Credits',
      body: '<p>Thank you for playing.</p><p>The roads stay open: farm for treasure, merge your gear into something stronger, and test your party against friends in the Arena.</p><p><b>Hard mode is now open:</b> switch any cleared adventure to Hard on the Map.</p>' },
    { bg: 'assets/ending.jpg', bgOp: 0.8, light: true, panel: true, tag: 'With thanks', title: 'Credits', credits: true, body: creditsHtml() },
  ];
}
function creditsHtml() {
  const C = window.wlCredits || { MUSIC: [], SFX: [] }, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<div class="endscroll" id="endscroll"><div class="endscrollin">
    <h3>Wildlight Expedition</h3><p>An independent game.</p>
    <h3>Pictures</h3><p>The painted pictures (heroes, monsters, maps, items and this ending) were made with AI image generation tools, then checked and edited by the developer.</p>
    <h3>Music</h3>${C.MUSIC.map(m => `<p>${esc(m[0])}<small>by ${esc(m[1])}</small></p>`).join('')}
    <h3>Sound effects</h3>${C.SFX.map(m => `<p>${esc(m[0])}</p>`).join('')}
    <p class="endthanks">The music and sound effects are free CC0 recordings from OpenGameArt.org.<br>Thank you to everyone who made them, and to you for playing.</p>
  </div></div>`;
}
let endingScrollRaf = 0;
function startEndingScroll() {                                        // the credits move up by themselves; a touch, wheel or key takes over
  cancelAnimationFrame(endingScrollRaf);
  const el = document.getElementById('endscroll'); if (!el) return;
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; if (still) return;
  let stop = false; ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(ev => el.addEventListener(ev, () => { stop = true; }, { passive: true }));
  let last = performance.now(), pos = 0;
  const tick = now => { if (stop || !el.isConnected) return; pos += (now - last) * 0.032; last = now; el.scrollTop = pos; if (el.scrollTop + el.clientHeight < el.scrollHeight - 1) endingScrollRaf = requestAnimationFrame(tick); };
  setTimeout(() => { last = performance.now(); endingScrollRaf = requestAnimationFrame(tick); }, 1200);
}
function closeEnding() { cancelAnimationFrame(endingScrollRaf); const d = document.getElementById('ending'); if (d) d.remove(); ending = null; }
function drawEnding() {
  const d = document.getElementById('ending');
  if (!d || !ending) return;
  const p = ending.pages[ending.i], last = ending.i === ending.pages.length - 1;
  const btns = p.more ? `<button class="btn alt small" data-act="endnext">${p.more}</button><button class="btn primary" data-act="endclose">Back to the game</button>`
    : last ? '<button class="btn primary" data-act="endclose">Back to the game</button>'
    : '<button class="btn alt small" data-act="endclose">Skip</button><button class="btn primary" data-act="endnext">Next</button>';
  d.innerHTML = `<div class="endbg" style="background-image:url('${p.bg}');opacity:${p.bgOp || 0.6}"></div><div class="endshade ${p.light ? 'light' : ''}"></div>
    <div class="endpage ${p.panel ? 'panel' : ''}" role="document"><small class="endtag">${p.tag}</small><h2 class="endtitle">${p.title}</h2><div class="endbody">${p.body}</div></div>
    <div class="endnav"><span class="enddots" aria-hidden="true">${ending.pages.map((_, k) => `<i class="${k === ending.i ? 'on' : ''}"></i>`).join('')}</span>${btns}</div>`;
  if (typeof paintPortraits === 'function') paintPortraits();
  if (p.credits) startEndingScroll();
}
function showEnding() {
  if (document.getElementById('ending')) return;
  const d = document.createElement('div');
  d.className = 'result dialog ending'; d.id = 'ending';
  document.body.appendChild(d);
  ending = { i: 0, pages: endingPages() };
  drawEnding();
  snd('fanfare');
}
actions.endwatch = () => { snd('tap'); showEnding(); };
actions.endnext = () => { if (!ending || ending.i >= ending.pages.length - 1) return; snd('tap'); ending.i++; drawEnding(); };
actions.endclose = () => { snd('tap'); closeEnding(); };
const endingCardHtml = () => `<div class="card endcard"><div class="row between"><h3>Journey complete</h3><span class="tag">${STORY_REGIONS.length} watchtowers lit</span></div>
  <p class="sub">The Hollow Star has fallen, the great hive is silent and every watchtower burns. The roads stay open for farming, gear and the Arena, and every cleared adventure can now be played on Hard.</p>
  <button class="btn alt small" data-act="endwatch">Watch the ending</button></div>`;

actions.__party = () => { closeBattle(); actions.tab('party'); };
actions.__forge = () => { closeBattle(); actions.tab('forge'); };
actions.__close = () => { snd('tap'); closeBattle(); };
actions.__again = () => { snd('tap'); if (!repeatOn) run = null; restartBattle(); };
actions.__next = id => { if (!STAGE[id] || !isUnlocked(STAGE[id])) return; snd('tap'); closeBattle(); actions.fight(id); };
actions.__repeat = () => { snd('toggle'); run = newRun(); if (B.lastR) addRun(B.lastR); repeatOn = true; restartBattle(); };
actions.repeat = () => {
  if (B && B.spec.raid && !B.spec.coop && window.wlRaid) { snd('toggle'); wlRaid.toggleAuto(); repeatUi(); return; }          // a solo raid: the same button switches its Auto repeat
  if (!B || !B.spec.repeatable) return;
  snd('toggle');
  repeatOn = !repeatOn;
  if (!repeatOn) { clearTimeout(B.autoT); if (B.resolved && B.result === 'win' && $('#result').hidden) { showRunSummary(); return; } }
  repeatUi();
};
actions.farmreportok = closeFarmReport;
actions.awaycollect = () => {                                  // the Welcome back card already showed what was waiting: collect and tell the rest in one toast (no second report card)
  const g = farmGain(); closeAway();
  if (!g) return;
  const grade = STAGE[save.farm.stage].dropGrade || 0, found = claimFarm(true);
  snd(found.length ? 'drop' : 'coins');
  toast(`Collected ${fmt(g.gold)} gold, ${fmt(g.lumber)} lumber and ${fmt(g.exp)} EXP${lvUps(lastFarmUps).length ? ' · Level up! ' + lvUpText(lastFarmUps) : ''}${found.length ? ` · found ${dropNames(found, grade)}` : ''}.`);
  render();
};
actions.awaylater = closeAway;
actions.__away = () => awayReport(true);                  // for testing

function closeBattle() {
  if (B && B.spec.restore) { B.spec.restore(); B.spec.restore = null; }              // a duel replay gives the real save back before anything is drawn or saved
  if (B) { cancelAnimationFrame(B.raf); clearTimeout(B.autoT); clearTimeout(B.fadeT); }
  fxClear(); curtain(false, true);
  if (typeof clearSkillBar === 'function') clearSkillBar();
  if (window.music) window.music.set('village');
  repeatOn = false; run = null;
  B = null;
  $('#battle').hidden = true;
  $('#result').hidden = true;
  document.body.style.overflow = '';
  render();
}

/* the warning line above the skills while a boss is winding up its charge */
function warnUi() {
  const w = $('#warn'), boss = B.enemies.find(e => !e.dead && e.state === 'wind' && (e.kind === 'charge' || e.kind === 'breath' || e.kind === 'nova'));
  w.textContent = boss ? `⚠ ${MON[boss.type].name} is about to ${boss.kind === 'breath' ? 'breathe fire' : boss.kind === 'nova' ? 'burst in a nova' : 'charge'}!` : '';
  w.classList.toggle('on', !!boss);
}

/* ===================================================================
   DRAWING
   =================================================================== */
const ell = (c, x, y, rx, ry, rot) => { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); };
const poly = (c, pts) => { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); };

/* drawSword, drawHero, drawMon and drawBackground live in art.js (loaded first). */

function drawBar(c, x, y, w, frac, col) {
  c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x - w / 2 - 1, y - 1, w + 2, 6);
  c.fillStyle = col; c.fillRect(x - w / 2, y, w * Math.max(0, frac), 4);
}

/* Height of a unit above its feet, so bars and numbers clear the head (sprites.js taller than the vector art). */
const unitTop = (id, fallback) => (typeof spriteHeight === 'function' && spriteHeight(id)) || fallback;

/* Health bars and effects use art.js hooks when present; the plain versions below are fallbacks. */
function hpBar(c, x, y, w, frac, kind) {
  if (typeof drawHpBar === 'function') drawHpBar(c, x, y, w, frac, kind);
  else drawBar(c, x, y, w, frac, kind === 'enemy' ? '#e0624a' : '#6cc37c');
}

/* Small round badges over a hero for poison (green drop, the stacks), drench (blue wave) and silence (violet, crossed), and over a monster for a crystal shield (violet diamond),
   plating (steel plate) and venting steam (orange steam). items: [{ k: 'poison' | 'drench' | 'silence' | 'shield' | 'plate' | 'vent', n, f }]; f (0 to 1) draws a ring that shrinks as the effect runs out. */
const heroStatus = h => { const r = []; if (h.poison) r.push({ k: 'poison', n: h.poison.n }); if (h.drench > 0) r.push({ k: 'drench' }); if (h.silence > 0) r.push({ k: 'silence' }); return r; };
const enemyStatus = e => {
  const d = MON[e.type], r = [];
  if (e.shield > 0) r.push({ k: 'shield', f: Math.min(1, e.shield / (e.shieldMax || e.maxHp * ((d.shield || {}).share || 0.25))) });          // the part of the shield that is left
  if (e.mark > 0) r.push({ k: 'mark', f: Math.min(1, e.mark / 10) });
  if (d.plate) { if (e.vented > 0) r.push({ k: 'vent', f: Math.min(1, e.vented / d.plate.vent) }); else if (e.plated > 0) r.push({ k: 'plate', f: Math.min(1, e.plated / d.plate.dur) }); }
  return r;
};
const STATUS_COL = { poison: '#7fd13a', drench: '#4fa8e8', silence: '#a58cff', shield: '#c79cff', plate: '#c3d3e4', vent: '#ffaa5a', mark: '#ff6a5a' };
function statusIcons(c, x, y, list) {
  if (!list.length) return;
  const x0 = x - (list.length - 1) * 6;
  list.forEach((it, i) => {
    const bx = x0 + i * 12, col = STATUS_COL[it.k] || '#a58cff', ring = it.f != null;
    c.save(); c.translate(bx, y); c.fillStyle = 'rgba(10,16,14,.8)'; c.beginPath(); c.arc(0, 0, 5.6, 0, 7); c.fill(); c.strokeStyle = ring ? 'rgba(255,255,255,.2)' : col; c.lineWidth = 1.2; c.stroke();
    if (ring && it.f > 0) { c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 5.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, it.f)); c.stroke(); }          // time (or shield) left
    c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round';
    if (it.k === 'shield') { c.beginPath(); c.moveTo(0, -3.4); c.lineTo(2.8, 0); c.lineTo(0, 3.4); c.lineTo(-2.8, 0); c.closePath(); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.moveTo(0, -2.2); c.lineTo(1.1, -0.3); c.lineTo(0, 0.6); c.lineTo(-0.9, -0.4); c.closePath(); c.fill(); }
    else if (it.k === 'mark') { c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 2.8, 0, 7); c.moveTo(0, -4.2); c.lineTo(0, -1.6); c.moveTo(0, 1.6); c.lineTo(0, 4.2); c.moveTo(-4.2, 0); c.lineTo(-1.6, 0); c.moveTo(1.6, 0); c.lineTo(4.2, 0); c.stroke(); }
    else if (it.k === 'plate') { c.lineWidth = 1.3; c.beginPath(); c.moveTo(-3, -3); c.lineTo(3, -3); c.lineTo(3, 0.6); c.quadraticCurveTo(3, 3.2, 0, 3.8); c.quadraticCurveTo(-3, 3.2, -3, 0.6); c.closePath(); c.stroke(); c.fillRect(-0.8, -1.2, 1.6, 1.6); }
    else if (it.k === 'vent') { c.lineWidth = 1.2; for (const dx of [-2.2, 0, 2.2]) { c.beginPath(); c.moveTo(dx, 3.2); c.quadraticCurveTo(dx + 1.5, 0.8, dx, -0.8); c.quadraticCurveTo(dx - 1.3, -2.2, dx, -3.4); c.stroke(); } }
    else if (it.k === 'poison') { c.beginPath(); c.moveTo(0, -3.4); c.quadraticCurveTo(3.2, 0.6, 0, 3); c.quadraticCurveTo(-3.2, 0.6, 0, -3.4); c.fill(); }
    else if (it.k === 'drench') { c.lineWidth = 1.3; c.beginPath(); c.moveTo(-3.2, -1); c.quadraticCurveTo(-1.6, -3, 0, -1); c.quadraticCurveTo(1.6, 1, 3.2, -1); c.moveTo(-3.2, 1.6); c.quadraticCurveTo(-1.6, -0.4, 0, 1.6); c.quadraticCurveTo(1.6, 3.6, 3.2, 1.6); c.stroke(); }
    else { c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, 3, 0, 7); c.moveTo(-2.1, 2.1); c.lineTo(2.1, -2.1); c.stroke(); }
    if (it.n > 1) { c.fillStyle = '#fff'; c.font = 'bold 6px sans-serif'; c.textAlign = 'center'; c.fillText(it.n, 5, 7); }
    c.restore();
  });
}

function draw() {
  const c = ctx;
  if (B) { const on = B.t < (B.shakeUntil || 0); B.shakeX = on ? (Math.random() - 0.5) * (B.shakeAmp || 3) : 0; B.shakeY = on ? (Math.random() - 0.5) * (B.shakeAmp || 3) * 0.6 : 0; }
  camSet(c);
  c.filter = 'none'; c.globalAlpha = 1;
  drawBackground(c);
  const zm = B.zm, zk = zm ? zm.z : 1, hs = zm ? zm.hs : 1;                                           // zoomed fight (see zp): units and effects live in a bigger world shrunk about the boss's feet
  if (zm) { c.save(); c.translate(zm.ax, zm.ay); c.scale(1 / zm.z, 1 / zm.z); c.translate(-zm.ax, -zm.ay); }

  const warn = B.enemies.some(e => !e.dead && e.state === 'wind' && (e.kind === 'charge' || e.kind === 'breath' || e.kind === 'nova'));
  const items = [];
  for (const h of B.heroes) items.push({ y: h.y, f: () => {
    const w = save.heroes[h.id].weapon;
    zoomBy(c, h.x, h.y, hs, () => drawHero(c, h.id, h.x, h.y, { weapon: w, armor: save.heroes[h.id].armor, t: B.t, swing: h.swing, lean: h.draw > 0 ? 1 - h.draw / 0.25 : gatherLean(h, w), dead: h.dead, hit: h.hit, dash: WEAPONS[w].dash ? dashDist(h) : 0 }));
    if (!h.dead) { const by = h.y - unitTop(h.id, 70) * hs - 8 * zk; zoomBy(c, h.x, by, zk, () => { hpBar(c, h.x, by, 34, h.hp / h.maxHp, 'hero'); statusIcons(c, h.x, by - 10, heroStatus(h)); }); }
  } });
  if (B.allies && window.wlRaid) for (const a of B.allies) items.push({ y: a.y, f: () => zoomBy(c, a.x, a.y, hs, () => window.wlRaid.drawAlly(c, a)) });          // the raid helper (raid.js)
  for (const e of B.enemies) items.push({ y: e.y, f: () => {
    if (e.dead && e.fade > 0.7) return;
    if (e.under > 0 && e.burrowing) {                                        // under the sand: a mound of dust moving about
      c.save(); c.globalAlpha = 0.85; c.fillStyle = '#9b7a4a'; ell(c, e.x, e.y - 2, 26, 7); c.fill(); c.fillStyle = '#c4a46a'; ell(c, e.x + Math.sin(B.t * 9) * 6, e.y - 6, 14, 5); c.fill(); c.restore();
      return;
    }
    const wf = e.state === 'wind' ? Math.min(1, e.wt / e.wd) : 0;
    const lf = e.lunge > 0 ? 1 - e.lunge / e.lungeDur : 0;
    const off = e.lunge > 0 ? e.lungeDist * Math.sin(Math.PI * lf) : 0;
    const scrape = e.state === 'wind' && e.kind === 'charge' ? wf : 0;
    // art.js paints its own charge lane, cracks and dust (artBattleGround); this is only the fallback.
    if (scrape && typeof artBattleGround !== 'function') {
      c.fillStyle = 'rgba(200,170,120,.35)';
      for (let i = 0; i < 4; i++) { const k = (B.t * 3 + i * 0.25) % 1; ell(c, e.x - 56 - k * 22, e.y - 2 - k * 18, 4 + k * 4, 3 + k * 2); c.fill(); }
      c.strokeStyle = `rgba(255,90,60,${0.25 + 0.25 * Math.sin(B.t * 18)})`; c.lineWidth = 3;
      c.beginPath(); c.moveTo(e.x - 60, e.y + 4); c.lineTo(150, e.y + 4); c.stroke();
    }
    if (e.champ) { c.save(); c.translate(e.x, e.y); c.scale(1.12, 1.12); c.translate(-e.x, -e.y); }          // a champion is a little bigger
    if (MON[e.type].ghost) {                                                // a friend's hero (duel): the hero picture, mirrored to face left
      const g = MON[e.type].ghost;
      c.save(); c.translate(e.x - off, 0); c.scale(-1, 1); c.translate(-(e.x - off), 0);
      drawHero(c, g.id, e.x - off, e.y, { weapon: g.weapon, armor: g.armor, t: B.t, swing: e.lunge > 0 ? 1 - lf * 0.9 : 0, lean: 0, dead: e.dead, hit: e.flash > 0.06 ? 0.2 : 0, dash: 0 });
      c.restore();
    } else drawMon(c, e.type, e.x, e.y, { t: B.t, wind: e.kind === 'charge' || e.kind === 'breath' || e.kind === 'nova' ? 0 : wf, scrape, lunge: off, flash: e.flash, dead: e.dead || e.under > 0, fade: e.under > 0 ? 0.25 : e.fade });          // lying down (rise again) looks like a fallen monster
    if (e.champ) c.restore();
    if (!e.dead && e.champ) { const sc = MON[e.type].scale, hh = unitTop(e.type, 56 * sc); c.save(); c.globalAlpha = 0.15 + 0.07 * Math.sin(B.t * 6); c.fillStyle = e.champ.color; ell(c, e.x, e.y - hh * 0.5, 25 * sc * 1.12, hh * 0.6); c.fill(); c.restore(); }          // a glow in the champion's colour
    if (e.chill > 0 && !e.dead) {                                           // frozen: a pale blue glow and a few ice crystals
      const sc = MON[e.type].scale, hh = unitTop(e.type, 56 * sc);
      c.save(); c.globalAlpha = Math.min(0.5, e.chill * 0.4); c.fillStyle = '#9fd8ff'; ell(c, e.x, e.y - hh * 0.5, 22 * sc, hh * 0.55); c.fill(); c.restore();
    }
    if (!e.dead && (e.raged || e.haste > 0)) {                               // a red glow while enraged, a golden one under a war cry
      const sc = MON[e.type].scale, hh = unitTop(e.type, 56 * sc);
      c.save(); c.globalAlpha = 0.14 + 0.08 * Math.sin(B.t * 10); c.fillStyle = e.raged ? '#ff4a3a' : '#ffc84a'; ell(c, e.x, e.y - hh * 0.5, 24 * sc, hh * 0.55); c.fill(); c.restore();
    }
    if (!e.dead && e.under > 0) return;
    if (!e.dead && (e.shield > 0 || e.plated > 0 || e.vented > 0)) {          // a crystal shield (purple), plating (steel) or venting steam (orange)
      const sc = MON[e.type].scale, hh = unitTop(e.type, 56 * sc), col = e.shield > 0 ? '199,156,255' : e.plated > 0 ? '190,205,225' : '255,170,90';
      c.save(); c.globalAlpha = 0.16 + 0.07 * Math.sin(B.t * 8); c.fillStyle = `rgb(${col})`; ell(c, e.x, e.y - hh * 0.5, 27 * sc, hh * 0.62); c.fill();
      c.globalAlpha = 0.75; c.strokeStyle = `rgb(${col})`; c.lineWidth = 1.6; ell(c, e.x, e.y - hh * 0.5, 27 * sc, hh * 0.62); c.stroke(); c.restore();
    }
    if (!e.dead) zoomBy(c, e.x, e.y - unitTop(e.type, 62 * MON[e.type].scale) - 6, zk, () => {
      const sc = MON[e.type].scale;
      hpBar(c, e.x, e.y - unitTop(e.type, 62 * sc) - 6, 36 * Math.min(1.6, sc), e.hp / e.maxHp, 'enemy');
      if (e.shield > 0) { c.fillStyle = '#c79cff'; c.fillRect(e.x - 18 * Math.min(1.6, sc), e.y - unitTop(e.type, 62 * sc) - 10, 36 * Math.min(1.6, sc) * Math.min(1, e.shield / (e.shieldMax || e.maxHp * ((MON[e.type].shield || {}).share || 0.25))), 2); }          // the shield, a thin bar over the health bar
      if (e.champ) { c.save(); c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#000'; c.strokeText('★ ' + e.champ.name, e.x, e.y + 13); c.fillStyle = e.champ.color; c.fillText('★ ' + e.champ.name, e.x, e.y + 13); c.restore(); }          // the champion's name under its feet
      const est = enemyStatus(e);
      if (est.length) statusIcons(c, e.x, e.y - unitTop(e.type, 62 * sc) - 17, est);                       // shield / plating / venting badges over the health bar
      if (e.state === 'wind') {
        const pulse = 0.6 + 0.4 * Math.sin(B.t * 20), big = e.kind === 'charge' || e.kind === 'breath' || e.kind === 'nova';
        c.fillStyle = e.kind === 'nova' ? `rgba(160,225,255,${pulse})` : e.kind === 'breath' ? `rgba(255,140,40,${pulse})` : e.kind === 'charge' ? `rgba(255,70,50,${pulse})` : `rgba(255,210,90,${pulse})`;
        c.font = `bold ${big ? 26 : 16}px sans-serif`; c.textAlign = 'center';
        c.fillText('!', e.x, e.y - unitTop(e.type, 62 * sc) - 14 - (est.length ? 13 : 0));          // above the badges when there are any
      }
    });
  } });
  items.sort((a, b) => a.y - b.y).forEach(i => i.f());
  if (B.spec.raid && window.wlRaid) window.wlRaid.drawNames(c);          // the players' names over everything (a big boss can stand in front of a hero)

  for (const f of B.fx) {
    if (typeof drawMagicFx === 'function' && drawMagicFx(c, f)) continue;     // skills.js: slash arcs, lightning, ice, leaves, novas...
    if (typeof drawFx === 'function' && drawFx(c, f, B.t)) continue;
    const k = f.t / (f.life || f.dur || 1);
    if (f.k === 'txt' && f.crit) {                                   // a critical hit, Ragnarok style: yellow digits on a brown spiky bubble that pops in, bounces to one side, shrinks and fades (red bubble for the monsters' crits)
      const pop = 1 + 0.9 * Math.pow(Math.max(0, 1 - f.t / 0.18), 2), yel = f.c === '#ffd24a', al = k < 0.7 ? 1 : Math.max(0, (1 - k) / 0.3), sc = pop * (1 - k * 0.22);
      const bx = f.dir * k * 22, by = -Math.sin(Math.min(1, k * 1.3) * Math.PI) * 11 - k * 14;                                  // a small bounce, then it sinks a little
      c.save(); c.globalAlpha = al; c.translate(f.x + bx * zk, f.y - 8 * zk + by * zk); c.scale(sc * zk, sc * zk);
      c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const rx = c.measureText(f.text).width / 2 + 13, ry = 17, n = 11;
      c.beginPath();
      for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2, m = i % 2 ? 0.72 : 1; const x = Math.cos(a) * rx * m, y = Math.sin(a) * ry * m; i ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.closePath(); c.fillStyle = yel ? '#6b3a14' : '#6b1a14'; c.fill(); c.strokeStyle = yel ? '#f2b84a' : '#ff8a6a'; c.lineWidth = 2; c.stroke();
      c.strokeStyle = yel ? '#2c1500' : '#2c0a06'; c.lineWidth = 4; c.strokeText(f.text, 0, 1); c.fillStyle = yel ? '#ffe74d' : '#ffd6c8'; c.fillText(f.text, 0, 1); c.restore();
    } else if (f.k === 'txt') {
      c.globalAlpha = 1 - k * k; c.fillStyle = f.c; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 3;
      c.font = (f.big ? 'bold 21px' : 'bold 15px') + ' sans-serif'; c.textAlign = 'center';
      zoomBy(c, f.x, f.y, zk, () => { c.strokeText(f.text, f.x, f.y - k * 24); c.fillText(f.text, f.x, f.y - k * 24); }); c.globalAlpha = 1;
    } else if (f.k === 'proj') {
      const q = Math.min(1, f.t / f.dur), x = f.x0 + (f.x1 - f.x0) * q, y = f.y0 + (f.y1 - f.y0) * q - Math.sin(q * Math.PI) * 14;
      if (f.glow) { const g = c.createRadialGradient(x, y, 1, x, y, 15); g.addColorStop(0, `rgba(${f.glow},.85)`); g.addColorStop(1, `rgba(${f.glow},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill(); }          // a legendary weapon's glow
      if (f.kind === 'arrow') {
        const ang = Math.atan2(f.y1 - f.y0, f.x1 - f.x0);
        c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = '#f4ead0'; c.fillRect(-9, -1, 16, 2); c.fillStyle = '#cfd8e3'; poly(c, [7, -3, 12, 0, 7, 3]); c.fill(); c.restore();
      } else if (f.kind === 'bolt') {
        c.fillStyle = 'rgba(210,190,255,.4)'; c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill();
        c.fillStyle = '#e6d8ff'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
      } else {
        c.fillStyle = '#d9c16a'; ell(c, x, y, 5, 3, q * 12); c.fill();
      }
    } else if (f.k === 'ring') {
      c.globalAlpha = 1 - k; c.strokeStyle = f.c; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y, 20 + k * 90, 0, 7); c.stroke(); c.globalAlpha = 1;
    } else if (f.k === 'petals') {
      c.globalAlpha = 1 - k * 0.7;
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI * 2 + k * 3, r = 14 + k * 16;
        c.fillStyle = i % 2 ? '#ff9ec4' : '#f4ead0'; ell(c, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.55, 4, 2.3, a); c.fill();
      }
      c.globalAlpha = 1;
    }
  }
  if (zm) c.restore();
  if (warn) { c.fillStyle = `rgba(255,60,40,${0.06 + 0.05 * Math.sin(B.t * 16)})`; c.fillRect(...viewRect()); }
}

/* ----------------------------- boot --------------------------------- */
(function boot() {
  // Welcome back message if the party has been out a while.
  const g = farmGain();
  render();
  if (window.music) window.music.set('village');                                          // background music: the village theme (it starts after the first tap)
  if (g && g.mins >= 1) toast(`Your party gathered ${gainText(g)} while you were away.`);
  try {                                                                  // an update reloaded the game in the middle of a repeat run: carry on
    const rid = sessionStorage.getItem('wl-resume');
    if (rid) {
      sessionStorage.removeItem('wl-resume');
      if (STAGE[rid] && isUnlocked(STAGE[rid])) { window.__wlResume = true; setTimeout(() => { actions.fight(rid); toast('Updated. Your repeat run carries on.'); }, 700); }
    }
  } catch (e) { /* ignore */ }
  window.__wl = { get save() { return save; }, persist, render, actions, startBattle, get B() { return B; } };
})();

/* An old save: tell once that levels come from EXP now and that the gold spent on levels is back (hydrate paid it). */
setTimeout(() => { if (save && save.expRefund) { const n = save.expRefund; delete save.expRefund; persist(); hud(); toast(`Levels now come from EXP, not gold. The ${fmt(n)} gold you spent on levels is back.`); } }, 2500);
