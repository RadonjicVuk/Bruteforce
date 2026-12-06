// Crtanje rivalskog magneta (systems/rival.js): njegovo polje, linije vuče, konopci oko otetih komada,
// punjenje njegove supernove, sudar dve supernove i HUD ispod trake bosa.
import { G, P, pile, junk, enemies, hand } from '../core/state.js';
import { RIVAL } from '../config.js';
import { PAL } from '../data/palette.js';
import { prect, pring, pline } from './pixel.js';
import { btext, textWidth } from './font.js';
import { isRival, rivalPile, rivalMass, playerMass } from '../systems/rival.js';
import { TAU } from '../util/math.js';
import { drawItem } from './entities.js';

const DARK = '#3b1466', MID = '#7a1fa8';

// Isprekidana linija od (x0,y0) do (x1,y1); off pomera tačke da "teku".
function dots(b, x0, y0, x1, y1, gap, off, col) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy);
  if (L < 1) return;
  b.fillStyle = col;
  for (let s = off % gap; s < L; s += gap) b.fillRect(Math.round(x0 + dx * s / L), Math.round(y0 + dy * s / L), 1, 1);
}

// Ispod neprijatelja: polje, linije vuče i konopci.
export function drawRivalWorld(b, bw, bh, toB, Z) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const off = Math.floor(G.t * 20);
  for (const e of enemies) {
    if (e.dead || !isRival(e)) continue;
    const [ex, ey] = toB(e.x, e.y);
    if (e.nova) { // punjenje: tama, prstenovi se skupljaju ka njemu
      const f = Math.min(1, e.nova.t / RIVAL.novaCharge);
      b.fillStyle = 'rgba(20,0,30,' + (f * .35).toFixed(2) + ')'; b.fillRect(0, 0, bw, bh);
      for (let k = 0; k < 3; k++) { const q = (e.nova.t * .8 + k / 3) % 1, R = (1 - q) * RIVAL.novaRadius * Z; pring(b, ex, ey, R, k % 2 ? PAL.p : MID, 3, e.nova.t * 2); }
    }
    pring(b, ex, ey, ((e.pr || e.r) + 6) * Z, e.nova && Math.floor(G.t * 8) % 2 ? PAL.p : DARK, 4, e.spin || 0);
    for (const it of junk) if (it.st === 0 && it.hv === 3) { const [x, y] = toB(it.x, it.y); dots(b, x, y, ex, ey, 4, off, MID); }
    // konopac: tvoj komad koji on vuče (crta se od komada do njega, gušće i svetlije što je bliže otimanju)
    for (const it of pile) if (it.tug > .03) {
      const [x, y] = toB(it.x, it.y), hot = it.tug > .6 && Math.floor(G.t * 12) % 2;
      dots(b, x, y, ex, ey, it.tug > .5 ? 2 : 3, off, hot ? PAL.w : PAL.p);
      pring(b, x, y, (it.r + 3) * Z, hot ? PAL.w : PAL.p, 2, G.t * 6);
    }
    // ... i njegov komad koji ti vučeš
    const [px, py] = toB(P.x, P.y);
    for (const it of rivalPile(e)) if (it.tug < -.03) {
      const [x, y] = toB(it.x, it.y), hot = it.tug < -.6 && Math.floor(G.t * 12) % 2;
      dots(b, x, y, px, py, it.tug < -.5 ? 2 : 3, off, hot ? PAL.w : PAL.b);
      pring(b, x, y, (it.r + 3) * Z, hot ? PAL.w : PAL.b, 2, -G.t * 6);
    }
  }
}

// Njegova gomila se crta preko njega (inače bi je sakrio veliki sprajt).
export function drawRivalPile(b, V, vis) {
  for (const it of junk) if (it.st === 3 && vis(it.x, it.y, it.r * 2)) drawItem(b, it, V);
  b.setTransform(1, 0, 0, 1, 0, 0);
}

