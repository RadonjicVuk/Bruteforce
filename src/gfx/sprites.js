// Pravi sve slike jednom, na početku:
//   SPR[ključ]   otpad: vektorski crtež iz data/junk.js automatski pikselizovan u paletu
//   ESPR[vrsta]  neprijatelji: pixel mreže iz data/enemies.js, 2 frejma + bela (pogodak) i zelena (otrov) verzija
//   PSPR         magnet iz data/player.js
import { JUNK_TYPES } from '../data/junk.js';
import { ENEMIES } from '../data/enemies.js';
import { PLAYER_ART } from '../data/player.js';
import { RETRO } from '../config.js';
import { canvas, pixelize, mirrorRows, gridCanvas, whiteOf, poisonOf } from './pixel.js';

export const SPR = {};
export const ESPR = {};
export const PSPR = {};

function junkSprite(key, t, variant) {
  const A = RETRO.artPx, s = Math.ceil((t.r * 2.6 + 8) / A), c = canvas(s, s), g = c.getContext('2d');
  g.scale(1 / A, 1 / A); g.translate(s * A / 2, s * A / 2);
  g.lineJoin = 'round'; g.lineCap = 'round';
  t.draw(g, t.r, variant);
  SPR[key] = { c: pixelize(c), w: s, h: s };
}

function enemySprite(k, sp) {
  const mirror = sp.mirror !== false, expand = rows => (mirror ? mirrorRows(rows) : rows);
  const sets = [sp.rows];
  if (sp.alt) sets.push(sp.rows.slice(0, sp.rows.length - sp.alt.length).concat(sp.alt));
  const frames = sets.map(rows => { const n = gridCanvas(expand(rows)); return { n, white: whiteOf(n), poison: poisonOf(n) }; });
  const w = frames[0].n.width;
  const eyes = [];
  for (const [x, y] of sp.eyes || []) { eyes.push([x, y]); if (mirror) eyes.push([w - 2 - x, y]); }
  ESPR[k] = { frames, scale: sp.scale, eyes };
}

export function buildSprites() {
  for (const t of JUNK_TYPES) {
    if (t.variants) t.variants.forEach((v, i) => junkSprite(t.k + i, t, v));
    else junkSprite(t.k, t);
  }
  for (const [k, t] of Object.entries(ENEMIES)) enemySprite(k, t.sprite);
  const c = gridCanvas(PLAYER_ART.rows);
  Object.assign(PSPR, { c, scale: PLAYER_ART.scale, cx: c.width / 2, cy: c.height / 2 });
}
