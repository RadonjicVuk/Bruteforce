// Pravi sve slike jednom, na početku. Sve su pixel mreže 1:1, bez skaliranja i zamućenja.
//   SPR[ključ]   otpad iz data/junk.js: { n: normalna, w: bela (blic kad se zakači) }
//   ESPR[vrsta]  neprijatelji iz data/enemies.js: 2 frejma, svaki sa belom (pogodak) i zelenom (otrov) verzijom
//   PSPR         magnet iz data/player.js
import { ALL_OBJECTS, OBJECT_DIR } from '../data/junk.js';
import { ENEMIES } from '../data/enemies.js';
import { PLAYER_ART } from '../data/player.js';
import { canvas, mirrorRows, gridCanvas, whiteOf, poisonOf } from './pixel.js';

export const SPR = {};
export const ESPR = {};
export const PSPR = {};

function enemySprite(k, sp) {
  const expand = rows => (sp.mirror !== false ? mirrorRows(rows) : rows);
  const sets = [sp.rows];
  if (sp.alt) sets.push(sp.rows.slice(0, sp.rows.length - sp.alt.length).concat(sp.alt));
  const frames = sets.map(rows => { const n = gridCanvas(expand(rows)); return { n, white: whiteOf(n), poison: poisonOf(n) }; });
  ESPR[k] = { frames, scale: sp.scale || 1 };
}

export async function buildSprites() {
  await Promise.all(ALL_OBJECTS.map(t=>new Promise((resolve,reject)=>{
    const img=new Image(); img.onload=()=>{
      const c=canvas(img.width,img.height); c.getContext('2d').drawImage(img,0,0);
      SPR[t.k]={n:c,w:whiteOf(c)}; resolve();
    }; img.onerror=()=>reject(new Error('Missing object sprite: '+t.file)); img.src=OBJECT_DIR+t.file;
  })));
  for (const [k, t] of Object.entries(ENEMIES)) if (t.sprite) enemySprite(k, t.sprite);
  const r = PLAYER_ART.rows, a = PLAYER_ART.alt || [];
  PSPR.frames = [r, r.slice(0, r.length - a.length).concat(a)].map(rows => { const c = gridCanvas(rows); return { c, w: whiteOf(c) }; });
}
