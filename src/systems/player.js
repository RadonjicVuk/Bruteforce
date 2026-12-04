// Kretanje igrača, nišanjenje i ispaljivanje.
import { G, P, S, input, cam, view } from '../core/state.js';
import { WORLD, PLAYER, PILE } from '../config.js';
import { clamp } from '../util/math.js';
import { fire } from './pile.js';
import { handAim } from './gestures.js';

export function updatePlayer(dt) {
  const K = input.keys, C = PLAYER.core, H = WORLD.half;
  let ix = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0);
  let iy = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0);
  const il = Math.hypot(ix, iy) || 1; ix /= il; iy /= il;
  const slow = clamp(1 / (1 + G.pileMass / (PILE.slowMassDiv * S.light)), PILE.minSlow, 1);
  const spd = PLAYER.speed * slow, ka = 1 - Math.exp(-dt * PLAYER.accel);
  P.vx += (ix * spd - P.vx) * ka; P.vy += (iy * spd - P.vy) * ka;
  P.x += P.vx * dt; P.y += P.vy * dt;
  if (Math.abs(P.x) > H - C) { P.x = Math.sign(P.x) * (H - C); P.vx *= -.3; }
  if (Math.abs(P.y) > H - C) { P.y = Math.sign(P.y) * (H - C); P.vy *= -.3; }
  P.inv -= dt;
  if (S.regen) P.hp = Math.min(P.mhp, P.hp + S.regen * dt);
  // nišan: miš u koordinatama sveta
  const mx = (input.mx - cam.sx) / cam.ppu + cam.x, my = (input.my - cam.sy) / cam.ppu + cam.y;
  const ha = handAim();
  P.face = ha !== null ? ha : Math.atan2(my - P.y, mx - P.x);
  P.walk = Math.hypot(P.vx, P.vy) > 30;
  G.fireCd -= dt; G.atk = (G.atk || 0) - dt;
  if (input.fire) { input.fire = 0; fire(); }
}
