import { describe, expect, it } from "vitest";
import {
  befriend,
  LEVEL_FROM,
  levelCoins,
  levelOf,
  levelShare,
  levelUps,
  looksOf,
  toggleLook,
} from "../../src/core/friendship";
import { STAR_CUPS } from "../../src/core/modes";
import {
  activeOwned,
  findOwned,
  newCritter,
  newProfile,
  type OwnedCritter,
  type Profile,
  toRaceCritter,
} from "../../src/core/profile";
import { isRecord, recordTime } from "../../src/core/records";
import { applyTraining } from "../../src/core/rewards";
import { loadSave, SAVE_KEY } from "../../src/core/save";
import { exportSave, importSave } from "../../src/core/saveCopy";

const fresh = () => newProfile("p", "Mia", "fox");
const at = (friendship: number): OwnedCritter => ({
  ...newCritter("fox"),
  friendship,
});
const load = (profile: unknown): Profile => {
  const text = JSON.stringify({ version: 1, profiles: [profile] });
  const getItem = (k: string) => (k === SAVE_KEY ? text : null);
  return loadSave({ getItem, setItem: () => {} }).profiles[0] as Profile;
};
/** As a game from before friendship and records wrote it. */
const old = ({ records: _, ...p }: Profile) => ({
  ...p,
  critters: p.critters.map(({ friendship: _, hidden: __, ...c }) => c),
});

describe("friendship", () => {
  it("has ten levels", () => {
    expect(LEVEL_FROM.map((from) => levelOf(at(from)))).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(levelOf(at(5))).toBe(1);
    expect(levelShare(at(3))).toBe(0.5);
    expect(levelShare(at(999))).toBe(1);
  });

  it("grows by training, and a new level pays", () => {
    let p = fresh();
    for (let i = 0; i < 5; i++) p = applyTraining(p, "run", 1).profile;
    const before = p;
    p = applyTraining(p, "run", 1).profile;
    expect(activeOwned(p).friendship).toBe(6);
    expect(p.coins - before.coins).toBe(levelCoins(1, 2));
    expect(levelUps(before, p)).toEqual([
      { speciesId: "fox", name: "Mia", level: 2, coins: 10, look: null },
    ]);
    expect(findOwned(p, "beaver")?.friendship).toBe(0);
  });

  it("grows twice as fast for a friend who is behind", () => {
    const p = befriend(fresh(), ["fox"], 15);
    const q = befriend(p, ["fox", "beaver"], 2);
    expect(findOwned(q, "fox")?.friendship).toBe(17);
    expect(findOwned(q, "beaver")?.friendship).toBe(4);
  });

  it("brings looks at 3, 6 and 10, to take off and put on", () => {
    expect([14, 15, 72, 240].map((n) => looksOf(at(n)))).toEqual([
      [],
      ["trail"],
      ["trail", "pattern"],
      ["trail", "pattern", "plate"],
    ]);
    const p = befriend(fresh(), ["fox"], 72);
    expect(levelUps(fresh(), p)[0]?.look?.id).toBe("trail");
    expect(toRaceCritter(p, activeOwned(p)).looks).toEqual([
      "trail",
      "pattern",
    ]);
    const off = toggleLook(p, "fox", "trail");
    expect(looksOf(activeOwned(off))).toEqual(["pattern"]);
    expect(toggleLook(off, "fox", "trail")).toEqual(p);
    expect(toRaceCritter(fresh(), at(0)).looks).toBeUndefined();
  });

  it("starts an old save from what it shows, once", () => {
    const p = fresh();
    const trained = (c: OwnedCritter, by: number): OwnedCritter => ({
      ...c,
      stats: { ...c.stats, run: c.stats.run + by, swim: c.stats.swim + by },
    });
    const played: Profile = {
      ...p,
      cup: 3,
      steps: [5, 5, 5, 0, 0, 0],
      coins: 7,
      racesRun: 20,
      critters: [
        ...p.critters.map((c) => (c.speciesId === "fox" ? trained(c, 15) : c)),
        trained(newCritter("otter", 20), 5),
      ],
      album: { ...p.album, tally: { ...p.album.tally, runs: 40 } },
    };
    const now = load(old(played));
    // 80 in all: three quarters for the fox, a quarter for the otter.
    expect(findOwned(now, "fox")?.friendship).toBe(60);
    expect(findOwned(now, "otter")?.friendship).toBe(20);
    expect(findOwned(now, "beaver")?.friendship).toBe(0);
    expect(now.coins).toBe(7 + levelCoins(1, 5) + levelCoins(1, 3));
    expect(now.records).toEqual({});
    expect(load(now)).toEqual(now);
  });

  it("is kept by a save and by a copy of it", () => {
    const track = STAR_CUPS[0]?.races[0]?.track.id as string;
    const p = recordTime(
      toggleLook(befriend(fresh(), ["fox"], 100), "fox", "pattern"),
      track,
      41.23,
    );
    expect(load(p)).toEqual(p);
    const save = { version: 1 as const, profiles: [p] };
    expect(importSave(exportSave(save))).toEqual(save);
  });
});

describe("records", () => {
  it("keep your best time, to the tenth", () => {
    const id = "daisy-loop";
    const first = recordTime(fresh(), id, 33.04);
    expect(isRecord(fresh(), id, 33.04)).toBe(false);
    expect(first.records).toEqual({ [id]: 33 });
    // It would show the same time again.
    expect(isRecord(first, id, 32.96)).toBe(false);
    expect(recordTime(first, id, 32.96)).toBe(first);
    expect(isRecord(first, id, 32.9)).toBe(true);
    expect(recordTime(first, id, 32.9).records).toEqual({ [id]: 32.9 });
    expect(recordTime(first, "wild-7", 20)).toBe(first);
  });
});
