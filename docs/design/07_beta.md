# 07 Beta: race modes, names and shipping

Status: written 2026-12-22. The owner asked for another round where Claude makes
the design and build decisions, up to a game that could ship as a beta. Builds on
`06_prototype.md`; where they differ, this note wins. All numbers are tuning
starts. Everything is open to the owner's correction.

## Owner feedback this answers

1. "Move the critter one slot over to the right so the player can see all other
   critters."
2. "After choosing the critter name, the name shows on the main screen, but in the
   game my critter is still called Bobo."
3. "Other sets of races than just cups."

## Lane and camera

- Your critter races in the fourth lane (index 3). One constant, `PLAYER_LANE` in
  `src/core/cups.ts`; the view uses it too.
- In portrait, lane 4 alone would cut off the rivals on the far left. So the
  camera aims at the middle of the track, and pulls back a little in portrait.
  Test: with all six side by side on a run section, all six are inside a 412 by
  915 frame, and inside a landscape one.

## Names

The old form asked for "Your name" beside a row of critter faces, so it read as
naming the critter, but it only named the player. Picking a face that was not a
starter also silently gave you the beaver, Bodo.

- A new player picks one of the **three starters** ("Pick your critter") and types
  one name ("Name your critter"). That name is both the critter's name and the
  name on the players screen. Nobody has to type twice.
- The other critters keep their own names until renamed. A pencil beside the name
  on the home screen renames the critter shown. A new friend can be named in its
  welcome window.
- Renaming a player on the players screen changes only the player's name.
- **Old saves:** once per profile, the critter of the player's face (or the active
  critter, if the face is not owned) takes the player's name, if it still has its
  species' default name. `Profile.named: boolean` marks this as done.

## Race modes

The Race button opens a **race hub**, "Where to race?", with one big card a mode.
Until the first cup race is cleared it goes straight to the cup map, so a new
player's first race stays one tap away. A locked card says in a few words what
opens it.

| Mode | Opens | In short |
| --- | --- | --- |
| Cups | start | As before; the only way to raise the ceiling |
| Wild Race | first cup race cleared | A fresh track every time; keep a streak going |
| Skill Trails | two cup races cleared | Medals for run, swim, climb and fly |
| Relay | cup 1 won | Four friends, one terrain each |
| Family Race | two or more players | Race each other on one device |

No daily events, timers or limits in any mode. (Since `11_playtest_wishes.md` there is also a
special event each week and four festivals a year. They come back, so nothing is lost by missing one.)

### Wild Race

- Track, theme and sometimes a special rule are made from a seed: 28 to 32
  reference seconds, 6 to 9 sections, at least three terrains, always valid by
  `validateTrack`. Themes and gadget tiers only from cups already open. The
  ceiling is that of the highest open cup.
- Rivals are matched to the critter you bring on the track you take: their
  average skill is your critter's track skill times 0.95, plus 0.015 for each
  race of your streak, up to 1.2. Track skill weights each skill by the track's
  reference seconds on its terrain and averages them by time, so it is the one
  skill that would take as long as your four. A rival loses nothing at the
  ceiling: what a skill would have above it goes to its other skills.
- A top 3 adds one to the streak; anything else ends it. Best streak is kept.
  Leaving after "Go!" ends the streak, and the question says so; leaving during
  the countdown or being closed by the system does not.
- Pays the normal place coins of the highest open cup. Every third race of a
  streak gives a box.
- You can roll another track before you start.
- Aim: a critter with all skills at 60% of the ceiling and a matched gadget
  makes the top 3 in 75 to 90% at streak 0 and in 35 to 60% at streak 6. A
  specialist who rolls for its terrain is within about 10 points of that, and a
  critter with every skill at the ceiling is at most about 75% at streak 6.

### Skill Trails

- Four trails (run, swim, climb, fly) of six races, one per cup. Race n opens with
  cup n and uses its ceiling and theme. 24 races.
- At least 60% of the reference seconds are the trail's own terrain (45% for fly,
  since every glide needs a run-up). Rivals are species that like it.
