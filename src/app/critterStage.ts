/** The 3D meadow with the current critter, as used by home and the shop. */

import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../audio/effects";
import { critterSound } from "../audio/ids";
import type { HabitatSpot } from "../core/habitat";
import { lookKey } from "../core/look";
import { activeOwned, type Profile, toRaceCritter } from "../core/profile";
import { selectCritter } from "../core/rewards";
import { festivalOf } from "../core/season";
import type { Critter } from "../core/types";
import { MAX_SCENES, useContextLoss } from "../ui/useContextLoss";
import {
  createHomeScene,
  type Framing,
  type HomeScene,
  MAX_FRIENDS,
} from "../view/homeScene";
import { screenReady } from "./loading";
import type { GameStore } from "./store";
import { useToday } from "./today";

/** The other critters out in the meadow: all get a turn as races go by. */
export function friendsOf(p: Profile): Critter[] {
  const others = p.critters.filter((c) => c !== activeOwned(p));
  const from = p.racesRun % Math.max(1, others.length);
  return [...others.slice(from), ...others.slice(0, from)]
    .slice(0, MAX_FRIENDS)
    .map((c) => toRaceCritter(p, c));
}

export interface StageOptions {
  framing?: (w: number, h: number) => Framing;
  /** A habitat item to show on its spot, bought or not. */
  tried?: { spot: HabitatSpot; id: string | null } | null;
  /** The critter shows its back, for what it wears there. */
  behind?: boolean;
  /** The visitor of the day, and what a tap on it does. */
  guest?: Critter | null;
  onGuest?: () => void;
}

/** Put `stage` on an empty box; `shown` turns true once the scene is there. */
export function useCritterStage(
  profile: Profile,
  critter: Critter,
  {
    framing,
    tried = null,
    behind = false,
    guest = null,
    onGuest,
  }: StageOptions = {},
) {
  const habitat = tried
    ? { ...profile.habitat, [tried.spot]: tried.id }
    : profile.habitat;
  const friends = friendsOf(profile);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HomeScene | null>(null);
  const [shown, setShown] = useState(false);
  const look = lookKey(critter);
  const drawn = useRef(look);
  /** Kept over the guest's head, once there is one. */
  const bubble = useRef<HTMLDivElement>(null);
  const tapGuest = useRef(onGuest);
  tapGuest.current = onGuest;

  /** One that starts or ends while the game is open builds the meadow anew. */
  const festival = festivalOf(useToday())?.id ?? null;
  /** Counts the scenes built: another after each lost context. */
  const [round, setRound] = useState(0);
  const [no3d, setNo3d] = useState(false);

  useEffect(() => {
    if (!stage.current) return;
    try {
      scene.current = createHomeScene(stage.current, critter, {
        ...(framing ? { framing } : {}),
        habitat,
        friends,
        guest,
        festival,
        onGuest: () => tapGuest.current?.(),
        overGuest: (x, y) => {
          const { style } = bubble.current ?? {};
          if (!style) return;
          style.setProperty("--x", `${x.toFixed(1)}px`);
          style.setProperty("--y", `${y.toFixed(1)}px`);
        },
        onDrawn: screenReady,
      });
      drawn.current = look;
      scene.current.look(tried?.spot ?? null);
      scene.current.turn(behind);
    } catch {
      // No WebGL: the menu still works, over a plain sky.
      setNo3d(true);
      screenReady();
    }
    setShown(true);
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [round, festival]);
  useContextLoss(stage, () => {
    scene.current?.dispose();
    scene.current = null;
    if (round + 1 >= MAX_SCENES) setNo3d(true);
    // A frame comes only when the page is in sight again: the time to rebuild.
    else requestAnimationFrame(() => setRound(round + 1));
  });
  useEffect(() => {
    if (drawn.current === look) return;
    drawn.current = look;
    scene.current?.setCritter(critter);
  }, [look]);
  useEffect(() => {
    scene.current?.setHabitat(habitat);
  }, [JSON.stringify(habitat)]);
  useEffect(() => {
    scene.current?.setFriends(friends);
  }, [JSON.stringify(friends)]);
  const guestLook = JSON.stringify(guest);
  const guestDrawn = useRef(guestLook);
  useEffect(() => {
    if (guestDrawn.current === guestLook) return;
    guestDrawn.current = guestLook;
    scene.current?.setGuest(guest);
  }, [guestLook]);
  const spot = tried?.spot ?? null;
  useEffect(() => {
    scene.current?.look(spot);
  }, [spot]);
  useEffect(() => {
    scene.current?.turn(behind);
  }, [behind]);
  return { stage, scene, shown, no3d, bubble };
}

/** Makes the critter before (-1) or after (1) the current one. */
export function stepCritter(store: GameStore, by: 1 | -1): void {
  store.update((p) => {
    const n = p.critters.length;
    const i = p.critters.indexOf(activeOwned(p));
    const next = p.critters[(i + by + n) % n];
    if (!next) return p;
    const motif = critterSound(next.speciesId);
    if (motif) play(motif);
    return selectCritter(p, next.speciesId);
  });
}
