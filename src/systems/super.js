// Energija i super moć. Energija se puni ubijanjem neprijatelja (više za veće), a kad je puna,
// dve pesnice (data/gestures.js) ili taster Q pokreće SUPERNOVU: udarni talas oko tebe, sav otpad
// sa gomile leti na sve strane, a ti si kratko neranjiv.
import { G, P, S, pile, enemies } from '../core/state.js';
import { ENERGY, WAVES } from '../config.js';
import { rnd, TAU } from '../util/math.js';
import { SFX } from '../data/sounds.js';
import { part, ring, hitstop, banner, shake, flash, slowmo, decal } from './fx.js';
import { hurtE } from './combat.js';

export const superReady = () => G.energy >= ENERGY.max;

// Zove se iz combat.js kad neprijatelj umre.
export function gainEnergy(e) {
  if (G.superT > 0) return; // ubistva same supernove ne pune energiju
  const was = superReady();
  G.energy = Math.min(ENERGY.max, G.energy + ENERGY.perKill * S.energy * (e.t.drop || 1) / (1 + ENERGY.perKillFade * Math.max(0, G.wave - 1)));
  if (!was && superReady()) { // spremna: prsten i plavi blic oko igrača, pa aura (gfx/juice.js → drawReadyAura) dok je ne iskoristiš
    banner('SUPERNOVA SPREMNA', 1.4, '#2cf0ff'); SFX.up();
    ring(P.x, P.y, 140, '#2cf0ff', .45); ring(P.x, P.y, 90, '#ffffff', .3); flash(.05, '#2cf0ff'); shake(.2);
  }
}

// Dve pesnice / Q: prvo PUNJENJE (svet stoji ENERGY.charge sekundi, energija se sliva u igrača), pa EKSPLOZIJA (blast).
// G.nova = { t, x, y, fired }: t teče u stvarnom vremenu (updateNova iz core/loop.js), crta ga gfx/juice.js.
export function trySuper() {
  if (!superReady() || G.nova) return;
  G.energy = 0;
  G.nova = { t: 0, x: P.x, y: P.y, fired: false };
  G.ban = null; // natpis SUPERNOVA SPREMNA bi se preklopio sa eksplozijom
  P.inv = Math.max(P.inv, ENERGY.charge + ENERGY.inv);
  hitstop(ENERGY.charge); // svet se zamrzne dok traje punjenje
  SFX.charge();
}

export function updateNova(raw) {
  const n = G.nova;
  if (!n) return;
  n.t += raw;
  if (!n.fired && n.t >= ENERGY.charge) { n.fired = true; blast(); }
  if (S.echo && n.fired && !n.echo && n.t >= ENERGY.charge + ENERGY.echoDelay) { n.echo = true; wave(ENERGY.echoDmg); } // eho (nadogradnja)
  if (n.t >= ENERGY.charge + ENERGY.show) G.nova = null;
}

function blast() {
  G.superT = ENERGY.inv;
  P.inv = Math.max(P.inv, ENERGY.inv);
  const R = wave(1);
  // sav otpad sa gomile leti na sve strane
  for (const it of pile) {
    const a = Math.atan2(it.y - P.y, it.x - P.x) + rnd(-.15, .15), sp = rnd(.9, 1.2) * ENERGY.shardSpeed;
    it.st = 2; it.vx = Math.cos(a) * sp; it.vy = Math.sin(a) * sp;
    it.va = rnd(-22, 22); it.hits = new Set(); it.ex = 0; it.fired = 1; it.pt = 0; it.ph = null; it.back = S.echo ? 1 : 0; // eho: posle se sam vraća
  }
  pile.length = 0;
  ring(P.x, P.y, R, '#2cf0ff', .5); ring(P.x, P.y, R * .7, '#ffffff', .35); ring(P.x, P.y, R * .4, '#ffe02c', .25);
  for (let i = 0; i < 60; i++) { const a = rnd(0, TAU), v = rnd(200, 1100); part(P.x, P.y, Math.cos(a) * v, Math.sin(a) * v, rnd(.3, .7), Math.random() < .5 ? '#2cf0ff' : '#ffe02c', rnd(2, 4), 0); }
  hitstop(.12); SFX.slam(); SFX.fire(300);
  shake(1); flash(.12, '#ffe02c'); slowmo(.35);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; decal(P.x + Math.cos(a) * 26, P.y + Math.sin(a) * 26, 24); } // garež oko igrača
  decal(P.x, P.y, 30);
}

// Udarni talas supernove oko igrača (k = deo pune štete; eho ide sa manjim k). Vraća poluprečnik.
function wave(k) {
  const R = (ENERGY.radius + G.pileR) * S.novaR;
  const dmg = ENERGY.dmg * S.dmg * S.novaDmg * k * (1 + (G.wave - 1) * WAVES.hpPerWave);
  for (const e of enemies) {
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1;
    if (d < R + e.r) hurtE(e, dmg * (1 - .5 * d / R), dx / d, dy / d, ENERGY.knock * k);
  }
  if (k < 1) { ring(P.x, P.y, R, '#ffe02c', .45); ring(P.x, P.y, R * .6, '#ff3cf0', .3); shake(.6); SFX.slam(); }
  return R;
}

export function updateSuper(dt) {
  if (G.superT > 0) G.superT -= dt;
}