- Places give medals: gold, silver, bronze. The best one stays. Place coins are
  paid as in a cup. A better medal than before also pays 20, 40 or 60 coins times
  the cup scale, less what was already paid; the first gold gives a box.
- **Six golds in all** win a new friend: Hazel the hedgehog.
- Aim, with the trail's skill at 75% of the ceiling, the rest at 50% and a matched
  gadget: a medal in 80% or more, gold in 35 to 55%.

### Relay

- Opens with four critters. Each terrain is run by a different friend; the team is
  picked for you (best total) and can be swapped by hand. One gadget for the team,
  worn by whoever is racing.
- Five relays, for cups 2 to 6, each opening with its cup, on tracks where all four
  terrains count about the same. Medals and coins as on the trails.
- Only a friend's leg skill counts, so a relay is a reason to train the others.
- **Three golds** win a new friend: Otto the barn owl.
- Aim: each leg skill at 60% of the ceiling, matched gadget: a medal in 75% or
  more, gold in 30 to 50%.
- On screen the next friend takes over at the edge of a section with a hop and a
  sparkle burst. The rivals are teams too.

### Family Race (issue #57)

- Two to six of the players on this device, each with their active critter and a
  gadget (best match already picked, tap to change). Computer critters fill the
  rest of the six lanes.
- **Fair race**, on by default: every critter's skills are scaled so that all have
  the same total; what differs is what each is good at, the gadget and luck.
  Without it, skills count as they are.
- The track is made like a Wild Race track and can be rolled again. The ceiling is
  that of the lowest player's highest cup when fair, the highest when not.
- Each player has a marker in their own colour, and their name on it. The camera
  follows the first of the family (note 10, S4).
- Everyone taking part gets 10 coins, the best placed player 20. Nobody loses
  anything. Family wins are counted per player.

## New friends

| id | Name | Strong | Second | Weak | Helpful quirk | Silly quirk | From |
| --- | --- | --- | --- | --- | --- | --- | --- |
| hedgehog | Hazel | run | swim | fly | ball-roll (run) | leaf-stuck (run) | six trail golds |
| barn-owl | Otto | fly | run | swim | silent-swoop (fly) | head-spin (run) | three relay golds |

Both start at 55% of the current ceiling, like cup prizes. They never appear as
starters.

## Beta shell

- **Installs and plays offline.** Our own small service worker keeps every built
  file; no new dependency. A new version is fetched in the background and offered
  with a "New version" button, never forced mid-race. All URLs are relative, so
  the game runs from a subfolder such as GitHub Pages.
- **Settings**, from a gear on the players and home screens: sound, calm effects
  (follows the system's reduced motion), save copy (download a file, load a file,
  with a clear warning that loading replaces all players), about (version,
  licences, no data leaves the device).
- **Never a blank screen.** An error in a screen shows a friendly page with a way
  home; no 3D or a lost 3D context says so in plain words.
- The browser is asked to keep the save (`navigator.storage.persist`).
- **Hosting:** a GitHub Pages workflow, started by hand only. Turning Pages on is
  the owner's step.
- Version `0.9.0-beta.1`.

