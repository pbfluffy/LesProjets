# Wildlight Expedition: seven new regions ("Beyond the Warlord")

Status: design only, nothing built. Needs the owner's pick of the open questions in section 8 before work starts.

## 1. Where the game stands
- 6 regions x 5 stages (boss fifth), recommended hero level (`rec`) 1 to 37. Last region: Orc Highlands, boss Orc Warlord, `rec` 37.
- Monster tricks so far: charge (bosses), heal (goblin shaman), war cry (goblin king, orc warlord), rage (orc berserker).
- Top gear already reached: Legendary grade (x2.3) and plate armor, which drop from the Highlands on. **Nothing is left to chase after the Warlord**, so the new regions also need a reason to keep going (section 5).
- Levels have no cap; training cost grows 8% per level from 40 on, so the long road is already priced in.

## 2. The road: seven regions, 35 stages, `rec` 39 to 79
Same shape as the old regions: 5 stages, the boss is the fifth and lights the region's watchtower, the next region opens when it falls. `rec` rises by 1 per stage with a gap of 2 between regions (the old pattern).

| # | Region | Look | `rec` | Boss | New trick |
|---|--------|------|-------|------|-----------|
| 7 | **Sunscorch Dunes** | desert, dunes, ruined obelisks | 39-43 | Sand Tyrant (giant sandworm) | poison, burrow |
| 8 | **Stormcoast** | cliffs, wrecks, crashing surf | 45-49 | Tidal Kraken | drench (slow) |
| 9 | **Gravewood** | dead trees, fog, old graveyards | 51-55 | The Hollow Lich | rise again, summon |
| 10 | **Amethyst Deep** | glowing crystal caverns | 57-61 | Prism Colossus | crystal shield with reflect |
| 11 | **Clockwork Foundry** | brass factory, steam, gears | 63-67 | Iron Warden | plating and overheat |
| 12 | **Wyrmspire** | black spires, dragon nests, embers | 69-73 | Elder Wyrm | fire breath on the whole party |
| 13 | **Starfall Rift** | floating islands, void, falling stars | 75-79 | The Hollow Star | silence |

The colour of each region is distinct from the six before (Vale green, Mire teal, Frost blue, Ember red, Warrens olive, Highlands rust): Dunes gold, Stormcoast slate and sea-green, Gravewood grey-violet, Amethyst purple, Foundry brass and copper, Wyrmspire black and crimson, Rift deep indigo with white.

## 3. Regions in detail
Each region has 3 regular monsters and a boss (28 new monsters). Roles use the old words (pack melee, armored melee, ranged, healer). Stage packs show who stands in front.

### 7. Sunscorch Dunes
Monsters: **Sand Jackal** (pack melee, fast), **Dune Scorpion** (armored melee, *poison*: each hit adds a poison stack, 3 stacks max, ticks for 4 s), **Dust Wraith** (plain ranged attacker, so the region starts gently), **Sand Tyrant** (boss, *burrow*: every ~9 s it digs under for 2 s and cannot be hit, then erupts on the back line).
1. **Dry Wash** (39): jackals, jackals, wraith.
2. **Obelisk Row** (40): scorpion, jackal, jackal, wraith.
3. **Glass Flats** (41): scorpion, scorpion, wraith.
4. **Buried Gate** (42): jackals x3, scorpion.
5. **Sand Tyrant's Pit** (43, boss): Tyrant, two jackals (they return after each burrow).

