/** A player's name on a pill in their colour, drawn once into a texture. */
import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";

/** Height of a tag in the units of the marker arrow. */
export const TAG_HEIGHT = 0.5;

/** The colour of the plate a best friend has: gold with a shine. */
export const GOLD_PLATE = "gold";

const PX = 96;
/** The most room a name gets; a wide one is squeezed, then cut. */
const NAME_ROOM = PX * 4.6;
const SQUEEZE = 0.75;
/** Width of the crown and the gap after it. */
const CROWN = PX * 0.72;

export interface NameTag {
  mesh: Mesh;
  /** In the same units as TAG_HEIGHT. */
  width: number;
  dispose(): void;
}

/** A small jewelled crown, its middle at x. */
function drawCrown(c: CanvasRenderingContext2D, x: number): void {
  const w = PX * 0.27;
  const top = PX * 0.26;
  const low = PX * 0.72;
  c.beginPath();
  c.moveTo(x - w, low);
  c.lineTo(x - w * 1.15, top + 8);
  c.lineTo(x - w * 0.5, top + 24);
  c.lineTo(x, top - 4);
  c.lineTo(x + w * 0.5, top + 24);
  c.lineTo(x + w * 1.15, top + 8);
  c.lineTo(x + w, low);
  c.closePath();
  c.lineJoin = "round";
  c.lineWidth = 12;
  c.strokeStyle = "#3b2f4a";
  c.stroke();
  c.fillStyle = "#ffe45c";
  c.fill();
  c.fillStyle = "#ff5f7a";
  c.beginPath();
  c.arc(x, low - 12, 6, 0, Math.PI * 2);
  c.fill();
}

/** As much of the name as fits, squeezed no more than it may be. */
function fitted(c: CanvasRenderingContext2D, name: string): string {
  const fits = (text: string) =>
    c.measureText(text).width * SQUEEZE <= NAME_ROOM;
  if (fits(name)) return name;
  const letters = [...name];
  while (letters.length > 1 && !fits(`${letters.join("")}\u2026`))
    letters.pop();
  return `${letters.join("").trimEnd()}\u2026`;
}

export function createNameTag(
  fullName: string,
  colour: string,
  crown = false,
): NameTag {
  const canvas = document.createElement("canvas");
  const font = `900 ${PX * 0.66}px Fredoka, system-ui, sans-serif`;
  const measure = canvas.getContext("2d");
  let name = fullName;
  let textWidth = name.length * PX * 0.4;
  if (measure) {
    measure.font = font;
    name = fitted(measure, fullName);
    textWidth = measure.measureText(name).width;
  }
  textWidth = Math.min(NAME_ROOM, textWidth);
  const left = crown ? CROWN : 0;
  canvas.width = Math.ceil(textWidth + PX * 0.8 + left);
  canvas.height = PX;
  const c = canvas.getContext("2d");
  if (c) {
    const pill = (inset: number, fill: string | CanvasGradient) => {
      c.fillStyle = fill;
      c.beginPath();
      c.roundRect(
        inset,
        inset,
        canvas.width - 2 * inset,
        PX - 2 * inset,
        PX / 2 - inset,
      );
      c.fill();
    };
    pill(0, "#3b2f4a");
    pill(6, "#ffffff");
    if (colour === GOLD_PLATE) {
      const gold = c.createLinearGradient(0, 0, 0, PX);
      gold.addColorStop(0.1, "#fff0a0");
      gold.addColorStop(0.5, "#ffc928");
      gold.addColorStop(0.9, "#e8920c");
      pill(12, gold);
    } else pill(12, colour);
    if (crown) drawCrown(c, PX * 0.72);
    // White with a dark outline reads on every one of the colours.
    c.font = font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 12;
    c.strokeStyle = "#3b2f4a";
    c.strokeText(name, (canvas.width + left) / 2, PX * 0.54, textWidth);
    c.fillStyle = "#ffffff";
    c.fillText(name, (canvas.width + left) / 2, PX * 0.54, textWidth);
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const width = (TAG_HEIGHT * canvas.width) / PX;
  const geometry = new PlaneGeometry(width, TAG_HEIGHT);
  const material = new MeshBasicMaterial({
    map,
    fog: false,
    toneMapped: false,
    // Over everything, like the arrow.
    depthTest: false,
    transparent: true,
  });
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = 21;
  return {
    mesh,
    width,
    dispose() {
      map.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
