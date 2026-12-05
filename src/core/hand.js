// Kamera + prepoznavanje šake (MediaPipe Hand Landmarker, učitava se sa CDN-a tek kad uključiš kameru).
// Ovde se samo čita ruka i broje ispruženi prsti. Šta koji pokret radi je u data/gestures.js.
import { hand } from './state.js';
import { HAND } from '../config.js';

let landmarker = null, stream = null, lastTs = -1, lastVt = -1, busy = false;

export async function toggleHand() { if (hand.on || busy) stopHand(); else await startHand(); }

export async function startHand() {
  busy = true; hand.status = 'UČITAVAM';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('nema kamere');
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, facingMode: 'user' }, audio: false });
    const v = hand.video || document.createElement('video');
    v.muted = true; v.playsInline = true; v.srcObject = stream;
    await v.play();
    hand.video = v;
    if (!landmarker) {
      const { FilesetResolver, HandLandmarker } = await import(HAND.lib);
      const files = await FilesetResolver.forVisionTasks(HAND.wasm);
      landmarker = await HandLandmarker.createFromOptions(files, {
        baseOptions: { modelAssetPath: HAND.model, delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 });
    }
    hand.on = true; hand.status = '';
  } catch (err) {
    console.warn('kamera:', err);
    stopHand();
    hand.status = 'NEMA KAMERE';
  }
  busy = false;
}

export function stopHand() {
  if (stream) for (const t of stream.getTracks()) t.stop();
  stream = null;
  Object.assign(hand, { on: false, seen: false, lm: null, gesture: null, status: '' });
}

const D = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// One Euro filter (Casiez i dr., 2012): niskopropusni filter čija granična frekvencija raste sa brzinom.
// Miran položaj se jako izglađuje (nema podrhtavanja), a brz pokret skoro ne kasni.
const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
function oneEuro() {
  let x = null, dx = 0;
  return {
    reset() { x = null; dx = 0; },
    step(v, dt) {
      if (x === null) { x = v; return v; }
      dx += ((v - x) / dt - dx) * alpha(HAND.dCutoff, dt);
      x += (v - x) * alpha(HAND.minCutoff + HAND.beta * Math.abs(dx), dt);
      return x;
    },
  };
}
const fx = oneEuro(), fy = oneEuro();
let lastSeen = -1;

// Prst je ispružen ako mu je vrh dalje od zgloba šake nego srednji zglob prsta.
// Upisuje u hand.up koji su prsti ispruženi i vraća koliko ih je.
function countFingers(l) {
  const up = hand.up;
  up[0] = D(l[4], l[17]) > D(l[3], l[17]) * 1.05 && D(l[4], l[5]) > D(l[0], l[5]) * .45; // palac
  [[8, 6], [12, 10], [16, 14], [20, 18]].forEach(([tip, pip], i) => { up[i + 1] = D(l[tip], l[0]) > D(l[pip], l[0]) * 1.1; });
  return up.filter(Boolean).length;
}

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
  const res = landmarker.detectForVideo(hand.video, ts), l = res.landmarks && res.landmarks[0];
  if (!l) { hand.seen = false; hand.lm = null; return; }
  hand.seen = true; hand.lm = l;
  hand.fingers = countFingers(l);
  const c = [0, 5, 9, 13, 17].reduce((a, i) => ({ x: a.x + l[i].x / 5, y: a.y + l[i].y / 5 }), { x: 0, y: 0 });
  // Posle duže pauze (ruka van kadra) filter kreće iz početka, da ne izglađuje skok sa starog mesta.
  const dt = (ts - lastSeen) / 1000;
  if (lastSeen < 0 || dt > HAND.stickLost || !HAND.filter) { fx.reset(); fy.reset(); }
  lastSeen = ts;
  const px = fx.step(1 - c.x, dt), py = fy.step(c.y, dt);
  hand.x = HAND.filter ? px : 1 - c.x; hand.y = HAND.filter ? py : c.y; // ogledalo: pomeriš ruku desno, ide desno
  const v = hand.video; if (v.videoWidth && v.videoHeight) hand.ar = v.videoWidth / v.videoHeight; // da kosi pravci ne budu iskrivljeni
}
