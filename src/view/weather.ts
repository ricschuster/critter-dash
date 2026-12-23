/**
 * What a special race rule puts in the air (docs/design/06_prototype.md,
 * "Cups"): falling rain, or streaks of wind along the glides or, under turbo, the track. Each is one draw
 * call that moves in its vertex shader.
 */
import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import type { RuleId } from "../core/types";
import type { Spot } from "./environment";
import { sceneryRandom } from "./paint";
import type { TrackPath } from "./trackPath";

export interface Weather {
  readonly object: Mesh;
  /** `focus` is your critter: the rain falls round it. */
  update(dt: number, focus: Spot): void;
  dispose(): void;
}

const DROPS = 640;
/** The box of rain round your critter (metres). */
const BOX = new Vector3(30, 20, 34);
/** Metres a second. */
const FALL = new Vector3(-3.5, -21, 1.5);

/** Streaks over each metre of glide, and of the whole track under turbo. */
const STREAKS_PER_METRE = 1.5;
const TURBO_PER_METRE = 1;
const WIND_SPEED = 17;

const FRAGMENT = `
uniform vec3 uColour;
varying vec2 vAt;
varying float vShow;
void main() {
  float soft = (1.0 - abs(vAt.x)) * smoothstep(0.0, 0.35, vAt.y) * smoothstep(1.0, 0.8, vAt.y);
  gl_FragColor = vec4(uColour, soft * vShow);
  #include <colorspace_fragment>
}`;

/** `place` sets `from` and `to`, the ends of a streak, and `width` and vShow. */
function streaks(
  attributes: Record<string, { data: number[]; size: number }>,
  count: number,
  colour: number,
  uniforms: Record<string, { value: unknown }>,
  head: string,
  place: string,
): { mesh: Mesh; release(): void } {
  const strip = new PlaneGeometry(2, 1).translate(0, 0.5, 0);
  const geometry = new InstancedBufferGeometry();
  geometry.index = strip.index;
  geometry.setAttribute("position", strip.getAttribute("position"));
  for (const [name, { data, size }] of Object.entries(attributes))
    geometry.setAttribute(
      name,
      new InstancedBufferAttribute(new Float32Array(data), size),
    );
  geometry.instanceCount = count;
  const rgb = [colour >> 16, (colour >> 8) & 255, colour & 255];
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: 2,
    uniforms: {
      ...uniforms,
      uColour: { value: new Vector3(...rgb.map((c) => (c / 255) ** 2.2)) },
    },
    vertexShader: `
varying vec2 vAt;
varying float vShow;
${head}
void main() {
  vAt = position.xy;
  vec3 from, to;
  float width;
  ${place}
  vec3 p = mix(from, to, position.y);
  // Turned about its own length to face the camera.
  vec3 side = normalize(cross(to - from, cameraPosition - p));
  gl_Position = projectionMatrix * viewMatrix * vec4(p + side * position.x * width, 1.0);
}`,
    fragmentShader: FRAGMENT,
  });
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 9;
  return {
    mesh,
    release() {
      mesh.removeFromParent();
      strip.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

function createRain(): Weather {
  const rnd = sceneryRandom(311);
  const moved = { value: new Vector3() };
  const centre = { value: new Vector3() };
  const { mesh, release } = streaks(
    {
      aSeed: { data: Array.from({ length: DROPS * 4 }, () => rnd()), size: 4 },
    },
    DROPS,
    0xe6f4ff,
    { uMoved: moved, uCentre: centre, uBox: { value: BOX } },
    "attribute vec4 aSeed;\nuniform vec3 uMoved, uCentre, uBox;",
    `
  // Drops stay in the world while the box moves on with the critter.
  vec3 at = mod(aSeed.xyz * uBox + uMoved - uCentre, uBox) - uBox * 0.5;
  from = at + uCentre;
  to = from + vec3(${(FALL.x / FALL.length()).toFixed(3)}, ${(FALL.y / FALL.length()).toFixed(3)}, ${(FALL.z / FALL.length()).toFixed(3)}) * (0.8 + aSeed.w * 0.7);
  width = 0.03 + 0.018 * aSeed.w;
  vec3 edge = 1.0 - smoothstep(0.38, 0.5, abs(at) / uBox);
  vShow = 0.9 * edge.x * edge.y * edge.z * smoothstep(2.5, 6.0, distance(cameraPosition, from));`,
  );
  let time = 0;
  return {
    object: mesh,
    update(dt, focus) {
      time += dt;
      const wrap = (v: number, size: number) => ((v % size) + size) % size;
      moved.value.set(
        wrap(FALL.x * time, BOX.x),
        wrap(FALL.y * time, BOX.y),
        wrap(FALL.z * time, BOX.z),
      );
      // Toward the camera, which looks down from behind.
      centre.value.set(focus.x + 2, focus.y + 6, focus.z + 1);
    },
    dispose: release,
  };
}

/** Along the glides; under turbo along all but the walls, and golden. */
function createWind(path: TrackPath, turbo = false): Weather | null {
  const rnd = sceneryRandom(733);
  const line: number[] = [];
  const spot: number[] = [];
  for (const s of path.sections) {
    if (turbo ? s.kind === "climb" : s.kind !== "glide") continue;
    // From a little before the drop to a little past the landing.
    const over = s.kind === "glide" ? 4 : 0;
    const [near, far] = [s.zStart + over, s.zEnd - over];
    const n = Math.round(
      (near - far) * (turbo ? TURBO_PER_METRE : STREAKS_PER_METRE),
    );
    for (let i = 0; i < n; i++) {
      line.push(near, far, s.yStart, s.yEnd);
      spot.push((rnd() * 2 - 1) * 7.5, 0.5 + rnd() * 3.8, (i + rnd()) / n);
    }
  }
  if (line.length === 0) return null;
  const time = { value: 0 };
  const { mesh, release } = streaks(
    { aLine: { data: line, size: 4 }, aSpot: { data: spot, size: 3 } },
    line.length / 4,
    turbo ? 0xffe45c : 0xffffff,
    { uTime: time },
    `attribute vec4 aLine;
attribute vec3 aSpot;
uniform float uTime;
vec3 along(float f) {
  // The glide falls fast first and then levels out.
  float t = clamp(f, 0.0, 1.0);
  return vec3(
    aSpot.x + 0.35 * sin(f * 7.0 + aSpot.z * 40.0),
    mix(aLine.z, aLine.w, 1.0 - (1.0 - t) * (1.0 - t)) + aSpot.y,
    mix(aLine.x, aLine.y, f));
}`,
    `
  float len = aLine.x - aLine.y;
  float f = fract(aSpot.z + uTime * ${WIND_SPEED.toFixed(1)} / len);
  from = along(f);
  to = along(f + 3.6 / len);
  width = 0.06;
  vShow = 0.8 * smoothstep(0.0, 0.15, f) * smoothstep(1.0, 0.8, f);`,
  );
  return {
    object: mesh,
    update(dt) {
      time.value += dt;
    },
    dispose: release,
  };
}

/** Null when the rule has nothing in the air. */
export function createWeather(
  rule: RuleId | undefined,
  path: TrackPath,
): Weather | null {
  if (rule === "rain") return createRain();
  if (rule === "tailwind") return createWind(path);
  if (rule === "turbo") return createWind(path, true);
  return null;
}
