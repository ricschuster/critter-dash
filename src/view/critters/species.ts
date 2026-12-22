/**
 * The ten species. Units: before CRITTER_SCALE, y = 0 at the feet, facing
 * -z. Heads are modelled about their own centre, torsos about theirs, limbs
 * and tails about their joint. Only right-hand (+x) ears and limbs are built.
 */
import type { Color } from "three";
import { hex, mix, type Palette, paletteFor } from "./palette";
import { type CritterParts, cheek, ear, eyes, leg, nose, smile } from "./parts";
import {
  ball,
  blend,
  both,
  fuse,
  on,
  pair,
  patch,
  place,
  quills,
  rod,
  skin,
  smooth,
  spread,
  stroke,
  sweep,
  type V3,
} from "./sculpt";

type Builder = (p: Palette) => CritterParts;

/** Usual joints for the four-legged species. */
const HEAD: V3 = [0, 0.5, -0.17];
const TORSO: V3 = [0, 0.27, 0.1];
const FRONT: V3 = [0.12, 0.18, -0.09];
const HIND: V3 = [0.135, 0.18, 0.25];
const TAIL: V3 = [0, 0.29, 0.33];
const FIT = {
  back: { at: [0, 0.185, 0.04] as V3, tilt: 0, scale: 1 },
  hand: { at: [0, -0.14, -0.02] as V3, scale: 1 },
  foot: { at: [0, -0.14, -0.02] as V3, scale: 1 },
};

/** Torso and head paint: a lighter top light and a darker lower edge. */
const furry =
  (p: Palette, y = 0.2) =>
  (q: { y: number }): Color =>
    mix(p.main, p.light, smooth(0, y, q.y) * 0.55);

/** The tail's first bone is a touch slimmer, so the second covers the joint. */
const tucked =
  (r: (t: number) => [number, number]) =>
  (t: number): [number, number] => {
    const [a, b] = r(t);
    const k = 1 - 0.06 * smooth(0.2, 0.4, t);
    return [a * k, b * k];
  };

const torsoShape = (w: number, h: number, l: number) =>
  blend(
    0.12,
    ball([0, 0, 0.03], [w, h, l]),
    ball([0, 0.07, -0.15], [w * 0.72, h * 0.8, 0.14]),
    ball([0, -0.01, 0.13], [w * 1.04, h * 0.98, l * 0.62]),
  );

const beaver: Builder = (p) => {
  const body = torsoShape(0.215, 0.195, 0.27);
  const head = blend(
    0.09,
    ball([0, 0.01, 0.01], [0.245, 0.215, 0.215]),
    ...pair((s) => ball([s * 0.13, -0.075, -0.07], 0.125)),
    ...pair((s) => ball([s * 0.052, -0.07, -0.2], [0.072, 0.062, 0.06])),
  );
  const tail = blend(
    0.05,
    ball([0, 0, 0.27], [0.165, 0.034, 0.22]),
    rod([0, 0, 0], [0, 0, 0.14], 0.055, 0.05),
  );
  const scale = mix(p.deep, hex(0x000000), 0.35);
  const line = (a: V3, b: V3) =>
    stroke(
      tail,
      [a, [(a[0] + b[0]) / 2, 1, (a[2] + b[2]) / 2], b],
      0.008,
      scale,
      [0, 0, 0.27],
      3,
    );
  const lines: ReturnType<typeof line>[] = [];
  for (const k of [-2.6, 0, 2.6]) {
    lines.push(line([-3.1, 1, k - 2.6], [3.1, 1, k + 2.6]));
    lines.push(line([3.1, 1, k - 2.6], [-3.1, 1, k + 2.6]));
  }
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.45, -1], [0.62, 0.75], p.cream, { lift: 0.012 }),
        // A darker saddle, seen from the race camera.
        patch(body, [0, 1, 0.55], [0.5, 0.85], p.dark, {
          up: [0, 0, -1],
          lift: 0.013,
          rings: 6,
        }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.33, -1],
          (a) => 0.52 - 0.13 * Math.max(0, Math.sin(a)) ** 2,
          p.cream,
          { rings: 5, segments: 24 },
        ),
        ...both(cheek(head, [0.66, -0.3, -0.8], p)),
        nose([0, -0.022, -0.262], [0.052, 0.036, 0.03], p.ink),
        smile(head, p.ink, -0.42, 0.26),
        // Two proud front teeth.
        ...both(
          skin(
            ball([0.021, -0.128, -0.24], [0.022, 0.036, 0.016]),
            2,
            p.tooth,
            [0.021, -0.128, -0.24],
          ),
        ),
        // A tuft that curls over the forehead.
        ...[-1, 0, 1].map((i) =>
          sweep(
            [
              [i * 0.02, 0.2, -0.03],
              [i * 0.045, 0.255, -0.045],
              [i * 0.06, 0.27, -0.095],
            ],
            (t) => [0.026 * (1 - t * 0.7), 0.024 * (1 - t * 0.7)],
            p.dark,
            { rings: 4, segments: 7 },
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.5, 0.1, -1],
      size: [0.058, 0.07],
      iris: hex(0x5a3018),
    }),
    ear: {
      at: [0.165, 0.15, 0.01],
      geo: ear(0.085, 0.062, p.dark, p.pink, { round: true, out: 0.6 }),
    },
    front: { at: FRONT, geo: leg(0.18, p.main, p.deep) },
    hind: {
      at: HIND,
      geo: leg(0.18, p.main, p.deep, { pawSize: [0.085, 0.045, 0.11] }),
    },
    tail: {
      at: [0, 0.22, 0.36],
      geo: skin(ball([0, 0, 0], 0.075), 2, p.dark),
    },
    tip: {
      at: [0, 0, 0.03],
      geo: fuse(skin(tail, 3, p.deep, [0, 0, 0.27], [1, 0.45, 1.3]), ...lines),
    },
    fit: { ...FIT, head: { at: [0, 0.2, -0.01], tilt: 0, scale: 1 } },
    traits: { tailRest: 0.1, tailSway: 0.7, cadence: 1.05, earSwing: 0.4 },
  };
};

