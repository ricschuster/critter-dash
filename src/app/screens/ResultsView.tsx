import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "preact/hooks";
import { play } from "../../audio/effects";
import { playStinger } from "../../audio/music";
import { boxCount, wonKinds } from "../../core/boxKinds";
import { CUPS, PLAYER_LANE, RACES_PER_CUP } from "../../core/cups";
import { levelUps } from "../../core/friendship";
import { eventOf } from "../../core/modes";
import { EVENT_ROUNDS, eventDone } from "../../core/profile";
import { isRecord } from "../../core/records";
import { selectCritter } from "../../core/rewards";
import { racerFor } from "../../core/simulation";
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
  LevelNote,
  LONG_TITLE,
  Modal,
  SKILL_NAMES,
  Star,
  StepDots,
  TerrainBadge,
  TopBar,
  useCountUp,
} from "../../ui/kit";
import { PresentCards, TokenLine, TokenPic } from "../../ui/kit/festive";
import { WhyTable } from "../../ui/WhyTable";
import { podiumCast, podiumWords } from "../../view/podium";
import { randomSeed } from "../../view/raceOptions";
import { podiumOrder } from "../../view/resultsState";
import { themeFor } from "../../view/themes";
import { BoxBadge, BoxGains } from "../eventParts";
import { fly, flyersFor } from "../flight";
import { Hills } from "../Hills";
import { MoreBelow } from "../MoreBelow";
import { MedalPic, StreakRow } from "../modeParts";
import { NewFriend } from "../NewFriend";
import {
  headline,
  lostRace,
  MEDAL_NAMES,
  momentOf,
  nextUp,
  resultsPulse,
  type TrainTip,
  trainTip,
} from "../nextUp";
import { raceSpeed } from "../options";
import { usePodiumStage } from "../podiumStage";
import type { Settlement } from "../raceRun";
import { StickerNote, takeGoals } from "../StickerToast";
import type { GameStore } from "../store";
import { themeVars } from "../themeColours";
import { useBack } from "../useBack";
import { VisitGains } from "../visitorParts";
import type { ScreenProps } from "./index";

function Held({ picture }: { picture: HTMLCanvasElement }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    box.current?.replaceChildren(picture);
  }, [picture]);
  return <div class="cd-held cd-over" ref={box} aria-hidden="true" />;
}

