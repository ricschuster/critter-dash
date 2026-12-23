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
  final at 75% still gives at least 42%.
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

## Round two: rulings after the first independent review (2026-12-22)

A reviewer who built none of it scored the game against popular ones: race readability,
excitement, training, goals and long term pull 5, collection and juice 6, polish, clarity
and small screens 7, text 8. All its findings are taken up. Aim: at least 8 in each.

### R1. Races you feel

- **Meter out of the way:** at the bottom above the track strip, wide and thumb friendly.
  Nothing but the arrow sits on your critter, and the arrow fades 3 s after "Go!", coming
  back when a rival is close enough to confuse.
- **Closer:** 15 to 20% closer when rivals are near; short push-ins on a dash, a quirk and
  the last stretch. The next section must stay visible.
- **Overtakes:** whoosh, a pop of the place number, the passed rival's face with an arrow.
  Taking first place is a bigger moment. Being passed is shown gently.
- **Quirks:** a name bubble ("Mega hop!"), props about twice as large, bigger motion.
- **Dash:** camera kick, big trail, crowd cheer, rivals look round.
- **Cheer skill:** a dash started on a jump, at a wall top or in the last stretch is a
  "Perfect dash": 0.5 s longer. The strip marks these spots. Never a penalty.
- **Finish:** after the line the camera swings low to the front for a close look at your
  critter cheering, or being a good sport; then the podium.
- **Rival chip:** the critter ahead, or behind when you lead; "Neck and neck!" under 0.2 s.

### R2. Training that grows

- By cup: speed up to +8% a cup step (at most +30%), denser and new pieces, and the
  world of the cup. Star levels stay reachable: the decent bot averages 2 to 2.5 stars in
  every cup, the loose bot at least 1.2.
- **Special runs**, about one in five, never two in a row, announced by a picture: Golden
  Rush (golden acorns everywhere), Chase (a friend runs ahead dropping acorns), Night Run
  (glowing acorns). Same stars; a special run pays a few coins on top.
- **Friends catch up:** a critter whose skill is below the best of your critters gains
  double in it, shown as "x2", until it has caught up.

### R3. Collection you love

- **Friends page:** all 14 critters, shadows for the missing with how to win them; tap for
  a big 3D view, power, hat, choose.
- **Winning a friend:** it jumps out of a box in 3D, does its quirk, then its name.
- **Album:** stickers about twice as large, details on a tap, new ones are peeled and stuck.
- **Tablets:** from 700 px wide, type, tiles and race HUD about 1.3 times, height used.
- Small ones: trail and relay cards show track and world; hats fit the new four; the shop
  opens on a tab with something to buy; a skill of 100 is gold and full; no "Weakest" on a
  tie; the sticker toast never covers a face.

### R4. First races of a cup

- With a realistic critter and no cheering, race 1 is won in 55 to 85%, a top 3 in 90% or
  more, and Seashell 1 and 2 are won in 30% or more. A rival is within 12 m at least 65% of
  the time.

## Build notes

Each package adds its results here.

### A. Cheering and race drama

- **Core:** the rules are in `src/core/cheers.ts`. The 5 s run from the start of one
  dash to the start of the next, so there are 3 s between them. A dash is a cut in time
  only: sections and gadgets go by metres, so it runs on over their edges and moves none.
  Tested: a dash at time t changes no position, segment or event before t.
- **Why table:** the time a dash wins stays in the row of the terrain where it ran, as
  with a gadget, so the rows still add up to the gap. A "cheer" row shows what they saved.
- **Meter:** the drain waits 0.7 s after a tap, or a small child tapping twice a second
  would never fill it. After a dash it fills no faster than the next one is allowed, so a
  full meter always is a dash.
- **After a lost picture** the race starts again without its dashes.
- **Results:** 3.8 s after your critter is in, in a family race after the last of the
  family. The "Results" button comes after 1 s, so that cheering fingers do not press it.
- **Balance** (`npm run tune`, 1200 races per starter): two dashes are worth 12 to 15
  points in a cup final at 75%, more than expected. Read as: with two dashes 50 to 65%, and
  without any at most 8 under that range, so 42% or more. The last rivals of cups 1, 3
  and 5 got 0.01 of the ceiling stronger for it. At 100% every final is still won.

| Cup final at 75% | 0 dashes | 2 | 3 |
| --- | --- | --- | --- |
| Meadow | 45% | 60% | 67% |
| Seashell | 50% | 63% | 70% |
| Maple | 46% | 59% | 64% |
| Red Rock | 52% | 64% | 70% |
| Snowflake | 46% | 59% | 65% |
| Starlight | 48% | 61% | 67% |

- **Closeness** at 75%, no dashes: finals end with a median 0.54 to 0.65 s between 1st and
  2nd, and a rival is within 12 m for 93 to 99% of them. First races of a cup are looser
  (3.5 to 4.5 s, 57 to 78%), and Meadow 1 to 3 loosest (5 to 14 s, 35 to 45%), as 75% is
  far more than a player has there. Only a critter in the lead is ever alone.
- **Camera:** it backs off by up to 45% and moves its middle up to 5 m toward the rival.
  In cup finals the nearest rival within 12 m is then in the picture 97% of the time on an
  upright phone (92% without), 98% on a tablet (96%), 99.9% on a phone on its side (99%).
  Farther rivals are only on the chip. No rubber banding.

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

### C. Long-term goals

- **Album:** the goals are data in `src/core/album.ts`; what the profile did not hold
  is counted in `Profile.album.tally` (`tally.ts`). The store gives what is due after
  every change, so no screen has to ask. No goal needs a second player, so there is
  no family goal. A sticker stays when its count falls again (1000 coins saved up).
- **Page rewards:** Winner's Wreath, Propeller Cap, Pearl colour, Heart Boppers and
  Pancake Hat. They are no part of the shop's or the boxes' lists; the shop shows them
  only to a player who has them.
- **Old saves** start with counts their past shows (runs from skill points, wins from
  cups and golds, boxes from cleared steps). The batch shows as the count on the Album
  button, without toasts. The save is still version 1. An older game opens it, but
  drops the album, the stars and the album's hats when it saves.
