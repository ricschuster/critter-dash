/** The six cups, their tracks and rivals (docs/design/06_prototype.md, "Cups"). */
import { withChallenger } from "./challenger";
import { findSpecies, power, TERRAINS, validateCritter } from "./critters";
import { GADGETS, gadgetAtLevel, TIER_INFO, type Tier } from "./gadgets";
import { sectionType } from "./sections";
import { trackRefSeconds, validateTrack } from "./tracks";
import { type StandIn, withoutTwins } from "./twins";
import type {
  Critter,
  Entry,
  Gadget,
  RaceInput,
  RuleId,
  SectionKind,
  Species,
  Terrain,
  ThemeId,
  Track,
} from "./types";

export interface CupRace {
  track: Track;
  rule?: RuleId;
  rivals: { critter: Critter; gadget: Gadget | null }[];
}

export interface Cup {
  id: string;
  name: string;
  ceiling: number;
  theme: ThemeId;
  prizeSpecies: string | null;
  races: CupRace[];
}

export const PLAYER_LANE = 3;
export const RACES_PER_CUP = 5;
export const RIVALS_PER_RACE = 5;

/** Rival skill factor by species leaning; the four average 1. */
const LEAN_SKILL = { strong: 1.15, second: 1.05, neutral: 0.95, weak: 0.85 };
/** The most a race's rivals may be weaker than those of the race before. */
const MOST_DIP = 0.07;

/** The five rivals' strength around the race share: 10% from best to worst. */
export const RIVAL_SPREAD: readonly number[] = [1.05, 1.025, 1, 0.975, 0.95];

interface RivalSpec {
  name: string;
  speciesId: string;
  colour: string;
}

interface TrackSpec {
  id: string;
  name: string;
  /** "run 4, swim 5": section kind and reference seconds. */
  layout: string;
  rule?: RuleId;
}

interface CupSpec {
  id: string;
  name: string;
  ceiling: number;
  theme: ThemeId;
  prizeSpecies: string | null;
  /** Rival average skill as a share of the ceiling, race by race. */
  share: readonly [number, number, number, number, number];
  /** Rival gadgets: tier and level, one per rival. */
  kit: readonly (readonly [Tier, number])[];
  rivals: readonly RivalSpec[];
  /** Of the other species: they step in for a twin of the player's critter. */
  spares: readonly RivalSpec[];
  tracks: readonly TrackSpec[];
}

const rival = (name: string, speciesId: string, colour: string): RivalSpec => ({
  name,
  speciesId,
  colour,
});

const race = (
  id: string,
  name: string,
  layout: string,
  rule?: RuleId,
): TrackSpec => (rule ? { id, name, layout, rule } : { id, name, layout });

/*
 * Track order in each cup: an even track first, then two-terrain tracks, one
 * special that is mostly one terrain, and an even final. A glide only comes
 * after enough climbing that the path stays above the start ground.
 */
