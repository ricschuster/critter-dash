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

Set 2026-12-23: `0.9.0-beta.5` has four rounds of release work. The last independent review
found nothing serious and is 75% sure the game is on a par with popular ones (goal: 95%).
Paused by the owner. Most of the rest needs children and real devices.

1. Family playtests: M2 (#32) and M3 (#46), plus one Family Race with everyone cheering.
   Install beta.5 on the devices first. What to watch for: `2026-12-23.md`.
2. The review's four medium findings: winner's close-up with six players, race menu on small
   phones sideways, glow after a gadget level up, "wins!" when a computer critter was first.

## NOW: after that

- More variety inside the four training games (long term pull scored 6.5).
- Owner tries on a device: steering feel, sharing and loading a save copy, sounds stopping
  in the background, vibration.
- Owner reads the rulings in notes 06, 07 and 10, and the brief (#7).
- Tune pace, steering and star levels from what the playtests show.
- Store listing and signing, when the owner wants them.
- Hosting on GitHub Pages, if the web version is wanted (ADR 0004): owner sets Pages
  to "GitHub Actions" and runs the "Pages" workflow.

## Milestone order

M0 setup, M1 race slice, M2 training, M3 MVP, M4 progression, M5 home
(`docs/design/03_milestones.md`).