const fox: Builder = (p) => {
  const body = torsoShape(0.175, 0.17, 0.26);
  const head = blend(
    0.08,
    ball([0, 0.01, 0.01], [0.235, 0.2, 0.2]),
    ...pair((s) => ball([s * 0.17, -0.07, -0.03], [0.095, 0.075, 0.085])),
    rod([0, -0.055, -0.14], [0, -0.07, -0.265], 0.082, 0.045),
  );
  const tail: V3[] = [
    [0, 0, 0],
    [0, 0.03, 0.12],
    [0, 0.1, 0.25],
    [0, 0.21, 0.36],
    [0, 0.33, 0.41],
  ];
  const plump = (t: number): [number, number] => {
    const r =
      0.045 * (1 - t) + 0.118 * Math.sin(t ** 1.25 * Math.PI) ** 0.75 + 0.012;
    return [r, r];
  };
  const joint: V3 = [0, 0.085, 0.225];
  const brush = (span: [number, number], rings: number) =>
    sweep(
      tail,
      span[0] ? plump : tucked(plump),
      (t) => (t > 0.64 ? p.cream : p.main),
      {
        span,
        rings,
        segments: 14,
        crisp: true,
      },
    );
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.85, 0.8, 1.15]),
        patch(body, [0, -0.25, -1], [0.6, 0.85], p.cream, { lift: 0.012 }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        // White cheeks that sweep up beside an orange muzzle bridge.
        ...both(
          patch(
            head,
            [0.5, -0.42, -0.8],
            (a) => 0.42 + 0.16 * Math.cos(a - 0.25) ** 2,
            p.cream,
            { rings: 5, segments: 24 },
          ),
        ),
        patch(head, [0, -0.55, -1], [0.36, 0.3], p.cream, { rings: 6 }),
        ...both(cheek(head, [0.78, -0.22, -0.72], p, 0.17)),
        nose([0, -0.05, -0.305], [0.036, 0.028, 0.026], p.ink),
        smile(head, p.ink, -0.46, 0.17),
      ),
    },
    eyes: eyes(head, {
      dir: [0.52, 0.12, -1],
      size: [0.056, 0.07],
      iris: hex(0x7a3c10),
      turn: 0.34,
    }),
    ear: {
      at: [0.135, 0.135, 0.02],
      geo: ear(0.19, 0.088, p.main, p.cream, {
        out: 0.3,
        lean: 0.06,
        tip: p.deep,
        tipFrom: 0.6,
      }),
    },
    front: { at: FRONT, geo: leg(0.18, p.main, p.deep) },
    hind: { at: HIND, geo: leg(0.18, p.main, p.deep) },
    tail: {
      at: TAIL,
      geo: brush([0, 0.45], 6),
    },
    tip: {
      at: joint,
      geo: place(brush([0.42, 1], 9), [-joint[0], -joint[1], -joint[2]]),
    },
    fit: { ...FIT, head: { at: [0, 0.185, -0.02], tilt: 0, scale: 0.92 } },
    traits: { tailRest: 0, tailSway: 1.2 },
  };
};