- **Pace** (`npm run playthrough`, 50 seeds, players that never dress, name or decorate):
  7 to 9 stickers after the first cup, the twelfth in cup 2 to 4, 21 to 27 at the
  ending. Stickers pay about 580 to 880 coins up to the ending, 9 to 15% on top of
  what the players earn otherwise. Races for each cup stay within 0.2 of before.
- **Star Cups:** a race mode of its own (`mode: "star"`, `modes/stars.ts`) on the cups'
  tracks, saved as cleared races a cup in `ModesState.stars`. All six open at once,
  so a child may start with the favourite. A top 3 clears races 1 to 4, a win the final.
  Places pay as in the last cup, a star 400 coins and two boxes.
- **Balance** (`npm run tune`, 1,200 races a starter; best sunburst gadget): the final
  with all skills 100 is won in 53 to 56% at level 6 and 60 to 64% at level 10.
  Races 1 to 4 with skills at 80 and level 3 end in the top 3 in about 80, 72, 66
  and 59%. With skills at 80 the final is out of reach, so training still counts.
  Simulated players take 34 to 39 races for all six stars, 5 to 9 for each.
- **New friends** come from the table `FRIEND_REWARDS`; a species the game does not
  know is passed over and handed out at the first load or award once it is built. Its
  place in the album shows a question mark until then. Home welcomes them.
- The race hub has a sixth card; on its side it is now three by two.

### Balance of the race modes with cheering

The modes of note 07 and the Star Cups were balanced without cheering, and two dashes
made nearly all of them too easy (trail golds 48 to 66%). They are now measured with two
dashes, as the cups are, and the rivals went up: Wild Race starts at 0.975 of your
critter, trails and relays by 0.005 to 0.035 of the ceiling, Star Cup finals by 0.02 to
0.035. The aims of note 07 hold again, with one changed on purpose: a critter with every
skill at the ceiling may make the top 3 in up to 85% (was 75%) at streak 6, since its
rivals cannot go above the ceiling. Measured: 66 to 82%.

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

### D. Pay-off and first impression (2026-12-22)

- **Podium:** `src/view/podiumScene.ts`, in the race's world. The top three stand on the
  steps, relay teams as a team; ours who missed them stand on the grass beside. It is
  alone for 2.5 s, then the card comes; a tap skips. The buttons are there from the
  start, so "Next race" is one tap from the results. Without 3D the flat podium stays.
- **Calm effects:** no confetti, no camera moves, and prizes count up without flying.
- **Prizes:** at most eight coins fly (`src/app/flight.ts`), also from an opened box.
  Moments: first race, race 10, 25, 50 and so on, longest streak, the next ten of a skill.
- **Words:** out of the top 3 now says "Good try!" instead of "Try again!".
- **Title:** `src/view/titleScene.ts`; the players' own critters run past, then the first
  cup's rivals. The load screen in `index.html` has a copy of the logo.
- **First day:** a new player has Train only; gadgets come after race 1, the shop after
  race 2, boxes with the first box or after race 3. The first "Done" leads home, where Race pulses.
- **Time to the first race:** 56 s from opening, with the decent bot at normal speed and
  1.5 s before each tap.

### R4. First races of a cup (2026-12-22)

`npm run playthrough` now ends with a table of the first try at every cup race, by 300
simulated players without cheering. It shows a rival within 12 m for 78 to 99% of every
race, so races were closer than the review had it from made-up saves. What was wrong were
bumps, as rivals rose in even steps whatever the track: Seashell 1 gave a top 3 in only
58%, Seashell 3 and Starlight 3 were won in 10 to 12%, Seashell 4 in 81%. Strength is now
set race by race. First races from cup 2 are won in 60 to 81%, with a top 3 in 88 to
100%; middle races are won in 24 to 55% (70% in the first cup) with a top 3 in 73 to 98%.
Finals did not change. Given up for it: a critter at the old ceiling is now sure of a
top 3 in the first race of cup 2 too.

### G. Android checks (2026-12-22)

On the `critter-phone` emulator (Android 16, WebView 133, host shared with other
builds, so timings vary). Not a real phone or tablet.

- **Fixed:** two quick backs in a race put the app in the background (the game now
  answers back itself); the app no longer asks for the internet permission; the
  system's large font broke screens (the app keeps its own text size); race cards cut
  off on a 360 dp phone; race cards and album broken on a nearly square screen;
  shaders were built in the middle of races and training; an engine too old to start
  the game now says to update.
- **Start:** cold, process start to a tappable screen 2.0 to 5.6 s on the loaded host
  (2.0 s when it was quiet in that run; the load screen itself holds 1.8 s). Back
  from the background 30 to 90 ms.
- **Life cycle:** sound stops in the background and returns. Killing the background
  process mid race pays nothing; after the line or on the results it pays once. A
  force stop or crash within about a second of a change can lose that change, as the
  WebView writes its storage a moment later.
- **Offline:** every request is for the app's own files.
- **Memory:** 14 more race rounds after the first: app 138 to 141 MB, renderer 152 to
  156 MB, page elements and listeners unchanged. A lost 3D context recovers.
- **Open:** a finger resting on the screen keeps a second finger from pressing a
  button (usual in web pages). On
  WebView below 140 a sky-blue strip stays beside the camera cutout, and Capacitor
  logs a harmless "safe area CSS" error at each start.

### R1. Races you feel (2026-12-22)

- **Perfect dash is 0.2 s longer, not 0.5 s.** With the best cheerer (three dashes, one
  or two of them perfect: a final has no room for three) the Red Rock final at 75% skills
  won 70.6% at 0.5 s, 70.0% at 0.3 s and 69.6% at 0.2 s, against a bound of 70. Three
  plain dashes already win about 69%. The feel comes from the picture and sound, not the
  seconds. Spots are in `perfectSpots` (`src/core/cheers.ts`): 0.3 s before to 1.2 s into
  a jump, the last second of a wall to 0.5 s after it, and the last 3 s. In a Family Race
  a dash is still for show.
