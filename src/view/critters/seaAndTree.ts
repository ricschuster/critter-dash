/**
 * Monkey, seal and octopus (docs/design/11_playtest_wishes.md, section D).
 * Conventions as in species.ts.
 */
import type { BufferGeometry } from "three";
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
  on,
  pair,
  patch,
  place,
  skin,
  smooth,
  sweep,
  type V3,
} from "./sculpt";

export const monkey: Builder = (p) => {
  const body = torsoShape(0.168, 0.17, 0.235);
  const head = blend(
    0.08,
    ball([0, 0.02, 0.01], [0.228, 0.205, 0.2]),
    ...pair((s) => ball([s * 0.1, -0.08, -0.07], [0.12, 0.095, 0.115])),
    // A wide soft muzzle.
    ball([0, -0.075, -0.17], [0.125, 0.082, 0.085]),
  );
  const face = mix(p.main, hex(0xffe3c0), 0.88);
  const hand = mix(p.main, hex(0xffd9b4), 0.72);
  // Out and up from the rump, then one and a half turns of a snail's curl,
  // tilted so that the camera behind looks straight into it.
  const middle: V3 = [0, 0.4, 0.36];
  const curl = Array.from({ length: 13 }, (_, i): V3 => {
    const a = -Math.PI / 2 + (i / 12) * Math.PI * 2 * 1.4;
    const r = 0.135 * (1 - 0.66 * (i / 12));
    const x = Math.cos(a) * r;
    const up = Math.sin(a) * r;
    return [
      x,
      middle[1] + up * 0.8,
      middle[2] - up * 0.6 + 0.012 * Math.sin(a),
    ];
  });
  const path: V3[] = [
    [0, 0, 0],
    [0, -0.03, 0.12],
    [-0.02, 0.0, 0.26],
    [-0.09, 0.12, 0.4],
    [-0.07, 0.24, 0.44],
    ...curl,
  ];
  const round = (t: number): [number, number] => {
    const r = 0.041 - 0.008 * t;
    return [r, r];
  };
  const joint: V3 = [-0.02, 0.0, 0.26];
  const cut = 2 / (path.length - 1);
  const rope = (span: [number, number], rings: number) =>
    sweep(
      path,
      span[0] ? round : tucked(round),
      (t) => mix(p.main, hand, smooth(0.8, 0.92, t)),
      { span, rings, segments: 9, carry: true },
    );
  return {
    torso: {
      at: TORSO,
      geo: fuse(
        skin(body, 5, furry(p), [0, 0, 0.03], [0.9, 0.8, 1.1]),
        patch(body, [0, -0.35, -1], [0.62, 0.9], face, { lift: 0.012 }),
      ),
    },
    head: {
      at: HEAD,
      geo: fuse(
        skin(head, 6, furry(p)),
        // One pale heart: two lobes over the eyes, a dip between them.
        patch(
          head,
          [0, -0.1, -1],
          (a) =>
            0.66 +
            0.12 * Math.cos(a) ** 2 +
            0.1 * Math.max(0, Math.sin(a)) -
            0.4 * Math.exp(-(((a - Math.PI / 2) / 0.36) ** 2)),
          face,
          { rings: 7, segments: 40, lift: 0.006 },
        ),
        ...both(cheek(head, [0.78, -0.34, -0.86], p, 0.17)),
        ...both(
          patch(head, [0.09, -0.24, -1], [0.035, 0.028], p.deep, {
            rings: 2,
            segments: 8,
            lift: 0.009,
          }),
        ),
        smile(head, p.ink, -0.52, 0.34),
        // A tuft of hair.
        ...[-1, 0, 1].map((i) =>
          sweep(
            [
              [i * 0.016, 0.17, -0.1],
              [i * 0.034, 0.215, -0.15],
              [i * 0.058, 0.205, -0.205],
            ],
            (t) => [0.024 * (1.1 - t), 0.024 * (1.1 - t)],
            p.main,
            { rings: 4, segments: 6 },
          ),
        ),
      ),
    },
    eyes: eyes(head, {
      dir: [0.42, 0.12, -1],
      size: [0.058, 0.07],
      iris: hex(0x7a4620),
      turn: 0.28,
    }),
    ear: {
      at: [0.2, 0.005, 0.015],
      geo: ear(0.185, 0.105, p.main, face, {
        out: 1.42,
        round: true,
        inset: 0.72,
      }),
    },
    front: {
      at: FRONT,
      geo: leg(0.18, p.main, hand, { r: 0.058, pawSize: [0.07, 0.046, 0.085] }),
    },
    hind: {
      at: HIND,
      geo: leg(0.18, p.main, hand, { r: 0.064, pawSize: [0.072, 0.046, 0.09] }),
    },
    tail: { at: TAIL, geo: rope([0, cut * 1.04], 5) },
    tip: {
      at: joint,
      geo: place(rope([cut * 0.96, 1], 30), [-joint[0], -joint[1], -joint[2]]),
    },
    fit: {
      ...FIT,
      head: { at: [0, 0.205, 0.0], tilt: 0, scale: 0.92 },
      phones: { at: [0, 0.225, 0.015], scale: 1.12 },
    },
    traits: { tailRest: 0, tailSway: 1.1, earSwing: 0.2, cadence: 1.1 },
  };
};

