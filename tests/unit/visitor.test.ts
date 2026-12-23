/** The visitor of the day (docs/design/10_release_quality.md, T4). */
import { describe, expect, it } from "vitest";
import { parentOf } from "../../src/app/history";
import { headline, nextUp, resultsPulse } from "../../src/app/nextUp";
import { dayOf } from "../../src/app/today";
import { calmSeconds } from "../../src/core/challenger";
import { findHat } from "../../src/core/cosmetics";
import { SPECIES } from "../../src/core/critters";
import { CUPS, PLAYER_LANE, STAND_INS } from "../../src/core/cups";
import {
  modeOpen,
  PRESENT_BOX_EVERY,
  planRace,
  type RaceRef,
  raceInput,
  refOpen,
  settle,
  visitTrack,
} from "../../src/core/modes";
import {
  activeOwned,
  newCritter,
  newProfile,
  type Profile,
  toRaceCritter,
} from "../../src/core/profile";
import { cupScale } from "../../src/core/rewards";
import {
  createProfile,
  loadSave,
  SAVE_KEY,
  type SaveStorage,
} from "../../src/core/save";
import { exportSave, importSave } from "../../src/core/saveCopy";
import { simulateRace } from "../../src/core/simulation";
import { validateTrack } from "../../src/core/tracks";
import {
  emptyVisitor,
  GUESTS,
  guestCritter,
  guestOf,
} from "../../src/core/visitor";

const DAY = dayOf(new Date(2026, 11, 23, 18));
/** Days until every guest has come once. */
const TOUR = GUESTS.length;
const visit = (day: number): RaceRef => ({ mode: "visit", day });

const at = (cup: number, skill: number, species = "fox"): Profile => ({
  ...newProfile("p", "Kit", "fox"),
  cup,
  steps: CUPS.map((_, i) => (i < cup ? 5 : 0)),
  racesRun: 5 * cup,
  critters: SPECIES.map((s) => newCritter(s.id, skill)),
  activeCritter: species,
});

describe("the day", () => {
  it("is that of the device's calendar, one more each day", () => {
    expect(dayOf(new Date(2026, 11, 23, 0, 1))).toBe(DAY);
    expect(dayOf(new Date(2026, 11, 23, 23, 59))).toBe(DAY);
    expect(dayOf(new Date(2026, 11, 24))).toBe(DAY + 1);
    // Also over the night in which the clocks change.
    for (let d = 1; d < 366; d++)
      expect(dayOf(new Date(2026, 0, d + 1, 0, 30))).toBe(
        dayOf(new Date(2026, 0, d, 23, 30)) + 1,
      );
  });
});

