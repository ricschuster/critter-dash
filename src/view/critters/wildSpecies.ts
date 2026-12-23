/**
 * Pig, cougar, lion and penguin (docs/design/11_playtest_wishes.md, section D).
 * Conventions as in species.ts.
 */
import {
  type Builder,
  FIT,
  FRONT,
  furry,
  HEAD,
  HIND,
  TAIL,
  TORSO,
  torsoShape,
  tucked,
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
  type Shape,
  skin,
  smooth,
  stroke,
  sweep,
  type V3,
} from "./sculpt";

/** A short oval drum along z with round edges: a snout. */
const drum = (c: V3, w: number, h: number, half: number, round: number) => {
  const shape: Shape = (p) => {
    const x = (p.x - c[0]) / w;
    const y = (p.y - c[1]) / h;
    const side = (Math.hypot(x, y) - 1) * Math.min(w, h) + round;
    const end = Math.abs(p.z - c[2]) - half + round;
    return (
      Math.min(Math.max(side, end), 0) +
      Math.hypot(Math.max(side, 0), Math.max(end, 0)) -
      round
    );
  };
  return shape;
};

/** Balls in a ring round the z axis. */
const ringOf = (
  n: number,
  [rx, ry]: [number, number],
  z: number,
  size: V3,
  from = 0,
  y0 = 0,
): Shape[] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (i / n) * Math.PI * 2;
    return ball([Math.cos(a) * rx, y0 + Math.sin(a) * ry, z], size);
  });

export const pig: Builder = (p) => {
  const body = torsoShape(0.215, 0.205, 0.26);
  const head = blend(
    0.09,
    ball([0, 0.01, 0.01], [0.235, 0.21, 0.205]),
    ...pair((s) => ball([s * 0.12, -0.08, -0.05], [0.125, 0.105, 0.12])),
    ball([0, -0.055, -0.17], [0.105, 0.085, 0.08]),
  );
  const rose = mix(p.main, hex(0xf0507e), 0.42);
  const deep = mix(p.main, hex(0x8f2348), 0.72);
  const pale = mix(p.main, hex(0xfff2ee), 0.6);
  const mid: V3 = [0, -0.045, -0.25];
  const snout = drum(mid, 0.098, 0.076, 0.045, 0.024);
  // One and a bit turns about an axis that points at the race camera.
  const curl = Array.from({ length: 13 }, (_, i): V3 => {
    const a = (i / 12) * Math.PI * 2 * 1.2;
    const r = 0.078 * (1 - 0.25 * (i / 12));
    const x = Math.sin(a) * r;
    const up = 0.07 - Math.cos(a) * r;
    const out = 0.03 + i * 0.0125;
    const tilt = 0.6;
    return [
      x,
      up * Math.cos(tilt) + out * Math.sin(tilt),
      out * Math.cos(tilt) - up * Math.sin(tilt) + 0.03,
    ];
  });
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.45, -1], [0.7, 0.95], pale, { lift: 0.012 }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        ...both(
          patch(
            head,
            [0.78, -0.3, -0.74],
            [0.2, 0.15],
            mix(p.main, hex(0xff4f78), 0.5),
            { lift: 0.0075, rings: 3, segments: 14 },
          ),
        ),
        skin(snout, 5, rose, mid, [1, 0.8, 0.7]),
        ...both(
          patch(snout, [0.42, 0.02, -0.55], [0.15, 0.27], deep, {
            from: [0, -0.045, -0.23],
            lift: 0.004,
            rings: 3,
            segments: 14,
          }),
        ),
        // A broad grin under the snout.
        stroke(
          head,
          [
            [-0.5, -0.62, -1],
            [-0.3, -0.78, -1],
            [0, -0.86, -1],
            [0.3, -0.78, -1],
            [0.5, -0.62, -1],
          ],
          0.0085,
          deep,
          [0, 0, 0],
          10,
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.56, 0.2, -1],
      size: [0.056, 0.07],
      iris: hex(0x4a6fb0),
      turn: 0.38,
    }),
    // A big triangle that folds over forward; its fold shows from behind.
    ear: {
      at: [0.14, 0.14, 0.0],
      geo: place(
        fuse(
          sweep(
            [
              [0, -0.02, 0.01],
              [0.02, 0.085, 0.01],
              [0.045, 0.115, -0.055],
              [0.06, 0.055, -0.125],
              [0.066, -0.005, -0.15],
            ],
            (t) => [0.098 * (1 - t ** 1.7) + 0.014, 0.03 - 0.014 * t],
            (t) => mix(p.main, rose, smooth(0.35, 0.9, t)),
            { rings: 10, segments: 12, cap: 0.7 },
          ),
        ),
        [0, 0, 0],
        [0, -0.25, -0.3],
      ),
    },
    front: {
      at: FRONT,
      geo: leg(0.18, p.main, rose, {
        toes: false,
        r: 0.07,
        pawSize: [0.07, 0.046, 0.076],
      }),
    },
    hind: {
      at: HIND,
      geo: leg(0.18, p.main, rose, {
        toes: false,
        r: 0.074,
        pawSize: [0.072, 0.046, 0.078],
      }),
    },
    tail: {
      at: [0, 0.3, 0.335],
      geo: sweep(
        [[0, 0, -0.03], ...curl],
        (t) => {
          const r = 0.037 - 0.012 * t;
          return [r, r];
        },
        rose,
        { rings: 24, segments: 8 },
      ),
    },
    fit: {
      ...FIT,
      back: { ...FIT.back, at: [0, 0.205, 0.04] },
      hand: { ...FIT.hand, scale: 0.94 },
      foot: { ...FIT.foot, scale: 0.94 },
      head: { at: [0, 0.2, 0.0], tilt: 0, scale: 0.92 },
      phones: { at: [0, 0.215, 0.01], scale: 1.04 },
    },
    traits: { tailRest: 0, tailSway: 1.1, earSwing: 0.55, cadence: 1.12 },
  };
};

