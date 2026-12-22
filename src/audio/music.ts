/**
 * Music: one looping piece at a time with its stretch layer, and the stingers
 * over it. The wanted piece is remembered until it can play.
 */
import type { MusicId, StingerId } from "./ids";
import {
  DIP_DB,
  DUCK_DB,
  decode,
  fetchBytes,
  gainOf,
  getMixer,
  type Mixer,
  onMixerChange,
  ramp,
  running,
  STRETCH_DB,
  soundSettings,
} from "./mixer";
import manifest from "./music.json";

/** An entry of music.json, written by the renderer. */
export interface PieceMeta {
  bpm?: number;
  loopStart?: number;
  loopEnd?: number;
  stretch?: boolean;
  duration?: number;
}

const META = manifest as Record<string, PieceMeta>;

/** Seconds a piece fades out when another comes. */
const FADE = 0.6;
const FADE_IN = 0.4;
/** Seconds from asking to sounding, so that all layers start together. */
export const START_DELAY = 0.02;
/** A piece after a stinger comes in under its last ring. */
const STINGER_OVERLAP = 0.3;
const STINGER_FADE = 0.15;
const STRETCH_SECONDS = 1;
/** A stinger that could not start within this is left out. */
const LATE_MS = 1200;

interface Playing {
  id: MusicId;
  gain: GainNode;
  stretch: GainNode | null;
  sources: AudioBufferSourceNode[];
  /** Context time of its first note. */
  at: number;
}

/** Bytes fetched ahead, then the decoded sound; each dropped when unused. */
const bytes = new Map<string, Promise<ArrayBuffer | null>>();
const buffers = new Map<string, Promise<AudioBuffer | null>>();
/** What came of the promises in `buffers` that are done. */
const decoded = new WeakMap<Promise<AudioBuffer | null>, AudioBuffer>();

let wanted: MusicId | null = null;
let ahead: MusicId | null = null;
let playing: Playing | null = null;
let stretched = false;
let fadeSeconds = FADE;
/** Counts what was asked, so that a late load knows it is stale. */
let asked = 0;
/** The piece that is loading now. */
let loading: MusicId | null = null;

const filesOf = (id: MusicId): string[] =>
  META[id]?.stretch
    ? [`music/${id}.ogg`, `music/${id}-stretch.ogg`]
    : [`music/${id}.ogg`];

function fetchFile(file: string): Promise<ArrayBuffer | null> {
  let got = bytes.get(file);
  if (!got) {
    got = fetchBytes(file);
    bytes.set(file, got);
  }
  return got;
}

function bufferOf(file: string): Promise<AudioBuffer | null> {
  let buffer = buffers.get(file);
  if (!buffer) {
    // Decoding takes the bytes away.
    buffer = decode(fetchFile(file)).then((got) => {
      // Not there now, perhaps the next time.
      if (!got) buffers.delete(file);
      return got;
    });
    bytes.delete(file);
    buffers.set(file, buffer);
    const promise = buffer;
    void promise.then((got) => got && decoded.set(promise, got));
  }
  return buffer;
}

/** Stingers are short and stay; pieces only while they are needed. */
function prune(): void {
  const keep = new Set<string>();
  for (const id of [playing?.id, wanted, ahead])
    if (id) for (const f of filesOf(id)) keep.add(f);
  for (const map of [bytes, buffers] as const)
    for (const file of map.keys())
      if (!file.startsWith("music/st-") && !keep.has(file)) map.delete(file);
}

function fadeOut(seconds: number): void {
  const m = getMixer();
  const old = playing;
  playing = null;
  if (!m || !old) return;
  const now = m.ctx.currentTime;
  ramp(old.gain.gain, 0, now, seconds);
  for (const s of old.sources) s.stop(now + seconds);
}

function start(
  m: Mixer,
  id: MusicId,
  [main, extra]: (AudioBuffer | null)[],
): void {
  const meta = META[id];
  if (!meta || !main) return;
  const from = meta.loopStart ?? 0;
  const now = m.ctx.currentTime + START_DELAY;
  const gain = m.ctx.createGain();
  // A race piece hits at once on "Go!"; the others come in softly.
  const soft = !id.startsWith("race-");
  // Two tunes at once clash, so the soft ones wait for a stinger to end.
  const at =
    soft && stinger ? Math.max(now, stinger.end - STINGER_OVERLAP) : now;
  if (!soft) {
    stopStinger();
    m.duck.gain.cancelScheduledValues(0);
    m.duck.gain.setValueAtTime(1, at);
  }
  gain.gain.value = soft ? 0 : 1;
  if (soft) {
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + FADE_IN);
  }
  gain.connect(m.music);
  const loop = (buffer: AudioBuffer, to: AudioNode) => {
    const source = m.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = from;
    source.loopEnd = meta.loopEnd ?? buffer.duration;
    source.connect(to);
    source.start(at, from);
    return source;
  };
  const sources = [loop(main, gain)];
  let stretch: GainNode | null = null;
  if (extra) {
    stretch = m.ctx.createGain();
    stretch.gain.value = stretched ? gainOf(STRETCH_DB) : 0;
    stretch.connect(gain);
    sources.push(loop(extra, stretch));
  }
  playing = { id, gain, stretch, sources, at };
}

/** A piece still waiting for a stinger to end, when that end has moved. */
function retime(): void {
  const m = getMixer();
  if (!m || !playing || playing.at <= m.ctx.currentTime) return;
  for (const s of playing.sources) s.stop();
  playing = null;
  apply();
}

