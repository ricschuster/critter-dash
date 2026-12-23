/** Plays a RaceResult back: places and poses every critter each frame. */
import { type Camera, Group, Vector3 } from "three";
import { positionAt, racerFor } from "../core/simulation";
import type { Critter, Entry, RaceEvent, RaceResult } from "../core/types";
import type { Focus } from "./cameraDirector";
import {
  CRITTER_TOP,
  type CritterModel,
  createCritterModel,
  createMarker,
} from "./critterModels";
import type { Effects } from "./effects";
import { stackUp } from "./family";
import {
  createGadgetModel,
  createSpeedLines,
  type GadgetModel,
  type SpeedLines,
  TIER_COLOURS,
} from "./gadgetModels";
import { createNameTag, type NameTag, TAG_HEIGHT } from "./nameTag";
import { createQuirkPlayer, type QuirkPlayer } from "./quirks";
import {
  arriving,
  friendKey,
  friendsOf,
  type Leg,
  leaving,
  legIndex,
  relayLegs,
} from "./relay";
import { nearestRival } from "./rival";
import { laneX, type Phase, type TrackPath } from "./trackPath";

/** Seconds the finished racers stay on screen before the race counts as done. */
export const FINISH_HOLD = 1.5;

/** A quirk this recent still shows when the race clock is frozen. */
const FROZEN_QUIRK = 1.4;
/** A swap this recent still gets its hop and sparkle. */
const HOP_REACT = 0.3;

type ShowEvent = Extract<RaceEvent, { type: "gadgetFire" | "quirk" | "cheer" }>;

function showEvents(result: RaceResult | null): ShowEvent[] {
  return (result?.events ?? []).filter(
    (e): e is ShowEvent =>
      e.type === "gadgetFire" || e.type === "quirk" || e.type === "cheer",
  );
}

/** Colour of the burst at a cheer dash. */
const DASH_COLOUR = 0xff7fb0;
/** Seconds between two hops for your cheering. */
const PERK_EVERY = 0.8;

/** How far to the side the friend who has done its part steps (metres). */
const ASIDE = 0.65;
/** How far before the edge it stops. */
const BEFORE_EDGE = 0.4;
/**
 * Where the rest of your team cheers, x and z from you: a row beyond the
 * finish line, as the race camera sees it.
 */
const CHEERS: readonly (readonly [number, number])[] = [
  [-2, -0.4],
  [-0.9, -1.45],
  [0.3, -2.4],
];
/** Seconds between one friend's cheer and the next one's. */
const CHEER_STEP = 0.2;
/** Height of a name tag above its arrow's tip, in the arrow's units. */
const TAG_Y = 1.2;
/** A name tag is never lower than this on screen (CSS pixels). */
const TAG_MIN_PX = 18;

/** One critter of a lane: the only one, or one friend of a relay team. */
interface Member {
  key: string;
  critter: Critter;
  model: CritterModel;
  quirks: QuirkPlayer;
  /** Has begun its wave or its cheer. */
  greeted: boolean;
}

interface Lane {
  /** Sits where the racer is. */
  root: Group;
  /** Everyone who races in this lane; only those on screen are visible. */
  members: Member[];
  active: Member;
  legs: Leg[];
}

/** A family player, with the arrow and name over their critter. */
export interface PlayerMark {
  lane: number;
  name: string;
  colour: string;
}

interface Mark {
  lane: number;
  arrow: ReturnType<typeof createMarker>;
  tag: NameTag;
  /** How far the tag is pushed up to stay clear of the others. */
  lift: number;
}

/** What a critter wears in this race. */
interface Kit {
  id: string;
  gadget: GadgetModel;
  lines: SpeedLines;
  colour: number;
  /** Who wears it now. */
  on: CritterModel | null;
}

const spot = new Vector3();

function segmentAt(result: RaceResult, lane: number, t: number) {
  const racer = racerFor(result, lane);
  if (t <= 0 || t >= racer.finishTime) return undefined;
  return racer.segments.find((s) => t >= s.startTime && t < s.endTime);
}

export class RacePlayer {
  readonly group = new Group();
  /** Playback speed; fixed at 1 in M1 (design note, "Playback clock"). */
  rate = 1;
  time = 0;
  /** While true the race clock stays put (the start countdown). */
  hold = false;
  /** Where your critter is, for the camera and the sun. */
  readonly focus: Focus = { x: 0, y: 0, z: 0, dist: 0 };
  /** The rival nearest to you, for the camera; null when there is none. */
  rival: Focus | null = null;
  /** Path phase under your critter, for sound triggers. */
  phase: Phase = "run";

