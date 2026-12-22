/** Writes sw.js with the list of built files and their hash (ADR 0004). */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";

const WORKER = "sw.js";
const TEMPLATE = fileURLToPath(new URL("./sw.js", import.meta.url));

/** Every file of the build but the worker itself, as sorted relative URLs. */
export function builtFiles(dir: string): string[] {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(dir, join(e.parentPath, e.name)).split(sep).join("/"))
    .filter((f) => f !== WORKER)
    .sort();
}

/** The worker for the build in `dir`; its hash changes with any file. */
export function workerFor(dir: string, template: string): string {
  const files = builtFiles(dir);
  const hash = createHash("sha256").update(template);
  for (const f of files)
    hash.update(`${f}\0`).update(readFileSync(join(dir, f)));
  return template
    .replace("__HASH__", hash.digest("hex").slice(0, 16))
    .replace("__FILES__", JSON.stringify(files.map((f) => encodeURI(f))));
}

export function serviceWorker(): Plugin {
  let outDir = "dist";
  return {
    name: "critter-dash-service-worker",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const template = readFileSync(TEMPLATE, "utf8");
      writeFileSync(join(outDir, WORKER), workerFor(outDir, template));
    },
  };
}
