/**
 * Sky, light, fog, the sea or clouds below and drifting puffy clouds, for any
 * scene (race, training, home). Call `setupRenderer` once per renderer.
 */
import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PlaneGeometry,
  type Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  type WebGLRenderer,
} from "three";
import { Paint, SHAPES, sceneryRandom } from "./paint";
import { createProp } from "./props";
import type { Theme } from "./themes";
import { createFloorMaterial, createRippleTexture } from "./water";

export interface Spot {
  x: number;
  y: number;
  z: number;
}

export interface CloudSpot extends Spot {
  size: number;
}

export interface EnvironmentOptions {
  /** Height of the sea or cloud floor. */
  floorY?: number;
  /** Clouds float along this z range (near, far). */
  zRange?: readonly [number, number];
  /** Drifting clouds stay below this height near the middle. */
  cloudY?: number;
  /** Extra clouds at fixed places, such as under a gap. */
  clouds?: readonly CloudSpot[];
  /** Half size of the sun's shadow box (metres). */
  shadowHalf?: number;
  /** False leaves fog out (orthographic review views). */
  fog?: boolean;
}

export interface Environment {
  readonly sun: DirectionalLight;
  /** Call every frame: moves the water, and the sun's shadow box to `focus`. */
  update(dt: number, focus: Spot): void;
  dispose(): void;
}

/** Sun offset from the focus: right, high, and a little behind. */
const SUN_DIR = new Vector3(9, 17, 8).normalize();
const SUN_DISTANCE = 45;
const SHADOW_MAP = 1536;

export function setupRenderer(renderer: WebGLRenderer): void {
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  // Asking a shader whether it built waits for the graphics driver: hundreds of
  // milliseconds at the start of a scene. Only worth it while developing.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
}

