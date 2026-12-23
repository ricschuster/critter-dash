/** Finds a free place for a message, so that it covers nothing that counts. */

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Parts of the screen, from 0 to 1, where a 3D critter shows its face. */
type Zone = readonly [left: number, top: number, right: number, bottom: number];
interface Faces {
  upright: Zone;
  sideways: Zone;
}

/** Screens with a 3D picture, by a class on them; the first that fits counts. */
const FACES: readonly (readonly [string, Faces])[] = [
  [
    ".cd-box",
    { upright: [0.1, 0.45, 0.9, 1], sideways: [0.04, 0.06, 0.48, 1] },
  ],
  [
    ".cd-home",
    { upright: [0.12, 0.27, 0.88, 0.56], sideways: [0.05, 0.24, 0.5, 0.95] },
  ],
  [
    ".cd-shop, .cd-friend",
    { upright: [0.2, 0.18, 0.8, 0.45], sideways: [0.05, 0.24, 0.46, 0.95] },
  ],
  [
    ".tr-run",
    { upright: [0.12, 0.13, 0.88, 0.48], sideways: [0.12, 0.13, 0.5, 0.9] },
  ],
];

const TEXT = "h1, h2, h3, p, b, small";
const PARTS =
  "button, input, img, .cd-card, .cd-prize, .cd-coins, .cd-gain, .cd-pic, .cd-podium-view, .tr-end";
/** Anything larger is a background, or a button as large as the screen. */
const WHOLE = 0.6;
const GAP = 5;
const STEP = 6;

export const clashes = (a: Box, b: Box, gap = 0): boolean =>
  a.left < b.right + gap &&
  a.right > b.left - gap &&
  a.top < b.bottom + gap &&
  a.bottom > b.top - gap;

/** The highest free place, the middle before the sides; null when all is full. */
export function freePlace(
  size: { w: number; h: number },
  room: Box,
  taken: readonly Box[],
): Box | null {
  const spare = room.right - room.left - size.w;
  if (spare < 0) return null;
  for (let top = room.top; top + size.h <= room.bottom; top += STEP)
    for (const share of [0.5, 0.35, 0.65, 0.2, 0.8, 0, 1]) {
      const left = room.left + spare * share;
      const at = { left, top, right: left + size.w, bottom: top + size.h };
      if (!taken.some((t) => clashes(at, t, GAP))) return at;
    }
  return null;
}

/** What is on the screen now and must stay in sight. */
export function takenPlaces(root: HTMLElement): Box[] {
  const { width: w, height: h } = root.getBoundingClientRect();
  const taken: Box[] = [];
  const words = document.createRange();
  for (const part of root.querySelectorAll(`${TEXT}, ${PARTS}`)) {
    if (part.closest(".cd-toast")) continue;
    words.selectNodeContents(part);
    // A title may be far wider than its words.
    const box = (part.matches(TEXT) ? words : part).getBoundingClientRect();
    if (box.width === 0 || box.width * box.height > w * h * WHOLE) continue;
    taken.push(box);
  }
  const face = FACES.find(([of]) => root.querySelector(of))?.[1];
  if (face) {
    const [l, t, r, b] = w > h ? face.sideways : face.upright;
    taken.push({ left: l * w, top: t * h, right: r * w, bottom: b * h });
  }
  return taken;
}
