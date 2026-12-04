// Otpad na zemlji i u letu: privlačenje magnetom, ispaljeni komadi, stvaranje novog otpada.
import { G, P, S, junk, pile, enemies } from '../core/state.js';
import { WORLD, JUNK, MAGNET, FIRE } from '../config.js';
import { JUNK_TYPES as JT, junkIndex } from '../data/junk.js';
import { rnd, ri, clamp, wpick, TAU } from '../util/math.js';
import { attach } from './pile.js';
import { hurtE } from './combat.js';
import { sparks } from './fx.js';
import { emit } from './upgrades.js';
import { SFX } from '../data/sounds.js';

// Nasumična vrsta do indeksa maxI; bias > 0 daje teže stvari češće.
export function jtype(maxI, bias) { return wpick(JT.slice(0, maxI + 1), t => t.w * (1 + (bias || 0) * JT.indexOf(t))); }

export function mkJunk(t, x, y) {
  const j = { t, x, y, vx: 0, vy: 0, a: rnd(0, TAU), va: 0, r: t.r, m: t.m, hp: t.hp,
    st: 0,       // 0 slobodan, 1 na gomili, 2 leti
    pt: 0,       // vreme dok magnet ne može da ga uhvati
    cd: 0, sc: 1, sa: 0, ao: rnd(0, TAU),
    v: t.variants ? t.k + ri(0, t.variants.length - 1) : t.k, // ključ spritea
    fired: 0, hits: null, ex: 0, hv: 0 };
  junk.push(j);
  return j;
}

export function inWorld(x, y, m) { const H = WORLD.half; return [clamp(x, -H + m, H - m), clamp(y, -H + m, H - m)]; }

export function seedJunk() {
  const H = WORLD.half, s = JUNK.start;
  for (let i = 0; i < s.loose; i++) { const [x, y] = inWorld(rnd(-H, H), rnd(-H, H), 30); if (Math.hypot(x, y) > 140) mkJunk(jtype(junkIndex('barrel')), x, y); }
  for (let i = 0; i < s.carts; i++) { const [x, y] = inWorld(rnd(-H, H), rnd(-H, H), 60); if (Math.hypot(x, y) > 400) mkJunk(JT[junkIndex('cart')], x, y); }
  for (let i = 0; i < s.cars; i++) { const [x, y] = inWorld(rnd(-H, H), rnd(-H, H), 80); if (Math.hypot(x, y) > 600) mkJunk(JT[junkIndex('car')], x, y); }
  for (let i = 0; i < s.starters; i++) { const a = rnd(0, TAU), d = rnd(50, 190); mkJunk(JT[ri(0, 3)], Math.cos(a) * d, Math.sin(a) * d); }
}

function updateFlying(it, dt) {
  const H = WORLD.half;
  it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.va * dt;
  const f = Math.exp(-dt * FIRE.friction); it.vx *= f; it.vy *= f;
  if (Math.abs(it.x) > H) { it.x = Math.sign(it.x) * H; it.vx *= -.6; }
  if (Math.abs(it.y) > H) { it.y = Math.sign(it.y) * H; it.vy *= -.6; }
  const sp = Math.hypot(it.vx, it.vy);
  for (const e of enemies) {
    if (e.dead || it.hits.has(e)) continue;
    const q = (e.x - it.x) ** 2 + (e.y - it.y) ** 2;
    if (q < (e.r + it.r) ** 2) {
      it.hits.add(e);
      hurtE(e, it.t.d * FIRE.dmgMult * S.dmg * S.fire * clamp(sp / 850, .5, 1.4), it.vx / sp, it.vy / sp, 220 + it.m * 8);
      sparks(it.x, it.y, 4, 300); SFX.hit();
      it.vx *= .8; it.vy *= .8;
      emit('onProjectileHit', it, e);
    }
  }
  if (sp < FIRE.settleSpeed) { it.st = 0; it.pt = S.recall ? 0 : .5; }
}

function updateLoose(it, dt, R2) {
  it.pt -= dt;
  const f = Math.exp(-dt * 4);
  it.vx *= f; it.vy *= f; it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.va * dt; it.va *= f; it.hv = 0;
  if (it.pt > 0 || pile.length >= G.cap || !G.hold) return; // pun kapacitet ili ruka nije u pesnici: ne vuče
  const dx = P.x - it.x, dy = P.y - it.y, q = dx * dx + dy * dy, rng = it.fired && S.recall ? MAGNET.recallRange : R2;
  if (q >= rng * rng) return;
  if (it.m > G.capM) { it.hv = 2; return; } // preteško, crta se crveni krug
  const d = Math.sqrt(q) || 1;
  const fo = (1 - Math.min(1, d / rng)) * MAGNET.pullStrength * S.pull + MAGNET.pullBase;
  it.vx += dx / d * fo * dt; it.vy += dy / d * fo * dt;
  const s = Math.hypot(it.vx, it.vy), mx = MAGNET.maxSpeed * S.pull;
  if (s > mx) { it.vx *= mx / s; it.vy *= mx / s; }
  it.hv = 1;
  if (d < G.pileR + it.r * MAGNET.attachFactor) attach(it);
}

export function updateJunk(dt) {
  const R2 = G.pileR + S.range;
  let loose = 0;
  for (const it of junk) {
    if (it.st === 1) continue;
    if (it.st === 2) { updateFlying(it, dt); continue; }
    loose++;
    updateLoose(it, dt, R2);
  }
  // novi otpad se stalno pojavljuje van ekrana
  G.junkT -= dt;
  if (G.junkT <= 0) {
    G.junkT = JUNK.ambientEvery;
    if (loose < JUNK.ambientMaxLoose && junk.length < JUNK.max) {
      const a = rnd(0, TAU), d = rnd(JUNK.ambientMin, JUNK.ambientMax);
      const [x, y] = inWorld(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, 30);
      mkJunk(jtype(Math.min(junkIndex('cart'), 5 + Math.floor(G.wave / 3)), G.wave * .04), x, y);
    }
  }
}
