/**
 * Pure rules of the four training mini-games. x is metres from the trail centre
 * (negative is left, trail edges at -4 and 4); distance is metres forward.
 */

/** Course from a seed: pieces used, pickups, obstacles, length (300 m). */
export {
  buildCourse,
  COURSE_LENGTH,
  type Course,
  LEAD_IN,
  PICKUP_POINTS,
  PIECE_COUNT,
  type Pickup,
  type PickupKind,
  RUN_OUT,
} from "./course";
/** Obstacle shapes and trail sizes, for the models. */
export {
  BUSH_WIDTH,
  CRITTER_LIMIT,
  type Obstacle,
  type ObstacleKind,
  obstacleDepth,
  PIECE_LENGTH,
  type Point,
  TRAIL_WIDTH,
} from "./pieces";
/**
 * `createRun(seed)`, then `stepRun(state, steer, dt)` each frame: draw the state,
 * play the returned events. `steerRun` moves sideways only (countdown).
 */
export {
  BUMP_SECONDS,
  createRun,
  FIXED_DT,
  MAGNET_RADIUS,
  MAGNET_SECONDS,
  type PulledPickup,
  RUN_SPEED,
  type RunEvent,
  type RunState,
  SIDE_SPEED,
  steerRun,
  stepRun,
} from "./run";
/** Star marks on the bar and stars for a finished run. */
export { STAR_MARKS, type Stars, starsFor } from "./stars";
