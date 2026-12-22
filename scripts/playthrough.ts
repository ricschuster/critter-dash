/**
 * Simulated players go from a new profile through all six cups (not a gate).
 * `npm run playthrough`, `PLAY_SEEDS=200` for more.
 */
import { COSMETIC_IDS } from "../src/core/cosmetics";
import { STARTER_SPECIES, TERRAINS } from "../src/core/critters";
import { CUPS, cupRaceInput, PLAYER_LANE } from "../src/core/cups";
import { findGadget } from "../src/core/gadgets";
import {
  activeOwned,
  applyRace,
  applyTraining,
  bestOwnedGadget,
  buyCosmetic,
  buyGadget,
  ceilingFor,
  newProfile,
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
import type { Stars } from "../src/core/training/stars";
import type { Terrain, Track } from "../src/core/types";

const SEEDS = Number(process.env.PLAY_SEEDS ?? 50);
/** Training runs before each race attempt. */
const RUNS_PER_RACE = 2;
/** A player gives up after this many races. */
const RACE_LIMIT = 600;

interface Sim {
  /** Chances of 1, 2 and 3 stars. */
  odds: readonly [number, number, number];
  /** Races with each new friend from the moment it joins. */
  swaps: boolean;
}

const CASUAL = [0.45, 0.45, 0.1] as const;
const GOOD = [0.05, 0.45, 0.5] as const;
const PLAYERS: Record<string, Sim> = {
  casual: { odds: CASUAL, swaps: false },
  good: { odds: GOOD, swaps: false },
  "casual, swapping": { odds: CASUAL, swaps: true },
  "good, swapping": { odds: GOOD, swaps: true },
};

interface CupTally {
  runs: number;
  races: number;
  retries: number;
  worst: number;
  earned: number;
  unspent: number;
  gadgets: number;
  species: number;
  news: number;
}

const zero = (): CupTally => ({
  runs: 0,
  races: 0,
  retries: 0,
  worst: 0,
  earned: 0,
  unspent: 0,
  gadgets: 0,
  species: 0,
  news: 0,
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

function play(seed: number, { odds, swaps }: Sim) {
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
    p = spend(p, cupRace.track);
    const gadget = bestOwnedGadget(p, cupRace.track, cupRace.rule);
    const result = simulateRace(
      cupRaceInput(
        cupIndex,
        raceIndex,
        toRaceCritter(p, activeOwned(p)),
        gadget,
        Math.floor(rng.next() * 2 ** 31),
      ),
    );
    const out = applyRace(
      p,
      cupIndex,
      raceIndex,
      racerFor(result, PLAYER_LANE).place,
    );
    p = out.profile;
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
    while (p.boxes > 0) {
      const box = openBox(p, Math.floor(rng.next() * 2 ** 31));
      p = box.profile;
      tally.earned += box.prize?.coins ?? 0;
    }
    p = spend(p, cupRace.track);
    tally.news += things(p) - owned;
    if (out.cupWon) {
      won++;
      tally.unspent = p.coins;
      tally.gadgets = Object.keys(p.gadgets).length;
      tally.species = p.critters.length;
    }
  }
  return { cups, won };
}

const start = Date.now();
for (const [name, sim] of Object.entries(PLAYERS)) {
  const runs = Array.from({ length: SEEDS }, (_, i) => play(i + 1, sim));
  const finished = runs.filter((r) => r.won === CUPS.length).length;
  console.log(`\n${name} player, ${SEEDS} seeds, ${finished} won all cups`);
  console.log(
    "  cup            runs  races retries worst >4 tries  earned unspent gadgets species races/new",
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
      )}`,
    );
  });
}
console.log(`(${((Date.now() - start) / 1000).toFixed(1)} s)`);
