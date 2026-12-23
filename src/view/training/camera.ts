/**
 * The training camera: behind the critter and above the surface, in the frame
 * of the path, so left on the screen is always left on the course. It follows
 * sideways at half strength and never shakes. After the finish it swings round
 * to a portrait of the critter that leaves room for the end panel.
 */
import { Object3D, PerspectiveCamera, Quaternion, Vector3 } from "three";
import { blendCameras } from "../cameraBlend";
import { CRITTER_MID } from "../critterModels";
import type { TrainingPath } from "./path";

/** Where the critter's middle sits: this far below the screen's middle. */
const CRITTER_LOW = 0.44;
const SIDE_FOLLOW = 0.5;
/** How fast it closes in on the critter, forward and sideways. */
const FORWARD_RATE = 7;
const SIDE_RATE = 9;
/** Share of a leap's height it rises along. */
const LEAP_FOLLOW = 0.45;
/** Degrees wider for a course twice as fast. */
const WIDER = 12;
/** Seconds to swing to the finish shot. */
const SWING = 1.3;
/** Metres it rises on the way, over the garland of the finish; upright, sideways. */
const OVER_ARCH = [5.2, 6.2] as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface TrainingCamera {
  readonly camera: PerspectiveCamera;
  resize(width: number, height: number): void;
  /**
   * `speed` is the critter's, `finished` counts seconds since the line and
   * `leap` is its height in a leap.
   */
  update(
    dt: number,
    x: number,
    d: number,
    speed: number,
    finished: number,
    leap: number,
  ): void;
}

export function createTrainingCamera(
  path: TrainingPath,
  length: number,
  heightShare: number,
  /** Speed of the course, as a share of the first cup's: faster looks wider. */
  pace = 1,
): TrainingCamera {
  const camera = new PerspectiveCamera(50, 1, 0.3, 700);
  const chase = new Object3D();
  const portrait = new Object3D();
  let wide = false;
  let back = 11;
  let up = 8.8;
  let down = 0.4;
  let camX = 0;
  let camD = 0;
  const q = new Quaternion();
  const tip = new Quaternion();
  const lift = new Vector3();
  const ahead = new Vector3();
  const X = new Vector3(1, 0, 0);
  const Y = new Vector3(0, 1, 0);

  const aim = (d: number, leap: number) => {
    path.place(chase.position, camX, d, up + leap * LEAP_FOLLOW);
    // Back along the frame at the critter, so bends turn round the critter.
    path.turn(chase.quaternion, d);
    chase.position.add(
      new Vector3(0, 0, back).applyQuaternion(chase.quaternion),
    );
    chase.quaternion.multiply(tip.setFromAxisAngle(X, -down));
  };

  return {
    camera,
    resize(w, h) {
      const aspect = w / h;
      wide = aspect > 1;
      // 0 for a tall phone, 1 for a phone on its side; tablets in between.
      const t = Math.min(1, Math.max(0, (aspect - 0.46) / 1.3));
      camera.fov = lerp(55, 43, t) + (pace - 1) * WIDER;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      up = lerp(8.6, 5.4, t) * heightShare;
      back = lerp(11.2, 9.8, t);
      const half = Math.tan((camera.fov * Math.PI) / 360);
      down = Math.atan2(up - CRITTER_MID, back) - Math.atan(CRITTER_LOW * half);
    },
    update(dt, x, d, speed, finished, leap) {
      camX += (x * SIDE_FOLLOW - camX) * (1 - Math.exp(-dt * SIDE_RATE));
      // Aiming ahead by the lag puts the critter in its place at full speed.
      const goal = Math.min(length, d) + speed / FORWARD_RATE;
      camD += (goal - camD) * (1 - Math.exp(-dt * FORWARD_RATE));
      aim(camD, leap);
      if (finished <= 0) {
        camera.position.copy(chase.position);
        camera.quaternion.copy(chase.quaternion);
        return;
      }
      path.turn(q, d);
      const far = wide ? 5.6 : 6.6;
      const rise = wide ? 0.9 : 1.3;
      path.place(portrait.position, x, d, CRITTER_MID + rise);
      portrait.position.add(new Vector3(0, 0, far).applyQuaternion(q));
      const half = Math.tan((camera.fov * Math.PI) / 360);
      portrait.quaternion
        .copy(q)
        .multiply(
          tip.setFromAxisAngle(
            Y,
            wide ? -Math.atan(0.42 * half * camera.aspect) : 0,
          ),
        )
        .multiply(
          tip.setFromAxisAngle(
            X,
            -Math.atan(rise / far) - Math.atan((wide ? 0 : 0.42) * half),
          ),
        );
      blendCameras(camera, chase, portrait, finished / SWING);
      // Highest a little after halfway, where it passes the garland.
      const rising = Math.sin(Math.PI * Math.min(1, finished / SWING) ** 1.5);
      const high = rising * OVER_ARCH[wide ? 1 : 0];
      ahead.set(0, 1, 0).applyQuaternion(q);
      path.turn(q, length);
      lift.set(0, 1, 0).applyQuaternion(q);
      // Looks down as far as it rose, but not past the edge of a treetop.
      const down = Math.max(0, lift.dot(ahead)) * Math.atan(high / back);
      camera.position.addScaledVector(lift, high);
      camera.quaternion.multiply(tip.setFromAxisAngle(X, -down * 0.8));
    },
  };
}
