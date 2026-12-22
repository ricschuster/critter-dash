import { useEffect, useState } from "preact/hooks";

const query = () => window.matchMedia("(orientation: landscape)");

/** True while the screen is wider than high. */
export function useWide(): boolean {
  const [wide, setWide] = useState(() => query().matches);
  useEffect(() => {
    const q = query();
    const follow = () => setWide(q.matches);
    q.addEventListener("change", follow);
    return () => q.removeEventListener("change", follow);
  }, []);
  return wide;
}
