/** Joints, fits and paints that several species share. */
import type { Color } from "three";
import { mix, type Palette } from "./palette";
import type { CritterParts } from "./parts";
import { ball, blend, smooth, type V3 } from "./sculpt";

export type Builder = (p: Palette) => CritterParts;

/** Usual joints for the four-legged species. */
export const HEAD: V3 = [0, 0.5, -0.17];
export const TORSO: V3 = [0, 0.27, 0.1];
export const FRONT: V3 = [0.12, 0.18, -0.09];
export const HIND: V3 = [0.135, 0.18, 0.25];
export const TAIL: V3 = [0, 0.29, 0.33];
export const FIT = {
  back: { at: [0, 0.185, 0.04] as V3, tilt: 0, scale: 1 },
  hand: { at: [0, -0.14, -0.02] as V3, scale: 1 },
  foot: { at: [0, -0.14, -0.02] as V3, scale: 1 },
};

/** Torso and head paint: a lighter top light and a darker lower edge. */
export const furry =
  (p: Palette, y = 0.2) =>
  (q: { y: number }): Color =>
    mix(p.main, p.light, smooth(0, y, q.y) * 0.55);

/** The tail's first bone is a touch slimmer, so the second covers the joint. */
export const tucked =
  (r: (t: number) => [number, number]) =>
  (t: number): [number, number] => {
    const [a, b] = r(t);
    const k = 1 - 0.06 * smooth(0.2, 0.4, t);
    return [a * k, b * k];
  };

export const torsoShape = (w: number, h: number, l: number) =>
  blend(
    0.12,
    ball([0, 0, 0.03], [w, h, l]),
    ball([0, 0.07, -0.15], [w * 0.72, h * 0.8, 0.14]),
    ball([0, -0.01, 0.13], [w * 1.04, h * 0.98, l * 0.62]),
  );
