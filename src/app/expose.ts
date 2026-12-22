/** State for tests and review scripts, as `window.__critterDash`. */
import type { RacePhase } from "../ui/Overlay";
import type { ScreenId } from "./screen";

export interface Exposed {
  /** Something has been drawn and the page can be used. */
  ready: boolean;
  phase: RacePhase;
  screen: ScreenId | "test";
}

declare global {
  interface Window {
    __critterDash?: Exposed;
  }
}

/** What waits for the load screen to end; null when nothing is held back. */
let held: Partial<Exposed> | null = null;

/** Keeps the state back, so the page is not ready, until the answer is called. */
export function holdExposed(): () => void {
  held = {};
  return () => {
    const waiting = held;
    held = null;
    if (waiting && Object.keys(waiting).length > 0) expose(waiting);
  };
}

export function expose(change: Partial<Exposed>): void {
  if (held) {
    Object.assign(held, change);
    return;
  }
  window.__critterDash = {
    ready: false,
    phase: "menu",
    screen: "home",
    ...window.__critterDash,
    ...change,
  };
}