const SPECS: readonly CupSpec[] = [
  {
    id: "meadow",
    name: "Meadow Cup",
    ceiling: 20,
    theme: "meadow",
    prizeSpecies: "otter",
    share: [0.26, 0.35, 0.4675, 0.5875, 0.715],
    kit: [
      ["sprout", 1],
      ["sprout", 1],
      ["sprout", 1],
      ["sprout", 1],
      ["sprout", 1],
    ],
    rivals: [
      rival("Clover", "fox", "#d98a3d"),
      rival("Burdock", "beaver", "#6e4a2f"),
      rival("Pippin", "flying-squirrel", "#9aa7c7"),
      rival("Tansy", "hare", "#d8bd8a"),
      rival("Mossy", "otter", "#5f6b4a"),
    ],
    spares: [
      rival("Thistle", "goat", "#cbbf9a"),
      rival("Sorrel", "red-panda", "#b8563a"),
      rival("Skylark", "puffin", "#46566b"),
    ],
    tracks: [
      race(
        "daisy-loop",
        "Daisy Loop",
        "run 3, swim 6, climb 5, run 3, glide 5, swim 5, run 3",
      ),
      race(
        "duckpond-dash",
        "Duckpond Dash",
        "run 4, swim 7, run 4, swim 6, run 4, swim 5",
      ),
      race(
        "haystack-hop",
        "Haystack Hop",
        "run 4, climb 6, run 3, glide 4, run 4, climb 5, run 2, glide 2",
      ),
      race(
        "lily-lake",
        "Lily Lake",
        "run 3, swim 9, swim 6, climb 3, swim 7, run 2",
      ),
      race(
        "windmill-way",
        "Windmill Way",
        "run 3, climb 6, run 2, glide 4, swim 6, climb 4, run 2, glide 3",
      ),
    ],
  },
  {
    id: "beach",
    name: "Seashell Cup",
    ceiling: 35,
    theme: "beach",
    prizeSpecies: "hare",
    share: [0.4875, 0.6175, 0.5825, 0.7125, 0.7025],
    kit: [
      ["splash", 1],
      ["sprout", 2],
      ["splash", 1],
      ["sprout", 2],
      ["splash", 1],
    ],
    rivals: [
      rival("Coral", "otter", "#e0796a"),
      rival("Skipper", "beaver", "#4f7c8a"),
      rival("Sandy", "fox", "#e3b35c"),
      rival("Marina", "puffin", "#37566e"),
      rival("Pebble", "goat", "#b9b4a8"),
    ],
    spares: [
      rival("Dune", "hare", "#d9b98c"),
      rival("Starfish", "red-panda", "#cf6a4e"),
      rival("Breezy", "flying-squirrel", "#8fb0c4"),
    ],
    tracks: [
      race(
        "shell-shore",
        "Shell Shore",
        "run 3, swim 5, climb 5, run 3, glide 5, swim 6, run 3",
      ),
      race(
        "tidepool-trot",
        "Tidepool Trot",
        "swim 5, run 5, swim 6, run 5, swim 5, run 4",
        "rain",
      ),
      race(
        "lighthouse-leap",
        "Lighthouse Leap",
        "run 3, climb 7, run 2, glide 5, run 3, climb 5, run 2, glide 3",
      ),
      race("long-sands", "Long Sands", "run 8, run 7, swim 4, run 7, run 4"),
      race(
        "pirate-cove",
        "Pirate Cove",
        "swim 6, climb 5, run 2, glide 5, swim 5, run 3, climb 4",
      ),
    ],
  },
  {
    id: "autumn",
    name: "Maple Cup",
    ceiling: 50,
    theme: "autumn",
    prizeSpecies: "goat",
    share: [0.55, 0.565, 0.6075, 0.6375, 0.7075],
    kit: [
      ["splash", 2],
      ["sparkle", 1],
      ["splash", 2],
      ["sparkle", 1],
      ["splash", 2],
    ],
    rivals: [
      rival("Chestnut", "flying-squirrel", "#a5714b"),
      rival("Bramble", "hare", "#8f6a55"),
      rival("Conker", "red-panda", "#a83f2a"),
      rival("Nutmeg", "fox", "#c96f2b"),
      rival("Willow", "otter", "#8a7a5c"),
    ],
    spares: [
      rival("Twiggy", "beaver", "#7a4a2c"),
      rival("Barley", "goat", "#cdb58a"),
      rival("Sloe", "puffin", "#4a3f5c"),
    ],
    tracks: [
      race(
        "maple-trail",
        "Maple Trail",
        "run 2, climb 5, run 2, glide 4, swim 7, run 2, swim 4, climb 4",
      ),
      race(
        "treetop-tumble",
        "Treetop Tumble",
        "climb 6, run 4, glide 4, climb 6, run 4, glide 4",
        "tailwind",
      ),
      race(
        "muddy-hollow",
        "Muddy Hollow",
        "run 4, swim 6, run 5, swim 6, run 4, swim 5",
        "mud",
      ),
      race(
        "great-oak",
        "Great Oak",
        "run 2, climb 8, climb 7, run 2, glide 3, climb 6, run 2",
      ),
      race(
        "pumpkin-patch",
        "Pumpkin Patch",
        "run 5, swim 6, climb 5, run 3, glide 3, swim 3, run 5",
      ),
    ],
  },
  {
    id: "canyon",
    name: "Red Rock Cup",
    ceiling: 65,
    theme: "canyon",
    prizeSpecies: "red-panda",
    share: [0.565, 0.615, 0.63, 0.7075, 0.7175],
    kit: [
      ["sparkle", 2],
      ["sparkle", 2],
      ["sunburst", 1],
      ["sparkle", 2],
      ["sunburst", 1],
    ],
    rivals: [
      rival("Rusty", "goat", "#b5653f"),
      rival("Dusty", "hare", "#c4a175"),
      rival("Ember", "fox", "#b8431f"),
      rival("Juniper", "red-panda", "#8e4b3a"),
      rival("Sage", "flying-squirrel", "#8d9c82"),
    ],
    spares: [
      rival("Umber", "beaver", "#8a5236"),
      rival("Cobble", "otter", "#96705a"),
      rival("Flint", "puffin", "#4d4a55"),
    ],
    tracks: [
      race(
        "mesa-circuit",
        "Mesa Circuit",
        "run 3, climb 6, run 2, glide 4, swim 8, run 3, climb 4",
      ),
      race(
        "cactus-climb",
        "Cactus Climb",
        "run 5, climb 5, run 5, climb 6, run 4, climb 5",
      ),
      race(
        "echo-gorge",
        "Echo Gorge",
        "climb 7, run 3, glide 5, climb 5, run 3, glide 4, run 3",
        "gadget-fest",
      ),
      race("dry-gulch", "Dry Gulch", "run 9, climb 3, run 8, run 6, swim 4"),
      race(
        "oasis-run",
        "Oasis Run",
        "swim 5, run 2, climb 6, run 2, glide 5, swim 7, run 3",
      ),
    ],
  },
  {
    id: "snow",
    name: "Snowflake Cup",
    ceiling: 80,
    theme: "snow",
    prizeSpecies: "puffin",
    share: [0.545, 0.59, 0.615, 0.65, 0.7325],
    kit: [
      ["sparkle", 4],
      ["sunburst", 2],
      ["sparkle", 4],
      ["sunburst", 2],
      ["sparkle", 4],
    ],
    rivals: [
      rival("Flurry", "puffin", "#6d7f99"),
      rival("Icicle", "goat", "#cfe0ea"),
      rival("Mitten", "red-panda", "#b25563"),
      rival("Frosty", "otter", "#8b95a5"),
      rival("Aurora", "hare", "#e9eef2"),
    ],
    spares: [
      rival("Timber", "beaver", "#7d6252"),
      rival("Nippy", "fox", "#dfe6ec"),
      rival("Drifty", "flying-squirrel", "#a9c0d6"),
    ],
    tracks: [
      race(
        "snowdrift-mile",
        "Snowdrift Mile",
        "run 3, swim 6, climb 5, run 2, glide 5, swim 6, run 3",
      ),
      race(
        "icy-inlet",
        "Icy Inlet",
        "swim 6, run 4, swim 6, run 5, swim 5, run 4",
        "rain",
      ),
      race(
        "blizzard-peak",
        "Blizzard Peak",
        "run 3, climb 7, run 2, glide 4, climb 6, run 2, glide 4, run 2",
      ),
      race(
        "frozen-falls",
        "Frozen Falls",
        "climb 8, climb 7, run 3, swim 4, climb 6, run 2",
      ),
      race(
        "sleigh-bell-way",
        "Sleigh Bell Way",
        "run 4, climb 6, run 3, glide 5, swim 7, run 5",
        "tailwind",
      ),
    ],
  },
  {
    id: "night",
    name: "Starlight Cup",
    ceiling: 100,
    theme: "night",
    prizeSpecies: null,
    share: [0.535, 0.585, 0.5975, 0.65, 0.7275],
    kit: [
      ["sunburst", 3],
      ["sunburst", 3],
      ["sparkle", 6],
      ["sunburst", 3],
      ["sparkle", 6],
    ],
    rivals: [
      rival("Comet", "flying-squirrel", "#5a5f9e"),
      rival("Luna", "puffin", "#8076b0"),
      rival("Orion", "red-panda", "#7a3b6e"),
      rival("Nova", "fox", "#d0607a"),
      rival("Dusk", "beaver", "#4a3f55"),
    ],
    spares: [
      rival("Eclipse", "otter", "#5b5478"),
      rival("Misty", "hare", "#a7a3c9"),
      rival("Zodiac", "goat", "#b9b2d6"),
    ],
    tracks: [
      race(
        "moonbeam-road",
        "Moonbeam Road",
        "run 3, climb 6, run 2, glide 5, swim 5, climb 3, run 2, swim 4",
      ),
      race(
        "glowworm-grotto",
        "Glowworm Grotto",
        "swim 7, climb 5, swim 6, climb 5, swim 7",
        "gadget-fest",
      ),
      race(
        "shooting-star",
        "Shooting Star",
        "climb 9, run 2, glide 2, run 3, glide 2, climb 5, run 2, glide 3, run 2",
      ),
      race(
        "midnight-meadow",
        "Midnight Meadow",
        "run 7, swim 4, run 8, run 7, climb 4",
      ),
      race(
        "milky-way",
        "Milky Way",
        "run 2, swim 7, climb 7, run 2, glide 6, swim 4, run 2",
        "mud",
      ),
    ],
  },
];

