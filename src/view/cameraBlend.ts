/** Shared smooth camera blend (smoothstep on position, slerp on rotation). */
import type { Object3D } from "three";

export const smoothstep = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};

/**
 * Set `out` to a blend of `a` and `b`; u runs 0..1 and is eased here. `pull`
 * metres draws the camera back halfway, where a straight path cuts the corner.
 */
export function blendCameras(
  out: Object3D,
  a: Object3D,
  b: Object3D,
  u: number,
  pull = 0,
): void {
  const k = smoothstep(u);
  out.position.lerpVectors(a.position, b.position, k);
  out.quaternion.copy(a.quaternion).slerp(b.quaternion, k);
  if (pull) out.translateZ(pull * Math.sin(Math.PI * k));
}
