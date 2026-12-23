import { useEffect, useMemo, useState } from "preact/hooks";
import { CUPS } from "../../core/cups";
import {
  GADGETS,
  TIER_INFO,
  type Tier,
  tierOpenFrom,
} from "../../core/gadgets";
import { usefulUpgrade } from "../../core/nextRace";
import { canUpgrade, type Profile } from "../../core/profile";
import type { Gadget } from "../../core/types";
import { GadgetPic, Icon, TerrainBadge, TopBar } from "../../ui/kit";
import { GadgetSheet, SourceLine } from "../GadgetSheet";
import { markGadgetsSeen, UPGRADE_HINT, upgradeDue } from "../hints";
import type { ScreenProps } from "./index";

const TIERS = Object.keys(TIER_INFO) as Tier[];
const TIER_NAMES: Record<Tier, string> = {
  sprout: "Sprout",
  splash: "Splash",
  sparkle: "Sparkle",
  sunburst: "Sunburst",
};

export function Gadgets({ store, profile }: ScreenProps<"gadgets">) {
  const [open, setOpen] = useState<string | null>(null);
  // After the first level up, the way out glows until the screen is left.
  const [wayOut, setWayOut] = useState(false);
  // What home pointed at, kept while this screen is open.
  const [due] = useState(() => upgradeDue(profile));
  useEffect(() => store.update(markGadgetsSeen), []);
  // Until the first level up, one gadget that can have it stands out; later
  // the one that helps in the next race.
  const hinted = useMemo(
    () =>
      profile.seenHints.includes(UPGRADE_HINT)
        ? due && usefulUpgrade(profile)
        : GADGETS.find((g) => canUpgrade(profile, g.id).ok)?.id,
    [profile, due],
  );
  return (
    <div class="cd-screen cd-gadgets">
      <TopBar
        title="Gadgets"
        coins={profile.coins}
        onBack={() => store.back()}
        backHint={wayOut && !open}
      />
      <div class="cd-tiers cd-scroll">
        {TIERS.map((tier) => {
          const all = GADGETS.filter((g) => g.tier === tier);
          const have = all.filter((g) => profile.gadgets[g.id] !== undefined);
          const opens = tierOpenFrom[tier];
          return (
            <section key={tier} class={`cd-tier tier-${tier}`}>
              <h2>
                {TIER_NAMES[tier]}
                {opens > profile.cup ? (
                  <span>
                    <Icon name="lock" size={15} /> {CUPS[opens]?.name}
                  </span>
                ) : (
                  <span>
                    {have.length} / {all.length}
                  </span>
                )}
              </h2>
              <div class="cd-tier-grid">
                {all.map((g) => (
                  <GadgetCard
                    key={g.id}
                    gadget={g}
                    profile={profile}
                    hint={!open && !wayOut && g.id === hinted}
                    onOpen={() => setOpen(g.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {open && (
        <GadgetSheet
          store={store}
          profile={profile}
          id={open}
          guide={wayOut}
          onClose={(guided) => {
            setOpen(null);
            setWayOut(guided);
          }}
        />
      )}
    </div>
  );
}

function GadgetCard(p: {
  gadget: Gadget;
  profile: Profile;
  hint: boolean;
  onOpen: () => void;
}) {
  const { gadget, profile } = p;
  const up = canUpgrade(profile, gadget.id);
  const owned = up.reason !== "not-owned";
  return (
    <button
      type="button"
      class={`cd-item${owned ? "" : " unknown"}${p.hint ? " hint" : ""}`}
      aria-label={owned ? gadget.name : `${gadget.name}, not yet yours`}
      onClick={p.onOpen}
    >
      <span class="cd-item-pic">
        <GadgetPic id={gadget.id} />
      </span>
      <b>{gadget.name}</b>
      {owned ? (
        <span class="cd-item-row">
          {gadget.terrains.map((t) => (
            <TerrainBadge key={t} terrain={t} size={22} />
          ))}
        </span>
      ) : (
        <SourceLine profile={profile} id={gadget.id} />
      )}
      {owned && (
        <span class={`cd-item-level${up.reason === "top" ? " top" : ""}`}>
          {up.reason === "top" ? <Icon name="trophy" size={18} /> : up.level}
        </span>
      )}
      {up.ok && (
        <span class="cd-item-up">
          <Icon name="up" size={16} />
        </span>
      )}
    </button>
  );
}
