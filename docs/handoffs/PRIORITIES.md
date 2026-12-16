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

Set 2026-12-15: M1 design is done (`docs/design/04_race_slice.md`); build it.

1. Build the race simulation headless, one sub-agent per issue: #14 sections
   and tracks, #15 critters, #13 simulation, #16 gadget, #17 tuning harness.
2. Tablet frame-rate check for ADR 0003 (phone passed at 60 fps).
3. Owner reads the brief and core design note and corrects them (#7).

## NOW: M1 race slice

Exit test: a family member watches five races, can say who won and why, and
says whether races feel too quiet; the luck targets hold in the harness.
After the headless work: #18 3D view, #19 HUD, #20 results, #21 playtest.

## Milestone order

M0 setup, M1 race slice, M2 training, M3 MVP, M4 progression, M5 home
(`docs/design/03_milestones.md`).
