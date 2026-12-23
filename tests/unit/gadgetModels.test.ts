import { Mesh, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { GADGETS } from "../../src/core/gadgets";
import { createGadgetModel } from "../../src/view/gadgetModels";

/** Where the points of a gadget are, to see that something moved. */
function points(id: string, active: boolean): Vector3[] {
  const model = createGadgetModel(id);
  model.setActive(active);
  for (let i = 0; i < 40; i++) model.update(1 / 30);
  model.object.updateMatrixWorld(true);
  const list: Vector3[] = [];
  model.object.traverse((o) => {
    if (!(o instanceof Mesh) || !o.visible) return;
    const p = o.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i += 7)
      list.push(
        new Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld),
      );
  });
  return list;
}

describe("gadget models", () => {
  it.each(GADGETS.map((g) => g.id))("%s is a toy that comes alive", (id) => {
    const idle = points(id, false);
    const active = points(id, true);
    expect(idle.length).toBeGreaterThan(20);
    for (const p of [...idle, ...active]) {
      expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
      // In reach of its wearer: a lane is 0.73 of these units wide.
      expect(p.length()).toBeLessThan(2.2);
    }
    const moved =
      idle.length !== active.length ||
      idle.some((p, i) => p.distanceTo(active[i] as Vector3) > 0.02);
    expect(moved).toBe(true);
    const { slot, object } = createGadgetModel(id);
    if (slot === "under")
      expect(object.userData.rideHeight).toBeGreaterThan(0.1);
    else expect(object.userData.rideHeight).toBeUndefined();
  });

  it("shows gadgets of its own shapes on every pair of paws", () => {
    for (const id of ["yoyo-rope", "disco-wheels"]) {
      const names = createGadgetModel(id).object.children.map((o) => o.name);
      expect(names).toContain("left");
      expect(names).toContain("right");
    }
  });
});
