# Legendary weapons for the Raid Token shop (research, not built)

Status: all 18 are built (phase 1 in PR 365, phase 2 in the next PR; stats there were tuned by simulation and differ from the starting points below). Raid Tokens exist (`save.raid.tokens`, 12 x tier per win, scaled by time left) but nothing spends them yet (CLAUDE.md "Not built yet: the token shop").

## How this was researched
- Legend facts were checked with web searches where noted; the sources are at the end. Where a fact comes only from my general knowledge it says **(unverified)**.
- Every name below is from public mythology, legend or history (Muramasa is a real swordsmith family, the rest are myth), so there is no trademark problem, but all the game-style descriptions (stats, effects, looks) are my own designs.
- Family-friendly rule of the game: no gore. A few legends are bloody (Kris of Mpu Gandring, Gae Bolg), so only the weapon, its glow and its curse are used, not the story's violence.

## What exists today (so the legendaries sit above it)
Nine heroes, one weapon family each, 6 to 7 weapons per hero, graded Common up to Mythic. Weapon fields: `hits` (damage shares per attack), `int` (seconds), flags `pierce`, `splash`, `behind`, `shield`, `heal`/`healMult`, `chill`, `ranged`, `dash`, plus crit in `WEAPON_CRIT`.

| Hero | Family | Best existing weapon(s) |
| --- | --- | --- |
| Bren | sword | Great sword (slow, heavy), Rapier (crit 15%) |
| Tavi | bow | Storm bow (splash 40%), Repeating crossbow |
| Iona | staff | Bloom staff (heal x2.2), Ember staff (splash) |
| Milo | tool | Maul (2.2 x, slow), Scythe (splash 40%) |
| Rook | dagger | Assassin's dirk (crit about 30%), Triple dirks |
| Elric | tome | Solar tome (2.4 x nova), Tempest codex (splash 50%) |
| Maren | spear | Lance (pierce 50%), Pike (behind 80%) |
| Tobin | fist | Sunfist (splash 30%), Thunder fists |
| Kaia | kartar | Shadow kartar (2 x 0.8, crit about 30%) |

## Proposal: 18 candidates, 2 per hero (build 9 first, one per hero)
Balance rule of thumb: a legendary is about **+20 to 25% damage per second over the best weapon its family can drop**, with one signature effect, and it is **bought with tokens only (never dropped)**. DPS = sum of `hits` divided by `int`. Exact numbers must be tuned with the `wildlight-balance` simulations, so the stats below are starting points.

### Swords (Bren)
1. **Muramasa** (the one you named). Legend: a real swordsmith family; the story says its blades thirst to be used and cut without control, and that they cursed the Tokugawa house (this curse story is likely a later invention, say the sources). Game: a slim black katana with a faint red edge. `hits [1.3] int 0.9`, crit 25%, pierce 0.3. Curse: the wielder takes **12% more damage**. A real trade-off, not just a stronger sword.
2. **Excalibur**. Legend: King Arthur's sword (its scabbard was said to stop bleeding). Game: a bright gold-and-silver blade. `hits [1.5] int 1.1`, splash 0.3. Signature: while Bren fights he regains **1% of max health per hit** (the scabbard).
   (Muramasa and Masamune are a famous pair: Masamune would be the calm "spares the innocent" blade, a possible third later.)

### Bows (Tavi)
1. **Failnaught**. Legend: Sir Tristan's bow in Arthurian legend, whose name is read as "fail-not", it never misses. The sources say the bow is a later embellishment, not in the earliest texts. Game: an elm bow with green runes. The game has no misses, so its power is **every 4th arrow is a guaranteed crit**, `hits [1.2] int 1.0`, crit 20%.
2. **Gandiva**. Legend: Arjuna's bow in the Mahabharata, a gift of the gods, endless quiver **(unverified: I searched Failnaught only)**. Game: a gold-and-blue divine bow. `hits [0.45, 0.45, 0.45] int 1.0` (a volley), pierce 0.3, splash 0.2.