export const seal: Builder = (p) => {
  const body = blend(
    0.14,
    ball([0, 0, 0], [0.2, 0.185, 0.23]),
    ball([0, 0.07, -0.13], [0.155, 0.17, 0.14]),
    ball([0, -0.05, 0.2], [0.135, 0.115, 0.16]),
    ball([0, -0.085, 0.33], [0.075, 0.055, 0.09]),
  );
  const head = blend(
    0.09,
    ball([0, 0.01, 0.01], [0.235, 0.205, 0.21]),
    ...pair((s) => ball([s * 0.11, -0.065, -0.06], [0.125, 0.1, 0.115])),
    ...pair((s) => ball([s * 0.055, -0.065, -0.185], [0.08, 0.062, 0.066])),
  );
  const pale = mix(p.main, hex(0xffffff), 0.86);
  const spot = mix(p.main, hex(0x35507a), 0.62);
  const edge = mix(p.main, hex(0x35507a), 0.36);
  const dots = (
    shape: typeof body,
    list: readonly (readonly [number, number, number, number])[],
    from: V3 = [0, 0, 0],
  ) =>
    list.map(([x, y, z, r]) =>
      patch(shape, [x, y, z], [r, r * 0.86], spot, {
        from,
        rings: 3,
        segments: 12,
        lift: 0.004,
      }),
    );
  const flipper = blend(
    0.045,
    ball([0.02, -0.05, 0], [0.05, 0.085, 0.062]),
    ball([0.075, -0.135, -0.01], [0.075, 0.03, 0.08]),
    ...[-1, 0, 1].map((i) =>
      ball([0.135 - Math.abs(i) * 0.012, -0.142, -0.015 + i * 0.05], 0.028),
    ),
  );
  const fluke = blend(
    0.04,
    ball([0.012, 0, 0.03], [0.045, 0.03, 0.07]),
    ball([0.055, 0.02, 0.11], [0.07, 0.025, 0.08]),
    ...[-1, 0, 1].map((i) =>
      ball([0.07 + i * 0.048, 0.036, 0.186 - i * 0.022], [0.031, 0.021, 0.04]),
    ),
  );
  return {
    torso: {
      at: [0, 0.2, 0.06],
      geo: fuse(
        skin(body, 6, furry(p), [0, 0, 0.05], [0.75, 0.75, 1.25]),
        patch(body, [0, -0.3, -1], [0.72, 0.95], pale, {
          lift: 0.012,
          rings: 5,
        }),
        ...dots(
          body,
          [
            [0.05, 1, 0.1, 0.17],
            [-0.62, 1, 0.35, 0.14],
            [0.66, 1, 0.5, 0.16],
            [-0.16, 0.8, 0.9, 0.16],
            [0.5, 0.6, 1.3, 0.11],
            [-0.75, 0.65, 1.2, 0.12],
            [-1, 0.3, 0.1, 0.12],
            [1, 0.35, 0.0, 0.13],
          ],
          [0, 0, 0.02],
        ),
      ),
    },
    head: {
      at: [0, 0.455, -0.13],
      geo: fuse(
        skin(head, 6, furry(p)),
        patch(
          head,
          [0, -0.42, -1],
          (a) => 0.4 + 0.16 * Math.cos(a) ** 2,
          pale,
          { rings: 5, segments: 28 },
        ),
        ...dots(head, [
          [0.12, 1, 0.45, 0.17],
          [-0.55, 0.9, 0.5, 0.12],
          [0.62, 0.7, 0.75, 0.13],
          [-0.2, 0.55, 1, 0.12],
        ]),
        ...both(
          fuse(
            patch(head, [0.3, 0.62, -1], [0.075, 0.055], pale, {
              rings: 2,
              segments: 12,
            }),
            cheek(head, [0.82, -0.26, -0.78], p, 0.17),
            ...[-0.2, -0.32, -0.44].map((y, i) => {
              const a = on(head, [0.42, y, -1], 0);
              return sweep(
                [
                  a,
                  [a[0] + 0.07, a[1] + 0.016 - i * 0.016, a[2] - 0.014],
                  [a[0] + 0.145, a[1] + 0.012 - i * 0.034, a[2] + 0.008],
                ],
                (t) => [0.0062 * (1.15 - t), 0.0062 * (1.15 - t)],
                p.white,
                { rings: 4, segments: 4 },
              );
            }),
          ),
        ),
        nose([0, -0.025, -0.245], [0.044, 0.028, 0.024], p.ink),
        smile(head, p.ink, -0.42, 0.25),
      ),
    },
    eyes: eyes(head, {
      dir: [0.56, 0.12, -1],
      size: [0.066, 0.08],
      iris: hex(0x2f2a3c),
      turn: 0.38,
    }),
    front: {
      at: [0.145, 0.17, -0.07],
      geo: skin(
        flipper,
        5,
        (q) => mix(p.main, edge, smooth(0.05, 0.13, q.x)),
        [0.05, -0.1, 0],
        [1, 0.8, 0.9],
      ),
    },
    // The two hind flippers are the tail.
    hind: {
      at: [0.03, 0.115, 0.42],
      geo: skin(
        fluke,
        5,
        (q) => mix(p.main, edge, smooth(0.05, 0.16, q.z)),
        [0.035, 0.006, 0.075],
        [0.8, 0.4, 1.2],
      ),
    },
    fit: {
      head: { at: [0, 0.195, 0.0], tilt: 0, scale: 0.94 },
      back: { at: [0, 0.175, 0.06], tilt: 0.2, scale: 1 },
      hand: { at: [0.075, -0.125, -0.01], scale: 0.95 },
      foot: { at: [0.045, 0.0, 0.1], scale: 0.8 },
    },
    traits: {
      limbs: 0.5,
      jelly: 0.2,
      bounce: 1.7,
      cadence: 0.92,
      lean: { swim: -0.12, glide: 0.06 },
      float: 0.13,
    },
  };
};

