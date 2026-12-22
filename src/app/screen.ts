/** Every screen of the game and what it needs to open. */
import type { Terrain } from "../core/types";
import type { Settlement } from "./raceRun";

export type Screen =
  | { id: "players" }
  | { id: "home" }
  /** `terrain` is the skill the results suggested. */
  | { id: "train"; terrain?: Terrain }
  /** The highest open cup when left out. */
  | { id: "cups"; cup?: number }
  | { id: "setup"; cup: number; race: number }
  | { id: "race"; cup: number; race: number; gadgetId: string; seed: number }
  | { id: "results"; settlement: Settlement }
  /** The last cup is won. */
  | { id: "ending" }
  | { id: "gadgets" }
  | { id: "shop" }
  | { id: "box" }
  | { id: "settings" };

export type ScreenId = Screen["id"];
export type ScreenOf<K extends ScreenId> = Extract<Screen, { id: K }>;