export function parseLayout(layout: string): Track["sections"] {
  return layout.split(", ").map((part) => {
    const [kind, seconds] = part.split(" ") as [SectionKind, string];
    return { kind, refSeconds: Number(seconds) };
  });
}

/** Skills averaging a share of the ceiling, shaped by the species' leanings. */
export function leanedStats(
  species: Species,
  share: number,
  ceiling: number,
): Record<Terrain, number> {
  const skill = (t: Terrain) => {
    const lean =
      t === species.strong
        ? LEAN_SKILL.strong
        : t === species.second
          ? LEAN_SKILL.second
          : t === species.weak
            ? LEAN_SKILL.weak
            : LEAN_SKILL.neutral;
    return Math.min(ceiling, Math.round(share * lean * ceiling));
  };
  return {
    run: skill("run"),
    swim: skill("swim"),
    climb: skill("climb"),
    fly: skill("fly"),
  };
}

const rivalId = (cup: CupSpec, name: string): string =>
  `${cup.id}-${name.toLowerCase()}`;

function rivalCritter(
  cup: CupSpec,
  spec: RivalSpec,
  share: number,
  spread: number,
): Critter {
  const species = findSpecies(spec.speciesId);
  if (!species) throw new Error(`Unknown species ${spec.speciesId}`);
  return {
    id: rivalId(cup, spec.name),
    name: spec.name,
    speciesId: spec.speciesId,
    colour: spec.colour,
    stats: leanedStats(species, share * spread, cup.ceiling),
  };
}

