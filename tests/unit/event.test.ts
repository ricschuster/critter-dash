/** The event of the week (docs/design/11_playtest_wishes.md, F). */
import { describe, expect, it } from "vitest";
import { festivalLine } from "../../src/app/festivalWords";
import { parentOf } from "../../src/app/history";
import {
  isNewEvent,
  MODES,
  markEventSeen,
  modesFor,
} from "../../src/app/modeHints";
import { headline, lostRace, nextUp, trainTip } from "../../src/app/nextUp";
import type { Settlement } from "../../src/app/raceRun";
import { calmSeconds } from "../../src/core/challenger";
import { findWearable } from "../../src/core/cosmetics";
import { SPECIES } from "../../src/core/critters";
import { CUPS, PLAYER_LANE, STAND_INS } from "../../src/core/cups";
import { eventRate, wildRate } from "../../src/core/harness";
import {
  EVENTS,
  type EventId,
  eventDaysLeft,
  eventOf,
  eventTrack,
  modeOpen,
  planRace,
  type RaceRef,
  type Rival,
  raceInput,
  refOpen,
  settle,
  visitTrack,
  wildTrack,
} from "../../src/core/modes";
import { ruleFits } from "../../src/core/modes/wild";
import { CRITTER_NAMES } from "../../src/core/names";
import {
  eventDone,
  newCritter,
  newProfile,
  type Profile,
} from "../../src/core/profile";
import {
  dayFrom,
  FESTIVALS,
  festivalOf,
  weekOf,
  weekStart,
} from "../../src/core/season";
import { CALM, racerFor, simulateRace, TURBO } from "../../src/core/simulation";
import { countRace, RULE_IDS } from "../../src/core/tally";
import { validateTrack } from "../../src/core/tracks";
import type { Slot } from "../../src/core/types";
import { GUESTS } from "../../src/core/visitor";

/** A week in spring without a festival, and the first one of a turn. */
const PLAIN = weekOf(dayFrom(2027, 5, 26));
const WEEK = PLAIN - (PLAIN % 8);
const weekFor = (id: EventId) => WEEK + EVENTS.findIndex((e) => e.id === id);
const event = (week: number, round = 0) =>
  ({ mode: "event", week, round }) as const;

const at = (cup: number, skill: number, species = "fox"): Profile => ({
  ...newProfile("p", "Kit", "fox"),
  cup,
  steps: CUPS.map((_, i) => (i < cup ? 5 : i === cup ? 1 : 0)),
  racesRun: 5 * cup + 1,
  critters: SPECIES.map((s) => newCritter(s.id, skill)),
  activeCritter: species,
});
const with_ = (p: Profile, week: number, done: number): Profile => ({
  ...p,
  event: { week, done },
});
const rivalsOf = (p: Profile, week: number, round = 0) =>
  planRace(p, event(week, round)).rivals.map((r) => r.critter);

