/** The day of the device, for the visitor. The core never looks at a clock. */
import { useEffect, useState } from "preact/hooks";
import { dateFrom, dayFrom } from "../core/season";

const DAY_MS = 86_400_000;

/** A whole number for the local calendar day; the next day is one more. */
export function dayOf(date: Date): number {
  const local = [date.getFullYear(), date.getMonth(), date.getDate()] as const;
  return Math.round(Date.UTC(...local) / DAY_MS);
}

/** `?date=2027-10-31` sets the day of the whole app, for tests and review. */
export function dayFromUrl(search: string): number | null {
  const text = new URLSearchParams(search).get("date") ?? "";
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!parts) return null;
  const [year, month, date] = parts.slice(1).map(Number) as [
    number,
    number,
    number,
  ];
  const day = dayFrom(year, month, date);
  const back = dateFrom(day);
  // No 31 February.
  return back.month === month && back.date === date ? day : null;
}

const asked = dayFromUrl(globalThis.location?.search ?? "");

export const today = (): number => asked ?? dayOf(new Date());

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
