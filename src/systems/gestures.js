// Pretvara ruku sa kamere u pokrete iz data/gestures.js. Bez kamere telekineza uvek drži (G.hold = true);
// sa kamerom privlači samo pokret sa hold: true (pesnica), a ruka van kadra ili drugi oblik ne privlače.
import { G, P, hand } from '../core/state.js';
import { HAND } from '../config.js';
import { GESTURES } from '../data/gestures.js';

let cand = null, candT = 0;

export function updateGestures(dt) {
  if (!hand.on) { G.hold = true; hand.gesture = null; return; }
  if (!hand.seen) { G.hold = false; return; } // ruka van kadra: ne privlači
  const g = GESTURES.find(x => x.unlocked && x.detect(hand)) || null;
  if (g !== cand) { cand = g; candT = 0; } else candT += dt;
  const cur = GESTURES.find(x => x.k === hand.gesture) || null;
  if (cand !== cur && candT >= (cand && cand.confirm || HAND.confirm)) { // i "nijedan pokret" se prihvata, pa npr. 2 prsta ne privlače
    if (cur && cur.onEnd) cur.onEnd();
    hand.gesture = cand ? cand.k : null;
    if (cand && cand.onStart) cand.onStart();
  }
  const act = GESTURES.find(x => x.k === hand.gesture);
  G.hold = act ? act.hold : false;
  if (act && act.onHold) act.onHold(dt);
}

