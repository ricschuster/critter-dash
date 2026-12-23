# CLAUDE.md

Working rules and durable context for this project. This file is loaded into
context automatically, so keep it to direction and rules, not a task list.

## Project name

Critter Dash

## Project purpose

A family racing game about cute real animals, for the owner and their kids of
mixed ages. The player trains a critter in running, swimming, flying and
climbing through short mini-games, then watches it race computer critters on
mixed-terrain tracks. Same genre as Pocket Champs, but all names, critters, art
and text are our own. See `docs/design/00_project_brief.md`.

## Project status

Beta 0.9.0-beta.7 (2026-12-23): the whole game works, from a new player to the
ending, with seven race modes (cups, a special event each week, Wild Race, Skill Trails,
Relay, Family Race, Star Cups), cheering in races, 24 species, 23 gadgets, four kinds of box,
things to wear in four places, four festivals a year, a sticker album, a visitor every day,
offline play, settings, music and sound, and is an Android app. Rulings and contracts:
`docs/design/07_beta.md`, `08_load_screen_and_app.md`, `09_sound_and_music.md`,
`10_release_quality.md` and `11_playtest_wishes.md`, on top of `06_prototype.md`.
Live in the browser since 2026-12-23 at <https://ricschuster.github.io/critter-dash/>
(GitHub Pages, ADR 0004). Merging does not publish: run the "Pages" workflow by hand
(`gh workflow run pages.yml`, from `main`). The browser and the Android app keep
separate saves.
Next: family playtests (#7, #32, #46).
Open GitHub issues, grouped by GitHub milestones M0 to M5, are the live task
tracker; `docs/design/03_milestones.md` is the shape of the plan.

Start each session by reading only the latest handoff in `docs/handoffs/` and the
short priority list `docs/handoffs/PRIORITIES.md` (keep it under about 8 KB; finished
items go to `PRIORITIES_ARCHIVE.md`, parked ones to `PRIORITIES_LATER.md`, neither
read at start). Show the owner the priority list, starting with its "FOCUS NOW"
section, then ask what to take from it.

## Scope

A free, offline hobby game: web first, also an Android app (ADR 0005), races
against computer critters or the family on one device, hands-off races with cheering,
mini-game training, cups and other race modes, critter collecting, cosmetics, a
home habitat. Not: online play or accounts, ads or
in-app purchases, energy or timer limits, steering during races, or copying
anything from Pocket Champs. Do not expand scope without a design note in
`docs/design/` or an ADR in `docs/decisions/`.

## Stack

TypeScript (strict), Three.js (pinned), Vite, and Preact for HTML and CSS menus
over the 3D canvas; Vitest, Playwright and Biome for checks (ADR 0003), Capacitor for
the Android app (ADR 0005). Game
rules live in `src/core/` and never import Three.js, Preact or the DOM. No
server; saves on the device. Every dependency's licence must allow the
project's non-commercial licences (ADR 0002). The web version is static files on
GitHub Pages.

## Commands

Gates (CI `stack` and `e2e` jobs, a non-zero exit blocks a merge) are marked **gate**.
All are quick; the whole `check` runs in a few seconds.

- `npm install`: install dependencies (Node 24).
- `npm run dev`: dev server on the LAN; add `?fps` to the URL for a frame-rate readout.
- `npm run lint`: Biome check, **gate**, under 1 s.
- `npm run typecheck`: `tsc --noEmit`, **gate**, about 1 s.
- `npm test`: Vitest unit tests, **gate**, about 1 s.
- `npm run build`: typecheck plus Vite build, **gate**, about 2 s.
- `npm run e2e`: Playwright smoke test in chromium, **gate**, about 3 minutes; CI splits it over six machines; writes screenshots to `review-out/`. First run needs `npx playwright install chromium`.
- `npm run check`: lint, typecheck, test and build in one go (not e2e).
- `npm run tune`: tuning harness, prints luck, gadget, cup and race mode balance tables, about 90 s (not a gate).
- `npm run playthrough`: simulates whole players through all six cups and prints the pace (not a gate).
- `npm run training`: stars that simulated players reach in each cup's training; `SPECIALS=1` adds the special runs (not a gate).
- `npm run playui -- [play|themes|memory|storage|modes]`: plays the real game in a browser and checks it (not a gate).
- `npm run watch -- [query] [portrait|landscape]`: plays one live race on an emulated Pixel 7 and writes a frame sheet to `review-out/watch-<orientation>/sheet.png` for camera review (not a gate).
- `npm run icons`: redraws the app icons from our own critter art.
- `uv run scripts/audio/render.py <id|all>` and `check.py`: render and check the music from its
  scores; effects in `scripts/audio/effects/` (not a gate; `scripts/audio/README.md`, ADR 0006).
- `npm run android:apk`: builds the Android app (debug APK; `docs/android.md`).
- `npm run android:install`: installs it on every connected device and starts it.

`DEV_PORT=<n>` moves the dev server, Playwright and the scripts off port 5173, so that
several worktrees can run at once.

Review URLs: `?test` opens the old race test menu, `?auto&seed=7&at=<s>` freezes a
race, `?theme=<id>`, `?gadget=<id>` and `?track=<id>` override it, `?species=<id>` changes your critter, `?event=<id>&round=<1 to 3>` runs a race of an event, `?date=YYYY-MM-DD` sets the day (festivals, events), `?relay` makes every lane a
team, `?family=<2 to 6>` adds named players, `?wear=red-cape.beanie,backpack` dresses the lanes in turn (`species`, `event`, `relay`,
`family` and `wear` act on the test race only, so add `test` or `auto`), `?train=<skill>&bot=<kind>&speed=<n>`
opens a mini-game (`&world=<theme>&level=<1 to 6>&special=<rush|chase|night>`), `?fps` shows frame rate and draw calls. Art gallery (dev server
only): `/dev/gallery.html`; sound and music audition: `/dev/audio.html`.

## Repo structure

- `src/core/`: game rules, race simulation, training, save. Imports none of the other
  layers, Three.js, Preact or the DOM (`tests/unit/layering.test.ts`).
- `src/view/`: Three.js scenes and models. Uses `core/` and `audio/`, not `ui/` or `app/`.
- `src/ui/`: Preact overlays for races and training, and the shared kit. Uses `core/`,
  `view/` and `audio/`, not `app/`.
- `src/app/`: screens, store and app wiring, on top of the rest. `src/audio/`: playback.
- `tests/` (`unit/`, `e2e/`), `scripts/` (tools, audio renderers), `plugins/` (service
  worker), `dev/` (gallery and audio pages), `public/` (built-in assets), `android/`
  (Capacitor project), `docs/`.

## Working rules

- Branch from `main`; one short-lived branch per change. Open a pull request
  into `main`; CI must pass before merge.
- One branch and one pull request per session or run, with a commit per logical
  step. No small or stacked pull requests.
- One pull request in flight at a time. Branch protection requires a branch to be
  up to date with `main`, so every merge makes other open pull requests stale.
  Before opening a pull request, run `git fetch` and `gh pr list --state open`. If
  one is still open, wait for it to merge, or tell the owner. Then branch from the
  fresh `origin/main`. If a branch is already behind, merge `main` into it (no
  force-push).
- Put the session handoff in the last pull request of the session, not in one of
  its own.
- After opening a pull request, enable auto-merge with squash
  (`gh pr merge --auto --squash <number>`) without being asked.
- Before the pre-PR checks, ask the owner: wait on them, or open the pull request
  and let them run in the background. Run long jobs in the background; do not
  block the session on them.
- Conventional Commits (for example `feat: ...`, `fix: ...`, `chore: ...`,
  `docs: ...`).
- No em dashes in code, comments, docs, commit messages, or user-facing text.
- Significant technical or design decisions get an ADR in `docs/decisions/`.
- Design notes live in `docs/design/`; session handoffs in `docs/handoffs/`.
- Keep changes small and focused; update docs when behaviour or design changes.
- Design before build. Settle a system's design in a note before building it, and
  do not propose small pilots to avoid the design work. Start new sessions by
  asking what to design or take next, not by offering to build.
- Work goes through a sub-agent wherever one can do it (build work always), one
  work package and one sub-agent at a time unless the owner says otherwise, with
  Claude coordinating; checks are tiered (fast per agent, full once per pull
  request). Read `docs/agent-workflow.md` before starting the first sub-agent of a
  session.
- Questions to the owner: when asking the owner to choose between options, put the
  recommendation first and mark it "(Recommended)". When asking the owner to look
  at something, say when to look and what to judge.
