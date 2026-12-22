/** Short sounds, all cut from one file (public/audio/sfx.ogg). */
import { EFFECT_IDS, type EffectId } from "./ids";
import {
  decode,
  fetchBytes,
  getMixer,
  onMixerChange,
  running,
  soundSettings,
} from "./mixer";
import manifest from "./sfx.json";

interface Variant {
  start: number;
  duration: number;
  gain?: number;
}

const SPRITE = manifest as Record<string, Variant[]>;

export const MAX_VOICES = 12;
/** The same effect not twice within this many seconds. */
const GUARD = 0.04;
/** Random pitch either way. */
const DETUNE = 0.03;

/** Played as recorded: they are notes. */
const TUNED = new Set<EffectId>(
  EFFECT_IDS.filter(
    (id) =>
      /^(star-|critter-)/.test(id) ||
      id === "acorn" ||
      id === "golden" ||
      id === "count" ||
      id === "go",
  ),
);

const MOVEMENT = new Set<EffectId>([
  "step-soft",
  "step-hard",
  "paddle",
  "flap",
  "climb",
]);

/** When all voices are taken, the lowest goes first. */
function rankOf(id: EffectId): number {
  if (MOVEMENT.has(id)) return 0;
  if (id === "acorn" || id === "tap") return 1;
  if (/^(critter-|star-|reveal)|^(count|go|golden)$/.test(id)) return 3;
  return 2;
}

interface Voice {
  rank: number;
  end: number;
  source: AudioBufferSourceNode;
}

let sprite: AudioBuffer | null = null;
let bytes: Promise<ArrayBuffer | null> | null = null;
let decoding = false;
let voices: Voice[] = [];
const lastAt = new Map<EffectId, number>();
const turn = new Map<EffectId, number>();
/** Counts the sounds asked for, footfalls apart: see clicks.ts. */
let count = 0;

export const effectsAsked = (): number => count;

const some = Object.keys(SPRITE).length > 0;

/** Fetches the file early, so that it is there at the first tap. */
export function preloadEffects(): void {
  if (some) bytes ??= fetchBytes("sfx.ogg");
}

function load(): void {
  if (decoding || !some || !getMixer()) return;
  decoding = true;
  preloadEffects();
  void decode(bytes as Promise<ArrayBuffer | null>).then((buffer) => {
    sprite = buffer;
  });
}

onMixerChange(load);

export interface PlayOptions {
  semitones?: number;
  gain?: number;
  /** Seconds from now. */
  delay?: number;
}

export function play(id: EffectId, options: PlayOptions = {}): void {
  if (!MOVEMENT.has(id)) count++;
  const m = running();
  const variants = SPRITE[id];
  if (!m || !sprite || !variants?.length || !soundSettings().sounds) return;
  const now = m.ctx.currentTime;
  const at = now + (options.delay ?? 0);
  if (Math.abs(at - (lastAt.get(id) ?? Number.NEGATIVE_INFINITY)) < GUARD)
    return;
  const rank = rankOf(id);
  voices = voices.filter((v) => v.end > now);
  if (voices.length >= MAX_VOICES) {
    let drop: Voice | undefined;
    for (const v of voices)
      if (v.rank <= rank && (!drop || v.rank < drop.rank)) drop = v;
    if (!drop) return;
    drop.source.stop();
    voices.splice(voices.indexOf(drop), 1);
  }
  lastAt.set(id, at);
  // In turn, so never the same one twice running.
  const n = turn.get(id) ?? 0;
  turn.set(id, n + 1);
  const variant = variants[n % variants.length] as Variant;
  const source = m.ctx.createBufferSource();
  source.buffer = sprite;
  const detune = TUNED.has(id) ? 1 : 1 + (Math.random() * 2 - 1) * DETUNE;
  const rate = detune * 2 ** ((options.semitones ?? 0) / 12);
  source.playbackRate.value = rate;
  const gain = m.ctx.createGain();
  gain.gain.value = (variant.gain ?? 1) * (options.gain ?? 1);
  source.connect(gain);
  gain.connect(m.effects);
  source.start(at, variant.start, variant.duration);
  voices.push({ rank, end: at + variant.duration / rate, source });
}

/** Steps of a major pentatonic scale, in semitones. */
const SCALE = [0, 2, 4, 7, 9];
/** Two octaves up is high enough. */
const TOP_STEP = 10;

/** The acorn's note: one step up for each in a row. */
export function acornSemitones(streak: number): number {
  const n = Math.min(Math.max(streak, 1) - 1, TOP_STEP);
  return (SCALE[n % 5] ?? 0) + 12 * Math.floor(n / 5);
}
