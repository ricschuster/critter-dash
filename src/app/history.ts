/**
 * The back button. In a browser each screen away from the start has one history
 * entry, so back always moves one screen back. A dialog open on
 * a start screen has one too, or back would leave the game instead of closing it.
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
    case "star":
      return { id: "cups", cup: ref.cup, star: true };
    case "trail":
      return { id: "trails", terrain: ref.terrain };
    case "relay":
      return { id: "relays" };
    case "event":
      return { id: "event" };
    // Their setup is their only screen.
    case "wild":
    case "visit":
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
    case "event":
      return { id: "races" };
    case "festival":
      return { id: screen.from ?? "home" };
    case "setup": {
      // The visitor stands at home, not in the hub.
      if (screen.ref.mode === "visit") return { id: "home" };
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

export function depthOf(store: GameStore): number {
  let depth = 0;
  let at = parentOf(store.screen, store.profile);
  while (at) {
    depth++;
    at = parentOf(at, store.profile);
  }
  return depth === 0 && store.backHeld ? 1 : depth;
}

declare global {
  interface Window {
    /** Called by MainActivity; false when there is nothing to go back from. */
    critterDashBack?: () => boolean;
  }
}

/**
 * Back in the Android app: the app asks the game, not the WebView's history.
 * The history skips entries pushed without a tap, so two quick backs could put
 * the app away from the middle of the game.
 */
export function followAppBack(store: GameStore): () => void {
  window.critterDashBack = () => {
    if (depthOf(store) === 0) return false;
    store.back();
    return true;
  };
  return () => {
    delete window.critterDashBack;
  };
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
  let due = false;
  /**
   * Once this moment's changes are drawn: closing a dialog, or one making way
   * for another, is then a single step.
   */
  const syncSoon = () => {
    if (due) return;
    due = true;
    queueMicrotask(() => {
      due = false;
      if (!stopped) sync();
    });
  };
  let stopped = false;
  const onPop = () => {
    if (jumping) jumping = false;
    // Forward has nothing to show, so sync only undoes it.
    else if (read() < depthOf(store)) store.back();
    syncSoon();
  };
  window.addEventListener("popstate", onPop);
  const stop = store.subscribe(sync);
  const stopHolds = store.subscribeHolds(syncSoon);
  sync();
  return () => {
    stopped = true;
    stop();
    stopHolds();
    window.removeEventListener("popstate", onPop);
  };
}
