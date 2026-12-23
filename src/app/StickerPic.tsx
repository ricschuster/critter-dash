/** A sticker of the album: die-cut and glossy, or its empty place. */
import {
  GOALS,
  GOALS_PER_PAGE,
  type Goal,
  type StickerArt,
} from "../core/album";
import { colourHex, NATURAL } from "../core/cosmetics";
import { Coin, CritterFace, GadgetPic, HatPic, Icon, ItemPic } from "../ui/kit";

const FACES = [
  "#ff7a59",
  "#37a9f5",
  "#45c554",
  "#a274ee",
  "#ffb01f",
  "#f2689f",
  "#1fb5a8",
] as const;

/** A closed wavy ring: the radius swings by `wave`, `bumps` times round. */
function ring(radius: number, wave: number, bumps: number): string {
  const steps = 72;
  const at = (i: number) => {
    const a = (i / steps) * Math.PI * 2;
    const r = radius + wave * Math.cos(bumps * a);
    const x = 50 + r * Math.sin(a);
    const y = 50 - r * Math.cos(a);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  };
  return `M${Array.from({ length: steps }, (_, i) => at(i)).join("L")}Z`;
}

/** The white edge and the face of three shapes: round, flower and shield. */
const SHAPES = [
  [ring(48, 0, 1), ring(41, 0, 1)],
  [ring(46, 2.4, 10), ring(39, 2.2, 10)],
  [ring(46, -2.6, 4), ring(39, -2.4, 4)],
] as const;

function Picture({ art }: { art: StickerArt }) {
  if ("icon" in art)
    return art.icon === "coin" ? (
      <Coin size={48} />
    ) : (
      <Icon name={art.icon} size={48} />
    );
  if ("critter" in art)
    return (
      <CritterFace
        speciesId={art.critter}
        colour={colourHex(art.critter, NATURAL)}
        hat={art.hat}
      />
    );
  if ("gadget" in art) return <GadgetPic id={art.gadget} />;
  return "hat" in art ? <HatPic id={art.hat} /> : <ItemPic id={art.item} />;
}

export function StickerPic({ goal, have }: { goal: Goal; have: boolean }) {
  const n = GOALS.indexOf(goal);
  // Shifted by a page's length in sevens, so columns do not match either.
  const face = FACES[(n + Math.floor(n / GOALS_PER_PAGE)) % FACES.length];
  const [edge, inner] = SHAPES[n % SHAPES.length] as (typeof SHAPES)[number];
  return (
    <span
      class={`cd-sticker ${have ? "have" : "empty"}${"icon" in goal.art ? " icon" : ""}`}
      style={{ "--tilt": `${((n * 5) % 13) - 6}deg` }}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <title>{goal.words}</title>
        {have && <path d={edge} fill="#fff" />}
        <path d={inner} class="face" {...(have && { fill: face })} />
      </svg>
      <span class="cd-sticker-art">
        <Picture art={goal.art} />
      </span>
      {have && (
        <svg class="cd-sticker-shine" viewBox="0 0 100 100" aria-hidden="true">
          <title>Shine</title>
          <path d="M17 45A34 34 0 0 1 46 16" />
          <path d="M57 17l1 .3" />
        </svg>
      )}
    </span>
  );
}
