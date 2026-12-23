/**
 * Whoever of the family is outside the picture has their face at its edge
 * (docs/design/10_release_quality.md, T5). Pure; in pixels, y down.
 */
export interface Frame {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface EdgeFace {
  lane: number;
  x: number;
  y: number;
  /** Which way the arrow points: radians from the right, on to below. */
  angle: number;
}

/** Someone has to be this far out to get a face, and this far in to lose it. */
const OUT = 14;
const IN = 18;
/** Two faces change their order along the edge only past this. */
const SWAP = 26;

const within = (p: { x: number; y: number }, f: Frame, room: number) =>
  p.x > f.left - room &&
  p.x < f.right + room &&
  p.y > f.top - room &&
  p.y < f.bottom + room;

/** Not in the picture `f`, or behind one of the `covers` on it. */
export function isOutside(
  p: { x: number; y: number },
  f: Frame,
  was: boolean,
  covers: readonly Frame[] = [],
): boolean {
  return (
    !within(p, f, was ? -IN : OUT) ||
    covers.some((c) => within(p, c, was ? IN : -OUT))
  );
}

/** How far round the edge a point on it is: from the top left, clockwise. */
function alongEdge(x: number, y: number, f: Frame): number {
  const w = f.right - f.left;
  const h = f.bottom - f.top;
  if (y <= f.top + 1e-6) return x - f.left;
  if (x >= f.right - 1e-6) return w + y - f.top;
  if (y >= f.bottom - 1e-6) return w + h + f.right - x;
  return 2 * w + h + f.bottom - y;
}

function onEdge(at: number, f: Frame): { x: number; y: number } {
  const w = f.right - f.left;
  const h = f.bottom - f.top;
  const round = 2 * (w + h);
  const s = ((at % round) + round) % round;
  if (s <= w) return { x: f.left + s, y: f.top };
  if (s <= w + h) return { x: f.right, y: f.top + s - w };
  if (s <= 2 * w + h) return { x: f.right - (s - w - h), y: f.bottom };
  return { x: f.left, y: f.bottom - (s - 2 * w - h) };
}

/**
 * A face at the edge for each of `out`, `gap` apart, with an arrow to where they
 * are. `before` is the order of the lanes along the edge the last time, which
 * stays while two are about level. None sits on one of the `covers`, but above it.
 */
export function edgeFaces(
  out: readonly { lane: number; x: number; y: number }[],
  f: Frame,
  gap: number,
  before: readonly number[] = [],
  covers: readonly Frame[] = [],
): EdgeFace[] {
  const middle = { x: (f.left + f.right) / 2, y: (f.top + f.bottom) / 2 };
  const all = out.map((p) => {
    const dx = p.x - middle.x;
    const dy = p.y - middle.y;
    // From the middle toward them, as far as the edge.
    const k = Math.min(
      (f.right - middle.x) / Math.max(1e-6, Math.abs(dx)),
      (f.bottom - middle.y) / Math.max(1e-6, Math.abs(dy)),
    );
    return { ...p, at: alongEdge(middle.x + dx * k, middle.y + dy * k, f) };
  });
  const rank = (lane: number) => {
    const i = before.indexOf(lane);
    return i < 0 ? before.length : i;
  };
  all.sort((a, b) => rank(a.lane) - rank(b.lane) || a.at - b.at);
  for (let n = 1; n < all.length; n++)
    for (let i = n; i > 0; i--) {
      const [a, b] = [all[i - 1], all[i]] as [
        (typeof all)[number],
        (typeof all)[number],
      ];
      const known = before.includes(a.lane) && before.includes(b.lane);
      if (a.at - b.at > (known ? SWAP : 0)) {
        all[i - 1] = b;
        all[i] = a;
      }
    }
  // Those too close share the room around their common middle.
  const groups: { at: number; n: number }[] = [];
  for (const p of all) {
    let g = { at: p.at, n: 1 };
    for (
      let last = groups.at(-1);
      last && g.at - last.at < ((g.n + last.n) / 2) * gap;
      last = groups.at(-1)
    ) {
      groups.pop();
      const n = g.n + last.n;
      g = { at: (g.at * g.n + last.at * last.n) / n, n };
    }
    groups.push(g);
  }
  const places = groups.flatMap((g) =>
    Array.from({ length: g.n }, (_, i) => g.at + (i - (g.n - 1) / 2) * gap),
  );
  return all.map((p, i) => {
    const { x, y: at } = onEdge(places[i] as number, f);
    const y = covers.reduce(
      (low, c) =>
        x > c.left - gap / 2 && x < c.right + gap / 2
          ? Math.min(low, c.top - gap / 2)
          : low,
      at,
    );
    return { lane: p.lane, x, y, angle: Math.atan2(p.y - y, p.x - x) };
  });
}
