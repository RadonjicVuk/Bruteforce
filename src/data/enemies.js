// Vrste neprijatelja. Nov neprijatelj = nov unos ovde, ništa drugo ne treba menjati.
//   r: veličina  hp: zdravlje  s: brzina  d: šteta igraču  bite: koliko obija komad gomile
//   drop: koliko otpada ispušta   c, c2: boje za čestice kad pogine
//   spawn: { from: prvi talas, weight: w => težina u talasu w }  (bez spawn = ne dolazi sam)
//   sprite: pixel mreža u stilu automata s početka 80-ih (slova iz data/palette.js, '.' providno)
//     scale: koliko piksela igre je jedan piksel mreže (1 = 2 svetske jedinice)
//     mirror: redovi su leva polovina + srednja kolona (default true)
//     rows: frejm A   alt: zamena za poslednje redove u frejmu B (koraci, kao kod svemirskih osvajača)
//   role: (opciono) uloga iz data/sheets.js; ako postoji PNG za tu ulogu, crta se iz sheeta umesto iz `sprite`
//   Opcione oznake: bar (traka zdravlja), boss
//   Opcione kuke (dobijaju v = { b, e, cx, cy, sc, ss, Z }, crtaju se u pikselima bafera):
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
  // Dron: osnovni neprijatelj, okrugao robot sa crvenim okom i mlaznikom.
  grunt: { role: 'enemy_basic', r: 14, hp: 28, s: 88, d: 10, bite: 1, c: PAL.s, c2: PAL.r, drop: 1,
    spawn: { from: 1, weight: () => 10 },
    sprite: { scale: 1,
      rows: ['ss.....', 'sss..SS', '.s.SSss', '..SSsss', '.SSsrrr', '.SSsrwr', '..SSsss', '...SSSS', '......o'],
      alt: ['...SSSS', '......y'] } },

  // Izviđač: mali brzi robot-pauk.
  runner: { r: 10, hp: 14, s: 158, d: 7, bite: 1, c: PAL.y, c2: PAL.o, drop: 1,
    spawn: { from: 2, weight: w => 3 + w },
    sprite: { scale: 1,
      rows: ['....y', '..yyy', '.yyyy', 'yyyyr', 'y.yyy', '..y.y', '.y...'],
      alt: ['..y.y', '..y..'] } },

  // Teški mek: hodajući oklopni robot, spor i tvrd, obija po 3 komada sa gomile.
  brute: { role: 'miniboss', r: 27, hp: 170, s: 52, d: 22, bite: 3, c: PAL.S, c2: PAL.d, drop: 4, bar: 1,
    spawn: { from: 3, weight: w => 1 + w * .4 },
    sprite: { scale: 1,
      rows: ['......SSSSS', '....SSsssss', '...Ssssssss', '..Sssrrrrrr', '..SssRRRRRR', '...Ssssssss', 'oSSSSSSSSSS', 'SsssSdddddd',
        'SsssSdSSSSS', 'SsssSdSssss', 'SSSSSdSssss', '.Sss.dddddd', '....SSSSSSS', '....Sss....', '...SSss....', '...SSSS....', '..SSSSS....'],
      alt: ['...Sss.....', '...SSss....', '..SSSSS....'] } },

  // Strelac: vojnik u zelenom oklopu sa narandžastim vizirom. Drži odstojanje i puca, pogodak u gomilu obija komad.
  spitter: { role: 'enemy_assault', r: 15, hp: 38, s: 62, d: 8, bite: 1, c: PAL.g, c2: PAL.G, drop: 2, range: 340,
    spawn: { from: 3, weight: w => 2 + w * .3 },
    sprite: { scale: 1,
      rows: ['...GGG', '..Gggg', '..Gooo', '...ggg', 'GGgggg', 'Gg.Ggg', 'g..ggg', '...g..', '...g..'],
      alt: ['..g...', '....g.'] },
    behavior(e, dt, i) {
      const sp = e.sp, R = e.t.range;
      if (i.d < R * .8) { i.tx = -i.ny * sp * .7 - i.nx * sp * .3; i.ty = i.nx * sp * .7 - i.ny * sp * .3; }
      e.cd -= dt;
      if (e.cd <= 0 && i.d < R + G.pileR) {
        e.cd = rnd(1.8, 2.6);
        bullets.push({ x: e.x, y: e.y, vx: i.nx * 270, vy: i.ny * 270, l: 3 }); e.at = .3;
        part(e.x + i.nx * e.r, e.y + i.ny * e.r, i.nx * 80, i.ny * 80, .25, PAL.g, 4, 3);
      }
    } },

  // Ometač: ljubičasti robot sa antenom, kida najbliže komade sa tvoje gomile.
  demag: { r: 18, hp: 80, s: 74, d: 10, bite: 1, c: PAL.p, c2: PAL.b, drop: 3, bar: 1,
    spawn: { from: 5, weight: w => 1 + w * .25 },
    sprite: { scale: 1,
      rows: ['......w', '......p', '...pppp', '..ppSSS', '.ppSbbb', '.ppSbwb', '.ppSbbb', '..ppSSS', '...pppp', '..p...p', '.p.....'],
      alt: ['..p..p.', '...p...'] },
    behavior(e, dt, i) {
      e.cd -= dt;
      if (e.cd > 0 || i.d >= 250 + G.pileR * .5 || !pile.length) return;
      e.cd = 2.2;
      const n = Math.min(pile.length, 3 + Math.floor(G.wave / 3));
      const srt = pile.slice().sort((a, b) => ((a.x - e.x) ** 2 + (a.y - e.y) ** 2) - ((b.x - e.x) ** 2 + (b.y - e.y) ** 2));
      for (let k = 0; k < n; k++) { const it = srt[k], dx = e.x - it.x, dy = e.y - it.y, dd = Math.hypot(dx, dy) || 1; detach(it, dx / dd * 420, dy / dd * 420, 1.4); }
      e.zap = .3; e.at = .4; SFX.rip(); ring(e.x, e.y, 90, PAL.b, .3);
    },
    drawMid(v) { const e = v.e; if (e.cd < .6) pring(v.b, v.cx, v.cy, (e.r * 1.6 - e.cd * 20) * v.Z, PAL.b, 3, e.cd * 4); } },

  // Bos: Gvozdeni kolos, ogromna glava ratne mašine. Udarni talas obija komade i doziva dronove. Dolazi na svaki WAVES.bossEvery talas.
  boss: { role: 'boss', name: 'GVOZDENI KOLOS', r: 62, hp: 2600, s: 46, d: 35, bite: 4, c: PAL.s, c2: PAL.r, drop: 30, bar: 1, boss: 1,
    sprite: { scale: 2,
      rows: ['..........dddddd', '.......dddSSSSSS', '.....ddSSSSSSSSS', '....dSSSSSSSSSSS', '...dSSSSSSSSSSSS', '..dSSSSSSSSSSSSS',
        '..dSSSSRRRRSSSSS', '.dSSSSRrrrrRSSSS', '.dSSSSRryyrRSSSS', '.dSSSSRryyrRSSSS', 'dSSSSSRrrrrRSSSS', 'dSSSSSSRRRRSSSSS', 'dSSSSSSSSSSSSSSS',
        'dSssssssssssssss', 'dSsrsrsrsrsrsrsr', 'dSssssssssssssss', 'dSSSSSSSSSSSSSSS', 'dSSSSRRRRRRRRRRR', 'dSSSSRwRwRwRwRwR', 'dSSSSRRRRRRRRRRR',
        'dSSSSSSSSSSSSSSS', '.dSSSSSSSSSSSSSS', '.ddSSSSSSSSSSSSS', '..ddSSSSSSSSSSSS', '...dddSSSSSSSSSS', '.....ddddddddddd', '........dddddddd'],
      alt: ['.....ddddddddddd', '.......ddddddddd'] },
    behavior(e, dt, i) {
      e.cd -= dt;
      if (e.cd > 0 || i.d >= 520) return;
      e.cd = 5; e.at = .5; SFX.slam(); shake(.6);
      ring(e.x, e.y, 320, PAL.o, .5); ring(e.x, e.y, 200, PAL.y, .35);
      for (const it of pile.slice().sort(() => Math.random() - .5).slice(0, 12)) knockOff(it, P.x, P.y, 380);
      if (i.d < 320) { P.vx += i.nx * 500; P.vy += i.ny * 500; }
      for (let k = 0; k < 3; k++) spawnEnemy('grunt', e.x + rnd(-80, 80), e.y + rnd(-80, 80));
    },
    // Zupci burgije koji se vrte oko tela: kockice od 1-2 piksela.
    drawBack(v) {
      const { b, e, cx, cy } = v, k = v.ss;
      for (let i = 0; i < 12; i++) {
        const a = e.rot + i / 12 * TAU;
        for (const [rad, size, col] of [[.9, 3, PAL.S], [1.04, 2, PAL.s], [1.16, 1, PAL.w]]) {
          const s = Math.max(1, Math.round(size * k)), R = e.r * rad * v.Z;
          b.fillStyle = col; b.fillRect(Math.round(cx + Math.cos(a) * R - s / 2), Math.round(cy + Math.sin(a) * R - s / 2), s, s);
        }
      }
    } },
};
