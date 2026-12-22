"""home: the theme on a quiet morning. A clarinet, B flute, A both, then a small farewell."""

from band.score import Piece

from . import _theme as T


def home():
    p = Piece("home", bpm=98, bars=28, key="F", swing=0.35, seed=4)
    p.chords(T.chords("A", "F"), 1).chords(T.chords("B", "F"), 9).chords(T.chords("A", "F"), 17)
    p.chords("Bb | Bbm6 | F/C D7 | Gm7 C7", 25)

    clarinet = p.track("clarinet", level=-5)
    flute = p.track("flute", level=-5)
    uke = p.track("ukulele", level=-11)
    bass = p.track("bass", level=-9, drive=0.5)
    marimba = p.track("marimba", level=-13)
    pizz = p.track("pizz", level=-17)
    violas = p.track("violas", level=-19)
    glock = p.track("glockenspiel", level=-21)
    shaker = p.track("shaker", level=-26)
    drum = p.track("frame drum", "frame_drum", level=-20)
    block = p.track("woodblock", level=-26)

    # A: clarinet alone with ukulele and bass; the marimba answers in the gaps.
    clarinet.line(T.A, 1, vel=0.62)
    uke.pick("3.21.4(21).|3.2142.1", 1, 7, vel=0.55)
    uke.pick("3.42(31)...", 8, 1, vel=0.52)
    bass.bass("1...5...|1...5.a.|1...5.a.|1...5.a.", 1, 4, low="A1", vel=0.6)
    bass.bass("1...5...|1...3.a.|1...1.5.|1.1.1...", 5, 4, low="A1", vel=0.6)
    marimba.line("r:4 | r:2.5 3:.5 5 6 | r:4 | r:2.5 7:.5 6 5 | r:4 | r:2.5 5:.5 -7 8 | r:4 | r:3 5:.5 5, |", 1, vel=0.5)
    shaker.beat("..o...o.", 5, 4, sound="down", vel=0.5)

    # B: the flute sings, the clarinet falls by semitones below it, soft strums.
    flute.line(T.B, 9, vel=0.62)
    clarinet.line(T.B_UNDER, 9, vel=0.46, arc=0.05)
    uke.strum("D..uD.du|D..u.udu", 9, 6, vel=0.5, spread=0.016)
    uke.pick("3.21(43)21.", 15, 2, vel=0.55)
    bass.bass("1..5=.1.|1..5=.a.", 9, 6, low="A1", vel=0.62)
    bass.bass("1.5.1.a.", 15, 2, low="A1", vel=0.62)
    violas.comp("o=======", 9, 8, low="A3", high="G4", count=2, vel=0.55)
    marimba.arp(".3.2.4.3|.2.3.4.2", 13, 4, low="C4", high="F5", vel=0.42)
    glock.line("r:4 | r:2 +5':.5 7' r:1 | r:4 | r:2 6':.5 9' r:1 | r:4 | r:4 | r:4 | r:3 5':.5 7' |", 9, vel=0.42)
    shaker.beat("o.o,o.o,", 9, 8, sound="down", vel=0.5)
    drum.beat("o.....,.|o...,...", 9, 8, sound="low", vel=0.55)

    # A again: flute on top with the clarinet a third below, plucked strings walk along.
    flute.line(T.A_RUN, 17, vel=0.66)
    clarinet.line(T.A_UNDER, 17, vel=0.5)
    uke.strum("D.duxudu|D.du.udu", 17, 7, vel=0.52, spread=0.014)
    uke.strum("D.D.D...", 24, 1, vel=0.5, spread=0.03)
    bass.bass("1.5.8.5.|1.3.5.a.|1.5.8.5.|1.5.3.a.", 17, 4, low="A1", vel=0.66)
    bass.bass("1.5.8.5.|1.3.5.a.|1.5.1.5.|1.1.1...", 21, 4, low="A1", vel=0.66)
    pizz.arp(".2.3.4.3|.3.2.3.1", 17, 7, low="A3", high="F5", vel=0.5)
    marimba.line("r:4 | r:2 +1:.5 3 5 6 | r:4 | r:2 9:.5 7 6 5 | r:4 | r:2.5 5:.5 -7 9 | r:4 | r:2 1:.5 3 5 8 |", 17, vel=0.52)
    glock.line("r:4 | r:4 | r:4 | r:3 7:.5 9 | 3':.5 2' 3':1 6':1.5 5':.5 | r:4 | r:4 | r:2 8:.5 5' r:1 |", 17, vel=0.42)
    shaker.beat("x,o,x,o,", 17, 7, sound="down", vel=0.46)
    drum.beat("x...o.o.|x...o...", 17, 7, sound="low", vel=0.55)
    block.beat("..o...o.", 21, 3, sound="high", vel=0.4)

    # Farewell: the motif goes round the band and everybody thins out.
    clarinet.line("( 6:.5 5 ) 6:1 ( 9:1.5 8:.5 ) | r:4 | ( 5:1 3 ) r:2 | ( 2:1 4 3 2 ) |", 25, vel=0.54, cresc=-0.06)
    flute.line("r:4 | ( -6:.5 5 ) -6:1 ( 9:1.5 8:.5 ) | r:4 | r:4 |", 25, vel=0.52)
    marimba.line("r:2.5 4:.5 6 8 | r:2.5 4:.5 -6 8 | r:2 +1:.5 3 5 6 | r:3 5:.5 5, |", 25, vel=0.48)
    violas.comp("o=======", 25, 3, low="A3", high="G4", count=2, vel=0.5)
    uke.pick("3.21.4(21).|3.2142.1", 25, 3, vel=0.52)
    uke.strum("D...d...", 28, 1, vel=0.42, spread=0.03)
    bass.bass("1...5...|1...5.a.|1...1.a.|1...1...", 25, 4, low="A1", vel=0.58)
    shaker.beat("o.o,o.o,", 25, 2, sound="down", vel=0.44)
    glock.line("r:4 | r:3 4':.5 -6' | r:4 | r:4 |", 25, vel=0.38)
    return p


PIECES = {"home": home}
