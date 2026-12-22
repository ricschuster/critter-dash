"""The Critter Dash theme, in scale degrees, so that it can be quoted in any key.

Motif: 3 2 3 6 5, "Crit-ter DASH! go-go". A turn, a leap up of a fourth, one step back.
"""

MOTIF = "3:.5 2:.5 3:1 6:1.5 5:.5"

# Question (4 bars, stops on 5 over the dominant) and answer (4 bars, comes home).
A = """( 3:.5 2 ) 3:1 ( 6:1.5 5:.5 ) | 5:1 3:1 r:2 | ( 4:.5 3 ) 4:1 ( 8:1.5 7:.5 ) | 6:1 5:1 r:2 |
       ( 3:.5 2 ) 3:1 ( 6:1.5 5:.5 ) | 5:1 8:1 r:2 | 8:1 6 8 4 | ( 3:1 2 ) 1:2 |"""

# The same with small feet: more running notes, same bones.
A_RUN = """3:.5 2 3 5 ( 6:1.5 5:.5 ) | ( 5:.5 6 ) 3:1 r:2 | 4:.5 3 4 6 ( 8:1.5 7:.5 ) | ( 6:.5 7 ) 5:1 r:2 |
           3:.5 2 3 5 6 8 6 5 | 5:1 ( 8:1.5 9:.5 ) 8:1 | ( 8:.5 7 ) 6:1 ( 8:.5 7 ) -6:1 | 5:.5 3 2 7, 1:2 |"""

# Second voice under A.
A_UNDER = """( 1:.5 7, ) 1:1 3:1.5 3:.5 | 3:1 +1:1 r:2 | ( 2:.5 1 ) 2:1 ( 6:1.5 5:.5 ) | 4:1 2:1 r:2 |
             ( 1:.5 7, ) 1:1 3:1.5 3:.5 | 3:1 5:1 r:2 | 6:1 4 -6 2 | ( 1:1 7, ) 5,:2 |"""

# Middle part: longer steps, a shade of minor, the same phrase in sun and shadow (bars 5, 6).
B = """( 6:1 8:2 7:1 ) | ( +5:1 7:2 ) r:1 | ( 6:1 8:2 9:1 ) | ( 9:1 6:2 ) r:1 |
       ( 4:.5 5 6:1 ) 8 6 | ( 4:.5 5 -6:1 ) 8:2 | ( 7:1.5 6:.5 5:1 ) 3 | ( 4:1 6 5:2 ) |"""

# Slow line under B, falling by semitones.
B_UNDER = """6,:4 | +5,:4 | 5,:4 | +4,:4 | 4,:2 6, | 4,:2 -6, | 5,:2 +1 | 2:2 7, |"""

# Chords with the numbers the text needs, per key.
_DEGREES = {
    "A": "{1} | {6}7 | {2}m7 | {5}7 | {1} | {1}7 | {4} {4}m | {1}/{5} {5}7 {1} {1} |",
    "B": "{6}m | {3}7 | {6}m/{5} | {2}7 | {4} | {4}m6 | {3}m7 {6}7 | {2}m7 {5}7 |",
}
_SCALES = {
    "C": "C D E F G A B", "G": "G A B C D E F#", "D": "D E F# G A B C#", "A": "A B C# D E F# G#",
    "F": "F G A Bb C D E", "Bb": "Bb C D Eb F G A", "Eb": "Eb F G Ab Bb C D", "E": "E F# G# A B C# D#",
}


def roman(text, key):
    """Fills {1} to {7} with the notes of a major key: roman("{2}m7 | {5}7", "G")."""
    return text.format(None, *_SCALES[key].split())


def chords(part, key):
    """The theme's own harmony for part "A" or "B" in a major key."""
    return roman(_DEGREES[part], key)
