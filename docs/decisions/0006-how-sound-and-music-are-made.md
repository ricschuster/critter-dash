# Sound and music rendered from our own scores with CC0 samples

## Status

Accepted

## Context

A beta should not be missing music, and the existing effects are plain oscillator tones
(`docs/design/09_sound_and_music.md`). All audio must be our own or have a licence that
ADR 0002 allows, work offline, and stay small. Options:

- Music and effects made live in code: tiny, but it sounds like a synth, and a full band
  costs processor time on slow tablets.
- Ready-made free tracks: quick, but a patchwork of styles, no shared theme, no matching
  layers or stingers, and other games use the same tracks.
- Our own scores, rendered beforehand with recorded instruments, shipped as files.

## Decision

- We write the music ourselves as scores in code (`scripts/audio/`), and render it to
  files with recorded instruments. The rendered files are committed; the game only plays
  them.
- Samples come only from CC0 libraries: VSCO 2 Community Edition, Versilian Community
  Sample Library, FreePats ukulele. Other CC0 recordings may be used for effects. Each
  source is listed in `ASSET_LICENCES.md`. No General MIDI soundfonts of unclear or
  copyleft licence.
- The samples are not in the repo. The renderer downloads them, at a pinned commit, into a
  cache folder that git ignores.
- The renderer is Python with NumPy and SciPy, run through `uv`, plus `ffmpeg`. It is a
  tool for the owner's machine, not part of the gates, the build or CI.
- Files are Ogg Opus: small, gapless, and played by Android's web view, Chrome, Edge,
  Firefox and current Safari. An older Safari stays silent.
- Playback is our own small Web Audio mixer (`src/audio/`), with no new dependency.

## Consequences

- Positive: real instruments, one theme through the whole game, layers and stingers that
  fit exactly, and full rights to all of it (CC BY-NC 4.0 like other content).
- Positive: a change to a tune is a change to its score, and can be rendered again.
- Negative: up to 7 MB more to download for each new web version (ADR 0004).
- Negative: rendering needs `uv`, `ffmpeg` and about 1 GB of samples on the machine.
- Negative: how it sounds needs human ears; measurements only catch technical faults.
