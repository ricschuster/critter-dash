# Contributing

Feedback, bug reports, and ideas are welcome through GitHub issues.

The workflow is:

1. Branch from `main` (one short-lived branch per change).
2. Keep changes small and focused.
3. Run the project checks locally before pushing (format, lint, tests, build).
   See the Setup section below for the commands.
4. Open a pull request into `main`. CI must pass before merge.

## Setup

Prerequisite: Node 24.

```sh
npm install
npx playwright install chromium   # once, for the e2e test
npm run dev                       # serve on the LAN
npm run e2e                       # browser smoke test
npm run check                     # lint, typecheck, test, build (CI runs these, plus e2e)
```

See `CLAUDE.md` for the full command list and timings.

Merging does not publish the web version; the owner runs the "Pages" workflow by
hand (ADR 0004).

## Conventions

- Conventional Commits (for example `feat: ...`, `fix: ...`, `chore: ...`,
  `docs: ...`).
- No em dashes in code, comments, docs, commit messages, or user-facing text.
- See `CLAUDE.md` for the full working rules and `docs/` for design notes and
  decision records.
