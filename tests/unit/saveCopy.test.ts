import { describe, expect, it } from "vitest";
import { createProfile, emptySave, type SaveData } from "../../src/core/save";
import { exportSave, importSave } from "../../src/core/saveCopy";

const save: SaveData = {
  version: 1,
  profiles: [
    createProfile("Mia", "fox", "mia"),
    createProfile("Ben", "beaver", "ben"),
  ],
};

describe("save copy", () => {
  it("reads back what it wrote", () => {
    expect(importSave(exportSave(save))).toEqual(save);
  });

  it("repairs what it loads", () => {
    const broken = JSON.parse(exportSave(save));
    broken.profiles[0].coins = -5;
    broken.profiles.push("nonsense");
    const found = importSave(JSON.stringify(broken));
    expect(found?.profiles.map((p) => p.name)).toEqual(["Mia", "Ben"]);
    expect(found?.profiles[0]?.coins).toBe(0);
  });

  it("refuses what is no save with players", () => {
    for (const text of [
      "",
      "hello",
      "null",
      "[1,2]",
      "{}",
      '{"version":2,"profiles":[{}]}',
      '{"version":1,"profiles":"all"}',
      '{"version":1,"profiles":[5]}',
      exportSave(emptySave()),
      `${exportSave(save)}${" ".repeat(2_000_001)}`,
    ])
      expect(importSave(text)).toBeNull();
  });
});
