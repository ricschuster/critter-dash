# 11 Playtest wishes: boxes, wearables, festivals, events, friends

Answers the comments of the first family playtests (2026-12-23). The owner left the
design decisions to Claude. Extends `06_prototype.md`, `07_beta.md` and `10_release_quality.md`.

| Comment | Answer |
| --- | --- |
| Different kinds of boxes | A. Four kinds of box |
| More hats and wearable things | B. Four places to wear something, 40+ new things |
| More gadgets | C. Nine more gadgets |
| More characters | D. Ten more friends |
| Seasonal things that come back | E. Four festivals, every year |
| Special events | F. An event every week |
| Acorns not picked up | G. What touches is taken |

Rules that hold for all of it: nothing costs real money, boxes are never sold, nothing is
lost when a festival or event ends, no reward is for logging in (only for playing), and wearing
things never changes stats. Old saves load with everything they had.

## A. Four kinds of box

| Id | Name | Holds | Comes from |
| --- | --- | --- | --- |
| `surprise` | Surprise Box | As today (60% gadget, 25% coins, 15% cosmetic) | As today |
| `cute` | Cute Box | One thing to wear, a colour or a home thing, never a double while something is missing | Cup race 3 of each cup in place of its surprise box; second round of an event; every 2nd present of a visitor that has a box |
| `legendary` | Legendary Box | 50% a new sparkle or sunburst gadget (sunburst from one cup earlier than elsewhere), 50% something legendary to wear; never a double while something is missing, then 300 coins | One of the two boxes of a cup win and of a Star Cup win; first win of an event's last round |
| `festival` | Festival Box | One thing of that festival, never a double while something is missing, then 100 coins times the cup scale | The festival's present track |

- `profile.boxes` stays the number of surprise boxes. New: `profile.specialBoxes:
  { cute, legendary, festival }`. A festival box opened outside a festival gives a thing of the last
  one that ran; the box remembers nothing.
