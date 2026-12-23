/** Which button on the home screen pulses: always one sensible next step. */
import { boxCount } from "../core/boxKinds";
import { trainingDue, usefulUpgrade } from "../core/nextRace";
import { isChampion, type Profile } from "../core/profile";
import { type FestivalRun, festivalOf } from "../core/season";
import { shopReady, upgradesReady } from "./collect";

/** Marked as seen at the first level up. */
export const UPGRADE_HINT = "upgrade";

/** Marked as seen when the big celebration starts. */
export const ENDING_HINT = "ending";

/** The last cup is won, but the celebration was not seen yet. */
export function endingDue(p: Profile): boolean {
  return isChampion(p) && !p.seenHints.includes(ENDING_HINT);
}

export interface NextStep {
  go: "train" | "race" | "box" | "gadgets" | "festival";
}

/** A level up helps in the next race, and was not pointed at since the last. */
export function upgradeDue(p: Profile): boolean {
  return p.racesRun > p.gadgetsAt && usefulUpgrade(p) !== null;
}

/** The player went to look: home is quiet about gadgets until the next race. */
export const markGadgetsSeen = (p: Profile): Profile =>
  p.gadgetsAt === p.racesRun ? p : { ...p, gadgetsAt: p.racesRun };

const FESTIVAL_HINT = "festival-";
const festivalHint = ({ id, year }: Pick<FestivalRun, "id" | "year">) =>
  `${FESTIVAL_HINT}${id}-${year}`;

/** The page was opened. In place of the one before: the list does not grow. */
export function markFestivalSeen(
  p: Profile,
  run: Pick<FestivalRun, "id" | "year">,
): Profile {
  const hint = festivalHint(run);
  if (p.seenHints.includes(hint)) return p;
  const others = p.seenHints.filter((h) => !h.startsWith(FESTIVAL_HINT));
  return { ...p, seenHints: [...others, hint] };
}

/**
 * The festival's button waits for the first sticker, like the album's, so that
 * a new player has one step less.
 */
export const festivalShows = (p: Profile): boolean => p.album.earned.length > 0;

/** A festival runs whose page the player has not opened yet. */
export function festivalNew(p: Profile, day: number): boolean {
  const run = festivalOf(day);
  return (
    run !== null &&
    p.racesRun > 0 &&
    festivalShows(p) &&
    !p.seenHints.includes(festivalHint(run))
  );
}

/**
 * Boxes first, a new festival, then the first level up ever, later any that helps in the next
 * race, once between two races. Then training until the critter is
 * ready for the next race, and then that race. Without the day no festival runs.
 */
export function homeHint(p: Profile, day?: number): NextStep {
  const seen = (hint: string) => p.seenHints.includes(hint);
  if (boxCount(p) > 0) return { go: "box" };
  if (day !== undefined && festivalNew(p, day)) return { go: "festival" };
  if (upgradesReady(p).length > 0 && !seen(UPGRADE_HINT))
    return { go: "gadgets" };
  if (seen(UPGRADE_HINT) && upgradeDue(p)) return { go: "gadgets" };
  return { go: trainingDue(p) ? "train" : "race" };
}

export type HomeTile = "train" | "gadgets" | "shop" | "box";

/**
 * The buttons under "Race". A new player starts with training only; the others
 * come when there is something in them, so that nothing empty calls for a tap.
 */
export function homeTiles(p: Profile): HomeTile[] {
  const raced = (races: number) => p.racesRun >= races;
  return [
    "train",
    ...(raced(1) ? (["gadgets"] as const) : []),
    ...(raced(2) || shopReady(p) ? (["shop"] as const) : []),
    ...(raced(3) || boxCount(p) > 0 ? (["box"] as const) : []),
  ];
}