const flyingSquirrel: Builder = (p) => {
  const body = torsoShape(0.165, 0.165, 0.24);
  const head = blend(
    0.08,
    ball([0, 0.01, 0.01], [0.24, 0.215, 0.21]),
    ...pair((s) => ball([s * 0.115, -0.085, -0.08], 0.115)),
    ball([0, -0.075, -0.185], [0.075, 0.055, 0.06]),
  );
  const plume: V3[] = [
    [0, 0, 0],
    [0, 0.06, 0.13],
    [0, 0.2, 0.22],
    [0, 0.36, 0.24],
    [0, 0.47, 0.33],
  ];
  const wide = (t: number): [number, number] => {
    const r = 0.05 + 0.1 * Math.sin(Math.min(1, 0.08 + t * 0.95) * Math.PI);
    return [r * 1.12, r * 0.62];
  };
  const joint: V3 = [0, 0.19, 0.215];
  const feather = (span: [number, number], rings: number) =>
    sweep(
      plume,
      span[0] ? wide : tucked(wide),
      (t, a) =>
        mix(
          mix(p.dark, p.cream, smooth(0.78, 0.95, t) * 0.8),
          p.cream,
          smooth(0.86, 1, Math.abs(Math.cos(a))) * 0.6,
        ),
      { span, rings, segments: 14 },
    );
  // The gliding skin: a soft-cornered sheet with a pale trim.
  const sheet = (grow: number) =>
    ball([0.1, 0, 0.0], [0.17 + grow, 0.014, 0.235 + grow]);
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.85, 0.8, 1.1]),
        patch(body, [0, -0.35, -1], [0.65, 0.85], p.cream, { lift: 0.012 }),
        patch(
          body,
          [0, 1, 0.4],
          (a) => 0.24 + 0.75 * Math.abs(Math.sin(a)) ** 3,
          p.dark,
          { up: [0, 0, -1], rings: 5, segments: 20, lift: 0.012 },
        ),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        ...both(
          patch(head, [0.42, -0.42, -1], [0.44, 0.34], p.cream, {
            rings: 5,
            segments: 24,
          }),
        ),
        ...both(cheek(head, [0.72, -0.42, -0.72], p, 0.17)),
        nose([0, -0.045, -0.24], [0.03, 0.022, 0.02], hex(0xe8758a)),
        smile(head, p.ink, -0.43, 0.2),
        // Dark stripe over the crown.
        patch(
          head,
          [0, 1, -0.15],
          (a) => 0.17 + 0.55 * Math.abs(Math.sin(a)) ** 3,
          p.dark,
          { up: [0, 0, -1], rings: 5, segments: 20, lift: 0.012 },
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.54, 0.06, -1],
      size: [0.076, 0.088],
      iris: hex(0x3a2a4a),
      turn: 0.38,
    }),
    ear: {
      at: [0.155, 0.15, 0.03],
      geo: ear(0.11, 0.062, p.main, p.pink, { out: 0.5, round: true }),
    },
    front: { at: FRONT, geo: leg(0.18, p.main, p.cream) },
    hind: { at: HIND, geo: leg(0.18, p.main, p.cream) },
    tail: { at: TAIL, geo: feather([0, 0.5], 5) },
    tip: {
      at: joint,
      geo: place(feather([0.46, 1], 7), [-joint[0], -joint[1], -joint[2]]),
    },
    flap: {
      at: [0.13, 0.0, 0.05],
      geo: fuse(
        skin(sheet(0.012), 2, p.cream, [0.1, 0, 0], [1, 0.3, 1.3]),
        place(
          skin(sheet(-0.02), 2, p.dark, [0.1, 0, 0], [1, 0.3, 1.3]),
          [0, 0.006, 0],
        ),
      ),
    },
    fit: { ...FIT, head: { at: [0, 0.2, -0.01], tilt: 0, scale: 0.96 } },
    traits: { tailRest: 0, tailSway: 1.1, earSwing: 0.6 },
  };
};

const otter: Builder = (p) => {
  const body = blend(
    0.12,
    ball([0, -0.01, 0.06], [0.175, 0.165, 0.31]),
    ball([0, 0.06, -0.15], [0.14, 0.15, 0.14]),
  );
  const head = blend(
    0.09,
    ball([0, 0, 0.01], [0.25, 0.19, 0.205]),
    ...pair((s) => ball([s * 0.12, -0.07, -0.07], [0.13, 0.1, 0.12])),
    ...pair((s) => ball([s * 0.05, -0.055, -0.19], [0.075, 0.058, 0.06])),
  );
  const tail: V3[] = [
    [0, 0, 0],
    [0, -0.05, 0.14],
    [0, -0.07, 0.3],
    [0, -0.03, 0.46],
  ];
  const taper = (t: number): [number, number] => [
    0.105 - 0.075 * t ** 1.3,
    0.085 - 0.062 * t ** 1.3,
  ];
  const joint: V3 = [0, -0.062, 0.21];
  const rope = (span: [number, number]) =>
    sweep(
      tail,
      span[0] ? taper : tucked(taper),
      (t) => mix(p.main, p.dark, smooth(0.2, 0.9, t)),
      {
        span,
        rings: 6,
        segments: 12,
      },
    );
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.05], [0.75, 0.75, 1.3]),
        patch(body, [0, -0.3, -1], [0.7, 0.9], p.cream, {
          lift: 0.013,
          rings: 5,
        }),
      ),
    },
    head: {
      at: [0, 0.48, -0.2],
      geo: fuse(
        skin(head, 6, furry(p)),
        // The whole lower face is pale, up to the eyes.
        patch(
          head,
          [0, -0.52, -0.9],
          (a) =>
            0.62 + 0.3 * Math.cos(a) ** 2 - 0.08 * Math.max(0, Math.sin(a)),
          p.cream,
          { rings: 6, segments: 28 },
        ),
        ...both(cheek(head, [0.72, -0.3, -0.72], p, 0.18)),
        nose([0, -0.018, -0.25], [0.056, 0.036, 0.028], p.ink),
        smile(head, p.ink, -0.34, 0.27),
        // Whisker dots and whiskers.
        ...both(
          fuse(
            ...[-0.14, -0.26].map((y, i) => {
              const a = on(head, [0.42, y, -1], 0);
              return sweep(
                [
                  a,
                  [a[0] + 0.07, a[1] + 0.012 - i * 0.014, a[2] - 0.012],
                  [a[0] + 0.13, a[1] + 0.002 - i * 0.03, a[2] + 0.012],
                ],
                (t) => [0.0055 * (1.15 - t), 0.0055 * (1.15 - t)],
                p.deep,
                { rings: 4, segments: 4 },
              );
            }),
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.52, 0.16, -1],
      size: [0.054, 0.064],
      iris: hex(0x4a2a18),
    }),
    ear: {
      at: [0.205, 0.085, 0.02],
      geo: ear(0.055, 0.046, p.dark, p.pink, { round: true, out: 0.9 }),
    },
    front: { at: [0.12, 0.17, -0.1], geo: leg(0.17, p.main, p.dark) },
    hind: {
      at: [0.13, 0.17, 0.3],
      geo: leg(0.17, p.main, p.dark, { pawSize: [0.09, 0.04, 0.11] }),
    },
    tail: { at: [0, 0.26, 0.4], geo: rope([0, 0.48]) },
    tip: {
      at: joint,
      geo: place(rope([0.44, 1]), [-joint[0], -joint[1], -joint[2]]),
    },
    fit: {
      ...FIT,
      back: { ...FIT.back, at: [0, 0.165, 0.06] },
      head: { at: [0, 0.175, -0.01], tilt: 0, scale: 0.98 },
    },
    traits: { tailRest: 0.05, tailSway: 1, float: 0.03, earSwing: 0.3 },
  };
};

