/** What each race is: when it opens, its track, its rivals and its lanes. */
import { type Racer, withChallenger } from "../challenger";
import { TERRAINS } from "../critters";
import {
  CUPS,
  type Cup,
  cupRaceInput,
  cupRivals,
  PLAYER_LANE,
  RACES_PER_CUP,
  RIVAL_SPREAD,
  RIVALS_PER_RACE,
  raceEase,
  STAND_INS,
} from "../cups";
import { gadgetAtLevel } from "../gadgets";
import {
  activeOwned,
  bestOwnedGadget,
  cupWon,
  EVENT_ROUNDS,
  eventDone,
  findOwned,
  isChampion,
  type OwnedCritter,
  type Profile,
  raceUnlocked,
  toRaceCritter,
} from "../profile";
import { createRng, hashSeed } from "../rng";
import { sectionType } from "../sections";
import { SIM_CONFIG, statFactor } from "../simulation";
import { scaleStats } from "../skills";
import { trackRefSeconds } from "../tracks";
import { withoutTwins } from "../twins";
import type {
  Critter,
  Entry,
  Gadget,
  RaceInput,
  RuleId,
  Team,
  Terrain,
  Track,
  TrackSection,
} from "../types";
import { guestOf } from "../visitor";
import { RELAY_TRACKS, TRAIL_TRACKS } from "./courses";
import {
  EVENT_STREAKS,
  eventEase,
  eventOf,
  eventRivals,
  eventTrack,
} from "./event";
import {
  castRival,
  equip,
  likingSpecies,
  RIVAL_SPECIES,
  type Rival,
  shuffle,
} from "./rivals";
import { STAR_CUPS } from "./stars";
import { RELAY_STEPS, TRAIL_STEPS } from "./state";
import { keptStats } from "./stats";
import { relayTeam } from "./team";
import { GUEST_AT, visitTrack, withGuest } from "./visit";
import { terrainSeconds, wildTrack } from "./wild";

export interface FamilyPlayer {
  profileId: string;
  gadgetId: string | null;
}

export type RaceRef =
  | { mode: "cup"; cup: number; race: number }
  | { mode: "star"; cup: number; race: number }
  | { mode: "wild"; seed: number }
  /** The visitor of a day. */
  | { mode: "visit"; day: number }
  /** The event of a week (`weekOf`); rounds from 0. */
  | { mode: "event"; week: number; round: number }
  | { mode: "trail"; terrain: Terrain; step: number }
  | { mode: "relay"; step: number }
  | { mode: "family"; seed: number; fair: boolean; players: FamilyPlayer[] };
export type ModeId = RaceRef["mode"];
export type FamilyRef = Extract<RaceRef, { mode: "family" }>;

export interface RacePlan {
  ref: RaceRef;
  title: string;
  track: Track;
  rule?: RuleId;
  ceiling: number;
  /** In lane order, around the player or players. */
  rivals: Rival[];
  /** The rival to beat, by critter id; none in a family race. */
  challenger: string | null;
}

export const LANES = RIVALS_PER_RACE + 1;
export const FAMILY_MIN = 2;

/* Tuning (docs/design/07_beta.md, "Balance results"). */

/** Wild rivals' average skill against the player's, and its growth. */
export const WILD_START = 0.9875;
export const WILD_PER_STREAK = 0.015;
export const WILD_MOST = 1.2;
/** Rivals' average skill as a share of the ceiling, by trail race. */
export const TRAIL_SHARE: Record<Terrain, readonly number[]> = {
  run: [0.595, 0.6325, 0.585, 0.5675, 0.6025, 0.6125],
  swim: [0.5875, 0.5975, 0.615, 0.61, 0.62, 0.6],
  climb: [0.56, 0.6025, 0.61, 0.595, 0.6025, 0.59],
  fly: [0.56, 0.57, 0.615, 0.57, 0.515, 0.5525],
};
export const RELAY_SHARE: readonly number[] = [
  0.51, 0.5175, 0.53, 0.515, 0.5175,
];
/** The friends of a rival team all like their legs, so luck is on their side. */
export const RELAY_EASE = 0.015;
/** Average skill in a fair family race, as a share of the ceiling. */
export const FAIR_SHARE = 0.6;
/** Family race rivals' average skill against that of the players. */
export const FAMILY_RIVALS = 0.88;

const TRAIL_NAMES: Record<Terrain, string> = {
  run: "Run Trail",
  swim: "Swim Trail",
  climb: "Climb Trail",
  fly: "Fly Trail",
};

