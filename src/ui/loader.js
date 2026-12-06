// Učitavanje pri otvaranju stranice, prikazano na uvodnoj strip tabli (gfx/juice.js → drawBoot).
// Tabla kreće odmah (main.js je crta i pre nego što stignu sprajtovi). Ako se još učitava kad se ispiše slogan,
// tabla tu stane i ispod slogana pokazuje traku: fontovi, sprajtovi, arena, kamera, model za ruke, zagrevanje.
// Kad je sve stiglo, tabla nastavlja i zatvara se kao i ranije. Koraci kamere se čitaju iz hand.load (core/hand.js).
import { app, hand } from '../core/state.js';
import { JUICE } from '../config.js';
import { endBoot } from './screens.js';

// id, natpis dok traje, težina u traci
const STEPS = [['font', 'FONTOVI', 8], ['spr', 'SPRAJTOVI', 26], ['arena', 'ARENA', 10], ['cam', 'KAMERA', 16], ['brain', 'MODEL ZA RUKE', 28], ['warm', 'ZAGREVAM', 12]];
const SKIP_AFTER = 2.5; // posle ovoliko sekundi čekanja (na dozvolu ili model) nudi se Enter = bez kamere
export const HOLD = 2; // trenutak uvodne table (s) na kom tabla čeka dok se učitava (slogan je već ispisan)

const st = {}; // id -> wait | run | ok | fail | skip
for (const [id] of STEPS) st[id] = 'wait';
// p: prikazan napredak 0..1 (stiže stvarni u koracima), msg: šta se sad učitava, camAsk: čeka se dozvola za kameru,
// canSkip: Enter preskače čekanje kamere, held: tabla je stala i čekala, done/doneT: sve stiglo i koliko je prošlo od tada
export const LOAD = { p: 0, msg: '', camAsk: false, canSkip: false, held: false, done: false, doneT: 0 };
let waitT = 0;

const over = id => st[id] === 'ok' || st[id] === 'fail' || st[id] === 'skip';
function set(id, s) { if (!over(id) && st[id] !== s) st[id] = s; }

export function trackLoad(id, p) {
  set(id, 'run');
  return Promise.resolve(p).then(v => { set(id, 'ok'); return v; }, e => { set(id, 'fail'); throw e; });
}

// Enter ili klik dok se čeka kamera: igra kreće bez čekanja, kamera se i dalje učitava u pozadini
export function skipCamera() { if (!LOAD.canSkip) return; for (const id of ['cam', 'brain', 'warm']) set(id, 'skip'); }

function readHand() {
  const L = hand.load; if (!L) return;
  if (L === 'fail') { for (const id of ['cam', 'brain', 'warm']) set(id, 'fail'); return; }
  const i = ['cam', 'lib', 'model', 'warm', 'ok'].indexOf(L);
  set('cam', i > 0 ? 'ok' : 'run');
  if (i >= 1) set('brain', i > 2 ? 'ok' : 'run');
  if (i >= 3) set('warm', i > 3 ? 'ok' : 'run');
}

// Zove se svaki frejm dok traje uvodna tabla (iz main.js dok se čekaju sprajtovi, posle iz core/loop.js).
export function tickBoot(raw) {
  readHand();
  let p = 0, tot = 0;
  for (const [id, , w] of STEPS) { tot += w; p += st[id] === 'wait' ? 0 : st[id] === 'run' ? w * .35 : w; }
  LOAD.p = Math.min(p / tot, LOAD.p + raw * .9);
  const run = STEPS.find(([id]) => st[id] === 'run');
  LOAD.msg = run ? run[1] : '';
  LOAD.camAsk = st.cam === 'run' && LOAD.held;
  const camWait = LOAD.held && !LOAD.done && (st.cam === 'run' || st.brain === 'run' || st.warm === 'run') && ['font', 'spr', 'arena'].every(over);
  waitT = camWait ? waitT + raw : 0;
  LOAD.canSkip = waitT > SKIP_AFTER;
  if (!LOAD.done && STEPS.every(([id]) => over(id)) && LOAD.p >= .999) { LOAD.done = true; app.loading = false; }
  if (LOAD.done) LOAD.doneT += raw;
  // tabla teče do HOLD, tu čeka učitavanje (pa traka kratko pozeleni), onda ide do kraja kao ranije
  const hold = !LOAD.done || (LOAD.held && LOAD.doneT < .45);
  if (hold && app.bootT + raw >= HOLD) { app.bootT = HOLD; LOAD.held = true; }
  else app.bootT += raw;
  if (app.bootT >= JUICE.boot) endBoot();
}

// Dok se model za ruke priprema na grafičkoj, stranica je par sekundi zauzeta i platno se ne crta.
// Zato tad pokažemo HTML traku čije animacije vrti kompozitor (css/juice-ui.css → #warm): ekran ne izgleda zaglavljeno.
let warmEl = null;
export function freezeCover(on) {
  if (typeof document === 'undefined') return;
  if (on && !warmEl) {
    warmEl = document.createElement('div'); warmEl.id = 'warm';
    warmEl.innerHTML = '<b>ZAGREVAM KAMERU</b><div class="strip"><i></i></div>';
    document.body.appendChild(warmEl);
  } else if (!on && warmEl) { warmEl.remove(); warmEl = null; }
}