const hare: Builder = (p) => {
  const body = torsoShape(0.18, 0.18, 0.24);
  const head = blend(
    0.08,
    ball([0, 0.01, 0.01], [0.225, 0.21, 0.205]),
    ...pair((s) => ball([s * 0.105, -0.08, -0.075], 0.118)),
    ...pair((s) => ball([s * 0.036, -0.07, -0.19], [0.052, 0.046, 0.05])),
  );
  const fluff = blend(
    0.03,
    ball([0, 0, 0.05], 0.085),
    ...[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i / 6) * Math.PI * 2;
      return ball([Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.075], 0.05);
    }),
    ball([0, 0, 0.12], 0.045),
  );
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.3, -1], [0.62, 0.8], p.cream, { lift: 0.012 }),
        // Strong thighs.
        ...both(
          skin(
            ball([0.12, -0.055, 0.16], [0.09, 0.12, 0.13]),
            3,
            p.main,
            [0.12, -0.055, 0.16],
          ),
        ),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.42, -1],
          (a) => 0.42 + 0.1 * Math.cos(a) ** 2,
          p.cream,
          { rings: 5, segments: 24 },
        ),
        ...both(cheek(head, [0.68, -0.34, -0.78], p, 0.2)),
        nose([0, -0.04, -0.235], [0.031, 0.022, 0.02], hex(0xef6f86)),
        smile(head, p.ink, -0.4, 0.2),
        skin(
          ball([0, -0.118, -0.222], [0.024, 0.026, 0.012]),
          2,
          p.tooth,
          [0, -0.118, -0.222],
        ),
        // A pale star on the brow.
        patch(
          head,
          [0, 0.62, -1],
          (a) => 0.1 + 0.05 * Math.cos(4 * a),
          p.cream,
          { rings: 3 },
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.54, 0.1, -1],
      size: [0.06, 0.078],
      iris: hex(0x6a3a1c),
      turn: 0.36,
    }),
    ear: {
      at: [0.082, 0.17, 0.035],
      geo: ear(0.37, 0.068, p.main, p.pink, {
        lean: 0.42,
        out: 0.2,
        bend: 0.07,
        tip: p.deep,
        tipFrom: 0.8,
        inset: 0.72,
      }),
    },
    front: { at: FRONT, geo: leg(0.18, p.main, p.cream) },
    hind: {
      at: HIND,
      geo: leg(0.18, p.main, p.cream, { pawSize: [0.08, 0.045, 0.15] }),
    },
    tail: { at: [0, 0.31, 0.35], geo: skin(fluff, 4, p.white, [0, 0, 0.06]) },
    fit: {
      ...FIT,
      head: { at: [0, 0.195, -0.055], tilt: 0, scale: 0.8 },
      phones: { at: [0, 0.18, 0], scale: 0.88 },
    },
    traits: { tailRest: 0.2, tailSway: 0.5, earSwing: 1.5, cadence: 1.05 },
  };
};

