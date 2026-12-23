/**
 * Critter gallery for looking at the art, dev server only (not in the build):
 * http://localhost:5173/dev/gallery.html?sheet=front
 *   sheet: front, race, side, phases, hats, wear, react, slots, portraits, gadgets
 *     (each one idle and active, from the race camera and the front), cards or
 *     quirks (looping; from the race camera and the front)
 *   slot: for the wear sheet, neck, face, back or hat: all things of that place;
 *     with thing=<id>,<id> those things together, on all species
 *   gadget: only this gadget id; with it the gadgets sheet shows all species
 *   columns: how many hats in a row
 *   view: camera of the hats sheet (front, race, side, behind); two with a comma for wear
 *   species: only these species ids, with commas between
 *   phase: pose for front, race and side (idle, run, swim, climbUp, lip, glide)
 *   colour: "rrggbb" for every critter
 *   pattern: with the fur pattern of a best friend
 */
import {
  AmbientLight,
  AxesHelper,
  Color,
  DirectionalLight,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  WebGLRenderer,
} from "three";
import { SLOTS } from "../src/core/cosmetics";
import { SPECIES } from "../src/core/critters";
import { findGadget, GADGETS } from "../src/core/gadgets";
import type { Critter, Slot, Terrain, Worn } from "../src/core/types";
import {
  type AttachSlot,
  type CritterModel,
  createCritterModel,
  type Reaction,
} from "../src/view/critterModels";
import { HAT_IDS } from "../src/view/critters/hats";
import { SPECIES_IDS } from "../src/view/critters/species";
import { WEAR_IDS } from "../src/view/critters/wear";
import { createGadgetModel, type GadgetModel } from "../src/view/gadgetModels";
import {
  critterPortrait,
  gadgetPortrait,
  wearPortrait,
} from "../src/view/portraits";
import { createQuirkPlayer, type QuirkPlayer } from "../src/view/quirks";
import type { Phase } from "../src/view/trackPath";

type View = "front" | "race" | "side" | "behind";
type Pose = Phase | "idle";
interface Cell {
  label: string;
  species: string;
  view: View;
  pose: Pose;
  wear?: string[];
  react?: Reaction;
  slots?: boolean;
  gadget?: string;
  quirk?: string;
  active?: boolean;
}

const COLOURS: Record<string, string> = {
  beaver: "#a5672f",
  fox: "#f07a26",
  "flying-squirrel": "#7d93c8",
  otter: "#7a4f38",
  hare: "#c9a27a",
  goat: "#f3e8d6",
  "red-panda": "#cf4f25",
  puffin: "#2f3a56",
  hedgehog: "#96603f",
  "barn-owl": "#dc9c42",
  turtle: "#46b08a",
  frog: "#7cc63f",
  koala: "#a3a4bd",
  bat: "#8a52a8",
  pig: "#f7a1b8",
  cougar: "#e2aa6c",
  lion: "#f2b23e",
  penguin: "#25262d",
};
const POSES: Pose[] = ["idle", "run", "swim", "climbUp", "lip", "glide"];
const SHEETS = [
  "front",
  "race",
  "side",
  "phases",
  "hats",
  "wear",
  "react",
  "slots",
  "portraits",
  "gadgets",
  "cards",
  "quirks",
];

const params = new URLSearchParams(location.search);
const sheet = params.get("sheet") ?? "front";
const only = params.get("species");
const forced = params.get("colour");
const species = SPECIES_IDS.filter((s) => !only || only.split(",").includes(s));
const colourOf = (s: string) =>
  forced ? `#${forced}` : (COLOURS[s] ?? "#b07a4a");
