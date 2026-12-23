/**
 * The event of the week (docs/design/11_playtest_wishes.md, F): eight that take
 * turns, the same for everybody, each with three rounds. What a round pays is in
 * settle.ts.
 */
import { calmSeconds } from "../challenger";
import { mix, wearablesFor } from "../cosmetics";
import { findSpecies, SPECIES, TERRAINS } from "../critters";
import { CUPS, RIVAL_SPREAD, RIVALS_PER_RACE } from "../cups";
import { GADGETS, gadgetAtLevel } from "../gadgets";
import { createRng, hashSeed, type Rng } from "../rng";
import { FESTIVALS, festivalOf, weekStart } from "../season";
import { scaleStats } from "../skills";
import type {
  Critter,
  Gadget,
  RuleId,
  Slot,
  Species,
  ThemeId,
  Track,
} from "../types";
import { equip, RIVAL_SPECIES, type Rival, shuffle } from "./rivals";
import { keptStats } from "./stats";
import { ruleFits, wildTrack } from "./wild";

export type EventId =
  | "piggy-parade"
  | "giant-race"
  | "turbo-day"
  | "penguin-party"
  | "gadget-storm"
  | "costume-ball"
  | "tiny-race"
  | "lion-kings";

export interface GameEvent {
  id: EventId;
  name: string;
  /** What is special, in a few words. */
  words: string;
  /** Always in this world; else in those the player has reached. */
  theme?: ThemeId;
  rule?: RuleId;
  /** How large everybody is drawn, the player too. */
  size?: number;
}

/** In the order in which they take turns. */
export const EVENTS: readonly [GameEvent, ...GameEvent[]] = [
  {
    id: "piggy-parade",
    name: "Piggy Parade",
    words: "Five pigs in funny hats",
    rule: "mud",
  },
  { id: "giant-race", name: "Giant Race", words: "Can you beat the giant?" },
  {
    id: "turbo-day",
    name: "Turbo Day",
    words: "Everyone is super fast",
    rule: "turbo",
  },
  {
    id: "penguin-party",
    name: "Penguin Party",
    words: "Five penguins in the snow",
    theme: "snow",
  },
  {
    id: "gadget-storm",
    name: "Gadget Storm",
    words: "Top gadgets, extra strong",
    rule: "gadget-fest",
  },
  {
    id: "costume-ball",
    name: "Costume Ball",
    words: "Everyone is dressed up",
  },
  {
    id: "tiny-race",
    name: "Tiny Race",
    words: "Everyone is tiny",
    rule: "tailwind",
    size: 0.6,
  },
  {
    id: "lion-kings",
    name: "Lion Kings",
    words: "Five lions with crowns",
    theme: "canyon",
  },
];

/** Rivals are matched as in a Wild Race at this streak, by round. */
export const EVENT_STREAKS: readonly number[] = [0, 1, 3];
/**
 * In the later cups, where gadgets are strong, the last round has rivals a
 * little weaker than that: it has to be won, and should be within a few tries.
 */
const LAST_ROUND_EASE = 0.965;
const EASE_FROM_CUP = 3;

/** For the skill of the rivals, on top of the streak. */
export const eventEase = (round: number, cupIndex: number): number =>
  round === EVENT_STREAKS.length - 1 && cupIndex >= EASE_FROM_CUP
    ? LAST_ROUND_EASE
    : 1;

/** How large the giant is drawn. */
export const GIANT = 1.7;
/** The giant is in the lane beside the player, on the side away from the camera. */
const GIANT_AT = 2;

const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** The event of a week (`weekOf`). */
export const eventOf = (week: number): GameEvent =>
  EVENTS[mod(week, EVENTS.length)] ?? EVENTS[0];

/** Days until the event of a week is over, with today: 7 on a Monday. */
export const eventDaysLeft = (week: number, day: number): number =>
  Math.max(0, weekStart(week + 1) - day);

/** The same for everybody in that cup, and another one in each round. */
export function eventTrack(
  week: number,
  round: number,
  cupIndex: number,
): { track: Track; rule?: RuleId } {
  const { theme, rule } = eventOf(week);
  const worlds = CUPS.slice(0, cupIndex + 1);
  const world = theme ?? worlds[mod(week + round, worlds.length)]?.theme;
  const seed = hashSeed(week, round, "event-track");
  let { track } = wildTrack(seed, cupIndex, world);
  // One on which its rule matters.
  for (let i = 1; i < 200 && rule && !ruleFits(rule, track); i++)
    track = wildTrack(seed + i, cupIndex, world).track;
  track = { ...track, id: `event-${week}-${round}` };
  return rule ? { track, rule } : { track };
}

/* The rivals. */

interface Parade {
  speciesId: string;
  names: readonly string[];
  colours: readonly string[];
  slot: Slot;
  things: readonly string[];
}

