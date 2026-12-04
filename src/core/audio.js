// Mali sintisajzer na Web Audio. Konkretni zvuci su u data/sounds.js.
import { app } from './state.js';

let AC = null, MG = null, NB = null;
const last = {};

export function initAudio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      MG = AC.createGain();
      MG.gain.value = 0.45;
      MG.connect(AC.destination);
      NB = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const d = NB.getChannelData(0);
      let v = 0;
      for (let i = 0; i < d.length; i++) { if (i % 6 === 0) v = Math.random() * 2 - 1; d[i] = v; } // krckav 8-bit šum
    } catch (e) { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume().catch(() => {});
}

// Ograničava koliko često se isti zvuk pušta (ms).
export function thr(k, ms) {
  const n = performance.now();
  if (last[k] && n - last[k] < ms) return false;
  last[k] = n;
  return true;
}

export function tone(f, dur, type, vol, f2, delay) {
  if (!AC || app.muted) return;
  const t = AC.currentTime + (delay || 0), o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(MG);
  o.start(t); o.stop(t + dur + 0.03);
}

export function nz(dur, vol, freq, ft, f2) {
  if (!AC || app.muted) return;
  const t = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NB; s.loop = true;
  f.type = ft || 'lowpass';
  f.frequency.setValueAtTime(freq, t);
  if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(MG);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
}
