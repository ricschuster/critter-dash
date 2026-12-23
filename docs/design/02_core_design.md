# 02 Core design

Status: draft, from the owner's answers on 2026-12-14 (five rounds of
questions). Builds on `00_project_brief.md`. Choices marked **settled** came
from the owner. Numbers marked **tuning start** are first guesses to be tuned in
M1 and M2; they set the shape, not the final values.

## Look

**Settled** (2026-12-14, from three race mockups: simple 3D, 2D side view,
top-down): **simple 3D**. A chase camera behind and beside the pack, the track
running into the distance, bright flat colours, chunky rounded low-poly
critters and props, soft shadows. Climbing walls, pools and drops read as real
height and depth. The style is in the genre's spirit, but every critter, gadget,
track and prop is our own design.

- The race screen around the race (all mockups): place badge, track strip
  with terrain icons and a dot per racer, announcer bubble (only if the playtest asks for one, see Commentary), gadget card (uses
  and boost), the critter's four stats.
- Mockups (owner's private canvas):
  <https://claude.ai/artifact/U2S43NAiQQVHMy8jiMWUGC>

## The loop

1. **Home.** Pick a critter.
2. **Train.** Pick a skill and play its mini-game (about 30 s). Stars turn into
   stat points. Play as many runs as you like.
3. **Cup map.** The cup is a path of races; tap the next one.
4. **Preview.** A side-view strip shows the track's sections as terrain icons,
   with any special rule for that race.
5. **Gadget.** Pick one gadget from your collection.
6. **Race.** Watch about 30 s: six critters, the gadget firing on its terrain,
   quirks.
7. **Results.** Podium, rewards, and a simple "why": where your critter lost or
   gained time, and how much the gadget gave.
8. Back to 2, 3 or 5: train the weak skill, swap the gadget, or race on.

## Stats

**Settled:** four skills (run, swim, climb, fly); stats belong to each critter;
stars turn into points; each cup sets a stat ceiling with a soft slowdown.

- **Scale.** Each skill is a trained value from 0 to 100. Power is the sum of
  the four (0 to 400), shown on the critter card. (tuning start)
- **Training gain.** A run scores 1, 2 or 3 stars and gives +2, +3 or +5 points
  to that skill (note 10, S1). The mini-games are tuned so a small child nearly always gets
  1 star. (tuning start)
- **Cup ceiling.** Each cup sets a ceiling per skill: cup 1 is 20, then about
  35, 50, 65, 80 and 100. Winning a cup raises the ceiling to the next cup's.
  (tuning start)
- **Soft slowdown.** Full gain below 75% of the ceiling; above that, gain is
  halved (rounded up, at least 1). At the ceiling, a run pays coins instead of
  points, so training is never wasted and never blocked. (tuning start)
- **Effort check.** Cup 1 ceiling: 80 points over four skills, so about 40 runs
  to max a critter fully. The cup should be winnable well before that (see
  Rivals).

## Critters

**Settled:** species differ in leanings and a quirk; MVP species are beaver,
fox and flying squirrel; new species come from cup wins and, more rarely,
surprise boxes.

- **Leanings** are speed modifiers on a terrain, so they matter the same in
  every cup: strong skill +8%, second skill +3%, weak skill -8%, the rest 0.
  All species have the same total. (tuning start)
- **Quirks** fire by chance on a matching section, are visible and named by the
  announcer. Most help; some cost a little time in a funny way.
- A new species arrives with its own gadget, which any critter may then use.

| Species | Strong | Second | Weak | Quirk (first sketch) |
| --- | --- | --- | --- | --- |
| Beaver | swim | run | climb | Log ride: at a pool, chews a log and paddles on it for a burst. Snack stop: sometimes nibbles a fence post on a run. |
| Fox | run | climb | swim | Pounce: on a run, now and then a high mouse-pounce, landing ahead. Sniff: now and then stops to sniff something. |
| Flying squirrel | fly | climb | swim | Long glide: on a glide, glides much further. Sometimes overshoots the landing. |

Full game: about 10 to 12 species over six cups, each with a clear strength and
weak spot, chosen from real animals kids know.

## Terrains and tracks

**Settled:** hand-made abstract tracks built from four sections, one per
terrain (settled 2026-12-20, `04_race_slice.md`, "Climbs and glides").
Glides are always drops that every critter can make.

| Terrain (stat) | Section | How it looks |
| --- | --- | --- |
| Run | run | running on flat ground |
| Swim | swim | paddling |
| Climb | climb | scrambling up a tall face; the track stays up |
| Fly | glide | gliding down off an edge, limbs spread |

- A track is 4 to 10 sections, about 30 s to watch. Sections are written in
  seconds for a reference racer, so tracks balance by time (`04_race_slice.md`).
- The preview shows every section honestly; no hidden terrain bits.
- Each cup's tracks lean on different terrains, so no critter or gadget fits
  every race. A cup mixes even tracks, two-terrain tracks and one-terrain
  specials.
- Special rules (from cup 2): a race may add a rule shown in the preview, for
  example "rain: pools are longer" or "fly gadgets +10%".

## Race simulation

**Settled:** six racers, about 30 s, medium luck.

- Each racer moves section by section. Speed on a section is
  `base x statFactor x leaning x gadget x wobble`, with
  `statFactor = (stat + 0.5 x C) / (1.1 x C)`, where `stat` is the trained
  value for that terrain and `C` the cup ceiling (**settled** 2026-12-15: scale
  to the cup, so a 10% power edge is about 5% speed in every cup). Detail and
  base speeds: `04_race_slice.md`. (tuning start)
- **Luck (medium).** Each racer gets a random wobble of plus or minus 15%
  per section, plus quirk chances (about 1 in 4 on a matching section).
  Targets: a racer with 5% less power wins a head-to-head about 30% of the
  time; with 15% less, about 5%. (**settled** 2026-12-15 from the tuning
  harness: no plain wobble hits 30% and 10% together, and flattening the stat
  factor to reach 10% made training count for less; detail in
  `04_race_slice.md`, Tuning harness)
- The simulation runs ahead of the animation from a seed, so a race can be
  replayed, tested without graphics, and explained afterwards.
- **Results "why".** Per terrain: time gained or lost against the winner, with
  the biggest loss marked as "train this". Gadget: time saved.

## Gadgets

**Settled:** one per race; a matched gadget is worth about 10% of power; levels
cost coins; rarity sets the top level; duplicates turn into coins. The brief
holds the rest (fires visibly, uses and distance, charging, multi-terrain,
shared collection, fair boxes).

- **Weight target.** On a typical track, a gadget matched to the terrain saves
  about as much time as 10% more power. It beats a small stat gap, not an
  untrained critter.
- **Fields.** Terrain(s), boost %, uses, distance per use, and optionally a
  charge distance on a terrain before it unlocks.
- **Multi-terrain.** About 0.7 times the boost of a single-terrain gadget of
  the same rarity.
- **Rarity tiers** (settled): Sprout (green), Splash
  (blue), Sparkle (purple), Sunburst (gold). Top level 4, 6, 8, 10.

Level 1 numbers (tuning start):

| Tier | Boost | Uses | Distance per use | Charge |
| --- | --- | --- | --- | --- |
| Sprout | +20% | 3 | 20 m | none |
| Splash | +30% | 2 | 30 m | none |
| Sparkle | +40% | 2 | 40 m | some |
| Sunburst | +50% | 1 to 2 | 60 m | most |

Each level adds +2 boost points. Charging gadgets trade a slow start for a big
finish, so they suit tracks whose terrain comes late.

- **Collection size.** About 8 gadgets in the MVP, about 24 to 30 in the full
  game: finishable.
- Gadget themes that build across uses stay a later layer (brief).

## Cups and losing

**Settled:** a cup is a path of about 5 races; top 3 moves you on; win the
final to take the cup. Losing (4th to 6th) keeps you on that race with a free
retry and a few coins; nothing is taken away. The cost of losing is the prize
you did not win.

- The cup map shows the path, the cup's ceiling and its prize (a species, a
  gadget, a box) up front.