// Bačeni komadi rivala imaju ljubičast trag (crta se pre samog komada).
export function foeTrail(b, it, x, y, Z) {
  if (!it.foe) return false;
  b.fillStyle = PAL.p;
  for (let k = 1; k < 4; k++) b.fillRect(Math.round(x - it.vx * .014 * k * Z), Math.round(y - it.vy * .014 * k * Z), 1, 1);
  return true;
}

// Sudar dve supernova: dva zraka se sreću, pa jači gura tačku sudara do slabijeg.
export function drawRivalClash(b, bw, bh, toB) {
  const c = G.clash; if (!c) return;
  b.setTransform(1, 0, 0, 1, 0, 0);
  const [x0, y0] = toB(c.x0, c.y0), [x1, y1] = toB(c.x1, c.y1);
  const tot = c.my + c.his || 1, start = c.my / tot * .5 + .25; // početna tačka sudara: veća gomila je već dalje gurnula
  const push = Math.min(1, c.t / (RIVAL.clashShow * .55)), m = start + ((c.win ? 1 : 0) - start) * push * push;
  const mx = x0 + (x1 - x0) * m, my = y0 + (y1 - y0) * m, j = () => Math.round(Math.random() * 4 - 2);
  for (let k = -2; k <= 2; k++) { // dva debela zraka
    pline(b, x0, y0 + k, mx + j(), my + k + j(), Math.abs(k) < 1 ? PAL.w : k % 2 ? PAL.b : PAL.y);
    pline(b, x1, y1 + k, mx + j(), my + k + j(), Math.abs(k) < 1 ? PAL.w : k % 2 ? PAL.p : MID);
  }
  const g = 6 + Math.round(Math.sin(c.t * 40) * 2) + (push >= 1 ? 6 : 0);
  prect(b, mx - g / 2, my - g / 2, g, g, PAL.w);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + c.t * 9, r = g + (c.t * 120 + i * 7) % 30; prect(b, mx + Math.cos(a) * r, my + Math.sin(a) * r, 2, 2, i % 2 ? PAL.y : PAL.p); }
  // TI 47 VS 38 ON: brojke udaraju na sredini ekrana
  const k = Math.max(2, Math.min(4, Math.floor(bw / 90))), y = Math.round(bh * .66);
  const a = String(c.my), z = String(c.his), vs = ' VS ', w = textWidth(a + vs + z, k), x = Math.round(bw / 2 - w / 2);
  if (c.t > RIVAL.clashShow - .3 && Math.floor(c.t * 16) % 2) return;
  btext(b, a, x, y, c.win ? PAL.b : PAL.S, k, 'left', PAL.d);
  btext(b, vs, x + textWidth(a + ' ', k) - k * 4, y, PAL.w, k, 'left', PAL.d);
  btext(b, z, x + textWidth(a + vs, k) + k, y, c.win ? PAL.S : PAL.p, k, 'left', PAL.d);
}

// HUD (bafer niske rezolucije) ispod trake bosa: masa njegove gomile, a dok puni supernovu, poređenje gomila.
export function drawRivalHud(b, boss, bw, y) {
  if (!isRival(boss)) return;
  const his = Math.round(rivalMass(boss));
  if (!boss.nova) { btext(b, 'NJEGOVA GOMILA ' + his, bw / 2, y, PAL.p, 1, 'center'); return; }
  const mine = Math.round(playerMass()), lead = mine >= his, f = Math.min(1, boss.nova.t / RIVAL.novaCharge);
  const w = Math.round(Math.min(120, bw * .4));
  prect(b, bw / 2 - w / 2, y, w, 2, PAL.d); prect(b, bw / 2 - w / 2, y, w * f, 2, Math.floor(G.t * 8) % 2 ? PAL.p : PAL.w);
  if (Math.floor(G.t * 3) % 2) btext(b, hand.on ? 'DVOBOJ! DVE PESNICE!' : 'DVOBOJ! Q: SUPER!', bw / 2, y + 4, PAL.y, 1, 'center');
  btext(b, 'TI ' + mine + '  ·  ON ' + his, bw / 2, y + 11, lead ? PAL.b : PAL.p, 1, 'center');
}
