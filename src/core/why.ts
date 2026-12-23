import { TERRAINS } from "./critters";
import { sectionType } from "./sections";
import { racerFor } from "./simulation";
import type { RaceResult, Terrain } from "./types";

export interface WhyRow {
  terrain: Terrain;
  /** Seconds: my time minus theirs, summed over the terrain's sections. Negative means gained. */
  delta: number;
  /** True on the row with the biggest loss. */
  trainThis: boolean;
}

export interface Why {
  /** The winner's lane, or second place's lane if `lane` won. */
  against: number;
  rows: WhyRow[];
  /** My finish time minus theirs; the rows sum to it. */
  finishGap: number;
  /** My gadget's saving in seconds, or null if I raced without one ("off"). */
  gadget: { saved: number } | null;
  /**
   * What my cheer dashes saved, or null without any. Like the gadget's, it is
   * already in the rows of the terrains where they ran, so it is not added up.
   */
  cheer: { saved: number } | null;
}

/** The terrain that lost the most time; none when nothing was lost. */
export function biggestLoss(why: Why): Terrain | undefined {
  return why.rows.find((r) => r.trainThis)?.terrain;
}

export function raceWhy(result: RaceResult, lane: number): Why {
  const me = racerFor(result, lane);
  const target = result.racers.find(
    (r) => r.place === (me.place === 1 ? 2 : 1),
  );
  if (!target) throw new Error("Need at least two racers for a why");
  const sections = result.input.track.sections;
  const sums = new Map<Terrain, number>();
  sections.forEach((s, i) => {
    const terrain = sectionType(s.kind).terrain;
    const d =
      (me.sectionTimes[i] as number) - (target.sectionTimes[i] as number);
    sums.set(terrain, (sums.get(terrain) ?? 0) + d);
  });
  const rows: WhyRow[] = TERRAINS.filter((t) => sums.has(t)).map((terrain) => ({
    terrain,
    delta: sums.get(terrain) as number,
    trainThis: false,
  }));
  let worst: WhyRow | undefined;
  for (const row of rows) {
    if (row.delta > 0 && (!worst || row.delta > worst.delta)) worst = row;
  }
  if (worst) worst.trainThis = true;
  return {
    against: target.lane,
    rows,
    finishGap: me.finishTime - target.finishTime,
    gadget: result.input.entries.find((e) => e.lane === lane)?.gadget
      ? { saved: me.gadgetSaved }
      : null,
    cheer: me.cheerSaved > 0 ? { saved: me.cheerSaved } : null,
  };
}
