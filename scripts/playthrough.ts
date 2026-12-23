/**
 * Simulated players go from a new profile through all six cups (not a gate).
 * `npm run playthrough`, `PLAY_SEEDS=200` for more. The "mixing" players also
 * race the other modes between cup races.
 */
import { awardAlbum, goalCoins } from "../src/core/album";
import { COSMETIC_IDS } from "../src/core/cosmetics";
import { STARTER_SPECIES, TERRAINS } from "../src/core/critters";
import { CUPS, cupRaceInput, PLAYER_LANE } from "../src/core/cups";
import { findGadget } from "../src/core/gadgets";
import {
  nearShare,
  type RaceShape,
  raceShape,
  steadyCheers,
  winShape,
} from "../src/core/harness";
import {
  GOLD,
  planRace,
  type RaceRef,
  raceInput,
  raceTeam,
  refOpen,
  settle,
  starCount,
  TRAIL_STEPS,
} from "../src/core/modes";
import {
  activeOwned,
  applyRace,
  applyTraining,
  bestOwnedGadget,
  buyCosmetic,
  buyGadget,
  ceilingFor,
  levelCoins,
  levelOf,
  newProfile,
  nextBox,
  openBox,
  type Profile,
  price,
  selectCritter,
  shopGadgets,
  toRaceCritter,
  upgradeGadget,
} from "../src/core/progress";
import { createRng, hashSeed, type Rng } from "../src/core/rng";
import { sectionType } from "../src/core/sections";
import { racerFor, simulateRace } from "../src/core/simulation";
import { countRace } from "../src/core/tally";
import type { Stars } from "../src/core/training/stars";
import type { RaceInput, Terrain, Track } from "../src/core/types";

const SEEDS = Number(process.env.PLAY_SEEDS ?? 50);
/** Training runs before each race attempt. */
const RUNS_PER_RACE = 2;
/** The Star Cups after the ending: training runs a race, and players. */
const STAR_RUNS_PER_RACE = 4;
const STAR_SEEDS = 10;
/** A player gives up after this many races. */
const RACE_LIMIT = 600;

interface Sim {
  /** Chances of 1, 2 and 3 stars. */
  odds: readonly [number, number, number];
  /** Races with each new friend from the moment it joins. */
  swaps: boolean;
  /** Also races the other modes. */
  mixes?: boolean;
  /** Cup races a day, with one race with the visitor each day. */
  perDay?: number;
}

/** A wild race before every this many cup races. */
const WILD_EVERY = 4;
/** Trail races and relays before a cup race, while some are waiting. */
const SIDE_PER_RACE = 2;
/** A trail race or relay is raced again once if the first gave no gold. */
const SIDE_TRIES = 2;

const CASUAL = [0.45, 0.45, 0.1] as const;
const GOOD = [0.05, 0.45, 0.5] as const;
const PLAYERS: Record<string, Sim> = {
  casual: { odds: CASUAL, swaps: false },
  good: { odds: GOOD, swaps: false },
  "casual, swapping": { odds: CASUAL, swaps: true },
  "good, swapping": { odds: GOOD, swaps: true },
  "casual, mixing": { odds: CASUAL, swaps: false, mixes: true },
  "good, mixing": { odds: GOOD, swaps: false, mixes: true },
  "casual, visited, 3 a day": { odds: CASUAL, swaps: false, perDay: 3 },
  "good, visited, 3 a day": { odds: GOOD, swaps: false, perDay: 3 },
  "good, visited, 15 a day": { odds: GOOD, swaps: false, perDay: 15 },
};

interface CupTally {
  runs: number;
  races: number;
  retries: number;
  worst: number;
  earned: number;
  /** Races outside the cups. */
  side: number;
  cosmetics: number;
  unspent: number;
  gadgets: number;
  species: number;
  news: number;
  /** In the album at the end of the cup, and what stickers paid during it. */
  stickers: number;
  stickerCoins: number;
}

