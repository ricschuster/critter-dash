import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { playStinger } from "../../audio/music";
import { CUPS, PLAYER_LANE, RACES_PER_CUP } from "../../core/cups";
import { selectCritter } from "../../core/rewards";
import type { Critter, RacerResult } from "../../core/types";
import { biggestLoss, raceWhy } from "../../core/why";
import {
  Button,
  Card,
  Coin,
  Confetti,
  CritterFace,
  GadgetPic,
  Icon,
  Modal,
  SKILL_NAMES,
  Star,
  StepDots,
  TerrainBadge,
  TopBar,
  useCountUp,
} from "../../ui/kit";
import { WhyTable } from "../../ui/WhyTable";
import { randomSeed } from "../../view/raceOptions";
import { podiumOrder } from "../../view/resultsState";
import { Hills } from "../Hills";
import { MoreBelow } from "../MoreBelow";
import { MedalPic, StreakRow } from "../modeParts";
import { NewFriend } from "../NewFriend";
import {
  headline,
  MEDAL_NAMES,
  nextUp,
  type TrainTip,
  trainTip,
} from "../nextUp";
import type { Settlement } from "../raceRun";
import type { GameStore } from "../store";
import { themeVars } from "../themeColours";
import { useBack } from "../useBack";
import type { ScreenProps } from "./index";

export function ResultsView({
  store,
  screen,
  profile,
}: ScreenProps<"results">) {
  const s = screen.settlement;
  const { ref: race, result, outcome, before, family } = s;
  // With the coins of new stickers, which are in the purse already.
  const [purse] = useState(profile.coins);
  const coins = useCountUp(before.coins, purse);
  const body = useRef<HTMLDivElement>(null);
  const [party, setParty] = useState(
    outcome.cupWon || outcome.star || outcome.newSpecies !== null,
  );
  const [seed] = useState(randomSeed);
  // In step with the coins counting up.
  useEffect(() => {
    if (outcome.coins > 0 && !party) play("coins", { delay: 0.5 });
  }, []);

  const { track, entries } = result.input;
  const critterOf = (r: RacerResult) =>
    entries.find((e) => e.lane === r.lane)?.critter as Critter;
  const memberOf = (r: RacerResult) =>
    family?.racers.find((m) => m.lane === r.lane);
  const nameOf = (r: RacerResult) =>
    race.mode === "relay" && r.lane === PLAYER_LANE
      ? "Your team"
      : (memberOf(r)?.name ?? critterOf(r).name);
  const face = (r: RacerResult) => {
    const c = critterOf(r);
    return (
      <CritterFace speciesId={c.speciesId} colour={c.colour} hat={c.hat} />
    );
  };
  /** Yours, or in a family race the colour of the player. */
  const mark = (r: RacerResult) => {
    const member = memberOf(r);
    if (member) return { class: " member", style: { "--who": member.colour } };
    return { class: !family && r.lane === PLAYER_LANE ? " mine" : "" };
  };
  const gadget = entries[PLAYER_LANE]?.gadget;
  // Kept: the coins count up through many drawings, and these take a while.
  const why = useMemo(() => raceWhy(result, PLAYER_LANE), [result]);
  const against = result.racers.find((r) => r.lane === why.against);
  const tip = useMemo(
    () => trainTip(profile, race, biggestLoss(why)),
    [profile, race, why],
  );
  const { profiles } = store;
  const next = useMemo(() => nextUp(s, seed, profiles), [s, seed, profiles]);
  const hasTrack = race.mode === "trail" || race.mode === "relay";
  return (
    <div
      class={`cd-screen cd-results ${race.mode}`}
      style={themeVars(track.theme)}
    >
      <Hills />
      <TopBar
        title={headline(s)}
        coins={coins}
        // The medals are one step back, also without a phone's back button.
        {...(hasTrack && { onBack: () => store.back() })}
      />
      <div class="cd-results-body" ref={body}>
        <div>
          <div class="cd-podium">
            {podiumOrder(result.racers).map((r) => (
              <div
                key={r.lane}
                class={`cd-block p${r.place}${mark(r).class}`}
                style={mark(r).style}
              >
                <span class="cd-podium-face">{face(r)}</span>
                <b>{nameOf(r)}</b>
                <span class="cd-podium-step">{r.place}</span>
              </div>
            ))}
          </div>
          {!family && <Gains settlement={s} />}
          <Card>
            <ol class="cd-places">
              {[...result.racers]
                .sort((a, b) => a.place - b.place)
                .map((r) => {
                  const member = memberOf(r);
                  return (
                    <li
                      key={r.lane}
                      class={mark(r).class.trim()}
                      style={mark(r).style}
                      data-lane={r.lane}
                    >
                      <b>{r.place}</b>
                      <span class="cd-place-face">{face(r)}</span>
                      <span class="cd-place-name">{nameOf(r)}</span>
                      {member ? (
                        <span class="cd-place-coins">
                          <Coin size={22} />+{family?.coins[member.profileId]}
                        </span>
                      ) : (
                        <span class="cd-time">{r.finishTime.toFixed(1)}</span>
                      )}
                    </li>
                  );
                })}
            </ol>
          </Card>
        </div>
        {!family && (
          <Card class="cd-why">
            <WhyTable
              why={why}
              rival={against ? face(against) : null}
              gadget={gadget && <GadgetPic id={gadget.id} />}
            />
          </Card>
        )}
      </div>
      <MoreBelow of={body} />
      <footer class="cd-foot">
        <Button
          size="round"
          icon="home"
          label="Home"
          onClick={() => store.go({ id: "home" })}
        />
        {tip && <TrainButton store={store} tip={tip} />}
        <Button
          tone="green"
          size="big"
          class="grow"
          icon={next.icon}
          onClick={() => store.go(next.screen)}
        >
          {next.label}
        </Button>
      </footer>
      {party && (
        <Party
          store={store}
          settlement={s}
          onDone={() => {
            setParty(false);
            if (race.mode === "cup" && race.cup === CUPS.length - 1)
              store.go({ id: "ending" });
          }}
        />
      )}
    </div>
  );
}

