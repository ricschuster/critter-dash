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

export function expose(change: Partial<Exposed>): void {
  window.__critterDash = {
    ready: false,
    phase: "menu",
    screen: "home",
    ...window.__critterDash,
    ...change,
  };
}
