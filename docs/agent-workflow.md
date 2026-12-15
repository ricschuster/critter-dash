# Agent workflow

How Claude works through a list of build items with sub-agents. `CLAUDE.md` points
here; read it before starting the first sub-agent of a session. Adjust the numbers to
the project, but keep the shape.

## Shape

- **Claude coordinates; sub-agents build.**
  - Claude settles the design with the owner and writes the rulings into the design note.
  - Claude briefs one sub-agent per work package and checks its result: the report and
    any review output (images, logs, diffs).
  - Claude does the handoff and the pull request.
- **One sub-agent at a time, one work package each.** The next one starts only after
  Claude has checked the last one. Run two in parallel only when the owner asks for it
  in that session.
- **One branch and one pull request per session** (`CLAUDE.md` working rules). Sub-agents
  commit on that branch, one commit per logical step, and never push or open a pull
  request.

## Model and effort

- **Effort:** every sub-agent runs at medium effort.
- **Sonnet is the default.** Write the brief tight enough that Sonnet can do it: files,
  rulings, line ranges and the finish line.
- **Opus only by exception**, when a package clearly needs it: judgement across a whole
  system, hard debugging, or a design call the brief cannot pin down. Say why in the
  package note.
- **The coordinator** checks every Sonnet package as strictly as an Opus one. If a Sonnet
  package needs a rerun for a miss Opus would likely have caught, the next package of
  that kind goes to Opus.
- The brief or the coordinator's note on each package names the model chosen.

## Sizing a work package

- **About 100k tokens of context at the end, one item per package.** Cost grows with
  steps times context, faster than the package: every step re-reads the whole context,
  and cache reads are the bulk of agent cost. Two 90k agents cost less than one 180k
  agent, even with the reading cost paid twice. An agent cannot see its own count, so
  this is a sizing target, not a hard cap.
- **Pair items only when they touch the same few files** (one reading cost covers both).
  Otherwise one item per package.
- **Keep briefs' reading narrow:** name note sections and line ranges, not whole notes.
  Long build logs live in their own file; the agent reads only the entries the brief
  names.
- **Few, big steps.** The brief tells the agent to read the named code in one call, plan
  all its edits, then make them in two or three calls, and to look and fix at most
  twice. No exploring by many small greps or reads; the brief names the functions and
  line ranges it needs, so the agent does not have to search.
- **Short tool output.** Run checks so they print only their result (pipe test, lint and
  typecheck output through `tail`; scripts print one summary line). Large output stays
  in the context and is read again at every later step.
- **Time box:** about 45 to 60 minutes and at most one rerun of a failing check. If the
  work grows past the item, the agent stops, commits what works and lists the rest as
  follow-ups.
- **Final report** under about 40 lines: what changed, check results with exact pass and
  fail, review output paths, and judgement calls.
- Claude notes each agent's token use. If packages keep running over, Claude makes them
  smaller. Sub-agents eat the same session limit as the coordinator: fan out less and do
  small follow-ups inline.

## Keeping the coordinator lean

The main session is a large share of all tokens, and long sessions cost as much as their
agents.

- Claude reads only the part of a review output it must judge (crop images, tail logs).
- Short messages to the owner; no repeated status.
- Long jobs (test suites, builds, playtests) run in the background; Claude does not block
  the session waiting on them in the foreground.
- A fresh session after about four to six packages: the handoff (or a short note in the
  branch) carries the state, and the next session starts from it.

## Checks, in tiers

The full suite runs once per pull request, not once per sub-agent.

- **Sub-agent, every item:**
  - format check, lint and typecheck;
  - markdown lint on changed `.md` files when it edits docs;
  - only the test files for the item: its new tests and the few existing test files the
    brief names. Not a "related tests" mode: a change to a shared file pulls in nearly
    the whole suite;
  - the item's own look or review run, if it has one.
- **Sub-agent, only when the item changes behaviour across the system:** one targeted
  end to end check, which the brief names. No full suite, no full build.
- **Claude, before the pull request:**
  - ask the owner first: wait on the checks, or open the pull request and let them run in
    the background;
  - the full test suite and the build, plus any end to end runs, a few at a time in the
    background, not a big parallel sweep;
  - one fix commit per failure; the commit per step history shows which item caused it.
- **Overnight or after the pull request:** long or expensive runs, in the background.
  Their results go into the next handoff.

CI runs the gates again on the pull request.

## Brief checklist

Every sub-agent brief:

- tells it to read `CLAUDE.md` first;
- names the note section and the owner's rulings, which it must not change;
- lists the deliverables;
- names its checks from the tiers above, and the targeted end to end check if one is
  needed;
- gives the review output path, if any;
- says what to record in the design note when built;
- names the branch, says to commit per step with the attribution lines, and not to push
  or open a pull request;
- says to wrap every long command in `timeout` and to leave no background job it does
  not wait on;
- says to reuse a running dev server and not kill it;
- gives the time box and the token target;
- says to leave untracked files it did not make alone.

## Watching agents

When a sub-agent starts, Claude runs a background watchdog. It fires if the agent's
output file has not changed for about 25 minutes. Claude stops the watchdog when the
agent reports.

The output file does not change while the agent waits on a long foreground command, so
a long test run under `timeout` also sets the watchdog off. When it fires, Claude checks
what the agent is running (`ps`, with elapsed time) and the latest commits:

- a live command under `timeout` is fine; Claude waits, without restarting the watchdog;
- a dead or hung job is stopped.
