/** Shared data shapes for the race core (docs/design/04_race_slice.md, "Data shapes"). */

export type Terrain = "run" | "swim" | "climb" | "fly";

export type SectionKind = "run" | "swim" | "climb" | "glide";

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

export type ThemeId =
  "meadow" | "beach" | "autumn" | "canyon" | "snow" | "night";

/**
 * Special race rules, shown in the preview (docs/design/06_prototype.md).
 * `turbo` is only for the event of a week.
 */
export type RuleId = "rain" | "tailwind" | "gadget-fest" | "mud" | "turbo";

export interface Track {
  id: string;
  name: string;
  cupCeiling: number;
  sections: TrackSection[];
  theme: ThemeId;
}

export interface Quirk {
  id: string;
  name: string;
  terrain: Terrain;
  /** Helpful quirks speed the section up; silly ones slow it down. */
  helpful: boolean;
}

export interface Species {
  id: string;
  strong: Terrain;
  second: Terrain;
  weak: Terrain;
  name: string;
  /** Default colour, "#rrggbb". */
  colour: string;
  quirks: Quirk[];
}

/** What a critter may wear once you are good friends (friendship.ts). */
export type LookId = "trail" | "pattern" | "plate";

/** The four places to wear something; the hat has a field of its own. */
export type Slot = "hat" | "neck" | "face" | "back";
/** Ids of the wearables in the places beside the hat. */
export type Worn = Partial<Record<Exclude<Slot, "hat">, string>>;

export interface Critter {
  id: string;
  name: string;
  speciesId: string;
  /** Placeholder colour, "#rrggbb". */
  colour: string;
  stats: Record<Terrain, number>;
  /** Cosmetic only, used by the view. */
  hat?: string;
  /** Cosmetic too; left out when there is nothing in it. */
  wear?: Worn;
  /** Cosmetic too. */
  looks?: readonly LookId[];
  /** Drawn this many times as large (events); the simulation never looks. */
  size?: number;
}

export interface Gadget {
  id: string;
  name: string;
  tier: "sprout" | "splash" | "sparkle" | "sunburst";
  terrains: Terrain[];
  boost: number;
  uses: number;
  /** Length of a use in reference seconds; metres are this times base speed. */
  secondsPerUse: number;
  /** Reference seconds of matching terrain before the first use. */
  chargeSeconds: number;
}

/** One friend for each terrain (relay). */
export type Team = Record<Terrain, Critter>;

export interface Entry {
  /** With a team, the friend of the first section. */
  critter: Critter;
  /** Relay: each section is raced by the friend of its terrain. */
  team?: Team;
  gadget: Gadget | null;
  lane: number;
  /** Race times at which a cheer dash starts; the rules are in cheers.ts. */
  cheers?: number[];
  /** Sparks on its Final Dash, 0 to SPARKS_MAX; none when left out. */
  sparks?: number;
}

export interface RaceInput {
  track: Track;
  entries: Entry[];
  seed: number;
  rule?: RuleId;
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
  /** Part of a cheer dash. */
  cheering: boolean;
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
  | {
      type: "quirk";
      time: number;
      lane: number;
      quirkId: string;
      helpful: boolean;
      sectionIndex: number;
    }
  /** A cheer dash starts; `use` counts from 1, CHEER_MAX is the Final Dash. */
  | {
      type: "cheer";
      time: number;
      lane: number;
      use: number;
      perfect: boolean;
      /** Those of a Final Dash; 0 for any other. */
      sparks: number;
      /** How long it lasts. */
      seconds: number;
    }
  | { type: "leadChange"; time: number; lane: number }
  | { type: "finish"; time: number; lane: number; place: number };

export type CheerEvent = Extract<RaceEvent, { type: "cheer" }>;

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
  /** Seconds won (or lost, if negative) against the same race without quirks. */
  quirkSaved: number;
  /** Seconds won by cheer dashes on the ground they covered; 0 without. */
  cheerSaved: number;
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
