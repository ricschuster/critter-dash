import { render } from "preact";
import { Overlay } from "./ui/Overlay";
import { createScene } from "./view/scene";

declare global {
  interface Window {
    __critterDash?: { ready: boolean };
  }
}

const app = document.getElementById("app");
const ui = document.getElementById("ui");
if (!app || !ui) throw new Error("missing mount points");

const showFps = new URLSearchParams(location.search).has("fps");
const scene = createScene(app);

let fpsCb: ((fps: number) => void) | null = null;
let frames = 0;
let windowStart = performance.now();
let ready = false;

scene.onFrame = (now) => {
  if (!ready) {
    ready = true;
    window.__critterDash = { ready: true };
  }
  frames++;
  if (now - windowStart >= 500) {
    fpsCb?.(Math.round((frames * 1000) / (now - windowStart)));
    frames = 0;
    windowStart = now;
  }
};

render(
  <Overlay
    showFps={showFps}
    subscribeFps={(cb) => {
      fpsCb = cb;
    }}
  />,
  ui,
);
