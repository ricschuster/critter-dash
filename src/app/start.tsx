/** Opens the game. */
import { render } from "preact";
import type { SaveStorage } from "../core/save";
import { unlock } from "../view/sound";
import { App } from "./App";
import { trainingOptions } from "./options";
import { GameStore } from "./store";

/** The browser's storage, or none at all when it is blocked. */
function storage(): SaveStorage {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem: () => {} };
  }
}

const ui = document.getElementById("ui");
if (!ui) throw new Error("missing mount point");
// Sound may only start inside a tap.
window.addEventListener("pointerup", unlock);
const store = new GameStore(storage());
if (trainingOptions(new URLSearchParams(location.search))) {
  // Straight into a mini-game, as the first player there is.
  const first = store.profiles[0];
  if (first) store.selectPlayer(first.id);
  else store.addPlayer("Tester", "fox");
  store.go({ id: "train" });
}
render(<App store={store} />, ui);
