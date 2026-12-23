import { useEffect, useRef, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import { critterSound } from "../../audio/ids";
import { STARTER_SPECIES } from "../../core/critters";
import { CUPS } from "../../core/cups";
import { festiveHat } from "../../core/festivalHats";
import { randomName } from "../../core/names";
import { activeOwned, type Profile, toRaceCritter } from "../../core/profile";
import { createRng } from "../../core/rng";
import { MAX_NAME, MAX_PROFILES } from "../../core/save";
import { festivalOf } from "../../core/season";
import type { Critter } from "../../core/types";
import { Button, Card, CritterFace, Icon, Modal } from "../../ui/kit";
import { MAX_SCENES, useContextLoss } from "../../ui/useContextLoss";
import { randomSeed } from "../../view/raceOptions";
import {
  createTitleScene,
  MAX_RUNNERS,
  type TitleScene,
} from "../../view/titleScene";
import { Hills } from "../Hills";
import { Logo } from "../Logo";
import { screenReady } from "../loading";
import { themeVars } from "../themeColours";
import { today } from "../today";
import { useBack } from "../useBack";
import type { ScreenProps } from "./index";

/** Less than this, and the critters run on behind the logo (pixels). */
const LOW = 130;

/** Who runs past: the players' own critters, then the first cup's rivals. */
function runnersOf(profiles: readonly Profile[]): Critter[] {
  const own = profiles.map((p) => toRaceCritter(p, activeOwned(p)));
  const rest = (CUPS[0]?.races[0]?.rivals ?? []).map((r) => r.critter);
  const festival = festivalOf(today())?.id ?? null;
  return [...own, ...rest]
    .slice(0, MAX_RUNNERS)
    .map((c, i) => festiveHat(c, festival, i));
}

/** The 3D meadow behind it all; `free` is the part that nothing covers. */
function Backdrop({ profiles }: { profiles: readonly Profile[] }) {
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<TitleScene | null>(null);
  const [shown, setShown] = useState(false);
  /** Counts the scenes built: another after each lost context. */
  const [round, setRound] = useState(0);
  useEffect(() => {
    const at = stage.current;
    const free = at?.parentElement?.querySelector(".cd-players-free");
    if (!at || !free) return;
    try {
      scene.current = createTitleScene(at, runnersOf(profiles), {
        area: () => {
          const { left, top, width, height } = free.getBoundingClientRect();
          const h = Math.max(LOW, height);
          return { x: left, y: top + height - h, w: width, h };
        },
        onDrawn: () => {
          setShown(true);
          screenReady();
        },
      });
    } catch {
      // No WebGL: the hills stay.
      screenReady();
    }
    const sizes = new ResizeObserver(() => scene.current?.refit());
    sizes.observe(free);
    return () => {
      sizes.disconnect();
      scene.current?.dispose();
      scene.current = null;
    };
  }, [round]);
  useContextLoss(stage, () => {
    scene.current?.dispose();
    scene.current = null;
    setShown(false);
    if (round + 1 < MAX_SCENES)
      requestAnimationFrame(() => setRound(round + 1));
  });
  return <div class={`cd-stage${shown ? " shown" : ""}`} ref={stage} />;
}

export function Players({ store }: ScreenProps<"players">) {
  const { profiles } = store;
  const [adding, setAdding] = useState(profiles.length === 0);
  /** Taps on a player change them instead of starting the game. */
  const [changing, setChanging] = useState(false);
  const [changed, setChanged] = useState<string | null>(null);
  const player = profiles.find((p) => p.id === changed);
  // The last player can be deleted; then only adding one is left.
  const form = adding || profiles.length === 0;
  useBack(store, form && profiles.length > 0 ? () => setAdding(false) : null);
  return (
    <div class="cd-screen cd-players" style={themeVars("meadow")}>
      <Button
        size="round"
        icon="settings"
        label="Settings"
        class="cd-corner"
        onClick={() => store.go({ id: "settings" })}
      />
      <Hills />
      <Backdrop profiles={profiles} />
      <div class="cd-players-title">
        <Logo />
        <div class="cd-players-free" />
      </div>
      <div class="cd-players-side">
        {form ? (
          <NewPlayer
            taken={profiles.map((p) => p.name)}
            onAdd={(name, face) => store.addPlayer(name, face)}
            onCancel={profiles.length > 0 ? () => setAdding(false) : null}
          />
        ) : (
          <>
            <h2>{changing ? "Change which player?" : "Who is playing?"}</h2>
            <div class={`cd-player-grid${profiles.length > 3 ? " many" : ""}`}>
              {profiles.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  class={`cd-card cd-player${changing ? " changing" : ""}`}
                  onClick={() =>
                    changing ? setChanged(p.id) : store.selectPlayer(p.id)
                  }
                >
                  {changing && (
                    <span class="cd-player-edit">
                      <Icon name="edit" size={18} />
                    </span>
                  )}
                  <CritterFace speciesId={p.face} />
                  <b>{p.name}</b>
                  <small>{CUPS[p.cup]?.name}</small>
                </button>
              ))}
              {!changing && profiles.length < MAX_PROFILES && (
                <Button
                  class="cd-player-add"
                  size="tile"
                  tone="green"
                  icon="plus"
                  onClick={() => setAdding(true)}
                >
                  New player
                </Button>
              )}
            </div>
            <Button
              icon={changing ? "tick" : "edit"}
              tone={changing ? "green" : "white"}
              onClick={() => setChanging(!changing)}
            >
              {changing ? "Done" : "Change players"}
            </Button>
          </>
        )}
      </div>
      {player && (
        <ChangePlayer
          key={player.id}
          store={store}
          player={player}
          onClose={() => setChanged(null)}
        />
      )}
    </div>
  );
}

