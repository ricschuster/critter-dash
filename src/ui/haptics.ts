/**
 * Short vibrations for the big moments. Nothing happens on a device that cannot,
 * or with the switch in the settings off; the choice stays on the device.
 */
const KEY = "critterDash.buzz";

/** Milliseconds: on, off, on. */
const PATTERNS = {
  // Race
  go: 40,
  dash: [30, 40, 60],
  gadget: 30,
  finish: [50, 60, 50, 60, 120],
  // Training
  bump: 35,
  golden: [20, 40, 40],
} satisfies Record<string, number | number[]>;

export type BuzzKind = keyof typeof PATTERNS;

function read(): boolean {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
}

let on = read();

export const isBuzzOn = (): boolean => on;

export function setBuzz(next: boolean): void {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    // Storage may be blocked; the choice then lasts for this visit only.
  }
}

export function buzz(kind: BuzzKind): void {
  if (!on || typeof navigator === "undefined") return;
  try {
    // Missing on iOS and most computers.
    navigator.vibrate?.(PATTERNS[kind]);
  } catch {
    // Some browsers refuse it outright.
  }
}
