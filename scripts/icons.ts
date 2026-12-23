/**
 * Draws the app icons and the load screen's running fox from the game's own
 * model: `npm run icons`, with the dev server running. Writes
 * public/icons/*.png, public/fox-run.webp and the Android app's launcher icons
 * and start picture, which are all committed.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const URL_BASE = `http://localhost:${process.env.DEV_PORT ?? 5173}`;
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

const RES = "android/app/src/main/res";
/** Screen densities and their pixels per dp. */
const DENSITIES = [
  ["mdpi", 1],
  ["hdpi", 1.5],
  ["xhdpi", 2],
  ["xxhdpi", 3],
  ["xxxhdpi", 4],
] as const;

/** `back` draws sky and hill; `share` 0 leaves the fox out. */
async function draw(
  path: string,
  size: number,
  share: number,
  radius: number,
  back = true,
  bottom = (1 - share) * 40,
): Promise<void> {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`
    <style>
      html, body { margin: 0; background: transparent; }
      .icon {
        position: relative; width: ${size}px; height: ${size}px; overflow: hidden;
        border-radius: ${radius}%;
        ${back ? "background: linear-gradient(#2f9bf0, #a5e0ff 68%, #d6f3ff);" : ""}
      }
      .hill {
        position: absolute; left: -20%; top: 66%; width: 140%; height: 80%;
        border-radius: 50%; background: linear-gradient(#97e350, #55b836 45%);
        display: ${back ? "block" : "none"};
      }
      img {
        position: absolute; width: ${share * 100}%;
        left: ${(1 - share) * 50}%; bottom: ${bottom}%;
        display: ${share ? "block" : "none"};
      }
    </style>
    <div class="icon"><div class="hill"></div><img src="${fox}"></div>`);
  await page.locator("img").evaluate((i) => (i as HTMLImageElement).decode());
  await page.screenshot({ path, omitBackground: true });
}

for (const { file, size, share, round } of ICONS) {
  await draw(`public/icons/${file}.png`, size, share, round ? 22 : 0);
}
for (const [density, scale] of DENSITIES) {
  const dir = `${RES}/mipmap-${density}`;
  mkdirSync(dir, { recursive: true });
  // Before Android 8: a ready-made icon of 48 dp.
  await draw(`${dir}/ic_launcher.png`, 48 * scale, 0.9, 22);
  await draw(`${dir}/ic_launcher_round.png`, 48 * scale, 0.8, 50);
  // Adaptive: two layers of 108 dp, of which a launcher keeps the middle.
  await draw(`${dir}/ic_launcher_background.png`, 108 * scale, 0, 0);
  await draw(
    `${dir}/ic_launcher_foreground.png`,
    108 * scale,
    0.56,
    0,
    false,
    21,
  );
}
// The start picture's icon: only the middle two thirds are sure to show.
mkdirSync(`${RES}/drawable-nodpi`, { recursive: true });
await draw(`${RES}/drawable-nodpi/splash_icon.png`, 768, 0.62, 0, false, 19);
await browser.close();
