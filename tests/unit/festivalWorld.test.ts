import { InstancedMesh, Mesh } from "three";
import { describe, expect, it } from "vitest";
import { dressRivals, festiveHat, hatsOf } from "../../src/core/festivalHats";
import { FESTIVAL_ITEMS, HABITAT_ITEMS } from "../../src/core/habitat";
import { FESTIVALS, type FestivalId } from "../../src/core/season";
import { simulateRace } from "../../src/core/simulation";
import {
  createHomeDecor,
  FRONT,
  FRONT_HEIGHT,
} from "../../src/view/festival/home";
import { festiveShapes, raceSnow } from "../../src/view/festival/track";
import { hasModel } from "../../src/view/habitat";
import { brightness } from "../../src/view/habitat/kit";
import { groundY, PLACES } from "../../src/view/habitat/layout";
import { buildRaceInput, parseRaceOptions } from "../../src/view/raceOptions";

const IDS = FESTIVALS.map((f) => f.id);
const input = (q = "") => buildRaceInput(parseRaceOptions(q), 7);
const hats = (list: ReturnType<typeof dressRivals>) =>
  list.map((e) => e.critter.hat);

describe("hats of a festival", () => {
  it("has at least one for each, and only hats", () => {
    expect(hatsOf("winter")).toEqual(["santa-hat", "antler-band"]);
    for (const id of IDS) expect(hatsOf(id).length).toBeGreaterThan(0);
  });

  it("go to the rivals in turn, never to players", () => {
    const out = dressRivals(input().entries, "winter", [3, 4]);
    expect(hats(out)).toEqual([
      "santa-hat",
      "antler-band",
      "santa-hat",
      undefined,
      undefined,
      "antler-band",
    ]);
  });

  it("leave whoever is dressed as they are", () => {
    const [plain] = input().entries;
    if (!plain) throw new Error("no racer");
    const crowned = { ...plain.critter, hat: "crown" };
    const caped = { ...plain.critter, wear: { back: "red-cape" } };
    expect(festiveHat(crowned, "spring", 0)).toBe(crowned);
    expect(festiveHat(caped, "spring", 0)).toBe(caped);
    expect(festiveHat(plain.critter, null, 0)).toBe(plain.critter);
  });

  it("come to every friend of a relay team", () => {
    const { entries } = input("relay");
    const [first] = dressRivals(entries, "lantern", [3]);
    const team = Object.values(first?.team ?? {});
    expect(team).toHaveLength(4);
    for (const c of team) expect(c.hat).toBe("witch-hat");
  });

  it("change nothing about the race", () => {
    for (const q of ["", "relay"]) {
      const plain = input(q);
      const dressed = {
        ...plain,
        entries: dressRivals(plain.entries, "summer", [3]),
      };
      const { racers } = simulateRace(plain);
      expect(simulateRace(dressed).racers).toEqual(racers);
    }
    expect(dressRivals(input().entries, null, [3])).toEqual(input().entries);
  });
});

describe("the meadow in a festival", () => {
  it("has a model for every thing", () => {
    for (const { id } of [...HABITAT_ITEMS, ...FESTIVAL_ITEMS])
      expect(hasModel(id), id).toBe(true);
  });

  /** All points of the solid decor, in the meadow's metres. */
  const points = (festival: FestivalId) => {
    const decor = createHomeDecor(festival);
    const out: [number, number, number][] = [];
    decor.object.updateMatrixWorld();
    for (const o of decor.object.children) {
      if (!(o instanceof Mesh) || o instanceof InstancedMesh) continue;
      const g = o.geometry;
      // Flakes and halos are soft and placed by their shader.
      if (g.type === "InstancedBufferGeometry") continue;
      const p = g.getAttribute("position");
      for (let i = 0; i < p.count; i++)
        out.push([p.getX(i), p.getY(i), p.getZ(i)]);
    }
    decor.update(1, 0.1);
    decor.dispose();
    return out;
  };

  it("keeps clear of the spots and the critter, and low at the front", () => {
    const spots = (["house", "water", "tree", "play"] as const).map(
      (s) => PLACES[s],
    );
    for (const id of IDS) {
      let toCritter = Number.POSITIVE_INFINITY;
      let toSpot = Number.POSITIVE_INFINITY;
      let high = 0;
      for (const [x, y, z] of points(id)) {
        toCritter = Math.min(toCritter, Math.hypot(x, z));
        // The string and its posts are behind everything.
        if (z < -7.5) continue;
        for (const s of spots)
          toSpot = Math.min(toSpot, Math.hypot(x - s.x, z - s.z));
        if (Math.abs(x) < 2 && z > FRONT.left[1] - 0.6)
          high = Math.max(high, y - groundY(x, z));
      }
      expect(toCritter, id).toBeGreaterThan(0.9);
      expect(toSpot, id).toBeGreaterThan(1);
      expect(high, id).toBeLessThan(FRONT_HEIGHT + 0.05);
    }
  });

  it("rests with calm effects", () => {
    for (const kind of ["candle", "blinkA", "blinkB"] as const) {
      expect(brightness(kind, 1.234, true)).toBe(1);
      const seen = [0, 0.3, 0.9, 1.7].map((t) => brightness(kind, t, false));
      expect(new Set(seen).size).toBeGreaterThan(1);
      for (const b of seen) expect(b).toBeGreaterThan(0.35);
    }
  });
});

describe("the course in a festival", () => {
  it("has three things to stand beside the track, low enough to see over", () => {
    for (const id of IDS) {
      const shapes = festiveShapes(id);
      expect(shapes).toHaveLength(3);
      for (const { lit, glow } of shapes)
        for (const paint of [lit, glow]) {
          if (paint.empty) continue;
          const g = paint.build();
          g.computeBoundingBox();
          expect(g.boundingBox?.max.y).toBeLessThan(2.5);
        }
    }
  });

  it("snows in winter only, and not by the sea or in the desert", () => {
    expect(raceSnow("winter", "meadow")).not.toBeNull();
    expect(raceSnow("winter", "beach")).toBeNull();
    expect(raceSnow("winter", "canyon")).toBeNull();
    expect(raceSnow("spring", "meadow")).toBeNull();
    expect(raceSnow(null, "snow")).toBeNull();
  });
});
