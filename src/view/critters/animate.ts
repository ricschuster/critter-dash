/**
 * Critter motion: a set of pose numbers per track phase, eased from one to the
 * next, with hops, paddles and sways on top, idle breathing and blinking, and
 * one-shot reactions. Plain numbers only; critterModels.ts puts them on the rig.
 */
import type { Phase } from "../trackPath";
import type { Traits } from "./parts";
import { clamp01, smooth } from "./sculpt";

export type Reaction = "celebrate" | "stumble" | "hop";

const REACTION_SECONDS: Record<Reaction, number> = {
  celebrate: 1.7,
  stumble: 0.9,
  hop: 0.5,
};

/** Targets per phase. Angles in radians, lengths in unit metres. */
const REST = {
  lift: 0,
  lean: 0,
  hop: 0,
  rock: 0,
  roll: 0,
  stretch: 0,
  /** 1 gallops (fronts together), 0 is a crawl (diagonal pairs). */
  gallop: 0,
  frontBase: 0,
  frontSwing: 0,
  frontOut: 0,
  frontTurn: 0,
  hindBase: 0,
  hindSwing: 0,
  hindOut: 0,
  /** Raises the face; below 0 looks at the wall when climbing. */
  headUp: 0,
  /** Share of quick looks to the side while busy. */
  glance: 0,
  earBack: 0,
  tailUp: 0,
  tailBob: 0,
  sway: 0.16,
  flap: 0,
  flutter: 0,
  calm: 1,
};
export type Pose = typeof REST;

const POSES: Record<Phase | "idle", Partial<Pose>> = {
  idle: {},
  run: {
    hop: 0.085,
    rock: 0.13,
    stretch: 0.1,
    gallop: 1,
    frontBase: 0.15,
    frontSwing: 1,
    hindBase: -0.1,
    hindSwing: 1.05,
    headUp: 0.05,
    earBack: 0.42,
    tailUp: -0.28,
    tailBob: 0.3,
    sway: 0.06,
    flutter: 0.35,
    calm: 0,
  },
  swim: {
    lift: -0.25,
    lean: 0.1,
    hop: 0.02,
    rock: 0.04,
    roll: 0.09,
    stretch: 0.03,
    frontBase: 0.8,
    frontSwing: 0.75,
    frontOut: 0.5,
    hindBase: -0.6,
    hindSwing: 0.55,
    hindOut: 0.25,
    headUp: 0.12,
    earBack: 0.2,
    tailUp: 0.05,
    tailBob: 0.16,
    sway: 0.4,
    flutter: 0.5,
    calm: 0,
  },
  climbUp: {
    lift: -0.03,
    rock: 0.03,
    roll: 0.16,
    stretch: 0.05,
    frontBase: 1.15,
    frontSwing: 0.75,
    frontOut: 0.35,
    hindBase: 0.1,
    hindSwing: 0.7,
    hindOut: 0.4,
    headUp: -0.95,
    glance: 1,
    earBack: 0.15,
    tailUp: 0.25,
    tailBob: 0.1,
    sway: 0.28,
    flutter: 0.6,
    calm: 0,
  },
  lip: {
    lift: -0.02,
    lean: 0.15,
    hop: 0.05,
    rock: 0.12,
    roll: 0.1,
    stretch: 0.08,
    gallop: 0.4,
    frontBase: 0.9,
    frontSwing: 0.8,
    frontOut: 0.3,
    hindBase: -0.2,
    hindSwing: 0.9,
    hindOut: 0.2,
    headUp: -0.6,
    tailBob: 0.25,
    sway: 0.2,
    flutter: 0.6,
    calm: 0,
  },
  glide: {
    lift: 0.12,
    lean: 0.08,
    hop: 0.05,
    rock: 0.05,
    roll: 0.13,
    frontOut: 1.35,
    frontTurn: 0.5,
    hindOut: 1.1,
    hindBase: -0.35,
    headUp: 0.12,
    earBack: 0.7,
    tailUp: -0.4,
    tailBob: 0.18,
    sway: 0.18,
    flap: 1,
    flutter: 0.16,
    calm: 0,
  },
};

