/**
 * Everything a critter can wear, by its place. Hats have one shape each and are
 * put on by `fit.head` and `fit.hats`; the others are made for each species
 * from its own measures (measure.ts), so a new species needs no numbers. To
 * tune one, set `fit.neck`, `fit.face` or `fit.backs` (parts.ts) and look at
 * /dev/gallery.html?sheet=wear&slot=neck&species=<id>, front and back.
 */
import type { BufferGeometry } from "three";
import { Matrix4 } from "three";
import type { Slot } from "../../core/types";
import { HAT_IDS, hatGeometry } from "./hats";
import { evenWrap, linesFor } from "./measure";
import type { CritterParts, Fit } from "./parts";
import { partsFor } from "./species";
import { BACK_IDS, backGeometry } from "./wearBack";
import { FACE_IDS, faceGeometry } from "./wearFace";
import { NECK, NECK_IDS, neckGeometry } from "./wearNeck";

export const WEAR_IDS: Readonly<Record<Slot, readonly string[]>> = {
  hat: HAT_IDS,
  neck: NECK_IDS,
  face: FACE_IDS,
  back: BACK_IDS,
};

/** Hats that sit as another one does, on species with a place for that one. */
const SITS_AS: Readonly<Record<string, string>> = {
  "cowboy-hat": "straw-hat",
  "witch-hat": "wizard-hat",
  "sailor-cap": "beanie",
  "strawberry-hat": "beanie",
  "viking-helmet": "beanie",
  "pumpkin-hat": "beanie",
  "egg-hat": "beanie",
  "santa-hat": "beanie",
  "ice-cream-hat": "beanie",
  "frog-hood": "beanie",
  "unicorn-horn": "heart-boppers",
  "kitten-ears": "heart-boppers",
  "antler-band": "heart-boppers",
  "bunny-ears": "heart-boppers",
};

/** Where a hat sits on a species. */
export function hatFit(id: string, fit: Fit): Fit["head"] {
  const own =
    fit.hats?.[id] ??
    fit.hats?.[SITS_AS[id] ?? ""] ??
    (id === "headphones" ? fit.phones : undefined);
  return { ...fit.head, ...own };
}

const cache = new Map<string, BufferGeometry | null>();

/**
 * A thing for the neck (torso space), face (head space) or back (torso space)
 * of a species; null for an unknown id. Under a cape a scarf has no ends behind.
 */
export function wearGeometry(
  slot: Exclude<Slot, "hat">,
  id: string,
  speciesId: string,
  parts: CritterParts,
  caped = false,
): BufferGeometry | null {
  const key = `${slot}|${id}|${speciesId}|${caped}`;
  const known = cache.get(key);
  if (known !== undefined) return known;
  const lines = linesFor(speciesId, parts);
  const { fit } = parts;
  const anchor = { ...lines.back.anchor, ...fit.backs?.[id] };
  const g =
    slot === "neck"
      ? neckGeometry(id, lines.neck, caped)
      : slot === "face"
        ? faceGeometry(id, lines.face)
        : backGeometry(id, { ...lines.back, anchor });
  cache.set(key, g);
  return g;
}

/** A thing on its own, for its picture, and whether to look from behind. */
export function wearAlone(
  id: string,
): { geometry: BufferGeometry; behind: boolean } | null {
  const hat = hatGeometry(id);
  if (hat) return { geometry: hat, behind: false };
  if (NECK_IDS.includes(id)) {
    const matrix = new Matrix4().makeRotationX(-0.25);
    const geometry = neckGeometry(id, { matrix, wrap: evenWrap(NECK * 0.72) });
    return geometry && { geometry, behind: false };
  }
  // The fox has a plain face, and the penguin an upright back for a cape.
  if (FACE_IDS.includes(id)) {
    const geometry = wearGeometry(
      "face",
      id,
      "fox",
      partsFor("fox", "#f07a26"),
    );
    return geometry && { geometry, behind: false };
  }
  const { back } = linesFor("penguin", partsFor("penguin", "#25262d"));
  const geometry = backGeometry(id, { ...back, alone: true });
  return geometry && { geometry, behind: true };
}
