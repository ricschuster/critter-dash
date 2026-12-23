/** Water and cloud-sea materials, sharing one small generated texture. */
import {
  BufferGeometry,
  Color,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshLambertMaterial,
  RepeatWrapping,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import { sceneryRandom } from "./paint";
import type { Theme } from "./themes";

/**
 * Tiling 128 px texture. Red: thin light lines between cells (the net of
 * light on water). Green: soft blobs.
 */
export function createRippleTexture(): DataTexture {
  const n = 128;
  const cells = 6;
  const rnd = sceneryRandom(77);
  const pts = Array.from({ length: cells * cells }, () => [rnd(), rnd()]);
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i / n) * cells;
      const y = (j / n) * cells;
      const cx = Math.floor(x);
      const cy = Math.floor(y);
      let f1 = 9;
      let f2 = 9;
      for (let b = -1; b <= 1; b++) {
        for (let a = -1; a <= 1; a++) {
          const gx = (cx + a + cells) % cells;
          const gy = (cy + b + cells) % cells;
          const p = pts[gy * cells + gx] as number[];
          const d = Math.hypot(
            cx + a + (p[0] ?? 0) - x,
            cy + b + (p[1] ?? 0) - y,
          );
          if (d < f1) {
            f2 = f1;
            f1 = d;
          } else if (d < f2) f2 = d;
        }
      }
      const k = (j * n + i) * 4;
      data[k] = 255 * Math.max(0, 1 - (f2 - f1) / 0.22) ** 1.5;
      data[k + 1] = 255 * Math.max(0, 1 - f1);
      data[k + 3] = 255;
    }
  }
  const t = new DataTexture(data, n, n);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

export interface Pool {
  /** Outer half width of the basin, and its near and far z. */
  half: number;
  zStart: number;
  zEnd: number;
  /** Water surface height. */
  y: number;
}

/** Basin corner radius (metres), shared by the shore and the water shader. */
export const POOL_CORNER = 2.6;
/** Metres in from the basin edge where the water line sits. */
const POOL_SHORE = 0.8;

