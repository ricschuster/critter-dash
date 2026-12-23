# 10 Release quality: closing the gap to popular games

Status: written 2026-12-22. The owner asked for a game on a par with the popular
games of its genre on the Play Store, with Claude making the decisions. Owner's
rulings: game quality only (no store work yet); in races **cheering only**, no
steering; improve but keep the identity (critters, low-poly look, approved music);
saves keep working; test in an emulator. Where this note differs from an earlier one,
this one wins. Numbers are tuning starts.

## The gap

Already on a par: look, sound, number of race modes, no ads or limits. Behind:

1. Races are passive, and a critter in the lead runs alone on the screen.
2. The four mini-games are one mechanic in four settings.
3. All cups are done after about 85 training runs and 45 races, then goals run out.
4. Results are a static card; nothing buzzes; the title screen is bare.
5. Ten critters is a small collection.

## A. Cheering and race drama

- **Tap anywhere** in a race to cheer: a heart or note pops at the finger, the
  critter perks up, a meter by the critter fills. Eight taps fill it; it drains
  slowly (full to empty in 4 s). Full: a **Cheer Dash**, +10% speed for 2 s, with a
  burst. At most three a race, 5 s apart; the meter shows how many are left.
- Not cheering is fine: nothing is lost and no text scolds. A hand icon shows the tap
  in the first race only.
- Core: `Entry.cheers?: number[]`, start times of the dashes. `simulateRace` stays
  pure. A dash changes nothing before its start, so the view solves the race again with
  the new time and swaps the result without replaying past events. Rules (count,
  spacing, boost) are enforced in core.
- Family Race: cheering is for show, no boost, as everyone shares one screen.
- Balance targets of note 06 hold for a player with two dashes; without any, the cup
  final at 75% may be up to 8 points lower.
- **Never alone:** a chip under the place shows the nearest rival's face and the gap in
  seconds. When that rival is within about 12 m, the camera eases out so both are in
  view.
- **Photo finish:** the line crossed within 0.35 s of a rival plays about 1 s in slow
  motion. Not with calm effects.
- **Buzz:** short vibrations for Go, cheer dash, gadget, finish, and in training for
  bumps and golden acorns. One switch in the settings, on by default.
- The results come at most 4 s after your critter is in, or on a tap.

## B. A twist for each mini-game

Drag to steer, acorns, 100 points and the star levels stay. Each gets one thing of its
own, seen in every course, never needed for one star.

| Skill | Twist |
| --- | --- |
| Run | **Hop pads:** a leap over logs, with an arc of acorns in the air |
| Swim | **Currents:** bright streams that carry the critter along and sideways |
| Climb | **Rolling pinecones:** they come down a marked lane; a shadow warns 1 s ahead |
| Fly | **Rings:** glide through; each ring in a row is worth more, up to a cap |

- An unbroken line of acorns gives a rising callout at 10, 20 and 30. For show only.
- Star aims by bot: the loose bot 1 to 2 stars, decent 2, best 3, the same for all
  four within 8 points.

## C. Long-term goals

- **Sticker album:** 40 goals on five pages of eight (Racing, Training, Collecting,
  Friends, Silly). Each shows its progress, pays coins, and never expires. No daily
  goals. A full page gives a hat or colour found nowhere else. Goals already met by an
  old save are given on load, as one batch.
- **Star Cups:** open with the golden acorn. The six cups again at ceiling 100, every
  race with a special rule, stronger rivals. Winning the final puts a star on that
  cup's trophy. Aim: all skills at 100 and a level 6 gadget win the final in 45 to 60%,
  a top gadget in 60 to 75%.
- New friends: 12 stickers, 28 stickers, three stars, six stars.
- The home screen has an Album button with a count of new stickers.

## D. Pay-off and first impression

- Results open on a short 3D podium in the race's world: the top three, confetti, your
  critter cheering or being a good sport. Then the card slides up. A tap skips.
- Coins and boxes fly to their counters; a skill that rises ticks up with sound.
- The title screen shows the 3D meadow with critters running past, behind the logo.
- **Own typeface:** a rounded display font (OFL licence, shipped with the game) for all
  text. Until now an Android device showed its plain system font.
- A new critter has a name already filled in, with a dice button for another; typing is
  a choice, not a gate.
- One clear step at a time for a new player: critter, one training run, first race
  within two minutes of opening the game.

## E. Four more critters

