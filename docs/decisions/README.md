# Architecture Decision Records

This folder holds short Architecture Decision Records (ADRs) for significant
technical or design choices.

## Index

| ADR | Decision |
| --- | --- |
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions |
| [0002](0002-project-licence.md) | Project licence |
| [0003](0003-engine-and-stack.md) | Engine and stack: TypeScript, Three.js, Vite and Preact |
| [0004](0004-service-worker-and-hosting.md) | A hand-written service worker, hosted on GitHub Pages |
| [0005](0005-android-app-with-capacitor.md) | An Android app with Capacitor |
| [0006](0006-how-sound-and-music-are-made.md) | How sound and music are made |

## When to add an ADR

Add an ADR when:

- A new dependency is introduced.
- A stack or framework choice is made or changed.
- A significant design pattern is adopted.
- A scope decision materially affects future work.

## Format

Use one Markdown file per decision, named:

`NNNN-short-title.md`

using the next free zero-padded sequence number (`0001`, `0002`, ...). A
decision that reverses an earlier one gets its own new-numbered file; mark the
old one `Superseded by NNNN-...` in its Status line rather than editing it.

Structure:

```markdown
# Title

## Status

Proposed | Accepted | Superseded by NNNN-...

## Context

Why this decision is needed.

## Decision

What was decided.

## Consequences

Positive and negative implications.
```

Keep each ADR short and specific.