/** Five rival teams; everyone likes the leg they race. */
const RIVAL_TEAMS: readonly Record<Terrain, string>[] = [
  { run: "fox", swim: "beaver", climb: "goat", fly: "flying-squirrel" },
  { run: "hare", swim: "otter", climb: "red-panda", fly: "puffin" },
  { run: "fox", swim: "otter", climb: "goat", fly: "puffin" },
  { run: "hare", swim: "beaver", climb: "red-panda", fly: "flying-squirrel" },
  { run: "goat", swim: "beaver", climb: "red-panda", fly: "puffin" },
];

const cleared = (p: Profile): number => p.steps.reduce((a, b) => a + b, 0);

/** `need` says in plain words what opens a closed mode; "" when open. */
export function modeOpen(
  p: Profile,
  mode: ModeId,
  playerCount: number,
): { open: boolean; need: string } {
  const say = (open: boolean, need: string) => ({
    open,
    need: open ? "" : need,
  });
  switch (mode) {
    case "cup":
      return say(true, "");
    case "star":
      return say(isChampion(p), "Win all six cups");
    case "wild":
      return say(cleared(p) >= 1, "Clear your first cup race");
    case "event":
      return say(cleared(p) >= 1, "Clear your first cup race");
    case "visit":
      return say(cupWon(p, 0), `Win the ${(CUPS[0] as Cup).name}`);
    case "trail":
      return say(cleared(p) >= 2, "Clear two cup races");
    case "relay":
      return say(
        cupWon(p, 0) && p.critters.length >= TERRAINS.length,
        `Win the ${(CUPS[0] as Cup).name}`,
      );
    case "family":
      return say(playerCount >= FAMILY_MIN, "Add a second player");
  }
}

const isStep = (n: number, steps: number): boolean =>
  Number.isInteger(n) && n >= 0 && n < steps;

export function refOpen(p: Profile, ref: RaceRef): boolean {
  switch (ref.mode) {
    case "cup":
      return raceUnlocked(p, ref.cup, ref.race);
    case "star":
      return (
        modeOpen(p, "star", 1).open &&
        isStep(ref.cup, STAR_CUPS.length) &&
        isStep(ref.race, RACES_PER_CUP) &&
        ref.race <= (p.modes.stars[ref.cup] ?? 0)
      );
    case "wild":
      return modeOpen(p, "wild", 1).open;
    case "visit":
      return modeOpen(p, "visit", 1).open && Number.isSafeInteger(ref.day);
    case "event":
      return (
        modeOpen(p, "event", 1).open &&
        Number.isSafeInteger(ref.week) &&
        isStep(ref.round, EVENT_ROUNDS) &&
        // A race of a week that is over stays a race, for its coins.
        (ref.round <= eventDone(p, ref.week) || ref.week < p.event.week)
      );
    case "trail":
      return (
        modeOpen(p, "trail", 1).open &&
        isStep(ref.step, TRAIL_STEPS) &&
        ref.step <= p.cup
      );
    case "relay":
      return (
        modeOpen(p, "relay", 1).open &&
        isStep(ref.step, RELAY_STEPS) &&
        ref.step + 1 <= p.cup
      );
    case "family": {
      const ids = new Set(ref.players.map((x) => x.profileId));
      return (
        ids.size === ref.players.length &&
        ids.size <= LANES &&
        modeOpen(p, "family", ids.size).open
      );
    }
  }
}

export function averageSkill(stats: Record<Terrain, number>): number {
  return TERRAINS.reduce((sum, t) => sum + stats[t], 0) / TERRAINS.length;
}

/**
 * The skill that, held in all four, would take a track's reference seconds as
 * long as these skills do. Weighted by the seconds on each terrain and averaged
 * by time, so a slow leg counts for as much as it costs.
 */
export function trackSkill(
  stats: Record<Terrain, number>,
  track: Track,
): number {
  const ceiling = track.cupCeiling;
  const seconds = terrainSeconds(track.sections);
  const time = TERRAINS.reduce(
    (sum, t) => sum + seconds[t] / statFactor(stats[t], ceiling),
    0,
  );
  const factor = trackRefSeconds(track) / time;
  return (factor * SIM_CONFIG.statDivisor - SIM_CONFIG.statOffset) * ceiling;
}

function clamped(critter: Critter, ceiling: number): Critter {
  const stats = { ...critter.stats };
  for (const t of TERRAINS) stats[t] = Math.min(stats[t], ceiling);
  return { ...critter, stats };
}

