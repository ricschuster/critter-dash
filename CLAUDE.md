# CLAUDE.md

Working rules and durable context for this project. This file is loaded into
context automatically, so keep it to direction and rules, not a task list.

## Project name

{{PROJECT_NAME}}

## Project purpose

{{One or two paragraphs: what this project is, who it is for, and the core
idea in plain terms. See `docs/design/00_project_brief.md` for the full
brief.}}

## Project status

{{Where things stand right now: design, pre-build, MVP in progress, etc., and
what the next milestone is. Open GitHub issues are the live task tracker;
`docs/design/03_milestones.md` (if present) is the shape of the plan.}}

Start each session by reading only the latest handoff in `docs/handoffs/` and the
short priority list `docs/handoffs/PRIORITIES.md` (keep it under about 8 KB; finished
items go to `PRIORITIES_ARCHIVE.md`, parked ones to `PRIORITIES_LATER.md`, neither
read at start). Show the owner the priority list, starting with its "FOCUS NOW"
section, then ask what to take from it.

## Scope

{{What this project is, and just as importantly, what it deliberately is NOT.
Do not expand scope without a design note in `docs/design/` or an ADR in
`docs/decisions/`.}}

## Stack

{{Languages, frameworks, test runner, deployment target, and any hard
architectural constraints (for example: "business logic stays framework-free
under `src/core/` so it is unit-testable"). Link to the relevant ADR(s) in
`docs/decisions/` for the reasoning.}}

## Commands

{{The everyday commands: run, test, lint/typecheck, build. One line each, and
mark which ones are gates (non-zero exit blocks a merge). Say how long the
slow ones take and which ones CI skips, so nobody runs a 20 minute suite by
accident. Fill in once the stack is chosen; `CONTRIBUTING.md` Setup should
match. Keep only the gate line here once the list grows, and move the rest to
`docs/commands.md` to keep session start small.}}

## Repo structure

{{Optional: a short map of top-level directories, only if it adds real
orientation beyond exploring the tree. State layering rules here too, such as "`core/` never imports from `ui/`".
Keep it brief and expect it to drift; when in doubt, explore the tree rather
than trusting this section.}}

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
- Build work goes through sub-agents, one work package and one sub-agent at a
  time, with Claude coordinating; checks are tiered (fast per agent, full once per
  pull request). Read `docs/agent-workflow.md` before starting the first sub-agent
  of a session.
- Questions to the owner: when asking the owner to choose between options, put the
  recommendation first and mark it "(Recommended)". When asking the owner to look
  at something, say when to look and what to judge.