export const cougar: Builder = (p) => {
  const body = torsoShape(0.172, 0.168, 0.265);
  const head = blend(
    0.08,
    ball([0, 0.01, 0.01], [0.235, 0.2, 0.2]),
    ...pair((s) => ball([s * 0.15, -0.065, -0.03], [0.105, 0.09, 0.105])),
    // Two round whisker cushions and a chin.
    ...pair((s) => ball([s * 0.05, -0.07, -0.18], [0.07, 0.056, 0.062])),
    ball([0, -0.115, -0.15], [0.055, 0.045, 0.055]),
  );
  const pale = mix(p.main, hex(0xffffff), 0.92);
  const sock = mix(p.main, pale, 0.45);
  const cocoa = mix(p.dark, hex(0x40241c), 0.72);
  const tail: V3[] = [
    [0, 0, 0],
    [0, -0.02, 0.14],
    [0, 0.02, 0.29],
    [0, 0.15, 0.41],
    [0, 0.32, 0.43],
    [0, 0.44, 0.36],
  ];
  const round = (t: number): [number, number] => {
    const r = 0.047 + 0.016 * smooth(0.45, 0.9, t);
    return [r, r];
  };
  const joint: V3 = [0, 0.035, 0.31];
  const rope = (span: [number, number], rings: number) =>
    sweep(
      tail,
      span[0] ? round : tucked(round),
      (t) => (t > 0.8 ? cocoa : p.main),
      { span, rings, segments: 12, crisp: true },
    );
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.85, 0.8, 1.15]),
        patch(body, [0, -0.35, -1], [0.62, 0.9], pale, { lift: 0.012 }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.46, -1],
          (a) => 0.36 + 0.14 * Math.cos(a) ** 2,
          pale,
          { rings: 6, segments: 28 },
        ),
        ...both(
          fuse(
            // Pale brows, and the dark mark beside the muzzle.
            patch(head, [0.36, 0.52, -1], [0.13, 0.09], pale, {
              rings: 3,
              segments: 16,
            }),
            patch(head, [0.5, -0.27, -1], [0.05, 0.13], cocoa, {
              rings: 3,
              segments: 14,
              lift: 0.008,
            }),
            cheek(head, [0.84, -0.3, -0.7], p, 0.17),
            ...[-1, 0, 1].map((i) =>
              sweep(
                [
                  [0.1, -0.066 + i * 0.016, -0.2],
                  [0.17, -0.06 + i * 0.03, -0.207],
                  [0.235, -0.068 + i * 0.046, -0.19],
                ],
                (t) => [0.0055 - 0.003 * t, 0.0055 - 0.003 * t],
                p.white,
                { rings: 4, segments: 4 },
              ),
            ),
          ),
        ),
        nose([0, -0.03, -0.238], [0.04, 0.026, 0.022], hex(0xe8707f)),
        smile(head, p.ink, -0.45, 0.2),
      ),
    },
    eyes: eyes(head, {
      dir: [0.54, 0.12, -1],
      size: [0.06, 0.07],
      iris: hex(0x4fae5a),
      turn: 0.36,
    }),
    ear: {
      at: [0.15, 0.13, 0.02],
      geo: ear(0.135, 0.088, cocoa, p.pink, {
        out: 0.42,
        round: true,
        inset: 0.68,
      }),
    },
    front: { at: FRONT, geo: leg(0.18, p.main, sock, { r: 0.07 }) },
    hind: { at: HIND, geo: leg(0.18, p.main, sock, { r: 0.074 }) },
    tail: { at: TAIL, geo: rope([0, 0.45], 7) },
    tip: {
      at: joint,
      geo: place(rope([0.42, 1], 12), [-joint[0], -joint[1], -joint[2]]),
    },
    fit: { ...FIT, head: { at: [0, 0.185, -0.01], tilt: 0, scale: 0.92 } },
    traits: { tailRest: 0, tailSway: 1.5, earSwing: 0.5 },
  };
};

