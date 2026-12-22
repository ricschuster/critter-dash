/** A small fake of Web Audio and the browser around it, for the sound tests. */
import { vi } from "vitest";

export class FakeParam {
  value: number;
  /** What was scheduled, in order. */
  readonly events: [string, number, number][] = [];
  constructor(value = 1) {
    this.value = value;
  }
  cancelScheduledValues(): void {}
  setValueAtTime(v: number, at: number): void {
    this.events.push(["set", v, at]);
  }
  linearRampToValueAtTime(v: number, at: number): void {
    this.events.push(["ramp", v, at]);
    this.value = v;
  }
}

class FakeNode {
  to: FakeNode | null = null;
  connect(to: FakeNode): void {
    this.to = to;
  }
}

export class FakeSource extends FakeNode {
  buffer: { name: string; duration: number } | null = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  playbackRate = new FakeParam(1);
  onended: (() => void) | null = null;
  started: { at: number; offset?: number; duration?: number } | null = null;
  stoppedAt: number | null = null;
  start(at: number, offset?: number, duration?: number): void {
    this.started = {
      at,
      ...(offset !== undefined && { offset }),
      ...(duration !== undefined && { duration }),
    };
  }
  stop(at = 0): void {
    this.stoppedAt = at;
  }
}

export function fakeBrowser(
  saved: Record<string, string> = {},
  /** Files that are not there. */
  missing: readonly string[] = [],
) {
  const sources: FakeSource[] = [];
  const contexts: FakeContext[] = [];
  const fetched: string[] = [];
  const start = { state: "running" };
  const store = new Map(Object.entries(saved));
  let follow = () => {};

  class FakeContext {
    state = start.state;
    currentTime = 10;
    destination = new FakeNode();
    private told: (() => void)[] = [];
    addEventListener(_: string, listener: () => void) {
      this.told.push(listener);
    }
    /** The device answers: sound can be heard from now on. */
    begin() {
      this.state = "running";
      for (const l of this.told) l();
    }
    suspend = vi.fn(async () => {
      this.state = "suspended";
    });
    resume = vi.fn(async () => {
      this.state = "running";
    });
    constructor() {
      contexts.push(this);
    }
    static Offline = class {
      decodeAudioData = FakeContext.prototype.decodeAudioData;
    };
    createGain() {
      return Object.assign(new FakeNode(), { gain: new FakeParam() });
    }
    createDynamicsCompressor() {
      return Object.assign(new FakeNode(), {
        threshold: new FakeParam(),
        knee: new FakeParam(),
        ratio: new FakeParam(),
        attack: new FakeParam(),
        release: new FakeParam(),
      });
    }
    createBufferSource() {
      const s = new FakeSource();
      sources.push(s);
      return s;
    }
    async decodeAudioData(data: ArrayBuffer) {
      return { name: new TextDecoder().decode(data), duration: 4 };
    }
  }

  const page = {
    hidden: false,
    addEventListener: (_: string, listener: () => void) => {
      follow = listener;
    },
  };
  vi.stubGlobal("document", page);
  vi.stubGlobal("window", { AudioContext: FakeContext });
  vi.stubGlobal("OfflineAudioContext", FakeContext.Offline);
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  });
  vi.stubGlobal("fetch", async (url: string) => {
    fetched.push(url);
    // The file's name is its content, so that a test can tell them apart.
    const name = url.replace(/^.*audio\//, "");
    return {
      ok: !missing.includes(name),
      arrayBuffer: async () => new TextEncoder().encode(name).buffer,
    };
  });

  return {
    /** The state a new context has. */
    start,
    sources,
    contexts,
    fetched,
    store,
    page,
    visibility: () => follow(),
    /** The sources now sounding, by file name. */
    on: () =>
      sources
        .filter((s) => s.started && s.stoppedAt === null)
        .map((s) => s.buffer?.name),
  };
}

/** Lets the loads under way finish. */
export const settle = (): Promise<void> =>
  new Promise((done) => setTimeout(done, 5));
