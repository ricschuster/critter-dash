import { describe, expect, it } from "vitest";
import {
  type FamilyRef,
  type Medal,
  type ModeOutcome,
  prizeProgress,
  type RaceRef,
  relayMedals,
  settle,
  settleFamily,
  totalGolds,
  trailMedals,
} from "../../src/core/modes";
import { findOwned, newProfile, type Profile } from "../../src/core/profile";
import { applyRace } from "../../src/core/rewards";
import {
  loadSave,
  SAVE_KEY,
  type SaveStorage,
  writeSave,
} from "../../src/core/save";

const at = (steps: number, id = "p"): Profile => {
  const p = newProfile(id, id, "fox");
  return { ...p, steps: p.steps.map((_, i) => (i === 0 ? steps : 0)) };
};
const champion = (): Profile => {
  let p = newProfile("p", "p", "fox");
  for (let cup = 0; cup < 6; cup++)
    for (let race = 0; race < 5; race++) p = applyRace(p, cup, race, 1).profile;
  return p;
};
const run0: RaceRef = { mode: "trail", terrain: "run", step: 0 };

describe("settle", () => {
  it("wraps applyRace for cups", () => {
    const p = at(1);
    const out = settle(p, { mode: "cup", cup: 0, race: 1 }, 5, "swim");
    expect(out).toMatchObject(applyRace(p, 0, 1, 5, "swim"));
    expect(out).toMatchObject({ medal: 0, better: false, streakEnded: false });
  });

  it("changes nothing for a locked race or a bad place", () => {
    const p = at(0);
    expect(settle(p, run0, 1).profile).toBe(p);
    expect(settle(p, { mode: "wild", seed: 1 }, 1).profile).toBe(p);
    const q = at(2);
    for (const place of [0, 1.5, 7, Number.NaN])
      expect(settle(q, run0, place)).toMatchObject({ profile: q, coins: 0 });
  });

  it("keeps a wild streak, with a box every third race", () => {
    let p = at(1);
    const outs: ModeOutcome[] = [1, 3, 2, 1, 4, 6].map((place) => {
      const out = settle(p, { mode: "wild", seed: 1 }, place, "climb");
      p = out.profile;
      return out;
    });
    expect(outs.map((o) => o.streak)).toEqual([1, 2, 3, 4, 0, 0]);
    expect(outs.map((o) => o.boxes)).toEqual([0, 0, 1, 0, 0, 0]);
    expect(outs.map((o) => o.coins)).toEqual([30, 15, 20, 30, 5, 5]);
    expect(outs.map((o) => o.streakEnded)).toEqual([
      false,
      false,
      false,
      false,
      true,
      false,
    ]);
    expect(p.modes).toMatchObject({ streak: 0, bestStreak: 4 });
    expect(p).toMatchObject({ coins: 105, boxes: 1, racesRun: 6 });
    expect(p.practice).toEqual({ terrain: "climb", runs: 2 });
  });

  it("pays only the difference for a better medal", () => {
    let p = at(2);
    const coins: number[] = [];
    const boxes: number[] = [];
    for (const place of [5, 3, 3, 2, 1, 1, 3]) {
      const out = settle(p, run0, place);
      p = out.profile;
      coins.push(out.coins);
      boxes.push(out.boxes);
    }
    // Place coins 5, 15, 15, 20, 30, 30, 15 and 20 per new medal step.
    expect(coins).toEqual([5, 35, 15, 40, 50, 30, 15]);
    expect(boxes).toEqual([0, 0, 0, 0, 1, 0, 0]);
    expect(p.modes.trails.run[0]).toBe(3);
  });

  it("scales with the cup, and a straight gold pays the same in all", () => {
    const p = champion();
    const ref: RaceRef = { mode: "relay", step: 4 };
    const straight = settle(p, ref, 1);
    // Cup 6 scale is 2.25: 30 and 60 coins.
    expect(straight.coins).toBe(68 + 135);
    const first = settle(p, ref, 3);
    const second = settle(first.profile, ref, 1);
    expect(first.coins - 34 + second.coins - 68).toBe(135);
    // The relay asks no practice of a critter that may not have raced.
    expect(settle(p, ref, 6, "fly").profile.practice).toBe(p.practice);
  });

  it("wins the two friends with golds, once", () => {
    let p = champion();
    const won: (string | null)[] = [];
    for (let step = 0; step < 6; step++) {
      expect(prizeProgress(p, "trail")).toMatchObject({
        golds: step,
        left: 6 - step,
        owned: false,
      });
      const out = settle(p, { mode: "trail", terrain: "fly", step }, 1);
      won.push(out.newSpecies);
      p = out.profile;
    }
    expect(won).toEqual([null, null, null, null, null, "hedgehog"]);
    expect(findOwned(p, "hedgehog")?.stats.run).toBe(55);
    for (let step = 0; step < 3; step++)
      p = settle(p, { mode: "relay", step }, 1).profile;
    expect(findOwned(p, "barn-owl")?.stats.fly).toBe(55);
    expect(settle(p, run0, 1).newSpecies).toBeNull();
    expect(totalGolds(p)).toBe(9);
    expect(trailMedals(p, "fly")).toEqual({
      gold: 6,
      silver: 0,
      bronze: 0,
      total: 6,
    });
    expect(trailMedals(p).total).toBe(24);
    expect(relayMedals(p)).toMatchObject({ gold: 3, total: 5 });
  });
});

