/** Snow that lies on whatever looks up, painted into the shape's own colours. */
import { type BufferGeometry, Color } from "three";

const SNOW = new Color(0xf6fbff);
const SHADE = new Color(0xc9def6);

/** `cover` is how white the top gets, 0 to 1. */
export function snowOn(g: BufferGeometry, cover = 1): void {
  const normal = g.getAttribute("normal");
  const colour = g.getAttribute("color");
  if (!normal || !colour) return;
  const c = new Color();
  const snow = new Color();
  for (let i = 0; i < normal.count; i++) {
    const up = normal.getY(i);
    const t = Math.min(1, Math.max(0, (up - 0.22) / 0.4));
    if (t === 0) continue;
    const share = cover * t * t * (3 - 2 * t);
    c.setRGB(colour.getX(i), colour.getY(i), colour.getZ(i));
    c.lerp(snow.lerpColors(SHADE, SNOW, up), share);
    colour.setXYZ(i, c.r, c.g, c.b);
  }
  colour.needsUpdate = true;
}