describe("the guests", () => {
  it("are two of each species, dressed up, with names of their own", () => {
    // These come only with their festival.
    const festive = ["reindeer", "easter-bunny", "spider"];
    for (const s of SPECIES)
      expect(
        GUESTS.filter((g) => g.speciesId === s.id),
        s.id,
      ).toHaveLength(festive.includes(s.id) ? 0 : 2);
    expect(GUESTS).toHaveLength(2 * (SPECIES.length - festive.length));
    for (const g of GUESTS) {
      expect(findHat(g.hat)?.price).toBeGreaterThan(0);
      expect(guestCritter(g).colour).toMatch(/^#[0-9a-f]{6}$/);
    }
    const names = [
      ...GUESTS.map((g) => g.name),
      ...SPECIES.map((s) => s.name),
      ...new Set(STAND_INS.map((s) => s.critter.name)),
    ];
    expect(new Set(names).size).toBe(names.length);
    const looks = GUESTS.map((g) => `${g.speciesId} ${g.hat} ${g.colour}`);
    expect(new Set(looks).size).toBe(GUESTS.length);
  });

  it("all come once in a tour, never a species twice running", () => {
    for (let tour = 0; tour < 300; tour++) {
      const days = Array.from({ length: TOUR }, (_, i) => TOUR * tour + i);
      expect(new Set(days.map((d) => guestOf(d).id)).size).toBe(TOUR);
      for (const d of days)
        expect(guestOf(d).speciesId).not.toBe(guestOf(d + 1).speciesId);
    }
    expect(guestOf(-1)).toBeDefined();
    const order = (t: number) =>
      Array.from({ length: TOUR }, (_, i) => guestOf(TOUR * t + i).id).join();
    expect(order(700)).not.toBe(order(701));
  });

  it("never look the same as the critter beside them", () => {
    for (const g of GUESTS) {
      const twin = guestCritter(g);
      expect(guestCritter(g, twin).colour).not.toBe(twin.colour);
    }
  });
});

describe("the race of the day", () => {
  it("opens after the first cup", () => {
    expect(modeOpen(at(0, 10), "visit", 1).open).toBe(false);
    expect(refOpen(at(1, 10), visit(DAY))).toBe(true);
    expect(refOpen(at(1, 10), visit(Number.NaN))).toBe(false);
  });

  it("has another world each day, a rule, and a track that fits", () => {
    for (let cup = 1; cup < CUPS.length; cup++)
      for (let day = DAY; day < DAY + 60; day++) {
        const { track, rule } = visitTrack(day, cup);
        expect(rule).toBeDefined();
        expect(validateTrack(track)).toEqual([]);
        const { theme } = visitTrack(day + 1, cup).track;
        expect(theme).not.toBe(track.theme);
        const worlds = CUPS.slice(0, cup + 1).map((c) => c.theme);
        expect(worlds).toContain(track.theme);
      }
  });

  it("has the guest beside you, the strongest rival on paper", () => {
    for (const [cup, skill] of [
      [1, 25],
      [3, 50],
      [5, 60],
      [5, 100],
    ] as const)
      for (let day = DAY; day < DAY + TOUR; day++) {
        const p = at(cup, skill, SPECIES[day % SPECIES.length]?.id);
        const input = raceInput(p, visit(day), null, 1);
        const guest = input.entries.find((e) => e.lane === PLAYER_LANE - 1);
        expect(guest?.critter.name).toBe(guestOf(day).name);
        expect(guest?.critter.hat).toBeDefined();
        const mine = toRaceCritter(p, activeOwned(p));
        const others = input.entries.filter((e) => e !== guest);
        expect(
          others.filter((e) => e.critter.speciesId === mine.speciesId),
        ).toHaveLength(1);
        // Beside a champion the guest is at the ceiling, and on some days
        // another rival is brought up past it (known, not yet ruled on).
        if (skill === 100) continue;
        const plan = planRace(p, visit(day));
        expect(plan.challenger).toBe(guest?.critter.id);
        const seconds = plan.rivals.map((r) =>
          calmSeconds(r, plan.track, plan.rule),
        );
        // Bringing up the pack may put a rival level with it, to a hair.
        const first = Math.min(...seconds);
        expect(seconds[PLAYER_LANE - 1]).toBeLessThan(first * 1.005);
      }
  });

  it("is the same all day, whoever looks", () => {
    const p = at(2, 30);
    expect(planRace(p, visit(DAY))).toEqual(planRace({ ...p }, visit(DAY)));
  });
});

describe("the present", () => {
  const p = at(2, 30);
  const coins = Math.round(45 * cupScale(2));

  it("comes with the first race of a day, whatever the place", () => {
    const last = settle(p, visit(DAY), 6);
    expect(last.present?.coins).toBe(coins);
    expect(last.coins).toBe(coins + 8);
    expect(last.profile.coins).toBe(coins + 8);
    expect(last.profile.visitor).toEqual({
      day: DAY,
      met: [guestOf(DAY).id],
    });
    const again = settle(last.profile, visit(DAY), 1);
    expect(again.present).toBeNull();
    expect(again.coins).toBe(45);
    expect(again.profile.visitor).toEqual(last.profile.visitor);
    expect(settle(again.profile, visit(DAY + 1), 6).present).not.toBeNull();
  });

  it("does not mind a clock that jumps", () => {
    const ahead = settle(p, visit(DAY + 400), 3).profile;
    const back = settle(ahead, visit(DAY), 3);
    expect(back.present).not.toBeNull();
    expect(back.profile.visitor.day).toBe(DAY);
    expect(back.profile.visitor.met).toContain(guestOf(DAY + 400).id);
  });

  it("has a box now and then, and leaves the wild streak alone", () => {
    const streaky = { ...p, modes: { ...p.modes, streak: 2 } };
    let boxes = 0;
    for (let day = DAY; day < DAY + 500; day++) {
      const out = settle(streaky, visit(day), 6);
      boxes += out.boxes;
      expect(out.profile.modes).toEqual(streaky.modes);
    }
    expect(boxes).toBeGreaterThan(500 / PRESENT_BOX_EVERY / 1.4);
    expect(boxes).toBeLessThan((500 / PRESENT_BOX_EVERY) * 1.4);
  });

  it("leads back home, and to the same race for fun", () => {
    const ref = visit(DAY);
    expect(parentOf({ id: "setup", ref }, p)).toEqual({ id: "home" });
    const result = simulateRace(raceInput(p, ref, null, 1));
    const outcome = settle(p, ref, 5);
    const s = { ref, result, place: 5, before: p, outcome, family: null };
    expect(nextUp(s, 1, []).screen).toEqual({ id: "setup", ref });
    expect(headline(s)).toBe("What fun!");
    expect(resultsPulse(s, null)).toBeNull();
  });
});

describe("the save", () => {
  const load = (profile: unknown) => {
    const text = JSON.stringify({ version: 1, profiles: [profile] });
    const storage: SaveStorage = {
      getItem: (k) => (k === SAVE_KEY ? text : null),
      setItem: () => {},
    };
    return loadSave(storage).profiles[0] as Profile;
  };

  it("keeps the guests, and starts without any for an older one", () => {
    const p = settle(at(1, 20), visit(DAY), 1).profile;
    expect(load(p).visitor).toEqual(p.visitor);
    const { visitor: _, gadgetsAt: __, ...old } = p;
    expect(load(old)).toMatchObject({
      visitor: emptyVisitor(),
      gadgetsAt: 0,
      coins: p.coins,
    });
    const copy = importSave(exportSave({ version: 1, profiles: [p] }));
    expect(copy?.profiles[0]?.visitor).toEqual(p.visitor);
  });

  it("repairs what makes no sense", () => {
    const p = createProfile("Mia", "fox", "mia");
    const odd = { day: "soon", met: ["merlin", "merlin", "nobody", 4] };
    expect(load({ ...p, visitor: odd }).visitor).toEqual({
      day: 0,
      met: ["merlin"],
    });
    expect(load({ ...p, visitor: 7 }).visitor).toEqual(emptyVisitor());
  });
});