  private result: RaceResult | null = null;
  /** By lane number. */
  private readonly lanes: Lane[];
  /** The arrow over your critter. */
  readonly marker: ReturnType<typeof createMarker>;
  private readonly marks: Mark[] = [];
  /** Seconds since your gadget or a cheer dash last fired, on the clock of the picture. */
  sinceBoost = Number.POSITIVE_INFINITY;
  private clock = 0;
  private readonly phases: Phase[] = [];
  /** Who has crossed the line and cheered. */
  private readonly cheered = new Set<number>();
  /** Seconds since your own finish. */
  private sinceFinish = 0;
  private waves = 0;
  private readonly kits: (Kit | null)[] = [];
  /** Streaks behind you during a cheer dash. */
  private readonly dashLines = createSpeedLines("sunburst");
  private rivalLane: number | null = null;
  private perkedAt = Number.NEGATIVE_INFINITY;
  /** Gadget uses and quirks in time order, and how many have been shown. */
  private events: ShowEvent[] = [];
  private shown = 0;

  constructor(
    private readonly path: TrackPath,
    entries: readonly Pick<Entry, "critter" | "team" | "lane">[],
    private readonly mine: number,
    private readonly frozenAt: number | null,
    private readonly effects: Effects | null = null,
    players: readonly PlayerMark[] = [],
  ) {
    this.lanes = [...entries]
      .sort((a, b) => a.lane - b.lane)
      .map((entry) => {
        const root = new Group();
        this.group.add(root);
        // All of a team is made now, so that no swap has to wait for it.
        const members = friendsOf(entry).map((critter, i): Member => {
          const model = createCritterModel(critter);
          model.root.visible = i === 0;
          root.add(model.root);
          return {
            key: friendKey(critter),
            critter,
            model,
            quirks: createQuirkPlayer(model, effects),
            greeted: false,
          };
        });
        return { root, members, active: members[0] as Member, legs: [] };
      });
    const own = players.find((p) => p.lane === mine);
    this.marker = createMarker(own?.colour);
    this.lanes[mine]?.root.add(this.marker);
    for (const p of players) {
      const arrow = p.lane === mine ? this.marker : createMarker(p.colour);
      const tag = createNameTag(p.name, p.colour);
      tag.mesh.position.y = TAG_Y;
      arrow.add(tag.mesh);
      this.lanes[p.lane]?.root.add(arrow);
      this.marks.push({ lane: p.lane, arrow, tag, lift: 0 });
    }
    this.place(0);
  }

  /** How far above your arrow the boost bar has to float (arrow units). */
  get overheadLift(): number {
    const own = this.marks.find((m) => m.lane === this.mine);
    return own ? TAG_Y + own.lift + 0.65 : 1.05;
  }

  /**
   * Draws once with every friend of every team on screen, so that their shapes
   * are on the graphics card before the first swap.
   */
  warmUp(draw: () => void): void {
    if (this.lanes.every((l) => l.members.length === 1)) return;
    const all = this.lanes.flatMap((l) => l.members);
    const were = all.map((m) => m.model.root.visible);
    for (const m of all) m.model.root.visible = true;
    draw();
    all.forEach((m, i) => {
      m.model.root.visible = were[i] as boolean;
    });
  }

  dispose(): void {
    for (const m of this.marks) m.tag.dispose();
  }

  /** Puts everyone's gadget on, in lane order. */
  equip(entries: readonly Entry[]): void {
    this.lanes.forEach((lane, i) => {
      const gadget = entries.find((e) => e.lane === i)?.gadget ?? null;
      const old = this.kits[i];
      if (old?.id === gadget?.id) return;
      if (old) {
        old.on?.detach(old.gadget.slot);
        old.lines.object.removeFromParent();
      }
      this.kits[i] = null;
      if (!gadget) return;
      this.kits[i] = {
        id: gadget.id,
        gadget: createGadgetModel(gadget.id),
        lines: createSpeedLines(gadget.tier),
        colour: TIER_COLOURS[gadget.tier],
        on: null,
      };
      this.wear(i, lane.active.model);
    });
  }

  /** The gadget goes to whoever races. */
  private wear(lane: number, model: CritterModel): void {
    const kit = this.kits[lane];
    if (!kit || kit.on === model) return;
    kit.on?.detach(kit.gadget.slot);
    model.attach(kit.gadget.slot, kit.gadget.object);
    model.stage.add(kit.lines.object);
    kit.on = model;
  }

