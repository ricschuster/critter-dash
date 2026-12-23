import { useEffect, useRef } from "preact/hooks";

/** Calls `draw` every frame, without drawing the page again. */
export function useFrames(draw: () => void): void {
  const latest = useRef(draw);
  latest.current = draw;
  useEffect(() => {
    let id = 0;
    const next = () => {
      latest.current();
      id = requestAnimationFrame(next);
    };
    next();
    return () => cancelAnimationFrame(id);
  }, []);
}
