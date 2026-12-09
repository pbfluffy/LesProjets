---
name: wildlight-balance
description: Check or tune Wildlight Expedition difficulty, drops and rewards by running stepped battle simulations in the browser. Use after changing hero stats, party scaling, monsters, skills, armor, drop rates or farming.
---

Balance is checked by simulation, not by feel. Numbers and targets live in `wildlight-expedition/CLAUDE.md` ("Balanced by simulation..."); update them when you change something.

## Targets
- A regular area leaves about **60% of the party's HP at the recommended level** (`STAGE[id].rec`); a boss fight lasts about 60 s; two or more levels under `rec` usually loses.
- The first two stages are winnable at every party size (1-4 heroes; `partyScale()` multiplies monster HP: 1 / 0.55 / 0.8 / 1 / 1.7 for 0 / 1 / 2 / 3 / 4 heroes; farming gathers `farmMult()`).
- Milo alone beats Pinewood Path; mixed 4-hero parties are about as hard as the old 3-hero party; tank-heavy parties are easier (the reward for hiring them).
- Weapon drop per win about 13% plus pity (`DROP.manual`, `DROP.pity`); farming finds a steady 0.5 gear per hour away (`DROP.autoPerHour`; whole number certain, fraction rolled; 12 for a full day). Armor shares the same roll (about a quarter of drops).
- Boss charges hit the whole party for `CHARGE_SOFT` (15%) of their damage; the Bog King (Toadking) is won at `rec` with about 75% health left.

## Run a simulation (browser pane visible, game loaded, `__wl` available)
```js
const w = __wl, party = ['milo','bren','tavi','iona'], sleep = ms => new Promise(r => setTimeout(r, ms));
async function sim(sid, lvAdd, runs = 4) {
  let wins = 0, hp = [];
  for (let i = 0; i < runs; i++) {
    w.save.hired = party.slice(); w.save.party = party.slice();
    for (const k of Object.keys(STAGE)) w.save.cleared[k] = true;            // every stage reachable
    for (const id of party) w.save.heroes[id].lvl = STAGE[sid].rec + lvAdd;   // weapons stay the starters unless you set them
    w.actions.fight(sid); let t = 0; while (!w.B && t++ < 40) await sleep(100);
    cancelAnimationFrame(w.B.raf); const B = w.B; B.t = B.intro; B.introDone = true;   // skills only run after the intro
    let n = 0; while (!B.over && n++ < 4000) { B.t += 0.05; step(0.05); }              // step() does not advance B.t
    if (B.enemies.every(e => e.dead)) wins++;
    hp.push(Math.round(100 * B.heroes.reduce((a, h) => a + h.hp, 0) / B.heroes.reduce((a, h) => a + h.maxHp, 0)));
    closeBattle();
  }
  return wins + '/' + runs + ' hp ' + hp.join(',');
}
```
- Use 4-6 runs per case, compare the same stage at `rec`, `rec - 1`, `rec - 2`, with and without the thing you changed (armor, a skill, a stat).
- To test one constant, temporarily change its `const` to `let` in `game.js`, reload, set it from the console between runs, then change it back and re-check `node --check`.
- Drops: call `rollManualDrop(STAGE[id])` thousands of times and count weapons vs armor; farming: `save.farm = {stage, since: Date.now() - 24*3600*1000}; claimFarm(true)` returns the found list.
- The sim has no weapon upgrades and uses the starter weapons, so late stages (Rimecrown and later) can show losses at `rec`; compare against a baseline run, do not read the absolute numbers.
- **A party in plain garb loses in seconds** (every hero at 0% health after 7 s is a bad setup, not a finding). A useful fair setup: for each hero `h.lvl = max(rec, T); h.up = T; h.tr = { hp: T, crit: T, spd: T }; h.armor = 'platearmor'; h.armorG = STAGE[sid].dropGrade || 0; save.armors.platearmor[g] = 9; h.weapon = HERO[id].start` with `save.items[start][g] = 1` (others 0), and T about the party power the stage needs (warcamp 14, cinder 12, kinghall 22, drywash 34); judge **party health and fight length**, not wins alone.
- **Before/after of a pace or damage change without reloading**: snapshot the changed objects (`WEAPONS[id].int / hits`) and write the old values back in a helper `setMode(false)`, run the same sim (6 runs per stage, both modes in one script), then `setMode(true)`. The damage per second of a weapon is `sum(hits) / int`; `ATK_SLOW` (all weapons x1.5) and `DASH_MIN_INT` (dash weapons raised to 1.25 s) scale `int` and `hits` together so it does not change.
- **Hard mode** (`HARD`: x2 health, x1.5 damage, x2 rewards, +1 drop grade, needed power x1.65 via `stageNeed`): the Danger meter factor was measured as the lowest party power that wins twice with at least 45% health left, normal vs hard, over 8 stages (median x1.63). Redo that measurement (`need(sid, hard)` loop over T) after changing `HARD` or the monsters.
- **Rebirth** (`rbMult`, `RB_GAIN` 0.5 per rebirth, `save.heroes[id].rb`) is carried by `heroStats`, the Arena `snapshot`/`statsOf` and the raid `snapOf`: a new per-hero stat must be carried in all three.
- Clean up: `closeBattle()`, `localStorage.clear()`.

