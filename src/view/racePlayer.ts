/** Plays a RaceResult back: places and poses every critter each frame. */
import { type Camera, Group, type Vector3 } from "three";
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
import {
  createGadgetModel,
  createSpeedLines,
  type GadgetModel,
  type SpeedLines,
  TIER_COLOURS,
} from "./gadgetModels";
import { createQuirkPlayer, type QuirkPlayer } from "./quirks";
import { laneX, type Phase, type TrackPath } from "./trackPath";

/** Seconds the finished racers stay on screen before the race counts as done. */
export const FINISH_HOLD = 1.5;

/** A quirk this recent still shows when the race clock is frozen. */
const FROZEN_QUIRK = 1.4;

type ShowEvent = Extract<RaceEvent, { type: "gadgetFire" | "quirk" }>;

/** What a critter wears in this race. */
interface Kit {
  id: string;
  gadget: GadgetModel;
  lines: SpeedLines;
  colour: number;
}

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
  /** Path phase under your critter, for sound triggers. */
  phase: Phase = "run";

  private result: RaceResult | null = null;
  private readonly models: CritterModel[];
  /** The arrow over your critter. */
  readonly marker = createMarker();
  /** Seconds since your gadget last fired, on the clock of the picture. */
  sinceBoost = Number.POSITIVE_INFINITY;
  private clock = 0;
  private readonly phases: Phase[] = [];
  /** Who has crossed the line and cheered. */
  private readonly cheered = new Set<number>();
  /** Seconds since your own finish. */
  private sinceFinish = 0;
  private waves = 0;
  private readonly kits: (Kit | null)[] = [];
  private readonly quirks: QuirkPlayer[];
  /** Gadget uses and quirks in time order, and how many have been shown. */
  private events: ShowEvent[] = [];
  private shown = 0;

  constructor(
    private readonly path: TrackPath,
    critters: readonly Critter[],
    private readonly mine: number,
    private readonly frozenAt: number | null,
    private readonly effects: Effects | null = null,
  ) {
    this.models = critters.map((c) => {
      const m = createCritterModel(c);
      this.group.add(m.root);
      return m;
    });
    this.quirks = this.models.map((m) => createQuirkPlayer(m, effects));
    this.models[mine]?.root.add(this.marker);
    this.place(0);
  }

  /** Puts everyone's gadget on, in lane order. */
  equip(entries: readonly Entry[]): void {
    this.models.forEach((model, lane) => {
      const gadget = entries.find((e) => e.lane === lane)?.gadget ?? null;
      const old = this.kits[lane];
      if (old?.id === gadget?.id) return;
      if (old) {
        model.detach(old.gadget.slot);
        old.lines.object.removeFromParent();
      }
      this.kits[lane] = null;
      if (!gadget) return;
      const kit: Kit = {
        id: gadget.id,
        gadget: createGadgetModel(gadget.id),
        lines: createSpeedLines(gadget.tier),
        colour: TIER_COLOURS[gadget.tier],
      };
      model.attach(kit.gadget.slot, kit.gadget.object);
      model.stage.add(kit.lines.object);
      this.kits[lane] = kit;
    });
  }

  setResult(result: RaceResult | null): void {
    this.result = result;
    if (result) this.equip(result.input.entries);
    for (const q of this.quirks) q.stop();
    this.events = (result?.events ?? []).filter(
      (e): e is ShowEvent => e.type === "gadgetFire" || e.type === "quirk",
    );
    this.shown = 0;
    this.phases.length = 0;
    this.cheered.clear();
    this.sinceBoost = Number.POSITIVE_INFINITY;
    this.waves = 0;
    this.effects?.clear();
    this.time = result && this.frozenAt !== null ? this.frozenAt : 0;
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
    // Never smaller than from the usual race distance.
    const s = 0.62 * Math.max(1, markerScale);
    this.marker.scale.set(s, s * (1 + 0.08 * Math.sin(this.clock * 8)), s);
    this.marker.position.y =
      CRITTER_TOP + (0.12 + Math.abs(Math.sin(this.clock * 4)) * 0.18) * s;
  }

  /** Turns the flat arrow to the camera; call it once the camera is placed. */
  face(camera: Camera): void {
    this.marker.quaternion.copy(camera.quaternion);
  }

  /** Hide rivals closer than `near` metres to the camera (never your own). */
  hideNear(camera: Vector3, near: number): void {
    this.models.forEach((model, lane) => {
      model.root.visible =
        lane === this.mine ||
        model.root.position.distanceToSquared(camera) >= near * near;
    });
  }

  private place(dt: number): void {
    this.models.forEach((model, lane) => {
      const dist = this.result ? positionAt(this.result, lane, this.time) : 0;
      const p = this.path.pointAt(dist);
      const segment = this.result && segmentAt(this.result, lane, this.time);
      const speed = segment?.speed ?? 0;
      model.root.position.set(laneX(lane), p.y, p.z);
      const kit = this.kits[lane];
      if (kit) {
        const on = segment?.gadgetActive ?? false;
        kit.gadget.setActive(on);
        kit.gadget.update(dt);
        kit.lines.update(dt, on);
      }
      model.update(dt, p.phase, p.pitch, speed);
      this.quirks[lane]?.update(dt);
      const mud = p.kind === "run" && this.result?.input.rule === "mud";
      this.play(lane, p.phase, speed, dt, model.root.position, mud);
      if (lane === this.mine) {
        this.focus.x = laneX(lane);
        this.focus.y = p.y;
        this.focus.z = p.z;
        this.focus.dist = dist;
        this.phase = p.phase;
      }
    });
    this.showEvents();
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
      if (e.type === "quirk") this.quirks[e.lane]?.play(e.quirkId);
      else this.boost(e.lane);
    }
  }

  /** A burst in the colour of the gadget's tier. */
  private boost(lane: number): void {
    const root = this.models[lane]?.root.position;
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
      this.models[lane]?.react(mine || place <= 3 ? "celebrate" : "hop");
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
