/**
 * Short push-ins of the race camera for big moments. Eased both ways, and never
 * two in quick succession, so that nobody gets dizzy. Pure numbers.
 */
export type PushKind = "dash" | "perfect" | "final" | "quirk" | "first";

/** How far in, as a share of the distance, and for how long (seconds). */
const PUSHES: Record<PushKind, { share: number; hold: number }> = {
  dash: { share: 0.11, hold: 1.2 },
  perfect: { share: 0.15, hold: 1.5 },
  final: { share: 0.18, hold: 2 },
  quirk: { share: 0.13, hold: 1.1 },
  first: { share: 0.09, hold: 0.9 },
};
/** From the start of one to the earliest start of the next (seconds). */
export const PUSH_EVERY = 4;
/** The last stretch draws in slowly and stays there. */
const STRETCH = 0.09;
/** Never closer than this in all. */
export const PUSH_MAX = 0.18;
const IN_TAU = 0.28;
const OUT_TAU = 0.55;
const STRETCH_TAU = 1.2;

export interface Pusher {
  /** Asks for one; false when too soon after the last, but the Final Dash gets it. */
  start(kind: PushKind): boolean;
  update(dt: number, lastStretch: boolean): void;
  /** Share of the distance to take off now. */
  readonly value: number;
  reset(): void;
}

export function createPusher(): Pusher {
  let clock = 0;
  let startedAt = Number.NEGATIVE_INFINITY;
  let until = 0;
  let goal = 0;
  let push = 0;
  let stretch = 0;
  const toward = (from: number, to: number, dt: number, tau: number) =>
    from + (to - from) * (1 - Math.exp(-dt / tau));
  return {
    start(kind) {
      if (kind !== "final" && clock - startedAt < PUSH_EVERY) return false;
      startedAt = clock;
      goal = PUSHES[kind].share;
      until = clock + PUSHES[kind].hold;
      return true;
    },
    update(dt, lastStretch) {
      clock += dt;
      const on = clock < until;
      push = toward(push, on ? goal : 0, dt, on ? IN_TAU : OUT_TAU);
      stretch = toward(stretch, lastStretch ? STRETCH : 0, dt, STRETCH_TAU);
    },
    get value() {
      return Math.min(PUSH_MAX, push + stretch);
    },
    reset() {
      startedAt = Number.NEGATIVE_INFINITY;
      until = goal = push = stretch = 0;
    },
  };
}