describe("the weeks", () => {
  it("take turns, from Monday to Sunday", () => {
    expect(EVENTS).toHaveLength(8);
    for (let i = 0; i < 20; i++)
      expect(eventOf(WEEK + i)).toBe(EVENTS[i % EVENTS.length]);
    expect(eventOf(-1)).toBe(EVENTS[7]);
    const monday = weekStart(WEEK);
    expect(eventDaysLeft(WEEK, monday)).toBe(7);
    expect(eventDaysLeft(WEEK, monday + 6)).toBe(1);
    expect(eventDaysLeft(WEEK, monday + 7)).toBe(0);
  });

  it("have three tracks each, that fit the rule and stay the same", () => {
    for (let cup = 0; cup < CUPS.length; cup++)
      for (let week = WEEK; week < WEEK + 24; week++) {
        const made = [0, 1, 2].map((round) => eventTrack(week, round, cup));
        expect(new Set(made.map((m) => JSON.stringify(m.track.sections))).size)
          // Two rounds may be alike by chance, never all three.
          .toBeGreaterThan(1);
        for (const [round, { track, rule }] of made.entries()) {
          expect(validateTrack(track)).toEqual([]);
          expect(rule).toBe(eventOf(week).rule);
          if (rule) expect(ruleFits(rule, track)).toBe(true);
          const theme = eventOf(week).theme;
          if (theme) expect(track.theme).toBe(theme);
          expect(eventTrack(week, round, cup).track).toEqual(track);
        }
      }
  });

  it("the turbo rule is a quarter faster everywhere, and only here", () => {
    const { track } = eventTrack(weekFor("turbo-day"), 0, 2);
    const { critter } = planRace(at(2, 30), event(WEEK)).rivals[0] as Rival;
    const entries = [{ critter, gadget: null, lane: 0 }];
    const time = (rule?: "turbo") =>
      racerFor(
        simulateRace(
          { track, seed: 1, entries, ...(rule ? { rule } : {}) },
          CALM,
        ),
        0,
      ).sectionTimes;
    time("turbo").forEach((s, i) => {
      expect(s * TURBO).toBeCloseTo(time()[i] as number);
    });
    for (let seed = 0; seed < 400; seed++) {
      expect(wildTrack(seed, 3).rule).not.toBe("turbo");
      expect(visitTrack(seed, 3).rule).not.toBe("turbo");
    }
    expect(RULE_IDS).not.toContain("turbo");
    const p = at(2, 30);
    const run = (id: EventId) =>
      countRace(
        p,
        simulateRace(raceInput(p, event(weekFor(id)), null, 1)),
        PLAYER_LANE,
      ).album.tally.rules;
    expect(run("turbo-day")).toEqual([]);
    expect(run("piggy-parade")).toEqual(["mud"]);
  });
});

