/** The beta shell: settings, save copy, failure pages and offline play. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { createProfile } from "../../src/core/save";

const PHONE = { width: 412, height: 915 };
const SIZES = {
  portrait: PHONE,
  small: { width: 360, height: 640 },
  landscape: { width: 915, height: 412 },
};

// Playwright waits for a button to hold still, which a pulsing one never does.
test.use({ contextOptions: { reducedMotion: "reduce" }, viewport: PHONE });

const button = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });

async function onScreen(page: Page, id: string) {
  await page.waitForFunction((s) => window.__critterDash?.screen === s, id);
}

const saved = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(localStorage.getItem("critter-dash-save") ?? "null"),
  );

/** A shot at each size; nothing may stick out sideways. */
async function shots(page: Page, name: string) {
  for (const [size, viewport] of Object.entries(SIZES)) {
    await page.setViewportSize(viewport);
    await expect(page.locator(".cd-pic-wait")).toHaveCount(0);
    await page.waitForTimeout(700);
    const out = await page.evaluate(() =>
      [...document.querySelectorAll(".cd-app button")]
        .filter((b) => {
          const r = b.getBoundingClientRect();
          return r.width > 0 && (r.left < 0 || r.right > innerWidth);
        })
        .map((b) => b.textContent),
    );
    expect(out, `${name} ${size}`).toEqual([]);
    await page.screenshot({ path: `review-out/shell-${name}-${size}.png` });
  }
  await page.setViewportSize(PHONE);
}

async function newPlayer(page: Page, name: string) {
  await page.getByLabel("Name your critter").fill(name);
  await button(page, "Play").click();
  await onScreen(page, "home");
}

/** Puts these players in the save and opens the game with them. */
async function withPlayers(page: Page, url: string, ...names: string[]) {
  await page.goto(url);
  await page.evaluate(
    (profiles) =>
      localStorage.setItem(
        "critter-dash-save",
        JSON.stringify({ version: 1, profiles }),
      ),
    names.map((n) => createProfile(n, "fox", n.toLowerCase())),
  );
  await page.reload();
}

test("settings keep their choices", async ({ page }) => {
  await page.addInitScript(() => {
    Object.assign(window, { asked: 0 });
    navigator.storage.persist = async () => {
      Object.assign(window, { asked: 1 });
      throw new Error("no");
    };
  });
  await page.goto("/");
  await newPlayer(page, "Mia");
  expect(await page.evaluate(() => (window as { asked?: number }).asked)).toBe(
    1,
  );
  await shots(page, "home");
  await button(page, "Settings").click();
  await onScreen(page, "settings");
  // Calm follows the system's reduced motion until chosen.
  const sound = button(page, /^Sound/);
  const calm = button(page, /^Calm effects/);
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await expect(calm).toHaveAttribute("aria-pressed", "true");
  await shots(page, "settings");
  await sound.click();
  await calm.click();
  await expect(page.locator("html")).not.toHaveClass(/calm/);
  await page.reload();
  await onScreen(page, "home");
  await expect(page.locator("html")).not.toHaveClass(/calm/);
  await button(page, "Settings").click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(calm).toHaveAttribute("aria-pressed", "false");
  await page.goBack();
  await onScreen(page, "home");
});

test("a save copy goes out and comes back", async ({ page }) => {
  await withPlayers(page, "/", "Mia", "Ben");
  await onScreen(page, "players");
  await shots(page, "players");
  await button(page, "Settings").click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    button(page, "Download").click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^critter-dash-save-.*\.json$/);
  const copy = readFileSync(await download.path());
  const before = await saved(page);

  // A new device, with no player yet.
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await button(page, "Settings").click();
  await onScreen(page, "settings");
  const file = page.locator('input[type="file"]');
  const load = (buffer: Buffer) =>
    file.setInputFiles({
      name: "copy.json",
      mimeType: "application/json",
      buffer,
    });
  await load(Buffer.from('{"version":1,"profiles":'));
  await expect(page.getByRole("status")).toContainText("not a Critter Dash");
  expect(await saved(page)).toBeNull();

  await load(copy);
  const ask = page.getByRole("dialog");
  await expect(ask).toContainText("Load 2 players?");
  await expect(ask.getByRole("listitem")).toHaveText(["Mia", "Ben"]);
  await shots(page, "load");
  await button(page, "Cancel").click();
  expect(await saved(page)).toBeNull();
  await load(copy);
  await button(page, "Replace").click();
  await onScreen(page, "players");
  expect(await saved(page)).toEqual(before);
});

test("a screen that fails offers a way home", async ({ page }) => {
  await page.route(/\/src\/app\/screens\/Shop\.tsx/, (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'export function Shop() { throw new Error("broken on purpose"); }',
    }),
  );
  await withPlayers(page, "/", "Mia");
  await button(page, "Shop").click();
  await expect(page.getByRole("heading", { name: "Oh no!" })).toBeVisible();
  await expect(button(page, "Start again")).toBeVisible();
  await shots(page, "error");
  await button(page, "Home").click();
  await onScreen(page, "home");
  await expect(button(page, "Race")).toBeVisible();
});

