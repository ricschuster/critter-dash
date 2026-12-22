/** Plays a RaceResult back: places and poses every critter each frame. */
import { Group, type Vector3 } from "three";
import { positionAt, racerFor } from "../core/simulation";
import type { Critter, RaceResult } from "../core/types";
import type { Focus } from "./cameraDirector";
import {
  CRITTER_TOP,
  type CritterModel,
  createCritterModel,
  createMarker,
} from "./critterModels";
import type { Effects } from "./effects";
import { laneX, type Phase, type TrackPath } from "./trackPath";

/** Seconds the finished racers stay on screen before the race counts as done. */
export const FINISH_HOLD = 1.5;

function speedAt(result: RaceResult, lane: number, t: number): number {
  const racer = racerFor(result, lane);
  if (t <= 0 || t >= racer.finishTime) return 0;
  return (
    racer.segments.find((s) => t >= s.startTime && t < s.endTime)?.speed ?? 0
  );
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
  private readonly marker = createMarker();
  private clock = 0;
  private readonly phases: Phase[] = [];
  private cheered = false;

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
    this.models[mine]?.root.add(this.marker);
    this.place(0);
  }

  setResult(result: RaceResult | null): void {
    this.result = result;
    this.phases.length = 0;
    this.cheered = false;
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
    if (this.result && this.frozenAt === null && !this.hold)
      this.time += dt * this.rate;
    this.place(dt);
    const s = Math.max(1, markerScale);
    this.marker.scale.setScalar(s);
    this.marker.position.y =
      CRITTER_TOP + (0.25 + Math.abs(Math.sin(this.clock * 4)) * 0.18) * s;
    this.marker.rotation.y = this.clock * 2;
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
      const speed = this.result ? speedAt(this.result, lane, this.time) : 0;
      model.root.position.set(laneX(lane), p.y, p.z);
      model.update(dt, p.phase, p.pitch, speed);
      this.play(lane, p.phase, speed, dt, model.root.position);
      if (lane === this.mine) {
        this.focus.x = laneX(lane);
        this.focus.y = p.y;
        this.focus.z = p.z;
        this.focus.dist = dist;
        this.phase = p.phase;
      }
    });
  }

  /** Dust, splashes, wakes and your finish confetti. */
  private play(
    lane: number,
    phase: Phase,
    speed: number,
    dt: number,
    root: Vector3,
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
      if (speed > 0) fx.trail("dust", p, dt);
      if (was === "glide") fx.burst("dust", p);
    }
    if (
      lane === this.mine &&
      !this.cheered &&
      this.time >= racerFor(this.result, lane).finishTime
    ) {
      this.cheered = true;
      fx.burst("confetti", { x: root.x, y: root.y + 1.5, z: root.z });
      for (const s of [-1, 1])
        fx.burst("confetti", { x: s * 5.4, y: root.y + 3, z: root.z }, 60);
    }
  }
}
