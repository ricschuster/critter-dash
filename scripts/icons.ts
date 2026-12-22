/**
 * Draws the app icons and the load screen's running fox from the game's own
 * model: `npm run icons`, with the dev server running. Writes
 * public/icons/*.png and public/fox-run.webp, which are committed.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const URL_BASE = "http://localhost:5173";
const FOX = "#e8661c";

/** `share` is how much of the icon the critter fills; phones crop maskables. */
const ICONS = [
  { file: "icon-180", size: 180, share: 0.9, round: false },
  { file: "icon-192", size: 192, share: 0.9, round: true },
  { file: "icon-512", size: 512, share: 0.9, round: true },
  { file: "maskable-512", size: 512, share: 0.76, round: false },
];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(URL_BASE);
const fox = await page.evaluate(async (colour) => {
  const path = "/src/view/portraits.ts";
  const { iconPicture } = await import(/* @vite-ignore */ path);
  return iconPicture("fox", colour) as string;
}, FOX);
if (!fox) throw new Error("no picture: WebGL is missing");

// Eight frames: index.html steps through exactly that many.
const run = await page.evaluate(async (colour) => {
  const path = "/src/view/portraits.ts";
  const { runStrip } = await import(/* @vite-ignore */ path);
  return runStrip("fox", colour) as string;
}, FOX);
if (!run.startsWith("data:image/webp")) throw new Error("no running fox");
writeFileSync(
  "public/fox-run.webp",
  Buffer.from(run.slice(run.indexOf(",") + 1), "base64"),
);

for (const { file, size, share, round } of ICONS) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`
    <style>
      html, body { margin: 0; background: transparent; }
      .icon {
        position: relative; width: ${size}px; height: ${size}px; overflow: hidden;
        border-radius: ${round ? 22 : 0}%;
        background: linear-gradient(#2f9bf0, #a5e0ff 68%, #d6f3ff);
      }
      .hill {
        position: absolute; left: -20%; top: 66%; width: 140%; height: 80%;
        border-radius: 50%; background: linear-gradient(#97e350, #55b836 45%);
      }
      img {
        position: absolute; width: ${share * 100}%;
        left: ${(1 - share) * 50}%; bottom: ${(1 - share) * 40}%;
      }
    </style>
    <div class="icon"><div class="hill"></div><img src="${fox}"></div>`);
  await page.locator("img").evaluate((i) => (i as HTMLImageElement).decode());
  await page.screenshot({
    path: `public/icons/${file}.png`,
    omitBackground: true,
  });
}
await browser.close();
