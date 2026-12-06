// Rivalski magnet: neprijatelj sa zastavicom `rival` u data/enemies.js (bos) je mračna verzija tebe.
// - Ima svoju gomilu otpada (komadi sa st 3 i it.owner = on), koja se vrti oko njega.
// - Vuče slobodan otpad kao i ti (ko jače vuče, taj ga dobija) i otima komade sa tvoje gomile:
//   svaki komad ima it.tug od -1 (tvoj) do +1 (njegov), kao konopac; pesnica (G.hold) te drži jače.
// - Gomila mu je oklop (upija deo štete, pogoci obijaju komade) i oružje (baca je na tebe, it.foe).
// - Finale: ispod RIVAL.novaAt zdravlja puni svoju supernovu i tebi napuni energiju. Ako tada pokreneš
//   svoju, supernove se sudare (novaClash) i pobeđuje veća gomila. Ako ne, njegova te pogodi sama.
// Brojevi su u RIVAL (config.js), crtanje u gfx/rival.js.
import { G, P, S, junk, pile, enemies } from '../core/state.js';
import { RIVAL, ENERGY, PILE } from '../config.js';
import { GA, rnd, TAU } from '../util/math.js';
import { SFX } from '../data/sounds.js';
import { attach, canAttach, detach, knockOff } from './pile.js';
import { hurtE, hurtP } from './combat.js';
import { part, sparks, ring, ftext, banner, shake, flash, hitstop, slowmo, impact } from './fx.js';

export const isRival = e => !!(e && e.t.rival);
export const rivalPile = e => (e.rp || (e.rp = []));
export const rivalMass = e => rivalPile(e).reduce((s, it) => s + it.m, 0);
export const rivalBusy = e => !!e.nova; // dok puni supernovu stoji u mestu
const playerMass = () => pile.reduce((s, it) => s + it.m, 0);

export function rivalAttach(e, it) {
  const rp = rivalPile(e);
  if (rp.length >= RIVAL.maxN || rivalMass(e) + it.m > RIVAL.capMass) return false;
  if (it.st === 1) detach(it, 0, 0, 0);
  it.st = 3; it.owner = e; it.sa = (e.slot = (e.slot || 0) + 1) * GA; it.hp = it.t.hp;
  it.vx = it.vy = 0; it.fired = 0; it.foe = 0; it.tug = 0; it.sc = 1.5; it.hv = 0;
  rp.push(it);
  SFX.clink(it.m);
  return true;
}

// Skida komad sa rivalove gomile; ostaje slobodan (st 0) sa datom brzinom.
export function rivalDrop(it, vx, vy, pt = .4) {
  const e = it.owner, rp = e ? rivalPile(e) : null, i = rp ? rp.indexOf(it) : -1;
  if (i >= 0) rp.splice(i, 1);
  it.st = 0; it.owner = null; it.tug = 0; it.vx = vx; it.vy = vy; it.va = rnd(-8, 8); it.pt = pt;
}

// Gomila kao oklop: zove se iz combat.js (hurtE) pre nego što šteta stigne do rivala.
export function rivalShield(e, dmg, nx, ny) {
  const rp = rivalPile(e);
  if (!rp.length) return dmg;
  // pogođen je komad najbliži strani sa koje je udarac došao
  let best = rp[0], bd = -1e9;
  for (const it of rp) { const s = -((it.x - e.x) * nx + (it.y - e.y) * ny); if (s > bd) { bd = s; best = it; } }
  best.hp -= dmg * RIVAL.chip;
  if (best.hp <= 0) { rivalDrop(best, -nx * 260 + rnd(-60, 60), -ny * 260 + rnd(-60, 60), .6); sparks(best.x, best.y, 6, 220, '#ff3cf0'); SFX.clank(); }
  return dmg * (1 - Math.min(RIVAL.armorMax, rivalMass(e) / RIVAL.armorDiv));
}

// Napad: baca celu gomilu na tebe. Vraća false ako nema dovoljno komada.
export function rivalThrow(e) {
  const rp = rivalPile(e);
  if (rp.length < RIVAL.throwMin) return false;
  const a = Math.atan2(P.y - e.y, P.x - e.x);
  for (const it of rp.slice()) {
    const sp = RIVAL.throwSpeed * rnd(.85, 1.15) / (1 + it.m * .01), d = a + rnd(-.22, .22);
    rivalDrop(it, Math.cos(d) * sp, Math.sin(d) * sp, 0);
    it.st = 2; it.foe = 1; it.hits = new Set(); it.va = rnd(-18, 18); it.fired = 0;
  }
  ring(e.x, e.y, e.r * 2, '#ff3cf0', .3);
  return true;
}

