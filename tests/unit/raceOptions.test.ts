import { describe, expect, it } from "vitest";
import {
  buildRaceInput,
  parseRaceOptions,
  yourLane,
} from "../../src/view/raceOptions";

describe("parseRaceOptions", () => {
  it("has the documented defaults", () => {
    const o = parseRaceOptions("");
    expect(o).toEqual({
      trackId: "meadow-mix",
      critterId: "bodo",
      gadget: true,
      seed: null,
      auto: false,
      at: null,
      cam: "chase",
    });
  });
  it("reads every option", () => {
    const o = parseRaceOptions(
      "?track=splash-run&critter=finn&gadget=0&seed=7&auto&at=11.5&cam=side",
    );
    expect(o).toEqual({
      trackId: "splash-run",
      critterId: "finn",
      gadget: false,
      seed: 7,
      auto: true,
      at: 11.5,
      cam: "side",
    });
  });
  it("reads a gadget id, and still takes 0 and 1", () => {
    const o = parseRaceOptions("gadget=snail-turbo");
    expect(o.gadget).toBe(true);
    expect(o.gadgetId).toBe("snail-turbo");
    for (const [q, on] of [
      ["1", true],
      ["0", false],
      ["nope", true],
    ] as const) {
      const p = parseRaceOptions(`gadget=${q}`);
      expect(p.gadget).toBe(on);
      expect(p.gadgetId).toBeUndefined();
    }
  });
  it("falls back on unknown ids and bad numbers", () => {
    const o = parseRaceOptions(
      new URLSearchParams("track=nope&critter=zed&seed=abc&at=-3&cam=up"),
    );
    expect(o.trackId).toBe("meadow-mix");
    expect(o.critterId).toBe("bodo");
    expect(o.seed).toBeNull();
    expect(o.at).toBeNull();
    expect(o.cam).toBe("chase");
  });
});

describe("buildRaceInput", () => {
  it("puts six critters in lanes 0 to 5 and the gadget on yours only", () => {
    const o = parseRaceOptions("critter=sky");
    const input = buildRaceInput(o, 5);
    expect(input.seed).toBe(5);
    expect(input.entries.map((e) => e.lane)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(input.entries.map((e) => e.critter.id)).toEqual([
      "bodo",
      "bea",
      "sky",
      "finn",
      "fay",
      "sol",
    ]);
    expect(yourLane(o)).toBe(2);
    input.entries.forEach((e) => {
      expect(e.gadget !== null).toBe(e.lane === 2);
    });
  });
  it("puts the default Bodo in lane 3 (index 2) and the rest in list order", () => {
    const o = parseRaceOptions("");
    const input = buildRaceInput(o, 5);
    expect(yourLane(o)).toBe(2);
    expect(input.entries.map((e) => e.critter.id)).toEqual([
      "bea",
      "finn",
      "bodo",
      "fay",
      "sky",
      "sol",
    ]);
    expect(input.entries[2]?.gadget).not.toBeNull();
    expect(input.entries.filter((e) => e.gadget !== null)).toHaveLength(1);
  });
  it("gives your critter the gadget named in the URL", () => {
    const input = buildRaceInput(parseRaceOptions("gadget=duck-boat"), 1);
    expect(input.entries.map((e) => e.gadget?.id ?? null)).toEqual([
      null,
      null,
      "duck-boat",
      null,
      null,
      null,
    ]);
    const plain = buildRaceInput(parseRaceOptions("gadget=1"), 1);
    expect(plain.entries[2]?.gadget?.id).toBe("puff-floaties");
  });
  it("gives nobody a gadget with gadget=0", () => {
    const input = buildRaceInput(parseRaceOptions("gadget=0"), 1);
    expect(input.entries.every((e) => e.gadget === null)).toBe(true);
  });
});
