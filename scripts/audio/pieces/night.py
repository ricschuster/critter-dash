"""race-night: on tiptoe under the stars. Swinging G minor for vibraphone, walking bass and
a low clarinet; the middle opens into E flat and B flat."""

from band.score import Piece


def race_night():
    p = Piece("race-night", bpm=128, bars=26, key="Gm", swing=0.7, seed=15, tilt=1.5)
    p.chords("Ebmaj7 | D7", 1)
    p.chords("Gm7 | C9 | Gm7 | D7 | Ebmaj7 | Am7b5 D7 | Gm6 | D7", 3)
    p.chords("Ebmaj7 F7 | Dm7 Gm7 | Cm7 F7 | Bbmaj7 | Ebmaj7 | Edim7 | Bb/F | D7/F#", 11)
    p.chords("Gm7 | C9 | Gm7 | D7 | Ebmaj7 | Am7b5 D7 | Gm7 C9 | Am7b5 D7", 19)

    vib = p.track("vibraphone", level=-5, pan=-0.15, eq=[("high", 1800, 2, 0.7)])
    low = p.track("clarinet", level=-8)
    bass = p.track("bass", level=-7, drive=0.65)
    kalimba = p.track("kalimba", level=-15, pan=0.4)
    pizz = p.track("pizz", level=-14)
    violas = p.track("violas", level=-20)
    clap = p.track("clap", level=-23)
    sky = p.track("sky strings", "violins", level=-13)
    glock = p.track("glockenspiel", level=-23)
    shaker = p.track("shaker", "shaker_low", level=-20)
    congas = p.track("congas", level=-19)
    drum = p.track("frame drum", "frame_drum", level=-15)
    rim = p.track("rim", "snare", level=-22)
    hat = p.track("hat", level=-24)

    def groove(bar, bars, vel=0.58):
        shaker.beat("o.xoo.xo", bar, bars, sound="down", vel=vel)
        drum.beat("x...x..o|x..ox...", bar, bars, sound="low", vel=vel)
        congas.beat("...o..xx|...o.x.o", bar, bars, sound="high", vel=vel - 0.04)
        congas.beat("..x.....", bar, bars, sound="mute", vel=vel - 0.04)
        rim.beat("..x...x.", bar, bars, sound="rim", vel=vel - 0.06)
        hat.beat("..x...x.", bar, bars, sound="closed", vel=vel - 0.08)

    def fill(bar, vel=0.58):
        shaker.beat("o.xoo.x.", bar, 1, sound="down", vel=vel)
        drum.beat("x...x...", bar, 1, sound="low", vel=vel)
        congas.beat("..xo.xxX", bar, 1, sound="high", vel=vel, cresc=0.1)
        congas.beat("....x...", bar, 1, sound="low", vel=vel)

    # Hook: the motif in the shadows, a stop, and the low clarinet peeps round the corner.
    vib.line("3:.5 2 3:1 6:1.5> 5:.5 | 5:.5. r r:3 |", 1, vel=0.7)
    low.line("r:4 | r:1 ( 5,,:.5 +7,, 1, 2, ) 4,:.5. r |", 1, vel=0.66)
    bass.bass("1.5.8.5.|1.......", 1, 2, low="G1", vel=0.72)
    pizz.comp("..x...x.|x.......", 1, 2, low="F3", high="E4", count=3, vel=0.55)
    kalimba.line("r:4 | r:3 5:.5 8 |", 1, vel=0.55)
    groove(1, 1)
    fill(2)

    # A: a cheeky climb from the off-beat; the clarinet answers from below.
    vib.line("""r:.5 5, 1 2 3:1 1:1. | ( +6:1.5 5:.5 ) 3:1. r | r:.5 5, 1 2 3:1 5:1. | ( 4:1.5 2:.5 ) +7,:1. r |
                r:.5 3 5 6 8:1 5:1. | 6:.5 5 4:1. +7:.5 5 4:1. | 3:1.5 1:.5 +6,:1 1:1. | r:4 |""", 3, vel=0.7)
    low.line("""1,:1. r r:2 | r:2.5 5,,:.5. 1,. 3,. | 1,:1. r r:2 | r:2.5 5,,:.5. +7,,. 2,. |
                1,:1. r r:2 | r:4 | r:4 | ( 5,:.5 4, 2, 1, ) +7,,:1 5,,:1. |""", 3, vel=0.62)
    bass.bass("1.3.5.a.|1.3.5.a.|1.5.3.a.|1.3.5.a.", 3, 4, low="F1", vel=0.72)
    bass.bass("1.3.5.a.|1.3.1.3.|1.5.6.5.|1.1.3.5.", 7, 4, low="F1", vel=0.72)
    pizz.comp("...x..x.|..x..x..", 3, 7, low="F3", high="E4", count=3, vel=0.54)
    kalimba.line("r:4 | r:4 | r:4 | r:3 5:.5 9 | r:4 | r:4 | r:2.5 5:.5 8 10 | r:4 |", 3, vel=0.54)
    groove(3, 7)
    fill(10)

    # B: the clouds part. The clarinet sings, stars twinkle, the bass climbs home by semitones.
    low.line("""( 4:1 8 7:1.5 6:.5 ) | ( 5:2 3:1 ) r | ( 2:1 6:1.5 5:.5 4:1 ) | 3:3 r:1 |
                ( 4:1 5 6 8 ) | ( -10:1.5 8:.5 6:2 ) | ( 5:1 8 10:1.5 9:.5 ) | ( 7:2 +5:1 ) r |""", 11, vel=0.7, octave=-1, key="Bb")
    sky.line("( 4:1 5 6 8 ) | ( -10:1.5 8:.5 6:2 ) | ( 5:1 8 10:1.5 9:.5 ) | ( 7:2 +5:1 ) r |", 15, vel=0.62, key="Bb")
    vib.comp("x..x....|..x..x..", 11, 8, low="A3", high="A4", count=3, vel=0.5, length=0.9)
    kalimba.arp("..3.5.4.|.5.4.3..", 11, 8, low="F4", high="Bb5", vel=0.54)
    glock.line("r:4 | r:2.5 5':.5 3' 8' | r:4 | r:1 5':.5 6' 8':1 r | r:4 | r:4 | r:4 | r:4 |", 11, vel=0.46, key="Bb")
    violas.comp("o=======", 11, 8, low="F3", high="F4", count=2, vel=0.55)
    bass.bass("1.5.1.a.|1.5.1.5.", 11, 4, low="F1", vel=0.72)
    bass.bass("1.5.3.a.|1.3.5.a.|1.5.3.a.|1.1.5.a.", 15, 4, low="F1", vel=0.72)
    pizz.comp("..x...x.", 15, 4, low="F3", high="E4", count=3, vel=0.54)
    groove(11, 7, 0.55)
    fill(18, 0.62)

    # A again, the two of them together; the last bars slip back into the hook.
    vib.line("""r:.5 5, 1 2 3:1 1:1. | ( +6:1.5 5:.5 ) 3:.5 5 3:1. | r:.5 5, 1 2 3:.5 4 5:1. | ( 7:.5 5 4 2 ) +7,:1. r |
                r:.5 3 5 6 8:1 10:1. | 8:.5 6 4:1. +7:.5 5 4:1. | 3:.5 4 5:1. +6:.5 5 3:1. | 1:1. r r:2 |""", 19, vel=0.72)
    low.line("""( 1,:2 3, ) | ( 3,:2 1,:1 ) r | ( 1,:2 5,, ) | ( 2,:2 4,:1 ) r | ( 3,:2 1, ) | ( 1,:2 2, ) | ( 3,:2 5, ) | r:1 ( 1,:.5 2, 3, 4, ) +7,:.5. r |""",
             19, vel=0.6)
    kalimba.arp(".3.5.4..|..4.5.3.", 19, 7, low="F4", high="Bb5", vel=0.52)
    bass.bass("1.3.5.a.|1.3.5.a.|1.5.8.a.|1.3.5.a.", 19, 4, low="F1", vel=0.74)
    bass.bass("1.3.5.a.|1.3.1.a.|1.5.1.a.|1.3.1.a.", 23, 4, low="F1", vel=0.74)
    pizz.comp("...x..x.|..x..x..", 19, 7, low="F3", high="E4", count=3, vel=0.56)
    pizz.comp("x...x...", 26, 1, low="F3", high="E4", count=3, vel=0.56)
    clap.beat("..x...x.", 19, 7, sound="solo", vel=0.5)
    groove(19, 7, 0.62)
    fill(26, 0.62)

    # The last stretch: brush-like snare, kick, tambourine, string stabs, and a flute in the sky.
    snare = p.track("snare", level=-15, stretch=True)
    kick = p.track("kick", level=-13, stretch=True)
    tamb = p.track("tambourine", level=-20, stretch=True)
    high = p.track("flute", level=-11, stretch=True)
    stabs = p.track("violins", level=-15, stretch=True)
    for bar, bars in ((1, 2), (3, 8), (11, 8), (19, 8)):
        snare.beat("o.xoo.xo|ooxoo.xx", bar, bars - 1, vel=0.52)
        snare.beat("o.xoxX.." if bar == 19 else "o.xo.xxX", bar + bars - 1, 1, vel=0.54, cresc=0.12)
        kick.beat("x.x.x.x.", bar, bars, vel=0.6)
        tamb.beat("..x...x.|..x...xo", bar, bars, vel=0.52)
    stabs.comp("...x..x.|.x.x..x.", 1, 26, low="Bb4", high="G5", count=2, vel=0.5)
    high.line("10:2 8 | +7:1. r r:2 |", 1, vel=0.55)
    high.line("8:2 10:1 r | 10:2 8:1 r | 10:2 12:1 r | 11:2 9:1 r | 10:2 8:1 r | 9:2 +7:1 9 | 10:2 8:1 r | 9:1 8 +7 r |", 3, vel=0.52)
    high.line("10:2 9 | 9:2 8 | 8:2 7 | 7:3 r:1 | 8:2 10 | +6':2 8 | 5':2 10 | 9:2 +7:1 r |", 11, vel=0.52)
    high.line("8:2 10:1 r | 10:2 8:1 r | 10:2 12:1 r | 11:2 9:1 r | 10:2 12:1 r | 11:2 9:1 +7 | 8:2 10 | 8:1 9 +7 r |", 19, vel=0.55)
    return p


PIECES = {"race-night": race_night}
