// World-anchored pixel-art hangar deck. Repeated tile, no screen-space sliding.
// Izgled zavisi od izabrane mape (data/maps.js): pod se prefarba po svetlini u boje mape, trake upozorenja
// dobiju boje mape, a na sletnoj platformi je natpis mape.
import { WORLD, RETRO } from '../config.js';
import { selectedMap } from '../systems/maps.js';
import { MAPS } from '../data/maps.js';
import { canvas } from './pixel.js';
import { btext } from './font.js';
import { DECO } from './mapdeco.js';
import { drawSpace, drawFloorFx } from './floorfx.js';

let floor = null;
const tiles = {}; // ključ mape → pod (canvas) u bojama mape

export function buildGround() {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => { floor = img; for (const m of MAPS) tiles[m.k] = themeTile(img, m); resolve(); };
    img.onerror = () => { console.warn('Hangar floor missing; using deck fallback.'); resolve(); };
    img.src = 'assets/backgrounds/hangar_floor.png';
  });
}

const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = (r, g, b) => r * .3 + g * .59 + b * .11;
const isStripe = (r, g, b) => r - b > 25 && r >= g; // trake upozorenja: prigušeno žute (98,84,58), a ostatak poda je plavkast

// Pod u bojama mape: svaka boja originala ide na mesto u ramp-i po svojoj svetlini (tamno → tamno, svetlo → svetlo).
// Žuti pikseli traka idu u stripe[0], a tamni pikseli u redovima sa trakama u stripe[1], pa trake ostanu prugaste.
function themeTile(img, m) {
  const c = canvas(img.width, img.height), g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  if (!m.ramp) return c;
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width;
  let lo = 255, hi = 0;
  for (let i = 0; i < d.length; i += 4) if (!isStripe(d[i], d[i + 1], d[i + 2])) { const l = lum(d[i], d[i + 1], d[i + 2]); lo = Math.min(lo, l); hi = Math.max(hi, l); }
  const stripeRow = [];
  for (let y = 0; y < c.height; y++) {
    let n = 0;
    for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (isStripe(d[i], d[i + 1], d[i + 2])) n++; }
    stripeRow[y] = n > W * .2;
  }
  const R = m.ramp.map(hex), S = (m.stripe || []).map(hex);
  const ramp = t => { const f = Math.min(.999, Math.max(0, t)) * (R.length - 1), i = Math.floor(f), u = f - i; return R[i].map((v, k) => v + (R[i + 1][k] - v) * u); };
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], y = (i / 4 / W) | 0;
    let q;
    if (S[0] && isStripe(r, gg, b)) q = S[0];
    else if (S[1] && stripeRow[y] && lum(r, gg, b) < 60) q = S[1];
    else q = ramp((lum(r, gg, b) - lo) / (hi - lo || 1));
    d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2];
  }
  g.putImageData(im, 0, 0);
  if (DECO[m.deco]) DECO[m.deco].bake(g, m); // motiv firme (gfx/mapdeco.js)
  if (m.mark) { // natpis farbom na sletnoj platformi, ispod krstića u sredini
    g.globalAlpha = .8;
    btext(g, m.mark, W >> 1, 154, m.markCol || '#ffffff', 3, 'center', '#000000');
    g.globalAlpha = 1;
  }
  return c;
}

// Isečak poda mape za pregled u prodavnici (oko sletne platforme).
export function mapPreview(m, cv) {
  const t = tiles[m.k], g = cv.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = m.outside; g.fillRect(0, 0, cv.width, cv.height);
  if (t) g.drawImage(t, (t.width - cv.width) >> 1, (t.height - cv.height) >> 1, cv.width, cv.height, 0, 0, cv.width, cv.height);
}

