/** Prizes that fly from where they were won to the counter that keeps them. */
import { isCalm } from "../view/calm";

const FLIGHT_MS = 520;
/** Between one and the next. */
const STEP_MS = 60;
const MOST = 8;
/** A larger picture sends off small copies (pixels). */
const LARGEST = 56;

/** How many pictures stand for a prize: more for more, but never a flood. */
export function flyersFor(amount: number): number {
  if (amount <= 0) return 0;
  return Math.min(MOST, Math.max(1, Math.round(Math.sqrt(amount))));
}

const middle = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.width };
};

/**
 * Copies of the picture in `from` fly to the picture in `to`, which then jumps.
 * `onLand` is called when the first one is there, or at once with calm effects.
 * Returns a way to stop it; nothing is called after that.
 */
export function fly(
  from: Element | null | undefined,
  to: Element | null | undefined,
  count: number,
  onLand: () => void,
): () => void {
  const picture = from?.querySelector<SVGElement | HTMLImageElement>(
    "svg, img",
  );
  const goal = to?.querySelector("svg") ?? to;
  if (!picture || !goal || count < 1 || isCalm()) {
    onLand();
    return () => {};
  }
  const a = middle(picture);
  const b = middle(goal);
  const start = Math.min(1, LARGEST / Math.max(1, a.size));
  const flyers = Array.from({ length: count }, (_, i) => {
    const el = document.createElement("span");
    el.className = "cd-flyer";
    el.setAttribute("aria-hidden", "true");
    const copy = picture.cloneNode(true) as typeof picture;
    // An image takes its size from where it stands.
    if (copy instanceof HTMLImageElement) copy.width = Math.round(a.size);
    el.append(copy);
    (from?.closest(".cd-app") ?? document.body).append(el);
    // They burst out a little before they set off together.
    const angle = (i / count) * Math.PI * 2 + 0.6;
    const out = count > 1 ? 34 : 0;
    const at = (x: number, y: number, s: number) =>
      `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${s})`;
    const move = el.animate(
      [
        { transform: at(a.x, a.y, start), opacity: 1 },
        {
          transform: at(
            a.x + Math.cos(angle) * out,
            a.y + Math.sin(angle) * out - 16,
            1.25 * start,
          ),
          opacity: 1,
          offset: 0.32,
          easing: "cubic-bezier(.5,0,.8,.5)",
        },
        { transform: at(b.x, b.y, b.size / Math.max(1, a.size)), opacity: 1 },
      ],
      {
        duration: FLIGHT_MS,
        delay: i * STEP_MS,
        fill: "backwards",
        easing: "ease-out",
      },
    );
    move.onfinish = () => {
      el.remove();
      if (i === 0) onLand();
      goal.animate([{ transform: "scale(1.35)" }, { transform: "scale(1)" }], {
        duration: 160,
      });
    };
    return { el, move };
  });
  return () => {
    for (const { el, move } of flyers) {
      move.onfinish = null;
      move.cancel();
      el.remove();
    }
  };
}
