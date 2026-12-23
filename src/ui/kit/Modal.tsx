/** A window over the screen. The keyboard stays inside while it is open. */
import { type ComponentChildren, createContext } from "preact";
import { useContext, useLayoutEffect, useRef } from "preact/hooks";
import { play } from "../../audio/effects";

/** Closes what is open on top, as the phone's back button does. */
export const CloseTop = createContext<() => void>(() => {});

const STOPS = "button:not(:disabled), input:not(:disabled), a[href]";

/** What Tab moves to instead of leaving `card`; null to let it move on. */
function wrap(card: HTMLElement, back: boolean): HTMLElement | null {
  const stops = [...card.querySelectorAll<HTMLElement>(STOPS)];
  const at = stops.indexOf(document.activeElement as HTMLElement);
  const last = stops.length - 1;
  if (last < 0) return card;
  if (at < 0) return stops[back ? last : 0] as HTMLElement;
  if (at === (back ? 0 : last)) return stops[back ? last : 0] as HTMLElement;
  return null;
}

export function Modal(p: {
  label: string;
  /** It is there to type in, so the phone's keyboard may come up at once. */
  typing?: boolean;
  /** It comes with a tune of its own. */
  quiet?: boolean;
  class?: string;
  /** What fills the screen behind the card. */
  behind?: ComponentChildren;
  children: ComponentChildren;
}) {
  const card = useRef<HTMLDivElement>(null);
  const closeTop = useContext(CloseTop);
  useLayoutEffect(() => {
    const at = card.current;
    if (!at) return;
    if (!p.quiet) play("open");
    const before = document.activeElement;
    const field = p.typing ? at.querySelector("input") : null;
    (field ?? at).focus({ preventScroll: true });
    field?.select();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeTop();
      } else if (e.key === "Tab") {
        const to = wrap(at, e.shiftKey);
        if (!to) return;
        e.preventDefault();
        to.focus();
      }
    };
    // On the page, as a tap beside the card takes the focus off it.
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (before instanceof HTMLElement && before.isConnected)
        before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      class={`cd-modal ${p.class ?? ""}`}
      role="dialog"
      aria-modal="true"
      aria-label={p.label}
    >
      {p.behind}
      <div class="cd-card cd-modal-card" ref={card} tabIndex={-1}>
        {p.children}
      </div>
    </div>
  );
}
