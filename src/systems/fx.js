// Efekti: čestice, prstenovi, leteći tekst, tresenje ekrana, natpisi.
import { G, parts, texts, bolts, corpses, prune } from '../core/state.js';
import { SHEETS } from '../data/sheets.js';
import { rnd, TAU } from '../util/math.js';

// k: 0 iskra (linija), 1 komadić, 2 prsten (s = poluprečnik), 3 dim/vatra
export function part(x, y, vx, vy, l, c, s, k) {
  if (parts.length > 800) return;
  parts.push({ x, y, vx, vy, l, ml: l, c, s, k });
}
export function sparks(x, y, n, sp, c) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * sp; part(x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.15, .4), c || '#ffe02c', rnd(1, 2.2), 0); }
}
export const ring = (x, y, R, c, l) => part(x, y, 0, 0, l || .35, c || '#ffffff', R, 2);
export function ftext(x, y, txt, c, s) {
  if (texts.length > 60) texts.shift();
  texts.push({ x, y, txt, c, s: s || 16, l: .7 });
}
export const shake = v => { G.tr = Math.min(1, G.tr + v); };
export const hitstop = t => { G.hs = Math.max(G.hs, t); };
export const banner = (txt, t, col) => { G.ban = { txt, t, ml: t, col: col || '#ffe02c' }; };

export function updateFx(dt) {
  for (const p of parts) {
    p.l -= dt;
    if (p.k !== 2) { p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-dt * (p.k === 1 ? 4 : 3)); p.vx *= f; p.vy *= f; }
  }
  prune(parts, p => p.l > 0);
  for (const t of texts) { t.l -= dt; t.y -= 40 * dt; }
  prune(texts, t => t.l > 0);
  for (const b of bolts) b.l -= dt;
  prune(bolts, b => b.l > 0);
  for (const c of corpses) c.t += dt;
  prune(corpses, c => { const a=SHEETS[c.role].anims.death; return c.t < a.frames/a.fps; });
  if (G.ban) { G.ban.t -= dt; if (G.ban.t <= 0) G.ban = null; }
  G.hurtF = Math.max(0, G.hurtF - dt);
}
