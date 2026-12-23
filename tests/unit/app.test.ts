import { afterEach, describe, expect, it, vi } from "vitest";
import { markReachSeen, newInReach, shopReady } from "../../src/app/collect";
import { firstChoice, gadgetCards } from "../../src/app/gadgetChoice";
import { homeHint, markGadgetsSeen, UPGRADE_HINT } from "../../src/app/hints";
import { raceSpeed, trainingBot, wantsTestPage } from "../../src/app/options";
import { createRaceRun } from "../../src/app/raceRun";
import { GameStore } from "../../src/app/store";
import { goalCoins } from "../../src/core/album";
import type { CupRace } from "../../src/core/cups";
import { CUPS, PLAYER_LANE } from "../../src/core/cups";
import {
  applyTraining,
  markHintSeen,
  type Profile,
} from "../../src/core/progress";
import {
  MAX_PROFILES,
  SAVE_KEY,
  SAVE_VERSION,
  type SaveData,
} from "../../src/core/save";
import { trackStrip } from "../../src/view/trackStrip";

function memory() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

function playing() {
  const storage = memory();
  const store = new GameStore(storage);
  store.addPlayer("Mia", "fox");
  return { storage, store };
}

describe("trouble with the save", () => {
  const seen = (text: string) => {
    const storage = memory();
    storage.setItem(SAVE_KEY, text);
    return new GameStore(storage).trouble;
  };

  it("is said when a save could not be read, with the text of it", () => {
    expect(seen("{broken")).toEqual({
      kind: "unread",
      text: "{broken",
      newer: false,
    });
    expect(seen('{"version":2}')).toMatchObject({ newer: true });
    expect(new GameStore(memory()).trouble).toBeNull();
    expect(new GameStore(playing().storage).trouble).toBeNull();
  });

  it("is said once a session when nothing can be written", () => {
    const { storage, store } = playing();
    const { setItem } = storage;
    storage.setItem = () => {
      throw new Error("full");
    };
    store.update((p) => ({ ...p, coins: 7 }));
    expect(store.trouble).toEqual({ kind: "unsaved" });
    expect(store.profile?.coins).toBe(7);
    store.dismissTrouble();
    store.update((p) => ({ ...p, coins: 8 }));
    expect(store.trouble).toBeNull();
    storage.setItem = setItem;
    store.update((p) => ({ ...p, coins: 9 }));
    expect(new GameStore(storage).profile?.coins).toBe(9);
  });

  it("goes when the save works again", () => {
    const { storage, store } = playing();
    const { setItem } = storage;
    storage.setItem = () => {
      throw new Error("full");
    };
    store.update((p) => ({ ...p, coins: 7 }));
    storage.setItem = setItem;
    store.update((p) => ({ ...p, coins: 8 }));
    expect(store.trouble).toBeNull();
  });
});

describe("game store", () => {
  it("opens on the players with none or several, else at home", () => {
    const { storage, store } = playing();
    expect(new GameStore(memory()).screen.id).toBe("players");
    expect(new GameStore(storage).screen.id).toBe("home");
    store.addPlayer("Ben", "beaver");
    expect(new GameStore(storage).screen.id).toBe("players");
  });

  it("holds no more players than the save", () => {
    const { store } = playing();
    while (store.profiles.length < MAX_PROFILES) store.addPlayer("P", "fox");
    expect(store.addPlayer("One more", "fox")).toBe(false);
    expect(store.profiles).toHaveLength(MAX_PROFILES);
  });

  it("saves every change to the player in the game only", () => {
    const { storage, store } = playing();
    store.addPlayer("Ben", "beaver");
    store.update((p) => ({ ...p, coins: 42 }));
    const again = new GameStore(storage);
    expect(again.profiles.map((p) => p.coins)).toEqual([0, 42]);
  });
});