const zero = (): CupTally => ({
  runs: 0,
  races: 0,
  retries: 0,
  worst: 0,
  earned: 0,
  side: 0,
  cosmetics: 0,
  unspent: 0,
  gadgets: 0,
  species: 0,
  news: 0,
  stickers: 0,
  stickerCoins: 0,
});

/** The skill with the most to gain on this track. */
function usefulSkill(p: Profile, track: Track): Terrain {
  const stats = activeOwned(p).stats;
  const ceiling = ceilingFor(p);
  const seconds = (t: Terrain) =>
    track.sections
      .filter((s) => sectionType(s.kind).terrain === t)
      .reduce((sum, s) => sum + s.refSeconds, 0);
  const worth = (t: Terrain) => seconds(t) * (ceiling - stats[t]);
  return TERRAINS.reduce((a, b) => (worth(b) > worth(a) ? b : a));
}

/** Gadgets, tiers, species and cosmetics owned: one "new thing" each. */
function things(p: Profile): number {
  return Object.keys(p.gadgets).length + p.critters.length + p.cosmetics.length;
}

/** New shop gadgets first, then levels for the gadget in use, then a hat. */
function spend(p: Profile, track: Track): Profile {
  let next = p;
  const wanted = shopGadgets(next).sort(
    (a, b) => (price(b) as number) - (price(a) as number),
  );
  for (const id of wanted) next = buyGadget(next, id);
  const inUse = bestOwnedGadget(next, track);
  if (inUse) {
    // Do not put coins into an old tier while saving for a new gadget.
    const tier = findGadget(inUse.id)?.tier;
    if (tier !== "sprout" || next.cup === 0) {
      for (;;) {
        const up = upgradeGadget(next, inUse.id);
        if (up === next) break;
        next = up;
      }
    }
  }
  const hats = COSMETIC_IDS.filter((c) => !next.cosmetics.includes(c)).sort(
    (a, b) => (price(a) as number) - (price(b) as number),
  );
  const cheapest = hats[0];
  if (cheapest && next.coins >= (price(cheapest) as number) + 150)
    next = buyCosmetic(next, cheapest);
  return next;
}

function stars(rng: Rng, odds: readonly [number, number, number]): Stars {
  const roll = rng.next();
  return roll < odds[0] ? 1 : roll < odds[0] + odds[1] ? 2 : 3;
}

/** Every trail race and relay, by cup. */
const SIDE_REFS: readonly RaceRef[] = CUPS.flatMap((_, step) => [
  ...(step < TRAIL_STEPS
    ? TERRAINS.map((terrain) => ({ mode: "trail" as const, terrain, step }))
    : []),
  ...(step > 0 ? [{ mode: "relay" as const, step: step - 1 }] : []),
]);

function medalOf(p: Profile, ref: RaceRef): number {
  if (ref.mode === "trail") return p.modes.trails[ref.terrain][ref.step] ?? 0;
  return ref.mode === "relay" ? (p.modes.relays[ref.step] ?? 0) : 0;
}

/** The shape of every race, by kind: without cheering and with two dashes. */
const shapes = new Map<string, { none: RaceShape[]; two: RaceShape[] }>();

function noteShape(kind: string, input: RaceInput) {
  const both = shapes.get(kind) ?? { none: [], two: [] };
  shapes.set(kind, both);
  both.none.push(raceShape(simulateRace(input)));
  const cheers = steadyCheers(2);
  const entries = input.entries.map((e) =>
    e.lane === PLAYER_LANE ? { ...e, cheers } : e,
  );
  both.two.push(raceShape(simulateRace({ ...input, entries })));
}

/** Every trail race and relay once more, by someone who has won all cups. */
function sideAfterEnding(p: Profile, rng: Rng) {
  for (const ref of SIDE_REFS) {
    const team = ref.mode === "relay" ? raceTeam(p, 100) : undefined;
    const { track } = planRace(p, ref);
    const gadget = bestOwnedGadget(p, track, undefined, team);
    const input = raceInput(p, ref, gadget, Math.floor(rng.next() * 2 ** 31));
    noteShape(`${ref.mode}, after`, input);
  }
}

