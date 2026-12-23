# 06 Prototype: rulings and contracts

Status: written 2026-12-21. The owner asked Claude to make these design
decisions independently, to bring the game to a proper prototype. Everything
here is open to the owner's correction. Builds on `02_core_design.md` and
`05_training_mini_games.md`; where they differ, this note wins. All numbers are
tuning starts. Covers issues #26 to #31, #33 to #45 and #47 to #53.

## Order of work

1. Core: species, quirks, gadgets, cups and rivals, then rewards, economy, save.
2. Art: critters, world themes, gadget models and effects.
3. Training: core rules, then the view in four looks.
4. Screens and the full loop, then balance and polish.

## Species

(2026-12-23: 24 species now; see `07_beta.md`, `10_release_quality.md` and
`11_playtest_wishes.md`.)

Eight species. The first three are free from the start; each of the first five
cup wins adds one. Starting stats: strong 7, second 6, neutral 5, weak 4. A
species won later starts at 55% of the current ceiling in every skill (19 in cup
2), close to a trained starter, so taking the new friend out is tempting.

| id | Name | Strong | Second | Weak | Helpful quirk | Silly quirk | From |
| --- | --- | --- | --- | --- | --- | --- | --- |
| beaver | Bodo | swim | run | climb | log-ride (swim) | snack-stop (run) | start |
| fox | Finn | run | climb | swim | pounce (run) | sniff (run) | start |
| flying-squirrel | Sky | fly | climb | swim | long-glide (fly) | wobble-landing (fly) | start |
| otter | Ollie | swim | climb | fly | belly-slide (swim) | shell-juggle (swim) | cup 1 |
| hare | Hattie | run | fly | climb | zoomies (run) | ear-tangle (run) | cup 2 |
| goat | Gus | climb | run | swim | cliff-hop (climb) | head-butt (climb) | cup 3 |
| red-panda | Ruby | climb | fly | run | tail-swing (climb) | nap (climb) | cup 4 |
| puffin | Pip | fly | swim | climb | dive-bomb (fly) | fish-snack (swim) | cup 5 |

## Quirks

- On each section whose terrain matches a quirk, the quirk fires with a 25%
  chance, from its own seeded stream (`hashSeed(seed, lane, "quirk")`), so
  wobble values do not move. If both of a species' quirks match, the helpful one
  is rolled first and at most one fires.
- Helpful: speed x1.12 on that section. Silly: x0.94. The change covers the
  whole section, so segments stay simple; the view plays the joke at its start.
- Event `quirk` in the timeline; seconds won or lost against the same race
  without quirks in `RacerResult.quirkSaved` (negative when it cost time).

## Gadgets

(2026-12-23: 23 gadgets now; see `11_playtest_wishes.md`, section C.)

A use is measured in **reference seconds**, not metres: 20 m is 2 s of running
but 8 s of climbing, so metres would make climb gadgets far too strong. Metres
on a terrain are reference seconds times that terrain's base speed. A running
use on a multi-terrain gadget carries across its terrains by reference seconds
left. Same for charging.

| Tier | Boost | Uses | Seconds per use | Charge | Top level |
| --- | --- | --- | --- | --- | --- |
| Sprout | +20% | 3 | 3 | 0 | 4 |
| Splash | +28% | 2 | 4 | 0 | 6 |
| Sparkle | +36% | 2 | 4.5 | 3 | 8 |
| Sunburst | +45% | 1 | 9 | 4 | 10 |

Each level above 1 adds +2 boost points. Multi-terrain gadgets have 0.7 times
the boost. Level cost in coins from level n: 40, 60, 80, 100 times n for the
four tiers.

Fly sections are short, so three gadgets are tuned off the table: Leaf Kite
boosts 22%, Dandelion Puff 26.7%, and Beetle Wings 40% with no charge. With nine
more gadgets (note 11, section C) Bubble Snorkel went to 27.5% and Firefly Boots to
38.5%; the nine and their numbers are in that note.