describe("the rivals", () => {
  it("are the same for the same player, with five names of their own", () => {
    for (let week = WEEK; week < WEEK + 8; week++)
      for (const round of [0, 1, 2]) {
        const p = at(3, 40, "lion");
        const plan = planRace(p, event(week, round));
        expect(planRace({ ...p }, event(week, round))).toEqual(plan);
        const { rivals } = plan;
        expect(rivals).toHaveLength(5);
        expect(new Set(rivals.map((r) => r.critter.id)).size).toBe(5);
        expect(new Set(rivals.map((r) => r.critter.name)).size).toBe(5);
        for (const { critter } of rivals)
          for (const skill of Object.values(critter.stats)) {
            expect(skill).toBeGreaterThan(0);
            expect(skill).toBeLessThanOrEqual(65);
          }
      }
    const known = [
      ...CRITTER_NAMES,
      ...GUESTS.map((g) => g.name),
      ...SPECIES.map((s) => s.name),
      ...STAND_INS.map((s) => s.critter.name),
    ];
    for (const id of ["piggy-parade", "penguin-party", "lion-kings"] as const)
      for (let turn = 0; turn < 8; turn++)
        for (const c of rivalsOf(at(1, 20), weekFor(id) + 8 * turn))
          expect(known).not.toContain(c.name);
  });

  it("are pigs in funny hats, penguins in scarves and lions with crowns", () => {
    for (const mine of ["fox", "pig", "penguin", "lion"]) {
      const p = at(2, 30, mine);
      const pigs = rivalsOf(p, weekFor("piggy-parade"));
      expect(pigs.every((c) => c.speciesId === "pig")).toBe(true);
      expect(new Set(pigs.map((c) => c.hat)).size).toBe(5);
      const penguins = rivalsOf(p, weekFor("penguin-party"));
      expect(penguins.every((c) => c.speciesId === "penguin")).toBe(true);
      for (const c of penguins) expect(c.wear?.neck).toMatch(/scarf$/);
      const lions = rivalsOf(p, weekFor("lion-kings"));
      expect(lions.every((c) => c.speciesId === "lion")).toBe(true);
      expect(lions.every((c) => c.hat === "crown")).toBe(true);
      // Nobody has the fur of the player's own.
      for (const c of [...pigs, ...penguins, ...lions])
        expect(c.colour).not.toBe(SPECIES.find((s) => s.id === mine)?.colour);
    }
  });

  it("are all dressed up at the ball, no thing twice", () => {
    const friends = FESTIVALS.map((f) => f.friend);
    const things = (week: number) => {
      const rivals = rivalsOf(at(2, 30), week);
      expect(new Set(rivals.map((c) => c.speciesId)).size).toBe(5);
      expect(rivals.map((c) => c.speciesId)).not.toContain("fox");
      const worn = rivals.flatMap((c) => [
        c.hat,
        c.wear?.neck,
        c.wear?.face,
        c.wear?.back,
      ]) as string[];
      expect(worn.every(Boolean)).toBe(true);
      expect(new Set(worn).size).toBe(20);
      const slots: Slot[] = ["hat", "neck", "face", "back"];
      worn.forEach((id, i) => {
        expect(findWearable(id)?.slot).toBe(slots[i % 4]);
      });
      return { rivals, worn };
    };
    const ball = weekFor("costume-ball");
    let quiet = 0;
    for (let i = 0; i < 12; i++) {
      const week = ball + 8 * i;
      const { rivals, worn } = things(week);
      // Any festival, also for a part of the week.
      const here = [0, 6].some((d) => festivalOf(weekStart(week) + d));
      if (here) continue;
      quiet++;
      for (const c of rivals) expect(friends).not.toContain(c.speciesId);
      for (const id of worn)
        expect(FESTIVALS.map((f) => f.id)).not.toContain(
          findWearable(id)?.from,
        );
    }
    expect(quiet).toBeGreaterThan(3);
  });

  it("have a giant beside you, who is the one to beat", () => {
    for (const [cup, skill] of [
      [0, 5],
      [2, 30],
      [5, 60],
      [5, 100],
    ] as const)
      for (let turn = 0; turn < 4; turn++)
        for (const round of [0, 1, 2]) {
          const week = weekFor("giant-race") + 8 * turn;
          const p = at(cup, skill, SPECIES[turn * 3 + round]?.id);
          const plan = planRace(p, event(week, round));
          const big = plan.rivals.filter((r) => (r.critter.size ?? 1) > 1);
          expect(big).toHaveLength(1);
          expect(plan.challenger).toBe(big[0]?.critter.id);
          const { entries } = raceInput(p, event(week, round), null, 1);
          expect(entries[PLAYER_LANE - 1]?.critter.size).toBe(1.7);
          expect(entries[PLAYER_LANE]?.critter.size).toBeUndefined();
          const seconds = plan.rivals.map((r) =>
            calmSeconds(r, plan.track, plan.rule),
          );
          expect(seconds[PLAYER_LANE - 1]).toBe(Math.min(...seconds));
        }
  });

  it("are tiny with you, and size changes no race", () => {
    const p = at(2, 30);
    const input = raceInput(p, event(weekFor("tiny-race")), null, 1);
    expect(input.entries.map((e) => e.critter.size)).toEqual(
      Array(6).fill(0.6),
    );
    const plain = {
      ...input,
      entries: input.entries.map((e) => {
        const { size: _, ...critter } = e.critter;
        return { ...e, critter };
      }),
    };
    expect(simulateRace(plain).racers).toEqual(simulateRace(input).racers);
  });

  it("all carry another top gadget in the storm", () => {
    const { rivals, rule } = planRace(
      at(1, 20),
      event(weekFor("gadget-storm")),
    );
    expect(rule).toBe("gadget-fest");
    const ids = rivals.map((r) => r.gadget?.id);
    expect(new Set(ids).size).toBe(5);
    for (const { gadget } of rivals)
      expect(["sparkle", "sunburst"]).toContain(gadget?.tier);
  });
});

