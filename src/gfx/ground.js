// Tlo arene: skoro crno, retka mreža tačaka, sitni opiljci i isprekidana žuta granica.
import { WORLD } from '../config.js';
import { PAL, WORLD_COLORS as WC } from '../data/palette.js';
import { rnd, ri } from '../util/math.js';

const debris = [];

export function buildGround() {
  const H = WORLD.half;
  debris.length = 0;
  for (let i = 0; i < 700; i++) debris.push({ x: rnd(-H, H), y: rnd(-H, H), w: ri(1, 2) });
}

export function drawGround(b, V, vis) {
  const { Z, ox, oy, bw, bh } = V, H = WORLD.half;
  b.fillStyle = WC.outside; b.fillRect(0, 0, bw, bh);
  const x0 = Math.round(-H * Z + ox), y0 = Math.round(-H * Z + oy), x1 = Math.round(H * Z + ox), y1 = Math.round(H * Z + oy);
  const cx0 = Math.max(0, x0), cy0 = Math.max(0, y0), cx1 = Math.min(bw, x1), cy1 = Math.min(bh, y1);
  if (cx1 > cx0 && cy1 > cy0) { b.fillStyle = WC.inside; b.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0); }

  // mreža tačaka na svakih 32 jedinice, krstić na svakih 128
  const step = 32, wx0 = Math.ceil(((cx0 - ox) / Z) / step) * step, wy0 = Math.ceil(((cy0 - oy) / Z) / step) * step;
  b.fillStyle = WC.dots;
  for (let wx = wx0; wx * Z + ox < cx1; wx += step) for (let wy = wy0; wy * Z + oy < cy1; wy += step) {
    const x = Math.round(wx * Z + ox), y = Math.round(wy * Z + oy);
    if (wx % (step * 4) === 0 && wy % (step * 4) === 0) { b.fillRect(x - 1, y, 3, 1); b.fillRect(x, y - 1, 1, 3); }
    else b.fillRect(x, y, 1, 1);
  }

  // opiljci
  b.fillStyle = WC.debris;
  for (const d of debris) if (vis(d.x, d.y, 4)) b.fillRect(Math.round(d.x * Z + ox), Math.round(d.y * Z + oy), d.w, 1);

  // granica: isprekidana žuta linija od 1 piksela, crte od 4 piksela
  b.fillStyle = PAL.y;
  for (let x = x0; x <= x1; x += 8) if (x >= -4 && x <= bw) { b.fillRect(x, y0 - 1, 4, 1); b.fillRect(x, y1, 4, 1); }
  for (let y = y0; y <= y1; y += 8) if (y >= -4 && y <= bh) { b.fillRect(x0 - 1, y, 1, 4); b.fillRect(x1, y, 1, 4); }
}
