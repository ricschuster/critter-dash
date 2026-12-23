import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { openBox, type Prize } from "../../core/boxes";
import { findColour, findHat } from "../../core/cosmetics";
import { findGadget } from "../../core/gadgets";
import { activeOwned, toRaceCritter } from "../../core/profile";
import { wear } from "../../core/shop";
import {
  Button,
  Coin,
  CritterFace,
  GadgetPic,
  Icon,
  SKILL_NAMES,
  TerrainBadge,
  TopBar,
  useCountUp,
} from "../../ui/kit";
import { MAX_SCENES, useContextLoss } from "../../ui/useContextLoss";
import { type BoxScene, createBoxScene } from "../../view/boxScene";
import { fly, flyersFor } from "../flight";
import { Sparks } from "../GadgetSheet";
import type { ScreenProps } from "./index";

/** The box is opened and saved at the tap; the rest is only the show. */
interface Opened {
  prize: Prize;
  coinsBefore: number;
  shown: boolean;
}

export function Box({ store, profile }: ScreenProps<"box">) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<BoxScene | null>(null);
  const [opened, setOpened] = useState<Opened | null>(null);
  /** Counts the scenes built: another after each lost context. */
  const [round, setRound] = useState(0);
  /** Shows the prize of the box that is shaking now. */
  const showPrize = useRef<(() => void) | null>(null);
  const some = profile.boxes > 0 || opened !== null;

  useEffect(() => {
    if (!stage.current || !some) return;
    try {
      scene.current = createBoxScene(stage.current);
    } catch {
      // No WebGL: the prize shows without the 3D box.
    }
    return () => {
      scene.current?.dispose();
      scene.current = null;
    };
  }, [some, round]);
  const rebuild = () => {
    if (round + 1 < MAX_SCENES) setRound(round + 1);
  };
  useContextLoss(stage, () => {
    scene.current?.dispose();
    scene.current = null;
    // A prize goes on without the 3D box; the next box gets a new one.
    if (opened) showPrize.current?.();
    // A frame comes only when the page is in sight again: the time to rebuild.
    else requestAnimationFrame(rebuild);
  });

  const tap = () => {
    if (opened || profile.boxes < 1) return;
    const seed = Math.floor(Math.random() * 2 ** 31);
    const { profile: after, prize } = openBox(profile, seed);
    if (!prize) return;
    store.update(() => after);
    const mine: Opened = { prize, coinsBefore: profile.coins, shown: false };
    setOpened(mine);
    play("box-shake");
    const rare =
      prize.kind === "gadget" &&
      (prize.tier === "sparkle" || prize.tier === "sunburst");
    const show = () => {
      showPrize.current = null;
      setOpened({ ...mine, shown: true });
      play("box-open");
      play(rare ? "reveal-rare" : "reveal", { delay: 0.3 });
      if (prize.kind === "coins") play("coins", { delay: 0.8 });
    };
    showPrize.current = show;
    if (scene.current) scene.current.open(show);
    else show();
  };
  const next = () => {
    setOpened(null);
    if (scene.current) scene.current.next();
    else rebuild();
  };

  const coins = useCountUp(
    opened?.coinsBefore ?? profile.coins,
    opened && !opened.shown ? opened.coinsBefore : profile.coins,
  );
  const more = profile.boxes > 0;
  return (
    <div class="cd-screen cd-box">
      {some && <div class="cd-stage shown" ref={stage} />}
      <TopBar title="Boxes" coins={coins} onBack={() => store.back()} />
      {!some && (
        <div class="cd-middle">
          <div class="cd-card cd-no-boxes">
            <Icon name="box" size={90} />
            <h2>No boxes left</h2>
            <p>Win one by coming in the top 3 of a new race.</p>
            <Button
              tone="green"
              size="big"
              icon="flag"
              onClick={() => store.go({ id: "cups" })}
            >
              Race
            </Button>
          </div>
        </div>
      )}
      {some && !opened && (
        <button
          type="button"
          class="cd-box-tap"
          aria-label="Open the box"
          onClick={tap}
        >
          <b>Tap to open!</b>
          {profile.boxes > 1 && (
            <span>
              <Icon name="box" size={24} /> {profile.boxes}
            </span>
          )}
        </button>
      )}
      {opened?.shown && (
        <>
          <PrizeCard prize={opened.prize} store={store} profile={profile} />
          <footer class="cd-foot cd-box-foot">
            {more && (
              <Button
                size="round"
                icon="home"
                label="Home"
                onClick={() => store.go({ id: "home" })}
              />
            )}
            <Button
              tone="green"
              size="big"
              class="grow"
              icon={more ? "box" : "tick"}
              badge={more ? profile.boxes : 0}
              onClick={more ? next : () => store.go({ id: "home" })}
            >
              {more ? "Next box" : "Done"}
            </Button>
          </footer>
        </>
      )}
    </div>
  );
}

