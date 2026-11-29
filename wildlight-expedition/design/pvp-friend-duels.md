# Wildlight Expedition: PvP design ("Friend Duels")

Status: phase 1 is built (friends, duels, rewards); skills in duels, spectator replays and the public ladder are not. Decision made by the owner: **you add a friend first, then press PvP to fight them.** No strangers, no public ladder at the start. This replaces the earlier ladder-first draft; the ladder stays as an optional late phase (section 11).

Built to fit what the game already has: a static site, Google sign-in and Firestore (`cloud.js`, project `pumgoda`, no server code), an auto-battle engine, a party of up to 4, gear, training, Positions, and the party power level (`powerLevel`).

## 1. The idea in one paragraph
Each player has a **Defense Team** (their party, saved as a snapshot). You add friends by a short **friend code** or an **invite link**. In the game, the friends list shows each friend with their team; press **PvP** next to a friend and your team fights a copy ("ghost") of theirs in an automatic battle you watch (the friend does not need to be online). They can fight yours back. The game keeps a friendly **head-to-head record** and a small **friends leaderboard**, so it becomes a running rivalry rather than a ranked grind.

## 2. Why friends-first is a good choice here
- **No strangers:** no moderation, no harassment, no public names, no empty ladder, no bots needed.
- **Trust is easy:** the people fighting each other know each other, so cheating matters far less and the battle can be computed in the browser (no server code needed).
- **Fairness is a choice, not a system:** friends can pick a handicap (section 5) instead of the game forcing matchmaking.
- **Cheap:** a few Firestore documents per player, free tier is enough.
- **It grows the game:** inviting friends becomes the way PvP spreads.