describe("rounds and boxes", () => {
  const p = at(2, 30);

  it("open with the first cup race, then one after the other", () => {
    const fresh = newProfile("n", "New", "fox");
    expect(modeOpen(fresh, "event", 1).open).toBe(false);
    expect(refOpen(fresh, event(WEEK))).toBe(false);
    expect(refOpen(p, event(WEEK))).toBe(true);
    expect(refOpen(p, event(WEEK, 1))).toBe(false);
    expect(refOpen(with_(p, WEEK, 1), event(WEEK, 1))).toBe(true);
    expect(refOpen(with_(p, WEEK, 3), event(WEEK, 2))).toBe(true);
    expect(refOpen(with_(p, WEEK, 3), event(WEEK, 3))).toBe(false);
    expect(refOpen(p, event(Number.NaN))).toBe(false);
  });

  it("pay a surprise, a cute and a legendary box, once each", () => {
    const one = settle(p, event(WEEK), 3);
    expect(one).toMatchObject({ boxes: 1, special: {}, advanced: true });
    expect(one.profile.event).toEqual({ week: WEEK, done: 1 });
    const again = settle(one.profile, event(WEEK), 1);
    expect(again).toMatchObject({ boxes: 0, advanced: false });
    expect(again.coins).toBeGreaterThan(one.coins);
    expect(settle(one.profile, event(WEEK, 1), 4).advanced).toBe(false);
    const two = settle(one.profile, event(WEEK, 1), 3);
    expect(two.special).toEqual({ cute: 1 });
    // The last round has to be won.
    const near = settle(two.profile, event(WEEK, 2), 2);
    expect(near).toMatchObject({ boxes: 0, eventWon: false });
    const three = settle(near.profile, event(WEEK, 2), 1);
    expect(three).toMatchObject({ boxes: 1, eventWon: true });
    expect(three.special).toEqual({ legendary: 1 });
    expect(three.profile).toMatchObject({
      boxes: p.boxes + 1,
      specialBoxes: { cute: 1, legendary: 1, festival: 0 },
      event: { week: WEEK, done: 3 },
      eventsWon: 1,
    });
    const more = settle(three.profile, event(WEEK, 2), 1);
    expect(more).toMatchObject({ boxes: 0, eventWon: false });
    expect(more.profile.eventsWon).toBe(1);
  });

  it("start again with a new week", () => {
    const won = { ...with_(p, WEEK, 3), eventsWon: 1 };
    expect(eventDone(won, WEEK + 1)).toBe(0);
    expect(refOpen(won, event(WEEK + 1, 1))).toBe(false);
    const next = settle(won, event(WEEK + 1), 2).profile;
    expect(next.event).toEqual({ week: WEEK + 1, done: 1 });
    // A lost race of the new week leaves the old state alone.
    expect(settle(won, event(WEEK + 1), 6).profile.event).toEqual(won.event);
  });

  it("count for their own week when raced over midnight", () => {
    const monday = weekStart(WEEK + 1);
    const late = settle(with_(p, WEEK, 2), event(WEEK, 2), 1, monday);
    expect(late.eventWon).toBe(true);
    expect(late.profile.event).toEqual({ week: WEEK, done: 3 });
    // Not once the new week has begun: then it is a race for coins.
    const begun = with_(p, WEEK + 1, 1);
    const old = settle(begun, event(WEEK, 2), 1, monday);
    expect(old).toMatchObject({ advanced: false, eventWon: false, boxes: 0 });
    expect(old.coins).toBeGreaterThan(0);
    expect(old.profile.event).toEqual(begun.event);
  });

  it("do not mind a clock that ran ahead", () => {
    const ahead = with_(p, WEEK + 50, 3);
    const day = weekStart(WEEK) + 2;
    const out = settle(ahead, event(WEEK), 1, day);
    expect(out.advanced).toBe(true);
    expect(out.profile.event).toEqual({ week: WEEK, done: 1 });
  });

  it("bring festival tokens like any race", () => {
    const day = dayFrom(2026, 12, 23);
    const out = settle(p, event(weekOf(day)), 1, day);
    expect(out.festival?.tokens).toBe(3);
  });
});