function PrizeCard({
  prize,
  store,
  profile,
}: { prize: Prize } & Pick<ScreenProps<"box">, "store" | "profile">) {
  const mine = activeOwned(profile);
  const count = useCountUp(0, prize.coins, 300);
  // Coins go to the counter once the card has popped up.
  useEffect(() => {
    let stop = () => {};
    const id = setTimeout(() => {
      stop = fly(
        document.querySelector(".cd-prize-card.coins, .cd-prize-double"),
        document.querySelector(".cd-box .cd-coins"),
        flyersFor(prize.coins),
        () => {},
      );
    }, 700);
    return () => {
      clearTimeout(id);
      stop();
    };
  }, [prize]);
  if (prize.kind === "coins")
    return (
      <div class="cd-prize-card coins" role="status">
        <span class="cd-prize-pic">
          <Coin size={150} />
          <Sparks />
        </span>
        <h2 class="cd-prize-coins">+{count}</h2>
      </div>
    );

  const double = prize.duplicate && (
    <p class="cd-prize-double">
      You have it, so <Coin size={26} />
      <b>+{prize.coins}</b>
    </p>
  );
  if (prize.kind === "gadget") {
    const gadget = findGadget(prize.id);
    return (
      <div class={`cd-prize-card tier-${prize.tier}`} role="status">
        <span class="cd-prize-pic">
          <GadgetPic id={prize.id} />
          <Sparks />
          {!prize.duplicate && <b class="cd-ribbon">New!</b>}
        </span>
        <h2>{gadget?.name}</h2>
        {double || (
          <div class="cd-sheet-where">
            {gadget?.terrains.map((t) => (
              <span key={t}>
                <TerrainBadge terrain={t} size={28} />
                {SKILL_NAMES[t]}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  const hat = findHat(prize.id);
  const worn = mine.hat === prize.id || mine.colour === prize.id;
  // Shown on the critter, as that says more than a hat or a colour alone.
  const look = toRaceCritter(profile, {
    ...mine,
    ...(hat ? { hat: prize.id } : { colour: prize.id }),
  });
  return (
    <div class="cd-prize-card" role="status">
      <span class="cd-prize-pic">
        <CritterFace
          speciesId={look.speciesId}
          colour={look.colour}
          hat={look.hat}
        />
        <Sparks />
        {!prize.duplicate && <b class="cd-ribbon">New!</b>}
      </span>
      <h2>{hat?.name ?? findColour(prize.id)?.name}</h2>
      {double || (
        <Button
          tone={worn ? "white" : "yellow"}
          icon={worn ? "tick" : hat ? "hat" : "colour"}
          disabled={worn}
          sound={worn ? "none" : undefined}
          onClick={() => {
            store.update((p) => wear(p, mine.speciesId, prize.id));
            play("equip");
          }}
        >
          {worn ? "Wearing" : "Wear"}
        </Button>
      )}
    </div>
  );
}
