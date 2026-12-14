/* Raid Boss: send ONE hero against a huge boss. Every try starts against a full-health boss and lasts at most 90 seconds, tries are unlimited.
   Raid Tokens (for legendary equipment later) are paid only for a WIN: a lost try gets nothing. A win pays tokens, gold and lumber, and how much depends on the time left on the clock (WIN_TOK / payMult below).
   Design: design-raid-boss.md (step 1: the hero slot; step 2: the friend's helper, a borrowed hero from a friend's Arena card or a mercenary; step 2b: live co-op, two players, two heroes, the same fight on both phones). game.js calls this file through window.wlRaid (tab, battle start,
   timer tick, result card) and the spec flag `raid` of a battle. */
(function () {
  'use strict';
  const R = () => save.raid;
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const RAID_TIME = 90;                                                     // seconds of fighting before the boss enrages and the try ends
  /* Rewards: only a WIN pays (a lost try gets nothing: no tokens, gold or lumber). The reward of a win depends on the time left on the clock: x1 for a kill with all 90 s left down to
     x0.2 for a kill at the last second (payMult). A win pays WIN_TOK Raid Tokens times the tier's `tok`, and 30% of the boss's repeat gold and lumber times the tier's `pay`, all times payMult. */
  const WIN_TOK = 12, MULT_MIN = 0.2;
  const payMult = left => MULT_MIN + (1 - MULT_MIN) * Math.max(0, Math.min(1, left / RAID_TIME));
  const SHOW_LEFT = [80, 60, 40, 20, 5];                                    // the "time left" steps shown on the Raid tab
  /* The bosses (step 1: one). `mon` is the monster, `stage` gives the sky, background and region art. */
  const BOSSES = [
    { id: 'hydra', name: 'Crownfang Hydra', mon: 'hydra', region: 'raid', bg: 'hydralair', sky: ['#2f5a48', '#12281f'], rec: 43, repeat: { gold: 12500, lumber: 390 },
      blurb: 'The three-headed guardian of the sunken temple. Every bite poisons your hero (up to three stacks) and its stomp hurts a lot.', weak: 'Poison builds up: finish it fast, and a healer cleans it' },
  ];
  /* what a boss needs from a stage: the region art to load, the sky, the background, the stage level and the pay base (a boss may borrow a stage with b.stage or bring its own fields) */
  const stOf = b => (b.stage ? STAGE[b.stage] : { region: b.region, sky: b.sky, art: b.bg, id: b.bg, rec: b.rec, repeat: b.repeat });
  /* Tiers: the boss's health, damage and armor multiplier (on top of the monster's own numbers), the pay multipliers, and what opens it (the previous tier killed once).
     `rec` is the hero power (`powerLevel`) it is made for. The numbers come from stepped simulations (wildlight-balance): see CLAUDE.md. */
  const TIERS = [
    { name: 'Normal', hp: 30, dmg: 4.2, arm: 3, tok: 1, pay: 1, rec: 300 },
    { name: 'Hard', hp: 88, dmg: 5.3, arm: 5.5, tok: 2, pay: 2, rec: 520 },
    { name: 'Nightmare', hp: 272, dmg: 7.2, arm: 9, tok: 4, pay: 4, rec: 900 },
  ];
  const unlocked = () => { try { return devMode() || !!save.cleared.crossing; } catch (e) { return false; } };
  const weekKey = () => { const d = new Date(), t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), wd = (new Date(t).getUTCDay() + 6) % 7, th = new Date(t + (3 - wd) * 864e5), y = th.getUTCFullYear(); return y + '-W' + String(1 + Math.floor((th - Date.UTC(y, 0, 1)) / 864e5 / 7)).padStart(2, '0'); };
  const key = (b, t) => b + ':' + t;
  function fresh() { const r = R(); if (!BOSSES.some(b => b.id === r.boss)) r.boss = BOSSES[0].id; while (r.tier > 0 && !tierOpen(r.boss, r.tier)) r.tier--; if (r.week !== weekKey()) { r.week = weekKey(); r.best = {}; r.claimed = {}; } return r; }          // a new week: bests and milestones start again (tokens and kills stay)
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
  /* The mercenary: a plain hero with starting gear, a good bit under your hero (60% of its level and of its training) (never the same hero as yours). */
  function mercSnap(hero) {
    const id = ['bren', 'tavi', 'milo', 'iona'].find(h => h !== hero && HERO[h]) || 'milo', L = Math.max(3, Math.round(save.heroes[hero].lvl * 0.6));
    const me = save.heroes[hero], part = n => Math.max(0, Math.floor(0.6 * (Number(n) || 0))), t = me.tr || {};
    return { id, lvl: L, up: part(me.up), tr: { hp: part(t.hp), crit: 0, spd: part(t.spd) }, weapon: HERO[id].start, grade: 0, armor: 'garb', armorG: 0, row: HERO[id].row };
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
    const A = arena(), s = hp.snap, st = A.statsOf(s), w = st.w, p = B.zm ? zoomSpot(1) : B.cam ? camPt(70, 152) : [70, 152];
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
      w.hits.forEach((m, i) => {          // one projectile for every hit of the weapon's list (a repeating crossbow shoots three)
        const dm = st.atk * m, shoot = () => {
          if (!B || B.over) return;
          B.fx.push({ k: 'proj', x0: a.x + 22, y0: a.y - 30, x1: t.x, y1: t.y - 22, t: 0, dur: w.fam === 'bow' || typeof projDur !== 'function' ? 0.25 : projDur(a.weapon), kind: w.fam === 'bow' ? 'arrow' : (typeof projKind === 'function' ? projKind(a.weapon) : 'bolt'),
            cb: () => { const tg = t.dead ? firstEnemy() : t; if (!tg || !B || B.over) return; hitEnemy(tg, dm, i, w.pierce, st.crit, a.weapon); if (w.splash) for (const o of aliveE()) if (o !== tg) hitEnemy(o, dm * w.splash, i, w.pierce, st.crit, a.weapon); done(); } });
        };
        if (i) later(i * 0.1, shoot); else shoot();
      });
    }
  }
  /* Every step of a raid fight (called from tick): the helper swings as often as its hero would, a healer heals your hero. */
  function allyStep(dt) {
    for (const a of B.allies || []) {
      const w = a.w, st = a.st;
      a.swing = Math.max(0, a.swing - dt * swingRate(a.weapon));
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
    drawHero(c, a.id, a.x, a.y, { weapon: a.weapon, armor: a.armor, t: B.t, swing: a.swing, lean: a.draw > 0 ? 1 - a.draw / 0.25 : gatherLean(a, a.weapon), dead: false, hit: 0, dash: WEAPONS[a.weapon].dash ? dashDist(a) : 0 });
  }
  /* The players' names over every hero of a raid fight, drawn after everything else so a boss never hides one (a co-op fight names both players; alone it is your Arena name, or the
     hero's first name before you have one; a friend's helper has its owner's name, a mercenary the hero's first name). Your own is gold, the others green. */
  function drawNames(c) {
    const cp = B.spec.coop, label = (id, x, y, nm, own, off) => {
      const zk = B.zm ? B.zm.z : 1, yy = y - unitTop(id, 70) * (B.zm ? B.zm.hs : 1) - off * zk;
      c.save(); c.translate(x, yy); c.scale(zk, zk); c.translate(-x, -yy); c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#000'; c.strokeText(nm, x, yy); c.fillStyle = own ? '#ffe9a8' : '#8ff0a4'; c.fillText(nm, x, yy); c.restore();
    };
    for (const h of B.heroes) {
      if (h.dead) continue;
      const first = HERO[h.id].name.split(' ')[0], own = !cp || h.id === B.spec.raid.hero;
      label(h.id, h.x, h.y, cp ? (h.id === cp.snaps[0].id ? cp.host : cp.guest) : (save.arena && save.arena.name) || first, own, 22);
    }
    for (const a of B.allies || []) label(a.id, a.x, a.y, a.merc ? HERO[a.id].name.split(' ')[0] : a.name, a.merc, 8);
  }

  /* ---------------------------------- fighting together (live co-op) ---------------------------------- */
  /* Two players fight one boss with their own heroes at the same time. No game server and nothing is streamed during the fight: the host writes a room document (Firestore
     wildlightRaidRooms/host_guest, or the mock) with the boss, the tier, a seed and a snapshot of the host's hero; the guest joins with a snapshot of theirs; then BOTH phones play
     the same fixed-step, seeded fight from those two snapshots (like a duel replay, the save is swapped for a copy where both heroes are as the snapshots say), so both see the
     same boss and the same partner. Skills and passives are off in a co-op fight (they read the player's own save, which would differ), the boss has COOP_HP x the solo health (two heroes without skills do about 1.25x the damage of one hero with skills). The two heroes must
     be different heroes. Bump RAID_VER whenever something that changes the outcome of a raid fight changes (boss numbers, rules); a room with another version cannot be joined. */
  const COOP_HP = 1, COOP_DMG = 1, RAID_VER = 3, INVITE_MIN = 15;
  const roomVer = () => (arena() ? arena().REPLAY_VER : 0) + '.' + RAID_VER;
  const co = { rooms: [], timer: 0, started: {}, note: '', sig: '' };
  const myBackend = () => { const A = arena(); return A && A.backend && save.arena && save.arena.on ? A.backend() : null; };
  const snapOf = id => { const h = save.heroes[id]; return { id, lvl: h.lvl, rb: h.rb || 0, up: h.up, tr: Object.assign({ hp: 0, crit: 0, spd: 0 }, h.tr), weapon: h.weapon, grade: Math.max(0, heroGrade(id)), armor: h.armor, armorG: h.armorG || 0, row: rowOf(id) }; };
  /* A room document comes from another player: only what is plausible is used (like a friend's team in a duel). */
  function cleanRoom(r, me) {
    if (!r || typeof r !== 'object' || !me) return null;
    const b = BOSSES.find(x => x.id === r.boss), hs = cleanSnapTeam(r.hs).slice(0, 1), gs = cleanSnapTeam(r.gs).slice(0, 1), tier = Number(r.tier), host = String(r.host || ''), guest = String(r.guest || ''), idOk = /^[A-Za-z0-9_-]{1,40}$/;
    if (!b || !Number.isInteger(tier) || tier < 0 || tier >= TIERS.length || !Number.isInteger(r.seed) || r.seed < 0 || r.seed >= 4294967296 || !hs.length) return null;
    if (!idOk.test(host) || !idOk.test(guest) || (host !== me && guest !== me) || host === guest) return null;
    const state = ['invited', 'joined', 'go', 'done'].includes(r.state) ? r.state : '', nm = s => (arena().cleanName(s) || 'Friend');
    return { id: host + '_' + guest, host, guest, hostName: nm(r.hostName), guestName: nm(r.guestName), boss: b.id, tier, seed: r.seed, rv: String(r.rv || '').slice(0, 12), hs, gs, state, at: Number(r.at) || 0, go: Number(r.go) || 0, role: host === me ? 'host' : 'guest' };
  }
  const roomLive = r => (r.state === 'invited' || r.state === 'joined') ? Date.now() - r.at < INVITE_MIN * 60000 : r.state === 'go' ? Date.now() - r.go < 90000 : false;
  async function pollRooms() {
    const be = myBackend(); if (!be || B || !be.roomsMine) return;
    let list = [];
    try { list = (await be.roomsMine()).map(r => cleanRoom(r, be.uid)).filter(r => r && r.state); co.note = ''; }
    catch (e) { co.note = (e && e.code === 'permission-denied') ? 'Fighting together is not switched on on the server yet (permission denied).' : ''; }
    co.rooms = list.filter(roomLive);
    for (const r of co.rooms) {
      if (r.role === 'host' && r.state === 'joined' && r.gs.length && r.gs[0].id !== r.hs[0].id && !co.started['go' + r.id + r.seed]) {          // your friend joined: start
        co.started['go' + r.id + r.seed] = 1; try { await be.roomPatch(r.id, { state: 'go', go: Date.now() + 3000 }); } catch (e) { co.note = 'Could not start the fight.'; }
      }
      if (r.state === 'go' && r.gs.length && !co.started[r.id + r.seed] && !B) {
        co.started[r.id + r.seed] = 1; const wait = Math.max(500, Math.min(6000, r.go - Date.now()));
        co.note = 'Starting the fight with ' + (r.role === 'host' ? r.guestName : r.hostName) + '…'; setTimeout(() => { co.note = ''; startCoop(r); }, wait);
      }
    }
    const sig = JSON.stringify(co.rooms.map(r => [r.id, r.state])) + co.note;
    if (sig !== co.sig) { co.sig = sig; if (save.tab === 'raid' && !B) render(); }
  }
  /* While a room is open the rooms are read every 2 s (the invite, the join and the start should feel quick), otherwise every 5 s, and only while the Raid tab is open. */
  function startPolling() { if (!myBackend()) return; if (!co.timer) { const loop = async () => { await pollRooms(); if (save.tab !== 'raid' && !B) { co.timer = 0; return; } co.timer = setTimeout(loop, co.rooms.length ? 2000 : 5000); }; co.timer = 1; loop(); } }
  /* Both phones run this with the same room: the two heroes (front line first) and the seed make the whole fight. */
  function startCoop(room) {
    if (B || !arena()) return;
    const b = bossOf(room.boss), t = room.tier, T = TIERS[t], st = stOf(b), snaps = [room.hs[0], room.gs[0]];
    if (!st || !snaps[0] || !snaps[1] || snaps[0].id === snaps[1].id || room.rv !== roomVer()) { toast('That fight cannot start (different game version?).'); return; }
    const mine = room.role === 'host' ? snaps[0] : snaps[1], order = snaps.slice().sort((x, y) => (x.row === 'back' ? 1 : 0) - (y.row === 'back' ? 1 : 0)).map(s => s.id);          // front line first, the host first among equals
    Promise.all(snaps.map(s => (window.ensureHeroArt ? window.ensureHeroArt(s.id, s.weapon, s.armor) : null))).catch(() => {}).then(() => withRegionArt(st.region, () => {
      if (B) return;
      const restore = arena().enterReplay(snaps);
      try {
        startBattle({ title: `Raid: ${b.name}`, sky: st.sky, enemies: [b.mon], hpMult: 1, power: { hp: T.hp * COOP_HP, dmg: T.dmg * COOP_DMG, arm: T.arm }, bg: st.art || st.id, rec: st.rec, repeatable: false,
          seed: room.seed, restore, fighters: order, coop: { room: room.id, role: room.role, host: room.hostName, guest: room.guestName, snaps }, raid: { boss: b.id, tier: t, hero: mine.id, coop: true } });
      } catch (e) { restore(); throw e; }
    }));
  }

  /* ---------------------------------- the tab ---------------------------------- */
  const ui = { pick: false, pickHelper: false, autoN: 0, autoT: 0, lossRun: 0 };
  /* Auto repeat (save.raid.auto): after EVERY try, won or lost, the next one starts by itself after a short countdown (ui.autoN = automatic tries in this run, ui.lossRun = lost tries in a row). It stops after AUTO_MAX lost tries in a row, when a win opens the next tier (so you can choose), on a retreat, in a co-op raid, when the helper was a friend's hero (one use a day) or when you press Stop. */
  const AUTO_MAX = 20, AUTO_WAIT = 3;
  const clearAuto = () => { clearTimeout(ui.autoT); ui.autoT = 0; };
  function autoTick(n) {
    const el = document.getElementById('raid-auto');
    if (!el || !B || !B.spec.raid || !B.over) return;
    if (n <= 0) { ui.autoT = 0; ui.autoGo = true; actions.raidagain(); return; }
    el.innerHTML = `Auto repeat: try ${ui.autoN + 2} starts in <b>${n}</b> s <button type="button" class="btn small alt" data-act="raidautostop">Stop</button>`;
    ui.autoT = setTimeout(() => autoTick(n - 1), 1000);
  }
  function rewardRows(b, t) {
    const T = TIERS[t], st = stOf(b), best = ((fresh().best || {})[key(b.id, t)]) || { time: 0 };
    const row = left => { const m = payMult(left); return `<div class="rdms"><span>Win with ${left} s left <small class="muted">${Math.round(m * 100)}%</small></span><b>${Math.max(1, Math.round(WIN_TOK * T.tok * m))}</b><span class="muted">${fmt(Math.round((st.repeat.gold || 0) * 0.3 * T.pay * m))} gold</span></div>`; };
    return `<div class="rdlist">${SHOW_LEFT.map(row).join('')}</div>`;
  }
  /* The "Fight together" card: invites you got, the room you started, and your friends with an Invite button. */
  function liveInvites(hero) {
    if (!myBackend()) return '';
    let h = '<div class="card rdco"><h3>Live invites <small class="muted">fight together with a friend</small></h3>';
    const inc = co.rooms.filter(r => r.role === 'guest' && r.state === 'invited'), out = co.rooms.filter(r => r.role === 'host'), wait = co.rooms.filter(r => r.role === 'guest' && r.state !== 'invited');
    h += inc.map(r => { const ok = hero !== r.hs[0].id && tierOpen(r.boss, r.tier) && r.rv === roomVer(), why = r.rv !== roomVer() ? 'a different game version' : !tierOpen(r.boss, r.tier) ? TIERS[r.tier].name + ' is not open for you' : hero === r.hs[0].id ? 'pick another hero than ' + esc(HERO[r.hs[0].id].name.split(' ')[0]) + ' first' : '';
      return `<div class="frow"><div class="afinfo"><b>${esc(r.hostName)}</b><small>invites you: ${esc(bossOf(r.boss).name)} ${TIERS[r.tier].name}, with ${esc(HERO[r.hs[0].id].name.split(' ')[0])} Lv ${r.hs[0].lvl}${why ? ' · ' + why : ''}</small></div><div class="rbtn"><button class="btn primary small" data-act="raidjoin" data-arg="${esc(r.id)}" ${ok ? '' : 'disabled'}>Join with ${esc(HERO[hero].name.split(' ')[0])}</button><button class="btn alt small" data-act="raidleave" data-arg="${esc(r.id)}" aria-label="Decline">✕</button></div></div>`; }).join('');
    h += wait.map(r => `<div class="frow"><div class="afinfo"><b>${esc(r.hostName)}</b><small>you joined, starting…</small></div><div class="rbtn"><button class="btn alt small" data-act="raidleave" data-arg="${esc(r.id)}">Cancel</button></div></div>`).join('');
    h += out.map(r => `<div class="frow"><div class="afinfo"><b>${esc(r.guestName)}</b><small>${r.state === 'invited' ? 'invited, waiting for them to join…' : 'joined with ' + esc(HERO[(r.gs[0] || r.hs[0]).id].name.split(' ')[0]) + ', starting…'}</small></div><div class="rbtn"><button class="btn alt small" data-act="raidleave" data-arg="${esc(r.id)}">Cancel</button></div></div>`).join('');
    if (!inc.length && !wait.length && !out.length && !co.note) return '';
    return h + (co.note ? `<p class="note">${esc(co.note)}</p>` : '') + '</div>';
  }
  function helperPicker(hero) {
    const A = arena(), r = R(), fl = friendList(), cur = r.helper || '';
    const opt = (arg, face, label, sub, on, off) => `<button class="rdhero ${on ? 'on' : ''}" data-act="raidhelper" data-arg="${esc(arg)}" ${off ? 'disabled' : ''}>${face}<span>${label}<small>${sub}</small></span></button>`;
    const r0 = fresh(), t = Math.min(r0.tier || 0, TIERS.length - 1), out = co.rooms.filter(x => x.role === 'host'), live = !!myBackend();
    let h = `<div class="rdpick helper"><p class="fine">Pick who fights beside your hero. A <b>helper</b> cannot be hurt, has no skills and its damage counts for the try; a friend's hero can be borrowed once a day and the friend does not need to be online. Or press <b>Play live</b> to fight together on both phones, each with your own hero (skills off, the boss then has ${fmt(Math.round(bossHp(bossOf(r0.boss), t) * COOP_HP))} health; your friend needs the Raid tab open).</p>`;
    h += `<div class="rdhrow">${opt('', '<span class="face off"><b>–</b></span>', 'Alone', 'no helper', !cur, false)}${opt('merc', heroFace(mercSnap(hero).id), 'Mercenary', 'Lv ' + mercSnap(hero).lvl + ' · any time', cur === 'merc', false)}</div>`;
    h += fl.map(f => { const busy = out.some(x => x.guest === f.uid), shut = !tierOpen(r0.boss, t); return `<div class="rdfriend"><div class="rdfhead"><b>${esc(f.name)}</b>${live ? `<button class="btn primary small" data-act="raidinvite" data-arg="${esc(f.uid)}" ${busy || shut ? 'disabled' : ''} title="${busy ? 'Invite sent' : shut ? esc(TIERS[t].name) + ' is not open for you yet' : 'Fight together live'}">${busy ? 'Invite sent…' : shut ? 'Tier locked' : 'Play live'}</button>` : ''}</div><div class="rdhrow">${teamOf(f).map(s => { const used = usedToday(f.uid, s.id); return opt(f.uid + '|' + s.id, heroFace(s.id), esc(HERO[s.id].name.split(' ')[0]), used ? 'helped today' : 'Lv ' + s.lvl, cur === f.uid + '|' + s.id, used); }).join('')}</div></div>`; }).join('');
    if (!fl.length) h += `<p class="fine">${!A ? '' : A.ui.status === 'loading' ? 'Loading your friends…' : !save.arena.on ? 'Switch on friend duels in the Arena tab to borrow a friend\'s hero.' : A.ui.status === 'error' || A.ui.status === 'guest' ? 'Friends are not available right now.' : 'You have no friends yet. Add some in the Arena tab.'}</p>`;
    return h + '</div>';
  }
  /* The Legendary shop: Raid Tokens buy one Legendary copy of a weapon (phase 1: one per hero; WEAPONS[w].legend is the price). */
  /* ---------------------------------- the friends board ---------------------------------- */
  /* This week's best try per boss and tier, for you and your accepted friends. Your bests are written to Firestore `wildlightRaid/<week>_<uid>` (name and { 'boss:tier': { d: damage share, t: kill time or 0 } })
     after every try and when the Raid tab opens; the friends' documents are read when the tab opens (at most once a minute) and with the Refresh button. Everything read is cleaned (`cleanBest`, names through cleanName). */
  const bd = { rows: [], at: 0, busy: false, sent: '', err: '', week: '' };
  const cleanBest = o => { const out = {}; if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (!/^[a-z0-9]{1,20}:\d$/.test(k) || !v || typeof v !== 'object') continue; const d = Math.max(0, Math.min(1, Number(v.d))), t = Math.max(0, Math.min(RAID_TIME, Number(v.t) || 0)); if (d > 0) out[k] = { d: Math.round(d * 1000) / 1000, t: t > 0 ? Math.round(t * 10) / 10 : 0 }; } return out; };
  const myName = () => { const A = arena(); return (A && A.cleanName((save.arena || {}).name)) || 'Player'; };
  async function publishBoard(force) {
    const be = myBackend(); if (!be || !be.raidPut) return;
    const r = fresh(), best = {}; for (const [k, v] of Object.entries(r.best || {})) best[k] = { d: v.dmg, t: v.time || 0 };
    const clean = cleanBest(best), sig = r.week + '|' + myName() + '|' + JSON.stringify(clean);
    if (!Object.keys(clean).length || (!force && sig === bd.sent)) return;
    bd.sent = sig;
    try { await be.raidPut({ uid: be.uid, week: r.week, name: myName(), best: clean, at: Date.now() }); } catch (e) { bd.sent = ''; bd.err = 'Could not share your best try yet.'; }
  }
  async function loadBoard(force) {
    const be = myBackend(), A = arena(); if (!be || !be.raidGet || bd.busy || !A) return;
    if (!force && Date.now() - bd.at < 60000) return;
    bd.busy = true;
    try {
      const week = fresh().week, fr = A.ui.status === 'ready' ? A.ui.friends : [];
      const rows = await Promise.all(fr.map(f => be.raidGet(f.uid, week).then(d => ({ uid: f.uid, name: A.cleanName(d && d.name) || A.cleanName(f.name) || 'Friend', best: cleanBest(d && d.best) })).catch(() => ({ uid: f.uid, name: A.cleanName(f.name) || 'Friend', best: {}, fail: true }))));
      bd.rows = rows; bd.week = week; bd.at = Date.now(); bd.err = rows.length && rows.every(x => x.fail) ? 'Your friends\' tries could not be read yet.' : '';
    } finally { bd.busy = false; }
    if (save.tab === 'raid' && !B) render();
  }
  function boardHtml(b, t) {
    const head = '<h3>Friends board <small class="muted">this week</small></h3>';
    if (!myBackend()) return `<div class="card rdboard">${head}<p class="fine">Switch on friend duels in the Arena (and sign in) to see how your friends do against the boss this week.</p></div>`;
    const k = key(b.id, t), mine = (fresh().best || {})[k], rows = [];
    if (mine) rows.push({ me: true, name: myName(), d: mine.dmg, t: mine.time || 0 });
    const idle = [];
    for (const f of bd.rows) { const v = f.best[k]; if (v) rows.push({ name: f.name, d: v.d, t: v.t }); else idle.push(f.name); }
    rows.sort((x, y) => ((y.t > 0) - (x.t > 0)) || (x.t > 0 && y.t > 0 ? x.t - y.t : y.d - x.d));
    const line = (x, i) => `<div class="frow rdbrow ${x.me ? 'me' : ''}"><b class="rdrank">${i + 1}</b><div class="afinfo"><b>${esc(x.name)}${x.me ? ' <small class="muted">(you)</small>' : ''}</b><small>${x.t > 0 ? 'Defeated it in ' + fmtT(x.t) : Math.max(1, Math.round(x.d * 100)) + '% of its health'}</small><i class="rdbar"><i class="${x.t > 0 ? 'k' : ''}" style="width:${Math.round(x.d * 100)}%"></i></i></div></div>`;
    const none = !rows.length ? `<p class="fine">${bd.busy ? 'Loading…' : 'Nobody has fought ${esc(b.name)} (${TIERS[t].name}) this week yet. Be the first.'}</p>` : '';
    return `<div class="card rdboard"><div class="row between">${head}<button class="btn alt small" data-act="raidboard" ${bd.busy ? 'disabled' : ''}>Refresh</button></div>${rows.slice(0, 10).map(line).join('')}${none}
      ${idle.length ? `<p class="fine">Not fought yet: ${idle.slice(0, 8).map(esc).join(', ')}${idle.length > 8 ? '…' : ''}.</p>` : ''}${A_none()}${bd.err ? `<p class="fine warn">${esc(bd.err)}</p>` : ''}
      <p class="fine">Your best try of the week for the boss and tier above, against the friends from your Arena. The board starts again every Monday.</p></div>`;
  }
  const A_none = () => { const A = arena(); return A && A.ui.status === 'ready' && !A.ui.friends.length ? '<p class="fine">You have no friends yet: add some in the Arena.</p>' : ''; };
  function shopHtml() {
    const r = fresh(), tok = r.tokens || 0, list = Object.keys(WEAPONS).filter(w => WEAPONS[w].legend).sort((a, b) => HERO_ORDER.indexOf(WIELDER[WEAPONS[a].fam]) - HERO_ORDER.indexOf(WIELDER[WEAPONS[b].fam]));
    const rows = list.map(id => {
      const W = WEAPONS[id], who = HERO[WIELDER[W.fam]], own = save.items[id].reduce((x, y) => x + y, 0), can = tok >= W.legend;
      return `<div class="rdshop">${itemIcon(id, 'sm')}<div class="rdsinfo"><b>${esc(W.name)}</b><small>${esc(who.name.split(' ')[0])} · ${esc(FAMILY[W.fam])} · ${own ? 'you own ×' + own : 'not owned yet'} · crit ${Math.round(W.crit * 100)}%</small><p>${esc(W.desc)}</p></div><button class="btn ${can ? 'good' : 'alt'} small rdbuy" data-act="raidbuy" data-arg="${id}" ${can ? '' : 'disabled'} title="${can ? 'Buy one ' + GRADES[LEGEND_GRADE].name + ' copy' : 'You need ' + (W.legend - tok) + ' more Raid Tokens'}"><span class="rdgem"></span>${W.legend}</button></div>`;
    }).join('');
    const arows = ARMOR_IDS.filter(isRaidArmor).map(a => {
      const A = ARMORS[a], own = armorTotal(a), can = tok >= A.raid;
      return `<div class="rdshop">${itemIcon(a, 'sm')}<div class="rdsinfo"><b>${esc(A.name)}</b><small>${own ? 'you own ×' + own : 'not owned yet'} · HP +${pct0(A.hp)}% · -${pct0(A.dr)}% damage</small><p>${esc(A.desc)}</p></div><button class="btn ${can ? 'good' : 'alt'} small rdbuy" data-act="raidbuyarmor" data-arg="${a}" ${can ? '' : 'disabled'} title="${can ? 'Buy one ' + esc(A.name) : 'You need ' + (A.raid - tok) + ' more Raid Tokens'}"><span class="rdgem"></span>${A.raid}</button></div>`;
    }).join('');
    return `<div class="card rdshopcard"><h3>Legendary shop <small class="muted">${fmt(tok)} Raid Tokens</small></h3>${rows}
      <p class="fine">Each purchase gives one ${GRADES[LEGEND_GRADE].name} copy (find it in the Forge; three copies merge into a Mythic one). Legendary weapons never drop. Their special effects work in stage fights and solo raids; friend duels and live co-op raids use only their damage numbers.</p></div>
      <div class="card rdshopcard"><h3>Raid armor <small class="muted">${fmt(tok)} Raid Tokens</small></h3>${arows}
      <p class="fine">Each purchase gives one copy (find it in the Forge). Three copies of one grade merge into the next grade, +10% stronger each time, as far as you like; damage reduction stops at 50%. Raid armor never drops, and any hero can wear it.</p></div>`;
  }
  /* A short how-it-works card, shown on the Raid tab until the player taps Got it (kept on this device, like the first-time tutorial). */
  const HINT_KEY = 'wl-raidhint';
  const hintOn = () => { try { return localStorage.getItem(HINT_KEY) !== '1'; } catch (e) { return false; } };
  const hintHtml = () => `<div class="card rdhint"><h3>How raids work</h3>
      <ul><li>One hero fights the boss before the clock runs out. Pick a helper or a friend to fight beside them.</li>
      <li>A win pays Raid Tokens: the more time left, the more you get.</li>
      <li>Spend tokens in the shops below. Raid armor never drops: three copies of one grade merge into the next, +10% stronger each time, with no end.</li></ul>
      <button type="button" class="btn primary small" data-act="raidhintok">Got it</button></div>`;
  function view() {
    const r = fresh(), b = bossOf(r.boss), t = Math.min(r.tier || 0, TIERS.length - 1), hero = chosenHero(), T = TIERS[t], k = key(b.id, t), best = (r.best || {})[k];
    const tiers = TIERS.map((x, i) => { const open = tierOpen(b.id, i); return `<button class="rdtier ${i === t ? 'on' : ''}" data-act="raidtier" data-arg="${i}" ${open ? '' : 'disabled'}>${x.name}${open ? '' : ' 🔒'}</button>`; }).join('');
    const heroes = ui.pick ? `<div class="rdpick">${hired().map(id => `<button class="rdhero ${id === hero ? 'on' : ''}" data-act="raidhero" data-arg="${id}">${heroFace(id)}<span>${esc(HERO[id].name.split(' ')[0])}<small>Lv ${save.heroes[id].lvl}</small></span></button>`).join('')}</div>` : '';
    const hp = helperOf(hero);
    const helperSlot = hp ? `<button class="rdhero big" data-act="raidhelperpick">${heroFace(hp.snap.id)}<span>${esc(hp.merc ? HERO[hp.snap.id].name.split(' ')[0] : hp.name)}<small>${hp.merc ? 'Mercenary' : esc(HERO[hp.snap.id].name.split(' ')[0])} · Lv ${hp.snap.lvl} · tap to change</small></span></button>`
      : `<button class="rdhero big" data-act="raidhelperpick"><span class="rdwho"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4"/><path d="M4 21c0-4.6 3.6-7.4 8-7.4s8 2.8 8 7.4z"/></svg></span><span>Choose a helper<small>Fighting alone · tap to choose</small></span></button>`;
    return `<div class="raidview">
      ${hintOn() ? hintHtml() : ''}
      <div class="card rdboss"><div class="row between"><h2>Raid boss</h2><span class="rdtok" title="Raid Tokens: spend them in the shops below"><span class="rdgem"></span>${fmt(r.tokens || 0)} Raid Tokens</span></div>
        <div class="rdart"><img src="${window.monIdleUrl ? window.monIdleUrl(b.mon) : ''}" alt="${esc(b.name)}"><div><h3>${esc(b.name)} <small>${T.name}</small></h3><p class="sub">${esc(b.blurb)}</p>
          <p class="fine">Health ${fmt(bossHp(b, t))} · you have ${RAID_TIME} seconds · made for a hero around power ${T.rec} (yours: ${Math.round(powerLevel(hero))}).</p><p class="fine">${esc(b.weak)}.</p></div></div>
        <div class="rdtiers">${tiers}</div>
        <p class="fine">${best ? `Your best this week: ${best.time > 0 ? 'defeated in ' + fmtT(best.time) : Math.round(best.dmg * 100) + '% of its health'}.` : 'You have not fought it this week.'} Every try starts against a full-health boss, and you can try as often as you like.</p></div>
      <div class="card rdslots"><div class="rdslot"><small>Your hero</small><button class="rdhero big" data-act="raidpick">${heroFace(hero)}<span>${esc((save.arena && save.arena.name) || HERO[hero].name)}<small>${esc((save.arena && save.arena.name) ? HERO[hero].name.split(' ')[0] + ' · ' : '')}Lv ${save.heroes[hero].lvl} · tap to change</small></span></button></div>
        <div class="rdslot"><small>Helper or friend</small>${helperSlot}</div>
        ${heroes}${ui.pickHelper ? helperPicker(hero) : ''}</div>
      <button class="btn primary rdfight" data-act="raidfight">Fight ${esc(b.name)}</button>
      ${liveInvites(hero)}
      <div class="card"><h3>Reward for a win <small class="muted">more time left, more reward</small></h3>${rewardRows(b, t)}
        <p class="fine">Only one hero fights. Skills and passives work as usual. A lost try (time up, your hero falls or you retreat) pays nothing.</p></div>
      ${boardHtml(b, t)}
      ${shopHtml()}
    </div>`;
  }

  /* ---------------------------------- the fight ---------------------------------- */
  function start() {
    if (B) return;
    const r = fresh(), b = bossOf(r.boss), t = Math.min(r.tier || 0, TIERS.length - 1), T = TIERS[t], hero = chosenHero(), st = stOf(b);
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
    if (B.enemies[0]) B.raidHp = B.enemies[0].hp;          // the damage that counts is what was done when the fight ended (a shot still in the air after that lands at a frame-rate dependent moment; in co-op both phones must agree)
    if (B.allies && B.introDone) allyStep(dt);
    const left = Math.max(0, RAID_TIME - B.raidT), el = document.getElementById('battle-title');
    if (el && Math.floor(left * 4) !== B.raidShown) { B.raidShown = Math.floor(left * 4); el.textContent = `Raid: ${bossOf(B.spec.raid.boss).name} · ${fmtT(Math.ceil(left))}`; el.classList.toggle('late', left <= 15); }
    if (left <= 15 && !B.raidWarned && B.introDone) { B.raidWarned = true; snd('rwarn'); }                  // the clock: a low alarm at 15 s, a tick a second for the last 5 s, the enrage at 0
    const sec = Math.ceil(left);
    if (sec <= 5 && sec >= 1 && B.raidTick !== sec) { B.raidTick = sec; snd('rtick', { k: sec }); }
    if (B.raidT >= RAID_TIME) { B.raidTimeout = true; snd('renrage'); endBattle('lose'); }
  }
  function result(rc) {
    if (B.spec.restore) { B.spec.restore(); B.spec.restore = null; }          // a co-op fight ran on a copy of the save: the real one is back before anything is paid
    const sp = B.spec.raid, b = bossOf(sp.boss), t = sp.tier, T = TIERS[t], k = key(b.id, t), r = fresh(), won = B.result === 'win', boss = B.enemies[0];
    const frac = boss ? Math.max(0, Math.min(1, 1 - (!won && B.raidHp != null ? B.raidHp : boss.hp) / boss.maxHp)) : 0, time = won ? Math.max(1, Math.round(Math.min(RAID_TIME, B.raidT || (B.t - B.intro)) * 10) / 10) : 0;
    r.tries = (r.tries || 0) + 1;
    clearAuto();
    const best = r.best[k] = r.best[k] || { dmg: 0, time: 0 };
    best.dmg = Math.max(best.dmg, won ? 1 : frac);
    if (won) best.time = best.time ? Math.min(best.time, time) : time;
    const left = won ? Math.max(0, Math.round((RAID_TIME - time) * 10) / 10) : 0, mult = won ? payMult(left) : 0, st = stOf(b);
    const tokens = won ? Math.max(1, Math.round(WIN_TOK * T.tok * mult)) : 0, gold = won ? Math.round((st.repeat.gold || 0) * 0.3 * T.pay * mult) : 0, lumber = won ? Math.round((st.repeat.lumber || 0) * 0.3 * T.pay * mult) : 0;
    save.gold += gold; save.lumber += lumber; r.tokens = (r.tokens || 0) + tokens;
    if (won) { r.kills = r.kills || {}; r.kills[k] = (r.kills[k] || 0) + 1; }
    if (window.ach) {                                                                  // achievements: counters first, then the check (it saves when something opens)
      ach.count('raidTokens', tokens);
      if (won && t >= 1 && left >= 45) ach.count('raidFast');
      if (won && left <= 3) ach.count('raidClose');
      if (won && B.spec.coop) ach.count('raidCoop');
    }
    const unlock = won && t + 1 < TIERS.length && r.kills[k] === 1 ? TIERS[t + 1].name : '';
    if (window.ach) ach.check();
    persist(true);
    publishBoard();
    const why = won ? 'Boss defeated!' : B.raidTimeout ? 'Time is up' : B.raidRetreat ? 'You retreated' : 'Your hero fell';
    const pct = Math.round((won ? 1 : frac) * 100), hpl = B.helperInfo ? helperLine(B.helperInfo) : '', spent = !!(B.helperInfo && !B.helperInfo.merc), cp = B.spec.coop;
    if (cp) { const be = myBackend(); if (be && be.roomPatch) be.roomPatch(cp.room, { state: 'done', ['r' + (cp.role === 'host' ? 'h' : 'g')]: { w: won ? 1 : 0, p: pct, t: Math.round(time * 10) } }).catch(() => {}); }          // the room remembers how it ended for this phone
    ui.lossRun = won ? 0 : ui.lossRun + 1;
    const wantAuto = !!r.auto && !cp && !spent && !B.raidRetreat && !unlock;
    const autoOn = wantAuto && ui.lossRun < AUTO_MAX, autoStopped = wantAuto && !autoOn, autoPaused = !!r.auto && !!unlock && !cp && !spent;
    if (!autoOn) ui.autoN = 0;
    if (autoStopped) ui.lossRun = 0;
    rc.innerHTML = `<div class="box rescard ${won ? 'win' : 'lose'}"><div class="rhead"><h2 class="rtitle">${why}</h2><p class="rsub2">${esc(b.name)} · ${T.name}</p></div>
      <div class="rbody"><div class="rdres"><div class="rtile"><b>${pct}%</b><small>of its health</small></div><div class="rtile"><b>${won ? fmtT(time) : '-'}</b><small>${won ? 'kill time' : 'no kill'}</small></div><div class="rtile"><b>+${tokens}</b><small>Raid Tokens</small></div></div>
      ${won ? `<p class="note">${fmtT(left)} left on the clock: ${Math.round(mult * 100)}% of the full reward. Win faster to earn more.</p>` : '<p class="note">No reward for a lost try. Beat the boss before the time is up.</p>'}
      ${cp ? `<p class="note">Fought together: ${esc(cp.host)} (${esc(HERO[cp.snaps[0].id].name.split(' ')[0])}) and ${esc(cp.guest)} (${esc(HERO[cp.snaps[1].id].name.split(' ')[0])}).</p>` : ''}${hpl ? `<p class="note">${hpl} fought beside you.${B.helperInfo.merc ? '' : ' That friend\'s hero has helped once today: pick another helper for the next try.'}</p>` : ''}
      <p class="fine">${won ? `+${fmt(gold)} gold, +${fmt(lumber)} lumber` : 'No gold or lumber'}${unlock ? ` · <b>${unlock}</b> is open now` : ''}</p>
      ${autoOn ? '<p class="note rdautonote" id="raid-auto"></p>' : ''}${autoStopped ? `<p class="note">Auto repeat stopped after ${AUTO_MAX} lost tries in a row.</p>` : ''}${autoPaused ? '<p class="note">Auto repeat paused: a new tier is open, choose what to fight next.</p>' : ''}
      <div class="rbtns">${cp ? '' : `<button class="btn primary" data-act="${spent ? 'raidback' : 'raidagain'}">${spent ? 'Choose a helper' : 'Try again'}</button>`}${cp || spent || autoOn ? '' : '<button class="btn alt" data-act="raidrepeat">∞ Repeat</button>'}<button class="btn ${cp ? 'primary' : 'alt'}" data-act="raidback">Back to the Raid</button></div></div></div>`;
    if (window.music) window.music.set('village');
    if (autoOn) autoTick(AUTO_WAIT);
    if (tokens) snd('rtoken', { n: tokens });
    if (unlock) setTimeout(() => snd('fanfare'), 900);                                  // the next tier opened
  }

  /* The friends list comes from the Arena (only when friend duels are on); it is loaded when the Raid tab opens and then at most once a minute. */
  function refreshFriends() { const A = arena(); if (!A || !save.arena || !save.arena.on) return Promise.resolve(); if (A.ui.status === 'ready' && Date.now() - (A.ui.loadedAt || 0) < 60000) return Promise.resolve(); const p = A.refresh(); if (p && p.then) return p.then(() => { if (save.tab === 'raid' && !B) render(); }); return Promise.resolve(); }
  /* Developer helper (mock backend only): a made-up friend invites you. */
  async function devInvite(botId = 'bot-mossy', heroId = 'tavi') {
    const be = myBackend(); if (!be || be.kind !== 'mock') return 'mock backend only';
    const card = await be.card(botId); if (!card) return 'no such bot'; const s = card.defense.find(x => x.id === heroId) || card.defense[0], r = fresh();
    await be.roomPut({ id: botId + '_' + be.uid, host: botId, guest: be.uid, hostName: card.name, guestName: save.arena.name || 'You', boss: r.boss, tier: Math.min(r.tier || 0, TIERS.length - 1), seed: (Math.random() * 4294967296) >>> 0, rv: roomVer(), hs: [s], gs: [], state: 'invited', at: Date.now() });
    return pollRooms();
  }
  Object.assign(actions, {
    raidhintok() { try { localStorage.setItem(HINT_KEY, '1'); } catch (e) { /* ignore */ } snd('tap'); render(); },
    raidboard() { snd('tap'); bd.at = 0; publishBoard(true); refreshFriends().then(() => loadBoard(true)); render(); },
    raidpick() { snd('tap'); ui.pick = !ui.pick; ui.pickHelper = false; render(); },
    raidhero(id) { if (!heroOk(id)) return; R().hero = id; ui.pick = false; snd('tap'); persist(); render(); },
    raidtier(i) { i = Number(i); const r = fresh(); if (!(i >= 0 && i < TIERS.length) || !tierOpen(r.boss || BOSSES[0].id, i)) return; r.tier = i; snd('tap'); persist(); render(); },
    raidhelperpick() { snd('tap'); ui.pickHelper = !ui.pickHelper; ui.pick = false; if (ui.pickHelper) refreshFriends(); render(); },
    raidhelper(arg) {
      arg = String(arg || ''); const hero = chosenHero();
      if (arg !== '' && arg !== 'merc') { const [uid, id] = arg.split('|'); const f = friendList().find(x => x.uid === uid); if (!f || !teamOf(f).some(s => s.id === id) || usedToday(uid, id)) return; }
      R().helper = arg; ui.pickHelper = false; snd('tap'); persist(); render();
    },
    raidbuy(id) {
      const W = WEAPONS[id], r = fresh();
      if (!W || !W.legend || (r.tokens || 0) < W.legend) { snd('nope'); return; }
      r.tokens -= W.legend; save.items[id][LEGEND_GRADE] = (save.items[id][LEGEND_GRADE] || 0) + 1;
      snd('rlegend'); toast(`${W.name} bought. It is in your Forge.`); persist(); render();
    },
    raidbuyarmor(id) {
      const A = ARMORS[id], r = fresh();
      if (!A || !A.raid || (r.tokens || 0) < A.raid) { snd('nope'); return; }
      r.tokens -= A.raid; const it = save.armors[id]; it[0] = (it[0] || 0) + 1;
      snd('rlegend'); toast(`${A.name} bought. It is in your Forge.`); persist(); render();
    },
    raidfight() { snd('tap'); ui.pickHelper = false; clearAuto(); ui.autoN = 0; ui.lossRun = 0; start(); },
    raidauto() { const r = R(); r.auto = !r.auto; ui.autoN = 0; ui.lossRun = 0; clearAuto(); snd('toggle'); persist(); render(); },
    raidrepeat() { if (!B || !B.spec.raid) return; snd('toggle'); R().auto = true; persist(); clearAuto(); ui.autoN = 0; ui.lossRun = 0; ui.autoGo = false; closeBattle(); setTimeout(start, 60); },          // the "∞ Repeat" button of the result screen: turn it on and fight again now
    raidautostop() { const r = R(); r.auto = false; ui.autoN = 0; clearAuto(); snd('tap'); persist(); const el = document.getElementById('raid-auto'); if (el) el.textContent = 'Auto repeat is off.';
      const bt = document.querySelector('.rbtns'); if (bt && bt.querySelector('[data-act="raidagain"]') && !bt.querySelector('[data-act="raidrepeat"]')) { const b = document.createElement('button'); b.className = 'btn alt'; b.dataset.act = 'raidrepeat'; b.textContent = '∞ Repeat'; bt.insertBefore(b, bt.lastElementChild); }          // Stop: the result screen offers the button again
      if (typeof repeatUi === 'function') repeatUi(); },
    async raidinvite(uid) {
      const be = myBackend(), f = friendList().find(x => x.uid === uid); if (!be || !f || !be.roomPut) return;
      const r = fresh(), b = bossOf(r.boss), t = Math.min(r.tier || 0, TIERS.length - 1), hero = chosenHero(); if (!tierOpen(b.id, t)) return;
      const room = { id: be.uid + '_' + uid, host: be.uid, guest: uid, hostName: save.arena.name || 'Friend', guestName: f.name, boss: b.id, tier: t, seed: (Math.random() * 4294967296) >>> 0, rv: roomVer(), hs: [snapOf(hero)], gs: [], state: 'invited', at: Date.now() };
      snd('tap');
      try { await be.roomPut(room); co.note = ''; toast('Invite sent to ' + f.name + '.'); } catch (e) { co.note = 'Could not send the invite: ' + ((e && (e.code || e.message)) || 'error'); }
      pollRooms();
    },
    async raidjoin(id) {
      const be = myBackend(), room = co.rooms.find(x => x.id === id && x.role === 'guest' && x.state === 'invited'), hero = chosenHero();
      if (!be || !room || hero === room.hs[0].id || !tierOpen(room.boss, room.tier) || room.rv !== roomVer()) return;
      snd('tap');
      try { await be.roomPatch(id, { gs: [snapOf(hero)], guestName: save.arena.name || 'Friend', state: 'joined' }); co.note = ''; } catch (e) { co.note = 'Could not join: ' + ((e && (e.code || e.message)) || 'error'); }
      pollRooms();
    },
    async raidleave(id) { const be = myBackend(); if (!be || !co.rooms.some(x => x.id === id)) return; snd('tap'); try { await be.roomDelete(id); } catch (e) { /* the other side may have removed it */ } co.rooms = co.rooms.filter(x => x.id !== id); render(); },
    raidagain() { if (B && B.spec.raid) { clearAuto(); if (ui.autoGo && R().auto) ui.autoN++; else { ui.autoN = 0; ui.lossRun = 0; } ui.autoGo = false; closeBattle(); setTimeout(start, 60); } },
    raidback() { clearAuto(); ui.autoN = 0; ui.lossRun = 0; closeBattle(); actions.tab('raid'); },
  });
  window.wlRaid = { autoOn: () => !!R().auto, toggleAuto() { const r = R(); r.auto = !r.auto; ui.autoN = 0; ui.lossRun = 0; clearAuto(); persist(); return r.auto; }, view, unlocked, start, startCoop, tick, result, drawAlly, drawNames, helperOf, mercSnap, snapOf, cleanRoom, pollRooms, COOP_HP, COOP_DMG, roomVer, devInvite, enter() { fresh(); if (window.ensureRegion) window.ensureRegion('raid'); ui.pickHelper = false; refreshFriends().then(() => { publishBoard(); loadBoard(); }); startPolling(); }, TIERS, BOSSES, RAID_TIME, WIN_TOK, payMult, weekKey, bossHp };
})();
