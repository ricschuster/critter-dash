# 00 Project Brief

Status: draft, from the owner's answers on 2026-12-14. The core design note
(`02_core_design.md`) turns the loop, stats and content into numbers and lists.

## What this is

Critter Dash is a family racing game about cute real animals. The player trains
a critter through short mini-games, then watches it race against computer
critters on tracks that mix running, swimming, flying and climbing.

It is a hobby game for the owner and their kids, not a commercial or live
online game. The goal is a game a parent and kids of different ages can enjoy
together: easy to pick up, funny to watch, with something to collect and
improve.

It uses the same genre and core loop as Pocket Champs, but its name, critters,
art, tracks, audio and text are our own. Nothing is copied from it.

## Who it is for

- The owner and their kids, of mixed ages. Everyone can read (owner,
  2026-12-15), so short words are fine everywhere, though icons still lead;
  older players get more depth through stats, builds and harder cups.
- Release intent: a free hobby game shared with family and friends. No ads, no
  in-app purchases, no accounts. Licence: ADR 0002.
- Team: solo developer, about 5 to 10 hours per week.

## The core idea (one screen)

Pick a critter. Train it in four skills, **running, swimming, flying and
climbing**, by playing a short tap or swipe mini-game for each; the better you
play, the more the stat grows. Look at the next track's mix of terrains and
pick one **gadget** to cover your critter's weak spot or boost its strength.
Enter the race. The race plays itself: you watch
and cheer while your critter's species
quirk sometimes shows up (a goat scales a cliff others go around, an otter stops
for a nap), and your gadget visibly kicks in on its terrain. Track sections
favour different skills, so the race result follows from how you trained and
which gadget you chose. Win to climb the cups and leagues, unlock new critters,
earn coins, gadgets and hats and colours, and level up your gadgets. Your critters live in a small home habitat
you can decorate between races.

## Gadgets

Gadgets are a core part of the game, not an extra. With races watch-only,
choosing a gadget is the main decision before each race, next to training.

- **One gadget per race.** The choice is the strategy: a track preview shows
  the terrain mix, then you specialise or spread.
- **Fires on its terrain, visibly.** A gadget kicks in when the critter reaches
  its terrain (for example water wings inflate at the pool), so kids can see why
  their critter pulled ahead.
- **Simple numbers.** Each gadget has a boost, a number of uses and a distance
  per use, shown as icons. Some must charge first (cover some distance on a
  terrain) before they unlock.
- **No single best gadget.** Track mixes and trade-offs (uses against boost,
  charging) should keep several gadgets worth taking.
- **Single or multi-terrain.** Some gadgets work on two or more terrains. They
  are broader but weaker than a single-terrain gadget on its own terrain.
- **Four rarity tiers,** with our own names, told apart by colour so
  non-readers can follow.
- **Level up with coins.** Rarity sets how strong a gadget can get.
- **Shared collection.** Any critter can use any gadget.
- **Earned in play:** race and cup prizes, a coin shop (no real money), gadgets
  that come with a new critter species, and surprise boxes.
- **Fair surprise boxes.** Boxes are earned through play only, never bought. A
  duplicate turns into coins or upgrade progress, and a rare or better is
  guaranteed every few boxes.
- **Our own gadgets.** The mechanic is genre-standard; every gadget's name, look
  and effect is invented for Critter Dash, ideally funny and animal-themed.

Gadget themes that build on each other across uses are a possible later layer.
Numbers (how strong, how many, costs, box odds) go in the core design note.
How the reference game does it: `docs/design/01_reference_game_notes.md`.

## Scope layers

All layers share one core: critters with four stats, track sections that test
those stats, and a race simulation that turns stats into a result.

1. **Core loop.** Train with mini-games, pick a gadget, race against computer
   critters, earn rewards. One cup.
2. **Progression.** Cups and leagues with harder rivals, more critters and
   gadgets to collect, gadget upgrades, surprise boxes, cosmetics.
3. **Home and personality.** Home habitat to decorate, richer animal quirks and
   commentary.
4. **Later, maybe.** Track builder for kids to make their own tracks. Family
   rivalry, where family members' critters race each other on one device.

(2026-12-23: family races on one device are built, `07_beta.md`; the track builder is not.)

## MVP scope

The smallest version that proves the loop is fun:

1. Runs in a web browser, mainly on phones and Android tablets (touch first),
   and on desktop.
2. Two or three critter species, each with a quirk.
3. Four training mini-games, one per skill.
4. A handful of gadgets, single and multi-terrain, at least two rarity tiers,
   chosen one per race.
5. One cup of a few races against computer critters on tracks mixing the four
   terrains.
6. A watch-only race where gadgets fire on their terrain. Commentary only if
   the M1 playtest finds races too quiet (`02_core_design.md`, Commentary).
7. Progress saved on the device.

See `docs/design/03_milestones.md` once it exists for the phased plan.

## Explicit non-goals (for now)

- **No online play.** No live PvP, accounts or servers. Races are against
  computer critters. This keeps the build small and avoids moderation and
  cheating.
- **No monetisation.** No ads, shop with real money, or in-app purchases.
- **No play limits.** No energy bars, timers or daily-login hooks; play as long
  as you like.
- **No steering during races.** The skill is in training and preparation. Tapping cheers
  the critter on for a few short dashes, and nothing more (`10_release_quality.md`).
- **No app store release yet.** Web first; the Android app is installed directly (ADR 0005).
- **No track builder in the MVP.** Wanted, but later.

## Design principles

1. **Watching is the fun part.** Races are hands-off, so they must be funny and
   readable: clear who is ahead, why, and silly moments along the way.
2. **Training is where you play.** Mini-games are the hands-on part and must
   feel good on a phone in short bursts.
3. **Stats and gadgets explain results.** After a race the player can see
   which stat held their critter back and where the gadget helped, so the next
   training and gadget choice is obvious.
4. **Fair rewards.** Every surprise box is worth opening, and nothing can be
   bought with real money.
5. **Real stakes, kind tone.** Losing costs the prize, so wins feel earned, but
   nothing is taken away and the game never mocks the player.
6. **Icon-first.** Icons lead so a screen reads at a glance, with short words
   beside them; detail sits one tap deeper. Words are fine, since everyone
   can read, but no screen should need much reading.
7. **Session of any length.** One train-and-race loop fits in a few minutes, and
   a cup run can fill a longer sit-down.
8. **Original throughout.** All names, critters, art, tracks, audio and text are
   our own.

## Open questions

- **Engine and stack.** Settled 2026-12-15: TypeScript, Three.js, Vite and
  Preact (ADR 0003).
- **Family rivalry.** Several players with their own critters on one device,
  racing each other. Maybe later.
  (2026-12-23: built as Family Race, `07_beta.md`.)
- **Name check.** "Critter Dash" not yet checked against trademarks or store
  listings; low priority for a hobby release.
