# An Android app with Capacitor

## Status

Accepted

## Context

The owner wants the game as an app on three Android tablets and a phone, installed
over a cable (2026-12-22). ADR 0003 left an Android wrapper to its own ADR.

Options: the installed web page (needs hosting, and the browser may clear its
saves), a Trusted Web Activity (needs hosting too), or Capacitor, which puts the
built files inside the app. The owner's machine already has the tools for Capacitor,
used by another family game.

## Decision

- Capacitor 8 around the Vite build. The `android/` project is committed.
- Official plugins only where the web view falls short: Filesystem and Share, for
  the save copy.
- Debug builds, installed with `adb`. No store release and no release signing.
- The app is built on the owner's machine, not in CI.
- `src/core/` knows nothing of it; the app layer asks one small module whether it
  runs in the app.

## Consequences

- Positive: plays offline from the first start, needs no hosting, and stays one code
  base with the web version.
- Positive: Capacitor and its plugins are MIT, which ADR 0002 allows.
- Negative: a new version needs a cable or wireless debugging for each device.
- Negative: debug builds are signed with this machine's debug key. An app built
  elsewhere cannot replace it without an uninstall, which deletes the saves; make a
  save copy first.
- Negative: drawing depends on each device's Android System WebView, which should be
  kept up to date.
