// Muzika kroz celu igru: bira pesmu iz data/music.js po stanju igre i zakazuje note malo unapred na audio satu
// (tačan ritam i kad frejm kasni). Zove se svaki frejm iz core/loop.js sa stvarnim vremenom (usporenje je ne razvlači).
//   početna i uvod → menu · talas → battle (ubrzava sa brojem neprijatelja) · bos živ → boss
//   kraj talasa, izbor nadogradnje, uputstvo → calm · poraz → over · pauza: ista pesma, tiše
import { app, G, enemies } from '../core/state.js';
import { MUSIC } from '../config.js';
import { TRACKS, DRUMS } from '../data/music.js';
import { audioNow, musicLevel, mnote } from '../core/audio.js';

const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// 'Bb3' → frekvencija u Hz (0 ako nije nota).
export function noteFreq(s, shift = 0) {
  const m = /^([A-G])([#b]?)(\d)$/.exec(s);
  if (!m) return 0;
  const midi = 12 * (+m[3] + 1) + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + shift;
  return 440 * 2 ** ((midi - 69) / 12);
}

// Glas → niz po šesnaestinama: [frekvencija, trajanje u šesnaestinama] tamo gde nota počinje, inače null.
export function parseVoice(str, shift = 0) {
  const tk = str.trim().split(/\s+/), ev = new Array(tk.length).fill(null);
  for (let i = 0; i < tk.length; i++) {
    if (tk[i] === '-' || tk[i] === '.') continue;
    const f = noteFreq(tk[i], shift);
    if (!f) throw new Error('muzika: nepoznata nota "' + tk[i] + '"');
    let d = 1; while (tk[i + d] === '-') d++;
    ev[i] = [f, d];
  }
  return ev;
}

const cache = {};
export function parseTrack(k) {
  if (cache[k]) return cache[k];
  const t = TRACKS[k];
  return (cache[k] = { ...t, steps: t.bars * 16, ev: t.voices.map(v => parseVoice(v.notes, v.shift || 0)), dr: (t.drums || '').replace(/\s/g, '') });
}

// Koja pesma treba da svira sada.
export function pickTrack() {
  const m = app.mode;
  if (m === 'boot' || m === 'menu') return 'menu';
  if (m === 'over') return 'over';
  if (m === 'pick' || m === 'tip') return 'calm';
  if (G.wState !== 'fight') return 'calm';
  return enemies.some(e => e.t.boss && !e.dead) ? 'boss' : 'battle';
}

let curK = null, step = 0, nextT = 0, done = false;

export function updateMusic() {
  const now = audioNow();
  if (now === null) return; // zvuk još nije pokrenut (čeka prvi taster ili klik)
  musicLevel(app.muted ? 0 : app.mode === 'pause' ? MUSIC.volume * MUSIC.pauseVol : MUSIC.volume);
  const k = pickTrack();
  if (k !== curK) { // nova pesma kreće od početka, odmah posle već zakazanih nota
    curK = k; step = 0; done = false;
    nextT = Math.max(nextT, now + .05) + (TRACKS[k].delay || 0);
  }
  if (done) return;
  const tr = parseTrack(curK);
  if (nextT < now - .25) nextT = now + .05; // kartica je bila u pozadini: ne sviraj sve propuštene note odjednom
  const rush = tr.rush ? 1 + Math.min(MUSIC.rushMax, enemies.length * MUSIC.rushPerEnemy) : 1;
  const sd = 60 / (tr.bpm * rush) / 4; // trajanje šesnaestine
  while (nextT < now + MUSIC.lookahead) {
    tr.voices.forEach((v, i) => { const e = tr.ev[i][step]; if (e) mnote(e[0], nextT, e[1] * sd * .95, v.wave, v.vol, v); });
    const d = DRUMS[tr.dr[step]]; if (d) d(nextT);
    nextT += sd;
    if (++step >= tr.steps) { step = 0; if (!tr.loop) { done = true; break; } }
  }
}
