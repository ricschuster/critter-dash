import { describe, expect, it } from "vitest";
import {
  findSpecies,
  M1_CRITTERS,
  TERRAINS,
  validateCritter,
} from "../../src/core/critters";
import { CUPS, cupRaceInput, PLAYER_LANE } from "../../src/core/cups";
import {
  averageSkill,
  bestTeam,
  type FamilyRef,
  familyLanes,
  GLIDE_PER_CLIMB,
  modeOpen,
  planRace,
  type RaceRef,
  RELAY_STEPS,
  RELAY_TRACKS,
  raceInput,
  refOpen,
  relayTeam,
  setRelayTeam,
  swapTeam,
  TRAIL_STEPS,
  TRAIL_TRACKS,
  teamLegal,
  terrainSeconds,
  trackSkill,
  wildFactor,
  wildTrack,
} from "../../src/core/modes";
import {
  bestOwnedGadget,
  newCritter,
  newProfile,
  type Profile,
} from "../../src/core/profile";
import { racerFor, simulateRace } from "../../src/core/simulation";
import { scaleStats } from "../../src/core/skills";
import { trackRefSeconds, validateTrack } from "../../src/core/tracks";
import type { Critter, Species, Team, Track } from "../../src/core/types";
import { raceWhy } from "../../src/core/why";
import { buildTrackPath } from "../../src/view/trackPath";

/** A player with some cups won and all their friends. */
function player(cup: number, id = "p", skill = 10): Profile {
  const p = newProfile(id, id, "fox");
  const prizes = CUPS.slice(0, cup).flatMap((c) => c.prizeSpecies ?? []);
  return {
    ...p,
    cup,
    steps: CUPS.map((_, i) => (i < cup ? 5 : 0)),
    critters: [
      ...p.critters.map((c) => newCritter(c.speciesId, skill)),
      ...prizes.map((s) => newCritter(s, skill)),
    ],
  };
}

function expectAboveGround(t: Track) {
  const low = Math.min(...buildTrackPath(t).points.map((q) => q.y));
  // Swims dip 0.6 m.
  expect(low, t.id).toBeGreaterThanOrEqual(-0.6 - 1e-6);
}

function expectGoodRivals(p: Profile, ref: RaceRef, profiles?: Profile[]) {
  const plan = planRace(p, ref, profiles);
  const input = raceInput(p, ref, null, 1, profiles);
  expect(input.entries.map((e) => e.lane)).toEqual([0, 1, 2, 3, 4, 5]);
  const all = input.entries.flatMap((e) =>
    e.team ? Object.values(e.team) : [e.critter],
  );
  expect(new Set(all.map((c) => c.id)).size).toBe(all.length);
  for (const c of all) {
    expect(validateCritter(c)).toEqual([]);
    for (const t of TERRAINS)
      expect(c.stats[t]).toBeLessThanOrEqual(plan.ceiling);
  }
  return plan;
}

describe("races without a team", () => {
  it("give exactly the results from before teams existed", () => {
    const input = cupRaceInput(4, 4, M1_CRITTERS[0] as Critter, null, 7);
    // The player's lane may move; these times are for lane 2. Taken again when
    // the rivals of this final got stronger (note 10, section A), and when they got
    // new gadgets to choose from (note 11, section C).
    const rivals = input.entries.filter((e) => e.lane !== PLAYER_LANE);
    rivals.splice(2, 0, input.entries[PLAYER_LANE] as (typeof rivals)[0]);
    const entries = rivals.map((e, lane) => ({ ...e, lane }));
    expect(
      simulateRace({ ...input, entries }).racers.map((r) => r.finishTime),
    ).toEqual([
      27.291054695953385, 23.86379536548686, 49.245043344198805,
      26.78611911559394, 25.139986305573625, 24.07043140749736,
    ]);
  });
});

describe("wild rival matching", () => {
  const { track } = wildTrack(9, 0);

  it("is the plain skill of a balanced critter", () => {
    const stats = { run: 30, swim: 30, climb: 30, fly: 30 };
    expect(trackSkill(stats, track)).toBeCloseTo(30);
  });

  it("counts each skill by the seconds and time it costs on the track", () => {
    const only = (kind: "run" | "swim") => ({
      ...track,
      sections: [{ kind, refSeconds: 10 }],
    });
    const stats = { run: 50, swim: 15, climb: 15, fly: 15 };
    expect(trackSkill(stats, only("run"))).toBeCloseTo(50);
    expect(trackSkill(stats, only("swim"))).toBeCloseTo(15);
    const half = {
      ...track,
      sections: [...only("run").sections, ...only("swim").sections],
    };
    expect(trackSkill(stats, half)).toBeLessThan((50 + 15) / 2);
  });
});

