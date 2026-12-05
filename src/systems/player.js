// Kretanje igrača, nišanjenje i ispaljivanje.
import { G, P, S, input, hand } from '../core/state.js';
import { WORLD, PLAYER, PILE, HAND } from '../config.js';
import { clamp } from '../util/math.js';
import { fire } from './pile.js';
import { trySuper } from './super.js';

let lostT = 0;

// Nišan rukom. 'joystick': mesto gde si stisnuo pesnicu je centar, nišan je pravac od centra ka ruci.
// Kad ruka ode dalje od stickMax, centar se vuče za njom (kao povodac), pa za promenu pravca uvek je dovoljan
// kratak pokret na suprotnu stranu, gde god da ti je ruka u kadru. 'center': pravac od centra kadra ka ruci.
function aimHand(dt) {
  const st = hand.stick;
  if (hand.gesture !== 'fist') { st.on = false; return; }
  if (!hand.seen) { if ((lostT += dt) > HAND.stickLost) st.on = false; return; }
  lostT = 0;
  const ar = hand.ar; // x je u delovima širine, y u delovima visine: x * ar prebacuje u delove visine
  if (HAND.aimMode === 'center') {
    const hx = (hand.x - .5) * ar, hy = hand.y - .5;
    if (Math.hypot(hx, hy) > HAND.aimDead) P.face = Math.atan2(hy, hx);
    return;
  }
  if (!st.on) { st.on = true; st.x = hand.x; st.y = hand.y; return; }
  const dx = (hand.x - st.x) * ar, dy = hand.y - st.y, d = Math.hypot(dx, dy);
  if (d > HAND.stickMax) { const k = (d - HAND.stickMax) / d; st.x += dx * k / ar; st.y += dy * k; }
  if (d > HAND.stickDead) P.face = Math.atan2(dy, dx);
}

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
  // Nišan sa kamerom: samo dok je pesnica, pa otvaranje dlana ne pomera nišan (vidi aimHand).
  // Bez kamere: pravac u koji se krećeš; kad staneš, ostaješ okrenut kao poslednji put.
  if (hand.on) aimHand(dt);
  else if (ix || iy) P.face = Math.atan2(iy, ix);
  P.walk = Math.hypot(P.vx, P.vy) > 30;
  G.fireCd -= dt; G.atk = (G.atk || 0) - dt;
  if (input.fire) { input.fire = 0; fire(); }
  if (input.super) { input.super = 0; trySuper(); }
}