describe("asking the browser to keep the save", () => {
  afterEach(() => void vi.unstubAllGlobals());
  /** How often it was asked, once everything has settled. */
  const asked = async (kept: boolean, act: () => void) => {
    const persist = vi.fn(async () => true);
    vi.stubGlobal("navigator", {
      storage: { persist, persisted: async () => kept },
    });
    act();
    await new Promise((done) => setTimeout(done));
    return persist.mock.calls.length;
  };

  it("happens at start with players, unless it is kept already", async () => {
    const { storage } = playing();
    expect(await asked(false, () => new GameStore(storage))).toBe(1);
    expect(await asked(true, () => new GameStore(storage))).toBe(0);
    expect(await asked(false, () => new GameStore(memory()))).toBe(0);
  });

  it("happens for the first player and for a loaded copy", async () => {
    const store = new GameStore(memory());
    expect(await asked(false, () => store.addPlayer("Mia", "fox"))).toBe(1);
    expect(await asked(false, () => store.addPlayer("Ben", "fox"))).toBe(0);
    const copy: SaveData = {
      version: SAVE_VERSION,
      profiles: [...store.profiles],
    };
    expect(await asked(false, () => store.replaceSave(copy))).toBe(1);
  });
});

describe("a race run", () => {
  const start = (store: GameStore) =>
    createRaceRun(store, {
      id: "race",
      ref: { mode: "cup", cup: 0, race: 0 },
      gadgetId: "acorn-skates",
      seed: 7,
    });

  it("pays once, and saves at once", () => {
    const { storage, store } = playing();
    const run = start(store);
    expect(store.profile?.racesRun).toBe(0);
    const first = run.settle();
    expect(run.settle()).toBe(first);
    expect(store.profile?.racesRun).toBe(1);
    // The sticker for a first race pays too.
    const won = store.profile?.album.earned ?? [];
    expect(won).toContain("race-1");
    expect(store.profile?.coins).toBe(first.outcome.coins + goalCoins(won));
    expect(new GameStore(storage).profile?.racesRun).toBe(1);
  });

  it("changes nothing when it is left early", () => {
    const { storage, store } = playing();
    const before = storage.getItem(SAVE_KEY);
    start(store);
    expect(storage.getItem(SAVE_KEY)).toBe(before);
  });

  it("carries the picked gadget at its level", () => {
    const { store } = playing();
    store.update((p) => ({
      ...p,
      gadgets: { ...p.gadgets, "acorn-skates": 3 },
    }));
    expect(
      start(store).result.input.entries[PLAYER_LANE]?.gadget?.boost,
    ).toBeCloseTo(0.24);
  });
});