/**
 * One octopus arm: down to the ground, out along `yaw` (0 is forward, a
 * quarter turn is to the right) and up again in a curl, suckers outside.
 */
function arm(yaw: number, size: number, main: V3Colour, pale: V3Colour) {
  const path = (
    [
      [-0.02, 0.03],
      [0.06, -0.05],
      [0.12, -0.125],
      [0.2, -0.15],
      [0.275, -0.115],
      [0.295, -0.04],
      [0.245, -0.005],
      [0.21, -0.04],
    ] as const
  ).map(([out, y]): V3 => [0, y, out * size]);
  const r = (t: number) => 0.066 - 0.044 * t;
  const tube = sweep(
    path,
    (t) => [r(t), r(t)],
    (_t, a) => mix(main, pale, smooth(0.35, 0.75, -Math.sin(a))),
    { rings: 15, segments: 9 },
  );
  // Where the curl shows them: centre and the way out of the arm.
  const cups = (
    [
      [0.262, -0.127, 0.5, -0.86],
      [0.3, -0.077, 0.93, -0.36],
      [0.287, -0.022, 0.8, 0.6],
    ] as const
  ).map(([out, y, dz, dy], i) => {
    const k = 0.034 - 0.004 * i;
    const at: V3 = [0, y + dy * k, (out + dz * k) * size];
    return skin(
      ball(at, 0.018 - 0.002 * i),
      1,
      mix(pale, hex(0xffffff), 0.6),
      at,
    );
  });
  return place(fuse(tube, ...cups), [0, 0, 0], [0, Math.PI - yaw, 0]);
}
type V3Colour = ReturnType<typeof hex>;

