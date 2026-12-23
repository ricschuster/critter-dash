/**
 * Things on the face, built for the eyes and the nose of each species, in the
 * space of its head: -z is forward and +x the critter's right.
 */
import { type BufferGeometry, type Color, Vector3 } from "three";
import type { FaceLine } from "./measure";
import { hex } from "./palette";
import { both, fuse, place, sweep, type V3 } from "./sculpt";
import {
  bead,
  heartOutline,
  loop,
  type Outline,
  outline,
  plate,
  starOutline,
} from "./wearKit";

const WHITE = hex(0xffffff);

/** Radius of a lens: a little more than the eye, and room for a bridge. */
const lensOf = ({ size, eye, turn }: FaceLine) =>
  Math.min(
    Math.max(...size) * 1.18,
    Math.max(0.05, (eye[0] - 0.012) / Math.cos(turn)),
  );

/** Puts something made at the origin, facing -z, before the right eye. */
const onEye = (g: BufferGeometry, f: FaceLine, out = 0.012) => {
  const dir = new Vector3(
    Math.sin(f.turn) * Math.cos(f.tilt),
    Math.sin(f.tilt),
    -Math.cos(f.turn) * Math.cos(f.tilt),
  ).multiplyScalar(out);
  return place(
    g,
    [f.eye[0] + dir.x, f.eye[1] + dir.y, f.eye[2] + dir.z],
    [f.tilt * 0.6, -f.turn, 0],
  );
};

const rim = (shape: Outline, r: number, c: Color) =>
  loop(
    shape.map(([x, y]): V3 => [x, y, 0]),
    [0, 0, 1],
    r,
    r,
    c,
    { segments: 6 },
  );

const round = (r: number, n = 20) => outline(n, () => r);

/** The bridge over the nose and the arms back to the ears. */
function arms(f: FaceLine, r: number, c: Color, thick = 0.009) {
  const y = f.eye[1] + r * 0.25;
  const [s, k] = [Math.sin(f.turn), Math.cos(f.turn)];
  const reach = (side: number): V3 => [
    f.eye[0] + side * r * k + s * 0.012,
    y,
    f.eye[2] + side * r * s - k * 0.012,
  ];
  const inner = reach(-1);
  const outer = reach(1);
  const top = Math.min(inner[2] - 0.004, f.front(0, y + 0.012) - thick);
  const from = Math.atan2(outer[0], -outer[2]);
  const arm = [0.35, 0.7, 1].map((t): V3 => {
    const a = from + (1.85 - from) * t;
    const d = f.round.at(a, y) + 0.008;
    return [Math.sin(a) * d, y + 0.01 * t, -Math.cos(a) * d];
  });
  return [
    sweep(
      [
        inner,
        [inner[0] * 0.4, y + 0.012, top],
        [-inner[0] * 0.4, y + 0.012, top],
        [-inner[0], y, inner[2]],
      ],
      () => [thick, thick],
      c,
      { rings: 6, segments: 6 },
    ),
    ...both(
      sweep([outer, ...arm], () => [thick, thick], c, {
        rings: 8,
        segments: 6,
      }),
    ),
  ];
}

/** Light on a dark lens. */
const shine = (r: number) =>
  fuse(
    ...[
      [-0.3, 0.3, 0.11],
      [-0.06, 0.38, 0.06],
    ].map(([x, y, w]) =>
      place(
        plate(
          round(1, 8).map(([u, v]) => [u * r * (w as number), v * r * 0.3]),
          0.006,
          WHITE,
        ),
        [(x as number) * r, (y as number) * r, -r * 0.2],
        [0, 0, -0.5],
      ),
    ),
  );

const glasses = (
  f: FaceLine,
  c: Color,
  shape: Outline,
  r: number,
  lens?: Color,
  thick = 0.0125,
) =>
  fuse(
    ...both(
      onEye(
        fuse(
          rim(shape, thick, c),
          ...(lens
            ? [
                plate(
                  shape.map(([x, y]) => [x * 0.97, y * 0.97]),
                  0.01,
                  lens,
                  r * 0.12,
                ),
                shine(r),
              ]
            : []),
        ),
        f,
        lens ? 0.022 : 0.012,
      ),
    ),
    ...arms(f, r, c),
  );

