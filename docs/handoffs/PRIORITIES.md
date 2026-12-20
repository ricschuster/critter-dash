# Priority list

The single live copy. Read it at the start of each session, show the owner the open
items starting with "FOCUS NOW", and ask which to take. Update it in the handoff pull
request.

Keep this file under about 8 KB. One or two lines per item, with a pointer to the note
or issue for detail. Move finished items and built-status detail to
`PRIORITIES_ARCHIVE.md` in the same pull request; parked items go to
`PRIORITIES_LATER.md`. Neither is read at session start. Do not keep a session log
here; the handoffs hold that.

## FOCUS NOW

Set 2026-12-20: tracks are abstract (run, swim, climb, glide) on a floating
course; the race HUD (#19) is built. Owner looks, then #20 results.

1. Owner looks at the floating course and the new HUD (`?seed=7`,
   `?track=high-steps`, `?track=sprint-field`): sky under glides, landing
   lips; place badge, gadget pips, strip readability in landscape, fade at
   "Go!", final "2nd!", mute kept after reload. Fixes go in the next PR.
2. #20 results with the test menu, design in `04_race_slice.md`, "Results
   and the why (#20)".
3. Tablet frame-rate check for ADR 0003 (phone passed at 60 fps), now with the
   race scene.
4. Owner reads the brief and core design note and corrects them (#7).

## NOW: M1 race slice

Exit test: a family member watches five races, can say who won and why, and
says whether races feel too quiet; the luck targets hold in the harness.
Headless race done (#13 to #17); #18 race view and #19 HUD done. Next: #20
results, and the #21 playtest. Live camera review: `npm run watch`.

## Milestone order

M0 setup, M1 race slice, M2 training, M3 MVP, M4 progression, M5 home
(`docs/design/03_milestones.md`).