- A won cup stays replayable for coins and boxes, at its own ceiling.
- Six cups in the full game; one in the MVP.

## Rivals

**Settled:** fixed per cup, getting stronger race by race.

- Rivals are named computer critters from the species roster, with set stats
  and a gadget chosen for each track.
- Rival power, as a share of the cup ceiling: race 1 about 40%, rising to
  about 75% in the final. A critter trained to about 75% of the ceiling with a
  matched gadget wins the final more often than not. (tuning start)
- Rivals' gadgets vary, and sometimes pick badly, to show that the choice
  matters.

## Players

**Settled:** one profile per family member on the device. A player picks their
face on start and has their own critters, cups, coins and collection. This
keeps family rivalry possible later.
(2026-12-23: built as Family Race, `07_beta.md`.)

## Economy and rewards

One currency: **coins**. No gems, tickets or timers.

- **Earn:** race places (about 30, 20, 15 for the podium, 5 for 4th to 6th),
  cup wins, training at the ceiling, duplicate gadgets. (tuning start)
- **Spend:** gadget levels (rising cost per level), the coin shop (gadgets,
  hats, colours, habitat items).
- **Surprise boxes:** earned for each race step won on a cup path and for each
  cup; never bought. Contents: a gadget, coins, a cosmetic, and rarely a
  species. A Splash or better is guaranteed at least every 4 boxes, a Sparkle
  or better every 12. (tuning start)
- **Cosmetics** (hats, colours) never change stats.

## Training mini-games

**Settled** (2026-12-21): all four play the same, drag to steer and collect
acorns, and differ only in look. About 30 s, one thumb,
readable without words. Stars come from the acorns collected. Detail, and a
section per skill: `05_training_mini_games.md`.

## Commentary

**Settled** (2026-12-21): no announcer. The M1 playtest (#21) found races fine
without one, so #44 is closed. The plan below is kept as history.

**Settled** (2026-12-15, #12): no announcer in M1. The race speaks through
what it shows: camera cuts, the gadget glow, the place badge and sound
effects (splash, whoosh, a cheer at the finish). The M1 playtest (#21) asks
whether races feel too quiet. Only if they do, M3 adds an announcer (#44):

- an animal character of our own in a corner of the screen;
- gentle and cosy in tone, never mocking the player's critter;
- big moments only, about 4 to 6 calls a race, at least 3 s apart;
- a speech bubble with a short line (up to about 6 words), the racer's face
  icon and a sound effect; no voice;
- English first, all lines in one strings file so a language can be added
  without code changes;
- driven by the simulation's race events (`04_race_slice.md`, Simulation).

Which moments get calls is decided then, from what the playtest missed.

## Open questions

- **Quirks and leanings.** First sketches; to be checked against the mockups
  and the first race build.

Milestones: `03_milestones.md`. Race slice: `04_race_slice.md`.
Training: `05_training_mini_games.md`.
