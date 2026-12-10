// Tok uvodne table i trake učitavanja, bez DOM-a: isti kod radi u Workeru table (ui/boot-worker.js) i,
// kao rezerva, na glavnoj niti (ui/loader.js). st = stanje koraka (id -> wait | run | ok | fail | skip).
import { JUICE } from '../config.js';

// id, natpis dok traje, težina u traci
export const STEPS = [['font', 'FONTOVI', 8], ['spr', 'SPRAJTOVI', 26], ['arena', 'ARENA', 10], ['cam', 'KAMERA', 16], ['brain', 'MODEL ZA RUKE', 28], ['warm', 'ZAGREVAM', 12]];
const SKIP_AFTER = 2.5; // posle ovoliko sekundi čekanja (na dozvolu ili model) nudi se Enter = bez kamere
export const HOLD = 2; // trenutak uvodne table (s) na kom tabla čeka dok se učitava (slogan je već ispisan)

export const over = (st, id) => st[id] === 'ok' || st[id] === 'fail' || st[id] === 'skip';

// p: prikazan napredak 0..1 (stiže stvarni u koracima), msg: šta se sad učitava, camAsk: čeka se dozvola za kameru,
// canSkip: Enter preskače čekanje kamere, held: tabla je stala i čekala, done/doneT: sve stiglo i koliko je prošlo od tada
export const newBoot = () => ({ t: 0, waitT: 0, LOAD: { p: 0, msg: '', camAsk: false, canSkip: false, held: false, done: false, doneT: 0 } });

// Jedan korak table. Vraća true kad je tabla gotova (posle nje ide meni).
export function stepBoot(B, st, raw) {
  const L = B.LOAD;
  let p = 0, tot = 0;
  for (const [id, , w] of STEPS) { tot += w; p += st[id] === 'wait' ? 0 : st[id] === 'run' ? w * .35 : w; }
  L.p = Math.min(p / tot, L.p + raw * .9);
  const run = STEPS.find(([id]) => st[id] === 'run');
  L.msg = run ? run[1] : '';
  L.camAsk = st.cam === 'run' && L.held;
  const camWait = L.held && !L.done && (st.cam === 'run' || st.brain === 'run' || st.warm === 'run') && ['font', 'spr', 'arena'].every(id => over(st, id));
  B.waitT = camWait ? B.waitT + raw : 0;
  L.canSkip = B.waitT > SKIP_AFTER;
  if (!L.done && STEPS.every(([id]) => over(st, id)) && L.p >= .999) L.done = true;
  if (L.done) L.doneT += raw;
  // tabla teče do HOLD, tu čeka učitavanje (pa traka kratko pozeleni), onda ide do kraja
  const hold = !L.done || (L.held && L.doneT < .45);
  if (hold && B.t + raw >= HOLD) { B.t = HOLD; L.held = true; }
  else B.t += raw;
  return B.t >= JUICE.boot;
}
