// Izbor nadogradnje rukom: pokaži 1, 2 ili 3 prsta i drži HAND.pickHold sekundi.
// Kratko treperenje prepoznavanja (kraće od HAND.pickGrace) ne poništava brojanje.
import { app, hand } from '../core/state.js';
import { HAND } from '../config.js';
import { choose, setPickProgress } from '../ui/screens.js';
import { isGun } from './blaster.js';

let cur = null, t = 0, miss = 0;

export function resetHandPick() { cur = null; t = 0; miss = 0; }

// Zove se svaki frejm dok je otvoren izbor nadogradnje. dt: stvarno vreme u sekundama.
export function updateHandPick(dt) {
  if (app.mode !== 'pick') return;
  if (!hand.on) { resetHandPick(); setPickProgress(null, 0, ''); return; }
  // bira ruka koja pokazuje 1, 2 ili 3 prsta (druga može biti pesnica, dlan ili van kadra);
  // ako obe pokazuju različit broj od 1 do 3, ne bira se ništa
  // ruka u pozi pištolja (palac + kažiprst) se ne broji, da blaster na kraju talasa ne izabere karticu 2 sam od sebe
  const ns = [...new Set(hand.hands.filter(h => !isGun(h)).map(h => h.fingers).filter(f => f >= 1 && f <= 3))];
  const n = ns.length === 1 ? ns[0] : 0;
  const raw = n ? n - 1 : null;
  if (raw === cur) { miss = 0; if (cur !== null) t += dt; }
  else if ((miss += dt) > HAND.pickGrace) { cur = raw; t = 0; miss = 0; }

  const info = !hand.seen ? 'NEMA RUKE' : raw === null ? 'pokaži 1, 2 ili 3 prsta jednom rukom' : 'PRSTI: ' + n;
  setPickProgress(cur, Math.min(1, t / HAND.pickHold), info);
  if (cur !== null && t >= HAND.pickHold) { const i = cur; resetHandPick(); choose(i); }
}
