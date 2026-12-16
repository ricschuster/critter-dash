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
