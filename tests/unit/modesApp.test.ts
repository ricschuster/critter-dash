/** The race modes in the app: ways back, payouts and the next step. */
import { describe, expect, it } from "vitest";
import { changeFamily, newFamily, togglePlayer } from "../../src/app/family";
import { gadgetCards } from "../../src/app/gadgetChoice";
import { depthOf, parentOf } from "../../src/app/history";
import { isNewMode, markModeSeen } from "../../src/app/modeHints";
import { headline, nextUp, trainTip } from "../../src/app/nextUp";
import { createRaceRun, type Settlement } from "../../src/app/raceRun";
import type { Screen } from "../../src/app/screen";
import { GameStore } from "../../src/app/store";
import { today } from "../../src/app/today";
import { goalCoins } from "../../src/core/album";
import { CUPS, PLAYER_LANE } from "../../src/core/cups";
import {
  emptyModes,
  type ModeOutcome,
  planRace,
  type RaceRef,
  raceTeam,
  settle,
  settleFamily,
  swapTeam,
} from "../../src/core/modes";
import { nextSkill } from "../../src/core/nextRace";
import {
  bestOwnedGadget,
  newCritter,
  type Profile,
} from "../../src/core/profile";
import { createProfile, SAVE_KEY } from "../../src/core/save";
import { latestDash, racerFor } from "../../src/core/simulation";

/** The second cup is open, and all modes with it. */
function mia(): Profile {
  const p = createProfile("Mia", "fox", "mia");
  return {
    ...p,
    cup: 1,
    steps: [5, 1, 0, 0, 0, 0],
    critters: [...p.critters.map((c) => c.speciesId), "otter"].map((s) =>
      newCritter(s, 20),
    ),
  };
}
const ben = () => createProfile("Ben", "beaver", "ben");

function storeWith(...profiles: Profile[]) {
  const data = new Map([[SAVE_KEY, JSON.stringify({ version: 1, profiles })]]);
  let writes = 0;
  const store = new GameStore({
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => {
      writes++;
      data.set(k, v);
    },
  });
  store.selectPlayer(profiles[0]?.id ?? "");
  const saved = () => JSON.parse(data.get(SAVE_KEY) ?? "").profiles;
  return { store, saved, writes: () => writes };
}

const family = (): RaceRef => newFamily([mia(), ben()], mia(), 5);
const REFS: RaceRef[] = [
  { mode: "cup", cup: 1, race: 1 },
  { mode: "wild", seed: 11 },
  { mode: "trail", terrain: "swim", step: 1 },
  { mode: "relay", step: 0 },
  family(),
];

const trailOf = (screen: Screen, p: Profile | undefined): string[] => {
  const ids: string[] = [];
  for (let at = parentOf(screen, p); at; at = parentOf(at, p)) ids.push(at.id);
  return ids;
};

describe("the way back", () => {
  it("goes from a race to its mode, the hub and home", () => {
    const ways = REFS.map((ref) =>
      trailOf({ id: "race", ref, gadgetId: "", seed: 1 }, mia()),
    );
    expect(ways).toEqual([
      ["cups", "races", "home"],
      ["setup", "races", "home"],
      ["trails", "races", "home"],
      ["relays", "races", "home"],
      ["setup", "races", "home"],
    ]);
    const setups = REFS.map((ref) => trailOf({ id: "setup", ref }, mia())[0]);
    expect(setups).toEqual(["cups", "races", "trails", "relays", "races"]);
  });

  it("keeps the trail and the cup it came from", () => {
    const at = (ref: RaceRef) => parentOf({ id: "setup", ref }, mia());
    expect(at({ mode: "trail", terrain: "fly", step: 0 })).toEqual({
      id: "trails",
      terrain: "fly",
    });
    expect(at({ mode: "cup", cup: 0, race: 2 })).toEqual({
      id: "cups",
      cup: 0,
    });
  });

  it("skips the hub before the first cleared race", () => {
    expect(trailOf({ id: "cups" }, ben())).toEqual(["home"]);
    expect(trailOf({ id: "cups" }, mia())).toEqual(["races", "home"]);
  });
});

/** Without the album and what its stickers paid, friendship and records. */
const raced = ({ album, records: _, ...p }: Profile) => ({
  ...p,
  critters: p.critters.map((c) => ({ ...c, friendship: 0 })),
  coins: p.coins - goalCoins(album.earned),
});

