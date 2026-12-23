/**
 * Turtle, frog, koala and bat (docs/design/10_release_quality.md, section E).
 * Conventions as in species.ts.
 */
import {
  type Builder,
  FIT,
  FRONT,
  furry,
  HEAD,
  HIND,
  TORSO,
  torsoShape,
} from "./common";
import { hex, mix } from "./palette";
import { cheek, ear, eyes, leg, nose, smile } from "./parts";
import {
  ball,
  blend,
  both,
  fuse,
  pair,
  patch,
  place,
  rod,
  sheet,
  skin,
  smooth,
  stroke,
  sweep,
  type V3,
} from "./sculpt";

/** Radius of a six-sided plate at angle a. */
const hexagon =
  (r: number, turn = 0) =>
  (a: number) => {
    const side = Math.PI / 3;
    const k = (((a + turn) % side) + side) % side;
    return (r * 0.9) / Math.cos((k - side / 2) * 0.92);
  };

export const turtle: Builder = (p) => {
  const mid: V3 = [0, 0, 0.05];
  const egg = blend(
    0.05,
    ball([0, 0.015, 0.05], [0.275, 0.25, 0.315]),
    ball([0, 0.1, 0.03], [0.2, 0.18, 0.22]),
  );
  // Cut off flat below the rim.
  const dome: typeof egg = (q) => Math.max(egg(q), -0.06 - q.y);
  const rim = ball([0, -0.045, 0.05], [0.315, 0.062, 0.355]);
  const under = ball([0, -0.07, 0.05], [0.25, 0.095, 0.29]);
  const neck = rod([0, -0.02, 0.0], [0, -0.17, 0.15], 0.115, 0.11);
  // A painted turtle: dark shell, honey plates and a coral edge.
  const shell = mix(hex(0x2f5a50), p.main, 0.1);
  const plate = mix(hex(0xeba63c), p.main, 0.06);
  const glow = mix(hex(0xffdb7d), p.main, 0.04);
  const lip = mix(hex(0xf58a5c), p.main, 0.04);
  const stripe = mix(p.main, hex(0xfff08a), 0.7);
  /** One raised plate with a bright middle. */
  const scute = (dir: V3, r: number, turn = 0) =>
    fuse(
      patch(dome, dir, hexagon(r, turn), plate, {
        from: mid,
        up: [0, 0, -1],
        lift: 0.012,
        rings: 3,
        segments: 24,
      }),
      patch(dome, dir, hexagon(r * 0.55, turn), glow, {
        from: mid,
        up: [0, 0, -1],
        lift: 0.017,
        rings: 2,
        segments: 18,
      }),
    );
  const head = blend(
    0.09,
    ball([0, 0.015, 0.01], [0.22, 0.205, 0.2]),
    ...pair((s) => ball([s * 0.1, -0.07, -0.065], 0.115)),
    ball([0, -0.055, -0.15], [0.1, 0.07, 0.075]),
  );
  return {
    torso: {
      at: [0, 0.27, 0.1],
      geo: fuse(
        skin(dome, 5, shell, mid),
        skin(rim, 3, lip, [0, -0.045, 0.05], [1, 0.25, 1.1]),
        skin(under, 3, p.cream, [0, -0.07, 0.05], [1, 0.5, 1.2]),
        // The way in, seen when the head is pulled back.
        patch(dome, [0, 0.12, -1], [0.33, 0.2], mix(shell, p.ink, 0.6), {
          from: mid,
          lift: 0.008,
        }),
        ...[-0.95, 0, 0.95].map((z) => scute([0, 1, z], 0.42, Math.PI / 6)),
        ...both(
          fuse(
            scute([1.05, 0.8, -0.52], 0.4, Math.PI / 6),
            scute([1.05, 0.8, 0.52], 0.4, Math.PI / 6),
          ),
        ),
      ),
    },
    head: {
      at: [0, 0.505, -0.285],
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.62, -1],
          (a) => 0.42 + 0.16 * Math.cos(a) ** 2,
          p.cream,
          { rings: 5, segments: 24 },
        ),
        ...both(cheek(head, [0.76, -0.26, -0.72], p, 0.2)),
        skin(neck, 3, p.cream, [0, -0.095, 0.075]),
        // Two bright stripes back from each eye.
        ...both(
          fuse(
            patch(head, [1, 0.16, 0.12], [0.34, 0.055], stripe, { rings: 3 }),
            patch(head, [1, -0.14, 0.2], [0.26, 0.045], stripe, { rings: 3 }),
          ),
        ),
        // Nostrils and a broad smile.
        ...both(
          patch(head, [0.12, -0.13, -1], [0.035, 0.045], p.deep, {
            rings: 2,
            segments: 8,
          }),
        ),
        stroke(
          head,
          [
            [-0.42, -0.26, -1],
            [-0.24, -0.38, -1],
            [0, -0.42, -1],
            [0.24, -0.38, -1],
            [0.42, -0.26, -1],
          ],
          0.0085,
          p.ink,
          [0, 0, 0],
          10,
        ),
        // Freckles over the crown and nape, for the camera behind.
        ...(
          [
            [0, 0.8, 0.9, 0.17],
            [0.55, 0.75, 0.55, 0.13],
            [-0.55, 0.75, 0.55, 0.13],
            [0.35, 0.15, 1, 0.12],
            [-0.35, 0.15, 1, 0.12],
          ] as const
        ).map(([x, y, z, r]) =>
          patch(head, [x, y, z], [r, r], p.dark, { rings: 3, segments: 14 }),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.5, 0.17, -1],
      size: [0.064, 0.08],
      iris: hex(0x5a3a1c),
      turn: 0.32,
    }),
    // Broad paddles for paws.
    front: {
      at: [0.2, 0.18, -0.12],
      geo: leg(0.18, p.main, p.main, { r: 0.07, pawSize: [0.1, 0.042, 0.115] }),
    },
    hind: {
      at: [0.19, 0.17, 0.32],
      geo: leg(0.17, p.main, p.main, {
        r: 0.068,
        pawSize: [0.085, 0.045, 0.1],
      }),
    },
    tail: {
      at: [0, 0.2, 0.43],
      geo: sweep(
        [
          [0, 0, 0],
          [0, 0.005, 0.07],
          [0, 0.045, 0.14],
        ],
        (t) => [0.055 * (1 - t * 0.75), 0.045 * (1 - t * 0.75)],
        p.main,
        { rings: 5, segments: 9 },
      ),
    },
    fit: {
      ...FIT,
      head: { at: [0, 0.195, 0.0], tilt: 0, scale: 0.9 },
      back: { at: [0, 0.285, 0.04], tilt: 0, scale: 1 },
      hand: { at: [0, -0.14, -0.02], scale: 1.12 },
      foot: { at: [0, -0.13, -0.02], scale: 1.05 },
    },
    traits: { tailRest: 0, tailSway: 1.2, cadence: 1.15, float: 0.02 },
  };
};

