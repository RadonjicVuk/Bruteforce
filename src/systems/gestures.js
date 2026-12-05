// Pretvara ruke sa kamere u pokrete iz data/gestures.js. Bez kamere telekineza uvek drži (G.hold = true);
// sa kamerom privlači samo pokret sa hold: true (pesnica + dlan, dve pesnice), a ruke van kadra ne privlače.
import { G, hand } from '../core/state.js';
import { HAND } from '../config.js';
import { GESTURES } from '../data/gestures.js';
import { isGun } from './blaster.js';

// Vektor kretanja rukama: jedinični pravac od otvorene šake ka pesnici, uvek punom brzinom
// (razmak između ruku ne utiče na brzinu). null = nema kretanja rukama.
// Čita trenutne ruke (bez čekanja na potvrdu pokreta), da kretanje ne kasni.
export function handMove() {
  const H = hand.hands;
  if (!hand.on || H.length !== 2) return null;
  // umesto pesnice može i pištolj (palac + kažiprst): tada hodaš i pucaš blasterom u isto vreme
  const f = H.find(h => h.fist) || H.find(isGun), o = H.find(h => h.open);
  if (!f || !o) return null;
  const dx = (f.x - o.x) * hand.ar, dy = f.y - o.y, d = Math.hypot(dx, dy); // x * ar: iste jedinice kao y
  return d > 1e-6 ? [dx / d, dy / d] : null; // ruke na istom mestu: pravac nije određen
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

