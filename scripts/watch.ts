/**
 * Live race review: plays one race on an emulated phone the way a player
 * would (tap Race, countdown, race, finish), records it, and writes a frame
 * sheet. It uses the race test page.
 *
 * usage: npm run watch -- [query] [portrait|landscape]
 *   query: race URL options, default "test&seed=7"; with "auto" the race
 *   starts by itself, for example "auto&seed=7&track=splash-run"
 * Writes review-out/watch-<orientation>/sheet.png (one frame per second) and
 * prints phase times, how many sounds started and page errors, one line each.
 * Needs ffmpeg and ImageMagick (montage). Starts Vite if it is not running.
 */
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { chromium, devices } from "playwright";

const query = process.argv[2] ?? "test&seed=7";
const orientation = process.argv[3] === "landscape" ? "landscape" : "portrait";
const URL_BASE = `http://localhost:${process.env.DEV_PORT ?? 5173}`;
const outDir = join("review-out", `watch-${orientation}`);

async function serverUp(): Promise<boolean> {
  try {
    return (await fetch(URL_BASE)).ok;
  } catch {
    return false;
  }
}

let vite: ChildProcess | null = null;
if (!(await serverUp())) {
  vite = spawn("npx", ["vite"], { stdio: "ignore" });
  for (let i = 0; i < 50 && !(await serverUp()); i++)
    await new Promise((r) => setTimeout(r, 200));
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const dev = devices["Pixel 7"];
if (!dev) throw new Error("no Pixel 7 device profile");
const viewport =
  orientation === "landscape"
    ? { width: dev.viewport.height, height: dev.viewport.width }
    : dev.viewport;
const browser = await chromium.launch({
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const ctx = await browser.newContext({
  ...dev,
  viewport,
  recordVideo: { dir: outDir, size: viewport },
});
const page = await ctx.newPage();
// Without Vite's own socket, a file saved meanwhile cannot reload the race.
await page.routeWebSocket(/localhost:\d+/, () => {});

// Log every sound source as it starts, so a run shows what would be heard.
await page.addInitScript(() => {
  const w = window as unknown as { __sounds: unknown[] };
  w.__sounds = [];
  for (const name of ["createOscillator", "createBufferSource"] as const) {
    const proto = AudioContext.prototype as unknown as Record<
      string,
      (...a: unknown[]) => AudioScheduledSourceNode
    >;
    const orig = proto[name] as (...a: unknown[]) => AudioScheduledSourceNode;
    proto[name] = function (this: AudioContext, ...a: unknown[]) {
      const node = orig.apply(this, a);
      const start = node.start.bind(node);
      node.start = (...s: [number?, number?, number?]) => {
        w.__sounds.push({
          t: +(performance.now() / 1000).toFixed(2),
          kind: name === "createOscillator" ? "tone" : "noise",
        });
        (start as (...a: unknown[]) => void)(...s);
      };
      return node;
    };
  }
});

const errors: string[] = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});

await page.goto(`${URL_BASE}/?${query}`);
await page.waitForFunction(() => window.__critterDash?.ready);
await page.waitForTimeout(500);
// With `?auto` there is no menu, and the race is already on.
const auto = new URLSearchParams(query).has("auto");
if (!auto) await page.tap("button.race-btn", { timeout: 10_000 });

const phases: { t: number; phase: string }[] = [];
let last = "";
// Without a graphics card the race runs far slower than real time.
const started = Date.now();
while (Date.now() - started < 240_000) {
  const phase = (await page.evaluate(() => window.__critterDash?.phase)) ?? "";
  if (phase !== last) {
    phases.push({ t: (Date.now() - started) / 1000, phase });
    last = phase;
  }
  if (phase === "finished" || phase === "results") break;
  await page.waitForTimeout(100);
}
await page.waitForTimeout(1000);
const sounds = await page.evaluate(
  () => (window as unknown as { __sounds: unknown[] }).__sounds.length,
);
await ctx.close();
await browser.close();
vite?.kill();

const video = readdirSync(outDir).find((f) => f.endsWith(".webm"));
if (video) {
  const width = orientation === "landscape" ? 300 : 180;
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-i",
    join(outDir, video),
    "-vf",
    `fps=1,scale=${width}:-1`,
    join(outDir, "f%02d.png"),
  ]);
  const frames = readdirSync(outDir)
    .filter((f) => /^f\d+\.png$/.test(f))
    .sort()
    .map((f) => join(outDir, f));
  execFileSync("montage", [
    ...frames,
    "-tile",
    orientation === "landscape" ? "8x" : "10x",
    "-geometry",
    "+2+2",
    join(outDir, "sheet.png"),
  ]);
  for (const f of frames) rmSync(f);
}

const steps = phases.map((p) => `${p.phase} ${p.t.toFixed(1)}s`).join(", ");
console.log(`sheet:  ${join(outDir, "sheet.png")}`);
console.log(`phases: ${steps}`);
console.log(`sounds: ${sounds}`);
console.log(`errors: ${errors.length ? errors.join("\n        ") : "none"}`);
const ended = last === "finished" || last === "results";
if (errors.length || !ended) process.exitCode = 1;
