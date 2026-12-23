/**
 * A day without a festival or a greeting. Tests that count coins, boxes or
 * what glows open the game on it, so that they pass on any day of the year.
 */
const QUIET = "date=2027-05-10";

/** The address with that day in it. */
export const quiet = (url = "/"): string =>
  url + (url.includes("?") ? "&" : "?") + QUIET;
