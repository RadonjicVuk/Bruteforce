// Pravi sliku za svaku vrstu otpada jednom, na početku. Crta se kroz SPR[ključ].
import { JUNK_TYPES } from '../data/junk.js';

export const SPR = {};

function mkSpr(key, r, fn) {
  const s = Math.ceil(r * 2.6 + 8), k = 3, c = document.createElement('canvas');
  c.width = c.height = s * k;
  const g = c.getContext('2d');
  g.scale(k, k); g.translate(s / 2, s / 2);
  g.lineJoin = 'round'; g.lineCap = 'round';
  fn(g, r);
  SPR[key] = { c, s, h: s / 2 };
}

export function buildSprites() {
  for (const t of JUNK_TYPES) {
    if (t.variants) t.variants.forEach((v, i) => mkSpr(t.k + i, t.r, (g, r) => t.draw(g, r, v)));
    else mkSpr(t.k, t.r, (g, r) => t.draw(g, r));
  }
}
