// Podloga otpada: asfalt (ponavljajuća šara) i nasumične oznake po tlu.
import { view } from '../core/state.js';
import { WORLD } from '../config.js';
import { rnd, ri, TAU } from '../util/math.js';

export const ground = { pattern: null, decals: [] };

export function buildGround() {
  const s = 256, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d');
  g.fillStyle = '#29241f'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1500; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,236,210,' + rnd(.02, .06) + ')' : 'rgba(0,0,0,' + rnd(.05, .12) + ')'; g.fillRect(rnd(0, s), rnd(0, s), rnd(1, 3), rnd(1, 3)); }
  const og = g.createRadialGradient(70, 180, 0, 70, 180, 46); og.addColorStop(0, 'rgba(0,0,0,.35)'); og.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = og; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.2; g.beginPath(); let x = 150, y = 20; g.moveTo(x, y); for (let i = 0; i < 8; i++) { x += rnd(-14, 14); y += rnd(8, 18); g.lineTo(x, y); } g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 2; g.strokeRect(0, 0, s, s);
  ground.pattern = view.ctx.createPattern(c, 'repeat');
  const H = WORLD.half;
  ground.decals = Array.from({ length: 70 }, () => ({ x: rnd(-H, H), y: rnd(-H, H), k: ri(0, 2), a: rnd(0, TAU), s: rnd(.7, 1.4) }));
}

export function drawGround(ctx, x0, y0, x1, y1, vis) {
  const H = WORLD.half;
  const gx0 = Math.max(x0, -H), gy0 = Math.max(y0, -H), gx1 = Math.min(x1, H), gy1 = Math.min(y1, H);
  ctx.fillStyle = ground.pattern; ctx.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
  for (const d of ground.decals) {
    if (!vis(d.x, d.y, 120)) continue;
    ctx.save(); ctx.translate(d.x, d.y); ctx.rotate(d.a); ctx.scale(d.s, d.s);
    if (d.k === 0) { ctx.fillStyle = 'rgba(242,194,48,.16)'; for (let i = 0; i < 3; i++) ctx.fillRect(-60 + i * 45, -30, 6, 60); }
    else if (d.k === 1) { ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, 46, 28, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(30, 14, 16, 10, 0, 0, TAU); ctx.fill(); }
    else { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-90, -8); ctx.quadraticCurveTo(0, -30, 90, -6); ctx.moveTo(-90, 18); ctx.quadraticCurveTo(0, -4, 90, 20); ctx.stroke(); }
    ctx.restore();
  }
  // granica arene: žuto-crna traka
  ctx.lineWidth = 14; ctx.strokeStyle = '#111'; ctx.strokeRect(-H - 7, -H - 7, H * 2 + 14, H * 2 + 14);
  ctx.setLineDash([26, 26]); ctx.strokeStyle = '#f2c230'; ctx.strokeRect(-H - 7, -H - 7, H * 2 + 14, H * 2 + 14); ctx.setLineDash([]);
}
