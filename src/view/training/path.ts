/**
 * Where a training course lies in the world. The rules only know metres forward
 * and sideways; a path bends that flat strip into a trail, a winding river, a
 * tree trunk going straight up or a glide down. Bends are for show: x is always
 * across and h always away from the surface.
 */
import { Euler, Quaternion, Vector3 } from "three";

export interface TrainingPath {
  /** World position at x across, d forward and h off the surface. */
  place(out: Vector3, x: number, d: number, h: number): Vector3;
  /** Turn at d: +x across to the right, +y off the surface, -z forward. */
  turn(out: Quaternion, d: number): Quaternion;
}

/** Metres built before the start and after the finish line. */
const BEFORE = 60;
const AFTER = 90;
const STEP = 0.5;

/** `aim` gives the heading (left is positive) and climb angle at d. */
export function createPath(
  length: number,
  aim: (d: number) => { yaw: number; pitch: number },
): TrainingPath {
  const n = Math.round((BEFORE + length + AFTER) / STEP) + 1;
  const spots: Vector3[] = [];
  const turns: Quaternion[] = [];
  const e = new Euler(0, 0, 0, "YXZ");
  const at = new Vector3();
  const ahead = new Vector3();
  for (let i = 0; i < n; i++) {
    const { yaw, pitch } = aim(i * STEP - BEFORE);
    const q = new Quaternion().setFromEuler(e.set(pitch, yaw, 0));
    spots.push(at.clone());
    turns.push(q);
    at.addScaledVector(ahead.set(0, 0, -1).applyQuaternion(q), STEP);
  }
  const zero = (spots[BEFORE / STEP] as Vector3).clone();
  for (const s of spots) s.sub(zero);

  const q = new Quaternion();
  const offset = new Vector3();
  const find = (d: number) => {
    const f = Math.min(n - 1.001, Math.max(0, (d + BEFORE) / STEP));
    const i = Math.floor(f);
    return { i, t: f - i };
  };
  const turn = (out: Quaternion, d: number) => {
    const { i, t } = find(d);
    return out
      .copy(turns[i] as Quaternion)
      .slerp(turns[i + 1] as Quaternion, t);
  };
  return {
    turn,
    place(out, x, d, h) {
      const { i, t } = find(d);
      out.lerpVectors(spots[i] as Vector3, spots[i + 1] as Vector3, t);
      return out.add(offset.set(x, h, 0).applyQuaternion(turn(q, d)));
    },
  };
}
