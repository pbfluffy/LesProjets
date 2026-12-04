# Raid Boss menu: one hero, one friend's helper (design plan, not built yet)

Status: plan only. Written while the Kaia Kartar art was running. Nothing here is in the game.

## The idea in one line
A new menu where a huge boss waits; you send ONE hero to fight it, and you may call ONE friend's hero to help. The fight is short, hard and a race for damage.

## What the game already has that this reuses
- Friends: the Arena tab (add by code, link or name, accept request, Google sign-in, Firestore). A friend's hero team is stored as a card (`wildlightArena/{uid}`, readable by accepted friends).
- A friend's hero as a fighting unit: `registerGhosts` turns a friend's hero into a unit of the monster engine (fair stats, no skills in duels). A raid helper is the same idea, but on YOUR side (drawn facing right, not mirrored, healers heal you).
- Big bosses with phases and mechanics (`MON` charge, burrow, shield, plate), battle spec flags (`spec.duel`), result screens, achievements, daily bounty, Arena Marks.
- Skills with ranks and passives (just built), so one hero has real tools.

## Flow (player view)
1. A 5th bottom tab "Raid" (or a big card on the Map tab). It unlocks after the first region boss, like the Arena. Always visible in developer mode.
2. Raid screen, top to bottom:
   - Boss card: large picture, name, weekly theme, health bar (shows the damage you did so far), time left, "weak to" hint, enrage timer.
   - Two slots side by side: "Your hero" (tap to choose; weapon, armor, rank shown) and "Friend's helper" (tap to choose a friend; shows their hero face and power; empty = fight alone; "Invite" opens the friend code / link sheet from the Arena).
   - Big "Fight" button (no ticket limit), the tier selector, and a small "How it works" line.
   - Milestones: damage tiers (25, 50, 75, 100% of the boss health) and speed tiers for a kill, each with a Raid Token chest, ticked when your best try reaches it; the Raid Token count sits at the top.
   - Friends board: this week's best damage of you and your friends.
3. The fight: normal battle screen, one hero on the left, the helper beside them (a "Friend" label), the boss on the right. Skills are on (Auto or manual). 60 to 90 seconds before the boss enrages. Damage done counts even if the hero falls.
4. Result card: damage this try, total, tiers reached, chest, helper thanked ("Mossy Fox 482 helped you").

## Decisions from the owner
1. **Full health every try.** Every fight starts against a full-health boss (no pool that carries over).
2. **Together, if possible.** Friends can fight side by side (see "Playing together" below); borrowing a friend's hero while they are offline stays as the always-works way.
3. **Raid Tokens** are the raid currency, for **legendary equipment later** (the shop is not part of this build; tokens are only collected and shown for now). Gold and lumber still drop in small amounts.
4. **Infinite tries**: no tickets, no daily limit.

## Rules
- Exactly one of your heroes per try; you pick which. A hero can be used any number of times.
- A fight lasts at most 90 seconds, then the boss enrages and wipes the hero, so a try is "how much damage can one hero do, and can it kill the boss in time". The try ends when the hero falls, the time runs out, or the boss dies.
- Because tries are infinite and the boss is full health every time, rewards must not be farmable by repeating the same try. Proposed: Raid Tokens come from **milestones of your best try per boss per week** (damage tiers 25 / 50 / 75 / 100% of the boss health, and speed tiers for a kill: under 60 s, 40 s, 25 s). Each milestone pays once a week; beating your best into a new milestone pays the difference. Every try also pays a little gold and lumber (small, scaled by damage) so a bad try is never empty. Later tiers (Normal, Hard, Nightmare) open when you kill the one before, each with a better token rate.
- **Helper (borrowed, offline)**: an AI-controlled copy of a friend's hero at their real stats (like duels: no scaling), with their weapon and armor; healers heal you; skills off, or only their first skill on a timer (decide after a test). No friend or no account: a weaker "mercenary" so the menu works for everyone. Each friend's hero can be borrowed once per day per player (stops one friend being used every try), and the friend earns Arena Marks (capped per day) when borrowed.
- Solo with no helper must stay clearly possible for the lower tiers; the helper or a partner is what makes the top tiers reachable.

