# Commands

The main command list is in `CLAUDE.md`, "Commands". This page holds the rest.

- `npm run format`: Biome check that also writes its fixes.
- `npm run preview`: serves the built files in `dist/` (after `npm run build`). Unlike
  the dev server, the build has the service worker, so it can be tried offline.
- `gh workflow run pages.yml`: publishes `main` to
  <https://ricschuster.github.io/critter-dash/>. Merging does not publish (ADR 0004).

Settings of the scripts, as environment variables:

- `DEV_PORT`: port of the dev server, Playwright and the browser scripts.
- `npm run tune`: `TUNE_RACES`. `npm run playthrough`: `PLAY_SEEDS`.
  `npm run training`: `SEEDS`, `SPECIALS`.
- `npm run playui`: `PLAY_BOT`, `PLAY_SEED`, `PLAY_SPEED`, `PLAY_ROUNDS`.
