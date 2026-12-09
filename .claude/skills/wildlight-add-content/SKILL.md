---
name: wildlight-add-content
description: Checklist for adding a hero, weapon, armor, hero skill, monster or stage to Wildlight Expedition, listing every file and table that must change together. Use when adding any new game content.
---

Always copy the closest existing entry and follow it; read the matching CLAUDE.md section. After adding, run `wildlight-balance` simulations and the checks in the `wildlight-expedition` skill (phone size, no 404s, old saves still load).

## Weapon (drop-only; every hero uses weapons of their own family)
1. `WEAPONS` in `game.js`: `name`, `fam`, `hits` (damage shares per attack), `int` (seconds between attacks), flags (`pierce`, `shield`, `healMult`, `splash`, `behind`, `ranged`, `pose` = nearest existing picture, `starter`), `desc`; its crit in `WEAPON_CRIT`.
2. Item icon `assets/items/<id>.png` (256x256). Hero pictures `assets/heroes/<hero>-<id>-idle.webp` and `-attack.webp`; add the id to `HERO_FILES` in `sprites.js` (until the pictures exist `pose` makes the game use the nearest one).
3. Movement: a melee weapon without its own swing pictures gets a wind-up from `MELEE_CLASS` / `MELEE` in `game.js` (blade, thrust, punch or heavy: by its id, its `like` or its family; check `meleeTiming(id)` is not null) and `MPAR` in `sprites.js`; a short weapon (`dash: true`) goes in `DASH` in `motion()` (its `int` is raised to `DASH_MIN_INT` 1.25 s automatically, with `hits` scaled by the same ratio, so write it in the old quick rhythm and check `hits` / `int` at runtime), a weapon with swing pictures in `SEQ` / `HAND_EXTRA`; an extra wind-up (`W`) or impact (`I`) picture and its three armor layers go in `SWING_PIC` (`sprites.js`); the hit lands at `hitLag(id)` and the swing lasts `1 / swingRate(id)`.
4. Drops: add `[id, weight]` to the `drops` of the stages that should give it (about 13% of won fights drop something; chips and Forge text are generated).
5. Sounds: synth entries in `SWING` / `IMPACT` (and `CAST` for ranged or magic) in `sfx.js` and a recorded mapping in `SMP` (and the weapon's swing group in `SWG`).
6. Docs: weapon list in CLAUDE.md.

## Armor
1. `ARMORS` in `game.js` (`name`, `tier`, `hp`, `dr`, `desc`; damage reduction is capped at 50%) and its `ARMOR_DROPS` entries per stage.
2. Icon `assets/items/<id>.png`; layers `assets/armor/<hero>-<id>-<weapon>-<pose>.webp` for every hero picture of all 9 heroes (see `wildlight-art`: since v66 a layer covers the whole body, the top AND the legs or skirt and feet, one layer per hero picture); add the id to `ARMOR_TIERS` in `sprites.js`. A **raid armor** (`raid: <token price>` in `ARMORS`, bought in the Raid tab, grades +10% each without end: `armGrade`, `armTop`, `armRow`) borrows an older tier's layers and icon with `look`, `tint` and `iconFilter` until it has pictures; use `armGrade(a, g)` / `armTag(a, g)` instead of `GRADES[g]` for any armor stat or label.
3. Saves: `newSave` / `hydrate` / `sanitizeArmor` already handle any id in `ARMOR_IDS`; check that an old save without it loads.

## Hero (the cast is 8 now: starter Milo + 7 hires)
1. `HERO` (`hire` cost, `name`, `role`, `family`, `start` weapon, `row` front/back, `tank`, `draws`, `hp`, `atk`, `blurb`), `HERO_ORDER`, `HERO_ACCENT`; a new weapon `family` also needs `FAMILY`, `FAMILY_PLURAL` and a `WIELDER` (derived from the hero list).
2. Pictures for each weapon (+ `assets/meta.json` entry, `HEIGHT`, `PHASE`, `HERO_FILES`, `IDLE` posture in `sprites.js`), armor layers, the plain fallback in `art.js drawHero`.
3. Two skills in `skills.js` (levels 3 and 10): `SKILLS`, `ICON`, `TAG`, `wants()` for Auto, the cast and its effects, bar colour from `HERO_ACCENT`; sounds `skill_*`.
4. Camp / party UI is generic; the party fights up to `MAX_PARTY` (4). Recheck `partyScale()` if the number of fighters changes.

## Hero skill
`SKILLS` (hero, name, lvl 3 or 10, cd, mult, desc), `ICON` (24x24 SVG paths), `TAG` (short effect shown on the button), the cast code + its effect kinds in `skills.js`, `wants()` conditions for Auto, `skill_<id>` sounds in `sfx.js`, the keys 1-8 follow the party order. Timers that persist (`B.haste`, `e.stun`, `h.guard`) are ticked in `skillsStep`.

## Monster or stage
- Monster: `MON` (`hp`, `armor`, `cd`, `wind`, `dmg`, `tgt` front/back, `scale`, `boss`, `charge`; tricks `heal`, `rage`, `cry` (see CLAUDE.md, Goblin Warrens), also `MON_CAT` / `MON_MAT` for sounds and `HEIGHT` in sprites.js), pictures `assets/monsters/<id>-idle|attack.webp`, `assets/meta.json`, `REGION_ART` in `sprites.js` (so it loads with its region), sounds for its voice and attack in `sfx.js`.
- Stage: `STAGES` entry (`req`, `enemies` + `waves` for 1-2 heroes, `drops`, `dropGrade`, `farm`, `first` rewards, `power`, `rec`, `sky`), background `assets/bg/<id>.jpg`, `LAYOUT` for new enemy counts, `REGIONS` if it opens a region; run `wildlight-balance`. A bonus region after the ending (like Wildlight Reach) is a `REGIONS` entry with `bonus: true`, kept out of `STORY_REGIONS`; stages come from `SEVEN` + `NEW_STAGES` (interpolated rewards, hand-set `power`), plus `REGION_ART`, `REGION_MAP`, `regionArt` and `HEIGHT` entries in sprites.js. Tune `power` by simulation against the `eventedge` baseline (see CLAUDE.md "Wildlight Reach").

## Raid boss
1. `MON` entry like the hydra (`boss: true`, `scale`, `charge`, tricks) in game.js; its optional `zoom: { phone, desk, hero }` makes a very large boss fit (see CLAUDE.md "The Hydra four times bigger": `phone` and `desk` are how many times the world is shrunk, `hero` is how much bigger the heroes are drawn); `MON_CAT` / `MON_MAT` for sounds.
2. `BOSSES` in raid.js: `{ id, name, mon, region: 'raid' (or `stage` to borrow a stage's arena), bg, sky, rec, repeat: { gold, lumber }, blurb, weak }`; `stOf(b)` builds the stage fields; `fresh()` moves a saved `raid.boss` that no longer exists to the first boss and lowers a locked saved tier.
3. Pictures: `assets/monsters/<id>-idle|attack.webp` (boss canvas about 1040 x 640, a very wide body: give the HEIGHT of its tallest head), the arena `assets/bg/<bg>.jpg` (1200 x 800, open lower 40%), `assets/meta.json` entry, `HEIGHT` in sprites.js and `REGION_ART.raid = { mon: [...], bg: [...] }`; look at it in a raid fight on a phone and on desktop and tune `HEIGHT`, meta `feetX` (a larger `feetX` moves the picture left) and `zoom` until the whole boss fits in both poses.
4. Run `wildlight-balance` ("Raid boss"), then update CLAUDE.md.

## Always
Update `wildlight-expedition/CLAUDE.md` (the tables above are described there), the PR body, and `artUrls()` coverage for new files (sprites.js builds it from the tables, so new pictures normally appear automatically).
