/**
 * The tap of every button, from one listener. `data-sound` on a button or above
 * it names another effect, or "none". A press that already made a sound of its
 * own (a purchase, a window opening) gets no tap on top.
 */
import { effectsAsked, play } from "./effects";
import { type EffectId, isEffectId } from "./ids";

/** What a click on a button should sound like; null for none. */
export function clickSound(button: Element): EffectId | null {
  const named = button.closest<HTMLElement>("[data-sound]")?.dataset.sound;
  if (named === undefined) return "tap";
  return isEffectId(named) ? named : null;
}

const buttonOf = (e: Event): HTMLButtonElement | null =>
  (e.target as Element | null)?.closest?.("button") ?? null;

export function listenForClicks(page: Document): void {
  // On the way down, before the handler may take the button away.
  page.addEventListener(
    "click",
    (e) => {
      const button = buttonOf(e);
      const sound = button && clickSound(button);
      if (!sound) return;
      const before = effectsAsked();
      // After the handler and the redraw it causes.
      setTimeout(() => {
        if (effectsAsked() === before) play(sound);
      }, 0);
    },
    true,
  );
  // A button that is shut gets no click, only the pointer.
  page.addEventListener(
    "pointerup",
    (e) => {
      const button = buttonOf(e);
      if (button?.disabled && clickSound(button)) play("denied");
    },
    true,
  );
}
