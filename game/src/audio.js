// Tiny WebAudio voice for Lantern Lake: every sound is synthesized, no
// files. Created lazily on the first input so browsers stay happy.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain, freq) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.12, 900); tone(520, 0.25, 'sine', 0.05, 240); },
  splash() { noiseBurst(0.22, 0.16, 1400); },
  nibble() { tone(880, 0.07, 'sine', 0.05); },
  bite() { tone(1180, 0.12, 'triangle', 0.12, 1560); noiseBurst(0.18, 0.14, 1800); },
  hook() { tone(660, 0.14, 'triangle', 0.12, 990); },
  reelTick() { tone(1900, 0.03, 'square', 0.015); },
  surge() { tone(220, 0.3, 'sawtooth', 0.05, 150); },
  snap() { noiseBurst(0.12, 0.2, 2600); tone(1400, 0.2, 'sine', 0.08, 300); },
  slip() { tone(500, 0.3, 'sine', 0.07, 220); },
  catchJingle(rarity) {
    const base = 523 + rarity * 60;
    [0, 4, 7, 12].forEach((semi, i) => {
      setTimeout(() => tone(base * Math.pow(2, semi / 12), 0.35, 'triangle', 0.09), i * 95);
    });
  },
  buy() { tone(990, 0.1, 'triangle', 0.08); setTimeout(() => tone(1320, 0.16, 'triangle', 0.08), 80); },
  deny() { tone(200, 0.18, 'square', 0.05, 160); },
  ui() { tone(740, 0.05, 'sine', 0.04); },
};
