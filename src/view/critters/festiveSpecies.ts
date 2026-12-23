/**
 * The friends of the festivals: reindeer, easter bunny and spider
 * (docs/design/11_playtest_wishes.md, section D). Conventions as in species.ts.
 */
import { type BufferGeometry, TorusGeometry } from "three";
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
  quills,
  skin,
  smooth,
  spread,
  stroke,
  sweep,
  type V3,
} from "./sculpt";
import { bead, tint } from "./wearKit";

type Colour = ReturnType<typeof hex>;

export const reindeer: Builder = (p) => {
  const body = torsoShape(0.166, 0.17, 0.24);
  const head = blend(
    0.08,
    ball([0, 0.03, 0.02], [0.215, 0.195, 0.195]),
    ...pair((s) => ball([s * 0.09, -0.06, -0.06], [0.115, 0.1, 0.115])),
    // A long soft muzzle, broad at its end.
    ball([0, -0.075, -0.17], [0.108, 0.085, 0.1]),
    ball([0, -0.08, -0.225], [0.092, 0.07, 0.065]),
  );
  const cream = mix(p.cream, hex(0xfffaf0), 0.5);
  const velvet = hex(0xe3bd8c);
  const horn = hex(0xf6dfb6);
  const hoof = hex(0x4a3028);
  const ribbon = hex(0xe23b45);
  const gold = hex(0xffc93a);
  // The ruff: a thick bib of lumps, high at the nape and low on the chest.
  const ruff = blend(
    0.035,
    ball([0, 0.06, -0.17], [0.16, 0.14, 0.105]),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + Math.PI / 2;
      return ball(
        [Math.cos(a) * 0.142, 0.05 + Math.sin(a) * 0.125, -0.17],
        0.062,
      );
    }),
    ball([0, -0.03, -0.24], [0.1, 0.1, 0.065]),
    ball([0, -0.12, -0.215], [0.06, 0.065, 0.05]),
  );
  const branch = (path: V3[], from: number, to: number, rings = 5) =>
    sweep(
      path,
      (t) => {
        const r = from + (to - from) * t;
        return [r, r];
      },
      (t) => mix(velvet, horn, smooth(0.3, 1, t)),
      { rings, segments: 8 },
    );
  // Out first and then up, so that a hat has room between them.
  const antler = fuse(
    branch(
      [
        [0.105, 0.16, 0.02],
        [0.19, 0.24, 0.04],
        [0.255, 0.35, 0.05],
        [0.235, 0.475, 0.02],
      ],
      0.036,
      0.03,
      8,
    ),
    branch(
      [
        [0.2, 0.255, 0.04],
        [0.235, 0.29, -0.03],
        [0.235, 0.355, -0.075],
      ],
      0.03,
      0.027,
    ),
    branch(
      [
        [0.25, 0.345, 0.05],
        [0.315, 0.375, 0.06],
        [0.35, 0.44, 0.05],
      ],
      0.029,
      0.026,
    ),
  );
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        // The white rump, the sign of a reindeer from behind.
        patch(
          body,
          [0, 0.2, 1],
          (a) => 0.56 + 0.1 * Math.cos(2 * a + Math.PI),
          cream,
          { from: [0, 0, 0.06], rings: 4, segments: 24, lift: 0.008 },
        ),
        // Three pale snow dots on each side of the back.
        ...both(
          fuse(
            ...(
              [
                [0.5, 1, 0.05, 0.12],
                [0.72, 0.8, 0.55, 0.13],
                [0.95, 0.5, 0.1, 0.11],
              ] as const
            ).map(([x, y, z, r]) =>
              patch(body, [x, y, z], [r, r], cream, {
                rings: 2,
                segments: 12,
                lift: 0.005,
              }),
            ),
          ),
        ),
        skin(ruff, 5, cream, [0, 0.02, -0.17], [1, 1, 0.7]),
        // A red ribbon low on the ruff, and its bell.
        tint(
          new TorusGeometry(0.17, 0.019, 5, 22)
            .scale(1, 0.92, 1.5)
            .rotateX(-0.5)
            .translate(0, 0.06, -0.2),
          ribbon,
        ),
        bead([0, -0.1, -0.335], [0.046, 0.046, 0.044], gold, 2),
        bead([0, -0.128, -0.335], [0.055, 0.015, 0.052], hex(0xffdf7a), 1),
        bead([0, -0.15, -0.337], 0.015, hoof, 0),
        ...both(bead([0.05, -0.052, -0.325], [0.05, 0.031, 0.02], ribbon, 1)),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.4, -1],
          (a) => 0.44 + 0.1 * Math.cos(a) ** 2,
          cream,
          { rings: 6, segments: 26, lift: 0.006 },
        ),
        ...both(cheek(head, [0.8, -0.32, -0.8], p, 0.17)),
        nose([0, -0.04, -0.285], [0.052, 0.036, 0.026], hex(0x5a3a34)),
        smile(head, p.ink, -0.45, 0.2),
        // A soft forelock.
        ...[-1, 0, 1].map((i) =>
          sweep(
            [
              [i * 0.02, 0.15, -0.115],
              [i * 0.045, 0.165, -0.17],
              [i * 0.06, 0.115, -0.2],
            ],
            (t) => [0.04 * (1.1 - t), 0.03 * (1.1 - t)],
            p.light,
            { rings: 4, segments: 6 },
          ),
        ),
        ...both(antler),
      ),
    },
    eyes: eyes(head, {
      dir: [0.6, 0.22, -1],
      size: [0.06, 0.077],
      iris: hex(0x6a3f1e),
      turn: 0.38,
    }),
    ear: {
      at: [0.185, 0.075, 0.03],
      geo: ear(0.17, 0.056, p.main, mix(cream, p.pink, 0.35), {
        out: 1.55,
        bend: -0.02,
      }),
    },
    front: {
      at: FRONT,
      geo: fuse(
        leg(0.18, p.main, hoof, {
          toes: false,
          r: 0.06,
          pawSize: [0.066, 0.046, 0.074],
        }),
        bead([0, -0.095, -0.006], [0.062, 0.026, 0.064], cream, 1),
      ),
    },
    hind: {
      at: HIND,
      geo: fuse(
        leg(0.18, p.main, hoof, {
          toes: false,
          r: 0.064,
          pawSize: [0.066, 0.046, 0.074],
        }),
        bead([0, -0.095, -0.006], [0.063, 0.026, 0.065], cream, 1),
      ),
    },
    tail: {
      at: [0, 0.35, 0.33],
      geo: sweep(
        [
          [0, 0, 0],
          [0, 0.05, 0.06],
          [0, 0.125, 0.075],
        ],
        (t) => [0.056 * (1 - t * 0.5), 0.046 * (1 - t * 0.5)],
        hex(0xffffff),
        { rings: 6, segments: 10 },
      ),
    },
    fit: {
      ...FIT,
      hand: { ...FIT.hand, scale: 0.9 },
      foot: { ...FIT.foot, scale: 0.9 },
      head: { at: [0, 0.215, 0.0], tilt: 0, scale: 0.76 },
      phones: { at: [0, 0.2, 0.02], scale: 0.86 },
    },
    traits: { tailRest: 0.1, tailSway: 0.9, earSwing: 0.7, bounce: 1.15 },
  };
};

