import { useState } from "preact/hooks";
import {
  activeOwned,
  ceilingFor,
  toRaceCritter,
  weakestSkill,
} from "../../core/profile";
import { applyTraining, markHintSeen } from "../../core/rewards";
import type { Stars } from "../../core/training";
import type { Terrain } from "../../core/types";
import type { TrainingGain } from "../../ui/training/EndPanel";
import { TrainMenu } from "../../ui/training/TrainMenu";
import { TrainRun } from "../../ui/training/TrainRun";
import { randomSeed } from "../../view/raceOptions";
import { raceSpeed, trainingBot, trainingOptions } from "../options";
import { useBack } from "../useBack";
import type { ScreenProps } from "./index";

/** The first run may come straight from the URL, once per page load. */
let direct = trainingOptions(new URLSearchParams(location.search));

interface Run {
  terrain: Terrain;
  seed: number;
}

const newRun = (terrain: Terrain): Run => ({ terrain, seed: randomSeed() });

/** Training: pick a skill, play its mini-game, and take the gain home. */
export function Train({ store, screen, profile }: ScreenProps<"train">) {
  const [params] = useState(() => new URLSearchParams(location.search));
  const [bot] = useState(() => trainingBot(params));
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

  if (!run) {
    const weakest = weakestSkill(profile, mine.speciesId);
    return (
      <TrainMenu
        name={mine.name}
        speciesId={mine.speciesId}
        colour={critter.colour}
        hat={mine.hat}
        stats={mine.stats}
        ceiling={ceiling}
        coins={profile.coins}
        weakest={weakest}
        suggested={screen.terrain ?? weakest}
        onPick={(terrain) => setRun(newRun(terrain))}
        onBack={() => store.go({ id: "home" })}
      />
    );
  }

  const { terrain } = run;
  const hint = `train-${terrain}`;
  const twist = `twist-${terrain}`;
  /** Pays and saves the run; the scene calls it once, at the line. */
  const finish = (stars: Stars): TrainingGain => {
    const gain = { before: mine.stats[terrain], gained: 0, coins: 0, ceiling };
    store.update((p) => {
      const out = applyTraining(p, terrain, stars);
      gain.gained = out.gained;
      gain.coins = out.coins;
      return out.profile;
    });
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
      lesson={!profile.seenHints.includes(twist)}
      onTwist={() => store.update((p) => markHintSeen(p, twist))}
      onFinish={finish}
      first={profile.racesRun === 0}
      onAgain={() => setRun(newRun(terrain))}
      // Before the first race one run is enough: home shows the way to it.
      onDone={() =>
        profile.racesRun === 0 ? store.go({ id: "home" }) : setRun(null)
      }
      onLeave={() => setRun(null)}
    />
  );
}
