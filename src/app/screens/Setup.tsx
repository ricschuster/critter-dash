import { useMemo, useState } from "preact/hooks";
import { TERRAINS } from "../../core/critters";
import { dressRivals } from "../../core/festivalHats";
import {
  bestTeam,
  planRace,
  type RacePlan,
  type RaceRef,
  raceTeam,
  setRelayTeam,
  swapTeam,
} from "../../core/modes";
import type { Profile } from "../../core/profile";
import { bestTime } from "../../core/records";
import { chooseGadget } from "../../core/rewards";
import { festivalOf } from "../../core/season";
import type { Critter, Team, Terrain } from "../../core/types";
import {
  Button,
  Card,
  CritterFace,
  Icon,
  SKILL_NAMES,
  TerrainBadge,
  TopBar,
} from "../../ui/kit";
import { TrackStrip } from "../../ui/TrackStrip";
import { randomSeed } from "../../view/raceOptions";
import { EventCard } from "../eventParts";
import { firstChoice, gadgetCards } from "../gadgetChoice";
import { Hills } from "../Hills";
import { GadgetList, StreakRow } from "../modeParts";
import { RULES } from "../rules";
import type { GameStore } from "../store";
import { themeVars } from "../themeColours";
import { useToday } from "../today";
import { VisitorCard } from "../visitorParts";
import { FamilySetup } from "./FamilySetup";
import type { ScreenProps } from "./index";
import { TeamPicker } from "./TeamPicker";

/** One setup for all modes; another track starts it afresh. */
export function Setup({ store, screen, profile }: ScreenProps<"setup">) {
  const race = screen.ref;
  if (race.mode === "family")
    return <FamilySetup store={store} race={race} profile={profile} />;
  return (
    <OwnSetup
      key={JSON.stringify(race)}
      store={store}
      race={race}
      profile={profile}
    />
  );
}

/** The visitor stands out, and who is larger or smaller in the race. */
function rivalClass(mode: RaceRef["mode"], { hat, size = 1 }: Critter): string {
  if (mode === "visit") return hat ? "guest" : "";
  return size > 1 ? "giant" : size < 1 ? "tiny" : "";
}

/** The track from the side with its special rule. */
export function TrackCard({
  plan,
  best,
}: {
  plan: RacePlan;
  /** Your best time here. */
  best?: number | undefined;
}) {
  const rule = plan.rule ? RULES[plan.rule] : null;
  return (
    <Card class="cd-track">
      <div class="cd-track-pic">
        <TrackStrip track={plan.track} />
        {best !== undefined && (
          <span class="cd-best-time">
            <Icon name="clock" size={16} />
            Best {best.toFixed(1)}
          </span>
        )}
      </div>
      {rule && (
        <div class={`cd-rule ${rule.good ? "good" : "bad"}`}>
          {rule.terrain ? (
            <TerrainBadge terrain={rule.terrain} size={26} />
          ) : (
            <Icon name={rule.icon ?? "gadgets"} size={24} />
          )}
          <b>{rule.name}</b> {rule.effect}
        </div>
      )}
    </Card>
  );
}

