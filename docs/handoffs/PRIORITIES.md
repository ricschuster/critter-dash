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

Set 2026-12-21: M1 done, playtest passed. All four training mini-games
designed (`docs/design/05_training_mini_games.md`): one game, four looks.

1. #26 training rewards rules (stars to points, cup ceiling, soft slowdown),
   pure core code with unit tests.
2. #27 run mini-game, with the base all four share.
3. Tablet frame-rate check for ADR 0003 (phone passed at 60 fps), with the
   race scene: open the game with `?fps`.
4. Owner reads the brief and core design note and corrects them (#7).

## NOW: M2 training

Exit test: the youngest player gets at least 1 star in each mini-game unaided;
each game feels good on a phone (#32). Also ask whether the four feel too
alike. Order: #26, #27, then swim (#28), climb (#29), fly (#30) as new looks,
and the training screen (#31).

Small leftovers from M1: gadget icon is a plain ring, climb icon reads as
")))", `leaningSwing` cleanup in `harness.ts`, no unit tests for `main.tsx`
flow edge cases.

## Milestone order

M0 setup, M1 race slice, M2 training, M3 MVP, M4 progression, M5 home
(`docs/design/03_milestones.md`).
