// Alati za pixel art: mreže u sliku, bela/otrovna verzija, crtanje kockicama u baferu.
import { PAL } from '../data/palette.js';
import { TAU } from '../util/math.js';

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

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
// Mračna verzija (rivalski magnet): tamno ljubičasto, najsvetlija mesta svetle magentom.
export const darkOf = c => recolor(c, (r, g, b) => { const l = (r * .3 + g * .59 + b * .11) / 255; return l < .1 ? [0, 0, 0] : l < .35 ? [26, 11, 46] : l < .55 ? [59, 20, 102] : l < .75 ? [122, 31, 168] : hex(PAL.p); });
// Skin (data/skins.js → paint): piksel se svrsta u grupu po nijansi (warm/cool/blade) i dobije novu nijansu,
// a zasićenje i svetlina se samo pomnože, pa senke i odsjaji ostanu. Senka ispod lika, obrisi i belo se ne diraju.
// Čista funkcija (bez DOM-a), da je mogu koristiti i alati u Node-u.
export function skinPixel(r, g, b, paint) {
  const R = r / 255, Gn = g / 255, B = b / 255, mx = Math.max(R, Gn, B), mn = Math.min(R, Gn, B), l = (mx + mn) / 2, dl = mx - mn;
  if (dl < .06) return [r, g, b]; // sivo (senka, obris, belo)
  const s = dl / (1 - Math.abs(2 * l - 1));
  let h = mx === R ? ((Gn - B) / dl) % 6 : mx === Gn ? (B - R) / dl + 2 : (R - Gn) / dl + 4;
  h = (h * 60 + 360) % 360;
  const grp = h >= 160 && h < 215 && l > .4 && s > .35 ? 'blade' : h < 70 || h >= 330 ? 'warm' : h >= 190 && h < 300 ? 'cool' : null;
  const p = grp && paint[grp];
  if (!p) return [r, g, b];
  return hslRgb(p.h, Math.min(1, s * p.s), Math.min(1, l * p.l));
}
function hslRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  const [a, bb, cc] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((a + m) * 255), Math.round((bb + m) * 255), Math.round((cc + m) * 255)];
}
export const skinOf = (c, paint) => recolor(c, (r, g, b) => skinPixel(r, g, b, paint));
export const poisonOf = c => recolor(c, (r, g, b) => { const l = (r * .3 + g * .59 + b * .11) / 255; return l < .1 ? [0, 0, 0] : l < .45 ? hex(PAL.G) : hex(PAL.g); });

// --- crtanje u baferu niske rezolucije (koordinate su pikseli bafera) ---
export function prect(b, x, y, w, h, c) { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); }

// Isprekidan krug od tačaka; gap = razmak tačaka u pikselima.
export function pring(b, cx, cy, R, c, gap = 2, phase = 0) {
  if (R < 1) return;
  const n = Math.max(6, Math.round(TAU * R / gap));
  b.fillStyle = c;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + phase; b.fillRect(Math.round(cx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R), 1, 1); }
}

export function pline(b, x0, y0, x1, y1, c) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  b.fillStyle = c;
  for (let i = 0; i <= n; i++) { const t = i / n; b.fillRect(Math.round(x0 + dx * t), Math.round(y0 + dy * t), 1, 1); }
}