export const frog: Builder = (p) => {
  const body = blend(
    0.12,
    ball([0, -0.005, 0.05], [0.2, 0.155, 0.23]),
    ball([0, 0.06, -0.12], [0.165, 0.14, 0.14]),
  );
  const head = blend(
    0.06,
    ball([0, -0.02, 0.01], [0.275, 0.165, 0.215]),
    ball([0, -0.065, -0.06], [0.22, 0.11, 0.18]),
    ...pair((s) => ball([s * 0.135, 0.125, -0.05], 0.1)),
    // Fills the dip between the eyes, where hats sit.
    ball([0, 0.075, 0], [0.13, 0.1, 0.13]),
  );
  const knee: V3 = [0.085, 0.015, -0.17];
  const toe = (x: number, y: number, z: number, from: V3, r = 0.022) => [
    rod(from, [x, y, z], r * 0.75, r * 0.7),
    ball([x, y, z], [r * 1.35, r, r * 1.35]),
  ];
  const foot = blend(
    0.03,
    ball([0.01, -0.165, 0.1], [0.04, 0.022, 0.075]),
    ball([0.02, -0.172, 0.0], [0.062, 0.012, 0.07]),
    ...[-1, 0, 1].flatMap((i) =>
      toe(
        0.02 + i * 0.075,
        -0.168,
        -0.09 + Math.abs(i) * 0.03,
        [0.01, -0.168, 0.06],
      ),
    ),
  );
  const hand = blend(
    0.025,
    ball([0, -0.145, -0.02], [0.045, 0.024, 0.05]),
    ...[-1, 0, 1].flatMap((i) =>
      toe(i * 0.062, -0.15, -0.095 + Math.abs(i) * 0.03, [0, -0.15, -0.01]),
    ),
  );
  const spot = (shape: typeof body, dir: V3, r: number) =>
    patch(shape, dir, [r, r * 0.85], p.dark, {
      up: [0, 0, -1],
      rings: 3,
      segments: 14,
      lift: 0.006,
    });
  const toes = mix(p.main, hex(0xffd23f), 0.55);
  return {
    torso: {
      at: [0, 0.26, 0.1],
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.55, -1], [0.8, 0.95], p.cream, { lift: 0.012 }),
        spot(body, [0.15, 1, 0.35], 0.36),
        spot(body, [-0.75, 1, 0.8], 0.27),
        spot(body, [0.65, 0.75, 1.2], 0.24),
        spot(body, [-0.35, 0.6, 1.5], 0.19),
      ),
    },
    head: {
      at: [0, 0.465, -0.15],
      geo: fuse(
        skin(head, 7, furry(p)),
        // Pale chin and throat, up to the mouth.
        patch(
          head,
          [0, -0.62, -0.9],
          (a) => 0.45 + 0.42 * Math.cos(a) ** 2,
          p.cream,
          { rings: 6, segments: 28 },
        ),
        stroke(
          head,
          [
            [-1.1, 0.12, -1],
            [-0.85, -0.12, -1],
            [-0.45, -0.26, -1],
            [0, -0.31, -1],
            [0.45, -0.26, -1],
            [0.85, -0.12, -1],
            [1.1, 0.12, -1],
          ],
          0.0082,
          p.ink,
          [0, 0, 0],
          20,
        ),
        ...both(cheek(head, [1.02, -0.2, -0.72], p, 0.17)),
        ...both(
          patch(head, [0.13, 0.12, -1], [0.032, 0.04], p.deep, {
            rings: 2,
            segments: 8,
          }),
        ),
        spot(head, [0.3, 0.7, 1], 0.24),
        spot(head, [-0.5, 0.5, 1], 0.17),
      ),
    },
    eyes: eyes(head, {
      dir: [0.142, 0.14, -0.14],
      size: [0.078, 0.084],
      iris: hex(0xc07a12),
      turn: 0.24,
    }),
    front: {
      at: [0.13, 0.19, -0.1],
      geo: fuse(
        skin(
          rod([0, 0.02, 0], [0, -0.14, 0], 0.052, 0.034),
          1,
          p.main,
          [0, -0.06, 0],
          [0.5, 1, 0.5],
        ),
        skin(hand, 4, toes, [0, -0.147, -0.03], [1, 0.35, 1]),
      ),
    },
    // Thigh up to the knee; the shin and long foot fold back under it.
    hind: {
      at: [0.145, 0.205, 0.27],
      geo: skin(
        rod([0, 0, 0], knee, 0.09, 0.062),
        3,
        furry(p, 0.12),
        [0.04, 0.01, -0.08],
        [0.8, 0.8, 1.3],
      ),
    },
    shin: {
      at: knee,
      geo: fuse(
        skin(
          rod([0, 0, 0], [0.01, -0.145, 0.15], 0.054, 0.032),
          2,
          p.main,
          [0.005, -0.07, 0.075],
        ),
        skin(foot, 5, toes, [0.012, -0.17, 0.02], [0.8, 0.3, 1.3]),
      ),
    },
    tail: {
      at: [0, 0.24, 0.32],
      geo: skin(ball([0, 0, 0], 0.045), 1, p.main),
    },
    fit: {
      head: { at: [0, 0.24, 0.015], tilt: 0.1, scale: 0.9 },
      phones: { at: [0, 0.2, 0.0], scale: 1.12 },
      // Brims and rims clear the bumps of the eyes.
      hats: {
        "party-hat": { at: [0, 0.23, -0.005], scale: 1.05 },
        beanie: { at: [0, 0.285, 0.02], scale: 1 },
        "straw-hat": { at: [0, 0.285, 0.02], tilt: 0.04 },
        "wizard-hat": { at: [0, 0.3, 0.02], tilt: 0.04 },
        "propeller-cap": { at: [0, 0.28, 0.02], tilt: 0.06, scale: 0.98 },
        "heart-boppers": { at: [0, 0.225, 0.0], tilt: 0, scale: 1.12 },
      },
      // Its smile is wide and low; the moustache goes over it.
      face: { lip: [0, 0.075, 0] },
      back: { at: [0, 0.165, 0.06], tilt: 0, scale: 0.95 },
      hand: { at: [0, -0.13, -0.03], scale: 0.85 },
      foot: { at: [0.015, -0.14, 0.02], scale: 0.95 },
    },
    traits: { bounce: 2.1, cadence: 0.85, tailSway: 0.2, float: 0.05 },
  };
};

