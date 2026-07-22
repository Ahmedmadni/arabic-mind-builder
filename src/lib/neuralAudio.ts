/**
 * Minimal Web Audio "neural interface" sound kit.
 * No autoplay: the context is created lazily after the first user gesture.
 * Preference is persisted so the mute state survives reloads.
 */

type SoundKind = "start" | "correct" | "wrong" | "complete" | "tap";

const STORAGE_KEY = "brainy-audio-muted";

let ctx: AudioContext | null = null;
let masterGain: GainNode | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.6;
      masterGain.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

export function isMuted(): boolean {
  if (typeof localStorage === "undefined") return true;
  return localStorage.getItem(STORAGE_KEY) !== "false";
}

export function setMuted(muted: boolean) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(STORAGE_KEY, muted ? "true" : "false");
}

function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.15, sweepTo?: number) {
  const c = ensureCtx();
  if (!c || !masterGain) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, c.currentTime);
  if (sweepTo !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(sweepTo, c.currentTime + dur);
  }
  gain.gain.setValueAtTime(0, c.currentTime);
  gain.gain.linearRampToValueAtTime(vol, c.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  osc.connect(gain).connect(masterGain);
  osc.start();
  osc.stop(c.currentTime + dur + 0.02);
}

export function play(kind: SoundKind) {
  if (isMuted()) return;
  switch (kind) {
    case "start":
      tone(220, 0.18, "sine", 0.12, 440);
      break;
    case "correct":
      tone(660, 0.09, "sine", 0.14);
      setTimeout(() => tone(880, 0.14, "sine", 0.12), 60);
      break;
    case "wrong":
      tone(180, 0.22, "sawtooth", 0.08, 120);
      break;
    case "complete":
      tone(523, 0.12, "sine", 0.12);
      setTimeout(() => tone(659, 0.12, "sine", 0.12), 90);
      setTimeout(() => tone(784, 0.22, "sine", 0.14), 200);
      break;
    case "tap":
      tone(520, 0.05, "sine", 0.06);
      break;
  }
}

/** Call once after any user gesture to warm the audio context. */
export function unlockAudio() {
  ensureCtx();
}
