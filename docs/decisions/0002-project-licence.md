# Project licence: PolyForm Noncommercial for code, CC BY-NC for content

## Status

Accepted

## Context

The repo `LICENSE` was the GPL-3.0 template default. The repo is public and the
owner has no plan to sell the game. The owner wants the work open for others to
read, learn from and build on, but does not want others to resell it. The
owner's other game project, Elderglen, already uses the licence pair below, and
the owner asked to use the same here.

## Decision

- **Code: PolyForm Noncommercial License 1.0.0** (`LICENSE`). Anyone may use,
  change and share it for non-commercial purposes. Commercial use needs the
  owner's permission.
- **Content and art: CC BY-NC 4.0** (`LICENSE-CONTENT.md`), covering data files,
  pictures, audio and the design notes with the names and lore.
- The owner is the copyright holder and keeps the right to release the game
  under any terms.
- This is source-available, not open source in the OSI sense, which requires
  allowing commercial use. The README says so.
- Third party assets keep their own licence and are listed in
  `ASSET_LICENCES.md`.

## Consequences

- Positive: the resale worry is covered by licence terms, and both licences use
  one non-commercial idea. The code licence includes patent terms.
- Positive: avoids GPL's conflict with some app store terms, which matters for
  an iOS and Android release.
- Positive: matches Elderglen, so code or practice can move between the two
  projects without licence friction.
- Negative: others cannot use the code in commercial projects, and some
  contributors and hosts treat non-OSI licences as less open.
- Negative: two licences to explain and keep in step.
- Negative: any engine or library chosen later must have a licence that allows
  this (for example MIT or similar permissive terms); check in the engine ADR.
- Choosing a licence is not legal advice.
