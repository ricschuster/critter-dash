# Priority list archive

Finished items and built-status detail moved out of `PRIORITIES.md`, newest first. Not
read at session start; search it when you need the history of an item.

## 2026-12-23, fourth session

- The web version is live on GitHub Pages (ADR 0004); README and project docs brought up to date
  (`2026-12-23d.md`).

## 2026-12-23, third session

- Comments of the first family playtests answered in `0.9.0-beta.7`: four kinds of box, 44 things to
  wear in four places, nine gadgets, ten friends with voices, four festivals, weekly events, and
  acorns that are picked up when touched (`docs/design/11_playtest_wishes.md`).

## 2026-12-23

- `0.9.0-beta.6`: the four medium findings of the fourth review, all reproduced and fixed
  (`10_release_quality.md`, "Fixes after the fourth review").
- `0.9.0-beta.5`: rounds three and four of the release work, two more reviews
  (`10_release_quality.md`, `2026-12-23.md`). Both serious findings of the second review and
  its medium ones were worked on; Star Cups have 30 tracks of their own.

## 2026-12-22

- `0.9.0-beta.4`: cheering, training that grows, 14 species, album, Star Cups, podium, title
  screen, tablets, Android fixes, two independent reviews (`10_release_quality.md`).
- "One or two more species" is done: four were added.
- "Sure top 3 in race 1 of later cups for a fully trained critter": accepted, see R4 there.
- Sound and music designed, made and in the game (#70, #71, #72), `0.9.0-beta.3`; the
  owner approved it on a computer, a phone and a tablet.
- Tablet frame rate measured on the SM-X210, the slowest device in use: 67 to 78 fps.
- `0.9.0-beta.2`: load screen, and the Android app installed on the phone and three
  tablets (#58, `08_load_screen_and_app.md`, ADR 0005). Phone frame rate checked.
- Beta `0.9.0-beta.1`: owner feedback on lane and names, race hub with four new
  modes (Family Race is #57), Hazel and Otto, offline play, settings, error pages,
  hand-started hosting workflow (`07_beta.md`, ADR 0004).

## 2026-12-21

- Playable prototype built in one session (`06_prototype.md`): training rewards
  and the four mini-games (#26 to #31), the MVP loop (#33 to #43, #45), cups 2
  to 6, boxes, shop, species, cosmetics and special rules (#47 to #53), and the
  home habitat (#54).
- M1 leftovers done: gadget and climb icons.
- Owner approved the test menu and results (#20).
- M1 playtest passed (#21); races fine without commentary, #44 closed.
- Training mini-games designed (#22 to #25): one steer-and-collect game with
  four looks, in `05_training_mini_games.md`.

## 2026-12-20

- #20 test menu and results with the why built; awaiting owner's look.
- #19 HUD and the floating course approved by the owner.
- #19 race HUD built: place badge, gadget card, sound button (mute saved
  on the device), terrain track strip with racer dots; awaiting owner's look.
- #18 race view closed after the owner's last look (critter size, landscape
  fine; sound loudness not a priority; gap pit and river middle fine).
- Climbs and glides built: four abstract section kinds (run, swim, climb,
  glide), climbs stay up with flat tops, glides only drop and follow a run,
  floating course with open sky under glides, landing lips. Luck targets
  still hold.
- #19 HUD design settled in `04_race_slice.md`.

## 2026-12-15

- Headless race built (#14, #15, #13, #16, #17) and luck tuned: wobble 15%,
  targets 30% at -5% power and 5% at -15% (owner decision).

- M0 done except the owner review (#7) and the tablet check: scaffold, CI
  stack job and commands (#8 to #10), engine ADR 0003 (Three.js), issues #6 to
  #58 under milestones M0 to M5 and Later.
- Phone frame-rate check passed (Pixel 9 Pro, 60 fps).
- Race slice design note agreed (#11); commentary settled, no announcer in M1
  (#12).

## 2026-12-14

- Look settled: simple 3D, from three race mockups (core design note, Look).
- Repo settings bootstrapped: branch protection on `main` (required `checks`,
  up to date), auto-merge, labels.
- Core design note (`02_core_design.md`) and milestone plan
  (`03_milestones.md`) drafted; losing settled in the brief.
- Repo made public; licence set to PolyForm Noncommercial and CC BY-NC (ADR 0002).
- Project brief drafted and `CLAUDE.md` purpose, scope and stack filled, with
  gadgets as a core system. Reference game research in
  `docs/design/01_reference_game_notes.md`.
