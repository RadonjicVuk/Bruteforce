// Crtanje pojedinačnih stvari u baferu niske rezolucije: otpad, neprijatelj, igrač.
// V = { Z, ox, oy, ss }: svetska jedinica → piksel bafera je x * Z + ox; ss je veličina sprajta (1 ili 1/2).
// Sve se okreće samo u koracima od 90°, pa pikseli ostaju celi.
import { app, G, P } from '../core/state.js';
import { PAL } from '../data/palette.js';
import { SPR, ESPR, PSPR } from './sprites.js';
import { prect } from './pixel.js';
import { hasSheet, hasAnim, drawSheet } from './sheets.js';

const Q = Math.PI / 2, ROT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const quarter = a => ((Math.round(a / Q) % 4) + 4) % 4;

function drawRot(b, img, x, y, a, k) {
  const [c, n] = ROT[quarter(a)];
  b.setTransform(c * k, n * k, -n * k, c * k, Math.round(x), Math.round(y));
  b.drawImage(img, -(img.width >> 1), -(img.height >> 1));
}

export function drawItem(b, it, V) {
  const s = SPR[it.v];
  if (it.st === 1 && it.life - it.age < 2 && Math.floor(G.t * 10) % 2) return; // treperi pred raspadanje
  drawRot(b, it.sc > 1.25 ? s.w : s.n, it.x * V.Z + V.ox, it.y * V.Z + V.oy, it.a, V.ss * it.r / it.t.r); // beli blic kad se zakači; sabijen je manji
}

export function drawEnemy(b, e, V) {
  const t = e.t, sp = ESPR[e.k], sheet = hasSheet(t.role);
  const cx = Math.round(e.x * V.Z + V.ox), cy = Math.round(e.y * V.Z + V.oy);
  const v = { b, e, cx, cy, sc: sp.scale * V.ss, ss: V.ss, Z: V.Z };
  b.setTransform(1, 0, 0, 1, 0, 0);
  if (t.drawBack) t.drawBack(v);
  let w, y0;
  if (sheet) { // sprite sheet iz assets/sprites/
    const hit = e.fl > 0, anim = hit && hasAnim(t.role, 'hit') ? 'hit' : e.at > 0 ? 'attack' : Math.hypot(e.vx, e.vy) > 15 ? 'walk' : 'idle';
    const time = anim === 'attack' ? Math.max(0, .3 - e.at) : G.t + e.wob;
    const look = hit && anim !== 'hit' ? 'white' : e.pt > 0 ? 'poison' : 'n';
    const r = drawSheet(b, t.role, anim, time, cx, cy, V.ss, P.x < e.x, look);
    w = r.w; y0 = r.top;
  } else {
    const fi = sp.frames.length > 1 ? Math.floor(G.t * 3 + e.wob) % 2 : 0, fr = sp.frames[fi];
    const img = e.fl > 0 ? fr.white : e.pt > 0 ? fr.poison : fr.n;
    w = Math.round(img.width * v.sc); const h = Math.round(img.height * v.sc);
    y0 = cy - (h >> 1);
    b.drawImage(img, cx - (w >> 1), y0, w, h);
  }
  if (t.drawMid) t.drawMid(v);
  if (t.drawFront) t.drawFront(v);
  if (t.bar && !t.boss && e.hp < e.mhp) {
    const bw = Math.max(6, w);
    prect(b, cx - bw / 2, y0 - 3, bw, 1, PAL.d);
    prect(b, cx - bw / 2, y0 - 3, bw * Math.max(0, e.hp / e.mhp), 1, PAL.r);
  }
}

export function drawPlayer(b, V) {
  const x = P.x * V.Z + V.ox, y = P.y * V.Z + V.oy;
  // nišan: jedna tačka na ivici gomile
  const R = (G.pileR + 12) * V.Z;
  prect(b, x + Math.cos(P.face) * R, y + Math.sin(P.face) * R, 1, 1, Math.floor(G.t * 8) % 2 ? PAL.y : PAL.w);
  if (P.inv > 0 && Math.floor(G.t * 20) % 2) return; // treperi dok je neranjiv
  if (hasSheet('player')) {
    const dead = app.mode === 'over', hurt = G.hurtF > .25;
    const anim = dead ? 'death' : hurt && hasAnim('player', 'hit') ? 'hit' : G.atk > 0 ? 'attack' : P.walk ? 'walk' : 'idle';
    const time = dead ? performance.now() / 1000 - (G.dieAt || 0) : anim === 'attack' ? .3 - G.atk : G.t;
    drawSheet(b, 'player', anim, time, x, y, V.ss, Math.cos(P.face) < 0, hurt && anim !== 'hit' ? 'white' : 'n');
    return;
  }
  const fr = PSPR.frames[P.walk ? Math.floor(G.t * 6) % 2 : 0], img = G.hurtF > .25 ? fr.w : fr.c;
  const flip = Math.cos(P.face) < 0 ? -1 : 1, k = V.ss; // gleda levo ili desno, nikad naopako
  b.setTransform(flip * k, 0, 0, k, Math.round(x), Math.round(y));
  b.drawImage(img, -(img.width >> 1), -(img.height >> 1));
  b.setTransform(1, 0, 0, 1, 0, 0);
}

// Animacije smrti iz sheetova (neprijatelj je već uklonjen iz igre, ovo je samo slika).
export function drawCorpse(b, c, V) {
  if (!hasAnim(c.role, 'death')) return;
  drawSheet(b, c.role, 'death', c.t, c.x * V.Z + V.ox, c.y * V.Z + V.oy, V.ss, c.flip);
}