- **Camera:** your critter is about 23 to 28% larger on every screen (near rivals 20 to 27%). Push-ins
  (`cameraPush.ts`) start at least 4 s apart; the last stretch draws in slowly.
- **Finish:** the swing (`finishSwing.ts`) takes 2 s. It goes close, then down, then
  round, so that it stays between the trees and under the banner. Your critter runs on
  1.5 m past the line, out of the row. It waits for a photo finish, and in a Family Race
  for the whole family, then shows the best placed. The way to the results takes as long
  as before.
- **Strip:** faces now go by time, as its blocks do. They went by metres before, so a
  face could be on the wrong block.
- **Rival chip:** shows the one right ahead, or behind when you lead. The camera still
  frames the nearest one.
- **Calm effects:** no push-ins, kicks or swing.
- **Larger on tablets:** from 700 px wide and 600 px high, so not on a phone on its side.

### R2. Training that grows (2026-12-22)

- **Growth** (`src/core/training/growth.ts`): speed 1, 1.08, 1.17, 1.26, 1.3, 1.3 by cup.
  Courses get longer with it, so a run stays 26 to 32 s and 100 points. Later cups add a
  second, longer magnet for the wider swings. Cup 1 follows the same rules as before.
- **New pieces** (`laterPieces.ts`, `pieces.ts`): per skill five twist pieces and two with
  a golden acorn as prize, plus four busier shared ones. Each skill borrows a second
  twist: rolling balls when running, fountains when swimming, spring mushrooms when
  climbing, winds when flying. A borrowed twist gets its own first lesson
  (`seenHints`: `twist-<terrain>-2`).
- **Worlds** (`src/view/training/worlds.ts`): one `WorldLook` from the race theme feeds
  all four settings. The world is that of the open cup; one run in four shows an earlier
  one, but not before the first win in a cup. After the ending all six take turns.
- **Special runs** (`plan.ts`): a pure rule of the profile id and the count of finished
  runs, so leaving a run or changing critter never draws again. First in run 4 or 5, then
  one in each five, never two in a row, each kind once in three. They pay 10 coins times
  the cup's scale. No new save fields.
- **Friends catch up:** double gain while another trained critter is better in that skill.
- **Review:** `?train=run&world=snow&level=5&special=chase`.

Bots over 200 seeds, stars, lowest to highest of the four skills (`npm run training`):

| Cup | Loose | Decent | Decent: Golden Rush | Chase | Night Run |
| --- | --- | --- | --- | --- | --- |
| 1 | 1.17 to 1.32 | 2.19 to 2.42 | 2.18 to 2.36 | 2.38 to 2.68 | 2.19 to 2.42 |
| 2 | 1.25 to 1.42 | 2.47 to 2.58 | 2.72 to 2.85 | 2.77 to 2.89 | 2.63 to 2.73 |
| 3 | 1.19 to 1.36 | 2.38 to 2.50 | 2.68 to 2.83 | 2.72 to 2.81 | 2.58 to 2.67 |
| 4 | 1.25 to 1.48 | 2.53 to 2.74 | 2.88 to 2.98 | 2.83 to 2.94 | 2.77 to 2.89 |
| 5 | 1.25 to 1.42 | 2.41 to 2.56 | 2.80 to 2.87 | 2.74 to 2.90 | 2.61 to 2.75 |
| 6 | 1.20 to 1.41 | 2.46 to 2.57 | 2.71 to 2.86 | 2.76 to 2.88 | 2.68 to 2.77 |

Against the aims (decent 2 to 2.5, loose at least 1.2): the decent bot is up to 0.24 above
in cups 2 to 6 and near 3 in special runs, which were meant to be slightly easier. The
loose bot is a little below in climbing in cup 1 (as before) and cup 3.

Pace (`npm run playthrough`), runs per cup: casual 16, 16, 17, 15, 17, 16; good 13, 14, 13,
14, 14, 14; casual swapping 16, 11, 14, 14, 18, 15 (was 16, 11, 15, 17, 22, 17); good
swapping 13, 10, 11, 12, 16, 13 (was 13, 10, 12, 15, 18, 15). In the Snowflake Cup the
casual swapping player needs more than four tries in 30% of games, was 57%. The swapping
players are under the 12 runs of note 06 in cups 2 and 3; in cup 2 they already were.

Draw calls, average in one run, for run, swim, climb and fly: 74, 77, 44, 49 in the
meadow (was 74, 73, 44, 49), 98, 103, 52, 59 in the night world, the heaviest. Frame time
on the desktop stays the same within the noise, 2 to 6 ms.

### R3. Collection (2026-12-22)

- **One place, the Album**, with two halves: Friends (5/14) and Stickers (4/40). It opens
  on the stickers when there are new ones, else on the friends. "Who comes next?" shows
  the missing friend that is closest, from `src/core/friends.ts`.
- **A new friend** is one moment for every way to win one (`NewFriend.tsx`,
  `friendScene.ts`): a bush with two eyes rustles 1.7 s, the friend leaps out, plays its
  quirk, then its name. About 4.5 s; a tap goes to the end, calm effects start there. The
  otter plays its shell trick, as its water slide looks wrong on grass.
- **Stickers** fill a page of 3 by 3 round the prize, as large as the screen allows, with
  words and coins in a window on a tap. New ones are peeled and stuck one by one.
- **Tablets:** `tablet.css` zooms the menus 1.3 times (1.6 on the largest upright, 1.12 on
  low ones), not the race or the training run, which have sizes of their own.
- **Hats:** `Fit.hats` in `parts.ts` places a hat for one species where the shared place
  does not suit; used by the goat, frog, koala and bat.
- **Memory:** `playui memory` now also visits the album and greets ten new friends: 2
  contexts, 80 buffers and 18 textures from the first round to the last.

### Second independent review (2026-12-22)

A new reviewer, not told the earlier scores, played the finished branch. First to second:

| Area | First | Second |
| --- | --- | --- |
| Race readability | 5 | 7 |
| Race excitement | 5 | 7 |
| Training | 5 | 7 |
| Goals and progress | 5 | 8 |
| Collection | 6 | 8 |
| Visual polish | 7 | 8 |
| Feedback and juice | 6 | 8 |
| Clear without reading | 7 | 7 |
| Small phones | 7 | 8 |
| Tablets and landscape | in the row above | 7 |
| Text | 8 | 8 |
| Long term pull | 5 | 6 |
| First five minutes | not scored | 7 |

