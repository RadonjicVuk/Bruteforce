// Crtanje pojedinačnih stvari u baferu niske rezolucije: otpad, neprijatelj, igrač.
// V = { Z, ox, oy }: svetska jedinica → piksel bafera je x * Z + ox.
import { G, P } from '../core/state.js';
import { RETRO } from '../config.js';
import { PAL } from '../data/palette.js';
import { TAU } from '../util/math.js';
import { SPR, ESPR, PSPR } from './sprites.js';
import { prect } from './pixel.js';

const STEP = TAU / 16; // sprajtovi se okreću u 16 koraka, kao na starim mašinama

export function drawItem(b, it, V, snap) {
  const s = SPR[it.v], k = RETRO.artPx * V.Z * it.sc;
  const a = snap ? Math.round(it.a / STEP) * STEP : it.a, c = Math.cos(a) * k, n = Math.sin(a) * k;
  b.setTransform(c, n, -n, c, Math.round(it.x * V.Z + V.ox), Math.round(it.y * V.Z + V.oy));
  b.drawImage(s.c, -s.w / 2, -s.h / 2);
}

export function drawEnemy(b, e, V) {
  const t = e.t, sp = ESPR[e.k], sc = sp.scale * V.Z;
  const fi = sp.frames.length > 1 ? Math.floor(G.t * 4 + e.wob) % 2 : 0, fr = sp.frames[fi];
  const img = e.fl > 0 ? fr.white : e.pt > 0 ? fr.poison : fr.n;
  const w = Math.round(img.width * sc), h = Math.round(img.height * sc);
  const cx = e.x * V.Z + V.ox, cy = e.y * V.Z + V.oy, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2) - fi; // mali skok u hodu
  const v = { b, e, cx, cy, sc, Z: V.Z };
  b.setTransform(1, 0, 0, 1, 0, 0);
  if (t.drawBack) t.drawBack(v);
  b.drawImage(img, x0, y0, w, h);
  if (t.drawMid) t.drawMid(v);
  if (e.fl <= 0 && sp.eyes.length) { // zenice gledaju ka igraču
    const a = Math.atan2(P.y - e.y, P.x - e.x), ex = Math.cos(a) >= 0 ? 1 : 0, ey = Math.sin(a) >= 0 ? 1 : 0, ps = Math.max(1, Math.round(sc));
    b.fillStyle = PAL.k;
    for (const [x, y] of sp.eyes) b.fillRect(Math.round(x0 + (x + ex) * sc), Math.round(y0 + (y + ey) * sc), ps, ps);
  }
  if (t.drawFront) t.drawFront(v);
  if (t.bar && !t.boss && e.hp < e.mhp) {
    const bw = Math.max(8, w);
    prect(b, cx - bw / 2 - 1, y0 - 5, bw + 2, 4, PAL.k);
    prect(b, cx - bw / 2, y0 - 4, bw * Math.max(0, e.hp / e.mhp), 2, PAL.r);
  }
}

export function drawPlayer(b, V) {
  if (P.inv > 0 && Math.floor(G.t * 20) % 2) return; // treperi dok je neranjiv
  const k = PSPR.scale * V.Z, a = Math.round(P.face / STEP) * STEP, c = Math.cos(a) * k, n = Math.sin(a) * k;
  b.setTransform(c, n, -n, c, Math.round(P.x * V.Z + V.ox), Math.round(P.y * V.Z + V.oy));
  b.drawImage(PSPR.c, -PSPR.cx, -PSPR.cy);
  b.setTransform(1, 0, 0, 1, 0, 0);
}