| id | Name | Tier | Terrains | Look |
| --- | --- | --- | --- | --- |
| puff-floaties | Puff Floaties | sprout | swim | two inflatable arm rings |
| acorn-skates | Acorn Skates | sprout | run | four acorn-cap wheels |
| sticky-mitts | Sticky Mitts | sprout | climb | big gooey green mitts |
| leaf-kite | Leaf Kite | sprout | fly | a leaf held overhead |
| bubble-snorkel | Bubble Snorkel | splash | swim | snorkel and a bubble trail |
| snail-turbo | Snail Turbo | splash | run | a snail shell jet on the back |
| frog-springs | Frog Springs | splash | run, climb | coiled frog feet |
| dandelion-puff | Dandelion Puff | splash | climb, fly | a giant dandelion clock |
| gecko-gloves | Gecko Gloves | sparkle | climb | glowing gecko hands |
| beetle-wings | Beetle Wings | sparkle | fly | buzzing shiny wings |
| firefly-boots | Firefly Boots | sparkle | run | light-up boots |
| duck-boat | Duck Boat | sparkle | swim, run | a duck ride with wheels |
| cloud-whale | Cloud Whale | sunburst | swim, climb | a small whale ridden on |
| comet-carrot | Comet Carrot | sunburst | run, fly | a blazing carrot rocket |

Cloud Whale was swim and fly at first; Comet Carrot was then best on 73% of the
cup tracks, so the whale lifts up cliffs instead (now 43% against 57%).

A new player owns the four sprout gadgets. Splash enters boxes and the shop in
cup 1, sparkle in cup 2, sunburst in cup 4.

## Cups

Six cups of five races. Top 3 moves on; the final needs a win. Losing keeps you
on the race with a free retry and a few coins. A stat above a cup's ceiling
counts as the ceiling in that cup.

| # | id | Name | Ceiling | Theme | Prize species |
| --- | --- | --- | --- | --- | --- |
| 1 | meadow | Meadow Cup | 20 | meadow | otter |
| 2 | beach | Seashell Cup | 35 | beach | hare |
| 3 | autumn | Maple Cup | 50 | autumn | goat |
| 4 | canyon | Red Rock Cup | 65 | canyon | red-panda |
| 5 | snow | Snowflake Cup | 80 | snow | puffin |
| 6 | night | Starlight Cup | 100 | night | golden acorn trophy |

- Thirty tracks, 28 to 32 reference seconds each, all passing `validateTrack`.
  Each cup has an even track, two-terrain tracks and one special that is mostly
  one terrain. Each cup's five races together use all four terrains fairly.
- Rivals: five named critters per cup, same all cup. Average skill as a share
  of the ceiling is set race by race (`src/core/cups.ts`, note 10 R4; the table has the
  first values), with a
  spread of 10% between the five. Skills follow species leanings (strong x1.15,
  second x1.05, neutral x0.95, weak x0.85). Cup 1 rivals use level
  1 gadgets, some badly matched; later cups have higher tiers and levels. When two
  rivals of a race carry the same gadget, the next one takes another of its tier
  that works on at least a third of the track, if there is one.

  This is the least they have: before a race the fastest ones are brought up to a
  strong player's critter (note 10, T2).

  | Cup | Race 1 share | Final share | Rival gadgets (tier and level) |
  | --- | --- | --- | --- |
  | 1 | 0.26 | 0.70 | sprout 1 |
  | 2 | 0.54 | 0.69 | splash 1, sprout 2 |
  | 3 | 0.54 | 0.685 | splash 2, sparkle 1 |
  | 4 | 0.54 | 0.71 | sparkle 2, sunburst 1 |
  | 5 | 0.54 | 0.69 | sparkle 4, sunburst 2 |
  | 6 | 0.54 | 0.695 | sunburst 3, sparkle 6 |

  Cup 1 starts low because a new critter averages only 0.28 of the ceiling.
  Later cups start at 0.54 so that race 1 can still be lost in cup 2. From cup 3
  a critter at 100% of the last ceiling (0.70 to 0.81 of the new one) still
  always makes the top 3; changing that would need finals harder than the
  targets allow.
