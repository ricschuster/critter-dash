# Critter Dash

A family racing game about cute real animals. Train your critter in running,
swimming, flying and climbing through short mini-games, then watch it race
computer critters on mixed tracks, win cups, collect friends and decorate its
home. Free, no ads, no purchases, no accounts, and nothing leaves the device.

This is a beta.

## Run it

1. Install Node 24.
2. `npm install`
3. `npm run dev`
4. Open the local address Vite prints. To try it on a phone on the same
   network, open the "Network" address instead. Add `?fps` to show the frame
   rate.

The development server does not work offline. For that, use a build:
`npm run build`, then `npm run preview`, or put `dist/` on any static host with
HTTPS. The GitHub Pages workflow (Actions, "Pages", "Run workflow") does this
once Settings, Pages, Source is set to "GitHub Actions".

## Install on a phone or tablet

Open the hosted game in the browser, then:

- Android (Chrome): menu, then "Install app" or "Add to Home screen".
- iPhone or iPad (Safari): Share, then "Add to Home Screen".

After the first visit it plays without a network. Players are saved on the
device; Settings can download a copy of the save and load it again.

## Commands

- `npm run check`: lint, typecheck, unit tests and build.
- `npm run e2e`: browser tests, with screenshots in `review-out/`. The first
  run needs `npx playwright install chromium`.

`CLAUDE.md` lists the rest (tuning, playthrough and review tools).

## Docs

- `docs/design/`: design notes, starting with the project brief.
- `docs/decisions/`: Architecture Decision Records.
- `docs/handoffs/`: session handoffs and the priority list.
- `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`.

## Licence

The code is under the PolyForm Noncommercial License 1.0.0 (`LICENSE`). The
content and art are under CC BY-NC 4.0 (`LICENSE-CONTENT.md`). You may read,
change and share the project for non-commercial use, but not sell it. See
`docs/decisions/0002-project-licence.md`.