const goat: Builder = (p) => {
  const wool = (n: number, w: number, h: number, l: number, r: number) =>
    Array.from({ length: n }, (_, i) => {
      // Lumps spread evenly over an ellipsoid.
      const y = 1 - (2 * (i + 0.5)) / n;
      const a = i * 2.39996;
      const s = Math.sqrt(1 - y * y);
      return ball([Math.cos(a) * s * w, y * h, Math.sin(a) * s * l + 0.03], r);
    });
  const body = blend(
    0.035,
    ball([0, 0, 0.03], [0.175, 0.165, 0.24]),
    ball([0, 0.08, -0.15], [0.12, 0.13, 0.12]),
    ...wool(30, 0.145, 0.135, 0.215, 0.062),
  );
  const head = blend(
    0.09,
    ball([0, 0.02, 0.01], [0.22, 0.205, 0.2]),
    ...pair((s) => ball([s * 0.1, -0.07, -0.07], 0.11)),
    ball([0, -0.085, -0.17], [0.1, 0.075, 0.085]),
  );
  const horn = hex(0xb98a58);
  const ridge = hex(0x8f6238);
  const hoof = hex(0x5a3a2c);
  const curl = blend(
    0.03,
    ...(
      [
        [0, 0.215, -0.09, 0.06],
        [-0.055, 0.2, -0.1, 0.045],
        [0.055, 0.2, -0.1, 0.045],
        [0, 0.2, -0.15, 0.045],
        [-0.03, 0.235, -0.04, 0.045],
        [0.035, 0.235, -0.045, 0.045],
      ] as const
    ).map(([x, y, z, r]) => ball([x, y, z], r)),
  );
  return {
    torso: {
      at: TORSO,
      geo: skin(
        body,
        8,
        (q) => mix(p.dark, p.main, smooth(-0.17, -0.02, q.y) * 0.75 + 0.25),
        [0, 0, 0.03],
        [0.9, 0.8, 1.1],
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, p.main),
        patch(
          head,
          [0, -0.45, -1],
          (a) => 0.43 + 0.06 * Math.cos(a) ** 2,
          p.cream,
          { rings: 5, segments: 24 },
        ),
        ...both(cheek(head, [0.72, -0.28, -0.76], p, 0.2)),
        nose([0, -0.055, -0.247], [0.042, 0.026, 0.02], hex(0xe58a8f)),
        smile(head, p.ink, -0.52, 0.2),
        skin(curl, 3, p.cream, [0, 0.19, -0.08]),
        // Horns that sweep up and back.
        ...both(
          sweep(
            [
              [0.085, 0.17, 0.0],
              [0.115, 0.28, 0.03],
              [0.145, 0.33, 0.12],
              [0.165, 0.29, 0.21],
            ],
            (t) => {
              const r = 0.05 * (1 - t * 0.78);
              return [r, r];
            },
            (t) => (Math.floor(t * 12) % 2 ? ridge : horn),
            { rings: 12, segments: 8, crisp: true },
          ),
        ),
        // Beard.
        sweep(
          [
            [0, -0.13, -0.17],
            [0, -0.2, -0.185],
            [0, -0.265, -0.16],
          ],
          (t) => [0.045 * (1 - t * 0.75), 0.034 * (1 - t * 0.7)],
          p.cream,
          { rings: 5, segments: 9 },
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.55, 0.1, -1],
      size: [0.056, 0.07],
      iris: hex(0x8a5a1c),
      turn: 0.38,
    }),
    ear: {
      at: [0.195, 0.07, 0.02],
      geo: ear(0.16, 0.05, p.dark, p.pink, { out: 1.85, bend: -0.02 }),
    },
    front: {
      at: FRONT,
      geo: leg(0.18, p.main, hoof, {
        toes: false,
        r: 0.062,
        pawSize: [0.066, 0.045, 0.072],
      }),
    },
    hind: {
      at: HIND,
      geo: leg(0.18, p.main, hoof, {
        toes: false,
        r: 0.064,
        pawSize: [0.066, 0.045, 0.072],
      }),
    },
    tail: {
      at: [0, 0.36, 0.33],
      geo: sweep(
        [
          [0, 0, 0],
          [0, 0.07, 0.06],
          [0, 0.15, 0.06],
        ],
        (t) => [0.05 * (1 - t * 0.55), 0.04 * (1 - t * 0.5)],
        (t) => mix(p.main, p.cream, smooth(0.3, 0.8, t)),
        { rings: 5, segments: 10 },
      ),
    },
    fit: {
      ...FIT,
      hand: { ...FIT.hand, scale: 0.9 },
      foot: { ...FIT.foot, scale: 0.9 },
      head: { at: [0, 0.235, -0.05], tilt: 0, scale: 0.72 },
      phones: { at: [0, 0.18, 0.01], scale: 0.86 },
    },
    traits: { tailRest: 0.1, tailSway: 0.8, earSwing: 0.8, cadence: 0.95 },
  };
};

const redPanda: Builder = (p) => {
  const body = torsoShape(0.19, 0.18, 0.25);
  const head = blend(
    0.09,
    ball([0, 0, 0.01], [0.25, 0.205, 0.205]),
    ...pair((s) => ball([s * 0.15, -0.07, -0.05], [0.115, 0.1, 0.11])),
    ball([0, -0.07, -0.185], [0.085, 0.06, 0.065]),
  );
  const tail: V3[] = [
    [0, 0, 0],
    [0, 0.0, 0.15],
    [0, 0.05, 0.31],
    [0, 0.16, 0.43],
    [0, 0.29, 0.46],
  ];
  const fat = (t: number): [number, number] => {
    const r = 0.07 + 0.052 * Math.sin(Math.min(1, t * 1.05) * Math.PI);
    return [r, r];
  };
  const pale = mix(p.main, hex(0xffe0b0), 0.62);
  const ring = (t: number) =>
    t > 0.9 ? p.deep : Math.floor(t * 9 + 0.35) % 2 ? pale : p.main;
  const joint: V3 = [0, 0.025, 0.235];
  const hoops = (span: [number, number], rings: number) =>
    sweep(tail, span[0] ? fat : tucked(fat), ring, {
      span,
      rings,
      segments: 14,
      crisp: true,
    });
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.6, -1], [0.75, 0.95], p.deep, { lift: 0.012 }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(head, [0, -0.4, -1], [0.33, 0.27], p.white, {
          rings: 5,
          segments: 24,
        }),
        // White cheeks and brow spots, with a rust streak between.
        ...both(
          fuse(
            patch(head, [0.92, -0.3, -0.62], [0.27, 0.33], p.white),
            patch(head, [0.42, 0.52, -1], [0.15, 0.1], p.white, { rings: 3 }),
            patch(
              head,
              [0.52, -0.34, -0.95],
              [0.1, 0.26],
              mix(p.main, p.dark, 0.8),
              { rings: 4, lift: 0.0065 },
            ),
          ),
        ),
        nose([0, -0.035, -0.242], [0.04, 0.028, 0.024], p.ink),
        smile(head, p.ink, -0.44, 0.2),
      ),
    },
    eyes: eyes(head, {
      dir: [0.47, 0.08, -1],
      size: [0.056, 0.068],
      iris: hex(0x4a2014),
    }),
    ear: {
      at: [0.18, 0.12, 0.02],
      geo: ear(0.13, 0.082, p.white, p.dark, { out: 0.62, inset: 0.62 }),
    },
    front: { at: FRONT, geo: leg(0.18, p.deep, p.deep, { r: 0.074 }) },
    hind: { at: HIND, geo: leg(0.18, p.deep, p.deep, { r: 0.076 }) },
    tail: { at: TAIL, geo: hoops([0, 0.45], 12) },
    tip: {
      at: joint,
      geo: place(hoops([0.42, 1], 16), [-joint[0], -joint[1], -joint[2]]),
    },
    fit: { ...FIT, head: { at: [0, 0.19, -0.01], tilt: 0, scale: 0.95 } },
    traits: { tailRest: 0, tailSway: 1, cadence: 0.95, earSwing: 0.6 },
  };
};

