/* Raid Boss: send ONE hero against a huge boss. Every try starts against a full-health boss and lasts at most 90 seconds, tries are unlimited.
   Raid Tokens (for legendary equipment later) are paid for milestones of your best try per boss and tier each week: damage (25, 50, 75, 100% of the boss health) and speed
   (a kill in under 60, 40, 25 seconds); each milestone pays once a week. Every try also pays a little gold and lumber.
   Design: design-raid-boss.md (step 1: the hero slot only; the friend's helper slot is shown but not built). game.js calls this file through window.wlRaid (tab, battle start,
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
    { name: 'Normal', hp: 5, dmg: 1.5, arm: 2, tok: 1, pay: 1, rec: 30 },
    { name: 'Hard', hp: 9, dmg: 2.5, arm: 4, tok: 2, pay: 2, rec: 70 },
    { name: 'Nightmare', hp: 12, dmg: 3.5, arm: 7, tok: 4, pay: 4, rec: 100 },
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

  /* ---------------------------------- the tab ---------------------------------- */
  const ui = { pick: false };
  function milestoneRows(b, t) {
    const r = fresh(), k = key(b.id, t), best = (r.best || {})[k] || { dmg: 0, time: 0 }, done = (r.claimed || {})[k] || {}, tk = TIERS[t].tok;
    const row = (id, label, tokens, ok) => `<div class="rdms ${done[id] ? 'got' : ''}"><span class="rdchk">${done[id] ? '✓' : ''}</span><span>${label}</span><b>${tokens * tk}</b></div>`;
    return `<div class="rdlist">${DMG_MS.map((m, i) => row('d' + m, m === 100 ? 'Defeat the boss' : 'Deal ' + m + '% damage', DMG_TOK[i], best.dmg >= m / 100)).join('')}${SPD_MS.map((s, i) => row('s' + s, 'Defeat it in ' + s + ' seconds', SPD_TOK[i], best.time > 0 && best.time <= s)).join('')}</div>`;
  }
  function view() {
    const r = fresh(), b = bossOf(r.boss), t = Math.min(r.tier || 0, TIERS.length - 1), hero = chosenHero(), T = TIERS[t], k = key(b.id, t), best = (r.best || {})[k];
    const tiers = TIERS.map((x, i) => { const open = tierOpen(b.id, i); return `<button class="rdtier ${i === t ? 'on' : ''}" data-act="raidtier" data-arg="${i}" ${open ? '' : 'disabled'}>${x.name}${open ? '' : ' 🔒'}</button>`; }).join('');
    const heroes = ui.pick ? `<div class="rdpick">${hired().map(id => `<button class="rdhero ${id === hero ? 'on' : ''}" data-act="raidhero" data-arg="${id}">${heroFace(id)}<span>${esc(HERO[id].name.split(' ')[0])}<small>Lv ${save.heroes[id].lvl}</small></span></button>`).join('')}</div>` : '';
    return `<div class="raidview">
      <div class="card rdboss"><div class="row between"><h2>Raid boss</h2><span class="rdtok" title="Raid Tokens: for legendary equipment later"><span class="rdgem"></span>${fmt(r.tokens || 0)} Raid Tokens</span></div>
        <div class="rdart"><img src="${window.monIdleUrl ? window.monIdleUrl(b.mon) : ''}" alt="${esc(b.name)}"><div><h3>${esc(b.name)} <small>${T.name}</small></h3><p class="sub">${esc(b.blurb)}</p>
          <p class="fine">Health ${fmt(bossHp(b, t))} · you have ${RAID_TIME} seconds · made for a hero around power ${T.rec} (yours: ${Math.round(powerLevel(hero))}).</p><p class="fine">${esc(b.weak)}.</p></div></div>
        <div class="rdtiers">${tiers}</div>
        <p class="fine">${best ? `Your best this week: ${best.time > 0 ? 'defeated in ' + fmtT(best.time) : Math.round(best.dmg * 100) + '% of its health'}.` : 'You have not fought it this week.'} Every try starts against a full-health boss, and you can try as often as you like.</p></div>
      <div class="card rdslots"><div class="rdslot"><small>Your hero</small><button class="rdhero big" data-act="raidpick">${heroFace(hero)}<span>${esc(HERO[hero].name)}<small>Lv ${save.heroes[hero].lvl} · tap to change</small></span></button></div>
        <div class="rdslot off"><small>Friend's helper</small><div class="rdhero big off"><span class="rdplus">+</span><span>Bring a friend<small>Coming soon</small></span></div></div>
        ${heroes}</div>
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
    });
  }
  /* Called by game.js every step of a raid fight: the clock, and the enrage at the end. */
  function tick(dt) {
    if (!B || !B.spec.raid || B.over) return;
    B.raidT = (B.raidT || 0) + dt;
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
    const pct = Math.round((won ? 1 : frac) * 100);
    rc.innerHTML = `<div class="box rescard ${won ? 'win' : 'lose'}"><div class="rhead"><h2 class="rtitle">${why}</h2><p class="rsub2">${esc(b.name)} · ${T.name}</p></div>
      <div class="rbody"><div class="rdres"><div class="rtile"><b>${pct}%</b><small>of its health</small></div><div class="rtile"><b>${won ? fmtT(time) : '-'}</b><small>${won ? 'kill time' : 'no kill'}</small></div><div class="rtile"><b>+${tokens}</b><small>Raid Tokens</small></div></div>
      ${got.length ? `<p class="note">New milestones: ${got.join(', ')}.</p>` : '<p class="note">No new milestone this time. Beat your best to earn more tokens.</p>'}
      <p class="fine">+${fmt(gold)} gold, +${fmt(lumber)} lumber${unlock ? ` · <b>${unlock}</b> is open now` : ''}</p>
      <div class="rbtns"><button class="btn primary" data-act="raidagain">Try again</button><button class="btn alt" data-act="raidback">Back to the Raid</button></div></div></div>`;
    if (window.music) window.music.set('village');
    if (tokens) snd('coins');
  }

  Object.assign(actions, {
    raidpick() { snd('tap'); ui.pick = !ui.pick; render(); },
    raidhero(id) { if (!heroOk(id)) return; R().hero = id; ui.pick = false; snd('tap'); persist(); render(); },
    raidtier(i) { i = Number(i); const r = fresh(); if (!(i >= 0 && i < TIERS.length) || !tierOpen(r.boss || BOSSES[0].id, i)) return; r.tier = i; snd('tap'); persist(); render(); },
    raidfight() { snd('tap'); start(); },
    raidagain() { if (B && B.spec.raid) { closeBattle(); setTimeout(start, 60); } },
    raidback() { closeBattle(); actions.tab('raid'); },
  });
  window.wlRaid = { view, unlocked, start, tick, result, enter() { fresh(); }, TIERS, BOSSES, RAID_TIME, DMG_MS, SPD_MS, DMG_TOK, SPD_TOK, weekKey, bossHp };
})();
