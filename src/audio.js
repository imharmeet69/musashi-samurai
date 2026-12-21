let ctx = null;
let muted = false;

function ensureContext() {
  if (muted) return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function noiseBurst(c, duration, freqStart, freqEnd, gainPeak, type = 'bandpass') {
  const bufferSize = Math.max(1, Math.floor(c.sampleRate * duration));
  const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

  const src = c.createBufferSource();
  src.buffer = buffer;

  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freqStart, c.currentTime);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), c.currentTime + duration);

  const gain = c.createGain();
  gain.gain.setValueAtTime(0.001, c.currentTime);
  gain.gain.linearRampToValueAtTime(gainPeak, c.currentTime + duration * 0.15);
  gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(c.destination);
  src.start();
}

function tone(c, freqStart, freqEnd, duration, gainPeak, oscType = 'sine', delay = 0) {
  const t = c.currentTime + delay;
  const osc = c.createOscillator();
  osc.type = oscType;
  osc.frequency.setValueAtTime(freqStart, t);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t + duration);
  }
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + Math.min(0.02, duration * 0.2));
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);

  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export const sound = {
  unlock() {
    ensureContext();
  },
  isMuted() {
    return muted;
  },
  setMuted(val) {
    muted = !!val;
    if (muted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  },
  speak(speaker, text) {
    if (muted || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const s = speaker.toLowerCase();
      if (s.includes('kuroda')) {
        utter.pitch = 0.62;
        utter.rate = 0.86;
      } else if (s.includes('smith')) {
        utter.pitch = 0.78;
        utter.rate = 0.92;
      } else if (s.includes('ashigaru') || s.includes('samurai') || s.includes('patrol')) {
        utter.pitch = 1.08;
        utter.rate = 1.12;
      } else {
        utter.pitch = 0.86;
        utter.rate = 0.95;
      }
      utter.volume = 0.85;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis errors on restricted browsers
    }
  },
  alertShout() {
    const c = ensureContext();
    if (!c) return;
    // Quick warning drum/horn cue before the voice line
    tone(c, 320, 480, 0.14, 0.15, 'triangle');
    tone(c, 180, 140, 0.24, 0.18, 'sawtooth', 0.08);
  },
  swing(heavy = false) {
    const c = ensureContext();
    if (!c) return;
    noiseBurst(c, heavy ? 0.26 : 0.15, heavy ? 620 : 1100, heavy ? 160 : 280, heavy ? 0.22 : 0.14);
  },
  hit(heavy = false) {
    const c = ensureContext();
    if (!c) return;
    tone(c, heavy ? 150 : 190, 48, heavy ? 0.2 : 0.12, heavy ? 0.28 : 0.18, 'triangle');
    noiseBurst(c, 0.09, 2200, 600, heavy ? 0.2 : 0.12, 'highpass');
  },
  parry() {
    const c = ensureContext();
    if (!c) return;
    tone(c, 1680, 1480, 0.42, 0.2, 'sine');
    tone(c, 2520, 2240, 0.34, 0.11, 'triangle', 0.01);
  },
  block() {
    const c = ensureContext();
    if (!c) return;
    tone(c, 520, 240, 0.14, 0.18, 'square');
  },
  hurt() {
    const c = ensureContext();
    if (!c) return;
    tone(c, 130, 52, 0.22, 0.26, 'sawtooth');
  },
  heal() {
    const c = ensureContext();
    if (!c) return;
    tone(c, 440, 440, 0.28, 0.1, 'sine', 0);
    tone(c, 554, 554, 0.32, 0.1, 'sine', 0.08);
    tone(c, 659, 659, 0.42, 0.11, 'sine', 0.16);
  },
  oil() {
    const c = ensureContext();
    if (!c) return;
    noiseBurst(c, 0.28, 3200, 1200, 0.1, 'bandpass');
    tone(c, 880, 1320, 0.36, 0.09, 'sine', 0.06);
  },
  pickup() {
    const c = ensureContext();
    if (!c) return;
    tone(c, 587, 880, 0.18, 0.11, 'triangle');
  },
  forge() {
    const c = ensureContext();
    if (!c) return;
    tone(c, 980, 920, 0.35, 0.16, 'square');
    tone(c, 1960, 1840, 0.45, 0.1, 'sine', 0.01);
  },
  bossEngaged() {
    const c = ensureContext();
    if (!c) return;
    // Deep taiko war drum boom
    tone(c, 92, 42, 0.65, 0.38, 'sine', 0);
    tone(c, 86, 38, 0.72, 0.32, 'triangle', 0.35);
  },
  victory() {
    const c = ensureContext();
    if (!c) return;
    tone(c, 293.6, 293.6, 0.65, 0.14, 'triangle', 0);
    tone(c, 369.9, 369.9, 0.65, 0.14, 'triangle', 0.14);
    tone(c, 440, 440, 0.9, 0.16, 'triangle', 0.28);
    tone(c, 587.3, 587.3, 1.1, 0.14, 'sine', 0.44);
  },
};
