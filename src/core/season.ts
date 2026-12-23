/**
 * The four festivals of the year (docs/design/11_playtest_wishes.md, E): when
 * they run and what they bring. A day is the whole number that the app makes
 * from the device's date; nothing here knows what time it is.
 */
import type { BoxKind } from "./boxKinds";

export type FestivalId = "winter" | "spring" | "summer" | "lantern";

/** A present of the track. */
export type Gift =
  | { kind: "wear"; id: string }
  | { kind: "item"; id: string }
  | { kind: "friend"; speciesId: string }
  | { kind: "box"; box: BoxKind }
  /** Before the cup scale. */
  | { kind: "coins"; coins: number };

export interface TrackStep {
  /** Tokens at which it is handed out. */
  tokens: number;
  gift: Gift;
}

export interface Festival {
  id: FestivalId;
  name: string;
  /** After "Comes": "in December", "at Easter". */
  when: string;
  token: { id: string; name: string; many: string };
  /** Ids of its things to wear; the first is on the track. */
  wearables: readonly string[];
  /** Id of its thing for home (habitat.ts, FESTIVAL_ITEMS). */
  item: string;
  /** Species id. */
  friend: string | null;
  /** The presents, by tokens; `trackStep` also has the ones after the last. */
  track: readonly TrackStep[];
}

/** One time that a festival is held; both days are included. */
export interface FestivalRun {
  id: FestivalId;
  /** Of the start: winter is a single festival across New Year. */
  year: number;
  start: number;
  end: number;
}

export interface FestivalNow extends FestivalRun {
  /** With today: 1 on the last day. */
  daysLeft: number;
}

/** What a player has reached in a festival (`Profile.festival`). */
export interface FestivalState {
  id: FestivalId;
  year: number;
  tokens: number;
  /** Presents of the track handed out. */
  given: number;
  /** How many of them the player has looked at; none when left out. */
  seen?: number;
}

/** Tokens for the friend, or for a second box where there is none. */
export const FRIEND_TOKENS = 15;
/** After the last present of the track a Festival Box comes every so many. */
export const MORE_EVERY = 20;

const festival = (
  id: FestivalId,
  name: string,
  when: string,
  token: Festival["token"],
  wearables: readonly [string, ...string[]],
  item: string,
  friend: string | null,
): Festival => ({
  id,
  name,
  when,
  token,
  wearables,
  item,
  friend,
  track: [
    { tokens: 3, gift: { kind: "wear", id: wearables[0] } },
    { tokens: 8, gift: { kind: "coins", coins: 60 } },
    {
      tokens: FRIEND_TOKENS,
      gift: friend
        ? { kind: "friend", speciesId: friend }
        : { kind: "box", box: "legendary" },
    },
    { tokens: 25, gift: { kind: "box", box: "festival" } },
    { tokens: 35, gift: { kind: "item", id: item } },
    { tokens: 50, gift: { kind: "box", box: "cute" } },
    { tokens: 65, gift: { kind: "box", box: "festival" } },
    { tokens: 85, gift: { kind: "box", box: "legendary" } },
  ],
});

/** In the order of the year, from January. */
export const FESTIVALS: readonly Festival[] = [
  festival(
    "spring",
    "Spring Festival",
    "at Easter",
    { id: "painted-egg", name: "Painted Egg", many: "painted eggs" },
    ["bunny-ears", "egg-hat", "carrot-tie"],
    "egg-nest",
    "easter-bunny",
  ),
  festival(
    "summer",
    "Summer Festival",
    "in July",
    { id: "seashell", name: "Seashell", many: "seashells" },
    ["ice-cream-hat", "snorkel-mask", "shell-necklace"],
    "sand-castle",
    null,
  ),
  festival(
    "lantern",
    "Lantern Festival",
    "in October",
    { id: "pumpkin", name: "Pumpkin", many: "pumpkins" },
    ["witch-hat", "pumpkin-hat", "bat-cape"],
    "jack-lantern",
    "spider",
  ),
  festival(
    "winter",
    "Winter Festival",
    "in December",
    { id: "snowflake", name: "Snowflake", many: "snowflakes" },
    ["santa-hat", "antler-band", "candy-scarf"],
    "christmas-tree",
    "reindeer",
  ),
];

export const isFestival = (id: unknown): id is FestivalId =>
  FESTIVALS.some((f) => f.id === id);

