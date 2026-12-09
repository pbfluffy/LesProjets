/* Friend duels ("Arena"): add a friend (code, link or name, they must accept), then press PvP to fight a copy ("ghost") of their Defense Team in an automatic battle.
   Design: design-pvp-arena.md. Pieces: team snapshots and power (no save access needed for a friend), ghost units for the battle engine (game.js treats a ghost as a monster
   that draws a mirrored hero), a backend (Firestore for signed-in players, a local mock for tests and practice), and the Arena tab. */
(function () {
  'use strict';
  const COL = { cards: 'wildlightArena', codes: 'wildlightArenaCodes', dir: 'wildlightArenaDir', links: 'wildlightArenaFriends', duels: 'wildlightArenaDuels', rooms: 'wildlightRaidRooms', raid: 'wildlightRaid' };
  const A = () => save.arena;
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const today = () => new Date().toISOString().slice(0, 10);
  const ADJ = ['Mossy', 'Brave', 'Swift', 'Quiet', 'Golden', 'Misty', 'Ember', 'Frosty', 'Lucky', 'Wild', 'Sunny', 'Stormy', 'Silver', 'Clever', 'Gentle', 'Bold'];
  const ANI = ['Fox', 'Wolf', 'Owl', 'Stag', 'Boar', 'Hawk', 'Bear', 'Toad', 'Hare', 'Otter', 'Raven', 'Badger', 'Lynx', 'Newt', 'Heron', 'Moth'];
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const newName = () => `${pick(ADJ)} ${pick(ANI)} ${100 + Math.floor(Math.random() * 900)}`;       // only the first name: the player can type their own (arenaname)
  /* A name people type (or a friend's name coming from the server): letters of any language, numbers, spaces and . _ ' - only, 20 characters at most.
     Used when a name is typed and before a friend's name goes into a battle title, so a name can never carry markup. */
  const cleanName = s => String(s == null ? '' : s).normalize('NFC').replace(/İ/g, 'I').replace(/[^\p{L}\p{N}\p{M} _.'’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newCode = () => 'WILD-' + Array.from({ length: 4 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
  const normCode = s => { const t = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); const c = t.startsWith('WILD') ? t.slice(4) : t; return /^[A-Z0-9]{4}$/.test(c) ? 'WILD-' + c : ''; };
  const pairId = (a, b) => (a < b ? a + '_' + b : b + '_' + a);

  /* ---------------------------------- teams, stats, power ---------------------------------- */
  /* A snapshot of the player's party (front line first), small enough for a Firestore document. */
  function snapshot() {
    return party().map(id => ({ id, lvl: save.heroes[id].lvl, rb: save.heroes[id].rb || 0, up: save.heroes[id].up, tr: Object.assign({ hp: 0, crit: 0, spd: 0 }, save.heroes[id].tr), weapon: save.heroes[id].weapon,
      grade: Math.max(0, heroGrade(id)), armor: save.heroes[id].armor, armorG: save.heroes[id].armorG || 0, row: rowOf(id) }));
  }
  const defenseTeam = () => (A().locked && A().locked.length ? A().locked : snapshot());
  /* The numbers of a hero from a snapshot (same formulas as heroStats / armorBonus, without reading the save). */
  function statsOf(s) {
    const d = HERO[s.id], lm = lvMult(s.lvl) * rbMult(s.rb), w = WEAPONS[s.weapon] || WEAPONS[d.start], g = Math.max(0, Math.min(GRADES.length - 1, s.grade | 0));
    const lv = k => (k === 'atk' ? s.up : (s.tr || {})[k]) | 0, bon = k => { const b = trPer(s.id, k) * trEff(lv(k)); return k === 'spd' ? Math.min(2, b) : b; };
    const Ar = ARMORS[s.armor] || ARMORS.garb, m = Ar.tier ? GRADES[Math.max(0, Math.min(GRADES.length - 1, s.armorG | 0))].mult : 1, um = (1 + bon('atk')) * GRADES[g].mult;
    return { maxHp: Math.round(d.hp * lm * (1 + Ar.hp * m) * (1 + bon('hp'))), atk: d.atk * lm * um, heal: 14 * lm * um, crit: Math.min(0.8, w.crit + CRIT.perGrade * g + bon('crit')), spd: 1 + bon('spd'), dr: Math.min(0.5, Ar.dr * m), w };
  }
  function powerOf(s) {
    const st = statsOf(s), dps = st.atk * st.w.hits.reduce((a, b) => a + b, 0) * st.spd / st.w.int;
    const raw = 1 + (Math.sqrt(dps * st.maxHp / (1 - st.dr)) / heroP0(s.id) - 1) / 0.12;
    return Math.max(1, raw);          // the same meter as game.js powerLevel (a level is +1% now, so there is no floor at the level)
  }
  const teamPower = team => (team.length ? team.reduce((a, s) => a + powerOf(s), 0) / team.length : 1);
  const lmOf = p => 1 + 0.12 * (p - 1);

  /* A ghost: one hero of a friend's team as a monster-like unit of the battle engine (see game.js: MON[type].ghost, drawn mirrored). */
  function registerGhosts(team) {
    return team.slice(0, 4).map((s, i) => {
      const st = statsOf(s), w = st.w, sh = w.shield || 0, hits = w.hits.reduce((a, b) => a + b, 0), type = 'ghost' + i;
      const hp = Math.round(st.maxHp / ((1 - sh) * (1 - st.dr)));                 // armor and shield become extra health
      const dmg = st.atk * hits * (1 + (w.pierce || 0) * 0.25);                   // splash and spear reach are real hits (game.js strike), not a bonus here
      /* A hero swings every int / spd seconds. A monster waits cd and then winds up, so the two must add up to the same: the ghost attacks as often as the hero it copies. */
      const lead = HERO[s.id].draws && w.ranged ? 0.25 : 0;                       // an archer hero draws for 0.25 s before every shot and does not count down meanwhile (game.js step)
      const period = Math.max(0.15, w.int / st.spd + lead), wind = Math.min(w.ranged ? 0.55 : 0.45, period * 0.45);
      MON[type] = { name: HERO[s.id].name, role: HERO[s.id].role, hp, armor: 0, cd: period - wind, wind, lead, dmg, crit: st.crit, tgt: w.ranged ? 'back' : 'front', scale: 1, row: s.row || HERO[s.id].row, infl: hp / st.maxHp,
        heal: w.heal ? { every: 4, mult: Math.min(0.5, st.heal * (w.healMult || 1) / hp) } : undefined, ghost: { id: s.id, weapon: s.weapon, armor: s.armor, splash: w.splash || 0, behind: w.behind || 0 } };
      MON_CAT[type] = 'orc';
      return type;
    });
  }

  /* Win chance estimate shown in the preview (a rough logistic on the power ratio). Duels use real stats: nothing is scaled. */
  const winChance = (pMe, pFoe) => Math.round(100 / (1 + Math.exp(-5 * Math.log(lmOf(pMe) / lmOf(pFoe)))));

  /* Replays: a duel has a seed (its random rolls) and runs in fixed steps, so the same seed with the same two teams plays out the same way again. Bump REPLAY_VER whenever
     something that changes a duel's outcome changes (hero stats, weapons, armor, the battle rules); replays kept from an older version are then not offered any more. */
  const REPLAY_VER = 5;          // 5: melee weapons wind up before the hit (hitLag), 4: a level is +1% of the stats (no longer +12%) and levels come from EXP
  /* A replay fights with the teams as they were, not as they are now: the save is swapped for a copy where those heroes have the old levels, gear and positions.
     persist() is switched off meanwhile (window.__wlReplay) and closeBattle() calls the returned function to give the real save back. */
  function enterReplay(mine) {
    const real = save, rs = JSON.parse(JSON.stringify(real));
    rs.party = mine.map(s => s.id);
    for (const s of mine) {
      const h = rs.heroes[s.id]; if (!h) continue;
      h.lvl = s.lvl; h.rb = s.rb || 0; h.up = s.up; h.tr = Object.assign({ hp: 0, crit: 0, spd: 0 }, s.tr);
      h.weapon = WEAPONS[s.weapon] ? s.weapon : HERO[s.id].start; h.armor = ARMORS[s.armor] ? s.armor : 'garb'; h.armorG = s.armorG || 0; h.row = s.row;
      const copies = Array(GRADES.length).fill(0); copies[Math.max(0, Math.min(GRADES.length - 1, s.grade | 0))] = 1; rs.items[h.weapon] = copies;                 // the grade the hero used
      if (!rs.hired.includes(s.id)) rs.hired.push(s.id);
    }
    window.__wlReplay = true; save = rs;
    return () => { save = real; window.__wlReplay = false; };
  }
  function startDuel(foe, rp) {                                                    // foe = { uid, name, team }; rp = { seed, mine } to replay a duel that was fought
    if (B) return;
    foe = Object.assign({}, foe, { name: cleanName(foe.name) || 'Friend' });            // the name goes into the battle banner: never markup
    const mine = rp ? rp.mine : snapshot(), seed = rp ? rp.seed : (Math.random() * 4294967296) >>> 0, pMe = teamPower(mine), pFoe = teamPower(foe.team);
    const enemies = registerGhosts(foe.team);
    Promise.all(foe.team.concat(rp ? mine : []).map(s => (window.ensureHeroArt ? window.ensureHeroArt(s.id, s.weapon, s.armor) : null))).catch(() => {}).then(() => { if (!B) withRegionArt('vale', () => {
      if (B) return;
      const restore = rp ? enterReplay(mine) : null;
      try {
        startBattle({ title: rp ? (rp.title || 'Replay: vs ' + foe.name) : 'vs ' + foe.name, sky: ['#2d5a45', '#14301f'], enemies, hpMult: 1, power: { hp: 1, dmg: 1 }, bg: 'path', rec: 1, repeatable: false, seed, restore,
          duel: { uid: foe.uid, foeName: foe.name, foeTeam: foe.team, myTeam: mine, pMe, pFoe, seed, replay: !!rp,
            leftName: rp && rp.leftName, rightName: rp && rp.rightName, title: rp && rp.title } });          // names and title when a defender watches a friend's attack (left side is the attacker)
      } catch (e) { if (restore) restore(); throw e; }
    }); });
  }

  /* ---------------------------------- backends ---------------------------------- */
  /* The shape both backends share. A "link" is { pair, users: [a, b], status: 'pending' | 'friends', requester }. */
  function realBackend() {
    const f = window.cloud && window.cloud.firestore && window.cloud.firestore();
    if (!f || !f.user) return null;
    const { fs, db, user } = f, uid = user.uid, col = n => fs.collection(db, n), dref = (n, id) => fs.doc(db, n, id);
    return {
      kind: 'cloud', uid,
      async publish(card) {
        await fs.setDoc(dref(COL.cards, uid), card);
        await fs.setDoc(dref(COL.dir, uid), { name: card.name, nameLower: card.name.toLowerCase(), code: card.code, photo: card.photo || '' });
        try { await fs.setDoc(dref(COL.codes, card.code), { uid }); } catch (e) { /* the code may exist already (it is ours) */ }
      },
      async unpublish(code) { for (const [n, id] of [[COL.cards, uid], [COL.dir, uid], [COL.codes, code]]) { try { await fs.deleteDoc(dref(n, id)); } catch (e) { /* ignore */ } } },
      async lookupCode(code) { const s = await fs.getDoc(dref(COL.codes, code)); return s.exists() ? s.data().uid : null; },
      async search(prefix) {
        const p = prefix.toLowerCase(), q = fs.query(col(COL.dir), fs.where('nameLower', '>=', p), fs.where('nameLower', '<', p + ''), fs.limit(10));
        return (await fs.getDocs(q)).docs.map(d => ({ uid: d.id, name: d.data().name, code: d.data().code })).filter(x => x.uid !== uid);
      },
      async links() { const s = await fs.getDocs(fs.query(col(COL.links), fs.where('users', 'array-contains', uid))); return s.docs.map(d => Object.assign({ pair: d.id }, d.data())); },
      async request(other) { await fs.setDoc(dref(COL.links, pairId(uid, other)), { users: [uid, other].sort(), status: 'pending', requester: uid, at: Date.now() }); },
      async accept(other) { await fs.updateDoc(dref(COL.links, pairId(uid, other)), { status: 'friends' }); },
      async remove(other) {
        await fs.deleteDoc(dref(COL.links, pairId(uid, other)));
        for (const id of [uid + '_' + other, other + '_' + uid]) { try { await fs.deleteDoc(dref(COL.duels, id)); } catch (e) { /* the other side's document may not be ours to delete */ } }
      },
      async card(other) { const s = await fs.getDoc(dref(COL.cards, other)); return s.exists() ? s.data() : null; },
      /* Raid co-op rooms (raid.js): one document per host and guest, `host_guest`. */
      async roomPut(room) { const doc = Object.assign({}, room); delete doc.id; await fs.setDoc(dref(COL.rooms, room.id), doc); },
      async roomPatch(id, patch) { await fs.updateDoc(dref(COL.rooms, id), patch); },
      async roomDelete(id) { await fs.deleteDoc(dref(COL.rooms, id)); },
      /* Raid friends board (raid.js): one document per week and player, `<week>_<uid>`, readable by the player and by accepted friends. */
      async raidPut(doc) { await fs.setDoc(dref(COL.raid, doc.week + '_' + uid), doc); },
      async raidGet(other, week) { const s = await fs.getDoc(dref(COL.raid, week + '_' + other)); return s.exists() ? s.data() : null; },
      async roomsMine() {
        const [a, b] = await Promise.all([fs.getDocs(fs.query(col(COL.rooms), fs.where('host', '==', uid))), fs.getDocs(fs.query(col(COL.rooms), fs.where('guest', '==', uid)))]);
        return a.docs.concat(b.docs).map(d => Object.assign({}, d.data(), { id: d.id }));
      },
      async duelDocs() {
        const [m, t] = await Promise.all([fs.getDocs(fs.query(col(COL.duels), fs.where('a', '==', uid))), fs.getDocs(fs.query(col(COL.duels), fs.where('b', '==', uid)))]);
        return { mine: m.docs.map(d => d.data()), theirs: t.docs.map(d => d.data()) };
      },
      async recordDuel(other, names, outcome, extra) {
        const id = uid + '_' + other, ref = dref(COL.duels, id);
        let old = { w: 0, l: 0, d: 0 };
        try { const s = await fs.getDoc(ref); if (s.exists()) old = s.data(); }
        catch (e) { /* the rules read a document through its own fields, so reading one that does not exist yet is refused: that means this is the first duel with this friend */ }
        const nd = { a: uid, b: other, aName: names[0], bName: names[1], w: old.w + (outcome === 'a' ? 1 : 0), l: old.l + (outcome === 'b' ? 1 : 0), d: old.d + (outcome === 'draw' ? 1 : 0),
          last: { winner: outcome, hpA: extra.hpA, hpB: extra.hpB, at: Date.now(), seed: extra.seed, ta: extra.ta, tb: extra.tb, rv: extra.rv } };         // seed + both teams: the other side can watch this duel
        for (const k of Object.keys(nd.last)) if (nd.last[k] === undefined) delete nd.last[k];          // Firestore refuses undefined values
        await fs.setDoc(ref, nd);
      },
    };
  }

  /* A local stand-in with three made-up players, for tests (?arenamock=1 or developer mode) and for trying the screens without a friend. */
  function mockBackend() {
    const KEY = 'wl-arena-mock', me = 'me-local';
    const load = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
    const saveDb = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* ignore */ } };
    const lvl = Math.max(3, Math.round(Math.max(...Object.values(save.heroes).map(h => h.lvl)) * 0.9));
    const mk = (ids, L, w, ar) => ids.map((id, i) => ({ id, lvl: L, up: Math.floor(L * 0.4), tr: { hp: Math.floor(L * 0.3), crit: 0, spd: Math.floor(L * 0.2) }, weapon: (w || {})[id] || HERO[id].start, grade: Math.min(4, Math.floor(L / 12)), armor: ar, armorG: Math.min(4, Math.floor(L / 12)), row: HERO[id].row }));
    let db = load();
    if (!db) {
      db = { players: {
        'bot-mossy': { name: 'Mossy Fox 482', code: 'WILD-MOSS', defense: mk(['bren', 'tavi', 'iona'], lvl, {}, 'chainmail') },
        'bot-ember': { name: 'Ember Hare 117', code: 'WILD-EMBR', defense: mk(['milo', 'rook', 'elric', 'maren'], lvl + 4, { rook: 'twindaggers', maren: 'halberd' }, 'leatherarmor') },
        'bot-quartz': { name: 'Silver Owl 905', code: 'WILD-QRTZ', defense: mk(['bren', 'maren', 'tavi', 'iona'], Math.max(2, lvl - 2), { bren: 'great' }, 'platearmor') },
      }, links: {}, duels: {} };
      db.links[pairId(me, 'bot-mossy')] = { users: [me, 'bot-mossy'].sort(), status: 'friends', requester: 'bot-mossy' };
      db.links[pairId(me, 'bot-ember')] = { users: [me, 'bot-ember'].sort(), status: 'pending', requester: 'bot-ember' };
      saveDb(db);
    }
    const commit = () => saveDb(db), mine = () => db.links;
    db.rooms = db.rooms || {}; db.raid = db.raid || {};
    /* The made-up friends have a made-up week against the boss (a fixed share of a hash of the name and week): one has killed it on Normal, the others did part of it. */
    const botWeek = (uid, week) => { let h = 7; for (const c of uid + week) h = (h * 31 + c.charCodeAt(0)) % 9973; const p = db.players[uid], best = {}; for (const b of ['hydra']) { const d0 = 0.25 + (h % 70) / 100; if (h % 3 === 0) best[b + ':0'] = { d: 1, t: 30 + (h % 400) / 10 }; else best[b + ':0'] = { d: Math.round(d0 * 1000) / 1000, t: 0 }; if (h % 5 === 0) best[b + ':1'] = { d: Math.round((0.1 + (h % 40) / 100) * 1000) / 1000, t: 0 }; } return { uid, week, name: p ? p.name : 'Friend', best, at: Date.now() }; };
    /* The made-up friends answer a room: a guest joins with a hero of its team, a host starts the fight once you joined. */
    const botJoin = id => setTimeout(() => { const r = db.rooms[id], p = r && db.players[r.guest]; if (!r || !p || r.state !== 'invited') return; const s = p.defense.find(x => x.id !== r.hs[0].id) || p.defense[0]; r.gs = [s]; r.guestName = p.name; r.state = 'joined'; commit(); }, 2500);
    const botGo = id => setTimeout(() => { const r = db.rooms[id]; if (r && r.state === 'joined') { r.state = 'go'; r.go = Date.now() + 2000; commit(); } }, 1500);
    return {
      kind: 'mock', uid: me,
      async raidPut(doc) { db.raid[doc.week + '_' + me] = JSON.parse(JSON.stringify(doc)); commit(); },
      async raidGet(other, week) { const d = db.raid[week + '_' + other]; if (d) return JSON.parse(JSON.stringify(d)); return String(other).startsWith('bot-') ? botWeek(other, week) : null; },
      async roomPut(room) { db.rooms[room.id] = JSON.parse(JSON.stringify(room)); commit(); if (String(room.guest).startsWith('bot-') && room.host === me) botJoin(room.id); },
      async roomPatch(id, patch) { const r = db.rooms[id]; if (!r) throw new Error('no such room'); Object.assign(r, JSON.parse(JSON.stringify(patch))); commit(); if (patch.state === 'joined' && String(r.host).startsWith('bot-')) botGo(id); },
      async roomDelete(id) { delete db.rooms[id]; commit(); },
      async roomsMine() { return Object.entries(db.rooms).filter(([, r]) => r.host === me || r.guest === me).map(([id, r]) => Object.assign(JSON.parse(JSON.stringify(r)), { id })); },
      async publish(card) { db.players[me] = { name: card.name, code: card.code, defense: card.defense }; commit(); },
      async unpublish() { delete db.players[me]; commit(); },
      async lookupCode(code) { return Object.keys(db.players).find(u => db.players[u].code === code && u !== me) || null; },
      async search(prefix) { const p = prefix.toLowerCase(); return Object.entries(db.players).filter(([u, v]) => u !== me && v.name.toLowerCase().startsWith(p)).map(([u, v]) => ({ uid: u, name: v.name, code: v.code })); },
      async links() { return Object.entries(mine()).filter(([, l]) => l.users.includes(me)).map(([pair, l]) => Object.assign({ pair }, l)); },
      async request(other) { db.links[pairId(me, other)] = { users: [me, other].sort(), status: 'pending', requester: me }; commit(); },
      async accept(other) { db.links[pairId(me, other)].status = 'friends'; commit(); },
      async remove(other) { delete db.links[pairId(me, other)]; delete db.duels[me + '_' + other]; delete db.duels[other + '_' + me]; commit(); },
      async card(other) { const p = db.players[other]; return p ? { name: p.name, code: p.code, defense: p.defense, power: teamPower(p.defense), enabled: true } : null; },
      async duelDocs() { const all = Object.values(db.duels); return { mine: all.filter(d => d.a === me), theirs: all.filter(d => d.b === me) }; },
      async recordDuel(other, names, outcome, extra) {
        const id = me + '_' + other, old = db.duels[id] || { w: 0, l: 0, d: 0 };
        db.duels[id] = { a: me, b: other, aName: names[0], bName: names[1], w: old.w + (outcome === 'a' ? 1 : 0), l: old.l + (outcome === 'b' ? 1 : 0), d: old.d + (outcome === 'draw' ? 1 : 0), last: { winner: outcome, hpA: extra.hpA, hpB: extra.hpB, at: Date.now(), seed: extra.seed, ta: extra.ta, tb: extra.tb, rv: extra.rv } };
        commit();
      },
    };
  }
  const useMock = () => { try { return devMode() || /[?&]arenamock=1/.test(location.search); } catch (e) { return false; } };
  let backend = null;
  const getBackend = () => { const real = realBackend(); if (real) return real; if (useMock()) return backend && backend.kind === 'mock' ? backend : mockBackend(); return null; };

  /* ---------------------------------- state and data ---------------------------------- */
  const ui = { status: 'idle', error: '', friends: [], requests: [], sent: [], recent: [], results: [], query: '', note: '', busy: false, pendingCode: '', loadedAt: 0 };
  const unlocked = () => { try { return devMode() || (!!save.cleared.crossing && hired().length >= 2); } catch (e) { return false; } };
  const fail = e => { ui.status = 'error'; ui.error = (e && e.code === 'permission-denied') ? 'Friend duels are not switched on on the server yet (permission denied).' : 'Could not reach friend duels: ' + ((e && e.message) || 'unknown error'); };

  async function refresh() {
    backend = getBackend();
    if (!backend || !A().on) { ui.status = backend ? 'idle' : 'guest'; draw(); return; }
    ui.loadedAt = Date.now();                                                                // also when it fails: a broken connection is not retried every few seconds
    if (ui.status !== 'ready') { ui.status = 'loading'; draw(); }                            // a refresh of what is already shown does not blink the screen
    try {
      const [links, duels] = await Promise.all([backend.links(), backend.duelDocs()]);
      const others = links.map(l => ({ l, uid: l.users.find(u => u !== backend.uid) }));
      const cards = await Promise.all(others.map(o => backend.card(o.uid).catch(() => null)));
      const rec = {};                                                                        // head to head, from the duel documents of both sides
      for (const d of duels.mine) { const r = rec[d.b] = rec[d.b] || { w: 0, l: 0, d: 0 }; r.w += d.w; r.l += d.l; r.d += d.d; }
      for (const d of duels.theirs) { const r = rec[d.a] = rec[d.a] || { w: 0, l: 0, d: 0 }; r.w += d.l; r.l += d.w; r.d += d.d; }
      ui.friends = []; ui.requests = []; ui.sent = [];
      others.forEach((o, i) => {
        const c = cards[i], name = (c && c.name) || 'Friend';
        if (o.l.status === 'friends') ui.friends.push({ uid: o.uid, name, card: c, rec: rec[o.uid] || { w: 0, l: 0, d: 0 } });
        else if (o.l.requester === backend.uid) ui.sent.push({ uid: o.uid, name });
        else ui.requests.push({ uid: o.uid, name });
      });
      ui.recent = duels.theirs.filter(d => d.last).map(d => {                                  // friends who fought my team (my own duels are in save.arena.hist)
        const l = d.last, ok = Number.isInteger(l.seed) && l.seed >= 0 && l.seed < 4294967296;                    // the other side's data is not trusted: cleaned like a saved replay
        return { who: cleanName(d.aName) || 'Friend', winner: l.winner, at: Number(l.at) || 0, hp: Number(l.hpB) || 0, dir: 'in', seed: ok ? l.seed : null, ta: ok ? cleanSnapTeam(l.ta) : [], tb: ok ? cleanSnapTeam(l.tb) : [], rv: String(l.rv || '').slice(0, 12) };
      }).sort((a, b) => b.at - a.at).slice(0, 5);
      ui.status = 'ready'; ui.loadedAt = Date.now();
    } catch (e) { fail(e); }
    draw();
  }

  async function publishCard() {
    if (!backend || !A().on) return;
    const team = defenseTeam(), card = { code: A().code, name: A().name, defense: team, power: Math.round(teamPower(team) * 10) / 10, updatedAt: Date.now(), enabled: true };
    try { await backend.publish(card); } catch (e) { fail(e); draw(); }
  }

  async function turnOn() {
    backend = getBackend();
    if (!backend) { toast('Sign in with Google (Settings) to duel friends.'); return; }
    if (!A().code) A().code = newCode();
    if (!A().name) A().name = newName();
    A().on = true; persist(true);
    await publishCard();
    await refresh();
    if (ui.pendingCode) { const c = ui.pendingCode; ui.pendingCode = ''; addByCode(c); }
  }
  async function turnOff() {
    A().on = false; persist(true);
    if (backend) { try { await backend.unpublish(A().code); } catch (e) { /* ignore */ } }
    ui.friends = []; ui.requests = []; ui.sent = []; ui.recent = []; ui.status = 'idle'; draw();
  }

  async function addByCode(raw) {
    const code = normCode(raw);
    if (!code) { toast('That does not look like a friend code (like WILD-4K7Q).'); return; }
    if (code === A().code) { toast('That is your own code.'); return; }
    try { const other = await backend.lookupCode(code); if (!other) { toast('No player with that code.'); return; } await sendRequest(other); } catch (e) { fail(e); draw(); }
  }
  async function sendRequest(other) {
    try {
      const old = (await backend.links()).find(l => l.users.includes(other));                  // never overwrite a link that already exists
      if (old) {
        if (old.status === 'friends') toast('You are already friends.');
        else if (old.requester === backend.uid) toast('You already sent that request.');
        else { await backend.accept(other); toast('They had already asked: you are friends now.'); }
        ui.results = []; await refresh(); return;
      }
      await backend.request(other); toast('Friend request sent.'); snd('tap'); ui.results = []; ui.query = ''; await refresh();
    } catch (e) { fail(e); draw(); }
  }

  /* ---------------------------------- screens ---------------------------------- */
  const faces = team => `<span class="afaces">${team.slice(0, 4).map(s => heroFace(s.id)).join('')}</span>`;
  const recText = r => (r.w + r.l + r.d ? `${r.w}-${r.l}${r.d ? '-' + r.d : ''}` : 'no duels yet');
  const ago = t => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
  const powerTxt = p => 'Power ' + Math.round(p);

  /* The last 5 duels, newest first: the ones I fought (kept in the save) and friends who fought my team (from the server), with a row of W / L chips. */
  function lastDuelsCard() {
    const mine = (A().hist || []).map((x, i) => ({ dir: 'out', name: x.foe, win: x.w === 'w', hp: x.hp, at: x.at, idx: i, watch: x.seed != null && x.mine.length && x.ft.length ? (x.v === String(REPLAY_VER) ? 'yes' : 'old') : '' }));
    const theirs = ui.recent.map((x, i) => ({ dir: 'in', name: x.who, win: x.winner !== 'a', hp: x.hp, at: x.at, idx: i, watch: x.seed != null && x.ta.length && x.tb.length ? (x.rv === String(REPLAY_VER) ? 'yes' : 'old') : '' }));       // the attacker is side a
    const list = mine.concat(theirs).sort((x, y) => y.at - x.at).slice(0, 5);
    if (!list.length) return '<div class="card"><h3>Last duels</h3><p class="fine">No duels yet. Press PvP next to a friend, or try the practice duel.</p></div>';
    const chips = list.map(x => `<span class="duelchip ${x.win ? 'w' : 'l'}" title="${x.win ? 'Won' : 'Lost'}">${x.win ? 'W' : 'L'}</span>`).join('');
    const rows = list.map(x => `<div class="frow slim"><div class="afinfo"><b>${x.dir === 'out' ? (x.win ? 'You won' : 'You lost') + ' vs ' + esc(x.name) : esc(x.name) + ' fought your team'}</b><small>${x.dir === 'in' ? (x.win ? 'Your team won' : 'Your team lost') + ' · ' : ''}${x.hp}% health left · ${ago(x.at)}${x.watch === 'old' ? ' · old version' : ''}</small></div>${x.watch === 'yes' ? `<button type="button" class="btn alt small watchbtn" data-act="${x.dir === 'in' ? 'arenawatchin' : 'arenawatch'}" data-arg="${x.idx}" aria-label="Watch this duel">▶ Watch</button>` : ''}<span class="duelchip ${x.win ? 'w' : 'l'}">${x.win ? 'W' : 'L'}</span></div>`).join('');
    return `<div class="card"><div class="row between"><h3>Last duels</h3><span class="duelchips" aria-label="Last results, newest first">${chips}</span></div>${rows}</div>`;
  }
  function view() {
    const a = A(), team = defenseTeam(), mine = teamPower(team);
    let h = '<div class="arenaview">';
    h += `<div class="card arhead"><div class="row between"><h2>Friend duels</h2></div>
      <p class="sub">Add a friend, then press <b>PvP</b> to fight a copy of their team. They don't need to be online.</p>`;
    if (!a.on) {
      h += `<button class="btn primary" data-act="arenaon">${backend || useMock() || (window.cloud && window.cloud.isSignedIn && window.cloud.isSignedIn()) ? 'Setting up friend duels…' : 'Sign in to duel friends'}</button>
        <button class="btn alt" data-act="arenapractice">Practice duel (training team)</button>`;
    } else {
      h += `<div class="mycard"><div><small>Your name</small><b>${esc(a.name)}</b></div><button class="btn alt small" data-act="arenaname">Change name</button></div>
        <div class="mycard"><div><small>Your friend code</small><b class="code">${esc(a.code)}</b></div><div class="rbtn"><button class="btn alt small" data-act="arenacopy">Copy</button><button class="btn alt small" data-act="arenashare">Share link</button></div></div>`;
    }
    h += '</div>';
    if (ui.status === 'error') h += `<div class="card arerr">${esc(ui.error)}<button class="btn alt small" data-act="arenarefresh">Try again</button></div>`;
    if (a.on) {
      const locked = !!(a.locked && a.locked.length), sig = t => t.map(s => [s.id, s.lvl, s.weapon, s.armor, s.row].join()).join('|'), changed = locked && sig(a.locked) !== sig(snapshot());
      h += `<div class="card"><div class="row between"><h3>Your defense team</h3><span class="muted">${powerTxt(mine)}</span></div>
        <div class="drow">${faces(team)}<span class="muted">${locked ? '<b>Locked</b>: friends always meet these heroes' : 'Your current party: it follows your changes'}</span></div>
        <div class="row">${locked
          ? `<button class="btn ${changed ? 'primary' : 'alt'} small" data-act="arenalock">Update to my current party</button><button class="btn alt small" data-act="arenaunlock">Unlock</button>`
          : '<button class="btn alt small" data-act="arenalock">Lock this team</button>'}</div>
        <p class="fine">${locked
          ? (changed ? 'Your party is different now. Friends still fight the locked team until you update it.' : 'Same as your current party.') + ' Unlock to let friends meet whatever party you have.'
          : 'Friends fight your party as it is now, and it changes when you change your party or positions in the Party tab. Lock it to keep this team.'}</p></div>`;
      if (ui.requests.length) h += `<div class="card"><h3>Friend requests</h3>${ui.requests.map(r => `<div class="frow"><div class="afinfo"><b>${esc(r.name)}</b><small>wants to be your friend</small></div><div class="rbtn"><button class="btn primary small" data-act="arenaaccept" data-arg="${esc(r.uid)}">Accept</button><button class="btn alt small" data-act="arenadecline" data-arg="${esc(r.uid)}">Decline</button></div></div>`).join('')}</div>`;
      h += `<div class="card"><h3>Friends${ui.friends.length ? ` <small class="muted">${ui.friends.length}</small>` : ''}</h3>`;
      if (ui.status === 'loading') h += '<p class="fine">Loading…</p>';
      else if (!ui.friends.length) h += '<p class="fine">No friends yet. Add one below, or share your code.</p>';
      h += ui.friends.map(f => { const c = f.card, team2 = (c && c.defense) || [], p = c ? teamPower(team2) : 0;
        return `<div class="frow"><div class="afinfo"><b>${esc(f.name)}</b><small>${c ? powerTxt(p) + ' · ' : ''}${recText(f.rec)}</small>${c ? faces(team2) : '<small>team not available</small>'}</div>
          <div class="rbtn"><button class="btn primary small" data-act="arenapvp" data-arg="${esc(f.uid)}" ${c && team2.length ? '' : 'disabled'}>PvP</button><button class="btn alt small" data-act="arenaunfriend" data-arg="${esc(f.uid)}" aria-label="Remove ${esc(f.name)}">✕</button></div></div>`; }).join('');
      h += `${ui.sent.length ? `<p class="fine">Waiting for: ${ui.sent.map(s => esc(s.name)).join(', ')}</p>` : ''}</div>`;
      h += `<div class="card"><h3>Add a friend</h3><div class="addrow"><input id="arena-q" type="text" inputmode="text" autocomplete="off" placeholder="Friend code or name" value="${esc(ui.query)}" maxlength="30"><button class="btn primary small" data-act="arenaadd">Add</button></div>
        ${ui.results.length ? ui.results.map(r => `<div class="frow"><div class="afinfo"><b>${esc(r.name)}</b><small>${esc(r.code || '')}</small></div><button class="btn primary small" data-act="arenareq" data-arg="${esc(r.uid)}">Add friend</button></div>`).join('') : ''}
        ${ui.note ? `<p class="fine">${esc(ui.note)}</p>` : '<p class="fine">Type a code like WILD-4K7Q, or the start of a name. A friend request has to be accepted.</p>'}</div>`;
      h += lastDuelsCard();
    }
    h += `<div class="card"><h3>Arena Marks</h3><p class="sub"><b>${fmt(a.marks)}</b> marks. The first duel of the day and the first against each friend each day give a few.</p></div>`;
    return h + '</div>';
  }
  function draw() { if (save.tab === 'arena' && typeof render === 'function') { const q = document.getElementById('arena-q'), keep = q && document.activeElement === q; const val = q ? q.value : ''; ui.query = val || ui.query; render(); if (keep) { const n = document.getElementById('arena-q'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } } } }

  /* the PvP preview dialog */
  function previewHtml(p) {
    const mineTeam = snapshot(), pMe = teamPower(mineTeam), pFoe = teamPower(p.team);
    return `<div class="box prbox"><div class="sethead"><h2>PvP</h2><button type="button" class="setx" data-act="arenaclose" aria-label="Close">×</button></div>
      <div class="vsrow"><div class="side"><b>You</b>${faces(mineTeam)}<small>${powerTxt(pMe)}</small></div><div class="vs">vs</div><div class="side"><b>${esc(p.name)}</b>${faces(p.team)}<small>${powerTxt(pFoe)}</small></div></div>
      <p class="note">Both teams fight with their real stats. Estimated win chance: <b>${winChance(pMe, pFoe)}%</b></p>
      <p class="fine">No skills in duels. Nothing in your progress changes, win or lose.</p>
      <div class="stack"><button class="btn primary" data-act="arenafight">Fight</button><button class="btn alt" data-act="arenaclose">Cancel</button></div></div>`;
  }
  function openPreview(foe) {
    closePreview();
    ui.preview = { uid: foe.uid, name: foe.name, team: foe.team };
    const d = document.createElement('div'); d.className = 'result dialog'; d.id = 'arena-preview'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'PvP');
    d.innerHTML = previewHtml(ui.preview); d.addEventListener('click', e => { if (e.target === d) closePreview(); });
    document.body.appendChild(d);
  }
  function closePreview() { const d = document.getElementById('arena-preview'); if (d) d.remove(); }
  function repaintPreview() { const d = document.getElementById('arena-preview'); if (d && ui.preview) d.innerHTML = previewHtml(ui.preview); }

  /* the duel result (game.js calls this from showResult) */
  function duelResult(r) {
    const du = B.spec.duel, won = B.result === 'win', mine = B.heroes, foes = B.enemies;
    const share = us => { const m = us.reduce((a, u) => a + u.maxHp, 0); return m ? Math.round(100 * us.reduce((a, u) => a + (u.dead ? 0 : u.hp), 0) / m) : 0; };
    const hpMe = share(mine), hpFoe = share(foes), outcome = won ? 'a' : 'b';
    const left = du.leftName || 'You', right = du.rightName || du.foeName;
    const vsRow = `<div class="vsrow"><div class="side"><b>${esc(left)}</b><small>${hpMe}% health left</small></div><div class="vs">vs</div><div class="side"><b>${esc(right)}</b><small>${hpFoe}% health left</small></div></div>`;
    if (du.replay) {                                                                       // watching a duel again changes nothing: no marks, no history, no server
      const who = du.leftName ? (won ? left + ' won' : right + ' won') : (won ? 'You won vs ' + du.foeName : 'You lost vs ' + du.foeName);
      r.innerHTML = `<div class="box rescard ${won ? 'win' : 'lose'}"><div class="rhead"><h2 class="rtitle">Replay</h2><p class="rsub2">${esc(who)}</p></div>
        <div class="rbody">${vsRow}<div class="rbtns"><button class="btn primary" data-act="arenawatchagain">Watch again</button><button class="btn alt" data-act="arenaback">Back to the Arena</button></div></div></div>`;
      return;
    }
    if (window.ach) { ach.count('duels'); if (won) ach.count('duelWins'); }
    const a = A(), day = today(); let marks = 0, bonus = [];
    if (a.day !== day) { a.day = day; a.first = false; a.vs = {}; }
    if (du.uid) { if (!a.first) { a.first = true; marks += 3; bonus.push('first duel today +3'); } if (!a.vs[du.uid]) { a.vs[du.uid] = true; marks += 2; bonus.push('first against ' + esc(du.foeName) + ' today +2'); } }
    a.hist = [{ foe: cleanName(du.foeName) || 'Friend', w: won ? 'w' : 'l', hp: hpMe, fh: hpFoe, at: Date.now(), p: du.uid ? 0 : 1, seed: du.seed, mine: du.myTeam, ft: du.foeTeam, v: String(REPLAY_VER) }].concat(a.hist || []).slice(0, 5);        // my last 5 duels, with what a replay needs
    if (marks) a.marks += marks;
    persist(true);
    if (du.uid && backend) backend.recordDuel(du.uid, [a.name || 'You', du.foeName], outcome, { hpA: hpMe, hpB: hpFoe, seed: du.seed, ta: cleanSnapTeam(du.myTeam), tb: cleanSnapTeam(du.foeTeam), rv: String(REPLAY_VER) }).then(() => refresh()).catch(e => { console.warn('Duel result not saved to the server:', e && (e.code || e.message)); });          // the result stays local
    r.innerHTML = `<div class="box rescard ${won ? 'win' : 'lose'}"><div class="rhead"><h2 class="rtitle">${won ? 'Victory!' : 'Defeated'}</h2><p class="rsub2">vs ${esc(du.foeName)}</p></div>
      <div class="rbody">${vsRow}
      ${bonus.length ? `<p class="note">Arena Marks: ${bonus.join(', ')}</p>` : ''}
      <div class="rbtns"><button class="btn primary" data-act="arenarematch">Rematch</button><button class="btn alt" data-act="arenawatchagain">Watch again</button><button class="btn alt" data-act="arenaback">Back to the Arena</button></div></div></div>`;
    if (window.music) window.music.set('village');
  }

  /* ---------------------------------- actions ---------------------------------- */
  const foeOf = uid => { const f = ui.friends.find(x => x.uid === uid); return f && f.card && f.card.defense && f.card.defense.length ? { uid, name: cleanName(f.name) || 'Friend', team: f.card.defense } : null; };
  const practiceFoe = () => {
    const L = Math.max(3, Math.round(Math.max(...Object.values(save.heroes).map(h => h.lvl)) * 0.9));
    const ids = ['bren', 'tavi', 'iona', 'milo'].filter(id => HERO[id]);
    return { uid: '', name: 'Training team', team: ids.map(id => ({ id, lvl: L, up: 0, tr: { hp: 0, crit: 0, spd: 0 }, weapon: HERO[id].start, grade: 0, armor: 'garb', armorG: 0, row: HERO[id].row })) };
  };
  function closeNameDialog() { const d = document.getElementById('arena-name-dialog'); if (d) d.remove(); }
  function openNameDialog() {
    closeNameDialog();
    const d = document.createElement('div');
    d.className = 'result dialog'; d.id = 'arena-name-dialog'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Your name');
    d.innerHTML = `<div class="box"><h2>Your name</h2><p class="note">This is the name your friends see. Letters, numbers and spaces, up to 20 characters.</p>
      <input id="arena-name" class="namein" type="text" maxlength="20" autocomplete="off" autocapitalize="words" spellcheck="false" value="${esc(A().name)}" aria-label="Your name">
      <div class="stack"><button class="btn primary" data-act="arenanamesave">Save</button><button class="btn alt" data-act="arenanamecancel">Cancel</button></div></div>`;
    d.addEventListener('click', e => { if (e.target === d) closeNameDialog(); });
    d.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); actions.arenanamesave(); } else if (e.key === 'Escape') closeNameDialog(); });
    document.body.appendChild(d);
    const inp = d.querySelector('#arena-name'); inp.focus(); inp.select();
  }
  Object.assign(actions, {
    arenaon() { turnOn(); },
    arenaoff() { turnOff(); },
    arenarefresh() { refresh(); },
    arenapractice() { openPreview(practiceFoe()); },
    arenaname() { openNameDialog(); },
    arenanamesave() {
      const inp = document.getElementById('arena-name'), name = cleanName(inp ? inp.value : '');
      if (name.length < 2) { toast('Use at least 2 letters or numbers.'); if (inp) inp.focus(); return; }
      closeNameDialog();
      if (name === A().name) return;
      A().name = name; persist(true);
      publishCard().then(() => { draw(); toast('Name saved.'); });
    },
    arenanamecancel() { closeNameDialog(); },
    arenacopy() { const t = A().code; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Code copied.'), () => toast('Your code: ' + t)); },
    arenashare() {
      const url = location.origin + location.pathname + '?friend=' + encodeURIComponent(A().code), text = `Duel me in Wildlight Expedition! My friend code is ${A().code}`;
      if (navigator.share) navigator.share({ title: 'Wildlight Expedition', text, url }).catch(() => {}); else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Invite link copied.'), () => toast(url)); else toast(url);
    },
    arenalock() { const again = !!(A().locked && A().locked.length); A().locked = snapshot(); persist(true); publishCard().then(draw); toast(again ? 'Locked team updated.' : 'Defense team locked.'); },
    arenaunlock() { A().locked = null; persist(true); publishCard().then(draw); toast('Friends will meet your current party.'); },
    arenaadd() {
      const q = (document.getElementById('arena-q') || {}).value || ui.query; ui.query = q.trim(); ui.results = []; ui.note = '';
      if (!ui.query) return;
      if (normCode(ui.query) && /^(wild)?-?[a-z0-9]{4}$/i.test(ui.query.replace(/\s/g, ''))) { addByCode(ui.query); return; }
      backend.search(ui.query).then(res => { ui.results = res; ui.note = res.length ? '' : 'No player with a name starting like that.'; draw(); }).catch(e => { fail(e); draw(); });
    },
    arenareq(uid) { sendRequest(uid); },
    arenaaccept(uid) { backend.accept(uid).then(() => { toast('You are friends now.'); refresh(); }).catch(e => { fail(e); draw(); }); },
    arenadecline(uid) { backend.remove(uid).then(refresh).catch(e => { fail(e); draw(); }); },
    arenaunfriend(uid) { const f = ui.friends.find(x => x.uid === uid); if (f && confirm('Remove ' + f.name + ' from your friends?')) backend.remove(uid).then(refresh).catch(e => { fail(e); draw(); }); },
    arenapvp(uid) { const foe = foeOf(uid); if (foe) openPreview(foe); else toast('Their team is not available right now.'); },
    arenaclose() { closePreview(); },
    arenafight() { const p = ui.preview; closePreview(); if (p) startDuel(p); },
    arenawatchagain() {                                                                   // the same fight again: same seed, same two teams as they were
      const du = B && B.spec.duel; if (!du) return;
      const foe = { uid: du.uid, name: du.foeName, team: du.foeTeam }, rp = { seed: du.seed, mine: du.myTeam, leftName: du.leftName, rightName: du.rightName, title: du.title };
      closeBattle(); setTimeout(() => startDuel(foe, rp), 60);
    },
    arenawatchin(i) {                                                                     // a friend's attack on my team: the attacker's team (left) against mine (right)
      const x = ui.recent[Number(i)];
      if (!x || x.seed == null || !x.ta.length || !x.tb.length || x.rv !== String(REPLAY_VER)) { toast('This duel cannot be watched.'); return; }
      startDuel({ uid: '', name: 'Your team', team: x.tb }, { seed: x.seed, mine: x.ta, leftName: x.who, rightName: 'Your team', title: 'Replay: ' + x.who + ' vs your team' });
    },
    arenawatch(i) {                                                                       // from the Last duels list
      const h = (A().hist || [])[Number(i)];
      if (!h || h.seed == null || !h.mine.length || !h.ft.length || h.v !== String(REPLAY_VER)) { toast('This duel cannot be watched again.'); return; }
      startDuel({ uid: '', name: h.foe, team: h.ft }, { seed: h.seed, mine: h.mine });
    },
    arenarematch() { if (B && B.spec.duel) { const du = B.spec.duel; const foe = { uid: du.uid, name: du.foeName, team: du.foeTeam }; closeBattle(); setTimeout(() => startDuel(foe), 60); } },
    arenaback() { closeBattle(); actions.tab('arena'); },
  });

  /* ---------------------------------- boot ---------------------------------- */
  function init() {
    const m = /[?&]friend=([^&#]+)/.exec(location.search);
    if (m) { ui.pendingCode = decodeURIComponent(m[1]); try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ } setTimeout(() => toast('Friend invite found: open the Arena tab to add ' + ui.pendingCode + '.'), 2500); }
  }
  /* No separate "turn on" step: opening the Arena tab while signed in switches friend duels on (the card with the name and code is published then). Signed out, the card still offers "Sign in". */
  function enter() { if (!A().on && getBackend()) { turnOn(); return; } if (!ui.loadedAt || Date.now() - ui.loadedAt > 4000) refresh(); else draw(); }
  /* New friend requests and duels against my team arrive while the Arena tab is open or the game is in the background: look again every 20 s while the tab is showing,
     and as soon as the game comes back to the front. */
  const watching = () => save && save.tab === 'arena' && !document.hidden && A() && A().on && !B && !ui.busy;
  setInterval(() => { if (watching() && Date.now() - ui.loadedAt > 18000) refresh(); }, 5000);
  document.addEventListener('visibilitychange', () => { if (watching() && Date.now() - ui.loadedAt > 4000) refresh(); });
  window.wlArena = { view, refresh, enter, unlocked, startDuel, duelResult, snapshot, teamPower, statsOf, registerGhosts, enterReplay, REPLAY_VER, cleanName, backend: () => { backend = getBackend(); return backend; }, ui, init, normCode, requests: () => ui.requests.length, _backends: { mock: mockBackend } };
  document.addEventListener('DOMContentLoaded', init);
  if (document.readyState !== 'loading') init();
})();
