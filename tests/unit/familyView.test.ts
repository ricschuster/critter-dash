import { describe, expect, it } from "vitest";
import { PLAYER_LANE } from "../../src/core/cups";
import { simulateRace } from "../../src/core/simulation";
import { FAMILY_COLOURS, stackUp } from "../../src/view/family";
import { hudState } from "../../src/view/hudState";
import {
  buildRaceInput,
  parseRaceOptions,
  reviewPlayers,
} from "../../src/view/raceOptions";

describe("family colours", () => {
  it("are six different ones", () => {
    expect(new Set(FAMILY_COLOURS).size).toBe(6);
  });
  it("ring the players' faces on the strip", () => {
    const opts = parseRaceOptions("family=3");
    const result = simulateRace(buildRaceInput(opts, 7));
    const state = hudState(result, PLAYER_LANE, 3, reviewPlayers(opts));
    expect(state.racers.filter((r) => r.ring)).toHaveLength(3);
    expect(state.racers.find((r) => r.mine)?.ring).toBe(FAMILY_COLOURS[0]);
  });
});

describe("name tags", () => {
  const box = { x: 0, y: 0, w: 2, h: 1 };
  it("stay put when they are apart", () => {
    expect(stackUp([box, { ...box, x: 2.1 }, { ...box, y: -1.5 }])).toEqual([
      0, 0, 0,
    ]);
  });
  it("push later ones up until none overlaps", () => {
    expect(stackUp([box, box, { ...box, x: 1 }])).toEqual([0, 1, 2]);
  });
});

describe("review options", () => {
  it("reads relay and family", () => {
    expect(parseRaceOptions("relay&family=3")).toMatchObject({
      relay: true,
      family: 3,
    });
    for (const q of ["", "relay=0", "family=1", "family=7", "family=x"]) {
      const o = parseRaceOptions(q);
      expect(o.relay).toBeUndefined();
      expect(o.family).toBeUndefined();
    }
  });
  it("makes up players with names, yours first", () => {
    const players = reviewPlayers(parseRaceOptions("family=6"));
    expect(players[0]?.lane).toBe(PLAYER_LANE);
    expect(new Set(players.map((p) => p.lane)).size).toBe(6);
  });
  it("makes up teams whose first friend starts", () => {
    const input = buildRaceInput(parseRaceOptions("relay&family=2"), 7);
    for (const e of input.entries) expect(e.critter).toBe(e.team?.run);
    expect(input.entries.filter((e) => e.gadget)).toHaveLength(2);
  });
});