export const octopus: Builder = (p) => {
  const body = blend(
    0.1,
    ball([0, 0, 0], [0.175, 0.13, 0.17]),
    ball([0, 0.09, 0], [0.18, 0.12, 0.17]),
  );
  const head = blend(
    0.1,
    ball([0, 0.055, 0.03], [0.275, 0.238, 0.262]),
    ...pair((s) => ball([s * 0.105, -0.085, -0.055], [0.155, 0.11, 0.15])),
  );
  const pale = mix(p.main, hex(0xffe9dc), 0.72);
  const fleck = mix(p.main, hex(0xffe0c8), 0.5);
  const down = mix(p.main, hex(0xb0245a), 0.22);
  const skinTone = (q: { y: number }) =>
    q.y < 0 ? mix(p.main, down, smooth(0, 0.18, -q.y)) : furry(p, 0.32)(q);
  /** Two arms on one bone, spread like the ribs of an umbrella. */
  const twoArms = (a: number, b: number, size: number): BufferGeometry =>
    fuse(arm(a, size, p.main, pale), arm(b, size, p.main, pale));
  const degrees = Math.PI / 180;
  const spot = (yaw: number, size: number): V3 => [
    Math.sin(yaw * degrees) * 0.2 * size,
    -0.14,
    -Math.cos(yaw * degrees) * 0.2 * size,
  ];
  return {
    torso: {
      at: [0, 0.24, 0.02],
      geo: skin(body, 4, (q) => mix(down, p.main, smooth(-0.1, 0.1, q.y))),
    },
    head: {
      at: [0, 0.49, -0.01],
      geo: fuse(
        skin(head, 8, skinTone, [0, 0.03, 0]),
        // Pale flecks over the crown and down the back.
        ...(
          [
            [0.25, 1, 0.55, 0.2],
            [-0.5, 0.85, 0.7, 0.15],
            [0.75, 0.6, 0.75, 0.14],
            [-0.1, 0.45, 1, 0.17],
            [-0.85, 0.35, 0.65, 0.12],
            [0.42, 0.1, 1, 0.12],
            [-0.3, 1, -0.2, 0.11],
          ] as const
        ).map(([x, y, z, r]) =>
          patch(head, [x, y, z], [r, r * 0.9], fleck, {
            from: [0, 0.03, 0],
            rings: 3,
            segments: 16,
            lift: 0.004,
          }),
        ),
        ...both(cheek(head, [0.76, -0.42, -0.9], p, 0.18)),
        smile(head, p.ink, -0.46, 0.27),
      ),
    },
    eyes: eyes(head, {
      dir: [0.5, -0.06, -1],
      size: [0.066, 0.08],
      iris: hex(0x5a3a9a),
      turn: 0.34,
    }),
    front: {
      at: [0.085, 0.2, -0.05],
      geo: twoArms(20 * degrees, 68 * degrees, 0.88),
    },
    hind: {
      at: [0.085, 0.2, 0.09],
      geo: twoArms(112 * degrees, 158 * degrees, 0.88),
    },
    fit: {
      head: { at: [0, 0.28, 0.02], tilt: 0, scale: 0.98 },
      phones: { at: [0, 0.285, 0.03], scale: 1.22 },
      back: { at: [0, 0.27, 0.24], tilt: 0.85, scale: 0.92 },
      hand: { at: spot(20, 0.88), scale: 0.72 },
      hand2: { at: spot(68, 0.88), scale: 0.72 },
      foot: { at: spot(158, 0.88), scale: 0.72 },
      foot2: { at: spot(112, 0.88), scale: 0.72 },
    },
    traits: {
      limbs: 0.42,
      gallop: 0.35,
      jelly: 0.16,
      cadence: 1.25,
      bounce: 0.9,
      lean: { swim: -0.4, climb: -0.65 },
      float: 0.13,
    },
  };
};
