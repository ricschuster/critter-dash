import { describe, expect, it } from "vitest";
import { TERRAINS } from "../../src/core/critters";
import { PLAYER_LANE } from "../../src/core/cups";
import { sectionType } from "../../src/core/sections";
import { simulateRace } from "../../src/core/simulation";
import type { RaceResult } from "../../src/core/types";
import { hudState } from "../../src/view/hudState";
import { buildRaceInput, parseRaceOptions } from "../../src/view/raceOptions";
import { RacePlayer } from "../../src/view/racePlayer";
import {
  allFaces,
  allFriends,
  arriving,
  friendFor,
  friendsOf,
  LEAVE_SECONDS,
  leaving,
  legIndex,
  relayLegs,
  sectionAt,
  teamRow,
} from "../../src/view/relay";
import { buildTrackPath } from "../../src/view/trackPath";

const relay = simulateRace(buildRaceInput(parseRaceOptions("relay"), 7));
const solo = simulateRace(buildRaceInput(parseRaceOptions(""), 7));

const terrainOfSection = (r: RaceResult, i: number) =>
  sectionType(r.input.track.sections[i]?.kind ?? "run").terrain;
const entryOf = (r: RaceResult, lane: number) => {
  const e = r.input.entries.find((x) => x.lane === lane);
  if (!e) throw new Error("no entry");
  return e;
};

describe("relay legs", () => {
  it("has one leg and one critter for a racer without a team", () => {
    expect(relayLegs(solo, PLAYER_LANE)).toHaveLength(1);
    expect(friendsOf(entryOf(solo, PLAYER_LANE))).toHaveLength(1);
    expect(allFriends(solo)).toEqual([]);
  });
  it("swaps at the edge of each section of another terrain", () => {
    const entry = entryOf(relay, PLAYER_LANE);
    const legs = relayLegs(relay, PLAYER_LANE);
    expect(legs[0]).toMatchObject({ time: 0, dist: 0, section: 0 });
    for (const [i, leg] of legs.entries()) {
      expect(leg.dist).toBe(relay.sectionStarts[leg.section]);
      expect(leg.critter).toEqual(
        friendFor(entry, terrainOfSection(relay, leg.section)),
      );
      if (i > 0) expect(leg.critter).not.toEqual(legs[i - 1]?.critter);
    }
    expect(legs.length).toBeGreaterThan(4);
  });
  it("does not swap between sections run by the same friend", () => {
    const entry = entryOf(relay, PLAYER_LANE);
    const one = entry.critter;
    const same: RaceResult = {
      ...relay,
      input: {
        ...relay.input,
        entries: [
          { ...entry, team: { run: one, swim: one, climb: one, fly: one } },
        ],
      },
    };
    expect(relayLegs(same, PLAYER_LANE)).toHaveLength(1);
  });
  it("knows who is active when", () => {
    const legs = relayLegs(relay, PLAYER_LANE);
    const second = legs[1];
    if (!second) throw new Error("no swap");
    expect(legIndex(legs, -1)).toBe(0);
    expect(legIndex(legs, second.time - 0.01)).toBe(0);
    expect(legIndex(legs, second.time)).toBe(1);
    expect(legIndex(legs, 999)).toBe(legs.length - 1);
    expect(sectionAt(relay, PLAYER_LANE, second.time)).toBe(second.section);
    expect(sectionAt(relay, PLAYER_LANE, -1)).toBe(0);
  });
});

describe("swap moment", () => {
  it("lets the old friend wave, then shrink away", () => {
    expect(leaving(-0.1)).toBeNull();
    expect(leaving(0)).toEqual({ side: 0, scale: 1 });
    expect(leaving(0.5)?.side).toBe(1);
    expect(leaving(LEAVE_SECONDS - 0.01)?.scale).toBeLessThan(0.1);
    expect(leaving(LEAVE_SECONDS)).toBeNull();
  });
  it("hops the new friend in to full size", () => {
    expect(arriving(0.15).up).toBeGreaterThan(0.3);
    expect(arriving(5)).toEqual({ up: expect.closeTo(0), scale: 1 });
    expect(arriving(Number.POSITIVE_INFINITY).scale).toBe(1);
  });
});

describe("the finish", () => {
  it("lets the rest of the team hop in one by one, never at once", () => {
    const path = buildTrackPath(relay.input.track);
    const { entries } = relay.input;
    const player = new RacePlayer(path, entries, PLAYER_LANE, null);
    player.setResult(relay);
    const home = relay.racers.find((r) => r.lane === PLAYER_LANE)?.finishTime;
    // One child a member; the arrow over your critter comes last.
    const lane = player.group.children[PLAYER_LANE];
    const team = lane?.children.slice(0, 4) ?? [];
    const inSight = () => team.filter((m) => m.visible).length;
    player.update((home ?? 0) + 0.001);
    expect(inSight()).toBe(1);
    const seen = [0.25, 0.2, 0.2].map((dt) => {
      player.update(dt);
      return inSight();
    });
    expect(seen).toEqual([2, 3, 4]);
  });
});

describe("relay HUD", () => {
  it("shows the four friends in terrain order, the racing one lit", () => {
    const entry = entryOf(relay, PLAYER_LANE);
    const row = teamRow(entry, "swim");
    expect(row?.map((t) => t.terrain)).toEqual(TERRAINS);
    expect(row?.filter((t) => t.on).map((t) => t.terrain)).toEqual(["swim"]);
    expect(teamRow(entryOf(solo, PLAYER_LANE), "run")).toBeNull();
    expect(hudState(solo, PLAYER_LANE, 5).team).toBeNull();
  });
  it("knows every face of the race beforehand", () => {
    expect(allFaces(solo)).toHaveLength(6);
    expect(allFaces(relay)).toEqual(allFriends(relay));
  });
  it("lets every face follow the friend who races", () => {
    const legs = relayLegs(relay, PLAYER_LANE);
    for (const leg of legs.slice(0, 4)) {
      const state = hudState(relay, PLAYER_LANE, leg.time + 0.01);
      const me = state.racers.find((r) => r.mine);
      expect(me?.speciesId).toBe(leg.critter.speciesId);
      expect(state.team?.find((t) => t.on)?.terrain).toBe(
        terrainOfSection(relay, leg.section),
      );
    }
  });
});
