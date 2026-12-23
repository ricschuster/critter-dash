import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { openBox, type Prize } from "../../core/boxes";
import {
  BOX_KINDS,
  BOX_NAMES,
  type BoxKind,
  boxCount,
  boxesOf,
  nextBox,
} from "../../core/boxKinds";
import { findColour, findWearable } from "../../core/cosmetics";
import { findGadget } from "../../core/gadgets";
import { findHabitatItem, placeHabitatItem } from "../../core/habitat";
import { activeOwned, toRaceCritter } from "../../core/profile";
import { boxFestival } from "../../core/season";
import { dressed, isWorn, wear } from "../../core/shop";
import {
  BoxPic,
  Button,
  Coin,
  Confetti,
  CritterFace,
  GadgetPic,
  Icon,
  ItemPic,
  SKILL_NAMES,
  TerrainBadge,
  TopBar,
  useCountUp,
} from "../../ui/kit";
import { MAX_SCENES, useContextLoss } from "../../ui/useContextLoss";
import { type BoxScene, createBoxScene } from "../../view/boxScene";
import { isCalm } from "../../view/calm";
import { PLACES } from "../collect";
import { fly, flyersFor } from "../flight";
import { Sparks } from "../GadgetSheet";
import { today } from "../today";
import type { ScreenProps } from "./index";

/** The box is opened and saved at the tap; the rest is only the show. */
interface Opened {
  kind: BoxKind;
  prize: Prize;
  coinsBefore: number;
  shown: boolean;
}

/** How to win each kind, in as few words as it takes. */
const WAYS: Readonly<Record<BoxKind, string>> = {
  surprise: "Top 3 in a new race",
  cute: "Race 3 of a cup",
  legendary: "Win a cup",
  festival: "Festival presents",
};