test("a game that cannot start says so", async ({ page }) => {
  await page.route(/\/src\/app\/start\.tsx/, (route) => route.abort());
  await page.goto("/");
  await expect(page.getByText("The game could not start.")).toBeVisible();
});

test("without 3D the game says so in plain words", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await withPlayers(page, "/", "Mia");
  await expect(page.getByText("cannot draw 3D")).toBeVisible();
  await button(page, "Race").click();
  await button(page, /^Race 1/).click();
  await button(page, "Go!").click();
  await expect(page.getByRole("heading", { name: "No 3D here" })).toBeVisible();
  await shots(page, "no-3d");
  await button(page, "Home").click();
  await onScreen(page, "home");
  expect((await saved(page)).profiles[0].racesRun).toBe(0);
});

/** Takes the 3D context of the screen's picture away, as a phone may. */
async function loseContext(page: Page) {
  const canvas = page.locator(".cd-stage canvas");
  await canvas.evaluate((c: HTMLCanvasElement) => {
    c.dataset.old = "1";
    c.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  });
  await expect(page.locator("canvas[data-old]")).toHaveCount(0);
}

test("a lost 3D context is recovered from", async ({ page }) => {
  await withPlayers(page, "/?speed=4", "Mia");
  const canvas = page.locator(".cd-stage canvas");
  await expect(canvas).toHaveCount(1);
  await loseContext(page);
  await expect(canvas).toHaveCount(1);

  await button(page, "Race").click();
  await button(page, /^Race 1/).click();
  await button(page, "Go!").click();
  const racing = () =>
    page.waitForFunction(() => window.__critterDash?.phase === "racing");
  await racing();
  // Once: the same race starts again, and nothing is paid yet.
  await loseContext(page);
  await racing();
  await expect(canvas).toHaveCount(1);
  expect((await saved(page)).profiles[0].racesRun).toBe(0);
  // Twice: straight to the results, paid once.
  await canvas.evaluate((c: HTMLCanvasElement) =>
    c.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext(),
  );
  await onScreen(page, "results");
  expect((await saved(page)).profiles[0].racesRun).toBe(1);
});

const TYPES: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

/** Serves `dir` under a subfolder, as a project page on a shared host does. */
function serve(dir: string, folder: string): Promise<Server> {
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url ?? "/", "http://localhost");
    const name = pathname.slice(folder.length) || "index.html";
    try {
      if (!pathname.startsWith(folder)) throw new Error("outside");
      const body = readFileSync(join(dir, decodeURIComponent(name)));
      res.writeHead(200, {
        "content-type": TYPES[extname(name)] ?? "text/plain",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end();
    }
  });
  return new Promise((done) => server.listen(0, () => done(server)));
}

test("plays offline from a subfolder and offers a new version", async ({
  page,
  context,
}) => {
  const out = mkdtempSync(join(tmpdir(), "critter-build-"));
  execFileSync("npx", ["vite", "build", "--outDir", out, "--emptyOutDir"], {
    stdio: "pipe",
  });
  const folder = "/games/critter-dash/";
  const server = await serve(out, folder);
  const { port } = server.address() as AddressInfo;
  const url = `http://localhost:${port}${folder}`;
  const hosts = new Set<string>();
  const errors: string[] = [];
  context.on("request", (r) => {
    if (r.url().startsWith("http")) hosts.add(new URL(r.url()).host);
  });
  page.on("pageerror", (e) => errors.push(String(e)));
  const controlled = () =>
    page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  const newVersion = button(page, "New version");
  try {
    // Loads once. The first install must neither reload nor offer anything.
    await page.goto(url);
    await page.evaluate(() => Object.assign(window, { stayed: true }));
    await controlled();
    await newPlayer(page, "Mia");
    await expect(newVersion).toHaveCount(0);
    expect(await page.evaluate(() => "stayed" in window)).toBe(true);

    // A new worker on the host, as after a deploy.
    const worker = readFileSync(join(out, "sw.js"), "utf8");
    writeFileSync(
      join(out, "sw.js"),
      worker.replace(/(\$\{PREFIX\})\w+/, "$1newer"),
    );
    await page.reload();
    await expect(newVersion).toBeVisible();
    await shots(page, "new-version");
    await Promise.all([page.waitForEvent("load"), newVersion.click()]);
    await onScreen(page, "home");
    await expect(newVersion).toHaveCount(0);
    expect(await page.evaluate(() => caches.keys())).toEqual([
      "critter-dash-newer",
    ]);

    server.closeAllConnections();
    server.close();
    await context.setOffline(true);
    await page.goto(`${url}?fps`);
    await onScreen(page, "home");
    await expect(page.locator(".cd-stage canvas")).toHaveCount(1);
    await button(page, "Race").click();
    await onScreen(page, "cups");
    expect([...hosts]).toEqual([`localhost:${port}`]);
    expect(errors).toEqual([]);
  } finally {
    server.closeAllConnections();
    server.close();
    rmSync(out, { recursive: true, force: true });
  }
});
