# Commands

The full command list, moved out of `CLAUDE.md` to keep session start small. Read it
when you need a command. `CLAUDE.md` keeps only the gate line and points here.

{{Fill in once the stack is chosen. One bullet per command or group: what it does, whether
it is a gate (a non-zero exit blocks a merge), how long the slow ones take, and what they
need (a running dev server, a tool, a network). For example:}}

- `{{dev command}}`: run locally.
- Gates: `{{format check}}`, `{{lint}}`, `{{typecheck}}`, `{{test}}`, `{{build}}`.
- `{{check command}}`: all gates in order, as CI runs them. Run before pushing.
- `{{slow or manual commands}}`: not gates; say when to run them.
