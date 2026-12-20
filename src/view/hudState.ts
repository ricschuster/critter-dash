/** Pure race HUD state: what to show at a race time. No DOM, no Three.js. */
import { sectionType } from "../core/sections";
import { positionAt } from "../core/simulation";
import type { RaceResult, SectionKind } from "../core/types";

export interface HudGadget {
  /** Uses the gadget has in total. */
  uses: number;
  /** Uses started by now. */
  used: number;
  /** True while a use runs. */
  active: boolean;
  /** True when no section of the track suits the gadget (dimmed card). */
  idle: boolean;
}

export interface HudRacer {
  lane: number;
  colour: string;
  speciesId: string;
  /** Distance along the track, 0 to 1. */
  frac: number;
  mine: boolean;
}

export interface HudSection {
  kind: SectionKind;
  frac0: number;
  frac1: number;
}

export interface HudState {
  /** 1 to 6. */
  place: number;
  /** True once your critter has crossed the line. */
  finished: boolean;
  gadget: HudGadget | null;
  racers: HudRacer[];
  sections: HudSection[];
}

/** Strip blocks, widths in proportion to each section's reference seconds. */
export function hudSections(result: RaceResult): HudSection[] {
  const secs = result.input.track.sections;
  const total = secs.reduce((s, x) => s + x.refSeconds, 0) || 1;
  let acc = 0;
  return secs.map((s) => {
    const frac0 = acc / total;
    acc += s.refSeconds;
    return { kind: s.kind, frac0, frac1: acc / total };
  });
}

export function hudState(
  result: RaceResult,
  mine: number,
  time: number,
): HudState {
  const me = result.racers.find((r) => r.lane === mine);
  if (!me) throw new Error(`no racer in lane ${mine}`);
  const dist = new Map(
    result.racers.map((r) => [r.lane, positionAt(result, r.lane, time)]),
  );
  const finished = time >= me.finishTime;

  let place = me.place;
  if (!finished) {
    const myD = dist.get(mine) as number;
    place = 1;
    for (const r of result.racers) {
      if (r.lane === mine) continue;
      const d = dist.get(r.lane) as number;
      const ahead =
        d > myD ||
        (d === myD &&
          (r.finishTime < me.finishTime ||
            (r.finishTime === me.finishTime && r.lane < mine)));
      if (ahead) place++;
    }
  }

  const entry = result.input.entries.find((e) => e.lane === mine);
  const g = entry?.gadget ?? null;
  let gadget: HudGadget | null = null;
  if (g) {
    let used = 0;
    let running = 0;
    for (const e of result.events) {
      if (e.time > time) break;
      if (e.type === "gadgetFire" && e.lane === mine) {
        used++;
        running++;
      } else if (e.type === "gadgetEnd" && e.lane === mine) running--;
    }
    const active = running > 0;
    const idle = !result.input.track.sections.some((s) =>
      g.terrains.includes(sectionType(s.kind).terrain),
    );
    gadget = { uses: g.uses, used, active, idle };
  }

  const racers = result.input.entries.map((e) => ({
    lane: e.lane,
    colour: e.critter.colour,
    speciesId: e.critter.speciesId,
    frac: Math.min(
      1,
      Math.max(0, (dist.get(e.lane) ?? 0) / result.trackLength),
    ),
    mine: e.lane === mine,
  }));

  return {
    place,
    finished,
    gadget,
    racers,
    sections: hudSections(result),
  };
}

export function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
}
