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
