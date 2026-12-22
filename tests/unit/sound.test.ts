import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fakeBrowser, settle } from "./fakeAudio";

vi.mock("../../src/audio/music.json", () => ({
  default: {
    home: { bpm: 96, loopStart: 0.25, loopEnd: 40.25, stretch: false },
    paddock: { bpm: 108, loopStart: 0.25, loopEnd: 40.25, stretch: false },
    results: { bpm: 90, loopStart: 0.25, loopEnd: 40.25, stretch: false },
    "race-meadow": { bpm: 138, loopStart: 0.25, loopEnd: 40.25, stretch: true },
    "st-intro": { duration: 2.5 },
    "st-win": { duration: 4 },
    "st-friend": { duration: 4 },
    "st-cup": { duration: 5 },
  },
}));
vi.mock("../../src/audio/sfx.json", () => ({
  default: {
    tap: [
      { start: 0, duration: 0.1, gain: 1 },
      { start: 1, duration: 0.1, gain: 1 },
      { start: 2, duration: 0.1, gain: 1 },
    ],
    buy: [{ start: 3, duration: 0.5, gain: 1 }],
    go: [{ start: 4, duration: 0.5, gain: 0.5 }],
    "step-soft": [{ start: 5, duration: 9, gain: 1 }],
    cheer: [{ start: 6, duration: 9, gain: 1 }],
    "critter-fox": [{ start: 7, duration: 1, gain: 1 }],
    "critter-hare": [{ start: 8, duration: 1, gain: 1 }],
  },
}));

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

async function load(saved?: Record<string, string>, missing?: string[]) {
  const browser = fakeBrowser(saved, missing);
  const mixer = await import("../../src/audio/mixer");
  const music = await import("../../src/audio/music");
  const effects = await import("../../src/audio/effects");
  return { browser, mixer, music, effects };
}

describe("settings", () => {
  test("both switches are on at first", async () => {
    const { mixer } = await load();
    expect(mixer.soundSettings()).toEqual({ music: true, sounds: true });
  });

  test("the old mute becomes both off, once", async () => {
    const { mixer, browser } = await load({ "critterDash.muted": "1" });
    expect(mixer.soundSettings()).toEqual({ music: false, sounds: false });
    expect(browser.store.get("critterDash.music")).toBe("0");
    expect(browser.store.get("critterDash.sounds")).toBe("0");
    mixer.toggleSilence();
    expect(mixer.soundSettings()).toEqual({ music: true, sounds: true });
  });

  test("the button brings back what was on", async () => {
    const { mixer } = await load({ "critterDash.music": "0" });
    mixer.toggleSilence();
    expect(mixer.isSilent()).toBe(true);
    mixer.toggleSilence();
    expect(mixer.soundSettings()).toEqual({ music: false, sounds: true });
  });
});

test("sound stops in the background and comes back", async () => {
  const { browser, mixer } = await load();
  mixer.unlock();
  const [ctx] = browser.contexts;
  browser.page.hidden = true;
  browser.visibility();
  expect(ctx?.suspend).toHaveBeenCalledTimes(1);
  browser.page.hidden = false;
  browser.visibility();
  expect(ctx?.resume).toHaveBeenCalledTimes(1);
});

test("an interrupted context is woken at the next tap", async () => {
  const { browser, mixer } = await load();
  mixer.unlock();
  const [ctx] = browser.contexts;
  if (ctx) ctx.state = "interrupted";
  mixer.unlock();
  expect(ctx?.resume).toHaveBeenCalled();
});