- Special rules, from cup 2, on one or two races a cup, shown in the preview:
  `rain` (swim sections x0.9 speed for all), `tailwind` (fly x1.15),
  `gadget-fest` (all gadget boosts x1.5), `mud` (run x0.9).
- Each rule shows in the race: falling rain, rings on the water and dimmer
  light; streaks of wind along the glides; party flags along the track and
  coloured sparkles; brown tiles with puddles, and splats behind the runners.

### Balance targets (harness)

| Player | Target |
| --- | --- |
| New critter, matched sprout gadget, cup 1 race 1 | top 3 in 45 to 65% |
| Skills at 75% of ceiling, matched gadget, cup final | wins 50 to 65% |
| Skills at 100% of ceiling, matched gadget, cup final | wins 75% or more |
| Entering cup n at 100% of the last ceiling, race 1 | top 3 in 70% or more |

"Matched gadget" means the best gadget of the best tier open in that cup, at
level 2 (level 1 in cup 1); the new critter has the best sprout gadget at level
1.
`npm run tune` (1200 races per starter species; `TUNE_RACES` for more):

| Cup | New, race 1 top 3 | 75% final wins | 100% final wins | Entry top 3 |
| --- | --- | --- | --- | --- |
| 1 | 54% | 58% | 79% | - |
| 2 | - | 60% | 79% | 96% |
| 3 | - | 57% | 79% | 98% |
| 4 | - | 60% | 77% | 97% |
| 5 | - | 58% | 76% | 98% |
| 6 | - | 59% | 77% | 98% |

The 75% column is with two cheer dashes, the others without any. A critter at 100% won
every final until the challenger came (note 10, T2); with two dashes it wins 87 to 90%.

A second check, `npm run playthrough`, has simulated casual and good players go
from a new profile through all six cups. Aims: cup 1 in about 12 to 20 training
runs and 7 to 12 races, later cups 12 to 25 runs each, rarely more than four
retries of one race, and no big pile of unspent coins before cup 5.

## Rewards and economy

(2026-12-23: boxes and things to wear changed; see `11_playtest_wishes.md`, sections A
and B.)