export const koala: Builder = (p) => {
  const body = torsoShape(0.215, 0.2, 0.24);
  const head = blend(
    0.09,
    ball([0, 0.01, 0.01], [0.25, 0.215, 0.205]),
    ...pair((s) => ball([s * 0.13, -0.075, -0.05], [0.12, 0.11, 0.115])),
    ball([0, -0.075, -0.15], [0.11, 0.075, 0.075]),
  );
  // A big round ear: a ring of tufts round a flat ball, pale fluff inside.
  const tuft = (n: number, r: number, size: number, z: number, from = 0) =>
    Array.from({ length: n }, (_, i) => {
      const a = from + (i / n) * Math.PI * 2;
      return ball([Math.cos(a) * r, Math.sin(a) * r, z], [size, size, 0.04]);
    });
  const flap = blend(
    0.03,
    ball([0, 0, 0], [0.135, 0.135, 0.058]),
    ...tuft(8, 0.118, 0.05, 0, 0.2),
  );
  const fluff = blend(
    0.03,
    ball([0, 0, -0.03], [0.084, 0.084, 0.038]),
    ...tuft(6, 0.064, 0.04, -0.038),
  );
  const pale = mix(p.main, hex(0xffffff), 0.86);
  const button = blend(
    0.04,
    ball([0, -0.03, -0.225], [0.058, 0.075, 0.04]),
    ball([0, -0.065, -0.23], [0.064, 0.045, 0.038]),
  );
  const dark = mix(p.ink, hex(0x4a3a5a), 0.45);
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.35, -1], [0.72, 1], pale, { lift: 0.012 }),
        // The pale seat every koala sits on, seen from behind.
        patch(body, [0, 0.12, 1], [0.5, 0.44], mix(p.main, pale, 0.75), {
          rings: 5,
          segments: 42,
          lift: 0.01,
        }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.68, -0.9],
          (a) => 0.36 + 0.16 * Math.cos(a) ** 2,
          pale,
          { rings: 5, segments: 24 },
        ),
        ...both(cheek(head, [0.76, -0.32, -0.74], p, 0.2)),
        skin(button, 4, dark, [0, -0.045, -0.225], [0.9, 1.1, 0.7]),
        patch(button, [-0.35, 0.7, -0.8], [0.34, 0.24], hex(0xffffff), {
          from: [0, -0.045, -0.225],
          lift: 0.003,
          rings: 2,
          segments: 12,
        }),
        smile(head, p.ink, -0.66, 0.24),
        // A tuft on the crown.
        ...[-1, 0, 1].map((i) =>
          sweep(
            [
              [i * 0.02, 0.205, -0.02],
              [i * 0.045, 0.25, -0.035],
              [i * 0.07, 0.258, -0.075],
            ],
            (t) => [0.026 * (1 - t * 0.7), 0.024 * (1 - t * 0.7)],
            p.main,
            { rings: 4, segments: 7 },
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.54, 0.12, -1],
      size: [0.058, 0.071],
      iris: hex(0x6a4020),
      turn: 0.36,
    }),
    ear: {
      at: [0.2, 0.1, 0.03],
      geo: place(
        fuse(
          skin(
            flap,
            6,
            // Pale tips all round, so the ears read from behind.
            (q) =>
              mix(p.main, pale, smooth(0.115, 0.155, Math.hypot(q.x, q.y))),
            [0, 0, 0],
            [1, 1, 0.5],
          ),
          skin(fluff, 4, mix(pale, p.pink, 0.22), [0, 0, -0.03], [1, 1, 0.5]),
        ),
        [0.07, 0.075, 0],
        [0, -0.18, 0],
      ),
    },
    front: {
      at: FRONT,
      geo: leg(0.18, p.main, p.dark, {
        r: 0.076,
        pawSize: [0.078, 0.05, 0.09],
      }),
    },
    hind: {
      at: HIND,
      geo: leg(0.18, p.main, p.dark, { r: 0.08, pawSize: [0.082, 0.05, 0.1] }),
    },
    tail: {
      at: [0, 0.22, 0.34],
      geo: skin(ball([0, 0, 0], 0.05), 1, pale),
    },
    fit: {
      ...FIT,
      back: { ...FIT.back, at: [0, 0.2, 0.04] },
      head: { at: [0, 0.205, -0.01], tilt: 0, scale: 0.92 },
      phones: { at: [0, 0.235, 0.0], scale: 1.1 },
      // Over the tuft, and the band outside the fur.
      hats: {
        "party-hat": { at: [0, 0.225, -0.01], scale: 1.1 },
        "heart-boppers": { at: [0, 0.23, 0.0], scale: 1.16 },
      },
    },
    traits: { tailRest: 0, tailSway: 0.3, cadence: 0.95, earSwing: 0.3 },
  };
};