export function drawGround(b, V) {
  const { Z, ox, oy, bw, bh } = V, H = WORLD.half, m = selectedMap(), tile = tiles[m.k] || floor;
  const deco = tiles[m.k] && DECO[m.deco], t = performance.now() / 1000; // animacije teku i iza menija
  if (m.plain) { b.fillStyle = m.outside; b.fillRect(0, 0, bw, bh); } // stara mapa: obična pozadina
  else drawSpace(b, V, m, t); // van arene: zvezde sa paralaksom
  const x0 = Math.round(-H * Z + ox), y0 = Math.round(-H * Z + oy), x1 = Math.round(H * Z + ox), y1 = Math.round(H * Z + oy);
  const cx0 = Math.max(0, x0), cy0 = Math.max(0, y0), cx1 = Math.min(bw, x1), cy1 = Math.min(bh, y1);
  if (cx1 > cx0 && cy1 > cy0) {
    b.fillStyle = m.ramp ? m.ramp[1] : '#293847'; b.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    if (tile) {
      const tw = tile.width * RETRO.unitsPerPx, th = tile.height * RETRO.unitsPerPx;
      // Center the landing pad at the starting position; tile stays fixed as the camera pans and zooms.
      const ax = -tw / 2, ay = -th / 2;
      const wx0 = ax + Math.floor(((cx0 - ox) / Z - ax) / tw) * tw;
      const wy0 = ay + Math.floor(((cy0 - oy) / Z - ay) / th) * th;
      b.save(); b.beginPath(); b.rect(cx0, cy0, cx1-cx0, cy1-cy0); b.clip();
      b.imageSmoothingEnabled = false;
      for (let wx = wx0; wx * Z + ox < cx1; wx += tw) {
        const x = Math.round(wx*Z+ox), w = Math.round((wx+tw)*Z+ox)-x;
        for (let wy = wy0; wy * Z + oy < cy1; wy += th) {
          const y = Math.round(wy*Z+oy), h = Math.round((wy+th)*Z+oy)-y;
          b.drawImage(tile,x,y,w,h);
          if (deco) { b.setTransform(w / tile.width, 0, 0, h / tile.height, x, y); deco.anim(b, t, m); b.setTransform(1, 0, 0, 1, 0, 0); }
        }
      }
      if (!m.plain) drawFloorFx(b, V, m, t); // živ pod: trag, talasi od ubistava, kombo
      b.restore();
    }
  }
  if (m.plain) { // stara mapa: obična isprekidana ivica arene (bez promene sudara)
    b.fillStyle = m.border;
    for (let x = x0 - 8; x <= x1; x += 8) if (x >= Math.max(-4, x0 - 4) && x <= Math.min(bw, x1)) { b.fillRect(x, y0 - 1, 4, 1); b.fillRect(x1 - (x - x0) - 3, y1, 4, 1); }
    for (let y = y0 - 8; y <= y1; y += 8) if (y >= Math.max(-4, y0 - 4) && y <= Math.min(bh, y1)) { b.fillRect(x1, y, 1, 4); b.fillRect(x0 - 1, y1 - (y - y0) - 3, 1, 4); }
    return;
  }
  // Ivica arene (bez promene sudara): neonski zid od 2 piksela i lampice koje jure ukrug u bojama mape.
  const C = m.fx || ['#ff3cf0', '#2cf0ff', '#ffe02c', '#3cf04a'];
  b.globalAlpha = .35 + .15 * Math.sin(t * 3); b.fillStyle = m.border;
  b.fillRect(x0 - 3, y0 - 3, x1 - x0 + 6, 2); b.fillRect(x0 - 3, y1 + 1, x1 - x0 + 6, 2);
  b.fillRect(x0 - 3, y0 - 1, 2, y1 - y0 + 2); b.fillRect(x1 + 1, y0 - 1, 2, y1 - y0 + 2);
  b.globalAlpha = 1;
  const sh = Math.floor(t * 12) % 8, ci = Math.floor(t * 2);
  const lamp = (x, y, i) => { if (x < -2 || y < -2 || x > bw || y > bh) return; b.fillStyle = C[(i + ci) % C.length]; b.fillRect(x, y, 2, 2); };
  for (let x = x0 + sh - 8, i = 0; x <= x1; x += 8, i++) { lamp(x, y0 - 3, i >> 2); lamp(x1 - (x - x0), y1 + 1, i >> 2); }
  for (let y = y0 + sh - 8, i = 0; y <= y1; y += 8, i++) { lamp(x1 + 1, y, i >> 2); lamp(x0 - 3, y1 - (y - y0), i >> 2); }
}