// Bačen komad (it.foe) leti ka tebi: tvoja gomila ga zaustavlja (komad koji ga primi otpadne), inače boli.
// Zove se iz systems/junk.js umesto sudara sa neprijateljima. Vraća true kad je komad zaustavljen.
export function foeHit(it) {
  const q = Math.hypot(it.x - P.x, it.y - P.y);
  if (pile.length && q < G.pileR + it.r) {
    let best = null, bd = 1e9;
    for (const p of pile) { const z = (p.x - it.x) ** 2 + (p.y - it.y) ** 2; if (z < bd) { bd = z; best = p; } }
    if (best && bd < (best.r + it.r + PILE.shieldReach) ** 2) {
      knockOff(best, P.x, P.y, 260); impact(it.x, it.y, it.m >= 8, '#ff3cf0');
      it.vx *= -.25; it.vy *= -.25; it.st = 0; it.foe = 0; it.pt = .3;
      return true;
    }
  }
  if (q < 16 + it.r) {
    hurtP(Math.max(2, Math.round(it.t.d * RIVAL.throwDmg)), it.x, it.y);
    it.vx *= -.2; it.vy *= -.2; it.st = 0; it.foe = 0; it.pt = .3;
    return true;
  }
  return false;
}

function layout(e, dt) {
  const rp = rivalPile(e), C = e.r * 1.05, kk = 1 - Math.exp(-dt * PILE.follow * .6);
  e.spin = (e.spin || 0) + dt * RIVAL.spin;
  let cum = 0, R = C;
  for (const it of rp) {
    cum += it.r * it.r;
    const d = Math.sqrt(C * C + cum / PILE.packing) + it.r * .3, an = it.sa + e.spin;
    it.x += (e.x + Math.cos(an) * d - it.x) * kk; it.y += (e.y + Math.sin(an) * d - it.y) * kk;
    it.a = an + it.ao; it.sc += (1 - it.sc) * kk;
    if (d + it.r > R) R = d + it.r;
  }
  e.pr = R; // poluprečnik njegove gomile (za crtanje)
}

// Vuče slobodan otpad (sabira se sa tvojim privlačenjem, pa jači uzima).
function pullLoose(e, dt, mult) {
  const rng = e.r + RIVAL.range * Math.sqrt(mult);
  for (const it of junk) {
    if (it.st !== 0 || it.pt > 0) continue;
    const dx = e.x - it.x, dy = e.y - it.y, d = Math.hypot(dx, dy) || 1;
    if (d >= rng) continue;
    const fo = ((1 - d / rng) * RIVAL.pullStrength + RIVAL.pullBase) * mult;
    it.vx += dx / d * fo * dt; it.vy += dy / d * fo * dt;
    const s = Math.hypot(it.vx, it.vy), mx = RIVAL.maxSpeed * mult;
    if (s > mx) { it.vx *= mx / s; it.vy *= mx / s; }
    if (it.hv !== 1) it.hv = 3; // gfx/rival.js crta ljubičaste linije
    if (d < (e.pr || e.r) + it.r * .5 && !rivalAttach(e, it)) it.hv = 0;
  }
}

// Konopac: isti komad vučete obojica. tug ide ka +1 kad on jače vuče, ka -1 kad ti.
function tugOfWar(e, dt, mult) {
  const rng = e.r + RIVAL.range * Math.sqrt(mult), hold = (G.hold ? RIVAL.holdFist : RIVAL.holdIdle) * S.pull;
  for (const it of pile.slice()) { // komadi sa tvoje gomile
    const d = Math.hypot(it.x - e.x, it.y - e.y);
    const pullR = d < rng ? RIVAL.steal * mult * (1 - d / rng) : 0;
    it.tug = Math.min(1, Math.max(0, (it.tug || 0) + (pullR - hold) * dt));
    if (it.tug >= 1) {
      if (rivalAttach(e, it)) { sparks(it.x, it.y, 6, 200, '#ff3cf0'); if (it.m >= 8) ftext(it.x, it.y - it.r, 'OTEO!', '#ff3cf0', 14); }
      else it.tug = .9;
    }
  }
  const myR = G.pileR + S.range;
  for (const it of rivalPile(e).slice()) { // komadi sa njegove gomile
    const d = Math.hypot(it.x - P.x, it.y - P.y);
    const pullP = G.hold && d < myR ? RIVAL.reclaim * S.pull * (1 - d / myR) : 0;
    it.tug = Math.max(-1, Math.min(0, (it.tug || 0) - (pullP - RIVAL.rivalHold * mult) * dt));
    if (it.tug <= -1) {
      rivalDrop(it, 0, 0, 0);
      if (canAttach(it)) { attach(it); sparks(it.x, it.y, 6, 200, '#2cf0ff'); if (it.m >= 8) ftext(it.x, it.y - it.r, 'VRAĆENO!', '#2cf0ff', 14); }
      else { const a = Math.atan2(P.y - it.y, P.x - it.x); it.vx = Math.cos(a) * 300; it.vy = Math.sin(a) * 300; it.pt = .5; }
    }
  }
}

function startNova(e) {
  e.nova = { t: 0 };
  G.energy = ENERGY.max; // dvoboj: tvoja supernova je odmah spremna
  banner('DVOBOJ SUPERNOVA!', 2.2, '#ff3cf0');
  SFX.charge(); shake(.4); flash(.06, '#ff3cf0');
  ring(e.x, e.y, 200, '#ff3cf0', .5);
}

