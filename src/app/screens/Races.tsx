/** The race hub: "Where to race?", one big card a mode. */
import type { ComponentChildren } from "preact";
import { useRef } from "preact/hooks";
import { TERRAINS } from "../../core/critters";
import { CUPS, RACES_PER_CUP } from "../../core/cups";
import {
  eventOf,
  modeOpen,
  relayMedals,
  relayTeam,
  starCount,
  trailMedals,
} from "../../core/modes";
import { activeOwned, isChampion } from "../../core/profile";
import { weekOf } from "../../core/season";
import {
  CritterFace,
  Icon,
  Star,
  StarRow,
  StepDots,
  TerrainBadge,
  TopBar,
} from "../../ui/kit";
import { randomSeed } from "../../view/raceOptions";
import { DaysLeft, EventPic } from "../eventParts";
import { newFamily } from "../family";
import { Hills } from "../Hills";
import { homeHint } from "../hints";
import { MoreBelow } from "../MoreBelow";
import {
  type HubMode,
  isNewEvent,
  isNewMode,
  markEventSeen,
  markModeSeen,
  modesFor,
} from "../modeHints";
import { MedalCount } from "../modeParts";
import type { Screen } from "../screen";
import { themeVars } from "../themeColours";
import { useToday } from "../today";
import type { ScreenProps } from "./index";

interface ModeCard {
  name: string;
  words: string;
  picture: ComponentChildren;
  /** What counts there. */
  count: ComponentChildren;
}

export function Races({ store, profile }: ScreenProps<"races">) {
  const { profiles } = store;
  const list = useRef<HTMLDivElement>(null);
  const day = useToday();
  const week = weekOf(day);
  const event = eventOf(week);
  const cup = CUPS[profile.cup];
  const { modes } = profile;
  const team = relayTeam(profile);
  const faces = (ids: readonly { key: string; speciesId: string }[]) => (
    <span class={`cd-mode-faces n${Math.min(ids.length, 4)}`}>
      {ids.slice(0, 4).map(({ key, speciesId }) => (
        <CritterFace key={key} speciesId={speciesId} />
      ))}
    </span>
  );
  const cards: Record<HubMode, ModeCard> = {
    cup: {
      name: "Cups",
      words: cup?.name ?? "",
      picture: <Icon name="trophy" size={64} />,
      count: (
        <StepDots done={profile.steps[profile.cup] ?? 0} of={RACES_PER_CUP} />
      ),
    },
    star: {
      name: "Star Cups",
      words: "Win six stars",
      picture: <Star on size={68} />,
      count: <StarRow stars={starCount(profile)} of={CUPS.length} size={24} />,
    },
    event: {
      name: "Special event",
      words: event.name,
      picture: <EventPic event={event} />,
      count: <DaysLeft week={week} day={day} />,
    },
    wild: {
      name: "Wild Race",
      words: "Always a new track",
      picture: <Icon name="dice" size={54} />,
      count: (
        <span class="cd-mode-fact">
          <Icon name="flame" size={26} /> Best streak {modes.bestStreak}
        </span>
      ),
    },
    trail: {
      name: "Skill Trails",
      words: "Win medals",
      picture: (
        <span class="cd-mode-terrains">
          {TERRAINS.map((t) => (
            <TerrainBadge key={t} terrain={t} size={32} />
          ))}
        </span>
      ),
      count: <MedalCount medals={trailMedals(profile)} />,
    },
    relay: {
      name: "Relay",
      words: "Four friends, one team",
      picture: faces(TERRAINS.map((t) => ({ key: t, speciesId: team[t] }))),
      count: <MedalCount medals={relayMedals(profile)} />,
    },
    family: {
      name: "Family Race",
      words: "Race each other",
      picture: faces(
        (profiles.length > 1 ? profiles : [profile]).map((p) => ({
          key: p.id,
          speciesId: activeOwned(p).speciesId,
        })),
      ),
      count: (
        <span class="cd-mode-fact">
          <Icon name="trophy" size={26} /> Wins {modes.familyWins}
        </span>
      ),
    },
  };
  const open = (mode: HubMode) => {
    const to: Record<HubMode, () => Screen> = {
      cup: () => ({ id: "cups" }),
      star: () => ({ id: "cups", star: true }),
      event: () => ({ id: "event" }),
      wild: () => ({ id: "setup", ref: { mode: "wild", seed: randomSeed() } }),
      trail: () => ({ id: "trails" }),
      relay: () => ({ id: "relays" }),
      family: () => ({
        id: "setup",
        ref: newFamily(profiles, profile, randomSeed()),
      }),
    };
    if (mode === "event") store.update((p) => markEventSeen(p, week));
    else if (mode !== "cup") store.update((p) => markModeSeen(p, mode));
    store.go(to[mode]());
  };
  const cupNext = homeHint(profile).go === "race" && !isChampion(profile);
  return (
    <div class="cd-screen cd-races" style={themeVars(cup?.theme ?? "meadow")}>
      <Hills />
      <TopBar
        title="Where to race?"
        coins={profile.coins}
        onBack={() => store.back()}
      />
      <div class="cd-modes" ref={list}>
        {modesFor(profile).map((mode) => {
          const card = cards[mode];
          const { open: isOpen, need } = modeOpen(
            profile,
            mode,
            profiles.length,
          );
          return (
            <button
              type="button"
              key={mode}
              data-mode={mode}
              data-sound="select"
              class={`cd-mode ${mode}${isOpen ? "" : " shut"}${mode === "cup" && cupNext ? " hint" : ""}`}
              aria-label={isOpen ? card.name : `${card.name}: ${need}`}
              disabled={!isOpen}
              onClick={() => open(mode)}
            >
              <span class="cd-mode-pic">
                {isOpen ? card.picture : <Icon name="lock" size={44} />}
              </span>
              <span class="cd-mode-words">
                <b>{card.name}</b>
                <span class="cd-mode-line">{isOpen ? card.words : need}</span>
                {isOpen && card.count}
              </span>
              {(mode === "event"
                ? isNewEvent(profile, week)
                : isNewMode(profile, mode, profiles.length)) && (
                <span class="cd-new-mark">New</span>
              )}
            </button>
          );
        })}
      </div>
      <MoreBelow of={list} />
    </div>
  );
}
