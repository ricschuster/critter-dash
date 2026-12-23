/** The screens of the two modes with medals: the trails and the relays. */
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { findSpecies, TERRAINS } from "../../core/critters";
import { CUPS } from "../../core/cups";
import {
  GOLD,
  type Medal,
  type RaceRef,
  RELAY_TRACKS,
  refOpen,
  TRAIL_TRACKS,
} from "../../core/modes";
import { activeOwned, type Profile, toRaceCritter } from "../../core/profile";
import type { Terrain, ThemeId, Track } from "../../core/types";
import {
  CritterFace,
  Icon,
  SKILL_NAMES,
  TerrainBadge,
  TopBar,
} from "../../ui/kit";
import { TrackStrip } from "../../ui/TrackStrip";
import { stepCritter } from "../critterStage";
import { Hills } from "../Hills";
import { MedalPic, PrizeCard } from "../modeParts";
import type { GameStore } from "../store";
import { themeVars } from "../themeColours";
import type { ScreenProps } from "./index";

const WORLD_NAMES: Record<ThemeId, string> = {
  meadow: "Meadow",
  beach: "Beach",
  autumn: "Autumn wood",
  canyon: "Canyon",
  snow: "Snow",
  night: "Night sky",
};

/** The race to point at: the newest open one that is not gold; -1 for none. */
export function nextMedal(
  medals: readonly Medal[],
  open: (step: number) => boolean,
): number {
  return medals.reduce<number>(
    (at, m, i) => (open(i) && m < GOLD ? i : at),
    -1,
  );
}

/** The best skill of the critter, unless another trail has more to win. */
export function firstTrail(p: Profile): Terrain {
  const best = findSpecies(activeOwned(p).speciesId)?.strong ?? "run";
  const next = (terrain: Terrain) =>
    nextMedal(p.modes.trails[terrain], (step) =>
      refOpen(p, { mode: "trail", terrain, step }),
    );
  return [best, ...TERRAINS].reduce((a, b) => (next(b) > next(a) ? b : a));
}

function MedalGrid(p: {
  store: GameStore;
  profile: Profile;
  tracks: readonly Track[];
  medals: readonly Medal[];
  refAt: (step: number) => RaceRef;
  /** The cup that opens a race. */
  cupAt: (step: number) => number;
}) {
  const open = (i: number) => refOpen(p.profile, p.refAt(i));
  const next = nextMedal(p.medals, open);
  const pointed = useRef<HTMLButtonElement>(null);
  useLayoutEffect(
    () => pointed.current?.scrollIntoView({ block: "nearest" }),
    [],
  );
  return (
    <div class={`cd-medal-grid n${p.tracks.length}`}>
      {p.tracks.map((track, i) => {
        const medal = p.medals[i] ?? 0;
        const isOpen = open(i);
        return (
          <button
            type="button"
            key={track.id}
            ref={i === next ? pointed : null}
            class={`cd-medal-race${isOpen ? "" : " shut"}${i === next ? " hint" : ""}`}
            aria-label={`Race ${i + 1}: ${track.name}`}
            disabled={!isOpen}
            data-sound="select"
            style={themeVars(track.theme)}
            onClick={() => p.store.go({ id: "setup", ref: p.refAt(i) })}
          >
            <span class="cd-medal-track">
              <TrackStrip track={track} />
              {!isOpen && (
                <span class="cd-medal-shut">
                  <Icon name="lock" size={30} />
                </span>
              )}
            </span>
            <span class="cd-medal-name">
              <b>{isOpen ? track.name : CUPS[p.cupAt(i)]?.name}</b>
              {isOpen && <small>{WORLD_NAMES[track.theme]}</small>}
              {isOpen && (
                <span class="cd-medal-spot">
                  <MedalPic medal={medal} size={60} />
                </span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Trails({ store, screen, profile }: ScreenProps<"trails">) {
  const mine = activeOwned(profile);
  const [terrain, setTerrain] = useState<Terrain>(
    () => screen.terrain ?? firstTrail(profile),
  );
  const me = toRaceCritter(profile, mine);
  return (
    <div
      class={`cd-screen cd-medals t-${terrain}`}
      style={themeVars(CUPS[profile.cup]?.theme ?? "meadow")}
    >
      <Hills />
      <TopBar
        title="Skill Trails"
        coins={profile.coins}
        onBack={() => store.back()}
      />
      <div class="cd-medals-body">
        <div class="cd-medals-side">
          <PrizeCard profile={profile} mode="trail" />
          <button
            type="button"
            class="cd-who-races"
            aria-label={`${mine.name}, ${SKILL_NAMES[terrain]} ${mine.stats[terrain]}. Next critter`}
            onClick={() => stepCritter(store, 1)}
          >
            <span class="cd-who-face">
              <CritterFace
                speciesId={me.speciesId}
                colour={me.colour}
                hat={me.hat}
                wear={me.wear}
              />
            </span>
            <span class="cd-who-words">
              <b>{mine.name}</b>
              <span>
                <TerrainBadge terrain={terrain} size={24} />
                {mine.stats[terrain]}
              </span>
            </span>
            <Icon name="right" size={22} />
          </button>
        </div>
        <div class="cd-trail">
          <div class="cd-trail-tabs" role="tablist">
            {TERRAINS.map((t) => (
              <button
                type="button"
                role="tab"
                data-sound="select"
                key={t}
                class={`t-${t}${t === terrain ? " on" : ""}`}
                aria-selected={t === terrain}
                onClick={() => setTerrain(t)}
              >
                <TerrainBadge terrain={t} size={30} />
                {SKILL_NAMES[t]}
              </button>
            ))}
          </div>
          <MedalGrid
            key={terrain}
            store={store}
            profile={profile}
            tracks={TRAIL_TRACKS[terrain]}
            medals={profile.modes.trails[terrain]}
            refAt={(step) => ({ mode: "trail", terrain, step })}
            cupAt={(step) => step}
          />
        </div>
      </div>
    </div>
  );
}

export function Relays({ store, profile }: ScreenProps<"relays">) {
  return (
    <div
      class="cd-screen cd-medals relay"
      style={themeVars(CUPS[profile.cup]?.theme ?? "meadow")}
    >
      <Hills />
      <TopBar title="Relay" coins={profile.coins} onBack={() => store.back()} />
      <div class="cd-medals-body">
        <div class="cd-medals-side">
          <PrizeCard profile={profile} mode="relay" />
        </div>
        <div class="cd-trail">
          <MedalGrid
            store={store}
            profile={profile}
            tracks={RELAY_TRACKS}
            medals={profile.modes.relays}
            refAt={(step) => ({ mode: "relay", step })}
            cupAt={(step) => step + 1}
          />
        </div>
      </div>
    </div>
  );
}
