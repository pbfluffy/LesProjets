/* Raid Boss: send ONE hero against a huge boss. Every try starts against a full-health boss and lasts at most 90 seconds, tries are unlimited.
   Raid Tokens (for legendary equipment later) are paid for milestones of your best try per boss and tier each week: damage (25, 50, 75, 100% of the boss health) and speed
   (a kill in under 60, 40, 25 seconds); each milestone pays once a week. Every try also pays a little gold and lumber.
   Design: design-raid-boss.md (step 1: the hero slot; step 2: the friend's helper, a borrowed hero from a friend's Arena card or a mercenary). game.js calls this file through window.wlRaid (tab, battle start,
   timer tick, result card) and the spec flag `raid` of a battle. */
(function () {
  'use strict';
  const R = () => save.raid;
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const RAID_TIME = 90;                                                     // seconds of fighting before the boss enrages and the try ends
  const DMG_MS = [25, 50, 75, 100];                                         // milestones: share of the boss health taken in one try (100 = a kill)
  const SPD_MS = [60, 40, 25];                                              // milestones: a kill in at most this many seconds
  const DMG_TOK = [2, 3, 5, 10], SPD_TOK = [5, 8, 12];                      // Raid Tokens each milestone pays, times the tier's `tok`
  /* The bosses (step 1: one). `mon` is the monster, `stage` gives the sky, background and region art. */
  const BOSSES = [
    { id: 'tyrant', name: 'Sand Tyrant', mon: 'sandtyrant', stage: 'tyrantpit', blurb: 'It digs under the dunes and erupts beneath you. Keep your hero alive and hit it whenever it surfaces.', weak: 'Weak to quick, heavy hits while it is above ground' },
  ];
  /* Tiers: the boss's health, damage and armor multiplier (on top of the monster's own numbers), the pay multipliers, and what opens it (the previous tier killed once).
     `rec` is the hero power (`powerLevel`) it is made for. The numbers come from stepped simulations (wildlight-balance): see CLAUDE.md. */
  const TIERS = [
    { name: 'Normal', hp: 8, dmg: 2, arm: 3, tok: 1, pay: 1, rec: 45 },
    { name: 'Hard', hp: 14, dmg: 3.3, arm: 5.5, tok: 2, pay: 2, rec: 85 },
    { name: 'Nightmare', hp: 20, dmg: 4.5, arm: 9, tok: 4, pay: 4, rec: 115 },
  ];
  const unlocked = () => { try { return devMode() || !!save.cleared.crossing; } catch (e) { return false; } };
  const weekKey = () => { const d = new Date(), t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), wd = (new Date(t).getUTCDay() + 6) % 7, th = new Date(t + (3 - wd) * 864e5), y = th.getUTCFullYear(); return y + '-W' + String(1 + Math.floor((th - Date.UTC(y, 0, 1)) / 864e5 / 7)).padStart(2, '0'); };
  const key = (b, t) => b + ':' + t;
  function fresh() { const r = R(); if (r.week !== weekKey()) { r.week = weekKey(); r.best = {}; r.claimed = {}; } return r; }          // a new week: bests and milestones start again (tokens and kills stay)
  const bossOf = id => BOSSES.find(b => b.id === id) || BOSSES[0];
  const tierOpen = (b, t) => t === 0 || !!(R().kills || {})[key(b, t - 1)];
  const heroOk = id => !!id && HERO[id] && isHired(id);
  function chosenHero() { const r = R(); if (!heroOk(r.hero)) r.hero = hired().slice().sort((a, b) => save.heroes[b].lvl - save.heroes[a].lvl)[0] || 'milo'; return r.hero; }
  const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const bossHp = (b, t) => Math.round(MON[b.mon].hp * TIERS[t].hp);

  /* ---------------------------------- the helper ---------------------------------- */
  /* One more hero fights beside yours: a copy of a hero from a friend's defense team (their Arena card, so the friend does not need to be online), or a mercenary for players
     without friends. The helper is a real hero with the friend's levels and gear (stats from wlArena.statsOf), AI controlled: it attacks the boss, a healer heals your hero. It cannot be
     hurt (the boss only hunts your hero), has no skills, and its damage counts for the try. Each friend's hero can help once a day (r.borrowed), a mercenary any time. */
  const today = () => new Date().toISOString().slice(0, 10);
  const bkey = (uid, id) => uid + '|' + id;
  const arena = () => window.wlArena;
  const friendList = () => { const A = arena(); return A && A.ui && A.ui.status === 'ready' ? A.ui.friends.filter(f => f.card && Array.isArray(f.card.defense) && f.card.defense.length) : []; };
  const teamOf = f => cleanSnapTeam(f.card.defense);
  const usedToday = (uid, id) => ((R().borrowed || {})[bkey(uid, id)] || '') === today();
  /* The mercenary: a plain hero with starting gear, a good bit under your hero's level (60%) (never the same hero as yours). */
  function mercSnap(hero) {
    const id = ['bren', 'tavi', 'milo', 'iona'].find(h => h !== hero && HERO[h]) || 'milo', L = Math.max(3, Math.round(save.heroes[hero].lvl * 0.6));
    return { id, lvl: L, up: 0, tr: { hp: 0, crit: 0, spd: 0 }, weapon: HERO[id].start, grade: 0, armor: 'garb', armorG: 0, row: HERO[id].row };
  }
  /* What r.helper says now: null (alone), or { snap, name, uid, merc } when that friend's hero is still there and has not helped today. */
  function helperOf(hero) {
    const r = R(), h = r.helper || '';
    if (h === 'merc') return { merc: true, uid: '', name: 'Mercenary', snap: mercSnap(hero) };
    const [uid, id] = h.split('|'), f = friendList().find(x => x.uid === uid), snap = f && teamOf(f).find(s => s.id === id);
    return snap && !usedToday(uid, id) ? { merc: false, uid, name: (f.name || 'Friend'), snap } : null;
  }
  const helperLine = hp => hp ? `${esc(hp.merc ? 'Mercenary' : hp.name)}'s ${esc(HERO[hp.snap.id].name.split(' ')[0])} · Lv ${hp.snap.lvl}` : '';
  function makeAlly(hp) {
    const A = arena(), s = hp.snap, st = A.statsOf(s), w = st.w, p = B.cam ? camPt(70, 152) : [70, 152];
    if (window.ensureHeroArt) window.ensureHeroArt(s.id, s.weapon, s.armor);
    return { id: s.id, weapon: WEAPONS[s.weapon] ? s.weapon : HERO[s.id].start, armor: s.armor, name: hp.name, merc: hp.merc, uid: hp.uid, snap: s, st, w, x: p[0], y: p[1], hx: p[0], swing: 0, draw: 0, cd: 0.9 + sr() * 0.4, heal: 2.5, hits: 0, lvl: s.lvl };
  }
  function allyFire(a) {
    const w = a.w, st = a.st, t = firstEnemy(); if (!t) return;
    a.swing = 1;
    const lag = hitLag(a.weapon), gap = HANDS_W[a.weapon] ? HANDS_GAP : 0.12;
    if (lag) later(lag - 0.05, () => snd('swing', a.weapon)); else snd(w.ranged ? (w.fam === 'bow' ? 'release' : 'cast') : 'swing', a.weapon);
    const done = () => { if (B && !B.over && aliveE().length === 0) endBattle('win'); };
    if (!w.ranged) {
      w.hits.forEach((m, i) => later(lag + i * gap, () => {
        if (t.dead || !B || B.over) return;
        hitEnemy(t, st.atk * m, i, w.pierce, st.crit, a.weapon);
        if (w.splash) for (const o of aliveE()) if (o !== t) hitEnemy(o, st.atk * m * w.splash, i, w.pierce, st.crit, a.weapon);
        done();
      }));
    } else {
      const dm = st.atk * w.hits[0];
      B.fx.push({ k: 'proj', x0: a.x + 22, y0: a.y - 30, x1: t.x, y1: t.y - 22, t: 0, dur: w.fam === 'bow' || typeof projDur !== 'function' ? 0.25 : projDur(a.weapon), kind: w.fam === 'bow' ? 'arrow' : (typeof projKind === 'function' ? projKind(a.weapon) : 'bolt'),
        cb: () => { const tg = t.dead ? firstEnemy() : t; if (!tg || !B || B.over) return; hitEnemy(tg, dm, 0, w.pierce, st.crit, a.weapon); if (w.splash) for (const o of aliveE()) if (o !== tg) hitEnemy(o, dm * w.splash, 0, w.pierce, st.crit, a.weapon); done(); } });
    }
  }
  /* Every step of a raid fight (called from tick): the helper swings as often as its hero would, a healer heals your hero. */
  function allyStep(dt) {
    for (const a of B.allies || []) {
      const w = a.w, st = a.st;
      a.swing = Math.max(0, a.swing - dt * (w.dash ? (HANDS_W[a.weapon] ? HANDS_RATE : DASH_RATE) : a.weapon === 'great' ? GREAT_RATE : 4));
      if (w.heal) {
        a.heal -= dt;
        if (a.heal <= 0) {
          const c = aliveH().filter(x => x.hp < x.maxHp).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
          if (c) { const amt = Math.round(st.heal * (w.healMult || 1)); c.hp = Math.min(c.maxHp, c.hp + amt); c.poison = null; snd('healfx', a.weapon); floater(c.x, c.y - unitTop(c.id, 70), '+' + amt, '#8ff0a4'); B.fx.push({ k: 'petals', x: c.x, y: c.y - 24, t: 0, life: 0.9 }); a.swing = 1; a.heal = 4; } else a.heal = 0.5;
        }
      }
      if (a.draw > 0) { a.draw -= dt; if (a.draw <= 0) allyFire(a); continue; }
      a.cd -= dt;
      if (a.cd <= 0 && targetE().length) { a.cd = w.int / st.spd; if (HERO[a.id].draws && w.ranged) a.draw = 0.25; else allyFire(a); }
    }
  }
  function drawAlly(c, a) {
    drawHero(c, a.id, a.x, a.y, { weapon: a.weapon, armor: a.armor, t: B.t, swing: a.swing, lean: a.draw > 0 ? 1 - a.draw / 0.25 : 0, dead: false, hit: 0, dash: WEAPONS[a.weapon].dash ? dashDist(a) : 0 });
    const y = a.y - unitTop(a.id, 70) - 6;
    c.save(); c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#000'; c.strokeText(a.merc ? 'Mercenary' : a.name, a.x, y); c.fillStyle = a.merc ? '#d6d0c0' : '#8ff0a4'; c.fillText(a.merc ? 'Mercenary' : a.name, a.x, y); c.restore();
  }

  /* ---------------------------------- the tab ---------------------------------- */
  const ui = { pick: false, pickHelper: false };
  function milestoneRows(b, t) {
    const r = fresh(), k = key(b.id, t), best = (r.best || {})[k] || { dmg: 0, time: 0 }, done = (r.claimed || {})[k] || {}, tk = TIERS[t].tok;
    const row = (id, label, tokens, ok) => `<div class="rdms ${done[id] ? 'got' : ''}"><span class="rdchk">${done[id] ? '✓' : ''}</span><span>${label}</span><b>${tokens * tk}</b></div>`;
    return `<div class="rdlist">${DMG_MS.map((m, i) => row('d' + m, m === 100 ? 'Defeat the boss' : 'Deal ' + m + '% damage', DMG_TOK[i], best.dmg >= m / 100)).join('')}${SPD_MS.map((s, i) => row('s' + s, 'Defeat it in ' + s + ' seconds', SPD_TOK[i], best.time > 0 && best.time <= s)).join('')}</div>`;
  }
  function helperPicker(hero) {
    const A = arena(), r = R(), fl = friendList(), cur = r.helper || '';
    const opt = (arg, face, label, sub, on, off) => `<button class="rdhero ${on ? 'on' : ''}" data-act="raidhelper" data-arg="${esc(arg)}" ${off ? 'disabled' : ''}>${face}<span>${label}<small>${sub}</small></span></button>`;
    let h = `<div class="rdpick helper"><p class="fine">Pick who fights beside your hero. A helper cannot be hurt, has no skills and its damage counts for the try. Each friend's hero can help once a day.</p>`;
    h += `<div class="rdhrow">${opt('', '<span class="face off"><b>–</b></span>', 'Alone', 'no helper', !cur, false)}${opt('merc', heroFace(mercSnap(hero).id), 'Mercenary', 'Lv ' + mercSnap(hero).lvl + ' · any time', cur === 'merc', false)}</div>`;
    h += fl.map(f => `<div class="rdfriend"><b>${esc(f.name)}</b><div class="rdhrow">${teamOf(f).map(s => { const used = usedToday(f.uid, s.id); return opt(f.uid + '|' + s.id, heroFace(s.id), esc(HERO[s.id].name.split(' ')[0]), used ? 'helped today' : 'Lv ' + s.lvl, cur === f.uid + '|' + s.id, used); }).join('')}</div></div>`).join('');
    if (!fl.length) h += `<p class="fine">${!A ? '' : A.ui.status === 'loading' ? 'Loading your friends…' : !save.arena.on ? 'Switch on friend duels in the Arena tab to borrow a friend\'s hero.' : A.ui.status === 'error' || A.ui.status === 'guest' ? 'Friends are not available right now.' : 'You have no friends yet. Add some in the Arena tab.'}</p>`;
    return h + '</div>';
  }
  function view() {
    const r = fresh(), b = bossOf(r.boss), t = Math.min(r.tier || 0, TIERS.length - 1), hero = chosenHero(), T = TIERS[t], k = key(b.id, t), best = (r.best || {})[k];
    const tiers = TIERS.map((x, i) => { const open = tierOpen(b.id, i); return `<button class="rdtier ${i === t ? 'on' : ''}" data-act="raidtier" data-arg="${i}" ${open ? '' : 'disabled'}>${x.name}${open ? '' : ' 🔒'}</button>`; }).join('');
    const heroes = ui.pick ? `<div class="rdpick">${hired().map(id => `<button class="rdhero ${id === hero ? 'on' : ''}" data-act="raidhero" data-arg="${id}">${heroFace(id)}<span>${esc(HERO[id].name.split(' ')[0])}<small>Lv ${save.heroes[id].lvl}</small></span></button>`).join('')}</div>` : '';
    const hp = helperOf(hero);
    const helperSlot = hp ? `<button class="rdhero big" data-act="raidhelperpick">${heroFace(hp.snap.id)}<span>${esc(HERO[hp.snap.id].name)}<small>${hp.merc ? 'Mercenary' : esc(hp.name)} · Lv ${hp.snap.lvl} · tap to change</small></span></button>`
      : `<button class="rdhero big off" data-act="raidhelperpick"><span class="rdplus">+</span><span>Bring a helper<small>Fight alone · tap to choose</small></span></button>`;
    return `<div class="raidview">
      <div class="card rdboss"><div class="row between"><h2>Raid boss</h2><span class="rdtok" title="Raid Tokens: for legendary equipment later"><span class="rdgem"></span>${fmt(r.tokens || 0)} Raid Tokens</span></div>
        <div class="rdart"><img src="${window.monIdleUrl ? window.monIdleUrl(b.mon) : ''}" alt="${esc(b.name)}"><div><h3>${esc(b.name)} <small>${T.name}</small></h3><p class="sub">${esc(b.blurb)}</p>
          <p class="fine">Health ${fmt(bossHp(b, t))} · you have ${RAID_TIME} seconds · made for a hero around power ${T.rec} (yours: ${Math.round(powerLevel(hero))}).</p><p class="fine">${esc(b.weak)}.</p></div></div>
        <div class="rdtiers">${tiers}</div>
        <p class="fine">${best ? `Your best this week: ${best.time > 0 ? 'defeated in ' + fmtT(best.time) : Math.round(best.dmg * 100) + '% of its health'}.` : 'You have not fought it this week.'} Every try starts against a full-health boss, and you can try as often as you like.</p></div>
      <div class="card rdslots"><div class="rdslot"><small>Your hero</small><button class="rdhero big" data-act="raidpick">${heroFace(hero)}<span>${esc(HERO[hero].name)}<small>Lv ${save.heroes[hero].lvl} · tap to change</small></span></button></div>
        <div class="rdslot"><small>Friend's helper</small>${helperSlot}</div>
        ${heroes}${ui.pickHelper ? helperPicker(hero) : ''}</div>
      <button class="btn primary rdfight" data-act="raidfight">Fight ${esc(b.name)}</button>
      <div class="card"><h3>Milestones this week <small class="muted">tokens, once per week</small></h3>${milestoneRows(b, t)}
        <p class="fine">Only one hero fights. Skills and passives work as usual. When the time is up, or your hero falls, the try ends and the damage you did counts.</p></div>
    </div>`;
  }

  /* ---------------------------------- the fight ---------------------------------- */
  function start() {
    if (B) return;
    const r = fresh(), b = bossOf(r.boss), t = Math.min(r.tier || 0, TIERS.length - 1), T = TIERS[t], hero = chosenHero(), st = STAGE[b.stage];
    if (!tierOpen(b.id, t) || !heroOk(hero) || !st) return;
    withRegionArt(st.region, () => {
      if (B) return;
      startBattle({ title: `Raid: ${b.name}`, sky: st.sky, enemies: [b.mon], hpMult: 1, power: { hp: T.hp, dmg: T.dmg, arm: T.arm }, bg: st.art || st.id, rec: st.rec, repeatable: false,
        only: hero, raid: { boss: b.id, tier: t, hero } });
      const hp = helperOf(hero);
      if (hp && B && arena()) {
        B.allies = [makeAlly(hp)]; B.helperInfo = hp;
        if (!hp.merc) { r.borrowed[bkey(hp.uid, hp.snap.id)] = today(); r.helper = ''; persist(); }          // that friend's hero has helped for today: the next try picks again
      }
    });
  }
  /* Called by game.js every step of a raid fight: the clock, and the enrage at the end. */
  function tick(dt) {
    if (!B || !B.spec.raid || B.over) return;
    B.raidT = (B.raidT || 0) + dt;
    if (B.allies && B.introDone) allyStep(dt);
    const left = Math.max(0, RAID_TIME - B.raidT), el = document.getElementById('battle-title');
    if (el && Math.floor(left * 4) !== B.raidShown) { B.raidShown = Math.floor(left * 4); el.textContent = `Raid: ${bossOf(B.spec.raid.boss).name} · ${fmtT(Math.ceil(left))}`; el.classList.toggle('late', left <= 15); }
    if (B.raidT >= RAID_TIME) { B.raidTimeout = true; endBattle('lose'); }
  }
  function result(rc) {
    const sp = B.spec.raid, b = bossOf(sp.boss), t = sp.tier, T = TIERS[t], k = key(b.id, t), r = fresh(), won = B.result === 'win', boss = B.enemies[0];
    const frac = boss ? Math.max(0, Math.min(1, 1 - boss.hp / boss.maxHp)) : 0, time = won ? Math.max(1, Math.round(Math.min(RAID_TIME, B.raidT || (B.t - B.intro)) * 10) / 10) : 0;
    r.tries = (r.tries || 0) + 1;
    const best = r.best[k] = r.best[k] || { dmg: 0, time: 0 }, done = r.claimed[k] = r.claimed[k] || {};
    best.dmg = Math.max(best.dmg, won ? 1 : frac);
    if (won) best.time = best.time ? Math.min(best.time, time) : time;
    const got = []; let tokens = 0;
    DMG_MS.forEach((m, i) => { if (!done['d' + m] && (won || frac >= m / 100)) { done['d' + m] = 1; tokens += DMG_TOK[i] * T.tok; got.push(m === 100 ? 'Boss defeated' : m + '% damage'); } });
    if (won) SPD_MS.forEach((s, i) => { if (!done['s' + s] && time <= s) { done['s' + s] = 1; tokens += SPD_TOK[i] * T.tok; got.push('Defeated in ' + s + ' s'); } });
    const st = STAGE[b.stage], gold = Math.round((st.repeat.gold || 0) * 0.3 * T.pay * frac), lumber = Math.round((st.repeat.lumber || 0) * 0.3 * T.pay * frac);
    save.gold += gold; save.lumber += lumber; r.tokens = (r.tokens || 0) + tokens;
    if (won) { r.kills = r.kills || {}; r.kills[k] = (r.kills[k] || 0) + 1; }
    const unlock = won && t + 1 < TIERS.length && r.kills[k] === 1 ? TIERS[t + 1].name : '';
    persist(true);
    const why = won ? 'Boss defeated!' : B.raidTimeout ? 'Time is up' : B.raidRetreat ? 'You retreated' : 'Your hero fell';
    const pct = Math.round((won ? 1 : frac) * 100), hpl = B.helperInfo ? helperLine(B.helperInfo) : '', spent = !!(B.helperInfo && !B.helperInfo.merc);
    rc.innerHTML = `<div class="box rescard ${won ? 'win' : 'lose'}"><div class="rhead"><h2 class="rtitle">${why}</h2><p class="rsub2">${esc(b.name)} · ${T.name}</p></div>
      <div class="rbody"><div class="rdres"><div class="rtile"><b>${pct}%</b><small>of its health</small></div><div class="rtile"><b>${won ? fmtT(time) : '-'}</b><small>${won ? 'kill time' : 'no kill'}</small></div><div class="rtile"><b>+${tokens}</b><small>Raid Tokens</small></div></div>
      ${got.length ? `<p class="note">New milestones: ${got.join(', ')}.</p>` : '<p class="note">No new milestone this time. Beat your best to earn more tokens.</p>'}
      ${hpl ? `<p class="note">${hpl} fought beside you.${B.helperInfo.merc ? '' : ' That friend\'s hero has helped once today: pick another helper for the next try.'}</p>` : ''}
      <p class="fine">+${fmt(gold)} gold, +${fmt(lumber)} lumber${unlock ? ` · <b>${unlock}</b> is open now` : ''}</p>
      <div class="rbtns"><button class="btn primary" data-act="${spent ? 'raidback' : 'raidagain'}">${spent ? 'Choose a helper' : 'Try again'}</button><button class="btn alt" data-act="raidback">Back to the Raid</button></div></div></div>`;
    if (window.music) window.music.set('village');
    if (tokens) snd('coins');
  }

  /* The friends list comes from the Arena (only when friend duels are on); it is loaded when the Raid tab opens and then at most once a minute. */
  function refreshFriends() { const A = arena(); if (!A || !save.arena || !save.arena.on) return; if (A.ui.status === 'ready' && Date.now() - (A.ui.loadedAt || 0) < 60000) return; const p = A.refresh(); if (p && p.then) p.then(() => { if (save.tab === 'raid' && !B) render(); }); }
  Object.assign(actions, {
    raidpick() { snd('tap'); ui.pick = !ui.pick; ui.pickHelper = false; render(); },
    raidhero(id) { if (!heroOk(id)) return; R().hero = id; ui.pick = false; snd('tap'); persist(); render(); },
    raidtier(i) { i = Number(i); const r = fresh(); if (!(i >= 0 && i < TIERS.length) || !tierOpen(r.boss || BOSSES[0].id, i)) return; r.tier = i; snd('tap'); persist(); render(); },
    raidhelperpick() { snd('tap'); ui.pickHelper = !ui.pickHelper; ui.pick = false; if (ui.pickHelper) refreshFriends(); render(); },
    raidhelper(arg) {
      arg = String(arg || ''); const hero = chosenHero();
      if (arg !== '' && arg !== 'merc') { const [uid, id] = arg.split('|'); const f = friendList().find(x => x.uid === uid); if (!f || !teamOf(f).some(s => s.id === id) || usedToday(uid, id)) return; }
      R().helper = arg; ui.pickHelper = false; snd('tap'); persist(); render();
    },
    raidfight() { snd('tap'); ui.pickHelper = false; start(); },
    raidagain() { if (B && B.spec.raid) { closeBattle(); setTimeout(start, 60); } },
    raidback() { closeBattle(); actions.tab('raid'); },
  });
  window.wlRaid = { view, unlocked, start, tick, result, drawAlly, helperOf, mercSnap, enter() { fresh(); ui.pickHelper = false; refreshFriends(); }, TIERS, BOSSES, RAID_TIME, DMG_MS, SPD_MS, DMG_TOK, SPD_TOK, weekKey, bossHp };
})();
