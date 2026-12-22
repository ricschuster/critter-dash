import type { RefObject } from "preact";
import { useEffect, useRef } from "preact/hooks";

/** A scene the browser keeps taking away is given up after this many. */
export const MAX_SCENES = 3;

/**
 * Calls `onLost` when a 3D context inside `stage` is taken away by the browser.
 * A scene that is thrown away loses its context too, but its canvas has left
 * the stage by the time that is told, so it is not heard here.
 */
export function useContextLoss(
  stage: RefObject<HTMLElement | null>,
  onLost: () => void,
): void {
  const latest = useRef(onLost);
  latest.current = onLost;
  useEffect(() => {
    const at = stage.current;
    if (!at) return;
    const lost = () => latest.current();
    // The event does not bubble, so it is caught on its way down.
    at.addEventListener("webglcontextlost", lost, true);
    return () => at.removeEventListener("webglcontextlost", lost, true);
  }, []);
}