describe("a race of any mode", () => {
  it.each(REFS)("pays $mode once and saves at once", (ref) => {
    const { store, saved, writes } = storeWith(mia(), ben());
    const before = store.profile as Profile;
    const others = store.profiles;
    const start = writes();
    const run = createRaceRun(store, {
      id: "race",
      ref,
      gadgetId: "acorn-skates",
      seed: 3,
    });
    expect(writes()).toBe(start);
    const first = run.settle();
    expect(run.settle()).toBe(first);
    expect(writes()).toBe(start + 1);
    expect(first.outcome.coins).toBeGreaterThan(0);
    const stickers = store.profile?.album.earned.slice(
      before.album.earned.length,
    );
    expect(store.profile?.coins).toBe(
      before.coins + first.outcome.coins + goalCoins(stickers ?? []),
    );
    expect(store.profile?.racesRun).toBe(before.racesRun + 1);
    expect(saved()).toEqual(store.profiles);
    if (ref.mode !== "family") {
      expect(raced(store.profile as Profile)).toEqual(
        raced(settle(before, ref, first.place, today()).profile),
      );
      return;
    }
    const places = Object.fromEntries(
      (run.family ?? []).map((r) => [
        r.profileId,
        racerFor(run.result, r.lane).place,
      ]),
    );
    expect(store.profiles.map(raced)).toEqual(
      settleFamily([...others], ref, places, today()).profiles.map(raced),
    );
    expect(first.family?.racers[0]?.lane).toBe(PLAYER_LANE);
  });

  it("leaves a wild streak alone when left early", () => {
    const p = { ...mia(), modes: { ...emptyModes(), streak: 4 } };
    const { store } = storeWith(p);
    const ref: RaceRef = { mode: "wild", seed: 2 };
    createRaceRun(store, { id: "race", ref, gadgetId: "", seed: 1 });
    expect(store.profile?.modes.streak).toBe(4);
  });
});

describe("cheering in a race", () => {
  const open = (ref: RaceRef) => {
    const { store } = storeWith(mia(), ben());
    const run = createRaceRun(store, {
      id: "race",
      ref,
      gadgetId: "acorn-skates",
      seed: 3,
    });
    return { store, run };
  };

  it.each(REFS.filter((r) => r.mode !== "family"))(
    "counts in the result that $mode pays",
    (ref) => {
      const { run } = open(ref);
      const plain = run.finishTime;
      expect(run.cheer(4)).toBe(true);
      expect(run.cheer(8)).toBe(false);
      expect(run.cheer(9)).toBe(true);
      expect(run.dashes()).toEqual([4, 9]);
      expect(run.finishTime).toBeLessThan(plain);
      const { result, place } = run.settle();
      expect(result).toBe(run.result);
      expect(result.input.entries[PLAYER_LANE]?.cheers).toEqual([4, 9]);
      expect(place).toBe(racerFor(result, PLAYER_LANE).place);
      // Paid is paid.
      expect(run.cheer(15)).toBe(false);
      run.restart();
      expect(run.result).toBe(result);
    },
  );

  it("is over at the line, and starts anew with the race", () => {
    const { run } = open({ mode: "cup", cup: 1, race: 1 });
    const plain = run.result;
    expect(run.cheer(run.finishTime)).toBe(false);
    run.cheer(3);
    run.restart();
    expect(run.dashes()).toEqual([]);
    expect(run.result.racers).toEqual(plain.racers);
    expect(run.cheer(1)).toBe(true);
  });

  it("works for each of the family by itself", () => {
    const { store, run } = open(family());
    const [one, two] = (run.family ?? []).map((r) => r.lane) as [
      number,
      number,
    ];
    const plain = run.result;
    const time = (lane: number) => racerFor(run.result, lane).finishTime;
    const was = [time(one), time(two)] as const;
    expect(run.cheer(4, 0, one)).toBe(true);
    // At the same moment, and neither waits for the other.
    expect(run.cheer(4, 0, two)).toBe(true);
    expect(run.cheer(6, 0, one)).toBe(false);
    expect(run.cheer(9.5, 0, two)).toBe(true);
    expect([run.dashes(one), run.dashes(two)]).toEqual([[4], [4, 9.5]]);
    expect(time(one)).toBeLessThan(was[0]);
    expect(time(two)).toBeLessThan(was[1]);
    // Nobody cheers for a rival.
    const rival = plain.racers.find((r) => r.lane !== one && r.lane !== two);
    expect(run.cheer(4, 0, rival?.lane)).toBe(false);
    for (const r of plain.racers)
      if (r.lane !== one && r.lane !== two)
        expect(time(r.lane)).toBe(r.finishTime);

    // The best is home: the other may still dash until it is there too.
    const [first, last] = time(one) < time(two) ? [one, two] : [two, one];
    expect(run.finishTime).toBe(time(first));
    expect(run.lastHome).toBe(time(last));
    expect(run.cheer(run.finishTime, 0, first)).toBe(false);
    const { family: paid, result } = run.settle();
    expect(result).toBe(run.result);
    const best = paid?.racers.find((r) => r.profileId === paid.winner);
    expect(best?.lane).toBe(first);
    expect(store.profiles.every((p) => p.racesRun > 0)).toBe(true);
    expect(run.cheer(12, 0, last)).toBe(false);
  });

  it("takes the sparks of a Final Dash along", () => {
    const { run } = open({ mode: "cup", cup: 1, race: 1 });
    const late = run.finishTime - 3;
    run.cheer(1);
    run.cheer(6);
    expect(run.cheer(late, 2)).toBe(true);
    const dash = latestDash(run.result, PLAYER_LANE);
    expect(dash).toMatchObject({ use: 3, sparks: 2, time: late });
  });
});

