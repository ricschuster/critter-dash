/**
 * The pure side of a family race on screen (docs/design/07_beta.md, "Family
 * Race"): the players' colours, their order in the race (note 10, S4) and
 * keeping their name tags apart.
 */
import { positionAt, racerFor } from "../core/simulation";
import type { RaceResult } from "../core/types";

/**
 * One colour for each of up to six players, chosen to stay apart for
 * colour-blind eyes too, in hue and in how light they are: any two differ by 30
 * or more in Lab, however one sees.
 */
export const FAMILY_COLOURS: readonly string[] = [
  "#e45512", // orange
  "#44b1f8", // sky blue
  "#1f7d59", // green
  "#feed3a", // yellow
  "#2b2c88", // dark blue
  "#f0aecb", // pink
];

/** Of these lanes the one that ends up best. */
export function bestLane(result: RaceResult, lanes: readonly number[]): number {
  const placeOf = (lane: number) => racerFor(result, lane).place;
  return lanes.reduce((a, b) => (placeOf(b) < placeOf(a) ? b : a));
}

/** These lanes in race order, first one first; who is home goes by place. */
export function raceOrder(
  result: RaceResult,
  lanes: readonly number[],
  time: number,
): number[] {
  const at = new Map(
    lanes.map((lane) => {
      const { finishTime, place } = racerFor(result, lane);
      const dist = positionAt(result, lane, time);
      return [lane, time >= finishTime ? 1e9 - place : dist];
    }),
  );
  return [...lanes].sort((a, b) => (at.get(b) ?? 0) - (at.get(a) ?? 0));
}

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
