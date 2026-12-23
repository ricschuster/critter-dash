/** Acorns (instanced), golden acorns and the magnet, drawn from the run state. */
import {
  AdditiveBlending,
  BufferAttribute,
  DataTexture,
  type Group,
  InstancedMesh,
  LinearFilter,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
} from "three";
import { heightAt, type Pickup, type RunState } from "../../core/training";
import { mix, Paint, SHAPES } from "../paint";
import type { TrainingPath } from "./path";

/** Only pickups this near are drawn: metres behind and ahead. */
const BEHIND = 9;
const AHEAD = 95;
/** Acorns lean away, so the high camera sees them side on. */
const LEAN = -0.5;
const GOLD_SIZE = 1.75;

/** An acorn about 1 m tall with its middle at the origin. */
function paintAcorn(nutLow: number, nutHigh: number, cap: number): Paint {
  const p = new Paint();
  p.add(SHAPES.ball, [0, -0.08, 0], [0.34, 0.42, 0.34], nutLow, nutHigh);
  p.add(SHAPES.cone, [0, -0.42, 0], [0.1, 0.16, 0.1], nutLow, nutLow, [
    Math.PI,
    0,
    0,
  ]);
  p.add(
    SHAPES.ball,
    [0, 0.2, 0],
    [0.42, 0.24, 0.42],
    mix(cap, 0x000000, 0.25),
    cap,
  );
  p.add(SHAPES.post, [0, 0.38, 0], [0.07, 0.2, 0.07], mix(cap, 0, 0.3));
  return p;
}

function paintMagnet(): Paint {
  const p = new Paint();
  const bow = new TorusGeometry(0.42, 0.17, 7, 10, Math.PI);
  const flat = bow.toNonIndexed();
  p.add(flat, [0, 0.1, 0], 1, 0xe8263c, 0xff5a5a);
  for (const s of [-1, 1]) {
    p.add(SHAPES.post, [s * 0.42, -0.28, 0], [0.19, 0.4, 0.19], 0xe8263c);
    p.add(SHAPES.post, [s * 0.42, -0.58, 0], [0.2, 0.32, 0.2], 0xf4f8ff);
  }
  bow.dispose();
  flat.dispose();
  return p;
}

/** A soft round glow with eight faint rays. */
function glowTexture(): DataTexture {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / (n / 2) - 1;
      const y = (j + 0.5) / (n / 2) - 1;
      const r = Math.hypot(x, y);
      const ray = 0.5 + 0.5 * Math.cos(Math.atan2(y, x) * 8);
      const v = Math.max(0, 1 - r) ** 1.4 * (0.55 + 0.6 * ray * r);
      data.fill(255, (j * n + i) * 4, (j * n + i) * 4 + 3);
      data[(j * n + i) * 4 + 3] = Math.min(255, 255 * v);
    }
  const t = new DataTexture(data, n, n);
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

export interface Pickups {
  update(run: RunState, time: number): void;
  dispose(): void;
}

