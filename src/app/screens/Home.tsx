import { useState } from "preact/hooks";
import { markWelcomed } from "../../core/album";
import { power, TERRAINS } from "../../core/critters";
import {
  activeOwned,
  ceilingFor,
  findOwned,
  isChampion,
  toRaceCritter,
} from "../../core/profile";
import { markHintSeen } from "../../core/rewards";
import {
  Button,
  Card,
  CoinPill,
  CritterFace,
  FriendName,
  Icon,
  StatBar,
} from "../../ui/kit";
import { CritterArrows } from "../CritterArrows";
import { shopReady, upgradesReady } from "../collect";
import { useCritterStage } from "../critterStage";
import { homeHint, homeTiles, TRAIN_HINT } from "../hints";
import { hubOpen } from "../history";
import { NewFriend } from "../NewFriend";
import { RenameCritter } from "../RenameCritter";
import type { ScreenProps } from "./index";

/** Home, or first the friend who has come and was not welcomed yet. */
export function Home(p: ScreenProps<"home">) {
  const { store, profile } = p;
  const friend = findOwned(profile, profile.album.welcome[0] ?? "");
  if (!friend) return <HomeMenu {...p} />;
  return (
    <div class="cd-screen">
      <NewFriend
        key={friend.speciesId}
        store={store}
        friend={friend}
        onDone={() => store.update((q) => markWelcomed(q, friend.speciesId))}
      />
    </div>
  );
}

function HomeMenu({ store, profile }: ScreenProps<"home">) {
  const owned = activeOwned(profile);
  const critter = toRaceCritter(profile, owned);
  const { stage, shown, no3d } = useCritterStage(profile, critter);
  const hint = homeHint(profile);
  const tiles = homeTiles(profile);
  const [renaming, setRenaming] = useState(false);
  const { earned, fresh } = profile.album;
  return (
    <div class="cd-screen cd-home">
      <div class={`cd-stage${shown ? " shown" : ""}`} ref={stage} />
      <header class="cd-top">
        <button
          type="button"
          class="cd-me"
          aria-label={`Change player${isChampion(profile) ? ", has the golden acorn" : ""}`}
          onClick={() => store.go({ id: "players" })}
        >
          <CritterFace speciesId={profile.face} />
          <b>{profile.name}</b>
          {isChampion(profile) && (
            <span class="cd-champion">
              <Icon name="acorn" size={30} />
            </span>
          )}
        </button>
        <Button
          size="round"
          icon="settings"
          label="Settings"
          onClick={() => store.go({ id: "settings" })}
        />
        <CoinPill coins={profile.coins} />
      </header>
      {/* It comes with the first sticker, so a new player has one step less. */}
      {earned.length > 0 && (
        <Button
          size="tile"
          icon="album"
          class="cd-album-btn"
          badge={fresh.length}
          onClick={() => store.go({ id: "album" })}
        >
          Album
        </Button>
      )}
      <CritterArrows store={store} />
      {no3d && (
        <Card class="cd-no3d">
          This device cannot draw 3D right now, so there are no pictures or
          races.
        </Card>
      )}
      {renaming && (
        <RenameCritter
          key={owned.speciesId}
          store={store}
          critter={owned}
          onClose={() => setRenaming(false)}
        />
      )}
      <div class="cd-home-panel">
        <Card class="cd-critter-card">
          <div class="cd-critter-head">
            <FriendName friend={owned} />
            <Button
              size="round"
              icon="edit"
              class="cd-rename"
              label={`Rename ${owned.name}`}
              onClick={() => setRenaming(true)}
            />
            <span class="cd-power">
              Power <b>{power(critter)}</b>
            </span>
          </div>
          <div class="cd-stats">
            {TERRAINS.map((t) => (
              <StatBar
                key={t}
                terrain={t}
                value={owned.stats[t]}
                ceiling={ceilingFor(profile)}
              />
            ))}
          </div>
        </Card>
        <Button
          tone="green"
          size="big"
          icon="flag"
          class="cd-race-btn"
          hint={hint.go === "race"}
          onClick={() => store.go({ id: hubOpen(profile) ? "races" : "cups" })}
        >
          Race
        </Button>
        <div class={`cd-tiles${tiles.length === 1 ? " one" : ""}`}>
          <Button
            tone="coral"
            size="tile"
            icon="train"
            hint={hint.go === "train"}
            onClick={() => {
              store.update((p) => markHintSeen(p, TRAIN_HINT));
              store.go({
                id: "train",
                ...(hint.terrain && { terrain: hint.terrain }),
              });
            }}
          >
            Train
          </Button>
          {tiles.includes("gadgets") && (
            <Button
              tone="purple"
              size="tile"
              icon="gadgets"
              hint={hint.go === "gadgets"}
              badge={upgradesReady(profile).length > 0 ? "!" : ""}
              onClick={() => store.go({ id: "gadgets" })}
            >
              Gadgets
            </Button>
          )}
          {tiles.includes("shop") && (
            <Button
              tone="blue"
              size="tile"
              icon="shop"
              badge={shopReady(profile) ? "!" : ""}
              onClick={() => store.go({ id: "shop" })}
            >
              Shop
            </Button>
          )}
          {tiles.includes("box") && (
            <Button
              tone="yellow"
              size="tile"
              icon="box"
              hint={hint.go === "box"}
              badge={profile.boxes}
              onClick={() => store.go({ id: "box" })}
            >
              Boxes
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