/** Events in which all five rivals are of one species. */
const PARADES: Partial<Record<EventId, Parade>> = {
  "piggy-parade": {
    speciesId: "pig",
    names: ["Snuffle", "Trotter", "Curly", "Squeaky", "Oinky", "Wiggly"],
    colours: ["#f7a1b8", "#f3c9b0", "#e88a9c", "#c98f7a", "#f6d3dc", "#9c7a78"],
    slot: "hat",
    things: [
      "chef-hat",
      "frog-hood",
      "strawberry-hat",
      "top-hat",
      "viking-helmet",
      "cowboy-hat",
      "pancake-hat",
      "propeller-cap",
    ],
  },
  "penguin-party": {
    speciesId: "penguin",
    names: ["Waddles", "Chilly", "Snowplop", "Slider", "Flipper", "Shiver"],
    colours: ["#25262d", "#33476b", "#5a4a6e", "#2f5d62", "#6b7488", "#6e3f4c"],
    slot: "neck",
    things: [
      "red-scarf",
      "striped-scarf",
      "rainbow-scarf",
      "cloud-scarf",
      "candy-scarf",
    ],
  },
  "lion-kings": {
    speciesId: "lion",
    names: ["Rex", "Duke", "Sultan", "Kingsley", "Thunder", "Caesar"],
    colours: ["#f2b23e", "#e0913a", "#f3e2b8", "#c9743a", "#d9b98a", "#a8683f"],
    slot: "hat",
    things: ["crown"],
  },
};

const BALL_NAMES = [
  "Glitter",
  "Ruffles",
  "Sequin",
  "Velvet",
  "Domino",
  "Tutu",
  "Fancy",
  "Bowtie",
];
/** At most this much of a dye, so that a species still looks like itself. */
const BALL_TINT = 0.25;
const BALL_DYES = ["#f7c531", "#5fd6a5", "#c2457d", "#5ab7f2", "#2b2f6b"];

const rgb = (hex: string): number[] =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** How unlike two colours are, 0 to about 440. */
export const colourGap = (a: string, b: string): number => {
  const [x, y] = [rgb(a), rgb(b)];
  return Math.hypot(...x.map((v, i) => v - (y[i] as number)));
};

const withThing = (critter: Critter, slot: Slot, id: string): Critter =>
  slot === "hat"
    ? { ...critter, hat: id }
    : { ...critter, wear: { ...critter.wear, [slot]: id } };

/** Five pigs, penguins or lions, none in the colour of the player's own. */
function paradeCast(
  { speciesId, names, colours, slot, things }: Parade,
  mine: Critter,
  taken: ReadonlySet<string>,
  rng: Rng,
): Omit<Critter, "stats">[] {
  const free = shuffle(
    rng,
    names.filter((n) => !taken.has(n)),
  );
  // The one most like the player's critter stays at home.
  const furs = shuffle(rng, colours).sort(
    (a, b) => colourGap(b, mine.colour) - colourGap(a, mine.colour),
  );
  const own = slot === "hat" ? mine.hat : mine.wear?.[slot];
  const others = things.filter((t) => t !== own);
  const worn = shuffle(rng, others.length > 0 ? others : things);
  return Array.from({ length: RIVALS_PER_RACE }, (_, i) => {
    const name = (free[i] ?? names[i]) as string;
    const critter = {
      id: `event-${name.toLowerCase().replace(" ", "-")}`,
      name,
      speciesId,
      colour: furs[i] as string,
    } as Critter;
    return withThing(critter, slot, worn[i % worn.length] as string);
  });
}

/** The festival that runs in all of a week, if there is one. */
function festivalIn(week: number) {
  const first = festivalOf(weekStart(week));
  const last = festivalOf(weekStart(week + 1) - 1);
  return first && first.id === last?.id && first.year === last.year
    ? first.id
    : null;
}

/** Five of different species, dressed in all four places, nothing twice. */
function ballCast(
  week: number,
  mine: Critter,
  taken: ReadonlySet<string>,
  rng: Rng,
): Omit<Critter, "stats">[] {
  const festival = festivalIn(week);
  const away = FESTIVALS.filter((f) => f.id !== festival);
  const guests = shuffle(
    rng,
    SPECIES.filter(
      (s) =>
        s.id !== mine.speciesId && away.every(({ friend }) => friend !== s.id),
    ),
  );
  const closet = (slot: Slot) =>
    shuffle(
      rng,
      wearablesFor(slot).filter(
        (w) => w.from === festival || away.every((f) => f.id !== w.from),
      ),
    ).map((w) => w.id);
  const slots = (["hat", "neck", "face", "back"] as const).map(
    (slot) => [slot, closet(slot)] as const,
  );
  const names = shuffle(
    rng,
    BALL_NAMES.filter((n) => !taken.has(n)),
  );
  const dyes = shuffle(rng, BALL_DYES);
  return guests.slice(0, RIVALS_PER_RACE).map((s: Species, i) => {
    const name = (names[i] ?? s.name) as string;
    const critter = {
      id: `event-${name.toLowerCase()}`,
      name,
      speciesId: s.id,
      colour: mix(s.colour, dyes[i % dyes.length] as string, BALL_TINT),
    } as Critter;
    return slots.reduce(
      (c, [slot, ids]) => withThing(c, slot, ids[i] as string),
      critter,
    );
  });
}

