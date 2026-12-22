/**
 * The router's table: one component per screen. To fill a slot, write a
 * component taking ScreenProps<"train"> (or "gadgets", "shop", "box") and put it
 * here in place of the placeholder.
 */
import type { ComponentType } from "preact";
import type { Profile } from "../../core/profile";
import type { ScreenId, ScreenOf } from "../screen";
import type { GameStore } from "../store";
import { CupMap } from "./CupMap";
import { Home } from "./Home";
import { placeholder } from "./Placeholder";
import { Players } from "./Players";
import { RaceView } from "./RaceView";
import { ResultsView } from "./ResultsView";
import { Setup } from "./Setup";

export interface ScreenProps<K extends ScreenId> {
  store: GameStore;
  /** What the screen was opened with. */
  screen: ScreenOf<K>;
  /** The player; drawn again on every change. */
  profile: Profile;
}

export const SCREENS: { [K in ScreenId]: ComponentType<ScreenProps<K>> } = {
  players: Players,
  home: Home,
  cups: CupMap,
  setup: Setup,
  race: RaceView,
  results: ResultsView,
  train: placeholder("Training", "train"),
  gadgets: placeholder("Gadgets", "gadgets"),
  shop: placeholder("Shop", "shop"),
  box: placeholder("Boxes", "box"),
};
