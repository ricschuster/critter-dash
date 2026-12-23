/** The day of the device, for the visitor. The core never looks at a clock. */
import { useEffect, useState } from "preact/hooks";

const DAY_MS = 86_400_000;

/** A whole number for the local calendar day; the next day is one more. */
export function dayOf(date: Date): number {
  const local = [date.getFullYear(), date.getMonth(), date.getDate()] as const;
  return Math.round(Date.UTC(...local) / DAY_MS);
}

export const today = (): number => dayOf(new Date());

/** Also right when the game was left open over night. */
export function useToday(): number {
  const [day, setDay] = useState(today);
  useEffect(() => {
    const look = () => setDay(today());
    document.addEventListener("visibilitychange", look);
    const id = setInterval(look, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", look);
      clearInterval(id);
    };
  }, []);
  return day;
}