describe("music", () => {
  test("is remembered and fetched before the first tap, then loops", async () => {
    const { browser, mixer, music } = await load();
    music.playMusic("home");
    await settle();
    expect(browser.fetched).toEqual(["/audio/music/home.ogg"]);
    expect(browser.sources).toHaveLength(0);
    mixer.unlock();
    await settle();
    expect(browser.fetched.filter((f) => f.includes("music"))).toHaveLength(1);
    const [s] = browser.sources;
    expect(s).toMatchObject({ loop: true, loopStart: 0.25, loopEnd: 40.25 });
    expect(s?.started?.offset).toBe(0.25);
  });

  test("the same piece asked twice goes on", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    music.playMusic("home");
    await settle();
    music.playMusic("home");
    await settle();
    expect(browser.sources).toHaveLength(1);
  });

  test("a piece dropped before it has loaded never starts", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    music.playMusic("home");
    await settle();
    music.playMusic("paddock");
    music.playMusic("home");
    await settle();
    expect(browser.on()).toEqual(["music/home.ogg"]);
    music.playMusic("paddock");
    music.playMusic("results");
    await settle();
    expect(browser.on()).toEqual(["music/results.ogg"]);
    expect(browser.sources).toHaveLength(2);
  });

  test("a piece loaded ahead starts at once, in the same step", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    music.preloadMusic("race-meadow");
    await settle();
    music.playMusic("race-meadow");
    expect(browser.sources).toHaveLength(2);
  });

  test("the stretch starts with the piece, silent, and fades in", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    music.playMusic("race-meadow");
    await settle();
    const [main, extra] = browser.sources;
    expect(extra?.started).toEqual(main?.started);
    const { gain } = (extra as unknown as { to: { gain: { value: number } } })
      .to;
    expect(gain.value).toBe(0);
    music.setStretch(true);
    expect(gain.value).toBeGreaterThan(1);
  });

  test("Music off stops and Music on starts the wanted piece", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    music.playMusic("home");
    await settle();
    mixer.setSoundSettings({ music: false });
    expect(browser.on()).toEqual([]);
    music.playMusic("paddock");
    await settle();
    expect(browser.on()).toEqual([]);
    mixer.setSoundSettings({ music: true });
    await settle();
    expect(browser.on()).toEqual(["music/paddock.ogg"]);
  });

  test("a missing file, or one the manifest lacks, is silence", async () => {
    const { browser, mixer, music } = await load({}, ["music/paddock.ogg"]);
    mixer.unlock();
    music.playMusic("home");
    await settle();
    music.playMusic("paddock");
    await settle();
    expect(browser.on()).toEqual([]);
    music.playMusic("ending");
    await settle();
    expect(browser.on()).toEqual([]);
    expect(browser.fetched).not.toContain("/audio/music/ending.ogg");
    expect(music.playStinger("st-podium")).toBe(0);
  });

  test("one stinger at a time, and it says how long it is", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    expect(music.playStinger("st-intro")).toBe(2.5);
    await settle();
    expect(music.playStinger("st-cup")).toBe(5);
    await settle();
    expect(browser.on()).toEqual(["music/st-cup.ogg"]);
    // The same one again goes on.
    expect(music.playStinger("st-cup")).toBe(4);
    await settle();
    expect(browser.sources).toHaveLength(2);
  });

  test("a piece waits for the stinger, and for the one that replaces it", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    music.playStinger("st-win");
    music.playMusic("results");
    await settle();
    const results = () =>
      browser.sources
        .filter((s) => s.buffer?.name === "music/results.ogg")
        .at(-1);
    // The clock stands at 10 and every fake file lasts 4 s.
    expect(results()?.started?.at).toBeCloseTo(13.7);
    const [ctx] = browser.contexts;
    if (ctx) ctx.currentTime = 12;
    music.playStinger("st-cup");
    await settle();
    expect(results()?.started?.at).toBeCloseTo(15.7);
    expect(browser.on()).toEqual(["music/st-cup.ogg", "music/results.ogg"]);
    music.stopStinger();
    await settle();
    expect(results()?.started?.at).toBeCloseTo(12.02);
    expect(browser.on()).toEqual(["music/results.ogg"]);
  });

  test("a race piece waits for nothing and is not ducked", async () => {
    const { browser, mixer, music } = await load();
    mixer.unlock();
    music.playStinger("st-intro");
    await settle();
    music.playMusic("race-meadow");
    await settle();
    expect(browser.on()).toEqual([
      "music/race-meadow.ogg",
      "music/race-meadow-stretch.ogg",
    ]);
    expect(browser.sources.at(-1)?.started?.at).toBeCloseTo(10.02);
    const duck = mixer.getMixer()?.duck.gain as unknown as {
      events: [string, number, number][];
    };
    expect(duck.events.at(-1)?.[1]).toBe(1);
  });
});