describe("a wild race left after Go", () => {
  const leave = (ref: RaceRef, finished = false) => {
    const p = {
      ...mia(),
      modes: { ...emptyModes(), streak: 4, bestStreak: 5 },
    };
    const { store } = storeWith(p, ben());
    const run = createRaceRun(store, {
      id: "race",
      ref,
      gadgetId: "",
      seed: 1,
    });
    if (finished) run.settle();
    const before = store.profile as Profile;
    run.forfeit();
    return { before, after: store.profile as Profile };
  };

  it("ends the streak and nothing else", () => {
    const { before, after } = leave({ mode: "wild", seed: 2 });
    expect(after).toEqual({
      ...before,
      modes: { ...before.modes, streak: 0 },
    });
  });

  it("costs nothing in another mode, or once the race is paid", () => {
    for (const ref of REFS.filter((r) => r.mode !== "wild")) {
      const { before, after } = leave(ref);
      expect(after).toBe(before);
    }
    const { before, after } = leave({ mode: "wild", seed: 2 }, true);
    expect(after).toBe(before);
  });
});

describe("a dialog on a start screen", () => {
  it("takes one step of the history while it is open", () => {
    const { store } = storeWith(mia());
    let told = 0;
    let closed = 0;
    store.subscribeHolds(() => told++);
    expect([store.screen.id, depthOf(store)]).toEqual(["home", 0]);
    const release = store.holdBack(() => closed++);
    expect([depthOf(store), told]).toEqual([1, 1]);
    store.back();
    expect([store.screen.id, closed]).toEqual(["home", 1]);
    release();
    expect([depthOf(store), told]).toEqual([0, 2]);
    expect(store.closeTop()).toBe(false);
    // Deeper screens have their own step already.
    store.go({ id: "shop" });
    store.holdBack(() => {});
    expect(depthOf(store)).toBe(1);
  });
});

describe("several profiles", () => {
  it("change in one write, and not at all for the same list", () => {
    const { store, saved, writes } = storeWith(mia(), ben());
    const start = writes();
    store.updateAll((all) => all);
    expect(writes()).toBe(start);
    store.updateAll((all) => all.map((p) => ({ ...p, coins: 9 })));
    expect(writes()).toBe(start + 1);
    expect(saved().map((p: Profile) => p.coins)).toEqual([9, 9]);
  });
});

describe("the family line-up", () => {
  const all = [mia(), ben(), createProfile("Ada", "beaver", "ada")];
  const opener = all[0] as Profile;
  const ids = (ref: { players: { profileId: string }[] }) =>
    ref.players.map((x) => x.profileId);

  it("starts with everyone, each with their best match", () => {
    const ref = newFamily(all, opener, 7);
    expect(ids(ref)).toEqual(["mia", "ben", "ada"]);
    const plan = planRace(opener, ref, all);
    ref.players.forEach((x, i) => {
      const best = gadgetCards(all[i] as Profile, plan)[0];
      expect(x.gadgetId).toBe(best?.gadget.id);
    });
  });

  it("lets anyone out and in again but the opener", () => {
    const ref = newFamily(all, opener, 7);
    expect(togglePlayer(ref, "mia", all, opener)).toBe(ref);
    const two = togglePlayer(ref, "ben", all, opener);
    expect(ids(two)).toEqual(["mia", "ada"]);
    expect(togglePlayer(two, "ben", all, opener)).toEqual(ref);
  });

  it("keeps a picked gadget until the track changes", () => {
    const ref = newFamily(all, opener, 7);
    const picked = {
      ...ref,
      players: ref.players.map((x) => ({ ...x, gadgetId: "leaf-kite" })),
    };
    expect(changeFamily(picked, { seed: 7 }, all, opener)).toEqual(picked);
    const next = changeFamily(picked, { seed: 8 }, all, opener);
    expect(next).toEqual(newFamily(all, opener, 8));
  });
});

