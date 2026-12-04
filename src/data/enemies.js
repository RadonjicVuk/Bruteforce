// Vrste neprijatelja. Nov neprijatelj = nov unos ovde, ništa drugo ne treba menjati.
//   r: veličina  hp: zdravlje  s: brzina  d: šteta igraču  bite: koliko obija komad gomile
//   drop: koliko otpada ispušta   c, c2: boje za čestice kad pogine
//   spawn: { from: prvi talas, weight: w => težina u talasu w }  (bez spawn = ne dolazi sam)
//   sprite: pixel mreža (slova iz data/palette.js)
//     scale: svetskih jedinica po pikselu   mirror: redovi su leva polovina + srednja kolona (default true)
//     rows: frejm A   alt: zamena za poslednje redove u frejmu B (hodanje)   eyes: [[x,y]] gornji levi ugao belog oka 2x2
//   Opcione oznake: bar (traka zdravlja), boss
//   Opcione kuke (dobijaju v = { b, e, cx, cy, sc, Z }, crtaju se u pikselima bafera):
//     behavior(e, dt, info)  info = { d, nx, ny, tx, ty }; promeni info.tx/ty da skreneš kretanje
//     drawBack(v) ispod sprajta   drawMid(v) preko sprajta   drawFront(v) preko očiju
import { G, P, pile, bullets } from '../core/state.js';
import { rnd, TAU } from '../util/math.js';
import { SFX } from './sounds.js';
import { PAL } from './palette.js';
import { part, ring, shake } from '../systems/fx.js';
import { detach, knockOff } from '../systems/pile.js';
import { spawnEnemy } from '../systems/enemies.js';
import { pring } from '../gfx/pixel.js';

