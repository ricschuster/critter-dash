/**
 * One mesh per critter. The parts a critter is built from (fur, eyes, what it wears)
 * are merged into one geometry; every vertex follows exactly one bone, so a
 * critter is one draw call, and one more in the shadow pass. The shadow uses a
 * much coarser outline kept at the end of the same index buffer.
 */
import {
  type Bone,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  FrontSide,
  Matrix4,
  type Mesh,
  MeshStandardMaterial,
  type Side,
  Skeleton,
  SkinnedMesh,
  Sphere,
  Uint8BufferAttribute,
  Vector3,
} from "three";
import { PATTERN_SHADER, type Pattern } from "./pattern";

/** Roughness and strength of the soft bright edge, per kind of surface. */
const FINISH = {
  fur: [0.72, 0.5],
  gloss: [0.18, 0],
  hat: [0.6, 0],
} as const;
export type Finish = keyof typeof FINISH;

/** Geometry in the space of its bone. */
export interface SkinPiece {
  geo: BufferGeometry;
  /** Index into the skeleton's bones. */
  bone: number;
  finish: Finish;
  /** Extra placement inside the bone's space. */
  matrix?: Matrix4;
  /** Left out of the shadow. */
  noShadow?: boolean;
  /** How much of it a fur pattern covers: all, or only what is behind. */
  pattern?: "all" | "behind";
}

const PATTERN = { all: 1, behind: 0.5 } as const;

function skinMaterial(side: Side, pattern?: Pattern): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ vertexColors: true, side });
  m.customProgramCacheKey = () => (pattern ? "skin-pattern" : "skin");
  m.onBeforeCompile = (s) => {
    s.vertexShader = `attribute vec3 finish;\nvarying vec3 vFinish;\n${s.vertexShader.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvFinish = finish;",
    )}`;
    if (pattern) {
      s.uniforms.uShape = { value: pattern.shape };
      s.uniforms.uPattern = { value: pattern.colour };
      s.vertexShader = `varying vec3 vOwn;\nvarying vec3 vOwnNormal;\n${s.vertexShader.replace(
        "vFinish = finish;",
        "vFinish = finish;\nvOwn = position;\nvOwnNormal = normal;",
      )}`;
      s.fragmentShader = `${PATTERN_SHADER}\n${s.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      float covers = vFinish.z > 0.75 ? 1.0
        : vFinish.z > 0.25 ? smoothstep(-0.02, 0.05, vOwn.z + max(0.0, vOwn.y - 0.08) * 1.8) : 0.0;
      diffuseColor.rgb = mix(diffuseColor.rgb, uPattern, 0.92 * covers * patternMask());`,
      )}`;
    }
    s.fragmentShader = `varying vec3 vFinish;\n${s.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        "float roughnessFactor = vFinish.x;",
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
      float rimEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      totalEmissiveRadiance += (diffuseColor.rgb * 0.8 + 0.06) * pow(rimEdge, 2.6) * vFinish.y;`,
      )}`;
  };
  return m;
}

/** Shared by every critter; hats have thin brims, seen from both sides. */
const BARE = skinMaterial(FrontSide);
const HATTED = skinMaterial(DoubleSide);
/** One for each look with a fur pattern. */
const patterned = new Map<string, MeshStandardMaterial>();

function materialFor(hatted: boolean, pattern?: Pattern) {
  if (!pattern) return hatted ? HATTED : BARE;
  const key = `${pattern.shape}|${pattern.colour.getHex()}|${hatted}`;
  let m = patterned.get(key);
  if (!m) {
    m = skinMaterial(hatted ? DoubleSide : FrontSide, pattern);
    patterned.set(key, m);
  }
  return m;
}

/** Size of the cells that shadow vertices snap to (unit metres). */
const SHADOW_CELL = 0.05;

/**
 * Coarse triangles over the same vertices: all vertices in a cell become the
 * first one found there, and triangles that collapse are dropped.
 */
export function coarseIndex(
  position: BufferAttribute,
  index: ArrayLike<number>,
  cell: number,
): number[] {
  const first = new Map<string, number>();
  const snap = new Map<number, number>();
  const at = (i: number): number => {
    const known = snap.get(i);
    if (known !== undefined) return known;
    const key = [position.getX(i), position.getY(i), position.getZ(i)]
      .map((v) => Math.round(v / cell))
      .join();
    const v = first.get(key) ?? i;
    first.set(key, v);
    snap.set(i, v);
    return v;
  };
  const out: number[] = [];
  const seen = new Set<string>();
  for (let i = 0; i + 2 < index.length; i += 3) {
    const a = at(index[i] as number);
    const b = at(index[i + 1] as number);
    const c = at(index[i + 2] as number);
    if (a === b || b === c || a === c) continue;
    // The same triangle often comes back from several small ones.
    const low = Math.min(a, b, c);
    const turn = low === a ? [a, b, c] : low === b ? [b, c, a] : [c, a, b];
    const key = turn.join();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(a, b, c);
  }
  return out;
}

