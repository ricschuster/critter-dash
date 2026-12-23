/** Opens the game. */

import { render } from "preact";
import { listenForClicks } from "../audio/clicks";
import { preloadEffects } from "../audio/effects";
import { unlock } from "../audio/mixer";
import { STARTER_SPECIES } from "../core/critters";
import { activeOwned, toRaceCritter } from "../core/profile";
import type { SaveStorage } from "../core/save";
import type { Worn } from "../core/types";
import { drawAhead } from "../ui/kit/portraits";
import { App } from "./App";
import { codeLoaded, faceDrawn, isLoading } from "./loading";
import { trainingOptions } from "./options";
import { GameStore } from "./store";

/** The browser's storage, or none at all when it is blocked. */
function storage(): SaveStorage {
  try {
    return window.localStorage;
  } catch {
    const setItem = () => {
      throw new Error("Storage is blocked");
    };
    return { getItem: () => null, setItem };
  }
}

interface Face {
  speciesId: string;
  colour?: string;
  hat?: string | undefined;
  wear?: Worn;
}

/**
 * The faces the first screens ask for, in their colours: the players', their
 * critters' (all of them when there is one player), or the starters.
 */
function facesToDraw({ profiles }: GameStore): Face[] {
  const faces: Face[] = [];
  if (profiles.length === 0)
    faces.push(...STARTER_SPECIES.map((speciesId) => ({ speciesId })));
  for (const p of profiles) {
    faces.push({ speciesId: p.face });
    const owned = profiles.length === 1 ? p.critters : [activeOwned(p)];
    for (const o of owned) {
      const { speciesId, colour, hat, wear } = toRaceCritter(p, o);
      faces.push({ speciesId, colour });
      if (hat || wear)
        faces.push({ speciesId, colour, hat, ...(wear ? { wear } : {}) });
    }
  }
  return [...new Map(faces.map((f) => [JSON.stringify(f), f])).values()];
}

/** One face a frame, for as long as the load screen is up. */
function drawFaces(faces: readonly Face[], from = 0): void {
  const face = faces[from];
  if (!face || !isLoading()) return;
  drawAhead([face], undefined, () => {
    faceDrawn();
    drawFaces(faces, from + 1);
  });
}

const ui = document.getElementById("ui");
if (!ui) throw new Error("missing mount point");
// Sound may only start inside a tap.
window.addEventListener("pointerup", unlock);
window.addEventListener("keydown", unlock);
listenForClicks(document);
preloadEffects();
const store = new GameStore(storage());
if (trainingOptions(new URLSearchParams(location.search))) {
  // Straight into a mini-game, as the first player there is.
  const first = store.profiles[0];
  if (first) store.selectPlayer(first.id);
  else store.addPlayer("Tester", "fox");
  store.go({ id: "train" });
}
const faces = facesToDraw(store);
codeLoaded(faces.length);
drawFaces(faces);
render(<App store={store} />, ui);