/** All pools in one geometry; aPool is local x, local z, half x, half z. */
export function poolGeometry(pools: readonly Pool[]): BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const loc: number[] = [];
  for (const p of pools) {
    const hz = (p.zStart - p.zEnd) / 2;
    const cz = (p.zStart + p.zEnd) / 2;
    for (const [sx, sz] of [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ] as const) {
      pos.push(sx * p.half, p.y, cz + sz * hz);
      nor.push(0, 1, 0);
      loc.push(sx * p.half, sz * hz, p.half, hz);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("aPool", new Float32BufferAttribute(loc, 4));
  return g;
}

export interface TimedMaterial<M> {
  material: M;
  time: { value: number };
}

/** Faint rings where raindrops fall: one in some cells of two grids. */
const RAIN_RINGS = `
for (int i = 0; i < 2; i++) {
  vec2 g = vPool.xy * (i == 0 ? 0.95 : 1.3) + float(i) * 3.7;
  vec2 cell = floor(g);
  float beat = uTime * 1.25 + fract(sin(dot(cell, vec2(41.3, 289.1))) * 9631.7);
  vec3 r = fract(sin(vec3(dot(cell, vec2(12.9, 78.2)), dot(cell, vec2(39.3, 11.1)), dot(cell, vec2(73.1, 52.2))) + floor(beat)) * 4375.5);
  float t = fract(beat);
  float off = abs(length(fract(g) - 0.4 - r.xy * 0.2) - t * 0.4);
  col = mix(col, uFoam, smoothstep(0.075, 0.02, off) * (1.0 - t) * step(r.z, 0.35) * 0.4);
}
`;

/**
 * Pool water: takes sun shadows, foam at the shore, moving light lines, and
 * rings in the rain.
 */
export function createPoolMaterial(
  theme: Theme,
  ripple: DataTexture,
  rain = false,
): TimedMaterial<MeshLambertMaterial> {
  const time = { value: 0 };
  const material = new MeshLambertMaterial({
    transparent: true,
    depthWrite: false,
  });
  material.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.uniforms.uRipple = { value: ripple };
    s.uniforms.uShallow = { value: new Color(theme.water.shallow) };
    s.uniforms.uDeep = { value: new Color(theme.water.deep) };
    s.uniforms.uFoam = { value: new Color(theme.water.foam) };
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec4 aPool;\nvarying vec4 vPool;",
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvPool = aPool;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec4 vPool;
uniform float uTime;
uniform sampler2D uRipple;
uniform vec3 uShallow, uDeep, uFoam;`,
      )
      .replace(
        "#include <color_fragment>",
        `
vec2 q = abs(vPool.xy) - vPool.zw + ${POOL_CORNER.toFixed(2)};
float inside = ${POOL_CORNER.toFixed(2)} - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0);
float d = inside - ${POOL_SHORE.toFixed(2)};
vec2 w = vPool.xy;
vec4 r1 = texture2D(uRipple, w * 0.12 + vec2(uTime * 0.018, uTime * 0.03));
vec4 r2 = texture2D(uRipple, w * 0.09 + vec2(-uTime * 0.022, uTime * 0.012) + 0.37);
float lines = r1.r * 0.55 + r2.r * 0.55;
float wob = (r1.g + r2.g) * 0.5;
vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 3.2, d + wob * 1.2 - 0.5));
col = mix(col, uFoam, smoothstep(0.3, 1.1, lines) * 0.42);
${rain ? RAIN_RINGS : ""}
float lap = 0.16 * sin(uTime * 1.6 + w.x * 0.9 + w.y * 0.5);
float foam = 1.0 - smoothstep(0.2, 0.3, d + lap - wob * 0.35);
float ring = smoothstep(0.07, 0.0, abs(d + lap * 1.5 - 0.72 - wob * 0.4)) * 0.7;
foam = max(foam, ring);
diffuseColor.rgb = mix(col, uFoam, foam);
diffuseColor.a = mix(mix(0.72, 0.9, smoothstep(0.0, 2.5, d)), 1.0, foam);
`,
      );
  };
  return { material, time };
}

/** The sea or cloud floor far below everything. Unlit, fades into the fog. */
export function createFloorMaterial(
  theme: Theme,
  ripple: DataTexture,
): TimedMaterial<ShaderMaterial> {
  const f = theme.floor;
  const material = new ShaderMaterial({
    fog: true,
    toneMapped: false,
    defines: f.kind === "cloud" ? { CLOUDS: 1 } : {},
    uniforms: UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uBase: { value: new Color(f.base) },
        uSecond: { value: new Color(f.second) },
        uLight: { value: new Color(f.light) },
      },
    ]),
    vertexShader: `
#include <fog_pars_vertex>
varying vec2 vW;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`,
    fragmentShader: `
#include <fog_pars_fragment>
uniform float uTime;
uniform sampler2D uRipple;
uniform vec3 uBase, uSecond, uLight;
varying vec2 vW;
void main() {
  vec4 a = texture2D(uRipple, vW * 0.011 + vec2(uTime * 0.004, uTime * 0.002));
  vec4 b = texture2D(uRipple, vW * 0.017 + vec2(-uTime * 0.003, uTime * 0.005));
#ifdef CLOUDS
  vec4 c = texture2D(uRipple, vW * 0.005 + vec2(uTime * 0.001, 0.0));
  float puff = a.g * 0.45 + b.g * 0.3 + c.g * 0.45;
  vec3 col = mix(uBase, uSecond, smoothstep(0.35, 0.7, puff));
  col = mix(col, uLight, smoothstep(0.68, 0.9, puff) * 0.8);
#else
  vec4 c = texture2D(uRipple, vW * 0.034 + vec2(uTime * 0.008, -uTime * 0.006));
  vec3 col = mix(uBase, uSecond, smoothstep(0.35, 0.85, (a.g + b.g) * 0.5));
  col = mix(col, uLight, smoothstep(0.35, 1.0, a.r * 0.45 + c.r * 0.5) * 0.45);
#endif
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
  });
  // merge() clones values, and a cloned texture would upload twice.
  material.uniforms.uRipple = { value: ripple };
  return { material, time: material.uniforms.uTime as { value: number } };
}
