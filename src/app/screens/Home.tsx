import { useEffect, useRef, useState } from "preact/hooks";
import { power, TERRAINS } from "../../core/critters";
import { activeOwned, ceilingFor, toRaceCritter } from "../../core/profile";
import { markHintSeen, selectCritter } from "../../core/rewards";
import { Button, Card, CoinPill, CritterFace, StatBar } from "../../ui/kit";
import { createHomeScene, type HomeScene } from "../../view/homeScene";
import { homeHint, TRAIN_HINT } from "../hints";
import type { ScreenProps } from "./index";

export function Home({ store, profile }: ScreenProps<"home">) {
  const owned = activeOwned(profile);
  const critter = toRaceCritter(profile, owned);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HomeScene | null>(null);
  const [shown, setShown] = useState(false);
  const look = `${critter.speciesId}|${critter.colour}|${critter.hat ?? ""}`;
  const drawn = useRef(look);

  useEffect(() => {
    if (!stage.current) return;
    try {
      scene.current = createHomeScene(stage.current, critter);
    } catch {
      // No WebGL: the menu still works, over a plain sky.
    }
    setShown(true);
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);
  useEffect(() => {
    if (drawn.current === look) return;
    drawn.current = look;
    scene.current?.setCritter(critter);
  }, [look]);

  const step = (by: number) => {
    const n = profile.critters.length;
    const i = profile.critters.indexOf(owned);
    const next = profile.critters[(i + by + n) % n];
    if (next) store.update((p) => selectCritter(p, next.speciesId));
  };
  const hint = homeHint(profile);
  return (
    <div class="cd-screen cd-home">
      <div class={`cd-stage${shown ? " shown" : ""}`} ref={stage} />
      <header class="cd-top">
        <button
          type="button"
          class="cd-me"
          aria-label="Change player"
          onClick={() => store.go({ id: "players" })}
        >
          <CritterFace speciesId={profile.face} />
          <b>{profile.name}</b>
        </button>
        <CoinPill coins={profile.coins} />
      </header>
      {profile.critters.length > 1 && (
        <div class="cd-arrows">
          <Button
            size="round"
            icon="left"
            label="Critter before"
            onClick={() => step(-1)}
          />
          <Button
            size="round"
            icon="right"
            label="Next critter"
            onClick={() => step(1)}
          />
        </div>
      )}
      <div class="cd-home-panel">
        <Card class="cd-critter-card">
          <div class="cd-critter-head">
            <h1>{owned.name}</h1>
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
          hint={hint === "race"}
          onClick={() => store.go({ id: "cups" })}
        >
          Race
        </Button>
        <div class="cd-tiles">
          <Button
            tone="coral"
            size="tile"
            icon="train"
            hint={hint === "train"}
            onClick={() => {
              store.update((p) => markHintSeen(p, TRAIN_HINT));
              store.go({ id: "train" });
            }}
          >
            Train
          </Button>
          <Button
            tone="purple"
            size="tile"
            icon="gadgets"
            onClick={() => store.go({ id: "gadgets" })}
          >
            Gadgets
          </Button>
          <Button
            tone="blue"
            size="tile"
            icon="shop"
            onClick={() => store.go({ id: "shop" })}
          >
            Shop
          </Button>
          <Button
            tone="yellow"
            size="tile"
            icon="box"
            badge={profile.boxes}
            onClick={() => store.go({ id: "box" })}
          >
            Boxes
          </Button>
        </div>
      </div>
    </div>
  );
}
