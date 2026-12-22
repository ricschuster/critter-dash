# Music renderer

Our own scores, played by recorded instruments (all CC0), written to `public/audio/music/`
and `src/audio/music.json`. Why and what: `docs/design/09_sound_and_music.md`, ADR 0006.
Effects have their own folder and guide: `effects/`.

    uv run scripts/audio/render.py home training   # or: all
    uv run scripts/audio/check.py home -v          # table, notes, pictures in review-out/audio/
    uv run scripts/audio/instruments.py fiddle     # measured range and tuning of the samples
    .audio-cache/listener/venv/bin/python -W ignore scripts/audio/listen.py FILE...

Needs `uv` and `ffmpeg`. The first run downloads the samples in use into `.audio-cache/music/`
(1.2 GB for every instrument). A loop takes about 30 s and 1.2 GB of memory; pieces render side
by side, `WORKERS=2` by default. Rendering is repeatable: same score and seed, same music.

`listen.py` is a learned judge. Only its CE column helps, only for comparing versions of one
piece, and differences under 0.1 mean nothing. Loops should reach 7.3. Do not write for it.

## Files

- `pieces/*.py`: the scores. Each has `PIECES = {"id": function}`; `render.py` finds them all.
- `pieces/_theme.py`: the theme in scale degrees, with second voices and chords.
- `band/theory.py` chords and ukulele fingerings, `band/library.py` downloads and measures,
  `band/instruments.py` the sample maps, `band/score.py` the notation, `band/mix.py` the sound.

## The theme

    MOTIF    3 2 3  6 . 5      short short long LONG-ish short: "Crit-ter DASH! go-go"

A turn, a leap up of a fourth onto the sixth, one step back to the fifth. In a major key
the leap note leans on the chord and settles. The question (4 bars) repeats the motif one
step higher; the answer (4 bars) comes home over IV, iv. The middle part `B` has long notes, and one
phrase first in sun (IV), then in shadow (iv).

    from . import _theme as T
    p.chords(T.chords("A", "D"), 1)             # its harmony in D
    flute.line(T.A, 1)                          # the tune, 8 bars, in the piece's key
    clarinet.line(T.A_UNDER, 1, vel=0.5)        # second voice, lower
    flute.line(T.MOTIF + " |", 9)               # only the motif, one bar
    T.roman("{6}m | {2}m7 {5}7", "D")           # any chords by degree

Also there: `A_RUN` (more running notes), `B`, `B_UNDER` (falls by semitones). All are 4/4.

## Writing a piece

    from band.score import Piece

    def race_pond():
        p = Piece("race-pond", bpm=132, bars=32, key="G", swing=0.2, seed=1)
        p.chords("G | Em7 | C D7 | G/B", 1)                      # chords share their bar evenly
        flute = p.track("flute", level=-5)                       # an instrument, its loudness
        uke = p.track("ukulele", level=-11)
        bass = p.track("bass", level=-8, drive=0.6)
        shaker = p.track("shaker", level=-23)
        flute.line("( 3:.5 2 ) 3:1 6:1.5 5:.5 | 5:1 3 r:2 |", bar=1, vel=0.7)
        uke.strum("D.duxudu|D.duxuDu", bar=1, bars=8, vel=0.6)
        bass.bass("1...5.a.", 1, 8, low="G1")
        shaker.beat("x,o,x,o,x,o,x,o,", 1, 8, sound="down", vel=0.5)
        tamb = p.track("tambourine", level=-21, stretch=True)     # goes to the stretch file
        tamb.beat("o.x.o.x.", 1, 32, sound="hit", vel=0.5)
        return p

    PIECES = {"race-pond": race_pond}

`Piece(key="Em")` gives a minor scale for degrees. `beats=3` or `6` changes the bar.
`swing` moves the off-beat eighths (1 is a full triplet), `swing16` the sixteenths.
`loop=False, length=3` makes a stinger. `tilt` in dB brightens or darkens the mix.

**`line`**: notes with spaces between. `|` is checked against the bar length.

| Text | Means |
| ---- | ----- |
| `5` `6,` `3'` `10` | scale degrees; `1` is the key note from C4 up to B4; `,` octave down, `'` up |
| `+4` `-7` | raised, lowered degree |
| `F#4` | a note by name also works |
| `3:.5` `3:1/3` | length in beats; it stays until the next length |
| `r:2` | rest; it also ends the phrase, for the swell (`arc`) |
| `3.` `3:1>` `3<` | short, accent, light |
| `( 3 2 1 )` | slurred: no new breath or bow |
| `2^3:1` | grace note 2 before 3 |
| `[1 3 5]:2` | chord |

Other arguments: `octave`, `transpose`, `cresc` (change of `vel` over the text), `key`.

**Accompaniment** follows the chart. Patterns fill a bar evenly, so 8 characters are eighths and
16 sixteenths; `|` separates bars that take turns.

- `strum`: `D` `U` strong, `d` `u` light, `x` muted chuck, `.` ring on, `-` stop.
- `pick`: strings 4 to 1, `(31)` together, for example `3.21.4(21).`.
- `bass`: `1 3 5 7 8`, `6`, `l` fifth below, `a` a semitone into the next root, `w` a scale
  step into it, `=` hold. `low` is the bottom of the octave used.
