/** The beta shell: settings, save copy, failure pages and offline play. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { createProfile } from "../../src/core/save";
import { quiet } from "./quietDay";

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
  await page.goto(quiet(url));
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
  await page.goto(quiet());
  await newPlayer(page, "Mia");
  await page.waitForFunction(() => (window as { asked?: number }).asked === 1);
  await shots(page, "home");
  await button(page, "Settings").click();
  await onScreen(page, "settings");
  // Calm follows the system's reduced motion until chosen.
  const sound = button(page, /^Sound/);
  const music = button(page, /^Music/);
  const calm = button(page, /^Calm effects/);
  await expect(sound).toHaveAttribute("aria-pressed", "true");
  await expect(music).toHaveAttribute("aria-pressed", "true");
  await expect(calm).toHaveAttribute("aria-pressed", "true");
  await shots(page, "settings");
  await sound.click();
  await music.click();
  await calm.click();
  await expect(page.locator("html")).not.toHaveClass(/calm/);
  await page.reload();
  await onScreen(page, "home");
  await expect(page.locator("html")).not.toHaveClass(/calm/);
  await button(page, "Settings").click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await expect(music).toHaveAttribute("aria-pressed", "false");
  await expect(calm).toHaveAttribute("aria-pressed", "false");
  await page.goBack();
  await onScreen(page, "home");
});

test("back and Escape close a dialog and stay in the game", async ({
  page,
}) => {
  await withPlayers(page, "/", "Mia", "Ben");
  await onScreen(page, "players");
  const dialog = page.getByRole("dialog");
  const focused = (selector: string) =>
    page.waitForFunction((s) => document.activeElement?.matches(s), selector);
  await button(page, "Change players").click();
  await button(page, /^Mia/).click();
  await expect(dialog).toBeVisible();
  // No keyboard over the card before the field is tapped.
  await focused(".cd-modal-card");
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await onScreen(page, "players");
  await button(page, "Done").click();
  await button(page, "New player").click();
  await expect(page.getByLabel("Name your critter")).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel("Name your critter")).toHaveCount(0);

  await button(page, /^Mia/).click();
  await onScreen(page, "home");
  const rename = button(page, /^Rename/);
  await rename.click();
  // Made for typing a name, so the field is ready.
  await focused(".cd-modal input");
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press(i < 3 ? "Tab" : "Shift+Tab");
    await focused(".cd-modal *");
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(rename).toBeFocused();
  await rename.click();
  await expect(dialog).toBeVisible();
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await onScreen(page, "home");
  expect(page.url()).toContain("localhost");
});

for (const calm of [false, true])
  test(`the countdown shows with calm effects ${calm ? "on" : "off"}`, async ({
    page,
  }) => {
    await page.emulateMedia({
      reducedMotion: calm ? "reduce" : "no-preference",
    });
    await withPlayers(page, "/", "Mia");
    await onScreen(page, "home");
    // The system alone decides until the player does.
    expect(
      await page.evaluate(() => [
        document.documentElement.classList.contains("calm"),
        localStorage.getItem("critterDash.calm"),
      ]),
    ).toEqual([calm, null]);
    await page.evaluate(() => {
      const seen: Record<string, number> = {};
      Object.assign(window, { seen });
      const look = () => {
        const el = document.querySelector(".cd-race .count");
        if (el) {
          const label = el.textContent ?? "";
          // Slow frames can miss the whole punch, so look at its middle. One
          // too short to see counts as it ends.
          for (const punch of el.getAnimations()) {
            const length = Number(punch.effect?.getComputedTiming().duration);
            punch.pause();
            punch.currentTime = length >= 300 ? length / 2 : length;
          }
          const opacity = Number(getComputedStyle(el).opacity);
          seen[label] = Math.max(seen[label] ?? 0, opacity);
        }
        requestAnimationFrame(look);
      };
      look();
    });
    // Without calm effects the hinted buttons pulse, so the page itself taps.
    const tap = async (name: RegExp) => {
      const target = button(page, name);
      await expect(target).toBeEnabled();
      await target.dispatchEvent("click");
    };
    await tap(/^Race$/);
    await tap(/^Race 1/);
    await tap(/^Go!$/);
    // How clear each was at best.
    await page.waitForFunction(() => {
      const { seen = {} } = window as { seen?: Record<string, number> };
      return ["3", "2", "1", "Go!"].every((label) => (seen[label] ?? 0) > 0.3);
    });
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
  // The shop opens after the first races.
  await page.evaluate(() => {
    const key = "critter-dash-save";
    const save = JSON.parse(localStorage.getItem(key) ?? "null");
    save.profiles[0].racesRun = 3;
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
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
  await page.goto(quiet());
  await expect(page.getByText("The game could not start.")).toBeVisible();
  // Above the load screen, where it can be tapped.
  await expect(loading(page)).toBeAttached();
  await button(page, "Start again").click({ trial: true });
});

const loading = (page: Page) =>
  page.getByRole("progressbar", { name: "Loading Critter Dash" });

for (const [names, screen] of [
  [["Mia"], "home"],
  [["Mia", "Ben"], "players"],
] as const)
  test(`the load screen leads to ${screen}`, async ({ page }) => {
    await withPlayers(page, "/?speed=0.5", ...names);
    await expect(loading(page)).toBeVisible();
    // Not ready, and nothing below to be reached, while it is up.
    expect(
      await page.evaluate(() => [
        window.__critterDash?.ready ?? false,
        document.getElementById("ui")?.inert,
      ]),
    ).toEqual([false, true]);
    await onScreen(page, screen);
    await expect(page.locator("#loading")).toHaveCount(0);
    await expect(page.locator("#ui")).not.toHaveAttribute("inert");
    expect(await page.evaluate(() => window.__critterDash?.ready)).toBe(true);
  });

test("a training link skips the load screen", async ({ page }) => {
  await page.goto(quiet("/?train=run"));
  await expect(page.locator("#loading")).toHaveCount(0);
  await onScreen(page, "train");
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

test("a training run without its 3D context starts again", async ({ page }) => {
  await withPlayers(page, "/?bot=best&speed=1", "Mia");
  await onScreen(page, "home");
  const before = await saved(page);
  await button(page, "Train").click();
  await button(page, "Run").click();
  const canvas = page.locator(".cd-stage canvas");
  await expect(canvas).toHaveCount(1);
  await expect(page.locator(".cd-curtain")).toHaveCount(0);
  await loseContext(page);
  await expect(page.getByRole("dialog")).toContainText("Nothing is lost");
  await button(page, "Start again").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(canvas).toHaveCount(1);
  const [now] = (await saved(page)).profiles;
  expect([now.critters, now.coins]).toEqual([
    before.profiles[0].critters,
    before.profiles[0].coins,
  ]);
});

test("a box keeps its prize without its 3D context", async ({ page }) => {
  await page.goto(quiet());
  await page.evaluate(
    (p) =>
      localStorage.setItem(
        "critter-dash-save",
        JSON.stringify({ version: 1, profiles: [{ ...p, boxes: 2 }] }),
      ),
    createProfile("Mia", "fox", "mia"),
  );
  await page.reload();
  await button(page, /^Boxes/).click();
  const canvas = page.locator(".cd-stage canvas");
  await expect(canvas).toHaveCount(1);
  // Before the tap: another box takes its place.
  await loseContext(page);
  await expect(canvas).toHaveCount(1);
  expect((await saved(page)).profiles[0].boxes).toBe(2);
  // While it shakes: the prize shows at once, and is paid once.
  await button(page, "Open the box").click();
  await loseContext(page);
  await expect(page.locator(".cd-prize-card")).toBeVisible();
  const paid = await saved(page);
  expect(paid.profiles[0].boxes).toBe(1);
  await button(page, /^Next box/).click();
  await expect(canvas).toHaveCount(1);
  expect(await saved(page)).toEqual(paid);
  await button(page, "Open the box").click();
  await expect(page.locator(".cd-prize-card")).toBeVisible();
  expect((await saved(page)).profiles[0].boxes).toBe(0);
});

test("the ending goes on after a lost 3D context", async ({ page }) => {
  await page.goto(quiet());
  await page.evaluate(
    (p) =>
      localStorage.setItem(
        "critter-dash-save",
        JSON.stringify({
          version: 1,
          profiles: [{ ...p, cup: 5, steps: [5, 5, 5, 5, 5, 5] }],
        }),
      ),
    createProfile("Mia", "fox", "mia"),
  );
  await page.reload();
  await onScreen(page, "ending");
  const canvas = page.locator(".cd-stage canvas");
  await expect(canvas).toHaveCount(1);
  await loseContext(page);
  await expect(canvas).toHaveCount(1);
  await button(page, "Hooray!").click();
  await onScreen(page, "home");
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
    // A second window is offered it too, and is not reloaded by the first.
    const other = await context.newPage();
    await other.goto(url);
    const otherNew = button(other, "New version");
    await expect(otherNew).toBeVisible();
    await Promise.all([page.waitForEvent("load"), newVersion.click()]);
    await onScreen(page, "home");
    await expect(newVersion).toHaveCount(0);
    await expect(otherNew).toBeVisible();
    await Promise.all([other.waitForEvent("load"), otherNew.click()]);
    await onScreen(other, "home");
    await expect(otherNew).toHaveCount(0);
    await other.close();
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

test("a save that cannot be read is said, with a copy to keep", async ({
  page,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem("critter-dash-save", "{broken"),
  );
  await page.goto(quiet());
  await onScreen(page, "players");
  await expect(page.locator(".cd-trouble")).toContainText("For a parent:");
  const download = page.waitForEvent("download");
  await button(page, "Download a copy").click();
  expect(readFileSync(await (await download).path(), "utf8")).toBe("{broken");
  await expect(page.locator(".cd-trouble")).toHaveCount(0);
  await expect(button(page, "Play")).toBeEnabled();
});
