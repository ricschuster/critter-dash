/** The router's table: one component per screen. */
import type { ComponentType } from "preact";
import type { Profile } from "../../core/profile";
import type { ScreenId, ScreenOf } from "../screen";
import type { GameStore } from "../store";
import { Album } from "./Album";
import { Box } from "./Box";
import { CupMap } from "./CupMap";
import { Ending } from "./Ending";
import { Event } from "./Event";
import { Festival } from "./Festival";
import { Gadgets } from "./Gadgets";
import { Home } from "./Home";
import { Relays, Trails } from "./Medals";
import { Players } from "./Players";
import { Races } from "./Races";
import { RaceView } from "./RaceView";
import { ResultsView } from "./ResultsView";
import { Settings } from "./Settings";
import { Setup } from "./Setup";
import { Shop } from "./Shop";
import { Train } from "./Train";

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
  races: Races,
  cups: CupMap,
  trails: Trails,
  relays: Relays,
  event: Event,
  festival: Festival,
  setup: Setup,
  race: RaceView,
  results: ResultsView,
  ending: Ending,
  album: Album,
  train: Train,
  gadgets: Gadgets,
  shop: Shop,
  box: Box,
  settings: Settings,
};