  setResult(result: RaceResult | null): void {
    this.result = result;
    if (result) this.equip(result.input.entries);
    this.lanes.forEach((lane, i) => {
      lane.legs = result ? relayLegs(result, i) : [];
      for (const m of lane.members) {
        m.quirks.stop();
        m.greeted = false;
      }
    });
    this.events = showEvents(result);
    this.shown = 0;
    this.rivalLane = null;
    this.phases.length = 0;
    this.cheered.clear();
    this.sinceBoost = Number.POSITIVE_INFINITY;
    this.waves = 0;
    this.effects?.clear();
    this.time = result && this.frozenAt !== null ? this.frozenAt : 0;
  }

  /**
   * The race under way, solved again with a cheer dash that starts now or later.
   * Up to now both are the same, so what has been shown is not shown again.
   */
  swapResult(result: RaceResult): void {
    this.result = result;
    this.events = showEvents(result);
    this.lanes.forEach((lane, i) => {
      lane.legs = relayLegs(result, i);
    });
  }

  /** Your critter hears you: a happy hop, not at every tap. */
  perk(): void {
    if (!this.result || this.clock - this.perkedAt < PERK_EVERY) return;
    // At home it is busy with its own party.
    if (this.time >= racerFor(this.result, this.mine).finishTime) return;
    this.perkedAt = this.clock;
    this.lanes[this.mine]?.active.model.react("hop");
  }

  /** True once every racer is over the line (never when the clock is frozen). */
  get finished(): boolean {
    if (!this.result || this.frozenAt !== null) return false;
    const last = Math.max(...this.result.racers.map((r) => r.finishTime));
    return this.time >= last + FINISH_HOLD;
  }

  update(dt: number, markerScale = 1): void {
    this.clock += dt;
    this.sinceBoost += dt;
    this.sinceFinish += dt;
    if (this.result && this.frozenAt === null && !this.hold)
      this.time += dt * this.rate;
    this.place(dt);
    // Never smaller than from the usual race distance. Smaller when several
    // arrows share the screen.
    const size = this.marks.length ? 0.5 : 0.62;
    const s = size * Math.max(1, markerScale);
    const stretch = 1 + 0.08 * Math.sin(this.clock * 8);
    const y =
      CRITTER_TOP + (0.12 + Math.abs(Math.sin(this.clock * 4)) * 0.18) * s;
    for (const arrow of this.marks.length
      ? this.marks.map((m) => m.arrow)
      : [this.marker]) {
      arrow.scale.set(s, s * stretch, s);
      arrow.position.y = y;
    }
  }

  /**
   * Turns the flat arrows to the camera; call it once the camera is placed.
   * `viewHeight` is the picture's height in CSS pixels.
   */
  face(camera: Camera, viewHeight = 800): void {
    this.marker.quaternion.copy(camera.quaternion);
    if (!this.marks.length) return;
    for (const m of this.marks) m.arrow.quaternion.copy(camera.quaternion);
    this.spreadTags(camera, viewHeight);
  }

  /** Pushes name tags up, where they would cover each other on screen. */
  private spreadTags(camera: Camera, viewHeight: number): void {
    camera.updateMatrixWorld();
    // CSS pixels of one unit at depth 1.
    const zoom = (camera.projectionMatrix.elements[5] as number) * viewHeight;
    const tags = this.marks.map((mark) => {
      mark.arrow.updateWorldMatrix(true, false);
      spot
        .set(0, TAG_Y, 0)
        .applyMatrix4(mark.arrow.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse);
      // Sizes and places as they appear on screen: divided by the depth.
      const depth = Math.max(1, -spot.z);
      const s = mark.arrow.scale.x;
      // Grown where it would be too small to read (a phone on its side).
      const px = (TAG_HEIGHT * s * zoom) / 2 / depth;
      const grow = Math.max(1, TAG_MIN_PX / px);
      mark.tag.mesh.scale.setScalar(grow);
      return {
        mark,
        depth,
        s,
        x: spot.x / depth,
        y: spot.y / depth,
        w: (mark.tag.width * grow * s * 1.04) / depth,
        h: (TAG_HEIGHT * grow * s * 1.08) / depth,
        base: TAG_Y + ((grow - 1) * TAG_HEIGHT) / 2,
      };
    });
    // Yours stays where it is; then from the bottom of the screen up.
    tags.sort(
      (a, b) =>
        Number(b.mark.lane === this.mine) - Number(a.mark.lane === this.mine) ||
        a.y - b.y,
    );
    stackUp(tags).forEach((dy, i) => {
      const t = tags[i] as (typeof tags)[number];
      const want = (dy * t.depth) / t.s;
      t.mark.lift += (want - t.mark.lift) * 0.35;
      t.mark.tag.mesh.position.y = t.base + t.mark.lift;
    });
  }