export const easterBunny: Builder = (p) => {
  // Round like an egg.
  const body = blend(
    0.12,
    ball([0, 0.0, 0.05], [0.205, 0.195, 0.235]),
    ball([0, 0.05, -0.13], [0.145, 0.15, 0.135]),
  );
  const head = blend(
    0.08,
    ball([0, 0.01, 0.01], [0.24, 0.212, 0.212]),
    ...pair((s) => ball([s * 0.125, -0.08, -0.06], [0.125, 0.105, 0.12])),
    ...pair((s) => ball([s * 0.04, -0.07, -0.19], [0.058, 0.048, 0.05])),
  );
  const pink = hex(0xff9ec4);
  const mint = hex(0x7fdcc0);
  const lilac = hex(0xb9a0f2);
  const lemon = hex(0xffd65c);
  const inner = hex(0xffb3c6);
  const middle: V3 = [0, 0, 0.05];
  /** A painted line over the back, from flank to flank; `wave` makes it zig. */
  const line = (z: number, wave: number, colour: Colour, width: number) => {
    const n = wave ? 19 : 9;
    return stroke(
      body,
      Array.from({ length: n }, (_, i): V3 => {
        const a = -0.35 + (i / (n - 1)) * (Math.PI + 0.7);
        return [
          Math.cos(a),
          Math.sin(a),
          z + (wave ? (i % 2 ? wave : -wave) : 0),
        ];
      }),
      width,
      colour,
      middle,
      wave ? 38 : 18,
    );
  };
  const dot = (a: number, z: number, colour: Colour) =>
    patch(body, [Math.cos(a), Math.sin(a), z], [0.1, 0.1], colour, {
      from: middle,
      rings: 2,
      segments: 12,
      lift: 0.007,
    });
  const puff = blend(
    0.022,
    ball([0, 0, 0.06], 0.1),
    ...spread(16).map(([x, y, z]) =>
      ball([x * 0.09, y * 0.09, 0.07 + z * 0.085], 0.044),
    ),
  );
  const width = 0.082;
  const lop = (t: number) => {
    const k = 0.62 + 0.5 * smooth(0, 0.6, t) - 0.3 * smooth(0.8, 1, t);
    return width * k;
  };
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 6, furry(p), [0, 0, 0.03], [0.9, 0.85, 1.1]),
        patch(body, [0, -0.25, -1], [0.62, 0.8], hex(0xffffff), {
          lift: 0.012,
        }),
        line(-0.42, 0, mint, 0.0145),
        line(0.1, 0.1, pink, 0.0145),
        line(0.62, 0, lilac, 0.0145),
        ...[0.12, 0.3, 0.5, 0.7, 0.88].map((k, i) =>
          dot(k * Math.PI, -0.16, i % 2 ? lilac : lemon),
        ),
        ...[0.12, 0.3, 0.5, 0.7, 0.88].map((k, i) =>
          dot(k * Math.PI, 0.36, i % 2 ? lemon : mint),
        ),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        // One lilac patch, under the ear that stands.
        patch(
          head,
          [0.6, 0.2, -1],
          (a) => 0.36 + 0.05 * Math.sin(3 * a),
          mix(lilac, hex(0xffffff), 0.35),
          { rings: 4, segments: 22, lift: 0.004 },
        ),
        ...both(cheek(head, [0.78, -0.34, -0.8], p, 0.21)),
        nose([0, -0.035, -0.24], [0.034, 0.024, 0.02], hex(0xf0708c)),
        smile(head, p.ink, -0.4, 0.22),
        skin(
          ball([0, -0.118, -0.226], [0.027, 0.026, 0.012]),
          2,
          p.tooth,
          [0, -0.118, -0.226],
        ),
        // Fluff between the ears.
        ...[-1, 0, 1].map((i) =>
          sweep(
            [
              [i * 0.018, 0.185, -0.06],
              [i * 0.04, 0.24, -0.1],
              [i * 0.065, 0.235, -0.155],
            ],
            (t) => [0.034 * (1.1 - t), 0.034 * (1.1 - t)],
            p.main,
            { rings: 4, segments: 7 },
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.54, 0.08, -1],
      size: [0.066, 0.084],
      iris: hex(0x4a78b8),
      turn: 0.36,
    }),
    ear: {
      at: [0.095, 0.165, 0.035],
      geo: ear(0.33, width, p.main, inner, {
        lean: 0.16,
        out: 0.16,
        bend: 0.03,
        round: true,
        inset: 0.66,
      }),
    },
    // Up, over and down beside the cheek.
    leftEar: {
      at: [0.105, 0.16, 0.035],
      geo: place(
        fuse(
          sweep(
            [
              [0, -0.01, 0],
              [0, 0.1, 0],
              [0, 0.165, -0.05],
              [0, 0.14, -0.13],
              [0, 0.04, -0.175],
              [0, -0.07, -0.18],
            ],
            (t) => [lop(t), 0.032],
            p.main,
            { rings: 14, segments: 10, cap: 0.7 },
          ),
          // The pink lining shows where it turns over.
          sweep(
            [
              [0, 0.02, -0.022],
              [0, 0.085, -0.03],
              [0, 0.12, -0.06],
            ],
            (t) => [0.05, 0.02 * (1 - 0.4 * t)],
            inner,
            { rings: 4, segments: 6 },
          ),
        ),
        [0, 0, 0],
        [0, -1.15, 0],
      ),
    },
    front: {
      at: FRONT,
      geo: leg(0.18, p.main, hex(0xffffff), { r: 0.066 }),
    },
    hind: {
      at: HIND,
      geo: leg(0.18, p.main, hex(0xffffff), {
        r: 0.072,
        pawSize: [0.086, 0.047, 0.145],
      }),
    },
    tail: {
      at: [0, 0.33, 0.34],
      geo: skin(puff, 7, hex(0xffffff), [0, 0, 0.065]),
    },
    fit: {
      ...FIT,
      head: { at: [0, 0.2, -0.05], tilt: 0, scale: 0.8 },
      phones: { at: [0, 0.185, 0], scale: 0.94 },
      back: { at: [0, 0.2, 0.04], tilt: 0, scale: 1 },
    },
    traits: {
      tailRest: 0.15,
      tailSway: 0.6,
      earSwing: 0.7,
      bounce: 1.35,
      jelly: 0.1,
    },
  };
};

