/** Relative drag steering: first finger only, or the mouse, or arrow keys. */
import { TRAIL_WIDTH } from "../../core/training";

/** A drag of this share of the shorter side crosses the whole trail. */
const CROSS = 0.4;
/** Sideways speed asked for by a held arrow key, m/s. */
const KEY_SPEED = 9;

export interface Steering {
  /** Metres asked for since the last call; `dt` is for held keys. */
  take(dt: number): number;
  dispose(): void;
}

const KEYS: Record<string, -1 | 1> = {
  ArrowLeft: -1,
  a: -1,
  ArrowRight: 1,
  d: 1,
};

export function createSteering(
  target: HTMLElement,
  onFirst: () => void,
): Steering {
  let finger: number | null = null;
  let lastX = 0;
  let metres = 0;
  let used = false;
  const held = new Set<string>();
  const first = () => {
    if (used) return;
    used = true;
    onFirst();
  };

  const down = (e: PointerEvent) => {
    if (finger !== null || (e.pointerType === "mouse" && e.button !== 0))
      return;
    finger = e.pointerId;
    lastX = e.clientX;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // The finger is already gone, or a test made it up.
    }
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    const across =
      Math.min(target.clientWidth, target.clientHeight) * CROSS || 1;
    metres += ((e.clientX - lastX) / across) * TRAIL_WIDTH;
    lastX = e.clientX;
    first();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId === finger) finger = null;
  };
  const key = (e: KeyboardEvent) => {
    if (!(e.key in KEYS)) return;
    e.preventDefault();
    if (e.type === "keydown") {
      held.add(e.key);
      first();
    } else held.delete(e.key);
  };
  const letGo = () => held.clear();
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
      let out = metres;
      metres = 0;
      for (const k of held) out += (KEYS[k] ?? 0) * KEY_SPEED * dt;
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
