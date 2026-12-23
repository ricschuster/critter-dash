/**
 * Critter motion: a set of pose numbers per track phase, eased from one to the
 * next, with hops, paddles and sways on top, idle breathing and blinking, and
 * one-shot reactions. Plain numbers only; critterModels.ts puts them on the rig.
 */
import type { Phase } from "../trackPath";
import type { Traits } from "./parts";
import { clamp01, smooth } from "./sculpt";

export type Reaction =
  | "celebrate"
  | "stumble"
  | "hop"
  /** For the quirks: see `react` for what each looks like. */
  | "leap"
  | "wobble"
  | "nibble"
  | "slide"
  | "whirl"
  | "barrel"
  | "bump"
  | "swing"
  | "doze"
  | "curl"
  | "shake"
  | "swoop"
  | "owl-turn"
  | "surf"
  | "tuck"
  | "mega"
  | "snap"
  | "hug"
  | "savour"
  | "echo"
  | "hang"
  | "dig"
  | "roar"
  | "preen"
  | "paw"
  | "bound"
  | "torpedo"
  | "waddle"
  | "vine"
  | "snack"
  | "porpoise"
  | "balance"
  | "jet"
  | "fives"
  | "trot"
  | "tangle"
  | "eggride"
  | "hide"
  | "zip"
  | "sockhop"
  /** A look over the shoulder at a critter that dashes. */
  | "peek-left"
  | "peek-right"
  /** A good sport: claps and nods for the others. */
  | "clap";

const REACTION_SECONDS: Record<Reaction, number> = {
  celebrate: 1.7,
  stumble: 0.9,
  hop: 0.5,
  leap: 0.9,
  wobble: 1.3,
  nibble: 1.3,
  slide: 1.4,
  whirl: 1.1,
  barrel: 1.1,
  bump: 1.2,
  swing: 1.4,
  doze: 1.5,
  curl: 1.4,
  shake: 1.4,
  swoop: 1.4,
  "owl-turn": 1.5,
  surf: 1.5,
  tuck: 1.5,
  mega: 1.4,
  snap: 1.4,
  hug: 1.5,
  savour: 1.6,
  echo: 1.4,
  hang: 1.6,
  dig: 1.5,
  roar: 1.5,
  preen: 1.6,
  paw: 1.5,
  bound: 1.3,
  torpedo: 1.3,
  waddle: 1.6,
  vine: 1.6,
  snack: 1.7,
  porpoise: 1.6,
  balance: 1.7,
  jet: 1.4,
  fives: 1.7,
  trot: 1.6,
  tangle: 1.8,
  eggride: 1.5,
  hide: 1.9,
  zip: 1.4,
  sockhop: 1.8,
  "peek-left": 1,
  "peek-right": 1,
  clap: 1.5,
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
const LIMB_KEYS = [
  "frontBase",
  "frontSwing",
  "frontOut",
  "hindBase",
  "hindSwing",
  "hindOut",
] as const satisfies readonly (keyof Pose)[];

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
    // Arm over arm, spread out to the sides, so that it shows from behind.
    lift: -0.03,
    rock: 0.03,
    roll: 0.24,
    stretch: 0.07,
    frontBase: 1.5,
    frontSwing: 0.95,
    frontOut: 0.6,
    hindBase: -0.35,
    hindSwing: 0.85,
    hindOut: 0.6,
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
    headUp: -0.85,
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
  /** Sideways shift, kept well inside the lane. */
  side: number;
  /** 1 is rolled up into a ball. */
  curl: number;
  /** 1 is pulled into the shell: head, legs and tail nearly gone. */
  tuck: number;
  /** Jumping legs, left and right: 0 folded, 1 kicked out straight. */
  kick: [number, number];
  /** Wing skins: 0 folded, 1 spread. */
  sail: number;
  /** 1 has the wings wrapped round the front like a blanket. */
  wrap: number;
  /** 1 open, near 0 shut. */
  eyes: number;
}

const bump = (t: number) => Math.sin(clamp01(t) * Math.PI);