interface Skin {
  geo: BufferGeometry;
  /** Index range drawn on screen, and the one drawn into the shadow map. */
  shown: number;
  shadow: number;
}

function merge(pieces: readonly SkinPiece[]): Skin {
  const total = pieces.reduce(
    (n, p) => n + p.geo.getAttribute("position").count,
    0,
  );
  const pos = new Float32Array(total * 3);
  const nor = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const bones = new Uint8Array(total * 4);
  const weights = new Uint8Array(total * 4);
  const finish = new Uint8Array(total * 4);
  const shown: number[] = [];
  const shadow: number[] = [];
  const v = new Vector3();
  let base = 0;
  for (const { geo, bone, finish: kind, matrix, noShadow, pattern } of pieces) {
    const p = geo.getAttribute("position") as BufferAttribute;
    const n = geo.getAttribute("normal");
    const c = geo.getAttribute("color");
    for (let i = 0; i < p.count; i++) {
      const j = base + i;
      v.fromBufferAttribute(p, i);
      if (matrix) v.applyMatrix4(matrix);
      v.toArray(pos, j * 3);
      v.fromBufferAttribute(n, i);
      if (matrix) v.transformDirection(matrix);
      v.toArray(nor, j * 3);
      col.set([c.getX(i), c.getY(i), c.getZ(i)], j * 3);
      bones[j * 4] = bone;
      weights[j * 4] = 255;
      finish.set(
        [...FINISH[kind], pattern ? PATTERN[pattern] : 0].map((x) =>
          Math.round(x * 255),
        ),
        j * 4,
      );
    }
    const index =
      geo.getIndex()?.array ?? Array.from({ length: p.count }, (_, i) => i);
    for (const i of index) shown.push(base + i);
    if (!noShadow)
      for (const i of coarseIndex(p, index, SHADOW_CELL)) shadow.push(base + i);
    base += p.count;
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("normal", new BufferAttribute(nor, 3));
  geo.setAttribute("color", new BufferAttribute(col, 3));
  geo.setAttribute("skinIndex", new Uint8BufferAttribute(bones, 4));
  geo.setAttribute("skinWeight", new Uint8BufferAttribute(weights, 4, true));
  geo.setAttribute("finish", new Uint8BufferAttribute(finish, 4, true));
  geo.setIndex([...shown, ...shadow]);
  geo.setDrawRange(0, shown.length);
  return { geo, shown: shown.length, shadow: shadow.length };
}

const cache = new Map<string, Skin>();

/** Frees the graphics memory; whatever is still shown uploads again. */
export function releaseSkins(): void {
  for (const s of cache.values()) s.geo.dispose();
  BARE.dispose();
  HATTED.dispose();
  for (const m of patterned.values()) m.dispose();
  patterned.clear();
}

/** Room round the body's middle for every pose and jump (unit metres). */
const REACH = 1.35;

/**
 * The mesh for a set of bones. `key` names the look: the same key must always
 * come with the same pieces, which are merged only once.
 */
export function createSkin(
  key: string,
  bones: Bone[],
  pieces: () => SkinPiece[],
  hatted: boolean,
  pattern?: Pattern,
): Mesh {
  let skin = cache.get(key);
  if (!skin) {
    skin = merge(pieces());
    cache.set(key, skin);
  }
  const { geo, shown, shadow } = skin;
  const mesh = new SkinnedMesh(geo, materialFor(hatted, pattern));
  // Vertices are in bone space already, so nothing has to be undone.
  mesh.bind(
    new Skeleton(
      bones,
      bones.map(() => new Matrix4()),
    ),
    new Matrix4(),
  );
  mesh.boundingSphere = new Sphere(new Vector3(0, 0.45, 0), REACH);
  mesh.castShadow = true;
  mesh.onBeforeShadow = () => geo.setDrawRange(shown, shadow);
  mesh.onAfterShadow = () => geo.setDrawRange(0, shown);
  return mesh;
}
