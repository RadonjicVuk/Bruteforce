// Otpad na zemlji i u letu: privlačenje magnetom, ispaljeni komadi, stvaranje novog otpada.
import { G, P, S, junk, pile, enemies, prune } from '../core/state.js';
import { WORLD, JUNK, MAGNET, FIRE } from '../config.js';
import { JUNK_TYPES as JT, junkIndex } from '../data/junk.js';
import { rnd, ri, clamp, wpick, TAU } from '../util/math.js';
import { attach, canAttach } from './pile.js';
import { hurtE, explode } from './combat.js';
import { sparks, impact } from './fx.js';
import { emit } from './upgrades.js';
import { foeHit } from './rival.js';
import { SFX } from '../data/sounds.js';

// Nasumična vrsta do indeksa maxI; bias > 0 daje teže stvari češće.
export function jtype(maxI, bias) { return wpick(JT.slice(0, maxI + 1), t => t.w * (1 + (bias || 0) * JT.indexOf(t))); }

// Ciljna najveća dimenzija u pikselima, nezavisno od originalne veličine teksture.
export const sizeForPixels = (t, pixels) => pixels / t.pixels;
export const ambientSize = t => sizeForPixels(t, wpick(JUNK.sizes, v => v.w).pixels);

export function mkJunk(t, x, y, size = 1) {
  if (!t || junk.length >= JUNK.max) return null;
  if (t.debris) size = 1; // delovi neprijatelja zadržavaju originalne proporcije
  if (size !== 1) t = { ...t, r: Math.max(1, Math.round(t.r * size)), m: Math.max(1, Math.round(t.m * size)),
    d: Math.max(1, Math.round(t.d * size)), hp: Math.max(1, Math.round(t.hp * size)) };
  [x,y] = inWorld(x,y,t.r);
  const j = { t, size, x, y, vx: 0, vy: 0, a: rnd(0, TAU), va: 0, r: t.r, m: t.m, hp: t.hp,
    st: 0,       // 0 slobodan, 1 na gomili, 2 leti, 3 na gomili rivala (systems/rival.js)
    pt: 0,       // vreme dok magnet ne može da ga uhvati
    cd: 0, sc: 1, sa: 0, ao: rnd(0, TAU),
    v: t.k, // ključ spritea
    fired: 0, hits: null, ex: 0, hv: 0, life: t.debris ? JUNK.debrisLife : JUNK.ambientLife, far: 0 };
  junk.push(j);
  return j;
}

export function inWorld(x, y, m) { const H = WORLD.half; return [clamp(x, -H + m, H - m), clamp(y, -H + m, H - m)]; }

export function seedJunk() {
  const s = JUNK.start;
  // Jedan jedini veliki predmet, u početnom kadru i u dometu telekineze.
  const heavy = JT[junkIndex('car')];
  const giant = mkJunk(heavy, 130, -45, sizeForPixels(heavy, JUNK.giantPixels));
  if (giant) { giant.giant = true; giant.keep = true; }
  // Garantuj sve četiri manje veličine; ostale biraj nasumično.
  for (let i=0;i<s.loose-1;i++) {
    const a=rnd(0,TAU), d=rnd(s.minD,s.maxD), t=jtype(JT.length-1); // gušće bliže početku
    const size=i<JUNK.sizes.length ? sizeForPixels(t,JUNK.sizes[i].pixels) : ambientSize(t);
    const j=mkJunk(t,Math.cos(a)*d,Math.sin(a)*d,size); if(j) j.keep=true;
  }
  for (let i=0;i<s.starters;i++) {
    const a=i/s.starters*TAU, d=rnd(62,95), t=JT[ri(0,2)];
    const j=mkJunk(t,Math.cos(a)*d,Math.sin(a)*d,ambientSize(t)); if(j) j.keep=true;
  }
}

function updateFlying(it, dt) {
  const H = WORLD.half;
  it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.va * dt;
  const f = Math.exp(-dt * FIRE.friction); it.vx *= f; it.vy *= f;
  if (Math.abs(it.x) > H) { it.x = Math.sign(it.x) * H; it.vx *= -.6; }
  if (Math.abs(it.y) > H) { it.y = Math.sign(it.y) * H; it.vy *= -.6; }
  const sp = Math.hypot(it.vx, it.vy);
  if (it.foe) { // komad koji je rival bacio leti na tebe, ne na neprijatelje
    if (!foeHit(it) && sp < FIRE.settleSpeed) { it.st = 0; it.foe = 0; it.pt = .3; }
    return;
  }
  for (const e of enemies) {
    if (e.dead || it.hits.has(e)) continue;
    const q = (e.x - it.x) ** 2 + (e.y - it.y) ** 2;
    if (q < (e.r + it.r) ** 2) {
      it.hits.add(e);
      hurtE(e, it.t.d * FIRE.dmgMult * S.dmg * S.fire * clamp(sp / 850, .5, 1.4), it.vx / (sp || 1), it.vy / (sp || 1), 220 + it.m * 8);
      impact(it.x, it.y, it.m >= 8); SFX.hit();
      if (!it.t.pierce && !S.pierce) { it.vx *= .8; it.vy *= .8; }
      emit('onProjectileHit', it, e);
      if (it.t.boom) { explode(it.x, it.y, 45 + it.r * 3, it.t.d * 3 * S.dmg); it.st = 0; it.life = 0; return; } // kanister se raspadne u eksploziji
    }
  }
  if (sp < FIRE.settleSpeed) { it.st = 0; it.pt = S.recall || it.back ? 0 : .5; }
}

