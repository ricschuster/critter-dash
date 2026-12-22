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

Set 2026-12-22: `0.9.0-beta.3` has music and sound (`docs/design/09_sound_and_music.md`).
Next it needs ears and players.

1. Owner listens on the phone and a tablet (#71, #72); what to listen for is in the handoff
   `2026-12-22c.md`. All of it at once: `/dev/audio.html` on the dev server.
2. Tablet frame rate: one race on the SM-X200, likely the slowest device (ADR 0003), and
   whether its race music is there at "Go!".
3. Family playtests: M2 (#32, stars unaided, feel, too alike?) and M3 (#46, a
   full cup, want another?), plus one Family Race with everyone.
4. Owner tries on a device: steering feel, sharing and loading a save copy, sounds
   stopping in the background.
5. Owner reads the rulings in notes 06 and 07, and the brief (#7).

## NOW: after the playtests

- Tune pace, steering and star levels from what the playtests show.
- Fair Family Race: even out gadgets too?
- Hosting on GitHub Pages, if the web version is wanted (ADR 0004): owner sets Pages
  to "GitHub Actions" and runs the "Pages" workflow.
- Races from later cups are a sure top 3 for a fully trained critter in race 1.
- One or two more species (ten now; the core note aims at 10 to 12).

## Milestone order

M0 setup, M1 race slice, M2 training, M3 MVP, M4 progression, M5 home
(`docs/design/03_milestones.md`).