export const bat: Builder = (p) => {
  const body = blend(
    0.1,
    ball([0, -0.02, 0], [0.185, 0.2, 0.175]),
    ball([0, 0.12, -0.02], [0.145, 0.13, 0.135]),
  );
  const head = blend(
    0.08,
    ball([0, 0.01, 0], [0.235, 0.21, 0.205]),
    ...pair((s) => ball([s * 0.1, -0.07, -0.07], 0.115)),
    ball([0, -0.05, -0.175], [0.075, 0.055, 0.055]),
  );
  const fluff = mix(p.main, hex(0xffe9d6), 0.78);
  const web = mix(p.main, hex(0xff9ab5), 0.62);
  const bone = mix(p.main, p.dark, 0.35);
  // Wing in the hanging pose: y runs to the tip, z from the front edge back.
  const wrist: [number, number] = [-0.2, -0.13];
  const tips: [number, number][] = [
    [-0.45, 0.02],
    [-0.42, 0.24],
    [-0.25, 0.37],
    [-0.02, 0.32],
  ];
  const outline: [number, number][] = [];
  const bend = (
    a: [number, number],
    b: [number, number],
    c: [number, number],
  ) => {
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      const at = (k: 0 | 1) =>
        a[k] * (1 - t) ** 2 + 2 * c[k] * t * (1 - t) + b[k] * t * t;
      outline.push([at(0), at(1)]);
    }
  };
  bend([0.03, -0.02], wrist, [-0.08, -0.13]);
  bend(wrist, tips[0] as [number, number], [-0.36, -0.14]);
  for (let i = 0; i + 1 < tips.length; i++) {
    const a = tips[i] as [number, number];
    const b = tips[i + 1] as [number, number];
    // Scalloped between the fingers.
    bend(a, b, [(a[0] + b[0]) / 2 + 0.06, (a[1] + b[1]) / 2 - 0.06]);
  }
  const bow = (y: number, z: number) =>
    0.035 * Math.sin(Math.min(1, -y / 0.42) * Math.PI) - 0.02 * (z / 0.3) ** 2;
  const finger = (to: [number, number], r: number) =>
    sweep(
      [0, 0.5, 1].map((t): V3 => {
        const y = wrist[0] + (to[0] - wrist[0]) * t;
        const z = wrist[1] + (to[1] - wrist[1]) * t;
        return [bow(y, z), y, z];
      }),
      (t) => [r * (1 - 0.5 * t), r * (1 - 0.5 * t)],
      bone,
      { rings: 4, segments: 5 },
    );
  const ruff = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return ball(
      [
        Math.sin(a) * 0.135,
        0.115 + Math.cos(a) * 0.015,
        -0.01 - Math.cos(a) * 0.14,
      ],
      0.06,
    );
  });
  const toes = blend(
    0.02,
    ball([0, -0.12, -0.02], [0.045, 0.026, 0.055]),
    ...[-1, 0, 1].map((i) =>
      ball([i * 0.032, -0.125, -0.07 + Math.abs(i) * 0.012], 0.024),
    ),
  );
  return {
    torso: {
      at: [0, 0.31, 0.03],
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0], [0.95, 1.1, 0.95]),
        patch(body, [0, -0.2, -1], [0.72, 0.95], fluff, {
          rings: 5,
          segments: 24,
        }),
        skin(
          blend(0.03, ball([0, 0.12, -0.01], [0.15, 0.06, 0.15]), ...ruff),
          5,
          fluff,
          [0, 0.12, -0.01],
          [1, 0.5, 1],
        ),
      ),
    },
    head: {
      at: [0, 0.58, -0.03],
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.38, -1],
          (a) =>
            0.46 + 0.16 * Math.cos(a) ** 2 - 0.08 * Math.max(0, Math.sin(a)),
          fluff,
          { rings: 5, segments: 26 },
        ),
        ...both(cheek(head, [0.74, -0.3, -0.76], p, 0.2)),
        nose([0, -0.03, -0.232], [0.036, 0.026, 0.022], hex(0xf0708c)),
        smile(head, p.ink, -0.38, 0.24),
        // Two tiny round milk teeth.
        ...both(
          skin(
            ball([0.034, -0.106, -0.217], [0.012, 0.014, 0.01]),
            1,
            p.tooth,
            [0.034, -0.112, -0.215],
          ),
        ),
        // A swirl of fluff on the brow.
        ...[-1, 0, 1].map((i) =>
          sweep(
            [
              [i * 0.02, 0.2, -0.03],
              [i * 0.04, 0.24, -0.06],
              [i * 0.055, 0.235, -0.11],
            ],
            (t) => [0.026 * (1 - t * 0.7), 0.024 * (1 - t * 0.7)],
            fluff,
            { rings: 4, segments: 7 },
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.5, 0.1, -1],
      size: [0.066, 0.08],
      iris: hex(0x7a3f16),
      turn: 0.34,
    }),
    ear: {
      at: [0.14, 0.13, 0.02],
      geo: ear(0.27, 0.125, p.main, p.pink, {
        out: 0.5,
        bend: 0.03,
        inset: 0.74,
      }),
    },
    front: {
      at: [0.165, 0.43, 0.02],
      geo: fuse(
        skin(
          rod([0, 0.02, 0], [0, -0.17, -0.06], 0.05, 0.034),
          1,
          p.main,
          [0, -0.08, -0.03],
          [0.6, 1.2, 0.6],
        ),
        skin(
          ball([0, -0.185, -0.07], [0.036, 0.038, 0.04]),
          2,
          bone,
          [0, -0.185, -0.07],
        ),
      ),
    },
    sail: {
      at: [0, 0, 0],
      geo: fuse(
        sheet(outline, [-0.19, 0.06], 0.016, web, bow),
        sweep(
          [
            [0, 0.02, -0.02],
            [0, -0.09, -0.115],
            [0, ...wrist],
          ],
          () => [0.02, 0.02],
          bone,
          { rings: 6, segments: 7 },
        ),
        ...tips
          .slice(0, 3)
          .map((t) => finger([t[0] * 0.97, t[1] * 0.97], 0.015)),
      ),
    },
    hind: {
      at: [0.08, 0.14, 0.01],
      geo: fuse(
        skin(
          rod([0, 0.02, 0], [0, -0.09, 0], 0.056, 0.036),
          1,
          p.main,
          [0, -0.03, 0],
        ),
        skin(toes, 3, bone, [0, -0.12, -0.035], [1, 0.5, 1.2]),
      ),
    },
    tail: {
      at: [0, 0.2, 0.17],
      geo: sweep(
        [
          [0, 0, 0],
          [0, -0.02, 0.06],
          [0, 0.0, 0.11],
        ],
        (t) => [0.045 * (1 - 0.6 * t), 0.035 * (1 - 0.6 * t)],
        p.main,
        { rings: 4, segments: 8 },
      ),
    },
    fit: {
      head: { at: [0, 0.2, -0.01], tilt: 0, scale: 0.84 },
      phones: { at: [0, 0.22, 0], scale: 1.0 },
      // Over the tuft, and the band outside the fur.
      hats: {
        "party-hat": { at: [0, 0.215, -0.005], scale: 1.08 },
        "heart-boppers": { at: [0, 0.215, 0], scale: 1.06 },
      },
      back: { at: [0, 0.03, 0.172], tilt: Math.PI / 2, scale: 0.92 },
      hand: { at: [0, -0.17, -0.06], scale: 0.7 },
      foot: { at: [0, -0.105, -0.03], scale: 0.8 },
    },
    traits: {
      biped: true,
      lean: { run: -0.16, swim: -0.55, climb: -0.95, glide: -1.15 },
      float: 0.1,
      tailSway: 0.6,
      cadence: 1.25,
      earSwing: 0.55,
    },
  };
};
