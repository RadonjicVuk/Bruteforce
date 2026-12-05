// Blaster: kad je ruka "pištolj" (palac i kažiprst ispruženi, ostali savijeni), igrač puca u pravcu u kom gleda (P.face).
// Radi bilo kojom rukom; druga ruka može biti bilo šta. Bez kamere puca dok držiš X. Brojevi su u config.js → BLASTER.
import { G, P, enemies, shots, hand, input, prune } from '../core/state.js';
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
    cd = 1 / BLASTER.rate;
    const a = P.face + rnd(-BLASTER.spread, BLASTER.spread), c = Math.cos(a), s = Math.sin(a);
    shots.push({ x: P.x + c * 14, y: P.y + s * 14, vx: c * BLASTER.speed, vy: s * BLASTER.speed, l: BLASTER.life });
    SFX.blast();
  }
  for (const b of shots) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
    for (const e of enemies) {
      if (e.dead || (b.x - e.x) ** 2 + (b.y - e.y) ** 2 > e.r * e.r) continue;
      const d = Math.hypot(b.vx, b.vy) || 1;
      hurtE(e, BLASTER.damage, b.vx / d, b.vy / d, BLASTER.knock);
      sparks(b.x, b.y, 4, 160, '#2cf0ff');
      b.l = 0; break;
    }
  }
  prune(shots, b => b.l > 0);
}