const FACES: Record<string, (f: FaceLine) => BufferGeometry> = {
  "round-glasses": (f) => {
    const r = lensOf(f);
    return glasses(f, hex(0xe8483f), round(r), r, undefined, 0.0135);
  },
  sunglasses: (f) => {
    const r = lensOf(f);
    // Flat on top, round below.
    const shape = outline(22, (a) => {
      const [x, y] = [Math.sin(a), Math.cos(a)];
      return (
        (r * 1.02) / (Math.abs(x) ** 3 + Math.abs(y / 0.86) ** 3) ** (1 / 3)
      );
    });
    return glasses(f, hex(0x23253a), shape, r, hex(0x2b3a6e), 0.014);
  },
  "heart-glasses": (f) => {
    const r = lensOf(f);
    const shape = heartOutline(r * 1.1).map(([x, y]): [number, number] => [
      x,
      y + r * 0.08,
    ]);
    return glasses(f, hex(0xe0234e), shape, r, hex(0xff7fae));
  },
  "star-glasses": (f) => {
    const r = lensOf(f);
    return glasses(
      f,
      hex(0xffb800),
      starOutline(r * 1.32, 0.6),
      r * 0.86,
      hex(0x7a5cff),
    );
  },
  "daisy-glasses": (f) => {
    const r = lensOf(f) * 0.96;
    const petal: Outline = [
      [-0.02, 0],
      [-0.03, 0.03],
      [0, 0.048],
      [0.03, 0.03],
      [0.02, 0],
    ];
    const k = r / 0.075;
    const petals = Array.from({ length: 9 }, (_, i) =>
      place(
        plate(
          petal.map(([x, y]) => [x * k, y * k]),
          0.014,
          WHITE,
          0.004,
          [0, 0.024 * k],
        ),
        [0, r * 0.98, 0.004],
      ).rotateZ((i / 9) * Math.PI * 2),
    );
    return fuse(
      ...both(onEye(fuse(rim(round(r), 0.014, hex(0xffc53d)), ...petals), f)),
      ...arms(f, r, hex(0x4db84a)),
    );
  },
  moustache: (f) => {
    const k = f.eye[0] / 0.115;
    const y = f.nose[1] - 0.034 + (f.lip?.[1] ?? 0);
    const half = [0, 0.035, 0.075, 0.115, 0.14].map((x, i): V3 => {
      const h = y + ([0.006, -0.008, -0.012, 0.012, 0.045][i] as number);
      const z = f.front(x * k, h) || f.front(x * k * 0.6, h);
      return [x * k, h, z - 0.012 + (f.lip?.[2] ?? 0)];
    });
    // Never bends back in: the ends stand free of the cheeks.
    half.forEach((p, i) => {
      const last = half[i - 1];
      if (last) p[2] = Math.min(p[2], last[2] + 0.045);
    });
    return fuse(
      ...both(
        sweep(
          half,
          (t) => {
            const r = 0.008 + 0.026 * Math.sin(Math.min(1, 0.32 + t) * Math.PI);
            return [r * 0.85, r];
          },
          hex(0x5a3118),
          { rings: 10, segments: 8 },
        ),
      ),
    );
  },
  "snorkel-mask": (f) => {
    const r = lensOf(f);
    const [s, c] = [Math.sin(f.turn), Math.cos(f.turn)];
    const wide = f.eye[0] + r * 1.12 * c;
    const back = f.eye[2] + r * 1.1 * s - 0.006;
    const y = f.eye[1];
    // A long beak may stick out below it.
    const mid = Math.max(
      f.eye[2] - 0.075,
      Math.min(
        f.eye[2] - r * 0.7 * s,
        f.front(0, y),
        f.front(0, y - r * 0.6),
        f.front(0, y - r),
      ),
    );
    const top = mid - 0.02;
    const shape = outline(28, (a) => {
      const [u, v] = [Math.sin(a), Math.cos(a)];
      return (
        1 / (Math.abs(u / wide) ** 4 + Math.abs(v / (r * 1.22)) ** 4) ** 0.25
      );
    });
    const points = shape.map(
      ([x, v]): V3 => [x, y + v, top + (back - top) * (x / wide) ** 2],
    );
    const orange = hex(0xff7a2e);
    const blue = hex(0x1fb6d9);
    // The strap runs round behind the head and carries the tube.
    const from = Math.atan2(wide, -back);
    const strap = Array.from({ length: 13 }, (_, i): V3 => {
      const a = from + ((Math.PI * 2 - 2 * from) * i) / 12;
      const d = f.round.at(a, y + 0.02) + 0.01;
      return [Math.sin(a) * d, y + 0.02, -Math.cos(a) * d];
    });
    const side = strap[1] as V3;
    return fuse(
      loop(points, [0, 0, 1], 0.017, 0.024, blue, { segments: 8 }),
      loop(
        points.map(([px, py, pz]) => [
          px * 0.97,
          y + (py - y) * 0.95,
          pz - 0.018,
        ]),
        [0, 0, 1],
        0.008,
        0.008,
        WHITE,
        { segments: 5 },
      ),
      sweep(strap, () => [0.011, 0.011], hex(0x23405e), {
        rings: 26,
        segments: 6,
      }),
      sweep(
        [
          [side[0] + 0.015, y - r * 1.5, side[2] - 0.05],
          [side[0] + 0.03, y - r * 0.6, side[2] - 0.01],
          [side[0] + 0.035, y + 0.12, side[2] + 0.02],
          [side[0] + 0.035, y + 0.36, side[2] + 0.07],
        ],
        () => [0.022, 0.022],
        (t) => (t > 0.86 ? WHITE : t > 0.74 ? blue : orange),
        { rings: 14, segments: 9, crisp: true },
      ),
      bead([side[0] + 0.02, y + 0.02, side[2] + 0.004], 0.03, blue, 1),
    );
  },
};

export const FACE_IDS: readonly string[] = Object.keys(FACES);

/** A thing on a face, in head space; null for an unknown id. */
export function faceGeometry(id: string, f: FaceLine): BufferGeometry | null {
  return FACES[id]?.(f) ?? null;
}
