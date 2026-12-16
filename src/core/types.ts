/** Shared data shapes for the race core (docs/design/04_race_slice.md, "Data shapes"). */

export type Terrain = "run" | "swim" | "climb" | "fly";

export type SectionKind =
  | "flat"
  | "hill"
  | "mud"
  | "pool"
  | "river"
  | "wall"
  | "tree"
  | "cliff"
  | "gap"
  | "updraft"
  | "slide";

export interface SectionType {
  kind: SectionKind;
  terrain: Terrain;
  /** Base speed in metres per second. */
  baseSpeed: number;
}

export interface TrackSection {
  kind: SectionKind;
  /** Seconds the reference racer takes on this section. */
  refSeconds: number;
}

export interface Track {
  id: string;
  name: string;
  cupCeiling: number;
  sections: TrackSection[];
}

export interface Species {
  id: string;
  strong: Terrain;
  second: Terrain;
  weak: Terrain;
}

export interface Critter {
  id: string;
  name: string;
  speciesId: string;
  /** Placeholder colour, "#rrggbb". */
  colour: string;
  stats: Record<Terrain, number>;
}

export interface Gadget {
  id: string;
  name: string;
  tier: "sprout" | "splash" | "sparkle" | "sunburst";
  terrains: Terrain[];
  boost: number;
  uses: number;
  distancePerUse: number;
  chargeDistance: number;
}

export interface Entry {
  critter: Critter;
  gadget: Gadget | null;
  lane: number;
}

export interface RaceInput {
  track: Track;
  entries: Entry[];
  seed: number;
}

/** A stretch of a racer's race at constant speed (design note, "Simulation"). */
export interface Segment {
  startTime: number;
  endTime: number;
  startDist: number;
  endDist: number;
  /** Metres per second. */
  speed: number;
  sectionIndex: number;
  gadgetActive: boolean;
}

/** Timeline events. */
export type RaceEvent =
  | { type: "start"; time: number }
  | { type: "sectionEnter"; time: number; lane: number; sectionIndex: number }
  | { type: "gadgetFire"; time: number; lane: number; use: number }
  | {
      type: "gadgetEnd";
      time: number;
      lane: number;
      use: number;
      cutShort: boolean;
    }
  | { type: "leadChange"; time: number; lane: number }
  | { type: "finish"; time: number; lane: number; place: number };

export interface RacerResult {
  lane: number;
  critterId: string;
  segments: Segment[];
  /** Seconds spent on each section, in track order. */
  sectionTimes: number[];
  finishTime: number;
  /** Seconds the gadget saved over the same race without it; 0 with no gadget. */
  gadgetSaved: number;
  gadgetUsesFired: number;
  /** 1 is the winner. */
  place: number;
}

export interface RaceResult {
  input: RaceInput;
  /** One per entry, sorted by lane. */
  racers: RacerResult[];
  /** In time order. */
  events: RaceEvent[];
  /** Metres. */
  trackLength: number;
  /** Start distance of each section, in metres. */
  sectionStarts: number[];
}