/** Things by id, each in its own place. */
function wornFrom(ids: readonly string[]): Pick<Critter, "hat" | "wear"> {
  const out: { hat?: string; wear: Worn } = { wear: {} };
  for (const slot of SLOTS) {
    const id = ids.find((i) => WEAR_IDS[slot].includes(i));
    if (id && slot === "hat") out.hat = id;
    else if (id && slot !== "hat") out.wear[slot] = id;
  }
  return out;
}
const critterFor = (s: string, wear: string[] = []): Critter => ({
  id: s,
  name: s,
  speciesId: s,
  colour: colourOf(s),
  stats: { run: 5, swim: 5, climb: 5, fly: 5 },
  ...wornFrom(wear),
  ...(params.has("pattern") ? { looks: ["pattern" as const] } : {}),
});

const nav = document.querySelector("nav") as HTMLElement;
for (const s of SHEETS) {
  const a = document.createElement("a");
  a.href = `?sheet=${s}${only ? `&species=${only}` : ""}`;
  a.textContent = s;
  nav.append(a);
}

const POSE_ON: Record<Terrain, Pose> = {
  run: "run",
  swim: "swim",
  climb: "climbUp",
  fly: "glide",
};
/** How a critter moves on a gadget's first terrain. */
const poseFor = (id: string) => POSE_ON[findGadget(id)?.terrains[0] ?? "run"];

function quirkCells(): { list: Cell[]; columns: number } {
  const list = SPECIES.filter((s) => species.includes(s.id)).flatMap((s) =>
    s.quirks.flatMap((q) =>
      (["race", "front"] as const).map(
        (view): Cell => ({
          label: q.id,
          species: s.id,
          view,
          pose: POSE_ON[q.terrain],
          quirk: q.id,
        }),
      ),
    ),
  );
  return { list, columns: only ? 4 : 8 };
}

function gadgetCells(): { list: Cell[]; columns: number } {
  const one = params.get("gadget");
  const ids = GADGETS.map((g) => g.id).filter((id) => !one || id === one);
  const list = ids.flatMap((id, i) =>
    (one ? species : [species[i % species.length] as string]).flatMap((s) =>
      (["race", "front"] as const).flatMap((view) =>
        [false, true].map(
          (active): Cell => ({
            label: one ? `${s} ${active ? "on" : ""}` : active ? "active" : id,
            species: s,
            view,
            pose: active ? poseFor(id) : "idle",
            gadget: id,
            active,
          }),
        ),
      ),
    ),
  );
  return { list, columns: 8 };
}

function cells(): { list: Cell[]; columns: number } {
  const pose = (params.get("phase") ?? "idle") as Pose;
  switch (sheet) {
    case "phases": {
      const views: View[] = only ? ["race", "front", "side"] : ["race"];
      const list = species.flatMap((s) =>
        views.flatMap((view) =>
          POSES.map(
            (p): Cell => ({ label: `${s} ${p}`, species: s, view, pose: p }),
          ),
        ),
      );
      return { list, columns: POSES.length };
    }
    case "hats":
      return {
        list: species.flatMap((s) =>
          HAT_IDS.map(
            (hat): Cell => ({
              label: only ? hat : `${s} ${hat}`,
              species: s,
              view: (params.get("view") ?? "front") as View,
              pose: "idle",
              wear: [hat],
            }),
          ),
        ),
        columns: Number(params.get("columns")) || (only ? 4 : HAT_IDS.length),
      };
    case "wear": {
      const slot = (params.get("slot") ?? "neck") as Slot;
      const things = params.get("thing")?.split(",");
      const views = params.get("view")?.split(",") ?? ["front", "race"];
      const sets = things ? [things] : WEAR_IDS[slot].map((id) => [id]);
      const list = (things || only ? species : ["fox"]).flatMap((s) =>
        sets.flatMap((wear) =>
          views.map(
            (view): Cell => ({
              label: things ? s : (wear[0] ?? ""),
              species: s,
              view: view as View,
              pose,
              wear,
              ...(params.has("gadget")
                ? { gadget: params.get("gadget") as string }
                : {}),
            }),
          ),
        ),
      );
      return { list, columns: Number(params.get("columns")) || 8 };
    }
    case "react":
      return {
        list: (["celebrate", "stumble", "hop"] as const).flatMap((react) =>
          species.map(
            (s): Cell => ({
              label: `${s} ${react}`,
              species: s,
              view: "front",
              pose: "idle",
              react,
            }),
          ),
        ),
        columns: species.length,
      };
    case "quirks":
      return quirkCells();
    case "gadgets":
      return gadgetCells();
    case "slots":
      return {
        list: species.map((s) => ({
          label: `${s} slots`,
          species: s,
          view: "side" as const,
          pose: "idle" as const,
          slots: true,
        })),
        columns: 4,
      };
    default: {
      const view: View = sheet === "race" || sheet === "side" ? sheet : "front";
      return {
        list: species.map((s) => ({ label: s, species: s, view, pose })),
        columns: Math.min(4, species.length),
      };
    }
  }
}

