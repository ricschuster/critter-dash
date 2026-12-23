/** Plays a RaceResult back: places and poses every critter each frame. */
import { type Camera, Group, type MeshBasicMaterial, Vector3 } from "three";
import { CHEER_MAX } from "../core/cheers";
import { positionAt, racerFor } from "../core/simulation";
import type {
  CheerEvent,
  Critter,
  Entry,
  RaceEvent,
  RaceResult,
} from "../core/types";
import { isCalm } from "./calm";
import type { Focus } from "./cameraDirector";
import { KICK_POWER } from "./cameraKick";
import { createPusher } from "./cameraPush";
import {
  CRITTER_MID,
  CRITTER_TOP,
  type CritterModel,
  createCritterModel,
  createMarker,
} from "./critterModels";
import { type Effects, friendTrail } from "./effects";
import { bestLane, raceOrder, stackUp } from "./family";
import { inTheWay, runOn, runOut } from "./finishSwing";
import {
  createGadgetModel,
  createSpeedLines,
  type GadgetModel,
  type SpeedLines,
  TIER_COLOURS,
} from "./gadgetModels";
import { createNameTag, GOLD_PLATE, type NameTag, TAG_HEIGHT } from "./nameTag";
import { createPassWatch, type Pass, type PassWatch } from "./passes";
import { createQuirkPlayer, type QuirkPlayer } from "./quirks";
import type { Rival } from "./raceCamera";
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
/** How much bigger the leap of a dash is than a quirk's plain one. */
const DASH_LEAP = 1.5;
/** Rivals this near look round at a critter that dashes (metres). */
const PEEK_WITHIN = 11;
/** The arrow goes this long after "Go!" (race seconds). */
const ARROW_UNTIL = 3;
/** It is back while a rival is this near, and until it is that far (metres). */
const ARROW_IN = 1.9;
const ARROW_OUT = 2.7;
/**
 * On a wall, where all are close together, a rival, its gadget and its jokes
 * are this much smaller, so that yours stands out.
 */
const ON_WALL = { critter: 0.14, gadget: 0.22, joke: 0.35 };
/** A giant is no larger than this there, or it would hide who climbs beside it. */
const GIANT_ON_WALL = 1.25;
/** Seconds to shrink and to grow back. */
const WALL_TAU = 0.25;
/** Yours is this much larger in a quirk or a dash. */
const PUFFED_UP = 0.18;
/** Seconds from one cheer at the finish to the next. */
const PARTY_EVERY = 1.9;
/** The last stretch: this many metres before the line. */
const LAST_METRES = 24;
/** How fast its legs go when it runs on for the close-up (m/s). */
const RUN_ON_SPEED = 5;
/** In the close-up no head, at this height, is this near to the camera. */
const HEADS = 2.4;
const HEAD_ROOM = 4.2;
/** Seconds the crowd stays wild, and how long a tap keeps it hopping. */
const GLEE = 2.2;
const TAP_GLEE = 0.9;
/** A Final Dash: how much more of everything, and more again for each spark. */
const FINAL_BIG = 1.3;
const SPARK_BIG = 0.25;
/** Trails of a family's dashes, which often run side by side. */
const FAMILY_TRAIL = 0.7;

/** Hearts over each of the family for a tap. */
const HEARTS = 4;

/** How far to the side the friend who has done its part steps (metres). */
const ASIDE = 0.65;
/** How far before the edge it stops. */
const BEFORE_EDGE = 0.4;
/**
 * Where the rest of your team cheers, x and z from you: beside and behind, as
 * the camera of the close-up passes on the other side and ends in front.
 */
const CHEERS: readonly (readonly [number, number])[] = [
  [-1.7, -0.3],
  [-2.2, 1.1],
  [-0.7, 1.7],
];
/** Seconds between one friend's cheer and the next one's. */
const CHEER_STEP = 0.2;
/** Height of a name tag above its arrow's tip, in the arrow's units. */
const TAG_Y = 1.2;
/** The golden name is larger than the names of a family. */
const PLATE_SIZE = 1.25;
/** A name tag is never lower than this on screen (CSS pixels). */
const TAG_MIN_PX = 18;
/** And on a tablet, which is held further off: from this short side on. */
const TAG_TABLET = { from: 600, px: 25 };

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
  /** How large they are drawn; 1 but in some events. */
  size: number;
  /** 1 on a wall, eased; always 0 for you and the family. */
  wall: number;
}

