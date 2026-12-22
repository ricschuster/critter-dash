/**
 * The pure side of a family race on screen (docs/design/07_beta.md, "Family
 * Race"): the players' colours and keeping their name tags apart.
 */

/**
 * One colour for each of up to six players, from the Okabe and Ito set, which
 * stays apart for colour-blind eyes too.
 */
export const FAMILY_COLOURS: readonly string[] = [
  "#e69f00", // orange
  "#56b4e9", // sky blue
  "#009e73", // green
  "#f0e442", // yellow
  "#0072b2", // blue
  "#cc79a7", // pink
];

/** A rectangle by its middle, y up. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * How far up each box has to move so that none covers another. Earlier boxes
 * come first and keep their place; later ones are pushed up over them.
 */
export function stackUp(boxes: readonly Box[]): number[] {
  const placed: Box[] = [];
  return boxes.map((box) => {
    let y = box.y;
    for (let moved = true; moved; ) {
      moved = false;
      for (const o of placed) {
        const gap = (box.h + o.h) / 2;
        if (
          Math.abs(box.x - o.x) < (box.w + o.w) / 2 &&
          Math.abs(y - o.y) < gap - 1e-9
        ) {
          y = o.y + gap;
          moved = true;
        }
      }
    }
    placed.push({ ...box, y });
    return y - box.y;
  });
}
