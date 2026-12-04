// Izbor nadogradnje rukom: pokaži 1, 2 ili 3 prsta i drži HAND.pickHold sekundi.
// Kratko treperenje prepoznavanja (kraće od HAND.pickGrace) ne poništava brojanje.
import { app, hand } from '../core/state.js';
import { HAND } from '../config.js';
import { choose, setPickProgress } from '../ui/screens.js';

let cur = null, t = 0, miss = 0;

export function resetHandPick() { cur = null; t = 0; miss = 0; }

// Zove se svaki frejm dok je otvoren izbor nadogradnje. dt: stvarno vreme u sekundama.
export function updateHandPick(dt) {
  if (app.mode !== 'pick') return;
  if (!hand.on) { resetHandPick(); setPickProgress(null, 0, ''); return; }
  const n = hand.seen ? hand.fingers : 0;
  const raw = n >= 1 && n <= 3 ? n - 1 : null;
  if (raw === cur) { miss = 0; if (cur !== null) t += dt; }
  else if ((miss += dt) > HAND.pickGrace) { cur = raw; t = 0; miss = 0; }

  const info = !hand.seen ? 'NEMA RUKE' : 'PRSTI: ' + n + (raw === null ? ' (pokaži 1, 2 ili 3)' : '');
  setPickProgress(cur, Math.min(1, t / HAND.pickHold), info);
  if (cur !== null && t >= HAND.pickHold) { const i = cur; resetHandPick(); choose(i); }
}