export function createPickups(
  parent: Group,
  path: TrainingPath,
  look: { h: number; bob: number },
  run: RunState,
): Pickups {
  const { pickups } = run.course;
  const acorns = pickups.filter((p) => p.kind === "acorn");
  const lit = new MeshLambertMaterial({
    vertexColors: true,
    emissive: 0xffffff,
    emissiveIntensity: 0.06,
  });
  const nut = paintAcorn(0xe8701a, 0xffb648, 0x8a4a22).build();
  // A pale rim, so an acorn stands out on sand, bark, water and trees alike.
  const rimShape = nut.clone();
  const P = rimShape.getAttribute("position") as BufferAttribute;
  const N = rimShape.getAttribute("normal") as BufferAttribute;
  const grown = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    grown[i * 3] = P.getX(i) + N.getX(i) * 0.075;
    grown[i * 3 + 1] = P.getY(i) + N.getY(i) * 0.075;
    grown[i * 3 + 2] = P.getZ(i) + N.getZ(i) * 0.075;
  }
  rimShape.setAttribute("position", new BufferAttribute(grown, 3));
  const rimPaint = new MeshBasicMaterial({ color: 0xfffbe6, side: 1 });
  const body = new InstancedMesh(nut, lit, acorns.length);
  const rim = new InstancedMesh(rimShape, rimPaint, acorns.length);
  body.castShadow = true;
  body.frustumCulled = rim.frustumCulled = false;
  parent.add(body, rim);

  const gold = paintAcorn(0xffa800, 0xffee7a, 0xe88a00).build();
  const goldPaint = new MeshLambertMaterial({
    vertexColors: true,
    emissive: 0xffb000,
    emissiveIntensity: 0.4,
  });
  const magnet = paintMagnet().build();
  const glow = glowTexture();
  const glows = {
    golden: new SpriteMaterial({
      map: glow,
      color: 0xffd84a,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
    magnet: new SpriteMaterial({
      map: glow,
      color: 0xffffff,
      depthWrite: false,
    }),
  };
  const specials = pickups
    .filter((p) => p.kind !== "acorn")
    .map((pickup) => {
      const golden = pickup.kind === "golden";
      const mesh = new Mesh(golden ? gold : magnet, golden ? goldPaint : lit);
      mesh.castShadow = true;
      const shell = new Mesh(golden ? rimShape : magnet, rimPaint);
      if (golden) mesh.add(shell);
      const halo = new Sprite(glows[golden ? "golden" : "magnet"]);
      halo.scale.setScalar(golden ? 4.6 : 3.6);
      parent.add(mesh, halo);
      return { pickup, mesh, halo };
    });

  const m = new Matrix4();
  const at = new Vector3();
  const q = new Quaternion();
  const spin = new Quaternion();
  const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), LEAN);
  const up = new Vector3(0, 1, 0);
  const one = new Vector3();

  /** Moving to the critter, or at its place on the course. */
  const locate = (p: Pickup, run: RunState, time: number): boolean => {
    if (run.collected[p.id]) return false;
    const pulled = run.pulled.find((k) => k.id === p.id);
    const d = pulled?.distance ?? p.distance;
    if (d < run.distance - BEHIND || d > run.distance + AHEAD) return false;
    const bob = Math.sin(time * 2.6 + p.id * 0.9) * look.bob;
    let h = p.h ?? 0;
    // On its way to the critter it comes to the critter's height.
    if (pulled) {
      const own = heightAt(run, run.distance);
      h = own + (h - own) * Math.min(1, Math.abs(d - run.distance) / 4);
    }
    path.place(at, pulled?.x ?? p.x, d, look.h + bob + h);
    path.turn(q, d);
    return true;
  };

  return {
    update(run, time) {
      let n = 0;
      for (const p of acorns) {
        if (!locate(p, run, time)) continue;
        spin.setFromAxisAngle(up, time * 1.8 + p.id * 0.5);
        q.multiply(tilt).multiply(spin);
        m.compose(at, q, one.setScalar(1));
        body.setMatrixAt(n, m);
        rim.setMatrixAt(n, m);
        n++;
      }
      body.count = rim.count = n;
      body.instanceMatrix.needsUpdate = rim.instanceMatrix.needsUpdate = true;
      for (const { pickup, mesh, halo } of specials) {
        const shown = locate(pickup, run, time);
        mesh.visible = halo.visible = shown;
        if (!shown) continue;
        const golden = pickup.kind === "golden";
        const pulse = 1 + 0.07 * Math.sin(time * 5);
        spin.setFromAxisAngle(
          up,
          golden ? time * 2.2 : Math.sin(time * 2) * 0.5,
        );
        mesh.quaternion.copy(q).multiply(tilt).multiply(spin);
        mesh.scale.setScalar((golden ? GOLD_SIZE : 1.35) * pulse);
        mesh.position.copy(at).addScaledVector(up.applyQuaternion(q), 0.3);
        up.set(0, 1, 0);
        halo.position.copy(mesh.position);
        halo.material.rotation = time * 0.6;
      }
    },
    dispose() {
      body.dispose();
      rim.dispose();
      for (const o of [nut, rimShape, gold, magnet, lit, goldPaint, rimPaint])
        o.dispose();
      glow.dispose();
      glows.golden.dispose();
      glows.magnet.dispose();
    },
  };
}
