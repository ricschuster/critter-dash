/**
 * Snowflakes and blossom petals in the air, and soft halos round lights. Each
 * is one draw call that moves in its vertex shader.
 */
import {
  AdditiveBlending,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import type { Spot } from "../environment";
import { sceneryRandom } from "../paint";

export type FlakeKind = "snow" | "petals";

export interface FlakeOptions {
  kind: FlakeKind;
  count: number;
  /** The box that they fill (metres). */
  box: readonly [number, number, number];
  /** Smallest and largest, across (metres). */
  size: readonly [number, number];
}

export interface Flakes {
  readonly object: Mesh;
  /** `centre` is the middle of the box; `calm` shows far fewer. */
  update(dt: number, centre: Spot, calm: boolean): void;
  dispose(): void;
}

/** Metres a second. */
const DRIFT: Record<FlakeKind, readonly [number, number, number]> = {
  snow: [-0.35, -1.15, 0.15],
  petals: [-0.55, -0.6, 0.2],
};

/** The share of flakes left with calm effects. */
export const CALM_SHARE = 0.3;

function billboards(
  attributes: Record<string, { data: number[]; size: number }>,
  count: number,
  material: ShaderMaterial,
): { mesh: Mesh; geometry: InstancedBufferGeometry; release(): void } {
  const quad = new PlaneGeometry(2, 2);
  const geometry = new InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute("position", quad.getAttribute("position"));
  for (const [name, { data, size }] of Object.entries(attributes))
    geometry.setAttribute(
      name,
      new InstancedBufferAttribute(new Float32Array(data), size),
    );
  geometry.instanceCount = count;
  const mesh = new Mesh(geometry, material);
  mesh.frustumCulled = false;
  return {
    mesh,
    geometry,
    release() {
      mesh.removeFromParent();
      quad.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

export function createFlakes(opt: FlakeOptions): Flakes {
  const { kind, count, box, size } = opt;
  const rnd = sceneryRandom(907);
  const time = { value: 0 };
  const moved = { value: new Vector3() };
  const centre = { value: new Vector3() };
  const petals = kind === "petals";
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    defines: petals ? { PETALS: 1 } : {},
    uniforms: {
      uTime: time,
      uMoved: moved,
      uCentre: centre,
      uBox: { value: new Vector3(...box) },
      uSize: { value: new Vector3(size[0], size[1], 0) },
      uDark: { value: new Color(petals ? 0xff86b6 : 0xffffff) },
      uLight: { value: new Color(petals ? 0xffe3ef : 0xffffff) },
    },
    vertexShader: `
attribute vec4 aSeed;
uniform vec3 uMoved, uCentre, uBox, uSize;
uniform float uTime;
varying vec2 vAt;
varying float vShow;
void main() {
  // They stay in the world while the box moves on.
  vec3 at = mod(aSeed.xyz * uBox + uMoved - uCentre, uBox) - uBox * 0.5;
  vec3 edge = 1.0 - smoothstep(0.38, 0.5, abs(at) / uBox);
  vec3 p = at + uCentre;
  float phase = aSeed.w * 40.0;
  p.x += 0.28 * sin(uTime * (0.7 + aSeed.w) + phase);
  vShow = edge.x * edge.y * edge.z * smoothstep(3.0, 6.0, distance(cameraPosition, p));
  float r = mix(uSize.x, uSize.y, fract(aSeed.w * 7.3)) * 0.5;
  vAt = position.xy;
  vec2 q = position.xy;
#ifdef PETALS
  // Tumbling: they turn, and show their narrow side now and then.
  float a = phase + uTime * (0.8 + aSeed.w);
  q.y *= 0.62;
  q.x *= 0.4 + 0.6 * abs(sin(uTime * 1.3 + phase));
  q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q;
#endif
  vec4 v = viewMatrix * vec4(p, 1.0);
  v.xy += q * r;
  gl_Position = projectionMatrix * v;
}`,
    fragmentShader: `
uniform vec3 uDark, uLight;
varying vec2 vAt;
varying float vShow;
void main() {
  float d = length(vAt);
#ifdef PETALS
  float soft = smoothstep(1.0, 0.86, d);
#else
  float soft = smoothstep(1.0, 0.45, d);
#endif
  gl_FragColor = vec4(mix(uDark, uLight, vAt.x * 0.5 + 0.5), soft * vShow);
  #include <colorspace_fragment>
}`,
  });
  const data = Array.from({ length: count * 4 }, () => rnd());
  const { mesh, geometry, release } = billboards(
    { aSeed: { data, size: 4 } },
    count,
    material,
  );
  mesh.renderOrder = 9;
  const speed = DRIFT[kind];
  const wrap = (v: number, by: number) => ((v % by) + by) % by;
  return {
    object: mesh,
    update(dt, { x, y, z }, calm) {
      time.value += dt;
      const t = time.value;
      moved.value.set(
        wrap(speed[0] * t, box[0]),
        wrap(speed[1] * t, box[1]),
        wrap(speed[2] * t, box[2]),
      );
      centre.value.set(x, y, z);
      geometry.instanceCount = Math.round(count * (calm ? CALM_SHARE : 1));
    },
    dispose: release,
  };
}

/** A light: where it is, how far it shines (metres) and its colour. */
export interface Halo extends Spot {
  r: number;
  colour: number;
}

export interface Halos {
  readonly object: Mesh;
  /** 0 to 1. */
  setStrength(strength: number): void;
  dispose(): void;
}

export function createHalos(halos: readonly Halo[]): Halos {
  const strength = { value: 1 };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: AdditiveBlending,
    uniforms: { uStrength: strength },
    vertexShader: `
attribute vec4 aPlace;
attribute vec3 aColour;
varying vec2 vAt;
varying vec3 vColour;
void main() {
  vAt = position.xy;
  vColour = aColour;
  vec4 v = viewMatrix * vec4(aPlace.xyz, 1.0);
  v.xy += position.xy * aPlace.w;
  gl_Position = projectionMatrix * v;
}`,
    fragmentShader: `
uniform float uStrength;
varying vec2 vAt;
varying vec3 vColour;
void main() {
  float k = max(0.0, 1.0 - length(vAt));
  // Gone before the quad cuts into the ground.
  k *= sqrt(smoothstep(-0.28, 0.15, vAt.y));
  gl_FragColor = vec4(vColour, k * k * 0.7 * uStrength);
  #include <colorspace_fragment>
}`,
  });
  const c = new Color();
  const { mesh, release } = billboards(
    {
      aPlace: {
        data: halos.flatMap(({ x, y, z, r }) => [x, y, z, r]),
        size: 4,
      },
      aColour: {
        data: halos.flatMap((h) => c.set(h.colour).toArray()),
        size: 3,
      },
    },
    halos.length,
    material,
  );
  mesh.renderOrder = 8;
  return {
    object: mesh,
    setStrength(value) {
      strength.value = value;
    },
    dispose: release,
  };
}