/** Reference seconds of a track that a gadget works on. */
function matchingSeconds(track: Track, g: Gadget): number {
  return track.sections
    .filter((s) => g.terrains.includes(sectionType(s.kind).terrain))
    .reduce((sum, s) => sum + s.refSeconds, 0);
}

/** About how much a gadget helps on a track: its boost over the seconds it runs. */
function gadgetWorth(track: Track, g: Gadget): number {
  const seconds = matchingSeconds(track, g) - g.chargeSeconds;
  return g.boost * Math.min(Math.max(seconds, 0), g.uses * g.secondsPerUse);
}

/** From this many of a gadget in a race, the next rival takes another one. */
export const SAME_GADGET_MAX = 2;
/** That other one must still work on this share of the track. */
const OTHER_HELPS = 1 / 3;

/**
 * A rival's gadget: the one of its tier that suits the track best, or worst for
 * a rival that picks badly. Ties rotate by rival so the field varies. `taken`
 * holds what the rivals before it carry.
 */
export function rivalGadget(
  track: Track,
  tier: Tier,
  level: number,
  badly: boolean,
  turn: number,
  taken: readonly Gadget[],
): Gadget {
  const sign = badly ? -1 : 1;
  const pool = GADGETS.filter((g) => g.tier === tier);
  const rotated = pool.map((_, i) => pool[(i + turn) % pool.length] as Gadget);
  const ranked = rotated.sort(
    (a, b) => sign * (gadgetWorth(track, b) - gadgetWorth(track, a)),
  );
  const needed = OTHER_HELPS * trackRefSeconds(track);
  const other = ranked.find(
    (g) =>
      taken.filter((t) => t.id === g.id).length < SAME_GADGET_MAX &&
      matchingSeconds(track, g) >= needed,
  );
  const best = ((!badly && other) || ranked[0]) as Gadget;
  return gadgetAtLevel(best.id, Math.min(level, TIER_INFO[tier].topLevel));
}