  /** Hide rivals closer than `near` metres to the camera (never your own). */
  hideNear(camera: Vector3, near: number): void {
    this.lanes.forEach(({ root }, lane) => {
      root.visible =
        lane === this.mine ||
        root.position.distanceToSquared(camera) >= near * near;
    });
  }

  private place(dt: number): void {
    this.lanes.forEach((lane, i) => {
      const dist = this.result ? positionAt(this.result, i, this.time) : 0;
      const p = this.path.pointAt(dist);
      const segment = this.result && segmentAt(this.result, i, this.time);
      const speed = segment?.speed ?? 0;
      lane.root.position.set(laneX(i), p.y, p.z);

      const at = legIndex(lane.legs, this.time);
      const leg = lane.legs[at];
      const next = leg
        ? (lane.members.find((m) => m.key === friendKey(leg.critter)) as Member)
        : (lane.members[0] as Member);
      const age =
        leg && at > 0 ? this.time - leg.time : Number.POSITIVE_INFINITY;
      if (next !== lane.active) this.takeOver(i, lane, next, age);
      for (const m of lane.members) m.model.root.visible = false;

      const { model } = lane.active;
      const hop = arriving(age);
      model.root.visible = true;
      model.root.position.set(0, hop.up, 0);
      model.root.scale.setScalar(hop.scale);
      this.wear(i, model);
      const kit = this.kits[i];
      if (kit) {
        const on = segment?.gadgetActive ?? false;
        kit.gadget.setActive(on);
        kit.gadget.update(dt);
        kit.lines.update(dt, on);
      }
      if (i === this.mine) {
        const lines = this.dashLines;
        if (lines.object.parent !== model.stage) model.stage.add(lines.object);
        lines.update(dt, segment?.cheering ?? false);
      }
      model.update(dt, p.phase, p.pitch, speed);
      lane.active.quirks.update(dt);
      this.leavers(lane, at, i, dt);
      this.cheerers(lane, i, dt);

      const mud = p.kind === "run" && this.result?.input.rule === "mud";
      this.play(i, p.phase, speed, dt, lane.root.position, mud);
      if (i === this.mine) {
        this.focus.x = laneX(i);
        this.focus.y = p.y;
        this.focus.z = p.z;
        this.focus.dist = dist;
        this.phase = p.phase;
      }
    });
    this.followRival();
    this.showEvents();
  }

  private followRival(): void {
    const near =
      this.result &&
      nearestRival(this.result, this.mine, this.time, this.rivalLane);
    this.rivalLane = near?.lane ?? null;
    const p = near && this.lanes[near.lane]?.root.position;
    this.rival = p
      ? { x: p.x, y: p.y, z: p.z, dist: this.focus.dist + near.metres }
      : null;
  }

  /** The next friend hops in. */
  private takeOver(i: number, lane: Lane, next: Member, age: number): void {
    lane.active.quirks.stop();
    lane.active.greeted = false;
    lane.active = next;
    next.greeted = false;
    // Not after a jump of the clock, only at the moment itself.
    if (age > HOP_REACT) return;
    next.model.react("hop");
    if (i !== this.mine) return;
    const p = lane.root.position;
    this.effects?.burst("sparkle", { x: p.x, y: p.y + 1, z: p.z }, 30);
  }

  /** Friends who have done their part wave beside the edge, then go. */
  private leavers(lane: Lane, at: number, i: number, dt: number): void {
    for (let j = 0; j < at; j++) {
      const leg = lane.legs[j] as Leg;
      const after = lane.legs[j + 1] as Leg;
      const look = leaving(this.time - after.time);
      if (!look) continue;
      const m = lane.members.find((x) => x.key === friendKey(leg.critter));
      if (!m || m === lane.active) continue;
      if (!m.greeted) {
        m.greeted = true;
        m.model.react("celebrate");
      }
      const p = this.path.pointAt(after.dist - BEFORE_EDGE);
      const root = lane.root.position;
      // Toward the middle of the track from the outer right lanes.
      const side = i < this.lanes.length - 1 ? 1 : -1;
      m.model.root.visible = true;
      m.model.root.position.set(
        side * ASIDE * look.side,
        p.y - root.y,
        p.z - root.z,
      );
      m.model.root.scale.setScalar(look.scale);
      m.model.update(dt, p.phase === "swim" ? "swim" : "run", 0, 0);
    }
  }

