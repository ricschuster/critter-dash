import { describe, expect, it } from "vitest";
import { applyRace } from "../../src/core/progress";
import {
  BACKUP_KEY,
  createProfile,
  loadSave,
  MAX_PROFILES,
  SAVE_KEY,
  type SaveStorage,
  writeSave,
} from "../../src/core/save";

function fake(text?: string) {
  const data = new Map<string, string>();
  if (text !== undefined) data.set(SAVE_KEY, text);
  const storage: SaveStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
  return { data, storage };
}

const saveOf = (...profiles: unknown[]) =>
  JSON.stringify({ version: 1, profiles });

const load = (...profiles: unknown[]) =>
  loadSave(fake(saveOf(...profiles)).storage).profiles;

describe("save", () => {
  it("starts empty and round trips", () => {
    const { storage, data } = fake();
    expect(loadSave(storage)).toEqual({ version: 1, profiles: [] });
    const p = applyRace(createProfile("  Kit ", "fox"), 0, 0, 1).profile;
    expect(p.name).toBe("Kit");
    expect(writeSave(storage, { version: 1, profiles: [p] })).toBe(true);
    expect(loadSave(storage).profiles).toEqual([p]);
    expect(data.has(BACKUP_KEY)).toBe(false);
  });

  it.each([
    "not json",
    "null",
    "[]",
    '{"version":2,"profiles":[]}',
    '{"version":1,"profiles":5}',
  ])("backs up %s and starts fresh", (text) => {
    const { storage, data } = fake(text);
    expect(loadSave(storage)).toEqual({ version: 1, profiles: [] });
    expect(data.get(BACKUP_KEY)).toBe(text);
  });

  it("keeps good profiles, backing up when one is lost", () => {
    const text = saveOf(3, createProfile("A", "fox", "a"));
    const { storage, data } = fake(text);
    expect(loadSave(storage).profiles.map((p) => p.id)).toEqual(["a"]);
    expect(data.get(BACKUP_KEY)).toBe(text);
  });

  it("clamps numbers and drops unknown ids", () => {
    const [p] = load({
      id: "a",
      name: "A very long name indeed",
      face: "dragon",
      coins: -5,
      cup: 99,
      steps: [0, 9, "x"],
      boxes: 1e9,
      critters: [
        { speciesId: "dragon", stats: {} },
        {
          speciesId: "fox",
          stats: { run: 500, swim: -3, climb: "a" },
          hat: "crown",
          colour: "sunny",
          friendship: -4,
          hidden: ["plate", "cape"],
        },
      ],
      records: { "daisy-loop": 31.26, "lily-lake": "fast", "old-track": 30 },
      activeCritter: "dragon",
      gadgets: { "leaf-kite": 99, "laser-cannon": 2, "comet-carrot": 0 },
      lastGadget: "laser-cannon",
      cosmetics: ["sunny", "sunny", "moustache"],
      trophies: ["meadow", "moon"],
      practice: { terrain: "swim", runs: 50 },
      seenHints: [1, "train"],
    });
    expect(p).toMatchObject({
      name: "A very long name",
      face: "beaver",
      coins: 0,
      cup: 5,
      steps: [5, 5, 5, 5, 5, 0],
      boxes: 999,
      activeCritter: "beaver",
      lastGadget: null,
      cosmetics: ["sunny"],
      trophies: ["meadow"],
      // An older save has the runs beside a skill; the new count starts at 0.
      practice: 2,
      warmUps: 0,
      seenHints: ["train"],
      records: { "daisy-loop": 31.3 },
    });
    expect(p?.critters.map((c) => c.speciesId).sort()).toEqual(
      [
        "beaver",
        "fox",
        "flying-squirrel",
        "otter",
        "hare",
        "goat",
        "red-panda",
        "puffin",
      ].sort(),
    );
    expect(p?.critters.find((c) => c.speciesId === "fox")).toMatchObject({
      stats: { run: 100, swim: 0, climb: 6, fly: 5 },
      hat: null,
      colour: "sunny",
      friendship: 0,
      hidden: ["plate"],
    });
    expect(p?.gadgets["leaf-kite"]).toBe(4);
    expect(p?.gadgets["comet-carrot"]).toBe(1);
    expect(p?.gadgets["puff-floaties"]).toBe(1);
    expect(p?.gadgets).not.toHaveProperty("laser-cannon");
  });

  it("repairs a bare profile and keeps six with unique ids", () => {
    const many = load(...Array.from({ length: 9 }, () => ({ id: "a" })));
    expect(many).toHaveLength(MAX_PROFILES);
    expect(new Set(many.map((p) => p.id)).size).toBe(MAX_PROFILES);
    expect(many[0]).toEqual(createProfile("Player", "beaver", "a"));
  });

  it("swallows storage errors", () => {
    const fail = () => {
      throw new Error("quota");
    };
    const broken: SaveStorage = { getItem: fail, setItem: fail };
    expect(loadSave(broken).profiles).toEqual([]);
    expect(writeSave(broken, { version: 1, profiles: [] })).toBe(false);
    const readOnly: SaveStorage = { getItem: () => "junk", setItem: fail };
    expect(loadSave(readOnly).profiles).toEqual([]);
  });
});