- Prizes may be a home item: `{ kind: "item", id, duplicate, coins }`.
- `openBox(p, seed, kind = "surprise", day)`. All kinds count for the album's boxes.
- Surprise and Cute Boxes hold all cosmetics with a price, plus (Cute only) the `cute` set.
- The Boxes screen shows the kinds the player has as a row of boxes to pick from; each kind has its own
  3D box (surprise as today; cute pink with a bow and ears; legendary dark blue and gold with a glow;
  festival in the festival's colours) and its own opening. The home badge counts all kinds.

## B. Wearables

Four places, one thing in each: `hat`, `neck`, `face`, `back`. `OwnedCritter` and `Critter` keep
`hat` and gain an optional `wear: { neck?, face?, back? }`. While a gadget in the "back" slot is worn in
a race, the thing on the back is not drawn. A gadget that is a mask (Bubble Snorkel) hides glasses the same way.
Everything else is always drawn.

`cosmetics.ts` has one list of wearables: `{ id, name, slot, price, from }`, `from` is `shop`,
`album`, `cute`, `legendary` or a festival id. `HATS` and the other names in use stay as filters of it.

- **Shop hats (8):** sailor-cap 100, cowboy-hat 120, chef-hat 120, strawberry-hat 150, frog-hood 180,
  top-hat 200, viking-helmet 250, unicorn-horn 300.
- **Shop neck (7):** red-scarf 80, bow-tie 80, bandana 90, striped-scarf 100, bell-collar 100,
  flower-lei 120, rainbow-scarf 180.
- **Shop face (5):** round-glasses 100, sunglasses 120, moustache 140, heart-glasses 150,
  star-glasses 160.
- **Shop back (4):** backpack 120, red-cape 200, butterfly-wings 250, balloon-bunch 250.
- **Cute only (4):** kitten-ears (hat), cloud-scarf (neck), daisy-glasses (face), teddy-backpack (back).
- **Legendary only (4):** phoenix-crown (hat), star-necklace (neck), rainbow-cape (back),
  dragon-wings (back).
- **Festivals (12):** see E.

The shop's tab "Hats" becomes "Wear", with the four places as headings or chips in it. Things that are
not for sale are shown there only when owned. Rivals and guests keep hats; rivals in events and
festivals wear more.

## C. Nine more gadgets

Same tiers, boosts and rules as before; `npm run tune` decides small changes of a boost, as for the first
fourteen. No sprout is added, as every player starts with all of those.

| Id | Name | Tier | Terrains | Slot | Joke |
| --- | --- | --- | --- | --- | --- |
| `banana-slide` | Banana Slide | splash | run, swim | under | Rides a banana peel that slides on anything |
| `paper-plane` | Paper Plane | splash | fly | under | Sits on a folded plane with a crayon face |
| `yoyo-rope` | Yo-Yo Rope | splash | climb | hands | A yo-yo that pulls its owner up |
| `jelly-jet` | Jelly Jet | sparkle | swim | back | A wobbling jellyfish that squirts |
| `pogo-mushroom` | Pogo Mushroom | sparkle | climb, run | under | A mushroom that bounces |
| `bee-balloon` | Bee Balloon | sparkle | fly, climb | back | A round bee that takes flying seriously |
| `teapot-rocket` | Teapot Rocket | sunburst | run, climb | back | Steam out of the spout |
| `moon-bubble` | Moon Bubble | sunburst | swim, fly | under | Floats in a soap bubble with a little moon |
| `disco-wheels` | Disco Wheels | sunburst | run, swim | feet | Roller skates with mirror balls |

## D. Ten more friends

Each joins like the others: 55% of the ceiling, its own model, voice, two quirks, pattern and a welcome.

| Id | Name | Strong, second, weak | Good quirk, silly quirk | How it is won |
| --- | --- | --- | --- | --- |
| `pig` | Paula | run, swim, climb | Mud slide (run), Truffle hunt (run) | Open 10 boxes |
| `monkey` | Momo | climb, run, swim | Vine swing (climb), Banana break (climb) | Own 8 things to wear |
| `penguin` | Pablo | swim, run, fly | Torpedo (swim), Waddle (run) | Win 1 special event |
| `seal` | Selma | swim, fly, climb | Wave hop (swim), Ball trick (swim) | Meet 5 visitors |
| `octopus` | Olga | swim, climb, fly | Ink jet (swim), Eight high fives (climb) | Own 12 gadgets |
| `cougar` | Cora | climb, run, swim | Giant leap (climb), Yarn ball (run) | Wild streak of 6 |
| `lion` | Leo | run, climb, fly | Mighty roar (run), Mane check (run) | Win 3 special events |
| `reindeer` | Rune | fly, run, climb | Sky trot (fly), Tangled lights (run) | Winter Festival |
| `easter-bunny` | Flops | run, climb, swim | Egg roll (run), Hides an egg (run) | Spring Festival |
| `spider` | Wilma | climb, fly, run | Web zip (climb), Sock trouble (run) | Lantern Festival |

- Winning an event is a win of its last round, once a week at most.
- `FRIEND_REWARDS` gains the sources `boxes`, `wear`, `events`, `visitors`, `gadgets`, `streak` and
  `festival`. A species the game does not know is passed over, as before. Old saves get what they
  have already earned, one welcome after the other.
- A festival friend can only be won while its festival runs, and is kept for ever. The friends page
  says when: "Comes in December".
- Rivals stay the eight species of the cups, so the balance of cups and trails does not change. The new
  ones show up as guests (two each, not the festival three) and in events.
- The three festival species stand last in `SPECIES`.
- The spider must be cute: round, fuzzy, big eyes, striped socks. Nothing that scares a small child.

## E. Four festivals, every year

`src/core/season.ts`, pure, from the day number the app makes. `festivalOf(day)` gives
`{ id, year, start, end, daysLeft } | null`; `nextFestival(day)` the one after.

| Id | Name | When (both days included) | Token | Friend |
| --- | --- | --- | --- | --- |
| `winter` | Winter Festival | 1 December to 6 January | snowflake | reindeer |
| `spring` | Spring Festival | 21 days before Easter Sunday to 7 days after | painted egg | easter-bunny |
| `summer` | Summer Festival | 1 July to 15 August | seashell | none, a second box |
| `lantern` | Lantern Festival | 10 October to 5 November | pumpkin | spider |

Words on screen may say Christmas, Easter and Halloween ("Merry Christmas!" on 24 to 26 December).
`year` is that of the start, so the winter one is a single festival across New Year.

**Things (3 to wear and 1 for home each):**

- winter: santa-hat, antler-band (hats), candy-scarf (neck); home `christmas-tree` (tree)
- spring: bunny-ears, egg-hat (hats), carrot-tie (neck); home `egg-nest` (play)
- summer: ice-cream-hat (hat), snorkel-mask (face), shell-necklace (neck); home `sand-castle` (play)
- lantern: witch-hat, pumpkin-hat (hats), bat-cape (back); home `jack-lantern` (path)

**Tokens and the present track.** Every race pays 1 token, 2 for a top 3 and 3 for a win; every training
run pays 1. Tokens are not spent: they fill a track of presents, handed out at once, like stickers.

| Tokens | Present |
| --- | --- |
| 3 | The first hat |
| 8 | 60 coins times the cup scale |
| 15 | The friend (summer: Legendary Box) |
| 25 | Festival Box |
| 35 | The home thing |
| 50 | Cute Box |
| 65 | Festival Box |
| 85 | Legendary Box |

After 85 every 20 tokens give a Festival Box. A present that is already owned from a year before
pays 100 coins times the cup scale instead. Each year the track starts again at 0, so whoever missed
something can get it the next year. The friend at 15 is about 6 races and some training: one or two sittings.

State: `profile.festival: { id, year, tokens, given } | null`; another festival or year starts a new one.
What was earned is safe in `cosmetics`, `habitatOwned` and `critters`.

**The world joins in** while a festival runs:

- Home meadow: winter snow on the ground tint, falling flakes, a string of lights and a snowman; spring
  painted eggs in the grass and blossom petals; summer bunting, a beach ball and a parasol; lantern
  glowing pumpkins, warm dusk light and paper bats. Decor never covers a habitat spot.
- Races: rivals without a hat wear a hat of the festival, and the start and finish arches get its colours.
- Home has a festival button with the token count and a badge for new presents. It opens the festival
  page: the track of presents, how many days are left, and what comes next. Outside a festival the
  page is reached from the event page and says when the next one starts.
- Results show the tokens won and any present reached.

## F. An event every week

A new race mode `event`, a card in the race hub, open once the first cup race is cleared. A week starts on
Monday; `week = floor((day + 3) / 7)`. The events take turns, the same for everybody:

| Id | Name | What is special |
| --- | --- | --- |
| `piggy-parade` | Piggy Parade | All five rivals are pigs in funny hats; rule mud |
| `giant-race` | Giant Race | One rival is a giant (drawn 1.7 times as large) and the one to beat |
| `turbo-day` | Turbo Day | New rule `turbo`: everyone runs, swims, climbs and flies 25% faster |
| `penguin-party` | Penguin Party | All five rivals are penguins with scarves, in the snow world |
| `gadget-storm` | Gadget Storm | Rule gadget-fest, every rival has a top gadget |
| `costume-ball` | Costume Ball | Rivals from all species, each dressed up in all four places |
| `tiny-race` | Tiny Race | Everyone is tiny (0.6), the track is the same; rule tailwind |
| `lion-kings` | Lion Kings | Five lions with crowns in the canyon |

- Three rounds, each its own track made from the week (as `wildTrack`). Round 2 opens with a top 3 in
  round 1, round 3 with a top 3 in round 2. Rivals are matched to the player as in Wild Race at a streak of
  0, 1 and 3, so a new player and a champion both have a fair race.
- First top 3 in round 1: a surprise box. First top 3 in round 2: a Cute Box. First win of round 3: a
  Legendary Box, and the event counts as won. Every round can be raced again for the usual coins.
- State: `profile.event: { week, done: 0 to 3 }` and `profile.eventsWon`. A new week starts at 0.
- The event page: the event's name and picture, its three rounds, the days left, and what next week brings.
- A rule that only an event has (`turbo`) is not drawn by Wild Race and is not in the album's "all 4 rules".
- Sizes are view only: `Critter.size?: number`.

## G. What touches is taken

An acorn, golden acorn or magnet that the drawn critter touches is picked up. Today only one instant counts:
the middle of the critter passing the acorn, at most 0.7 m to the side, while the critter is about 1.3 m wide
and long and the acorn 0.85 m wide. So an acorn at the shoulder, or one swiped into just after
the nose has passed, goes through the body.

- The pickup zone is the drawn overlap, in all four games: to the side half the critter plus most of the
  acorn, along the way from nose to tail for as long as they overlap, and the same up and down in a leap.
- An acorn counts as missed (streak) only when the whole zone has passed it.
- Star marks are checked with `npm run training`; if three stars become clearly easier than before, the marks
  move, not the zone.

## Testing dates

`?date=2027-10-31` sets the day for the whole app (dev, tests and playtests). No other setting changes it.

## Build notes

Each package adds its notes here when built.

### D. Friends, first four

Pig, cougar, lion and penguin (2026-12-23), in this order after the bat in `SPECIES`.

- **Looks:** builders in `src/view/critters/wildSpecies.ts`, one mesh each, 5,800 to 8,100 triangles.
  From behind they read by the folded ears and the curl, the dark ear backs and long dark-tipped tail,
  the mane and tail tuft, and the black back with golden neck patches and white flipper edges (the
  puffin is navy, with a crest).
- **Hats:** checked with all twelve, front and back. The lion wears them on top of the mane, with places
  of their own for the headphones, the wizard hat and the boppers; its ears sit low at the sides.
- **Quirks:** seven new moves in `animate.ts` (dig, roar, preen, paw, bound, torpedo, waddle) and nine
  props in `jokeShapes.ts`; the mud slide uses the move of the belly slide.
- **Guests:** Truffles and Hamlet, Dakota and Bandit, Rumble and Groove, Snowball and Igloo. A tour is
  now 36 days, so the visitor of a given day is another one than before.
- **Voices:** all ten friends have one, made like the first fourteen: a motif under 1.2 s on
  recorded instruments (`scripts/audio/effects/`, table in its README). Checked by measurement;
  nobody has listened to them yet.
- **Rivals:** unchanged, as `RIVAL_SPECIES` comes from the cast of the cups.
- **The guest as the strongest rival:** holds for champions too since package F (see there).

### A, B, D, E. Rules

Built in `src/core/`. A day is always the number from `today()` in `src/app/today.ts`, which
`?date=YYYY-MM-DD` sets. The core gets it as a last, optional argument; without it no festival runs.

**Boxes** (`boxKinds.ts`, `boxes.ts`)

- `BoxKind`, `BOX_KINDS`, `BOX_NAMES`, `boxesOf(p, kind)`, `boxCount(p)` (all kinds),
  `nextBox(p)` (the kind to open first), `addBoxes(p, kind, n)`, `addWon(p, total, special)`.
- `openBox(p, seed, kind, day)`. `Prize` also has `{ kind: "item", id, duplicate, coins }`.
- `RaceOutcome.boxes` is the total of all kinds, `special` says which of them are special:
  `{ cute?, legendary?, festival? }`. An event pays with `addWon` and fills in both.
- A colour or wearable from a box is always a new one; with nothing left there are coins.
- A Cute Box picks its sort first: cute set 25, shop wearable 40, home thing 25, colour 10. A
  Legendary Box draws sparkle to sunburst 14 to 4, and leaves the promises of the surprise box alone.
- Of the days whose present has a box, about half have a Cute Box, the same days for everybody.

**Wearables** (`cosmetics.ts`, `shop.ts`)

- `WEARABLES`, `findWearable(id)`, `wearablesFor(slot, from?)`, `wearablesFrom(from)`, `SLOTS`.
  `HATS` are the 16 hats of the shop; `findHat` finds any hat and nothing else.
- `wear(p, species, id)` for any place or a colour, `takeOff(p, species, slot)`,
  `wornIn(critter, slot)`, `isWorn(critter, id)`, `dressed(critter, id)` for trying on.
- `Critter.wear` and `OwnedCritter.wear` are left out when empty. Views that cache by look must
  add it to their key.

**Festivals** (`season.ts` for the calendar and data, `festival.ts` for the player)

- `festivalOf(day)`, `nextFestival(day)`, `lastFestival(day)`, `daysLeft(run, day)` (1 on the last day),
  `daysUntil(run, day)`, `findFestival(id)`, `trackStep(id, index)`, `weekOf(day)`,
  `weekStart(week)`, `dateFrom(day)`, `dayFrom(year, month, date)`, `easterOf(year)`.
- `earnTokens(p, tokens, day)` gives `{ profile, gain }`. `FestivalGain` has `tokens`, `total` and
  `presents`, each with its `gift`, `got` ("new", "double", "later") and `coins`. "later" is a friend whose
  species is not in the game yet; `awardAlbum` brings it once it is.
- `settle(..., day)` has it as `outcome.festival`, with its coins and boxes inside those of the race.
  `settleFamily(..., day)` has `festival` by profile id, and its `coins` are those of the race only.
  `applyTraining(..., day)` has `festival`; its coins are not in `coins`, which the end panel shows.
- For the festival page: `festivalState(p, run)`, `nextPresent(state)`, `ownsGift(p, gift)`.
- Home things: `FESTIVAL_ITEMS`, apart from `HABITAT_ITEMS`; `findHabitatItem` finds both. Until they have a
  model the plain default of their spot is drawn.

**Friends** (`album.ts`, `friends.ts`)

- `friendGoals(p, day)`; a festival friend's goal has `festival`, and `open` says whether it runs.
- The event mode writes `profile.event` (`{ week, done }`) and `profile.eventsWon`; the friends follow.

**Pace.** `npm run playthrough`, 50 seeds, outside festivals, mean of the nine kinds of player: races and
training runs per cup stay the same. Coins earned are 7 to 11% lower per cup, as a cosmetic is never a
double and a cup has two surprise boxes fewer. A player has 0.4 gadgets fewer after the first cup and
0.5 to 0.8 more from the second on, and 24 wearables and colours at the end instead of 12.

### C. Nine more gadgets

- **Numbers off the tier table**, so that each of the 23 is the best of its tier on at least 3 of the 30 cup
  tracks and none on more than 43% (new ones: at most 30%):

| Gadget | Boost | Charge |
| --- | --- | --- |
| Banana Slide | 20.8% (table 19.6) | 0 |
| Paper Plane | 30.5% (28) | 0 |
| Yo-Yo Rope | 26.7% (28) | 3 s (0) |
| Jelly Jet | 33.5% (36) | 0 (3 s) |
| Bee Balloon | 29.7% (25.2) | 3 s |
| Moon Bubble | 32.5% (31.5) | 4 s |
| Bubble Snorkel, was there before | 27.5% (28) | 0 |
| Dandelion Puff, was there before | 26.7% (was 23) | 0 |
| Firefly Boots, was there before | 38.5% (36) | 3 s |

- **Rivals** choose from all 23. `rivalGadget` ranked by the seconds of matching track alone, which with
  many gadgets of two terrains gave nearly all rivals the wide, weak ones. It now ranks by boost times the seconds
  the gadget can really run there (after charging, at most uses times seconds).
- **Rival skills retuned**, as a player has more good gadgets to choose from: the shares of the cups, trails,
  relays and Star Cups were fitted to the win rates from before, and `WILD_START` went from 0.975 to 0.9875.
  `npm run tune` is inside its targets but for two Star finals at gadget level 10: Maple 57% and Starlight 59.8%
  (aim 60 to 75), with Starlight at 60.3% at level 6 (aim 45 to 60). There the challenger, who gets a
  gadget like the player's, now has five to choose from instead of two, and more or less skill hardly helps.
- **Pace** (`npm run playthrough`, mean of nine kinds of player): 13 to 15 training runs and 6.6 to 7.5 races a
  cup, as before. A player owns 19 of 23 gadgets at the ending (before: 14 of 14) and has
  fewer unspent coins. More than four tries at one race in the Snowflake Cup: 12% of players, before 8%.
- **Looks:** shapes in `src/view/gadgets/moreShapes.ts`, builds in `gadgetModels.ts`. Faces look back, to the
  race camera. The mushroom changes `rideHeight` while it hops, so the rider hops along. The bubble is a
  cushion until it is used, then swells up round the rider (new material `SOAP`).
- **Sounds:** all gadgets share the effect of a gadget use; there is none per gadget, so none was added.
- Gallery: `?sheet=gadgets&gadget=<id>,<id>&species=<id>,<id>` shows some gadgets on some species.

Eased after the merge, as the rivals' new gadgets made two races a wall: Red Rock race 2 (share 0.595) and the
Snowflake final (0.72). Simulated players who need more than four tries at one race there: at worst 28%
instead of 38%, and 14% instead of 24% for the casual one.

### G. What touches is taken

Causes, measured on the models (unit tests in `tests/unit/trainingPickup.test.ts`):

- Only the step in which the critter's middle passed an acorn counted (one step of about 0.17 m), so
  an acorn swiped into with the nose already past it went through the body. This was the main cause.
- Sideways reach was 0.7 m (golden 1.1 or 0.9, chase 0.76). The critters are 1.0 to 1.9 m wide (body about
  1.3 m, wings and arms up to 2.7 m in the air) and an acorn with its rim about 1 m.
- Nose to tail is about 1 m ahead and 1 m behind the path point (long tails up to 2.2 m behind).
- Height was tested against the critter's height at the acorn's place only, with 1 m.
- The view adds little: the drawn critter trails a fast swipe by up to 0.25 m and turns its nose up to
  0.4 m into it, and runs under one step ahead. Collected acorns are hidden at once. No change there.

The zone, checked in every fixed step, in `PICKUP_REACH` (metres from the critter's middle):

| Pickup | To the side | Ahead and behind | Up and down |
|---|---|---|---|
| Acorn | 1.0 | 1.3 | 1.2 |
| Golden acorn | 1.25 | 1.5 | 1.4 |
| Magnet | 1.15 | 1.4 | 1.3 |

It is one size for all species; wing tips and long tails do not take. The separate reaches for chase and
golden acorns are gone. A line breaks only when an acorn has left the zone behind.

Stars: with the old marks (25, 55, 80) a decent simulated player got three stars almost every time (mean
points 79 to 95 in the first cup) and one who never steers passed 25 in two runs of three. The marks are now
45, 68 and 92. Mean stars in
`npm run training`, normal runs, before and after: decent 2.2 to 2.7, now 2.4 to 3.0; loose 1.2 to 1.5, now
1.3 to 1.9; best 3.0, now at least 2.96. A little kinder on purpose: the top mark stays within reach of a
flawless run in the first cup, and a child who ignores the rings still gets two stars in fly.

### D. Friends, monkey, seal and octopus

Monkey, seal and octopus (2026-12-23), in this order after the penguin in `SPECIES`.

- **Looks:** builders in `src/view/critters/seaAndTree.ts`, one mesh each, 6,100 to 8,300 triangles.
  From behind they read by the big side ears and the curled tail, the spots and the two hind flippers,
  and the round flecked dome with arms on all sides.
- **Octopus arms:** two on each of the four leg bones, so the usual moves work. The second arm of a pair
  wears a copy of the paw gadget (`hand2`, `foot2` in `Fit`): eight skates, eight springs, eight boots,
  and mitts on the front four. That is four more draw calls while it wears foot gadgets.
- **No tail:** `tail` is now optional in `CritterParts`. The seal's hind limbs are its tail flippers.
- **New traits:** `limbs` (smaller swings, for flippers and arms), `gallop` (less of it moves the limbs in
  turn) and `jelly` (squash and stretch in the hop). The seal bounces high and soft on its belly.
- **Quirks:** six new moves in `animate.ts` (vine, snack, porpoise, balance, jet, fives) and six new props
  in `jokeShapes.ts`; the vine is the old one.
- **Guests:** Coco and Bongo, Marble and Snorkel, Squiggle and Inky. A tour is now 42 days.
- **Voices:** made together with those of the first four (see there).

### B. Wearables, art

All 56 things have a shape. Hats are in `hats.ts` and `moreHats.ts`; the rest in `wearNeck.ts`,
`wearFace.ts` and `wearBack.ts`, with the building blocks of all of them in `wearKit.ts` (all under
`src/view/critters/`). `wear.ts` is the way in: `WEAR_IDS`, `wearGeometry`, `hatFit`, `wearAlone`.

- **Made to measure.** `measure.ts` measures each species once, from its own geometry: the tightest way
  round between head and body (the neck), the skin round the trunk from nape to tail, the eyes and the
  nose. Neck cloth is bent to that skin, capes are draped over it (over the shell and the spines too) and
  end before the tail, glasses sit on the eyes. A new species therefore needs no numbers.
- **To tune a species,** add to its `fit` (`parts.ts`): `neck: { at, tilt, grow }`, `face: { at, scale,
  turn, lip }`, `backs: { "<id>": { at, tilt, scale } }`, and `hats` as before. New hats use the place of an
  old one of the same kind (`SITS_AS` in `wear.ts`). Only the frog needed a number (`face.lip`). The
  measures expect the head and torso parts to be closed skins round their centres, the eyes to be a
  pair at both sides of x = 0, and `fit.back.tilt` to be 0 on four feet and pi/2 on two.
- **From behind** every neck thing has something at the nape: scarf ends and a knot, a second bow, the
  corner of the bandana, bells, stars, shells. Under a cape a scarf has no ends behind.
- **One draw call.** All of it is in the one mesh of the critter. The things on the face and the back have
  a bone of their own; a gadget in "back" shrinks the back one to nothing, and one in "head" (the
  Bubble Snorkel is a mask) does so with glasses, not with a moustache. Both return on `detach`. Nothing sways.
- **Weight:** new things have at most 1,600 triangles, most of them 300 to 1,500.
- **Look keys:** `lookKey(critter)` in `src/core/look.ts`, for anything that keeps a drawing per look.
  `CritterFace` and `Face` take `wear`; `WearPic` (also as `HatPic`) draws any thing on its own.
- **To look at them:** `/dev/gallery.html?sheet=wear&slot=neck` shows a slot on the fox;
  `&thing=red-scarf,red-cape` shows those on all species, `&view=front,behind` picks the cameras. In a
  race, `?auto&wear=red-cape.beanie,backpack` dresses the lanes in turn.
- **Known:** ears come through hats, as before. The upright tail of the flying squirrel covers most of
  what is on its back. Balloons reach higher than the "you" arrow, which is drawn over them. A neck
  thing on the lion is half under its mane in front.

### D. Friends of the festivals

Reindeer, easter bunny and spider (2026-12-23), in this order at the end of `SPECIES`.

- **Looks:** builders in `src/view/critters/festiveSpecies.ts`, one mesh each, about 8,300 triangles.
  From behind they read by the pale antlers, white rump and snow dots; the painted lines and dots of an
  Easter egg over a white back, the lop ear and the big round tail; the heart on a fuzzy round body
  and eight striped socks.
- **Reindeer:** the nose is dark brown and stays so: no glowing red nose. The antlers go out before they
  go up, so hats sit between them. The bell hangs low on the ruff, so that the throat is free.
- **Lop ear:** `leftEar` in `CritterParts` gives a species a left ear of its own. It is built on the right
  like every other part, and mirrored.
- **Spider:** two big eyes, and two small ones in dark plum that look like freckles. Two legs on each leg
  bone, as for the octopus, so all eight wear skates (`hand2`, `foot2`).
- **Quirks:** six new moves in `animate.ts` (trot, tangle, eggride, hide, zip, sockhop) and eight new
  props in `jokeShapes.ts`. The egg of the egg roll is the one that is hidden, only larger.
- **Guests:** none, on purpose: a friend that comes with its festival is not met before it. The halves
  that a tour of visitors starts and ends with are still those of `SPECIES`; the second one now has
  fewer guests, and a tour still has 42 days.
- **Voices:** made together with those of the first four (see there).

### F. An event every week

Rules in `src/core/modes/event.ts`, payment in `settle.ts`, screens in `src/app/screens/Event.tsx`,
`src/app/eventParts.tsx` and `event.css`.

- **Ref:** `{ mode: "event", week, round }`, rounds from 0. `eventOf(week)`, `eventTrack(week, round, cup)`,
  `eventDaysLeft(week, day)`, `eventDone(p, week)`. `outcome.advanced` is a round cleared for the first
  time, `outcome.eventWon` the last one.
- **Tracks** are wild tracks, drawn again until the event's rule matters on them. Without a world of its own
  an event takes the worlds the player has reached in turn.
- **Over midnight:** a race counts for the week it was planned for, unless the player has begun a newer one;
  then it only pays coins. A stored week after today comes from a clock that ran ahead and blocks nothing.
- **Fair rivals:** five of a kind would be far too fast on a track they like. Parades and the ball therefore get just the
  skill that makes them as fast as the usual rivals would be. In the Gadget Storm rivals have less skill
  for their top gadgets (sunburst and sparkle, level 5, five different ones).
- **The star of a race:** `withChallenger(..., star)` makes one rival the challenger and the fastest on paper, for the
  giant and for the visitor. Where skill and a gadget like yours do not get it there, it takes
  one that does, and whoever would still be faster is held back.
- **Looks:** each parade has six furs, and the one most like the player's critter stays away. Beside rivals of its own
  species the "you" arrow stays all race. At the ball festival things and friends come only in a
  week that lies in their festival as a whole.
- **`Critter.size`** scales the drawn critter with all it wears, its gadget and its jokes. The giant races in the
  lane beside you, away from the camera, and is at most 1.25 on a wall. When all are tiny the camera is
  20% nearer. On the podium sizes stay between 0.78 and 1.35.
- **Turbo** has a bolt as its icon and golden streaks of wind along the track.
- **Hub:** seven cards. Three columns on a wide screen, two on a small phone on its side, and on a small
  upright phone the list scrolls with the usual arrow. "New" is one hint per week (`event-week-<n>`), replaced each week.
- **To look at it:** `?test&auto&event=giant-race&round=2&at=6`, or the whole app with `?date=`.
- **Balance** (`eventRate` in `harness.ts`, two turns of events, wins in percent, by cup):

| | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Round 1, skills at 60% | 41 | 47 | 52 | 37 | 31 | 28 |
| Wild Race, the same player | 33 | 45 | 41 | 28 | 32 | 23 |
| Round 3, skills at 85% | 26 | 40 | 30 | 36 | 27 | 40 |

  From the fourth cup on the rivals of round 3 are 3.5% weaker than a streak of 3 would make them; without
  that only 16 to 23% of the tries there were won.

### E. The world joins in

- The view gets the festival as a value and never looks at a clock: `festival` in `HomeOptions`, `RaceSetup`
  and `RaceOptions`. `useCritterStage` asks `festivalOf(useToday())` and builds the meadow anew when it
  changes; a race keeps the festival of its start (`RaceRun.festival`). Null draws what was there before.
- `src/view/festival/`: `colours.ts` (posts, beam and flags of each), `home.ts` (light, plants and decor of the
  meadow), `track.ts` (signs on the arches, three things beside the track), `flakes.ts` (snow, petals and
  halos, one draw call each), `snow.ts` (whitens whatever looks up, in its own vertex colours).
- Home: small things stand at the two front corners, no taller than 0.62 m, or they would cover the pond.
  One larger thing stands far to the right, for wide screens. The string hangs behind the sky spot, so a
  balloon or rainbow is always in front of it. In winter the item of the house and tree spots gets snow too.
- Models of the four things for home are in `habitat/festive.ts`, which also has the shapes that the decor
  shares (egg, pumpkin, gift, scallop). `Kit` has three new kinds of light: `candle`, `blinkA` and `blinkB`.
- Races: signs and arch colours are part of the arch, and the decor is baked with the props of its
  stretch, so only the snow costs a draw call. It snows in the meadow, autumn, snow and night worlds,
  not on the beach or in the canyon, and never with rain.
- Hats: `dressRivals` in `src/core/festivalHats.ts`, put on in `createRaceRun`, so faces, race and podium agree.
  Whoever wears anything already, a hat or something else, is left alone: that keeps the dressed rivals of
  an event as they are. The critters of the title scene wear them as well.
- Calm effects: 30% of the flakes and petals, no blinking, no flicker, and the string hangs still.
- `?fps` now also shows draw calls at home.

- **Voices:** none yet, as for the others.

### A, B. Shop and boxes, screens

- **Shop, "Wear"** (`ShopTab` id `wear`, was `hats`; the screen also takes `place`). Four chips, head, neck,
  face and back, each with how many the player has of all there are, for sale or not. Won things are first on the shelf
  with a small picture of where they are from (`wonFrom`); those not won yet are not shown, but a line at the end of
  the shelf has pictures of what brings more (`morePlaces`). `shopTab` counts all things to wear;
  `shopPlace` picks the place by the same rule. The badge on the home tile is still only for gadgets and home things.
- **The critter turns** its back to the camera for the place "back": `turn(behind)` on the home and friend scenes,
  `behind` in `useCritterStage` and `useFriendStage`. `CritterFace` has `behind` too, for the prize card.
- **One friend** (`FriendView`): four squares show what it wears. A tap opens that place: the skills make room for
  what the player owns for it, without prices, and "Done" or back closes it.
- **Boxes:** with more than one kind a row of them to pick from; the picked kind stays while there is one. Bodies and
  lids are in `src/view/boxModels.ts` (used by the scene and by the pictures), the openings in `boxScene.ts`:
  surprise as before, cute hops from side to side (hearts), legendary rises, turns and trembles for 2.5 s in growing
  rays (gold fireworks, a blue and gold card), festival shakes with its own particles. Calm effects: shorter,
  no turning, a third of the particles, no fireworks after the burst.
- **The look of a Festival Box** is that of the festival its prize will be from: `boxFestival(day)` in `season.ts`.
- **`BoxPic`** (UI kit): `<BoxPic kind="cute" size={64} />`; for a Festival Box also
  `festival={boxFestival(today())}`. For wherever a box is won.
- A home thing from a box has "Place at home" on its card. Without boxes the screen shows how each kind is won.

### E. The festival page, and presents on screen

- **Page** (`src/app/screens/Festival.tsx`, `festival.css`): tokens and days left ("Ends today" on the last
  day, never hours), the next present large with a bar, how tokens are won, and the eight presents plus
  "+20". A present already owned shows its coins (`giftFor`). A tap on a given one leads to where it is used.
  Between festivals the same page shows the next one: its date, its friend and its things. The event page
  leads there.
- **Pictures and words** of tokens and presents are in `src/ui/kit/festive.tsx`; dates and countdowns in
  `src/app/festivalWords.ts` (days up to 30, weeks before that).
- **Button at home** beside the album, from the first sticker on, as the album. Its badge counts the presents
  since the page was last opened: `festival.seen` in the save, optional, 0 when it is missing.
- **Hint:** one per festival (`festival-<id>-<year>`, replaced each time), after unopened boxes and until the page
  is opened.
- **Greeting:** `greetingOf(day)` in `season.ts`, a banner that takes no tap: 24 to 26 December, 1 January, Easter
  Sunday and Monday, 31 October.
- **Results and training end:** a card for a present, then one line with the tokens. A friend also gets the usual
  welcome at home.
- **Boxes** are drawn with `BoxPic` wherever one is promised or paid. On the cup map each race not yet cleared
  shows its box (`clearBoxes`).
- **Friends page:** progress in words ("4 of 10 boxes"); festival friends say "Comes in December", or "Here now!"
  with the tokens left while theirs runs.
- **e2e tests** open the game on a day without a festival with `quiet()` from `tests/e2e/quietDay.ts`, so that they
  pass on any day of the year. `tests/e2e/festival.spec.ts` sets its own days.