export const findFestival = (id: FestivalId): Festival =>
  FESTIVALS.find((f) => f.id === id) as Festival;

/** Present number `index` (from 0) of a track that never ends. */
export function trackStep(id: FestivalId, index: number): TrackStep {
  const { track } = findFestival(id);
  const last = track.length - 1;
  return (
    track[index] ?? {
      tokens: (track[last] as TrackStep).tokens + MORE_EVERY * (index - last),
      gift: { kind: "box", box: "festival" },
    }
  );
}

/** How many presents these tokens have reached. */
export function stepsReached(id: FestivalId, tokens: number): number {
  let n = 0;
  while (trackStep(id, n).tokens <= tokens) n++;
  return n;
}

/* The calendar. */

export interface CalendarDate {
  year: number;
  /** 1 to 12. */
  month: number;
  /** From 1. */
  date: number;
}

const DAY_MS = 86_400_000;

/** The day number of a date. */
export const dayFrom = (year: number, month: number, date: number): number =>
  Math.round(Date.UTC(year, month - 1, date) / DAY_MS);

export function dateFrom(day: number): CalendarDate {
  const d = new Date(day * DAY_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    date: d.getUTCDate(),
  };
}

/** Easter Sunday, by the rule of the Gregorian calendar. */
export function easterOf(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = b - Math.floor(b / 4) - Math.floor((8 * b + 13) / 25);
  const h = (19 * a + d + 15) % 30;
  const i = h - Math.floor((a + 11 * h) / 319);
  const j = 2 * (b % 4) + 2 * Math.floor(c / 4) - (c % 4) - i + 32;
  const k = j % 7;
  const month = Math.floor((i + k + 90) / 25);
  return dayFrom(year, month, (i + k + month + 19) % 32);
}

/** Weeks start on Monday. */
export const weekOf = (day: number): number => Math.floor((day + 3) / 7);

/** The Monday of a week. */
export const weekStart = (week: number): number => 7 * week - 3;

function runOf(id: FestivalId, year: number): FestivalRun {
  const run = (start: number, end: number) => ({ id, year, start, end });
  switch (id) {
    case "winter":
      return run(dayFrom(year, 12, 1), dayFrom(year + 1, 1, 6));
    case "spring":
      return run(easterOf(year) - 21, easterOf(year) + 7);
    case "summer":
      return run(dayFrom(year, 7, 1), dayFrom(year, 8, 15));
    case "lantern":
      return run(dayFrom(year, 10, 10), dayFrom(year, 11, 5));
  }
}

/** All that start in the year of a day, the one before or the one after. */
function runsNear(day: number): FestivalRun[] {
  const { year } = dateFrom(day);
  return [year - 1, year, year + 1].flatMap((y) =>
    FESTIVALS.map((f) => runOf(f.id, y)),
  );
}

/** Days from a day to the last one of a run, both counted; 0 when over. */
export const daysLeft = (run: FestivalRun, day: number): number =>
  Math.max(0, run.end - day + 1);

/** Days until a run starts; 0 once it has. */
export const daysUntil = (run: FestivalRun, day: number): number =>
  Math.max(0, run.start - day);

/** The festival that runs on a day. */
export function festivalOf(day: number): FestivalNow | null {
  const run = runsNear(day).find((r) => r.start <= day && day <= r.end);
  return run ? { ...run, daysLeft: daysLeft(run, day) } : null;
}

/** The first that starts after a day. */
export function nextFestival(day: number): FestivalRun {
  return runsNear(day).find((r) => r.start > day) as FestivalRun;
}

/** The last that was over before a day. */
export function lastFestival(day: number): FestivalRun {
  return runsNear(day)
    .filter((r) => r.end < day)
    .at(-1) as FestivalRun;
}

/** Whose things a Festival Box has: of the one that runs, or the last one. */
export const boxFestival = (day: number): FestivalId =>
  (festivalOf(day) ?? lastFestival(day)).id;

/** What to say at home on a few days of the year; null on all others. */
export function greetingOf(day: number): string | null {
  const { year, month, date } = dateFrom(day);
  if (month === 12 && date >= 24 && date <= 26) return "Merry Christmas!";
  if (month === 1 && date === 1) return "Happy New Year!";
  if (month === 10 && date === 31) return "Happy Halloween!";
  const sinceEaster = day - easterOf(year);
  return sinceEaster === 0 || sinceEaster === 1 ? "Happy Easter!" : null;
}