Two reviewers scored, so a difference of one point means little. Verdict: "narrowly yes,
about 65% sure" on a par with popular games. The aim of 8 everywhere is not met. The
owner paused the work here; the open findings are in the handoff `2026-12-22d.md`.

## Round three: rulings after the second review (2026-12-23)

Aim: 8 or more in every area from a new reviewer who built none of it.

### S1. The next race leads the training

- **Next race first:** training points at what the next race needs. A pure core rule
  picks, for the active critter, the skill below the ceiling that gains the most time a
  run on the next open cup race's track. The tile shows a flag with "Next race", and the
  top of the screen the next track's name and its terrains as icons. "Weakest" goes.
- **Ready or not:** home pulses Train until the critter is about even with the next race's
  rivals, but never for more than three runs in a row; then Race. Race is never locked.
- **Race 2:** a new player who follows the pulses wins or comes top 3 in Duckpond Dash at
  the first try in at least 85% of games, and wins 50% or more.
- **Effort pays:** 1 star +1, 2 stars +3, 3 stars +5 as a start, tuned so that the pace of
  the decent player stays. A run without steering earns one star at most.

### S2. Races you can read to the end

- **Finish close-up:** nobody stands between the camera and your critter, and it is in the
  picture from the line to the podium, in every world, place and lane.
- **Walls:** on a climb your critter, its rivals and their gadgets stay apart. Rivals'
  props are smaller or calmer than yours there; nothing covers your critter for more than
  a moment. Climbing must look like going up a wall, not along a road.
- **No twins:** no made-up rival has the player's species; another of the cast takes its
  place with the same strength. Relay teams are left as they are.
- **First picture:** no race opens on a blank wall or ground.

### S3. The last dash is for the last stretch

- Dashes one and two start as now. The third is the **Final Dash**: it only starts in the
  last 8 s of the race. Until then the meter fills golden and waits, showing the finish
  flag; taps go on giving hearts and crowd noise.
- So a steady tapper has something to do to the line. The balance marks stay.

### S4. A Family Race for the family

- **Camera:** frames all family members while they fit, else the leading ones, and eases
  between them. In the last stretch it stays with those who fight for the best place, so
  the family winner is always in the picture at the line.
- **HUD:** no "you". In place of rank, gap and gadget a row of the family's faces in race
  order, each with its colour, name and place; it moves as they overtake.
- **Cheering:** a tap cheers for everybody in the family.

### S5. More after the ending

- **Star Cups get tracks of their own:** 30 new layouts with new names, longer than the
  cups' and with more changes of terrain. Balance as in section C.
- **Best friends:** every critter has a friendship level, 1 to 10, that grows by racing and
  training with it. Levels pay coins, and at 3, 6 and 10 a look that only it can wear:
  a sparkle trail, a pattern colour, a golden name plate with a crown. Fourteen critters
  give a long goal without a grind. Old saves start from what they already show.
- **Records:** each cup, star and trail race keeps your best time. The setup shows it, and
  beating it is a moment on the results.

### S6. Small things

- The sticker message never covers a headline, prizes or a button, either way up.
- Training: acorns, obstacles and critter are told apart at a glance in all six worlds.
- The countdown leaves your critter free; "You lead!" ends with the lead; the Gadgets tab
  of the shop says so when you own them all; no brown spike at the end of a climb run.
- Wide screens: menus use the width, with no large empty sides on a tablet.

## Round four: rulings after the third review (2026-12-23)

Two new reviewers played round three without seeing earlier scores. What they found is
taken up here.

### T1. Little hands

- **Training by tap too:** a tap or hold beside the critter steers it that way, a hold for as
  long as it lasts; dragging stays as it is. The finger that touched or moved last steers, so
  a resting thumb never blocks. The hand hint shows both.
- **Leaving asks in peace:** the race stands still behind "Leave the race?".
- **Save trouble is said:** when saving fails, or a save could not be read, one plain
  sentence for the parent and a way to download a copy.
- **Family looks:** two players with the same kind of critter get clearly different ones, and
  names never run into each other.
- **No gap** between the finish picture and the podium.

### T2. A race is a race

- **A challenger:** in every race against made-up rivals one of them is at least nearly as
  fast on this track as the player's critter, shown by a small flame at its face on the setup
  screen. So a strong critter still wins most races (85% or more where it did before), but
  not alone. The balance marks of finals, first tries and pace stay.
- Aim, simulated players: a win with no rival within 1 s for over half the race in at most 10%
  of wins (26% before), a win by more than 2 s in at most 15% (33% before).
- **Side modes keep up:** trails and relays use the challenger too, so they never become
  walkovers.
- **Leading:** the camera shows the nearest chaser while it is within 1.5 s.

### T3. Everybody cheers

- In a Family Race every player has a cheer button in their own colour with their critter's
  face, at the bottom, all at once with many fingers. Eight taps are a dash, with the same
  rules for all, so it is fair. A tap elsewhere cheers for all, for show.

### T4. A visitor every day

- Each day one visitor stands in the meadow at home, with a race of the day: a track, a rule
  and a guest who is dressed up. Winning or not, the first race with it gives a small present.
  It can be raced again for fun. There is no streak, no count of missed days and no reminder.
- The day is that of the device. It works offline, for ever, and never the same twice in a row.

### T5. Every tap counts

- While the Final Dash waits, taps still do something: they light up to three sparks on the
  golden meter, and each spark makes the Final Dash longer and bigger. Without sparks it is a
  little shorter than now, with all three a little longer, so the balance marks stay.
- In a Family Race whoever is outside the picture has their face at its edge, with an arrow.

### T6. After a lost race

- When training would help (the critter is not ready), Train is the big pulsing button on the
  results and Retry the small one. After a near miss with a ready critter, Retry stays big.
- **Boxes:** nothing a player already owns at the top, or was given at the start, comes out as
  a repeat for coins while something new can be won in that tier or the next.
