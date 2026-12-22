/**
 * Calm effects: no camera kick, no confetti floods, no pulsing. Follows the
 * system's reduced motion until chosen here; the choice stays on the device.
 */
const KEY = "critterDash.calm";

const system =
  typeof matchMedia === "function"
    ? matchMedia("(prefers-reduced-motion: reduce)")
    : null;

function read(): boolean | null {
  try {
    const stored = localStorage.getItem(KEY);
    return stored === null ? null : stored === "1";
  } catch {
    return null;
  }
}

let chosen = read();

export function isCalm(): boolean {
  return chosen ?? system?.matches ?? false;
}

/** The styles go by the `calm` class on the page's root. */
function mark(): void {
  document.documentElement.classList.toggle("calm", isCalm());
}

export function setCalm(calm: boolean): void {
  chosen = calm;
  mark();
  try {
    localStorage.setItem(KEY, calm ? "1" : "0");
  } catch {
    // Storage may be blocked; the choice then lasts for this visit only.
  }
}

export function followCalm(): void {
  mark();
  system?.addEventListener("change", mark);
}
