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
