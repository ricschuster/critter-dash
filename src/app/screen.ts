/** Every screen of the game and what it needs to open. */
import type { RaceRef } from "../core/modes";
import type { Slot, Terrain } from "../core/types";
import type { ShopTab } from "./collect";
import type { Settlement } from "./raceRun";

export type Screen =
  | { id: "players" }
  | { id: "home" }
  /** `terrain` is the skill the results suggested. */
  | { id: "train"; terrain?: Terrain }
  /** The highest open cup when left out. With `star` the Star Cups. */
  | { id: "cups"; cup?: number; star?: true }
  /** The race hub: which mode? */
  | { id: "races" }
  /** The trail of the active critter's best skill when left out. */
  | { id: "trails"; terrain?: Terrain }
  | { id: "relays" }
  /** The event of the week, whichever week it is. */
  | { id: "event" }
  /** The festival that runs, or the next one. */
  | { id: "festival"; from?: "event" }
  | { id: "setup"; ref: RaceRef }
  /** `gadgetId` is not used in a family race, where the ref has them all. */
  | { id: "race"; ref: RaceRef; gadgetId: string; seed: number }
  | {
      id: "results";
      settlement: Settlement;
      picture?: HTMLCanvasElement | undefined;
    }
  /** The last cup is won. */
  | { id: "ending" }
  /** The collection: friends and stickers. What is new shows first. */
  | { id: "album"; tab?: "friends" | "stickers" | "guests" }
  | { id: "gadgets" }
  /** Where there is something to buy when left out. */
  | { id: "shop"; tab?: ShopTab; place?: Slot }
  | { id: "box" }
  | { id: "settings" };

export type ScreenId = Screen["id"];
export type ScreenOf<K extends ScreenId> = Extract<Screen, { id: K }>;