## 3. Flow (phone first)
1. **First time:** the Arena is open once you cleared the first region and have 2+ heroes. Opening it asks you to turn on "Friend duels" (a switch in Settings too) and shows **your friend code** (for example `WILD-4K7Q`) with Copy and Share buttons (Share opens the phone's share sheet with an invite link).
2. **Add a friend:** type their code, or open their invite link (it fills the code in). They get a request ("Mossy Fox 482 wants to be your friend") and accept or decline. Both sides are friends only after accepting.
3. **Friends list:** each row: their name, hero faces of their Defense Team, power level, the record against you (3-2), and a **PvP** button (and a "last fight" time).
4. **Press PvP:** a preview card shows both teams and an estimated win chance, with a Handicap choice (section 5) and **Fight**. The battle plays on the normal battle screen: your party on the left, their ghost on the right with their name. Skills are off in version 1 (section 4).
5. **Result:** winner, how much health was left, the head-to-head record updates and **Rematch** (an exact replay is not built: the engine uses its own random numbers and real frame times). The friend sees "Maya beat your team (70% health left)" under Friend duels the next time they open the game, and in the "Welcome back" card.
6. **Defense Team:** by default your current party; a **Set defense team** screen (reusing the Party list and the Positions menu) lets you pick a different four, with a "Lock team" so a friend always meets what you chose.

## 4. How a duel works (engine)
- **Ghosts become units like monsters.** The engine already runs "heroes vs a list of enemies". A friend's hero becomes an enemy unit built from the same numbers (`heroStats`, `heroDps`, `armorBonus`): health, damage per hit, wait between hits (`w.int / spd`), armor from damage reduction, front or back line from Positions, and the hero's own picture mirrored to face left. Targeting stays the same: melee hits the first in front, ranged hits the back line.
- **Skills (version 1):** basic attacks and healing weapons only, so the result is the same whoever taps faster; both sides symmetrical. Version 2: skills on both sides with the same auto rules.
- **Length:** target 45 to 90 seconds; duels get an arena health multiplier (tuned by simulation) because two real parties hit harder than monsters.
- **Seeded randomness:** crits use a seeded generator (the seed is stored with the duel), so a fight can be replayed and compared. Draw rule: after 120 seconds the side with the larger share of health left wins.
- **No risk:** a duel never changes anything in your PvE save (no gold or hero loss), and your heroes are not damaged.

## 5. Fairness between friends (optional, not forced)
Friends may have very different power (endless training can make 10x). Before a fight you choose:
- **Real stats:** fight as you are (fun when the gap is small, or to show off).
- **Equal power:** both teams are scaled to the same power level, the average of the two (stats scale with `power ratio ^ 0.6`), so skill in team building and positions decides. This is the default when the gap is more than 2x.
- The preview shows the estimated win chance for the chosen mode, and the result screen says which mode it was. The head-to-head record keeps the two modes apart.

## 6. Rewards (small, friendly)
- **Daily:** the first duel of the day and the first against each friend each day give a few **Arena Marks** (a currency); no limit on fighting, only on rewards.
- **Marks shop:** portrait frames, titles, a team banner colour, and convenience items (a training refund voucher). Nothing needed for PvE progress.
- **Friends leaderboard:** wins this week among your friends; the weekly winner gets a "Duel champion" title for the week.
- **Achievements:** an "Arena" group (first duel, 10 wins, beat a friend with equal power, add 3 friends).
- **Welcome back card:** a line "Your team defended 4 times and won 3".

## 7. Data (Firestore) and rules
- `wildlightArena/{uid}`: the player's public card for friends: `code`, `name`, `photo` (optional), `defense` (up to 4 of `{id, lvl, up, tr:{hp,crit,spd}, weapon, grade, armor, armorG, row}`), `power`, `updatedAt`, `enabled`.
- `wildlightArenaCodes/{code}`: `{uid}`. Anyone signed in can read a code to find a player (the only public lookup); the owner creates and deletes their own.
- `wildlightArenaFriends/{uid}_{friendUid}`: one document per direction `{status: 'pending' | 'friends', since}`; created by the sender, accepted by the receiver (rules require the matching document to exist).
- `wildlightArenaDuels/{id}`: `{a, b, seed, mode, winner, hpLeft, at}` written by the attacker; the defender reads it to see who fought them.
- **Rules:** a user can read the arena card of another user only if a `friends` link exists between them, can write only their own card and their own side of the links, and can create duels only against friends. No chat, no free-text messages.
- **Cost:** a friends list read = 1 read per friend, a duel = 1 to 2 reads and 1 write; a few hundred friends and duels a day fit in the free tier.

## 8. Names and privacy
- Opt-in: nothing is public until the player turns on Friend duels; turning it off removes the card and the code.
- No email is shown. The name is chosen from generated fantasy names (for example "Mossy Fox 482"), and the player can reroll it; no free text, so no moderation. The Google avatar is optional.
- A player can remove a friend or block a code at any time; removing deletes both links.
- Friend codes are short and can be regenerated if someone is bothering a player.

## 9. Phases
| Phase | What | Backend | Effort |
|---|---|---|---|
| **0. Duel link** | "Challenge with a link": a link with your team snapshot in the URL (`#duel=...`); whoever opens it fights it. Needs no account; it doubles as the invite that shows the code. | none | small |
| **1. Friends and duels** | Friend code and invite link, requests, friends list, Defense Team screen, PvP button, ghost battles, head-to-head record, result and replay | Firestore + rules | medium (the engine work is the largest part) |
| **2. Rewards** | Arena Marks, shop, friends leaderboard, weekly title, achievements, welcome-back line | Firestore | small to medium |
| **3. Depth** | Skills on both sides, equal-power polish, spectator replay link | none | medium |
| **4. Optional later** | A public ladder with seasons (needs verification of results by a server) and live duels when both friends are online | Cloud Functions (paid plan) | large |

Suggested start: phase 0 (a one-day test of the ghost battle and the battle screen), then phase 1.

## 10. Risks
- **Class balance** (healers, tanks): tune with the stepped simulation across thousands of random team pairs before release.
- **Power gaps:** equal-power mode is the answer; check the compression exponent with real data.
- **Engine work:** turning a friend's hero into a mirrored enemy unit and drawing it is the largest task; the rest is lists, storage and screens.
- **Needs sign-in:** friends need a Google account, which the game already offers for cloud saves; guests can still use phase 0 links.
- **Few friends at first:** the invite link and the "Challenge with a link" duel are the cure; a house "training dummy" team (a fixed ghost) lets a player try the mode alone.

## 11. Later: public ladder (optional)
If friend duels catch on, the same ghost battles can feed a public ladder with matchmaking by rating and power band, weekly seasons and rank rewards. That needs results to be verified by a server (a headless copy of the battle code run by a Cloud Function with the stored seed), because strangers have a reason to cheat. The data model above already stores the seed and the snapshots needed for that.

## 12. Questions for you
1. Add friends only by **code / link** (my recommendation, no email or search), or also search by name?
2. Should a friend request need **acceptance** (recommended) or can anyone with the code add you as a one-way "follower" you can fight?
3. Default mode between friends: **Equal power** (recommended when the gap is big) or always real stats?
4. Start with the quick **phase 0** link duel to test the fight, or go straight to phase 1?
5. Rewards: purely cosmetic and convenience Marks (recommended), or also some gold and lumber?
