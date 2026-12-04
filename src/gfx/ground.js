// Tlo arene u pikselima: tamna podloga, mreža tačaka, oznake i žuto-crna granica.
import { WORLD } from '../config.js';
import { PAL, WORLD_COLORS as WC } from '../data/palette.js';
import { rnd, ri } from '../util/math.js';
import { prect } from './pixel.js';

const decals = [];

export function buildGround() {
  const H = WORLD.half;
  decals.length = 0;
  for (let i = 0; i < 90; i++) decals.push({ x: rnd(-H, H), y: rnd(-H, H), k: ri(0, 2), s: rnd(.7, 1.4) });
}

export function drawGround(b, V, vis) {
  const { Z, ox, oy, bw, bh } = V, H = WORLD.half;
  b.fillStyle = WC.outside; b.fillRect(0, 0, bw, bh);
  const x0 = Math.round(-H * Z + ox), y0 = Math.round(-H * Z + oy), x1 = Math.round(H * Z + ox), y1 = Math.round(H * Z + oy);
  const cx0 = Math.max(0, x0), cy0 = Math.max(0, y0), cx1 = Math.min(bw, x1), cy1 = Math.min(bh, y1);
  if (cx1 > cx0 && cy1 > cy0) { b.fillStyle = WC.inside; b.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0); }

  // mreža tačaka
  const step = 48, wx0 = Math.ceil(((cx0 - ox) / Z) / step) * step, wy0 = Math.ceil(((cy0 - oy) / Z) / step) * step;
  b.fillStyle = WC.dots;
  for (let wx = wx0; wx * Z + ox < cx1; wx += step) for (let wy = wy0; wy * Z + oy < cy1; wy += step) {
    const x = Math.round(wx * Z + ox), y = Math.round(wy * Z + oy);
    if (wx % (step * 4) === 0 && wy % (step * 4) === 0) { b.fillRect(x - 1, y, 3, 1); b.fillRect(x, y - 1, 1, 3); }
    else b.fillRect(x, y, 1, 1);
  }

  // oznake na tlu
  for (const d of decals) {
    if (!vis(d.x, d.y, 100)) continue;
    const x = d.x * Z + ox, y = d.y * Z + oy, s = d.s * Z;
    if (d.k === 0) for (let i = 0; i < 3; i++) prect(b, x + (-60 + i * 45) * s, y - 30 * s, 6 * s, 60 * s, WC.stripe);
    else if (d.k === 1) { prect(b, x - 40 * s, y - 18 * s, 80 * s, 36 * s, WC.oil); prect(b, x - 26 * s, y - 28 * s, 52 * s, 56 * s, WC.oil); prect(b, x + 22 * s, y + 8 * s, 30 * s, 22 * s, WC.oil); }
    else for (let i = -90; i < 90; i += 16) { prect(b, x + i * s, y - 10 * s, 10 * s, 4 * s, WC.track); prect(b, x + i * s, y + 14 * s, 10 * s, 4 * s, WC.track); }
  }

  // granica: žuto-crni blokovi
  const bs = 24 * Z, th = Math.max(2, Math.round(12 * Z)), n = Math.ceil(2 * H / 24);
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? PAL.y : PAL.k, p = i * bs;
    if (x0 + p + bs >= 0 && x0 + p <= bw) { prect(b, x0 + p, y0 - th, bs, th, c); prect(b, x0 + p, y1, bs, th, c); }
    if (y0 + p + bs >= 0 && y0 + p <= bh) { prect(b, x0 - th, y0 + p, th, bs, c); prect(b, x1, y0 + p, th, bs, c); }
  }
}