function sideRace(p: Profile, ref: RaceRef, rng: Rng) {
  const { track, rule } = planRace(p, ref);
  const gadget = bestOwnedGadget(p, track, rule);
  const input = raceInput(p, ref, gadget, Math.floor(rng.next() * 2 ** 31));
  noteShape(ref.mode, input);
  const result = simulateRace(input);
  const out = settle(p, ref, racerFor(result, PLAYER_LANE).place);
  return { ...out, profile: countRace(out.profile, result, PLAYER_LANE) };
}

/** The first try at a cup race, without cheering. */
interface FirstTry {
  cup: number;
  race: number;
  place: number;
  near: number;
}

function play(seed: number, { odds, swaps, mixes, perDay }: Sim) {
  const firsts: FirstTry[] = [];
  const tried = new Map<RaceRef, number>();
  const rng = createRng(hashSeed(seed, 0, "playthrough"));
  const starter = STARTER_SPECIES[seed % STARTER_SPECIES.length] as string;
  let p = selectCritter(newProfile(`sim${seed}`, "Sim", starter), starter);
  const cups = CUPS.map(zero);
  let tries = 0;
  let total = 0;
  let won = 0;
  while (won < CUPS.length && total < RACE_LIMIT) {
    const cupIndex = p.cup;
    const tally = cups[cupIndex] as CupTally;
    const raceIndex = p.steps[cupIndex] as number;
    const cupRace = CUPS[cupIndex]?.races[raceIndex];
    if (!cupRace) throw new Error(`No race ${cupIndex}/${raceIndex}`);
    const owned = things(p);
    for (let i = 0; i < RUNS_PER_RACE; i++) {
      const out = applyTraining(
        p,
        usefulSkill(p, cupRace.track),
        stars(rng, odds),
      );
      p = out.profile;
      tally.earned += out.coins;
      tally.runs++;
    }
    if (mixes) {
      const waiting = SIDE_REFS.filter(
        (ref) =>
          refOpen(p, ref) &&
          medalOf(p, ref) < GOLD &&
          (tried.get(ref) ?? 0) < SIDE_TRIES,
      )
        // Everything once before anything twice.
        .sort((a, b) => (tried.get(a) ?? 0) - (tried.get(b) ?? 0))
        .slice(0, SIDE_PER_RACE);
      const wild: RaceRef = {
        mode: "wild",
        seed: Math.floor(rng.next() * 2 ** 31),
      };
      if (total % WILD_EVERY === WILD_EVERY - 1 && refOpen(p, wild))
        waiting.push(wild);
      for (const ref of waiting) {
        tried.set(ref, (tried.get(ref) ?? 0) + 1);
        const out = sideRace(p, ref, rng);
        p = out.profile;
        tally.earned += out.coins;
        tally.side++;
      }
    }
    if (perDay) {
      const day = 20_000 + 100 * seed + Math.floor(total / perDay);
      const visit: RaceRef = { mode: "visit", day };
      if (p.visitor.day !== day && refOpen(p, visit)) {
        const out = sideRace(p, visit, rng);
        p = out.profile;
        tally.earned += out.coins;
        tally.side++;
      }
    }
    p = spend(p, cupRace.track);
    const gadget = bestOwnedGadget(p, cupRace.track, cupRace.rule);
    const input = cupRaceInput(
      cupIndex,
      raceIndex,
      toRaceCritter(p, activeOwned(p)),
      gadget,
      Math.floor(rng.next() * 2 ** 31),
    );
    noteShape("cup", input);
    const result = simulateRace(input);
    const { place } = racerFor(result, PLAYER_LANE);
    if (tries === 0)
      firsts.push({
        cup: cupIndex,
        race: raceIndex,
        place,
        near: nearShare(result),
      });
    const out = applyRace(p, cupIndex, raceIndex, place);
    p = countRace(out.profile, result, PLAYER_LANE);
    if (swaps && out.newSpecies) p = selectCritter(p, out.newSpecies);
    tally.races++;
    total++;
    tally.earned += out.coins;
    if (out.advanced) {
      tries = 0;
    } else {
      tries++;
      tally.retries++;
      tally.worst = Math.max(tally.worst, tries);
    }
    for (let kind = nextBox(p); kind; kind = nextBox(p)) {
      const box = openBox(p, Math.floor(rng.next() * 2 ** 31), kind);
      p = box.profile;
      tally.earned += box.prize?.coins ?? 0;
    }
    const had = p.album.earned.length;
    p = awardAlbum(p);
    tally.stickerCoins += goalCoins(p.album.earned.slice(had));
    p = spend(p, cupRace.track);
    tally.news += things(p) - owned;
    if (out.cupWon) {
      won++;
      tally.unspent = p.coins;
      tally.gadgets = Object.keys(p.gadgets).length;
      tally.species = p.critters.length;
      tally.cosmetics = p.cosmetics.length;
      tally.stickers = p.album.earned.length;
    }
  }
  if (won === CUPS.length)
    sideAfterEnding(p, createRng(hashSeed(seed, 1, "after")));
  return {
    cups,
    won,
    firsts,
    friends: friendsOf(p),
    stars:
      won === CUPS.length && seed <= STAR_SEEDS
        ? playStars(p, rng, odds)
        : null,
  };
}

