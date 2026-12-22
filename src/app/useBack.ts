import { useLayoutEffect, useRef } from "preact/hooks";
import type { GameStore } from "./store";

/**
 * Lets an open card or a run answer the phone's back button instead of the
 * screen being left. Null hands back over to the usual way.
 */
export function useBack(store: GameStore, onBack: (() => void) | null): void {
  const latest = useRef(onBack);
  latest.current = onBack;
  const held = onBack !== null;
  useLayoutEffect(
    () => (held ? store.holdBack(() => latest.current?.()) : undefined),
    [store, held],
  );
}
