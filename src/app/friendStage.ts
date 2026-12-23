/** The meadow with one friend up close, on a box of the page. */

import { useEffect, useRef, useState } from "preact/hooks";
import { lookKey } from "../core/look";
import type { Critter } from "../core/types";
import { MAX_SCENES, useContextLoss } from "../ui/useContextLoss";
import {
  type ArrivalStep,
  createFriendScene,
  type FriendScene,
} from "../view/friendScene";
import type { Framing } from "../view/homeScene";
import { screenReady } from "./loading";

export interface FriendStageOptions {
  framing: (w: number, h: number) => Framing;
  onArrival?: (step: ArrivalStep) => void;
  onTap?: () => void;
  /** The friend shows its back, for what it wears there. */
  behind?: boolean;
}

/** Put `stage` on an empty box; `shown` turns true once the scene is there. */
export function useFriendStage(critter: Critter, options: FriendStageOptions) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<FriendScene | null>(null);
  const latest = useRef(options);
  latest.current = options;
  const [shown, setShown] = useState(false);
  const [no3d, setNo3d] = useState(false);
  /** Counts the scenes built: another after each lost context. */
  const [round, setRound] = useState(0);
  const look = lookKey(critter);
  const drawn = useRef(look);
  const giveUp = () => {
    setNo3d(true);
    latest.current.onArrival?.("done");
    screenReady();
  };
  useEffect(() => {
    // Two frames on, so that the tap is answered before the meadow is built.
    let wait = requestAnimationFrame(() => {
      wait = requestAnimationFrame(() => {
        if (!stage.current) return;
        const { framing, onArrival } = latest.current;
        try {
          drawn.current = look;
          scene.current = createFriendScene(stage.current, critter, {
            framing,
            // After a lost picture the friend is just there.
            ...(onArrival &&
              round === 0 && {
                onArrival: (step) => latest.current.onArrival?.(step),
              }),
            onTap: () => latest.current.onTap?.(),
            onDrawn: () => {
              setShown(true);
              screenReady();
            },
          });
          scene.current.turn(latest.current.behind ?? false);
          if (round > 0) onArrival?.("done");
        } catch {
          giveUp();
        }
      });
    });
    return () => {
      cancelAnimationFrame(wait);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [round]);
  useContextLoss(stage, () => {
    scene.current?.dispose();
    scene.current = null;
    if (round + 1 >= MAX_SCENES) giveUp();
    // A frame comes only when the page is in sight again: the time to rebuild.
    else requestAnimationFrame(() => setRound(round + 1));
  });
  useEffect(() => {
    if (drawn.current === look) return;
    drawn.current = look;
    scene.current?.setCritter(critter);
  }, [look]);
  const { behind = false } = options;
  useEffect(() => {
    scene.current?.turn(behind);
  }, [behind]);
  return { stage, scene, shown, no3d };
}
