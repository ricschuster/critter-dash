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

Set 2026-12-16: the race view works like the reference game (camera, lane 3,
critter size); finish #18 and build the HUD.

1. Owner's last look at #18 (critter size, landscape, sound loudness), then
   close it. Known gaps in the 2026-12-16 handoff: the dark gap pit and the
   water-only middle of the long river. Then #19 HUD and #20 results with the
   test menu.
2. Owner tries a race on the phone (`npm run dev`, tap to race): species tell
   apart, own critter easy to follow, wobble not jumpy.
3. Tablet frame-rate check for ADR 0003 (phone passed at 60 fps), now with the
   race scene.
4. Owner reads the brief and core design note and corrects them (#7).

## NOW: M1 race slice

Exit test: a family member watches five races, can say who won and why, and
says whether races feel too quiet; the luck targets hold in the harness.
Headless race done (#13 to #17); #18 race view built, awaiting the owner's last look. Next: #19 HUD, #20 results, and
the #21 playtest. Live camera review: `npm run watch`.

## Milestone order

M0 setup, M1 race slice, M2 training, M3 MVP, M4 progression, M5 home
(`docs/design/03_milestones.md`).
