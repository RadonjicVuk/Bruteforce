// Vrste neprijatelja. Nov neprijatelj = nov unos ovde, ništa drugo ne treba menjati.
//   r: veličina  hp: zdravlje  s: brzina  d: šteta igraču  bite: koliko obija komad gomile
//   c, c2: boja tela i obrisa  drop: koliko otpada ispušta
//   spawn: { from: prvi talas, weight: w => težina u talasu w }  (bez spawn = ne dolazi sam)
//   Opcione oznake: spike (bodljikav obris), bar (traka zdravlja), boss, plate (pojas preko tela)
//   Opcione kuke:
//     behavior(e, dt, info)  info = { d, nx, ny, tx, ty }; promeni info.tx/ty da skreneš kretanje
//     drawBack(ctx, e)       crta se ispod tela
//     drawMid(ctx, e)        preko tela, ispod očiju
//     drawFront(ctx, e)      preko očiju
import { G, P, pile, bullets } from '../core/state.js';
import { rnd, TAU } from '../util/math.js';
import { SFX } from './sounds.js';
import { part, ring, shake } from '../systems/fx.js';
import { detach, knockOff } from '../systems/pile.js';
import { spawnEnemy } from '../systems/enemies.js';

export const ENEMIES = {
  grunt: { r: 14, hp: 28, s: 88, d: 10, bite: 1, c: '#c4622d', c2: '#6e2d10', drop: 1, spike: 1,
    spawn: { from: 1, weight: () => 10 } },

  runner: { r: 10, hp: 14, s: 158, d: 7, bite: 1, c: '#e3a82b', c2: '#7a4e08', drop: 1,
    spawn: { from: 2, weight: w => 3 + w } },

  brute: { r: 27, hp: 170, s: 52, d: 22, bite: 3, c: '#8b4424', c2: '#3d1a0b', drop: 4, bar: 1, plate: 1,
    spawn: { from: 3, weight: w => 1 + w * .4 } },

  // Pljuvač: drži odstojanje i gađa. Pogodak u gomilu obija komad.
  spitter: { r: 15, hp: 38, s: 62, d: 8, bite: 1, c: '#7b9a3c', c2: '#33461a', drop: 2, range: 340,
    spawn: { from: 3, weight: w => 2 + w * .3 },
    behavior(e, dt, i) {
      const sp = e.sp, R = e.t.range;
      if (i.d < R * .8) { i.tx = -i.ny * sp * .7 - i.nx * sp * .3; i.ty = i.nx * sp * .7 - i.ny * sp * .3; }
      e.cd -= dt;
      if (e.cd <= 0 && i.d < R + G.pileR) {
        e.cd = rnd(1.8, 2.6);
        bullets.push({ x: e.x, y: e.y, vx: i.nx * 270, vy: i.ny * 270, l: 3 });
        part(e.x + i.nx * e.r, e.y + i.ny * e.r, i.nx * 80, i.ny * 80, .25, '#b6e36a', 4, 3);
      }
    },
    drawFront(ctx, e) { const a = Math.atan2(P.y - e.y, P.x - e.x); ctx.fillStyle = '#22300e'; ctx.beginPath(); ctx.arc(Math.cos(a) * e.r * .85, Math.sin(a) * e.r * .85, e.r * .25, 0, TAU); ctx.fill(); } },

  // Demagnetizer: otima najbliže komade sa tvoje gomile.
  demag: { r: 18, hp: 80, s: 74, d: 10, bite: 1, c: '#3c74d9', c2: '#16306a', drop: 3, bar: 1,
    spawn: { from: 5, weight: w => 1 + w * .25 },
    behavior(e, dt, i) {
      e.cd -= dt;
      if (e.cd > 0 || i.d >= 250 + G.pileR * .5 || !pile.length) return;
      e.cd = 2.2;
      const n = Math.min(pile.length, 3 + Math.floor(G.wave / 3));
      const srt = pile.slice().sort((a, b) => ((a.x - e.x) ** 2 + (a.y - e.y) ** 2) - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2));
      for (let k = 0; k < n; k++) { const it = srt[k], dx = e.x - it.x, dy = e.y - it.y, dd = Math.hypot(dx, dy) || 1; detach(it, dx / dd * 420, dy / dd * 420, 1.4); }
      e.zap = .3; SFX.rip(); ring(e.x, e.y, 90, '#7fc4ff', .3);
    },
    drawMid(ctx, e) {
      const r = e.r;
      ctx.strokeStyle = '#d98a3c'; ctx.lineWidth = 3;
      for (const k of [.55, .8]) { ctx.beginPath(); ctx.arc(0, 0, r * k, 0, TAU); ctx.stroke(); }
      if (e.cd < .6) { ctx.strokeStyle = 'rgba(127,196,255,' + (1 - e.cd / .6) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r * 1.6 - e.cd * 20, 0, TAU); ctx.stroke(); }
    } },

  // Bos: udarni talas obija komade i doziva gruntove. Dolazi na svaki WAVES.bossEvery talas.
  boss: { name: 'RĐAVA BUŠILICA', r: 62, hp: 2600, s: 46, d: 35, bite: 4, c: '#9a3d1c', c2: '#3a130a', drop: 30, bar: 1, boss: 1, plate: 1,
    behavior(e, dt, i) {
      e.cd -= dt;
      if (e.cd > 0 || i.d >= 520) return;
      e.cd = 5; SFX.slam(); shake(.6);
      ring(e.x, e.y, 320, '#ff8a3c', .5); ring(e.x, e.y, 200, '#ffd04a', .35);
      for (const it of pile.slice().sort(() => Math.random() - .5).slice(0, 12)) knockOff(it, P.x, P.y, 380);
      if (i.d < 320) { P.vx += i.nx * 500; P.vy += i.ny * 500; }
      for (let k = 0; k < 3; k++) spawnEnemy('grunt', e.x + rnd(-80, 80), e.y + rnd(-80, 80));
    },
    drawBack(ctx, e) {
      const r = e.r; ctx.fillStyle = '#5b5f66';
      for (let k = 0; k < 10; k++) { const a = e.rot + k / 10 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a - .15) * r * .9, Math.sin(a - .15) * r * .9); ctx.lineTo(Math.cos(a) * r * 1.32, Math.sin(a) * r * 1.32); ctx.lineTo(Math.cos(a + .15) * r * .9, Math.sin(a + .15) * r * .9); ctx.fill(); }
    } },
};
