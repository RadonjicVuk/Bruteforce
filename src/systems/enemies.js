// Kretanje neprijatelja, sudar sa gomilom i igračem, razdvajanje, projektili.
import { G, P, S, pile, enemies, bullets, view, cam, prune } from '../core/state.js';
import { PLAYER, PILE, WAVES } from '../config.js';
import { ENEMIES, playAction } from '../data/enemies.js';
import { rnd, wpick, TAU } from '../util/math.js';
import { SFX } from '../data/sounds.js';
import { part, sparks, impact } from './fx.js';
import { hurtE, killE, hurtP } from './combat.js';
import { knockOff } from './pile.js';
import { inWorld } from './junk.js';

export function spawnEnemy(k, x, y) {
  const t = ENEMIES[k], w = G.wave;
  const sc = WAVES.hpMult * (t.boss ? 1 + (w / WAVES.bossEvery - 1) * .7 : 1 + (w - 1) * WAVES.hpPerWave + (w - 1) ** 2 * WAVES.hpQuad);
  const n = t.boss ? 16 : 10;
  const e = { k, t, x, y, vx: 0, vy: 0, kx: 0, ky: 0, r: t.r, hp: t.hp * sc, mhp: t.hp * sc, mass: (t.r / 14) ** 2,
    fl: 0, sqT: 0, at: 0, action: 'attack', actionT: 0, hitT: 0, hitElapsed: 0, hitAnim: 'hit', facing: x > P.x, pt: 0, pd: 0, cd: rnd(1, 3), wob: rnd(0, TAU), rot: rnd(0, TAU), zap: 0, dead: 0,
    sp: t.s * (1 + Math.min(WAVES.speedMaxBonus, (w - 1) * WAVES.speedPerWave)) * rnd(.9, 1.1),
    sh: Array.from({ length: n }, (_, i) => t.spike ? (i % 2 ? .8 : 1.18) : rnd(.86, 1.1)) };
  enemies.push(e);
  return e;
}

// Grupa neprijatelja tik van ekrana.
export function spawnAround(k, count) {
  const a = rnd(0, TAU), d = Math.max(cam.viewW / 2 + 80, cam.viewH / 2 + 80, WAVES.spawnMin);
  for (let i = 0; i < count; i++) { const [x, y] = inWorld(P.x + Math.cos(a) * d + rnd(-60, 60), P.y + Math.sin(a) * d + rnd(-60, 60), 30); spawnEnemy(k, x, y); }
}

// Koja vrsta dolazi u talasu w, po spawn tabelama iz data/enemies.js.
export function pickEnemyType(w) {
  const opts = Object.entries(ENEMIES).filter(([, t]) => t.spawn && w >= t.spawn.from);
  return wpick(opts, ([, t]) => t.spawn.weight(w))[0];
}

export function updateEnemies(dt) {
  const pv = Math.hypot(P.vx, P.vy), knock = [];
  for (const e of enemies) {
    e.at -= dt; e.actionT += dt; e.hitT -= dt; e.hitElapsed += dt;
    if (e.dead) continue;
    const t = e.t;
    if (e.pt > 0) { // otrov
      e.pt -= dt; e.hp -= e.pd * dt;
      if (Math.random() < dt * 8) part(e.x + rnd(-e.r, e.r), e.y + rnd(-e.r, e.r), 0, -30, .5, '#3cf04a', 2.5, 1);
      if (e.hp <= 0) { killE(e); continue; }
    }
    e.fl -= dt; e.sqT -= dt; e.zap -= dt; e.rot += dt * (t.boss ? 1.5 : .6);
    const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, nx = dx / d, ny = dy / d;
    const info = { d, nx, ny, tx: nx * e.sp, ty: ny * e.sp };
    if (t.behavior) t.behavior(e, dt, info);
    if (e.hitT > 0 && e.hitAnim === 'knockdown') { info.tx = 0; info.ty = 0; }
    if (Math.abs(dx) > 2) e.facing = dx < 0;
    const ks = 1 - Math.exp(-dt * 4);
    e.vx += (info.tx - e.vx) * ks; e.vy += (info.ty - e.vy) * ks;
    const kd = Math.exp(-dt * 6); e.kx *= kd; e.ky *= kd;
    e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt;
    [e.x, e.y] = inWorld(e.x, e.y, e.r);
    if (d < G.pileR + e.r) hitPile(e, pv, knock, dt);
    if (!e.dead && Math.hypot(P.x - e.x, P.y - e.y) < PLAYER.core + e.r) { hurtP(Math.round(t.d * WAVES.contactMult), e.x, e.y); e.kx -= nx * 200; e.ky -= ny * 200; }
  }
  for (const it of knock) if (it.st === 1) knockOff(it, P.x, P.y, rnd(260, 380));
  separate();
  prune(enemies, e => !e.dead);
}

