/** The colours of each festival, for arches, strings and flags. */
import type { FestivalId } from "../../core/season";

export interface FestiveColours {
  /** Posts of an arch, in turn with white. */
  post: number;
  beam: number;
  /** Flags, balloons, eggs and bulbs. */
  party: readonly [number, number, number, number, number];
}

export const FESTIVE: Record<FestivalId, FestiveColours> = {
  winter: {
    post: 0xe0354b,
    beam: 0x2fa35c,
    party: [0xf0394f, 0xffc93a, 0x35b865, 0xffffff, 0x58c4f7],
  },
  spring: {
    post: 0xff8fc0,
    beam: 0x9fdf72,
    party: [0xff9ecb, 0xfff08a, 0x9be8c4, 0xc9a8fa, 0x8fd4ff],
  },
  summer: {
    post: 0x18bcd8,
    beam: 0xffd23f,
    party: [0xff6f61, 0xffd84a, 0x22c7d8, 0xffffff, 0xff9ac0],
  },
  lantern: {
    post: 0xff8a26,
    beam: 0x6a3fb0,
    party: [0xff8a26, 0x8a55d8, 0xffc93a, 0xa6e04c, 0xff6fa0],
  },
};
