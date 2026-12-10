// Učitavanje pri otvaranju stranice, prikazano na uvodnoj strip tabli (gfx/juice.js → drawBoot).
// Tabla kreće odmah (main.js je crta i pre nego što stignu sprajtovi). Ako se još učitava kad se ispiše slogan,
// tabla tu stane i ispod slogana pokazuje traku: fontovi, sprajtovi, arena, kamera, model za ruke, zagrevanje.
// Kad je sve stiglo, tabla nastavlja i zatvara se kao i ranije. Koraci kamere se čitaju iz hand.load (core/hand.js).
// Tabla se crta u svom Workeru (ui/boot-worker.js) na posebnom platnu, pa se pomera i kad je glavna nit zauzeta
// (priprema modela za ruke na grafičkoj zamrzne stranicu na par sekundi). Bez OffscreenCanvas-a crta je glavna nit kao ranije.
import { app, hand, view } from '../core/state.js';
import { RETRO } from '../config.js';
import { endBoot } from './screens.js';
import { STEPS, HOLD, over as overIn, newBoot, stepBoot } from './boot-tick.js';
export { HOLD };

const st = {}; // id -> wait | run | ok | fail | skip
for (const [id] of STEPS) st[id] = 'wait';
const B = newBoot();
export const LOAD = B.LOAD; // na glavnoj niti: canSkip stiže iz Workera; ceo LOAD važi samo za rezervno crtanje (gfx/render.js)
let worker = null, bootCv = null;

const over = id => overIn(st, id);
function set(id, s) { if (!over(id) && st[id] !== s) { st[id] = s; if (worker) worker.postMessage({ st }); } }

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

// Platno table: samo pikseli igre, CSS ga uvećava celim brojem (isto kao glavno platno u gfx/render.js).
function fit() {
  const W = innerWidth, H = innerHeight, PX = Math.max(1, Math.floor(Math.min(W, H) / RETRO.rows));
  Object.assign(bootCv.style, { width: Math.ceil(W / PX) * PX + 'px', height: Math.ceil(H / PX) * PX + 'px' });
  if (worker) worker.postMessage({ size: { W, H } });
}

// Pokreće tablu u Workeru (main.js, odmah na početku). Vraća false ako browser to ne podržava: tada crta glavna nit.
export function startBootWorker() {
  if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') return false;
  bootCv = document.createElement('canvas'); bootCv.id = 'boot';
  bootCv.style.cssText = 'position:fixed;left:0;top:0;image-rendering:pixelated';
  view.cv.after(bootCv);
  try {
    const off = bootCv.transferControlToOffscreen();
    worker = new Worker(new URL('./boot-worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      if ('loading' in data) app.loading = data.loading;
      if ('canSkip' in data) LOAD.canSkip = data.canSkip;
      if (data.end) endBoot();
    };
    worker.onerror = e => { console.warn('tabla (worker):', e.message); stopBootWorker(); }; // rezerva: glavna nit
    fit();
    worker.postMessage({ init: { canvas: off, W: innerWidth, H: innerHeight, st } }, [off]);
    addEventListener('resize', fit);
  } catch (err) { console.warn('tabla: bez Workera', err); stopBootWorker(); return false; }
  return true;
}

// Tabla gotova ili preskočena (ui/screens.js → endBoot): gasi Worker i sklanja platno table.
export function stopBootWorker() {
  if (worker) { worker.terminate(); worker = null; }
  if (bootCv) { removeEventListener('resize', fit); bootCv.remove(); bootCv = null; }
}
export const bootInWorker = () => !!worker;

// Zove se svaki frejm dok traje uvodna tabla (iz main.js dok se čekaju sprajtovi, posle iz core/loop.js).
// Sa Workerom samo javlja korake kamere; bez njega i vodi tablu (rezerva).
export function tickBoot(raw) {
  readHand();
  if (worker) return;
  const end = stepBoot(B, st, raw);
  app.bootT = B.t; app.loading = !LOAD.done;
  if (end) endBoot();
}
