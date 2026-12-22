/** The 3D meadow with the current critter, as used by home and the shop. */
import { useEffect, useRef, useState } from "preact/hooks";
import { activeOwned } from "../core/profile";
import { selectCritter } from "../core/rewards";
import type { Critter } from "../core/types";
import {
  createHomeScene,
  type Framing,
  type HomeScene,
} from "../view/homeScene";
import type { GameStore } from "./store";

/** Put `stage` on an empty box; `shown` turns true once the scene is there. */
export function useCritterStage(
  critter: Critter,
  framing?: (w: number, h: number) => Framing,
) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HomeScene | null>(null);
  const [shown, setShown] = useState(false);
  const look = `${critter.speciesId}|${critter.colour}|${critter.hat ?? ""}`;
  const drawn = useRef(look);

  useEffect(() => {
    if (!stage.current) return;
    try {
      scene.current = createHomeScene(stage.current, critter, framing);
    } catch {
      // No WebGL: the menu still works, over a plain sky.
    }
    setShown(true);
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    if (drawn.current === look) return;
    drawn.current = look;
    scene.current?.setCritter(critter);
  }, [look]);
  return { stage, scene, shown };
}

/** Makes the critter before (-1) or after (1) the current one. */
export function stepCritter(store: GameStore, by: 1 | -1): void {
  store.update((p) => {
    const n = p.critters.length;
    const i = p.critters.indexOf(activeOwned(p));
    const next = p.critters[(i + by + n) % n];
    return next ? selectCritter(p, next.speciesId) : p;
  });
}