/** Rival skill against the player's at a streak. */
export function wildFactor(streak: number): number {
  return Math.min(WILD_MOST, WILD_START + WILD_PER_STREAK * streak);
}

const spreadAt = (i: number): number =>
  RIVAL_SPREAD[i % RIVAL_SPREAD.length] as number;

/** For all modes with made-up rivals, except relays. */
const noTwins = <R extends { critter: Critter }>(
  rivals: readonly R[],
  mine: readonly string[],
  { theme, cupCeiling }: Track,
  names: readonly string[],
): R[] => withoutTwins(rivals, mine, STAND_INS, theme, cupCeiling, names);

/** Rivals of mixed species around an average skill (not a share). */
function mixedRivals(
  seed: number,
  cupIndex: number,
  track: Track,
  average: number,
  count: number,
  names: readonly string[],
  /** Species of the players, which no rival has. */
  mine: readonly string[],
): Rival[] {
  const rng = createRng(hashSeed(seed, cupIndex, "wild-rivals"));
  const taken = new Set(names);
  const { cupCeiling } = track;
  const spreads = shuffle(rng, RIVAL_SPREAD);
  const rivals = shuffle(rng, RIVAL_SPECIES)
    .slice(0, count)
    .map((s, i) => {
      const share = (average * (spreads[i] as number)) / cupCeiling;
      const critter = castRival(rng, s.id, share, cupCeiling, taken);
      const stats = keptStats(critter, share, cupCeiling);
      return { critter: { ...critter, stats } };
    });
  return equip(noTwins(rivals, mine, track, names), track, cupIndex, rng);
}

function trailRivals(
  p: Profile,
  terrain: Terrain,
  step: number,
  track: Track,
): Rival[] {
  const rng = createRng(hashSeed(step, TERRAINS.indexOf(terrain), "trail"));
  const names = p.critters.map((c) => c.name);
  const taken = new Set(names);
  const share = TRAIL_SHARE[terrain][step] as number;
  const rivals = likingSpecies(rng, terrain).map((id, i) => ({
    critter: castRival(
      rng,
      id,
      share * spreadAt(i + step),
      track.cupCeiling,
      taken,
    ),
  }));
  const mine = [activeOwned(p).speciesId];
  return equip(noTwins(rivals, mine, track, names), track, step, rng);
}

const firstTerrain = (track: Track): Terrain =>
  sectionType((track.sections[0] as TrackSection).kind).terrain;

function relayRivals(p: Profile, step: number, track: Track): Rival[] {
  const rng = createRng(hashSeed(step, 0, "relay"));
  const taken = new Set(p.critters.map((c) => c.name));
  const share = RELAY_SHARE[step] as number;
  const rivals = RIVAL_TEAMS.map((ids, i) => {
    const friend = (t: Terrain) =>
      castRival(
        rng,
        ids[t],
        share * spreadAt(i + step),
        track.cupCeiling,
        taken,
      );
    const team: Team = {
      run: friend("run"),
      swim: friend("swim"),
      climb: friend("climb"),
      fly: friend("fly"),
    };
    return { critter: team[firstTerrain(track)], team };
  });
  return equip(rivals, track, step + 1, rng);
}

/** The profiles taking part, in the order of the ref. */
function familyProfiles(ref: FamilyRef, profiles: readonly Profile[]) {
  return ref.players.map(({ profileId, gadgetId }) => {
    const profile = profiles.find((x) => x.id === profileId);
    if (!profile) throw new Error(`No player ${profileId}`);
    return { profile, gadgetId };
  });
}

function familyCup(ref: FamilyRef, profiles: readonly Profile[]): number {
  const cups = familyProfiles(ref, profiles).map((x) => x.profile.cup);
  return ref.fair ? Math.min(...cups) : Math.max(...cups);
}

function familyCritter(
  profile: Profile,
  fair: boolean,
  ceiling: number,
): Critter {
  const critter = toRaceCritter(profile, activeOwned(profile));
  if (!fair) return clamped(critter, ceiling);
  const total = TERRAINS.length * FAIR_SHARE * ceiling;
  return { ...critter, stats: scaleStats(critter.stats, total, ceiling) };
}

/** Lanes from the player's own outward. */
const LANES_OUTWARD: readonly number[] = Array.from(
  { length: LANES },
  (_, i) => i,
).sort((a, b) => Math.abs(a - PLAYER_LANE) - Math.abs(b - PLAYER_LANE));

