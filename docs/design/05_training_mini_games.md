# 05 Training mini-games

Status: agreed by the owner, 2026-12-21. Builds on
`02_core_design.md` (Stats, Training mini-games). Covers the base shared by all
four mini-games and the run (#22), swim (#23), climb (#24) and fly (#25)
mini-games.

Each mini-game has since got a twist of its own, which replaces "plays the same" and
"no rings" below: `10_release_quality.md`, section B and its build notes.

Choices marked **settled** came from the owner on 2026-12-21. Numbers marked
**tuning start** are first guesses, to be tuned while building and in the M2
playtest (#32). The rest are design proposals that fill in the detail.

## Shared base

**Settled:** all four mini-games use the same controls, drag to steer and
collect. They play the same and differ only in look: setting, obstacles,
animation, sounds and camera angle. Learn one and you can play all four. This replaces the four separate tap and hold sketches. The mechanic is
common in the genre; the courses, pickups, look and sounds are our own.

### Rules

- **Moving.** The critter moves forward by itself. The player only steers left
  and right.
- **Goal** (settled). Collect acorns. Stars come from how many you collect.
- **Obstacles** (settled). A few, with soft bumps: a funny wobble and a short
  slowdown. Nothing collected is ever lost, and a run never ends early.
- **Pace** (settled). The same from start to finish, in every cup and at every
  stat level. Older players aim for 3 stars; the youngest aim for 1.
- **Course** (settled). Hand-made pieces joined in a random order. Every course
  holds the same total, so the stars are fair.

### Steering

- Drag anywhere on the screen. The critter moves by as much as the thumb moves,
  not to where the thumb is, so the first touch never makes it jump and the
  thumb need not cover it.
- A drag of 40% of the screen's shorter side crosses the whole trail, so it
  feels the same in portrait and landscape. (tuning start)
- Sideways speed is capped at 12 m/s, so the critter leans and runs across
  instead of snapping. (tuning start)
- Lifting the thumb keeps the critter on its line. Only the first finger counts.
- The critter stops softly at the trail edge; the edge is not an obstacle.
- Desktop: mouse drag, or the left and right arrow keys.

### Pickups

| Pickup | Points | Per course | Effect |
| --- | --- | --- | --- |
| Acorn | 1 | 90 | none |
| Golden acorn | 5 | 2 | big, glowing, own sound |
| Magnet | 0 | 1 | pulls in every acorn within 4 m for 5 s |

A course is worth 100 points. The magnet pulls golden acorns too. (tuning start)

### Stars

**Settled:** every finished run gives at least 1 star, so training is never
wasted. The levels are starting values, from the points on the course:

| Points | Stars | Stat gain |
| --- | --- | --- |
| 80 or more | 3 | +5 |
| 55 to 79 | 2 | +3 |
| under 55 | 1 | +2 |

The gains are those of note 10, S1; the last cup gives more. The second star also needs
8 m of steering in all, so a run without steering never gets it.

The gain then goes through the cup ceiling and soft slowdown (#26,
`02_core_design.md`, Stats). At the ceiling a run pays coins instead.

### Screen during a run

- Top centre: a star bar that fills with each acorn, with three star marks at
  45, 68 and 92 (see note 11, G). A star pops when the bar passes its mark. A run that ends
  under 45 gets its first star at the finish.
- Top right: the sound button, as in races. Top left: a leave button, which
  goes back to the training screen with no gain.
- A small magnet timer ring around the critter while the magnet works.
- First run of a skill: a hand icon slides left and right until the player
  drags. No words needed.
- The run pauses if the page is hidden, and resumes with a countdown.

### Flow

1. "3, 2, 1, Go!" at 0.5 s each, as in races. Steering already works.
2. The course, about 30 s.
3. Finish arch; the critter celebrates.
4. **Settled:** the stars pop in one by one, the skill bar grows by the gain,
   then big Again and Done buttons. Again starts a newly shuffled course.
   No best score is shown or saved.

## Run mini-game

**Settled:** acorns on a trail, camera behind and above.

### Setting

A sunny woodland trail, 8 m wide, on the same floating land as the races.
Trees and bushes stand beside the trail, never on it. The critter uses its race
model and run animation.

### Course

- 300 m at 10 m/s, so 30 s with no bumps. (tuning start)
- 20 m lead-in with nothing on it, nine pieces of 30 m, then a 10 m run-out to
  the finish arch.
- Each piece holds 10 acorns, at most two obstacles and one special spot. The
  special spot is off the easy line.
- The first piece is always one with no obstacles.
- The specials are spread out: the magnet in piece 2, 3 or 4, one golden acorn
  in piece 5 or 6 and one in piece 8 or 9. Unused special spots stay empty.
- First set: 12 pieces, 3 of them without obstacles. A course never repeats a
  piece. Any piece may also be mirrored left to right.

Piece ideas: a straight line, a gentle S, a zigzag, a line that swaps sides,
two lines where you pick one, a line that curls around a log, a gap between two
bushes, a wide arc, a scatter.

### Obstacles

- **Log:** lies across part of the trail, up to 3 m wide.
- **Bush:** round, about 1.5 m wide.
- At least 3 m of the trail is always open beside an obstacle.
- **Bump:** the critter wobbles with a soft "boing", drops to half speed for
  0.8 s and steers at half speed. It passes through the obstacle and cannot
  bump again for 1.5 s. (tuning start)
- The course has a fixed length, so a bump adds about 0.4 s. Its real cost is
  the acorns missed while wobbling.

### Camera

- Straight behind the critter and above, looking up the trail, so left on the
  screen is left on the trail.
- It follows sideways movement at about half strength, so the critter visibly
  crosses the screen and the whole trail stays in view.
- At least 20 m (2 s) of trail ahead is visible in portrait and landscape.
  Portrait sits higher and further back.
- The critter sits in the lower third, above where a thumb usually rests.

### Feel

- Acorns pop and fly to the star bar, with a soft tick that rises in pitch
  along an unbroken line.
- The critter leans into turns and kicks up small dust puffs.
- Sound effects only, through the existing mute setting.

## Swim mini-game

**Settled** (2026-12-21): swim plays the same as run and only the look changes.
It is set on a winding woodland river, with rocks and floating logs as the soft
bumps, and the same acorns, golden acorns and magnet floating on the water.

### Same as run

Course length, pace, width, pieces, obstacle sizes, steering, bump, points,
stars, camera and flow. Swim uses the same 12 pieces, so a fix or a tuning
change to one helps both.

### What changes

| Part | Run | Swim |
| --- | --- | --- |
| Ground | woodland trail | river, 8 m of open water between grassy banks |
| Beside it | trees and bushes | reeds, lily pads, trees on the banks |
| Log | lies on the trail | floats and bobs in place |
| Bush | bush | rounded rock |
| Critter | run animation | swim animation, low in the water, with a wake |
| Pickups | sit on the trail | bob on the water |
| Bump | "boing", dust | "boing", splash |
| Finish | arch over the trail | arch over the river |

- **Winding.** The river bends gently to look at, and the camera turns with it.
  The bends never push the critter: with no steering it keeps its place between
  the banks, so left and right work exactly as on the trail.
- Rocks and logs never drift. Reeds and lily pads stay at the banks, out of the
  way, so they are not mistaken for obstacles.
- The water has a light moving surface, so speed reads without currents. It uses
  the race's water colour, so swimming looks the same in training and races.

## Climb mini-game

**Settled** (2026-12-21): climb plays the same as run and only the look changes.
The critter climbs a giant tree trunk to the treetop, with branch stubs and
shelf mushrooms as the soft bumps, seen from behind, looking up.

### Same as run

Everything listed under "Same as run" for swim, except the camera angle below.
Climb uses the same 12 pieces.

### What changes

| Part | Run | Climb |
| --- | --- | --- |
| Ground | woodland trail | bark, a face 8 m wide going straight up |
| Beside it | trees and bushes | leafy twigs and sky at the trunk's edges |
| Log | lies on the trail | thick branch stub lying across the bark |
| Bush | bush | big shelf mushroom |
| Critter | run animation | climb animation, gripping the bark |
| Pickups | sit on the trail | sit on the bark |
| Bump | "boing", dust | "boing", a few leaves fall |
| Finish | arch over the trail | leafy arch at the treetop, critter pops out on top |

- **Flat to play on.** The trunk looks round at its edges, but the critter stays
  on the front face and never goes round the back.
- **No falling.** A bump slows the critter; it never slips down or lets go.
- Twigs with leaves stay at the edges, so they are not mistaken for obstacles.
- The trunk gets lighter and leafier towards the top, so height reads as
  progress.

### Climb camera

- Behind and below the critter, looking up the trunk, with the critter in the
  lower third. Left on the screen is left on the trunk.
- Tilted enough to show sky past the treetop, but still at least 20 m of trunk
  ahead, as in run. Obstacles stick out from the bark, so check that they do not
  hide the pickups above them; if they do, tilt the camera flatter to the wall.

## Fly mini-game

**Settled** (2026-12-21): fly plays the same as run and only the look changes.
The critter leaps from a treetop and glides down over the woods to a meadow,
with treetops and small dark clouds as the soft bumps. Acorns only, no rings.

### Same as run

Everything listed under "Same as run" for swim, and the camera. Fly uses the
same 12 pieces. Steering is left and right only.

### What changes

| Part | Run | Fly |
| --- | --- | --- |
| Ground | woodland trail | open air, a lane 8 m wide sloping gently down |
| Beside it | trees and bushes | small white clouds, well outside the lane |
| Below | the trail | forest, getting closer, then a meadow |
| Log | lies on the trail | long dark cloud |
| Bush | bush | tall treetop poking up into the lane |
| Critter | run animation | the race's glide pose, limbs spread, leaning into turns |
| Pickups | sit on the trail | float at the critter's height |
| Bump | "boing", dust | "boing", a puff of cloud or leaves |
| Finish | arch over the trail | arch in the meadow, soft landing |

- **Always a glide down,** as in the races. The slope is only for show: the
  critter keeps to its height in the lane, and speed stays the same.
- **Showing where things are.** With no ground at the critter's height, a faint
  shadow on the forest is not enough to judge position. Pickups, obstacles and
  critter share one height, and soft wind streaks mark the lane's edges.
- White clouds are never obstacles and dark ones always are. Dark clouds also
  differ in shape (long and flat), so colour is not the only sign.

## Build notes

- **Core** (`src/core/training/`, no Three.js, Preact or DOM): pieces, course
  shuffle from a seed, a fixed 60 Hz step function (state plus steering in,
  state plus events out), and stars from points. The view draws the state and
  plays the events.
- **Shared by all four:** steering, pickups, shuffle, star bar and end screen.
  A skill supplies its setting, obstacle models, animation and sounds, and its
  own pieces or camera only where its section says so. All four share
  the pieces; run, swim and fly also share the camera.
- Acorns are one instanced mesh, to keep tablets at 60 fps.
- **Checks on every piece:** 10 acorns, at most two obstacles, 3 m open, no
  pickup inside an obstacle.
- **Checks with simulated players,** over many shuffled courses:

| Player | Steers | Target |
| --- | --- | --- |
| Idle | never | under 25 points in most runs |
| Loose | late and roughly towards acorns | 25 points or more in 95% of runs |
| Decent | towards the next acorns, some misses | 2 stars or more in most runs |
| Best line | perfectly | 90 points or more on every course |

These guide tuning only; the M2 playtest with the youngest player decides.

## To check in the M2 playtest

- Do the four feel too alike? If so, the first ideas to try are steering in all
  directions for fly and currents for swim. The owner chose one way to play for
  all four, so change this only if the playtest asks for it.
