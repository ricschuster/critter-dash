/**
 * Simulated players on the training courses of every cup, terrain and special
 * run (not a gate): `npm run training`, `SEEDS=500` for more. Prints the
 * average points and stars; the aims are in docs/design/
 * 10_release_quality.md, R2.
 */
import { TERRAINS } from "../src/core/critters";
import {
  createRun,
  FIXED_DT,
  GROWTH,
  SPECIAL_RUNS,
  type SpecialRun,
  starsFor,
  stepRun,
} from "../src/core/training";
import { createPlayer } from "../src/core/training/players";
import type { Terrain } from "../src/core/types";

const SEEDS = Number(process.env.SEEDS ?? 200);
const WHICH: readonly (SpecialRun | null)[] = process.env.SPECIALS
  ? [null, ...SPECIAL_RUNS]
  : [null];
const KINDS = ["loose", "decent", "best"] as const;

function average(
  kind: (typeof KINDS)[number],
  terrain: Terrain,
  level: number,
  special: SpecialRun | null,
) {
  let points = 0;
  let stars = 0;
  let time = 0;
  let least = 999;
  let bumps = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const state = createRun(seed, terrain, { level, special });
    const player = createPlayer(kind, seed);
    while (!state.finished)
      for (const e of stepRun(state, player(state), FIXED_DT))
        if (e.type === "bump") bumps++;
    points += state.points;
    stars += starsFor(state.points);
    time += state.time;
    least = Math.min(least, state.points);
  }
  return {
    points: points / SEEDS,
    stars: stars / SEEDS,
    time: time / SEEDS,
    bumps: bumps / SEEDS,
    least,
  };
}

for (const special of WHICH) {
  console.log(`\n${special ?? "normal"}: points, stars, bumps (best: least)`);
  GROWTH.forEach((_, level) => {
    for (const terrain of TERRAINS) {
      const cells = KINDS.map((kind) => {
        const a = average(kind, terrain, level, special);
        const end = kind === "best" ? a.least : a.bumps.toFixed(1);
        return `${kind} ${a.points.toFixed(1)}, ${a.stars.toFixed(2)}, ${end}, ${a.time.toFixed(1)} s`;
      });
      console.log(
        `  cup ${level + 1} ${terrain.padEnd(5)} ${cells.join("  |  ")}`,
      );
    }
  });
}