/** Lane by profile id: the opener in the player's lane, the others beside. */
export function familyLanes(
  ref: FamilyRef,
  openerId: string,
): Record<string, number> {
  const ids = ref.players.map((x) => x.profileId);
  const order = ids.includes(openerId)
    ? [openerId, ...ids.filter((id) => id !== openerId)]
    : ids;
  return Object.fromEntries(
    order.map((id, i) => [id, LANES_OUTWARD[i] as number]),
  );
}

/** The player's critter or team with the best gadget they own for a race. */
function ownRacer(
  p: Profile,
  { mode }: RaceRef,
  track: Track,
  rule?: RuleId,
): Racer {
  const ceiling = track.cupCeiling;
  const gadget = (team?: Team) => bestOwnedGadget(p, track, rule, team);
  if (mode === "relay") {
    const team = raceTeam(p, ceiling);
    return { critter: team[firstTerrain(track)], team, gadget: gadget(team) };
  }
  const critter = clamped(toRaceCritter(p, activeOwned(p)), ceiling);
  return { critter, gadget: gadget() };
}

/** More lead over the challenger than usual (see `withChallenger`). */
function easeOf(ref: RaceRef): number {
  if (ref.mode === "relay") return RELAY_EASE;
  return ref.mode === "cup" ? raceEase(ref.cup, ref.race) : 0;
}

/** What the setup screen shows. A family race needs the save's profiles. */
export function planRace(
  p: Profile,
  ref: RaceRef,
  profiles: readonly Profile[] = [p],
): RacePlan {
  const plan = (
    title: string,
    { track, rule }: { track: Track; rule?: RuleId },
    cast: Rival[],
    /** Index of the rival who is the one to beat, whatever the player has. */
    star?: number,
  ): RacePlan => {
    const field =
      ref.mode === "family"
        ? { rivals: cast, challenger: null }
        : withChallenger(
            cast,
            ownRacer(p, ref, track, rule),
            track,
            rule,
            easeOf(ref),
            star === undefined ? undefined : cast[star]?.critter.id,
          );
    const made = { ref, title, track, ceiling: track.cupCeiling, ...field };
    return rule ? { ...made, rule } : made;
  };
  switch (ref.mode) {
    case "cup": {
      const cup = CUPS[ref.cup];
      const race = cup?.races[ref.race];
      if (!cup || !race) throw new Error(`No race ${ref.cup}/${ref.race}`);
      return plan(cup.name, race, cupRivals(ref.cup, ref.race, activeOwned(p)));
    }
    case "star": {
      const cup = STAR_CUPS[ref.cup];
      const race = cup?.races[ref.race];
      if (!cup || !race) throw new Error(`No star race ${ref.cup}/${ref.race}`);
      const me = activeOwned(p);
      const rivals = noTwins(race.rivals, [me.speciesId], race.track, [
        me.name,
      ]);
      return plan(cup.name, race, rivals);
    }
    case "wild": {
      const made = wildTrack(ref.seed, p.cup);
      const mine = clamped(
        toRaceCritter(p, activeOwned(p)),
        made.track.cupCeiling,
      );
      const average =
        trackSkill(mine.stats, made.track) * wildFactor(p.modes.streak);
      const names = p.critters.map((c) => c.name);
      return plan(
        "Wild Race",
        made,
        mixedRivals(
          ref.seed,
          p.cup,
          made.track,
          average,
          RIVALS_PER_RACE,
          names,
          [mine.speciesId],
        ),
      );
    }
    case "visit": {
      const made = visitTrack(ref.day, p.cup);
      const { cupCeiling } = made.track;
      const mine = clamped(toRaceCritter(p, activeOwned(p)), cupCeiling);
      const average = trackSkill(mine.stats, made.track) * WILD_START;
      const guest = guestOf(ref.day);
      const others = mixedRivals(
        ref.day,
        p.cup,
        made.track,
        average,
        RIVALS_PER_RACE - 1,
        [guest.name, ...p.critters.map((c) => c.name)],
        [mine.speciesId, guest.speciesId],
      );
      return plan(
        "Visitor",
        made,
        withGuest(ref.day, guest, others, average, mine, p.cup, made),
        GUEST_AT,
      );
    }
    case "event": {
      const { week, round } = ref;
      const made = eventTrack(week, round, p.cup);
      const mine = clamped(
        toRaceCritter(p, activeOwned(p)),
        made.track.cupCeiling,
      );
      const average =
        trackSkill(mine.stats, made.track) *
        wildFactor(EVENT_STREAKS[round] as number) *
        eventEase(round, p.cup);
      const names = p.critters.map((c) => c.name);
      const { rivals, star } = eventRivals(
        ref,
        made,
        average,
        mine,
        p.cup,
        names,
        (seed) =>
          mixedRivals(
            seed,
            p.cup,
            made.track,
            average,
            RIVALS_PER_RACE,
            names,
            [mine.speciesId],
          ),
      );
      return plan(eventOf(week).name, made, rivals, star);
    }
    case "trail": {
      const track = TRAIL_TRACKS[ref.terrain][ref.step];
      if (!track) throw new Error(`No trail ${ref.terrain}/${ref.step}`);
      return plan(
        `${TRAIL_NAMES[ref.terrain]} ${ref.step + 1}`,
        { track },
        trailRivals(p, ref.terrain, ref.step, track),
      );
    }
    case "relay": {
      const track = RELAY_TRACKS[ref.step];
      if (!track) throw new Error(`No relay ${ref.step}`);
      return plan(
        `Relay ${ref.step + 1}`,
        { track },
        relayRivals(p, ref.step, track),
      );
    }
    case "family": {
      const cupIndex = familyCup(ref, profiles);
      const made = wildTrack(ref.seed, cupIndex);
      const players = familyProfiles(ref, profiles);
      const critters = players.map((x) =>
        familyCritter(x.profile, ref.fair, made.track.cupCeiling),
      );
      const average =
        critters.reduce((a, c) => a + averageSkill(c.stats), 0) /
        critters.length;
      return plan(
        "Family Race",
        made,
        mixedRivals(
          ref.seed,
          cupIndex,
          made.track,
          average * FAMILY_RIVALS,
          LANES - critters.length,
          [...critters, ...players.map((x) => x.profile)].map((x) => x.name),
          critters.map((c) => c.speciesId),
        ),
      );
    }
  }
}