// Njegova supernova bez odgovora (ili posle izgubljenog dvoboja): pogađa tebe, rasipa tvoju gomilu, a njegova leti na sve strane.
function rivalBlast(e, dmg, force) {
  e.nova = null; e.novaCd = RIVAL.novaEvery;
  const d = Math.hypot(P.x - e.x, P.y - e.y);
  if (d < RIVAL.novaRadius + G.pileR) {
    if (force) { const inv = P.inv; P.inv = 0; hurtP(dmg, e.x, e.y); P.inv = Math.max(P.inv, inv); }
    else hurtP(dmg, e.x, e.y);
    for (const it of pile.slice()) knockOff(it, e.x, e.y, rnd(320, 480));
  }
  for (const it of rivalPile(e).slice()) {
    const a = Math.atan2(it.y - e.y, it.x - e.x) + rnd(-.2, .2), sp = rnd(.8, 1.1) * ENERGY.shardSpeed * .7;
    rivalDrop(it, Math.cos(a) * sp, Math.sin(a) * sp, 0);
    it.st = 2; it.foe = 1; it.hits = new Set(); it.va = rnd(-22, 22);
  }
  ring(e.x, e.y, RIVAL.novaRadius, '#ff3cf0', .5); ring(e.x, e.y, RIVAL.novaRadius * .6, '#a01818', .4);
  for (let i = 0; i < 50; i++) { const a = rnd(0, TAU), v = rnd(200, 1000); part(e.x, e.y, Math.cos(a) * v, Math.sin(a) * v, rnd(.3, .7), Math.random() < .5 ? '#ff3cf0' : '#30304a', rnd(2, 4), 0); }
  SFX.slam(); SFX.fire(200); shake(1); flash(.1, '#ff3cf0'); hitstop(.1);
}

// Zove se iz systems/super.js kad tvoja supernova eksplodira, sa masom tvoje gomile pre eksplozije.
// Ako neki rival baš puni svoju, supernove se sudare: veća gomila pobeđuje. Vraća tog rivala (tvoja eksplozija ga onda ne dira posebno).
export function novaClash(myMass) {
  const e = enemies.find(x => !x.dead && isRival(x) && x.nova);
  if (!e) return null;
  const hisMass = rivalMass(e), win = myMass >= hisMass;
  G.clash = { t: 0, x0: P.x, y0: P.y, x1: e.x, y1: e.y, win, my: Math.round(myMass), his: Math.round(hisMass) };
  slowmo(.9);
  if (win) {
    e.nova = null; e.novaCd = RIVAL.novaEvery;
    for (const it of rivalPile(e).slice()) { const a = Math.atan2(it.y - e.y, it.x - e.x) + rnd(-.3, .3), sp = rnd(200, 420); rivalDrop(it, Math.cos(a) * sp, Math.sin(a) * sp, .3); }
    banner('TVOJA GOMILA JE VEĆA!', 2, '#2cf0ff');
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1;
    hurtE(e, e.mhp * RIVAL.clashWin, dx / d, dy / d, 900);
  } else {
    banner('NJEGOVA GOMILA JE VEĆA!', 2, '#ff3cf0');
    rivalBlast(e, RIVAL.clashLose, true);
  }
  return e;
}

export function updateRivals(dt) {
  if (G.clash) { G.clash.t += dt; if (G.clash.t >= RIVAL.clashShow) G.clash = null; }
  // komadi rivala koji je umro (ili nestao) se rasipaju
  for (const it of junk) {
    if (it.st !== 3) continue;
    const o = it.owner;
    if (!o || o.dead || !enemies.includes(o)) {
      if (o && o.rp) o.rp.length = 0;
      const a = rnd(0, TAU), sp = rnd(120, 320);
      it.st = 0; it.owner = null; it.tug = 0; it.vx = Math.cos(a) * sp; it.vy = Math.sin(a) * sp; it.pt = .3;
    }
  }
  for (const e of enemies) {
    if (e.dead || !isRival(e)) continue;
    e.novaCd = (e.novaCd || 0) - dt;
    if (!e.nova && e.novaCd <= 0 && e.hp < e.mhp * RIVAL.novaAt) startNova(e);
    const mult = e.nova ? RIVAL.chargePull : 1;
    layout(e, dt);
    pullLoose(e, dt, mult);
    tugOfWar(e, dt, mult);
    if (e.nova) {
      e.nova.t += dt;
      if (Math.random() < dt * 30) { const a = rnd(0, TAU), r = rnd(60, 160); part(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, -Math.cos(a) * r * 2, -Math.sin(a) * r * 2, .4, '#ff3cf0', 2, 0); }
      if (e.nova.t >= RIVAL.novaCharge) rivalBlast(e, Math.round(RIVAL.novaDmg + rivalMass(e) * RIVAL.novaPerMass), false);
    }
  }
}

export { playerMass };