  /** Your whole team cheers at the finish. */
  private cheerers(lane: Lane, i: number, dt: number): void {
    if (!this.result || i !== this.mine || lane.members.length === 1) return;
    const since = this.time - racerFor(this.result, i).finishTime;
    if (since < 0) return;
    const rest = lane.members.filter((m) => m !== lane.active);
    rest.forEach((m, k) => {
      const [x, z] = CHEERS[k % CHEERS.length] as readonly [number, number];
      const wait = since - (k + 1) * CHEER_STEP;
      if (wait < 0) return;
      if (!m.greeted) {
        m.greeted = true;
        m.model.react("celebrate");
      }
      const pop = arriving(wait);
      m.model.root.visible = true;
      m.model.root.position.set(x, pop.up, z);
      m.model.root.scale.setScalar(pop.scale * 0.82);
      m.model.update(dt, "run", 0, 0);
    });
  }

  /** Starts the boosts and jokes whose moment has come. */
  private showEvents(): void {
    // Nothing happens during the countdown, even what starts at 0.
    if (this.time <= 0) return;
    for (
      let e = this.events[this.shown];
      e && this.time >= e.time;
      e = this.events[this.shown]
    ) {
      this.shown++;
      const old = this.frozenAt !== null && this.time - e.time > FROZEN_QUIRK;
      if (old) continue;
      if (e.type === "quirk") this.lanes[e.lane]?.active.quirks.play(e.quirkId);
      else if (e.type === "cheer") this.dash(e.lane);
      else this.boost(e.lane);
    }
  }

  /** A burst in the colour of the gadget's tier. */
  private boost(lane: number): void {
    const root = this.lanes[lane]?.root.position;
    const kit = this.kits[lane];
    if (!root || !kit) return;
    if (lane === this.mine) this.sinceBoost = 0;
    this.effects?.burst(
      "sparkle",
      { x: root.x, y: root.y + 0.9, z: root.z + 0.3 },
      lane === this.mine ? 24 : 12,
      kit.colour,
    );
  }

  /** Off it goes: a leap, a burst of pink and gold, a push of the camera. */
  private dash(lane: number): void {
    const l = this.lanes[lane];
    if (!l) return;
    if (lane === this.mine) this.sinceBoost = 0;
    this.perkedAt = this.clock;
    l.active.model.react("leap");
    const p = l.root.position;
    const at = { x: p.x, y: p.y + 0.9, z: p.z + 0.3 };
    this.effects?.burst("sparkle", at, 22, DASH_COLOUR);
    this.effects?.burst("sparkle", at, 14);
  }

  /** Dust, splashes, wakes and your finish confetti. */
  private play(
    lane: number,
    phase: Phase,
    speed: number,
    dt: number,
    root: Vector3,
    mud: boolean,
  ): void {
    const fx = this.effects;
    if (!fx || !this.result) return;
    const was = this.phases[lane];
    this.phases[lane] = phase;
    // Just behind the critter, at its feet or the water line.
    const p = { x: root.x, y: root.y + 0.15, z: root.z + 0.7 };
    if (phase === "swim") {
      if (was !== undefined && was !== "swim")
        fx.burst("splash", { x: root.x, y: root.y, z: root.z - 0.4 });
      if (speed > 0) {
        fx.trail("bubbles", p, dt);
        fx.trail("splash", p, dt * 0.6);
      }
    } else if (phase === "run") {
      const kind = mud ? "mud" : "dust";
      if (speed > 0) fx.trail(kind, p, dt);
      if (was === "glide") fx.burst(kind, p);
    }
    this.celebrate(lane, root);
  }

  /** Everyone is glad to be home; you get the confetti, in three waves. */
  private celebrate(lane: number, root: Vector3): void {
    const fx = this.effects;
    if (!fx || !this.result) return;
    const { finishTime, place } = racerFor(this.result, lane);
    if (this.time < finishTime) return;
    const mine = lane === this.mine;
    if (!this.cheered.has(lane)) {
      this.cheered.add(lane);
      this.lanes[lane]?.active.model.react(
        mine || place <= 3 ? "celebrate" : "hop",
      );
      if (mine) this.sinceFinish = 0;
    }
    if (!mine || this.waves > 2 || this.sinceFinish < this.waves * 0.55) return;
    if (this.waves === 0)
      fx.burst("confetti", { x: root.x, y: root.y + 1.5, z: root.z });
    for (const s of [-1, 1])
      fx.burst("confetti", { x: s * 5.4, y: root.y + 3, z: root.z }, 60);
    this.waves++;
  }
}
