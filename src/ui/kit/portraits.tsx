/** Pictures of critters and gadgets, drawn one per frame so screens open fast. */
import { useEffect, useState } from "preact/hooks";
import { findSpecies } from "../../core/critters";
import {
  critterPortrait,
  gadgetPortrait,
  hatPortrait,
  itemPortrait,
} from "../../view/portraits";
import "./portraits.css";

const done = new Map<string, string>();
const queue: (() => void)[] = [];
let running = false;

function pump(): void {
  const job = queue.shift();
  if (!job) {
    running = false;
    return;
  }
  job();
  requestAnimationFrame(pump);
}

function usePicture(key: string, draw: () => string): string {
  const [, setDrawn] = useState("");
  useEffect(() => {
    if (done.has(key)) return;
    let wanted = true;
    queue.push(() => {
      if (!wanted) return;
      const url = done.get(key) ?? draw();
      // An empty answer means no WebGL right now; the stand-in stays.
      if (url) done.set(key, url);
      setDrawn(key);
    });
    if (!running) {
      running = true;
      requestAnimationFrame(pump);
    }
    return () => {
      wanted = false;
    };
  }, [key]);
  return done.get(key) ?? "";
}

export function CritterFace({
  speciesId,
  colour,
  hat,
}: {
  speciesId: string;
  /** "#rrggbb"; the species' own colour when left out. */
  colour?: string;
  hat?: string | null | undefined;
}) {
  const hex = colour ?? findSpecies(speciesId)?.colour ?? "#888888";
  const url = usePicture(`${speciesId}|${hex}|${hat ?? ""}`, () =>
    critterPortrait(speciesId, hex, hat ?? undefined),
  );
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

export function HatPic({ id }: { id: string }) {
  const url = usePicture(`hat|${id}`, () => hatPortrait(id));
  return (
    <span class="cd-pic">
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}

/** A habitat item. */
export function ItemPic({ id }: { id: string }) {
  const url = usePicture(`habitat|${id}`, () => itemPortrait(id));
  return (
    <span class="cd-pic">
      {url && <img src={url} alt="" draggable={false} />}
    </span>
  );
}
