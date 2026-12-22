/**
 * Bakes the props of one stretch of track into a single mesh: one draw call,
 * and one more in the shadow pass, however many kinds stand there. Lit and
 * glowing parts share a material; the colour's fourth number says which. The
 * index buffer holds every shape twice: in full (shadow casters first), then
 * coarse, for stretches far from the camera.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { coarseIndex } from "./critters/skin";
import type { Paint } from "./paint";
import type { PropShape } from "./props";

export interface PropPlace {
  shape: PropShape;
  x: number;
  y: number;
  z: number;
  size: number;
  /** Turn about y (radians). */
  turn: number;
  /** Brightness of the lit parts, near 1. */
  tone: number;
  castShadow: boolean;
}

/** From this far on, props are drawn coarsely (metres). */
const FAR = 48;
/** Vertices this close together become one in the coarse shapes (metres). */
const FAR_CELL = 0.36;

/** Colours are stored from 0 to 1; a bright tone may go a little over. */
const HEADROOM = 1.1;

export function createPropMaterial(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({
    vertexColors: true,
    side: 2,
    color: new Color(HEADROOM, HEADROOM, HEADROOM),
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `outgoingLight = mix(outgoingLight, diffuseColor.rgb, vColor.a);
      #include <opaque_fragment>`,
    );
  };
  return m;
}

/** Built once per kind and kept for the length of the bake. */
export type ShapeCache = Map<
  PropShape,
  { lit: Welded | null; glow: Welded | null }
>;

interface Welded {
  geo: BufferGeometry;
  full: ArrayLike<number>;
  coarse: ArrayLike<number>;
}

function weld(paint: Paint): Welded | null {
  if (paint.empty) return null;
  const geo = mergeVertices(paint.build(), 1e-3);
  const full = geo.getIndex()?.array ?? [];
  const position = geo.getAttribute("position") as BufferAttribute;
  const coarse = coarseIndex(position, full, FAR_CELL);
  // Tiny things would vanish: those keep their full shape.
  return { geo, full, coarse: coarse.length < 24 ? full : coarse };
}

export function bakeProps(
  places: readonly PropPlace[],
  material: MeshLambertMaterial,
  cache: ShapeCache,
): Mesh {
  const parts = places.flatMap((place) => {
    let g = cache.get(place.shape);
    if (!g) {
      const { lit, glow } = place.shape;
      g = { lit: weld(lit), glow: weld(glow) };
      cache.set(place.shape, g);
    }
    return [
      ...(g.lit ? [{ place, ...g.lit, glow: false }] : []),
      ...(g.glow ? [{ place, ...g.glow, glow: true }] : []),
    ];
  });
  // What casts a shadow comes first, so the shadow pass can stop there.
  const casts = (p: (typeof parts)[number]) => p.place.castShadow && !p.glow;
  parts.sort((a, b) => Number(casts(b)) - Number(casts(a)));
  const total = parts.reduce(
    (n, p) => n + p.geo.getAttribute("position").count,
    0,
  );
  const full: number[] = [];
  const coarse: number[] = [];
  let shadow = 0;

  const pos = new Float32Array(total * 3);
  const nor = new Int8Array(total * 4);
  const col = new Uint16Array(total * 4);
  let v = 0;
  for (const part of parts) {
    const { place, geo, glow } = part;
    for (const i of Array.from(part.full)) full.push(v + i);
    for (const i of Array.from(part.coarse)) coarse.push(v + i);
    if (casts(part)) shadow = full.length;
    const P = geo.getAttribute("position").array;
    const N = geo.getAttribute("normal").array;
    const C = geo.getAttribute("color").array;
    const c = Math.cos(place.turn);
    const s = Math.sin(place.turn);
    const k = glow ? 1 : place.tone;
    const tone = [k, k, k * (glow ? 1 : 0.97)];
    for (let i = 0; i < P.length; i += 3, v++) {
      const x = (P[i] as number) * place.size;
      const z = (P[i + 2] as number) * place.size;
      pos[v * 3] = place.x + x * c + z * s;
      pos[v * 3 + 1] = place.y + (P[i + 1] as number) * place.size;
      pos[v * 3 + 2] = place.z + z * c - x * s;
      const nx = N[i] as number;
      const nz = N[i + 2] as number;
      nor[v * 4] = Math.round((nx * c + nz * s) * 127);
      nor[v * 4 + 1] = Math.round((N[i + 1] as number) * 127);
      nor[v * 4 + 2] = Math.round((nz * c - nx * s) * 127);
      for (let j = 0; j < 3; j++) {
        const q = ((C[i + j] as number) * (tone[j] as number)) / HEADROOM;
        col[v * 4 + j] = Math.round(Math.min(1, q) * 65535);
      }
      col[v * 4 + 3] = glow ? 65535 : 0;
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(pos, 3));
  geo.setAttribute("normal", new BufferAttribute(nor, 4, true));
  geo.setAttribute("color", new BufferAttribute(col, 4, true));
  geo.setIndex([...full, ...coarse]);
  geo.computeBoundingSphere();
  geo.setDrawRange(0, full.length);
  const middle = geo.boundingSphere?.center ?? new Vector3();
  const mesh = new Mesh(geo, material);
  mesh.receiveShadow = true;
  mesh.castShadow = shadow > 0;
  mesh.onBeforeRender = (_renderer, _scene, camera) => {
    if (camera.position.distanceTo(middle) > FAR)
      geo.setDrawRange(full.length, coarse.length);
    else geo.setDrawRange(0, full.length);
  };
  mesh.onBeforeShadow = () => geo.setDrawRange(0, shadow);
  return mesh;
}
