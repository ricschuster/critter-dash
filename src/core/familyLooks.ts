/**
 * Clear looks in a family race (docs/design/10_release_quality.md, T1): there
 * are three critters to start with, so look-alikes are common. For the race
 * only, one of them wears its player's colour. Whoever picked a colour keeps it.
 */
import { colourHex, mix, NATURAL } from "./cosmetics";

/** Two furs nearer than this look alike to somebody (distance in Lab). */
export const ALIKE = 20;

/** What red, green and blue become for the common kinds of colour blindness. */
const SEEN = [
  // As most people see.
  [1, 0, 0, 0, 1, 0, 0, 0, 1],
  // Without green, and without red (Machado and others, 2009).
  [
    0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182,
    0.04294, 0.968881,
  ],
  [
    0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882,
    -0.048116, 1.051998,
  ],
] as const;

type Three = [number, number, number];

function lab(hex: string, seen: readonly number[]): Three {
  const light = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as Three;
  const row = (m: readonly number[], i: number) =>
    light.reduce((sum, c, j) => sum + c * (m[3 * i + j] as number), 0);
  const [r, g, b] = [0, 1, 2].map((i) =>
    Math.min(1, Math.max(0, row(seen, i))),
  ) as Three;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/** How far apart two colours are for whoever sees the least difference. */
export function colourGap(a: string, b: string): number {
  return Math.min(
    ...SEEN.map((seen) => {
      const [p, q] = [lab(a, seen), lab(b, seen)];
      return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    }),
  );
}

export interface FamilyLook {
  speciesId: string;
  /** Id of the colour its player gave it. */
  colourId: string;
  /** The player's own colour, "#rrggbb". */
  player: string;
}

/** Of these the first that is like none of `others`, or else the least so. */
function clearest(choices: readonly string[], others: readonly string[]) {
  const gap = (hex: string) =>
    Math.min(...others.map((o) => colourGap(hex, o)));
  return (
    choices.find((hex) => gap(hex) >= ALIKE) ??
    choices.reduce((a, b) => (gap(b) > gap(a) ? b : a))
  );
}

/** The fur of each in the race, "#rrggbb", in the order given. */
export function familyFur(looks: readonly FamilyLook[]): string[] {
  const fur = looks.map((l) => colourHex(l.speciesId, l.colourId));
  const placed = new Map<string, string[]>();
  const picked = (l: FamilyLook) => l.colourId !== NATURAL;
  // Chosen colours first, so that a natural one makes room for them.
  const order = [...looks.keys()].sort(
    (a, b) =>
      Number(picked(looks[b] as FamilyLook)) -
        Number(picked(looks[a] as FamilyLook)) || a - b,
  );
  for (const i of order) {
    const look = looks[i] as FamilyLook;
    const own = fur[i] as string;
    const others = placed.get(look.speciesId) ?? [];
    if (others.length > 0) {
      const lighter = mix(own, "#ffffff", 0.55);
      const darker = mix(own, "#1c1a30", 0.6);
      fur[i] = clearest(
        picked(look)
          ? // Still the colour that was picked, but clearly another shade.
            [own, lighter, darker]
          : [
              own,
              ...[0.75, 0.9].map((share) => mix(own, look.player, share)),
              lighter,
              darker,
            ],
        others,
      );
    }
    placed.set(look.speciesId, [...others, fur[i] as string]);
  }
  return fur;
}
