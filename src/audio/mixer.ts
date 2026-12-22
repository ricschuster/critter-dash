/**
 * The Web Audio context, the buses, the two switches and the loading of files.
 * music.ts and effects.ts play through it. Everything here is a safe no-op
 * without audio, and a missing file is silence.
 */

/** Bus levels in dB (docs/design/09_sound_and_music.md, "Mix"). */
export const BUS_DB = { music: -3, effects: 0, stingers: -1 } as const;
/** The last stretch lifts the whole piece, so its layer plays above its file. */
export const STRETCH_DB = 3;
/**
 * After the limiter, which adds 1.7 dB by itself and lets the first instant of
 * a hit through: keeps "Go!" on the downbeat, the loudest one, under -1 dB.
 */
const OUT_DB = -1.5;
/** Music under a stinger, and under a paused training run. */
export const DUCK_DB = -9;
export const DIP_DB = -8;

export const gainOf = (db: number): number => 10 ** (db / 20);

const MUSIC_KEY = "critterDash.music";
const SOUNDS_KEY = "critterDash.sounds";
/** What the race button brings back. */
const LAST_KEY = "critterDash.lastAudible";
/** The one switch there was before. */
const OLD_KEY = "critterDash.muted";

export interface SoundSettings {
  music: boolean;
  sounds: boolean;
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage may be blocked; the choice then lasts for this visit only.
  }
}

function readSettings(): SoundSettings {
  const music = read(MUSIC_KEY);
  const sounds = read(SOUNDS_KEY);
  if (music === null && sounds === null && read(OLD_KEY) === "1") {
    write(MUSIC_KEY, "0");
    write(SOUNDS_KEY, "0");
    write(OLD_KEY, "0");
    return { music: false, sounds: false };
  }
  return { music: music !== "0", sounds: sounds !== "0" };
}

let settings = readSettings();

export const soundSettings = (): Readonly<SoundSettings> => settings;

/** Nothing can be heard: what the button in races and training shows. */
export const isSilent = (): boolean => !settings.music && !settings.sounds;

export interface Mixer {
  ctx: AudioContext;
  /** Where music pieces go: ducked by stingers, then dipped, then the bus. */
  music: GainNode;
  duck: GainNode;
  dip: GainNode;
  effects: GainNode;
  stingers: GainNode;
}

let mixer: Mixer | null = null;
const listeners = new Set<() => void>();

/** Told when audio becomes ready or a switch changes. */
export function onMixerChange(listener: () => void): void {
  listeners.add(listener);
}

const changed = (): void => {
  for (const l of listeners) l();
};

/** Null until the first tap. */
export const getMixer = (): Mixer | null => mixer;

/** The mixer while it is really playing. */
export const running = (): Mixer | null =>
  mixer && mixer.ctx.state === "running" ? mixer : null;

function build(ctx: AudioContext): Mixer {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -3;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.2;
  const node = (to: AudioNode, value = 1) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  limiter.connect(node(ctx.destination, gainOf(OUT_DB)));
  const bus = node(limiter, gainOf(BUS_DB.music));
  const dip = node(bus);
  const duck = node(dip);
  return {
    ctx,
    music: duck,
    duck,
    dip,
    effects: node(limiter, settings.sounds ? gainOf(BUS_DB.effects) : 0),
    stingers: node(limiter, gainOf(BUS_DB.stingers)),
  };
}

/** A refusal is fine: the next tap tries again. */
function wake(ctx: AudioContext): void {
  // Also "interrupted", as iOS calls it after a phone call.
  if (ctx.state !== "running" && ctx.state !== "closed")
    ctx.resume().catch(() => {});
}

/** Silent in the background; a sound under way goes on after the return. */
function followVisibility(): void {
  if (!mixer) return;
  if (document.hidden) mixer.ctx.suspend().catch(() => {});
  else wake(mixer.ctx);
}

/** Call synchronously inside a tap: creates and resumes the audio context. */
export function unlock(): void {
  if (mixer) {
    wake(mixer.ctx);
    return;
  }
  try {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return;
    mixer = build(new Ctor());
    wake(mixer.ctx);
  } catch {
    mixer = null;
    return;
  }
  document.addEventListener("visibilitychange", followVisibility);
  // It may take a moment to start; a sound held meanwhile is then played.
  mixer.ctx.addEventListener("statechange", changed);
  changed();
}

export function setSoundSettings(next: Partial<SoundSettings>): void {
  settings = { ...settings, ...next };
  write(MUSIC_KEY, settings.music ? "1" : "0");
  write(SOUNDS_KEY, settings.sounds ? "1" : "0");
  if (mixer)
    mixer.effects.gain.value = settings.sounds ? gainOf(BUS_DB.effects) : 0;
  changed();
}

/** The button in races and training: all off, or what was on before. */
export function toggleSilence(): void {
  if (!isSilent()) {
    write(LAST_KEY, `${settings.music ? 1 : 0}${settings.sounds ? 1 : 0}`);
    setSoundSettings({ music: false, sounds: false });
    return;
  }
  const last = read(LAST_KEY);
  setSoundSettings(
    last === "10" || last === "01"
      ? { music: last === "10", sounds: last === "01" }
      : { music: true, sounds: true },
  );
}

/** The bytes of a file in public/audio; null when it cannot be had. */
export async function fetchBytes(file: string): Promise<ArrayBuffer | null> {
  try {
    // Relative to where the game is, so any folder and the app work.
    const reply = await fetch(`${import.meta.env.BASE_URL}audio/${file}`);
    return reply.ok ? await reply.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Decodes before the first tap, when there is no mixer yet; null if it cannot. */
export async function decodeAhead(
  bytes: Promise<ArrayBuffer | null>,
): Promise<AudioBuffer | null> {
  try {
    const data = await bytes;
    if (!data) return null;
    // Never started, so it needs no tap. Its rate is that of our files.
    return await new OfflineAudioContext(1, 1, 48000).decodeAudioData(data);
  } catch {
    return null;
  }
}

/** Null when this browser cannot decode it, or there is nothing to decode. */
export async function decode(
  bytes: Promise<ArrayBuffer | null>,
): Promise<AudioBuffer | null> {
  try {
    const data = await bytes;
    if (!data || !mixer) return null;
    return await mixer.ctx.decodeAudioData(data);
  } catch {
    return null;
  }
}

/** Moves a gain to `value` over `seconds`, from wherever it is now. */
export function ramp(
  param: AudioParam,
  value: number,
  at: number,
  seconds: number,
): void {
  param.cancelScheduledValues(at);
  param.setValueAtTime(param.value, at);
  param.linearRampToValueAtTime(value, at + seconds);
}