function OwnSetup({
  store,
  race,
  profile,
}: {
  store: GameStore;
  race: RaceRef;
  profile: Profile;
}) {
  const plan = useMemo(() => planRace(profile, race), [profile, race]);
  const team = useMemo(
    () => (race.mode === "relay" ? raceTeam(profile, plan.ceiling) : undefined),
    [profile, race, plan],
  );
  const cards = useMemo(
    () => gadgetCards(profile, plan, team),
    [profile, plan, team],
  );
  /** The leg of the relay that is being given to another friend. */
  const [leg, setLeg] = useState<Terrain | null>(null);
  const [picked, setPicked] = useState(() => firstChoice(profile, cards));
  const { track } = plan;
  const festival = festivalOf(useToday())?.id ?? null;
  // The hats that they put on in the race, in the same turn.
  const rivals = dressRivals(
    plan.rivals.map((r, lane) => ({ ...r, lane })),
    festival,
    [],
  );
  const go = () => {
    store.update((p) => chooseGadget(p, picked));
    store.go({ id: "race", ref: race, gadgetId: picked, seed: randomSeed() });
  };
  const isBest = useMemo(() => {
    // Without a team picked by hand it is the best one, with no need to look.
    if (!team || !profile.modes.relayTeam) return true;
    const best = bestTeam(profile);
    return TERRAINS.every((t) => team[t].speciesId === best[t]);
  }, [profile, team]);
  return (
    <div
      class={`cd-screen cd-setup ${race.mode}`}
      style={themeVars(track.theme)}
    >
      <Hills />
      <TopBar
        title={track.name}
        coins={profile.coins}
        onBack={() => store.back()}
      />
      <div class="cd-setup-body">
        <div class="cd-setup-race">
          <TrackCard plan={plan} best={bestTime(profile, track.id)} />
          {race.mode === "wild" && (
            <Card class="cd-streak-card">
              <StreakRow
                streak={profile.modes.streak}
                best={profile.modes.bestStreak}
              />
            </Card>
          )}
          {race.mode === "visit" && (
            <VisitorCard profile={profile} day={race.day} />
          )}
          {race.mode === "event" && (
            <EventCard profile={profile} week={race.week} round={race.round} />
          )}
          {team && <TeamCard team={team} onPick={setLeg} />}
          <div class="cd-rivals">
            {rivals.map(({ critter }) => (
              <figure key={critter.id} class={rivalClass(race.mode, critter)}>
                <span>
                  <CritterFace
                    speciesId={critter.speciesId}
                    colour={critter.colour}
                    hat={critter.hat}
                    wear={critter.wear}
                  />
                </span>
                {critter.id === plan.challenger && (
                  <i class="cd-challenger" role="img" aria-label="The fastest">
                    <Icon name="flame" size={26} />
                  </i>
                )}
                <figcaption>{critter.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
        <GadgetList cards={cards} picked={picked} onPick={setPicked} />
      </div>
      <footer class="cd-foot">
        {race.mode === "wild" && (
          <Button
            tone="blue"
            icon="dice"
            class="cd-foot-side"
            onClick={() =>
              store.go({
                id: "setup",
                ref: { mode: "wild", seed: randomSeed() },
              })
            }
          >
            New track
          </Button>
        )}
        {!isBest && (
          <Button
            tone="blue"
            icon="bolt"
            class="cd-foot-side"
            onClick={() => store.update((p) => setRelayTeam(p, null))}
          >
            Best team
          </Button>
        )}
        <Button
          tone="green"
          size="big"
          class="grow"
          icon="flag"
          hint={profile.racesRun === 0}
          onClick={go}
        >
          Go!
        </Button>
      </footer>
      {leg && (
        <TeamPicker
          store={store}
          profile={profile}
          terrain={leg}
          ceiling={plan.ceiling}
          onPick={(id) => {
            store.update((p) => swapTeam(p, leg, id));
            setLeg(null);
          }}
          onClose={() => setLeg(null)}
        />
      )}
    </div>
  );
}

/** Four friends, one a terrain; a tap changes who runs it. */
function TeamCard(p: { team: Team; onPick: (terrain: Terrain) => void }) {
  return (
    <Card class="cd-team">
      {TERRAINS.map((t) => {
        const c = p.team[t];
        return (
          <button
            type="button"
            key={t}
            class={`t-${t}`}
            aria-label={`${SKILL_NAMES[t]}: ${c.name}, ${c.stats[t]}`}
            onClick={() => p.onPick(t)}
          >
            <span class="cd-team-face">
              <CritterFace
                speciesId={c.speciesId}
                colour={c.colour}
                hat={c.hat}
                wear={c.wear}
              />
            </span>
            <span class="cd-team-skill">
              <TerrainBadge terrain={t} size={24} />
              {c.stats[t]}
            </span>
          </button>
        );
      })}
    </Card>
  );
}