export const ENEMIES = {
  // Rđavi puzavac: osnovni neprijatelj.
  grunt: { r: 14, hp: 28, s: 88, d: 10, bite: 1, c: PAL.n, c2: PAL.N, drop: 1,
    spawn: { from: 1, weight: () => 10 },
    sprite: { scale: 2, eyes: [[3, 4]],
      rows: ['...k...', '....k..', '...kkkk', '..knnnn', '.knwwnn', '.knwwnn', 'knnnnnn', 'knNnnnn', '.knNNNN', '..knnnn', '..k.k..', '.k...k.'],
      alt: ['...k.k.', '...k.k.'] } },

  // Trkač: mali i brz.
  runner: { r: 10, hp: 14, s: 158, d: 7, bite: 1, c: PAL.y, c2: PAL.o, drop: 1,
    spawn: { from: 2, weight: w => 3 + w },
    sprite: { scale: 2, eyes: [[3, 2]],
      rows: ['...kkk', '..kyyy', '.kywwy', '.kywwy', 'kyyyyy', 'kyoyyy', '.kyooo', '..kkkk', '.k.k..', 'k...k.'],
      alt: ['..k.k.', '..k.k.'] } },

  // Grmalj: spor, tvrd, obija po 3 udarca sa gomile.
  brute: { r: 27, hp: 170, s: 52, d: 22, bite: 3, c: PAL.n, c2: PAL.N, drop: 4, bar: 1,
    spawn: { from: 3, weight: w => 1 + w * .4 },
    sprite: { scale: 3, eyes: [[4, 5]],
      rows: ['.....kkkk', '...kkNNNN', '..kNnnnnn', '.kNnnnnnn', '.kNkkkkkk', 'kNnnwwnnn', 'kNnnwwnnn', 'kNnnnnnnn', 'kNnnkwkwk', 'kNnnnkkkk', 'kSSSSSSSS', 'kNnnnnnnn', '.kNNnnnnn', '..kkNNNNN', '..kNNk...', '.kNNNk...'],
      alt: ['...kNNk..', '...kNNNk.'] } },

  // Pljuvač: drži odstojanje i gađa. Pogodak u gomilu obija komad.
  spitter: { r: 15, hp: 38, s: 62, d: 8, bite: 1, c: PAL.g, c2: PAL.G, drop: 2, range: 340,
    spawn: { from: 3, weight: w => 2 + w * .3 },
    sprite: { scale: 2, eyes: [[3, 3]],
      rows: ['....kkk', '..kkggg', '.kggggg', '.kgwwgg', 'kggwwgg', 'kgggggg', 'kgGggkk', 'kgGggkG', '.kGGgkk', '..kkGGG', '..k.k..', '.k..k..'],
      alt: ['...k.k.', '...k.k.'] },
    behavior(e, dt, i) {
      const sp = e.sp, R = e.t.range;
      if (i.d < R * .8) { i.tx = -i.ny * sp * .7 - i.nx * sp * .3; i.ty = i.nx * sp * .7 - i.ny * sp * .3; }
      e.cd -= dt;
      if (e.cd <= 0 && i.d < R + G.pileR) {
        e.cd = rnd(1.8, 2.6);
        bullets.push({ x: e.x, y: e.y, vx: i.nx * 270, vy: i.ny * 270, l: 3 });
        part(e.x + i.nx * e.r, e.y + i.ny * e.r, i.nx * 80, i.ny * 80, .25, PAL.g, 4, 3);
      }
    } },

  // Demagnetizer: otima najbliže komade sa tvoje gomile.
  demag: { r: 18, hp: 80, s: 74, d: 10, bite: 1, c: PAL.B, c2: PAL.o, drop: 3, bar: 1,
    spawn: { from: 5, weight: w => 1 + w * .25 },
    sprite: { scale: 2, eyes: [[3, 5]],
      rows: ['......kk', '......ko', '...kkkko', '..kBBBBB', '.kBbBBBB', '.kBwwBBB', 'kBBwwBBB', 'kooooooo', 'kBBBBBBB', 'kooooooo', '.kBBBBBB', '..kkBBBB', '..k..k..', '.k...k..'],
      alt: ['...k.k..', '...k.k..'] },
    behavior(e, dt, i) {
      e.cd -= dt;
      if (e.cd > 0 || i.d >= 250 + G.pileR * .5 || !pile.length) return;
      e.cd = 2.2;
      const n = Math.min(pile.length, 3 + Math.floor(G.wave / 3));
      const srt = pile.slice().sort((a, b) => ((a.x - e.x) ** 2 + (a.y - e.y) ** 2) - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2));
      for (let k = 0; k < n; k++) { const it = srt[k], dx = e.x - it.x, dy = e.y - it.y, dd = Math.hypot(dx, dy) || 1; detach(it, dx / dd * 420, dy / dd * 420, 1.4); }
      e.zap = .3; SFX.rip(); ring(e.x, e.y, 90, PAL.b, .3);
    },
    drawMid(v) { const e = v.e; if (e.cd < .6) pring(v.b, v.cx, v.cy, (e.r * 1.6 - e.cd * 20) * v.Z, PAL.b, 2, e.cd * 4); } },

  // Bos: udarni talas obija komade i doziva puzavce. Dolazi na svaki WAVES.bossEvery talas.
  boss: { name: 'RĐAVA BUŠILICA', r: 62, hp: 2600, s: 46, d: 35, bite: 4, c: PAL.n, c2: PAL.N, drop: 30, bar: 1, boss: 1,
    sprite: { scale: 5,
      rows: ['.........kkkk', '.......kkNNNN', '.....kkNNnnnn', '....kNNnnnnnn', '...kNnnnnnnnn', '..kNnnkkkknnn', '..kNnkrrrrknn', '.kNnnkryyrknn', '.kNnnkrrrrknn', 'kNnnnnkkkknnn', 'kNnnnnnnnnnnn', 'kNSSSSSSSSSSS', 'kNSkSkSkSkSkS', 'kNSSSSSSSSSSS', 'kNnnnnnnnnnnn', 'kNnnkkkkkkkkk', 'kNnnkwkwkwkwk', 'kNnnkkkkkkkkk', '.kNnnnnnnnnnn', '..kNNnnnnnnnn', '...kkNNNNNNNN', '.....kkkkkkkk'] },
    behavior(e, dt, i) {
      e.cd -= dt;
      if (e.cd > 0 || i.d >= 520) return;
      e.cd = 5; SFX.slam(); shake(.6);
      ring(e.x, e.y, 320, PAL.o, .5); ring(e.x, e.y, 200, PAL.y, .35);
      for (const it of pile.slice().sort(() => Math.random() - .5).slice(0, 12)) knockOff(it, P.x, P.y, 380);
      if (i.d < 320) { P.vx += i.nx * 500; P.vy += i.ny * 500; }
      for (let k = 0; k < 3; k++) spawnEnemy('grunt', e.x + rnd(-80, 80), e.y + rnd(-80, 80));
    },
    // Zupci burgije koji se vrte oko tela.
    drawBack(v) {
      const { b, e, cx, cy, sc } = v;
      for (let k = 0; k < 10; k++) {
        const a = e.rot + k / 10 * TAU;
        for (const [rad, size, col] of [[.92, 3, PAL.S], [1.1, 2, PAL.s], [1.26, 1, PAL.w]]) {
          const s = Math.max(1, Math.round(size * sc)), R = e.r * rad * v.Z;
          b.fillStyle = PAL.k; b.fillRect(Math.round(cx + Math.cos(a) * R - s / 2) - 1, Math.round(cy + Math.sin(a) * R - s / 2) - 1, s + 2, s + 2);
          b.fillStyle = col; b.fillRect(Math.round(cx + Math.cos(a) * R - s / 2), Math.round(cy + Math.sin(a) * R - s / 2), s, s);
        }
      }
    } },
};
