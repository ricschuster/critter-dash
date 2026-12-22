/** The small push of the race camera when your gadget fires. Pure numbers. */

/** Seconds until the camera is at rest again. */
export const KICK_SECONDS = 0.55;
/** Most the view widens (degrees) and shakes (metres). */
export const KICK_FOV = 4.5;
export const KICK_SHAKE = 0.09;

export interface Kick {
  /** Degrees to add to the field of view. */
  fov: number;
  /** Shift in the camera's own axes (metres). */
  x: number;
  y: number;
}

/** The kick `t` seconds after the gadget fired. */
export function kickAt(t: number): Kick {
  if (t < 0 || t >= KICK_SECONDS) return { fov: 0, x: 0, y: 0 };
  const u = t / KICK_SECONDS;
  const fade = (1 - u) ** 2;
  // Out within a tenth of the time, then a soft way back.
  const push = Math.min(1, u / 0.12) * fade;
  return {
    fov: KICK_FOV * push,
    x: KICK_SHAKE * fade * Math.sin(t * 62),
    y: KICK_SHAKE * fade * Math.sin(t * 47),
  };
}
