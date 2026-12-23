/**
 * The four kinds of box (docs/design/11_playtest_wishes.md, A) and how many of
 * each a player has. What is in them is in boxes.ts.
 */
export type BoxKind = "surprise" | "cute" | "legendary" | "festival";
export type SpecialKind = Exclude<BoxKind, "surprise">;

export const SPECIAL_KINDS: readonly SpecialKind[] = [
  "cute",
  "festival",
  "legendary",
];
export const BOX_KINDS: readonly BoxKind[] = ["surprise", ...SPECIAL_KINDS];

export const BOX_NAMES: Readonly<Record<BoxKind, string>> = {
  surprise: "Surprise Box",
  cute: "Cute Box",
  legendary: "Legendary Box",
  festival: "Festival Box",
};

/** Unopened special boxes; the surprise boxes are `Profile.boxes`. */
export type SpecialBoxes = Record<SpecialKind, number>;
/** The special ones among the boxes that something won. */
export type WonSpecial = Partial<SpecialBoxes>;

interface Holder {
  boxes: number;
  specialBoxes: SpecialBoxes;
}

export const noSpecialBoxes = (): SpecialBoxes => ({
  cute: 0,
  legendary: 0,
  festival: 0,
});

export const boxesOf = (p: Holder, kind: BoxKind): number =>
  kind === "surprise" ? p.boxes : p.specialBoxes[kind];

/** Unopened boxes of all kinds. */
export const boxCount = (p: Holder): number =>
  BOX_KINDS.reduce((sum, kind) => sum + boxesOf(p, kind), 0);

/** The kind to open first; null without any box. */
export const nextBox = (p: Holder): BoxKind | null =>
  BOX_KINDS.find((kind) => boxesOf(p, kind) > 0) ?? null;

/** With more boxes of a kind, or fewer. */
export function addBoxes<P extends Holder>(p: P, kind: BoxKind, n = 1): P {
  if (kind === "surprise") return { ...p, boxes: p.boxes + n };
  const specialBoxes = { ...p.specialBoxes };
  specialBoxes[kind] += n;
  return { ...p, specialBoxes };
}

/** With `total` boxes more, of which these are special. */
export function addWon<P extends Holder>(
  p: P,
  total: number,
  special: WonSpecial = {},
): P {
  let next = p;
  let plain = total;
  for (const kind of SPECIAL_KINDS) {
    const n = special[kind] ?? 0;
    if (n > 0) next = addBoxes(next, kind, n);
    plain -= n;
  }
  return plain > 0 ? addBoxes(next, "surprise", plain) : next;
}

/** The same boxes kind by kind, only those there are; surprise boxes first. */
export function wonKinds(
  total: number,
  special: WonSpecial = {},
): { kind: BoxKind; n: number }[] {
  const counts = SPECIAL_KINDS.map((kind) => ({ kind, n: special[kind] ?? 0 }));
  const plain = total - counts.reduce((sum, { n }) => sum + n, 0);
  return [{ kind: "surprise" as BoxKind, n: plain }, ...counts].filter(
    ({ n }) => n > 0,
  );
}

export function sumSpecial(a: WonSpecial, b: WonSpecial): WonSpecial {
  const sum: WonSpecial = {};
  for (const kind of SPECIAL_KINDS) {
    const n = (a[kind] ?? 0) + (b[kind] ?? 0);
    if (n > 0) sum[kind] = n;
  }
  return sum;
}