export function createAnimator(traits: Traits, seed: number) {
  const pose: Pose = { ...REST };
  let first = true;
  let time = 0;
  let step = seed;
  let act: { kind: Reaction; t: number; size: number } | null = null;
  let nextBlink = 1.4 + (seed % 1) * 2.5;

  return {
    /** `size` makes the jumps, sidesteps and squashes that much bigger. */
    react(kind: Reaction, size = 1) {
      act = { kind, t: 0, size };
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
      const limbs = traits.limbs ?? 1;
      for (const k of LIMB_KEYS) goal[k] *= limbs;
      goal.gallop *= traits.gallop ?? 1;
      const ease = first ? 1 : 1 - Math.exp(-dt * 11);
      first = false;
      for (const k of Object.keys(pose) as (keyof Pose)[])
        pose[k] += (goal[k] - pose[k]) * ease;

      const rate = {
        run: idle ? 0 : 5 + speed * 0.85,
        swim: 8.5,
        climbUp: 8,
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
        up:
          pose.lift +
          pose.hop * air * (phase === "run" ? (traits.bounce ?? 1) : 1),
        rock: pose.lean + pose.rock * Math.sin(step + 2.2),
        roll: waddle + pose.roll * Math.sin(step * (g > 0.5 ? 0.5 : 1)),
        spin: 0,
        squash:
          1 +
          pose.calm * 0.012 * breath +
          (traits.jelly ?? 0) * clamp01(pose.hop / 0.085) * (air - 0.55),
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
        side: 0,
        curl: 0,
        tuck: 0,
        // At a gallop both legs kick on the way up; else each on its own swing.
        kick: [2, 3].map((i) => {
          const bound = clamp01(Math.sin(step + 1.7 + i * 0.08) + 0.15);
          const stroke = clamp01(
            0.6 * pose.flap - 0.05 - (legs[i as 2 | 3] ?? 0),
          );
          return (
            (1 - pose.calm) *
            (g * bound * Math.min(1, pose.hindSwing) + (1 - g) * stroke)
          );
        }) as Frame["kick"],
        sail: clamp01((pose.frontOut - 0.2) / 1.1),
        wrap: 0,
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
        else {
          const { up, side, squash, stretch } = frame;
          react(frame, act.kind, t);
          const more = (was: number, now: number) =>
            was + (now - was) * (act?.size ?? 1);
          frame.up = more(up, frame.up);
          frame.side = more(side, frame.side);
          frame.squash = Math.max(0.45, more(squash, frame.squash));
          frame.stretch = more(stretch, frame.stretch);
        }
      }
      return frame;
    },
  };
}