function createSky(theme: Theme): Mesh<SphereGeometry, ShaderMaterial> {
  const material = new ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    side: 1,
    defines: theme.sky.stars ? { STARS: 1 } : {},
    uniforms: {
      uTop: { value: new Color(theme.sky.top) },
      uMid: { value: new Color(theme.sky.mid) },
      uHorizon: { value: new Color(theme.sky.horizon) },
    },
    vertexShader: `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 10.0, 1.0);
}`,
    fragmentShader: `
uniform vec3 uTop, uMid, uHorizon;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.28, d.y));
  c = mix(c, uTop, smoothstep(0.2, 0.85, d.y));
#ifdef STARS
  // On the faces of a cube, so they stay round when a climber looks straight up.
  vec3 k = abs(d);
  float face = k.y > max(k.x, k.z) ? 1.0 : k.x > k.z ? 2.0 : 3.0;
  vec2 g = face == 1.0 ? d.xz / k.y : face == 2.0 ? d.zy / k.x : d.xy / k.z;
  g = g * 22.0 + face * 97.0 * sign(face == 1.0 ? d.y : face == 2.0 ? d.x : d.z);
  vec2 id = floor(g);
  float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5453);
  vec2 o = vec2(fract(h * 17.3), fract(h * 91.7)) * 0.6 + 0.2;
  float s = smoothstep(0.12, 0.02, length(fract(g) - o)) * step(0.72, h);
  c += s * smoothstep(0.03, 0.2, d.y);
#endif
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const sky = new Mesh(new SphereGeometry(1, 24, 16), material);
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  return sky;
}

/** One puffy cloud about 2 units wide, flat at the bottom. */
function cloudShape(): Paint {
  const p = new Paint();
  const low = 0x9fb8e8;
  p.add(SHAPES.ball, [0, 0.1, 0], [0.62, 0.5, 0.55], low, 0xffffff);
  p.add(SHAPES.ball, [0.6, 0, 0.1], [0.46, 0.34, 0.42], low, 0xffffff);
  p.add(SHAPES.ball, [-0.62, 0, 0], [0.48, 0.36, 0.42], low, 0xffffff);
  p.add(SHAPES.ball, [0.2, 0.02, 0.42], [0.46, 0.34, 0.36], low, 0xffffff);
  p.add(SHAPES.ball, [-0.25, 0, -0.4], [0.44, 0.33, 0.36], low, 0xffffff);
  return p;
}

/** A small far-off island, about 9 units wide, with two of the theme's props. */
function isletShape(theme: Theme): Paint {
  const p = new Paint();
  const [a, b] = theme.ground.layers;
  const skirt = theme.floor.kind === "sea" ? 0xffffff : theme.floor.light;
  p.add(SHAPES.dome, [0, 0, 0], [5.2, 0.16, 4.5], skirt);
  p.add(SHAPES.dome, [0, 0, 0], [4.4, 1.5, 3.7], a, b);
  p.add(
    SHAPES.dome,
    [0, 0.75, 0],
    [3.9, 1.3, 3.2],
    theme.ground.a,
    theme.ground.b,
  );
  const [one, two] = theme.props.big;
  for (const [kind, x, z, s] of [
    [one, -1, -0.4, 1.4],
    [two, 1.5, 0.7, 1.05],
  ] as const) {
    if (!kind) continue;
    const prop = createProp(kind, theme);
    p.merge(prop.lit, [x, 1.7, z], s, 0.6);
    p.merge(prop.glow, [x, 1.7, z], s, 0.6);
  }
  return p;
}

export function createEnvironment(
  scene: Scene,
  theme: Theme,
  opts: EnvironmentOptions = {},
): Environment {
  const floorY = opts.floorY ?? -14;
  const [zNear, zFar] = opts.zRange ?? [30, -160];
  const cloudY = opts.cloudY ?? -5;
  const half = opts.shadowHalf ?? 20;

  scene.background = new Color(theme.sky.horizon);
  if (opts.fog !== false)
    scene.fog = new Fog(theme.sky.horizon, theme.fog.near, theme.fog.far);

  const hemi = new HemisphereLight(
    theme.hemi.sky,
    theme.hemi.ground,
    theme.hemi.intensity * 1.15,
  );
  const sun = new DirectionalLight(theme.sun.color, theme.sun.intensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
  sun.shadow.radius = 3;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, {
    left: -half,
    right: half,
    top: half,
    bottom: -half,
    near: 5,
    far: 90,
  });

  const sky = createSky(theme);
  const ripple = createRippleTexture();
  const water = createFloorMaterial(theme, ripple);
  const floor = new Mesh(
    new PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2),
    water.material,
  );
  floor.position.y = floorY;

  // Clouds: a loose field on both sides, kept low near the course.
  const rnd = sceneryRandom(4242);
  const spots: CloudSpot[] = [...(opts.clouds ?? [])];
  const drifting = spots.length;
  const count = Math.round(Math.min(46, 14 + (zNear - zFar) / 7));
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const off = 17 + rnd() * 55;
    spots.push({
      x: side * off,
      y: floorY + 2 + rnd() * Math.max(1, cloudY - floorY - 2),
      z: zNear + 20 + (zFar - zNear - 60) * ((i + rnd()) / count),
      size: 2.2 + rnd() * 3.6,
    });
  }
  const cloudMat = new MeshLambertMaterial({
    vertexColors: true,
    color: theme.cloud,
    emissive: theme.cloud,
    emissiveIntensity: 0.25,
  });
  const clouds = new InstancedMesh(
    cloudShape().build(),
    cloudMat,
    spots.length,
  );
  clouds.frustumCulled = false;
  const isletMat = new MeshLambertMaterial({ vertexColors: true, side: 2 });
  const isletCount = Math.max(6, Math.round((zNear - zFar) / 13));
  const islets = new InstancedMesh(
    isletShape(theme).build(),
    isletMat,
    isletCount,
  );
  islets.frustumCulled = false;
  const m = new Matrix4();
  for (let i = 0; i < isletCount; i++) {
    const side = i % 3 === 2 ? 1 : -1;
    const s = 0.8 + rnd() * 0.9;
    m.makeRotationY(rnd() * 0.8 - 0.4).scale(new Vector3(s, s, s));
    m.setPosition(
      side * (19 + rnd() * 26),
      floorY,
      zNear - 20 + ((zFar - zNear) * (i + rnd() * 0.7)) / isletCount,
    );
    islets.setMatrixAt(i, m);
  }
  const placeClouds = (t: number, from: number) => {
    for (let i = from; i < spots.length; i++) {
      const s = spots[i] as CloudSpot;
      const sway = Math.sin(t * 0.12 + i * 1.7) * 2.5;
      m.makeScale(s.size, s.size * 0.8, s.size * 0.9);
      m.setPosition(s.x + (i < drifting ? sway * 0.3 : sway), s.y, s.z);
      clouds.setMatrixAt(i, m);
    }
    clouds.instanceMatrix.needsUpdate = true;
  };
  placeClouds(0, 0);

  const added = [hemi, sun, sun.target, sky, floor, islets, clouds];
  scene.add(...added);

  let time = 0;
  const lightX = new Vector3(0, 1, 0).cross(SUN_DIR).normalize();
  const lightY = SUN_DIR.clone().cross(lightX);
  return {
    sun,
    update(dt, focus) {
      time += dt;
      water.time.value = time;
      placeClouds(time, 0);
      floor.position.x = focus.x;
      floor.position.z = focus.z;
      // Whole-texel steps in the light's own axes keep shadow edges still.
      const at = sun.target.position.set(focus.x, focus.y, focus.z - 5);
      const texel = (half * 2) / sun.shadow.mapSize.x;
      for (const axis of [lightX, lightY]) {
        const d = at.dot(axis);
        at.addScaledVector(axis, Math.round(d / texel) * texel - d);
      }
      sun.position
        .copy(sun.target.position)
        .addScaledVector(SUN_DIR, SUN_DISTANCE);
    },
    dispose() {
      scene.remove(...added);
      scene.fog = null;
      sky.geometry.dispose();
      sky.material.dispose();
      floor.geometry.dispose();
      water.material.dispose();
      ripple.dispose();
      islets.geometry.dispose();
      isletMat.dispose();
      islets.dispose();
      clouds.geometry.dispose();
      cloudMat.dispose();
      clouds.dispose();
      hemi.dispose();
      sun.dispose();
    },
  };
}
