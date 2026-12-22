/** Shows that a list goes on below its edge, and scrolls it there. */
import type { RefObject } from "preact";
import { useEffect, useState } from "preact/hooks";
import { Button } from "../ui/kit";

/** Less than this left to scroll is not worth pointing at (pixels). */
const SLACK = 12;

/** Put it right after the scrolling box, in the same column. */
export function MoreBelow({ of }: { of: RefObject<HTMLElement | null> }) {
  const [more, setMore] = useState(false);
  useEffect(() => {
    const box = of.current;
    if (!box) return;
    const look = () => {
      const left = box.scrollHeight - box.clientHeight - box.scrollTop;
      setMore(left > SLACK);
      box.classList.toggle("cd-goes-on", left > SLACK);
    };
    look();
    box.addEventListener("scroll", look, { passive: true });
    const sizes = new ResizeObserver(look);
    sizes.observe(box);
    for (const child of box.children) sizes.observe(child);
    return () => {
      box.removeEventListener("scroll", look);
      sizes.disconnect();
    };
  }, [of]);
  if (!more) return null;
  return (
    <div class="cd-more">
      <Button
        size="round"
        icon="right"
        label="More"
        onClick={() => {
          const box = of.current;
          box?.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
        }}
      />
    </div>
  );
}