- **Coins:** home pulses Gadgets again when a level up is affordable that helps in the next race,
  at most once between two races.
- Trails open on the newest one that is not gold.

## Build notes, round three

### S2. Races you can read to the end (2026-12-23)

- **Finish, before:** in 316 of 462 finishes (all 30 cup races, every place some skill
  leads to, three screen shapes) a rival crossed the line of sight for some frames, half
  a second to a second into the swing. The empty pool of the review was not seen again.
- **Finish, now:** none of 462. Your critter runs on 3 m further, out of the gate, which
  is now 5 m high. The camera dives after it, over the heads of the others and under
  the flags. The rules are `inTheWay` and `runOn` (`finishSwing.ts`), and
  `finishView.test.ts` checks every finish. As a safety net a rival who does get in the
  way, or close to the camera, is hidden. Confetti shrinks away close to the camera.
- **Relay:** your team cheers beside and behind the one in the close-up, not in front.
- **Walls:** the camera looks down 14 degrees there instead of 55, and turns off by 17
  instead of 35. So a wall stands up and the lanes lie side by side: on the screen the
  nearest rival is 2.75 m away on average, before 2.2 m. The fastest turn of the camera
  went from 109 to 50 degrees a second.
- **Rivals on walls** are 14% smaller, their gadgets and jokes more so, without speed lines
  and with a third of the sparkles. Yours and the family's stay as they are. Critters
  reach arm over arm, with limbs out to the sides; this also shows in climb training.
- **No twins:** `withoutTwins` (`src/core/twins.ts`). Each cup has three spares, so that
  every world has all eight species of the cast, each with a name of its own. The one that
  steps in is the most alike that is not in the race, with the same power, and skills set
  so that it is as fast on each terrain. Every mode uses it but the relay teams.
- **On a trail** the one stepping in may not like the terrain: the cast has only three to
  five species that do.
- **Balance** (`npm run tune`): cup finals moved by at most 0.9 points, wild races by 1.6.
  Trail golds rose by up to 9.7 (Seashell swim 41 to 51%), all still in their targets.
- **Start:** the fly-over used to begin past the far end and look back, at the blank backs
  of the walls. It now begins high beside the start, with the whole track in the
  picture. A test checks that no ground hides the start line on any cup track.
- **Cost:** 49 draw calls on average over six races with walls, before 48; at most 86,
  before 84.

### S5. More after the ending

- **Star tracks:** 30 layouts in `src/core/modes/stars.ts`, 9 to 12 sections and 36 to 40 s
  by the track rules, against 5 to 9 and 28 to 30 s in the cups. Progress is kept by cup and
  race number, so old stars stay. Shares were solved again. Finals with all skills 100 and
  two dashes: 55 to 59% at gadget level 6, 61 to 64% at level 10. Races 1 to 4: 82 down to
  58% top 3.
- **Friendship:** a run gives 1 point, a race 2, a relay 1 to each of the team. Points
  count double for a critter below your best friend's level, so a new favourite catches
  up. Nothing is ever lost. Level 10 needs 240 points.
- **Pace (`npm run playthrough`):** the favourite is at level 8 to 9 at the ending and at 10
  after one to three Star Cups; players who mix the modes are at 10 by the ending, those
  who swap critters at 5, and at 10 after four to six Star Cups.
- **Coins:** 5 times the level, 270 a critter. That adds 3.0 to 5.5% to the income up to
  the ending.
- **Looks:** each species has its own pattern and trail, made in code. They can be taken
  off on the friend's page. The golden name in a race comes and goes with the arrow over
  your critter: shown all the time it covered the place at the finish.
- **Old saves** start from races run and skills trained. The coins for those levels come in
  one sum, without a message.
- **Records:** the best time by track id, to a tenth. The first time on a track is no
  record, as there is nothing to beat. Wild races, relays and family races keep none.
- `?auto&track=<id>` now finds the tracks of all cups, for example `star-rainbows-end`.

### S1. The next race leads the training (2026-12-23)

- **Rules** (`src/core/nextRace.ts`, pure): `nextRace` is the next open cup race, then the
  first open Star Cup race. `nextSkill` is the skill in which a two star run (with the half
  gain near the ceiling and the x2) saves most time there; with nothing to gain, the
  weakest. `raceReady`: without luck and with the best gadget owned, the critter beats the
  best rival by 2.5%. `trainingDue`: not ready, or fewer than two runs since that race was
  lost, but three runs in a row at most; before the first race ever, one run.
- **Stricter than "about even":** being level with the best rival on paper still lost
  most races to luck. The lead of 2.5% raised the wins in race 2 by 5 to 10 points.
- **Screens:** the tile has the flag; the card on top has the track and its terrains, and
  leads to that race. When it is time to race the card turns green and pulses instead of
  the tile. After a run "Again" pulses while the same skill still helps most, else "Done".
  The results' training button and the "train" mark in "Why?" follow the same rule; a
  trail or relay keeps its own skill until one run is done.
- **Saves:** new fields `warmUps` and `practice` (a number, was a skill with a number).
  Older saves are read as before.
- **Gains:** 2, 3 and 5 for 1, 2 and 3 stars, and 3, 5 and 7 in the last cup (was 2, 3, 4 and
  4, 5, 6). One star at +1 made a loose player's first cup 25 runs long instead of 18, so
  it stays at 2.
- **No steering, one star:** up to 2.5% of the courses, by cup and skill, gave two, with 68
  points at most. The
  bar now stops below the second star until 8 m were steered in all; a loose player steers
  29 m or more. Checked for all skills, cups and special runs.
- **Race 2:** the share of its rivals went from 0.40 to 0.37. With guidance alone the
  decent bot already met the aim; this is for the loose one.

First try at Duckpond Dash by a new player who follows the pulses, 200 seeds for each of
the three starters, won / top 3:

| Player | Before | After |
| --- | --- | --- |
| Decent, no dash | 0% / 23% | 77% / 100% |
| Decent, two dashes | 1% / 26% | 85% / 100% |
| Loose, no dash | 0% / 20% | 49% / 96% |
| Loose, two dashes | 0% / 22% | 54% / 96% |

