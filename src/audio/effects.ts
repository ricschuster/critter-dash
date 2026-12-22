/** Short sounds, all cut from one file (public/audio/sfx.ogg). */
import { EFFECT_IDS, type EffectId } from "./ids";
import {
  decode,
  decodeAhead,
  fetchBytes,
  getMixer,
  onMixerChange,
  ramp,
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
/** A sound asked for before audio is ready may come this late (ms). */
const HOLD_MS = 200;
/** Seconds a sound takes to make room, so that it does not click. */
const CUT = 0.02;
/** A file that did not come is asked for this often. */
const TRIES = 3;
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
  id: EffectId;
  rank: number;
  end: number;
  source: AudioBufferSourceNode;
  gain: GainNode;
}

let sprite: AudioBuffer | null = null;
let loading = false;
let tries = 0;
/** The last sound asked for while audio was not ready: mostly the first tap. */
let held: { id: EffectId; options: PlayOptions; since: number } | null = null;
let voices: Voice[] = [];
const lastAt = new Map<EffectId, number>();
const turn = new Map<EffectId, number>();
/** Counts the sounds asked for, footfalls apart: see clicks.ts. */
let count = 0;

export const effectsAsked = (): number => count;

const some = Object.keys(SPRITE).length > 0;

/** Loads and decodes the file early, so that the first tap can be heard. */
export function preloadEffects(): void {
  if (sprite || loading || !some || tries >= TRIES) return;
  loading = true;
  tries++;
  const get = getMixer() ? decode : decodeAhead;
  void get(fetchBytes("sfx.ogg")).then((buffer) => {
    sprite = buffer;
    loading = false;
    playHeld();
  });
}

function playHeld(): void {
  if (!held || !sprite || !running()) return;
  const { id, options, since } = held;
  held = null;
  if (performance.now() - since <= HOLD_MS) sound(id, options);
}

onMixerChange(() => {
  if (getMixer()) preloadEffects();
  playHeld();
});

function cut(v: Voice, now: number): void {
  ramp(v.gain.gain, 0, now, CUT);
  v.source.stop(now + CUT);
  voices.splice(voices.indexOf(v), 1);
}

export interface PlayOptions {
  semitones?: number;
  gain?: number;
  /** Seconds from now. */
  delay?: number;
}

export function play(id: EffectId, options: PlayOptions = {}): void {
  const steps = MOVEMENT.has(id);
  if (!steps) count++;
  if (running() && sprite) sound(id, options);
  else if (!steps) {
    held = { id, options, since: performance.now() };
    if (getMixer()) preloadEffects();
  }
}

function sound(id: EffectId, options: PlayOptions): void {
  const m = running();
  const variants = SPRITE[id];
  if (!m || !sprite || !variants?.length || !soundSettings().sounds) return;
  const now = m.ctx.currentTime;
  const at = now + (options.delay ?? 0);
  if (Math.abs(at - (lastAt.get(id) ?? Number.NEGATIVE_INFINITY)) < GUARD)
    return;
  const rank = rankOf(id);
  voices = voices.filter((v) => v.end > now);
  // One critter speaks at a time, however fast it is tapped.
  if (id.startsWith("critter-"))
    for (const v of voices.filter((o) => o.id.startsWith("critter-")))
      cut(v, now);
  if (voices.length >= MAX_VOICES) {
    let drop: Voice | undefined;
    for (const v of voices)
      if (v.rank <= rank && (!drop || v.rank < drop.rank)) drop = v;
    if (!drop) return;
    cut(drop, now);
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
  voices.push({ id, rank, end: at + variant.duration / rate, source, gain });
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