function buildCup(spec: CupSpec): Cup {
  return {
    id: spec.id,
    name: spec.name,
    ceiling: spec.ceiling,
    theme: spec.theme,
    prizeSpecies: spec.prizeSpecies,
    races: spec.tracks.map((t, raceIndex) => {
      const track: Track = {
        id: t.id,
        name: t.name,
        cupCeiling: spec.ceiling,
        theme: spec.theme,
        sections: parseLayout(t.layout),
      };
      const share = spec.share[raceIndex] as number;
      // One rival a race picks badly, so the choice of gadget shows.
      const badRival = (raceIndex * 2 + 1) % RIVALS_PER_RACE;
      const taken: Gadget[] = [];
      const rivals = spec.rivals.map((r, i) => {
        const [tier, level] = spec.kit[i] as readonly [Tier, number];
        // The best of the five moves round, so no rival leads every race.
        const spread = RIVAL_SPREAD[
          (i + raceIndex) % RIVALS_PER_RACE
        ] as number;
        const gadget = rivalGadget(
          track,
          tier,
          level,
          i === badRival,
          i,
          taken,
        );
        taken.push(gadget);
        return { critter: rivalCritter(spec, r, share, spread), gadget };
      });
      return t.rule ? { track, rule: t.rule, rivals } : { track, rivals };
    }),
  };
}

export const CUPS: readonly Cup[] = SPECS.map(buildCup);

/** All who can step in for a twin: the cups' spares, then their rivals. */
export const STAND_INS: readonly StandIn[] = (["spares", "rivals"] as const)
  .flatMap((list) => SPECS.map((cup) => ({ cup, list: cup[list] })))
  .flatMap(({ cup, list }) =>
    list.map(({ name, speciesId, colour }) => ({
      critter: { id: rivalId(cup, name), name, speciesId, colour },
      theme: cup.theme,
    })),
  );

/** The rivals' gadget tiers and levels in each cup, one per rival. */
export const CUP_KITS: readonly CupSpec["kit"][] = SPECS.map((s) => s.kit);

/**
 * More lead over the challenger where a race should be kind: in the first two
 * races of all, and a little in the first of every other cup.
 */
export function raceEase(cupIndex: number, raceIndex: number): number {
  if (cupIndex === 0 && raceIndex < 2) return 0.03;
  return raceIndex === 0 ? 0.01 : 0;
}

/** The rivals of a cup race for this critter: none is of its species. */
export function cupRivals(
  cupIndex: number,
  raceIndex: number,
  mine: Pick<Critter, "speciesId" | "name">,
): CupRace["rivals"] {
  const cup = CUPS[cupIndex];
  const cupRace = cup?.races[raceIndex];
  if (!cup || !cupRace) throw new Error(`No race ${cupIndex}/${raceIndex}`);
  return withoutTwins(
    cupRace.rivals,
    [mine.speciesId],
    STAND_INS,
    cup.theme,
    cup.ceiling,
    [mine.name],
  );
}