describe("wild tracks", () => {
  it("are valid, varied and above the ground over many seeds", () => {
    const names = new Set<string>();
    const rules = new Set<string | undefined>();
    for (let seed = 0; seed < 1200; seed++) {
      const cup = seed % CUPS.length;
      const { track, rule } = wildTrack(seed, cup);
      expect(validateTrack(track)).toEqual([]);
      expect(track.sections.length).toBeGreaterThanOrEqual(6);
      expect(track.sections.length).toBeLessThanOrEqual(9);
      const seconds = Object.values(terrainSeconds(track.sections));
      expect(seconds.filter((s) => s > 0).length).toBeGreaterThanOrEqual(3);
      expect(track.cupCeiling).toBe(CUPS[cup]?.ceiling);
      expect(
        CUPS.findIndex((c) => c.theme === track.theme),
      ).toBeLessThanOrEqual(cup);
      if (cup === 0) expect(rule).toBeUndefined();
      if (seed % 4 === 0) expectAboveGround(track);
      names.add(track.name);
      rules.add(rule);
    }
    expect(names.size).toBeGreaterThan(100);
    expect(rules.size).toBe(5);
    expect(GLIDE_PER_CLIMB).toBeLessThanOrEqual((0.9 * 2.5) / (0.15 * 12));
  });

  it("are the same for the same seed", () => {
    expect(wildTrack(9, 3)).toEqual(wildTrack(9, 3));
    const p = player(3);
    const ref: RaceRef = { mode: "wild", seed: 9 };
    expect(planRace(p, ref)).toEqual(planRace(p, ref));
  });

  it("match the rivals to the critter and the streak", () => {
    const p = player(5, "p", 50);
    const mean = (streak: number) => {
      const q = { ...p, modes: { ...p.modes, streak } };
      const { rivals } = expectGoodRivals(q, { mode: "wild", seed: 4 });
      expect(new Set(rivals.map((r) => r.critter.speciesId)).size).toBe(5);
      return rivals.reduce((a, r) => a + averageSkill(r.critter.stats), 0) / 5;
    };
    for (const streak of [0, 6, 100])
      expect(mean(streak) / 50).toBeCloseTo(wildFactor(streak), 1);
    expect(wildFactor(100)).toBe(1.2);
  });
});

describe("trails and relays", () => {
  const trails = TERRAINS.flatMap((t) => TRAIL_TRACKS[t]);

  it("have 29 valid tracks with names of their own", () => {
    const all = [...trails, ...RELAY_TRACKS];
    expect(trails).toHaveLength(24);
    expect(RELAY_TRACKS).toHaveLength(5);
    const cupTracks = CUPS.flatMap((c) => c.races.map((r) => r.track));
    const every = [...all, ...cupTracks];
    expect(new Set(every.map((t) => t.id)).size).toBe(every.length);
    expect(new Set(every.map((t) => t.name)).size).toBe(every.length);
    for (const t of all) {
      expect(validateTrack(t), t.id).toEqual([]);
      expectAboveGround(t);
    }
  });

  it.each(TERRAINS)("the %s trail is mostly its own terrain", (terrain) => {
    TRAIL_TRACKS[terrain].forEach((t, i) => {
      const share = terrainSeconds(t.sections)[terrain] / trackRefSeconds(t);
      expect(share, t.id).toBeGreaterThanOrEqual(
        terrain === "fly" ? 0.45 : 0.6,
      );
      expect(t.theme).toBe(CUPS[i]?.theme);
      expect(t.cupCeiling).toBe(CUPS[i]?.ceiling);
    });
  });

  it("relays count the four terrains about the same", () => {
    for (const t of RELAY_TRACKS)
      for (const s of Object.values(terrainSeconds(t.sections)))
        expect(s / trackRefSeconds(t)).toBeCloseTo(0.25, 1);
  });

  it("race rivals that like the terrain", () => {
    // A species that no rival has, so that nobody stands in for a twin.
    const own = newCritter("barn-owl", 10);
    const p = {
      ...player(5),
      critters: [...player(5).critters, own],
      activeCritter: own.speciesId,
    };
    for (const terrain of TERRAINS)
      for (let step = 0; step < TRAIL_STEPS; step++) {
        const ref: RaceRef = { mode: "trail", terrain, step };
        for (const { critter } of expectGoodRivals(p, ref).rivals) {
          const s = findSpecies(critter.speciesId) as Species;
          expect([s.strong, s.second]).toContain(terrain);
        }
      }
    for (let step = 0; step < RELAY_STEPS; step++) {
      for (const { team } of expectGoodRivals(p, { mode: "relay", step })
        .rivals) {
        const ids = TERRAINS.map((t) => (team as Team)[t].speciesId);
        expect(new Set(ids).size).toBe(4);
        TERRAINS.forEach((t, i) => {
          const s = findSpecies(ids[i] as string) as Species;
          expect([s.strong, s.second]).toContain(t);
        });
      }
    }
  });
});

