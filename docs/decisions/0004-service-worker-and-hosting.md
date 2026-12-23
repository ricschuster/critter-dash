# A hand-written service worker, hosted on GitHub Pages

## Status

Accepted

## Context

The beta must install and play offline on phones and tablets
(`docs/design/07_beta.md`, "Beta shell"). That needs a service worker that
keeps the built files, and a place to serve them from over HTTPS. The game is a
handful of static files with no server and no requests to other hosts.

Options for the worker: `vite-plugin-pwa` with Workbox (well tested, but a
large dependency tree for one cache strategy), or our own short worker with a
small Vite plugin that writes the list of files into it.

Options for hosting: GitHub Pages (free for this public repo, no new account),
or another static host (a new service to set up and trust).

## Decision

- Our own worker (`plugins/sw.js`), no new dependency. The plugin
  (`plugins/serviceWorker.ts`) puts in the list of built files and a hash of
  their contents, which names the cache.
- It keeps every file on install, serves its own files from the cache first,
  answers a navigation with `index.html`, ignores queries, and on activate
  deletes only older caches with its own prefix. Registered in production
  builds only.
- A new version waits. The home and players screens offer a "New version"
  button, which activates it and reloads once.
- All URLs are relative (`base: "./"`), so the game runs from any folder.
- Hosting is GitHub Pages through a workflow that is started by hand
  (`.github/workflows/pages.yml`).

## Consequences

- Positive: offline play with nothing new to keep up to date, and all of it
  readable in one sitting. The same files work on any static host.
- Positive: nothing goes live by merging; the owner chooses when.
- Negative: update and cache behaviour are ours to get right, covered by
  `tests/e2e/shell.spec.ts`.
- Negative: every file is fetched again for each new version, which is fine at
  this size.
- Negative: the owner must turn Pages on once (Settings, Pages, Source:
  GitHub Actions).

## Note, 2026-12-23

Pages is now on, with source "GitHub Actions". The game is at
<https://ricschuster.github.io/critter-dash/> (0.9.0-beta.7). Publishing is still by
hand.
