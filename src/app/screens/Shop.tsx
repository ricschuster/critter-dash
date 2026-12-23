import { useEffect, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import {
  ALBUM_COLOURS,
  COLOURS,
  colourHex,
  cosmeticPrice,
  findHat,
  HATS,
  NATURAL,
  wearablesFor,
} from "../../core/cosmetics";
import { findGadget, GADGETS } from "../../core/gadgets";
import {
  buyHabitatItem,
  clearHabitatSpot,
  FESTIVAL_ITEMS,
  findHabitatItem,
  HABITAT_ITEMS,
  placeHabitatItem,
} from "../../core/habitat";
import { activeOwned, type Profile, toRaceCritter } from "../../core/profile";
import { buyCosmetic, price, shopGadgets, wear } from "../../core/shop";
import {
  Button,
  CritterFace,
  GadgetPic,
  HatPic,
  Icon,
  type IconName,
  ItemPic,
  Price,
  TerrainBadge,
  TopBar,
} from "../../ui/kit";
import type { Framing } from "../../view/homeScene";
import { CritterArrows } from "../CritterArrows";
import { markReachSeen, newInReach, type ShopTab, shopTab } from "../collect";
import { useCritterStage } from "../critterStage";
import { CoinsShort, GadgetSheet } from "../GadgetSheet";
import type { ScreenProps } from "./index";

const TABS: readonly { id: ShopTab; name: string; icon: IconName }[] = [
  { id: "gadgets", name: "Gadgets", icon: "gadgets" },
  { id: "hats", name: "Hats", icon: "hat" },
  { id: "colours", name: "Colours", icon: "colour" },
  { id: "home", name: "Home", icon: "home" },
];
/** After buying, the same button takes it off: a double tap must not. */
const CALM_MS = 700;

function shopFraming(w: number, h: number): Framing {
  if (w > h) return { x: 0.25, y: 0.57, share: 0.56 };
  return { x: 0.5, y: 0.275, share: Math.min(0.235, (0.6 * w) / h) };
}

export function Shop({ store, screen, profile }: ScreenProps<"shop">) {
  const mine = activeOwned(profile);
  const [tab, setTab] = useState<ShopTab>(() => screen.tab ?? shopTab(profile));
  /** The hat, colour or habitat item being tried on, bought or not. */
  const [tried, setTried] = useState<string | null>(null);
  const [offer, setOffer] = useState<string | null>(null);
  /** After the first level up, the way out glows until the shop is left. */
  const [wayOut, setWayOut] = useState(false);
  const [calm, setCalm] = useState(false);
  /** The home tab has something new in reach: why the shop had its badge. */
  const [fresh, setFresh] = useState(
    () => newInReach(profile).length > 0 && tab !== "home",
  );
  useEffect(() => store.update(markReachSeen), [store]);
  const item = tried ? findHabitatItem(tried) : undefined;
  const isHat = tried !== null && findHat(tried) !== undefined;
  const critter = toRaceCritter(profile, mine);
  const look = { ...critter };
  if (tried && isHat) look.hat = tried;
  else if (tried && !item) look.colour = colourHex(mine.speciesId, tried);
  const { stage, scene, shown } = useCritterStage(profile, look, {
    framing: shopFraming,
    tried: item ?? null,
  });

  /** What is not for sale is only here once it is theirs. */
  const mineFrom = <T extends { id: string }>(special: readonly T[]) =>
    special.filter((c) => owns(c.id));
  const owns = (id: string) =>
    id === NATURAL ||
    profile.cosmetics.includes(id) ||
    profile.habitatOwned.includes(id);
  const placed = (id: string) => {
    const spot = findHabitatItem(id)?.spot;
    return spot !== undefined && profile.habitat[spot] === id;
  };
  const worn = (id: string) =>
    mine.hat === id || mine.colour === id || placed(id);
  const cost = (id: string) =>
    findHabitatItem(id)?.price ?? cosmeticPrice(id) ?? 0;
  /** Wears an owned hat or colour, or places an owned habitat item. */
  const put = (id: string) =>
    store.update((p) =>
      findHabitatItem(id)
        ? placeHabitatItem(p, id)
        : wear(p, mine.speciesId, id),
    );
  const takeOff = () => {
    store.update((p) =>
      item
        ? clearHabitatSpot(p, item.spot)
        : wear(p, mine.speciesId, isHat ? null : NATURAL),
    );
    setTried(null);
  };
  const buy = (id: string) => {
    store.update((p) =>
      findHabitatItem(id) ? buyHabitatItem(p, id) : buyCosmetic(p, id),
    );
    put(id);
    setCalm(true);
    setTimeout(() => setCalm(false), CALM_MS);
    scene.current?.celebrate();
    play("buy");
    play("coins", { delay: 0.15 });
  };

  const card = (id: string, name: string, pic: preact.ComponentChildren) => (
    <button
      type="button"
      key={id}
      class={`cd-item${tried === id ? " on" : ""}`}
      data-sound="select"
      aria-pressed={tried === id}
      aria-label={`${name}${worn(id) ? (placed(id) ? ", placed" : ", worn") : owns(id) ? ", yours" : ""}`}
      onClick={() => setTried(id)}
    >
      <span class="cd-item-pic">{pic}</span>
      <b>{name}</b>
      {owns(id) ? (
        <span class="cd-yours">
          {placed(id) ? "At home" : worn(id) ? "Wearing" : "Yours"}
        </span>
      ) : (
        <Price coins={cost(id)} />
      )}
      {worn(id) && (
        <span class="cd-item-up">
          <Icon name="tick" size={16} />
        </span>
      )}
    </button>
  );

  const offers = shopGadgets(profile);
  const short = tried && !owns(tried) ? cost(tried) - profile.coins : 0;
  return (
    <div class="cd-screen cd-shop">
      <div class={`cd-stage${shown ? " shown" : ""}`} ref={stage} />
      <TopBar
        title="Shop"
        coins={profile.coins}
        onBack={() => store.back()}
        backHint={wayOut && !offer}
      />
      {/* The camera visits the meadow on the home tab, not the critter. */}
      {tab !== "home" && <CritterArrows store={store} />}
      <div class="cd-shop-panel cd-card">
        <div class="cd-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              type="button"
              role="tab"
              data-sound="select"
              key={t.id}
              class={t.id === tab ? "on" : ""}
              aria-selected={t.id === tab}
              onClick={() => {
                setTab(t.id);
                if (t.id === "home") setFresh(false);
                setTried(null);
              }}
            >
              <Icon name={t.icon} size={22} />
              {t.name}
              {t.id === "home" && fresh && (
                <span class="cd-badge" aria-hidden="true">
                  !
                </span>
              )}
            </button>
          ))}
        </div>
        <div class={`cd-shop-items cd-scroll ${tab}`} key={tab}>
          {tab === "gadgets" && offers.length === 0 && (
            <AllGadgets
              profile={profile}
              onOpen={() => store.go({ id: "gadgets" })}
            />
          )}
          {tab === "gadgets" &&
            offers.map((id) => {
              const g = findGadget(id);
              return (
                g && (
                  <button
                    type="button"
                    key={id}
                    class={`cd-item tier-${g.tier}`}
                    aria-label={g.name}
                    onClick={() => setOffer(id)}
                  >
                    <span class="cd-item-pic">
                      <GadgetPic id={id} />
                    </span>
                    <b>{g.name}</b>
                    <span class="cd-item-row">
                      {g.terrains.map((t) => (
                        <TerrainBadge key={t} terrain={t} size={22} />
                      ))}
                    </span>
                    <Price coins={price(id) ?? 0} />
                  </button>
                )
              );
            })}
          {tab === "hats" &&
            [
              ...HATS,
              ...mineFrom(wearablesFor("hat").filter((h) => h.from !== "shop")),
            ].map((h) => card(h.id, h.name, <HatPic id={h.id} />))}
          {tab === "colours" &&
            [...COLOURS, ...mineFrom(ALBUM_COLOURS)].map((c) =>
              card(
                c.id,
                c.name,
                <CritterFace
                  speciesId={mine.speciesId}
                  colour={colourHex(mine.speciesId, c.id)}
                />,
              ),
            )}
          {tab === "home" &&
            [...HABITAT_ITEMS, ...mineFrom(FESTIVAL_ITEMS)].map((i) =>
              card(i.id, i.name, <ItemPic id={i.id} />),
            )}
        </div>
        {tab === "gadgets" ? (
          offers.length > 0 && (
            <p class="cd-shop-note">New gadgets come in after each race</p>
          )
        ) : (
          <div class="cd-shop-act">
            {tried === null ? (
              <p class="cd-shop-note">
                {tab === "home"
                  ? "Tap one to see it here"
                  : "Tap one to try it on"}
              </p>
            ) : !owns(tried) ? (
              <>
                <Button
                  tone="green"
                  icon="shop"
                  disabled={short > 0}
                  onClick={() => buy(tried)}
                >
                  Buy <Price coins={cost(tried)} />
                </Button>
                <CoinsShort short={short} />
              </>
            ) : worn(tried) ? (
              <Button
                sound={calm ? "none" : undefined}
                disabled={calm || tried === NATURAL}
                onClick={takeOff}
              >
                {item ? "Put away" : "Take off"}
              </Button>
            ) : (
              <Button
                tone="green"
                icon="tick"
                onClick={() => {
                  put(tried);
                  scene.current?.celebrate();
                  play("equip");
                }}
              >
                {item ? "Place" : "Wear"}
              </Button>
            )}
          </div>
        )}
      </div>
      {offer && (
        <GadgetSheet
          store={store}
          profile={profile}
          id={offer}
          guide={wayOut}
          onClose={(guided) => {
            setOffer(null);
            setWayOut(guided);
          }}
        />
      )}
    </div>
  );
}

/** Instead of a shelf with nothing on it. */
function AllGadgets(p: { profile: Profile; onOpen: () => void }) {
  const mine = GADGETS.filter((g) => p.profile.gadgets[g.id] !== undefined);
  const me = activeOwned(p.profile);
  return (
    <div class="cd-shop-empty">
      <span class="cd-shop-proud" aria-hidden="true">
        {mine.slice(-4).map((g) => (
          <GadgetPic key={g.id} id={g.id} />
        ))}
        <span>
          <CritterFace
            speciesId={me.speciesId}
            colour={toRaceCritter(p.profile, me).colour}
          />
        </span>
      </span>
      <h2>All {mine.length} are yours!</h2>
      <p>
        {mine.length < GADGETS.length
          ? "More come with the next cup."
          : "You have every gadget there is."}
      </p>
      <Button tone="purple" icon="gadgets" onClick={p.onOpen}>
        My gadgets
      </Button>
    </div>
  );
}
