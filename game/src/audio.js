// audio.js — tiny WebAudio synth: card slides, chimes, thuds, and the win
// flourish. No audio files; every sound is a few oscillators. M toggles mute.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12, slideTo = null) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

const SUIT_PITCH = { tide: 392, ember: 523, gale: 659, stone: 330 };

export const sfx = {
  playCard(suit) {
    tone(SUIT_PITCH[suit] || 440, 0, 0.18, 'triangle', 0.14, (SUIT_PITCH[suit] || 440) * 1.5);
    tone(1400, 0, 0.05, 'sine', 0.03); // paper snap
  },
  damage(big) {
    tone(big ? 110 : 160, 0, 0.28, 'sawtooth', 0.10, 55);
    tone(70, 0, 0.32, 'sine', 0.16, 45);
  },
  shield() {
    tone(880, 0, 0.22, 'sine', 0.08);
    tone(1318, 0.05, 0.26, 'sine', 0.06);
  },
  heal() {
    [523, 659, 784].forEach((f, i) => tone(f, i * 0.07, 0.24, 'sine', 0.08));
  },
  counter() {
    tone(1046, 0, 0.16, 'square', 0.05);
    tone(1568, 0.06, 0.22, 'square', 0.05);
  },
  denied() {
    tone(196, 0, 0.14, 'square', 0.06, 147);
  },
  turn() {
    tone(440, 0, 0.12, 'triangle', 0.08);
    tone(587, 0.08, 0.16, 'triangle', 0.08);
  },
  win() {
    [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.11, 0.5, 'triangle', 0.11));
  },
  lose() {
    [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.45, 'sine', 0.11));
  },
};
