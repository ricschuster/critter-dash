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

const PX = 96;

export interface NameTag {
  mesh: Mesh;
  /** In the same units as TAG_HEIGHT. */
  width: number;
  dispose(): void;
}

export function createNameTag(name: string, colour: string): NameTag {
  const canvas = document.createElement("canvas");
  const font = `900 ${PX * 0.66}px Fredoka, system-ui, sans-serif`;
  const measure = canvas.getContext("2d");
  let textWidth = name.length * PX * 0.4;
  if (measure) {
    measure.font = font;
    textWidth = measure.measureText(name).width;
  }
  canvas.width = Math.ceil(textWidth + PX * 0.8);
  canvas.height = PX;
  const c = canvas.getContext("2d");
  if (c) {
    const pill = (inset: number, fill: string) => {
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
    pill(12, colour);
    // White with a dark outline reads on every one of the colours.
    c.font = font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.lineJoin = "round";
    c.lineWidth = 12;
    c.strokeStyle = "#3b2f4a";
    c.strokeText(name, canvas.width / 2, PX * 0.54);
    c.fillStyle = "#ffffff";
    c.fillText(name, canvas.width / 2, PX * 0.54);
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