function ChangePlayer({
  store,
  player,
  onClose,
}: {
  store: ScreenProps<"players">["store"];
  player: Profile;
  onClose: () => void;
}) {
  const [name, setName] = useState(player.name);
  useBack(store, onClose);
  const save = () => {
    if (name.trim() === "") return;
    store.renamePlayer(player.id, name);
    onClose();
  };
  return (
    <Modal label={`Change ${player.name}`}>
      <div class="cd-change">
        <span class="cd-change-face">
          <CritterFace speciesId={player.face} />
        </span>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
        >
          <input
            type="text"
            value={name}
            maxLength={MAX_NAME}
            aria-label="Name"
            autocomplete="off"
            enterkeyhint="done"
            onInput={(e) => setName(e.currentTarget.value)}
          />
        </form>
        <div class="cd-row">
          <Button size="round" icon="back" label="Back" onClick={onClose} />
          <Button
            tone="green"
            class="grow"
            icon="tick"
            disabled={name.trim() === ""}
            onClick={save}
          >
            Save name
          </Button>
        </div>
        <HoldButton
          onHeld={() => {
            onClose();
            store.removePlayer(player.id);
          }}
        >
          Hold to delete
        </HoldButton>
        <small>
          Deleting takes all critters, coins and cups of this player.
        </small>
      </div>
    </Modal>
  );
}

const HOLD_MS = 2000;

/** Acts only after a long press, so that no small finger does it by chance. */
function HoldButton(p: { onHeld: () => void; children: string }) {
  const [held, setHeld] = useState(false);
  const act = useRef(p.onHeld);
  act.current = p.onHeld;
  useEffect(() => {
    if (!held) return;
    const id = setTimeout(() => act.current(), HOLD_MS);
    return () => clearTimeout(id);
  }, [held]);
  const release = () => setHeld(false);
  return (
    <button
      type="button"
      class={`cd-btn coral cd-hold${held ? " held" : ""}`}
      style={{ "--hold": `${HOLD_MS}ms` }}
      onPointerDown={() => setHeld(true)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") setHeld(true);
      }}
      onKeyUp={release}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      <Icon name="bin" />
      <span class="cd-btn-text">{p.children}</span>
    </button>
  );
}

function NewPlayer(p: {
  taken: readonly string[];
  onAdd: (name: string, face: string) => void;
  onCancel: (() => void) | null;
}) {
  const [rng] = useState(() => createRng(randomSeed()));
  // There from the start, so that typing is a choice.
  const [name, setName] = useState(() => randomName(rng, p.taken));
  /** Counts the throws of the dice, each with a little roll. */
  const [rolls, setRolls] = useState(0);
  const [face, setFace] = useState(STARTER_SPECIES[0] ?? "");
  const ready = name.trim() !== "";
  return (
    <Card class="cd-new-player">
      <h2>Pick your critter</h2>
      <div class="cd-faces">
        {STARTER_SPECIES.map((s) => (
          <button
            type="button"
            key={s}
            class={`cd-face-pick${s === face ? " on" : ""}`}
            aria-label={s.replaceAll("-", " ")}
            aria-pressed={s === face}
            data-sound={critterSound(s) ?? "select"}
            onClick={() => setFace(s)}
          >
            <CritterFace speciesId={s} />
          </button>
        ))}
      </div>
      <form
        class="cd-name"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) p.onAdd(name, face);
        }}
      >
        <input
          type="text"
          value={name}
          maxLength={MAX_NAME}
          placeholder="Name your critter"
          aria-label="Name your critter"
          autocomplete="off"
          enterkeyhint="go"
          onInput={(e) => setName(e.currentTarget.value)}
        />
        <Button
          size="round"
          tone="blue"
          label="Another name"
          sound="none"
          onClick={() => {
            setName(randomName(rng, [...p.taken, name]));
            setRolls(rolls + 1);
            play("select", { semitones: (rolls % 5) * 2 });
          }}
        >
          <span class="cd-dice" key={rolls}>
            <Icon name="dice" size={28} />
          </span>
        </Button>
      </form>
      <div class="cd-row">
        {p.onCancel && (
          <Button size="round" icon="back" label="Back" onClick={p.onCancel} />
        )}
        <Button
          tone="green"
          size="big"
          class="grow"
          disabled={!ready}
          hint={ready}
          onClick={() => p.onAdd(name, face)}
        >
          Play
        </Button>
      </div>
    </Card>
  );
}