/** The best friend's level, and what all levels have paid. */
const friendsOf = (p: Profile) => ({
  best: Math.max(...p.critters.map(levelOf)),
  coins: sumOf(p.critters.map((c) => levelCoins(1, levelOf(c)))),
});
const sumOf = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

/** The Star Cups after the ending: races and stickers at each star. */
function playStars(
  start: Profile,
  rng: Rng,
  odds: readonly [number, number, number],
) {
  let p = start;
  const at: {
    races: number;
    runs: number;
    stickers: number;
    best: number;
  }[] = [];
  let races = 0;
  let runs = 0;
  while (at.length < CUPS.length && races < RACE_LIMIT) {
    const cup = starCount(p);
    const ref: RaceRef = { mode: "star", cup, race: p.modes.stars[cup] ?? 0 };
    const { track } = planRace(p, ref);
    for (let i = 0; i < STAR_RUNS_PER_RACE; i++) {
      p = applyTraining(p, usefulSkill(p, track), stars(rng, odds)).profile;
      runs++;
    }
    p = spend(p, track);
    p = sideRace(p, ref, rng).profile;
    races++;
    for (let kind = nextBox(p); kind; kind = nextBox(p))
      p = openBox(p, Math.floor(rng.next() * 2 ** 31), kind).profile;
    p = awardAlbum(p);
    if (starCount(p) > cup)
      at.push({
        races,
        runs,
        stickers: p.album.earned.length,
        best: friendsOf(p).best,
      });
  }
  return { at, coins: p.coins };
}