The weakest case is the flying squirrel with a loose player: 18% / 88%. The final of the
first cup stays hard for a loose player: 3% won at the first try.

Pace (`npm run playthrough`, 200 seeds), runs per cup: casual 15, 15, 16, 15, 16, 16 (was 16,
16, 17, 16, 17, 16); good 12, 11, 12, 12, 12, 12 (was 13, 13, 14, 13, 13, 14). All finish.
First races from cup 2 are won in 62, 70, 81, 74 and 85%, with a top 3 in 91 to 99%.

### S3. The last dash is for the last stretch (2026-12-23)

- **Before:** five taps a second spent the three dashes at 1.8, 6.8 and 11.8 s. A cup
  final takes 23 to 29 s at 75% skills.
- **Rule** (`finalFrom` and `canCheer`, `src/core/cheers.ts`): the third dash starts where
  the last 8 s of the track at base speed begin. That is a place, not a time, so it never
  depends on what comes later, and the strip can show it with a flag. It takes a new
  critter in the first cup, or one with 75% skills in a final, about 7 s to the line. What is asked for too early is
  passed over without a trace in the race.
- **Saved dashes** may still go in the last stretch, five seconds apart as always. The
  Final Dash is always the third, so who saved two of them does not get to it.
- **Meter:** two hearts and a flag. The third load is golden, does not drain once it is
  full, and pulses when the stretch begins. It goes off at the next tap, or by itself
  within a second of the last one. Taps before it make the crowd hop.
- **Final Dash:** the largest words, golden light round the picture, fireworks, a harder
  kick and a crowd that stays up to the line. It lasts as long as any other dash.
- **Balance** (`npm run tune`): finals at 75% with two dashes are as before, 59 to 64%.
  With three they moved by at most 1.1 points (Snowflake 65.2 to 66.3%, highest Red Rock
  at 70.0%); the best cheerer has 63 to 70% as before. The race modes are measured with two
  dashes and did not move.
- **S6:** the countdown stands in the upper part of the picture, clear of the critters.
  "You lead!" goes as soon as your place is not the first.

### S4. A Family Race for the family (2026-12-23)

- **Camera** (`familyCompany`, `raceCamera.ts`): it looks at whoever of the family is first.
  The first changes only where two are side by side, so it never jumps. It backs off by up
  to 120% and moves its middle back by up to 9 m to have all in the picture, or else as many of
  the first ones as fit. In the last 30 m only those within 9 m of the first count.
- **Measured** in 240 races with 2 to 6 players in all six worlds, until the best is home,
  on five screens. Before is 60 races, with the camera on the child who opened the race.

| Share of the time | Before | Now |
| --- | --- | --- |
| The first of the family in the picture | 84 to 94% | 99.9 to 100% |
| The best of the family, at the line | 77 to 87% | 100% |
| All of the family in the picture | 33 to 51% | 45 to 56% |
| Members in the picture, on average | 69 to 76% | 75 to 79% |

- **All of them** is as low as that because some are 20 m and more behind, or at the foot of
  a wall whose top the first has reached. Backing off by 240% gained 6 to 8 points and made
  the critters too small. The camera turns no faster than before (53 degrees a second).
- **Row of faces** in place of rank, gap and gadget, with the place among all six. A flag
  marks who is home. No meter: a tap makes all of the family hop, with hearts over each.
- **Nobody is "you":** confetti, slow motion, stinger and close-up are for the best of the
  family. Overtake cards, quirk names, push-ins and the buzz for a gadget are gone there.
  Gadgets and quirks of all are heard, at most one sound in 0.7 s.
- **Paid** when the best of the family is home; the "Results" button comes 1 s later.
- **Not solved:** from there until the last is home it takes 2.2 s as a median in a fair
  race, and 7.8 s without the fair rule (one in ten over 16 s). The camera waits at the
  line meanwhile.

### S6. Small things

- **Training you can read:** acorns are yellow with a pale and a dark rim, everything to
  avoid has a red line round it and plum or rose colours, and your own critter stands in
  a white ring. No obstacle is orange any more: straw became a barrel, the pumpkin a
  striped squash. The acorn in the menus is yellow too.
- **Measured** in seven frames (before the climb logs went paler still), as the smallest colour difference (OKLab, times 100): acorn to
  a red fox 5 before, 16 after; fox to obstacle 1 and 17; acorn to ground 1 and 17. For a
  red-green colour-blind player 3 and 12, 0 and 14, 1 and 14. Acorn to obstacle hardly moved
  (7 and 7, colour-blind 6 and 7): there the line and the shape tell them apart.
- **Cost:** 3 draw calls more on average (climbing 48 to 52, swimming 83 to 86).
- **The spike** at the end of a climb was the last bark of the trunk, right in front of the
  camera. The bark now ends 5 m before the line, and the camera rises over the finish arch.
- **Sticker message:** it looks for a free place (`toastPlace.ts`) and waits when a screen has
  none, for example the cup map or the shop on a small phone. On the results it is no
  message but a pill with the other prizes.
- **Shop:** it already opened on a tab with something to buy. New is the picture on the
  Gadgets tab when you own them all.
- **Tablets on their side** (at least 560 px high): larger track, rivals, family rows, cup map
  and friend cards. Five relays fill their grid. A setup with few gadgets shows them large.
- **Pools:** floats every 2 m instead of 1.25, in the colour of the water instead of red and
  white. Bubbles 3 a second instead of 7, smaller and fainter. Rain rings are half as many
  and half as strong. Swim training uses the same bubbles.

## Build notes, round four

### T6. After a lost race (2026-12-23)

- **Results** (`resultsPulse` in `src/app/nextUp.ts`): after a lost race Train is the big
  pulsing button and Retry the small one, unless the critter is ready and missed by one place.
  A second loss without a run in between always leads to training; with the skill full,
  Retry stays. Trails and relays follow the same rule. In the cups one button now pulses
  after every race, not only on the first day.