/** How a critter with someone to cheer for it looks in a dash. */
interface DashLook {
  /** Streaks behind it. */
  lines: SpeedLines;
  trail: Group;
  /** Sparkles in golden colours: a perfect or a Final Dash. */
  golden: boolean;
  /** How much of everything; 1 for a usual dash. */
  size: number;
  /** Until when it is puffed up, and how much it is now. */
  bigUntil: number;
  big: number;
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
  /** Where your critter is, or the first of the family: for camera and sun. */
  readonly focus: Focus = { x: 0, y: 0, z: 0, dist: 0 };
  /** The rival nearest to you, for the camera; null when there is none. */
  rival: Rival | null = null;
  /** The family in race order, for the camera; empty without one. */
  family: Focus[] = [];
  /** Path phase under your critter, for sound triggers. */
  phase: Phase = "run";

  private result: RaceResult | null = null;
  /** By lane number. */
  private readonly lanes: Lane[];
  /** The arrow over your critter. */
  readonly marker: ReturnType<typeof createMarker>;
  private readonly marks: Mark[] = [];
  /** The golden name of a best friend; it comes and goes with the arrow. */
  private plate: NameTag | null = null;
  /** Seconds since your gadget or a cheer dash last fired, on the clock of the picture. */
  sinceBoost = Number.POSITIVE_INFINITY;
  /** How hard that kicked. */
  boostPower = 1;
  /** Push-ins of the camera for your big moments. */
  readonly pusher = createPusher();
  /** You passed someone, or were passed, in this frame. */
  pass: Pass | null = null;
  private passes: PassWatch;
  /** 1 while the arrow shows, eased. */
  private arrow = 1;
  private confusing = false;
  /** Rivals of your critter's own species: then the arrow stays. */
  private readonly alike: boolean;
  private gleeUntil = 0;
  /** When yours cheers again after the line. */
  private partyAt = 0;
  private parties = 0;
  private clock = 0;
  private readonly phases: Phase[] = [];
  /** Who has crossed the line and cheered. */
  private readonly cheered = new Set<number>();
  /** Seconds since your own finish. */
  private sinceFinish = 0;
  private waves = 0;
  private readonly kits: (Kit | null)[] = [];
  /** By lane: yours, or all of the family's. */
  private readonly dashLooks = new Map<number, DashLook>();
  private rivalLane: number | null = null;
  /** In a family race nobody is "you": the lane of the first of them now. */
  private lead: number;
  /** Who has the party at the finish: you, or the best of the family. */
  private star: number;
  /** Whom the close-up at the finish is for, and since when (seconds). */
  private hero: { lane: number; since: number } | null = null;
  /** When each last hopped for a cheer, by lane. */
  private readonly perkedAt = new Map<number, number>();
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
    this.passes = createPassWatch(mine);
    this.lead = this.star = mine;
    for (const lane of players.length ? players.map((p) => p.lane) : [mine]) {
      const lines = createSpeedLines("sunburst");
      const trail = new Group();
      trail.scale.set(1.35, 1.35, 1.9);
      trail.add(lines.object);
      const calm = { golden: false, size: 1, bigUntil: 0, big: 0 };
      this.dashLooks.set(lane, { lines, trail, ...calm });
    }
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
        return {
          root,
          members,
          active: members[0] as Member,
          legs: [],
          size: entry.critter.size ?? 1,
          wall: 0,
        };
      });
    const own = players.find((p) => p.lane === mine);
    this.marker = createMarker(own?.colour);
    this.lanes[mine]?.root.add(this.marker);
    for (const p of players) {
      const arrow = p.lane === mine ? this.marker : createMarker(p.colour);
      const tag = createNameTag(
        p.name,
        p.colour,
        this.critterOf(p.lane)?.looks?.includes("plate"),
      );
      tag.mesh.position.y = TAG_Y;
      arrow.add(tag.mesh);
      this.lanes[p.lane]?.root.add(arrow);
      this.marks.push({ lane: p.lane, arrow, tag, lift: 0 });
    }
    const star = this.critterOf(mine);
    if (star?.looks?.includes("plate") && players.length === 0) {
      this.plate = createNameTag(star.name, GOLD_PLATE, true);
      this.lanes[mine]?.root.add(this.plate.mesh);
    }
    this.alike =
      star !== undefined &&
      this.lanes.some(
        (_, i) => i !== mine && this.critterOf(i)?.speciesId === star.speciesId,
      );
    this.place(0);
  }

  /** How large the largest of all is drawn: below 1 all are small. */
  get fieldSize(): number {
    return Math.max(...this.lanes.map((l) => l.size));
  }

  /** How large the critter of a lane is drawn. */
  sizeOf(lane: number): number {
    return this.lanes[lane]?.size ?? 1;
  }

  /** The critter of a lane, unless it is a team. */
  private critterOf(lane: number): Critter | undefined {
    const members = this.lanes[lane]?.members;
    return members?.length === 1 ? members[0]?.critter : undefined;
  }

  /** How far above your arrow's tip a bubble has to float (arrow units). */
  get overheadLift(): number {
    const own = this.marks.find((m) => m.lane === this.lead);
    if (own) return TAG_Y + own.lift + 0.65;
    return 0.1 + (this.plate ? 1.6 : 1) * this.arrow;
  }

  /** A spot just over your critter's head, wherever its jump takes it. */
  headTop(out: Vector3): Vector3 {
    const model = (this.lanes[this.lead] as Lane).active.model;
    const own = this.marks.find((m) => m.lane === this.lead);
    (own?.arrow ?? this.marker).localToWorld(out.set(0, this.overheadLift, 0));
    const { y } = out;
    model.head.getWorldPosition(out);
    out.y = Math.max(y, out.y + 0.9);
    return out;
  }

  /** 1 while the crowd goes wild. */
  get glee(): number {
    return Math.min(1, Math.max(0, this.gleeUntil - this.clock) * 2);
  }

  /** Where the critter of a lane stands now. */
  spotOf(lane: number): Vector3 {
    return (this.lanes[lane] as Lane).root.position;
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
    this.plate?.dispose();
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
    this.lead = this.mine;
    this.star =
      this.marks.length && result ? bestLane(result, this.ours) : this.mine;
    this.events = showEvents(result);
    this.shown = 0;
    this.rivalLane = null;
    this.hero = null;
    for (const m of this.marks) m.arrow.visible = true;
    this.phases.length = 0;
    this.cheered.clear();
    this.sinceBoost = Number.POSITIVE_INFINITY;
    this.passes = createPassWatch(this.mine);
    this.pass = null;
    this.pusher.reset();
    this.arrow = 1;
    this.confusing = false;
    this.gleeUntil = 0;
    for (const look of this.dashLooks.values()) look.bigUntil = look.big = 0;
    this.parties = 0;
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
    if (this.marks.length) this.star = bestLane(result, this.ours);
    this.events = showEvents(result);
    this.lanes.forEach((lane, i) => {
      lane.legs = relayLegs(result, i);
    });
  }

  /**
   * Your critter, that of one player, or all of the family hears you: a happy
   * hop, not at every tap.
   */
  perk(only?: number): void {
    if (!this.result) return;
    const { result, time } = this;
    const glad = (only === undefined ? this.ours : [only]).filter(
      (l) =>
        this.clock - (this.perkedAt.get(l) ?? -PERK_EVERY) >= PERK_EVERY &&
        // At home it is busy with its own party.
        (l !== this.star || time < racerFor(result, l).finishTime),
    );
    if (!glad.length) return;
    for (const lane of glad) this.perkedAt.set(lane, this.clock);
    this.gleeUntil = Math.max(this.gleeUntil, this.clock + TAP_GLEE);
    for (const lane of glad) {
      const active = this.lanes[lane]?.active;
      if (!active?.quirks.playing || !this.marks.length)
        active?.model.react("hop");
      if (!this.marks.length) continue;
      const { x, y, z } = this.spotOf(lane);
      const top = y + CRITTER_TOP * this.sizeOf(lane);
      this.effects?.burst("hearts", { x, y: top, z }, HEARTS);
    }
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
    this.follow(dt);
    // Never smaller than from the usual race distance. Smaller when several
    // arrows share the screen.
    const size = this.marks.length ? 0.5 : 0.62;
    const s = size * Math.max(1, markerScale);
    const stretch = 1 + 0.08 * Math.sin(this.clock * 8);
    // Families race without events, so all of theirs have the usual size.
    const y =
      CRITTER_TOP * this.sizeOf(this.mine) +
      (0.12 + Math.abs(Math.sin(this.clock * 4)) * 0.18) * s;
    for (const arrow of this.marks.length
      ? this.marks.map((m) => m.arrow)
      : [this.marker]) {
      arrow.scale.set(s, s * stretch, s);
      arrow.position.y = y;
    }
    if (this.plate) {
      const { mesh } = this.plate;
      mesh.position.y = y + TAG_Y * s;
      mesh.scale.setScalar(s * PLATE_SIZE);
      mesh.visible = this.arrow > 0.02;
      (mesh.material as MeshBasicMaterial).opacity = this.arrow;
    }
    if (this.marks.length) return;
    this.marker.visible = this.arrow > 0.02;
    (this.marker.material as MeshBasicMaterial).opacity = this.arrow;
  }

  /** Overtakes, the arrow, and how near the camera comes. */
  private follow(dt: number): void {
    const { result, time } = this;
    // The family sees who passes whom on its buttons.
    if (this.marks.length) return;
    const racing =
      result !== null && time < racerFor(result, this.mine).finishTime;
    this.pass =
      result && this.frozenAt === null
        ? this.passes.update(result, time)
        : null;
    if (this.pass?.up) this.overtook(this.pass);

    const mine = this.spotOf(this.mine);
    const near = Math.min(
      ...this.lanes.map((l, i) =>
        i === this.mine
          ? Number.POSITIVE_INFINITY
          : l.root.position.distanceTo(mine),
      ),
    );
    this.confusing = near < (this.confusing ? ARROW_OUT : ARROW_IN);
    // The bubble of a quirk already points at your critter.
    const named = this.lanes[this.mine]?.active.quirks.playing ?? false;
    const shown = racing
      ? (time < ARROW_UNTIL || this.confusing || this.alike) && !named
      : !result;
    const ease = this.frozenAt === null ? 1 - Math.exp(-dt / 0.18) : 1;
    this.arrow += (Number(shown) - this.arrow) * ease;

    const left = result ? result.trackLength - this.focus.dist : 1e9;
    this.pusher.update(dt, racing && left < LAST_METRES);
  }

  /** A hop and a few sparkles; taking the lead is worth more. */
  private overtook({ first }: Pass): void {
    const p = this.spotOf(this.mine);
    const at = { x: p.x, y: p.y + 1.2, z: p.z };
    const model = this.lanes[this.mine]?.active;
    if (model && !model.quirks.playing) model.model.react("hop");
    this.effects?.burst("sparkle", at, first ? 40 : 10, 0xffd23f);
    if (!first) return;
    this.pusher.start("first");
    this.gleeUntil = this.clock + GLEE;
  }

  /**
   * Turns the flat arrows to the camera; call it once the camera is placed.
   * `viewHeight` is the picture's height in CSS pixels.
   */
  face(camera: Camera, viewHeight = 800): void {
    this.marker.quaternion.copy(camera.quaternion);
    this.plate?.mesh.quaternion.copy(camera.quaternion);
    if (!this.marks.length) return;
    for (const m of this.marks) m.arrow.quaternion.copy(camera.quaternion);
    this.spreadTags(camera, viewHeight);
  }

  /** Pushes name tags up, where they would cover each other on screen. */
  private spreadTags(camera: Camera, viewHeight: number): void {
    camera.updateMatrixWorld();
    // CSS pixels of one unit at depth 1.
    const zoom = (camera.projectionMatrix.elements[5] as number) * viewHeight;
    const [across, up] = [0, 5].map(
      (i) => camera.projectionMatrix.elements[i] as number,
    ) as [number, number];
    const short = Math.min(viewHeight, (viewHeight * up) / across);
    const least = short >= TAG_TABLET.from ? TAG_TABLET.px : TAG_MIN_PX;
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
      const grow = Math.max(1, least / px);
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

  /** The close-up of this lane is `since` seconds on: it runs out of the row. */
  closeUp(lane: number, since: number): void {
    this.hero = { lane, since };
    // The arrows and names of the others would hang before its face.
    for (const m of this.marks) m.arrow.visible = m.lane === lane;
  }

  /**
   * Hides rivals closer than `near` metres to the camera, and in the close-up
   * whoever would stand before its hero. Never your own, the first of the
   * family, or the hero.
   */
  hideNear(camera: Vector3, near: number): void {
    const hero = this.hero?.lane;
    const face = hero === undefined ? null : this.spotOf(hero);
    if (face) spot.set(face.x, face.y + CRITTER_MID, face.z);
    const stands = (p: Vector3, size: number) =>
      face !== null &&
      (inTheWay(camera, spot, p, 0.9 * size, 2.6 * size) ||
        Math.hypot(
          p.x - camera.x,
          p.y + HEADS * size - camera.y,
          p.z - camera.z,
        ) <
          HEAD_ROOM * Math.max(1, size));
    this.lanes.forEach(({ root, size }, lane) => {
      const gap = near * Math.max(1, size);
      const p = root.position;
      root.visible =
        lane === (hero ?? this.lead) ||
        (p.distanceToSquared(camera) >= gap * gap && !stands(p, size));
    });
  }

  private place(dt: number): void {
    const order =
      this.result && this.marks.length
        ? raceOrder(this.result, this.ours, this.time)
        : [this.mine];
    this.lead = order[0] as number;
    this.lanes.forEach((lane, i) => {
      const dist = this.result ? positionAt(this.result, i, this.time) : 0;
      const p = this.path.pointAt(dist);
      const segment = this.result && segmentAt(this.result, i, this.time);
      const speed = segment?.speed ?? 0;
      // Yours, and the family's, run on a little for the look from the front.
      const past =
        this.result && this.runsOut(i)
          ? this.time - racerFor(this.result, i).finishTime
          : 0;
      const further = this.hero?.lane === i ? this.hero.since : 0;
      const on = runOut(past) + runOn(further);
      const runs = further > 0 && runOn(further + 0.1) > runOn(further);
      lane.root.position.set(laneX(i), p.y, p.z - on);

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
      const climbing = p.phase === "climbUp" && !this.isOurs(i);
      const ease = this.frozenAt === null ? 1 - Math.exp(-dt / WALL_TAU) : 1;
      lane.wall += (Number(climbing) - lane.wall) * ease;
      const small = (share: number) => 1 - share * lane.wall;

      const hop = arriving(age);
      model.root.visible = true;
      model.root.position.set(0, hop.up, 0);
      const look = this.dashLooks.get(i);
      if (look) {
        const puffed = this.clock < look.bigUntil ? look.size : 0;
        look.big += (puffed - look.big) * (1 - Math.exp(-dt / 0.12));
      }
      const puff = 1 + PUFFED_UP * (look?.big ?? 0);
      const shrink = Math.max(ON_WALL.critter, 1 - GIANT_ON_WALL / lane.size);
      model.root.scale.setScalar(hop.scale * puff * small(shrink));
      this.wear(i, model);
      const kit = this.kits[i];
      if (kit) {
        const works = segment?.gadgetActive ?? false;
        kit.gadget.setActive(works);
        kit.gadget.update(dt);
        kit.gadget.object.scale.setScalar(small(ON_WALL.gadget));
        kit.lines.update(dt, works && !climbing);
      }
      if (look) {
        if (look.trail.parent !== model.stage) model.stage.add(look.trail);
        const dashing = segment?.cheering ?? false;
        look.lines.update(dt, dashing);
        if (dashing && !this.hold) {
          const at = lane.root.position;
          this.effects?.trail(
            look.golden ? "perfect" : "dash",
            { x: at.x, y: at.y + 0.8, z: at.z + 0.8 },
            dt * look.size * (this.marks.length ? FAMILY_TRAIL : 1),
          );
        }
      }
      model.update(
        dt,
        on ? "run" : p.phase,
        on ? 0 : p.pitch,
        // Small legs scurry and large ones stride.
        (runs ? RUN_ON_SPEED : speed) / lane.size,
      );
      lane.active.quirks.resize(small(ON_WALL.joke));
      lane.active.quirks.update(dt);
      this.leavers(lane, at, i, dt);
      this.cheerers(lane, i, dt);

      const mud = p.kind === "run" && this.result?.input.rule === "mud";
      this.play(i, p.phase, speed, dt, lane.root.position, mud);
      if (i === this.lead) {
        this.focus.x = laneX(i);
        this.focus.y = p.y;
        this.focus.z = p.z;
        this.focus.dist = dist;
        this.phase = p.phase;
      }
    });
    if (this.marks.length)
      this.family = order.map((lane) => {
        const dist = this.result ? positionAt(this.result, lane, this.time) : 0;
        const { y, z } = this.path.pointAt(dist);
        return { x: laneX(lane), y, z, dist };
      });
    else this.followRival();
    this.showEvents();
  }

  /** The lanes to cheer for: yours, or all of the family's. */
  private get ours(): number[] {
    return this.marks.length ? this.marks.map((m) => m.lane) : [this.mine];
  }

  private runsOut(lane: number): boolean {
    if (this.frozenAt !== null || isCalm()) return false;
    return this.isOurs(lane);
  }

  /** You, or one of the family. */
  private isOurs(lane: number): boolean {
    return lane === this.mine || this.marks.some((m) => m.lane === lane);
  }

  private followRival(): void {
    const near =
      this.result &&
      nearestRival(this.result, this.mine, this.time, this.rivalLane);
    this.rivalLane = near?.lane ?? null;
    const p = near && this.lanes[near.lane]?.root.position;
    this.rival = p
      ? {
          x: p.x,
          y: p.y,
          z: p.z,
          dist: this.focus.dist + near.metres,
          seconds: near.seconds,
        }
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
      if (e.type === "quirk") this.quirk(e.lane, e.quirkId);
      else if (e.type === "cheer") this.dash(e);
      else this.boost(e.lane);
    }
  }

  private quirk(lane: number, id: string): void {
    this.lanes[lane]?.active.quirks.play(id);
    if (lane !== this.mine || this.marks.length) return;
    this.pusher.start("quirk");
    const look = this.dashLooks.get(lane);
    if (look) Object.assign(look, { bigUntil: this.clock + 1.2, size: 1 });
  }

  /** A burst in the colour of the gadget's tier. */
  private boost(lane: number): void {
    const root = this.lanes[lane]?.root.position;
    const kit = this.kits[lane];
    if (!root || !kit) return;
    const climbs = this.phases[lane] === "climbUp";
    if (lane === this.mine && !this.marks.length) {
      this.sinceBoost = 0;
      this.boostPower = KICK_POWER.gadget;
    }
    this.effects?.burst(
      "sparkle",
      { x: root.x, y: root.y + 0.9, z: root.z + 0.3 },
      this.isOurs(lane) ? 24 : climbs ? 4 : 12,
      kit.colour,
    );
  }

  /**
   * Off it goes: a leap, a burst of pink and gold, a jolt of the camera. The
   * crowd jumps, and rivals nearby look round. The Final Dash has fireworks,
   * and the crowd stays up until the line. In a family race, with many dashes,
   * the camera keeps still.
   */
  private dash({ lane, perfect, use, sparks, seconds }: CheerEvent): void {
    const l = this.lanes[lane];
    if (!l) return;
    const final = use === CHEER_MAX;
    const size = final ? FINAL_BIG + SPARK_BIG * sparks : 1;
    const look = this.dashLooks.get(lane);
    if (look) {
      look.golden = perfect || final;
      look.size = size;
      look.bigUntil = this.clock + seconds;
      const glee = this.clock + (final ? 3 * GLEE : GLEE);
      this.gleeUntil = Math.max(this.gleeUntil, glee);
    }
    if (lane === this.mine && !this.marks.length) {
      this.sinceBoost = 0;
      const kind = final ? "final" : perfect ? "perfect" : "dash";
      this.boostPower = KICK_POWER[kind] + (final ? SPARK_BIG * sparks : 0);
      this.pusher.start(kind);
    }
    this.perkedAt.set(lane, this.clock);
    if (!l.active.quirks.playing)
      l.active.model.react("leap", DASH_LEAP * (final ? 1.25 : 1));
    this.lanes.forEach((other, i) => {
      if (i === lane || other.active.quirks.playing) return;
      const away = other.root.position.distanceTo(l.root.position);
      if (away < PEEK_WITHIN)
        other.active.model.react(i < lane ? "peek-right" : "peek-left");
    });
    const p = l.root.position;
    const at = { x: p.x, y: p.y + 0.9, z: p.z + 0.3 };
    this.effects?.burst("sparkle", at, 22, DASH_COLOUR);
    this.effects?.burst(perfect ? "perfect" : "sparkle", at);
    if (!final) return;
    const rockets = Math.round((this.marks.length ? 14 : 40) * size);
    this.effects?.burst("firework", { ...at, y: at.y + 1.5 }, rockets);
    if (this.marks.length) return;
    for (const s of [-1, 1])
      this.effects?.burst("confetti", { x: s * 5.4, y: at.y + 2, z: at.z }, 40);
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
    const friend = friendTrail((this.lanes[lane] as Lane).active.critter);
    if (friend && speed > 0)
      fx.trail(
        friend,
        { x: root.x, y: root.y + 0.7, z: root.z + 0.8 },
        // Yours is the richest; the others' leave a clear view.
        dt * (lane === this.mine ? 1.5 : 0.8),
      );
    this.celebrate(lane, root);
  }

  /** Everyone is glad to be home; you, or the best of the family, get the confetti, in three waves. */
  private celebrate(lane: number, root: Vector3): void {
    const fx = this.effects;
    if (!fx || !this.result) return;
    const { finishTime, place } = racerFor(this.result, lane);
    if (this.time < finishTime) return;
    const mine = lane === this.star;
    if (!this.cheered.has(lane)) {
      this.cheered.add(lane);
      this.lanes[lane]?.active.model.react(
        place <= 3 ? "celebrate" : this.isOurs(lane) ? "clap" : "hop",
      );
      if (mine) {
        this.sinceFinish = 0;
        this.partyAt = this.clock + PARTY_EVERY;
        this.gleeUntil = this.clock + 2 * GLEE;
      }
    }
    // For as long as the camera looks: glad again, or clapping for the others.
    if (mine && this.clock >= this.partyAt) {
      this.partyAt = this.clock + PARTY_EVERY;
      this.lanes[lane]?.active.model.react(
        place <= 3 ? (this.parties++ % 2 ? "celebrate" : "hop") : "clap",
        1.2,
      );
    }
    if (!mine || this.waves > 2 || this.sinceFinish < this.waves * 0.55) return;
    if (this.waves === 0)
      fx.burst("confetti", { x: root.x, y: root.y + 1.5, z: root.z });
    for (const s of [-1, 1])
      fx.burst("confetti", { x: s * 5.4, y: root.y + 3, z: root.z }, 60);
    this.waves++;
  }
}
