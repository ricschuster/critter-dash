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

Set 2026-12-14: get the project defined before any build work.

1. Art mockups (2D side, simple 3D, top-down) of a race with a gadget firing, to
   settle the look and the commentary style: not started, recommended next.
2. Platform and engine choice, ADR 0003: not started. Must fit the seeded,
   headless race simulation in `docs/design/02_core_design.md`.
3. Run `scripts/bootstrap-repo-settings.sh`: not started.
4. Owner reads the brief draft (`docs/design/00_project_brief.md`) and the rest
   of the core design note, and corrects them.

## NOW: M0 project setup

Exit test: brief, core design note and engine ADR merged; CI has a stack job.
Core design note and milestones drafted 2026-12-14.

## Milestone order

M0 setup, M1 race slice, M2 training, M3 MVP, M4 progression, M5 home
(`docs/design/03_milestones.md`).
