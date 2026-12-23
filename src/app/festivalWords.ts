/** When a festival comes, in words. */
import {
  dateFrom,
  daysUntil,
  type FestivalRun,
  findFestival,
  nextFestival,
} from "../core/season";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** From this many days before it the days are counted. */
const COUNT_DAYS = 30;

/** "7 March". */
export function startDate(run: FestivalRun): string {
  const { month, date } = dateFrom(run.start);
  return `${date} ${MONTHS[month - 1]}`;
}

/** "Tomorrow!", "In 9 days", or "Comes in July" while that is far off. */
export function countdown(run: FestivalRun, day: number): string {
  const days = daysUntil(run, day);
  if (days === 1) return "Tomorrow!";
  return days <= COUNT_DAYS
    ? `In ${days} days`
    : `Comes ${findFestival(run.id).when}`;
}

/** "Spring Festival in 9 days", or "at Easter" while that is far off. */
export function festivalLine(day: number): string {
  const run = nextFestival(day);
  const { name, when } = findFestival(run.id);
  const days = daysUntil(run, day);
  if (days === 1) return `${name}: tomorrow!`;
  return `${name} ${days <= COUNT_DAYS ? `in ${days} days` : when}`;
}
