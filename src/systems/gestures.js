// Pretvara ruku sa kamere u pokrete iz data/gestures.js. Bez kamere telekineza uvek drži (G.hold = true).
import { G, P, hand } from '../core/state.js';
import { HAND } from '../config.js';
import { GESTURES } from '../data/gestures.js';

let cand = null, candT = 0;

export function updateGestures(dt) {
  if (!hand.on) { G.hold = true; hand.gesture = null; return; }
  if (!hand.seen) { G.hold = true; return; } // ruka van kadra: ništa se ne menja naglo
  const g = GESTURES.find(x => x.unlocked && x.detect(hand)) || null;
  if (g !== cand) { cand = g; candT = 0; } else candT += dt;
  const cur = GESTURES.find(x => x.k === hand.gesture) || null;
  if (cand && cand !== cur && candT >= HAND.confirm) {
    if (cur && cur.onEnd) cur.onEnd();
    hand.gesture = cand.k;
    if (cand.onStart) cand.onStart();
  }
  const act = GESTURES.find(x => x.k === hand.gesture);
  G.hold = act ? act.hold : true;
  if (act && act.onHold) act.onHold(dt);
}

// Nišan rukom: pravac od sredine kadra ka dlanu. Vraća null ako je ruka blizu sredine.
export function handAim() {
  if (!hand.on || !hand.seen) return null;
  const dx = hand.x - .5, dy = hand.y - .5;
  return Math.hypot(dx, dy) < HAND.aimDead ? null : Math.atan2(dy, dx);
}