function updateLoose(it, dt, R2) {
  it.pt -= dt;
  const f = Math.exp(-dt * 4);
  it.vx *= f; it.vy *= f; it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.va * dt; it.va *= f; it.hv = 0;
  [it.x,it.y]=inWorld(it.x,it.y,it.r);
  if (it.pt > 0 || pile.length >= G.capN || !G.hold) return; // pun kapacitet ili ruka nije u pesnici: ne vuče
  const back = it.back || (it.fired && S.recall); // vraća se sam: bumerang ili eho supernove
  const dx = P.x - it.x, dy = P.y - it.y, q = dx * dx + dy * dy, rng = back ? Math.max(R2, it.back ? MAGNET.recallRange : S.recallR) : R2;
  if (q >= rng * rng) return;
  if (!canAttach(it)) { it.hv = 2; return; } // preteško, crta se crveni krug
  const d = Math.sqrt(q) || 1;
  const fo = ((1 - Math.min(1, d / rng)) * MAGNET.pullStrength * S.pull + MAGNET.pullBase) * (back ? S.recallPull : 1);
  it.vx += dx / d * fo * dt; it.vy += dy / d * fo * dt;
  const s = Math.hypot(it.vx, it.vy), mx = MAGNET.maxSpeed * S.pull;
  if (s > mx) { it.vx *= mx / s; it.vy *= mx / s; }
  it.hv = 1;
  const hitK = Math.max(S.pullHit, back ? S.recallHit : 0);
  if (hitK && s > 200) pullHit(it, hitK);
  if (d < G.pileR + it.r * MAGNET.attachFactor) attach(it);
}

// Otpad koji telekineza vuče (ili se vraća) udara neprijatelje na putu, svakog jednom po putu do gomile.
function pullHit(it, k) {
  for (const e of enemies) {
    if (e.dead || (it.ph && it.ph.has(e))) continue;
    if ((e.x - it.x) ** 2 + (e.y - it.y) ** 2 >= (e.r + it.r) ** 2) continue;
    (it.ph ||= new Set()).add(e);
    const sp = Math.hypot(it.vx, it.vy) || 1;
    hurtE(e, it.t.d * FIRE.dmgMult * S.dmg * k, it.vx / sp, it.vy / sp, 120 + it.m * 4);
    impact(it.x, it.y, it.m >= 8); SFX.hit();
  }
}

// Reserve a delayed drop until the death animation has played.
export function queueScrap(type,x,y,delay,big=false) {
  if(G.pendingScrap.length>=JUNK.max) return;
  G.pendingScrap.push({type,x,y,delay,big});
}
export function updateJunk(dt) {
  const range = G.pileR + S.range;
  for (const it of junk.slice()) {
    if (it.st === 1 || it.st === 3) continue; // komadi na gomili (tvojoj ili rivalovoj) ne nestaju
    if (it.st === 2) { updateFlying(it,dt); continue; } // never remove active projectiles
    if (!it.keep) it.life -= dt; // početni otpad sa poda ne nestaje sam
    const far=!it.keep && Math.hypot(it.x-P.x,it.y-P.y)>JUNK.farDistance;
    it.far=far?it.far+dt:0;
    if(it.life<=0 || it.far>=JUNK.farLife) continue;
    updateLoose(it,dt,range);
  }
  prune(junk,it=>it.st!==0 || (it.life>0 && it.far<JUNK.farLife));
  for(const q of G.pendingScrap) {
    q.delay-=dt; if(q.delay>0) continue;
    const a=rnd(0,TAU), v=rnd(85,q.big?260:175);
    const [x,y]=inWorld(q.x+Math.cos(a)*10,q.y+Math.sin(a)*10,q.type.r);
    const j=mkJunk(q.type,x,y); if(j) {j.vx=Math.cos(a)*v;j.vy=Math.sin(a)*v;j.va=rnd(-8,8);j.pt=.25;}
  }
  prune(G.pendingScrap,q=>q.delay>0);
  G.junkT -= dt;
  if (G.junkT <= 0) {
    G.junkT = JUNK.ambientEvery + rnd(0,JUNK.ambientJitter);
    const local=junk.filter(it=>it.st===0 && Math.hypot(it.x-P.x,it.y-P.y)<JUNK.localRadius).length;
    if(local>=JUNK.ambientMaxLoose || junk.length>=JUNK.max) return;
    const a=rnd(0,TAU),d=rnd(JUNK.ambientMin,JUNK.ambientMax);
    const t=jtype(JT.length-1), size=ambientSize(t), r=Math.round(t.r*size);
    const [x,y]=inWorld(P.x+Math.cos(a)*d,P.y+Math.sin(a)*d,r);
    if(Math.hypot(x-P.x,y-P.y)<Math.max(90,G.pileR+r+12) || junk.some(it=>it.st===0 && Math.hypot(it.x-x,it.y-y)<it.r+r+4)) return;
    const j=mkJunk(t,x,y,size);
    if(j) {j.pt=.5; sparks(x,y,5,80,'#47cfff');}
  }
}
