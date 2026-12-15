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

1. Fill in template placeholders, project brief and `CLAUDE.md` sections
   (README steps 2 to 4): not started.
2. Core design note: train-then-race loop, stats, terrains, gadgets
   (`docs/design/`): not started.
3. Platform and engine choice, ADR 0003: not started.
4. Run `scripts/bootstrap-repo-settings.sh`: not started.

## NOW: M0 project setup

Exit test: brief, core design note and engine ADR merged; CI has a stack job.

## Milestone order

M0 project setup, then milestones to be set in the core design note.
