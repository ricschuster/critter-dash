# Effects

Makes `public/audio/sfx.ogg` (one mono Ogg Opus sprite) and `src/audio/sfx.json` from CC0
recordings. Which effects exist and why: `docs/design/09_sound_and_music.md`.

    uv run scripts/audio/effects/render.py   # about 20 s, more at the first run (downloads)
    uv run scripts/audio/effects/check.py    # table, PASS or FAIL, review-out/audio/effects.png

Needs `uv`, `ffmpeg` and `7z`. Recordings land in `.audio-cache/effects/`.

- `sources.py`: the pinned sources. `dsp.py`: loading, measuring, shaping.
- `recipes.py`: one function per effect, a list of variants each.
- `render.py`: trims, levels and packs. `check.py`: judges the decoded sprite only.

## Rules

- **One band.** Marimba, xylophone, woodblock, kalimba, harp and glockenspiel carry nearly
  everything, in one small room. Real water, wood, cloth, claps and steps give the rest.
  Synthesis is only the "bloop" of a bubble (water sounds, frog, octopus).
- **Notes** come from C D E G A. What sounds over a race piece (`count`, `go`, `lead`, `swap`,
  `quirk-good`, `cheer`) uses only D and A, which fit C, G, D, F and A major. `count` to `go`
  is a step from A to D, dominant to home.
- **Pitch is measured** in each recording; file names are often an octave or 40 cents out.
- **Levels** are the loudest 400 ms in LUFS: events -16, play and critters -18, interface
  -22, movement -28, with small offsets in the `@effect` line. `tap` is the softest of the
  interface. Repeating ticks also have a low peak limit.
- `acorn` is one bare marimba bar at C5, because the game re-pitches it by up to 30 semitones.

## Critters

| Critter | Instrument | Motif |
| ------- | ---------- | ----- |
| fox | clarinet | creeps up E G A, waits, hops to D |
| beaver | bassoon | three knocks on G, a proud C |
| otter | marimba | a roll that slides up, then a plop |
| hare | xylophone | low-high, low-high, one big jump |
| goat | oboe | two firm leaps, a turn, stands on D |
| red panda | kalimba | lazy rocking E C D G |
| puffin | muted trumpet | waddles G E G, then a "wah" |
| hedgehog | small ocarina | tiny sniffs, a pause, curls up |
| barn owl | alto recorder | "hoo, hoo-hooo" |
| flying squirrel | flute | leaps, one long glide down and up |
| turtle | low marimba and harp | three wide steps, a deep C |
| frog | woodblock | two dry croaks, a gulp, a leap up |
| koala | clarinet and kalimba | a slow slide down, a soft nod |
| bat | marimba and glockenspiel | three quick calls and their echoes |
| pig | harmonica and guiro | two snuffles, two "oinks" that flip up |
| cougar | violin and cellos | two chirpy "mews", then a trembling purr |
| lion | trombone | a pickup, a tiny proud "rawr", a marimba plink |
| penguin | tenor saxophone | two flat feet, one short honk |
| monkey | large ocarina and bongos | "oo-oo, oo-OO" |
| seal | open trumpet | "arf, arf ... arf!" |
| octopus | bubbles and marimba | eight blops, the last one deep |
| reindeer | cellos, sleigh bells, glockenspiel | two soft grunts, a little bell |
| easter bunny | soprano recorder and plucked violin | a double squeak, one sliding hop |
| spider | woodblock, harp, piccolo | eight tip-taps, a thread, a small squeak |
