/* Wildlight Expedition – hero skills and the magic / weapon effects of a fight.
 * Each hero has two skills (the first at hero level 3, the second at level 10) with a cooldown. In a fight they sit in a grid of buttons under the battle scene
 * (keys 1-8); with "Auto" on they are cast by themselves when they would help, which is what a Repeat run uses.
 * Also here: the drawn effects (slash arcs, lightning, ice shards, leaves, novas...) for weapon hits and spells. Loaded before game.js; everything it needs from
 * the game (B, save, hitEnemy, ...) is only used when a function is called, so the load order does not matter. */
(function () {
  'use strict';

  const SKILLS = {
    whirlwind: { hero: 'bren', name: 'Whirlwind', lvl: 3, cd: 14, mult: 1.2, desc: 'Spin and hit every monster for 120% damage.' },
    ironguard: { hero: 'bren', name: 'Iron Guard', lvl: 10, cd: 24, desc: 'Take 40% less damage for 6 seconds and recover some health.' },
    arrowrain: { hero: 'tavi', name: 'Arrow Rain', lvl: 3, cd: 16, mult: 0.7, desc: 'Six arrows fall on the monsters, 70% damage each.' },
    snipe: { hero: 'tavi', name: 'Piercing Shot', lvl: 10, cd: 22, mult: 3.5, desc: 'One huge arrow at the toughest monster: 350% damage, ignores armor.' },
    bloom: { hero: 'iona', name: 'Radiant Bloom', lvl: 3, cd: 20, mult: 1.0, desc: 'Heals the whole party for a full heal.' },
    storm: { hero: 'iona', name: 'Storm Call', lvl: 10, cd: 60, start: 0, mult: 16, desc: 'Lightning strikes every monster for 1600% damage. Ready at the start of every fight, then it needs 60 seconds to recharge.' },
    hardswing: { hero: 'milo', name: 'Hard Swing', lvl: 3, cd: 12, mult: 2.4, desc: 'Puts his back into it: 240% damage to the toughest monster.' },
    rally: { hero: 'milo', name: 'Rally Cry', lvl: 10, cd: 28, desc: 'The whole party attacks 30% faster for 8 seconds.' },
    backstab: { hero: 'rook', name: 'Backstab', lvl: 3, cd: 10, mult: 1.2, desc: 'Three lightning stabs at the weakest monster: 120% each.' },
    smoke: { hero: 'rook', name: 'Shadow Step', lvl: 10, cd: 0, passive: true, desc: 'Passive, always on: Rook slips away from monster attacks. A dodged attack does no damage (not in duels or co-op raids).' },          // the key stays 'smoke' so trained ranks of the old Smoke Bomb carry over
    fireball: { hero: 'elric', name: 'Fireball', lvl: 3, cd: 14, mult: 2.2, desc: 'A blazing ball: 220% damage to one monster, half of that to the others.' },
    meteor: { hero: 'elric', name: 'Meteor Shower', lvl: 10, cd: 26, mult: 11, desc: 'Five meteors fall on the monsters at once, 1,100% damage each.' },
    lance: { hero: 'maren', name: 'Spear Sweep', lvl: 3, cd: 14, mult: 1.5, desc: 'A long sweep hits every monster for 150% damage and ignores armor.' },
    bulwark: { hero: 'maren', name: 'Bulwark', lvl: 10, cd: 26, desc: 'The whole party takes 40% less damage for 6 seconds.' },
    ironpalm: { hero: 'tobin', name: 'Iron Palm', lvl: 3, cd: 12, mult: 2.6, desc: 'A crushing palm: 260% damage to one monster, and it is stunned for 2 seconds.' },
    innerpeace: { hero: 'tobin', name: 'Inner Peace', lvl: 10, cd: 26, desc: 'Tobin and his friends recover 30% of their health.' },
    deathmark: { hero: 'kaia', name: 'Death Mark', lvl: 3, cd: 16, mult: 1, desc: 'Strikes the toughest monster for 100% damage and marks it for 10 seconds: every hit on it does 35% more.' },
    execute: { hero: 'kaia', name: 'Execute', lvl: 10, cd: 22, mult: 4.5, desc: 'A killing blow at the weakest monster: 450% damage, ignores half its armor (twice as hard under 35% health), and the other monsters freeze in fear for 3 seconds.' },
  };
  /* Skill ranks: every skill (and the hero's passive) can be trained 5 times with gold and lumber. A rank adds 6% power (damage, healing, how long a guard, haste, stun or mark lasts)
     and takes 2% off the cooldown; the 5th rank is a Mastery with an extra effect (MASTERY). The hero level has to be 6 above the skill's own level for each next rank. Stored in save.heroes[id].sk. */
  const SK_MAX = 5, SK_PER = 0.06, SK_CD = 0.02, SK_STEP = 20;
  const SK_COST = [{ gold: 3000, lumber: 200 }, { gold: 8000, lumber: 500 }, { gold: 20000, lumber: 1200 }, { gold: 50000, lumber: 3000 }, { gold: 120000, lumber: 7000 }];
  const MASTERY = {
    whirlwind: 'The spin also stuns every monster for 1.5 seconds.', ironguard: 'The guard lasts 3 seconds longer.', arrowrain: 'Eight arrows instead of six.',
    snipe: 'The arrow also hits the second toughest monster for 40%, ignoring armor.', bloom: 'The bloom also puts a 3 second guard on the party.', storm: 'A second, weaker strike (50%) follows 1.4 seconds later.',
    hardswing: 'The blow also stuns the monster for 1.5 seconds.', rally: 'The cry lasts 4 seconds longer.', backstab: 'A fourth stab.', smoke: 'Rook dodges 5% more often.',
    fireball: 'The blast hits the other monsters for 80% instead of 50%.', meteor: 'Seven meteors instead of five.', lance: 'The sweep also stuns every monster for 1 second.',
    bulwark: 'The barrier lasts 3 seconds longer.', ironpalm: 'The stun lasts 1.5 seconds longer.', innerpeace: 'Heals 10% more and cleans poison.',
    deathmark: 'The mark lasts 5 seconds longer and every hit on it does 50% more.', execute: 'Counts as a finisher under 50% health instead of 35%.' };
  /* One passive per hero (always on once the hero is level 6 and in the party; not in friend duels). value = base + per * rank. */
  const PASSIVE_LVL = 6;
  const pc = v => Math.round(v * 1000) / 10;
  const ROOK_CRIT_LOSS = 0.015;
  const rookDouble = rank => Math.min(0.5, 0.10 + 0.08 * rank);          // Rook's Double Attack: 10% at rank 0 to 50% at rank 5 (5% per level of a 10-level skill, level 2 to 10)
  const PASSIVES = {
    bren: { name: 'Second Wind', base: 0.20, per: 0.04, desc: v => `Once per fight, when Bren falls below 30% health, he recovers ${pc(v)}% of his health.` },
    tavi: { name: 'Steady Aim', base: 0.06, per: 0.01, desc: v => `Tavi's critical chance is ${pc(v)}% higher.` },
    iona: { name: 'Gentle Light', base: 0.002, per: 0.0007, desc: v => `The whole party recovers ${pc(v)}% of its health every second while Iona fights.` },
    milo: { name: 'Hard Worker', base: 0.08, per: 0.03, desc: v => `Won stages pay ${pc(v)}% more gold while Milo is in the party.` },
    rook: { name: 'Cheap Shot and Double Attack', base: 0.20, per: 0.05, desc: v => `Rook hits stunned, chilled or marked monsters for ${pc(v)}% more damage. Every attack with a dagger also has a ${pc(rookDouble(Math.round((v - 0.20) / 0.05)))}% chance to strike twice (both hits show a gold number and never crit; the second comes 0.08 s later). Every rank of this passive lowers Rook's critical chance by ${pc(ROOK_CRIT_LOSS)}%.` },
    elric: { name: 'Arcane Flow', base: 0.04, per: 0.012, desc: v => `Every skill of the party is ready ${pc(v)}% sooner while Elric fights.` },
    maren: { name: 'Commander', base: 0.04, per: 0.01, desc: v => `The whole party deals ${pc(v)}% more damage while Maren fights.` },
    tobin: { name: 'Pressure Point', base: 0.06, per: 0.015, desc: v => `Every attack of Tobin has a ${pc(v)}% chance to stun the monster for 1.5 seconds.` },
    kaia: { name: 'Cold Blood', base: 0.25, per: 0.06, desc: v => `Kaia hits monsters under half health for ${pc(v)}% more damage.` },
  };
  const rankOf = (hero, key) => Math.max(0, Math.min(SK_MAX, Math.floor(Number((((save.heroes[hero] || {}).sk) || {})[key]) || 0)));
  const barOn = () => !!(B && B.spec && (B.spec.repeatable || (B.spec.raid && !B.spec.coop)));          // the skill row and the Auto button: stage fights and solo raids (not duels or co-op raids)
  const duelNow = () => !!(B && B.spec && (B.spec.duel || B.spec.coop));          // duels and co-op raids: no skills and no passives (both phones must play the same fight)
  const passiveOn = hero => !!PASSIVES[hero] && !duelNow() && !!save.heroes[hero] && save.heroes[hero].lvl >= PASSIVE_LVL;
  const pval = hero => PASSIVES[hero].base + PASSIVES[hero].per * rankOf(hero, 'passive');
  const fighting = hero => (B ? !!B.heroes.find(h => h.id === hero && !h.dead) : inParty(hero));          // in the party and (in a fight) still standing
  const reqLevel = (key, hero, r) => SK_STEP * (r + 1);                    // the same for every skill and passive: hero level 20, 40, 60, 80, 100
  const effCd = id => SKILLS[id].cd * (1 - SK_CD * rankOf(SKILLS[id].hero, id));
  /* the short line on a button: what the skill does */
  const TAG = { whirlwind: 'Hits all', ironguard: 'Defend', arrowrain: 'Hits all', snipe: 'Big hit', bloom: 'Heals all', storm: 'Hits all', hardswing: 'Big hit', rally: 'Faster', backstab: 'Weakest foe',
    smoke: 'Evasion', fireball: 'Fire', meteor: 'Hits all', lance: 'Hits all', bulwark: 'Defend all', ironpalm: 'Stun', innerpeace: 'Heals all', deathmark: 'Mark', execute: 'Finisher + stun' };
  const ICON = {
    whirlwind: '<path d="M12 4a8 8 0 0 1 8 8M12 20a8 8 0 0 1-8-8M8 5.2 4.5 5 5.4 8.4M16 18.8l3.5.2-.9-3.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2" fill="currentColor"/>',
    ironguard: '<path d="M12 3l7 3v6c0 4.4-3 7.4-7 9-4-1.6-7-4.6-7-9V6z" fill="currentColor"/><path d="M12 7v10M8 11h8" stroke="#1a2a22" stroke-width="1.8" stroke-linecap="round"/>',
    arrowrain: '<path d="M5 3v9M12 2v10M19 3v9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M2.5 10l2.5 4 2.5-4zM9.5 10l2.5 4 2.5-4zM16.5 10l2.5 4 2.5-4z" fill="currentColor"/><path d="M3 20h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    snipe: '<circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/>',
    bloom: '<circle cx="12" cy="7" r="3.4" fill="currentColor"/><circle cx="17" cy="12" r="3.4" fill="currentColor"/><circle cx="12" cy="17" r="3.4" fill="currentColor"/><circle cx="7" cy="12" r="3.4" fill="currentColor"/><circle cx="12" cy="12" r="2.4" fill="#1a2a22"/>',
    storm: '<path d="M13.5 2 5 13.5h6L10 22l9-12h-6z" fill="currentColor"/>',
    hardswing: '<path d="M4 20 17 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M13 3l8 8-3 1-6-6z" fill="currentColor"/><path d="M3 12h4M5 16h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    rally: '<path d="M4 9v6l9 4V5z" fill="currentColor"/><path d="M16 8c2 1.2 2 6.8 0 8M19 6c3.4 2.4 3.4 9.6 0 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    backstab: '<path d="M4 20l9-9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M13 11l3-8 2 4 4 2z" fill="currentColor"/><path d="M5 5l3 3M3 10l4 1M10 3l1 4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    smoke: '<circle cx="8" cy="14" r="4.6" fill="currentColor"/><circle cx="15" cy="11" r="5.2" fill="currentColor"/><circle cx="12" cy="17" r="4" fill="currentColor"/><circle cx="18" cy="16" r="3.2" fill="currentColor"/>',
    fireball: '<path d="M12 3c1 4 6 5 6 11a6 6 0 0 1-12 0c0-2 1-3.4 2.2-4.6C8.4 11 10 10 10 7c.9.7 1.6 1.6 1.6 3C13 8 13.2 5.6 12 3z" fill="currentColor"/>',
    meteor: '<circle cx="16" cy="16" r="4.6" fill="currentColor"/><path d="M12 12 3 3M14 9 7 2M9 14 2 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    lance: '<path d="M3 21 19 5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M15 3h6v6z" fill="currentColor"/><path d="M5 9c3 .4 6 2.4 8 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    bulwark: '<path d="M12 3 4 6v6c0 4.6 3.4 7.4 8 9 4.6-1.6 8-4.4 8-9V6z" fill="currentColor"/><path d="M12 7.5 8.5 9v3c0 2 1.6 3.4 3.5 4.2 1.9-.8 3.5-2.2 3.5-4.2V9z" fill="#1a2a22"/>',
    ironpalm: '<path d="M7 20v-8l-2-3 1.6-1.2 2.4 2.4V5.5a1.2 1.2 0 0 1 2.4 0V10V4.5a1.2 1.2 0 0 1 2.4 0V10V5.5a1.2 1.2 0 0 1 2.4 0V12l2-1.6 1 1.4L17 15v5z" fill="currentColor"/>',
    deathmark: '<circle cx="12" cy="12" r="6.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M9.6 9.6l4.8 4.8M14.4 9.6l-4.8 4.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    execute: '<path d="M5 19 15 9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M12 4l8 8-5 .5-3.5-3.5z" fill="currentColor"/><path d="M4 5l3 2.5M3 11l3.5.5M9 3l.8 3.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M16 20h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    innerpeace: '<path d="M12 21C5 16 3 12 3 8.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 9 1.5C21 12 19 16 12 21z" fill="currentColor"/><path d="M12 9v7M8.5 12.5h7" stroke="#1a2a22" stroke-width="1.9" stroke-linecap="round"/>',
  };
  const ORDER = Object.keys(SKILLS);
  /* Monsters have more HP because the heroes cast skills. Areas below the level of the first skill (recommended level < 3) are unchanged (tuned by simulation, see CLAUDE.md). */
  const skillHp = rec => (rec >= 10 ? 1.65 : rec >= 3 ? 1.4 : 1);
  let auto = true;
  try { auto = localStorage.getItem('wl-autoskill') !== '0'; } catch (e) { /* ignore */ }

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const heroOf = id => B.heroes.find(h => h.id === SKILLS[id].hero);
  const centerOf = e => ({ x: e.x, y: e.y - unitTop(e.type, 56 * MON[e.type].scale) * 0.5 });
  let fxHitZs = 1;          // set by fxOnHit in a zoomed fight: the effects it makes are drawn that many times bigger (drawMagicFx)
  const fx = o => B.fx.push(Object.assign({ t: 0 }, fxHitZs > 1 ? { zs: fxHitZs } : null, o));
  /* Painted effect pictures (assets/fx, see codex-art-brief-v22-skill-effects.md). PIC: name -> [width in world units, anchor, glow]. Anchors: c = centre, b = bottom centre,
     r = tip at the middle of the right edge, d = tip at the bottom centre. A skill uses its pictures only when all of them are loaded (SKILL_PICS), else its old vector effect. */
  const PIC = {
    'whirlwind-swirl': [150, 'c', 1], 'ironguard-dome': [96, 'b', 1], 'arrowrain-arrow': [26, 'd', 0], 'arrowrain-hit': [56, 'c', 1], 'snipe-arrow': [190, 'r', 1], 'snipe-hit': [84, 'c', 1],
    'bloom-burst': [96, 'c', 1], 'storm-bolt': [46, 'd', 1], 'storm-hit': [60, 'c', 1], 'hardswing-slash': [104, 'c', 0], 'hardswing-hit': [88, 'b', 0], 'rally-wave': [110, 'c', 1],
    'backstab-slash': [84, 'c', 1], 'smoke-puff': [120, 'b', 0], 'fireball-ball': [54, 'c', 1], 'fireball-boom': [112, 'c', 1], 'meteor-rock': [58, 'd', 1], 'meteor-boom': [86, 'c', 1],
    'lance-sweep': [210, 'c', 1], 'bulwark-dome': [94, 'b', 1], 'ironpalm-impact': [100, 'c', 1], 'innerpeace-aura': [92, 'c', 1], 'common-heal': [46, 'c', 1], 'common-crit': [76, 'c', 1],
    'common-ring': [62, 'c', 1], 'common-spark': [34, 'c', 1], 'shadowstep-dodge': [380, 'c', 1] };
  const SKILL_PICS = { whirlwind: ['whirlwind-swirl', 'common-ring'], ironguard: ['ironguard-dome', 'common-ring', 'common-heal'], arrowrain: ['arrowrain-arrow', 'arrowrain-hit'],
    snipe: ['snipe-arrow', 'snipe-hit', 'common-crit'], bloom: ['bloom-burst', 'common-heal'], storm: ['storm-bolt', 'storm-hit'], hardswing: ['hardswing-slash', 'hardswing-hit'], rally: ['rally-wave'],
    backstab: ['backstab-slash', 'common-spark'], smoke: ['smoke-puff'], fireball: ['fireball-ball', 'fireball-boom'], meteor: ['meteor-rock', 'meteor-boom'], lance: ['lance-sweep', 'common-ring'],
    bulwark: ['bulwark-dome', 'common-ring'], ironpalm: ['ironpalm-impact'], innerpeace: ['innerpeace-aura', 'common-heal'], deathmark: ['backstab-slash', 'common-spark'], execute: ['backstab-slash', 'common-crit', 'smoke-puff'] };
  const picsOf = id => (SKILL_PICS[id] || []).map(n => !!(window.fxImage && window.fxImage(n))).every(Boolean);          // (map, not every: ask for all pictures at once)
  const pic = (img, o) => fx(Object.assign({ k: 'pic', img }, o));
  const inFight = hero => (B && B.spec && B.spec.raid ? B.heroes.some(h => h.id === hero) : inParty(hero));          // a raid sends one hero (or two), who need not be in the stage party: their skills work and show anyway
  const unlocked = id => inFight(SKILLS[id].hero) && save.heroes[SKILLS[id].hero].lvl >= SKILLS[id].lvl;
  const slots = () => ORDER.filter(id => inFight(SKILLS[id].hero) && !SKILLS[id].passive);          // a passive skill (Rook's Shadow Step) has no button
  const evadeOf = rank => 0.10 + 0.04 * rank + (rank >= SK_MAX ? 0.05 : 0);          // Shadow Step: 10% at rank 0, +4% per rank, +5% Mastery = 35% at rank 5
  const evadeOn = () => { const h = save.heroes.rook; return !!h && !duelNow() && h.lvl >= SKILLS.smoke.lvl && !!B && !!B.heroes.find(x => x.id === 'rook' && !x.dead); };
  function winCheck() { if (B && !B.over && aliveE().length === 0) endBattle('win'); }
  function jag(x0, y0, x1, y1, n, amp) {
    const pts = [[x0, y0]];
    for (let i = 1; i < n; i++) { const q = i / n; pts.push([x0 + (x1 - x0) * q + rnd(-amp, amp), y0 + (y1 - y0) * q + rnd(-amp, amp)]); }
    pts.push([x1, y1]);
    return pts;
  }

  /* ------------------------------ casting ------------------------------ */
  function cast(id, byAuto) {
    const S0 = SKILLS[id];
    if (!S0 || S0.passive || !B || B.over || B.t < B.intro || !unlocked(id) || (B.skillCd[id] || 0) > 0) return false;
    const rk = rankOf(S0.hero, id), pm = 1 + SK_PER * rk, mast = rk >= SK_MAX;          // rank: +6% power each, 2% shorter cooldown each, Mastery at rank 5
    const S = Object.assign({}, S0, { cd: S0.cd * (1 - SK_CD * rk) }); if (S0.mult) S.mult = S0.mult * pm;
    const h = heroOf(id);
    if (!h || h.dead) return false;
    if (h.silence > 0) { if (!byAuto) floater(h.x, h.y - unitTop(h.id, 70) - 18, 'Silenced!', '#c9b8ff'); return false; }          // a silenced hero cannot cast (Auto waits too)
    const st = heroStats(h.id), foes = targetE();
    if (!foes.length && id !== 'bloom' && id !== 'innerpeace' && id !== 'bulwark' && id !== 'rally') return false;
    B.skillCd[id] = S.cd;
    if (window.ach) ach.count('skills');
    h.swing = 1;
    snd('skill_' + id);
    floater(h.x, h.y - unitTop(h.id, 70) - 18, S.name + '!', '#ffe9a8', true);
    const dmg = (e, mult, i, pierce, crit, wid) => { if (e.dead) return; B.mute = i > 0; B.skillQuiet = ok; B.skillHit = true; hitEnemy(e, st.atk * mult, i, pierce, 0, wid);          // a skill never crits: the crit argument the casts still pass is ignored
    B.skillQuiet = false; B.skillHit = false; B.mute = false; };          // with painted effects the skill draws its own hits: no extra weapon sparks on top
    const ok = picsOf(id);                                                          // all of this skill's painted pictures are loaded
    if (id === 'whirlwind') {
      if (ok) { pic('whirlwind-swirl', { x: h.x, y: h.y - 22, life: 0.8, w: 190, anim: 'spin', spin: 5 }); pic('common-ring', { x: h.x, y: h.y - 6, life: 0.5, w: 170, anim: 'pop' }); }
      else { fx({ k: 'whirl', x: h.x, y: h.y - 30, life: 0.7 }); fx({ k: 'nova', x: h.x, y: h.y - 24, r0: 8, r1: 70, c: '255,226,150', life: 0.45 }); }
      foes.forEach((e, i) => later(0.2 + i * 0.05, () => { if (ok) { const p = centerOf(e); pic('backstab-slash', { x: p.x, y: p.y, life: 0.3, w: 120, rot: -0.6, anim: 'pop' }); pic('common-spark', { x: p.x, y: p.y, life: 0.3, w: 56, anim: 'pop' }); } dmg(e, S.mult, i, 0, st.crit, 'great'); if (mast && !e.dead) e.stun = Math.max(e.stun || 0, 1.5); if (i === foes.length - 1) winCheck(); }));
    } else if (id === 'ironguard') {
      const gd = 6 * pm + (mast ? 3 : 0); h.guard = gd; h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.15 * pm));
      if (ok) { pic('ironguard-dome', { hid: h.id, life: gd, anim: 'hold' }); pic('common-ring', { x: h.x, y: h.y - 4, life: 0.5, w: 110, anim: 'pop' }); pic('common-heal', { x: h.x, y: h.y - 28, life: 0.9, anim: 'rise' }); }
      else { fx({ k: 'dome', hid: h.id, life: gd }); fx({ k: 'nova', x: h.x, y: h.y - 26, r0: 10, r1: 60, c: '255,214,110', life: 0.5 });
        fx({ k: 'burst', x: h.x, y: h.y - 30, kind: 'spark', n: 10, life: 0.6 }); }
    } else if (id === 'arrowrain') {
      const n = 6 + (mast ? 2 : 0), targets = Array.from({ length: n }, () => pick(foes));
      targets.forEach((tg, i) => {
        const at = 0.1 + i * 0.12;
        later(at, () => { const e = tg.dead ? pick(aliveE().length ? aliveE() : [tg]) : tg, p = centerOf(e); if (ok) { pic('arrowrain-arrow', { x: p.x + rnd(-8, 8), y: p.y, life: 0.28, w: 36, anim: 'fall', drop: 190, dx: 26, rot: 0.12 }); pic('arrowrain-arrow', { x: p.x + rnd(-24, 24), y: p.y + rnd(-6, 8), life: 0.3, w: 30, anim: 'fall', drop: 210, dx: 26, rot: 0.12 }); } else fx({ k: 'rain', x: p.x + rnd(-8, 8), y: p.y, life: 0.28 }); });
        later(at + 0.26, () => { const e = tg.dead ? pick(aliveE().length ? aliveE() : [tg]) : tg; if (ok) { const p = centerOf(e); pic('arrowrain-hit', { x: p.x, y: p.y + 6, life: 0.36, w: 78, anim: 'pop' }); } dmg(e, S.mult, i % 3, 0, st.crit, 'bow'); if (i === n - 1) winCheck(); });
      });
    } else if (id === 'snipe') {
      const tg = foes.reduce((a, b) => (b.hp > a.hp ? b : a)), p = centerOf(tg);
      if (ok) pic('snipe-arrow', { x0: h.x + 22, y0: h.y - 32, x1: p.x, y1: p.y, life: 0.4, anim: 'fly' }); else fx({ k: 'beam', x0: h.x + 22, y0: h.y - 32, x1: p.x, y1: p.y, life: 0.4 });
      later(0.3, () => { dmg(tg, S.mult, 0, 1, 1, 'longbow'); if (mast) { const o2 = aliveE().filter(x => x !== tg).reduce((a, b) => (!a || b.hp > a.hp ? b : a), null); if (o2) dmg(o2, S.mult * 0.4, 1, 1, 0, 'longbow'); } if (ok) { pic('snipe-hit', { x: p.x, y: p.y, life: 0.4, anim: 'pop' }); pic('common-crit', { x: p.x, y: p.y, life: 0.3, anim: 'pop' }); } else fx({ k: 'nova', x: p.x, y: p.y, r0: 6, r1: 48, c: '255,240,200', life: 0.35 }); winCheck(); });
    } else if (id === 'bloom') {
      const amt = Math.round(st.heal * S.mult * ((WEAPONS[save.heroes[h.id].weapon] || {}).healMult || 1));
      for (const a of aliveH()) {
        a.hp = Math.min(a.maxHp, a.hp + amt); if (mast) a.guard = Math.max(a.guard || 0, 3);
        floater(a.x, a.y - unitTop(a.id, 70) - 4, '+' + amt, '#8ff0a4');
        if (ok) { pic('bloom-burst', { x: a.x, y: a.y - 24, life: 1.3, w: 150, anim: 'pop' }); pic('common-ring', { x: a.x, y: a.y - 4, life: 0.7, w: 150, anim: 'pop' }); pic('common-heal', { x: a.x - 10, y: a.y - 26, life: 1.0, w: 56, anim: 'rise' }); later(0.2, () => pic('common-heal', { x: a.x + 12, y: a.y - 20, life: 1.0, w: 56, anim: 'rise' })); fx({ k: 'burst', x: a.x, y: a.y - 26, kind: 'leaf', n: 8, life: 0.9 }); }
        else { fx({ k: 'nova', x: a.x, y: a.y - 22, r0: 8, r1: 46, c: '143,240,164', life: 0.55 }); fx({ k: 'burst', x: a.x, y: a.y - 26, kind: 'leaf', n: 9, life: 0.8 }); }
      }
    } else if (id === 'hardswing') {
      const tg = foes.reduce((a, b) => (b.hp > a.hp ? b : a)), p = centerOf(tg);
      if (ok) { pic('hardswing-slash', { x: p.x, y: p.y, life: 0.32, rot: -0.3, anim: 'pop' }); later(0.18, () => pic('hardswing-hit', { x: p.x, y: p.y + 18, life: 0.45, anim: 'pop' })); }
      else { fx({ k: 'slash', x: p.x, y: p.y, a: -0.3, r: 30, w: 6, life: 0.3 }); fx({ k: 'burst', x: p.x, y: p.y + 12, kind: 'dust', n: 9, life: 0.5 }); }
      later(0.2, () => { dmg(tg, S.mult, 0, 0, st.crit, 'woodaxe'); if (mast && !tg.dead) tg.stun = Math.max(tg.stun || 0, 1.5); winCheck(); });
    } else if (id === 'rally') {
      B.haste = 8 * pm + (mast ? 4 : 0);
      for (const a of aliveH()) { if (ok) { for (let r = 0; r < 3; r++) later(r * 0.22, () => pic('rally-wave', { x: a.x + 12, y: a.y - 28, life: 0.7, w: 150, anim: 'pop', al: 1 - r * 0.2 })); pic('common-ring', { x: a.x, y: a.y - 4, life: 0.6, w: 130, anim: 'pop' }); fx({ k: 'burst', x: a.x, y: a.y - 30, kind: 'spark', n: 8, life: 0.7 }); } else { fx({ k: 'nova', x: a.x, y: a.y - 24, r0: 8, r1: 44, c: '255,226,150', life: 0.5 }); fx({ k: 'burst', x: a.x, y: a.y - 30, kind: 'spark', n: 6, life: 0.5 }); } }
    } else if (id === 'backstab') {
      const tg = foes.reduce((a, b) => (b.hp < a.hp ? b : a));
      const nb = 3 + (mast ? 1 : 0);
      for (let i = 0; i < nb; i++) later(0.1 + i * 0.12, () => {
        if (tg.dead) { winCheck(); return; }
        const p = centerOf(tg);
        if (ok) { pic('backstab-slash', { x: p.x, y: p.y + rnd(-6, 6), life: 0.22, rot: rnd(-0.9, 0.9), anim: 'pop' }); pic('common-spark', { x: p.x, y: p.y, life: 0.2, anim: 'pop' }); }
        else { fx({ k: 'thrust', x: p.x, y: p.y + rnd(-6, 6), life: 0.18 }); fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.8, 0.8), r: 15, w: 2.4, life: 0.16 }); }
        dmg(tg, S.mult, i, 0, 1, 'twindaggers'); if (i === nb - 1) winCheck();
      });
    } else if (id === 'deathmark') {
      const tg = foes.reduce((a, b) => (b.hp > a.hp ? b : a)), p = centerOf(tg);                // the toughest monster
      tg.mark = 10 * pm + (mast ? 5 : 0); tg.markMul = mast ? 1.5 : 1.35;
      if (ok) { pic('backstab-slash', { x: p.x, y: p.y, life: 0.4, w: 130, rot: -0.5, anim: 'pop' }); pic('common-spark', { x: p.x, y: p.y, life: 0.45, w: 70, anim: 'pop' }); pic('common-ring', { x: p.x, y: p.y + 14, life: 0.8, w: 90, anim: 'pop' }); }
      else { fx({ k: 'slash', x: p.x, y: p.y, a: -0.5, r: 22, w: 3.5, life: 0.25 }); fx({ k: 'burst', x: p.x, y: p.y, kind: 'spark', n: 8, life: 0.45 }); }
      floater(tg.x, tg.y - unitTop(tg.type, 62 * MON[tg.type].scale) - 14, 'Marked!', '#ff7a6a', true);
      later(0.15, () => { dmg(tg, S.mult, 0, 0, 1, 'dagger'); winCheck(); });
    } else if (id === 'execute') {
      const tg = foes.reduce((a, b) => (b.hp / b.maxHp < a.hp / a.maxHp ? b : a)), low = tg.hp / tg.maxHp < (mast ? 0.5 : 0.35), mult = S.mult * (low ? 2 : 1);          // the weakest monster, twice as hard under 35% health
      for (let i = 0; i < 2; i++) later(0.08 + i * 0.12, () => {
        if (tg.dead) return;
        const p = centerOf(tg);
        if (ok) { pic('backstab-slash', { x: p.x, y: p.y + rnd(-6, 6), life: 0.36, w: 130, rot: i ? 0.8 : -0.8, anim: 'pop' }); pic('common-spark', { x: p.x, y: p.y, life: 0.3, w: 56, anim: 'pop' }); }
        else { fx({ k: 'slash', x: p.x, y: p.y, a: i ? 0.8 : -0.8, r: 24, w: 4, life: 0.22 }); }
      });
      later(0.3, () => {
        if (tg.dead) { winCheck(); return; }
        const p = centerOf(tg);
        if (ok) { pic('common-crit', { x: p.x, y: p.y, life: 0.55, w: 130, anim: 'pop' }); pic('common-ring', { x: p.x, y: p.y + 14, life: 0.6, w: 100, anim: 'pop' }); } else fx({ k: 'burst', x: p.x, y: p.y, kind: 'spark', n: 12, life: 0.5 });
        if (low) floater(tg.x, tg.y - unitTop(tg.type, 62 * MON[tg.type].scale) - 14, 'Execute!', '#ff7a6a', true);
        dmg(tg, mult, 0, 0.5, 1, 'dagger');
        for (const o of aliveE()) if (o !== tg) { o.stun = Math.max(o.stun || 0, 3 * pm); if (ok) pic('smoke-puff', { x: o.x, y: o.y + 2, life: 0.9, w: 56, anim: 'puff' }); else fx({ k: 'burst', x: o.x, y: o.y - 30, kind: 'dust', n: 4, life: 0.5 }); }          // the rest of the pack freezes for a moment
        winCheck();
      });
    } else if (id === 'fireball') {
      const tg = foes.reduce((a, b) => (b.hp > a.hp ? b : a)), p = centerOf(tg);
      if (ok) pic('fireball-ball', { x0: h.x + 22, y0: h.y - 34, x1: p.x, y1: p.y, life: 0.4, anim: 'fly', arc: 16 }); else fx({ k: 'fireball', x0: h.x + 22, y0: h.y - 34, x1: p.x, y1: p.y, life: 0.4 });
      later(0.38, () => {
        if (ok) pic('fireball-boom', { x: p.x, y: p.y, life: 0.6, anim: 'pop' }); else { fx({ k: 'nova', x: p.x, y: p.y, r0: 6, r1: 56, c: '255,150,70', life: 0.45 }); fx({ k: 'burst', x: p.x, y: p.y, kind: 'ember', n: 12, life: 0.6 }); }
        fx({ k: 'flash', life: 0.12, a: 0.25 });
        dmg(tg, S.mult, 0, 0, st.crit, 'grimoire');
        aliveE().filter(o => o !== tg).forEach((o, i) => dmg(o, S.mult * (mast ? 0.8 : 0.5), i + 1, 0, st.crit, 'grimoire'));
        winCheck();
      });
    } else if (id === 'meteor') {
      const n = 5 + (mast ? 2 : 0);
      for (let i = 0; i < n; i++) {
        const tg = pick(foes);
        // the damage lands the moment each meteor is called (no wait for the fall): the rock drops in a blink and the blast follows it
        later(i * 0.18, () => {
          const e = tg.dead ? pick(aliveE().length ? aliveE() : [tg]) : tg, p = centerOf(e);
          if (ok) pic('meteor-rock', { x: p.x + rnd(-6, 6), y: p.y, life: 0.14, anim: 'fall', drop: 80, dx: 30 }); else fx({ k: 'meteor', x: p.x + rnd(-6, 6), y: p.y, life: 0.14 });
          dmg(e, S.mult, i % 3, 0, st.crit, 'grimoire'); if (i === n - 1) winCheck();
          later(0.12, () => { if (ok) pic('meteor-boom', { x: p.x, y: p.y, life: 0.5, anim: 'pop' }); else { fx({ k: 'nova', x: p.x, y: p.y, r0: 5, r1: 38, c: '255,140,60', life: 0.4 }); fx({ k: 'burst', x: p.x, y: p.y, kind: 'ember', n: 8, life: 0.5 }); } });
        });
      }
    } else if (id === 'lance') {
      if (ok) { pic('lance-sweep', { x: (h.x + 395) / 2 + 10, y: h.y - 32, w: Math.max(150, 395 - h.x), life: 0.45, anim: 'pop', s0: 0.7, s1: 1.04 }); pic('common-ring', { x: h.x + 36, y: h.y - 8, life: 0.45, w: 96, anim: 'pop' }); }
      else { fx({ k: 'beam', x0: h.x + 20, y0: h.y - 34, x1: 395, y1: h.y - 34, life: 0.35 }); fx({ k: 'nova', x: h.x + 40, y: h.y - 30, r0: 8, r1: 64, c: '255,236,190', life: 0.4 }); }
      foes.forEach((e, i) => later(0.18 + i * 0.05, () => { dmg(e, S.mult, i, 1, st.crit, 'halberd'); if (mast && !e.dead) e.stun = Math.max(e.stun || 0, 1); if (i === foes.length - 1) winCheck(); }));
    } else if (id === 'bulwark') {
      const gd = 6 * pm + (mast ? 3 : 0); for (const a of aliveH()) { a.guard = gd; if (ok) { pic('bulwark-dome', { hid: a.id, life: gd, anim: 'hold' }); pic('common-ring', { x: a.x, y: a.y - 4, life: 0.5, w: 100, anim: 'pop' }); } else { fx({ k: 'dome', hid: a.id, life: gd }); fx({ k: 'nova', x: a.x, y: a.y - 26, r0: 10, r1: 52, c: '255,214,110', life: 0.5 }); } }
    } else if (id === 'ironpalm') {
      const tg = foes.reduce((a, b) => (b.hp > a.hp ? b : a)), p = centerOf(tg);
      if (ok) pic('ironpalm-impact', { x: p.x, y: p.y, life: 0.5, anim: 'pop' }); else { fx({ k: 'nova', x: p.x, y: p.y, r0: 4, r1: 34, c: '255,226,150', life: 0.3 }); fx({ k: 'burst', x: p.x, y: p.y, kind: 'dust', n: 9, life: 0.5 }); }
      later(0.18, () => { dmg(tg, S.mult, 0, 0, st.crit, 'gauntlets'); if (!tg.dead) tg.stun = 2 * pm + (mast ? 1.5 : 0); winCheck(); });
    } else if (id === 'innerpeace') {
      for (const a of aliveH()) {
        const amt = Math.round(a.maxHp * (0.3 * pm + (mast ? 0.1 : 0))); a.hp = Math.min(a.maxHp, a.hp + amt); if (mast) a.poison = null;
        floater(a.x, a.y - unitTop(a.id, 70) - 4, '+' + amt, '#8ff0a4');
        if (ok) { pic('innerpeace-aura', { x: a.x, y: a.y - 14, life: 1.0, w: 78, anim: 'pop' }); pic('common-heal', { x: a.x, y: a.y - 26, life: 0.9, anim: 'rise' }); }
        else { fx({ k: 'nova', x: a.x, y: a.y - 22, r0: 8, r1: 46, c: '255,226,150', life: 0.6 }); fx({ k: 'burst', x: a.x, y: a.y - 26, kind: 'spark', n: 7, life: 0.7, c: '#fff0b8' }); }
      }
    } else if (id === 'storm') {
      foes.forEach((e, i) => {
        const p = centerOf(e);
        later(i * 0.1, () => { if (ok) { pic('storm-bolt', { x: p.x + rnd(-8, 8), y: p.y, life: 0.4, w: 92, anim: 'flash', flip: Math.random() < 0.5 }); pic('storm-bolt', { x: p.x + rnd(14, 26) * (i % 2 ? 1 : -1), y: p.y + 4, life: 0.34, w: 62, anim: 'flash', flip: Math.random() < 0.5 }); pic('storm-hit', { x: p.x, y: p.y + 6, life: 0.45, w: 110, anim: 'pop' }); if (i === 0) fx({ k: 'flash', life: 0.12, a: 0.22 }); } else fx({ k: 'strike', x: p.x, y: p.y, pts: jag(p.x + rnd(-14, 14), -10, p.x, p.y, 8, 11), life: 0.34 }); });
        later(i * 0.1 + 0.08, () => { dmg(e, S.mult, i, 0, st.crit, 'stormstaff'); if (i === foes.length - 1) winCheck(); });
        if (mast) later(1.4 + i * 0.1, () => { if (e.dead) return; const q = centerOf(e); if (ok) pic('storm-hit', { x: q.x, y: q.y + 6, life: 0.36, anim: 'pop' }); dmg(e, S.mult * 0.5, i, 0, st.crit, 'stormstaff'); if (i === foes.length - 1) winCheck(); });
      });
    }
    return true;
  }
  const bigWind = e => e.state === 'wind' && (e.kind === 'charge' || e.kind === 'breath');          // a telegraphed boss attack on the whole party
  /* the auto-cast rules: use a skill when it would help */
  function wants(id) {
    const foes = targetE(), boss = foes.some(e => MON[e.type].boss), hurt = aliveH().some(a => a.hp < a.maxHp * 0.7);
    if (id === 'whirlwind') return foes.length >= 2 || boss;
    if (id === 'ironguard') { const b = B.heroes.find(h => h.id === 'bren'); return !!b && !b.dead && (b.hp < b.maxHp * 0.8 || foes.some(e => bigWind(e))); }
    if (id === 'arrowrain' || id === 'snipe') return foes.length >= 1;
    if (id === 'bloom') return hurt;
    if (id === 'storm') return foes.length >= 2 || boss;
    if (id === 'hardswing' || id === 'ironpalm' || id === 'backstab') return foes.length >= 1;
    if (id === 'deathmark') return foes.length >= 2 || boss;
    if (id === 'execute') return boss || foes.some(e => e.hp / e.maxHp < 0.5);
    if (id === 'rally') return foes.length >= 2 || boss;
    if (id === 'fireball') return foes.length >= 2 || boss;
    if (id === 'meteor') return foes.length >= 3 || boss;
    if (id === 'lance') return foes.length >= 2 || boss;
    if (id === 'bulwark') return foes.some(e => bigWind(e)) || (foes.length >= 3 && hurt);
    if (id === 'innerpeace') return aliveH().some(a => a.hp < a.maxHp * 0.6);
    return false;
  }

  /* Passive hooks (game.js calls these only when they exist). */
  window.passiveStat = id => {                                                  // stat changes: Tavi's crit, Maren's damage for everybody
    let atk = 1, crit = 0;
    if (passiveOn('maren') && fighting('maren')) atk += pval('maren');
    if (id === 'tavi' && passiveOn('tavi')) crit += pval('tavi');
    if (id === 'rook' && passiveOn('rook')) crit -= ROOK_CRIT_LOSS * rankOf('rook', 'passive');          // the faster Rook strikes twice, the less he crits: -1.5 points of crit chance per rank of his passive
    return { atk, crit };
  };
  window.passiveAtk = (h, t) => {                                               // a multiplier on one attack: Rook (stunned, chilled or marked foe), Kaia (a foe under half health)
    if (h.id === 'rook' && passiveOn('rook') && (t.stun > 0 || t.chill > 0 || t.mark > 0)) return 1 + pval('rook');
    if (h.id === 'kaia' && passiveOn('kaia') && t.hp < t.maxHp * 0.5) return 1 + pval('kaia');
    return 1;
  };
  window.passiveDouble = (h, wid) => {                                          // Rook's Double Attack: does this dagger attack strike twice? (not in duels or co-op raids, like every passive)
    if (h.id !== 'rook' || !passiveOn('rook')) return false;
    const W = WEAPONS[wid || save.heroes.rook.weapon]; if (!W || W.fam !== 'dagger') return false;
    return sr() < rookDouble(rankOf('rook', 'passive'));
  };
  window.passiveFire = (h, t, lag) => {                                         // Tobin's Pressure Point
    if (h.id !== 'tobin' || !passiveOn('tobin') || sr() >= pval('tobin')) return;
    later(lag, () => { if (t.dead) return; t.stun = Math.max(t.stun || 0, 1.5); floater(t.x, t.y - unitTop(t.type, 62 * MON[t.type].scale) - 14, 'Stunned!', '#ffe9a8', true); fx({ k: 'burst', x: t.x, y: t.y - 28, kind: 'spark', n: 6, life: 0.4 }); });
  };
  window.passiveHurt = h => {                                                   // Bren's Second Wind: once a fight
    if (h.id !== 'bren' || h.wind || h.dead || !passiveOn('bren') || h.hp >= h.maxHp * 0.3) return;
    h.wind = true; const amt = Math.round(h.maxHp * pval('bren')); h.hp = Math.min(h.maxHp, h.hp + amt);
    floater(h.x, h.y - unitTop(h.id, 70) - 18, 'Second Wind!', '#ffe9a8', true); floater(h.x, h.y - unitTop(h.id, 70) - 4, '+' + amt, '#8ff0a4');
    fx({ k: 'nova', x: h.x, y: h.y - 26, r0: 10, r1: 56, c: '255,226,150', life: 0.5 }); snd('skill_ironguard');
  };
  window.passiveEvade = h => {                                                  // Rook's Shadow Step: a monster's attack on Rook may miss him (called from hurt())
    if (h.id !== 'rook' || !evadeOn() || sr() >= evadeOf(rankOf('rook', 'smoke'))) return false;
    const hs = B.zm ? B.zm.hs : 1;
    floater(h.x, h.y - unitTop(h.id, 70) * hs - 4 * (B.zm ? B.zm.z : 1), 'Dodge!', '#bfe9ff', true);
    if (window.fxImage && window.fxImage('shadowstep-dodge')) fx({ k: 'pic', img: 'shadowstep-dodge', x: h.x, y: h.y - unitTop(h.id, 70) * 0.5 * hs, life: 0.55, anim: 'dodge', zs: hs > 1 ? hs : undefined });          // the painted afterimages (the plain dust puff until it has loaded)
    else fx({ k: 'burst', x: h.x, y: h.y - 22, kind: 'dust', n: 6, life: 0.4 });
    return true;
  };
  window.passiveGold = () => (passiveOn('milo') && inParty('milo') ? 1 + pval('milo') : 1);       // Milo's Hard Worker
  window.skillRank = (hero, key) => rankOf(hero, key);
  /* Train one rank of a skill (key = the skill id, or 'passive'): { ok } or { why }. */
  window.skillTrain = (hero, key) => {
    const S = key === 'passive' ? PASSIVES[hero] : SKILLS[key];
    if (!S || !save.heroes[hero] || (key !== 'passive' && S.hero !== hero)) return { why: 'unknown' };
    const r = rankOf(hero, key);
    if (r >= SK_MAX) return { why: 'max' };
    if (save.heroes[hero].lvl < reqLevel(key, hero, r)) return { why: 'level', need: reqLevel(key, hero, r) };
    if (!canAfford(SK_COST[r])) return { why: 'gold' };
    pay(SK_COST[r]); save.heroes[hero].sk = Object.assign({}, save.heroes[hero].sk || {}, { [key]: r + 1 });
    return { ok: true };
  };
  /* Max: train that skill (or passive) as far as the gold, the lumber and the hero level allow. skillMaxCount tries it on a copy and puts everything back. */
  window.skillTrainMax = (hero, key) => { let n = 0; while (n < SK_MAX && skillTrain(hero, key).ok) n++; return n; };
  window.skillMaxCount = (hero, key) => {
    const snap = JSON.stringify([save.gold, save.lumber, save.heroes[hero].sk || {}]); let n = 0;
    try { n = skillTrainMax(hero, key); } finally { const [g, l, sk] = JSON.parse(snap); save.gold = g; save.lumber = l; save.heroes[hero].sk = sk; }
    return n;
  };
  window.SKILLS = SKILLS; window.skillHp = skillHp; window.PASSIVES = PASSIVES; window.SK_MAX = SK_MAX;
  window.skillSlots = slots;
  window.castSkill = id => cast(id, false);
  window.castSkillSlot = n => { const id = slots()[n]; return id ? cast(id, false) : false; };
  window.autoSkillOn = () => auto;
  window.setAutoSkill = on => { auto = !!on; try { localStorage.setItem('wl-autoskill', auto ? '1' : '0'); } catch (e) { /* ignore */ } paintAuto(); };
  window.initSkills = function () {
    B.skillCd = {}; B.skillGap = 0;
    for (const id of ORDER) B.skillCd[id] = SKILLS[id].cd * (SKILLS[id].start != null ? SKILLS[id].start : 0.3);            // not at the very first second (SKILLS[id].start: the share of the cooldown still to wait at the start; Storm Call has none)
    if (window.fxImage) { window.fxImage('common-crit'); window.fxImage('common-ring'); window.fxImage('hardswing-hit'); }            // the critical hit starburst
    if (window.fxImage && !(B.spec && (B.spec.duel || B.spec.coop)) && inFight('rook')) window.fxImage('shadowstep-dodge');          // Rook's dodge picture
    if (!(B.spec && (B.spec.duel || B.spec.coop))) for (const id of slots()) picsOf(id);       // start loading the painted effects of this party's skills (picsOf asks for each picture once)
    buildBar(); paintAuto();
  };
  window.skillsStep = function (dt) {
    if (B && B.spec && (B.spec.duel || B.spec.coop)) return;                        // friend duels and co-op raids: no skills in version 1 (both sides fight with basic attacks)
    const cdDt = dt * (passiveOn('elric') && fighting('elric') ? 1 + pval('elric') : 1) * (1 + (typeof skillHaste === 'function' ? skillHaste() : 0));          // (Book of Thoth: skills recharge faster)          // Elric's Arcane Flow
    for (const id in B.skillCd) if (B.skillCd[id] > 0) B.skillCd[id] = Math.max(0, B.skillCd[id] - cdDt);
    if (passiveOn('iona') && fighting('iona')) {                                                       // Iona's Gentle Light: a slow regeneration for the whole party
      B.regenT = (B.regenT || 0) + dt;
      for (const a of aliveH()) { const g = a.maxHp * pval('iona') * dt; a.hp = Math.min(a.maxHp, a.hp + g); a.rg = (a.rg || 0) + (a.hp < a.maxHp ? g : 0); }
      if (B.regenT >= 3) { B.regenT -= 3; for (const a of aliveH()) { if (a.rg >= 1) floater(a.x, a.y - unitTop(a.id, 70) - 2, '+' + Math.round(a.rg), '#9be8a8'); a.rg = 0; } }
    }
    for (const h of B.heroes) if (h.guard > 0) h.guard = Math.max(0, h.guard - dt);
    if (B.haste > 0) B.haste = Math.max(0, B.haste - dt);
    for (const e of B.enemies) if (e.stun > 0) e.stun = Math.max(0, e.stun - dt);
    for (const e of B.enemies) if (e.chill > 0) e.chill = Math.max(0, e.chill - dt);
    for (const e of B.enemies) if (e.mark > 0) e.mark = Math.max(0, e.mark - dt);
    B.skillGap = Math.max(0, (B.skillGap || 0) - dt);
    if (auto && B.skillGap <= 0 && B.t >= B.intro) for (const id of slots()) if (unlocked(id) && wants(id) && cast(id, true)) { B.skillGap = 0.6; break; }
  };

  /* ------------------------------ the button row ------------------------------ */
  const au = p => (typeof window.assetUrl === 'function' ? window.assetUrl(p) : 'assets/' + p);
  /* the painted icon (assets/skills/<id>.webp); the drawn SVG shows when the picture is missing */
  const iconHtml = (id, px) => `<span class="sk-ico"><img src="${au('skills/' + id + '.webp')}" alt="" onerror="this.remove()"><svg viewBox="0 0 24 24" width="${px}" height="${px}" aria-hidden="true">${ICON[id]}</svg></span>`;
  const skillBtn = (id, i) => `<button class="skill" data-act="skill" data-arg="${id}" data-id="${id}" title="${SKILLS[id].name}: ${SKILLS[id].desc}" aria-label="${HERO[SKILLS[id].hero].name}: ${SKILLS[id].name}">
      ${iconHtml(id, 26)}<b class="sk-name${SKILLS[id].name.length > 12 ? ' long' : ''}">${SKILLS[id].name}</b><span class="sk-st"></span><i class="cd"></i><small>${i + 1}</small></button>`;
  /* A hero's card: round portrait in the hero's colour, the name, a health bar, then that hero's two skill buttons, so it is clear who a skill belongs to. */
  function buildBar() {
    const bar = document.getElementById('skills');
    if (!bar) return;
    const col = typeof HERO_ACCENT !== 'undefined' ? HERO_ACCENT : {}, ids = slots(), heroes = [...new Set(ids.map(id => SKILLS[id].hero))];
    bar.innerHTML = heroes.map(hid => `<div class="sgroup" data-hero="${hid}" style="--hc:${col[hid]}">
      <div class="sghead"><span class="sgport"><canvas data-hero="${hid}" data-scale="0.4" width="38" height="42"></canvas><img src="${au('ui/hero-' + hid + '.webp')}" alt="" onload="this.parentNode.classList.add('img')" onerror="this.remove()"></span>
        <span class="sgname"><span class="sgtop"><b>${firstName(hid)}</b><small class="sglv"></small></span><i class="sghp"><u></u></i><i class="sgxp" title="EXP to the next level"><u></u></i></span><em class="sgst"></em></div>
      <div class="sgbtns">${ids.filter(id => SKILLS[id].hero === hid).map(id => skillBtn(id, ids.indexOf(id))).join('')}</div></div>`).join('');
    bar.hidden = !bar.children.length || !barOn();
    if (typeof paintPortraits === 'function') paintPortraits();                   // the drawn portraits (until the painted ones have loaded)
  }
  window.clearSkillBar = () => { const bar = document.getElementById('skills'); if (bar) { bar.innerHTML = ''; bar.hidden = true; } };
  window.skillsUi = function () {
    const bar = document.getElementById('skills');
    if (!bar || bar.hidden || !B) return;
    for (const g of bar.children) {                                        // a card per hero: health bar, fallen state
      const h0 = B.heroes.find(x => x.id === g.dataset.hero), hp = h0 ? Math.max(0, h0.hp / h0.maxHp) : 0, dead0 = !h0 || h0.dead;
      g.classList.toggle('dead', dead0);
      const bar2 = g.querySelector('.sghp u'); if (bar2) { bar2.style.width = (hp * 100).toFixed(0) + '%'; bar2.style.background = hp > 0.5 ? '#6cc37c' : hp > 0.25 ? '#f2b84b' : '#e5604f'; }
      const hs = save.heroes[g.dataset.hero];                               // level and EXP gauge (EXP is paid when a fight is won)
      if (hs) {
        const lvEl = g.querySelector('.sglv'), xpEl = g.querySelector('.sgxp u'), need = expNeed(hs.lvl), xp = Math.max(0, Math.min(1, (hs.xp || 0) / need)), txt = 'Lv ' + hs.lvl;
        if (lvEl && lvEl.textContent !== txt) lvEl.textContent = txt;
        if (xpEl) { const wd = (xp * 100).toFixed(0) + '%'; if (xpEl.style.width !== wd) xpEl.style.width = wd; }
        g.title = 'Level ' + hs.lvl + ': ' + fmt(hs.xp || 0) + ' / ' + fmt(need) + ' EXP';
      }
      const gs = g.querySelector('.sgst'); if (gs && g.lastDead !== dead0) { g.lastDead = dead0; gs.textContent = dead0 ? 'Fallen' : ''; }
    }
    for (const b of bar.querySelectorAll('.skill')) {
      const id = b.dataset.id, S = SKILLS[id], cd = B.skillCd[id] || 0, h = heroOf(id), ok = unlocked(id), dead = !h || h.dead;
      b.classList.toggle('locked', !ok); b.classList.toggle('dead', ok && dead);
      b.classList.toggle('ready', ok && !dead && cd <= 0 && !B.over && !(h && h.silence > 0));
      b.style.setProperty('--cd', ok ? Math.min(1, cd / effCd(id)).toFixed(3) : '1');
      const cool = ok && !dead && cd > 0;
      b.classList.toggle('cooling', cool);
      const hush = ok && !dead && h.silence > 0;
      b.classList.toggle('silenced', hush);
      const st = !ok ? 'Unlocks Lv ' + S.lvl : dead ? 'Fallen' : hush ? 'Silenced' : cool ? Math.ceil(cd) + 's' : TAG[id];
      if (b.lastSt !== st) { b.lastSt = st; b.querySelector('.sk-st').textContent = st; }
    }
  };
  function paintAuto() {
    const b = document.getElementById('auto-skill');
    if (!b) return;
    b.hidden = !barOn();
    b.classList.toggle('on', auto);
    b.setAttribute('aria-pressed', String(auto));
    b.textContent = auto ? 'Auto on' : 'Auto';
    b.title = auto ? 'Skills are cast automatically: tap to cast them yourself' : 'Skills wait for you: tap to cast them automatically';
  }

  /* the skill list on a hero card (folded) */
  /* the training line under a skill or passive: rank pips, what the next rank needs, the train button */
  const rankHtml = (hero, key, on) => {
    const r = rankOf(hero, key), pips = Array.from({ length: SK_MAX }, (_, i) => `<i class="${i < r ? 'on' : ''}"></i>`).join('');
    if (!on) return '';
    if (r >= SK_MAX) return `<div class="skrank"><span class="pips" aria-label="Rank ${r} of ${SK_MAX}">${pips}</span><em>Mastered</em></div>`;
    const need = reqLevel(key, hero, r), lvOk = save.heroes[hero].lvl >= need, c = SK_COST[r];
    const mx = lvOk ? skillMaxCount(hero, key) : 0;
    return `<div class="skrank"><span class="pips" aria-label="Rank ${r} of ${SK_MAX}">${pips}</span><span class="skbtns">${mx >= 2 ? `<button class="btn good small" data-act="skillmax" data-arg="${hero}:${key}" title="Train as many ranks as your gold, lumber and hero level allow">Max +${mx}</button>` : ''}
      <button class="btn alt small" data-act="skillup" data-arg="${hero}:${key}" ${lvOk && canAfford(c) ? '' : 'disabled'}>${lvOk ? `Rank ${r + 1} <span class="cost">${costHtml(c)}</span>` : `Needs hero Lv ${need}`}</button></span></div>`;
  };
  window.skillsCardHtml = function (hero) {
    const ids = ORDER.filter(id => SKILLS[id].hero === hero), lv = save.heroes[hero].lvl, key = 'skills-' + hero, P = PASSIVES[hero], pOn = lv >= PASSIVE_LVL;
    return `<details class="drops" data-key="${key}" ${uiOpen.has(key) ? 'open' : ''}><summary><span>Skills</span><em>${ids.filter(id => lv >= SKILLS[id].lvl).length} of ${ids.length} + passive</em></summary>
      <div class="skilllist">${ids.map(id => { const S = SKILLS[id], on = lv >= S.lvl, r = rankOf(hero, id);
        return `<div class="skillrow ${on ? '' : 'off'}">${iconHtml(id, 22)}<div><b>${S.name}</b>${S.passive ? ' <span class="tag">Passive</span>' : ''}${on ? '' : `<span class="tag lock">Level ${S.lvl}</span>`}<p>${S.passive ? `${S.desc} Dodge chance: ${pc(evadeOf(r))}%${r ? ` (rank ${r})` : ''}.` : `${S.desc} Ready again after ${Math.round(S.cd * (1 - SK_CD * r) * 10) / 10} seconds${r ? ` (rank ${r}: +${Math.round(SK_PER * r * 100)}% power)` : ''}.`}</p>
          <p class="mast ${r >= SK_MAX ? 'got' : ''}">Mastery (rank ${SK_MAX}): ${MASTERY[id]}</p>${rankHtml(hero, id, on)}</div></div>`; }).join('')}
        <div class="skillrow passive ${pOn ? '' : 'off'}"><span class="pass-ico" aria-hidden="true">✦</span><div><b>${P.name}</b> <span class="tag">Passive</span>${pOn ? '' : `<span class="tag lock">Level ${PASSIVE_LVL}</span>`}
          <p>${P.desc(pOn ? pval(hero) : P.base)}</p>${rankHtml(hero, 'passive', pOn)}</div></div></div>
      <p class="fine">In a fight your skills sit under the scene (keys 1 to 8): each button shows the skill name, what it does and when it is ready. "Auto" casts them for you. Every rank costs gold and lumber and adds 6% power and a 2% shorter wait; the fifth rank is a Mastery. A passive is always on while the hero is in the party.</p></details>`;
  };

  /* ------------------------------ effects of weapon hits ------------------------------ */
  const likeW = wid => (typeof WEAPONS !== 'undefined' && WEAPONS[wid] && WEAPONS[wid].like) || wid;          // a newer weapon shows the effects of the older one it is modelled on
  window.projKind = wid => ({ stormstaff: 'zap', frostwand: 'shard', heartwood: 'leaf', tome: 'fire', grimoire: 'fire' }[likeW(wid)] || 'bolt');
  window.projDur = wid => ({ stormstaff: 0.1, frostwand: 0.28, heartwood: 0.3, tome: 0.26, grimoire: 0.4 }[likeW(wid)] || 0.25);
  /* The legendary weapons (Raid shop) each leave their own mark on a hit (LEG_FX, keyed by weapon id; only where legendOn() says the effects are on) and the ranged ones shoot a glowing projectile (legendGlow, the "r,g,b" of the glow). */
  const gold = '#ffd86b', lsp = (p, c, n = 8, life = 0.4) => fx({ k: 'burst', x: p.x, y: p.y, kind: 'spark', n, life, c }), lothers = e => aliveE().filter(o => o !== e);
  const lshake = (amp, dur) => { B.shakeUntil = Math.max(B.shakeUntil || 0, B.t + dur); B.shakeAmp = Math.max(B.shakeUntil > B.t + dur + 0.01 ? B.shakeAmp : 0, amp); };
  const lzap = (p, q) => fx({ k: 'zap', pts: jag(p.x, p.y, q.x, q.y, 6, 6 * fxHitZs), life: 0.22 });
  const LEG_FX = {
    gandiva: p => { fx({ k: 'nova', x: p.x, y: p.y, r0: 4, r1: 30, c: '255,216,107', life: 0.3 }); lsp(p, gold, 8); },
    asclepius: p => { fx({ k: 'burst', x: p.x, y: p.y, kind: 'leaf', n: 7, life: 0.6 }); lsp(p, '#8ff0a4', 5); },
    mjolnir: (p, e) => { lshake(4.6, 0.2); fx({ k: 'flash', life: 0.08, a: 0.16 }); fx({ k: 'nova', x: p.x, y: p.y + 8, r0: 6, r1: 46, c: '170,210,255', life: 0.3 }); lothers(e).slice(0, 3).forEach(o => lzap(p, centerOf(o))); lsp(p, '#bfe6ff', 10); },
    kris: p => { fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.8, 0.8), r: 22, w: 3, life: 0.2, c1: '#f0d8ff', c2: 'rgba(150,60,200,.85)' }); lsp(p, '#c58cff', 6); },
    gungnir: p => { fx({ k: 'thrust', x: p.x, y: p.y, life: 0.24 }); lsp(p, gold, 7); },
    vajra: p => { for (let i = 0; i < 2; i++) lzap(p, { x: p.x + rnd(-30, 30), y: p.y + rnd(-26, 16) }); fx({ k: 'flash', life: 0.07, a: 0.12 }); lsp(p, '#bfe6ff', 8); },
    kalifangs: p => { fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-1, 1), r: 18, w: 3, life: 0.18, c1: '#f1dcff', c2: 'rgba(170,70,220,.85)' }); },
    tigerclaw: p => { fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-1, 1), r: 18, w: 3, life: 0.18, c1: '#fff0d0', c2: 'rgba(255,140,40,.9)' }); fx({ k: 'slash', x: p.x + 4, y: p.y + 3, a: rnd(-1, 1), r: 16, w: 2.4, life: 0.18, c1: '#fff0d0', c2: 'rgba(255,140,40,.9)' }); },
    excalibur: p => { fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.5, 0.5), r: 30, w: 5, life: 0.26, c1: '#ffffff', c2: 'rgba(255,232,140,.9)' }); lsp(p, '#fff3b0', 9, 0.45); fx({ k: 'flash', life: 0.07, a: 0.1 }); },
    failnaught: p => { lsp(p, '#b8ffc8', 6); },
    caduceus: p => { fx({ k: 'burst', x: p.x, y: p.y, kind: 'leaf', n: 5, life: 0.6 }); lsp(p, '#fff3b0', 6, 0.5); },
    goldensickle: p => { lsp(p, '#ffd24a', 8, 0.5); fx({ k: 'burst', x: p.x, y: p.y - 6, kind: 'ember', n: 4, life: 0.5 }); },
    misericorde: p => { fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.4, 0.4), r: 17, w: 2, life: 0.16, c1: '#ffffff', c2: 'rgba(170,220,255,.85)' }); },
    thoth: p => { lsp(p, gold, 5, 0.45); fx({ k: 'nova', x: p.x, y: p.y, r0: 3, r1: 18, c: '255,216,107', life: 0.22 }); },
    gaebolg: p => { fx({ k: 'thrust', x: p.x, y: p.y, life: 0.24 }); lsp(p, '#ff5a6a', 8); fx({ k: 'nova', x: p.x, y: p.y, r0: 3, r1: 22, c: '255,80,100', life: 0.24 }); },
    cestus: p => { lshake(5, 0.22); fx({ k: 'burst', x: p.x, y: p.y + 14, kind: 'dust', n: 10, life: 0.55 }); fx({ k: 'nova', x: p.x, y: p.y + 10, r0: 6, r1: 40, c: '255,226,170', life: 0.3 }); fx({ k: 'flash', life: 0.07, a: 0.12 }); },
  };
  const LEG_GLOW = { gandiva: '255,216,107', asclepius: '143,240,164', failnaught: '160,255,190', caduceus: '255,243,176', thoth: '255,216,107' };
  window.legendGlow = wid => LEG_GLOW[wid] || null;
  window.fxOnHit = function (e, wid, crit) {
    if (!B || B.skillQuiet) return;
    fxHitZs = B.zm ? B.zm.z * 1.5 : 1;
    try { fxOnHit0(e, wid, crit); } finally { fxHitZs = 1; }
  };
  const fxOnHit0 = function (e, wid, crit) {
    const p = centerOf(e), W = WEAPONS[wid] || WEAPONS.sword, own = wid;
    wid = likeW(wid);
    if (W.fam === 'sword') {
      if (wid === 'rapier') fx({ k: 'thrust', x: p.x, y: p.y, life: 0.18 });
      else if (wid === 'buckler') fx({ k: 'nova', x: p.x, y: p.y, r0: 4, r1: 22, c: '255,230,170', life: 0.22 });
      else fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.5, 0.5), r: wid === 'great' ? 26 : wid === 'saber' ? 15 : 19, w: wid === 'great' ? 5 : wid === 'saber' ? 2 : 3.2, life: wid === 'saber' ? 0.16 : 0.24 });
      if (own === 'muramasa') { fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.6, -0.2), r: 30, w: 5, life: 0.26, c1: '#ffe9e9', c2: 'rgba(220,40,60,.85)' }); fx({ k: 'burst', x: p.x, y: p.y, kind: 'spark', n: 5, life: 0.35, c: '#ff7a86' }); }          // the black katana: a long crimson cut
      if (wid === 'great') {                                          // the greatsword lands hard: a painted ground shock, a ring, more dust and a real shake of the scene
        fx({ k: 'burst', x: p.x, y: p.y + 14, kind: 'dust', n: 11, life: 0.55 });
        B.shakeUntil = B.t + 0.2; B.shakeAmp = 4.6;
        if (window.fxImage && window.fxImage('hardswing-hit') && window.fxImage('common-ring')) { fx({ k: 'pic', img: 'hardswing-hit', x: p.x, y: p.y + 18, life: 0.4, anim: 'pop', s0: 0.5, s1: 1.1 }); fx({ k: 'pic', img: 'common-ring', x: p.x, y: p.y + 12, life: 0.34, w: 100, anim: 'pop' }); }
        else fx({ k: 'nova', x: p.x, y: p.y + 10, r0: 6, r1: 42, c: '255,226,170', life: 0.3 });
        fx({ k: 'flash', life: 0.08, a: 0.14 });
      }
    } else if (W.fam === 'tool') {
      if (wid === 'pitchfork') fx({ k: 'thrust', x: p.x, y: p.y, life: 0.18 });
      else fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.3, 0.3), r: wid === 'woodaxe' ? 24 : 18, w: wid === 'woodaxe' ? 5 : 4, life: 0.24 });
      fx({ k: 'burst', x: p.x, y: p.y + 10, kind: 'dust', n: wid === 'woodaxe' ? 7 : 4, life: 0.4 });
    } else if (W.fam === 'dagger') {
      fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-1, 1), r: 13, w: 2, life: 0.14 });
    } else if (W.fam === 'spear') {
      fx({ k: 'thrust', x: p.x, y: p.y, life: 0.2 });
      if (wid === 'halberd') fx({ k: 'slash', x: p.x, y: p.y, a: rnd(-0.4, 0.4), r: 26, w: 4.5, life: 0.26 });
    } else if (W.fam === 'fist') {
      fx({ k: 'nova', x: p.x, y: p.y, r0: 3, r1: wid === 'gauntlets' ? 28 : 18, c: '255,226,170', life: 0.22 }); fx({ k: 'burst', x: p.x, y: p.y, kind: wid === 'gauntlets' ? 'spark' : 'dust', n: 5, life: 0.3 });
    } else if (W.fam === 'tome') {
      fx({ k: 'burst', x: p.x, y: p.y, kind: 'ember', n: wid === 'grimoire' ? 10 : 6, life: 0.4 }); fx({ k: 'nova', x: p.x, y: p.y, r0: 4, r1: wid === 'grimoire' ? 40 : 24, c: '255,150,70', life: 0.3 });
    } else if (W.fam === 'bow') {
      fx({ k: 'burst', x: p.x, y: p.y, kind: wid === 'crossbow' ? 'spark' : 'dust', n: 5, life: 0.3 });
    } else if (wid === 'stormstaff') {
      fx({ k: 'burst', x: p.x, y: p.y, kind: 'spark', n: 7, life: 0.35, c: '#bfe6ff' });
      if (W.splash) aliveE().filter(o => o !== e).slice(0, 2).forEach(o => { const q = centerOf(o); fx({ k: 'zap', pts: jag(p.x, p.y, q.x, q.y, 6, 6), life: 0.2 }); });
    } else if (wid === 'frostwand') {
      fx({ k: 'burst', x: p.x, y: p.y, kind: 'ice', n: 9, life: 0.5 }); fx({ k: 'nova', x: p.x, y: p.y, r0: 5, r1: 30, c: '170,225,255', life: 0.3 });
    } else if (wid === 'heartwood') {
      fx({ k: 'burst', x: p.x, y: p.y, kind: 'leaf', n: 8, life: 0.6 });
    } else {
      fx({ k: 'burst', x: p.x, y: p.y, kind: 'spark', n: 7, life: 0.4, c: '#e6d8ff' });
    }
    if (LEG_FX[own] && (typeof legendOn !== 'function' || legendOn())) LEG_FX[own](p, e, crit);          // a legendary weapon's own mark
    if (crit) {                                                     // a critical hit: a starburst on the target, a ring, a quick flash and a short shake of the scene
      B.shakeUntil = Math.max(B.shakeUntil || 0, B.t + 0.13); B.shakeAmp = Math.max(B.shakeUntil > B.t + 0.14 ? B.shakeAmp : 0, 2.4);
      if (window.fxImage && window.fxImage('common-crit') && window.fxImage('common-ring')) {
        fx({ k: 'pic', img: 'common-crit', x: p.x, y: p.y, life: 0.34, anim: 'pop', s0: 0.45, s1: 1.25, rot: rnd(-0.2, 0.2) }); fx({ k: 'pic', img: 'common-ring', x: p.x, y: p.y + 4, life: 0.3, w: 84, anim: 'pop' });
      } else { fx({ k: 'nova', x: p.x, y: p.y, r0: 6, r1: 40, c: '255,226,130', life: 0.3 }); fx({ k: 'burst', x: p.x, y: p.y, kind: 'spark', n: 10, life: 0.45 }); }
      fx({ k: 'flash', life: 0.1, a: 0.22 });
    }
  };

  /* ------------------------------ drawing ------------------------------ */
  window.drawMagicFx = function (c, f) {          // f.zs: a hit effect in a zoomed fight (the raid boss: the world is drawn 3 times smaller) is drawn that many times bigger about its own point
    if (f.zs > 1 && f.x != null && f.k !== 'zap') { c.save(); c.translate(f.x, f.y); c.scale(f.zs, f.zs); c.translate(-f.x, -f.y); const r = drawMagicFx0(c, f); c.restore(); return r; }
    return drawMagicFx0(c, f);
  };
  const drawMagicFx0 = function (c, f) {
    const k = f.life ? f.t / f.life : 0, a = Math.max(0, 1 - k);
    switch (f.k) {
      case 'pic': {                                                   // a painted effect picture, moved / scaled / turned / faded by code
        const im = window.fxImage && window.fxImage(f.img), P = PIC[f.img]; if (!im || !P) return true;
        const q = Math.min(1, Math.max(0, k)), ease = 1 - (1 - q) * (1 - q);
        let x = f.x, y = f.y, rot = f.rot || 0, s = 1, al = 1;
        switch (f.anim) {
          case 'spin': s = 0.7 + 0.35 * ease; rot += (f.spin || 4) * ease; al = q < 0.6 ? 1 : (1 - q) / 0.4; break;
          case 'fly': x = f.x0 + (f.x1 - f.x0) * q; y = f.y0 + (f.y1 - f.y0) * q - (f.arc ? Math.sin(q * Math.PI) * f.arc : 0); rot = Math.atan2(f.y1 - f.y0, f.x1 - f.x0); al = q < 0.85 ? 1 : (1 - q) / 0.15; break;
          case 'fall': { const e2 = q * q; x = f.x + (f.dx || 0) * (1 - e2); y = f.y - (f.drop || 160) * (1 - e2); rot = Math.atan2(f.dx || 0, f.drop || 160); al = q < 0.9 ? 1 : (1 - q) / 0.1; break; }
          case 'flash': s = 0.9 + 0.12 * q; al = q < 0.25 ? 1 : (1 - q) / 0.75; break;
          case 'rise': y = f.y - 18 * ease; s = 0.85 + 0.2 * ease; al = q < 0.2 ? q / 0.2 : (1 - q) / 0.8 + 0.0; break;
          case 'dodge': x = f.x - 30 * ease; s = 1; al = q < 0.15 ? q / 0.15 : (1 - q) / 0.85; break;          // Shadow Step: the afterimages slide back to the left and fade
          case 'puff': s = 0.6 + 0.55 * ease; al = q < 0.2 ? q / 0.2 : q < 0.65 ? 1 : (1 - q) / 0.35; break;
          case 'hold': {                                              // a barrier that follows its hero and breathes
            const hero = B.heroes.find(h => h.id === f.hid); if (!hero || hero.dead) return true;
            x = hero.x; y = hero.y + 6; s = 1 + 0.025 * Math.sin(B.t * 5); al = Math.min(1, f.t / 0.25, (f.life - f.t) / 0.6); break;
          }
          default: s = (f.s0 != null ? f.s0 : 0.55) + ((f.s1 != null ? f.s1 : 1.05) - (f.s0 != null ? f.s0 : 0.55)) * ease; al = q < 0.5 ? 1 : (1 - q) / 0.5;      // pop: grows quickly, fades in the second half
        }
        al *= (f.al != null ? f.al : 1);
        if (al <= 0) return true;
        const w0 = (f.w || P[0]) * s, sc = w0 / im.width, iw = im.width, ih = im.height;
        const ox = P[1] === 'r' ? -iw : -iw / 2, oy = P[1] === 'c' || P[1] === 'r' ? -ih / 2 : -ih;
        c.save(); c.globalAlpha = Math.max(0, Math.min(1, al)); if (P[2]) c.globalCompositeOperation = 'lighter';
        c.translate(x, y); c.rotate(rot); if (f.flip) c.scale(-1, 1); c.scale(sc, sc); c.drawImage(im, ox, oy); c.restore(); return true;
      }
      case 'slash': {
        c.save(); c.globalAlpha = a; c.lineCap = 'round';
        c.strokeStyle = f.c1 || '#fff6d8'; c.lineWidth = f.w * (1 - k * 0.5); c.beginPath(); c.arc(f.x - f.r * 0.5, f.y, f.r * (0.8 + k * 0.4), f.a - 1.1, f.a + 1.1); c.stroke();
        c.strokeStyle = f.c2 || 'rgba(255,214,110,.7)'; c.lineWidth = f.w * 0.5; c.beginPath(); c.arc(f.x - f.r * 0.5, f.y, f.r * (1 + k * 0.4), f.a - 1, f.a + 1); c.stroke();
        c.restore(); return true;
      }
      case 'thrust': {
        c.save(); c.globalAlpha = a; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(f.x - 34 + k * 14, f.y - 2); c.lineTo(f.x + 6, f.y); c.stroke();
        c.strokeStyle = 'rgba(190,230,255,.6)'; c.lineWidth = 5; c.beginPath(); c.moveTo(f.x - 24 + k * 14, f.y - 1); c.lineTo(f.x + 4, f.y); c.stroke(); c.restore(); return true;
      }
      case 'zap': case 'strike': {
        const pts = f.pts; if (!pts) return true;
        c.save(); c.globalAlpha = a; c.lineJoin = 'round'; c.lineCap = 'round';
        const draw = w => { c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => { const j = Math.floor(f.t * 40) % 2 ? 1.5 : -1.5; i ? c.lineTo(p[0] + (i % 2 ? j : -j), p[1]) : c.moveTo(p[0], p[1]); }); c.stroke(); };
        c.strokeStyle = 'rgba(120,180,255,.55)'; draw(f.k === 'strike' ? 8 : 6); c.strokeStyle = '#ffffff'; draw(2.2);
        if (f.k === 'strike') { const g = c.createRadialGradient(f.x, f.y, 2, f.x, f.y, 30); g.addColorStop(0, `rgba(210,235,255,${0.8 * a})`); g.addColorStop(1, 'rgba(120,180,255,0)'); c.fillStyle = g; c.fillRect(f.x - 32, f.y - 32, 64, 64); }
        c.restore(); return true;
      }
      case 'nova': {
        const r = f.r0 + (f.r1 - f.r0) * Math.sin(Math.min(1, k) * Math.PI / 2);
        c.save(); c.globalAlpha = a; c.strokeStyle = `rgba(${f.c},.9)`; c.lineWidth = 3 * (1 - k * 0.6);
        c.beginPath(); c.ellipse(f.x, f.y, r, r * 0.55, 0, 0, 7); c.stroke();
        c.fillStyle = `rgba(${f.c},${0.18 * a})`; c.fill(); c.restore(); return true;
      }
      case 'burst': {
        if (!f.ps) f.ps = Array.from({ length: f.n }, (_, i) => ({ a: (i / f.n) * 6.283 + rnd(-0.3, 0.3), s: rnd(18, 42), r: rnd(0, 6.28) }));
        c.save();
        for (const p of f.ps) {
          c.save();
          const d = p.s * Math.sin(Math.min(1, k) * Math.PI / 2), x = f.x + Math.cos(p.a) * d, y = f.y + Math.sin(p.a) * d * 0.7 + (f.kind === 'leaf' ? k * 12 : f.kind === 'dust' ? -k * 4 : 0);
          c.globalAlpha = a; c.translate(x, y); c.rotate(p.r + k * 3);
          if (f.kind === 'ice') { c.fillStyle = '#c8ecff'; c.beginPath(); c.moveTo(0, -4); c.lineTo(2.2, 0); c.lineTo(0, 4); c.lineTo(-2.2, 0); c.fill(); }
          else if (f.kind === 'leaf') { c.fillStyle = '#7fd68a'; c.beginPath(); c.ellipse(0, 0, 4, 2, 0, 0, 7); c.fill(); }
          else if (f.kind === 'ember') { c.fillStyle = Math.random() < 0.5 ? '#ffb347' : '#ff6a2e'; c.beginPath(); c.arc(0, 0, 2.4 * (1 - k * 0.5), 0, 7); c.fill(); }
          else if (f.kind === 'dust') { c.fillStyle = 'rgba(205,180,140,.7)'; c.beginPath(); c.arc(0, 0, 2.5 * (1 + k), 0, 7); c.fill(); }
          else { c.fillStyle = f.c || '#ffe58a'; c.fillRect(-1.5, -4, 3, 8); c.fillRect(-4, -1.5, 8, 3); }
          c.restore();
        }
        c.restore(); return true;
      }
      case 'whirl': {
        c.save(); c.globalAlpha = a; c.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const ang = k * 12 + i * 2.09, r = 34 + k * 14;
          c.strokeStyle = i ? 'rgba(255,214,110,.8)' : '#fff6d8'; c.lineWidth = 4 * (1 - k * 0.5);
          c.beginPath(); c.ellipse(f.x, f.y, r, r * 0.5, 0, ang, ang + 1.4); c.stroke();
        }
        c.restore(); return true;
      }
      case 'rain': {
        const q = Math.min(1, f.t / f.life), x = f.x + 26 * (1 - q), y = f.y - 170 * (1 - q * q);
        c.save(); c.strokeStyle = '#f4ead0'; c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x - 6, y - 22); c.lineTo(x, y); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x - 10, y - 40); c.lineTo(x - 6, y - 22); c.stroke();
        c.fillStyle = '#cfd8e3'; c.beginPath(); c.moveTo(x + 1, y + 4); c.lineTo(x - 3, y - 3); c.lineTo(x + 3, y - 3); c.fill(); c.restore(); return true;
      }
      case 'beam': {
        c.save(); c.globalAlpha = a; c.lineCap = 'round';
        c.strokeStyle = 'rgba(255,226,140,.5)'; c.lineWidth = 12 * a; c.beginPath(); c.moveTo(f.x0, f.y0); c.lineTo(f.x1, f.y1); c.stroke();
        c.strokeStyle = '#ffffff'; c.lineWidth = 3.5 * a; c.beginPath(); c.moveTo(f.x0, f.y0); c.lineTo(f.x1, f.y1); c.stroke(); c.restore(); return true;
      }
      case 'dome': {
        const h = B.heroes.find(x => x.id === f.hid); if (!h || h.dead) return true;
        const pulse = 0.5 + 0.5 * Math.sin(B.t * 6), fade = Math.min(1, (f.life - f.t) / 0.6);
        c.save(); c.globalAlpha = fade;
        const g = c.createRadialGradient(h.x, h.y - 30, 6, h.x, h.y - 30, 42); g.addColorStop(0, 'rgba(255,214,110,0)'); g.addColorStop(1, `rgba(255,214,110,${0.22 + 0.12 * pulse})`);
        c.fillStyle = g; c.beginPath(); c.ellipse(h.x, h.y - 30, 34, 44, 0, 0, 7); c.fill();
        c.strokeStyle = `rgba(255,226,150,${0.55 + 0.3 * pulse})`; c.lineWidth = 2; c.stroke(); c.restore(); return true;
      }
      case 'smoke': {
        c.save();
        for (let i = 0; i < 9; i++) {
          const r = 22 + i * 4 + k * 26, x = f.x - 90 + i * 22 + Math.sin(i * 1.7 + f.t * 2) * 10, y = f.y - 20 - (i % 3) * 20 - k * 12;
          c.globalAlpha = Math.max(0, 0.5 * (1 - k * k)); c.fillStyle = i % 2 ? '#7d7487' : '#a8a0b0'; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, 7); c.fill();
        }
        c.restore(); return true;
      }
      case 'fireball': case 'meteor': {
        const q = Math.min(1, f.t / f.life);
        const x = f.k === 'meteor' ? f.x + 60 * (1 - q) : f.x0 + (f.x1 - f.x0) * q, y = f.k === 'meteor' ? f.y - 190 * (1 - q * q) : f.y0 + (f.y1 - f.y0) * q - Math.sin(q * Math.PI) * 16;
        const r = f.k === 'meteor' ? 7 : 9;
        c.save();
        const g = c.createRadialGradient(x, y, 1, x, y, r * 2.4); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.4, 'rgba(255,150,60,.7)'); g.addColorStop(1, 'rgba(255,90,30,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.4, 0, 7); c.fill();
        c.strokeStyle = 'rgba(255,150,60,.5)'; c.lineWidth = r * 0.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x - (f.k === 'meteor' ? 26 : 18) * (f.k === 'meteor' ? 0.4 : 1), y - (f.k === 'meteor' ? 26 : 0)); c.stroke();
        c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill();
        c.restore(); return true;
      }
      case 'flash': { c.save(); c.globalAlpha = f.a * a; c.fillStyle = '#fff'; c.fillRect(...viewRect()); c.restore(); return true; }
      case 'proj': {
        if (f.kind !== 'zap' && f.kind !== 'shard' && f.kind !== 'leaf' && f.kind !== 'fire') return false;
        const q = Math.min(1, f.t / f.dur), x = f.x0 + (f.x1 - f.x0) * q, y = f.y0 + (f.y1 - f.y0) * q - (f.kind === 'zap' ? 0 : Math.sin(q * Math.PI) * 14);
        c.save();
        if (f.kind === 'zap') {
          if (!f.pts) f.pts = jag(f.x0, f.y0, f.x1, f.y1, 7, 8);
          const n = Math.max(2, Math.ceil(f.pts.length * q));
          c.lineJoin = 'round'; c.lineCap = 'round';
          c.strokeStyle = 'rgba(120,180,255,.55)'; c.lineWidth = 6; c.beginPath(); f.pts.slice(0, n).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
          c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
        } else if (f.kind === 'fire') {
          const g = c.createRadialGradient(x, y, 1, x, y, 12); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.45, 'rgba(255,150,60,.75)'); g.addColorStop(1, 'rgba(255,90,30,0)');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, 12, 0, 7); c.fill(); c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
        } else if (f.kind === 'shard') {
          c.translate(x, y); c.rotate(Math.atan2(f.y1 - f.y0, f.x1 - f.x0));
          c.fillStyle = 'rgba(160,220,255,.35)'; c.beginPath(); c.arc(-4, 0, 8, 0, 7); c.fill();
          c.fillStyle = '#d8f2ff'; c.beginPath(); c.moveTo(9, 0); c.lineTo(0, -3.5); c.lineTo(-8, 0); c.lineTo(0, 3.5); c.fill();
          c.strokeStyle = '#7fc8ff'; c.lineWidth = 1; c.stroke();
        } else {
          c.translate(x, y); c.rotate(q * 9);
          c.fillStyle = 'rgba(143,240,164,.3)'; c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill();
          c.fillStyle = '#7fd68a'; c.beginPath(); c.ellipse(0, 0, 6, 3, 0, 0, 7); c.fill();
          c.fillStyle = '#c9f5b4'; c.beginPath(); c.ellipse(-1, -1, 3, 1.2, 0, 0, 7); c.fill();
        }
        c.restore(); return true;
      }
      default: return false;
    }
  };
})();
