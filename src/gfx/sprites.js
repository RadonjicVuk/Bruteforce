// Pravi sve slike jednom, na početku. Sve su pixel mreže 1:1, bez skaliranja i zamućenja.
//   SPR[ključ]   otpad iz data/junk.js: { n: normalna, w: bela (blic kad se zakači) }
//   ESPR[vrsta]  neprijatelji iz data/enemies.js: 2 frejma, svaki sa belom (pogodak) i zelenom (otrov) verzijom
//   PSPR         magnet iz data/player.js
import { JUNK_TYPES } from '../data/junk.js';
import { ENEMIES } from '../data/enemies.js';
import { PLAYER_ART } from '../data/player.js';
import { mirrorRows, gridCanvas, whiteOf, poisonOf } from './pixel.js';

export const SPR = {};
export const ESPR = {};
export const PSPR = {};

function junkSprite(key, t, rows) {
  const n = gridCanvas(t.mirror ? mirrorRows(rows) : rows);
  SPR[key] = { n, w: whiteOf(n) };
}

function enemySprite(k, sp) {
  const expand = rows => (sp.mirror !== false ? mirrorRows(rows) : rows);
  const sets = [sp.rows];
  if (sp.alt) sets.push(sp.rows.slice(0, sp.rows.length - sp.alt.length).concat(sp.alt));
  const frames = sets.map(rows => { const n = gridCanvas(expand(rows)); return { n, white: whiteOf(n), poison: poisonOf(n) }; });
  ESPR[k] = { frames, scale: sp.scale || 1 };
}

export function buildSprites() {
  for (const t of JUNK_TYPES) {
    if (t.variants) t.variants.forEach((v, i) => junkSprite(t.k + i, t, t.art(v)));
    else junkSprite(t.k, t, t.art);
  }
  for (const [k, t] of Object.entries(ENEMIES)) enemySprite(k, t.sprite);
  const r = PLAYER_ART.rows, a = PLAYER_ART.alt || [];
  PSPR.frames = [r, r.slice(0, r.length - a.length).concat(a)].map(rows => { const c = gridCanvas(rows); return { c, w: whiteOf(c) }; });
}