export function Box({ store, profile }: ScreenProps<"box">) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<BoxScene | null>(null);
  const [opened, setOpened] = useState<Opened | null>(null);
  /** Counts the scenes built: another after each lost context. */
  const [round, setRound] = useState(0);
  /** Shows the prize of the box that is shaking now. */
  const showPrize = useRef<(() => void) | null>(null);
  const left = boxCount(profile);
  const kinds = BOX_KINDS.filter((k) => boxesOf(profile, k) > 0);
  const [picked, setPicked] = useState<BoxKind | null>(null);
  /** The box on the grass: the picked kind while there is one, else the next. */
  const kind = picked && kinds.includes(picked) ? picked : nextBox(profile);
  const onShow = opened?.kind ?? kind ?? "surprise";
  const festival = boxFestival(today());
  const some = left > 0 || opened !== null;

  useEffect(() => {
    if (!stage.current || !some) return;
    try {
      scene.current = createBoxScene(stage.current, onShow, festival);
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
    if (opened || !kind) return;
    const seed = Math.floor(Math.random() * 2 ** 31);
    const { profile: after, prize } = openBox(profile, seed, kind, today());
    if (!prize) return;
    store.update(() => after);
    const mine: Opened = {
      kind,
      prize,
      coinsBefore: profile.coins,
      shown: false,
    };
    setOpened(mine);
    play("box-shake");
    const big = kind === "legendary";
    if (big && scene.current && !isCalm()) {
      // The build-up is long: three notes climb with it.
      for (const [i, note] of (
        ["star-1", "star-2", "star-3"] as const
      ).entries())
        play(note, { delay: 0.5 + i * 0.6 });
    }
    const rare =
      big ||
      (prize.kind === "gadget" &&
        (prize.tier === "sparkle" || prize.tier === "sunburst"));
    const show = () => {
      showPrize.current = null;
      setOpened({ ...mine, shown: true });
      play("box-open");
      play(rare ? "reveal-rare" : "reveal", { delay: 0.3 });
      if (big) play("cheer", { delay: 0.7 });
      if (prize.kind === "coins") play("coins", { delay: 0.8 });
    };
    showPrize.current = show;
    if (scene.current) scene.current.open(show);
    else show();
  };
  const next = () => {
    setOpened(null);
    if (scene.current && kind) scene.current.show(kind, festival);
    else rebuild();
  };
  const pick = (next: BoxKind) => {
    if (opened || next === kind) return;
    setPicked(next);
    scene.current?.show(next, festival);
  };

  const coins = useCountUp(
    opened?.coinsBefore ?? profile.coins,
    opened && !opened.shown ? opened.coinsBefore : profile.coins,
  );
  const more = left > 0;
  return (
    <div
      class={`cd-screen cd-box ${onShow}${onShow === "festival" ? ` ${festival}` : ""}`}
    >
      {some && <div class="cd-stage shown" ref={stage} />}
      <TopBar title="Boxes" coins={coins} onBack={() => store.back()} />
      {!some && (
        <div class="cd-middle">
          <div class="cd-card cd-no-boxes">
            <h2>No boxes left</h2>
            <ul class="cd-box-ways">
              {BOX_KINDS.map((k) => (
                <li key={k}>
                  <BoxPic kind={k} festival={festival} />
                  <span>{WAYS[k]}</span>
                </li>
              ))}
            </ul>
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
          {kind && kind !== "surprise" && <span>{BOX_NAMES[kind]}</span>}
          {kind === "surprise" && left > 1 && kinds.length === 1 && (
            <span>
              <Icon name="box" size={24} /> {left}
            </span>
          )}
        </button>
      )}
      {!opened && kinds.length > 1 && (
        <div class="cd-box-kinds">
          {kinds.map((k) => (
            <button
              type="button"
              key={k}
              class={k === kind ? "on" : ""}
              aria-pressed={k === kind}
              aria-label={`${BOX_NAMES[k]}, ${boxesOf(profile, k)}`}
              data-sound="select"
              onClick={() => pick(k)}
            >
              <BoxPic kind={k} festival={festival} />
              <span class="cd-badge">{boxesOf(profile, k)}</span>
            </button>
          ))}
        </div>
      )}
      {opened?.shown && (
        <>
          {onShow === "legendary" && (
            <>
              <div class="cd-legend-rays" aria-hidden="true" />
              <Confetti />
            </>
          )}
          <PrizeCard
            prize={opened.prize}
            legendary={onShow === "legendary"}
            store={store}
            profile={profile}
          />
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
              badge={left}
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
  legendary,
  store,
  profile,
}: { prize: Prize; legendary: boolean } & Pick<
  ScreenProps<"box">,
  "store" | "profile"
>) {
  const mine = activeOwned(profile);
  const card = legendary ? "cd-prize-card legend" : "cd-prize-card";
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
      <div class={`${card} coins`} role="status">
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
      <div class={`${card} tier-${prize.tier}`} role="status">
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

  if (prize.kind === "item") {
    const item = findHabitatItem(prize.id);
    const placed = !!item && profile.habitat[item.spot] === prize.id;
    return (
      <div class={card} role="status">
        <span class="cd-prize-pic">
          <ItemPic id={prize.id} />
          <Sparks />
          {!prize.duplicate && <b class="cd-ribbon">New!</b>}
        </span>
        <h2>{item?.name}</h2>
        {double || (
          <Button
            tone={placed ? "white" : "yellow"}
            icon={placed ? "tick" : "home"}
            disabled={placed}
            sound={placed ? "none" : undefined}
            onClick={() => {
              store.update((p) => placeHabitatItem(p, prize.id));
              play("equip");
            }}
          >
            {placed ? "At home" : "Place at home"}
          </Button>
        )}
      </div>
    );
  }

  const thing = findWearable(prize.id);
  const place = PLACES.find((p) => p.slot === thing?.slot);
  const worn = isWorn(mine, prize.id);
  // Shown on the critter, as that says more than a hat or a colour alone.
  const look = toRaceCritter(profile, dressed(mine, prize.id));
  return (
    <div class={card} role="status">
      <span class="cd-prize-pic">
        <CritterFace
          speciesId={look.speciesId}
          colour={look.colour}
          hat={look.hat}
          wear={look.wear}
          behind={thing?.slot === "back"}
        />
        <Sparks />
        {!prize.duplicate && <b class="cd-ribbon">New!</b>}
      </span>
      <h2>{thing?.name ?? findColour(prize.id)?.name}</h2>
      {double || (
        <Button
          tone={worn ? "white" : "yellow"}
          icon={worn ? "tick" : (place?.icon ?? "colour")}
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
