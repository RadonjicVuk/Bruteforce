// Oživljavanje posle smrti (kupuje se na ekranu kraja igre). Gomila, talas i nadogradnje ostaju.
import { app, G, P, enemies, bullets } from '../core/state.js';
import { REVIVE } from '../config.js';
import { SFX } from '../data/sounds.js';
import { ring, banner, shake, sparks } from './fx.js';

export const canRevive = () => app.mode === 'over' && (G.revives || 0) < REVIVE.maxPerRun;

export function revive() {
  G.revives = (G.revives || 0) + 1;
  P.hp = Math.max(1, Math.ceil(P.mhp * REVIVE.hpFrac));
  P.inv = REVIVE.inv; G.hurtF = 0; G.dieAt = 0;
  bullets.length = 0;
  for (const e of enemies) { // talas odbaci sve koji su blizu
    const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy) || 1;
    if (d < REVIVE.pushRadius) { const k = REVIVE.pushKnock * (1 - d / REVIVE.pushRadius) / Math.sqrt(e.mass || 1); e.kx += dx / d * k; e.ky += dy / d * k; }
  }
  ring(P.x, P.y, REVIVE.pushRadius, '#ffe02c', .5); ring(P.x, P.y, REVIVE.pushRadius * .6, '#2cf0ff', .4);
  sparks(P.x, P.y, 30, 400, '#ffe02c'); shake(.6);
  banner('OŽIVEO SI!', 1.6, '#ffe02c'); SFX.up();
  app.mode = 'play';
}
