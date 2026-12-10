// Web Worker za prepoznavanje šaka (MediaPipe Hand Landmarker). Prima sliku kamere (ImageBitmap), vraća tačke šaka.
// Tako dugo prepoznavanje (10-25 ms po slici) ne blokira frejm igre na glavnoj niti (core/hand.js).
// MediaPipe u module Workeru učitava svoj wasm skript preko importScripts, koji tu ne postoji,
// pa ga zamenjujemo sinhronim učitavanjem + eval (isti fajl iz assets/mediapipe, radi i bez interneta).
self.importScripts = url => { const x = new XMLHttpRequest(); x.open('GET', url, false); x.send(); (0, eval)(x.responseText); };

let lm = null;

self.onmessage = async ({ data }) => {
  if (data.init) {
    try {
      const o = data.init;
      self.postMessage({ load: 'lib' });
      const { FilesetResolver, HandLandmarker } = await import(o.lib);
      const files = await FilesetResolver.forVisionTasks(o.wasm);
      self.postMessage({ load: 'model' });
      lm = await HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: o.model, delegate: o.delegate || 'GPU' }, runningMode: 'VIDEO', numHands: o.numHands });
      self.postMessage({ ready: true });
    } catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
    return;
  }
  const { frame, ts } = data;
  try {
    const t0 = performance.now(), res = lm.detectForVideo(frame, ts);
    self.postMessage({ landmarks: res.landmarks || [], ts, ms: performance.now() - t0 });
  } catch (err) { self.postMessage({ error: String(err && err.message || err) }); }
  finally { frame.close(); }
};
