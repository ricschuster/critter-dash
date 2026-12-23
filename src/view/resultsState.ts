/**
 * Pure helpers for the results screen (docs/design/04_race_slice.md,
 * "Results and the why"). No DOM access.
 */
import type { Why } from "../core/why";

/** The largest absolute row delta, gadget or cheer saving; bars scale against it. */
export function barScale(why: Why): number {
  const values = why.rows.map((r) => Math.abs(r.delta));
  if (why.gadget) values.push(Math.abs(why.gadget.saved));
  if (why.cheer) values.push(why.cheer.saved);
  return Math.max(0, ...values);
}

/** Bar length as a share (0 to 1) of the half-width; 0 when there is nothing to show. */
export function barFraction(value: number, scale: number): number {
  if (scale <= 0) return 0;
  return Math.min(1, Math.abs(value) / scale);
}

/** Podium columns left to right: 2nd, 1st, 3rd. */
export function podiumOrder<T extends { place: number }>(racers: T[]): T[] {
  const byPlace = (p: number) => racers.find((r) => r.place === p);
  return [byPlace(2), byPlace(1), byPlace(3)].filter((r): r is T => !!r);
}

/** "+1.23 s" for time lost, "-0.80 s" for time gained (true minus sign avoided: plain hyphen). */
export function secondsLabel(delta: number): string {
  const rounded = Math.round(delta * 100) / 100;
  const sign = rounded > 0 ? "+" : rounded < 0 ? "-" : "";
  return `${sign}${Math.abs(rounded).toFixed(2)} s`;
}