describe("in the app", () => {
  const p = at(2, 30);
  const raced = (before: Profile, ref: RaceRef, place: number): Settlement => ({
    ref,
    place,
    before,
    result: simulateRace(raceInput(before, ref, null, 1)),
    outcome: settle(before, ref, place),
    family: null,
  });

  it("the way back goes by the event page to the hub", () => {
    const ref = event(WEEK);
    expect(parentOf({ id: "setup", ref }, p)).toEqual({ id: "event" });
    expect(parentOf({ id: "event" }, p)).toEqual({ id: "races" });
    const race = { id: "race", ref, gadgetId: "", seed: 1 } as const;
    expect(parentOf(race, p)).toEqual({ id: "event" });
  });

  it("results lead on, back to the start line, or to the event", () => {
    const through = raced(p, event(WEEK), 2);
    expect(headline(through)).toBe("You are through!");
    expect(lostRace(through)).toBe(false);
    expect(nextUp(through, 1, [])).toMatchObject({
      label: "Next round",
      screen: { id: "setup", ref: event(WEEK, 1) },
    });
    const lost = raced(with_(p, WEEK, 2), event(WEEK, 2), 2);
    expect(headline(lost)).toBe("So close!");
    expect(lostRace(lost)).toBe(true);
    expect(nextUp(lost, 1, [])).toMatchObject({
      label: "Retry",
      screen: { id: "setup", ref: event(WEEK, 2) },
    });
    expect(trainTip(p, event(WEEK), "climb")?.terrain).toBe("climb");
    const won = raced(with_(p, WEEK, 2), event(WEEK, 2), 1);
    expect(headline(won)).toBe("Event won!");
    expect(nextUp(won, 1, []).screen).toEqual({ id: "event" });
  });

  it("is new in the hub each week until it is opened", () => {
    expect(MODES[1]).toBe("event");
    expect(modesFor(at(5, 100))).toContain("event");
    expect(isNewEvent(newProfile("n", "New", "fox"), WEEK)).toBe(false);
    expect(isNewEvent(p, WEEK)).toBe(true);
    const seen = markEventSeen(p, WEEK);
    expect(isNewEvent(seen, WEEK)).toBe(false);
    expect(isNewEvent(seen, WEEK + 1)).toBe(true);
    const later = markEventSeen(seen, WEEK + 1);
    expect(later.seenHints).toHaveLength(seen.seenHints.length);
  });

  it("says when the next festival is", () => {
    expect(festivalLine(dayFrom(2027, 5, 26))).toBe("Summer Festival in July");
    expect(festivalLine(dayFrom(2027, 6, 21))).toBe(
      "Summer Festival in 10 days",
    );
    expect(festivalLine(dayFrom(2027, 6, 30))).toBe(
      "Summer Festival: tomorrow!",
    );
  });
});

describe("balance", () => {
  // Two turns, so that every event counts alike.
  const weeks = Array.from({ length: 16 }, (_, i) => WEEK + i);
  it.each(CUPS.map((c, i) => [c.name, i] as const))(
    "in the %s",
    (_, cup) => {
      // A middling player: the first round is like a new Wild Race.
      const first = eventRate(cup, 0, 0.6, weeks, 64, 1);
      const wild = wildRate(cup, 0, 0.6, 64, 1);
      expect(Math.abs(first.gold - wild.gold)).toBeLessThan(0.2);
      expect(first.medal).toBeGreaterThan(0.6);
      // A well trained one wins the last round within a few tries.
      const last = eventRate(cup, 2, 0.85, weeks, 64, 1);
      expect(last.gold).toBeGreaterThan(0.18);
      expect(last.gold).toBeLessThan(0.52);
    },
    60_000,
  );
});
