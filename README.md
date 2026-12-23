# Critter Dash

**[Play it here](https://ricschuster.github.io/critter-dash/)**, in the browser of a phone,
tablet or computer.

A family racing game about cute real animals. Train your critter in running,
swimming, flying and climbing through short mini-games, then watch it race
computer critters on mixed tracks, win cups, collect friends and decorate its
home.

Free, with no ads, no purchases and no accounts. Players are saved on the device,
and the game sends nothing anywhere.

![Critters racing towards a pool on a beach track, in the winter festival](docs/images/race.webp)

![Steering a fox down a river in swimming training](docs/images/training.webp)

This is a beta. `CHANGELOG.md` lists what each version brought.

## What is in the game

- **Training:** a steering mini-game for each of the four skills. It grows from cup to
  cup, with new worlds, obstacles and special runs.
- **Races:** the critter runs by itself, and you cheer. Tapping fills a meter that gives
  it a short dash.
- **Six cups** of five races each, in six worlds from the meadow to the starlight, and
  Star Cups after the ending.
- **More ways to race:** Wild Race (a new track every time), Skill Trails, Relay, a
  special event every week, a visitor every day, and Family Race for two to six players
  on one device.
- **24 critters**, from beaver and fox to octopus and lion, each with its own quirk. You
  start with one of three and win the others as friends.
- **23 gadgets** that help in a race and can be levelled up.
- **Things to collect:** four kinds of box (won, never sold), 56 things to wear, an album
  with 40 stickers, and decorations for the home habitat.
- **Four festivals a year** (winter, spring, summer and lantern). What you win stays for
  ever, and what you miss comes back the next year.

## Install on a phone or tablet

Open the [game](https://ricschuster.github.io/critter-dash/) in the browser, then:

- Android (Chrome): menu, then "Install app" or "Add to Home screen".
- iPhone or iPad (Safari): Share, then "Add to Home Screen".

After the first visit it plays without a network. When there is a new version, the game
offers a "New version" button.

Saves stay in the browser or app they were made in. Settings can save a copy to a file
and load it again, for example on another device. Clearing the browser's data for the
site deletes the players.

There is also an Android app, which you build yourself: see `docs/android.md`.

## Run it from the source

1. Install Node 24.
2. `npm install`
3. `npm run dev`
4. Open the local address Vite prints. To try it on a phone on the same
   network, open the "Network" address instead. Add `?fps` to show the frame
   rate.

The development server does not work offline. For that, use a build:
`npm run build`, then `npm run preview`.

It is written in TypeScript with Three.js for the 3D scenes and Preact for the menus.

- `npm run check`: lint, typecheck, unit tests and build.
- `npm run e2e`: browser tests, with screenshots in `review-out/`. The first
  run needs `npx playwright install chromium`.

`CLAUDE.md` lists the rest (tuning, playthrough and review tools).

## Publish a new version

Merging does not change the hosted game. To publish what is on `main`, start the "Pages"
workflow by hand: Actions, "Pages", "Run workflow", or `gh workflow run pages.yml`. The
files in `dist/` also run on any other static host with HTTPS.

## Docs

- `docs/design/`: design notes, starting with the project brief.
- `docs/decisions/`: Architecture Decision Records.
- `docs/handoffs/`: session handoffs and the priority list.
- `docs/android.md`: the Android app.
- `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`.

## Licence

The code is under the PolyForm Noncommercial License 1.0.0 (`LICENSE`). The
content and art are under CC BY-NC 4.0 (`LICENSE-CONTENT.md`). You may read,
change and share the project for non-commercial use, but not sell it. See
`docs/decisions/0002-project-licence.md`. Fonts and sound samples have their own
licences, listed in `ASSET_LICENCES.md`.
