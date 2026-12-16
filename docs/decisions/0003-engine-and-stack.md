# Engine and stack: TypeScript, Three.js, Vite and Preact

## Status

Accepted

## Context

Critter Dash is a free, offline web game for phone and desktop browsers, with
no server, saving on the device (`docs/design/00_project_brief.md`). The look
is simple 3D: a chase camera, low-poly rounded critters, bright flat colours,
soft shadows, real height and depth for walls, pools and gaps
(`docs/design/02_core_design.md`, Look). The race is a seeded simulation that
runs ahead of the animation, so it must also run without graphics for tests,
tuning and the results "why". Every dependency's licence must allow the
project's non-commercial licences (ADR 0002).

The owner does none of the coding; Claude writes, runs and tests all of it.
So the main tests for a stack are: how reliably Claude writes it, how much
Claude can check without the owner (tests, scripted play, screenshots), and
how well it runs on a phone.

Options considered:

| Option | For | Against |
| --- | --- | --- |
| Three.js, TypeScript, Vite | MIT. Small download (about 150 to 250 KB compressed for this kind of scene). Most widely used web 3D library, so Claude writes it most reliably. Has what we need: glTF models, animation, shadows, cameras. | Lower level: we write our own scene setup and loading. API changes between releases; types are community written. |
| Babylon.js, TypeScript | Apache 2.0. Strong backward compatibility. Written in TypeScript. Built-in inspector, GUI, particles. NullEngine runs scenes in Node. | Larger download (about 0.5 to 1 MB compressed even tree-shaken). Fewer examples, so Claude's code is less reliable. NullEngine adds little, since the simulation is plain TypeScript anyway. |
| PlayCanvas engine | MIT, very fast on phones. | Its editor is a closed online service; engine-only use is less common. |
| Godot 4 web export | MIT, full editor. | Large download and slow first load on phones. Scenes are built in a GUI editor Claude cannot see or test. |

The owner asked for a direct comparison of Three.js and Babylon.js and chose
Three.js. The owner chose HTML and CSS with a light library for menus and the
race screen overlay, and left tooling to Claude.

## Decision

- **Language: TypeScript**, strict mode.
- **3D: Three.js**, version pinned exactly; upgrades are their own change with
  a screenshot check.
- **Build: Vite.** The output is static files, served from any static host and
  wrappable later.
- **UI: HTML and CSS over the 3D canvas, with Preact** for menus and the race
  screen overlay (place badge, track strip, gadget card, results, cup map).
- **Layering.** Game rules (race simulation, stats, training rewards,
  economy, save data) live in plain TypeScript under `src/core/`, with no
  import of Three.js, Preact or the DOM. The race view plays back the
  simulation's timeline; it never decides the race.
- **Saving:** browser storage on the device; the format is settled in its own
  design note (issue #38).
- **Tooling:** Vitest for unit and simulation tests (including the luck
  targets), Playwright for browser smoke tests and screenshots of a race at
  fixed moments, Biome for lint and formatting. Exact commands go in
  CLAUDE.md once the scaffold exists (issues #8 to #10).
- **Android wrapper:** out of scope now; if it comes, it gets its own ADR.

Licences: Three.js, Vite, Preact, Vitest, Biome are MIT; TypeScript and
Playwright are Apache 2.0. All allow use in a non-commercial project.

## Consequences

- Positive: Claude can drive the whole loop without the owner: write code,
  run the simulation headless thousands of times, play a seeded race in a
  real browser and screenshot it, locally and in CI.
- Positive: small download and fast first load on phones.
- Positive: the simulation is independent of the engine, so a later engine
  change would only replace the view.
- Negative: Three.js is lower level than Babylon.js, so scene setup, asset
  loading and cleanup are our own code.
- Negative: Three.js changes its API between releases; pinning means
  upgrades are deliberate work.
- Negative: two rendering worlds (WebGL canvas and HTML overlay) to keep in
  step on screen size and phone layouts.
- To check in the scaffold (#8): a steady frame rate for six low-poly critters
  on a mid-range phone browser. If Three.js falls short there, revisit this
  ADR.
- Checked 2026-12-15: a Pixel 9 Pro (Chrome, Mali-G715) held 60 fps with no
  frame over 17.1 ms. Phones and Android tablets are the main devices, so an
  Android tablet is still to check; it may be the slowest target.