describe("the first tap", () => {
  async function tapBefore(ms: number) {
    const all = await load();
    all.effects.preloadEffects();
    await settle();
    all.browser.start.state = "suspended";
    all.mixer.unlock();
    // The device is slow to start.
    const [ctx] = all.browser.contexts;
    if (ctx) ctx.state = "suspended";
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    all.effects.play("tap");
    all.effects.play("step-soft");
    expect(all.browser.sources).toHaveLength(0);
    now.mockReturnValue(1000 + ms);
    ctx?.begin();
    now.mockRestore();
    return all.browser.sources.map((s) => s.started?.offset);
  }

  test("is heard as soon as audio runs", async () => {
    expect(await tapBefore(100)).toEqual([0]);
  });

  test("is left out when that takes too long", async () => {
    expect(await tapBefore(400)).toEqual([]);
  });
});

describe("effects", () => {
  async function ready() {
    const all = await load();
    all.mixer.unlock();
    await settle();
    const [ctx] = all.browser.contexts;
    const later = (s: number) => {
      if (ctx) ctx.currentTime += s;
    };
    return { ...all, later };
  }

  test("variants take turns", async () => {
    const { browser, effects, later } = await ready();
    for (let i = 0; i < 4; i++) {
      effects.play("tap");
      later(0.2);
    }
    expect(browser.sources.map((s) => s.started?.offset)).toEqual([0, 1, 2, 0]);
  });

  test("not twice within 40 ms", async () => {
    const { browser, effects, later } = await ready();
    effects.play("tap");
    later(0.01);
    effects.play("tap");
    later(0.04);
    effects.play("tap");
    expect(browser.sources).toHaveLength(2);
  });

  test("notes keep their pitch, the others vary a little", async () => {
    const { browser, effects } = await ready();
    vi.spyOn(Math, "random").mockReturnValue(1);
    effects.play("go");
    effects.play("tap");
    effects.play("buy", { semitones: 12 });
    vi.restoreAllMocks();
    const rates = browser.sources.map((s) => s.playbackRate.value);
    expect(rates[0]).toBe(1);
    expect(rates[1]).toBeCloseTo(1.03);
    expect(rates[2]).toBeCloseTo(2.06);
  });

  test("twelve voices; the quiet ones make room first", async () => {
    const { browser, effects, later } = await ready();
    effects.play("cheer");
    later(0.1);
    for (let i = 0; i < effects.MAX_VOICES - 1; i++) {
      effects.play("step-soft");
      later(0.1);
    }
    effects.play("go");
    const [cheer, step] = browser.sources;
    expect(cheer?.stoppedAt).toBeNull();
    expect(step?.stoppedAt).not.toBeNull();
    expect(browser.on()).toHaveLength(effects.MAX_VOICES);
  });

  test("one critter speaks at a time", async () => {
    const { browser, effects, later } = await ready();
    effects.play("critter-fox");
    effects.play("cheer");
    later(0.1);
    effects.play("critter-hare");
    expect(browser.sources.map((s) => s.stoppedAt !== null)).toEqual([
      true,
      false,
      false,
    ]);
  });

  test("Sounds off, or a sound not in the file, is silence", async () => {
    const { browser, mixer, effects } = await ready();
    effects.play("lead");
    mixer.setSoundSettings({ sounds: false });
    effects.play("tap");
    expect(browser.sources).toHaveLength(0);
  });

  test("the acorn climbs the pentatonic scale", async () => {
    const { effects } = await load();
    expect([1, 2, 3, 6, 40].map(effects.acornSemitones)).toEqual([
      0, 2, 4, 12, 24,
    ]);
  });
});

test("a tap is not added to a press that made a sound of its own", async () => {
  vi.useFakeTimers();
  const { effects } = await load();
  const clicks = await import("../../src/audio/clicks");
  const listeners: Record<string, (e: unknown) => void> = {};
  clicks.listenForClicks({
    addEventListener: (type: string, l: (e: unknown) => void) => {
      listeners[type] = l;
    },
  } as unknown as Document);
  const button = (sound?: string) => ({
    disabled: false,
    closest: (what: string) =>
      what === "button"
        ? button(sound)
        : sound === undefined
          ? null
          : { dataset: { sound } },
  });
  const press = (sound?: string, handler = () => {}) => {
    const before = effects.effectsAsked();
    listeners.click?.({ target: button(sound) });
    handler();
    vi.runAllTimers();
    return effects.effectsAsked() - before;
  };
  expect(press()).toBe(1);
  expect(press("none")).toBe(0);
  expect(press(undefined, () => effects.play("buy"))).toBe(1);
  expect(clicks.clickSound(button("back") as unknown as Element)).toBe("back");
  vi.useRealTimers();
});