## Levels, EXP and training (game.js)
- A hero's strength = level (+1% of all stats per level, `lvMult`, up to 100) x training (`trBonus`, each stat capped by the level) x gear. Levels come from EXP (`expWin`, `expNeed`, `FARM_EXP`), training costs gold and lumber (`upCost`). The stage `rec` is "hero power" (`powerLevel`).
- To test a stage at `rec`: set `h.lvl = rec` and train each hero with a greedy loop until `powerLevel(id) >= rec`, buying **hp whenever `1 + trBonus(id, 'hp')` is below `(1 + trBonus(id, 'atk')) * (1 + trBonus(id, 'spd'))`**, else the better of power and haste (training only power and haste fools the meter: a glass cannon has the same sqrt(dps x hp) but dies in seconds). Then compare with the same stage at `rec - 2` and with the pre-change game (copy the old game.js over, reload). Add up the gold of the stages up to `rec` (`firstGold(s)` plus 6 x `s.repeat.gold`) and the training bill (sum of `upCost(t).gold` for t below each hero's trained total): the bill should be 40-60% of it.
- Changing `upCost`: costs grow `e^(0.11 u)`; at 0.125 the late bill was 150% of the income, at 0.105 only 22%.

## Raid boss (raid.js)
- A raid fight is **one hero (plus an optional helper) against one boss for 90 s**; the boss's health and damage come from `TIERS` (x the `MON` numbers; since "Raid boss x10" the hydra has 300 000 health on Normal) and `rec` (the hero power the tier is made for). A co-op fight uses `COOP_HP` / `COOP_DMG` and no skills.
- Rewards (since the "only a win pays" change): a lost try pays nothing; a win pays `WIN_TOK` x the tier's `tok` Raid Tokens and 30% of the boss's repeat gold and lumber x `pay`, times `payMult(timeLeft)` = 0.2 + 0.8 x (time left / 90). Change `WIN_TOK`, `MULT_MIN` and the 0.3 only after checking the clock a kill really takes.
- Simulate with stepped fights (`wildlight-expedition` skill, "Raid tests"). Give heroes the training and gear a real player of that power has, or every fight is lost: `h.up = floor(lvl / 1.6)` and armor, and profiles such as **light** (lvl 50, up 8, training hp/crit/spd 6/4/4, Fine weapon, armor grade 2), **trained** (lvl 70, up 30, 20/15/10, Epic weapon grade 3, armor grade 3) and **heavy** (lvl 100, up 60, 40/30/20, Legendary grade 4, armor grade 4). Since "Levels come from EXP" a level is only +1%, so the profiles are: light (lvl 50, up 15, hp/crit/spd 12/3/3, grade 2), trained (lvl 70, up 28, 25/8/10, grade 3), heavy (lvl 100, up 45, 40/12/20, grade 4; `setProf` sets `h.lvl/up/tr`, `save.items[start][g] = 1`, `armor = 'platearmor'`, `armorG = g`) and the boss numbers are about 1/6 of the old ones (Normal hp 30, dmg 4.2; Hard 88 / 5.3; Nightmare 272 / 7.2): heavy Bren wins Normal in 83 s (Maren 47 s), Hard 37-86%, Nightmare 9-15%; trained Bren 30-38% of Normal. Co-op was not re-run. Change `wlRaid.TIERS[t].hp / .dmg` at runtime to try numbers (the objects are mutable), then write them into raid.js. Re-run these after any change to the boss numbers, `TIERS`, skills or gear and keep the table in CLAUDE.md up to date.
- Monster flags that change a fight's pressure (check each with a sim): `tgt: 'front'`, `hunt` (a flanker aims at the back row), `cleave` / a boss that hits all (`charge`, `breath`, `nova`), `poison`. First-clear gold is halved (`FIRST_GOLD` 0.5) and stage monsters hit 20% harder (`STAGE_DMG`).
