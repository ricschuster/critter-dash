/** The setup of a family race: who takes part, and with which gadget. */
import { useMemo, useRef, useState } from "preact/hooks";
import { type FamilyRef, planRace, refOpen } from "../../core/modes";
import { activeOwned, type Profile, toRaceCritter } from "../../core/profile";
import {
  Button,
  CritterFace,
  GadgetPic,
  Icon,
  Modal,
  TopBar,
} from "../../ui/kit";
import { randomSeed } from "../../view/raceOptions";
import { changeFamily, giveGadget, togglePlayer } from "../family";
import { gadgetCards } from "../gadgetChoice";
import { Hills } from "../Hills";
import { MoreBelow } from "../MoreBelow";
import { GadgetList } from "../modeParts";
import { familyColour, familyFurs } from "../raceRun";
import type { GameStore } from "../store";
import { themeVars } from "../themeColours";
import { useBack } from "../useBack";
import { TrackCard } from "./Setup";

export function FamilySetup(p: {
  store: GameStore;
  race: FamilyRef;
  profile: Profile;
}) {
  const { store, race, profile } = p;
  const { profiles } = store;
  const plan = useMemo(
    () => planRace(profile, race, profiles),
    [profile, race, profiles],
  );
  const furs = familyFurs(race, profiles);
  const [choosing, setChoosing] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const change = (to: FamilyRef) => store.go({ id: "setup", ref: to });
  const ready = refOpen(profile, race);
  const chooser = profiles.find((x) => x.id === choosing);
  const gadgetOf = (id: string) =>
    race.players.find((x) => x.profileId === id)?.gadgetId ?? null;
  return (
    <div class="cd-screen cd-setup family" style={themeVars(plan.track.theme)}>
      <Hills />
      <TopBar title={plan.track.name} onBack={() => store.back()} />
      <div class="cd-setup-body">
        <div class="cd-setup-race">
          <TrackCard plan={plan} />
          <button
            type="button"
            class="cd-fair"
            role="switch"
            data-sound={race.fair ? "toggle-off" : "toggle-on"}
            aria-checked={race.fair}
            onClick={() =>
              change(
                changeFamily(race, { fair: !race.fair }, profiles, profile),
              )
            }
          >
            <span>
              <b>Fair race</b>
              <small>
                {race.fair ? "All equally strong" : "Skills count as they are"}
              </small>
            </span>
            <i class="cd-fair-knob" />
          </button>
        </div>
        <div class="cd-family-side">
          <div class="cd-family" ref={list}>
            {profiles.map((player) => {
              const owned = activeOwned(player);
              const c = toRaceCritter(player, owned);
              const isIn = race.players.some((x) => x.profileId === player.id);
              const opener = player.id === profile.id;
              const gadgetId = gadgetOf(player.id);
              const good =
                isIn &&
                gadgetCards(player, plan).some(
                  (g) => g.good && g.gadget.id === gadgetId,
                );
              return (
                <div
                  key={player.id}
                  class={`cd-family-row${isIn ? " in" : ""}`}
                  style={{ "--who": familyColour(profiles, player.id) }}
                >
                  <button
                    type="button"
                    class="cd-family-who"
                    data-sound="select"
                    aria-pressed={isIn}
                    aria-disabled={opener}
                    aria-label={player.name}
                    onClick={() =>
                      change(togglePlayer(race, player.id, profiles, profile))
                    }
                  >
                    <span class="cd-family-tick">
                      {isIn && <Icon name="tick" size={18} />}
                    </span>
                    <span class="cd-family-face">
                      <CritterFace
                        speciesId={c.speciesId}
                        colour={furs[player.id] ?? c.colour}
                        hat={c.hat}
                        wear={c.wear}
                      />
                    </span>
                    <span class="cd-family-names">
                      <b>{player.name}</b>
                      {owned.name !== player.name && (
                        <small>{owned.name}</small>
                      )}
                    </span>
                  </button>
                  {isIn && gadgetId && (
                    <button
                      type="button"
                      class="cd-family-gadget"
                      aria-label={`Gadget of ${player.name}`}
                      onClick={() => setChoosing(player.id)}
                    >
                      <GadgetPic id={gadgetId} />
                      {good && (
                        <span class="cd-family-good">
                          <Icon name="tick" size={12} />
                        </span>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <MoreBelow of={list} />
        </div>
      </div>
      <footer class="cd-foot">
        <Button
          tone="blue"
          icon="dice"
          class="cd-foot-side"
          onClick={() =>
            change(
              changeFamily(race, { seed: randomSeed() }, profiles, profile),
            )
          }
        >
          New track
        </Button>
        <Button
          tone="green"
          size="big"
          class="grow"
          icon="flag"
          disabled={!ready}
          onClick={() =>
            store.go({
              id: "race",
              ref: race,
              gadgetId: gadgetOf(profile.id) ?? "",
              seed: randomSeed(),
            })
          }
        >
          {ready ? "Go!" : "Pick 2"}
        </Button>
      </footer>
      {chooser && (
        <FamilyGadgets
          store={store}
          name={chooser.name}
          cards={gadgetCards(chooser, plan)}
          picked={gadgetOf(chooser.id) ?? ""}
          onPick={(id) => {
            change(giveGadget(race, chooser.id, id));
            setChoosing(null);
          }}
          onClose={() => setChoosing(null)}
        />
      )}
    </div>
  );
}

function FamilyGadgets(
  p: Parameters<typeof GadgetList>[0] & {
    store: GameStore;
    name: string;
    onClose: () => void;
  },
) {
  useBack(p.store, p.onClose);
  return (
    <Modal label={`Gadget of ${p.name}`}>
      <div class="cd-picker">
        <header>
          <h2>{p.name}</h2>
          <Button size="round" icon="close" label="Close" onClick={p.onClose} />
        </header>
        <GadgetList cards={p.cards} picked={p.picked} onPick={p.onPick} />
      </div>
    </Modal>
  );
}
