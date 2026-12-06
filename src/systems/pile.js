// Gomila oko magneta: raspored, kapacitet, sabijanje i raspadanje, kačenje, otpadanje i ispaljivanje.
import { G, P, S, pile, junk, prune } from '../core/state.js';
import { PLAYER, PILE, FIRE, JUICE } from '../config.js';
import { GA, rnd } from '../util/math.js';
import { SFX } from '../data/sounds.js';
import { part, sparks, ring, ftext, hitstop, shake } from './fx.js';
import { emit } from './upgrades.js';

// Raspored "suncokret": svaki komad dobija stalni ugao, a poluprečnik raste sa ukupnom površinom.
// Koliko je komad sabijen: 1 = nov, PILE.compactMin = potpuno sabijen.
export function compactK(it) {
  const f = Math.min(1, Math.max(0, (it.age - PILE.decayStart) / PILE.compactTime));
  return 1 - (1 - PILE.compactMin) * f;
}

// Komadi koji predugo stoje na gomili se sabijaju (manji, ista masa), pa se raspadnu u prašinu.
function decayPile(dt) {
  let gone = 0;
  for (const it of pile) {
    it.age += dt;
    it.r = it.t.r * compactK(it);
    if (it.age >= it.crumble) { it.gone = 1; gone++; }
  }
  if (!gone) return;
  for (const it of pile) if (it.gone) {
    for (let i = 0; i < 6; i++) { const a = rnd(0, Math.PI * 2), v = rnd(40, 160); part(it.x, it.y, Math.cos(a) * v, Math.sin(a) * v, rnd(.3, .6), Math.random() < .5 ? '#8a5a2c' : '#6c6c80', rnd(1.5, 3), 1); }
  }
  SFX.clank();
  prune(pile, it => !it.gone);
  prune(junk, it => !it.gone);
}

export function updatePile(dt) {
  const C = PLAYER.core;
  decayPile(dt);
  const still = S.grind ? 1 - Math.min(1, Math.hypot(P.vx, P.vy) / PLAYER.speed) : 0; // stojiš: gomila melje
  G.spin += dt * PILE.spinSpeed * S.spin * (1 + still) / (1 + G.pileMass / PILE.spinMassDiv);
  let cum = 0, R = C, m = 0;
  const kk = 1 - Math.exp(-dt * PILE.follow);
  for (const it of pile) {
    cum += it.r * it.r;
    const d = Math.sqrt(C * C + cum / PILE.packing) + it.r * .3, an = it.sa + G.spin;
    it.x += P.vx * dt; it.y += P.vy * dt;
    it.x += (P.x + Math.cos(an) * d - it.x) * kk;
    it.y += (P.y + Math.sin(an) * d - it.y) * kk;
    it.a = an + it.ao; it.cd -= dt; it.sc += (1 - it.sc) * kk;
    if (d + it.r > R) R = d + it.r;
    m += it.m;
  }
  G.pileR = R; G.pileMass = m;
  refreshCapacity();
}

// Nagrada za talas se sabira sa izabranom nadogradnjom.
export function refreshCapacity() {
  const cleared = G.clearedWaves || 0;
  G.capN = PILE.max + PILE.slotsPerWave * cleared + (S.capN || 0);
  G.capM = PILE.capBase + PILE.capPerWave * cleared + (S.capM || 0);
}

export function canAttach(it) {
  return !!it && it.st === 0 && pile.length < G.capN && pile.reduce((sum,o)=>sum+o.m,0)+it.m <= G.capM;
}
export function attach(it) {
  if (!canAttach(it)) return false;
  it.age = it.age || 0; it.crumble = it.crumble || PILE.crumbleAt + (S.crumble || 0) + rnd(0, PILE.crumbleJitter); // starost se pamti i kad ga ispališ
  it.st = 1; it.sa = G.slot++ * GA; it.hp = it.t.hp + S.armor; it.sc = 1.7; it.fired = 0; it.back = 0; it.ph = null; it.vx = it.vy = 0;
  pile.push(it); G.pileMass += it.m;
  if (S.grabHeal && P.hp > 0 && P.hp < P.mhp) P.hp = Math.min(P.mhp, P.hp + S.grabHeal); // nadogradnja: otpad leči
  if (pile.length > G.best) G.best = pile.length;
  SFX.clink(it.m);
  if (it.m >= 10) { sparks(it.x, it.y, 10, 260, '#2cf0ff'); ftext(it.x, it.y - it.r, it.t.n.toUpperCase() + '!', '#2cf0ff', 18); }
  return true;
}

export function detach(it, vx, vy, pt) {
  const i = pile.indexOf(it);
  if (i >= 0) { pile.splice(i, 1); G.pileMass = Math.max(0,G.pileMass-it.m); }
  it.st = 0; it.vx = vx; it.vy = vy; it.va = rnd(-8, 8); it.pt = pt;
}

export function knockOff(it, fromX, fromY, sp) {
  const dx = it.x - fromX, dy = it.y - fromY, d = Math.hypot(dx, dy) || 1;
  detach(it, dx / d * sp, dy / d * sp, 1);
  sparks(it.x, it.y, 5, 220); SFX.clank();
}

export function fire() {
  if (!pile.length || G.fireCd > 0) return;
  const a = P.face, ca = Math.cos(a), sa = Math.sin(a), m = G.pileMass, n = pile.length;
  for (const it of pile) {
    const sp = rnd(FIRE.speedMin, FIRE.speedMax) * S.fire / (1 + it.m * .006), dev = rnd(-FIRE.spread, FIRE.spread);
    it.st = 2; it.vx = Math.cos(a + dev) * sp + P.vx; it.vy = Math.sin(a + dev) * sp + P.vy;
    it.va = rnd(-22, 22); it.hits = new Set(); it.ex = 0; it.fired = 1; it.pt = 0; it.ph = null;
  }
  pile.length = 0; G.pileMass = 0;
  G.fireCd = FIRE.cooldown / S.fire * S.fireCd; G.fired++; G.firstFire = true; G.atk = .47;
  const recoil = Math.min(FIRE.recoilMax, FIRE.recoilBase + m * FIRE.recoilPerMass) * S.recoil;
  P.vx -= ca * recoil; P.vy -= sa * recoil;
  hitstop(Math.min(.12, .03 + m / 3000)); SFX.fire(m);
  shake(JUICE.shake.fire + m * JUICE.shake.firePerMass); G.sqP = .18; // ekran se trese, junak se zgnječi od trzaja
  for (let i = 0; i < 18 + Math.min(40, n / 3); i++) { const d = a + rnd(-.5, .5), v = rnd(200, 900); part(P.x + ca * 20, P.y + sa * 20, Math.cos(d) * v, Math.sin(d) * v, rnd(.15, .4), Math.random() < .6 ? '#ffe02c' : '#2cf0ff', rnd(1.5, 3), 0); }
  ring(P.x, P.y, 60 + Math.min(200, n * 1.2), '#2cf0ff', .3);
  emit('onFire');
}