- **A child who only presses what pulses** (60 seeds for each starter, loose player): all 180
  get through cups 1 and 2, in 14 races and 36 runs on average, with at most 2 losses in a
  row without training. One who always pressed the big green button never got through.
- **Boxes:** a sprout that is drawn becomes a new splash gadget while there is one. For that
  child, repeats fell from 37 to 4% of the first cup's boxes. `npm run playthrough`: income
  up to the ending within 1%, 3 to 8% less in the first cup, races within 0.5; players
  have 7.2 gadgets after the first cup, was 5.5.
- **Coins:** home points at Gadgets when a level up makes an owned gadget the best one for
  the next race. A look at the gadgets ends it until the next race (`gadgetsAt` in the save).
- **Trails** open on the newest one that is not gold, on another skill if that has a newer one.

### T4. A visitor every day (2026-12-23)

- **Guests** (`src/core/visitor.ts`): 28, two of each species, in shop hats and colours. Each
  comes once in 28 days, in a new order each time, never the same species two days running.
  They are the same for all players on a day. The app turns the date into a whole number.
- **Race** (`src/core/modes/visit.ts`): a wild track in one of the player's worlds, another one
  each day, always with a rule. Winning a cup during the day changes the track, not the guest.
  The guest is in the lane beside the player and on paper the fastest rival. It may be of the
  player's species, then never in the same colour. With T2 the guest is
  always the challenger, by the same measure (`calmSeconds`).
- **Balance**, 700 races at five strengths, no cheering: won 34 to 40%, top 3 in 74 to 79%
  (Wild Race without a streak 24 to 35% and 72 to 80%).
- **Present:** 45 coins times the cup's scale, on top of the place, and a box on one day in
  five. It comes when the day is not that of the last present, so a changed clock does no harm.
- **Income up to the ending** (`npm run playthrough`, "visited" players): 7% more at three cups
  (15 cup races) a day. At only three cup races a day it is 25 to 33% more, as such a player
  meets far more guests; the races needed stay the same.
- **Album:** a third page with a photo of each guest met. It is no part of the 40 stickers.

### T1. Little hands

- **Taps:** a tap means a place on the trail (`src/core/training/tap.ts`), and what lies
  near it: within 1.4 m the critter goes for those acorns, pad or ring, and keeps to their
  line for 2 s. Without that help a child who points a metre off got two stars in only about
  a quarter of runs. A finger still for 0.25 s does the same and goes on until the critter is
  under it. A drag counts from its first pixel, as before; past 10 pixels it is never a tap.
- **Measured** with 0.6 s delay and 15% stray taps. In the rules, 300 runs each, two stars or
  more: 86 to 100% in the first cup, and later 89 to 97% for run, swim and climb, 50 to 59% for
  fly. With real touches in the browser (28 pixels off): 42 of 44 runs, 11 of them three
  stars. Wild tapping: one star in 90% or more, never three.
- **The rule about steering** counts metres that the critter's goal moved, so pushing on at
  the edge is no longer steering. A thumb that only rests moves it 4 m at most, of the 8.
- **Fingers:** a resting finger has to move 10 pixels to take over, so trembling does not.
- **Leaving:** the race stands still and takes 0.6 s to get up to speed again. Training asks
  nothing when left, so there is nothing to pause; a hidden page already did.
- **Save trouble** shows on the home and players screens only, beside the buttons, once a
  session. While it is there, "New version" is not, as a reload would lose what is unsaved.
- **Family looks:** for the race only, a second critter of a kind wears its player's colour
  (`src/core/familyLooks.ts`). A colour that was picked stays; two who picked the same get two
  shades of it. The six label colours are new: the closest two differ by 31 in Lab for normal
  and red-green blind eyes, where it was 17. Six of one starter differ by 20 or more.
- **Finish:** the last picture of the race stays until the podium fades in over it.

### T2. A race is a race (2026-12-23)

- **The rule** (`src/core/challenger.ts`, pure, part of the plan of a race): the lead of the
  player's critter over a rival is a share of its time on this track, without luck, but
  with quirks at their average, the track's rule and the best gadget the player owns. Up to
  3.5% nothing changes. Above that a lead still grows with training, but ever slower and
  never past 8.2%. The rival gets the skills for it, up to the ceiling, and if that is not
  enough also a gadget of the player's tier and level.
- **A pack, not a ghost:** all five are brought up, each half a percent farther back than
  the one before. With the same share of wins, more rivals close by mean fewer lonely wins.
- **The flame** is at the rival who is fastest on this track, also when nobody had to be
  brought up. A poorly picked gadget does not make the challenger slower, so a good choice pays.
  Dashes are not counted: they are the player's own.
- **Kinder races:** 3% more lead in the first two races of all, 1% in the first race of
  every other cup, 1.5% in relays, where every rival likes its leg.
- **Family Race has no challenger:** the family is each other's company, and a
  stronger rival would take wins from children.
- **Base strength:** the Star Cup final by the beach went from 0.9525 to 0.947, the fourth run
  trail from 0.56 to 0.55, and the third relay from 0.515 to 0.52.

Wins of simulated players (`npm run playthrough`, 25,000 cup races), before and after:

| Races | Dashes | Won | No rival within 1 s for over half | By more than 2 s | Median lead |
| --- | --- | --- | --- | --- | --- |
| Cups | 0 | 53, 49% | 21, 8% | 33, 14% | 1.4, 0.9 s |
| Cups | 2 | 62, 60% | 25, 11% | 37, 20% | 1.5, 1.1 s |
| Star Cups | 2 | 76, 69% | 39, 13% | 58, 20% | 2.5, 1.2 s |
| Trails after the ending | 0 | 97, 76% | 83, 14% | 91, 11% | 4.8, 1.0 s |
| Trails after the ending | 2 | 98, 86% | 86, 21% | 92, 20% | 5.2, 1.2 s |
| Relays after the ending | 0 | 68, 57% | 28, 2% | 76, 9% | 3.6, 0.9 s |
| Relays after the ending | 2 | 71, 65% | 34, 3% | 77, 18% | 3.9, 1.2 s |

