/** URL options of the game itself, and which ones open the old test page. */
import { TERRAINS } from "../core/critters";
import { CUPS } from "../core/cups";
import { SPECIAL_RUNS, type SpecialRun } from "../core/training";
import type { PlayerKind } from "../core/training/players";
import type { Terrain, ThemeId } from "../core/types";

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
  if (trainingOptions(params)) return false;
  return TEST_PARAMS.some((p) => params.has(p));
}

export interface TrainingUrl {
  terrain: Terrain;
  /** Null for a random course. */
  seed: number | null;
  /** Null leaves it to the profile. */
  world: ThemeId | null;
  /** The cup, from 0, whose speed and pieces it has; that of the world. */
  level: number | null;
  special: SpecialRun | null;
}

const BOTS: readonly PlayerKind[] = ["idle", "loose", "decent", "best"];

/**
 * `?train=<skill>` opens that mini-game, with `&seed=<n>`, `&world=<theme>`,
 * `&level=<cup from 1>` and `&special=<rush, chase or night>`.
 */
export function trainingOptions(params: URLSearchParams): TrainingUrl | null {
  const terrain = TERRAINS.find((t) => t === params.get("train"));
  if (!terrain) return null;
  const seed = Number(params.get("seed"));
  const cup = CUPS.findIndex((c) => c.theme === params.get("world"));
  const level = Number(params.get("level"));
  const set = Number.isInteger(level) && level >= 1 && level <= CUPS.length;
  return {
    terrain,
    seed: params.has("seed") && Number.isInteger(seed) ? seed : null,
    world: CUPS[cup]?.theme ?? null,
    level: set ? level - 1 : cup >= 0 ? cup : null,
    special: SPECIAL_RUNS.find((s) => s === params.get("special")) ?? null,
  };
}

/** `?bot=<kind>` lets a simulated player steer every training run, for review. */
export function trainingBot(params: URLSearchParams): PlayerKind | null {
  return BOTS.find((b) => b === params.get("bot")) ?? null;
}

/** `?speed=<n>` runs a race or a training run n times as fast, for tests and review. */
export function raceSpeed(params: URLSearchParams): number {
  const n = Number(params.get("speed"));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 100) : 1;
}
