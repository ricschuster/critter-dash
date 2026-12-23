import { readFileSync } from "node:fs";
import preact from "@preact/preset-vite";
import { defineConfig } from "vite";
import { serviceWorker } from "./plugins/serviceWorker";

const { version } = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { version: string };

export default defineConfig({
  // Relative URLs, so the game also runs from a subfolder.
  base: "./",
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [preact(), serviceWorker()],
  // The notices of the libraries in the build, shipped with it.
  build: { license: { fileName: "third-party-licences.md" } },
  server: { port: Number(process.env.DEV_PORT ?? 5173), strictPort: true },
});