const puffin: Builder = (p) => {
  const body = blend(
    0.12,
    ball([0, -0.02, 0], [0.205, 0.22, 0.2]),
    ball([0, 0.13, -0.03], [0.15, 0.14, 0.14]),
  );
  const head = blend(
    0.08,
    ball([0, 0.01, 0], [0.215, 0.205, 0.205]),
    ...pair((s) => ball([s * 0.085, -0.055, -0.07], [0.12, 0.11, 0.11])),
  );
  const orange = hex(0xff7a1a);
  const red = hex(0xf0452a);
  const gold = hex(0xffc93c);
  const slate = hex(0x5b6f8f);
  const face = mix(p.main, hex(0xffffff), 0.94);
  const wing = blend(
    0.04,
    ball([0.015, -0.14, 0.01], [0.034, 0.17, 0.1]),
    ball([0.02, -0.25, 0.04], [0.024, 0.08, 0.06]),
  );
  const webbed = blend(
    0.025,
    ball([0, -0.135, -0.04], [0.055, 0.02, 0.07]),
    ...[-1, 0, 1].map((i) =>
      rod(
        [0, -0.135, 0.0],
        [i * 0.062, -0.14, -0.115 + Math.abs(i) * 0.02],
        0.022,
        0.02,
      ),
    ),
  );
  return {
    torso: {
      at: [0, 0.32, 0.04],
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0], [0.95, 1.1, 0.95]),
        patch(body, [0, -0.1, -1], [0.78, 1.05], face, {
          rings: 5,
          segments: 24,
        }),
      ),
    },
    head: {
      at: [0, 0.605, -0.02],
      geo: fuse(
        skin(head, 6, furry(p)),
        // Round white face, dark cap coming down to a point.
        ...both(
          patch(
            head,
            [0.9, -0.04, -0.6],
            (a) => 0.68 + 0.08 * Math.cos(a),
            face,
            { rings: 5, segments: 24 },
          ),
        ),
        ...both(cheek(head, [0.86, -0.42, -0.6], p, 0.18)),
        // The big striped beak.
        sweep(
          [
            [0, -0.045, -0.15],
            [0, -0.045, -0.24],
            [0, -0.065, -0.33],
            [0, -0.105, -0.4],
          ],
          (t) => [0.07 * (1 - t * 0.72), 0.108 * (1 - t ** 1.5 * 0.82)],
          (t) =>
            t < 0.42
              ? slate
              : t < 0.53
                ? gold
                : t < 0.7
                  ? orange
                  : t < 0.77
                    ? gold
                    : red,
          { rings: 17, segments: 12, crisp: true, cap: 0.6 },
        ),
        // Rosy corner of the mouth.
        ...both(
          skin(
            ball([0.075, -0.1, -0.185], 0.026),
            2,
            gold,
            [0.075, -0.1, -0.185],
          ),
        ),
        // A cheeky crest.
        ...[0, 1].map((i) =>
          sweep(
            [
              [0, 0.19, 0.02 + i * 0.03],
              [0, 0.25, 0.05 + i * 0.045],
              [0, 0.265 - i * 0.03, 0.11 + i * 0.05],
            ],
            (t) => [0.024 * (1 - t * 0.7), 0.024 * (1 - t * 0.7)],
            p.dark,
            { rings: 4, segments: 7 },
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.62, 0.16, -0.9],
      size: [0.056, 0.064],
      iris: hex(0x33343f),
      turn: 0.52,
      ring: orange,
    }),
    front: {
      at: [0.185, 0.44, 0.03],
      geo: fuse(
        skin(
          wing,
          3,
          (q) => mix(p.dark, face, smooth(-0.24, -0.29, q.y) * 0.9),
          [0.015, -0.15, 0.01],
          [0.4, 1.2, 0.7],
        ),
        patch(wing, [-1, 0, 0], [0.9, 0.9], face, {
          from: [0.015, -0.14, 0.01],
        }),
      ),
    },
    hind: {
      at: [0.09, 0.155, 0.02],
      geo: fuse(
        skin(
          rod([0, 0.02, 0], [0, -0.12, 0], 0.034, 0.026),
          1,
          orange,
          [0, -0.05, 0],
          [0.5, 1, 0.5],
        ),
        skin(webbed, 3, orange, [0, -0.135, -0.04], [1, 0.4, 1.2]),
      ),
    },
    tail: {
      at: [0, 0.2, 0.2],
      geo: sweep(
        [
          [0, 0, 0],
          [0, 0.0, 0.08],
          [0, 0.03, 0.16],
        ],
        (t) => [0.085 - 0.02 * t, 0.04 - 0.022 * t],
        p.dark,
        { rings: 5, segments: 12 },
      ),
    },
    fit: {
      head: { at: [0, 0.19, 0.0], tilt: 0, scale: 0.88 },
      back: { at: [0, 0.03, 0.195], tilt: Math.PI / 2, scale: 0.95 },
      hand: { at: [0.02, -0.24, 0.03], scale: 0.85 },
      foot: { at: [0, -0.12, -0.03], scale: 0.85 },
    },
    traits: {
      biped: true,
      lean: { run: -0.16, swim: -0.55, climb: -0.95, glide: -1.2 },
      float: 0.1,
      tailSway: 0.6,
      cadence: 1.25,
    },
  };
};

