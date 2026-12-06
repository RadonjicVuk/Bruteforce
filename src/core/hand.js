// Kamera + prepoznavanje šaka (MediaPipe Hand Landmarker, lokalno iz assets/mediapipe, učitava se čim se otvori stranica).
// Prate se obe ruke. Ovde se samo čitaju ruke (položaj, broj ispruženih prstiju, pesnica / otvoren dlan).
// Šta koja kombinacija radi je u data/gestures.js.
import { hand } from './state.js';
import { HAND } from '../config.js';
import { oneEuro } from '../util/filter.js';
import { freezeCover } from '../ui/loader.js';

// Prepoznavanje radi na glavnoj niti (najmanje kašnjenje), a uz HAND.worker u Web Workeru (core/hand-worker.js).
// Na glavnoj niti detectForVideo blokira frejm igre (hand.detMs u debug panelu) na svaku sliku kamere (30 u sekundi);
// ako to plus crtanje pređe 16 ms, takav frejm traje dva osvežavanja ekrana. Worker to rešava, ali ruke kasnije stižu,
// pa je isključen; fps su vratile ostale popravke (DPR 1, manje crtanja preko celog ekrana).
let det = null;  // { w: Worker } ili { lm: HandLandmarker } (rezerva na glavnoj niti)
let stream = null, busy = false;
let latest = null, used = null; // poslednji rezultat { landmarks, ts } i onaj koji je readHand već obradio
let pending = false, gen = 0, lastVt = -1, lastTs = -1; // pending: Worker radi na slici; gen: menja se pri gašenju, da stara petlja kamere stane
let optOut = false; // igrač je sam isključio kameru (F) ili je nema / nije dao dozvolu: ne uključuje se više sama

export async function toggleHand() {
  if (hand.on || busy) { stopHand(); optOut = true; }
  else { optOut = false; await startHand(); }
}

// Zove se čim se stranica učita (main.js) i ponovo na početku partije (core/game.js), ako tad još nije uključena.
// Kamera i model se učitavaju dok si na početnoj strani, da partija ne zakoči na početku.
export function autoStartHand() { if (!hand.on && !busy && !optOut) startHand(); }

const OPTS = () => ({ lib: HAND.lib, wasm: HAND.wasm, model: HAND.model, numHands: 2 });

// Worker: učita biblioteku i model (javlja korake za ekran učitavanja), pa jednom prepozna sliku da se zagreje.
async function startWorker(v) {
  const w = new Worker(new URL('./hand-worker.js', import.meta.url), { type: 'module' });
  try { await initWorker(w, v); } catch (err) { w.terminate(); throw err; }
  return { w };
}
async function initWorker(w, v) {
  await new Promise((ok, bad) => {
    w.onmessage = ({ data }) => { if (data.load) hand.load = data.load; if (data.ready) ok(); if (data.error) bad(new Error(data.error)); };
    w.onerror = e => { e.preventDefault(); bad(new Error(e.message || 'worker')); };
    w.postMessage({ init: OPTS() });
  });
  // Zagrevanje: prvo prepoznavanje traje dugo (GPU pravi šejdere), ali sada u Workeru, pa se stranica ne zamrzne.
  hand.load = 'warm';
  const bmp = await createImageBitmap(v);
  await new Promise((ok, bad) => { w.onmessage = ({ data }) => data.error ? bad(new Error(data.error)) : ok(); w.postMessage({ frame: bmp, ts: lastTs = performance.now() }, [bmp]); });
  w.onmessage = ({ data }) => {
    pending = false;
    if (data.error) { console.warn('ruke (worker):', data.error); return; }
    latest = data; hand.detMs = data.ms;
  };
  w.onerror = e => { e.preventDefault(); console.warn('ruke: worker pao, prelazim na glavnu nit', e.message); w.terminate(); det = null; pending = false; startMain(hand.video).then(() => { hand.load = 'ok'; }, err => console.warn('kamera:', err)); };
}

// Rezerva: prepoznavanje na glavnoj niti (kao ranije).
async function startMain(v) {
  hand.load = 'lib';
  const { FilesetResolver, HandLandmarker } = await import(HAND.lib);
  const files = await FilesetResolver.forVisionTasks(HAND.wasm);
  hand.load = 'model';
  freezeCover(true); // priprema modela i prvo prepoznavanje blokiraju stranicu: traka koju vrti kompozitor (ui/loader.js)
  await new Promise(r => requestAnimationFrame(() => setTimeout(r))); // da traka stigne da se nacrta pre zamrzavanja
  try {
    const lm = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: HAND.model, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2 });
    hand.load = 'warm';
    await new Promise(r => requestAnimationFrame(() => setTimeout(r))); // da ekran učitavanja stigne da pokaže ZAGREVANJE pre zamrzavanja
    lm.detectForVideo(v, lastTs = performance.now());
    det = { lm };
  } finally { freezeCover(false); }
  return det;
}

// Svaka nova slika kamere ide Workeru (ako nije zauzet; kad kasni, stare slike se preskaču, ne skupljaju se u red).
function pump(v) {
  const g = ++gen;
  const tick = () => {
    if (g !== gen) return;
    if (det?.w && !pending && v.readyState >= 2) send(det.w, v);
    v.requestVideoFrameCallback(tick);
  };
  v.requestVideoFrameCallback(tick);
}
async function send(w, v) {
  pending = true;
  try {
    const ts = performance.now(), bmp = await createImageBitmap(v);
    if (ts <= lastTs) { bmp.close(); pending = false; return; }
    lastTs = ts;
    w.postMessage({ frame: bmp, ts }, [bmp]);
  } catch (err) { pending = false; }
}