### Staves (Iona)
1. **Staff of Asclepius**. Legend: the god of medicine's one-snake staff (the real medical symbol), well known **(unverified here)**. Game: a plain wood staff with a coiled green snake. Heals x2.6, each heal also **cleans poison**; weak attack (`hits [0.4]`).
2. **Caduceus**. Legend: Hermes' two-snake staff, said to lull to sleep **(unverified here)**. Game: a winged gold staff. `hits [0.9] int 1.1`, heal, and each hit has a **10% chance to stun 1.5 s**.

### Tools (Milo)
1. **Mjolnir**. Legend: Thor's hammer, returns to his hand; fits Milo's "maul" slot. Game: a giant stubby hammer with a rune band. `hits [2.8] int 2.2`, lightning: the **other monsters take 50%**.
2. **Golden Sickle of the Druids**. Legend: Pliny the Elder wrote that druids cut mistletoe with a golden sickle **(unverified here)**. Game: a gold sickle with mistletoe leaves. `hits [1.0] int 0.9`, splash 0.4, and **+12% gold from won stages** while Milo carries it (his "Hard Worker" role).

### Daggers (Rook)
1. **Kris of Mpu Gandring**. Legend: a cursed Javanese kris, finished too fast so the smith cursed it, famously killing the family of the man who killed him (verified, though historical basis is uncertain). Game: a wavy-bladed kris with a dark red glow. `hits [0.9] int 0.65`, **pierce 0.5**, every kill gives Rook **+25% attack speed for 3 s**.
2. **Misericorde**. Legend: the medieval dagger used for the "mercy stroke" on a fallen knight **(unverified here)**. Game: a long thin plain dagger. `hits [1.2] int 0.8`, **monsters under 25% health take double damage** (an executioner).

### Tomes (Elric)
1. **Book of Thoth**. Legend: the Egyptian god of writing's book of magic, said to hold the words of creation **(unverified here)**. Game: a gold-edged blue book with an ibis. `hits [0.4, 0.4, 0.4, 0.4] int 1.2`, ranged, **all skills ready 10% faster** while it is held.
2. **Voynich Codex**. History: a real, still-undeciphered 15th-century manuscript **(unverified here)**. Game: a worn book with strange plants. `hits [1.6] int 1.5`, ranged: each cast is a **random spell** (fire splash, frost chill, or three missiles), a fun gamble.

### Spears (Maren)
1. **Gae Bolg**. Legend: Cu Chulainn's spear, whose name is read as "belly spear" or "notched / lightning spear"; some accounts say it bursts into many barbs on impact (verified). Game: a crimson-barbed spear. `hits [1.6] int 1.3`, **ignores all armor**, behind 0.6.
2. **Gungnir**. Legend: Odin's spear, said to always hit its mark; oaths sworn on it cannot be broken (verified). Game: a gold spear with rune bands. `hits [1.5] int 1.2`, behind 0.8, and the party gets **+5% damage** while Maren holds it (a bigger "Commander").

### Fists (Tobin)
1. **Vajra**. Legend: Indra's thunderbolt, which stands for a diamond (unbreakable) and lightning (irresistible); the Rigveda has Indra slay the serpent Vritra with it (verified). Game: a double-pronged gold vajra held in each fist. `hits [1.0, 1.0] int 1.4`, splash 0.3, and a **15% chance to stun 1.5 s**.
2. **Cestus of Entellus**. Legend: the old bull-hide boxing gloves with lead in Virgil's Aeneid **(unverified here)**. Game: huge worn leather gloves with iron studs. `hits [3.0] int 2.4`: one very slow, very heavy blow with a 40% chance to stun.

