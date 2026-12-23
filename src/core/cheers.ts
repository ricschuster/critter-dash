/** Cheer dashes: their rules (docs/design/10_release_quality.md, section A). */

/** Dashes in one race. */
export const CHEER_MAX = 3;
/** Seconds from the start of one dash to the earliest start of the next. */
export const CHEER_SPACING = 5;
/** Extra speed during a dash; it multiplies with gadgets and quirks. */
export const CHEER_BOOST = 0.1;
/** Seconds a dash lasts. */
export const CHEER_SECONDS = 2;

/**
 * The dashes that count: in time order, from "Go!" on, each at least
 * CHEER_SPACING after the last one that counts, and no more than CHEER_MAX.
 * What counts before a moment never depends on what is asked for after it.
 */
export function validCheers(asked: readonly number[] = []): number[] {
  const kept: number[] = [];
  for (const t of [...asked].sort((a, b) => a - b))
    if (canCheer(kept, t)) kept.push(t);
  return kept;
}

/** Whether a dash may start at `time`, after these ones. */
export function canCheer(dashes: readonly number[], time: number): boolean {
  const last = dashes[dashes.length - 1];
  return (
    Number.isFinite(time) &&
    time >= 0 &&
    dashes.length < CHEER_MAX &&
    (last === undefined || time - last >= CHEER_SPACING)
  );
}
