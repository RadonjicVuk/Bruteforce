// Blaster: kad je ruka "pištolj" (palac i kažiprst ispruženi, ostali savijeni), igrač puca u pravcu u kom gleda (P.face).
// Radi bilo kojom rukom; druga ruka može biti bilo šta. Bez kamere puca dok držiš X. Brojevi su u config.js → BLASTER.
import { G, P, S, enemies, shots, hand, input, prune } from '../core/state.js';
import { BLASTER } from '../config.js';
import { hurtE } from './combat.js';
import { sparks } from './fx.js';
import { SFX } from '../data/sounds.js';
import { rnd } from '../util/math.js';

// Poza pištolja: tačno palac + kažiprst. up = [palac, kažiprst, srednji, domali, mali] (core/hand.js).
export const isGun = h => !!h.up && h.up[0] && h.up[1] && !h.up[2] && !h.up[3] && !h.up[4];

let held = 0, cd = 0;

export function updateBlaster(dt) {
  const gun = (hand.on && hand.hands.some(isGun)) || !!input.keys.KeyX;
  held = gun ? held + dt : 0;
  hand.blaster = gun && held >= BLASTER.confirm;
  cd -= dt;
  if (hand.blaster && cd <= 0) {
    cd = 1 / (BLASTER.rate * S.shotRate);
    const a = P.face + rnd(-BLASTER.spread, BLASTER.spread), c = Math.cos(a), s = Math.sin(a);
    shots.push({ x: P.x + c * 14, y: P.y + s * 14, vx: c * BLASTER.speed, vy: s * BLASTER.speed, l: BLASTER.life, p: S.shotPierce, hit: null });
    SFX.blast();
  }
  for (const b of shots) {
    if (S.homing) home(b, dt);
    b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
    for (const e of enemies) {
      if (e.dead || (b.hit && b.hit.has(e)) || (b.x - e.x) ** 2 + (b.y - e.y) ** 2 > e.r * e.r) continue;
      const d = Math.hypot(b.vx, b.vy) || 1;
      hurtE(e, BLASTER.damage * S.shotDmg, b.vx / d, b.vy / d, BLASTER.knock);
      sparks(b.x, b.y, 4, 160, '#2cf0ff');
      if (b.p > 0) { b.p--; (b.hit ||= new Set()).add(e); continue; } // probija (nadogradnja)
      b.l = 0; break;
    }
  }
  prune(shots, b => b.l > 0);
}

// Navođenje (nadogradnja): metak skreće ka najbližem neprijatelju ispred sebe, najviše S.homing radijana u sekundi.
function home(b, dt) {
  const sp = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx);
  let best = null, bd = BLASTER.homeRange ** 2;
  for (const e of enemies) {
    if (e.dead || (b.hit && b.hit.has(e))) continue;
    const dx = e.x - b.x, dy = e.y - b.y, q = dx * dx + dy * dy;
    if (q < bd && (dx * b.vx + dy * b.vy) / (Math.sqrt(q) * sp || 1) > BLASTER.homeCone) { bd = q; best = e; }
  }
  if (!best) return;
  let da = Math.atan2(best.y - b.y, best.x - b.x) - a;
  da = Math.atan2(Math.sin(da), Math.cos(da));
  const na = a + Math.max(-S.homing * dt, Math.min(S.homing * dt, da));
  b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
}
