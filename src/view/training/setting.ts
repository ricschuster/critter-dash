/** What a skill supplies to the shared training scene: a place and its look. */
import type { ObstacleKind } from "../../core/training";
import type { Effects, ParticleKind } from "../effects";
import type { EnvironmentOptions, Spot as Point } from "../environment";
import type { Paint } from "../paint";
import type { Theme } from "../themes";
import type { Phase } from "../trackPath";
import type { Workshop } from "./kit";
import type { TrainingPath } from "./path";

/** Where the critter is, for things that move with it. */
export interface Focus {
  x: number;
  d: number;
  /** Seconds since the scene began. */
  time: number;
}

export interface ObstacleLook {
  shape: Paint;
  /** Drawn with it, but outside its danger line: foam on the water. */
  trim?: Paint;
  /** Height of its origin off the surface. */
  h: number;
  /** Floats up and down by this much. */
  bob: number;
  /** Colour and kind of the puff when it is bumped. */
  puff: { kind: ParticleKind; colour?: number };
}

export interface Setting {
  readonly path: TrainingPath;
  readonly theme: Theme;
  readonly work: Workshop;
  readonly environment: EnvironmentOptions;
  /** Fog colour when it is not the theme's horizon. */
  readonly fog?: number;
  readonly obstacles: Record<ObstacleKind, ObstacleLook>;
  /** Height of the middle of a pickup, and how much it bobs. */
  readonly pickup: { h: number; bob: number };
  /** Camera height as a share of the usual one. */
  readonly cameraHeight: number;
  /** How the critter moves at d; `waiting` before "Go!". */
  phase(d: number, waiting: boolean): Phase;
  /** Dust, wake or wind behind the critter, every frame it moves. */
  trail(fx: Effects, at: Point, dt: number): void;
  update(dt: number, focus: Focus): void;
}
