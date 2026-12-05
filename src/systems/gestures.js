// Pretvara ruke sa kamere u pokrete iz data/gestures.js. Bez kamere telekineza uvek drži (G.hold = true);
// sa kamerom privlači samo pokret sa hold: true (pesnica + dlan, dve pesnice), a ruke van kadra ne privlače.
import { G, hand } from '../core/state.js';
import { HAND } from '../config.js';
import { GESTURES } from '../data/gestures.js';
import { clamp } from '../util/math.js';

// Vektor kretanja rukama: od otvorene šake ka pesnici. Dužina 0..1 zavisi od razmaka između ruku
// (ispod HAND.moveStop stojiš, od HAND.moveFull ideš punom brzinom). null = nema kretanja rukama.
// Čita trenutne ruke (bez čekanja na potvrdu pokreta), da kretanje ne kasni.
export function handMove() {
  const H = hand.hands;
  if (!hand.on || H.length !== 2) return null;
  const f = H.find(h => h.fist), o = H.find(h => h.open);
  if (!f || !o) return null;
  const dx = (f.x - o.x) * hand.ar, dy = f.y - o.y, d = Math.hypot(dx, dy); // x * ar: iste jedinice kao y
  const k = clamp((d - HAND.moveStop) / (HAND.moveFull - HAND.moveStop), 0, 1);
  return k > 0 ? [dx / d * k, dy / d * k] : null;
}

let cand = null, candT = 0;

export function updateGestures(dt) {
  if (!hand.on) { G.hold = true; hand.gesture = null; return; }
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

