/**
 * Small pictures of critters for menus, as cached data URLs. One offscreen
 * renderer is shared by every portrait; `snapshot` is open to other subjects.
 * Without WebGL the answer is an empty string, never an error.
 */

import {
  Box3,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Plane,
  Scene,
  SkinnedMesh,
  Vector3,
  WebGLRenderer,
} from "three";
import type { BoxKind } from "../core/boxKinds";
import { lookKey } from "../core/look";
import type { FestivalId } from "../core/season";
import type { Worn } from "../core/types";
import { boxPaint, LID_AT } from "./boxModels";
import { createCritterModel } from "./critterModels";
import { partsFor } from "./critters/species";
import { wearAlone } from "./critters/wear";
import { gadgetForDisplay } from "./gadgetModels";
import { habitatItemForDisplay } from "./habitat";

/** Pixels per side. */
export const PORTRAIT_SIZE = 256;

interface Studio {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
}

export interface Subject {
  object: Object3D;
  /** The part that must be in frame; the whole object when left out. */
  frame?: Object3D;
  /** Extra room below the framed part (metres). */
  below?: number;
  /** Direction from the subject to the camera. */
  from: Vector3;
  /** Room around the subject; 1 touches the edges. */
  margin?: number;
  /** A bust: nothing behind the framed part shows, and the bottom is round. */
  bust?: boolean;
  /** Pixels per side, PORTRAIT_SIZE when left out. */
  size?: number;
}

let studio: Studio | null = null;
let broken = false;
const cache = new Map<string, string>();

function openStudio(): Studio | null {
  if (studio && !studio.renderer.getContext().isContextLost()) return studio;
  if (broken) return null;
  studio?.renderer.dispose();
  studio = null;
  try {
    const renderer = new WebGLRenderer({ antialias: true, alpha: true });
    // As in setupRenderer: the check waits for the driver, at the game's start.
    renderer.debug.checkShaderErrors = import.meta.env.DEV;
    renderer.setPixelRatio(1);
    renderer.setSize(PORTRAIT_SIZE, PORTRAIT_SIZE, false);
    renderer.setClearColor(0x000000, 0);
    const scene = new Scene();
    scene.add(new HemisphereLight(0xffffff, 0xffd9b8, 2.1));
    const key = new DirectionalLight(0xfff1d6, 2.4);
    key.position.set(-3, 5, -5);
    const back = new DirectionalLight(0xbfe4ff, 1.6);
    back.position.set(4, 4, 5);
    scene.add(key, back);
    studio = { renderer, scene, camera: new PerspectiveCamera(24, 1, 0.1, 60) };
  } catch {
    broken = true;
  }
  return studio;
}

const isUnder = (o: Object3D | null, top: Object3D): boolean =>
  o !== null && (o === top || isUnder(o.parent, top));

/** Bounds of the parts of `object` that belong to `frame`, seen by `view`. */
function boundsIn(object: Object3D, frame: Object3D, view: Matrix4): Box3 {
  const box = new Box3();
  const p = new Vector3();
  object.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    const pos = o.geometry.getAttribute("position");
    if (o instanceof SkinnedMesh) {
      // A critter is one mesh: its bones say which vertices count.
      const wanted = o.skeleton.bones.map((b) => isUnder(b, frame));
      const bone = o.geometry.getAttribute("skinIndex");
      o.skeleton.update();
      for (let i = 0; i < pos.count; i++)
        if (wanted[bone.getX(i)])
          box.expandByPoint(
            o
              .getVertexPosition(i, p)
              .applyMatrix4(o.matrixWorld)
              .applyMatrix4(view),
          );
      return;
    }
    if (!isUnder(o, frame)) return;
    for (let i = 0; i < pos.count; i++)
      box.expandByPoint(
        p
          .fromBufferAttribute(pos, i)
          .applyMatrix4(o.matrixWorld)
          .applyMatrix4(view),
      );
  });
  return box;
}

/** The picture with its lower half cut to a half circle, as a data URL. */
function roundBottom(from: HTMLCanvasElement, side: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const c = canvas.getContext("2d");
  if (!c) return from.toDataURL("image/png");
  const r = side / 2;
  c.moveTo(0, 0);
  c.lineTo(side, 0);
  c.lineTo(side, r);
  c.arc(r, r, r, 0, Math.PI);
  c.closePath();
  c.clip();
  c.drawImage(from, 0, 0);
  return canvas.toDataURL("image/png");
}

/** What the portrait renderer holds on the graphics card, for tests. */
export function portraitMemory(): { geometries: number; textures: number } {
  const { geometries = 0, textures = 0 } = studio?.renderer.info.memory ?? {};
  return { geometries, textures };
}

