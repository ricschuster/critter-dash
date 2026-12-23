/**
 * The fur pattern of a best friend: drawn by the shader over the fur, so it is
 * crisp from close by and costs no geometry. Every species has its own.
 */
import { Color } from "three";
import type { ThemeId } from "../../core/types";

/** The numbers are those of `patternMask` in the shader. */
const SHAPES = {
  dots: 0,
  stripes: 1,
  zigzag: 2,
  hearts: 3,
  stars: 4,
  flowers: 5,
  rings: 6,
  flakes: 7,
  leaves: 8,
} as const;

interface FriendStyle {
  /** The world its sparkle trail comes from. */
  world: ThemeId;
  shape: keyof typeof SHAPES;
  colour: number;
}

const STYLES: Record<string, FriendStyle> = {
  beaver: { world: "meadow", shape: "flowers", colour: 0xffe066 },
  fox: { world: "autumn", shape: "zigzag", colour: 0xfff0d2 },
  "flying-squirrel": { world: "night", shape: "stars", colour: 0xffe97a },
  otter: { world: "beach", shape: "rings", colour: 0xa8ecff },
  hare: { world: "beach", shape: "dots", colour: 0xfff6e6 },
  goat: { world: "autumn", shape: "leaves", colour: 0xe8692c },
  "red-panda": { world: "canyon", shape: "stripes", colour: 0xffd98a },
  puffin: { world: "snow", shape: "flakes", colour: 0xe2f6ff },
  hedgehog: { world: "meadow", shape: "stripes", colour: 0xff9fbe },
  "barn-owl": { world: "night", shape: "dots", colour: 0xfff6d8 },
  turtle: { world: "beach", shape: "flowers", colour: 0xffb0d0 },
  frog: { world: "meadow", shape: "rings", colour: 0xfff27a },
  koala: { world: "canyon", shape: "hearts", colour: 0xff7f9f },
  bat: { world: "night", shape: "stars", colour: 0x9ff0ff },
  pig: { world: "meadow", shape: "hearts", colour: 0xfff0f4 },
  cougar: { world: "canyon", shape: "dots", colour: 0x8a4a2c },
  lion: { world: "canyon", shape: "stars", colour: 0xfff3b8 },
  penguin: { world: "snow", shape: "zigzag", colour: 0x8fdcff },
  monkey: { world: "canyon", shape: "zigzag", colour: 0xffd45e },
  seal: { world: "snow", shape: "stars", colour: 0xfff6c8 },
  octopus: { world: "meadow", shape: "rings", colour: 0xffe08a },
  reindeer: { world: "snow", shape: "flakes", colour: 0xfff6e2 },
  "easter-bunny": { world: "meadow", shape: "flowers", colour: 0xff8fc0 },
  spider: { world: "autumn", shape: "stars", colour: 0xffe58a },
};

const PLAIN: FriendStyle = {
  world: "meadow",
  shape: "stars",
  colour: 0xffe97a,
};

export const friendStyle = (speciesId: string): FriendStyle =>
  STYLES[speciesId] ?? PLAIN;

export interface Pattern {
  shape: number;
  colour: Color;
}

/** Least difference in brightness between a pattern and the fur. */
const CONTRAST = 0.16;

const brightness = (c: Color): number => 0.3 * c.r + 0.6 * c.g + 0.1 * c.b;

/** A dye may be too much like the pattern: then it is made darker. */
export function patternFor(speciesId: string, fur: string): Pattern {
  const { shape, colour } = friendStyle(speciesId);
  const own = new Color(colour);
  const base = brightness(new Color(fur));
  if (Math.abs(brightness(own) - base) < CONTRAST)
    own.multiplyScalar(base > 0.4 ? 0.35 : 2);
  return { shape: SHAPES[shape], colour: own };
}

/** How far the pattern covers the fur at a point of a bone, 0 to 1. */
export const PATTERN_SHADER = `
uniform int uShape;
uniform vec3 uPattern;
varying vec3 vOwn;
varying vec3 vOwnNormal;

float patternMask() {
  vec3 n = abs(normalize(vOwnNormal));
  if (uShape == 1 || uShape == 2) {
    float bend = uShape == 1
      ? 0.05 * cos(vOwn.x * 9.0)
      : abs(fract(vOwn.x * 9.0) - 0.5) * 0.1;
    float s = abs(fract((vOwn.z + bend) * 7.0) - 0.5) * 2.0;
    float w = fwidth(s) + 0.02;
    return smoothstep(0.58 - w, 0.58 + w, s);
  }
  // Stickers in a grid on the side the skin faces most.
  vec2 uv = n.y > n.x && n.y > n.z ? vec2(vOwn.x, -vOwn.z)
    : n.x > n.z ? vec2(vOwn.z, vOwn.y) : vOwn.xy;
  float flatness = smoothstep(0.58, 0.68, max(n.x, max(n.y, n.z)));
  const float CELL = 0.135;
  float row = floor(uv.y / CELL);
  uv.x += mod(row, 2.0) * CELL * 0.5;
  vec2 q = (fract(uv / CELL + vec2(0.5, 0.0)) - 0.5) * 2.0;
  float r = length(q);
  float a = atan(q.x, q.y);
  float d;
  if (uShape == 0) d = r - 0.56;
  else if (uShape == 3) {
    vec2 h = vec2(abs(q.x), q.y + 0.12) * 1.45;
    float top = length(h - vec2(0.42, 0.34)) - 0.46;
    float tip = max(dot(h, vec2(0.74, -0.67)) - 0.42, h.y - 0.3);
    d = min(top, tip) / 1.45;
  } else if (uShape == 4) {
    float k = abs(mod(a, 1.2566) - 0.6283) / 0.6283;
    d = r - mix(0.36, 0.78, k * k);
  } else if (uShape == 5)
    d = max(r - 0.5 - 0.2 * cos(a * 5.0), 0.17 - r);
  else if (uShape == 6) d = abs(r - 0.52) - 0.15;
  else if (uShape == 7) {
    float k = abs(mod(a, 1.0472) - 0.5236) / 0.5236;
    d = r - mix(0.24, 0.82, k * k * k);
  } else {
    vec2 l = vec2(abs(q.x) + 0.42, q.y);
    d = max(length(l) - 0.86, 0.035 - abs(q.x));
  }
  float w = fwidth(r) + 0.03;
  return (1.0 - smoothstep(-w, w, d)) * flatness;
}
`;
