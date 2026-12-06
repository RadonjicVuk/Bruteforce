// Crtanje rivalskog magneta (systems/rival.js): njegovo polje, linije vuče i konopci oko otetih komada.
import { G, P, pile, junk, enemies } from '../core/state.js';
import { PAL } from '../data/palette.js';
import { pring } from './pixel.js';
import { isRival, rivalPile } from '../systems/rival.js';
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
export function drawRivalWorld(b, toB, Z) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const off = Math.floor(G.t * 20);
  for (const e of enemies) {
    if (e.dead || !isRival(e)) continue;
    const [ex, ey] = toB(e.x, e.y);
    pring(b, ex, ey, ((e.pr || e.r) + 6) * Z, DARK, 4, e.spin || 0);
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
