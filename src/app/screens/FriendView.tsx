/** One friend, large: its power and skills, what it wears, and "Choose". */
import { useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { critterSound } from "../../audio/ids";
import { colourHex, findWearable } from "../../core/cosmetics";
import { power, TERRAINS } from "../../core/critters";
import { toggleLook } from "../../core/friendship";
import {
  activeOwned,
  ceilingFor,
  type OwnedCritter,
  type Profile,
  toRaceCritter,
} from "../../core/profile";
import { selectCritter } from "../../core/rewards";
import { takeOff, wear, wornIn } from "../../core/shop";
import type { Slot } from "../../core/types";
import {
  Button,
  Card,
  CritterFace,
  FriendName,
  HeartRow,
  Icon,
  StatBar,
  TopBar,
  WearPic,
} from "../../ui/kit";
import type { Framing } from "../../view/homeScene";
import { PLACES, wardrobe } from "../collect";
import { useFriendStage } from "../friendStage";
import { kindOf } from "../NewFriend";
import { RenameCritter } from "../RenameCritter";
import type { GameStore } from "../store";
import { useBack } from "../useBack";

function framing(w: number, h: number): Framing {
  if (w > h) return { x: 0.27, y: 0.56, share: 0.5 };
  const low = h <= 700;
  return {
    x: 0.5,
    y: low ? 0.29 : 0.32,
    share: Math.min(low ? 0.27 : 0.32, (0.66 * w) / h),
  };
}

export function FriendView(p: {
  store: GameStore;
  profile: Profile;
  friend: OwnedCritter;
  onOther: (by: 1 | -1) => void;
  onBack: () => void;
}) {
  const { store, profile, friend } = p;
  const { speciesId } = friend;
  const critter = toRaceCritter(profile, friend);
  const chosen = activeOwned(profile).speciesId === speciesId;
  const [renaming, setRenaming] = useState(false);
  /** The place that is being dressed; its things take the room of the skills. */
  const [place, setPlace] = useState<Slot | null>(null);
  const back = place ? () => setPlace(null) : p.onBack;
  useBack(store, back);
  const say = (id = speciesId) => {
    const motif = critterSound(id);
    if (motif) play(motif);
  };
  const { stage, scene, shown, no3d } = useFriendStage(critter, {
    framing,
    behind: place === "back",
    onTap: () => {
      scene.current?.act();
      say();
    },
  });
  const other = (by: 1 | -1) => {
    p.onOther(by);
  };
  return (
    <div class="cd-screen cd-friend">
      <div class={`cd-stage${shown ? " shown" : ""}`} ref={stage} />
      <TopBar title={`The ${kindOf(speciesId)}`} onBack={back} />
      {no3d && (
        <span class="cd-friend-flat">
          <CritterFace
            speciesId={speciesId}
            colour={colourHex(speciesId, friend.colour)}
            hat={friend.hat}
            wear={friend.wear}
          />
        </span>
      )}
      {profile.critters.length > 1 && (
        <div class="cd-arrows">
          <Button
            size="round"
            icon="left"
            label="Friend before"
            sound="none"
            onClick={() => other(-1)}
          />
          <Button
            size="round"
            icon="right"
            label="Next friend"
            sound="none"
            onClick={() => other(1)}
          />
        </div>
      )}
      <Card class="cd-friend-card">
        <div class="cd-critter-head">
          <FriendName friend={friend} />
          <Button
            size="round"
            icon="edit"
            class="cd-rename"
            label={`Rename ${friend.name}`}
            onClick={() => setRenaming(true)}
          />
          <span class="cd-power">
            Power <b>{power(critter)}</b>
          </span>
        </div>
        {!place && (
          <>
            <HeartRow
              friend={friend}
              onLook={(look) =>
                store.update((q) => toggleLook(q, speciesId, look))
              }
            />
            <div class="cd-stats">
              {TERRAINS.map((t) => (
                <StatBar
                  key={t}
                  terrain={t}
                  value={friend.stats[t]}
                  ceiling={ceilingFor(profile)}
                />
              ))}
            </div>
          </>
        )}
        <div class="cd-friend-places">
          {PLACES.map(({ slot, name, icon }) => {
            const id = wornIn(friend, slot);
            return (
              <button
                type="button"
                key={slot}
                class={`cd-hat${slot === place ? " on" : ""}`}
                aria-label={`${name}: ${(id && findWearable(id)?.name) || "nothing"}`}
                aria-expanded={slot === place}
                data-sound="select"
                onClick={() => setPlace(slot === place ? null : slot)}
              >
                {id ? <WearPic id={id} /> : <Icon name={icon} size={28} />}
              </button>
            );
          })}
        </div>
        {place && (
          <Dressing
            {...{ store, profile, friend }}
            slot={place}
            onDone={() => setPlace(null)}
          />
        )}
        {!place && (
          <Button
            tone={chosen ? "white" : "green"}
            size="big"
            icon="tick"
            class="cd-choose"
            disabled={chosen}
            onClick={() => {
              store.update((q) => selectCritter(q, speciesId));
              scene.current?.celebrate();
              play("cheer");
              say();
            }}
          >
            {chosen ? "Your racer" : "Choose"}
          </Button>
        )}
      </Card>
      {renaming && (
        <RenameCritter
          store={store}
          critter={friend}
          onClose={() => setRenaming(false)}
        />
      )}
    </div>
  );
}

/** What there is for one place: a tap puts it on, no prices here. */
function Dressing(p: {
  store: GameStore;
  profile: Profile;
  friend: OwnedCritter;
  slot: Slot;
  onDone: () => void;
}) {
  const { store, friend, slot } = p;
  const { speciesId } = friend;
  const worn = wornIn(friend, slot);
  const things = wardrobe(p.profile, slot);
  return (
    <>
      <div class="cd-wardrobe cd-scroll" key={slot}>
        {things.length > 0 && (
          <WearButton
            name="Nothing"
            on={worn === null}
            onPick={() => store.update((q) => takeOff(q, speciesId, slot))}
          >
            <Icon name="close" size={26} />
          </WearButton>
        )}
        {things.map(({ id, name }) => (
          <WearButton
            key={id}
            name={name}
            on={worn === id}
            onPick={() => store.update((q) => wear(q, speciesId, id))}
          >
            <WearPic id={id} />
          </WearButton>
        ))}
        <Button
          icon="shop"
          tone="blue"
          class="cd-more-hats"
          label="More in the shop"
          onClick={() => {
            store.update((q) => selectCritter(q, speciesId));
            store.go({ id: "shop", tab: "wear", place: slot });
          }}
        >
          {things.length > 0 ? "" : "Get one"}
          <Icon name="plus" size={16} />
        </Button>
      </div>
      <Button tone="green" size="big" icon="tick" onClick={p.onDone}>
        Done
      </Button>
    </>
  );
}

function WearButton(p: {
  name: string;
  on: boolean;
  onPick: () => void;
  children: preact.ComponentChildren;
}) {
  return (
    <button
      type="button"
      class={`cd-hat${p.on ? " on" : ""}`}
      aria-label={p.name}
      aria-pressed={p.on}
      data-sound="equip"
      onClick={p.onPick}
    >
      {p.children}
    </button>
  );
}
