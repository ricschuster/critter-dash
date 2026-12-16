import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const CORE = join(import.meta.dirname, "../../src/core");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe("src/core layering", () => {
  const all = files(CORE);
  it("has files to check", () => {
    expect(all.length).toBeGreaterThan(0);
  });
  for (const f of all) {
    it(`${f.slice(CORE.length + 1)} has no engine, UI or DOM dependency`, () => {
      const src = readFileSync(f, "utf8");
      expect(src).not.toMatch(/from\s+["'](three|preact)(\/[^"']*)?["']/);
      expect(src).not.toMatch(/import\s*\(\s*["'](three|preact)/);
      expect(src).not.toMatch(/require\s*\(\s*["'](three|preact)/);
      expect(src).not.toMatch(/\b(document|window)\b/);
    });
  }
});
