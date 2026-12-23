/** What the screens say about a festival, and when they point at it. */
import { describe, expect, it } from "vitest";
import { countdown, festivalLine } from "../../src/app/festivalWords";
import { friendWords } from "../../src/app/friendWords";
import { festivalNew, homeHint, markFestivalSeen } from "../../src/app/hints";
import { depthOf, parentOf } from "../../src/app/history";
import { friendGoal } from "../../src/core/friends";
import type { Profile } from "../../src/core/profile";
import { createProfile } from "../../src/core/save";
import { dayFrom, festivalOf, nextFestival } from "../../src/core/season";

const WINTER = dayFrom(2026, 12, 23);
const SPRING = dayFrom(2027, 3, 20);
const MAY = dayFrom(2027, 5, 10);

const mia = (over: Partial<Profile> = {}): Profile => {
  const p = createProfile("Mia", "fox", "mia");
  return {
    ...p,
    racesRun: 3,
    album: { ...p.album, earned: ["first-race"] },
    ...over,
  };
};
const runOf = (day: number) => {
  const run = festivalOf(day);
  if (!run) throw new Error("no festival");
  return run;
};

describe("the hint towards a festival", () => {
  it("points at it until its page was opened, once per festival", () => {
    const p = mia();
    expect(homeHint(p, WINTER).go).toBe("festival");
    const seen = markFestivalSeen(p, runOf(WINTER));
    expect(homeHint(seen, WINTER).go).not.toBe("festival");
    expect(markFestivalSeen(seen, runOf(WINTER))).toBe(seen);
    expect(homeHint(seen, SPRING).go).toBe("festival");
    // The next one takes the place of the last in the list.
    const later = markFestivalSeen(seen, runOf(SPRING));
    expect(later.seenHints).toHaveLength(seen.seenHints.length);
  });

  it("waits for the first race and sticker, and for boxes", () => {
    expect(festivalNew(mia({ racesRun: 0 }), WINTER)).toBe(false);
    const bare = createProfile("Mia", "fox", "mia");
    expect(festivalNew({ ...bare, racesRun: 3 }, WINTER)).toBe(false);
    expect(homeHint(mia({ boxes: 1 }), WINTER).go).toBe("box");
  });

  it("is quiet when no festival runs", () => {
    expect(festivalNew(mia(), MAY)).toBe(false);
    expect(homeHint(mia(), MAY)).toEqual(homeHint(mia()));
  });
});

describe("the words", () => {
  it("counts days when it is near and weeks when it is far", () => {
    const summer = nextFestival(MAY);
    expect(summer.id).toBe("summer");
    expect(countdown(summer, MAY)).toBe("In 7 weeks");
    expect(countdown(summer, summer.start - 30)).toBe("In 30 days");
    expect(countdown(summer, summer.start - 1)).toBe("Tomorrow!");
    expect(festivalLine(MAY)).toBe("Summer Festival in July");
  });

  it("says when a festival friend comes, or that it is here now", () => {
    const words = (id: string, day: number) =>
      friendWords(friendGoal(mia(), id, day));
    expect(words("reindeer", MAY).long).toBe("Comes in December");
    expect(words("easter-bunny", MAY).long).toBe("Comes at Easter");
    expect(words("spider", MAY).long).toBe("Comes in October");
    const now = words("reindeer", WINTER);
    expect(now.short).toBe("Here now!");
    expect(now.long).toBe("Win 15 snowflakes in the Winter Festival");
    expect(now.go.screen).toEqual({ id: "festival" });
  });
});

describe("back from the festival page", () => {
  it("goes to where it was opened", () => {
    expect(parentOf({ id: "festival" }, mia())).toEqual({ id: "home" });
    expect(parentOf({ id: "festival", from: "event" }, mia())).toEqual({
      id: "event",
    });
    expect(
      depthOf({
        screen: { id: "festival" },
        profile: mia(),
      } as Parameters<typeof depthOf>[0]),
    ).toBe(1);
  });
});
