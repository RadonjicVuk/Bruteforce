// Crtanje pojedinačnih stvari: komad otpada, neprijatelj, igrač.
import { G, P } from '../core/state.js';
import { PLAYER } from '../config.js';
import { TAU } from '../util/math.js';
import { SPR } from './sprites.js';

export function drawItem(ctx, it, Z, ox, oy) {
  const s = SPR[it.v], sc = it.sc * Z, c = Math.cos(it.a) * sc, n = Math.sin(it.a) * sc;
  ctx.setTransform(c, n, -n, c, it.x * Z + ox, it.y * Z + oy);
  ctx.drawImage(s.c, -s.h, -s.h, s.s, s.s);
}

export function drawEnemy(ctx, e, Z, ox, oy) {
  const t = e.t, r = e.r;
  ctx.setTransform(Z, 0, 0, Z, e.x * Z + ox, e.y * Z + oy);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(3, r * .55, r, r * .5, 0, 0, TAU); ctx.fill();
  if (t.drawBack) t.drawBack(ctx, e);
  // telo: talasast poligon
  ctx.beginPath();
  const n = e.sh.length;
  for (let i = 0; i < n; i++) { const a = e.rot + i / n * TAU, q = r * e.sh[i] * (1 + .05 * Math.sin(G.t * 8 + i + e.wob)); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  ctx.closePath();
  ctx.fillStyle = e.fl > 0 ? '#fff' : e.pt > 0 ? '#8cb83a' : t.c; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = t.c2; ctx.stroke();
  if (t.plate) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-r * .7, -r * .15, r * 1.4, r * .3); }
  if (t.drawMid) t.drawMid(ctx, e);
  // oči gledaju ka igraču
  const a = Math.atan2(P.y - e.y, P.x - e.x), ex = Math.cos(a), ey = Math.sin(a), px = -ey, py = ex, es = Math.max(3, r * .24);
  for (const sd of [-1, 1]) {
    const x = ex * r * .35 + px * sd * r * .32, y = ey * r * .35 + py * sd * r * .32;
    ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(x, y, es, 0, TAU); ctx.fill();
    ctx.fillStyle = '#120b07'; ctx.beginPath(); ctx.arc(x + ex * es * .4, y + ey * es * .4, es * .55, 0, TAU); ctx.fill();
  }
  if (t.drawFront) t.drawFront(ctx, e);
  if (t.bar && !t.boss && e.hp < e.mhp) { ctx.fillStyle = '#000'; ctx.fillRect(-r, -r - 12, r * 2, 5); ctx.fillStyle = '#ff5a3c'; ctx.fillRect(-r, -r - 12, r * 2 * Math.max(0, e.hp / e.mhp), 5); }
}

// Magnet u obliku potkovice, okrenut ka mišu.
export function drawPlayer(ctx) {
  ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.face);
  if (P.inv > 0 && Math.floor(G.t * 20) % 2) ctx.globalAlpha = .45;
  ctx.fillStyle = '#1b1714'; ctx.beginPath(); ctx.arc(0, 0, PLAYER.core, 0, TAU); ctx.fill();
  ctx.lineCap = 'butt'; ctx.strokeStyle = '#000'; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(-2, 0, 9, Math.PI * .38, Math.PI * 1.62); ctx.stroke();
  ctx.strokeStyle = '#e8392b'; ctx.lineWidth = 7.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-2, 0, 10.5, Math.PI * .8, Math.PI * 1.3); ctx.stroke();
  for (const sd of [-1, 1]) { const ax = -2 + Math.cos(Math.PI * .38) * 9, ay = Math.sin(Math.PI * .38) * 9 * sd; ctx.fillStyle = '#000'; ctx.fillRect(ax - 1, ay - 5, 10, 10); ctx.fillStyle = '#dfe3e8'; ctx.fillRect(ax, ay - 3.8, 8, 7.6); }
  ctx.restore(); ctx.lineCap = 'round';
}