/** The rival with just the skill that takes it this many seconds, if any does. */
function paced(rival: Rival, goal: number, track: Track, rule?: RuleId): Rival {
  const { critter } = rival;
  const at = (total: number): Rival => ({
    ...rival,
    critter: {
      ...critter,
      stats: scaleStats(critter.stats, total, track.cupCeiling),
    },
  });
  let low = TERRAINS.length;
  let high = TERRAINS.length * track.cupCeiling;
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    if (calmSeconds(at(middle), track, rule) > goal) low = middle;
    else high = middle;
  }
  return at(high);
}

/**
 * A cast as strong as rivals of the cups with this average skill. Five of one
 * kind, or a species new to racing, would else be far too fast on a track that
 * suits them and far too slow on others.
 */
function matched(
  cast: readonly Omit<Critter, "stats">[],
  average: number,
  { track, rule }: { track: Track; rule?: RuleId },
  rng: Rng,
): Omit<Rival, "gadget">[] {
  const ceiling = track.cupCeiling;
  const spreads = shuffle(rng, RIVAL_SPREAD);
  return cast.map((look, i) => {
    const share = (average * (spreads[i] as number)) / ceiling;
    const like = (speciesId: string): Rival => {
      const critter = { ...look, speciesId } as Critter;
      const stats = keptStats(critter, share, ceiling);
      return { critter: { ...critter, stats }, gadget: null };
    };
    const goal =
      RIVAL_SPECIES.reduce(
        (sum, s) => sum + calmSeconds(like(s.id), track, rule),
        0,
      ) / RIVAL_SPECIES.length;
    const { critter } = paced(like(look.speciesId), goal, track, rule);
    return { critter };
  });
}

/** Level of the rivals' gadgets in the Gadget Storm. */
const STORM_LEVEL = 5;

/** Five different gadgets of the two top tiers that help here, the best first. */
function stormGadgets(track: Track, rng: Rng): Gadget[] {
  const terrains = new Set(
    track.sections.map((s) => (s.kind === "glide" ? "fly" : s.kind)),
  );
  const of = (tier: Gadget["tier"]) =>
    shuffle(
      rng,
      GADGETS.filter(
        (g) => g.tier === tier && g.terrains.some((t) => terrains.has(t)),
      ),
    );
  const top = [...of("sunburst"), ...of("sparkle")];
  return Array.from({ length: RIVALS_PER_RACE }, (_, i) =>
    gadgetAtLevel((top[i % top.length] as Gadget).id, STORM_LEVEL),
  );
}

/** The rivals of a round, and which of them has to be the one to beat. */
export function eventRivals(
  { week, round }: { week: number; round: number },
  made: { track: Track; rule?: RuleId },
  /** Skill of a middling rival. */
  average: number,
  mine: Critter,
  cupIndex: number,
  names: readonly string[],
  /** Rivals from the cups with that skill. */
  mixed: (seed: number) => Rival[],
): { rivals: Rival[]; star?: number } {
  const event = eventOf(week);
  const { track, rule } = made;
  const rng = createRng(hashSeed(week, round, "event-rivals"));
  const taken = new Set(names);
  const dressed = (cast: readonly Omit<Critter, "stats">[]) => ({
    rivals: equip(matched(cast, average, made, rng), track, cupIndex, rng),
  });
  const parade = PARADES[event.id];
  if (parade && findSpecies(parade.speciesId))
    return dressed(paradeCast(parade, mine, taken, rng));
  if (event.id === "costume-ball")
    return dressed(ballCast(week, mine, taken, rng));

  const rivals = mixed(hashSeed(week, round, "event-mixed"));
  const seconds = (r: Rival) => calmSeconds(r, track, rule);
  if (event.id === "giant-race") {
    const best = rivals.reduce((a, b) => (seconds(b) < seconds(a) ? b : a));
    const giant = { ...best, critter: { ...best.critter, size: GIANT } };
    const others = rivals.filter((r) => r !== best);
    return {
      rivals: [...others.slice(0, GIANT_AT), giant, ...others.slice(GIANT_AT)],
      star: GIANT_AT,
    };
  }
  if (event.id === "gadget-storm") {
    // The gadget does what the skill did before, so nobody is stronger for it.
    const top = stormGadgets(track, rng);
    return {
      rivals: rivals.map((r, i) =>
        paced({ ...r, gadget: top[i] as Gadget }, seconds(r), track, rule),
      ),
    };
  }
  const { size } = event;
  if (!size) return { rivals };
  return {
    rivals: rivals.map((r) => ({ ...r, critter: { ...r.critter, size } })),
  };
}
