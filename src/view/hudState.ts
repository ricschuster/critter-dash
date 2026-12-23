/** Pure race HUD state: what to show at a race time. No DOM, no Three.js. */

import type { Tier } from "../core/gadgets";
import { sectionType } from "../core/sections";
import { GADGET_FEST, positionAt } from "../core/simulation";
import type { RaceResult, SectionKind } from "../core/types";
import { photoSpan } from "./photoFinish";
import { friendFor, sectionAt, type TeamSlot, teamRow } from "./relay";
import { nearestRival } from "./rival";

export interface HudGadget {
  id: string;
  tier: Tier;
  /** Speed boost in percent. */
  boost: number;
  /** Uses the gadget has in total. */
  uses: number;
  /** Uses started by now. */
  used: number;
  /** True while a use runs. */
  active: boolean;
  /** Share of the running use still to come, 1 to 0; 0 when none runs. */
  left: number;
  /** True when no section of the track suits the gadget (dimmed card). */
  idle: boolean;
}

export interface HudRacer {
  lane: number;
  colour: string;
  speciesId: string;
  hat?: string | undefined;
  /** Distance along the track, 0 to 1. */
  frac: number;
  mine: boolean;
  /** Family race: the player's colour round the face. */
  ring?: string | undefined;
}

export interface HudSection {
  kind: SectionKind;
  frac0: number;
  frac1: number;
}

/** The nearest rival: its face comes from the racer in this lane. */
export interface HudRival {
  lane: number;
  ahead: boolean;
  /** Seconds between you. */
  gap: number;
}

export interface HudState {
  /** 1 to 6. */
  place: number;
  /** True once your critter has crossed the line. */
  finished: boolean;
  gadget: HudGadget | null;
  racers: HudRacer[];
  sections: HudSection[];
  /** Null before "Go!" and once you are home. */
  rival: HudRival | null;
  /** You have just crossed the line in a photo finish. */
  photo: boolean;
  /** Your relay team, the racing friend lit; null without a team. */
  team: TeamSlot[] | null;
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
  players: readonly { lane: number; colour: string }[] = [],
  /** The rival's lane shown until now (see nearestRival). */
  keep: number | null = null,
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
    let firedAt = 0;
    let endsAt = 0;
    for (const e of result.events) {
      if (e.type !== "gadgetFire" && e.type !== "gadgetEnd") continue;
      if (e.lane !== mine) continue;
      if (e.time > time) {
        // The first one still to come ends the use that runs now.
        endsAt = e.time;
        break;
      }
      if (e.type === "gadgetFire") {
        used++;
        running++;
        firedAt = e.time;
      } else running--;
    }
    const active = running > 0;
    const left =
      active && endsAt > firedAt ? (endsAt - time) / (endsAt - firedAt) : 0;
    const idle = !result.input.track.sections.some((s) =>
      g.terrains.includes(sectionType(s.kind).terrain),
    );
    gadget = {
      id: g.id,
      tier: g.tier,
      boost: Math.round(
        g.boost * 100 * (result.input.rule === "gadget-fest" ? GADGET_FEST : 1),
      ),
      uses: g.uses,
      used,
      active,
      left,
      idle,
    };
  }

  const terrainOf = (lane: number) => {
    const s = result.input.track.sections[sectionAt(result, lane, time)];
    return sectionType(s?.kind ?? "run").terrain;
  };
  const racers = result.input.entries.map((e): HudRacer => {
    // In a relay the face is that of the friend who races now.
    const friend = e.team ? friendFor(e, terrainOf(e.lane)) : e.critter;
    const ring = players.find((p) => p.lane === e.lane)?.colour;
    return {
      lane: e.lane,
      colour: friend.colour,
      speciesId: friend.speciesId,
      hat: friend.hat,
      frac: Math.min(
        1,
        Math.max(0, (dist.get(e.lane) ?? 0) / result.trackLength),
      ),
      mine: e.lane === mine,
      ...(ring ? { ring } : {}),
    };
  });

  const near = nearestRival(result, mine, time, keep);
  return {
    place,
    finished,
    gadget,
    racers,
    sections: hudSections(result),
    rival: near && {
      lane: near.lane,
      ahead: near.metres > 0,
      gap: near.seconds,
    },
    photo: finished && photoSpan(result, mine) !== null,
    team: entry ? teamRow(entry, terrainOf(mine)) : null,
  };
}

export function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
}