describe("unlocking", () => {
  const cleared = (n: number): Profile => {
    const p = newProfile("p", "P", "fox");
    return { ...p, steps: p.steps.map((_, i) => (i === 0 ? n : 0)) };
  };

  it("opens the modes one after another", () => {
    const open = (p: Profile, players = 1) =>
      (["cup", "wild", "trail", "relay", "family"] as const).filter((m) => {
        const { open: yes, need } = modeOpen(p, m, players);
        expect(need === "").toBe(yes);
        return yes;
      });
    expect(open(cleared(0))).toEqual(["cup"]);
    expect(open(cleared(1))).toEqual(["cup", "wild"]);
    expect(open(cleared(2), 2)).toEqual(["cup", "wild", "trail", "family"]);
    expect(open(player(1))).toEqual(["cup", "wild", "trail", "relay"]);
  });

  it("opens each trail race and relay with its cup", () => {
    const p = player(2);
    const steps = (make: (step: number) => RaceRef) =>
      [-1, 0, 1, 2, 3, 0.5].filter((s) => refOpen(p, make(s)));
    expect(steps((step) => ({ mode: "trail", terrain: "fly", step }))).toEqual([
      0, 1, 2,
    ]);
    expect(steps((step) => ({ mode: "relay", step }))).toEqual([0, 1]);
    expect(refOpen(p, { mode: "cup", cup: 2, race: 1 })).toBe(false);
    expect(refOpen(cleared(0), { mode: "wild", seed: 1 })).toBe(false);
  });

  it("wants two to six different family players", () => {
    const family = (...ids: string[]): RaceRef => ({
      mode: "family",
      seed: 1,
      fair: true,
      players: ids.map((profileId) => ({ profileId, gadgetId: null })),
    });
    const p = cleared(0);
    expect(refOpen(p, family("a"))).toBe(false);
    expect(refOpen(p, family("a", "a"))).toBe(false);
    expect(refOpen(p, family("a", "b"))).toBe(true);
    expect(refOpen(p, family(..."abcdefg"))).toBe(false);
  });
});

describe("the relay team", () => {
  it("is the four different critters with the best total", () => {
    const p = player(1);
    // The fox is best at everything, but may race only one leg.
    const critters = p.critters.map((c) =>
      c.speciesId === "fox"
        ? { ...c, stats: { run: 20, swim: 20, climb: 20, fly: 20 } }
        : c.speciesId === "otter"
          ? { ...c, stats: { run: 19, swim: 1, climb: 1, fly: 1 } }
          : c,
    );
    const team = bestTeam({ ...p, critters });
    expect(team.run).toBe("otter");
    expect(Object.values(team)).toContain("fox");
    expect(teamLegal(p, team)).toBe(true);
    // All equal: everyone where they like it.
    expect(bestTeam(p)).toEqual({
      run: "fox",
      swim: "beaver",
      climb: "otter",
      fly: "flying-squirrel",
    });
  });

  it("can be changed by hand, never into an illegal one", () => {
    const p = player(2);
    const swapped = swapTeam(p, "run", "beaver");
    expect(relayTeam(swapped)).toMatchObject({ run: "beaver", swim: "fox" });
    const hare = swapTeam(swapped, "swim", "hare");
    expect(teamLegal(hare, relayTeam(hare))).toBe(true);
    expect(swapTeam(p, "run", "puffin")).toBe(p);
    const twice = { run: "fox", swim: "fox", climb: "otter", fly: "hare" };
    expect(setRelayTeam(p, twice)).toBe(p);
    expect(relayTeam(setRelayTeam(hare, null))).toEqual(bestTeam(p));
  });

  it("counts only each friend's own leg", () => {
    const p = player(5, "p", 50);
    const ref: RaceRef = { mode: "relay", step: 4 };
    const base = simulateRace(raceInput(p, ref, null, 3));
    const { swim } = relayTeam(p);
    const change = (terrain: "swim" | "run") => ({
      ...p,
      modes: { ...p.modes, relayTeam: relayTeam(p) },
      critters: p.critters.map((c) =>
        c.speciesId === swim
          ? { ...c, stats: { ...c.stats, [terrain]: 90 } }
          : c,
      ),
    });
    const time = (q: Profile) =>
      racerFor(simulateRace(raceInput(q, ref, null, 3)), PLAYER_LANE)
        .finishTime;
    const before = racerFor(base, PLAYER_LANE).finishTime;
    expect(time(change("run"))).toBe(before);
    expect(time(change("swim"))).toBeLessThan(before);
    // The why adds up over the friends' legs.
    const why = raceWhy(base, PLAYER_LANE);
    expect(why.rows.reduce((a, r) => a + r.delta, 0)).toBeCloseTo(
      why.finishGap,
      6,
    );
    const mine = base.input.entries[PLAYER_LANE];
    expect(mine?.critter).toEqual(mine?.team?.swim);
    expect(
      bestOwnedGadget(p, base.input.track, undefined, mine?.team),
    ).not.toBeNull();
  });
});