export function ResultsView({
  store,
  screen,
  profile,
}: ScreenProps<"results">) {
  const s = screen.settlement;
  const { ref: race, result, outcome, before, family } = s;
  // With the coins of new stickers, which are in the purse already.
  const [purse] = useState(profile.coins);
  const body = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const [party, setParty] = useState(
    outcome.cupWon ||
      outcome.star ||
      outcome.eventWon ||
      outcome.newSpecies !== null,
  );
  const [seed] = useState(randomSeed);

  const { track, entries } = result.input;
  // Kept: a new name given here is no new level.
  const [ups] = useState(() => levelUps(before, profile));
  const [stickers] = useState(() => takeGoals(store));
  const record =
    !family &&
    isRecord(before, track.id, racerFor(result, PLAYER_LANE).finishTime);
  const extras = record || ups.length > 0 || stickers.length > 0;
  const critterOf = (r: RacerResult) =>
    entries.find((e) => e.lane === r.lane)?.critter as Critter;
  const memberOf = (r: RacerResult) =>
    family?.racers.find((m) => m.lane === r.lane);
  const nameOf = (r: RacerResult) =>
    race.mode === "relay" && r.lane === PLAYER_LANE
      ? "Your team"
      : (memberOf(r)?.name ?? critterOf(r).name);
  const [podium] = useState(() =>
    podiumCast(
      result,
      family?.racers ?? [
        {
          lane: PLAYER_LANE,
          name: nameOf({ lane: PLAYER_LANE } as RacerResult),
          colour: "#f2a516",
        },
      ],
    ),
  );
  const { stage, view, alone, shown, no3d, skip } = usePodiumStage(
    podium,
    themeFor(track),
    raceSpeed(new URLSearchParams(location.search)),
  );
  useEffect(() => {
    if (podium.steps.some((step) => step.ours)) play("cheer");
  }, []);
  // The trophy or the new friend comes next, and must not be passed by.
  useBack(store, alone && party ? skip : null);

  /** The prizes have reached their counters. */
  const [paid, setPaid] = useState({ coins: false, boxes: false });
  const open = !alone && !party;
  useEffect(() => {
    if (!open) return;
    const find = (what: string) => root.current?.querySelector(what);
    let stop = () => {};
    // Once the card is up.
    const id = setTimeout(() => {
      if (extras) play("golden");
      const stopCoins = fly(
        find(".cd-gains .cd-gain"),
        find(".cd-coins"),
        flyersFor(outcome.coins),
        () => {
          setPaid((was) => ({ ...was, coins: true }));
          if (outcome.coins > 0) play("coins");
        },
      );
      const landed = () => setPaid((was) => ({ ...was, boxes: true }));
      const kinds = wonKinds(outcome.boxes, outcome.special);
      const boxes = root.current?.querySelectorAll(".cd-gains .cd-gain-box");
      if (kinds.length === 0) landed();
      const stops = kinds.map(({ n }, i) =>
        fly(boxes?.[i], find(".cd-home-btn"), n, landed),
      );
      stop = () => {
        stopCoins();
        for (const stopBoxes of stops) stopBoxes();
      };
    }, CARD_MS);
    return () => {
      clearTimeout(id);
      stop();
    };
  }, [open]);
  const coins = useCountUp(before.coins, paid.coins ? purse : before.coins, 0);
  const boxes = boxCount(paid.boxes ? outcome.profile : before);

  const face = (r: RacerResult) => {
    const c = critterOf(r);
    return (
      <CritterFace
        speciesId={c.speciesId}
        colour={c.colour}
        hat={c.hat}
        wear={c.wear}
      />
    );
  };
  /** Yours, or in a family race the colour of the player. */
  const mark = (r: RacerResult) => {
    const member = memberOf(r);
    if (member) return { class: " member", style: { "--who": member.colour } };
    return { class: !family && r.lane === PLAYER_LANE ? " mine" : "" };
  };
  /** The last picture of the race, until the podium has come up over it. */
  const held = alone && !no3d ? screen.picture : undefined;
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
  const moment = momentOf(s);
  const pulse = useMemo(() => resultsPulse(s, tip), [s]);
  // After a lost race training may be the way on: then it is the big button.
  const train = pulse === "train" && lostRace(s);
  const hasTrack = race.mode === "trail" || race.mode === "relay";
  return (
    <div
      class={`cd-screen cd-results ${race.mode}${no3d ? "" : " with-podium"}${alone ? " alone" : ""}${held ? " held" : ""}${screen.picture && !no3d ? " from-race" : ""}`}
      style={themeVars(track.theme)}
      ref={root}
    >
      <Hills />
      {held && <Held picture={held} />}
      <div class={`cd-stage${shown ? " shown" : ""}`} ref={stage} />
      {alone && (
        <b
          class={`cd-big-word cd-over${headline(s).length > LONG_TITLE ? " long" : ""}`}
          aria-hidden="true"
        >
          {headline(s)}
        </b>
      )}
      {alone && (
        <button
          type="button"
          class="cd-podium-skip cd-over"
          aria-label="Go on"
          data-sound="none"
          onClick={skip}
        />
      )}
      <TopBar
        title={headline(s)}
        coins={coins}
        // The medals are one step back, also without a phone's back button.
        {...(hasTrack && { onBack: () => store.back() })}
      />
      <div class="cd-results-main">
        {!no3d && (
          <div
            class="cd-podium-view"
            role="img"
            aria-label={podiumWords(podium)}
            ref={view}
          />
        )}
        <div class="cd-results-side">
          <div class="cd-results-body" ref={body}>
            <div>
              {no3d && (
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
              )}
              {(moment || extras) && (
                <div class="cd-extras">
                  {moment && <b class="cd-moment">{moment}</b>}
                  {record && (
                    <b class="cd-record">
                      <Icon name="clock" size={20} />
                      New record!
                    </b>
                  )}
                  {ups.map((up) => (
                    <LevelNote key={up.speciesId} up={up} />
                  ))}
                  {stickers.length > 0 && (
                    <StickerNote goals={stickers} profile={profile} />
                  )}
                </div>
              )}
              {!family && <Gains settlement={s} />}
              {!family && outcome.festival && (
                <>
                  <TokenLine gain={outcome.festival} />
                  <PresentCards gain={outcome.festival} />
                </>
              )}
              {family && <FamilyTokens family={family} />}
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
                              <Coin size={22} />+
                              {family?.coins[member.profileId]}
                            </span>
                          ) : (
                            <span
                              class={`cd-time${record && r.lane === PLAYER_LANE ? " record" : ""}`}
                            >
                              {r.finishTime.toFixed(1)}
                            </span>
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
                  train={tip?.terrain}
                />
              </Card>
            )}
          </div>
          <MoreBelow of={body} />
        </div>
      </div>
      {/* There from the start, so that nobody in a hurry has to wait. */}
      <footer class={`cd-foot${alone && party ? " away" : ""}`}>
        <Button
          size="round"
          icon="home"
          label="Home"
          class="cd-home-btn"
          badge={boxes}
          hint={pulse === "home" && paid.boxes}
          onClick={() => store.go({ id: "home" })}
        />
        {tip && (
          <TrainButton
            store={store}
            tip={tip}
            big={train}
            hint={pulse === "train" && open}
          />
        )}
        <Button
          tone="green"
          {...(train ? { class: "cd-foot-side" } : BIG)}
          icon={next.icon}
          hint={pulse === "next" && open}
          onClick={() => store.go(next.screen)}
        >
          {next.label}
        </Button>
      </footer>
      {party && !alone && (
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

/** The one button that leads on. */
const BIG = { size: "big", class: "grow" } as const;

/** Until the card has slid up (ms). */
const CARD_MS = 380;

/** Coins and boxes, and what else the mode counts. */
function Gains({ settlement: s }: { settlement: Settlement }) {
  const { ref: race, outcome } = s;
  const { profile } = outcome;
  const won = (
    <>
      <span class="cd-gain">
        <Coin size={30} />+{outcome.coins}
      </span>
      <BoxGains boxes={outcome.boxes} special={outcome.special} size={36} />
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
  if (race.mode === "event")
    return (
      <Card class="cd-gains">
        {won}
        <StepDots
          done={eventDone(profile, race.week)}
          of={EVENT_ROUNDS}
          fresh={outcome.advanced}
        />
      </Card>
    );
  if (race.mode === "visit") return <VisitGains settlement={s} />;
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

/** In a family race each has a count of their own, in the colour they have. */
function FamilyTokens(p: { family: NonNullable<Settlement["family"]> }) {
  const all = p.family.racers.flatMap((racer) => {
    const gain = p.family.festival[racer.profileId];
    return gain ? [{ racer, gain }] : [];
  });
  if (all.length === 0) return null;
  return (
    <>
      <div class="cd-token-line cd-token-family">
        {all.map(({ racer: { profileId, name, colour }, gain }) => (
          <span key={profileId} style={{ "--who": colour }}>
            <small>{name}</small>
            <b>+{gain.tokens}</b>
            <TokenPic festival={gain.id} size={24} />
          </span>
        ))}
      </div>
      {all.map(({ racer, gain }) => (
        <PresentCards key={racer.profileId} gain={gain} who={racer.name} />
      ))}
    </>
  );
}

/** After a relay it names the friend, who is then the one to train. */
function TrainButton({
  store,
  tip: { terrain, friend },
  big,
  hint,
}: {
  store: GameStore;
  tip: TrainTip;
  /** After a lost race it is the way on. */
  big: boolean;
  hint: boolean;
}) {
  const go = () => {
    if (friend) store.update((p) => selectCritter(p, friend.speciesId));
    store.go({ id: "train", terrain });
  };
  const size = big ? BIG : { class: "" };
  if (!friend)
    return (
      <Button
        tone="coral"
        icon="train"
        {...size}
        class={`cd-train-btn ${size.class}`}
        label={`Train: ${SKILL_NAMES[terrain]}`}
        hint={hint}
        onClick={go}
      >
        {big ? "Train" : SKILL_NAMES[terrain]}
        {big && <TerrainBadge terrain={terrain} size={30} />}
      </Button>
    );
  return (
    <Button
      tone="coral"
      {...size}
      class={`cd-train-btn cd-train-friend ${size.class}`}
      hint={hint}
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

/** The trophy first, if a cup or the event was won, then the new friend if there is one. */
function Party(p: {
  store: GameStore;
  settlement: Settlement;
  onDone: () => void;
}) {
  const { ref: race, outcome } = p.settlement;
  const cup = race.mode === "cup" || race.mode === "star" ? race.cup : null;
  const event =
    race.mode === "event" && outcome.eventWon ? eventOf(race.week) : null;
  const prize = cup !== null || event !== null;
  const [page, setPage] = useState<"prize" | "friend">(
    prize ? "prize" : "friend",
  );
  const friend = outcome.profile.critters.find(
    (c) => c.speciesId === outcome.newSpecies,
  );
  const showFriend = page === "friend" && friend !== undefined;
  const hooray = () => (friend ? setPage("friend") : p.onDone());
  useEffect(() => {
    if (prize) playStinger("st-cup");
  }, []);
  // The friend's window answers back itself, as it holds the name.
  useBack(p.store, showFriend ? null : hooray);
  return (
    <>
      {showFriend ? (
        <NewFriend store={p.store} friend={friend} onDone={p.onDone} />
      ) : (
        <Modal label={event ? "Event won" : "Cup won"} quiet>
          <div class="cd-party">
            <span class="cd-party-pic">
              {event ? (
                <BoxBadge kind="legendary" size={120} />
              ) : outcome.star ? (
                <Star on size={160} />
              ) : (
                <Icon
                  name={cup === CUPS.length - 1 ? "acorn" : "trophy"}
                  size={150}
                />
              )}
            </span>
            <h2>{event?.name ?? CUPS[cup ?? 0]?.name}</h2>
            <p>
              {event
                ? "Event won!"
                : outcome.star
                  ? "You won the star!"
                  : "You won the cup!"}
            </p>
            <Button tone="green" size="big" hint onClick={hooray}>
              Hooray!
            </Button>
          </div>
        </Modal>
      )}
      {/* A friend brings its own. */}
      {!showFriend && <Confetti />}
    </>
  );
}