/** The player's relay team as race critters, skills up to the ceiling. */
export function raceTeam(p: Profile, ceiling: number): Team {
  const ids = relayTeam(p);
  const friend = (t: Terrain) =>
    clamped(toRaceCritter(p, findOwned(p, ids[t]) as OwnedCritter), ceiling);
  return {
    run: friend("run"),
    swim: friend("swim"),
    climb: friend("climb"),
    fly: friend("fly"),
  };
}

/**
 * The race itself. In a family race every gadget, also that of the player who
 * opened it, comes from the ref and `gadget` is not used.
 */
export function raceInput(
  p: Profile,
  ref: RaceRef,
  gadget: Gadget | null,
  seed: number,
  profiles: readonly Profile[] = [p],
): RaceInput {
  const race = ref.mode === "cup" && CUPS[ref.cup]?.races[ref.race];
  if (ref.mode === "cup" && race)
    return cupRaceInput(
      ref.cup,
      ref.race,
      toRaceCritter(p, activeOwned(p)),
      gadget,
      seed,
      ownRacer(p, ref, race.track, race.rule).gadget,
    );
  const { track, rule, ceiling, rivals } = planRace(p, ref, profiles);
  const mine: Entry[] = [];
  if (ref.mode === "family") {
    const lanes = familyLanes(ref, p.id);
    for (const { profile, gadgetId } of familyProfiles(ref, profiles)) {
      const level = gadgetId === null ? undefined : profile.gadgets[gadgetId];
      mine.push({
        critter: familyCritter(profile, ref.fair, ceiling),
        gadget:
          gadgetId !== null && level !== undefined
            ? gadgetAtLevel(gadgetId, level)
            : null,
        lane: lanes[profile.id] as number,
      });
    }
  } else if (ref.mode === "relay") {
    const team = raceTeam(p, ceiling);
    const critter = team[firstTerrain(track)];
    mine.push({ critter, team, gadget, lane: PLAYER_LANE });
  } else {
    const critter = clamped(toRaceCritter(p, activeOwned(p)), ceiling);
    const size = ref.mode === "event" ? eventOf(ref.week).size : undefined;
    mine.push({
      critter: size ? { ...critter, size } : critter,
      gadget,
      lane: PLAYER_LANE,
    });
  }
  const used = mine.map((e) => e.lane);
  const free = Array.from({ length: LANES }, (_, i) => i).filter(
    (lane) => !used.includes(lane),
  );
  const entries = [
    ...mine,
    ...rivals.map((r, i) => ({ ...r, lane: free[i] as number })),
  ].sort((a, b) => a.lane - b.lane);
  const input: RaceInput = { track, seed, entries };
  return rule ? { ...input, rule } : input;
}
