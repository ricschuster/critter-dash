/** Tells looks apart, for whatever is drawn once per look and kept. */
import type { Critter } from "./types";

type Looks = Pick<Critter, "speciesId" | "colour" | "wear" | "looks"> & {
  hat?: string | null | undefined;
};

/** The same text for critters that look the same, with all they wear. */
export function lookKey({
  speciesId,
  colour,
  hat,
  wear,
  looks,
}: Looks): string {
  const { neck = "", face = "", back = "" } = wear ?? {};
  return [speciesId, colour, hat ?? "", neck, face, back, looks ?? ""].join(
    "|",
  );
}
