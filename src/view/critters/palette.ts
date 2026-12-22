/** Shades worked out from a critter's one main colour, plus shared materials. */
import { Color, DoubleSide, MeshStandardMaterial } from "three";

export const hex = (h: number) => new Color(h);
export const mix = (a: Color, b: Color, t: number) => a.clone().lerp(b, t);

export interface Palette {
  main: Color;
  /** A softer, brighter main for soft light areas. */
  light: Color;
  dark: Color;
  deep: Color;
  /** Belly and muzzle: warm white with a hint of the main colour. */
  cream: Color;
  pink: Color;
  blush: Color;
  ink: Color;
  white: Color;
  tooth: Color;
}

function shade(c: Color, light: number, sat = 1): Color {
  const h = { h: 0, s: 0, l: 0 };
  c.getHSL(h);
  return new Color().setHSL(h.h, Math.min(1, h.s * sat), h.l * light);
}

export function paletteFor(colour: string): Palette {
  const main = new Color(/^#[0-9a-f]{6}$/i.test(colour) ? colour : "#b07a4a");
  return {
    main,
    light: mix(shade(main, 1.18), hex(0xffe2b8), 0.12),
    dark: shade(main, 0.68, 1.05),
    deep: mix(shade(main, 0.36), hex(0x3a2018), 0.45),
    cream: mix(main, hex(0xfff6e6), 0.88),
    pink: hex(0xff9fae),
    blush: mix(main, hex(0xff93a0), 0.78),
    ink: hex(0x24161a),
    white: hex(0xffffff),
    tooth: hex(0xfffdf4),
  };
}

/** Adds a soft bright edge, so shapes read as round and furry. */
export function withRim(m: MeshStandardMaterial, strength: number) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float rimEdge = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      totalEmissiveRadiance += (diffuseColor.rgb * 0.8 + 0.06) * pow(rimEdge, 2.6) * ${strength.toFixed(2)};`,
    );
  };
  return m;
}

/** Shared by every critter, so the renderer never switches material. */
export const FUR = withRim(
  new MeshStandardMaterial({ vertexColors: true, roughness: 0.72 }),
  0.5,
);
export const GLOSS = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.18,
});
export const HAT = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.6,
  side: DoubleSide,
});
