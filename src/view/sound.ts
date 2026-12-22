/** Small synthesized sounds (Web Audio only, no files). Safe no-ops if locked. */

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let master: GainNode | null = null;

const MUTE_KEY = "critterDash.muted";

function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

let muted = readMuted();

export function isMuted(): boolean {
  return muted;
}

/** Mutes or unmutes every sound; saved on the device. */
export function setMuted(m: boolean): void {
  muted = m;
  if (master) master.gain.value = m ? 0 : 1;
  try {
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
  } catch {
    // Storage may be blocked; the choice then lasts for this visit only.
  }
}

/** The master gain every sound goes through. */
function out(c: AudioContext): GainNode {
  if (!master || master.context !== c) {
    master = c.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(c.destination);
  }
  return master;
}

/** Silent in the background; a sound under way goes on after the return. */
function followVisibility(): void {
  if (!ctx) return;
  // A refusal is fine: the next tap unlocks again.
  if (document.hidden) ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
}

/** Call synchronously inside a tap: creates and resumes the audio context. */
export function unlock(): void {
  try {
    if (!ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor();
      document.addEventListener("visibilitychange", followVisibility);
    }
    if (ctx.state === "suspended") void ctx.resume();
  } catch {
    ctx = null;
  }
}

function live(): AudioContext | null {
  return ctx && ctx.state === "running" ? ctx : null;
}

function noiseBuffer(c: AudioContext): AudioBuffer {
  if (!noise || noise.sampleRate !== c.sampleRate) {
    noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

/** A gain node that rises fast to `peak` then fades out by `dur`. */
function envelope(c: AudioContext, at: number, dur: number, peak: number) {
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + Math.min(0.03, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  g.connect(out(c));
  return g;
}

function tone(
  c: AudioContext,
  at: number,
  dur: number,
  from: number,
  to: number,
  peak: number,
  type: OscillatorType = "sine",
): void {
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + dur);
  o.connect(envelope(c, at, dur, peak));
  o.start(at);
  o.stop(at + dur + 0.05);
}

/** Filtered noise whose centre frequency glides from `from` to `to`. */
function hiss(
  c: AudioContext,
  at: number,
  dur: number,
  kind: BiquadFilterType,
  from: number,
  to: number,
  q: number,
  peak: number,
): void {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = kind;
  f.Q.value = q;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + dur);
  src.connect(f);
  f.connect(envelope(c, at, dur, peak));
  src.start(at);
  src.stop(at + dur + 0.05);
}

/** Countdown beep: short for 3, 2, 1; higher and longer for Go. */
export function beep(high: boolean): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.01;
  if (high) tone(c, t, 0.4, 880, 880, 0.22, "triangle");
  else tone(c, t, 0.16, 440, 440, 0.2, "triangle");
}

/** Water splash: a soft burst of low-passed noise and a bubble blip. */
export function splash(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.01;
  hiss(c, t, 0.5, "lowpass", 2200, 350, 0.7, 0.35);
  tone(c, t + 0.05, 0.18, 300, 700, 0.12);
}

/** Gadget whoosh: noise swept up and back down. */
export function whoosh(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.01;
  hiss(c, t, 0.35, "bandpass", 400, 2600, 1.2, 0.3);
  hiss(c, t + 0.3, 0.4, "bandpass", 2600, 500, 1.2, 0.2);
}

/** A little crowd cheer: a wash of noise plus rising happy tones. */
export function cheer(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.01;
  hiss(c, t, 1.9, "bandpass", 1100, 1500, 0.8, 0.22);
  tone(c, t, 0.5, 520, 780, 0.1, "triangle");
  tone(c, t + 0.2, 0.6, 660, 990, 0.1, "triangle");
  tone(c, t + 0.4, 0.9, 780, 1170, 0.09, "triangle");
}

/** A helpful quirk: three quick happy notes going up. */
export function blip(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.01;
  [660, 880, 1320].forEach((f, i) => {
    tone(c, t + i * 0.08, 0.13, f, f * 1.06, 0.13, "triangle");
  });
}

/** A silly quirk: a wobbly "boo-oop". */
export function boop(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.01;
  tone(c, t, 0.2, 420, 210, 0.16, "triangle");
  tone(c, t + 0.2, 0.26, 190, 470, 0.14, "triangle");
}

/** The next friend of a relay team takes over: a hop up and a twinkle. */
export function swap(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.01;
  tone(c, t, 0.18, 330, 880, 0.16, "triangle");
  tone(c, t + 0.14, 0.22, 1175, 1175, 0.09, "triangle");
  tone(c, t + 0.2, 0.3, 1568, 1568, 0.08, "triangle");
}

/** Steps of a major pentatonic scale, in semitones. */
const SCALE = [0, 2, 4, 7, 9];

/** An acorn picked up: a soft tick, one note higher for each in a row. */
export function tick(streak: number): void {
  const c = live();
  if (!c) return;
  const n = Math.min(Math.max(streak, 1) - 1, 14);
  const semi = (SCALE[n % 5] ?? 0) + 12 * Math.floor(n / 5);
  const f = 523 * 2 ** (semi / 12);
  const t = c.currentTime + 0.005;
  tone(c, t, 0.12, f, f, 0.13, "triangle");
  tone(c, t, 0.05, f * 3, f * 3, 0.035);
}

/** A golden acorn: a quick sparkling run up. */
export function chime(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.005;
  [784, 988, 1175, 1568, 1976].forEach((f, i) => {
    tone(c, t + i * 0.06, 0.32, f, f, 0.1, "triangle");
  });
}

/** The magnet switching on: a humming swoop up. */
export function hum(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.005;
  tone(c, t, 0.5, 160, 640, 0.14, "triangle");
  tone(c, t + 0.06, 0.5, 240, 960, 0.08);
}

/** A soft bump: "boing", a low spring that bends up and wobbles. */
export function boing(): void {
  const c = live();
  if (!c) return;
  const t = c.currentTime + 0.005;
  tone(c, t, 0.12, 260, 130, 0.24, "triangle");
  tone(c, t + 0.1, 0.16, 140, 330, 0.2, "triangle");
  tone(c, t + 0.25, 0.14, 300, 210, 0.12, "triangle");
  tone(c, t + 0.38, 0.12, 215, 260, 0.07, "triangle");
}

/** Star number 1, 2 or 3 pops: a bright two-note bell, higher each time. */
export function starPop(star: number): void {
  const c = live();
  if (!c) return;
  const f = 587 * 2 ** (((star - 1) * 4) / 12);
  const t = c.currentTime + 0.005;
  tone(c, t, 0.18, f, f, 0.16, "triangle");
  tone(c, t + 0.09, 0.45, f * 1.5, f * 1.5, 0.15, "triangle");
}