// Neprijatelj udara u gomilu. Dok stojiš, aura ga samo usporava i slabo grebe, pa se probija do tebe
// i obija komade; tek kad nabiješ gomilu u njega (brzina igrača) ona ga odbacuje i jako udara.
function hitPile(e, pv, knock, dt) {
  const ram = Math.min(1, pv / PLAYER.speed);
  let px = 0, py = 0;
  for (const it of pile) {
    const ex = e.x - it.x, ey = e.y - it.y, r2 = it.r + e.r, q = ex * ex + ey * ey;
    if (q >= r2 * r2 || q <= .01) continue;
    const dd = Math.sqrt(q), qx = ex / dd, qy = ey / dd, ov = r2 - dd;
    px += qx * ov; py += qy * ov;
    if (it.cd > 0) continue;
    it.cd = PILE.hitCooldown;
    const hit = Math.max(ram, S.grind); // grind (nadogradnja): i kad stojiš, gomila udara punom snagom
    const mult = (.7 + .5 * pv / 275 + .25 * S.spin) * (PILE.idleDmg + (1 - PILE.idleDmg) * hit); // nabijanje i vrtnja jačaju udarac
    hurtE(e, it.t.d * S.dmg * S.ram * mult, qx, qy, 170 * S.knock * (PILE.idleKnock + (1 - PILE.idleKnock) * ram));
    impact((e.x + it.x) / 2, (e.y + it.y) / 2, ram > .7); SFX.hit();
    it.hp -= e.t.bite * PILE.biteMult; if (!e.dead) playAction(e, e.flying ? 'fly_attack' : 'attack'); // animacija napada
    if (S.thorns && !e.dead) hurtE(e, S.thorns * S.dmg, qx, qy, 0); // bodlje: ko grize gomilu, boli ga
    if (it.hp <= 0 && !knock.includes(it)) knock.push(it);
    if (e.dead) break;
  }
  // Gomila ga gura nazad najviše ovoliko: deo njegove brzine (resist < 1, pa ipak napreduje) + guranje pri nabijanju.
  const pm = Math.hypot(px, py), lim = dt * (e.sp * PILE.resist + pv * PILE.ramPush);
  if (pm > lim) { px *= lim / pm; py *= lim / pm; }
  e.x += px; e.y += py;
}
// Razmicanje neprijatelja. Mreža ćelija pa se porede samo susedi, a ne svaki sa svakim
// (150 neprijatelja: ~11 000 parova → par stotina). Veliki (bos) idu u poseban spisak i porede se sa svima.
const CELL = 64, cells = new Map(), bigs = [];
const cellKey = (cx, cy) => (cx + 512) * 1024 + (cy + 512);

function push(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, r2 = a.r + b.r, q = dx * dx + dy * dy;
  if (q < r2 * r2 && q > .01) {
    const d = Math.sqrt(q), ov = (r2 - d) / 2, ux = dx / d, uy = dy / d, wa = b.mass / (a.mass + b.mass);
    a.x -= ux * ov * wa; a.y -= uy * ov * wa; b.x += ux * ov * (1 - wa); b.y += uy * ov * (1 - wa);
  }
}

export function separate() {
  if (cells.size > 800) cells.clear(); else for (const list of cells.values()) list.length = 0;
  bigs.length = 0;
  for (const e of enemies) {
    if (e.dead) continue;
    if (e.r * 2 > CELL) { bigs.push(e); continue; }
    const k = cellKey(Math.floor(e.x / CELL), Math.floor(e.y / CELL));
    let list = cells.get(k); if (!list) cells.set(k, list = []);
    list.push(e);
  }
  for (const [k, list] of cells) {
    if (!list.length) continue;
    const cx = Math.floor(k / 1024) - 512, cy = k % 1024 - 512;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) push(list[i], list[j]);
    // pola suseda (desno, dole-levo, dole, dole-desno), da se svaki par poredi tačno jednom
    for (const [ox, oy] of [[1, 0], [-1, 1], [0, 1], [1, 1]]) {
      const nb = cells.get(cellKey(cx + ox, cy + oy));
      if (nb) for (const a of list) for (const b of nb) push(a, b);
    }
  }
  for (const a of bigs) for (const b of enemies) if (a !== b && !b.dead && (b.r * 2 <= CELL || bigs.indexOf(b) > bigs.indexOf(a))) push(a, b);
}

export function updateBullets(dt) {
  for (const b of bullets) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
    const q = Math.hypot(b.x - P.x, b.y - P.y);
    if (q < G.pileR + 6 && pile.length) {
      let best = null, bd = 1e9;
      for (const it of pile) { const z = (it.x - b.x) ** 2 + (it.y - b.y) ** 2; if (z < bd) { bd = z; best = it; } }
      if (best && bd < (best.r + PILE.shieldReach) ** 2) { knockOff(best, P.x, P.y, 300); b.l = 0; sparks(b.x, b.y, 6, 200, '#3cf04a'); }
    }
    if (b.l > 0 && q < PLAYER.core + 6) { hurtP(b.damage || 8, b.x, b.y); b.l = 0; }
  }
  prune(bullets, b => b.l > 0);
}
