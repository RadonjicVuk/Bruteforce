// Alati za pixel art: mreže u sliku, svođenje na paletu, obris, crtanje kockicama u baferu.
import { PAL, QUANT } from '../data/palette.js';
import { TAU } from '../util/math.js';

export const FONT = '"Press Start 2P"';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const QRGB = QUANT.map(hex);
function nearest(r, g, b) {
  let best = QRGB[0], bd = Infinity;
  for (const c of QRGB) { const d = (c[0] - r) ** 2 * .3 + (c[1] - g) ** 2 * .59 + (c[2] - b) ** 2 * .11; if (d < bd) { bd = d; best = c; } }
  return best;
}

// Vektorski crtež → pravi pixel art: tvrde ivice, boje iz palete, obris od 1 piksela.
export function pixelize(c, outline = true) {
  const g = c.getContext('2d'), w = c.width, h = c.height, im = g.getImageData(0, 0, w, h), d = im.data, solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] < 100) { d[i * 4 + 3] = 0; continue; }
    const q = nearest(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
    d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; solid[i] = 1;
  }
  if (outline) {
    const k = hex(PAL.k);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (solid[i]) continue;
      if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) { d[i * 4] = k[0]; d[i * 4 + 1] = k[1]; d[i * 4 + 2] = k[2]; d[i * 4 + 3] = 255; }
    }
  }
  g.putImageData(im, 0, 0);
  return c;
}

// Polovina reda + ogledalo: "..kn" → "..knk.." (srednja kolona se ne ponavlja).
export const mirrorRows = rows => rows.map(r => r + [...r.slice(0, -1)].reverse().join(''));

export function gridCanvas(rows) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), c = canvas(w, h), g = c.getContext('2d');
  rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const ch = r[x]; if (ch === '.' || ch === ' ') continue; g.fillStyle = PAL[ch] || '#ff00ff'; g.fillRect(x, y, 1, 1); } });
  return c;
}

function recolor(src, fn) {
  const c = canvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const q = fn(d[i], d[i + 1], d[i + 2]); d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
  g.putImageData(im, 0, 0);
  return c;
}
export const whiteOf = c => recolor(c, () => [255, 255, 255]);
export const poisonOf = c => recolor(c, (r, g, b) => { const l = (r * .3 + g * .59 + b * .11) / 255; return l < .15 ? hex(PAL.k) : l < .4 ? hex(PAL.G) : l < .7 ? hex(PAL.g) : [200, 245, 140]; });

// --- crtanje u baferu niske rezolucije (koordinate su pikseli bafera) ---
export function prect(b, x, y, w, h, c) { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }

// Isprekidan krug od kockica; gap = razmak tačaka u pikselima.
export function pring(b, cx, cy, R, c, gap = 2, phase = 0) {
  if (R < 1) return;
  const n = Math.max(8, Math.round(TAU * R / gap));
  b.fillStyle = c;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + phase; b.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 1, 1); }
}

export function pline(b, x0, y0, x1, y1, c) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  b.fillStyle = c;
  for (let i = 0; i <= n; i++) { const t = i / n; b.fillRect(Math.round(x0 + dx * t), Math.round(y0 + dy * t), 1, 1); }
}

// Pixel tekst sa tvrdim crnim obrisom. size treba da bude 8, 16 ili 24.
export function ptext(b, txt, x, y, c, size = 8, align = 'center') {
  b.font = size + 'px ' + FONT; b.textAlign = align; b.textBaseline = 'top';
  x = Math.round(x); y = Math.round(y);
  b.fillStyle = PAL.k;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) b.fillText(txt, x + dx, y + dy);
  b.fillStyle = c; b.fillText(txt, x, y);
}
