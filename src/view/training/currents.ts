/**
 * Bright bands with arrows that run along them: fast water for a swimmer, and
 * wind for a flyer.
 */
import {
  BufferGeometry,
  Float32BufferAttribute,
  MeshBasicMaterial,
  Vector3,
} from "three";
import { type Course, CURRENT_WIDTH, currentX } from "../../core/training";
import { arrowTexture, type Workshop } from "./kit";
import type { TwistView } from "./twists";

const STEP = 0.7;
/** Metres one arrow takes, and metres a second they run. */
const ARROW = 2.4;
const PACE = 7;
/** Metres over which a current fades in and out. */
const FADE = 1.6;

export function createCurrents(
  work: Workshop,
  { currents }: Course,
  wind: boolean,
): TwistView {
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const v = new Vector3();
  for (const c of currents) {
    const end = c.distance + c.length;
    const n = Math.ceil(c.length / STEP);
    for (let i = 0; i < n; i++) {
      const near = c.distance + (c.length * i) / n;
      const far = c.distance + (c.length * (i + 1)) / n;
      for (const [side, d] of [
        [-1, near],
        [1, near],
        [1, far],
        [-1, near],
        [1, far],
        [-1, far],
      ] as const) {
        const x = currentX(c, d) + (side * CURRENT_WIDTH) / 2;
        work.path.place(v, x, d, wind ? -0.12 : 0.09);
        pos.push(v.x, v.y, v.z);
        uv.push((side + 1) / 2, d / ARROW);
        const shown = Math.min(1, (d - c.distance) / FADE, (end - d) / FADE);
        col.push(1, 1, 1, shown);
      }
    }
  }
  const geo = work.own(new BufferGeometry());
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new Float32BufferAttribute(col, 4));
  const map = work.own(
    arrowTexture(
      wind
        ? { back: [255, 244, 176, 105], edge: 235, arrow: 245 }
        : { back: [120, 255, 240, 185], edge: 250, arrow: 255 },
    ),
  );
  const paint = work.own(
    new MeshBasicMaterial({
      map,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: 2,
      fog: !wind,
    }),
  );
  const mesh = work.mesh(geo, false, paint);
  mesh.receiveShadow = false;
  mesh.renderOrder = 2;
  return {
    update(_run, _dt, time) {
      map.offset.y = -((time * PACE) / ARROW) % 1;
    },
  };
}
