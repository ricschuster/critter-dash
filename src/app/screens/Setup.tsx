import { useMemo, useState } from "preact/hooks";
import { CUPS } from "../../core/cups";
import { chooseGadget } from "../../core/rewards";
import {
  Button,
  Card,
  CritterFace,
  GadgetPic,
  Icon,
  TerrainBadge,
  TopBar,
} from "../../ui/kit";
import { TrackStrip } from "../../ui/TrackStrip";
import { randomSeed } from "../../view/raceOptions";
import { firstChoice, gadgetCards } from "../gadgetChoice";
import { Hills } from "../Hills";
import { RULES } from "../rules";
import { themeVars } from "../themeColours";
import type { ScreenProps } from "./index";

export function Setup({ store, screen, profile }: ScreenProps<"setup">) {
  const cup = CUPS[screen.cup];
  const race = cup?.races[screen.race];
  const cards = useMemo(
    () => (race ? gadgetCards(profile, race) : []),
    [profile, race],
  );
  const [picked, setPicked] = useState(() => firstChoice(profile, cards));
  if (!cup || !race) return null;
  const rule = race.rule ? RULES[race.rule] : null;
  const go = () => {
    store.update((p) => chooseGadget(p, picked));
    store.go({
      id: "race",
      cup: screen.cup,
      race: screen.race,
      gadgetId: picked,
      seed: randomSeed(),
    });
  };
  return (
    <div class="cd-screen cd-setup" style={themeVars(cup.theme)}>
      <Hills />
      <TopBar
        title={race.track.name}
        coins={profile.coins}
        onBack={() => store.go({ id: "cups", cup: screen.cup })}
      />
      <div class="cd-setup-body">
        <div class="cd-setup-race">
          <Card class="cd-track">
            <TrackStrip track={race.track} />
            {rule && (
              <div class={`cd-rule ${rule.good ? "good" : "bad"}`}>
                {rule.terrain ? (
                  <TerrainBadge terrain={rule.terrain} size={26} />
                ) : (
                  <Icon name="gadgets" size={24} />
                )}
                <b>{rule.name}</b> {rule.effect}
              </div>
            )}
          </Card>
          <div class="cd-rivals">
            {race.rivals.map(({ critter }) => (
              <figure key={critter.id}>
                <span>
                  <CritterFace
                    speciesId={critter.speciesId}
                    colour={critter.colour}
                  />
                </span>
                <figcaption>{critter.name}</figcaption>
              </figure>
            ))}
          </div>
        </div>
        <div class="cd-gadget-list">
          {cards.map(({ gadget, level, good }) => (
            <button
              type="button"
              key={gadget.id}
              class={`cd-gadget tier-${gadget.tier}${gadget.id === picked ? " on" : ""}${good ? " good" : ""}`}
              aria-pressed={gadget.id === picked}
              onClick={() => setPicked(gadget.id)}
            >
              <span class="cd-gadget-pic">
                <GadgetPic id={gadget.id} />
              </span>
              <b>{gadget.name}</b>
              <span class="cd-gadget-facts">
                {gadget.terrains.map((t) => (
                  <TerrainBadge key={t} terrain={t} size={22} />
                ))}
                +{Math.round(gadget.boost * 100)}%
              </span>
              {level > 1 && <span class="cd-level">{level}</span>}
              {good && (
                <span class="cd-good">
                  <Icon name="tick" size={12} /> Good match
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <footer class="cd-foot">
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
    </div>
  );
}