const hedgehog: Builder = (p) => {
  const body = torsoShape(0.225, 0.205, 0.25);
  const head = blend(
    0.08,
    ball([0, 0.01, 0.01], [0.235, 0.21, 0.205]),
    ...pair((s) => ball([s * 0.115, -0.085, -0.075], 0.11)),
    rod([0, -0.06, -0.14], [0, -0.05, -0.285], 0.078, 0.036),
  );
  const tan = mix(p.main, hex(0xffe3c0), 0.62);
  const coat = (t: number) =>
    t < 0.6
      ? mix(p.dark, p.main, t / 0.6)
      : mix(p.main, hex(0xfff0d2), smooth(0.6, 1, t) * 0.85);
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 4, p.dark, [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.75, -0.7], [1.05, 1.15], p.cream, {
          lift: 0.012,
          rings: 5,
        }),
        quills(
          body,
          spread(84)
            .filter(([, y, z]) => y > -0.3 && z > -0.62)
            .map((dir) => ({ dir, length: 0.13, radius: 0.053 })),
          [0, 0.1, 0.75],
          coat,
        ),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 5, p.dark),
        // The pale face, with the coat coming down to a point on the brow.
        patch(
          head,
          [0, -0.3, -1],
          (a) => 1.08 - 0.2 * Math.max(0, Math.sin(a)) ** 6,
          p.cream,
          { rings: 7, segments: 30 },
        ),
        ...both(cheek(head, [0.72, -0.34, -0.74], p, 0.2)),
        nose([0, -0.042, -0.318], [0.046, 0.038, 0.034], p.ink),
        smile(head, p.ink, -0.42, 0.2),
        // The hood; short on the crown, where hats sit.
        quills(
          head,
          spread(62)
            .filter(([, y, z]) => y * 0.55 + z > -0.14 && y > -0.62)
            .map((dir) => ({
              dir,
              length: 0.12 - 0.035 * smooth(0.6, 1, dir[1]),
              radius: 0.05,
            })),
          [0, 0.05, 0.8],
          coat,
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.5, 0.1, -1],
      size: [0.058, 0.072],
      iris: hex(0x4a2818),
      turn: 0.34,
    }),
    ear: {
      at: [0.185, 0.115, -0.075],
      geo: ear(0.085, 0.056, tan, p.pink, { round: true, out: 0.7 }),
    },
    front: { at: FRONT, geo: leg(0.18, tan, tan, { r: 0.062 }) },
    hind: { at: HIND, geo: leg(0.18, tan, tan, { r: 0.066 }) },
    tail: {
      at: [0, 0.2, 0.36],
      geo: skin(ball([0, 0, 0.03], [0.04, 0.036, 0.05]), 1, tan, [0, 0, 0.03]),
    },
    fit: {
      ...FIT,
      back: { ...FIT.back, at: [0, 0.255, 0.05] },
      head: { at: [0, 0.225, -0.02], tilt: 0, scale: 1.04 },
      phones: { at: [0, 0.23, 0], scale: 1.08 },
    },
    traits: { tailRest: 0.1, tailSway: 0.6, cadence: 1.2, earSwing: 0.4 },
  };
};