const VIEWS: Record<View, { pos: [number, number, number]; aim: number }> = {
  front: { pos: [-2.6, 2.3, -6.4], aim: 0.92 },
  race: { pos: [3.1, 6.6, 4.4], aim: 0.75 },
  side: { pos: [7, 1.6, -0.6], aim: 0.92 },
  behind: { pos: [0, 4.2, 6.2], aim: 0.92 },
};

function showSlots(model: CritterModel) {
  const slots: AttachSlot[] = ["head", "back", "hands", "feet", "under"];
  for (const slot of slots) {
    const o = new AxesHelper(0.2);
    if (slot === "hands" || slot === "feet")
      for (const name of ["left", "right"]) {
        const c = new AxesHelper(0.12);
        c.name = name;
        o.add(c);
      }
    model.attach(slot, o);
  }
}

function start() {
  const stage = document.getElementById("stage") as HTMLElement;
  const { list, columns } = cells();
  const rows = Math.ceil(list.length / columns);
  const w = Math.floor(innerWidth / columns);
  const h =
    sheet === "phases" ||
    sheet === "hats" ||
    sheet === "wear" ||
    sheet === "gadgets" ||
    sheet === "quirks"
      ? w
      : Math.floor(Math.min(w * 1.15, (innerHeight - 32) / rows));
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(w * columns, h * rows);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.setScissorTest(true);
  stage.append(renderer.domElement);

  const camera = new PerspectiveCamera(26, w / h, 0.1, 60);
  const built = list.map((cell, i) => {
    // The same light as the race scene.
    const scene = new Scene();
    const water = cell.pose === "swim";
    scene.background = new Color(water ? 0x4fc3f7 : 0xbfe58d);
    scene.add(new AmbientLight(0xffffff, 1.2));
    const sun = new DirectionalLight(0xffffff, 2.2);
    sun.position.set(6, 12, 8);
    if (cell.view === "front") sun.position.set(-5, 9, -8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    Object.assign(sun.shadow.camera, {
      left: -3,
      right: 3,
      top: 3,
      bottom: -3,
      far: 30,
    });
    scene.add(sun);
    const ground = new Mesh(
      new PlaneGeometry(40, 40),
      new MeshStandardMaterial({ color: water ? 0x4fc3f7 : 0xb5df80 }),
    );
    const climbing = cell.pose === "climbUp" || cell.pose === "lip";
    if (!climbing) ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    if (cell.pose === "glide") ground.position.y = -1;
    scene.add(ground);
    const model = createCritterModel(critterFor(cell.species, cell.wear));
    if (cell.slots) showSlots(model);
    let gadget: GadgetModel | null = null;
    const gadgetMeshes: Mesh[] = [];
    if (cell.gadget) {
      gadget = createGadgetModel(cell.gadget);
      gadget.setActive(cell.active ?? false);
      gadget.object.traverse((o) => {
        if (o instanceof Mesh) gadgetMeshes.push(o);
      });
      model.attach(gadget.slot, gadget.object);
    }
    scene.add(model.root);
    const quirk: QuirkPlayer | null = cell.quirk
      ? createQuirkPlayer(model, null)
      : null;
    const label = document.createElement("div");
    label.className = "label";
    label.style.left = `${(i % columns) * w + 6}px`;
    label.style.top = `${Math.floor(i / columns) * h + 4}px`;
    stage.append(label);
    return { cell, scene, model, label, gadget, gadgetMeshes, quirk };
  });

  const stats: Record<string, { calls: number; triangles: number }> = {};
  let last = -1;
  let clock = 0;
  let nextReact = 0.3;
  const frame = (now: number) => {
    const dt = last < 0 ? 0 : Math.min((now - last) / 1000, 0.1);
    last = now;
    clock += dt;
    const fire = clock > nextReact;
    if (fire) nextReact = clock + 2.4;
    built.forEach(
      ({ cell, scene, model, label, gadget, gadgetMeshes, quirk }, i) => {
        const phase: Phase = cell.pose === "idle" ? "run" : cell.pose;
        const climbing = cell.pose === "climbUp" || cell.pose === "lip";
        const pitch = climbing
          ? Math.PI / 2
          : cell.pose === "glide"
            ? -0.25
            : 0;
        if (fire && cell.react) model.react(cell.react);
        model.update(dt, phase, pitch, cell.pose === "idle" ? 0 : 9);
        gadget?.update(dt);
        if (cell.quirk && quirk && !quirk.playing) quirk.play(cell.quirk);
        quirk?.update(dt);
        const v = VIEWS[cell.view];
        camera.position.set(...v.pos);
        if (climbing && cell.view === "front")
          camera.position.set(-2.6, 7, 2.5);
        camera.lookAt(0, v.aim, climbing ? 0.4 : 0);
        const x = (i % columns) * w;
        const y = (rows - 1 - Math.floor(i / columns)) * h;
        renderer.setViewport(x, y, w, h);
        renderer.setScissor(x, y, w, h);
        renderer.render(scene, camera);
        if (!label.textContent) {
          let calls = 0;
          let triangles = 0;
          // The gadgets sheet counts the gadget alone.
          const counted = gadget ? gadgetMeshes : [];
          if (!gadget)
            model.root.traverse((o) => {
              if (o instanceof Mesh) counted.push(o);
            });
          for (const o of counted) {
            calls++;
            const { count: drawn } = o.geometry.drawRange;
            const all = o.geometry.getIndex()?.count ?? 0;
            triangles += Math.min(all, drawn) / 3;
          }
          stats[cell.label] = { calls, triangles };
          label.textContent =
            h === w
              ? cell.label
              : `${cell.label}: ${calls} meshes, ${triangles} tris`;
        }
      },
    );
    window.__gallery = { ready: true, stats };
  };
  renderer.setAnimationLoop(frame);
}

declare global {
  interface Window {
    __gallery?: {
      ready: boolean;
      stats: Record<string, { calls: number; triangles: number }>;
    };
  }
}

if (sheet === "portraits") {
  const box = document.getElementById("portraits") as HTMLElement;
  for (const s of species)
    for (const hat of [undefined, ...HAT_IDS]) {
      const img = new Image();
      img.src = critterPortrait(s, colourOf(s), hat);
      img.title = `${s} ${hat ?? ""}`;
      box.append(img);
    }
  for (const id of Object.values(WEAR_IDS).flat()) {
    const img = new Image();
    img.src = wearPortrait(id);
    img.title = id;
    box.append(img);
  }
  window.__gallery = { ready: true, stats: {} };
} else if (sheet === "cards") {
  const box = document.getElementById("portraits") as HTMLElement;
  for (const g of GADGETS) {
    const img = new Image();
    img.src = gadgetPortrait(g.id);
    img.title = g.name;
    box.append(img);
  }
  window.__gallery = { ready: true, stats: {} };
} else start();