export const lion: Builder = (p) => {
  const body = torsoShape(0.185, 0.18, 0.25);
  const head = blend(
    0.08,
    ball([0, 0.0, -0.01], [0.225, 0.2, 0.2]),
    ...pair((s) => ball([s * 0.12, -0.07, -0.06], [0.11, 0.095, 0.11])),
    ...pair((s) => ball([s * 0.052, -0.075, -0.19], [0.074, 0.06, 0.062])),
    ball([0, -0.13, -0.155], [0.06, 0.045, 0.055]),
  );
  // Big soft locks in two rows round the face and a full back of the head.
  const mane = blend(
    0.035,
    ball([0, -0.01, 0.07], [0.27, 0.25, 0.18]),
    ...ringOf(11, [0.262, 0.238], 0.0, [0.082, 0.082, 0.085], Math.PI / 2),
    ...ringOf(9, [0.195, 0.18], 0.145, [0.085, 0.085, 0.08], -Math.PI / 2),
    ball([0, -0.01, 0.215], 0.075),
  );
  const auburn = mix(p.main, hex(0x7d300c), 0.74);
  const glow = mix(p.main, hex(0xc85c1a), 0.62);
  const pale = mix(p.main, hex(0xfffaf0), 0.88);
  const tail: V3[] = [
    [0, 0, 0],
    [0, 0.0, 0.13],
    [0, 0.07, 0.26],
    [0, 0.21, 0.34],
    [0, 0.35, 0.34],
  ];
  const thin = (): [number, number] => [0.033, 0.033];
  const joint: V3 = [0, 0.055, 0.24];
  const rope = (span: [number, number], rings: number) =>
    sweep(tail, span[0] ? thin : tucked(thin), p.main, {
      span,
      rings,
      segments: 10,
    });
  const tuft = blend(
    0.03,
    ball([0, 0.37, 0.34], [0.07, 0.075, 0.07]),
    ...ringOf(5, [0.045, 0.03], 0.34, [0.045, 0.05, 0.05], 0.3, 0.36),
    ball([0, 0.45, 0.325], [0.04, 0.055, 0.04]),
  );
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.45, -1], [0.62, 0.9], pale, { lift: 0.012 }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        skin(
          mane,
          9,
          (q) =>
            mix(
              glow,
              auburn,
              smooth(0.23, 0.33, Math.hypot(q.x, q.y * 1.08, q.z * 0.9)),
            ),
          [0, 0, 0.05],
          [1, 1, 0.8],
        ),
        patch(
          head,
          [0, -0.5, -1],
          (a) => 0.36 + 0.16 * Math.cos(a) ** 2,
          pale,
          { rings: 6, segments: 28 },
        ),
        ...both(
          fuse(
            patch(head, [0.36, 0.5, -1], [0.13, 0.08], pale, {
              rings: 3,
              segments: 16,
            }),
            cheek(head, [0.74, -0.24, -0.8], p, 0.17),
          ),
        ),
        nose([0, -0.03, -0.25], [0.048, 0.03, 0.024], hex(0x9a4438)),
        smile(head, p.ink, -0.47, 0.22),
      ),
    },
    eyes: eyes(head, {
      dir: [0.5, 0.11, -1],
      size: [0.058, 0.07],
      iris: hex(0x8a4a10),
      turn: 0.32,
    }),
    ear: {
      at: [0.235, 0.15, -0.055],
      geo: ear(0.115, 0.082, p.main, pale, {
        out: 0.95,
        round: true,
        inset: 0.66,
      }),
    },
    front: { at: FRONT, geo: leg(0.18, p.main, p.main, { r: 0.076 }) },
    hind: { at: HIND, geo: leg(0.18, p.main, p.main, { r: 0.078 }) },
    tail: { at: TAIL, geo: rope([0, 0.45], 6) },
    tip: {
      at: joint,
      geo: place(
        fuse(
          rope([0.42, 1], 7),
          skin(tuft, 4, auburn, [0, 0.37, 0.34], [1, 1.3, 1]),
        ),
        [-joint[0], -joint[1], -joint[2]],
      ),
    },
    fit: {
      ...FIT,
      head: { at: [0, 0.285, 0.0], tilt: 0, scale: 1 },
      phones: { at: [0, 0.27, 0.0], scale: 1.36 },
      // Its band lies round the whole mane.
      hats: {
        "heart-boppers": { at: [0, 0.3, 0.02], scale: 1.4 },
        "wizard-hat": { at: [0, 0.315, 0.0] },
      },
    },
    traits: { tailRest: 0, tailSway: 1.2, earSwing: 0.3, cadence: 0.95 },
  };
};

