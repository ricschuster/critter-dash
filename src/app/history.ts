/**
 * The browser's and the phone's back button: each screen away from the start
 * has one history entry, so back always moves one screen back.
 */
import type { Screen } from "./screen";
import type { GameStore } from "./store";

/** The screen that back leads to; null where back leaves the game. */
export function parentOf(screen: Screen, hasPlayer: boolean): Screen | null {
  switch (screen.id) {
    case "home":
      return null;
    case "players":
      return hasPlayer ? { id: "home" } : null;
    case "settings":
      return { id: hasPlayer ? "home" : "players" };
    case "setup":
    case "race":
      return { id: "cups", cup: screen.cup };
    case "results":
      return { id: "cups", cup: screen.settlement.cup };
    default:
      return { id: "home" };
  }
}

function depthOf(store: GameStore): number {
  let depth = 0;
  let at = parentOf(store.screen, store.profile !== undefined);
  while (at) {
    depth++;
    at = parentOf(at, store.profile !== undefined);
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
