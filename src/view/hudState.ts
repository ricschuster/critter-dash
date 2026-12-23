/** Pure race HUD state: what to show at a race time. No DOM, no Three.js. */

import { finalFrom, perfectSpots, type SpotKind } from "../core/cheers";
import { findSpecies } from "../core/critters";
import type { Tier } from "../core/gadgets";
import { sectionType } from "../core/sections";
import { GADGET_FEST, positionAt, racerFor } from "../core/simulation";
import type { RaceResult, SectionKind, Worn } from "../core/types";
import { raceOrder } from "./family";
import { photoSpan } from "./photoFinish";
import { friendFor, sectionAt, type TeamSlot, teamRow } from "./relay";
import { rivalToWatch } from "./rival";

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
  wear?: Worn | undefined;
  /** Distance along the track, 0 to 1. */
  frac: number;
  mine: boolean;
  /** Family race: the player's colour round the face. */
  ring?: string | undefined;
}

/** Someone of the family, for the race and on their cheer button. */
export interface HudPlayer {
  lane: number;
  colour: string;
  name: string;
}

/** How one of the family is doing; they come in race order. */
export interface FamilyFace extends HudPlayer {
  /** Among all six. */
  place: number;
  home: boolean;
}

export interface HudSection {
  kind: SectionKind;
  frac0: number;
  frac1: number;
}

/** The rival to watch: its face comes from the racer in this lane. */
export interface HudRival {
  lane: number;
  ahead: boolean;
  /** Seconds between you. */
  gap: number;
  /** As good as side by side. */
  neck: boolean;
}

/** Your quirk under way, for the bubble with its name. */
export interface HudQuirk {
  name: string;
  helpful: boolean;
  time: number;
}

/** A stretch of the strip where a dash is perfect. */
export interface HudSpot {
  kind: SpotKind;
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
  /** Null before "Go!" and once you are home. */
  rival: HudRival | null;
  /** You have just crossed the line in a photo finish. */
  photo: boolean;
  quirk: HudQuirk | null;
  /** Your relay team, the racing friend lit; null without a team. */
  team: TeamSlot[] | null;
}

/** Side by side below this many seconds, and until this many again. */
const NECK_IN = 0.2;
const NECK_OUT = 0.3;
/** Seconds the name of a quirk shows. */
const QUIRK_SHOWS = 1.7;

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

/** Where a spot of the track is on the strip, whose blocks go by time. */
export function stripFrac(result: RaceResult, dist: number): number {
  const { sectionStarts, trackLength } = result;
  const secs = result.input.track.sections;
  const total = secs.reduce((s, x) => s + x.refSeconds, 0) || 1;
  let before = 0;
  for (const [i, s] of secs.entries()) {
    const start = sectionStarts[i] as number;
    const end = sectionStarts[i + 1] ?? trackLength;
    if (dist < end || i === secs.length - 1) {
      const u = Math.min(1, Math.max(0, (dist - start) / (end - start)));
      return Math.min(1, (before + u * s.refSeconds) / total);
    }
    before += s.refSeconds;
  }
  return 1;
}

export function hudSpots(result: RaceResult): HudSpot[] {
  return perfectSpots(result.input.track).map((s) => ({
    kind: s.kind,
    frac0: stripFrac(result, s.from),
    frac1: stripFrac(result, s.to),
  }));
}

/** Where on the strip the last stretch begins. */
export const hudFinal = (result: RaceResult): number =>
  stripFrac(result, finalFrom(result.input.track));

/** Your latest quirk while its name shows. */
function quirkAt(
  result: RaceResult,
  mine: number,
  time: number,
): HudQuirk | null {
  let latest: HudQuirk | null = null;
  if (time <= 0) return null;
  for (const e of result.events) {
    if (e.time > time) break;
    if (e.type !== "quirk" || e.lane !== mine) continue;
    if (time - e.time > QUIRK_SHOWS) continue;
    const kind = result.input.track.sections[e.sectionIndex]?.kind;
    const entry = result.input.entries.find((x) => x.lane === mine);
    const who =
      (kind && entry?.team?.[sectionType(kind).terrain]) ?? entry?.critter;
    const quirk = findSpecies(who?.speciesId ?? "")?.quirks.find(
      (q) => q.id === e.quirkId,
    );
    if (quirk) latest = { name: quirk.name, helpful: e.helpful, time: e.time };
  }
  return latest;
}

export function hudState(
  result: RaceResult,
  mine: number,
  time: number,
  players: readonly { lane: number; colour: string }[] = [],
  /** You were neck and neck until now. */
  wasNeck = false,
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
      wear: friend.wear,
      frac: stripFrac(result, dist.get(e.lane) ?? 0),
      // Nobody is "you" in a family race.
      mine: e.lane === mine && !ring,
      ...(ring ? { ring } : {}),
    };
  });

  const near = rivalToWatch(result, mine, time);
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
      neck: near.seconds < (wasNeck ? NECK_OUT : NECK_IN),
    },
    quirk: finished ? null : quirkAt(result, mine, time),
    photo: finished && photoSpan(result, mine) !== null,
    team: entry ? teamRow(entry, terrainOf(mine)) : null,
  };
}

/** The family in race order. */
export function familyRow(
  result: RaceResult,
  players: readonly HudPlayer[],
  time: number,
): FamilyFace[] {
  const all = result.racers.map((r) => r.lane);
  return raceOrder(result, all, time).flatMap((lane, i) => {
    const player = players.find((p) => p.lane === lane);
    const home = time >= racerFor(result, lane).finishTime;
    return player ? [{ ...player, place: i + 1, home }] : [];
  });
}

export function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10 > 3 ? 0 : n % 10]}`;
}
