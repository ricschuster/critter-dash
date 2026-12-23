import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  critterSound,
  EFFECT_IDS,
  MUSIC_IDS,
  STINGER_IDS,
} from "../../src/audio/ids";
import { movementOf } from "../../src/audio/movement";
import { musicFor } from "../../src/audio/screenMusic";
import { SPECIES } from "../../src/core/critters";
import { simulateRace } from "../../src/core/simulation";
import { buildRaceInput, parseRaceOptions } from "../../src/view/raceOptions";
import { finishStinger, gadgetEndTimes } from "../../src/view/raceSounds";

const note = readFileSync(
  join(import.meta.dirname, "../../docs/design/09_sound_and_music.md"),
  "utf8",
);

describe("ids", () => {
  const effects = note.split("## Effects")[1]?.split("## Mix")[0] ?? "";

  test("the effects are those of the design note", () => {
    const named = [...effects.matchAll(/`([a-z][a-z0-9-]*)`/g)].map(
      (m) => m[1] as string,
    );
    // These have no voice yet and stay silent, until all new ones are made.
    const waiting = [
      "pig",
      "cougar",
      "lion",
      "penguin",
      "monkey",
      "seal",
      "octopus",
      "reindeer",
      "easter-bunny",
      "spider",
    ];
    const voiced = SPECIES.filter((s) => !waiting.includes(s.id));
    const species = voiced.map((s) => `critter-${s.id}`);
    expect([...EFFECT_IDS].sort()).toEqual([...named, ...species].sort());
    for (const s of voiced) expect(critterSound(s.id)).toBeDefined();
    for (const id of waiting) expect(critterSound(id)).toBeUndefined();
  });

  test("the pieces and stingers are those of the design note", () => {
    for (const id of MUSIC_IDS) expect(note).toContain(`\`${id}`);
    const stingers = new Set(
      [...note.matchAll(/`(st-[a-z]+)`/g)].map((m) => m[1]),
    );
    expect([...STINGER_IDS].sort()).toEqual([...stingers].sort());
  });

  test("code asks for no other id", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((n) => {
        const p = join(dir, n);
        return statSync(p).isDirectory() ? files(p) : [p];
      });
    const src = files(join(import.meta.dirname, "../../src"))
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => readFileSync(f, "utf8"))
      .join("\n");
    const asked = [...src.matchAll(/\b(?:play|sound)\("([a-z0-9-]+)"/g)];
    expect(asked.length).toBeGreaterThan(10);
    for (const m of asked)
      expect(EFFECT_IDS as readonly string[]).toContain(m[1]);
  });
});

test("every screen has its piece", () => {
  const of = (ids: string[]) => ids.map((id) => musicFor({ id: id as "home" }));
  expect(of(["players", "home", "settings"])).toEqual(["home", "home", "home"]);
  expect(of(["races", "cups", "trails", "relays", "setup"])).toEqual(
    Array(5).fill("paddock"),
  );
  expect(of(["gadgets", "shop", "box"])).toEqual(["shop", "shop", "shop"]);
  expect(of(["train", "race", "results", "ending"])).toEqual([
    "training",
    null,
    "results",
    "ending",
  ]);
});

test("the stinger goes by place, the best of the family's", () => {
  const result = simulateRace(buildRaceInput(parseRaceOptions(""), 7));
  const at = (place: number) =>
    result.racers.find((r) => r.place === place)?.lane ?? -1;
  expect([1, 2, 3, 4, 6].map((p) => finishStinger(result, at(p)))).toEqual([
    "st-win",
    "st-podium",
    "st-podium",
    "st-finish",
    "st-finish",
  ]);
  expect(finishStinger(result, at(6), [at(6), at(2)])).toBe("st-podium");
});

test("a gadget running out is heard before the line, not after", () => {
  const result = simulateRace(buildRaceInput(parseRaceOptions(""), 7));
  for (const r of result.racers)
    for (const t of gadgetEndTimes(result, r.lane))
      expect(t).toBeLessThan(r.finishTime);
});

test("footfalls stay under five a second", () => {
  for (const speed of [1, 8, 100])
    for (const phase of ["run", "swim", "climbUp", "lip", "glide"] as const)
      expect(movementOf(phase, speed, "meadow").rate).toBeLessThanOrEqual(5);
  expect(movementOf("run", 5, "canyon").id).toBe("step-hard");
});
