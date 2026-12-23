/** No made-up rival is of the player's species (note 10, S2). */
import { describe, expect, it } from "vitest";
import {
  findSpecies,
  leaningFactor,
  power,
  SPECIES,
  TERRAINS,
  validateCritter,
} from "../../src/core/critters";
import { CUPS, cupRivals, STAND_INS } from "../../src/core/cups";
import { planRace, type RaceRef, raceInput } from "../../src/core/modes";
import { CRITTER_NAMES } from "../../src/core/names";
import { newCritter, newProfile, type Profile } from "../../src/core/profile";
import { statFactor } from "../../src/core/simulation";
import type { Critter, Species } from "../../src/core/types";

const cast = [
  ...new Set(
    CUPS.flatMap((c) =>
      (c.races[0]?.rivals ?? []).map((r) => r.critter.speciesId),
    ),
  ),
];

/** Somebody late in the game who races with this species. */
function player(speciesId: string): Profile {
  const p = newProfile("p", "Mia", "fox");
  return {
    ...p,
    cup: 5,
    steps: [5, 5, 5, 5, 5, 4],
    critters: SPECIES.map((s) => newCritter(s.id, 30)),
    activeCritter: speciesId,
  };
}

const speed = (c: Critter, ceiling: number) =>
  TERRAINS.map(
    (t) =>
      statFactor(c.stats[t], ceiling) *
      leaningFactor(findSpecies(c.speciesId) as Species, t),
  );

describe("the stand-ins", () => {
  it("are all 48 of them different, with names of their own", () => {
    expect(STAND_INS).toHaveLength(48);
    const names = STAND_INS.map((s) => s.critter.name);
    expect(new Set(names).size).toBe(48);
    expect(new Set(STAND_INS.map((s) => s.critter.id)).size).toBe(48);
    const others = [...CRITTER_NAMES, ...SPECIES.map((s) => s.name)];
    expect(names.filter((n) => others.includes(n))).toEqual([]);
  });

  it("cover the whole cast in every world", () => {
    for (const { theme } of CUPS) {
      const here = STAND_INS.filter((s) => s.theme === theme);
      expect(here.map((s) => s.critter.speciesId).sort()).toEqual(
        [...cast].sort(),
      );
    }
  });
});

describe.each(cast)("a cup race with a %s", (speciesId) => {
  it("changes only the twin, for one from the same world just as strong", () => {
    CUPS.forEach((cup, c) => {
      cup.races.forEach((race, r) => {
        const now = cupRivals(c, r, { speciesId, name: "Me" });
        expect(now).toEqual(cupRivals(c, r, { speciesId, name: "Me" }));
        expect(new Set(now.map((x) => x.critter.speciesId)).size).toBe(5);
        now.forEach((rival, i) => {
          const was = race.rivals[i]?.critter as Critter;
          expect(rival.critter.speciesId).not.toBe(speciesId);
          expect(rival.gadget).toEqual(race.rivals[i]?.gadget);
          if (was.speciesId !== speciesId) {
            expect(rival.critter).toEqual(was);
            return;
          }
          const at = STAND_INS.find((s) => s.critter.id === rival.critter.id);
          expect(at?.theme).toBe(cup.theme);
          expect(validateCritter(rival.critter)).toEqual([]);
          expect(power(rival.critter)).toBe(power(was));
          for (const t of TERRAINS)
            expect(rival.critter.stats[t]).toBeLessThanOrEqual(cup.ceiling);
          const [a, b] = [
            speed(was, cup.ceiling),
            speed(rival.critter, cup.ceiling),
          ];
          // As fast on every terrain, but for rounding (small in small cups).
          a.forEach((v, k) => {
            expect(Math.abs((b[k] as number) / v - 1)).toBeLessThan(0.1);
          });
        });
      });
    });
  });
});

describe("the other modes", () => {
  const refs: RaceRef[] = [
    ...Array.from(
      { length: 30 },
      (_, seed): RaceRef => ({ mode: "wild", seed }),
    ),
    ...TERRAINS.flatMap((terrain) =>
      Array.from(
        { length: 6 },
        (_, step): RaceRef => ({
          mode: "trail",
          terrain,
          step,
        }),
      ),
    ),
  ];
  it.each(SPECIES.map((s) => s.id))("have no second %s", (id) => {
    const p = player(id);
    for (const ref of refs) {
      const { rivals } = planRace(p, ref);
      expect(rivals.map((r) => r.critter.speciesId)).not.toContain(id);
      expect(new Set(rivals.map((r) => r.critter.name)).size).toBe(5);
      // The setup, the race and a retry show the same rivals.
      expect(planRace(p, ref).rivals).toEqual(rivals);
      const raced = raceInput(p, ref, null, 4).entries;
      expect(raced.filter((e) => e.lane !== 3).map((e) => e.critter)).toEqual(
        rivals.map((r) => r.critter),
      );
    }
  });

  it("have nobody of the species of anyone in the family", () => {
    const small = { ...player("otter"), id: "a" };
    const big = { ...player("goat"), id: "b" };
    for (let seed = 0; seed < 30; seed++) {
      const players = [small, big].map((p) => ({
        profileId: p.id,
        gadgetId: null,
      }));
      const ref: RaceRef = { mode: "family", seed, fair: true, players };
      const ids = planRace(big, ref, [small, big]).rivals.map(
        (r) => r.critter.speciesId,
      );
      expect(ids).not.toContain("otter");
      expect(ids).not.toContain("goat");
      expect(new Set(ids).size).toBe(4);
    }
  });
});