### Kartars (Kaia)
Kartar (katar) is a real Indian punch dagger, but I found no famous *named* katar legend, so these two are inspired by Indian myth rather than copied.
1. **Fangs of Kali**. Idea: from the goddess who defeats the demon Raktabija, whose drops make new demons **(unverified here)**; game: a pair of black fang-shaped kartars with a red glow. `hits [0.65, 0.65] int 0.75`, crit 30%, **a kill refunds 20% of every skill cooldown**.
2. **Tiger Claw of Shivaji** (wagh nakh). Idea: the famous tiger-claw weapon in Maratha history **(unverified here)**. Game: four-claw kartars. `hits [0.3, 0.3, 0.3, 0.3] int 0.7`, crit 35%.

## Building it (my suggestion)
- **Phase 1: one per hero (9)**: Muramasa, Gandiva, Staff of Asclepius, Mjolnir, Kris of Mpu Gandring, Voynich Codex, Gungnir, Vajra, Fangs of Kali. Phase 2 adds the other 9.
- **Shop**: a "Legendary" section in the Raid tab, one price per weapon, the weapon is added as a normal weapon in your Forge at a fixed grade (say Legendary or Mythic). Price bands to tune after seeing real earn rates: 300 tokens (support or niche: Asclepius, Voynich), 450 (damage), 600 (Muramasa, Mjolnir, Vajra). At 12 tokens x tier x time bonus per win, one Normal win is about 4 to 12 tokens, a Hard win about 8 to 24, a Nightmare win about 16 to 48: so 450 tokens is 40 to 110 Normal wins. That is a guess, to retune with real play.
- **New effects the engine does not have yet**: more damage taken (Muramasa), heal per hit (Excalibur), every-Nth-hit crit (Failnaught), execute threshold (Misericorde), kill triggers (Kris, Fangs), random spell (Voynich), gold bonus (Sickle), party-wide buff while held (Gungnir, Thoth), poison cleanse (Asclepius), stun chance on hit (Tobin has this as a passive; weapons do not). The simple ones (pierce, splash, behind, heal, chill) already work.
- **Art cost per weapon** (the real cost): an item icon, hero idle and attack pictures, and three armor layers (leather, chain, plate); a two-handed weapon like Kaia's also needs its swing frames. Using an existing pose with a redrawn weapon is cheap (like the Kartar variants) but is exactly what the weapon-pose job is removing, so the 9 phase-1 weapons should get poses that differ from the weapons they sit beside.
- **Not decided (your call)**: the price bands, whether legendaries drop at a fixed grade or can be upgraded, whether to also sell armor, and whether the 12 effects above are right.

## Sources
- Muramasa, the Tokugawa-curse story and the Masamune rivalry (legend, not proven): [Wikipedia: Muramasa](https://en.wikipedia.org/wiki/Muramasa), [The Collector](https://www.thecollector.com/muramasa-katana/), [japanesesword.net](https://japanesesword.net/blogs/news/is-muramasa-truly-a-cursed-blade)
- Failnaught (later embellishment, "fail-not"): [Mythlok](https://mythlok.com/weapons/failnaught/), [Fire Emblem Wiki](https://www.fireemblemwiki.org/wiki/Failnaught)
- Kris of Mpu Gandring: [Wikipedia: Mpu Gandring](https://en.wikipedia.org/wiki/Mpu_Gandring), [Bali culture page](https://budayabali.com/keris-mpu-gandring)
- Gae Bolg: [Wikipedia: Gae Bulg](https://en.wikipedia.org/wiki/G%C3%A1e_Bulg), [Mythlok](https://mythlok.com/weapons/gae-bulg/)
- Gungnir: [Wikipedia: Gungnir](https://wikipedia.com/wiki/Gungnir), [Mythlok](https://mythlok.com/weapons/gungnir/)
- Vajra: [Wikipedia: Vajra](https://en.wikipedia.org/wiki/Vajra), [Amar Chitra Katha](https://www.amarchitrakatha.com/mythologies/indras-vajra/)
- Not searched (general knowledge): Excalibur, Gandiva, Asclepius, Caduceus, Mjolnir, the Druids' sickle, Misericorde, Book of Thoth, Voynich manuscript, the cestus, Kali, wagh nakh.