/** Everything the rig needs for one frame. */
export interface Frame {
  pose: Pose;
  /** Height above the path, extra turns and squash of the whole critter. */
  up: number;
  rock: number;
  roll: number;
  spin: number;
  squash: number;
  stretch: number;
  breathe: number;
  headYaw: number;
  headRoll: number;
  headPitch: number;
  /** Fore and aft angles: front left, front right, hind left, hind right. */
  legs: [number, number, number, number];
  /** Extra raise of the front limbs, for cheering. */
  arms: number;
  flutter: number;
  ear: [number, number];
  tail: { x: number; y: number };
  tip: { x: number; y: number };
  /** 1 open, near 0 shut. */
  eyes: number;
}

const bump = (t: number) => Math.sin(clamp01(t) * Math.PI);

export function createAnimator(traits: Traits, seed: number) {
  const pose: Pose = { ...REST };
  let first = true;
  let time = 0;
  let step = seed;
  let act: { kind: Reaction; t: number } | null = null;
  let nextBlink = 1.4 + (seed % 1) * 2.5;

  return {
    react(kind: Reaction) {
      act = { kind, t: 0 };
    },
    update(dt: number, phase: Phase, speed: number, riding: boolean): Frame {
      time += dt;
      const idle = phase === "run" && speed < 0.05;
      const goal: Pose = { ...REST, ...POSES[idle ? "idle" : phase] };
      const leanKey = phase === "climbUp" || phase === "lip" ? "climb" : phase;
      if (!idle) goal.lean += traits.lean?.[leanKey] ?? 0;
      if (phase === "swim") goal.lift += traits.float ?? 0;
      if (traits.biped && phase === "glide") goal.headUp += 0.75;
      if (traits.biped && phase === "climbUp") goal.headUp += 0.25;
      if (riding) {
        // Sitting on a ride: legs out, no running.
        Object.assign(goal, {
          lift: 0,
          lean: idle ? 0 : 0.08,
          hop: 0.015,
          rock: 0.03,
          stretch: 0,
          frontBase: 0.5,
          frontSwing: 0.08,
          frontOut: 0.35,
          hindBase: 0.7,
          hindSwing: 0.08,
          hindOut: 0.6,
        });
      }
      const ease = first ? 1 : 1 - Math.exp(-dt * 11);
      first = false;
      for (const k of Object.keys(pose) as (keyof Pose)[])
        pose[k] += (goal[k] - pose[k]) * ease;

      const rate = {
        run: idle ? 0 : 5 + speed * 0.85,
        swim: 8.5,
        climbUp: 10,
        lip: 10,
        glide: 3.2,
      }[phase];
      step += dt * rate * (traits.cadence ?? 1);

      // Fronts and hinds: together and opposed in a gallop, diagonal in a crawl.
      const g = traits.biped ? 0 : pose.gallop;
      const spread = Math.PI * (1 - g);
      const swing = (offset: number) => Math.sin(step + offset);
      const legs: Frame["legs"] = [
        pose.frontBase + pose.frontSwing * swing(0),
        pose.frontBase + pose.frontSwing * swing(spread + 0.45 * g),
        pose.hindBase + pose.hindSwing * swing(spread + 2.5 * g),
        pose.hindBase + pose.hindSwing * swing(2.9 * g),
      ];
      // Two hops per stride when walking on two feet.
      const air = traits.biped
        ? Math.abs(Math.sin(step))
        : 0.5 + 0.5 * Math.sin(step + 0.9);

      const breath = Math.sin(time * 2.6 + seed);
      const slow = Math.sin(time * 0.8 + seed * 2);
      const look =
        pose.calm * smooth(0.2, 0.7, Math.abs(slow)) * Math.sign(slow);
      const peek = Math.sin(time * 1.1 + seed * 3);
      const glance =
        pose.glance * smooth(0.86, 0.97, Math.abs(peek)) * Math.sign(peek);
      const waddle = traits.biped ? Math.sin(step) * 0.16 * pose.gallop : 0;
      const swayAt = (lag: number) =>
        pose.sway *
        (traits.tailSway ?? 1) *
        Math.sin((pose.calm > 0.5 ? time * 2.4 : step * 0.5) - lag);

      const frame: Frame = {
        pose,
        up: pose.lift + pose.hop * air,
        rock: pose.lean + pose.rock * Math.sin(step + 2.2),
        roll: waddle + pose.roll * Math.sin(step * (g > 0.5 ? 0.5 : 1)),
        spin: 0,
        squash: 1 + pose.calm * 0.012 * breath,
        stretch: 1 + pose.stretch * Math.sin(step + 0.4),
        breathe: 1 + 0.018 * breath,
        headYaw: look * 0.3 + glance * 0.75 + swayAt(2) * 0.15,
        headRoll: look * 0.12 - pose.roll * 0.5 * Math.sin(step) - waddle * 0.6,
        headPitch:
          pose.headUp -
          pose.rock * 0.8 * Math.sin(step + 1.9) -
          pose.lean * (traits.biped ? 0.55 : 0.6) +
          pose.calm * 0.02 * breath,
        legs,
        arms: 0,
        flutter:
          pose.flutter * Math.sin(time * (phase === "glide" ? 13 : 20)) +
          pose.calm * 0.03 * breath,
        ear: [0, 0],
        tail: {
          x: -pose.tailUp - pose.tailBob * Math.sin(step + 0.2),
          y: swayAt(0),
        },
        tip: {
          x: -pose.tailUp * 0.6 - pose.tailBob * 1.1 * Math.sin(step - 0.9),
          y: swayAt(0.9) * 1.25,
        },
        eyes: 1,
      };

      const swingEar = traits.earSwing ?? 1;
      const twitch =
        pose.calm * 0.35 * bump(((time * 0.31 + seed) % 1) * 9 - 3);
      const flop = pose.rock * 1.9 * Math.sin(step - 0.6);
      frame.ear = [
        (pose.earBack + flop) * swingEar,
        (pose.earBack + flop) * swingEar + twitch,
      ];

      // Blinks at uneven gaps, sometimes twice.
      if (time > nextBlink + 0.16)
        nextBlink =
          time + (Math.sin(time * 37 + seed) > 0.5 ? 0.12 : 2.6 + slow);
      const shut = bump((time - nextBlink) / 0.16);
      frame.eyes = 1 - 0.93 * shut;

      if (act) {
        act.t += dt;
        const t = act.t / REACTION_SECONDS[act.kind];
        if (t >= 1) act = null;
        else react(frame, act.kind, t);
      }
      return frame;
    },
  };
}