const barnOwl: Builder = (p) => {
  const body = blend(
    0.12,
    ball([0, -0.02, 0], [0.205, 0.215, 0.195]),
    ball([0, 0.13, -0.02], [0.155, 0.14, 0.145]),
  );
  const head = blend(
    0.08,
    ball([0, 0.01, 0], [0.245, 0.22, 0.21]),
    ...pair((s) => ball([s * 0.09, 0.03, -0.06], [0.13, 0.13, 0.12])),
  );
  const white = mix(p.main, hex(0xffffff), 0.95);
  const brown = mix(p.dark, hex(0x5a3a2a), 0.45);
  const peach = hex(0xf6a94e);
  /** Two round lobes with a notch on top and a point at the chin. */
  const heart = (grow: number) => (a: number) => {
    const s = Math.sin(a);
    const c = Math.cos(a);
    const r =
      s > 0
        ? 0.92 +
          0.1 * Math.sin(2 * Math.abs(a - Math.PI / 2)) ** 2 -
          0.4 * Math.exp(-((c / 0.3) ** 2))
        : 0.92 - 0.06 * s * s - 0.2 * Math.sin(Math.PI * -s) ** 2;
    return r + grow;
  };
  const freckle = (shape: typeof body, dir: V3, k = 1, from: V3 = [0, 0, 0]) =>
    fuse(
      patch(shape, dir, [0.085 * k, 0.12 * k], brown, {
        rings: 2,
        segments: 7,
        lift: 0.003,
        from,
      }),
      patch(
        shape,
        [dir[0], dir[1] - 0.07 * k, dir[2]],
        [0.05 * k, 0.045 * k],
        white,
        {
          rings: 2,
          segments: 6,
          lift: 0.006,
          from,
        },
      ),
    );
  const wing = blend(
    0.05,
    ball([0.012, -0.13, 0.02], [0.034, 0.17, 0.125]),
    ball([0.018, -0.26, 0.05], [0.026, 0.1, 0.095]),
  );
  const mid: V3 = [0.012, -0.16, 0.03];
  const talons = blend(
    0.02,
    ball([0, -0.135, -0.02], [0.042, 0.022, 0.05]),
    ...[-1, 0, 1].map((i) =>
      rod(
        [0, -0.135, 0],
        [i * 0.055, -0.14, -0.1 + Math.abs(i) * 0.02],
        0.024,
        0.02,
      ),
    ),
  );
  return {
    torso: {
      at: [0, 0.32, 0.04],
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0], [0.95, 1.1, 0.95]),
        patch(body, [0, -0.15, -1], [0.92, 1.1], white, {
          rings: 5,
          segments: 24,
        }),
        ...(
          [
            [0, 0.35, 1],
            [0.45, 0.1, 1],
            [-0.45, 0.1, 1],
            [0, -0.2, 1],
            [0.5, -0.5, 1],
            [-0.5, -0.5, 1],
            [0.5, 0.75, 0.9],
            [-0.5, 0.75, 0.9],
          ] as V3[]
        ).map((d) => freckle(body, d, 1.15)),
      ),
    },
    head: {
      at: [0, 0.605, -0.02],
      geo: fuse(
        skin(head, 5, furry(p)),
        patch(head, [0, -0.08, -1], heart(0.1), brown, {
          rings: 5,
          segments: 36,
          lift: 0.007,
        }),
        patch(head, [0, -0.08, -1], heart(0), white, {
          rings: 6,
          segments: 36,
          lift: 0.014,
        }),
        ...both(
          patch(head, [0.58, -0.42, -0.9], [0.15, 0.11], p.blush, {
            lift: 0.017,
            rings: 3,
            segments: 12,
          }),
        ),
        // A small hooked beak.
        sweep(
          [
            [0, -0.045, -0.205],
            [0, -0.065, -0.24],
            [0, -0.1, -0.252],
            [0, -0.128, -0.242],
          ],
          (t) => [0.034 * (1 - t * 0.68), 0.028 * (1 - t * 0.6)],
          peach,
          { rings: 5, segments: 9 },
        ),
        ...(
          [
            [0, 1, 0.15],
            [0.5, 0.9, 0.35],
            [-0.5, 0.9, 0.35],
            [0.28, 0.5, 1],
            [-0.28, 0.5, 1],
            [0.75, 0.25, 0.8],
            [-0.75, 0.25, 0.8],
            [0, 0, 1],
          ] as V3[]
        ).map((d) => freckle(head, d)),
      ),
    },
    eyes: eyes(head, {
      dir: [0.45, 0.1, -1],
      size: [0.066, 0.078],
      iris: hex(0x4a2c1c),
      turn: 0.3,
      ring: mix(p.main, hex(0xffe0c0), 0.4),
    }),
    front: {
      at: [0.185, 0.45, 0.03],
      geo: fuse(
        skin(
          wing,
          4,
          (q) => mix(p.main, brown, smooth(-0.2, -0.33, q.y) * 0.75),
          mid,
          [0.4, 1.2, 0.9],
        ),
        patch(wing, [-1, 0, 0], [1.05, 1.2], white, { from: mid }),
        ...(
          [
            [1, 1.7, 0.3],
            [1, 0.1, -1.2],
            [1, 0.2, 1.2],
          ] as V3[]
        ).map((d) => freckle(wing, d, 2.2, mid)),
      ),
    },
    hind: {
      at: [0.09, 0.155, 0.02],
      geo: fuse(
        // White feather trousers.
        skin(
          rod([0, 0.02, 0], [0, -0.08, 0], 0.062, 0.042),
          1,
          white,
          [0, -0.03, 0],
        ),
        skin(talons, 3, peach, [0, -0.135, -0.03], [1, 0.4, 1.2]),
      ),
    },
    tail: {
      at: [0, 0.2, 0.19],
      geo: sweep(
        [
          [0, 0, 0],
          [0, -0.01, 0.09],
          [0, 0.0, 0.19],
        ],
        (t) => [0.08 + 0.035 * t, 0.04 - 0.02 * t],
        (t) => (t > 0.55 && t < 0.75 ? brown : p.main),
        { rings: 8, segments: 12, crisp: true },
      ),
    },
    fit: {
      head: { at: [0, 0.215, 0.0], tilt: 0, scale: 0.98 },
      back: { at: [0, 0.03, 0.195], tilt: Math.PI / 2, scale: 0.95 },
      hand: { at: [0.02, -0.27, 0.04], scale: 0.85 },
      foot: { at: [0, -0.12, -0.03], scale: 0.85 },
    },
    traits: {
      biped: true,
      lean: { run: -0.16, swim: -0.55, climb: -0.95, glide: -1.2 },
      float: 0.1,
      tailSway: 0.6,
      cadence: 1.15,
    },
  };
};

const BUILDERS: Record<string, Builder> = {
  beaver,
  fox,
  "flying-squirrel": flyingSquirrel,
  otter,
  hare,
  goat,
  "red-panda": redPanda,
  puffin,
  hedgehog,
  "barn-owl": barnOwl,
};

export const SPECIES_IDS: readonly string[] = Object.keys(BUILDERS);

const cache = new Map<string, CritterParts>();

/** Geometry for a species in a colour, built once and shared. */
export function partsFor(speciesId: string, colour: string): CritterParts {
  const key = `${speciesId}|${colour.toLowerCase()}`;
  let parts = cache.get(key);
  if (!parts) {
    parts = (BUILDERS[speciesId] ?? beaver)(paletteFor(colour));
    cache.set(key, parts);
  }
  return parts;
}
