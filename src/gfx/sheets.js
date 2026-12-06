// Učitava sprite sheetove iz data/sheets.js i crta frejmove. Sheet koji ne postoji se tiho preskače.
import { SHEETS, SHEET_DIR } from '../data/sheets.js';
import { whiteOf, poisonOf, darkOf, skinOf } from './pixel.js';
import { SKINS } from '../data/skins.js';
import { selectedSkin } from '../systems/skins.js';

const READY = {}; // uloga → { cfg, n, white, poison }

export function loadSheets() {
  return Promise.all(Object.entries(SHEETS).map(([role, cfg]) => new Promise((done, fail) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      READY[role] = { cfg, n: c, white: whiteOf(c), poison: poisonOf(c) };
      done();
    };
    img.onerror = () => fail(new Error('Missing required sprite sheet: '+cfg.file));
    img.src = SHEET_DIR + cfg.file;
  })));
}

export const hasSheet = role => !!(role && READY[role]);
export const hasAnim = (role, a) => !!(READY[role] && READY[role].cfg.anims[a]);

// Koje ime animacije stvarno postoji (rezervni redosled iz data/sheets.js).
function resolve(cfg, a) {
  const A = cfg.anims;
  if (A[a]) return a;
  if (a === 'walk' && A.idle) return 'idle';
  if (a === 'attack') return A.walk ? 'walk' : 'idle';
  return A.idle ? 'idle' : Object.keys(A)[0];
}

// Trajanje animacije u sekundama (za smrt).
export function animLength(role, a) {
  const s = READY[role], an = s && s.cfg.anims[a];
  return an ? an.frames / an.fps : 0;
}

// Skin (data/skins.js): 'n' za ulogu sa skinom znači izabrani skin; 'skin:ključ' crta tačno taj (pregled u prodavnici).
// Prefarbani sheet se pravi tek kad zatreba i pamti se.
function skinLook(s, role, look) {
  const sk = look === 'n' ? selectedSkin() : SKINS.find(x => 'skin:' + x.k === look);
  if (!sk || sk.role !== role || !sk.paint) return 'n';
  const key = 'skin:' + sk.k;
  if (!s[key]) s[key] = skinOf(s.n, sk.paint);
  return key;
}

// t = vreme od početka animacije u sekundama. look: 'n' | 'white' | 'poison' | 'dark' | 'skin:ključ' (pravi se tek kad zatreba). flip: gleda levo.
// sq: gnječenje (1 = normalno, >1 = širi i niži, za pogotke); oslonac (anchor) ostaje na mestu.
export function drawSheet(b, role, anim, t, x, y, k, flip, look = 'n', sq = 1) {
  const s = READY[role], cfg = s.cfg, an = cfg.anims[resolve(cfg, anim)];
  if (look === 'dark' && !s.dark) s.dark = darkOf(s.n);
  if (look === 'n' || look.startsWith('skin:')) look = skinLook(s, role, look);
  let f = Math.max(0, Math.floor(t * an.fps));
  f = an.loop === false ? Math.min(an.frames - 1, f) : f % an.frames;
  const [fw, fh] = cfg.frame, sc = cfg.scale * k, w = Math.round(fw * sc), h = Math.round(fh * sc);
  const mirror = (cfg.faces === 'left') !== flip ? -1 : 1;
  const ax = Math.round(cfg.anchor[0] * w), ay = Math.round(cfg.anchor[1] * h);
  b.setTransform(mirror * sq, 0, 0, 1 / sq, Math.round(x), Math.round(y));
  b.drawImage(s[look] || s.n, f * fw, an.row * fh, fw, fh, -ax, -ay, w, h);
  b.setTransform(1, 0, 0, 1, 0, 0);
  return { w, h, top: Math.round(y) - ay };
}