const start = Date.now();
const allFirsts: FirstTry[] = [];
for (const [name, sim] of Object.entries(PLAYERS)) {
  const runs = Array.from({ length: SEEDS }, (_, i) => play(i + 1, sim));
  allFirsts.push(...runs.flatMap((r) => r.firsts));
  const finished = runs.filter((r) => r.won === CUPS.length).length;
  console.log(`\n${name} player, ${SEEDS} seeds, ${finished} won all cups`);
  console.log(
    "  cup            runs  races retries worst >4 tries  earned unspent gadgets species races/new  side  hats stickers coins",
  );
  CUPS.forEach((cup, i) => {
    const done = runs
      .filter((r) => r.won > i)
      .map((r) => r.cups[i] as CupTally);
    const mean = (f: (t: CupTally) => number) =>
      done.reduce((sum, t) => sum + f(t), 0) / Math.max(done.length, 1);
    const col = (x: number, width: number, digits = 0) =>
      x.toFixed(digits).padStart(width);
    console.log(
      `  ${cup.name.padEnd(13)}${col(
        mean((t) => t.runs),
        6,
      )}${col(
        mean((t) => t.races),
        7,
        1,
      )}${col(
        mean((t) => t.retries),
        8,
        1,
      )}${col(
        mean((t) => t.worst),
        6,
        1,
      )}${col(100 * mean((t) => (t.worst > 4 ? 1 : 0)), 7)}%  ${col(
        mean((t) => t.earned),
        8,
      )}${col(
        mean((t) => t.unspent),
        8,
      )}${col(
        mean((t) => t.gadgets),
        8,
        1,
      )}${col(
        mean((t) => t.species),
        8,
        1,
      )}${col(
        mean((t) => t.races) /
          Math.max(
            mean((t) => t.news),
            0.01,
          ),
        10,
        1,
      )}${col(
        mean((t) => t.side),
        6,
        1,
      )}${col(
        mean((t) => t.cosmetics),
        6,
        1,
      )}${col(
        mean((t) => t.stickers),
        9,
        1,
      )}${col(
        mean((t) => t.stickerCoins),
        6,
      )}`,
    );
  });
  const mean = (f: (r: (typeof runs)[number]) => number) =>
    sumOf(runs.map(f)) / runs.length;
  console.log(
    `  At the ending: best friendship level ${mean((r) => r.friends.best).toFixed(1)}, levels paid ${mean((r) => r.friends.coins).toFixed(0)} coins, ${mean((r) => (100 * r.friends.coins) / sumOf(r.cups.map((c) => c.earned + c.stickerCoins))).toFixed(1)}% on top of the rest`,
  );
  const ends = runs.flatMap((r) => r.stars ?? []);
  const line = CUPS.map((_, i) => {
    const done = ends.flatMap((e) => e.at[i] ?? []);
    const mean = (f: (x: (typeof done)[number]) => number) =>
      done.reduce((sum, x) => sum + f(x), 0) / Math.max(done.length, 1);
    return [
      mean((x) => x.races),
      mean((x) => x.runs),
      mean((x) => x.stickers),
      mean((x) => x.best),
    ]
      .map((x) => x.toFixed(0))
      .join("/");
  }).join("  ");
  const all = ends.filter((e) => e.at.length === CUPS.length).length;
  console.log(
    `  After the ending, races/runs/stickers/best friendship at each star: ${line}  (${all} of ${ends.length} got all six)`,
  );
}
console.log(
  "\nFirst try at each cup race, all players, no cheering: win / top 3 / share of the race with a rival near",
);
CUPS.forEach((cup, c) => {
  const cells = cup.races.map((_, r) => {
    const own = allFirsts.filter((f) => f.cup === c && f.race === r);
    const share = (n: number) =>
      ((100 * n) / Math.max(1, own.length)).toFixed(0).padStart(3);
    const near = own.reduce((sum, f) => sum + f.near, 0);
    return `${share(own.filter((f) => f.place === 1).length)}/${share(own.filter((f) => f.place <= 3).length)}/${share(near)}`;
  });
  console.log(`  ${cup.name.padEnd(14)} ${cells.join("   ")}`);
});
console.log(
  "\nWins, how many of them without a rival within 1 s for over half the race, how many by more than 2 s,\nand their median lead (aims: cups at most 10% and 15%; trails and relays after the ending 60 to 85% won)",
);
console.log(
  "  mode            races   no cheering                  two dashes",
);
for (const [kind, { none, two }] of [...shapes].sort(([a], [b]) =>
  a.localeCompare(b),
)) {
  const cells = [none, two].map((list) => {
    const w = winShape(list);
    const pct = (x: number) => `${(100 * x).toFixed(0).padStart(3)}%`;
    return `${pct(w.wins)} ${pct(w.lonely)} ${pct(w.clear)} ${w.lead.toFixed(1).padStart(4)} s`;
  });
  console.log(
    `  ${kind.padEnd(14)}${String(none.length).padStart(7)}   ${cells.join("      ")}`,
  );
}
console.log(`(${((Date.now() - start) / 1000).toFixed(1)} s)`);