### 8. Stormcoast
Monsters: **Brine Crab** (armored melee), **Gull Raider** (pack melee, fast, flies), **Siren** (ranged back-line, *drench*: her hit slows the hero's attack speed by 25% for 4 s), **Tidal Kraken** (boss, tentacles hit two heroes at once, *drench* on every hit).
1. **Wreck Beach** (45), 2. **Lighthouse Stair** (46), 3. **Smugglers' Cove** (47), 4. **Tide Cave** (48), 5. **Kraken's Maw** (49, boss).
Stage mix: crabs in front, sirens behind from stage 2; stage 4 is gulls and sirens only (fast and fragile).

### 9. Gravewood
Monsters: **Bone Walker** (pack melee, *rise again*: comes back once at 30% health after 3 s), **Wailing Ghost** (ranged, its hits ignore half of the hero's armor damage reduction), **Grave Knight** (heavy tank, armor 5), **The Hollow Lich** (boss, *summon*: raises two Bone Walkers at 70% and 35% health, a skill phase you can see coming).
1. **Cold Lanterns** (51), 2. **Crooked Chapel Yard** (52), 3. **Hollow Crypt** (53), 4. **Bone Orchard** (54), 5. **Lich's Mausoleum** (55, boss).
Design note: the Bone Walkers make AoE and splash weapons (sunfist, whirlwind, meteor) shine against this region.

### 10. Amethyst Deep
Monsters: **Geode Beetle** (armored melee), **Glow Bat** (pack melee, fast), **Crystal Golem** (heavy tank, *crystal shield*: starts with a shield worth 25% of its health that reflects 15% of the damage taken while it stands), **Prism Colossus** (boss, crystal shield again at 66% and 33%, *charge* as the old bosses).
1. **Glowvein Entry** (57), 2. **Echoing Hall** (58), 3. **Mirror Lake** (59), 4. **Geode Cathedral** (60), 5. **Prism Heart** (61, boss).
Design note: this is where Piercing weapons (rapier, spear, `pierce`) matter; the shield is the new puzzle (burst it, then kill).

### 11. Clockwork Foundry
Monsters: **Cog Drone** (pack melee), **Steam Archer** (ranged), **Bolt Crusher** (heavy tank, *plating*: armor x2 for 5 s, then it vents, stands still for 1.5 s and takes +30% damage), **Iron Warden** (boss, plating and a 4-hit stomp combo).
1. **Scrap Gate** (63), 2. **Boiler Hall** (64), 3. **Gear Walk** (65), 4. **Assembly Line** (66), 5. **Warden's Forge** (67, boss).
Design note: a timing region; players with burst skills (Hard Swing, Piercing Shot) are rewarded for waiting for the vent.

### 12. Wyrmspire
Monsters: **Ash Whelp** (pack melee, flies), **Drake Guard** (armored melee), **Ember Seer** (ranged, heals dragons a little like the goblin shaman), **Elder Wyrm** (boss, *fire breath*: a 1.5 s warning, then every hero takes 35% of the boss's attack damage; every 12 s).
1. **Scorched Stair** (69), 2. **Nest Ledge** (70), 3. **Bone Bridge** (71), 4. **Hoard Cavern** (72), 5. **Wyrm's Roost** (73, boss).
Design note: the party-wide breath is the first thing that threatens a healer-less team; Ironguard / Bulwark get a real job.

### 13. Starfall Rift
Monsters: **Void Wisp** (ranged), **Rift Stalker** (pack melee, *blink*: swaps to the back line target once a fight), **Star Warden** (armored tank, *silence*: its hit stops one hero's skills for 4 s), **The Hollow Star** (boss, silence on the whole party at 50% health, *charge*, *fire breath*-style nova at 25%).
1. **Shattered Landing** (75), 2. **Falling Garden** (76), 3. **Mirror Bridge** (77), 4. **Event Edge** (78), 5. **The Hollow Star** (79, boss).
Design note: the final region uses every old trick once (silence being new), so it reads as the exam.

## 4. How the monsters are built (engine work)
Existing: `charge`, `heal`, `cry`, `rage`. New fields on `MON`, each a few lines in the battle step in `game.js` (`step`, `hurt`, `enemyAct`):
- `poison: {stacks, dur}` on hero (`h.poison`), ticked in `step`; cleared at the end of the fight.
- `burrow: {every, dur}`: `e.untargetable` for `dur`, then hits `tgt: 'back'`.
- `drench: {dur, slow}`: `h.slowUntil`, applied in `fireHero` interval.
- `rise: {at, delay}` and `summon: {at: [..], mon, n}`: spawns follow the existing `LAYOUT` (4 max alive on screen, the stage's wave table already allows up to 4).
- `shield: {hpShare, reflect}` on enemy; shown with the same dome art the heroes' Iron Guard uses.
- `plate: {armorMult, dur, vent, ventBonus}`.
- `breath: {every, wind, share}` reuses the charge telegraph (wind-up bar), hits all heroes.
- `silence: {dur}` stops `skillsStep` casting for that hero (Auto and manual both show the button greyed with a short timer).
Each is visible (small icon over the monster or hero while it lasts) so the player can read the fight. Recorded in the `wildlight-expedition` CLAUDE.md like the goblin and orc tricks.
Duel replays do not use stage monsters, so `REPLAY_VER` stays at 3; hero code paths change only for poison / slow / silence, which are only applied by stage monsters.

## 5. Gear and rewards: so there is something to chase
- **Mythic grade** (built in the engine PR, no art needed): `GRADES` has a sixth entry (x2.9, pink); three Legendary copies merge into one Mythic. Regions 7 to 9 drop Legendary (`dropGrade` 4), regions 10 to 13 drop Mythic directly (`dropGrade` 5); an old save loads unchanged. (Alternative: no new grade, only the new levels and monsters.)
- **No new armor tier.** Plate stays the top: armor layers are 185 pictures per tier (every hero, every weapon pose), which is too much to redo, and plate already reaches the 50% reduction cap with Mythic grade (plate dr 0.10 x 2.9 = 0.29 per hero before other bonuses).
- Rewards (farm / first clear / repeat) are extrapolated log-linearly from the last regular stages by the existing `NEW_STAGES` generator in `game.js`, so no table is typed by hand; first-clear and repeat for bosses follow the old ratio.
- Weapon drop tables: every stage keeps the whole weapon list (WAVE2 already adds the second-wave weapons from Hollow Run on); no new weapons are needed for the road.
- A **"Wanderer's trophy" per boss** (cosmetic, item list only): optional, skipped unless the owner wants it.

## 6. Art to make (all new pictures, with Codex; nothing existing changes)
| Item | Count | Notes |
|------|-------|-------|
| Region maps `assets/map/<region>.jpg` | 7 | same size as `mire.jpg`; five signposts and the tower position are measured after |
| Stage backgrounds `assets/bg/<stage>.jpg` 1200x800 | 35 | one per stage |
| Monsters `assets/monsters/<id>-idle|attack.webp` | 28 x 2 = 56 | 21 regular (height 512) and 7 bosses (height 640) |
| Trick icons (poison, slow, silence, shield...) | about 8 | small 64x64 status icons over a hero or monster |
| Shield / breath / burrow effects | about 6 | painted effect pictures like `assets/fx/` |
| Item icons (Mythic grade) | 0 | the grade is a colour |

Total about 106 pictures; at the pace of the earlier briefs that is 4 or 5 Codex runs in parallel, one per region (or two regions per run), each about 30 to 60 minutes. Sounds: a voice and an attack per new monster use the existing recorded groups (`SMP` in `sfx.js`) with new mappings; no new recordings are needed.

## 7. Build plan (so the game stays playable the whole time)
One PR per region, in road order; each PR is complete and balanced on its own.
1. **Engine PR**: the new tricks, the Mythic grade and the status icons, tested with test monsters; `REGIONS` / `SEVEN` / `NEW_STAGES` / `MON_CRIT` / `REGION_ART` ready to take regions. Nothing new visible to players yet.
2. **Region PR x 7**: monsters, backgrounds, map, `STAGES` / `NEW_STAGES` entries, sounds, a balance run (`wildlight-balance`: 4 heroes at `rec` with Epic or Legendary gear must win with 60-100% health left and lose 3 levels under `rec`), `CLAUDE.md` section, an old-save check (an old save with every stage cleared still loads, the new region opens with the Warlord).
3. While art is generated, regions can ship with borrowed backgrounds (`art` field on the stage, an old rule) and plain monster pictures replaced later, but the plan is to wait for the art so each region is finished when it ships.

## 8. Open questions for the owner
1. **Mythic grade yes or no?** (The road is 40 levels longer; without a new grade, gear stops growing at Legendary.)
2. **Fewer monsters?** Each region has 3 new regular monsters; 2 per region cuts the art to about 78 pictures and still makes five distinct stages.
3. **Region order and themes**: are the seven themes right? Swap candidates: a **Moonlit Glade** (fey, charm and sleep) instead of Stormcoast; **Sunken City** (underwater ruins) instead of Gravewood.
4. **Release**: all seven in one go, or one region at a time over days? (Plan: one at a time.)
5. **Do you want the final boss to be a real ending** (a short story screen, a "completed" badge)?
