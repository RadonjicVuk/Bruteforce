// Arkadni HUD, crta se u baferu niske rezolucije pixel fontom (8/16/24 px).
import { G, P, pile, enemies } from '../core/state.js';
import { JUNK_TYPES } from '../data/junk.js';
import { PAL } from '../data/palette.js';
import { prect, ptext } from './pixel.js';

const pad = 6;
const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');

export function drawHud(b, bw, bh) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const narrow = bw < 420;

  // levo gore: zdravlje u segmentima, gomila, nosivost
  ptext(b, 'HP', pad, pad, PAL.w, 8, 'left');
  const segs = 20, sw = narrow ? 3 : 5, filled = Math.ceil(segs * Math.max(0, P.hp / P.mhp)), low = P.hp / P.mhp < .3 && Math.floor(G.t * 6) % 2;
  prect(b, pad + 19, pad - 1, segs * sw + 1, 10, PAL.k);
  for (let i = 0; i < segs; i++) prect(b, pad + 20 + i * sw, pad, sw - 1, 8, i < filled ? (low ? PAL.y : PAL.r) : PAL.d);
  if (G.god) ptext(b, 'GOD', pad + 24 + segs * sw, pad, PAL.b, 8, 'left');
  ptext(b, 'GOMILA ' + pile.length + (narrow ? '' : '  MASA ' + Math.round(G.pileMass)), pad, pad + 14, PAL.y, 8, 'left');
  const nxt = JUNK_TYPES.find(t => t.m > G.capM);
  ptext(b, 'NOSI ' + Math.floor(G.capM) + (nxt ? ' > ' + nxt.n.toUpperCase() + ' ' + nxt.m : ' SVE'), pad, pad + 26, PAL.b, 8, 'left');

  // sredina: talas
  ptext(b, 'TALAS ' + G.wave, bw / 2, pad, PAL.w, narrow ? 8 : 16);
  if (G.wState === 'fight') ptext(b, 'NEPRIJATELJA ' + (enemies.length + G.toSpawn), bw / 2, pad + (narrow ? 12 : 20), PAL.s, 8);

  // desno: vreme i ubistva
  ptext(b, clock(Math.floor(G.t)), bw - pad, pad, PAL.w, 8, 'right');
  ptext(b, 'UBIJENO ' + G.kills, bw - pad, pad + 12, PAL.s, 8, 'right');

  // bos
  const boss = enemies.find(e => e.t.boss);
  if (boss) {
    const w = Math.min(260, bw * .6), x = bw / 2 - w / 2, y = pad + 34;
    prect(b, x - 1, y - 1, w + 2, 8, PAL.k); prect(b, x, y, w, 6, PAL.R); prect(b, x, y, w * Math.max(0, boss.hp / boss.mhp), 6, PAL.r);
    ptext(b, boss.t.name || 'BOS', bw / 2, y + 10, PAL.w, 8);
  }

  // dole: ispaljivanje, treperi dok ga prvi put ne iskoristiš
  if (pile.length >= 5 && (G.firstFire || Math.floor(G.t * 3) % 2)) {
    const ready = G.fireCd <= 0;
    ptext(b, (narrow ? 'ISPALI ' : 'DESNI KLIK / SPACE: ISPALI ') + pile.length, bw / 2, bh - 16, ready ? (G.firstFire ? PAL.s : PAL.w) : PAL.d, 8);
  }

  // veliki natpis, treperi pred kraj
  if (G.ban) {
    const bn = G.ban;
    if (!(bn.t < .4 && Math.floor(bn.t * 16) % 2)) ptext(b, bn.txt, bw / 2, Math.round(bh * .28), bn.col, bw >= 520 ? 24 : 16);
  }
}
