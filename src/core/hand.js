// Kamera + prepoznavanje šaka (MediaPipe Hand Landmarker, lokalno iz assets/mediapipe, učitava se čim se otvori stranica).
// Prate se obe ruke. Ovde se samo čitaju ruke (položaj, broj ispruženih prstiju, pesnica / otvoren dlan).
// Šta koja kombinacija radi je u data/gestures.js.
import { hand } from './state.js';
import { HAND } from '../config.js';
import { oneEuro } from '../util/filter.js';

let landmarker = null, stream = null, lastTs = -1, lastVt = -1, busy = false;
let optOut = false; // igrač je sam isključio kameru (F) ili je nema / nije dao dozvolu: ne uključuje se više sama

export async function toggleHand() {
  if (hand.on || busy) { stopHand(); optOut = true; }
  else { optOut = false; await startHand(); }
}

// Zove se čim se stranica učita (main.js) i ponovo na početku partije (core/game.js), ako tad još nije uključena.
// Kamera i model se učitavaju dok si na početnoj strani, da partija ne zakoči na početku.
export function autoStartHand() { if (!hand.on && !busy && !optOut) startHand(); }

export async function startHand() {
  busy = true; hand.status = 'UČITAVAM'; hand.load = 'cam'; // hand.load prati ekran učitavanja (ui/loader.js)
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('nema kamere');
    const [cw, ch] = HAND.camera; // šire od 320x240, jer obe ruke moraju da stanu u kadar i da budu dovoljno krupne
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: cw }, height: { ideal: ch }, facingMode: 'user' }, audio: false });
    const v = hand.video || document.createElement('video');
    v.muted = true; v.playsInline = true; v.srcObject = stream;
    await v.play();
    hand.video = v;
    if (!landmarker) {
      hand.load = 'lib';
      const { FilesetResolver, HandLandmarker } = await import(HAND.lib);
      const files = await FilesetResolver.forVisionTasks(HAND.wasm);
      hand.load = 'model';
      landmarker = await HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: HAND.model, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 2 });
      // Zagrevanje: prvo prepoznavanje traje dugo (GPU pravi šejdere i rezerviše memoriju) i zamrzne stranicu
      // na trenutak. Zato ga radimo odmah ovde (na početnoj strani), a ne u prvom frejmu igre.
      hand.load = 'warm';
      await new Promise(r => requestAnimationFrame(() => setTimeout(r))); // da ekran učitavanja stigne da pokaže ZAGREVANJE pre zamrzavanja
      lastTs = performance.now();
      landmarker.detectForVideo(v, lastTs);
    }
    hand.on = true; hand.status = ''; hand.load = 'ok';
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
  if (!hand.on || !landmarker || !hand.video || hand.video.readyState < 2) return;
  // Kamera daje ~30 slika u sekundi, a igra crta 60+: model pokrećemo samo kad stigne nova slika.
  const vt = hand.video.currentTime;
  if (vt === lastVt) return;
  lastVt = vt;
  const ts = performance.now();
  if (ts <= lastTs) return;
  lastTs = ts;
  const v = hand.video; if (v.videoWidth && v.videoHeight) hand.ar = v.videoWidth / v.videoHeight;
  const res = landmarker.detectForVideo(v, ts), L = (res.landmarks || []).slice(0, 2);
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