describe("after a race", () => {
  const done = (
    ref: RaceRef,
    place: number,
    p: Profile,
    change: Partial<ModeOutcome> = {},
  ): Settlement => ({
    ref,
    place,
    before: p,
    result: {} as Settlement["result"],
    outcome: { ...settle(p, ref, place), ...change },
    family: null,
  });
  const next = (s: Settlement) => nextUp(s, 99, [mia(), ben()]);

  it("leads on from a cup race without the hub", () => {
    const on = next(done({ mode: "cup", cup: 1, race: 1 }, 2, mia()));
    expect([on.label, on.screen]).toEqual([
      "Next race",
      { id: "setup", ref: { mode: "cup", cup: 1, race: 2 } },
    ]);
    const again = next(done({ mode: "cup", cup: 1, race: 1 }, 5, mia()));
    expect(again.label).toBe("Retry");
  });

  it("says a family's best won only when no computer was ahead", () => {
    const title = (place: number) =>
      headline({
        ...done({ mode: "wild", seed: 1 }, place, mia()),
        ref: newFamily([mia(), ben()], mia(), 1),
        result: {
          racers: [{ lane: 2, place }],
        } as unknown as Settlement["result"],
        family: {
          winner: "ben",
          coins: {},
          festival: {},
          racers: [{ profileId: "ben", lane: 2, name: "Ben", colour: "" }],
        },
      });
    expect(title(1)).toBe("Ben wins!");
    expect(title(2)).toBe("Best of us: Ben!");
  });

  it("rolls a new wild track and says when a streak is over", () => {
    const p = { ...mia(), modes: { ...emptyModes(), streak: 4 } };
    const s = done({ mode: "wild", seed: 1 }, 6, p);
    expect(headline(s)).toBe("Streak over: 4!");
    expect(next(s).screen).toEqual({
      id: "setup",
      ref: { mode: "wild", seed: 99 },
    });
  });

  it("goes on after gold, to the list after the last open race", () => {
    const at = (step: number, place: number) =>
      next(done({ mode: "trail", terrain: "run", step }, place, mia()));
    expect(at(0, 2).label).toBe("Retry");
    expect(at(0, 1).screen).toEqual({
      id: "setup",
      ref: { mode: "trail", terrain: "run", step: 1 },
    });
    expect(at(1, 1).screen).toEqual({ id: "trails", terrain: "run" });
    const relay = next(done({ mode: "relay", step: 0 }, 1, mia()));
    expect(relay.screen.id).toBe("relays");
  });

  it("names the friend with the weak leg after a relay", () => {
    const p = swapTeam(mia(), "climb", "otter");
    const ref: RaceRef = { mode: "relay", step: 0 };
    const tip = trainTip(p, ref, "climb");
    expect([tip?.terrain, tip?.friend?.speciesId]).toEqual(["climb", "otter"]);
    // A full leg is no use; the weakest one is named.
    const top = CUPS[1]?.ceiling ?? 0;
    const full = {
      ...p,
      critters: p.critters.map((c) =>
        c.speciesId === "otter"
          ? { ...c, stats: { ...c.stats, climb: top } }
          : { ...c, stats: { ...c.stats, fly: 3 } },
      ),
    };
    expect(trainTip(full, ref, "climb")?.terrain).toBe("fly");
    expect(trainTip(p, family(), "run")).toBeNull();
    // A wild race is over; the next cup race leads.
    expect(trainTip(p, { mode: "wild", seed: 1 }, "run")).toEqual({
      terrain: nextSkill(p),
      friend: null,
    });
    const trail: RaceRef = { mode: "trail", terrain: "fly", step: 0 };
    expect(trainTip(p, trail)?.terrain).toBe("fly");
    expect(trainTip(p, trail, "climb")?.terrain).toBe("climb");
  });
});

describe("the hub", () => {
  it("marks an open mode as new until it is opened", () => {
    const p = mia();
    expect(isNewMode(p, "wild", 1)).toBe(true);
    expect(isNewMode(p, "family", 1)).toBe(false);
    expect(isNewMode(ben(), "wild", 1)).toBe(false);
    expect(isNewMode(markModeSeen(p, "wild"), "wild", 1)).toBe(false);
    expect(isNewMode(p, "cup", 1)).toBe(false);
  });
});

describe("relay gadgets", () => {
  it("are scored with the team that races", () => {
    const p = mia();
    const plan = planRace(p, { mode: "relay", step: 0 });
    const team = raceTeam(p, plan.ceiling);
    const best = bestOwnedGadget(p, plan.track, plan.rule, team);
    expect(gadgetCards(p, plan, team)[0]?.gadget.id).toBe(best?.id);
  });
});
