import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { builtFiles, workerFor } from "../../plugins/serviceWorker";

const TEMPLATE = 'const C = "__HASH__"; const F = __FILES__;';
let dir = "";
const write = (file: string, text: string) =>
  writeFileSync(join(dir, file), text);

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "critter-sw-"));
  mkdirSync(join(dir, "assets"));
  write("index.html", "<p>");
  write("assets/a b.js", "1");
  write("sw.js", "old");
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("the service worker's list", () => {
  it("has every built file but the worker", () => {
    expect(builtFiles(dir)).toEqual(["assets/a b.js", "index.html"]);
    expect(workerFor(dir, TEMPLATE)).toContain(
      '["assets/a%20b.js","index.html"]',
    );
  });

  it("changes its hash with the contents only", () => {
    const first = workerFor(dir, TEMPLATE);
    expect(workerFor(dir, TEMPLATE)).toBe(first);
    write("index.html", "<b>");
    expect(workerFor(dir, TEMPLATE)).not.toBe(first);
  });
});
