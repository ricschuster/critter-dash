"""paddock: waiting for the race on tiptoe, in E flat. Bassoon and plucked strings, small
clarinet answers. Sparse and soft above 1 kHz, so that menu taps have room."""

from band.score import Piece


def paddock():
    p = Piece("paddock", bpm=108, bars=24, key="Eb", swing=0.4, seed=13, tilt=0.0)
    a = "Eb | C7/E | Fm7 | Bb7 | Eb/G | Ab Adim7 | Eb/Bb C7 | Fm7 Bb7"
    p.chords(a, 1).chords("Cm | G7/B | Cm7/Bb | F7/A | Abmaj7 | Eb/G | Fm7 | Bb7", 9).chords(a, 17)

    bassoon = p.track("bassoon", level=-5, eq=[("peak", 330, -2.5, 0.8)])
    clarinet = p.track("clarinet", level=-8, eq=[("peak", 350, -2, 0.8)])
    pizz = p.track("pizz", level=-9)
    low = p.track("pizz low", "pizz_low", level=-13)
    bass = p.track("bass", level=-9, drive=0.55)
    marimba = p.track("marimba", level=-14)
    violas = p.track("violas", level=-20)
    block = p.track("woodblock", level=-25)
    drum = p.track("frame drum", "frame_drum", level=-20)
    shaker = p.track("shaker", level=-26)

    # A: the bassoon tiptoes up, somebody small answers.
    bassoon.line("""1:.5. r 5,. r 1. 2. 3. r | 3:.5. r +1. r 3:1. r | 2:.5. r 6,. r 2. 3. 4. r | 4:.5. r 2. r 5,:1. r |
                    5:.5. r 3. r 5. 6. 8. r | ( 8:1 6 ) ( 6:1 -3 ) | ( 3:1.5 2:.5 ) +1:1. 6,. | 2:.5. 3. 4. 2. 5,:1. r |""", 1, vel=0.66, octave=-1)
    clarinet.line("r:4 | r:3 5:.5. 3. | r:4 | r:3 4:.5. 2. | r:4 | r:4 | r:4 | r:3 5:.5. 7. |", 1, vel=0.52)
    pizz.comp("..x...x.|..x.....", 1, 8, low="A#3", high="A#4", count=3, vel=0.55)
    bass.bass("1...5...", 1, 5, low="F1", vel=0.62)
    bass.bass("1...1...|1...1.a.|1...1.5.", 6, 3, low="F1", vel=0.62)
    block.beat("....x...|......xo", 1, 8, sound="low", vel=0.45)
    drum.beat("x.....o.|x.......", 1, 8, sound="low", vel=0.5)

    # B: the clarinet wonders, the bass walks down the stairs.
    clarinet.line("""( 3:1.5 4:.5 5:1 ) 3:1. | ( 3:1 2 7, ) r | ( 3:1.5 4:.5 5:1 ) 8:1. | ( 7:1 6 +4 ) r |
                     ( 6:1.5 5:.5 ) 3:1 1:1. | ( 5:1 3 1 ) r | ( 2:1 4 6:1.5 5:.5 ) | ( 4:1 2 ) r:2 |""", 9, vel=0.6)
    bassoon.line("""r:4 | r:3 7,:.5. +5,. | r:4 | r:3 6,:.5. +4,. | r:4 | r:3 5,:.5. 3,. | r:4 | r:2 2,:.5. 4,. 5,. 7,. |""", 9, vel=0.58)
    pizz.arp("1.3.2.3.|1.3.2...", 9, 8, low="G3", high="Bb4", vel=0.52)
    low.bass("..5...3.", 9, 7, low="C2", vel=0.5)
    bass.bass("1.......|1.....5.", 9, 4, low="F1", vel=0.62)
    bass.bass("1...5...|1...5...|1...5.a.|1...5.a.", 13, 4, low="F1", vel=0.62)
    violas.comp("o=======", 1, 8, low="A#3", high="A#4", count=2, vel=0.4)
    violas.comp("o=======", 17, 8, low="A#3", high="A#4", count=2, vel=0.4)
    violas.comp("o=======", 13, 4, low="D3", high="D4", count=2, vel=0.5)
    shaker.beat("..o...o.", 1, 8, sound="down", vel=0.44)
    shaker.beat("..o...o.", 9, 8, sound="down", vel=0.48)
    drum.beat("x.......|x.....o.", 9, 8, sound="low", vel=0.48)

    # A again: the theme peeps out of the marimba, then both winds creep up to the line.
    bassoon.line("""1:.5. r 5,. r 1. 2. 3. r | 3:.5. r +1. r 3:1. r | r:4 | r:3 5,:.5. 7,. |
                    5:.5. r 3. r 5. 6. 8. r | ( 8:1 6 ) ( 6:1 -3 ) | ( 3:1.5 2:.5 ) +1:1. 6,. | 2:.5. 4. 5. 7,. 5,:1. r |""", 17, vel=0.66, octave=-1)
    clarinet.line("""r:4 | r:3 5:.5. 3. | 3:.5 2 4:1 ( 6:1.5 5:.5 ) | 4:1 2 r:2 | r:4 | r:4 | ( 5:1.5 4:.5 ) 3:1. r | r:2 7,:.5. 2. 4:1. |""", 17, vel=0.54)
    marimba.line("""3:.5 2 3:1 6:1.5 5:.5 | r:4 | r:4 | r:2.5 2:.5 4 5 | r:4 | r:4 | r:4 | r:4 |""", 17, vel=0.58)
    pizz.comp("..x...x.|..x.....", 17, 8, low="A#3", high="A#4", count=3, vel=0.55)
    bass.bass("1...5...|1...5.a.", 17, 5, low="F1", vel=0.64)
    bass.bass("1...1...|1...1.a.|1...1.5.", 22, 3, low="F1", vel=0.64)
    block.beat("....x...|..x...xo", 17, 8, sound="low", vel=0.45)
    shaker.beat("..o...o.", 17, 7, sound="down", vel=0.48)
    drum.beat("x...o.o.|x.....o.", 17, 8, sound="low", vel=0.5)
    return p


PIECES = {"paddock": paddock}