/**
 * Takes a drawn subject off the graphics card: the picture is all that is
 * needed of it. Shapes shared with a scene on screen upload there again.
 */
function letGo(object: Object3D): void {
  object.removeFromParent();
  object.traverse((o) => {
    if (o instanceof Mesh) o.geometry.dispose();
    if (o instanceof SkinnedMesh) o.skeleton.dispose();
  });
}

/** Draw a subject once and remember it under `key`. */
export function snapshot(key: string, make: () => Subject): string {
  const known = cache.get(key);
  if (known !== undefined) return known;
  const s = openStudio();
  if (!s) return "";
  let object: Object3D | null = null;
  try {
    const subject = make();
    object = subject.object;
    s.scene.add(object);
    object.updateMatrixWorld(true);
    // Measure as the camera sees it, so the picture is centred.
    const turn = new Matrix4().lookAt(
      subject.from,
      new Vector3(),
      new Vector3(0, 1, 0),
    );
    const box = boundsIn(
      object,
      subject.frame ?? object,
      turn.clone().invert(),
    );
    box.min.y -= subject.below ?? 0;
    const mid = box.getCenter(new Vector3()).applyMatrix4(turn);
    const size = box.getSize(new Vector3());
    const half = (Math.max(size.x, size.y) / 2) * (subject.margin ?? 1.1);
    const far = half / Math.tan((s.camera.fov * Math.PI) / 360) + size.z / 2;
    s.camera.position
      .copy(subject.from)
      .normalize()
      .multiplyScalar(far)
      .add(mid);
    s.camera.lookAt(mid);
    const side = subject.size ?? PORTRAIT_SIZE;
    s.renderer.setSize(side, side, false);
    if (subject.bust) {
      // Critters look down -z, so their back and tail are at a higher z.
      const { max } = boundsIn(object, subject.frame ?? object, new Matrix4());
      s.renderer.clippingPlanes = [new Plane(new Vector3(0, 0, -1), max.z)];
    }
    s.renderer.render(s.scene, s.camera);
    const url = subject.bust
      ? roundBottom(s.renderer.domElement, side)
      : s.renderer.domElement.toDataURL("image/png");
    if (s.renderer.getContext().isContextLost()) return "";
    cache.set(key, url);
    return url;
  } catch {
    return "";
  } finally {
    s.renderer.clippingPlanes = [];
    if (object) letGo(object);
  }
}

/**
 * Head and shoulders from the front, a little to one side; or all of it from
 * behind, for what is on its back.
 */
export function critterPortrait(
  speciesId: string,
  colourHex: string,
  hat?: string,
  pattern = false,
  wear: Worn = {},
  behind = false,
): string {
  const colour = colourHex.toLowerCase();
  const key = `critter|${lookKey({ speciesId, colour, hat, wear })}|${pattern}${behind ? "|behind" : ""}`;
  return snapshot(key, () => {
    const model = createCritterModel({
      id: "portrait",
      name: "",
      speciesId,
      colour: colourHex,
      stats: { run: 0, swim: 0, climb: 0, fly: 0 },
      ...(hat ? { hat } : {}),
      wear,
      ...(pattern ? { looks: ["pattern"] } : {}),
    });
    model.update(0, "run", 0, 0);
    if (behind) {
      model.head.rotation.set(0, 0.25, 0);
      return {
        object: model.root,
        from: new Vector3(0.55, 0.4, 1),
        margin: 1.02,
      };
    }
    model.head.rotation.set(0.02, 0, -0.06);
    return {
      object: model.root,
      // Head with ears and hat, plus a little of the shoulders.
      frame: model.head,
      below: wear.neck ? 0.2 : 0.02,
      from: new Vector3(-0.5, 0.16, -1),
      margin: 1.04,
      bust: true,
    };
  });
}

/** The whole critter, large, for the app icon (scripts/icons.ts). */
export function iconPicture(speciesId: string, colour: string): string {
  return snapshot(`icon|${speciesId}|${colour}`, () => {
    const model = createCritterModel({
      id: "icon",
      name: "",
      speciesId,
      colour,
      stats: { run: 0, swim: 0, climb: 0, fly: 0 },
    });
    model.update(0, "run", 0, 0);
    return {
      object: model.root,
      from: new Vector3(-0.5, 0.2, -1),
      margin: 1,
      size: 1024,
    };
  });
}

/**
 * One run cycle seen from the side, running to the right, as a strip of square
 * frames in a WebP data URL, for the load screen (scripts/icons.ts). One camera
 * covers every frame, so the critter does not jitter.
 */