/** Brings what plays in line with what is wanted. */
function apply(): void {
  const m = getMixer();
  if (!m || !soundSettings().music) return;
  if (wanted === playing?.id) {
    // Back before the other one was ready: it just goes on.
    asked++;
    loading = null;
    prune();
    return;
  }
  if (!wanted || !META[wanted]) {
    asked++;
    loading = null;
    fadeOut(fadeSeconds);
    prune();
    return;
  }
  if (loading === wanted) return;
  const id = wanted;
  const token = ++asked;
  loading = id;
  prune();
  // The old piece plays on until the new one is ready.
  const begin = (loaded: (AudioBuffer | null)[]) => {
    if (token !== asked) return;
    loading = null;
    fadeOut(fadeSeconds);
    start(m, id, loaded);
    prune();
  };
  const files = filesOf(id).map(bufferOf);
  // Loaded ahead: at once. A promise would wait for this frame to be drawn, and
  // the race would start late on its "Go!".
  if (files.every((f) => decoded.has(f)))
    begin(files.map((f) => decoded.get(f) ?? null));
  else void Promise.all(files).then(begin);
}

/** The piece that should play; the same one again keeps playing. */
export function playMusic(id: MusicId | null, fade = FADE): void {
  if (id === wanted) return;
  wanted = id;
  // Another piece by name: what was loaded ahead is over.
  if (id) ahead = null;
  stretched = false;
  fadeSeconds = fade;
  // Before the first tap it is only remembered, and fetched.
  if (!getMixer() && id && META[id] && soundSettings().music)
    for (const f of filesOf(id)) void fetchFile(f);
  apply();
}

export const stopMusic = (fade = FADE): void => playMusic(null, fade);

/** The piece asked for, playing or not yet. */
export const wantedMusic = (): MusicId | null => wanted;

/** Loads a piece that is about to be asked for. */
export function preloadMusic(id: MusicId): void {
  ahead = id;
  if (!META[id] || !soundSettings().music) return;
  for (const f of filesOf(id)) {
    if (getMixer()) void bufferOf(f);
    else void fetchFile(f);
  }
}

/** Fades the extra layer of a race piece in or out. */
export function setStretch(on: boolean): void {
  if (on === stretched) return;
  stretched = on;
  const m = getMixer();
  if (m && playing?.stretch)
    ramp(
      playing.stretch.gain,
      on ? gainOf(STRETCH_DB) : 0,
      m.ctx.currentTime,
      STRETCH_SECONDS,
    );
}

/** Lowers the music while a game is paused. */
export function setMusicDip(on: boolean): void {
  const m = getMixer();
  if (m) ramp(m.dip.gain, on ? gainOf(DIP_DB) : 1, m.ctx.currentTime, 0.3);
}

let stinger: {
  id: StingerId;
  source: AudioBufferSourceNode;
  gain: GainNode;
  end: number;
} | null = null;
let stingerAsked = 0;

/** Ducks the music for `seconds`, with soft ramps, then lets it back. */
function duck(m: Mixer, seconds: number): void {
  const now = m.ctx.currentTime;
  const low = gainOf(DUCK_DB);
  const g = m.duck.gain;
  ramp(g, low, now, 0.15);
  g.setValueAtTime(low, now + Math.max(0.15, seconds - 0.2));
  g.linearRampToValueAtTime(1, now + Math.max(0.15, seconds - 0.2) + 0.8);
}

function cutStinger(): void {
  stingerAsked++;
  const m = getMixer();
  if (!m || !stinger) return;
  const now = m.ctx.currentTime;
  ramp(stinger.gain.gain, 0, now, STINGER_FADE);
  stinger.source.stop(now + STINGER_FADE);
  stinger = null;
  ramp(m.duck.gain, 1, now, 0.4);
}

export function stopStinger(only?: StingerId): void {
  if (only && stinger?.id !== only) return;
  cutStinger();
  retime();
}

export function preloadStinger(id: StingerId): void {
  if (getMixer() && META[id] && soundSettings().music)
    void bufferOf(`music/${id}.ogg`);
}

/**
 * Plays a stinger over the music, in place of another under way. Gives the seconds
 * it lasts, 0 when it will not be heard.
 */
export function playStinger(id: StingerId): number {
  const m = getMixer();
  // The same tune from two screens in a row is one tune.
  if (m && stinger?.id === id)
    return Math.max(0, stinger.end - m.ctx.currentTime);
  cutStinger();
  const meta = META[id];
  if (!running() || !meta || !soundSettings().music) return 0;
  const token = ++stingerAsked;
  const since = performance.now();
  void bufferOf(`music/${id}.ogg`).then((buffer) => {
    const m = running();
    if (!buffer || !m || token !== stingerAsked) return;
    if (performance.now() - since > LATE_MS) return;
    const source = m.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = m.ctx.createGain();
    source.connect(gain);
    gain.connect(m.stingers);
    const now = m.ctx.currentTime;
    source.start(now);
    source.onended = () => {
      if (stinger?.source === source) stinger = null;
    };
    stinger = { id, source, gain, end: now + buffer.duration };
    duck(m, buffer.duration);
    retime();
  });
  return meta.duration ?? 0;
}

// The first tap, and the Music switch.
let musicOn = soundSettings().music;
onMixerChange(() => {
  const on = soundSettings().music;
  if (!on) {
    // Off: stopped and freed.
    asked++;
    loading = null;
    fadeOut(0.15);
    stopStinger();
    bytes.clear();
    buffers.clear();
  } else {
    if (!musicOn) fadeSeconds = FADE;
    apply();
    if (ahead && ahead !== wanted) preloadMusic(ahead);
  }
  musicOn = on;
});
