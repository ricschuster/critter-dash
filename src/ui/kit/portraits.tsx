/** Pictures of critters and gadgets, drawn a few per frame so screens open fast. */

import { useEffect, useState } from "preact/hooks";
import type { BoxKind } from "../../core/boxKinds";
import { findSpecies } from "../../core/critters";
import { lookKey } from "../../core/look";
import type { FestivalId } from "../../core/season";
import type { Worn } from "../../core/types";
import {
  boxPortrait,
  critterPortrait,
  gadgetPortrait,
  itemPortrait,
  wearPortrait,
} from "../../view/portraits";
import "./portraits.css";

/** After this long in one frame the rest waits for the next (ms). */
const FRAME_MS = 8;

const done = new Map<string, string>();
const queue: (() => void)[] = [];
let running = false;

function pump(): void {
  const start = performance.now();
  do {
    const job = queue.shift();
    if (!job) {
      running = false;
      return;
    }
    job();
  } while (performance.now() - start < FRAME_MS);
  requestAnimationFrame(pump);
}

function enqueue(job: () => void): void {
  queue.push(job);
  if (running) return;
  running = true;
  requestAnimationFrame(pump);
}

/** An empty answer means no WebGL right now; the stand-in stays. */
function drawInto(key: string, draw: () => string): void {
  if (done.has(key)) return;
  const url = draw();
  if (url) done.set(key, url);
}

interface Look {
  speciesId: string;
  /** "#rrggbb"; the species' own colour when left out. */
  colour?: string;
  hat?: string | null | undefined;
  wear?: Worn | undefined;
  /** With the fur pattern of a best friend. */
  pattern?: boolean;
  /** All of it from behind, to show what is on its back. */
  behind?: boolean;
}

function faceOf({
  speciesId,
  colour,
  hat,
  wear,
  pattern = false,
  behind = false,
}: Look) {
  const hex = colour ?? findSpecies(speciesId)?.colour ?? "#888888";
  return {
    hex,
    key: `${lookKey({ speciesId, colour: hex, hat, ...(wear ? { wear } : {}) })}|${pattern}|${behind}`,
    draw: () =>
      critterPortrait(speciesId, hex, hat ?? undefined, pattern, wear, behind),
  };
}

/**
 * Draws the faces and the gadget a race will show, then calls `then`, also
 * when there is no WebGL. Returns a way to call it off.
 */
export function drawAhead(
  faces: readonly Look[],
  gadgetId: string | undefined,
  then: () => void,
): () => void {
  let wanted = true;
  for (const face of faces) {
    const { key, draw } = faceOf(face);
    enqueue(() => {
      if (wanted) drawInto(key, draw);
    });
  }
  enqueue(() => {
    if (wanted && gadgetId)
      drawInto(`gadget|${gadgetId}`, () => gadgetPortrait(gadgetId));
  });
  enqueue(() => {
    if (wanted) then();
  });
  return () => {
    wanted = false;
  };
}

function usePicture(key: string, draw: () => string): string {
  const [, setDrawn] = useState("");
  const url = done.get(key);
  useEffect(() => {
    if (done.has(key)) {
      // Drawn ahead between the render and now: render again to show it.
      if (!url) setDrawn(key);
      return;
    }
    let wanted = true;
    enqueue(() => {
      if (!wanted) return;
      drawInto(key, draw);
      setDrawn(key);
    });
    return () => {
      wanted = false;
    };
  }, [key]);
  return url ?? "";
}

export function CritterFace(look: Look) {
  const { hex, key, draw } = faceOf(look);
  const url = usePicture(key, draw);
  return (
    <span class="cd-pic">
      {url ? (
        <img src={url} alt="" draggable={false} />
      ) : (
        <span class="cd-pic-wait" style={{ background: hex }} />
      )}
    </span>
  );
}

export function GadgetPic({ id }: { id: string }) {
  const url = usePicture(`gadget|${id}`, () => gadgetPortrait(id));
  return (
    <span class="cd-pic">
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}

/** Anything to wear, in any of the four places, on its own. */
export function WearPic({ id }: { id: string }) {
  const url = usePicture(`wear|${id}`, () => wearPortrait(id));
  return (
    <span class="cd-pic">
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}

/** The older name. */
export const HatPic = WearPic;

/** A habitat item. */
export function ItemPic({ id }: { id: string }) {
  const url = usePicture(`habitat|${id}`, () => itemPortrait(id));
  return (
    <span class="cd-pic">
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}

/**
 * A closed box of a kind. Pass `boxFestival(today())` as the festival, so that
 * a Festival Box has the look of what is in it.
 */
export function BoxPic({
  kind,
  size,
  festival = "winter",
}: {
  kind: BoxKind;
  /** Pixels per side; as large as its place when left out. */
  size?: number;
  festival?: FestivalId;
}) {
  const url = usePicture(
    kind === "festival" ? `box|${kind}|${festival}` : `box|${kind}`,
    () => boxPortrait(kind, festival),
  );
  return (
    <span
      class="cd-pic cd-box-pic"
      // Preact 11 adds no unit to a number.
      style={size ? { width: `${size}px`, height: `${size}px` } : undefined}
    >
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}