export function runStrip(
  speciesId: string,
  colour: string,
  frames = 8,
  side = PORTRAIT_SIZE,
): string {
  const s = openStudio();
  if (!s) return "";
  const speed = 4;
  // The animator's stride rate, so the last frame leads into the first.
  const rate =
    (5 + speed * 0.85) * (partsFor(speciesId, colour).traits.cadence ?? 1);
  const model = createCritterModel({
    id: "strip",
    name: "",
    speciesId,
    colour,
    stats: { run: 0, swim: 0, climb: 0, fly: 0 },
  });
  const step = (dt: number) => {
    model.update(dt, "run", 0, speed);
    model.root.updateMatrixWorld(true);
  };
  const dt = (Math.PI * 2) / (frames * rate);
  const from = new Vector3(1, 0.12, -0.2).normalize();
  const turn = new Matrix4().lookAt(from, new Vector3(), new Vector3(0, 1, 0));
  const view = turn.clone().invert();
  s.scene.add(model.root);
  try {
    // A first cycle to measure, a second to draw.
    const box = new Box3();
    step(0);
    for (let i = 0; i < frames; i++) {
      box.union(boundsIn(model.root, model.root, view));
      step(dt);
    }
    const mid = box.getCenter(new Vector3()).applyMatrix4(turn);
    const size = box.getSize(new Vector3());
    const half = (Math.max(size.x, size.y) / 2) * 1.06;
    const far = half / Math.tan((s.camera.fov * Math.PI) / 360) + size.z / 2;
    s.camera.position.copy(from).multiplyScalar(far).add(mid);
    s.camera.lookAt(mid);
    s.renderer.setSize(side, side, false);
    const strip = document.createElement("canvas");
    strip.width = side * frames;
    strip.height = side;
    const c = strip.getContext("2d");
    if (!c) return "";
    for (let i = 0; i < frames; i++) {
      s.renderer.render(s.scene, s.camera);
      c.drawImage(s.renderer.domElement, i * side, 0);
      step(dt);
    }
    return strip.toDataURL("image/webp", 0.9);
  } finally {
    letGo(model.root);
  }
}

/** The whole gadget, switched on, from the front and above to one side. */
export function gadgetPortrait(id: string): string {
  return snapshot(`gadget|${id}`, () => ({
    object: gadgetForDisplay(id),
    from: new Vector3(-0.75, 0.75, -1),
    margin: 1.06,
  }));
}

/** A thing to wear on its own; those for the back are seen from behind. */
export function wearPortrait(id: string): string {
  return snapshot(`wear|${id}`, () => {
    const made = wearAlone(id);
    if (!made) throw new Error(`Unknown thing to wear ${id}`);
    const material = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
      side: DoubleSide,
    });
    return {
      object: new Mesh(made.geometry, material),
      from: made.behind
        ? new Vector3(0.45, 0.35, 1)
        : new Vector3(
            id === "moustache" ? -0.1 : -0.45,
            id === "moustache" ? 0.1 : 0.45,
            -1,
          ),
      margin: 1.08,
    };
  });
}

/** A habitat item on its own, from the front and above to one side. */
export function itemPortrait(id: string): string {
  let made: ReturnType<typeof habitatItemForDisplay> | null = null;
  const url = snapshot(`habitat|${id}`, () => {
    made = habitatItemForDisplay(id);
    // Items look to +z, and the studio's camera stands at -z.
    made.object.rotation.y = Math.PI;
    const flat = /path|stones/.test(id);
    return {
      object: made.object,
      from: new Vector3(flat ? -1.1 : -0.4, flat ? 1 : 0.35, -1),
      margin: 1.04,
    };
  });
  (made as ReturnType<typeof habitatItemForDisplay> | null)?.dispose();
  return url;
}

/** A closed box; a Festival Box in the look of that festival. */
export function boxPortrait(kind: BoxKind, festival?: FestivalId): string {
  const key = kind === "festival" ? `${kind}|${festival}` : kind;
  return snapshot(`box|${key}`, () => {
    const { body, lid } = boxPaint(kind, festival);
    const material = new MeshLambertMaterial({ vertexColors: true });
    const top = new Mesh(lid.build(), material);
    top.position.y = LID_AT;
    // The front is at +z, and the studio's camera stands at -z.
    const object = new Group().add(new Mesh(body.build(), material), top);
    object.rotation.y = Math.PI;
    return { object, from: new Vector3(-0.42, 0.42, -1), margin: 1.03 };
  });
}
