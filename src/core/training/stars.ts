export type Stars = 1 | 2 | 3;

/** Points at which the star bar pops its first, second and third star. */
export const STAR_MARKS = [25, 55, 80] as const;

/**
 * Metres of steering in a run before the second star can be won. Even a clumsy
 * player steers about 30, and now and then the acorns lie on a straight line.
 */
export const STEER_FOR_STARS = 8;

/** Stars for a finished run; every finished run gives at least one. */
export function starsFor(points: number): Stars {
  if (points >= STAR_MARKS[2]) return 3;
  if (points >= STAR_MARKS[1]) return 2;
  return 1;
}
