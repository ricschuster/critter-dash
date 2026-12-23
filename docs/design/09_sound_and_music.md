# 09 Sound and music

Status: settled 2026-12-22 (#70), built the same day (#71, #72). The owner asked for sound and
music that is polished enough for a beta, not placeholders, and left the choices below to
Claude. **Every ruling here is Claude's, open to change once the owner has listened.** The owner
listened to the first music on 2026-12-22 (home, meadow and training were there) and said
it sounds good.
How it is made: ADR 0006.

## Rulings

1. **Mood: a small acoustic band outdoors.** Playful, warm, bouncy. Ukulele, marimba,
   plucked strings, clarinet, flute, glockenspiel, double bass, hand percussion. No synth
   beeps, no big orchestra, nothing shrill. Parents hear it on repeat: gentle highs, real
   rests, melodies that breathe.
2. **One tune ties it together.** The "Critter Dash" theme is a short, singable melody.
   Home plays it calmly; the race pieces, stingers and ending quote or vary it.
3. **Every world has its own race piece**, told apart by instruments and groove.
4. **Races react once:** for the last stretch an extra layer (drums, high line) fades in
   over the same music. Nothing reacts to being ahead or behind: racing is watch-only, and
   music must not scold a child who is losing.
5. **Critters "speak" through instruments.** Each species has a tiny motif on one
   instrument (as in "Peter and the Wolf"). No speech and no imitation animal noises, which
   keeps the "no voices" rule of `02_core_design.md`.
6. **Two switches: Music and Sounds**, both on at first start. The button in races and
   training silences both, and brings back what was on before.
7. **All existing code-made effects are replaced** by ones made from recorded instruments
   and objects.

## Measured against other games

- Mario Kart: an own instrument set for each course, and a final lap that lifts the music
  (rulings 3 and 4).
- Loudness: published advice for mobile games lies at -16 to -18 LUFS with true peaks
  below -1 dBTP. Phone speakers give little below about 200 Hz, so bass lines need
  audible harmonics.
- Players expect music and effects to be switched apart (ruling 6).

## Music

Loops are 35 to 70 s and seamless. `stretch` marks a second file of the same length with
the layer of ruling 4.

| Id | Plays | Character |
| -- | ----- | --------- |
| `home` | players, home, settings | The theme, calm: ukulele, marimba, clarinet, soft bass; about 96 bpm |
| `paddock` | race hub, cups, trails, relays, family setup, race setup | Light anticipation: pizzicato, bassoon, woodblock; about 108 bpm |
| `shop` | shop, gadgets, boxes | Curious and tinkering: kalimba, vibraphone, pizzicato, finger clicks; about 100 bpm |
| `training` | all four mini-games | Bouncy and focused, leaves room for the pickup notes: C major pentatonic friendly, marimba, ukulele, claps; about 120 bpm |
| `race-meadow` + stretch | meadow races, test races | Happy folk dash: ukulele, flute, fiddle-like strings; about 138 bpm |
| `race-beach` + stretch | beach | Calypso or ska lilt: marimba lead, upstroke ukulele, congas, trumpet |
| `race-autumn` + stretch | autumn | Swinging woods jig: clarinet, bassoon, pizzicato, frame drum |
| `race-canyon` + stretch | canyon | Trotting western: harmonica, strumstick or plucked strings, woodblock hooves |
| `race-snow` + stretch | snow | Sparkling sleigh ride: glockenspiel, sleigh bells, pizzicato, flute |
| `race-night` + stretch | night | Sneaky and starry, not scary: vibraphone, plucked bass, bass clarinet range, soft shaker |
| `results` | results | Relaxed afterglow of the theme, sits under talk |
| `ending` | the ending | The theme, full band, proud and warm |

Stingers (not looped; the music ducks or stops under them): `st-intro` (the fly-over
before the countdown, about 2 to 3 s, ends open), `st-win` (1st, about 4 s), `st-podium`
(2nd and 3rd, about 3 s), `st-finish` (4th to 6th: still kind and cheerful, about 2.5 s),
`st-friend` (new critter, about 3.5 s), `st-cup` (a cup won, about 5 s).

**Changes:** the same piece plays on across screens that share it. Otherwise the old one
fades over 0.6 s and the new one comes in. Race: `st-intro` in the fly-over, the piece
starts exactly on "Go!", stretch fades in for the last quarter of your critter's race, your
finish stops the piece (0.4 s fade) and plays the stinger for your place, then `results`,
which starts as the stinger ends, also before the results screen opens. Soft pieces wait for
a stinger to end.

## Effects

All in one file (a sprite). `xN` means N variants played in turn, with a little random
pitch.

- **Interface:** `tap` x3 (soft wood), `back`, `open` (sheet or modal), `toggle-on`,
  `toggle-off`, `denied` (gentle), `select`, `buy`, `coins`, `equip`, `upgrade`.
- **Countdown:** `count` (3, 2, 1), `go`.
- **Race and training:** `splash` x2, `whoosh` x2 (gadget), `whoosh-end`, `cheer` x2 (small
  happy crowd feel: claps, shakers, bells), `quirk-good`, `quirk-silly`, `swap`, `lead`
  (your critter takes the lead), `boing` x2, `magnet`, `golden`, `acorn` (one note,
  re-pitched up the major pentatonic with the streak), `star-1`, `star-2`, `star-3`.
- **Movement, your critter only, quiet:** `step-soft` x4, `step-hard` x4, `paddle` x3,
  `flap` x3, `climb` x4.
- **Boxes:** `box-shake`, `box-open`, `reveal`, `reveal-rare`.
- **Critters:** `critter-<species id>` for all twenty-four species, under 1.2 s each: fox
  clarinet, beaver bassoon, otter marimba roll, hare xylophone hops, goat oboe,
  red panda kalimba, puffin muted trumpet, hedgehog small ocarina, barn owl alto
  recorder "hoo-hoo", flying squirrel flute swoop, turtle low marimba steps, frog
  woodblock croaks, koala clarinet yawn, bat marimba echoes, pig harmonica oinks, cougar violin
  chirps and a cello purr, lion trombone "rawr", penguin saxophone honk, monkey large ocarina
  "oo-oo" with bongos, seal trumpet barks, octopus eight bubbles, reindeer cello grunts and
  a little bell, easter bunny recorder squeak and a plucked hop, spider woodblock tip-tap
  and a piccolo squeak.
- **Ambience loops, very quiet, only if they sound natural:** none planned for the beta.

## Mix

- Files: loops at -18 LUFS integrated (with stretch at most -15.5), stingers -16, true
  peak at most -1.5 dBTP. Effects are levelled by group within the sprite, so that code
  needs few gains.
- Buses: music, effects, then one master with a limiter. Music sits clearly below effects.
  Stingers duck the music.
- Measured on a simulated 30 s race in Chromium (music, stretch, steps, events, stinger,
  limiter): about -17 LUFS overall, true peak under -1.5 dB, and the last stretch 1 to 2 dB
  louder than the middle. Bus gains are in `src/audio/mixer.ts`.
- Sounds that repeat (steps, pickups) are the quietest. At most about 12 effects at once;
  the same effect not twice within 40 ms.

## Technical contract

- `public/audio/music/<id>.ogg`, `<id>-stretch.ogg`, `st-*.ogg`; `public/audio/sfx.ogg`.
  Ogg Opus, 48 kHz. Music stereo about 64 kbit/s, stretch about 40, effects mono about 80 (80 and 56 for
  music would have broken the budget).
  **Whole budget 8 MB** (7 at first; the full set came
  to about 7.3).
- A loop file holds 0.25 s from the end of the loop, the loop, and 0.25 s from its start,
  so that codec edges are never heard. Playback loops between `loopStart` and `loopEnd`.
- `src/audio/music.json`:
  `{ "<id>": { "bpm": n, "loopStart": s, "loopEnd": s, "stretch": bool } }`; stingers
  have `{ "duration": s }`. Written by the renderer, never by hand.
- `src/audio/sfx.json`: `{ "<id>": [{ "start": s, "duration": s, "gain": n }, ...] }`, one
  entry per variant. Written by the effects script.
- Decoded audio is big (a minute of stereo is 23 MB), so at most the current piece, the one
  fading out and the next one asked for stay in memory.
- A missing file, or a browser that cannot decode it, means silence, never an error.
