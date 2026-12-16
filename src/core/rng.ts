/** Seeded PRNG (mulberry32). Deterministic: the same seed gives the same sequence. */
export interface Rng {
  /** Next value in [0, 1). */
  next(): number;
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  return {
    next(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
}

/**
 * Deterministic 32-bit hash (FNV-1a over the seed, lane and stream name, then a
 * murmur-style finaliser). Gives each racer and stream its own RNG seed.
 */
export function hashSeed(
  raceSeed: number,
  lane: number,
  stream: string,
): number {
  let h = 0x811c9dc5;
  const mix = (byte: number) => {
    h ^= byte & 0xff;
    h = Math.imul(h, 0x01000193);
  };
  const mix32 = (n: number) => {
    const v = n >>> 0;
    mix(v);
    mix(v >>> 8);
    mix(v >>> 16);
    mix(v >>> 24);
  };
  mix32(raceSeed);
  mix32(lane);
  for (let i = 0; i < stream.length; i++) {
    const c = stream.charCodeAt(i);
    mix(c);
    mix(c >>> 8);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