/** Coins and boxes, and what else the mode counts. */
function Gains({ settlement: s }: { settlement: Settlement }) {
  const { ref: race, outcome } = s;
  const { profile } = outcome;
  const won = (
    <>
      <span class="cd-gain">
        <Coin size={30} />+{outcome.coins}
      </span>
      {outcome.boxes > 0 && (
        <span class="cd-gain cd-gain-box">
          <Icon name="box" size={32} />+{outcome.boxes}
        </span>
      )}
    </>
  );
  if (race.mode === "cup" || race.mode === "star")
    return (
      <Card class="cd-gains">
        {won}
        <StepDots
          done={
            (race.mode === "cup" ? profile.steps : profile.modes.stars)[
              race.cup
            ] ?? 0
          }
          of={RACES_PER_CUP}
          fresh={outcome.advanced}
        />
      </Card>
    );
  if (race.mode === "wild")
    return (
      <Card class="cd-gains cd-gains-wild">
        {won}
        <StreakRow
          streak={outcome.streak}
          best={profile.modes.bestStreak}
          fresh
        />
      </Card>
    );
  return (
    <Card class="cd-gains cd-gains-medal">
      <span class="cd-medal-won">
        <MedalPic medal={outcome.medal} size={84} />
      </span>
      <span class="cd-medal-words">
        <b class={outcome.better ? "cd-new-best" : ""}>
          {outcome.better
            ? "New best!"
            : outcome.medal > 0
              ? MEDAL_NAMES[outcome.medal]
              : "Top 3 wins a medal"}
        </b>
        <span class="cd-medal-gains">{won}</span>
      </span>
    </Card>
  );
}

/** After a relay it names the friend, who is then the one to train. */
function TrainButton({
  store,
  tip: { terrain, friend },
}: {
  store: GameStore;
  tip: TrainTip;
}) {
  const go = () => {
    if (friend) store.update((p) => selectCritter(p, friend.speciesId));
    store.go({ id: "train", terrain });
  };
  if (!friend)
    return (
      <Button tone="coral" icon="train" class="cd-train-btn" onClick={go}>
        {SKILL_NAMES[terrain]}
      </Button>
    );
  return (
    <Button
      tone="coral"
      class="cd-train-btn cd-train-friend"
      label={`Train ${friend.name}: ${SKILL_NAMES[terrain]}`}
      onClick={go}
    >
      <span class="cd-train-face">
        <CritterFace speciesId={friend.speciesId} />
      </span>
      <span class="cd-train-words">
        <small>Train</small>
        <span>{friend.name}</span>
      </span>
      <TerrainBadge terrain={terrain} size={28} />
    </Button>
  );
}

/** The trophy first, if a cup was won, then the new friend if there is one. */
function Party(p: {
  store: GameStore;
  settlement: Settlement;
  onDone: () => void;
}) {
  const { ref: race, outcome } = p.settlement;
  const cup = race.mode === "cup" || race.mode === "star" ? race.cup : null;
  const [page, setPage] = useState<"cup" | "friend">(
    cup === null ? "friend" : "cup",
  );
  const friend = outcome.profile.critters.find(
    (c) => c.speciesId === outcome.newSpecies,
  );
  const showFriend = page === "friend" && friend !== undefined;
  const hooray = () => (friend ? setPage("friend") : p.onDone());
  useEffect(() => {
    if (cup !== null) playStinger("st-cup");
  }, []);
  // The friend's window answers back itself, as it holds the name.
  useBack(p.store, showFriend ? null : hooray);
  return (
    <>
      {showFriend ? (
        <NewFriend store={p.store} friend={friend} onDone={p.onDone} />
      ) : (
        <Modal label="Cup won" quiet>
          <div class="cd-party">
            <span class="cd-party-pic">
              {outcome.star ? (
                <Star on size={160} />
              ) : (
                <Icon
                  name={cup === CUPS.length - 1 ? "acorn" : "trophy"}
                  size={150}
                />
              )}
            </span>
            <h2>{CUPS[cup ?? 0]?.name}</h2>
            <p>{outcome.star ? "You won the star!" : "You won the cup!"}</p>
            <Button tone="green" size="big" hint onClick={hooray}>
              Hooray!
            </Button>
          </div>
        </Modal>
      )}
      <Confetti />
    </>
  );
}
