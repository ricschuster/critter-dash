/**
 * Steering by finger, mouse or arrow keys. A drag moves the critter by as much
 * as the finger moves, from its first pixel. A tap sends it to the place that
 * was touched, and a finger held still leads it to the place under it.
 */
import { TAP_SPEED, type TapSteering, TRAIL_WIDTH } from "../../core/training";

/** A drag of this share of the shorter side crosses the whole trail. */
const CROSS = 0.4;
/** Sideways speed asked for by a held arrow key, m/s. */
const KEY_SPEED = 9;
/** Pixels a finger may roll and still be tapping, or resting. */
const STILL = 10;
/** Seconds a finger rests before it leads the critter to its place. */
const HOLD_SECONDS = 0.25;
/** Metres of steering that show the player knows how. */
const LEARNT = 0.5;
/** Nearer than this to the place asked for is there, in metres. */
const THERE = 0.05;

export interface Steering {
  /** Metres asked for since the last call; `dt` is for keys, taps and holds. */
  take(dt: number): number;
  dispose(): void;
}

/** What a touch on the trail means; places are metres from its middle. */
export interface TrailView {
  /** The place on the trail at a place on the page. */
  placeAt(clientX: number, clientY: number): number;
  /** Steering to a place, by way of the acorns there. */
  tapTo(place: number): TapSteering;
  /** Where the critter is or is on its way to. */
  goal(): number;
}

interface Finger {
  /** Where it was when last heard of. */
  x: number;
  y: number;
  /** Pixels from here are what makes it a drag, or a finger that moves again. */
  fromX: number;
  fromY: number;
  dragged: boolean;
  /** Held: it leads the critter, until that is at its place. */
  leads: boolean;
  settled: boolean;
  /** Seconds on the glass. */
  time: number;
}

const KEYS: Record<string, -1 | 1> = {
  ArrowLeft: -1,
  a: -1,
  ArrowRight: 1,
  d: 1,
};

export function createSteering(
  target: HTMLElement,
  view: TrailView,
  onLearnt: () => void,
): Steering {
  const fingers = new Map<number, Finger>();
  /** The finger that touched or moved last steers; the others only rest. */
  let lead: Finger | null = null;
  let metres = 0;
  /** Where a tap sent the critter, until it is there. */
  let tapped: TapSteering | null = null;
  /** Metres steered so far, until that is enough to have got the idea. */
  let learnt = 0;
  const held = new Set<string>();

  const tap = ({ x, y }: Finger) => {
    tapped = view.tapTo(view.placeAt(x, y));
  };

  /** From now on the one that steered has to move again to do so. */
  const leadBy = (next: Finger) => {
    if (lead) {
      lead.fromX = lead.x;
      lead.fromY = lead.y;
    }
    lead = next;
  };

  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const finger: Finger = {
      x: e.clientX,
      y: e.clientY,
      fromX: e.clientX,
      fromY: e.clientY,
      dragged: false,
      leads: false,
      settled: false,
      time: 0,
    };
    fingers.set(e.pointerId, finger);
    leadBy(finger);
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // The finger is already gone, or a test made it up.
    }
  };
  const move = (e: PointerEvent) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    const by = e.clientX - finger.x;
    finger.x = e.clientX;
    finger.y = e.clientY;
    const far =
      Math.hypot(e.clientX - finger.fromX, e.clientY - finger.fromY) > STILL;
    if (finger !== lead) {
      // A resting thumb trembles; only a real move makes it the one that steers.
      if (!far) return;
      leadBy(finger);
    }
    if (far) {
      finger.dragged = true;
      tapped = null;
    }
    const across =
      Math.min(target.clientWidth, target.clientHeight) * CROSS || 1;
    metres += (by / across) * TRAIL_WIDTH;
  };
  const up = (e: PointerEvent) => {
    const finger = fingers.get(e.pointerId);
    if (!finger) return;
    fingers.delete(e.pointerId);
    if (finger !== lead) return;
    lead = null;
    if (e.type === "pointerup" && !finger.dragged && !finger.leads) tap(finger);
  };
  /** Metres towards the place of a tap, or of the finger that rests. */
  const lean = (dt: number): number => {
    const finger = lead && !lead.dragged ? lead : null;
    if (finger) {
      finger.time += dt;
      if (finger.time >= HOLD_SECONDS && !finger.leads) {
        finger.leads = true;
        tap(finger);
      }
    }
    if (tapped) {
      const by = tapped(dt);
      if (by !== null) return by;
      tapped = null;
    }
    if (!finger?.leads || finger.settled) return 0;
    // The view moved along with the critter: on until it is under the finger.
    const gap = view.placeAt(finger.x, finger.y) - view.goal();
    finger.settled = Math.abs(gap) < THERE;
    return Math.sign(gap) * Math.min(Math.abs(gap), TAP_SPEED * dt);
  };
  const key = (e: KeyboardEvent) => {
    if (!(e.key in KEYS)) return;
    e.preventDefault();
    if (e.type === "keydown") {
      held.add(e.key);
      tapped = null;
    } else held.delete(e.key);
  };
  const letGo = () => {
    held.clear();
    fingers.clear();
    lead = null;
    tapped = null;
  };
  // Safari ignores touch-action in places; this keeps the page still there too.
  const still = (e: Event) => e.preventDefault();

  target.addEventListener("pointerdown", down);
  target.addEventListener("pointermove", move);
  target.addEventListener("pointerup", up);
  target.addEventListener("pointercancel", up);
  target.addEventListener("lostpointercapture", up);
  target.addEventListener("touchmove", still, { passive: false });
  target.addEventListener("contextmenu", still);
  window.addEventListener("keydown", key);
  window.addEventListener("keyup", key);
  window.addEventListener("blur", letGo);
  return {
    take(dt) {
      let out = metres + lean(dt);
      metres = 0;
      for (const k of held) out += (KEYS[k] ?? 0) * KEY_SPEED * dt;
      if (learnt < LEARNT) {
        learnt += Math.abs(out);
        if (learnt >= LEARNT) onLearnt();
      }
      return out;
    },
    dispose() {
      target.removeEventListener("pointerdown", down);
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", up);
      target.removeEventListener("pointercancel", up);
      target.removeEventListener("lostpointercapture", up);
      target.removeEventListener("touchmove", still);
      target.removeEventListener("contextmenu", still);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
      window.removeEventListener("blur", letGo);
    },
  };
}