- **Aims:** 10% and 15% are met without cheering, and missed with two dashes (11 and 20%).
  Both cannot be had: luck alone spreads the gap by over a second, so if a strong critter is
  to win 85%, about a quarter of its wins are by more than 2 s. We chose the wins.
- **Strong critters:** with all skills full, finals are won in 76 to 79%, and in 87 to 90%
  with two dashes (100% before). The wins level off from about 90% of the ceiling.
- **Marks that stay:** finals at 75%, wild races, trails, relays and Star Cups are all in
  their targets. First races from cup 2 are won in 59 to 77%, middle ones in 34 to 57%.
- **Pace:** good players need 2 to 9% more races a cup, casual ones about as many.
  Runs per cup: casual 16, 15, 16, 16, 16, 16 and good 12, 12, 13, 13, 13, 12.
- **Race 2 for a new player** (won / top 3, no dash): decent 72 / 96% (before 77 /
  100%), loose 48 / 91% (49 / 96%).
- **Camera:** when you lead, the chaser counts up to 1.5 s behind, not only 12 m. The camera
  may back off by up to 110% and move its middle up to 10 m; upright it also turns up to 60%
  back along the track. A rival is in the picture for 97 to 99% of the time you lead, or 91 to
  93% above the cheer meter (before: 50 to 54%, and 45 to 46%). The median distance grew by
  about 1 m. The way ahead shows as before. Still missed: some chasers over 1 s behind in a glide
  or on a run, and one still below the edge of a wall you have just climbed.

### T3. Everybody cheers (2026-12-23)

- **Rules:** `RaceRun.cheer` takes a lane. Each player has a meter, dashes, perfect spots and
  a Final Dash of their own, by the rules of a single race; a dash solves the race again for
  that lane only. The Final Dash starts by place on the track, so who is behind gets it too.
- **Buttons** (`FamilyCheer.tsx`) stand in the order of the lanes. The meter runs round the
  face; below are two hearts and a flag, or the sparks. They also carry name and place, so
  the row of faces is gone. They are there from the countdown on, with a small hand on
  each that nobody has tapped yet. A tap counts at the touch, for any finger.
- **Sizes:** 53 by 88 pixels for six on 360x640, 49 by 83 on 640x360. Upright they stand
  above the strip; on its side half of them are in each corner, with the strip between.
- **Paid when the last of the family is home,** no longer the first, since the others still
  cheer. "Results" comes 1 s after the first, at the top, away from tapping fingers, and pays
  the race as it stands. So does putting the game away.
- **Camera and noise:** no kick or push-in for a family's dashes, smaller fireworks. The
  whoosh of every dash is heard, the crowd at most every 2 s.
- **Leaving** works with other fingers on the screen too (a click needs the first finger).

Share of races in which a player is the best of the family: equals in a fair race, three
dashes with all sparks, 3 species (`npm run tune`, `familyOdds`).

| Players | All cheer | Only one cheers: that one | All but one: that one |
| --- | --- | --- | --- |
| 2 | 48, 52% | 66% | 31% |
| 4 | 24 to 26% | 44% | 11% |
| 6 | 16 to 17% | 35% | 6% |

### T5. Every tap counts (2026-12-23)

- **Sparks:** four taps each, and every tap makes the next one grow. The Final Dash lasts
  1.7 s, and 0.2 s more for each, so 1.7 to 2.3 s where it was 2. Its trail, leap, kick and
  glow grow with them. The boost stays 10%.
- **Balance** (`npm run tune`), finals at 75% with three dashes: 62 to 65% without sparks,
  64 to 68% with three (63 to 66% before). The best cheerer has 61 to 67.5%, mark 71%. Nothing
  else in the table moved: all other marks are measured with two dashes or none.
- **Too late for sparks:** who saves a dash until the last stretch, or fills the meter there,
  has a Final Dash without them.
- **Faces at the edge** (`edge.ts`): on the way from the middle to who is outside, pushed
  apart, above the buttons. Behind the buttons counts as outside. A face comes at 14 pixels
  out, goes at 18 in, and two change order only when 26 apart. In two races of six it never
  moved more than 9 pixels in a frame; 2 of 15 showed for under half a second.

### Fourth independent review (2026-12-23)

A new reviewer, not told the earlier scores, played the finished round four and is 75% sure
the game is on a par with popular ones: about 85% for a first session, nearer 60% for weeks
of play. Nothing serious was found. The open findings are in `docs/handoffs/2026-12-23.md`.

| Area | Score | Area | Score |
| --- | --- | --- | --- |
| First five minutes | 8.5 | Playing as a family | 8.5 |
| Readability of races | 8 | Polish of the picture | 8.5 |
| Excitement of races | 8 | Juice (seen, not heard) | 8.5 |
| Training | 8 | Clear without reading | 7.5 |
| Goals and pace | 8 | Small phones | 7 |
| Collecting | 8.5 | Tablets | 8 |
| Long term pull | 6.5 | Text | 8 |

Of the missing 25 points the reviewer puts about 8 on things to fix in the game and about 17
on what only children and real devices can show.

### Fixes after the fourth review

- The glow no longer stops at the first level up: the sheet's X glows, then Back on the
  Gadgets screen (or the Shop) until the child leaves it. Screen state only, not saved.
- With calm effects a glow stands still, so it needs a ring to be seen at all: gadget cards and
  race cards now have one, and rings on the cream sheet are green instead of white.
- **Winner's close-up:** The camera always went round the winner's right. Beside the two
  right hand lanes there is no room for that before the trees, so it was held back at the
  edge and brushed past the winner itself: 1 m from the middle of its body in lane 6 and 2.4
  m in lane 5, where the others have 3.9 m. In these two lanes it now goes round the left,
  over the track, and keeps 3.9 m too. Lanes 1 to 4, and so your own critter outside a
  Family Race, look as before.
- **Race menu on a small phone on its side** (under 840 by 480): two cards a row, not three,
  with smaller pictures, so that "New" covers no name and no line, count or medal is cut off.
  The list scrolls if it must. Other screens are as before.
- **Family Race title:** "<name> wins!" only when the best of the family came first. Behind a
  computer critter it says "Best of us: <name>!". Confetti, close-up, win count and coins stay.
