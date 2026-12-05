// Arkadni HUD u baferu niske rezolucije, bitmap fontom 3x5 (gfx/font.js).
import { G, P, pile, enemies, hand } from '../core/state.js';
import { ENERGY, HAND } from '../config.js';
import { GESTURES } from '../data/gestures.js';
import { PAL } from '../data/palette.js';
import { prect } from './pixel.js';
import { btext, textWidth } from './font.js';

const pad = 4;
const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');

export function drawHud(b, bw, bh) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const narrow = bw < 260;

  // levo gore: zdravlje u segmentima, gomila, nosivost
  btext(b, 'HP', pad, pad, PAL.w);
  const segs = 16, filled = Math.ceil(segs * Math.max(0, P.hp / P.mhp)), low = P.hp / P.mhp < .3 && Math.floor(G.t * 6) % 2;
  for (let i = 0; i < segs; i++) prect(b, pad + 10 + i * 3, pad, 2, 5, i < filled ? (low ? PAL.y : PAL.r) : PAL.d);
  btext(b, Math.ceil(Math.max(0, P.hp)) + '/' + P.mhp, pad + 12 + segs * 3, pad, PAL.S);
  if (G.god) btext(b, 'GOD', pad + 36 + segs * 3, pad, PAL.b);
  // energija za super moć: puni se ubistvima, treperi kad je puna
  const ef = Math.min(1, G.energy / ENERGY.max), full = ef >= 1;
  btext(b, 'EN', pad, pad + 7, PAL.w);
  for (let i = 0; i < segs; i++) prect(b, pad + 10 + i * 3, pad + 7, 2, 5, i < Math.floor(segs * ef) ? (full && Math.floor(G.t * 6) % 2 ? PAL.w : PAL.b) : PAL.d);
  if (full) btext(b, hand.on ? 'ZNAK V!' : 'Q: SUPER!', pad + 12 + segs * 3, pad + 7, PAL.b);
  btext(b, 'GOMILA ' + pile.length + '/' + G.capN, pad, pad + 14, pile.length >= G.capN ? PAL.r : PAL.y);
  btext(b, 'MASA ' + Math.round(G.pileMass) + '/' + G.capM, pad, pad + 21, PAL.b);

  // sredina: talas
  btext(b, 'TALAS ' + G.wave, bw / 2, pad, PAL.w, narrow ? 1 : 2, 'center', PAL.R);
  if (G.wState === 'fight') btext(b, 'NEPRIJATELJA ' + (enemies.length + G.toSpawn), bw / 2, pad + (narrow ? 8 : 13), PAL.S, 1, 'center');

  // desno: vreme i ubistva
  btext(b, clock(Math.floor(G.t)), bw - pad, pad, PAL.w, 1, 'right');
  btext(b, 'UBIJENO ' + G.kills, bw - pad, pad + 8, PAL.S, 1, 'right');

  // bos
  const boss = enemies.find(e => e.t.boss);
  if (boss) {
    const w = Math.round(Math.min(160, bw * .5)), x = Math.round(bw / 2 - w / 2), y = pad + 22;
    prect(b, x, y, w, 3, PAL.R); prect(b, x, y, w * Math.max(0, boss.hp / boss.mhp), 3, PAL.r);
    btext(b, boss.t.name || 'BOS', bw / 2, y + 6, PAL.o, 1, 'center');
  }

  // dole: ispaljivanje, treperi dok ga prvi put ne iskoristiš
  if (pile.length >= 1 && (G.firstFire || Math.floor(G.t * 3) % 2)) {
    const ready = G.fireCd <= 0;
    btext(b, (narrow || hand.on ? 'ISPALI ' : 'DESNI KLIK / SPACE: ISPALI ') + pile.length, bw / 2, bh - 9, ready ? (G.firstFire ? PAL.S : PAL.w) : PAL.d, 1, 'center');
  }

  // veliki natpis, treperi pred kraj
  if (G.ban) {
    const bn = G.ban, k = textWidth(bn.txt, 3) < bw - 8 ? 3 : 2;
    if (!(bn.t < .4 && Math.floor(bn.t * 16) % 2)) btext(b, bn.txt, bw / 2, Math.round(bh * .3), bn.col, k, 'center', PAL.d);
  }
}

// Mali prikaz kamere u donjem desnom uglu: pikselizovan snimak, tačke šake i ime pokreta.
export function drawHandPreview(b, bw, bh) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const w = 48, h = 36, x = bw - w - pad, y = bh - h - pad - 7;
  if (!hand.on) {
    btext(b, hand.status || 'F: KAMERA', bw - pad, bh - 9, hand.status ? PAL.o : PAL.d, 1, 'right');
    return;
  }
  const v = hand.video;
  if (v && v.readyState >= 2) { b.setTransform(-1, 0, 0, 1, x + w, y); b.drawImage(v, 0, 0, w, h); b.setTransform(1, 0, 0, 1, 0, 0); }
  prect(b, x - 1, y - 1, w + 2, 1, PAL.B); prect(b, x - 1, y + h, w + 2, 1, PAL.B);
  prect(b, x - 1, y, 1, h, PAL.B); prect(b, x + w, y, 1, h, PAL.B);
  const col = hand.gesture === 'open' ? PAL.y : hand.gesture === 'fist' ? PAL.b : hand.gesture === 'peace' ? PAL.o : PAL.w;
  if (hand.lm) for (const p of hand.lm) prect(b, x + (1 - p.x) * w, y + p.y * h, 1, 1, col);
  // centar nišana (centar džojstika ili centar kadra) i linija u pravcu nišana
  const st = hand.stick, joy = HAND.aimMode === 'joystick';
  if (joy && !st.on) { const g = GESTURES.find(q => q.k === hand.gesture); btext(b, !hand.seen ? 'NEMA RUKE' : g ? g.n : '...', x + w, bh - 9, hand.seen ? col : PAL.S, 1, 'right'); return; }
  const cx = joy ? x + st.x * w : x + w / 2, cy = joy ? y + st.y * h : y + h / 2;
  prect(b, cx - 1, cy, 3, 1, PAL.S); prect(b, cx, cy - 1, 1, 3, PAL.S);
  for (let i = 3; i < 14; i += 2) prect(b, cx + Math.cos(P.face) * i, cy + Math.sin(P.face) * i, 1, 1, PAL.y);
  const g = GESTURES.find(q => q.k === hand.gesture);
  btext(b, !hand.seen ? 'NEMA RUKE' : g ? g.n : '...', x + w, bh - 9, hand.seen ? col : PAL.S, 1, 'right');
}