export async function startHand() {
  busy = true; hand.status = 'UČITAVAM'; hand.load = 'cam'; // hand.load prati ekran učitavanja (ui/loader.js)
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('nema kamere');
    const [cw, ch] = HAND.camera; // šire od 320x240, jer obe ruke moraju da stanu u kadar i da budu dovoljno krupne
    // frameRate: bez ovoga web kamera u slabom svetlu sama padne na 15 slika u sekundi (+33 ms kašnjenja ruku)
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: cw }, height: { ideal: ch }, frameRate: { ideal: 30 }, facingMode: 'user' }, audio: false });
    const v = hand.video || document.createElement('video');
    v.muted = true; v.playsInline = true; v.srcObject = stream;
    await v.play();
    hand.video = v;
    if (!det) {
      const canWorker = typeof Worker !== 'undefined' && 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
      if (HAND.worker && canWorker) {
        try { det = await startWorker(v); }
        catch (err) { console.warn('ruke: Worker ne radi, prepoznavanje na glavnoj niti:', err); det = await startMain(v); }
      } else det = await startMain(v); // podrazumevano: na glavnoj niti, najmanje kašnjenje ruku (HAND.worker u config.js)
    }
    hand.on = true; hand.status = ''; hand.load = 'ok';
    pump(v);
  } catch (err) {
    console.warn('kamera:', err);
    stopHand();
    hand.status = 'NEMA KAMERE'; hand.load = 'fail';
    optOut = true; // bez kamere se igra tastaturom; F pokušava ponovo
  }
  busy = false;
}

export function stopHand() {
  if (stream) for (const t of stream.getTracks()) t.stop();
  stream = null;
  gen++; pending = false; latest = used = null;
  Object.assign(hand, { on: false, seen: false, gesture: null, status: '' });
  hand.hands.length = 0;
}

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Prst je ispružen ako mu je vrh dalje od zgloba šake nego srednji zglob prsta.
// Vraća niz [palac, kažiprst, srednji, domali, mali].
function fingersUp(l) {
  const up = [D(l[4], l[17]) > D(l[3], l[17]) * 1.05 && D(l[4], l[5]) > D(l[0], l[5]) * .45]; // palac
  for (const [tip, pip] of [[8, 6], [12, 10], [16, 14], [20, 18]]) up.push(D(l[tip], l[0]) > D(l[pip], l[0]) * 1.1);
  return up;
}

// Dva "mesta" za ruke: 0 = leva strana kadra, 1 = desna (posle ogledala, kako ih igrač vidi).
// Svako mesto ima svoj filter za podrhtavanje i pamti gde je ruka poslednji put bila,
// pa kad se vidi samo jedna ruka, ide na mesto koje joj je bliže.
const slots = [0, 1].map(i => ({ x: i ? .75 : .25, y: .5, t: -1, fx: oneEuro(HAND), fy: oneEuro(HAND) }));

// Zove se svaki frejm iz petlje.
export function readHand() {
  if (!hand.on || !det || !hand.video || hand.video.readyState < 2) return;
  if (det.lm) { // rezerva na glavnoj niti: model se pokreće samo kad stigne nova slika kamere
    const v = hand.video, vt = v.currentTime;
    if (vt !== lastVt) { lastVt = vt; const ts = performance.now(); if (ts > lastTs) { lastTs = ts; latest = { landmarks: det.lm.detectForVideo(v, ts).landmarks, ts }; hand.detMs = performance.now() - ts; } }
  }
  if (!latest || latest === used) return; // nema novog rezultata od prošlog frejma
  used = latest;
  const ts = latest.ts, v = hand.video;
  if (v.videoWidth && v.videoHeight) hand.ar = v.videoWidth / v.videoHeight;
  const L = (latest.landmarks || []).slice(0, 2);
  hand.hands.length = 0;
  hand.seen = L.length > 0;
  if (!L.length) return;

  const found = L.map(l => {
    const c = [0, 5, 9, 13, 17].reduce((a, i) => ({ x: a.x + l[i].x / 5, y: a.y + l[i].y / 5 }), { x: 0, y: 0 });
    const up = fingersUp(l), fingers = up.filter(Boolean).length;
    return { x: 1 - c.x, y: c.y, up, fingers, fist: fingers <= HAND.fistMax, open: fingers >= HAND.openMin, lm: l }; // ogledalo
  });
  // raspored po mestima: dve ruke idu levo/desno po položaju, jedna ruka na bliže mesto
  if (found.length === 2) { found.sort((a, b) => a.x - b.x); found[0].slot = 0; found[1].slot = 1; }
  else { const h = found[0]; h.slot = D(h, slots[0]) <= D(h, slots[1]) ? 0 : 1; }

  for (const h of found) {
    const s = slots[h.slot], dt = (ts - s.t) / 1000;
    // posle duže pauze filter kreće iz početka, da ne izglađuje skok sa starog mesta
    if (s.t < 0 || dt > HAND.lostReset || !HAND.filter) { s.fx.reset(); s.fy.reset(); }
    s.t = ts;
    const px = s.fx.step(h.x, dt), py = s.fy.step(h.y, dt);
    if (HAND.filter) { h.x = px; h.y = py; }
    s.x = h.x; s.y = h.y;
    hand.hands.push(h);
  }
}