describe("settleFamily", () => {
  const all = [at(0, "a"), at(0, "b"), at(0, "c")];
  const ref: FamilyRef = {
    mode: "family",
    seed: 1,
    fair: true,
    players: ["a", "b"].map((profileId) => ({ profileId, gadgetId: null })),
  };

  it("pays all who took part and counts the win", () => {
    const out = settleFamily(all, ref, { a: 5, b: 3 });
    expect(out.winner).toBe("b");
    expect(out.coins).toEqual({ a: 10, b: 20 });
    expect(out.profiles.map((p) => p.coins)).toEqual([10, 20, 0]);
    expect(out.profiles.map((p) => p.modes.familyWins)).toEqual([0, 1, 0]);
    expect(out.profiles[2]).toBe(all[2]);
  });

  it("changes nothing when a place is missing", () => {
    const out = settleFamily(all, ref, { a: 1 });
    expect(out).toEqual({ profiles: all, coins: {}, winner: "" });
  });
});

describe("modes in the save", () => {
  const load = (raw: unknown): Profile => {
    const text = JSON.stringify({ version: 1, profiles: [raw] });
    const storage: SaveStorage = {
      getItem: (k) => (k === SAVE_KEY ? text : null),
      setItem: () => {},
    };
    return loadSave(storage).profiles[0] as Profile;
  };

  it("loads an old save without modes", () => {
    const { modes, ...old } = at(2);
    expect(load(old).modes).toEqual(modes);
    expect(load({ ...old, modes: "?" }).modes).toEqual(modes);
  });

  it("round trips with the prize friends and their training", () => {
    let p = champion();
    for (let step = 0; step < 6; step++)
      p = settle(p, { mode: "trail", terrain: "run", step }, 1).profile;
    const team = {
      run: "hedgehog",
      swim: "otter",
      climb: "goat",
      fly: "puffin",
    };
    p = { ...p, modes: { ...p.modes, relayTeam: team, streak: 2 } };
    p.modes.bestStreak = 5;
    p.critters = p.critters.map((c) =>
      c.speciesId === "hedgehog" ? { ...c, stats: { ...c.stats, run: 88 } } : c,
    );
    let text = "";
    const storage: SaveStorage = {
      getItem: () => text,
      setItem: (_, v) => {
        text = v;
      },
    };
    writeSave(storage, { version: 1, profiles: [p] });
    const back = loadSave(storage).profiles[0] as Profile;
    expect(back.modes).toEqual(p.modes);
    expect(findOwned(back, "hedgehog")).toEqual(findOwned(p, "hedgehog"));

    const lost = p.critters.filter((c) => c.speciesId !== "hedgehog");
    const repaired = load({ ...p, critters: lost });
    expect(findOwned(repaired, "hedgehog")?.stats.run).toBe(55);
  });

  it("repairs bad parts", () => {
    const { modes } = load({
      ...at(3),
      modes: {
        streak: 4,
        bestStreak: 1,
        trails: { run: [3, 3], swim: [7], climb: "x" },
        relays: [3, 3, 3],
        relayTeam: { run: "fox", swim: "fox", climb: "beaver", fly: "goat" },
        familyWins: -2,
      },
    });
    const none: Medal[] = [0, 0, 0, 0, 0, 0];
    // Only the first cup is open: one trail race each and no relay.
    expect(modes).toEqual({
      stars: none,
      streak: 4,
      bestStreak: 4,
      trails: { run: [3, 0, 0, 0, 0, 0], swim: none, climb: none, fly: none },
      relays: [0, 0, 0, 0, 0],
      relayTeam: null,
      familyWins: 0,
    });
  });
});
