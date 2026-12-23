import { describe, expect, it } from "vitest";
import {
  calmSeconds,
  keptLead,
  MOST_LEAD,
  withChallenger,
} from "../../src/core/challenger";
import { TERRAINS } from "../../src/core/critters";
import {
  CUPS,
  cupRaceInput,
  cupRivals,
  PLAYER_LANE,
  raceEase,
} from "../../src/core/cups";
import { gadgetAtLevel } from "../../src/core/gadgets";
import { playerRate, raceShape, winShape } from "../../src/core/harness";
import {
  planRace,
  type RaceRef,
  RELAY_EASE,
  RELAY_STEPS,
  raceInput,
  TRAIL_STEPS,
} from "../../src/core/modes";
import {
  bestOwnedGadget,
  newCritter,
  newProfile,
  type Profile,
} from "../../src/core/profile";
import { simulateRace } from "../../src/core/simulation";
import type { Critter } from "../../src/core/types";

const flat = (n: number) => ({ run: n, swim: n, climb: n, fly: n });
const fox = (skill: number): Critter => ({
  id: "me",
  name: "Me",
  speciesId: "fox",
  colour: "#e8661c",
  stats: flat(skill),
});

/** Someone who has won it all, with every skill at 100. */
const champion: Profile = {
  ...newProfile("p", "P", "fox"),
  cup: CUPS.length - 1,
  steps: CUPS.map(() => 5),
  critters: ["fox", "beaver", "goat", "puffin", "otter"].map((s) =>
    newCritter(s, 100),
  ),
  gadgets: { "cloud-whale": 10, "comet-carrot": 10, "beetle-wings": 8 },
};
const SIDE: RaceRef[] = [
  ...TERRAINS.flatMap((terrain) =>
    Array.from(
      { length: TRAIL_STEPS },
      (_, step): RaceRef => ({ mode: "trail", terrain, step }),
    ),
  ),
  ...Array.from(
    { length: RELAY_STEPS },
    (_, step): RaceRef => ({ mode: "relay", step }),
  ),
];

describe("the challenger", () => {
  it("leaves more of a bigger lead, but never above the most", () => {
    let last = -1;
    for (let lead = -0.1; lead < 0.6; lead += 0.01) {
      const kept = keptLead(lead);
      expect(kept).toBeGreaterThan(last);
      expect(kept).toBeLessThanOrEqual(Math.min(lead, MOST_LEAD) + 1e-9);
      last = kept;
    }
  });

  it("only ever makes rivals faster, and keeps who they are", () => {
    CUPS.forEach((cup, c) => {
      cup.races.forEach(({ track, rule }, r) => {
        for (const share of [0.3, 0.75, 1]) {
          const me = fox(Math.round(share * cup.ceiling));
          const mine = { critter: me, gadget: gadgetAtLevel("snail-turbo", 2) };
          const before = cupRivals(c, r, me);
          const { rivals, challenger } = withChallenger(
            before,
            mine,
            track,
            rule,
            raceEase(c, r),
          );
          expect(rivals.map((x) => x.critter.id)).toEqual(
            before.map((x) => x.critter.id),
          );
          rivals.forEach((rival, i) => {
            const was = before[i] as (typeof before)[number];
            for (const t of TERRAINS) {
              const skill = rival.critter.stats[t];
              expect(skill).toBeGreaterThanOrEqual(was.critter.stats[t]);
              expect(skill).toBeLessThanOrEqual(cup.ceiling);
            }
            expect(calmSeconds(rival, track, rule)).toBeLessThanOrEqual(
              calmSeconds(was, track, rule) + 1e-9,
            );
          });
          const rival = rivals.find((x) => x.critter.id === challenger);
          if (!rival) throw new Error("no challenger");
          const lead =
            calmSeconds(rival, track, rule) / calmSeconds(mine, track, rule) -
            1;
          expect(lead).toBeLessThanOrEqual(MOST_LEAD + raceEase(c, r) + 1e-9);
        }
      });
    });
  });

  it("changes nobody while the player is not ahead", () => {
    const { track, rule } = CUPS[5]?.races[4] ?? {};
    if (!track) throw new Error("no track");
    const me = fox(40);
    const before = cupRivals(5, 4, me);
    expect(
      withChallenger(before, { critter: me, gadget: null }, track, rule).rivals,
    ).toEqual(before);
  });

  it("keeps up in every trail and relay after the ending", () => {
    for (const ref of SIDE) {
      const { track, rivals, challenger } = planRace(champion, ref);
      const input = raceInput(champion, ref, null, 1);
      const me = input.entries.find((e) => e.lane === PLAYER_LANE);
      const rival = rivals.find((x) => x.critter.id === challenger);
      if (!me || !rival) throw new Error("no challenger");
      const gadget = bestOwnedGadget(champion, track, undefined, me.team);
      const lead =
        calmSeconds(rival, track) / calmSeconds({ ...me, gadget }, track) - 1;
      expect(lead).toBeLessThanOrEqual(MOST_LEAD + RELAY_EASE + 1e-9);
    }
  });

  it("is in the plan and the race alike, whatever gadget is picked", () => {
    const refs: RaceRef[] = [
      { mode: "cup", cup: 0, race: 0 },
      { mode: "star", cup: 2, race: 1 },
      { mode: "wild", seed: 4 },
      ...SIDE.slice(-2),
    ];
    for (const ref of refs) {
      const { rivals } = planRace(champion, ref);
      for (const gadget of [null, gadgetAtLevel("cloud-whale", 10)])
        expect(
          raceInput(champion, ref, gadget, 9)
            .entries.filter((e) => e.lane !== PLAYER_LANE)
            .map((e) => [e.critter, e.gadget]),
        ).toEqual(rivals.map((r) => [r.critter, r.gadget]));
    }
  });

  it("still lets training pay", () => {
    const wins = [0.75, 0.85, 1].map((share) =>
      playerRate(2, 4, flat(share * 50), "sparkle", 2, 1, 400, 1, 2),
    ) as [number, number, number];
    expect(wins[1]).toBeGreaterThan(wins[0] + 0.05);
    expect(wins[2]).toBeGreaterThan(wins[1] + 0.05);
    expect(wins[2]).toBeGreaterThan(0.82);
  });

  it("keeps a strong critter company", () => {
    const shapes = CUPS.flatMap((cup, c) =>
      cup.races.flatMap((_, r) => {
        const gadget = gadgetAtLevel("snail-turbo", 1);
        const input = cupRaceInput(c, r, fox(cup.ceiling), gadget, 0);
        return Array.from({ length: 40 }, (_, seed) =>
          raceShape(simulateRace({ ...input, seed })),
        );
      }),
    );
    const { wins, lonely, clear } = winShape(shapes);
    expect(wins).toBeGreaterThan(0.6);
    expect(lonely).toBeLessThan(0.25);
    expect(clear).toBeLessThan(0.3);
  });
});
