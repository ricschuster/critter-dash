import { afterEach, describe, expect, it, vi } from "vitest";
import { followAppBack } from "../../src/app/history";
import { GameStore } from "../../src/app/store";
import { createProfile, SAVE_KEY } from "../../src/core/save";

function storeWithOnePlayer(): GameStore {
  const save = { version: 1, profiles: [createProfile("Mia", "fox")] };
  const data = new Map([[SAVE_KEY, JSON.stringify(save)]]);
  return new GameStore({
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  });
}

describe("back in the Android app", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("goes one screen back a call, then leaves it to the app", () => {
    vi.stubGlobal("window", {});
    const store = storeWithOnePlayer();
    const stop = followAppBack(store);
    const back = () => window.critterDashBack?.();
    store.go({ id: "cups" });
    store.go({ id: "setup", ref: { mode: "cup", cup: 0, race: 0 } });
    // Twice at once, faster than any history could follow.
    expect([back(), back(), back()]).toEqual([true, true, false]);
    expect(store.screen.id).toBe("home");
    stop();
    expect(window.critterDashBack).toBeUndefined();
  });

  it("closes what is open on the first screen before leaving", () => {
    vi.stubGlobal("window", {});
    const store = storeWithOnePlayer();
    followAppBack(store);
    let closed = 0;
    const release = store.holdBack(() => closed++);
    expect(window.critterDashBack?.()).toBe(true);
    release();
    expect(window.critterDashBack?.()).toBe(false);
    expect(closed).toBe(1);
  });
});