describe("first steps and gadget cards", () => {
  const newcomer = (): Profile => {
    const p = playing().store.profile;
    if (!p) throw new Error("no player");
    return p;
  };

  /** Every skill of the active critter at one value. */
  const skilled = (p: Profile, v: number): Profile => ({
    ...p,
    critters: p.critters.map((c) => ({
      ...c,
      stats: { run: v, swim: v, climb: v, fly: v },
    })),
  });

  it("points at training, then racing, on the first day", () => {
    const p = newcomer();
    expect(homeHint(p)).toEqual({ go: "train" });
    const trained = applyTraining(p, "swim", 1).profile;
    expect(homeHint(trained)).toEqual({ go: "race" });
  });

  it("points at boxes whenever there are any, and once at a level up", () => {
    const p = skilled(newcomer(), 20);
    const rich = { ...p, racesRun: 1, boxes: 1, coins: 40 };
    expect(homeHint(rich)).toEqual({ go: "box" });
    const opened = { ...rich, boxes: 0 };
    expect(homeHint(opened)).toEqual({ go: "gadgets" });
    expect(homeHint({ ...opened, coins: 39 })).toEqual({ go: "race" });
    const looked = markGadgetsSeen(markHintSeen(opened, UPGRADE_HINT));
    expect(homeHint(looked)).toEqual({ go: "race" });
  });

  it("puts the shop badge up once for each thing in reach", () => {
    const p = { ...newcomer(), coins: 100 };
    expect(newInReach(p)).toEqual(["sunflower", "stepping-stones"]);
    expect(shopReady(p)).toBe(true);
    const looked = markReachSeen(p);
    expect(shopReady(looked)).toBe(false);
    expect(markReachSeen(looked)).toBe(looked);
    const richer = { ...looked, coins: 150 };
    expect(newInReach(richer)).toEqual(["duck-pond", "apple-tree", "seesaw"]);
    expect(
      newInReach({ ...richer, habitatOwned: ["duck-pond", "seesaw"] }),
    ).toEqual(["apple-tree"]);
  });

  it("puts matches first and keeps last time's gadget when it suits", () => {
    const p = playing().store.profile;
    if (!p) throw new Error("no player");
    // Duckpond Dash has only running and swimming.
    const cards = gadgetCards(p, CUPS[0]?.races[1] as CupRace);
    expect(cards[0]?.good).toBe(true);
    expect(cards.find((c) => c.gadget.id === "leaf-kite")?.good).toBe(false);
    const other = cards.filter((c) => c.good).at(-1)?.gadget.id ?? "";
    expect(firstChoice({ ...p, lastGadget: other }, cards)).toBe(other);
    expect(firstChoice({ ...p, lastGadget: "leaf-kite" }, cards)).toBe(
      cards[0]?.gadget.id,
    );
  });
});

describe("players", () => {
  it("renames and deletes, and forgets a deleted player", () => {
    const { store, storage } = playing();
    const id = store.profile?.id ?? "";
    store.renamePlayer(id, "  Mila ");
    expect(new GameStore(storage).profile?.name).toBe("Mila");
    store.removePlayer(id);
    expect(store.profile).toBeUndefined();
    expect(new GameStore(storage).profiles).toHaveLength(0);
  });
});

describe("URL options", () => {
  it("lets a bot train inside the normal game", () => {
    const params = new URLSearchParams("bot=loose&speed=8");
    expect(wantsTestPage(params)).toBe(false);
    expect(trainingBot(params)).toBe("loose");
    expect(trainingBot(new URLSearchParams("bot=nobody"))).toBeNull();
    expect(trainingBot(new URLSearchParams())).toBeNull();
  });

  it("keeps review links on the test page", () => {
    const wants = (q: string) => wantsTestPage(new URLSearchParams(q));
    for (const q of ["test", "auto&seed=7", "at=3", "results", "cam=side"])
      expect(wants(q)).toBe(true);
    for (const q of ["", "speed=20", "fps"]) expect(wants(q)).toBe(false);
  });
  it("reads the race speed", () => {
    const speed = (q: string) => raceSpeed(new URLSearchParams(q));
    expect([speed(""), speed("speed=8"), speed("speed=x")]).toEqual([1, 8, 1]);
  });
});

describe("track strip", () => {
  it("fits every cup track in its box, left to right without gaps", () => {
    const pad = { x: 14, top: 40, bottom: 24 };
    for (const { track } of CUPS.flatMap((c) => c.races)) {
      const { parts } = trackStrip(track, 360, 132, pad);
      expect(parts[0]?.x0).toBe(pad.x);
      expect(parts.at(-1)?.x1).toBeCloseTo(360 - pad.x);
      parts.forEach((p, i) => {
        if (i > 0) expect(p.x0).toBe(parts[i - 1]?.x1);
        for (const y of [p.y0, p.y1]) {
          expect(y).toBeGreaterThanOrEqual(pad.top - 0.01);
          expect(y).toBeLessThanOrEqual(132 - pad.bottom + 0.01);
        }
        if (p.kind === "climb") expect(p.y1).toBeLessThan(p.y0);
        if (p.kind === "glide") expect(p.y1).toBeGreaterThan(p.y0);
      });
    }
  });
});