/**
 * The player in PLAYER_LANE (stats clamped to the ceiling), rivals around, one
 * of them the challenger. `best` is the player's best gadget for this race.
 */
export function cupRaceInput(
  cupIndex: number,
  raceIndex: number,
  playerCritter: Critter,
  playerGadget: Gadget | null,
  seed: number,
  best: Gadget | null = playerGadget,
): RaceInput {
  const cup = CUPS[cupIndex];
  const cupRace = cup?.races[raceIndex];
  if (!cup || !cupRace) throw new Error(`No race ${cupIndex}/${raceIndex}`);
  const stats = { ...playerCritter.stats };
  for (const t of TERRAINS) stats[t] = Math.min(stats[t], cup.ceiling);
  const mine = { ...playerCritter, stats };
  const { rivals } = withChallenger(
    cupRivals(cupIndex, raceIndex, playerCritter),
    { critter: mine, gadget: best },
    cupRace.track,
    cupRace.rule,
    raceEase(cupIndex, raceIndex),
  );
  const entries: Entry[] = rivals.map((r, i) => ({
    ...r,
    lane: i < PLAYER_LANE ? i : i + 1,
  }));
  entries.splice(PLAYER_LANE, 0, {
    critter: mine,
    gadget: playerGadget,
    lane: PLAYER_LANE,
  });
  const input: RaceInput = { track: cupRace.track, seed, entries };
  if (cupRace.rule) input.rule = cupRace.rule;
  return input;
}

/** Returns a list of problems; empty means valid. */
export function validateCup(cup: Cup): string[] {
  const errors: string[] = [];
  if (!cup.id) errors.push("id is empty");
  if (!cup.name.trim()) errors.push("name is empty");
  if (!(cup.ceiling > 0)) errors.push("ceiling must be above 0");
  if (cup.prizeSpecies !== null && !findSpecies(cup.prizeSpecies))
    errors.push(`unknown prize species "${cup.prizeSpecies}"`);
  if (cup.races.length !== RACES_PER_CUP)
    errors.push(`needs ${RACES_PER_CUP} races, has ${cup.races.length}`);
  const seconds: Record<Terrain, number> = {
    run: 0,
    swim: 0,
    climb: 0,
    fly: 0,
  };
  let total = 0;
  const names = cup.races[0]?.rivals.map((r) => r.critter.name).join();
  let lastPower = 0;
  cup.races.forEach(({ track, rivals }, i) => {
    const at = `race ${i + 1}`;
    for (const e of validateTrack(track)) errors.push(`${at}: ${e}`);
    if (track.cupCeiling !== cup.ceiling) errors.push(`${at}: wrong ceiling`);
    if (track.theme !== cup.theme) errors.push(`${at}: wrong theme`);
    for (const s of track.sections)
      seconds[sectionType(s.kind).terrain] += s.refSeconds;
    total += trackRefSeconds(track);
    if (rivals.length !== RIVALS_PER_RACE)
      errors.push(`${at}: needs ${RIVALS_PER_RACE} rivals`);
    if (rivals.map((r) => r.critter.name).join() !== names)
      errors.push(`${at}: rivals differ from race 1`);
    for (const { critter } of rivals) {
      for (const e of validateCritter(critter))
        errors.push(`${at} ${critter.name}: ${e}`);
      if (TERRAINS.some((t) => critter.stats[t] > cup.ceiling))
        errors.push(`${at} ${critter.name}: stat above the ceiling`);
    }
    const sum = rivals.reduce((a, r) => a + power(r.critter), 0);
    // A little weaker is fine where the track itself is harder.
    if (sum < (1 - MOST_DIP) * lastPower)
      errors.push(`${at}: rivals much weaker than before`);
    lastPower = sum;
  });
  // Fair use of the terrains: each has at least 12% of the cup's seconds.
  for (const t of TERRAINS) {
    if (seconds[t] < 0.12 * total) errors.push(`too little ${t}`);
  }
  const rules = cup.races.filter((r) => r.rule).length;
  if (rules > 2) errors.push("more than two special rules");
  return errors;
}
