import { useState } from "preact/hooks";
import { wonKinds } from "../../core/boxKinds";
import { CUPS, RACES_PER_CUP } from "../../core/cups";
import {
  modeOpen,
  type RaceRef,
  refOpen,
  STAR_CUPS,
  starWon,
} from "../../core/modes";
import {
  activeOwned,
  cupUnlocked,
  cupWon,
  type Profile,
  toRaceCritter,
} from "../../core/profile";
import { clearBoxes } from "../../core/rewards";
import {
  Button,
  Card,
  CritterFace,
  Icon,
  Star,
  TerrainBadge,
  TopBar,
} from "../../ui/kit";
import { BoxBadge } from "../eventParts";
import { Hills } from "../Hills";
import { RULES } from "../rules";
import { themeVars } from "../themeColours";
import { useWide } from "../useWide";
import type { ScreenProps } from "./index";

type Spot = readonly [number, number];

/** Five steps and the prize, in percent of the map. */
const TALL: readonly Spot[] = [
  [24, 88],
  [70, 76],
  [30, 60],
  [72, 47],
  [30, 33],
  [68, 15],
];
const WIDE: readonly Spot[] = [
  [10, 72],
  [25, 32],
  [41, 74],
  [57, 32],
  [73, 72],
  [89, 30],
];

/** A smooth line through all spots. */
function pathThrough(spots: readonly Spot[]): string {
  const at = (i: number) =>
    spots[Math.min(Math.max(i, 0), spots.length - 1)] as Spot;
  let d = `M${at(0).join(" ")}`;
  for (let i = 0; i < spots.length - 1; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${b[0] + (c[0] - a[0]) / 5} ${b[1] + (c[1] - a[1]) / 5} ${
      c[0] - (e[0] - b[0]) / 5
    } ${c[1] - (e[1] - b[1]) / 5} ${c.join(" ")}`;
  }
  return d;
}

export function CupMap({ store, screen, profile }: ScreenProps<"cups">) {
  /** The Star Cups: the same map, with a star to win at its end. */
  const star = screen.star === true;
  const [index, setIndex] = useState(
    () => screen.cup ?? (star ? firstWithoutStar(profile) : profile.cup),
  );
  const wide = useWide();
  const cup = (star ? STAR_CUPS : CUPS)[index];
  if (!cup) return null;
  const open = star
    ? modeOpen(profile, "star", 1).open
    : cupUnlocked(profile, index);
  const done = (star ? profile.modes.stars : profile.steps)[index] ?? 0;
  const refAt = (race: number): RaceRef => ({
    mode: star ? "star" : "cup",
    cup: index,
    race,
  });
  const spots = wide ? WIDE : TALL;
  const me = toRaceCritter(profile, activeOwned(profile));
  const place = ([x, y]: Spot) => ({ left: `${x}%`, top: `${y}%` });
  return (
    <div
      class={`cd-screen cd-map${star ? " star" : ""}${open ? "" : " shut"}`}
      style={themeVars(cup.theme)}
      data-theme={cup.theme}
    >
      <TopBar coins={profile.coins} onBack={() => store.back()} />
      <div class="cd-cup-head">
        <Button
          size="round"
          icon="left"
          label="Cup before"
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
        />
        <Card class="cd-cup-name">
          <h1>
            {star && <Star on size={26} />}
            {cup.name}
          </h1>
          <span>
            {!open
              ? "Win the cup before"
              : star
                ? done === RACES_PER_CUP
                  ? "The star is yours!"
                  : "Last race wins the star"
                : done === RACES_PER_CUP
                  ? "Won! Race again"
                  : `Skills up to ${cup.ceiling}`}
          </span>
          <TrophyRow profile={profile} at={index} />
        </Card>
        <Button
          size="round"
          icon="right"
          label="Next cup"
          disabled={index === CUPS.length - 1}
          onClick={() => setIndex(index + 1)}
        />
      </div>
      <div class="cd-map-field">
        <Hills />
        <svg
          class="cd-map-path"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <title>Path</title>
          <path d={pathThrough(spots)} class="edge" />
          <path d={pathThrough(spots)} class="mid" />
          <path d={pathThrough(spots)} class="dots" />
        </svg>
        {cup.races.map((race, i) => {
          const won = open && i < done;
          const now = open && i === done;
          return (
            <div
              key={race.track.id}
              class={`cd-node${won ? " won" : now ? " now" : " later"}`}
              style={place(spots[i] as Spot)}
            >
              {now && (
                <span class="cd-node-me">
                  <CritterFace
                    speciesId={me.speciesId}
                    colour={me.colour}
                    hat={me.hat}
                    wear={me.wear}
                  />
                </span>
              )}
              <button
                type="button"
                aria-label={`Race ${i + 1}: ${race.track.name}`}
                data-sound="select"
                disabled={!refOpen(profile, refAt(i))}
                onClick={() => store.go({ id: "setup", ref: refAt(i) })}
              >
                {won ? (
                  <Icon name="tick" size={32} />
                ) : open ? (
                  i + 1
                ) : (
                  <Icon name="lock" size={26} />
                )}
                {race.rule && open && (
                  <span class="cd-node-rule">
                    <RuleIcon terrain={RULES[race.rule].terrain} />
                  </span>
                )}
              </button>
              {open && !won && (
                <span class="cd-node-box">
                  <ClearBoxes race={i} star={star} size={30} />
                </span>
              )}
              <span class="cd-node-name">{race.track.name}</span>
            </div>
          );
        })}
        <div class="cd-prize" style={place(spots[RACES_PER_CUP] as Spot)}>
          <span class="cd-prize-ring">
            {star ? (
              <Star on={done === RACES_PER_CUP} size={72} />
            ) : cup.prizeSpecies ? (
              <CritterFace speciesId={cup.prizeSpecies} />
            ) : (
              <Icon name="acorn" size={64} />
            )}
          </span>
          {done === RACES_PER_CUP && (
            <span class="cd-prize-won">
              <Icon name="tick" size={18} />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

/** The boxes that the first time through a race brings. */
function ClearBoxes(p: { race: number; star: boolean; size: number }) {
  const { boxes, special } = clearBoxes(p.race, p.star);
  return (
    <>
      {wonKinds(boxes, special).map(({ kind }) => (
        <BoxBadge key={kind} kind={kind} size={p.size} />
      ))}
    </>
  );
}

/** The Star Cup to open the map at. */
function firstWithoutStar(p: Profile): number {
  return Math.max(
    0,
    CUPS.findIndex((_, i) => !starWon(p, i)),
  );
}

/**
 * One trophy for each cup: gold when won, a shadow until then. A Star Cup puts
 * a star on it.
 */
function TrophyRow({ profile, at }: { profile: Profile; at: number }) {
  const won = CUPS.filter((_, i) => cupWon(profile, i)).length;
  return (
    <div class="cd-trophies" role="img" aria-label={`${won} cups won`}>
      {CUPS.map((c, i) => (
        <i
          key={c.id}
          class={`${cupWon(profile, i) ? "won" : ""}${i === at ? " on" : ""}`}
        >
          <Icon name={c.prizeSpecies ? "trophy" : "acorn"} size={20} />
          {starWon(profile, i) && (
            <span class="cd-trophy-star">
              <Star on size={15} />
            </span>
          )}
        </i>
      ))}
    </div>
  );
}

function RuleIcon({
  terrain,
}: {
  terrain: Parameters<typeof TerrainBadge>[0]["terrain"] | null;
}) {
  return terrain ? (
    <TerrainBadge terrain={terrain} size={24} />
  ) : (
    <Icon name="gadgets" size={22} />
  );
}