(2026-12-23: Pages is on, and the game is at
<https://ricschuster.github.io/critter-dash/>. Publishing is still by hand.)

## Contracts

```ts
// src/core/types.ts
interface Entry { /* as before */ team?: Record<Terrain, Critter> } // relay
// With a team, each section uses the stats, leaning and quirks of
// team[terrain]. `critter` is then the friend of the first section.

// src/core/modes/ (index.ts re-exports)
type Medal = 0 | 1 | 2 | 3; // none, bronze, silver, gold
type RaceRef =
  | { mode: "cup"; cup: number; race: number }
  | { mode: "wild"; seed: number }
  | { mode: "trail"; terrain: Terrain; step: number }
  | { mode: "relay"; step: number }
  | { mode: "family"; seed: number; fair: boolean;
      players: { profileId: string; gadgetId: string | null }[] };
type ModeId = RaceRef["mode"];
interface ModesState { // Profile.modes; missing or bad parts repaired on load
  streak: number; bestStreak: number;
  trails: Record<Terrain, Medal[]>; // 6 each
  relays: Medal[];                  // 5
  relayTeam: Record<Terrain, string> | null; // species ids, last used
  familyWins: number;
}
modeOpen(p, mode, playerCount): { open: boolean; need: string }
refOpen(p, ref): boolean
interface RacePlan { ref; title: string; track: Track; rule?: RuleId;
  ceiling: number; rivals: { critter; gadget; team? }[] }
planRace(p, ref, profiles?): RacePlan          // what the setup screen shows
raceInput(p, ref, gadget, seed, profiles?): RaceInput
bestTeam(p): Record<Terrain, string>
settle(p, ref, place, lost?): ModeOutcome      // cup: wraps applyRace
interface ModeOutcome extends RaceOutcome { medal: Medal; better: boolean;
  streak: number; streakEnded: boolean }
settleFamily(profiles, ref, places: Record<string, number>):
  { profiles: Profile[]; coins: Record<string, number>; winner: string }

// src/core/profile.ts
renameCritter(p, speciesId, name): Profile

// src/view/scene.ts, RaceSetup gains
players?: { lane: number; name: string; colour: string }[] // family markers
```

`Screen` for `setup` and `race` carries a `RaceRef`; one setup screen, one race
view and one results screen serve all modes.

## Balance results

These are the first values. Later ones, with cheering and with the challenger, are in
note 10 ("Balance of the race modes with cheering" and T2).

From `npm run tune` (400 races per cell, 1,200 for relays and cups; the player
has the best gadget of the best open tier). The numbers live in
`src/core/modes/plan.ts`.

| Mode | Measured for | Result | Aim |
| --- | --- | --- | --- |
| Wild Race | all skills 60%, streak 0 | top 3 in 76 to 89% | 75 to 90% |
| Wild Race | the same, streak 6 | top 3 in 43 to 58% | 35 to 60% |
| Wild Race | run 100%, rest 30%, best of 8 rolls | top 3 in 72 to 88% and 42 to 62% | within 10 points of the above |
| Wild Race | all skills 100%, streak 6 | top 3 in 54 to 70% | at most 75% |
| Skill Trails | all 24, skill 75%, rest 50% | gold 38 to 51%, medal 83 to 100% | gold 35 to 55%, medal 80%+ |
| Relay | all five, leg skills 60% | gold 39 to 45%, medal 78 to 87% | gold 30 to 50%, medal 75%+ |
| Family, fair | new player against a later cup | new player ahead in 35 to 40% | none set |
| Family, not fair | the same | new player ahead in 0% | none set |

- **Wild Race:** the first numbers (0.88 plus 0.04 per race) gave 94 to 98% at
  streak 0 and 18 to 31% at streak 6, so the start is now 0.95 and the step 0.015.
  Matching the plain average of the four skills let a specialist pick its track
  (97% and 93% with run at the ceiling and the rest at 30%). Weighting skills by
  seconds alone overshot (16 to 34% at streak 0), as a slow leg costs more time
  than a fast one saves; hence the average by time. Rivals cut off at the
  ceiling gave a maxed critter 72 to 85% at streak 6.
- **Skill Trails:** the rivals' average skill is 0.495 to 0.615 of the ceiling,
  set for each race. Measured with the starters that like the terrain.
- **Relay:** the rivals' average is 0.485 to 0.51 of the ceiling.
- **Family Race:** a fair race scales everyone to 60% of the ceiling; computer
  critters have 0.88 of the players' average. One of two players wins the whole
  race in about 80%. The newer player's gap when fair is the older one's better
  gadget.
- **Cups:** unchanged rivals; moving the player to lane four only changes the
  luck drawn. The last cup's final at 75% now measures 48.2% (49.8% before),
  just under its aim of 50%.
