/** Who races in a family race, and with which gadget. */
import {
  type FamilyPlayer,
  type FamilyRef,
  LANES,
  planRace,
} from "../core/modes";
import type { Profile } from "../core/profile";
import { gadgetCards } from "./gadgetChoice";

/** Everyone keeps a gadget picked on this very track, or gets the best one. */
function withGadgets(
  ref: FamilyRef,
  profiles: readonly Profile[],
  opener: Profile,
  before?: FamilyRef,
): FamilyRef {
  const plan = planRace(opener, ref, profiles);
  const same =
    before !== undefined &&
    JSON.stringify(planRace(opener, before, profiles).track) ===
      JSON.stringify(plan.track);
  const players = ref.players.map((player): FamilyPlayer => {
    const { profileId } = player;
    if (same && player.gadgetId !== null) return player;
    const p = profiles.find((x) => x.id === profileId) as Profile;
    const best = gadgetCards(p, plan)[0]?.gadget.id ?? null;
    return { profileId, gadgetId: best };
  });
  return { ...ref, players };
}

/** Everyone on this device, in the order of the players screen. */
export function newFamily(
  profiles: readonly Profile[],
  opener: Profile,
  seed: number,
): FamilyRef {
  const players = profiles
    .slice(0, LANES)
    .map((p) => ({ profileId: p.id, gadgetId: null }));
  const ref: FamilyRef = { mode: "family", seed, fair: true, players };
  return withGadgets(ref, profiles, opener);
}

/** The same family with another track, rule or line-up. */
export function changeFamily(
  ref: FamilyRef,
  change: Partial<Pick<FamilyRef, "seed" | "fair">>,
  profiles: readonly Profile[],
  opener: Profile,
): FamilyRef {
  return withGadgets({ ...ref, ...change }, profiles, opener, ref);
}

/** In or out of the race; the one who opened it stays in. */
export function togglePlayer(
  ref: FamilyRef,
  profileId: string,
  profiles: readonly Profile[],
  opener: Profile,
): FamilyRef {
  if (profileId === opener.id) return ref;
  const isIn = ref.players.some((x) => x.profileId === profileId);
  const players = profiles.flatMap((p): FamilyPlayer[] => {
    const now = ref.players.find((x) => x.profileId === p.id);
    if (p.id === profileId)
      return isIn ? [] : [{ profileId: p.id, gadgetId: null }];
    return now ? [now] : [];
  });
  return withGadgets({ ...ref, players }, profiles, opener, ref);
}

export function giveGadget(
  ref: FamilyRef,
  profileId: string,
  gadgetId: string,
): FamilyRef {
  return {
    ...ref,
    players: ref.players.map((x) =>
      x.profileId === profileId ? { ...x, gadgetId } : x,
    ),
  };
}
