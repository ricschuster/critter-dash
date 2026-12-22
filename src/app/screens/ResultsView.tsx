import { useRef, useState } from "preact/hooks";
import { CUPS, PLAYER_LANE, RACES_PER_CUP } from "../../core/cups";
import { skillToTrain } from "../../core/profile";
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
  StepDots,
  TopBar,
  useCountUp,
} from "../../ui/kit";
import { WhyTable } from "../../ui/WhyTable";
import { podiumOrder } from "../../view/resultsState";
import { Hills } from "../Hills";
import { MoreBelow } from "../MoreBelow";
import type { Settlement } from "../raceRun";
import type { Screen } from "../screen";
import { themeVars } from "../themeColours";
import type { ScreenProps } from "./index";

/** Where the big button leads after a race. */
function nextUp({ cup, race, outcome }: Settlement): {
  retry: boolean;
  screen: Screen;
} {
  if (outcome.cupWon) return { retry: false, screen: { id: "cups" } };
  const cleared = outcome.profile.steps[cup] ?? 0;
  const next = race + 1;
  if (cleared >= next)
    return {
      retry: false,
      screen:
        next < RACES_PER_CUP
          ? { id: "setup", cup, race: next }
          : { id: "cups", cup },
    };
  return { retry: true, screen: { id: "setup", cup, race } };
}

function headline({ race, place, outcome }: Settlement): string {
  if (outcome.cupWon) return "You won the cup!";
  if (place === 1) return "You won!";
  if (outcome.advanced) return "You are through!";
  if (place <= 3 && race < RACES_PER_CUP - 1) return "Great race!";
  return race === RACES_PER_CUP - 1 && place <= 3 ? "So close!" : "Try again!";
}

export function ResultsView({
  store,
  screen,
  profile,
}: ScreenProps<"results">) {
  const s = screen.settlement;
  const { result, outcome, before } = s;
  const cup = CUPS[s.cup];
  const coins = useCountUp(before.coins, before.coins + outcome.coins);
  const body = useRef<HTMLDivElement>(null);
  const [party, setParty] = useState(outcome.cupWon);
  if (!cup) return null;

  const critterOf = (r: RacerResult) =>
    result.input.entries.find((e) => e.lane === r.lane)?.critter as Critter;
  const face = (r: RacerResult) => {
    const c = critterOf(r);
    return (
      <CritterFace speciesId={c.speciesId} colour={c.colour} hat={c.hat} />
    );
  };
  const gadget = result.input.entries[PLAYER_LANE]?.gadget;
  const why = raceWhy(result, PLAYER_LANE);
  const against = result.racers.find((r) => r.lane === why.against);
  const train = skillToTrain(profile, biggestLoss(why));
  const next = nextUp(s);
  let label = "Next race";
  if (next.retry) label = "Retry";
  else if (next.screen.id === "cups")
    label = outcome.cupWon && s.cup < CUPS.length - 1 ? "Next cup" : "Cups";
  return (
    <div class="cd-screen cd-results" style={themeVars(cup.theme)}>
      <Hills />
      <TopBar title={headline(s)} coins={coins} />
      <div class="cd-results-body" ref={body}>
        <div>
          <div class="cd-podium">
            {podiumOrder(result.racers).map((r) => (
              <div
                key={r.lane}
                class={`cd-block p${r.place}${r.lane === PLAYER_LANE ? " mine" : ""}`}
              >
                <span class="cd-podium-face">{face(r)}</span>
                <b>{critterOf(r).name}</b>
                <span class="cd-podium-step">{r.place}</span>
              </div>
            ))}
          </div>
          <Card class="cd-gains">
            <span class="cd-gain">
              <Coin size={30} />+{outcome.coins}
            </span>
            {outcome.boxes > 0 && (
              <span class="cd-gain cd-gain-box">
                <Icon name="box" size={32} />+{outcome.boxes}
              </span>
            )}
            <StepDots
              done={outcome.profile.steps[s.cup] ?? 0}
              of={RACES_PER_CUP}
              fresh={outcome.advanced}
            />
          </Card>
          <Card>
            <ol class="cd-places">
              {[...result.racers]
                .sort((a, b) => a.place - b.place)
                .map((r) => (
                  <li key={r.lane} class={r.lane === PLAYER_LANE ? "mine" : ""}>
                    <b>{r.place}</b>
                    <span class="cd-place-face">{face(r)}</span>
                    <span class="cd-place-name">{critterOf(r).name}</span>
                    <span class="cd-time">{r.finishTime.toFixed(1)}</span>
                  </li>
                ))}
            </ol>
          </Card>
        </div>
        <Card class="cd-why">
          <WhyTable
            why={why}
            rival={against ? face(against) : null}
            gadget={gadget && <GadgetPic id={gadget.id} />}
          />
        </Card>
      </div>
      <MoreBelow of={body} />
      <footer class="cd-foot">
        <Button
          size="round"
          icon="home"
          label="Home"
          onClick={() => store.go({ id: "home" })}
        />
        <Button
          tone="coral"
          icon="train"
          class="cd-train-btn"
          onClick={() => store.go({ id: "train", terrain: train })}
        >
          {SKILL_NAMES[train]}
        </Button>
        <Button
          tone="green"
          size="big"
          class="grow"
          icon={next.retry ? "retry" : "flag"}
          onClick={() => store.go(next.screen)}
        >
          {label}
        </Button>
      </footer>
      {party && (
        <CupParty
          settlement={s}
          onDone={() => {
            setParty(false);
            if (s.cup === CUPS.length - 1) store.go({ id: "ending" });
          }}
        />
      )}
    </div>
  );
}

/** Taps this soon after the last one do not count (ms). */
const CALM_MS = 500;

/** The trophy first, then the new friend if the cup had one. */
function CupParty(p: { settlement: Settlement; onDone: () => void }) {
  const { cup, outcome } = p.settlement;
  const [page, setPage] = useState<"cup" | "friend">("cup");
  const turned = useRef(-CALM_MS);
  const friend = outcome.profile.critters.find(
    (c) => c.speciesId === outcome.newSpecies,
  );
  const showFriend = page === "friend" && friend;
  return (
    <>
      <Modal label={showFriend ? "New friend" : "Cup won"}>
        <div class="cd-party" key={page}>
          <span class="cd-party-pic">
            {showFriend ? (
              <CritterFace speciesId={friend.speciesId} />
            ) : (
              <Icon
                name={cup === CUPS.length - 1 ? "acorn" : "trophy"}
                size={150}
              />
            )}
          </span>
          <h2>{showFriend ? friend.name : CUPS[cup]?.name}</h2>
          <p>{showFriend ? "A new friend!" : "You won the cup!"}</p>
          <Button
            tone="green"
            size="big"
            hint
            onClick={() => {
              // A quick double tap must not skip the new friend.
              const now = performance.now();
              if (now - turned.current < CALM_MS) return;
              turned.current = now;
              if (friend && page === "cup") setPage("friend");
              else p.onDone();
            }}
          >
            Hooray!
          </Button>
        </div>
      </Modal>
      <Confetti />
    </>
  );
}