- Training (#26): 1, 2, 3 stars give +2, +3, +5, and +3, +5, +7 once the last
  cup is open (its ceiling jumps by 20). At or above 75% of the ceiling the gain
  is halved, rounded up. Never above the ceiling. At the ceiling a run pays 5
  coins per star. The ceiling is that of the highest open cup.
- Race coins by place: 30, 20, 15, then 5. Times 1 + 0.25 per cup after the
  first, rounded. Cup win: 100 times the cup number.
- First top 3 on a race step gives one surprise box; a cup win gives two.
- The final's top 3 gives no box of its own: only the win does. Cleared races
  can be run again for coins. A species won starts at 55% of the ceiling of the
  cup just opened. In `npm run playthrough` a player who always swaps to the
  newest friend then needs about as many runs a cup as one who never does: fewer
  in cups 2 and 3, a few more from cup 4. At 40% it took up to twice as many.
- Box: 60% gadget, 25% coins (30 to 60 times the cup scale), 15% cosmetic. Splash or
  better at least every 4 gadget draws, sparkle or better every 12 (once open).
  Gadget tier odds among open tiers: 50, 32, 14, 4, renormalised. A duplicate
  gadget pays coins: 20, 35, 60, 100 by tier. A duplicate cosmetic pays 20.
- Shop, always open: three gadgets not yet owned (seeded by races run, changes
  after each race) at 120, 250, 500, 1000 by tier, and all cosmetics.
- Cosmetics are worn per critter and never change stats. Hats: party-hat 60,
  flower-crown 80, beanie 80, straw-hat 100, headphones 150, pirate-hat 200,
  wizard-hat 250, crown 500. Colours: natural (free), sunny 80, minty 80, berry
  80, sky 120, midnight 150, golden 600.

## Save

`localStorage` key `critter-dash-save`, JSON, `version: 1`, up to 6 profiles.
Bad or newer data is kept under a backup key and a fresh save starts, so the
game never fails to open. Storage errors are swallowed; play goes on.

## Contracts

`src/core/types.ts` changes:

```ts
interface Gadget { /* id, name, tier, terrains, boost, uses */
  secondsPerUse: number;    // replaces distancePerUse
  chargeSeconds: number;    // replaces chargeDistance
}
interface Quirk { id: string; name: string; terrain: Terrain; helpful: boolean }
interface Species { /* as before */ name: string; colour: string; quirks: Quirk[] }
type ThemeId = "meadow" | "beach" | "autumn" | "canyon" | "snow" | "night";
type RuleId = "rain" | "tailwind" | "gadget-fest" | "mud";
interface Track { /* as before */ theme: ThemeId }
interface RaceInput { /* as before */ rule?: RuleId }
interface Critter { /* as before */ hat?: string }  // view only
// RaceEvent gains:
{ type: "quirk"; time: number; lane: number; quirkId: string; helpful: boolean; sectionIndex: number }
// RacerResult gains: quirkSaved: number
```

`src/core/cups.ts`: `CUPS: Cup[]`, `Cup { id, name, ceiling, theme, prizeSpecies:
string | null, races: CupRace[] }`, `CupRace { track: Track, rule?: RuleId,
rivals: { critter: Critter, gadget: Gadget | null }[] }`,
`cupRaceInput(cupIndex, raceIndex, playerCritter, playerGadget, seed): RaceInput`
(player in lane index 2, player stats clamped to the ceiling).

`src/core/gadgets.ts`: `GADGETS`, `findGadget(id)`, `gadgetAtLevel(id, level):
Gadget`, `TIER_INFO`, `levelCost(tier, level)`.

`src/core/progress.ts` (pure; every action returns a new profile):

```ts
interface OwnedCritter { speciesId: string; name: string; stats: Record<Terrain, number>; hat: string | null; colour: string }
interface Profile {
  id: string; name: string; face: string; // species id
  coins: number; critters: OwnedCritter[]; activeCritter: string; // species id
  gadgets: Record<string, number>; // id to level
  lastGadget: string | null;
  cosmetics: string[];
  cup: number;               // highest open cup index
  steps: number[];           // races cleared per cup, 0 to 5
  boxes: number;             // unopened
  pity: { splash: number; sparkle: number };
  racesRun: number; trophies: string[];
  warmUps: number; // training runs since the last race
  practice: number; // of those, how many a lost race asks for
  seenHints: string[];
}
applyTraining(p, terrain, stars): { profile, gained: number, coins: number }
applyRace(p, cupIndex, raceIndex, place): { profile, coins, boxes, advanced, cupWon, newSpecies: string | null }
openBox(p, seed): { profile, prize }
upgradeGadget(p, id), buyGadget(p, id), buyCosmetic(p, id), wear(p, speciesId, cosmeticId)
shopGadgets(p): string[]
```

`src/core/save.ts`: `loadSave(storage)`, `writeSave(storage, save)`,
`createProfile(name, face)`; `storage` is an injected `getItem`/`setItem` object,
so core stays off the DOM.

`src/core/training/`: as in note 05, Build notes. `createRun(seed)`,
`stepRun(state, steer, dt)`, `starsFor(points)`.

View modules:

```ts
// src/view/critterModels.ts
createCritterModel(critter: Critter): CritterModel // root, update(), attach(slot, object), react(kind)
type AttachSlot = "head" | "back" | "hands" | "feet" | "under";
type Reaction = "celebrate" | "stumble" | "hop";
// src/view/portraits.ts, cached data URLs from one shared small renderer
critterPortrait(speciesId, colourHex, hat?): string
gadgetPortrait(id): string
// src/view/gadgetModels.ts
createGadgetModel(id): { object: Object3D; slot: AttachSlot; setActive(on: boolean): void; update(dt: number): void }
// src/view/themes.ts
THEMES: Record<ThemeId, Theme> // palette, sky, light, props
// src/view/trainingScene.ts
createTrainingScene(container, { terrain, critter, seed, onEvent, onDone }): handle
// src/view/homeScene.ts
createHomeScene(container, critter): { setCritter(c), celebrate(), dispose() }
```

## Art direction

Bright, toy-like, rounded. Close to the mood of the genre, with every shape and
colour our own.

- **Smooth, not faceted:** smooth shading on rounded shapes; chunky
  proportions with a big head (about 45% of the body), big eyes with a highlight
  and a white of the eye, short limbs. Cute from behind and above, which is
  where the race camera sits: ears, tail and back markings carry the species.
- **Light:** hemisphere light plus a warm sun, soft shadows, saturated colours,
  no grey. Water turquoise with a white foam edge and moving highlights. Track
  tiles in two alternating tones instead of thin white lines on a flat field.
- **World:** a floating island over sea or cloud, a soft sky gradient, puffy clouds,
  props in clusters at the sides, bright coloured edges on platforms, climb walls
  with holds, vines or planks so they read as climbable.
- **Effects:** dust, splash, speed streaks when a gadget fires, confetti at the
  finish. Pooled and cheap: 60 fps on a mid-range phone, under about 150 draw
  calls.

## Screens

Portrait phone first, landscape works. White rounded cards, chunky buttons with
a darker bottom edge, thick friendly type, terrain colours as in the race.

1. **Players:** pick a face, or add one (name and face).
2. **Home:** the critter large in 3D in a meadow; coins top right; name, power
   and the four skill bars; arrows to change critter; big Race button, then
   Train, Gadgets, Shop, Boxes (with a count). One button pulses, the next
   sensible step (`src/app/hints.ts`): boxes when there are any, the first level
   up, training until the critter is ready for the next race (note 10, S1), else Race.
   The Shop has a mark when a gadget can be paid for, and once for each thing for
   the meadow that comes in reach.
3. **Train:** four big skill tiles with bar against the ceiling and the
   one that helps most in the next race flagged, and that race on top (note 10,
   S1); tap to play; stars and gain at the end; Again or Done.
4. **Cup map:** a winding path of five steps with ticks, the prize at the end,
   cup name and ceiling; arrows to earlier cups.
5. **Race setup:** side-view strip of the track, special rule, rivals' faces, a flame
   at that of the challenger (note 10, T2),
   gadget cards with matched ones first and marked, big Go button.
6. **Race,** then **results:** podium, places, why, coins, box, cup progress.
   Buttons: Next race or Retry, Train (names the skill to train), Home.
   Winning the Starlight Cup leads to the **ending** first: all critters on a
   podium in the meadow at night, fireworks, the golden acorn, "You did it!",
   then home. It comes once per player, also when they left before seeing it. The
   acorn then shows by the player's name. Cups stay open for replays, and Race
   leads to the map of the last cup. The map's head has a trophy for each cup.
7. **Gadgets:** card grid by tier, locked ones as silhouettes, level up.
8. **Shop:** gadgets and cosmetics with a try-on. **Box:** tap to open.

The old test menu stays behind `?test` for tuning and the review scripts; `?auto`
and the other race URL options keep working.

## Home habitat (#54)

- The home meadow has six fixed spots around the critter: house, water, tree,
  play, path and sky. Each spot holds one item or its plain default.
- Three items per spot, 18 in all, bought with coins (100 to 800) in a "Home"
  tab of the shop, tried on live in the meadow. Owned items swap freely.
- Items are per player, shared by all their critters, and never change stats.
- Other owned critters stroll about in the meadow, up to three; tapping one
  makes it hop.
- Save: `habitat: Record<spot, itemId | null>` and `habitatOwned: string[]`,
  both optional on load, so version 1 saves stay valid.
- Boxes never hold habitat items; they are something to save up for.
