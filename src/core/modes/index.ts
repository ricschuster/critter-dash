/** The race modes (docs/design/07_beta.md, "Race modes" and "Contracts"). */
export { RELAY_TRACKS, TRAIL_TRACKS } from "./courses";
export {
  EVENTS,
  type EventId,
  eventDaysLeft,
  eventOf,
  eventTrack,
  type GameEvent,
} from "./event";
export * from "./plan";
export type { Rival } from "./rivals";
export * from "./settle";
export { STAR_CEILING, STAR_CUPS } from "./stars";
export * from "./state";
export * from "./stats";
export * from "./team";
export { visitTrack } from "./visit";
export { GLIDE_PER_CLIMB, terrainSeconds, wildTrack } from "./wild";
