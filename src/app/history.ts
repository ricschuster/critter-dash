/**
 * The browser's and the phone's back button: each screen away from the start
 * has one history entry, so back always moves one screen back.
 */
import type { RaceRef } from "../core/modes";
import { modeOpen } from "../core/modes";
import type { Profile } from "../core/profile";
import type { Screen } from "./screen";
import type { GameStore } from "./store";

/** Until the first cup race is cleared there is only the cup map. */
export function hubOpen(p: Profile): boolean {
  return modeOpen(p, "wild", 1).open;
}

/** Where a mode's races are chosen. */
function modeScreen(ref: RaceRef): Screen {
  switch (ref.mode) {
    case "cup":
      return { id: "cups", cup: ref.cup };
    case "trail":
      return { id: "trails", terrain: ref.terrain };
    case "relay":
      return { id: "relays" };
    // Their setup is their only screen.
    case "wild":
    case "family":
      return { id: "setup", ref };
  }
}

/** The screen that back leads to; null where back leaves the game. */
export function parentOf(
  screen: Screen,
  profile: Profile | undefined,
): Screen | null {
  switch (screen.id) {
    case "home":
      return null;
    case "players":
      return profile ? { id: "home" } : null;
    case "settings":
      return { id: profile ? "home" : "players" };
    case "cups":
      return { id: profile && hubOpen(profile) ? "races" : "home" };
    case "trails":
    case "relays":
      return { id: "races" };
    case "setup": {
      const to = modeScreen(screen.ref);
      return to.id === "setup" ? { id: "races" } : to;
    }
    case "race":
      return modeScreen(screen.ref);
    case "results":
      return modeScreen(screen.settlement.ref);
    default:
      return { id: "home" };
  }
}

function depthOf(store: GameStore): number {
  let depth = 0;
  let at = parentOf(store.screen, store.profile);
  while (at) {
    depth++;
    at = parentOf(at, store.profile);
  }
  return depth;
}

/** Keeps the history as deep as the screens; returns a way to stop. */
export function followHistory(store: GameStore): () => void {
  const read = (): number => {
    const depth = (history.state as { depth?: unknown } | null)?.depth;
    return typeof depth === "number" ? depth : 0;
  };
  /** A jump of ours is under way; its popstate is not the player's. */
  let jumping = false;
  const sync = () => {
    if (jumping) return;
    const want = depthOf(store);
    let depth = read();
    while (depth < want) history.pushState({ depth: ++depth }, "");
    if (depth > want) {
      jumping = true;
      history.go(want - depth);
    }
  };
  const onPop = () => {
    if (jumping) jumping = false;
    // Forward has nothing to show, so sync only undoes it.
    else if (read() < depthOf(store)) store.back();
    sync();
  };
  window.addEventListener("popstate", onPop);
  const stop = store.subscribe(sync);
  sync();
  return () => {
    stop();
    window.removeEventListener("popstate", onPop);
  };
}