function react(f: Frame, kind: Reaction, t: number): void {
  switch (kind) {
    case "celebrate": {
      // Three happy jumps with paws up; the middle one is a full spin.
      const n = Math.min(2, Math.floor(t * 3));
      const u = t * 3 - n;
      const air = smooth(0.12, 0.3, u) * bump((u - 0.12) / 0.8);
      const on = smooth(0, 0.1, t) * (1 - smooth(0.9, 1, t));
      f.up += 0.27 * air * (n === 1 ? 1.25 : 1);
      f.squash *= 1 + 0.12 * air - 0.17 * (1 - smooth(0, 0.16, u));
      f.rock += 0.5 * on;
      f.headPitch -= 0.3 * on;
      f.arms = on * (1.5 + 0.35 * Math.sin(t * 40));
      f.spin = n === 1 ? smooth(0.12, 0.9, u) * Math.PI * 2 : 0;
      f.tail.y += on * 0.5 * Math.sin(t * 34);
      f.ear[0] -= 0.25 * air;
      f.ear[1] -= 0.25 * air;
      break;
    }
    case "stumble": {
      const e = bump(t) * (1 - t * 0.3);
      f.rock -= 0.5 * e;
      f.roll += 0.32 * Math.sin(t * 15) * (1 - t);
      f.up += 0.05 * bump(t * 2);
      f.squash *= 1 - 0.13 * bump(t * 1.6);
      f.headPitch += 0.45 * e;
      f.arms = 0.7 * e;
      f.ear[0] -= 0.7 * e;
      f.ear[1] -= 0.5 * e;
      f.tail.x -= 0.6 * e;
      f.eyes = Math.max(f.eyes, 1 + 0.12 * e);
      break;
    }
    case "hop": {
      const air = bump((t - 0.15) / 0.7);
      f.up += 0.24 * air;
      f.squash *=
        1 + 0.12 * air - 0.18 * (bump(t / 0.2) + bump((t - 0.8) / 0.2));
      f.ear[0] += 0.4 * Math.cos(t * Math.PI) * air;
      f.ear[1] += 0.4 * Math.cos(t * Math.PI) * air;
      f.tail.x += 0.4 * Math.cos(t * Math.PI) * air;
      break;
    }
  }
}