describe("family races", () => {
  const small = player(0, "small", 6);
  const big = player(4, "big", 70);
  const ref = (fair: boolean): FamilyRef => ({
    mode: "family",
    seed: 11,
    fair,
    players: [
      { profileId: "small", gadgetId: "acorn-skates" },
      { profileId: "big", gadgetId: null },
    ],
  });
  const mine = (fair: boolean) => {
    const input = raceInput(big, ref(fair), null, 1, [small, big]);
    const lanes = familyLanes(ref(fair), "big");
    expect(lanes.big).toBe(PLAYER_LANE);
    const entry = (id: string) => input.entries[lanes[id] as number];
    return { small: entry("small"), big: entry("big"), track: input.track };
  };
  const sum = (c?: Critter) =>
    TERRAINS.reduce((a, t) => a + (c?.stats[t] ?? 0), 0);

  it("gives no rival the name of a player", () => {
    const rivals = (name: string) =>
      planRace(big, ref(true), [{ ...small, name }, big]).rivals.map(
        (r) => r.critter.name,
      );
    const taken = rivals("Robin")[0] as string;
    expect(rivals(taken)).not.toContain(taken);
  });

  it("give everyone the same total when fair", () => {
    const { small: s, big: b, track } = mine(true);
    expect(track.cupCeiling).toBe(20);
    expect(sum(s?.critter)).toBe(48);
    expect(sum(b?.critter)).toBe(48);
    expect(s?.gadget?.id).toBe("acorn-skates");
    expectGoodRivals(big, ref(true), [small, big]);
  });

  it("take skills as they are when not", () => {
    const { small: s, big: b, track } = mine(false);
    expect(track.cupCeiling).toBe(80);
    expect(sum(s?.critter)).toBe(24);
    expect(sum(b?.critter)).toBe(280);
  });

  it("scale to an exact total under the ceiling", () => {
    const lopsided = { run: 100, swim: 5, climb: 3, fly: 0 };
    const scaled = scaleStats(lopsided, 48, 20);
    expect(scaled.run).toBe(20);
    expect(Object.values(scaled).reduce((a, b) => a + b)).toBe(48);
    expect(Math.max(...Object.values(scaled))).toBe(20);
    const none = { run: 0, swim: 0, climb: 0, fly: 0 };
    expect(scaleStats(none, 48, 20)).toEqual({
      run: 12,
      swim: 12,
      climb: 12,
      fly: 12,
    });
  });

  it("fit six players and name the one that is missing", () => {
    const six = Array.from({ length: 6 }, (_, i) => player(1, `p${i}`));
    const full: FamilyRef = {
      ...ref(true),
      players: six.map((p) => ({ profileId: p.id, gadgetId: null })),
    };
    const p = six[2] as Profile;
    expect(raceInput(p, full, null, 1, six).entries).toHaveLength(6);
    expect(planRace(p, full, six).rivals).toEqual([]);
    expect(() => planRace(big, ref(true), [big])).toThrow("small");
  });
});
