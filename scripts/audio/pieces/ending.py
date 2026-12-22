"""ending: the last cup is won. The theme starts as it did at home, small, and one by one
everybody joins; lifts from G to A for the whole band, then bows and starts over."""

from band.score import Piece

from . import _theme as T


def ending():
    p = Piece("ending", bpm=112, bars=28, key="G", seed=23, room=1.1, tilt=1.0)
    p.chords(T.chords("A", "G"), 1)
    p.chords(T.roman("{6}m | {3}7 | {6}m/{5} | {2}7 | {4} | {4}m6 | Bm7 E7 | E7sus4 E7", "G"), 9)
    p.chords(T.chords("A", "A"), 17)
    p.chords("D | Dm6 | A/E | Am7 D7", 25)

    clarinet = p.track("clarinet", level=-6)
    fiddle = p.track("fiddle", level=-6)
    flute = p.track("flute", level=-6)
    trumpet = p.track("trumpet", level=-5, eq=[("high", 2300, -5, 0.7)])
    horn = p.track("horn", level=-13)
    uke = p.track("ukulele", level=-11)
    bass = p.track("bass", level=-8, drive=0.55)
    marimba = p.track("marimba", level=-16)
    pizz = p.track("pizz", level=-17)
    violins = p.track("violins", level=-14)
    violas = p.track("violas", level=-17)
    cellos = p.track("cellos", level=-15)
    glock = p.track("glockenspiel", level=-19)
    cajon = p.track("cajon", level=-14)
    snare = p.track("snare", level=-19)
    shaker = p.track("shaker", level=-25)
    clap = p.track("clap", level=-19)
    tamb = p.track("tambourine", level=-23)
    cymbal = p.track("cymbal", level=-22)

    # A: one clarinet and a ukulele, as on the first morning. Then a friend, then the bass.
    alone = p.track("solo clarinet", "clarinet", level=-8)
    alone.line(T.A, 1, vel=0.6, cresc=0.06)
    fiddle.line("r:4 | r:4 | r:4 | r:2 ( 5,:.5 6, 7, 2 ) | ( 1:2 3 ) | ( 3:1 5 ) r:2 | ( 4:2 -6 ) | ( 5:1 4 3:2 ) |", 1, vel=0.52)
    p.track("solo ukulele", "ukulele", level=-14).pick("3.21.4(21).|3.2142.1", 1, 4, vel=0.55)
    uke.strum("D..uD.du|D..u.udu", 5, 3, vel=0.54, spread=0.015)
    uke.strum("D.D.D.uu", 8, 1, vel=0.56, spread=0.02)
    bass.bass("1...5...|1...5.a.|1...1.5.|1.1.1.w.", 5, 4, low="G1", vel=0.62)
    marimba.line("r:4 | r:2 3:.5 5 6:1 | r:4 | r:4 | r:4 | r:2 5:.5 -7 9:1 | r:4 | r:4 |", 1, vel=0.5)
    shaker.beat("o,x,o,x,o,x,o,x,", 5, 4, sound="down", vel=0.46)

    # B: the way they came. Flute sings, strings lift, drums gather for the change of key.
    flute.line("""( 6:1 8:2 7:1 ) | ( +5:1 7:2 ) r:1 | ( 6:1 8:2 9:1 ) | ( 9:1 6:2 ) r:1 |
                  ( 4:.5 5 6:1 ) 8 6 | ( 4:.5 5 -6:1 ) 8:2 | ( 7:1.5 6:.5 5:1 ) 3 | ( E5:1 F#5 G#5:1.5 ) r:.5 |""", 9, vel=0.68, cresc=0.06)
    clarinet.line("6,:4 | +5,:4 | 5,:4 | +4,:4 | 4,:2 6, | 4,:2 -6, | r:4 | r:4 |", 9, vel=0.5)
    fiddle.line("""r:4 | r:3 7,:.5. 2. | r:4 | r:3 +4:.5. 2. | ( 6,:2 1 ) | ( -6,:2 1 ) | ( 2:2 7, ) | ( A4:2 B4:1.5 ) r:.5 |""", 9, vel=0.6, cresc=0.06)
    uke.strum("D.duxudu|D.duxuDu", 9, 7, vel=0.58)
    uke.strum("D.D.DuDu", 16, 1, vel=0.62)
    bass.bass("1...5.5.|1...5.a.", 9, 4, low="G1", vel=0.66)
    bass.bass("1.5.8.5.|1.5.1.5.|1.1.1.a.|1.1.1.1.", 13, 4, low="G1", vel=0.68)
    violas.comp("o=======", 9, 8, low="B3", high="A4", count=2, vel=0.56)
    cellos.comp("o=======", 13, 4, low="G2", high="E3", count=2, vel=0.56)
    pizz.arp("1.2.3.2.|1.3.2.3.", 9, 8, low="G3", high="E5", vel=0.52)
    cajon.beat("x...x.o.|x..ox...", 9, 7, sound="low", vel=0.56)
    cajon.beat("..x...x.", 9, 7, sound="high", vel=0.5)
    shaker.beat("x,o,x,o,x,o,x,o,", 9, 8, sound="down", vel=0.48)
    snare.beat("....,...,...,.o.|....,...,.,.ooox", 13, 2, vel=0.5)
    snare.beat("o.o.o.o.o.o.oooo|ooooooooxxxxxxxX", 15, 2, vel=0.46, cresc=0.14)
    cajon.beat("x.x.x.xxx.xxxxxX", 16, 1, sound="low", vel=0.58, cresc=0.1)
    glock.line("r:4 | r:4 | r:4 | r:4 | 4:.5 5 6:1 8 6 | 4:.5 5 -6:1 8:2 | r:4 | r:4 |", 9, vel=0.42, octave=1)
    cymbal.hit("swell", 16, 1, 0.5)

    # The whole band, a tone higher: trumpet on the tune, flute above, fiddle and horn beside it.
    trumpet.line(T.A, 17, vel=0.72, key="A")
    flute.line("""5:.5 4 5:1 8:1.5 8:.5 | ( 10:1 +8 ) ( 5:.5 6 +8 10 ) | 6:.5 5 6:1 9:1.5 9:.5 | ( 9:1 7 ) ( 4:.5 5 6 7 ) |
                  5:.5 4 5:1 8:1.5 8:.5 | ( 8:1 10 ) ( 10:.5 9 10 12 ) | ( 11:1 8 ) ( 11 -6 ) | ( 8:1 7 ) 10:2 |""", 17, vel=0.68, key="A")
    fiddle.line(T.A_UNDER, 17, vel=0.66, key="A")
    horn.line("( 1:2 3 ) | +1:2 r:2 | ( 2:2 4 ) | 5:2 r:2 | ( 1:2 3 ) | 5:2 r:2 | ( 6:2 -6 ) | ( 5:1 4 3:2 ) |", 17, vel=0.62, octave=-1, key="A")
    violins.comp("x.xx.xx.|x.xx.xxx", 17, 7, low="A4", high="G5", count=2, vel=0.52)
    violins.comp("x.x.x===", 24, 1, low="A4", high="G5", count=2, vel=0.56)
    cellos.comp("x===x===", 17, 8, low="A2", high="E4", count=2, vel=0.6)
    uke.strum("D.duDudu|D.duDuDu", 17, 7, vel=0.62)
    uke.strum("D.D.D.uu", 24, 1, vel=0.62)
    bass.bass("1.5.8.5.|1.3.5.a.|1.5.8.5.|1.5.3.a.", 17, 4, low="G1", vel=0.72)
    bass.bass("1.5.8.5.|1.3.5.a.|1.5.1.5.|1.1.1.w.", 21, 4, low="G1", vel=0.72)
    marimba.arp("1.32.3.2|.3.2.34.", 17, 7, low="A4", high="E6", vel=0.5)
    glock.line("3:.5 2 3:1 6:1.5 5:.5 | r:4 | r:4 | r:2 7:.5 9 7:1 | 3:.5 2 3:1 6:1.5 5:.5 | r:4 | r:2 -6:.5 8 4':1 | r:2 1:.25 3 5 8 3':1 |", 17, vel=0.46, octave=1, key="A")
    cajon.beat("x...x.o.|x..ox...", 17, 7, sound="low", vel=0.62)
    snare.beat("....X..,....X.,,|,...X..,..,.X..o", 17, 7, vel=0.5)
    snare.beat("x...x...x..xxxxX", 24, 1, vel=0.52, cresc=0.1)
    cajon.beat("x...x...x...x...", 24, 1, sound="low", vel=0.62)
    clap.beat("..x...x.", 17, 7, vel=0.55)
    tamb.beat("o.x.o.x.o.x.o.xo", 17, 8, vel=0.48)
    shaker.beat("x,o,x,o,x,o,x,o,", 17, 8, sound="down", vel=0.5)
    cymbal.hit("hit", 17, 1, 0.6).hit("hit", 21, 1, 0.45)

    # A bow: the motif in sun, in shadow, a last look round, and the ukulele picks up again.
    trumpet.line("( 6:.5 5 ) 6:1 ( 9:1.5 8:.5 ) | r:4 | r:4 | r:4 |", 25, vel=0.68, key="A")
    fiddle.line("( 4:2 6 ) | ( -6:.5 5 ) -6:1 ( 9:1.5 8:.5 ) | ( 3:2 1:1.5 ) r:.5 | r:4 |", 25, vel=0.64, cresc=-0.06, key="A")
    flute.line("( 8:2 11 ) | ( 11:2 9 ) | ( 10:1.5 9:.5 8:1.5 ) r:.5 | r:4 |", 25, vel=0.58, cresc=-0.06, key="A")
    clarinet.line("r:4 | r:4 | ( 5:2 3 ) | ( C5:1 E5 ) ( F#5:1 D5:.5 ) r |", 25, vel=0.56, key="A")
    horn.line("6:4 | 4:4 | 5:3 r:1 | r:4 |", 25, vel=0.56, octave=-1, key="A")
    cellos.comp("x=======|o=======|o=======|o===o==.", 25, 4, low="A2", high="E4", count=2, vel=0.56)
    violas.comp("x=======|o=======|o=======|o===o==.", 25, 4, low="B3", high="A4", count=2, vel=0.56)
    uke.strum("D.duD.du|D..uD.du|D...D...", 25, 3, vel=0.56, spread=0.016)
    uke.pick("3.21.4(21).", 28, 1, vel=0.54)
    bass.bass("1.5.8.5.|1...5.a.|1...1.a.|1...1...", 25, 4, low="G1", vel=0.64)
    cajon.beat("x...x.o.|x...x...|x.......", 25, 3, sound="low", vel=0.55)
    shaker.beat("x,o,x,o,x,o,x,o,|o.o.o.o.o.o.o.o.", 25, 2, sound="down", vel=0.46)
    snare.beat("....x.......x...", 25, 1, vel=0.45)
    clap.beat("..x...x.", 25, 1, vel=0.5)
    cymbal.hit("hit", 25, 1, 0.55)
    glock.line("r:4 | r:3 4:.5 -6 | r:2 5:.5 8 3':1 | r:4 |", 25, vel=0.42, octave=1, key="A")
    return p


PIECES = {"ending": ending}