## Playing together (live co-op: possible, in two sizes)
The friend does not need new rules to be there, only to be online at the same time.
- **Co-op room**: you tap "Invite friend to fight now" (or share a room link / code from the friends list); the friend gets a notice in their Raid tab (Firestore room document `wildlightRaidRooms/{id}` with the boss, the seed and both heroes' snapshots) and joins by picking their hero. Both press Ready and the fight starts.
- **How it is kept in sync without a game server**: the fight is a deterministic simulation (the duel engine already has `FIXED_STEP` and `mulberry32(seed)`, and a replay plays out the same each time). Both phones run the same fight from the same seed and the same two snapshots, so they see the same boss and the same ally. Nothing has to be streamed during the fight.
- **Skills**: version 1 plays skills on Auto for both heroes (Auto is deterministic, so the two phones agree). Manual casts need lockstep: each tap is written to the room with a "cast at tick N+10" stamp (about 0.17 s of delay) and both phones apply it at that tick; if a phone misses a message it waits. That is a second step after the Auto version works.
- **Cost and risk**: a few Firestore writes per fight (room, results) and, for manual casts, a few per minute; no live connection to keep open. Risk: both phones must have exactly the same game version (the replay version number `REPLAY_VER` is checked at joining), and a phone that goes to the background pauses the fight, so a disconnect rule is needed (the partner's hero keeps fighting as an AI, the result stays valid).
- Results: each player gets their own milestone credit for the damage THEIR hero did, and the boss kill counts for both.

## Bosses
- A rotating list of 6 to 8 raid bosses (one per week), each with a theme that asks something different of a single hero: a Sand Tyrant style burrower (dodge windows), an armored Colossus (armor that must be stripped), a Hydra with heads, a shield-and-reflect crystal, a fire drake with enrage, a swarm summoner, a mirror knight. Reuse the existing monsters' pictures for the first one so the menu can ship before the art.
- Raid bosses use the existing monster fields (`hp`, `armor`, `cd`, `wind`, `dmg`, `charge`, `shield`, `plate`) plus a phase list (at 75, 50, 25% health: new attack, summon, enrage).
- Scale: set the boss so one hero at the recommended level reaches about 25 to 35% of its health in 90 s (a helper or partner adds about 20 to 30%), and a kill in time needs a strong hero with good gear on the first tier. Needs the usual stepped simulations (`wildlight-balance`), with and without a helper, for several heroes, and for each tier.

## Data and server
- `save.raid = { week, tokens, best: { bossId: { dmg, time } }, claimed: { bossId: [milestones] }, borrowed: { friendUid: day }, tier }`, synced with the cloud save; `hydrate` normalizes it.
- Firestore: `wildlightRaid/{week}_{uid}` (damage total, best try, name; readable by accepted friends) for the friends board; the helper snapshot is read from the friend's existing Arena card (no new read path). Rules to add and test with two accounts (see the Firestore notes in CLAUDE.md).
- Mock backend for developer mode (like `?arenamock=1`) so it can be tested without accounts.
- Live co-op rooms: `wildlightRaidRooms/{id}` (host uid, friend uid, boss, seed, REPLAY_VER, both snapshots, state ready / fighting / done, results); readable and writable by the two players only.

## Build in steps
1. Step 1, no friends and no new art: Raid tab, one boss (an existing boss picture, tougher numbers), one hero slot, infinite tries, the 90 s fight, milestones and Raid Tokens, result card, tests and simulations.
2. Step 2: the friend slot, borrowed (offline) hero as an ally unit (new `registerAllies`), mercenary fallback, thank-you marks, mock backend, then the Firestore friends board.
2b. Step 2b (BUILT, version 1): live co-op room with the deterministic fight, skills and passives off for now (see CLAUDE.md, "Raid co-op"); skills with a tick delay come after that.
3. Step 3: art for the real raid bosses and the menu (below), then boss mechanics per boss.
4. Step 4: balance pass, sounds (boss roar, enrage, chest), achievements, tutorial hint.

## Art to ask Codex for (later, one brief each)
- Raid boss pictures: idle, wind-up, attack, hurt/phase-two for each boss (monster canvas rules: facing left, height 640 for bosses, transparent), 6 to 8 bosses, done in batches.
- Raid arena backgrounds (1200 x 800 jpg), one per boss theme, darker and bigger in feeling than the stage backgrounds.
- Menu art: boss card frame, hero slot and friend slot frames with a "helper" ribbon, damage and speed milestone chest icons (four sizes), Raid Token icon, tab icon for the bottom bar.
- Effects: a "friend arrives" summon flash, boss enrage aura, phase-change shockwave (`assets/fx/`).
- Helper look: no new art, the friend's hero is drawn with the normal hero pictures and a small "Friend" tag.

## Still open
- The shop for legendary equipment (what it sells and the token prices) is a later project: for now tokens are only earned and shown.
- Which hero is allowed as the helper's skill timer (none or first skill only), decided after a test.
- Exact numbers (90 s limit, milestone sizes, token amounts) come from the balance simulations.
