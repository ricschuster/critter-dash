/** URL options of the game itself, and which ones open the old test page. */

/** Any of these opens the race test page instead of the game. */
const TEST_PARAMS = [
  "test",
  "auto",
  "at",
  "results",
  "cam",
  "seed",
  "track",
  "critter",
  "gadget",
];

export function wantsTestPage(params: URLSearchParams): boolean {
  return TEST_PARAMS.some((p) => params.has(p));
}

/** `?speed=<n>` runs the race clock n times as fast, for tests and review. */
export function raceSpeed(params: URLSearchParams): number {
  const n = Number(params.get("speed"));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 1;
}