| id | Name | Strong | Second | Weak | Helpful quirk | Silly quirk | From |
| --- | --- | --- | --- | --- | --- | --- | --- |
| turtle | Tilda | swim | climb | run | shell-surf (swim) | shell-hide (run) | 12 stickers |
| frog | Fred | run | swim | fly | mega-hop (run) | fly-snack (run) | 28 stickers |
| koala | Kiki | climb | swim | fly | tree-hug (climb) | leaf-munch (climb) | 3 stars |
| bat | Bruno | fly | climb | run | echo-dash (fly) | upside-down (climb) | 6 stars |

## F. How we know

- **Measured:** balance and pace scripts, frame rate and memory on an emulator, cold
  start, all browser tests, screens at small phone, phone and tablet sizes, both ways up.
- **Judged:** separate reviewers who did not build it play the whole game and score it
  against what popular games in the genre offer. Every serious finding is fixed.
- **Not provable here:** whether children enjoy it. That is the family playtest.

## Build notes

Each package adds its results here.

### B. A twist for each mini-game (2026-12-22)

- **Course:** three of the nine pieces have the twist, one early (2nd or 3rd), one in
  the middle (5th or 6th), one late (7th to 9th). Four pieces for each terrain, also
  mirrored, never repeated. The magnet never lies in a twist piece. The rest are the
  shared pieces of note 05.
- **Hop pad:** leap of 14 m and 1.4 s, 2.6 m high, over two obstacles at most, with
  five acorns in the arc. They are only reached by leaping (or with the magnet).
- **Current:** 40% faster forward, sideways along the stream. It moves the critter and
  its goal alike, so a thumb held still rides along and any steering wins.
- **Pinecone:** shakes 1 s at the top of its lane, then rolls at 6 m/s. Lane and
  obstacles together always leave 3 m open. No acorn lies where it meets the critter.
- **Rings:** a row of four is worth 1, 2, 3 and 4 points and takes the place of ten
  acorns. A miss or a new row starts at 1 again. The magnet does not pull rings.
- **First time:** the first twist comes in its simplest form, with acorns leading
  through it and the yellow "you" arrow bouncing over where to go. This repeats until
  the player has leapt, been carried, flown a ring or seen a pinecone go by
  (`seenHints`: `twist-<terrain>`).
- **Lines:** "Nice!", "Super!", "Wow!" at 10, 20 and 30 acorns.
- **Hooks:** the scene sends `bump` and `golden` events, for vibration.

Bots over 200 seeds, average points and stars
(`TRAINING_TABLE=1 npx vitest run tests/unit/training.test.ts`):

| Terrain | Loose | Decent | Best |
| --- | --- | --- | --- |
| Run | 51.1, 1.31 | 78.8, 2.40 | 96.1, 3 |
| Swim | 50.0, 1.26 | 76.9, 2.30 | 96.9, 3 |
| Climb | 48.8, 1.20 | 75.8, 2.17 | 96.3, 3 |
| Fly | 53.3, 1.41 | 76.9, 2.31 | 98.9, 3 |

The widest gap between terrains is 4.5 points; the unit test holds it under 8.

Draw calls, average and most in one run, before and after: run
60, 77 to 62, 79; swim 60, 74 to 61, 76; climb 35, 42 to 37, 49; fly 44, 49 to 46, 51.

### E. Four more critters (2026-12-22)

- **Core:** Tilda, Fred, Kiki and Bruno are in `SPECIES` with the leanings and quirks of
  the table. How a player gets them belongs to package D.
- **Rivals and balance unchanged:** made-up rivals come from `RIVAL_SPECIES`, the species
  in the cups' cast, so the four can never be drawn. Plans of every cup, Wild Race, trail,
  relay and family race, and 360 race results, were the same before and after. A unit
  test guards it. Only the review view `?relay` can show them as rivals.
- **Looks:** builders in `src/view/critters/newSpecies.ts`, shared joints in `common.ts`.
  New rig parts: a wing skin (bat) and a folding shin (frog). From behind they read by
  the plated shell, the eye bumps and folded legs, the pale round ears, and the tall ears
  and pink wings. One mesh each, 7,200 to 8,400 triangles (the first ten: up to 6,900).
- **Quirks:** each has its own prop: surfboard, spinning shell, lily pad, fly and tongue,
  tree trunk with a heart, leaf sprig, sound rings, perch.
- **Sounds:** each has its own short tune in the effects sprite, which grew from 445 KB
  to 493 KB. Quirks use the existing sounds.
