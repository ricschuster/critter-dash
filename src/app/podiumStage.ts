/** The 3D podium behind the results: first alone, then above the result card. */
import type { RefObject } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { MAX_SCENES, useContextLoss } from "../ui/useContextLoss";
import type { Area } from "../view/framing";
import type { PodiumCast } from "../view/podium";
import { createPodiumScene, type PodiumScene } from "../view/podiumScene";
import type { Theme } from "../view/themes";

/** How long the podium has the screen to itself (ms). */
export const PODIUM_MS = 2500;
/** A tap this soon was still meant for the race (ms). */
const EARLY_MS = 300;

export interface PodiumStage {
  stage: RefObject<HTMLDivElement | null>;
  /** Put it on the empty box above (or beside) the card. */
  view: RefObject<HTMLDivElement | null>;
  /** The podium has the screen to itself. */
  alone: boolean;
  shown: boolean;
  no3d: boolean;
  skip: () => void;
}

export function usePodiumStage(
  cast: PodiumCast,
  theme: Theme,
  speed: number,
): PodiumStage {
  const stage = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const scene = useRef<PodiumScene | null>(null);
  const [alone, setAlone] = useState(true);
  const [shown, setShown] = useState(false);
  const [no3d, setNo3d] = useState(false);
  /** Counts the scenes built: another after each lost context. */
  const [round, setRound] = useState(0);
  const isAlone = useRef(true);
  const opened = useRef(performance.now());

  const giveUp = () => {
    setNo3d(true);
    setAlone(false);
  };
  useEffect(() => {
    const area = (): Area => {
      const box = view.current?.getBoundingClientRect();
      const { innerWidth: w, innerHeight: h } = window;
      if (!box) return { x: 0, y: 0, w, h };
      if (!isAlone.current)
        return { x: box.left, y: box.top, w: box.width, h: box.height };
      // All there is between the title and the buttons.
      const bottom = h - 84;
      return { x: 0, y: box.top, w, h: bottom - box.top };
    };
    // Two frames on, so that the tap is answered before the world is built.
    let wait = requestAnimationFrame(() => {
      wait = requestAnimationFrame(() => {
        if (!stage.current) return;
        try {
          scene.current = createPodiumScene(stage.current, cast, theme, {
            area,
            party: round === 0 && cast.steps.some((s) => s.ours),
            onDrawn: () => setShown(true),
          });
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
    setAlone(false);
    if (round + 1 >= MAX_SCENES) giveUp();
    // A frame comes only when the page is in sight again: the time to rebuild.
    else requestAnimationFrame(() => setRound(round + 1));
  });
  useEffect(() => {
    if (!shown || !alone) return;
    const id = setTimeout(() => setAlone(false), PODIUM_MS / speed);
    return () => clearTimeout(id);
  }, [shown, alone]);
  useEffect(() => {
    isAlone.current = alone;
    if (!alone) scene.current?.refit(true);
  }, [alone]);
  return {
    stage,
    view,
    alone,
    shown,
    no3d,
    skip: () => {
      if (performance.now() - opened.current > EARLY_MS) setAlone(false);
    },
  };
}
