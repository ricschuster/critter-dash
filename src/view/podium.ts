/** Who stands where on the podium after a race of any mode. No Three.js. */
import type { Critter, RaceResult } from "../core/types";

/** Someone to look out for: you, or each player of a family race. */
export interface Ours {
  lane: number;
  name: string;
  /** CSS colour of the name tag. */
  colour: string;
}

export interface Stand {
  lane: number;
  place: number;
  name: string;
  colour: string;
  ours: boolean;
  /** One critter, or the friends of a relay team. */
  critters: Critter[];
  /** Null in a relay, where it changes hands. */
  gadgetId: string | null;
}

export interface PodiumCast {
  /** 1st, 2nd, 3rd. */
  steps: Stand[];
  /** Ours who are not on it, best first: they clap for the others. */
  ground: Stand[];
}

const RIVAL_COLOUR = "#8d82a3";

export function podiumCast(
  result: RaceResult,
  ours: readonly Ours[],
): PodiumCast {
  const stands = [...result.racers]
    .sort((a, b) => a.place - b.place)
    .flatMap(({ lane, place }): Stand[] => {
      const entry = result.input.entries.find((e) => e.lane === lane);
      if (!entry) return [];
      const mine = ours.find((o) => o.lane === lane);
      const { critter, team, gadget } = entry;
      const critters = team
        ? [...new Map(Object.values(team).map((c) => [c.id, c])).values()]
        : [critter];
      return [
        {
          lane,
          place,
          name: mine?.name ?? critter.name,
          colour: mine?.colour ?? RIVAL_COLOUR,
          ours: mine !== undefined,
          critters,
          gadgetId: team ? null : (gadget?.id ?? null),
        },
      ];
    });
  return {
    steps: stands.filter((s) => s.place <= 3),
    ground: stands.filter((s) => s.place > 3 && s.ours),
  };
}

/** For those who cannot see it: "1 Gus, 2 Rusty, 3 Juniper". */
export function podiumWords({ steps }: PodiumCast): string {
  return steps.map((s) => `${s.place} ${s.name}`).join(", ");
}
