# 04 Race slice

Status: agreed by the owner on 2026-12-15, from their answers (four rounds of
questions). Settles what M1 builds (issues #13 to #21) and what the core design
note (`02_core_design.md`) leaves open for the race. Choices marked **settled**
came from the owner. Numbers marked **tuning start** are first guesses for the
tuning harness (#17).

## Devices

**Settled:** phones and tablets are the main use. The owner plays on a phone,
the kids on Android tablets; desktop is secondary.

- Touch first: tap targets at least 48 CSS px, no hover, no keyboard needed.
- **Settled:** the race screen works held either way and adapts; there is no
  "please rotate" screen. Turning the device mid-race re-fits the camera and
  HUD without restarting the race.
- Frame rate: a Pixel 9 Pro held 60 fps on the scaffold (2026-12-15). An
  Android tablet is still to check, and may be the slowest device.

## What M1 contains

- **Settled:** six racers, two each of beaver, fox and flying squirrel, in
  different colours and stats. Leanings are in; quirks are not (M3).
- **Settled:** one gadget, a swim gadget (working name "Puff Floaties", to be
  named with the kids).
- Four test tracks (below).
- **Settled:** a simple test menu around the race: pick a test track, pick
  your critter from the six, gadget on or off, Race. After results: Race again
  (same setup, new seed) or Back. M3 replaces it with the real loop.
- The race HUD, the 3D race view and the results screen with the why.
- A headless tuning harness that runs thousands of races.

## Speed

Speed on a section, held constant between events (section start, gadget start
and end):

```text
speed = base(section) x statFactor x leaning x gadget x wobble
```

- **Base speed** per section type, in m/s, so each terrain looks right.
  (tuning start)

  **Settled 2026-12-20:** one section kind per terrain (see "Climbs and
  glides"); tracks are abstract.

  | Terrain (stat) | Section | Base |
  | --- | --- | --- |
  | Run | run | 9 |
  | Swim | swim | 4.5 |
  | Climb | climb | 2.5 |
  | Fly | glide | 12 |

- **Stat factor (settled: scale to the cup).** With `C` the race's cup
  ceiling (20 in cup 1) and `stat` the trained value for the section's
  terrain:

  ```text
  statFactor = (stat + 0.5 x C) / (1.1 x C)
  ```

  A critter at 60% of the ceiling runs at factor 1 (the reference racer). An
  untrained critter runs at about 0.45, a maxed one at about 1.36. Near the
  reference, a 10% power edge is about 5.5% speed, in every cup, and races stay
  about 30 s as cups rise. This replaces `1 + stat / 100` in the core design
  note, which made training almost invisible in cup 1 (a 10% power edge was
  about 1% speed). (tuning start; the harness may change the 0.5 and 1.1)
- **Leaning:** strong +8%, second +3%, weak -8%, the rest 0 (core design note).
- **Gadget:** `1 + boost` while a use is active, else 1.
- **Wobble:** one draw per racer per section, uniform in plus or minus 15%.
  (**settled** 2026-12-15 by the tuning harness; was 6%)
- **Settled: no nudging.** No rubber-banding or catch-up, shown or hidden. Close
  races come from rival tuning only, so the why screen tells the truth.

## Tracks and sections

**Settled:** balance by time. A section is written as its **reference
seconds**: how long the reference racer (factor 1, no leaning, no wobble)
takes. Its length in metres follows: `length = seconds x base`. The preview
and HUD track strips draw each section with a width in proportion to its
reference seconds, so what the player sees is how much it matters.

- A track is 4 to 10 sections (Sprint Field has 4), about 30 reference seconds in all (a check test
  allows 28 to 32). Lengths come out at about 150 to 300 m.
- The M1 track is straight, with six side-by-side lanes. Curves can come later.
- Each section type has a path shape, and the simulation's distance is the
  length along it, so the view can map distance to a 3D point:
  - run: flat ground;
  - swim: the path drops to the water surface (critter half under);
  - climb: up a tall face and over a short lip at the top; the track
    stays up (settled 2026-12-20, see "Climbs and glides");
  - glide (fly stat): a glide down off an edge; never between equal
    heights, never a rise.

Test tracks (reference seconds per section, tuning start):

| Track | Kind | Sections |
| --- | --- | --- |
| Meadow Mix | even | run 4, swim 5, climb 4, run 3, glide 2, swim 5, climb 3, run 2, glide 2 |
| Splash Run | two terrains | run 5, swim 6, run 4, swim 6, run 4, swim 5 |
| High Steps | climb and glide | run 2, climb 5, climb 5, run 2, glide 4, climb 6, run 2, glide 4 |
| Sprint Field | one terrain | run 8, run 6, run 6, run 10 (one long run in the view; four sections keep four wobble draws) |

Rewritten 2026-12-20 for the four section kinds, with the same reference
seconds per terrain as the old tracks (High Steps was Treetop Climb).
**Settled (owner, 2026-12-20):** every glide follows a run, so each climb
has a flat top before the drop (a glide straight off a climb drew the climb
as a thin post). A track is 4 to 10 sections (was 8).

Sprint Field has no water, so the swim gadget does nothing there: a test that
the choice matters.

Built (#14): `src/core/types.ts`, `src/core/sections.ts`, `src/core/tracks.ts`.
The section-count rule in `validateTrack` is 4 to 10, and a glide must follow a run.

## Critters in M1

Cup 1 ceiling is 20, so the reference stat is 12. Stats run, swim, climb, fly.
Names are placeholders. (tuning start)

| Racer | Species | Run | Swim | Climb | Fly | Power |
| --- | --- | --- | --- | --- | --- | --- |
| Bodo | beaver | 16 | 18 | 10 | 12 | 56 |
| Bea | beaver | 10 | 12 | 6 | 8 | 36 |
| Finn | fox | 18 | 8 | 14 | 10 | 50 |
| Fay | fox | 12 | 6 | 10 | 6 | 34 |
| Sky | flying squirrel | 12 | 8 | 14 | 18 | 52 |
| Sol | flying squirrel | 8 | 4 | 8 | 12 | 32 |

Leanings as in the core design note: beaver swim, run, weak climb; fox run,
climb, weak swim; flying squirrel fly, climb, weak swim.

Built (#15): `src/core/critters.ts`, `src/core/gadgets.ts`.

## The M1 gadget

Puff Floaties: Sprout tier, swim, +20% boost, 3 uses, 20 m per use, no charge
(level 1 numbers from the core design note).

How uses fire (applies to all gadgets):

- A use starts when the racer is on a matching terrain, has uses left, is
  charged, and has no use running.
- It lasts its distance per use or until the matching terrain ends, whichever
  comes first. A use cut short is spent. Long matching sections can fire
  several uses back to back.
- Charging gadgets count distance on their terrain without boost until the
  charge distance is met; then uses unlock.

Weight check (reference racer, four-kinds tracks): on Meadow Mix (two 22.5 m
swims) the floaties save about 1.7 s (1.72 s against 1.56 s for 10% more
power, ratio 1.10). On Splash Run they save about 1.9 s (1.91 s against 1.59 s,
ratio 1.20): the first 27 m swim spends a second use on its last 7 m, and the
third use takes 20 m of the next swim. That is the uses-against-distance
trade-off doing its job. On High Steps and Sprint Field they save nothing.

A use carries across a boundary between two adjacent matching sections and
only ends early when the racer enters a section that does not match (or
finishes).

Built (#16): `src/core/simulation.ts` splits each section into segments at gadget
start, end and charge points (`gadgetActive` on boosted ones); racers record
`gadgetSaved` and `gadgetUsesFired`; `gadgetFire` and `gadgetEnd` events; `Why`
gains `gadget: { saved } | null`.

## Simulation

The simulation lives in `src/core/` and never imports Three.js, Preact or the
DOM.

- **Exact, not stepped.** Speed is constant between events, so each racer's
  race is a list of **segments**: start time, start and end distance, speed,
  section index, and whether a gadget use is active. The whole race is solved
  up front, before any animation, by walking each racer's sections in order.
  No time step, no frame-rate effects, and the same seed always gives the same
  race.
- **Timeline** handed to the view and UI:
  - per racer: segments, finish time, place;
  - events, in time order: `start`, `sectionEnter`, `gadgetFire`,
    `gadgetEnd`, `leadChange`, `finish`. Lead changes are found by sampling
    positions at 10 Hz. Events drive the camera cuts now, and an announcer later
    if the playtest asks for one;
  - the why for each racer (below).
- `positionAt(racer, t)` finds the segment by binary search and interpolates.
  The view and HUD read positions only through it.
- **Places** come from finish times; a tie within 1 ms goes to the lower lane
  number.
- **Seeds.** One race seed, random in the test menu, or fixed with `?seed=` in
  the URL; shown small on the results screen so a race can be replayed. Each
  racer gets its own stream, `hash(raceSeed, lane, "wobble")`, using the
  existing mulberry32 RNG in `src/core/rng.ts`. Quirks in M3 get their own
  stream (`"quirk"`), so adding them does not change M1 races or test fixtures.
- **Playback clock.** The view plays race time through a clock with a rate,
  fixed at 1 in M1. **Settled:** no skip and no speed-up for now, but the rate
  keeps the door open for a speed-up button later.

- **Built (#13):** `src/core/simulation.ts` (`simulateRace`, `positionAt`, `statFactor`, and `SIM_CONFIG` holding the 0.5, 1.1, wobble, 10 Hz and 1 ms tuning constants, overridable per call), `src/core/why.ts` (`raceWhy`), `hashSeed` in `src/core/rng.ts`, shapes in `src/core/types.ts`. Gadget factor is 1 and no gadget events until #16.

### Data shapes (first cut)

```ts
type Terrain = "run" | "swim" | "climb" | "fly";
type SectionKind = "run" | "swim" | "climb" | "glide";

interface SectionType { kind: SectionKind; terrain: Terrain; baseSpeed: number }
interface TrackSection { kind: SectionKind; refSeconds: number }
interface Track { id: string; name: string; cupCeiling: number; sections: TrackSection[] }

interface Species { id: string; strong: Terrain; second: Terrain; weak: Terrain }
interface Critter {
  id: string; name: string; speciesId: string; colour: string;
  stats: Record<Terrain, number>;
}
interface Gadget {
  id: string; name: string; tier: "sprout" | "splash" | "sparkle" | "sunburst";
  terrains: Terrain[]; boost: number; uses: number;
  distancePerUse: number; chargeDistance: number;
}
interface Entry { critter: Critter; gadget: Gadget | null; lane: number }
interface RaceInput { track: Track; entries: Entry[]; seed: number }
```

`RaceResult` carries the timeline above. Shapes may grow while building;
changes to their meaning come back to this note.

## Camera

**Settled 2026-12-16 by the owner,** replacing the chase camera with cuts
(settled 2026-12-15): the race camera works the way the reference game's does
(`01_reference_game_notes.md`, "Race camera"), with our own numbers, tuned by
eye on live races.

- **Race camera:** one camera on your critter all race, no cuts. High and
  steep, looking down at about 50 to 60 degrees, and close: your critter is
  about a fifth of the screen width, a little above the middle of the screen.
  It is turned about 35 degrees off the track's line, so the track runs
  diagonally up the screen; the camera is always on the right of your critter (your lane is the rightmost), so the other lanes show beyond it; the turn may drift gently from section to section.
  It zooms by section, eased: further out on runs and wall tops so the next
  section shows, closer in on water. The steep view sees over walls; the
  camera never comes within 1 m of the ground or an obstacle. Rivals that come
  closer to the camera than its near distance are hidden.
- **Screen shape:** the same angle in portrait and landscape; landscape just
  shows more to the sides. No lane-fit rule (the six-lane fit and the portrait
  four-lane rule are dropped).
- **When your critter leads:** the camera stays on your critter; rivals show
  only when near. The track strip (#19) shows the gap.
- **Start** (since note 10, S2, it begins beside the start): a fly-over of about 1.5 s, from high above the far end looking
  back along the whole track, swooping down to behind and above the start
  line. Then a fixed start shot with all six racers on the line, and a fast
  countdown, as the reference game: big "3", "2", "1", "Go!", about 0.5 s
  each, a short beep on each number and a higher beep on Go. At "Go!" the
  camera moves quickly (about 0.5 s) to the race camera. The race clock starts
  at "Go!".
- **Gadget use:** no cut; the effect plays on the critter and the gadget card
  glows (#19).
- **Finish:** no finish camera; the race camera stays on your critter over the
  line. Then the results (#20); until #20, the short hold and "Tap to race
  again".
- **Not in M1:** the reference game's camera button (a second, low view from
  behind). Parked; it showed the critter hidden in water and flat bands.
- **Sound control (settled 2026-12-16):** no mute button yet; #19 adds a small
  speaker button.
- **Live review (2026-12-16):** camera work is judged on a live race
  (`npm run watch`, a frame sheet of an emulated phone), not only on frozen
  `at=` shots. The first live run of the old chase camera (seed 7) showed it
  against the wall face, looking straight down at water, the finish arch post
  blocking the finish shot, and your critter out of frame in portrait.

## Race view (#18)

**Settled** 2026-12-15 by the owner (one round of questions); the geometry
numbers are Claude's first cut, to check by eye.

- **Placeholder critters (settled):** chunky low-poly species shapes built from
  simple primitives in the racer's colour: beaver (round body, flat paddle
  tail), fox (pointy ears and snout, bushy tail), flying squirrel (big eyes,
  side flaps). About 1 m long, 0.6 m tall. Real art replaces them later.
- **Your critter (settled):** a small bouncing marker (arrow or star) above it,
  plus the chase camera.
- **Starting a race (settled):** the page opens on the test menu (#20): pick a
  track, pick your critter, gadget on or off, tap Race. The Race tap starts
  the countdown and unlocks sound on phones. After the finish, the results
  screen has Race again (same setup, new seed) and Back (to the menu). URL
  options: `track` (track id), `critter` (critter id, your racer), `gadget`
  (`0` or `1`), `seed`; they set the menu defaults, and the menu keeps them in
  step with `history.replaceState`. Defaults: Meadow Mix, Bodo, gadget on,
  random seed. For tests and review only: `auto` skips the menu,
  `at=<seconds>` freezes the race clock at that time, `auto&results` jumps
  straight to the results screen.
- **Sound (settled):** simple splash, whoosh and cheer made in code with Web
  Audio; no sound files.
- **Package B, first cut (Claude, 2026-12-16):**
  - The race phase goes waiting, countdown (fly-over and numbers), racing,
    finished. The race clock starts at "Go!".
  - Sounds play for your critter only, so six racers do not stack: a splash
    when it enters water, a whoosh when its gadget fires (every use), a cheer
    when the winner crosses the line. Beeps for the countdown. Audio unlocks on
    the tap.
- **Lanes:** six lanes, 1.6 m wide, the same height profile in every lane. All
  six racers race; your critter always races in lane 3, third from the left as seen from the start, as in the reference game, and the other five fill lanes 1, 2, 4, 5 and 6 in list order (settled by the owner 2026-12-16); the camera sits behind and to the right so rivals show on both sides.
- **Size:** critters are sized like the reference game, about three quarters of a lane wide or a little more (about 1.3 m in a 1.6 m lane, a view-only scale of 2.2 on the model; settled 2026-12-16).
- **Pose:** each critter is placed at the path point for its distance
  (`positionAt`) and pitched along the path. Run: a bobbing gait, faster with
  speed. Swim: half under the surface, gentle bob. Climb: body along the face,
  a scramble wiggle; over the lip, a haul up to standing. Glide: limbs spread, a slight sway. No critter ever slides on its belly.

- **Built (#18):** `src/view/raceOptions.ts` (URL options, `RaceInput`, your critter in lane 3), `src/view/critterModels.ts` (species models at `CRITTER_SCALE` 2.2, so about 1.3 m wide in a 1.6 m lane, marker above the scaled head), `src/view/racePlayer.ts` (playback clock, placement, pose, near-rival hiding), `src/view/reviewCameras.ts`, `src/view/scene.ts` (composition, sun follows your critter, start timeline), `src/ui/Overlay.tsx` (Tap to race flow, big countdown) and `src/main.tsx`; `window.__critterDash` is `{ ready, phase }`. Race camera in `src/view/raceCamera.ts` behind the `CameraDirector` seam: no cuts, 60 degree vertical field of view, the camera turned 35 degrees off the track's line (drifting up to 6 degrees by section) and placed behind and to the right of your critter, so rivals show on both sides (settled 2026-12-16), the aim shifted a tenth of the distance toward the camera so your critter sits a little above the middle. Shots by path phase (distance, look-down angle, turn): run 16 m, 55, 35 (wall tops 1.5 m further out); climb 14.5 m, 55, 35; glide 16 m, 52, 35; lip as climb; swim 15 m, 38, 22, lower and turned less so the far shore shows; water 2 m ahead takes over early (the gap shot, 22.5 m, went with the gap section). Eased (zoom 0.7 s, turn 1.2 s, height 0.25 s). Height is planned from the path profile: the look-down angle is the steepest needed to see your critter over any crest for it here and over the next 6 m (up to 80 degrees; rising in 0.15 s, falling in 0.8 s), and the camera stays 1 m clear of the ground. Rivals within 3.5 m of the camera are hidden. `src/view/startFlyover.ts`: a 1.5 s fly-over from high past the far end, swinging round and swooping down to a fixed start shot (28 degrees down, all six lanes in the width), then "3", "2", "1" at 0.5 s each; at "Go!" the race clock starts, "Go!" shows 0.5 s and the camera moves to the race camera in 0.5 s (`src/view/cameraBlend.ts`). `at=` skips the start and shows the race camera settled. `src/view/sound.ts` beeps and `src/view/raceSounds.ts` (splash, whoosh per gadget use, cheer at the winner's finish). Review shots `race-<t>.png`, `race-portrait-<t>.png`, `race-countdown.png`. (The gap pit and river checks no longer apply: those sections are gone.)

### Path shapes

The view maps a section's simulation distance to a 3D point by arc length, so
the path's length always equals the section's length (`sectionLength`), and
positions match the simulation exactly. `L` is the section's length. Heights
are relative to the section's start height (the baseline).

| Kind | Shape |
| --- | --- |
| run | straight, level |
| swim | 1 m ramp down to a water surface 0.6 m below the baseline, level swim, 1 m ramp up |
| climb | vertical climb up a face of height 0.9 L, then a level lip of 0.1 L at the top; the baseline of the rest of the track rises by 0.9 L (settled 2026-12-20; was a 0.42 L face, a short top and a slide back down) |
| glide | leaves the edge over open sky and glides down, easing toward the landing; the last 0.1 L is a level landing lip at the lower height, except when a climb comes next: then there is no lip and the glide ends against the climb's face, where the critter grabs on and climbs. Drops the height the track stands above the start ground, at least 0.15 L and at most 0.5 L (about 30 degrees on average); the baseline of the rest of the track drops with it (settled 2026-12-20) |

The course floats in the sky (settled 2026-12-20): a strip of solid ground,
the six lanes plus a margin for props on each side, with sky below and
around it. Every piece of ground (runs, pools, raised blocks, landing lips)
runs down to one course bottom, 3 m below the lowest baseline on the track,
and stops there; under a glide there is nothing, only sky. Start and finish lines are drawn across
all six lanes; a simple arch marks the finish.

Built (#18, A1): `src/view/trackPath.ts` (path maths), `src/view/trackMeshes.ts` (ground, water, obstacles, lines, arch, props), review views `?track=<id>&cam=side|start` in `src/view/scene.ts`. All shape values kept as agreed.

### Climbs and glides

Settled with the owner 2026-12-20, after the #18 last look ("after climbing
there should be a flat surface like in the reference game; once a drop is
reached the animal should glide, not slide down, that looks awkward").

- **Four section kinds, abstract tracks** (settled with the owner the same
  day, after the next look: "All we have is run, swim, climb, glide. That's
  it." and "The tracks are all completely abstract."). Run, swim, climb and
  glide are the only sections. Hill, mud, river, tree, cliff, gap and
  updraft are gone; nothing on a track stands for a real feature. A glide is
  always a drop: no fly or glide section between parts of equal height, and
  no rise, as in the reference game. The fourth stat keeps its name, fly;
  glide sections use it.
- **Climbs always stay up.** A climb ends on top; the track
  carries on at the new height. A climb followed by a glide reads as up and
  over; a climb followed by a flat gives the flat top. Two climbs in a row
  stack up.
- **Tall faces.** The climb's length is spent almost all on the face (0.9 L),
  then a short level lip (0.1 L) where the critter hauls itself over. A 4 s
  wall (10 m) is about 9 m tall. The lip is crossed at climb speed; the next
  section starts at its own speed.
- **Look.** A climb is a plain raised block with a grass top; raised
  ground keeps the same block sides. No trees or cliffs.
  Walls now have ledges and holds, so they read as climbable (see
  `06_prototype.md`, "Art direction").
- **Glide replaces slide.** The fly section `slide` is renamed `glide`, with
  the same base speed (12 m/s) and the same reference seconds, so balance and
  the harness tables do not change. The critter leaves the edge in the fly
  pose and glides down, as in the reference game's gliding slide.
- **How far a glide drops.** Down to the start ground if it can, no steeper
  than about 30 degrees on average (at most 0.5 L); any height it cannot lose
  stays, so a track may finish higher than it starts. A glide from the start
  ground drops 0.15 L, as the slide did.
- **A glide can come anywhere.** From the start ground (or below it) it
  drops 0.15 L and the rest of the track runs lower (owner, 2026-12-20).
- **Rules change too.** One base speed per terrain (run 9, swim 4.5, climb
  2.5, glide 12) and the rewritten test tracks change race times, so the
  tuning harness is re-run and the luck targets checked. `src/core` still
  keeps no height rules.

Heights on the test tracks with these rules (top of the highest section,
above the start ground; finish height):

| Track | Highest | Finish |
| --- | --- | --- |
| Meadow Mix | 9 m (first climb) | 0 |
| Splash Run | 0 (no climbs) | 0 |
| High Steps | 22.5 m (two climbs stacked) | 0 |
| Sprint Field | 0 (no climbs) | 0 |

The owner judged the first build: glides off a drop look right, flat tops
are good, and tall faces (9 to 16 m) work with the camera.

- **Open sky under glides, a floating course** (owner, 2026-12-20, "no
  terrain under the section the player glides, like the reference game").
  The wide ground plane goes; the course is a floating strip (see "Path
  shapes"). Below and beside it the camera sees sky.
- **Landing lip.** A glide ends on a level lip of 0.1 L at its lower height
  (about 2.4 to 4.8 m on the test tracks), crossed at glide speed, unless a
  climb comes next.
- **Glide into a climb.** No lip: the glide ends against the climb's face at
  its landing height and the critter climbs from there. The face runs down
  to the course bottom like every block.
- **Props stay** as scenery: small trees and rocks on the margins beside
  runs, including on raised tops.

Built (four kinds): `SectionKind` is `run | swim | climb | glide` with speeds
9, 4.5, 2.5 and 12; test tracks are Meadow Mix, Splash Run, High Steps (id
`high-steps`, replacing Treetop Climb) and Sprint Field as tabled above.
`trackPath.ts`, `trackMeshes.ts`, `raceCamera.ts` and `critterModels.ts` lost
the hill, mud, river, tree, cliff, gap and updraft shapes, the `fly` phase and
shot, and the tree and cliff blocks, planks and canopies; every climb is the
same raised block with a grass top. Re-run harness: luck 29.9% at -5% and 5.2%
at -15% (targets 30% and 5% hold); retuning not needed.

Built (floating course): glides end in a level 0.1 L lip (run phase and gait) unless a climb follows, in which case the curve uses the full L and ends at the climb face. `trackMeshes.ts` draws all ground as earth blocks with a grass cap down to one course bottom 3 m below the lowest path point, nothing under glides except lips, and props on runs only; the sky is the scene background.

## Race HUD (#19)

**Settled:** no stats during the race; they show on the test menu before and
the results after.

Layout and behaviour settled with the owner 2026-12-20, in two rounds of
choices. Preact over the canvas (`src/ui/`), fed each frame from the race
playback state; no game rules in the HUD.

- **Same layout in portrait and landscape:** place badge and gadget card
  together at the top left, the sound button at the top right, the track
  strip along the bottom. In landscape the strip is shorter in height, centred
  and about two thirds of the width. Everything stays inside the phone's safe
  areas.
- **When it shows:** hidden during the fly-over and the 3, 2, 1; it fades in
  (0.3 s) at "Go!" and stays until the cut to results.
- **Place badge:** your critter's place ("4th"), big, top left. It updates
  the moment your critter passes or is passed (place by distance), with a
  short bounce on each change, and is coloured by place: gold 1st, silver
  2nd, bronze 3rd, plain otherwise. When your critter crosses the line the
  badge grows to a big final place with an exclamation mark ("2nd!") that
  stays until results.
- **Gadget card:** right beside the place badge, as in the reference game.
  The gadget icon with its uses as pips; a pip empties when a use starts, and
  the card glows while a use runs. Gadget turned off in the test menu: no
  card. A track with no matching terrain (Sprint Field for Puff Floaties): the
  card shows dimmed with its pips, so you can see it had nothing to do.
- **Track strip:** one block per section, width in proportion to its
  reference seconds, coloured and iconed by terrain only: run green with a
  paw, swim blue with a wave, climb brown with a rope or claw, fly sky blue
  with a wing. A dot per racer in its colour, matching the marker over its
  head; yours is bigger, with a white ring and your species' face on it, and
  drawn on top. Dots move by distance along the track.
- **Sound button:** a speaker at the top right that mutes and unmutes all race
  sounds (the master gain in `src/view/sound.ts`). The choice is saved on the
  device and kept between races.
- **No other buttons:** no skip to results, no pause, no camera button in M1.
- **Settled (#12):** no announcer in M1 (`02_core_design.md`, Commentary).
  The 3D view (#18) plays simple sound effects: a splash into water, a whoosh
  when a gadget fires, a cheer at the finish.

**Built (#19):** `src/view/hudState.ts` (pure, tested) turns the race result,
your lane and the race clock into place, gadget card, dots and strip blocks;
`src/ui/Hud.tsx` and `src/ui/hud.css` draw it, updating once per frame and only
when the place, a pip, the glow or a dot (steps of 0.2% of the track) changes.
Place is by distance, ties to the earlier finisher, then lane; after your finish
it is the result's place. Pips and glow come from your `gadgetFire` and
`gadgetEnd` events, so back-to-back uses count separately. Strip widths are the
sections' `refSeconds`. Left open and chosen: the seed label hides while the HUD
shows, the fps readout sits left of the sound button, the gadget icon is a
generic ring, and the HUD also stays over the tap-to-race-again overlay.

## Results and the why (#20)

**Settled:** terrain icons with bars.

- A podium for the top three, with all six places listed small.
- **Why rows:** one row per terrain on the track. Each has the terrain icon and
  a bar: green for time gained, red for time lost, against the winner (or
  against second place if you won). A "train this" arrow marks the biggest
  loss.
- **Gadget row:** time saved, or "off" if raced without one.
- Numbers (seconds) appear one tap deeper on a row.
- **The maths:** per terrain, the sum over its sections of your time minus the
  other racer's time. The rows add up exactly to the finish gap. Gadget time
  saved is, for each boosted segment, its time without the boost minus its
  time with it.
- Buttons: Race again, Back.

**Built (#20):** `src/ui/Menu.tsx`, `src/ui/Results.tsx`, `src/ui/menu.css`,
`src/ui/icons.tsx` (kind, terrain and face icons shared with the HUD) and the
pure helpers in `src/view/resultsState.ts`. Phases are menu, countdown,
racing, finished, results. Changing track or critter disposes the scene and
builds a new one in place (no page reload, so the sound unlock survives). The
results come up 1.5 s after the finish hold, over the still-rendering scene.
Layout calls: critter cards show four small stat bars with terrain icons (no
numbers); the podium is 2nd, 1st, 3rd with your critter's name in yellow; the
six places sit in two small columns; why bars grow from a centre line, green
to the left (time gained) and red to the right (time lost), all scaled by the
largest absolute row or gadget value; "train" with an arrow sits at the end of
the biggest loss row; tapping a row swaps that label for the seconds, and
tapping again hides it; the gadget row shows "off" when raced without one.

## Tuning harness (#17)

A headless script runs about 10,000 seeded races per setting and prints one
short table:

- win rate in a head-to-head with 5% and 15% less power (targets 30% and 5%
  from the core design note);
- floaties' time saved on each test track against the time from 10% more power;
- the leaning swing: strong-terrain against weak-terrain time on a one-terrain
  track.

The harness tunes the wobble, the stat factor constants and the gadget numbers.
Results go back into this note and the core design note.

Built (#17): `src/core/harness.ts`, `scripts/tune.ts`, `tests/unit/harness.test.ts`; run `npm run tune`.

**Results (2026-12-15, settled by the owner).** At the starting wobble of 6%,
a racer with 5% less power won 9% of head-to-heads and one with 15% less
never won. Wider wobble and a flatter stat factor (a larger offset) both add
upsets, but no setting hits 30% and 10% together: with near-normal luck, a
setting that gives 30% at -5% gives about 5% at -15%. A flatter stat factor
got closer (wobble 13%, offset 1.0: 33% and 9%) but cut the time from a 10%
power edge from 1.6 s to 1.1 s and made the floaties worth 1.7 times that
edge. The owner chose to keep the stat factor and widen the wobble:

| Setting | Win at -5% | Win at -15% | Floaties vs 10% power |
| --- | --- | --- | --- |
| Wobble 15%, offset 0.5, divisor 1.1 | 29% | 5% | 1.17 (Meadow Mix, Splash Run) |

The -15% target is now 5%. The floaties stay at +20% (slightly strong, within
the "about 10% of power" target). Leaning swing: weak against strong terrain
is a 1.174 time ratio, the same loss as a 27% power cut. `tests/unit/luck.test.ts`
guards both targets.

## Build order

Sections and tracks (#14), then critters (#15), the simulation (#13), the
gadget (#16) and the harness (#17), tuned before any graphics. Then the 3D
view (#18), the HUD (#19), results (#20) and the playtest (#21). The playtest also asks whether races
feel too quiet without commentary.

Built (climbs and glides): `src/core/{types,sections,tracks}.ts` (rename), `src/view/trackPath.ts` (climb face 0.9 L plus level lip, phases `lip` and `glide`, ease-out glide drop, baseline raised or lowered per section), `src/view/trackMeshes.ts` (solid raised block with a 0.3 m cap, carried to later sections; the tree and cliff styles and plank strips were removed by the four-kinds change), `src/view/critterModels.ts` (lip haul-up pose, glide uses the fly pose), `src/view/raceCamera.ts` (glide and lip shots). Judgement calls: the glide curve is a quadratic ease-out (steep at the edge, level at the bottom); the glide has its own phase `glide` (not `fly`) so it gets its own shot; props are skipped on climb sections only. Follow-up: the glide ground does not follow the curve; the previous block ends in a vertical edge and the ground under the whole glide is level at the end baseline, so the critter flies above it, and block bodies use a self-lit tint so their shaded sides read as earth or rock.