/** One-shot moves; `t` runs from 0 to 1. */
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
    case "leap": {
      // Crouch, one long stretched jump, land.
      const air = bump((t - 0.2) / 0.65);
      f.up += 0.34 * air;
      f.squash *= 1 - 0.22 * (bump(t / 0.24) + bump((t - 0.83) / 0.17));
      f.stretch *= 1 + 0.22 * air;
      f.rock += 0.5 * Math.cos(clamp01((t - 0.2) / 0.65) * Math.PI) * air;
      f.arms = 0.9 * air;
      break;
    }
    case "wobble": {
      const e = bump(t) ** 0.6;
      f.roll += 0.42 * Math.sin(t * 26) * e;
      f.side += 0.07 * Math.sin(t * 26 + 1) * e;
      f.headRoll -= 0.45 * Math.sin(t * 26 - 0.8) * e;
      f.arms = 0.5 * e;
      f.tail.y += 0.5 * Math.sin(t * 26 + 2) * e;
      f.eyes = Math.max(f.eyes, 1 + 0.12 * e);
      break;
    }
    case "nibble": {
      // Turns to the treat and munches.
      const e = smooth(0, 0.18, t) * (1 - smooth(0.85, 1, t));
      f.headYaw -= 0.75 * e;
      f.headPitch += e * (-0.12 + 0.16 * Math.sin(t * 46));
      f.squash *= 1 + 0.04 * e * Math.sin(t * 46);
      break;
    }
    case "slide": {
      // Flat on the belly, limbs out.
      const e = smooth(0, 0.15, t) * (1 - smooth(0.85, 1, t));
      f.squash *= 1 - 0.24 * e;
      f.stretch *= 1 + 0.16 * e;
      f.roll += 0.1 * Math.sin(t * 16) * e;
      f.legs[0] += (1.4 - f.legs[0]) * e;
      f.legs[1] += (1.4 - f.legs[1]) * e;
      f.legs[2] += (-1.3 - f.legs[2]) * e;
      f.legs[3] += (-1.3 - f.legs[3]) * e;
      f.headPitch += 0.2 * e;
      break;
    }
    case "whirl": {
      // Two dizzy fast turns.
      f.spin = smooth(0.04, 0.96, t) * Math.PI * 4;
      f.up += 0.08 * Math.abs(Math.sin(t * Math.PI * 4));
      f.roll += 0.16 * bump(t);
      break;
    }
    case "barrel": {
      const e = bump(t);
      f.roll += smooth(0.08, 0.92, t) * Math.PI * 2;
      f.up += 0.14 * e;
      f.stretch *= 1 + 0.14 * e;
      break;
    }
    case "bump": {
      // Three head butts.
      const e = Math.max(0, Math.sin(t * Math.PI * 6 - 0.6)) * (1 - t * 0.4);
      f.headPitch -= 0.55 * e;
      f.rock -= 0.16 * e;
      f.stretch *= 1 + 0.12 * e;
      f.squash *= 1 - 0.08 * e;
      break;
    }
    case "swing": {
      const e = bump(t) ** 0.5;
      const s = Math.sin(t * Math.PI * 4);
      f.roll += 0.6 * s * e;
      f.side += 0.13 * s * e;
      f.up += 0.1 * e;
      f.tail.y -= 1.1 * s * e;
      f.tail.x -= 0.7 * e;
      break;
    }
    case "doze": {
      const e = smooth(0, 0.2, t) * (1 - smooth(0.86, 0.97, t));
      const wake = bump((t - 0.86) / 0.14);
      f.eyes = Math.min(f.eyes, 1 - 0.93 * e);
      f.headPitch -= 0.35 * e;
      f.headRoll += 0.45 * e;
      f.squash *= 1 - 0.1 * e + 0.05 * e * Math.sin(t * 14) + 0.12 * wake;
      f.up += 0.08 * wake;
      for (const i of [0, 1, 2, 3] as const) f.legs[i] *= 1 - 0.85 * e;
      break;
    }
    case "curl": {
      // Tucks in, rolls forward three times as a ball, pops out again.
      const e = smooth(0, 0.16, t) * (1 - smooth(0.84, 1, t));
      f.curl = e;
      f.rock = f.rock * (1 - e) - smooth(0.08, 0.9, t) * Math.PI * 6;
      f.roll *= 1 - e;
      f.stretch += (0.9 - f.stretch) * e;
      f.squash *= 1 + 0.1 * bump((t - 0.86) / 0.14);
      f.up += (0.05 * Math.abs(Math.sin(t * 16)) - f.up) * e;
      f.headPitch += (-1.1 - f.headPitch) * e;
      f.eyes *= 1 - 0.9 * e;
      f.headYaw *= 1 - e;
      f.headRoll *= 1 - e;
      break;
    }
    case "shake": {
      // Looks round at its back, then shivers from nose to tail.
      const look = bump(t / 0.4);
      const e = bump((t - 0.3) / 0.6);
      f.headYaw += 0.7 * look;
      f.roll += 0.3 * Math.sin(t * 62) * e;
      f.headRoll -= 0.4 * Math.sin(t * 62 - 0.9) * e;
      f.squash *= 1 - 0.1 * e;
      f.tail.y += 0.7 * Math.sin(t * 62 + 1.5) * e;
      f.eyes *= 1 - 0.8 * smooth(0.2, 0.6, e);
      break;
    }
    case "swoop": {
      // Down and up again on still, wide wings.
      const e = smooth(0, 0.2, t) * (1 - smooth(0.8, 1, t));
      f.up -= 0.36 * Math.sin(Math.PI * t) ** 2;
      f.rock -= 0.42 * Math.sin(Math.PI * 2 * t) * e;
      f.roll += 0.3 * Math.sin(Math.PI * 2 * t) * e;
      f.stretch *= 1 + 0.08 * e;
      f.flutter *= 1 - e;
      break;
    }
    case "owl-turn": {
      // Half way round, a look and a blink straight back, then all the way.
      const turn = smooth(0.06, 0.34, t) + smooth(0.66, 0.94, t);
      const e = smooth(0, 0.1, t) * (1 - smooth(0.9, 1, t));
      f.headYaw = f.headYaw * (1 - e) + turn * Math.PI;
      f.headRoll += 0.3 * bump((t - 0.36) / 0.28);
      f.headPitch *= 1 - 0.8 * e;
      f.eyes = 1 - 0.93 * bump((t - 0.46) / 0.1);
      break;
    }
    case "surf": {
      // Up on its hind legs, arms out, carving left and right.
      const e = smooth(0, 0.16, t) * (1 - smooth(0.86, 1, t));
      const carve = Math.sin(t * Math.PI * 4);
      f.up += 0.42 * e + 0.05 * Math.sin(t * 30) * e;
      f.rock += 0.62 * e;
      f.roll += 0.34 * carve * e;
      f.side += 0.12 * carve * e;
      f.headPitch -= 0.45 * e;
      f.headRoll -= 0.25 * carve * e;
      for (const i of [0, 1] as const)
        f.legs[i] += (0.5 + 0.3 * carve * (i ? 1 : -1) - f.legs[i]) * e;
      for (const i of [2, 3] as const) f.legs[i] += (-0.6 - f.legs[i]) * e;
      f.pose.frontOut += (1.35 - f.pose.frontOut) * e;
      break;
    }
    case "tuck": {
      // Pops in, the shell drops and spins like a plate, a peek, pops out.
      const e = smooth(0, 0.1, t) * (1 - smooth(0.86, 0.94, t));
      const peek = bump((t - 0.6) / 0.2);
      f.tuck = e * (1 - 0.4 * peek);
      f.up += (0.16 * bump(t / 0.22) - 0.12 - f.up) * e;
      f.rock *= 1 - e;
      f.roll = f.roll * (1 - e) + 0.16 * Math.sin(t * 34) * e * (1 - t);
      f.spin = smooth(0.12, 0.6, t) * Math.PI * 4;
      f.stretch += (1 - f.stretch) * e;
      f.squash *=
        1 - 0.18 * bump((t - 0.2) / 0.1) + 0.22 * bump((t - 0.88) / 0.12);
      f.headPitch *= 1 - e;
      f.headYaw += 0.5 * Math.sin((t - 0.6) * 31) * peek;
      break;
    }
    case "mega": {
      // Winds up low, shoots up with both legs straight, lands flat.
      const wind = smooth(0, 0.14, t) * (1 - smooth(0.22, 0.27, t));
      const u = clamp01((t - 0.24) / 0.54);
      const air = 4 * u * (1 - u);
      const land = bump((t - 0.78) / 0.2);
      f.up += 0.66 * air;
      f.squash *= 1 - 0.36 * wind - 0.32 * land + 0.16 * bump(u * 1.6);
      f.stretch *= 1 + 0.12 * air;
      f.rock += 0.75 * Math.cos(u * Math.PI) * air;
      f.headPitch -= 0.2 * air;
      const out = smooth(0, 0.08, u) * (1 - smooth(0.55, 0.9, u));
      const hold = Math.max(wind, land, air);
      f.kick = [0, 1].map(
        (i) => (f.kick[i as 0 | 1] ?? 0) * (1 - hold) + out,
      ) as Frame["kick"];
      f.arms = 0.7 * air;
      break;
    }
    case "snap": {
      // Watches the fly, aims, shoots its tongue, and gulps.
      const e = smooth(0, 0.12, t) * (1 - smooth(0.88, 1, t));
      const shot = bump((t - 0.4) / 0.2);
      const gulp = bump((t - 0.64) / 0.2);
      f.headYaw +=
        (-0.62 - f.headYaw + 0.14 * Math.sin(t * 30) * (t < 0.36 ? 1 : 0)) * e;
      f.headPitch += (0.3 - f.headPitch) * e - 0.45 * gulp;
      f.headRoll *= 1 - e;
      f.rock -= 0.16 * shot;
      f.up *= 1 - e;
      f.rock *= 1 - 0.8 * e;
      f.squash *= 1 + 0.08 * shot - 0.2 * gulp + 0.1 * bump((t - 0.8) / 0.16);
      f.kick = [f.kick[0] * (1 - e), f.kick[1] * (1 - e)];
      f.eyes = f.eyes * (1 + 0.15 * e) * (1 - 0.9 * smooth(0.5, 1, gulp));
      break;
    }
    case "hug": {
      // Arms round the trunk, a happy squeeze, then quick scoots up.
      const e = smooth(0, 0.14, t) * (1 - smooth(0.88, 1, t));
      const scoot = Math.sin(t * 38);
      f.up -= 0.02 * e;
      f.roll += (0.13 * Math.sin(t * 19) - f.roll) * e;
      f.stretch *= 1 + 0.13 * scoot * e;
      f.headPitch += (-0.35 - f.headPitch) * e;
      f.headYaw += (-0.55 - f.headYaw) * e;
      f.headRoll += 0.3 * e;
      f.eyes *= 1 - 0.88 * e;
      f.legs[0] += (1.15 + 0.25 * scoot - f.legs[0]) * e;
      f.legs[1] += (1.15 + 0.25 * scoot - f.legs[1]) * e;
      f.legs[2] += (-0.2 - 0.3 * scoot - f.legs[2]) * e;
      f.legs[3] += (-0.2 - 0.3 * scoot - f.legs[3]) * e;
      f.pose.frontOut += (0.75 - f.pose.frontOut) * e;
      f.pose.hindOut += (0.75 - f.pose.hindOut) * e;
      break;
    }
    case "savour": {
      // Stops, turns to the leaves and chews slowly, eyes half shut.
      const e = smooth(0, 0.14, t) * (1 - smooth(0.88, 1, t));
      const chew = Math.sin(t * 34);
      f.up *= 1 - e;
      f.roll += (0.1 * Math.sin(t * 9) - f.roll) * e;
      f.headYaw += (-0.95 - f.headYaw) * e;
      f.headPitch += (-0.15 + 0.07 * chew - f.headPitch) * e;
      f.headRoll += (0.12 * Math.sin(t * 17) - f.headRoll) * e;
      f.squash *= 1 + 0.045 * chew * e;
      f.eyes *= 1 - 0.55 * smooth(0.25, 0.5, t) * e;
      for (const i of [0, 2, 3] as const)
        f.legs[i] += ([1.1, 0, 0.1, 0.1][i] as number) * e - f.legs[i] * e;
      f.legs[1] += (1.9 - f.legs[1]) * e;
      break;
    }
    case "peek-left":
    case "peek-right": {
      const e = smooth(0, 0.18, t) * (1 - smooth(0.75, 1, t));
      const side = kind === "peek-left" ? 1 : -1;
      f.headYaw += (1.5 * side - f.headYaw) * e;
      f.headRoll += 0.12 * side * e;
      f.eyes = Math.max(f.eyes, 1 + 0.18 * e);
      break;
    }
    case "clap": {
      const e = smooth(0, 0.12, t) * (1 - smooth(0.86, 1, t));
      f.arms = e * (1.05 + 0.45 * Math.sin(t * 44));
      f.rock += 0.4 * e;
      f.headPitch += (-0.25 + 0.14 * Math.sin(t * 22)) * e;
      f.headRoll += 0.16 * Math.sin(t * 11) * e;
      f.up += 0.05 * Math.abs(Math.sin(t * 22)) * e;
      f.tail.y += 0.35 * Math.sin(t * 24) * e;
      break;
    }
    case "echo": {
      // Three calls, each a push of the head, then a stretched dash.
      const e = smooth(0, 0.08, t) * (1 - smooth(0.92, 1, t));
      const call = t < 0.6 ? Math.max(0, Math.sin(t * Math.PI * 10)) : 0;
      const dash = bump((t - 0.55) / 0.42);
      f.headPitch += (0.18 * call + 0.1 * dash) * e;
      f.squash *= 1 + 0.09 * call;
      f.stretch *= 1 + 0.2 * dash;
      f.rock -= 0.22 * dash;
      f.up += 0.08 * dash;
      f.roll *= 1 - e;
      f.flutter = f.flutter * (1 - e) + 0.7 * Math.sin(t * 60) * dash;
      f.ear[0] += -0.35 * call - 0.5 * dash;
      f.ear[1] += -0.35 * call - 0.5 * dash;
      break;
    }
    case "hang": {
      // Tips back over the perch, wraps up in its wings and swings, fast
      // asleep; one look, upside down, at whoever is behind.
      const e = smooth(0, 0.2, t) * (1 - smooth(0.82, 1, t));
      const swing = Math.sin((t - 0.2) * 17);
      f.rock += (Math.PI / 2 - f.rock) * e;
      f.roll += (0.32 * swing - f.roll) * e;
      f.up += (0.12 - f.up) * e;
      f.wrap = e;
      f.sail *= 1 - e;
      f.flutter *= 1 - e;
      f.headPitch += (-0.35 - f.headPitch) * e;
      f.headYaw *= 1 - e;
      f.headRoll += (0.15 * swing - f.headRoll) * e;
      f.legs = f.legs.map((a) => a * (1 - e)) as Frame["legs"];
      f.eyes *= 1 - 0.93 * smooth(0.3, 0.7, e) * (1 - bump((t - 0.52) / 0.2));
      break;
    }
    case "dig": {
      // Nose to the ground, rump up and wagging, then up with a grin.
      const e = smooth(0, 0.12, t) * (1 - smooth(0.58, 0.68, t));
      const proud = bump((t - 0.62) / 0.36);
      f.up *= 1 - e;
      f.rock += (-0.42 - f.rock) * e + 0.34 * proud;
      f.roll += 0.2 * Math.sin(t * 40) * e;
      f.headPitch += 0.14 * Math.sin(t * 60) * e + 0.3 * proud;
      f.headYaw += 0.3 * Math.sin(t * 24) * e - 0.35 * proud;
      f.squash *= 1 + 0.06 * Math.sin(t * 40) * e + 0.08 * proud;
      f.legs[0] += (0.35 + 0.8 * Math.sin(t * 50) - f.legs[0]) * e;
      f.legs[1] += (0.35 - 0.8 * Math.sin(t * 50) - f.legs[1]) * e;
      f.tail.y += 0.8 * Math.sin(t * 50) * Math.max(e, proud);
      break;
    }
    case "roar": {
      // A deep breath, then the whole body goes into it.
      const breath = bump(t / 0.36);
      const e = smooth(0.26, 0.36, t) * (1 - smooth(0.82, 0.96, t));
      f.up *= 1 - Math.max(breath, e);
      f.rock += 0.36 * breath + (0.2 - f.rock) * e;
      f.roll *= 1 - e;
      f.squash *= 1 + 0.13 * breath;
      f.stretch *= 1 - 0.1 * breath + 0.16 * e;
      f.headPitch += 0.3 * breath + (0.42 - f.headPitch) * e;
      f.headRoll += 0.12 * Math.sin(t * 90) * e;
      f.headYaw *= 1 - e;
      for (const i of [0, 1] as const) f.legs[i] += (0.35 - f.legs[i]) * e;
      for (const i of [2, 3] as const) f.legs[i] += (-0.35 - f.legs[i]) * e;
      f.eyes *= 1 - 0.8 * e;
      f.tail.x -= 0.5 * e;
      break;
    }
    case "preen": {
      // One paw up, a good look from both sides, then a proud toss.
      const e = smooth(0, 0.13, t) * (1 - smooth(0.88, 1, t));
      const toss = bump((t - 0.64) / 0.26);
      f.up *= 1 - e;
      f.roll *= 1 - e;
      f.headYaw += (-0.85 + 0.3 * Math.sin(t * 15) - f.headYaw) * e;
      f.headPitch += (0.14 - f.headPitch) * e;
      f.headRoll += (0.42 * Math.sin(t * 15) - f.headRoll) * e * (1 - toss);
      f.headRoll += 0.4 * Math.sin(t * 70) * toss;
      f.squash *= 1 + 0.07 * e;
      for (const i of [0, 2, 3] as const) f.legs[i] *= 1 - e;
      f.legs[1] += (1.9 + 0.25 * Math.sin(t * 30) - f.legs[1]) * e;
      f.eyes *= 1 - 0.55 * bump((t - 0.3) / 0.3);
      break;
    }
    case "paw": {
      // Up on its haunches, batting left and right.
      const e = smooth(0, 0.14, t) * (1 - smooth(0.86, 1, t));
      const bat = Math.sin(t * 28);
      f.up += (0.05 * Math.abs(bat) - f.up) * e;
      f.rock += (0.42 - f.rock) * e;
      f.roll += (0.16 * bat - f.roll) * e;
      f.headPitch += (-0.35 - f.headPitch) * e;
      f.headYaw += (0.5 * bat - f.headYaw) * e;
      f.legs[0] += (0.9 + 0.8 * bat - f.legs[0]) * e;
      f.legs[1] += (0.9 - 0.8 * bat - f.legs[1]) * e;
      for (const i of [2, 3] as const) f.legs[i] += (-0.4 - f.legs[i]) * e;
      f.tail.y += 0.7 * Math.sin(t * 20) * e;
      f.eyes = Math.max(f.eyes, 1 + 0.14 * e);
      break;
    }
    case "bound": {
      // Low with a wiggle of the rump, then one huge stretched leap.
      const low = smooth(0, 0.1, t) * (1 - smooth(0.3, 0.36, t));
      const air = bump((t - 0.32) / 0.52);
      const land = bump((t - 0.82) / 0.18);
      f.squash *= 1 - 0.24 * low - 0.18 * land;
      f.roll = f.roll * (1 - air) + 0.2 * Math.sin(t * 62) * low;
      f.up += 0.42 * air;
      f.stretch *= 1 + 0.32 * air;
      f.headPitch += 0.25 * air;
      for (const i of [0, 1] as const) f.legs[i] += (2 - f.legs[i]) * air;
      for (const i of [2, 3] as const) f.legs[i] += (-1.5 - f.legs[i]) * air;
      f.tail.x += 0.3 * air;
      break;
    }
    case "torpedo": {
      // Flippers in, thin and long, two turns about its nose.
      const e = smooth(0, 0.14, t) * (1 - smooth(0.86, 1, t));
      f.roll = f.roll * (1 - e) + smooth(0.08, 0.94, t) * Math.PI * 4;
      f.rock += (-1.25 - f.rock) * e;
      f.headPitch += (0.95 - f.headPitch) * e;
      f.up += 0.16 * e;
      f.squash *= 1 + 0.12 * e;
      f.flutter *= 1 - e;
      f.pose.frontOut += (-0.08 - f.pose.frontOut) * e;
      for (const i of [2, 3] as const)
        f.legs[i] += (-0.7 + 0.4 * Math.sin(t * 70 + i * 3) - f.legs[i]) * e;
      break;
    }
    case "waddle": {
      // A little dance from foot to foot, flippers out.
      const e = smooth(0, 0.12, t) * (1 - smooth(0.88, 1, t));
      const s = Math.sin(t * 25);
      f.roll += (0.34 * s - f.roll) * e;
      f.side += 0.07 * s * e;
      f.up += (0.07 * Math.abs(Math.cos(t * 25)) - f.up) * e;
      f.spin = 0.45 * Math.sin(t * 12.5) * e;
      f.headRoll += (-0.3 * s - f.headRoll) * e;
      f.arms = (0.55 + 0.25 * s) * e;
      f.legs[2] += (0.7 * Math.max(0, s) - f.legs[2]) * e;
      f.legs[3] += (0.7 * Math.max(0, -s) - f.legs[3]) * e;
      f.tail.y += 0.6 * s * e;
      break;
    }
    case "vine": {
      // Hangs on by one hand, legs up, and swings right across the wall.
      const e = smooth(0, 0.12, t) * (1 - smooth(0.88, 1, t));
      const swing = Math.sin(t * Math.PI * 4);
      const drag = Math.sin(t * Math.PI * 4 - 0.7);
      f.spin = 0.42 * swing * e;
      f.side += 0.2 * swing * e;
      f.up += (0.1 - f.up) * e;
      f.roll += (0.2 * swing - f.roll) * e;
      f.headYaw += (0.5 * swing - f.headYaw) * e;
      f.legs[0] += (0.3 + 0.5 * drag - f.legs[0]) * e;
      f.legs[1] += (2.7 - f.legs[1]) * e;
      for (const i of [2, 3] as const)
        f.legs[i] += (0.7 + 0.5 * drag * (i === 2 ? 1 : -1) - f.legs[i]) * e;
      f.tail.y += (-0.8 * drag - f.tail.y) * e;
      f.eyes = Math.max(f.eyes, 1 + 0.12 * e);
      break;
    }
    case "snack": {
      // Leans over to a banana, three quick bites, and tosses the peel.
      const e = smooth(0, 0.12, t) * (1 - smooth(0.88, 1, t));
      const bite = t < 0.66 ? Math.sin(t * 52) : 0;
      const toss = bump((t - 0.66) / 0.2);
      f.up *= 1 - e;
      f.roll += (-0.14 - f.roll) * e;
      f.headYaw += (-0.85 + 0.9 * toss - f.headYaw) * e;
      f.headPitch += (-0.1 + 0.16 * bite + 0.25 * toss - f.headPitch) * e;
      f.squash *= 1 + 0.05 * bite * e + 0.1 * toss;
      f.legs[1] += (1.7 + 0.2 * bite + 1.2 * toss - f.legs[1]) * e;
      for (const i of [0, 2, 3] as const) f.legs[i] *= 1 - e;
      f.ear[0] += 0.3 * bite * e;
      f.ear[1] += 0.3 * bite * e;
      f.eyes *= 1 - 0.7 * smooth(0.3, 0.8, bite) * e;
      f.tail.y += 0.7 * Math.sin(t * 20) * e;
      break;
    }
    case "porpoise": {
      // Out over one wave, in with a wriggle, and over the next.
      const u = (t * 2) % 1;
      const e = smooth(0, 0.08, t) * (1 - smooth(0.93, 1, t));
      const air = bump((u - 0.1) / 0.8);
      f.up += 0.32 * air * e;
      f.rock +=
        (0.75 * Math.cos(clamp01((u - 0.1) / 0.8) * Math.PI) - f.rock) * e;
      f.roll *= 1 - e;
      f.stretch *= 1 + 0.12 * air * e;
      f.squash *= 1 - 0.12 * (1 - air) * e;
      f.headPitch += (0.2 * air - f.headPitch) * e;
      for (const i of [0, 1] as const)
        f.legs[i] += (-0.7 * air - f.legs[i]) * e;
      for (const i of [2, 3] as const)
        f.legs[i] += (0.5 * Math.sin(t * 44) - f.legs[i]) * e;
      f.pose.frontOut += (0.7 * air - f.pose.frontOut) * e;
      break;
    }
    case "balance": {
      // Chest out, nose up, flippers clapping, always under the ball.
      const e = smooth(0, 0.14, t) * (1 - smooth(0.88, 1, t));
      const sway = Math.sin(t * 22);
      const clap = Math.sin(t * 50);
      f.up += (0.07 + 0.03 * Math.abs(clap) - f.up) * e;
      f.rock += (0.62 - f.rock) * e;
      f.roll += (0.12 * sway - f.roll) * e;
      f.headPitch += (0.42 - f.headPitch) * e;
      f.headRoll += (-0.14 * sway - f.headRoll) * e;
      f.headYaw *= 1 - e;
      f.squash *= 1 + 0.05 * e;
      for (const i of [0, 1] as const) f.legs[i] += (0.7 - f.legs[i]) * e;
      f.pose.frontOut += (0.55 + 0.45 * clap - f.pose.frontOut) * e;
      break;
    }
    case "jet": {
      // Sucks itself round, then shoots off dome first, arms trailing.
      const load = bump(t / 0.34);
      const go = smooth(0.24, 0.34, t) * (1 - smooth(0.8, 1, t));
      f.squash *= 1 - 0.24 * load + 0.08 * go;
      f.rock += (-1.0 - f.rock) * go;
      f.roll = f.roll * (1 - go) + 0.16 * Math.sin(t * 40) * go;
      f.headPitch += (0.62 - f.headPitch) * go;
      f.up += 0.2 * go;
      const trail = 0.2 * Math.sin(t * 60);
      for (const i of [0, 1] as const)
        f.legs[i] += (-0.95 + trail - f.legs[i]) * go;
      for (const i of [2, 3] as const)
        f.legs[i] += (0.3 - trail - f.legs[i]) * go;
      f.pose.frontOut += (-0.25 - f.pose.frontOut) * go;
      f.pose.hindOut += (-0.25 - f.pose.hindOut) * go;
      break;
    }
    case "fives": {
      // Sticks on with half its arms and slaps with the others, all round.
      const e = smooth(0, 0.08, t) * (1 - smooth(0.92, 1, t));
      const beat = clamp01((t - 0.08) / 0.8) * 8;
      const hit = Math.abs(Math.sin(beat * Math.PI));
      f.spin = 0.3 * Math.sin(beat * Math.PI * 0.5) * e;
      f.roll *= 1 - e;
      f.up += (0.05 * hit - f.up) * e;
      f.squash *= 1 + 0.1 * (hit - 0.5) * e;
      f.headRoll += (0.25 * Math.sin(beat * Math.PI * 0.5) - f.headRoll) * e;
      f.headYaw += (0.6 * Math.sin(beat * Math.PI * 0.25) - f.headYaw) * e;
      const turn = Math.floor(beat) % 4;
      // Front right, hind right, hind left, front left.
      const order = [3, 0, 2, 1];
      for (const i of [0, 1, 2, 3] as const)
        f.legs[i] +=
          ((order[i] === turn ? (i < 2 ? 0.9 : -0.9) * hit : 0) - f.legs[i]) *
          e;
      f.eyes = Math.max(f.eyes, 1 + 0.12 * e);
      break;
    }
    case "trot": {
      // Trots through the air as on a road, knees high and chin up.
      const e = smooth(0, 0.14, t) * (1 - smooth(0.86, 1, t));
      const beat = Math.sin(t * Math.PI * 10);
      f.up += (0.24 + 0.05 * Math.abs(beat) - f.up) * e;
      f.rock += (0.16 - f.rock) * e;
      f.roll += (0.07 * beat - f.roll) * e;
      f.headPitch += (0.18 - f.headPitch) * e;
      f.headYaw *= 1 - e;
      for (const i of [0, 1, 2, 3] as const) {
        const up = i === 0 || i === 3 ? beat : -beat;
        f.legs[i] += ((i < 2 ? 0.55 : -0.1) + 0.85 * up - f.legs[i]) * e;
      }
      for (const k of ["frontOut", "hindOut", "frontTurn"] as const)
        f.pose[k] *= 1 - e;
      f.tail.y += 0.5 * beat * e;
      break;
    }
    case "tangle": {
      // Wriggles, looks at one side and the other, and jumps out of it.
      const e = smooth(0, 0.1, t) * (1 - smooth(0.7, 0.78, t));
      const free = bump((t - 0.72) / 0.28);
      const wriggle = Math.sin(t * 44);
      const look = Math.sin(t * 13);
      f.up += (0.02 - f.up) * e + 0.24 * free;
      f.spin = 0.16 * wriggle * e;
      f.roll += (0.13 * wriggle - f.roll) * e;
      f.squash *= 1 - 0.07 * e + 0.1 * free;
      f.headYaw += (0.85 * look - f.headYaw) * e;
      f.headPitch += (-0.22 - f.headPitch) * e + 0.25 * free;
      f.headRoll += (0.2 * look - f.headRoll) * e;
      for (const i of [0, 1, 2, 3] as const)
        f.legs[i] +=
          ((i < 2 ? 0.16 : -0.1) +
            0.16 * wriggle * (i % 2 ? 1 : -1) -
            f.legs[i]) *
          e;
      f.arms = 1.1 * free;
      f.eyes = Math.max(f.eyes, 1 + 0.15 * e);
      break;
    }
    case "eggride": {
      // Up on a big egg, paddling with quick small steps, arms out.
      const e = smooth(0, 0.14, t) * (1 - smooth(0.84, 1, t));
      const sway = Math.sin(t * 17);
      f.up += (0.3 + 0.012 * Math.sin(t * 60) - f.up) * e;
      f.rock += (0.1 + 0.05 * Math.sin(t * 23) - f.rock) * e;
      f.roll += (0.17 * sway - f.roll) * e;
      f.headRoll += (-0.17 * sway - f.headRoll) * e;
      f.headPitch += (0.05 - f.headPitch) * e;
      for (const i of [0, 1, 2, 3] as const)
        f.legs[i] +=
          (0.42 * Math.sin(t * 58 + (i % 2) * Math.PI) - f.legs[i]) * e;
      f.pose.frontOut += (0.7 - f.pose.frontOut) * e;
      f.ear[0] += 0.3 * sway * e;
      f.ear[1] -= 0.3 * sway * e;
      f.eyes = Math.max(f.eyes, 1 + 0.12 * e);
      break;
    }
    case "hide": {
      // Tucks an egg away, looks left and right, then a paw to the lips.
      const e = smooth(0, 0.1, t) * (1 - smooth(0.9, 1, t));
      const stoop = smooth(0.04, 0.14, t) * (1 - smooth(0.32, 0.4, t));
      const spy = smooth(0.36, 0.42, t) * (1 - smooth(0.66, 0.72, t));
      const hush = smooth(0.68, 0.76, t) * (1 - smooth(0.9, 1, t));
      f.up *= 1 - e;
      f.stretch *= 1 - 0.05 * e;
      f.rock += (-0.24 * stoop + 0.4 * spy + 0.34 * hush - f.rock) * e;
      f.squash *= 1 - 0.1 * stoop + 0.08 * spy;
      f.headYaw +=
        (-0.75 * stoop + 1.05 * Math.sin((t - 0.36) * 21) * spy - f.headYaw) *
        e;
      f.headPitch += (-0.25 * stoop - 0.1 * hush - f.headPitch) * e;
      f.headRoll += (0.16 * hush - f.headRoll) * e;
      f.legs[0] += (0.5 * spy + 0.3 * hush - f.legs[0]) * e;
      f.legs[1] += (1.2 * stoop + 0.5 * spy + 2.1 * hush - f.legs[1]) * e;
      for (const i of [2, 3] as const) f.legs[i] *= 1 - e;
      f.ear[0] -= 0.4 * spy;
      f.ear[1] -= 0.4 * spy;
      f.eyes *= 1 + 0.18 * spy - 0.85 * bump((t - 0.76) / 0.12);
      break;
    }
    case "zip": {
      // Winds up, throws a thread ahead and flies up along it, legs trailing.
      const load = bump(t / 0.36);
      const go = smooth(0.3, 0.4, t) * (1 - smooth(0.8, 1, t));
      f.squash *= 1 - 0.2 * load;
      f.roll = f.roll * (1 - Math.max(load, go)) + 0.1 * Math.sin(t * 46) * go;
      f.up += (0.2 - f.up) * go;
      f.stretch *= 1 + 0.2 * go;
      f.headYaw *= 1 - Math.max(load, go);
      f.headPitch += (0.1 - f.headPitch) * go;
      for (const i of [0, 1] as const)
        f.legs[i] += (1.2 - f.legs[i]) * Math.max(0.6 * load, go);
      for (const i of [2, 3] as const)
        f.legs[i] += (-0.8 + 0.15 * Math.sin(t * 60 + i) - f.legs[i]) * go;
      for (const k of ["frontOut", "hindOut"] as const) f.pose[k] *= 1 - go;
      f.eyes = Math.max(f.eyes, 1 + 0.15 * go);
      break;
    }
    case "sockhop": {
      // Hops with one leg stuck out behind until the sock flies off, and
      // looks up when it comes down on its own head.
      const e = smooth(0, 0.08, t) * (1 - smooth(0.46, 0.54, t));
      const watch = smooth(0.48, 0.56, t) * (1 - smooth(0.7, 0.74, t));
      const hit = bump((t - 0.72) / 0.12);
      const off = smooth(0.82, 0.86, t) * (1 - smooth(0.95, 1, t));
      const hop = Math.abs(Math.sin(t * 34));
      const still = Math.max(e, watch, off);
      f.up += (0.07 * hop * e - f.up) * still;
      f.rock += (-0.12 * e - f.rock) * still;
      f.roll += (0.14 * e + 0.12 * Math.sin(t * 90) * off - f.roll) * still;
      f.squash *= 1 - 0.16 * hit + 0.06 * hop * e;
      f.legs[2] += (-1.5 + 0.5 * Math.sin(t * 60) - f.legs[2]) * e;
      for (const i of [0, 1, 3] as const) f.legs[i] *= 1 - still;
      f.headYaw +=
        (0.85 * e + 0.7 * Math.sin(t * 90) * off - f.headYaw) * still;
      f.headPitch += (0.4 * watch - 0.1 * hit - f.headPitch) * still;
      f.eyes *= 1 + 0.14 * watch - 0.8 * hit;
      break;
    }
  }
}