export const penguin: Builder = (p) => {
  const body = blend(
    0.12,
    ball([0, -0.045, 0], [0.225, 0.225, 0.205]),
    ball([0, 0.14, -0.01], [0.165, 0.15, 0.15]),
  );
  const head = blend(
    0.08,
    ball([0, 0.01, 0], [0.22, 0.205, 0.205]),
    ...pair((s) => ball([s * 0.09, -0.06, -0.06], [0.12, 0.1, 0.11])),
  );
  const orange = hex(0xff8a1f);
  const gold = hex(0xffc83a);
  // A cool shine, as the usual warm one turns black fur grey.
  const shine = mix(p.main, hex(0x7f8aa8), 0.13);
  const coat = (q: { y: number }) => mix(p.main, shine, smooth(0, 0.22, q.y));
  const snow = mix(p.main, hex(0xffffff), 0.96);
  const wing = blend(
    0.05,
    ball([0.03, -0.12, 0.0], [0.038, 0.17, 0.09]),
    ball([0.065, -0.25, 0.015], [0.03, 0.09, 0.06]),
  );
  const webbed = blend(
    0.03,
    ball([0, -0.1, -0.03], [0.075, 0.032, 0.085]),
    ...[-1, 0, 1].map((i) =>
      ball(
        [i * 0.056, -0.105, -0.11 + Math.abs(i) * 0.018],
        [0.034, 0.026, 0.05],
      ),
    ),
  );
  return {
    torso: {
      at: [0, 0.31, 0.03],
      geo: fuse(
        skin(body, 6, coat, [0, 0, 0], [0.95, 1.1, 0.95]),
        patch(body, [0, -0.12, -1], [0.98, 1.15], snow, {
          rings: 6,
          segments: 28,
          lift: 0.008,
        }),
      ),
    },
    head: {
      at: [0, 0.6, -0.02],
      geo: fuse(
        skin(head, 6, coat),
        // Two white cheeks that meet under a dark peak: a heart of a face.
        ...both(
          patch(head, [0.44, -0.1, -1], (a) => 0.5 + 0.06 * Math.sin(a), snow, {
            rings: 5,
            segments: 26,
          }),
        ),
        // Golden patches that reach round to the back of the neck.
        ...both(
          patch(head, [0.9, -0.2, 0.8], [0.46, 0.3], gold, {
            rings: 4,
            segments: 22,
            lift: 0.007,
          }),
        ),
        ...both(cheek(head, [0.74, -0.42, -0.86], p, 0.17)),
        // A short plump beak.
        sweep(
          [
            [0, -0.045, -0.16],
            [0, -0.05, -0.235],
            [0, -0.065, -0.3],
          ],
          (t) => [0.066 * (1 - t * 0.68), 0.05 * (1 - t * 0.66)],
          orange,
          { rings: 6, segments: 12 },
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.48, 0.12, -1],
      size: [0.058, 0.072],
      iris: hex(0x4a3324),
      turn: 0.34,
    }),
    front: {
      at: [0.185, 0.43, 0.02],
      geo: fuse(
        skin(
          wing,
          4,
          // A white edge along the back, for the camera behind.
          (q) =>
            mix(p.main, snow, smooth(0.052, 0.062, q.z - 0.06 * (q.y + 0.15))),
          [0.035, -0.15, 0.005],
          [0.4, 1.3, 0.7],
        ),
        patch(wing, [-1, 0, 0], [0.95, 0.95], snow, {
          from: [0.035, -0.14, 0.005],
        }),
      ),
    },
    hind: {
      at: [0.105, 0.13, 0.0],
      geo: fuse(
        skin(
          rod([0, 0.02, 0], [0, -0.08, 0], 0.045, 0.036),
          1,
          orange,
          [0, -0.03, 0],
        ),
        skin(webbed, 4, orange, [0, -0.1, -0.04], [1, 0.4, 1.2]),
      ),
    },
    tail: {
      at: [0, 0.17, 0.2],
      geo: sweep(
        [
          [0, 0, -0.02],
          [0, -0.01, 0.06],
          [0, 0.01, 0.13],
        ],
        (t) => [0.075 * (1 - 0.65 * t), 0.04 * (1 - 0.6 * t)],
        p.main,
        { rings: 5, segments: 10 },
      ),
    },
    fit: {
      head: { at: [0, 0.19, 0.0], tilt: 0, scale: 0.89 },
      back: { at: [0, 0.02, 0.2], tilt: Math.PI / 2, scale: 0.95 },
      hand: { at: [0.06, -0.24, 0.01], scale: 0.85 },
      foot: { at: [0, -0.085, -0.035], scale: 0.95 },
    },
    traits: {
      biped: true,
      lean: { run: -0.08, swim: -0.8, climb: -0.95, glide: -1.15 },
      float: 0.1,
      tailSway: 0.8,
      cadence: 1.4,
      bounce: 0.75,
    },
  };
};