- `comp`: close chords with smooth voice leading: `X x o`, `=` hold (moves with the harmony).
- `arp`: digits count chord notes up from `low`.
- `beat`: drums: `X x o ,` from loud to very soft. `hit(sound, bar, beat)` for one.

## Levels

`level` is the measured loudness of the whole track against the mix, in LU, so numbers mean
the same for every instrument. These worked:

| Part | Level | | Part | Level |
| ---- | ----- | - | ---- | ----- |
| lead | -5 | | cajon, frame drum | -12 to -20 |
| second voice or answers | -6 to -9 | | clap, snare | -16 to -18 |
| bass (with `drive=0.5`) | -8 | | shaker | -23 to -26 |
| ukulele | -11 | | glockenspiel | -20 |
| marimba, pizzicato under a lead | -13 to -17 | | woodblock, triangle | -23 to -26 |
| held strings | -19 | | tambourine | -21 |

`vel` is how hard it is played: 0.5 soft, 0.7 normal, 0.85 strong. Seats (pan, room, EQ) are
in `DEFAULTS` in `band/mix.py`; a track may override `pan`, `send`, `eq`, `low_cut`, `width`.

## Instruments

Usable range in brackets; `check.py` fails notes outside it.

- **Plucked:** `ukulele` (C4 to C6), `strumstick` (D3 to D5, twangy), `harp` (C2 to G6),
  `bass` (E1 to G3, plucked double bass), `pizz_low` (C2 to D4), `pizz` (C3 to C5),
  `pizz_high` (G3 to E6), `fiddle_pizz` (G3 to A6).
- **Bowed:** `fiddle` (G3 to C6, solo), `violins` (G3 to D6), `violas` (C3 to A5),
  `cellos` (C2 to F4). Short notes switch to spiccato by themselves.
- **Winds:** `flute` (C4 to C7), `piccolo` (G4 to G7), `clarinet` (D3 to A#6),
  `oboe` (A#3 to G6), `bassoon` (A#1 to D5), `recorder` (F4 to F6), `ocarina` (A5 to C7, high),
  `harmonica` and `harmonica_accent` (C3 to C7), `trumpet`, `trumpet_mute` (A3 to C6),
  `horn` (A#1 to F5).
- **Struck and tines:** `marimba` (F2 to C7), `xylophone` (G4 to C8, dry), `balafon` (C#3 to F5),
  `vibraphone` (F3 to E6), `glockenspiel` (E5 to C8), `chimes` (C4 to C7), `kalimba` (G3 to B5).
- **Percussion** (sounds): `shaker` (down, up, hit), `shaker_low` (down, up), `cabasa` (hit, rub),
  `clap` (hit, solo), `cajon` (low, mid, high), `tambourine` (hit, shake, roll),
  `woodblock` (high, low), `claves`, `triangle` (open, mute), `finger_cymbals`,
  `cymbal` (swell, hit), `hat` (closed, open), `sleigh`, `guiro` (hit, long), `cowbell` (hit, mute),
  `vibraslap`, `bell_tree`, `congas` (low, high, mute, deep), `bongos` (high, low),
  `frame_drum` (low, high, mute), `snare` (hit, rim, roll), `kick`, `uke_body` (tap, chuck).
  Where no sound is named it is `hit`.

## Pitfalls

- **File names lie about octaves.** Most folders are one octave off, and one clarinet note is a
  semitone off. `library.py` measures each file; do not add samples around it.
- **A note held over a chord change clashes.** `check.py` lists semitones between tracks. A
  fourth over a dominant (C over G7) grinds against the third: delay the G7 or use `7sus4`.
- **Bass under about 90 Hz is lost on phones.** Set `low="G1"` or higher and use `drive`.
- **A melody note held into the next chord** can turn wrong: write `+1`, not `+5`, over the
  dominant of ii. Check each note of a beat or more against the chart.
- **Stingers are cut at `length`** with a short fade. End held notes 0.3 s before it, and put no new
  attack in the last second.
- **Size:** everything together stays under 7 MB, so 64 kbit/s for pieces and 40 for layers.
  A race of 45 s takes 0.6 MB with its layer. `check.py` stops at 0.76 MB for one piece.
- **The room is stronger than `send` says**, since it rings most in the middle: at -10 dB a
  clarinet has about as much room as direct sound. Add -4 or more to `send` for a drier part.
- **The band limits** in `check.py` come from seven well-liked CC0 game tracks. They catch
  faults, not taste. The usual miss is 250 to 500 Hz: a marimba lead below C5 needs an octave above.
- **A layer is added to a finished mix**, so leave room: the stretch file is held back if the sum
  passes -15.7 LUFS. Its parts must follow the same chords.
- **The end of the loop leads into bar 1.** Thin it out or play a fill, and end on the
  dominant. Tails and early attacks are folded over the seam for you.
- **Keys:** the stingers are in G, and `st-intro` stops on D7. G, D, C, Em and Bm take that well.
- Same `track` name, same track: give a second part on one instrument its own name,
  `p.track("low flute", "flute", level=-12)`.
