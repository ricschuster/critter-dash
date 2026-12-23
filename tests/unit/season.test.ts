/** The festivals and their days (docs/design/11_playtest_wishes.md, E). */
import { describe, expect, it } from "vitest";
import { dayFromUrl, dayOf } from "../../src/app/today";
import { findWearable, wearablesFrom } from "../../src/core/cosmetics";
import { FESTIVAL_ITEMS } from "../../src/core/habitat";
import {
  boxFestival,
  dateFrom,
  dayFrom,
  daysLeft,
  daysUntil,
  easterOf,
  FESTIVALS,
  festivalOf,
  findFestival,
  greetingOf,
  lastFestival,
  nextFestival,
  stepsReached,
  trackStep,
  weekOf,
  weekStart,
} from "../../src/core/season";

describe("the calendar", () => {
  it("turns days into dates and back, as the app counts them", () => {
    expect(dateFrom(0)).toEqual({ year: 1970, month: 1, date: 1 });
    expect(dayFrom(2026, 12, 23)).toBe(dayOf(new Date(2026, 11, 23, 18)));
    const first = dayFrom(2027, 1, 1);
    for (let day = first; day < first + 800; day++) {
      const { year, month, date } = dateFrom(day);
      expect(dayFrom(year, month, date)).toBe(day);
    }
    expect(dateFrom(dayFrom(2028, 2, 29)).month).toBe(2);
  });

  it("knows Easter", () => {
    const easter = (y: number) => {
      const { month, date } = dateFrom(easterOf(y));
      return [month, date];
    };
    expect([2027, 2028, 2029, 2030].map(easter)).toEqual([
      [3, 28],
      [4, 16],
      [4, 1],
      [4, 21],
    ]);
    // The earliest and the latest there are.
    expect(easter(1818)).toEqual([3, 22]);
    expect(easter(2038)).toEqual([4, 25]);
  });

  it("fills Festival Boxes from the one that runs, or else the last", () => {
    expect(boxFestival(dayFrom(2026, 12, 23))).toBe("winter");
    expect(boxFestival(dayFrom(2027, 1, 20))).toBe("winter");
    expect(boxFestival(dayFrom(2027, 9, 1))).toBe("summer");
    expect(boxFestival(dayFrom(2027, 10, 31))).toBe("lantern");
  });

  it("starts a week on Monday", () => {
    const monday = dayFrom(2026, 12, 21);
    const week = weekOf(monday);
    expect(weekStart(week)).toBe(monday);
    expect(weekOf(monday - 1)).toBe(week - 1);
    expect(weekOf(monday + 6)).toBe(week);
    expect(weekOf(monday + 7)).toBe(week + 1);
  });

  it("can be set in the address", () => {
    expect(dayFromUrl("?date=2027-10-31")).toBe(dayFrom(2027, 10, 31));
    for (const bad of ["", "?date=", "?date=2027-02-31", "?date=soon"])
      expect(dayFromUrl(bad)).toBeNull();
  });
});

describe("the festivals", () => {
  const at = (y: number, m: number, d: number) => festivalOf(dayFrom(y, m, d));

  it("run from their first to their last day", () => {
    const edges = [
      ["winter", [2026, 12, 1], [2027, 1, 6]],
      ["spring", [2027, 3, 7], [2027, 4, 4]],
      ["summer", [2027, 7, 1], [2027, 8, 15]],
      ["lantern", [2027, 10, 10], [2027, 11, 5]],
    ] as const;
    for (const [id, from, to] of edges) {
      const [start, end] = [from, to].map(([y, m, d]) => dayFrom(y, m, d)) as [
        number,
        number,
      ];
      expect(festivalOf(start - 1)).toBeNull();
      expect(festivalOf(start)).toEqual({
        id,
        year: from[0],
        start,
        end,
        daysLeft: end - start + 1,
      });
      expect(festivalOf(end)).toMatchObject({ id, daysLeft: 1 });
      expect(festivalOf(end + 1)).toBeNull();
      expect(lastFestival(end + 1)).toMatchObject({ id, year: from[0] });
      expect(nextFestival(start - 1)).toMatchObject({ id, year: from[0] });
      expect(daysUntil(nextFestival(start - 3), start - 3)).toBe(3);
      expect(daysLeft(nextFestival(start - 1), end + 1)).toBe(0);
    }
  });

  it("keep winter in one piece across New Year", () => {
    expect(at(2026, 12, 31)?.year).toBe(2026);
    expect(at(2027, 1, 1)?.year).toBe(2026);
    expect(at(2027, 1, 1)?.id).toBe("winter");
    expect(at(2027, 1, 1)?.start).toBe(at(2026, 12, 31)?.start);
    expect(at(2027, 12, 1)?.year).toBe(2027);
  });

  it("follow each other, four a year, for a long time", () => {
    let run = nextFestival(dayFrom(2026, 1, 10));
    const seen: string[] = [];
    for (let i = 0; i < 80; i++) {
      seen.push(run.id);
      const next = nextFestival(run.start);
      expect(next.start).toBeGreaterThan(run.end);
      expect(lastFestival(next.start)).toEqual(run);
      run = next;
    }
    const order = ["spring", "summer", "lantern", "winter"];
    expect(seen).toEqual(seen.map((_, i) => order[i % 4]));
  });

  it("have things of their own, and a track that never ends", () => {
    for (const f of FESTIVALS) {
      expect(f.wearables).toHaveLength(3);
      expect(wearablesFrom(f.id).map((w) => w.id)).toEqual(f.wearables);
      expect(findWearable(f.wearables[0] as string)?.slot).toBe("hat");
      const items = FESTIVAL_ITEMS.filter((i) => i.festival === f.id);
      expect(items.map((i) => i.id)).toEqual([f.item]);
      expect(f.track.map((s) => s.tokens)).toEqual([
        3, 8, 15, 25, 35, 50, 65, 85,
      ]);
      expect([8, 9, 10].map((i) => trackStep(f.id, i).tokens)).toEqual([
        105, 125, 145,
      ]);
      expect(trackStep(f.id, 9).gift).toEqual({ kind: "box", box: "festival" });
      expect(
        [2, 3, 84, 85, 104, 105].map((n) => stepsReached(f.id, n)),
      ).toEqual([0, 1, 7, 8, 8, 9]);
    }
    expect(findFestival("summer").track[2]?.gift).toEqual({
      kind: "box",
      box: "legendary",
    });
  });
});

describe("greetings", () => {
  it("come on a few days only", () => {
    const said = (year: number) => {
      const days: Record<string, string[]> = {};
      const first = dayFrom(year, 1, 1);
      for (let day = first; day < dayFrom(year + 1, 1, 1); day++) {
        const words = greetingOf(day);
        const { month, date } = dateFrom(day);
        if (words) days[words] = [...(days[words] ?? []), `${date}.${month}.`];
      }
      return days;
    };
    expect(said(2027)).toEqual({
      "Happy New Year!": ["1.1."],
      "Happy Easter!": ["28.3.", "29.3."],
      "Happy Halloween!": ["31.10."],
      "Merry Christmas!": ["24.12.", "25.12.", "26.12."],
    });
    // Easter on the last day of March.
    expect(said(2024)["Happy Easter!"]).toEqual(["31.3.", "1.4."]);
  });
});
