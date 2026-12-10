// Mali sintisajzer na Web Audio. Konkretni zvuci su u data/sounds.js, muzika u data/music.js.
import { app } from './state.js';

let AC = null, MG = null, NB = null, MB = null, mbLevel = -1; // MB: zasebna jačina za muziku (stišava se u pauzi)
const last = {};

export function initAudio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      MG = AC.createGain();
      MG.gain.value = 0.45;
      MG.connect(AC.destination);
      MB = AC.createGain();
      MB.gain.value = 0;
      MB.connect(MG);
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

// --- muzika (systems/music.js zakazuje note unapred, u tačno vreme AC sata) ---

// Trenutno vreme audio sata u sekundama, ili null dok zvuk nije pokrenut (pre prvog tastera ili klika).
export const audioNow = () => (AC ? AC.currentTime : null);

// Jačina muzike 0..1 (glatko prelazi). Menja se samo kad se vrednost promeni.
export function musicLevel(v) {
  if (!MB || v === mbLevel) return;
  mbLevel = v;
  MB.gain.setTargetAtTime(v, AC.currentTime, .2);
}

// Nota u vreme t: brzi napad, mali pad jačine, drži, pa se ugasi do kraja. cut: niskopropusni filter (mekši "limeni" zvuk),
// vib: vibrato (deo frekvencije) za duge note, f2: klizanje frekvencije (bubnjevi).
export function mnote(f, t, dur, type, vol, { cut = 0, vib = 0, f2 = 0 } = {}) {
  if (!MB) return;
  dur = Math.max(.06, dur);
  const o = AC.createOscillator(), g = AC.createGain(), a = Math.min(.025, dur * .2), rel = Math.min(.1, dur * .3);
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  const s = t + Math.max(a + .01, Math.min(dur - rel, a + .15));
  g.gain.exponentialRampToValueAtTime(vol * .65, s);
  g.gain.setValueAtTime(vol * .65, Math.max(s, t + dur - rel));
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let out = o;
  if (cut) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; o.connect(fl); out = fl; }
  out.connect(g); g.connect(MB);
  if (vib && dur > .4) { // vibrato krene posle trenutka, kao kod pravih duvača
    const l = AC.createOscillator(), lg = AC.createGain();
    l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * vib, t + .3);
    l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + .03);
  }
  o.start(t); o.stop(t + dur + .03);
}

// Šum u vreme t (doboš, činela).
export function mnoise(t, dur, vol, freq, ft = 'lowpass', f2 = 0) {
  if (!MB) return;
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = NB; s.loop = true;
  f.type = ft; f.frequency.setValueAtTime(freq, t);
  if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(MB);
  s.start(t, Math.random() * .5); s.stop(t + dur + .03);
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
