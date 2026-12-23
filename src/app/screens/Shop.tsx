import { useEffect, useState } from "preact/hooks";
import { play } from "../../audio/effects";
import {
  ALBUM_COLOURS,
  COLOURS,
  colourHex,
  cosmeticPrice,
  findWearable,
  NATURAL,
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
import { boxFestival } from "../../core/season";
import {
  buyCosmetic,
  dressed,
  isWorn,
  price,
  shopGadgets,
  takeOff,
  wear,
} from "../../core/shop";
import type { Slot } from "../../core/types";
import {
  BoxPic,
  Button,
  CritterFace,
  GadgetPic,
  Icon,
  type IconName,
  ItemPic,
  Price,
  TerrainBadge,
  TopBar,
  WearPic,
} from "../../ui/kit";
import type { Framing } from "../../view/homeScene";
import { CritterArrows } from "../CritterArrows";
import {
  markReachSeen,
  morePlaces,
  newInReach,
  PLACES,
  type ShopTab,
  shopPlace,
  shopTab,
  wearCount,
  wearShelf,
  wonFrom,
} from "../collect";
import { useCritterStage } from "../critterStage";
import { CoinsShort, GadgetSheet } from "../GadgetSheet";
import { today } from "../today";
import type { ScreenProps } from "./index";

const TABS: readonly { id: ShopTab; name: string; icon: IconName }[] = [
  { id: "gadgets", name: "Gadgets", icon: "gadgets" },
  { id: "wear", name: "Wear", icon: "wear" },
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
  /** The place whose things to wear are on the shelf. */
  const [place, setPlace] = useState<Slot>(
    () => screen.place ?? shopPlace(profile),
  );
  /** The wearable, colour or habitat item being tried on, bought or not. */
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
  const thing = tried ? findWearable(tried) : undefined;
  const look = toRaceCritter(
    profile,
    tried && !item ? dressed(mine, tried) : mine,
  );
  const { stage, scene, shown } = useCritterStage(profile, look, {
    framing: shopFraming,
    tried: item ?? null,
    behind: tab === "wear" && place === "back",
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
  const worn = (id: string) => isWorn(mine, id) || placed(id);
  const cost = (id: string) =>
    findHabitatItem(id)?.price ?? cosmeticPrice(id) ?? 0;
  /** Wears an owned thing or colour, or places an owned habitat item. */
  const put = (id: string) =>
    store.update((p) =>
      findHabitatItem(id)
        ? placeHabitatItem(p, id)
        : wear(p, mine.speciesId, id),
    );
  const undress = () => {
    store.update((p) =>
      item
        ? clearHabitatSpot(p, item.spot)
        : thing
          ? takeOff(p, mine.speciesId, thing.slot)
          : wear(p, mine.speciesId, NATURAL),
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
      <WonMark id={id} />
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
        {tab === "wear" && (
          <div
            class="cd-wear-places"
            role="tablist"
            aria-label="Where to wear it"
          >
            {PLACES.map(({ slot, name, icon }) => {
              const { have, of } = wearCount(profile, slot);
              return (
                <button
                  type="button"
                  role="tab"
                  data-sound="select"
                  key={slot}
                  class={slot === place ? "on" : ""}
                  aria-selected={slot === place}
                  aria-label={`${name}, ${have} of ${of}`}
                  onClick={() => {
                    setPlace(slot);
                    setTried(null);
                  }}
                >
                  <Icon name={icon} size={28} />
                  <span>
                    {have}/{of}
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <div
          class={`cd-shop-items cd-scroll ${tab}`}
          key={tab === "wear" ? place : tab}
        >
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
          {tab === "wear" && (
            <>
              {wearShelf(profile, place).map((w) =>
                card(w.id, w.name, <WearPic id={w.id} />),
              )}
              <MoreWays profile={profile} slot={place} />
            </>
          )}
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
            [...mineFrom(FESTIVAL_ITEMS), ...HABITAT_ITEMS].map((i) =>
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
                onClick={undress}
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

/** In the corner of what was won and never bought: where it is from. */
function WonMark({ id }: { id: string }) {
  const from = wonFrom(id);
  if (!from) return null;
  return (
    <span class="cd-won-mark" aria-hidden="true">
      {from === "album" ? (
        <Icon name="album" size={22} />
      ) : from === "cute" || from === "legendary" ? (
        <BoxPic kind={from} />
      ) : (
        <BoxPic kind="festival" festival={from} />
      )}
    </span>
  );
}

/** At the end of a shelf: how to win what the shop does not sell. */
function MoreWays({ profile, slot }: { profile: Profile; slot: Slot }) {
  const ways = morePlaces(profile, slot);
  if (ways.length === 0) return null;
  return (
    <p class="cd-shop-more">
      <span>More to win:</span>
      {ways.map((way) =>
        way === "album" ? (
          <Icon key={way} name="album" size={34} />
        ) : (
          <BoxPic
            key={way}
            kind={way}
            size={42}
            festival={boxFestival(today())}
          />
        ),
      )}
    </p>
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
