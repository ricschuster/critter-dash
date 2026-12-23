import { useMemo, useState } from "preact/hooks";
import { TERRAINS } from "../../core/critters";
import { levelUps } from "../../core/friendship";
import { planRace } from "../../core/modes";
import { nextRace, nextSkill, trainingDue } from "../../core/nextRace";
import {
  activeOwned,
  ceilingFor,
  findOwned,
  type Profile,
  toRaceCritter,
} from "../../core/profile";
import { applyTraining, catchesUp, markHintSeen } from "../../core/rewards";
import type { Lesson, Stars } from "../../core/training";
import { planRun, type RunPlan } from "../../core/training/plan";
import type { Critter, Terrain } from "../../core/types";
import type { TrainingGain } from "../../ui/training/EndPanel";
import { TrainMenu } from "../../ui/training/TrainMenu";
import { TrainRun } from "../../ui/training/TrainRun";
import { randomSeed } from "../../view/raceOptions";
import { raceSpeed, trainingBot, trainingOptions } from "../options";
import { today } from "../today";
import { useBack } from "../useBack";
import type { ScreenProps } from "./index";

/** The first run may come straight from the URL, once per page load. */
const asked = trainingOptions(new URLSearchParams(location.search));
let direct = asked;

interface Run {
  terrain: Terrain;
  seed: number;
  plan: RunPlan;
}

/** What the profile says the next run is like, unless the URL says it. */
function nextPlan(profile: Profile): RunPlan {
  const plan = planRun(profile);
  if (!asked) return plan;
  const others = profile.critters.filter(
    (c) => c.speciesId !== profile.activeCritter,
  );
  return {
    level: asked.level ?? plan.level,
    world: asked.world ?? plan.world,
    special: asked.special ?? plan.special,
    friend: plan.friend ?? others[0]?.speciesId ?? null,
  };
}

const twistHint = (terrain: Terrain, twist: Lesson) =>
  twist === "own" ? `twist-${terrain}` : `twist-${terrain}-2`;

/** Training: pick a skill, play its mini-game, and take the gain home. */
export function Train({ store, screen, profile }: ScreenProps<"train">) {
  const [params] = useState(() => new URLSearchParams(location.search));
  const [bot] = useState(() => trainingBot(params));
  const plan = nextPlan(profile);
  const newRun = (terrain: Terrain): Run => ({
    terrain,
    seed: randomSeed(),
    plan,
  });
  const friendOf = ({ friend }: RunPlan): Critter | null => {
    const owned = friend === null ? undefined : findOwned(profile, friend);
    return owned ? toRaceCritter(profile, owned) : null;
  };
  const [run, setRun] = useState<Run | null>(() => {
    const first = direct;
    direct = null;
    return (
      first && {
        ...newRun(first.terrain),
        ...(first.seed !== null && { seed: first.seed }),
      }
    );
  });
  // Back leaves a run for the tiles, and the tiles for home.
  useBack(store, run && (() => setRun(null)));
  const mine = activeOwned(profile);
  const critter = toRaceCritter(profile, mine);
  const ceiling = ceilingFor(profile);

  /** What the results asked for, until a run is done. */
  const [tip, setTip] = useState(screen.terrain);
  const guide = useMemo(() => {
    const ref = nextRace(profile);
    return {
      ref,
      track: ref && planRace(profile, ref).track,
      skill: nextSkill(profile),
      due: trainingDue(profile),
    };
  }, [profile]);

  if (!run) {
    const { ref, track, skill, due } = guide;
    const asked = tip && mine.stats[tip] < ceiling ? tip : null;
    return (
      <TrainMenu
        name={mine.name}
        speciesId={mine.speciesId}
        colour={critter.colour}
        hat={mine.hat}
        wear={mine.wear}
        stats={mine.stats}
        ceiling={ceiling}
        coins={profile.coins}
        track={track}
        needed={skill}
        suggested={asked ?? (due ? skill : null)}
        onRace={() => ref && store.go({ id: "setup", ref })}
        doubled={TERRAINS.filter(
          (t) => mine.stats[t] < ceiling && catchesUp(profile, t),
        )}
        world={plan.world}
        special={plan.special}
        friend={friendOf(plan)}
        onPick={(terrain) => setRun(newRun(terrain))}
        onBack={() => store.go({ id: "home" })}
      />
    );
  }

  const { terrain } = run;
  const hint = `train-${terrain}`;
  const seen = (twist: Lesson) =>
    profile.seenHints.includes(twistHint(terrain, twist));
  // One new thing at a time: the borrowed twist waits for the own one.
  const lesson = !seen("own")
    ? "own"
    : run.plan.level > 0 && !seen("borrowed")
      ? "borrowed"
      : null;
  /** Pays and saves the run; the scene calls it once, at the line. */
  const finish = (stars: Stars): TrainingGain => {
    const gain: TrainingGain = {
      before: mine.stats[terrain],
      gained: 0,
      coins: 0,
      bonus: 0,
      doubled: false,
      ceiling,
      friend: null,
      festival: null,
    };
    store.update((p) => {
      const out = applyTraining(p, terrain, stars, run.plan.special, today());
      gain.gained = out.gained;
      gain.coins = out.coins;
      gain.bonus = out.bonus;
      gain.doubled = out.doubled;
      gain.festival = out.festival;
      gain.friend = levelUps(p, out.profile)[0] ?? null;
      return out.profile;
    });
    setTip(undefined);
    return gain;
  };
  return (
    <TrainRun
      key={`${terrain}${run.seed}`}
      terrain={terrain}
      critter={critter}
      seed={run.seed}
      speed={raceSpeed(params)}
      bot={bot}
      hint={!profile.seenHints.includes(hint)}
      onSteered={() => store.update((p) => markHintSeen(p, hint))}
      plan={run.plan}
      friend={friendOf(run.plan)}
      lesson={lesson}
      onTwist={(twist) =>
        store.update((p) => markHintSeen(p, twistHint(terrain, twist)))
      }
      onFinish={finish}
      next={
        profile.racesRun > 0 && guide.due && guide.skill === terrain
          ? "again"
          : "done"
      }
      onAgain={() => setRun(newRun(terrain))}
      // Before the first race one run is enough: home shows the way to it.
      onDone={() =>
        profile.racesRun === 0 ? store.go({ id: "home" }) : setRun(null)
      }
      onLeave={() => setRun(null)}
    />
  );
}