/** The edge of a plump heart, as an angle for `patch`. */
const heartEdge = (size: number) => (a: number) => {
  const inside = (r: number) => {
    const x = Math.abs(Math.cos(a) * r);
    const y = Math.sin(a) * r;
    return (
      Math.hypot(x - 0.42, y - 0.32) < 0.5 ||
      (y < 0.05 && y > -0.95 && x < (y + 0.95) * 0.86)
    );
  };
  let r = 0.2;
  while (r < 1.2 && inside(r)) r += 0.01;
  return r * size;
};

export const spider: Builder = (p) => {
  const body = ball([0, 0, 0], [0.24, 0.222, 0.235]);
  const head = blend(
    0.1,
    ball([0, 0.02, 0.01], [0.252, 0.215, 0.215]),
    ...pair((s) => ball([s * 0.11, -0.08, -0.05], [0.13, 0.1, 0.13])),
  );
  const pale = mix(p.main, hex(0xffffff), 0.62);
  const down = mix(p.main, hex(0x6a3fa0), 0.3);
  const heart = hex(0xff7fae);
  const sockA = hex(0xffd95a);
  const sockB = hex(0x3fc7c0);
  const heartAt: V3 = [0, 0.75, 1];
  const fuzz = (t: number) => mix(p.main, pale, 0.5 * t);
  const length = Math.hypot(...heartAt);
  const reach = 0.205;
  /** Up over a soft round knee and down into a striped sock. */
  const limb = (yaw: number): BufferGeometry => {
    const path: V3[] = (
      [
        [0, 0],
        [0.075, 0.032],
        [0.15, 0.012],
        [0.19, -0.05],
        [0.2, -0.105],
        [reach, -0.16],
      ] as const
    ).map(([out, y]): V3 => [0, y, out]);
    const turn: V3 = [0, Math.PI - yaw, 0];
    return place(
      fuse(
        sweep(
          path,
          (t) => {
            const r = t < 0.5 ? 0.047 : 0.053;
            return [r, r];
          },
          (t) =>
            t < 0.5 ? p.main : Math.floor((t - 0.5) * 10) % 2 ? sockB : sockA,
          { rings: 10, segments: 7, crisp: true },
        ),
        // The foot of the sock, toe outwards.
        bead([0, -0.165, reach + 0.02], [0.06, 0.042, 0.076], sockB, 1),
        bead([0, -0.164, reach + 0.064], [0.048, 0.036, 0.038], sockA, 1),
      ),
      [0, 0, 0],
      turn,
    );
  };
  const degrees = Math.PI / 180;
  const foot = (yaw: number): V3 => [
    Math.sin(yaw * degrees) * (reach + 0.02),
    -0.162,
    -Math.cos(yaw * degrees) * (reach + 0.02),
  ];
  const legs = (a: number, b: number) =>
    fuse(limb(a * degrees), limb(b * degrees));
  return {
    torso: {
      at: [0, 0.3, 0.155],
      geo: fuse(
        skin(body, 5, (q) =>
          q.y < 0
            ? mix(p.main, down, smooth(0, 0.18, -q.y))
            : furry(p, 0.22)(q),
        ),
        // Short soft fuzz all round, but not on the heart.
        quills(
          body,
          spread(84)
            .filter(([x, y, z]) => {
              const near = (y * heartAt[1] + z * heartAt[2]) / length;
              return near < 0.78 && z > -0.45 && Math.abs(x) + y > -0.5;
            })
            .map((dir) => ({ dir, length: 0.085, radius: 0.045 })),
          [0, 0.1, 0.5],
          fuzz,
        ),
        patch(body, heartAt, heartEdge(0.66), hex(0xffffff), {
          rings: 5,
          segments: 40,
          lift: 0.006,
        }),
        patch(body, heartAt, heartEdge(0.53), heart, {
          rings: 5,
          segments: 40,
          lift: 0.013,
        }),
      ),
    },
    head: {
      at: [0, 0.46, -0.155],
      geo: fuse(
        skin(head, 6, furry(p)),
        // A pale face, soft as a cuddly toy.
        patch(
          head,
          [0, -0.25, -1],
          (a) => 0.62 + 0.16 * Math.cos(a) ** 2,
          pale,
          { rings: 6, segments: 32, lift: 0.004 },
        ),
        ...both(cheek(head, [0.78, -0.36, -0.86], p, 0.19)),
        // Two freckles that are small eyes, if one looks well.
        ...both(
          fuse(
            patch(head, [0.24, 0.62, -1], [0.06, 0.065], p.deep, {
              rings: 2,
              segments: 12,
              lift: 0.006,
            }),
            patch(head, [0.225, 0.645, -1], [0.026, 0.026], hex(0xffffff), {
              rings: 1,
              segments: 8,
              lift: 0.009,
            }),
          ),
        ),
        stroke(
          head,
          [
            [-0.26, -0.34, -1],
            [-0.14, -0.46, -1],
            [0, -0.5, -1],
            [0.14, -0.46, -1],
            [0.26, -0.34, -1],
          ],
          0.0085,
          p.ink,
          [0, 0, 0],
          10,
        ),
        // A soft tuft on the crown.
        ...[-1, 0, 1].map((i) =>
          sweep(
            [
              [i * 0.02, 0.2, -0.05],
              [i * 0.045, 0.255 - 0.01 * Math.abs(i), -0.09],
              [i * 0.08, 0.235 - 0.01 * Math.abs(i), -0.15],
            ],
            (t) => [0.034 * (1.15 - t), 0.034 * (1.15 - t)],
            fuzz(0.5),
            { rings: 4, segments: 7 },
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.46, 0.04, -1],
      size: [0.078, 0.094],
      iris: hex(0x3f7fd0),
      turn: 0.32,
    }),
    front: { at: [0.13, 0.205, -0.05], geo: legs(32, 74) },
    hind: { at: [0.13, 0.205, 0.12], geo: legs(104, 146) },
    fit: {
      head: { at: [0, 0.215, 0.0], tilt: 0, scale: 0.96 },
      phones: { at: [0, 0.225, 0.015], scale: 1.1 },
      back: { at: [0, 0.218, 0.04], tilt: 0.2, scale: 0.95 },
      hand: { at: foot(32), scale: 0.68 },
      hand2: { at: foot(74), scale: 0.68 },
      foot: { at: foot(146), scale: 0.68 },
      foot2: { at: foot(104), scale: 0.68 },
    },
    traits: {
      limbs: 0.45,
      gallop: 0.3,
      jelly: 0.14,
      cadence: 1.3,
      bounce: 0.9,
      float: 0.08,
    },
  };
};
