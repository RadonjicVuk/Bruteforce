// Uvodna tabla (ekran učitavanja) u svom Workeru, na svom platnu (OffscreenCanvas).
// Glavna nit se par sekundi zamrzne dok se model za ruke priprema na grafičkoj; tabla se crta ovde, pa se i tada pomera.
// Glavna nit šalje: init (platno, veličina ekrana, stanje koraka), st (promena koraka), size (nova veličina ekrana).
// Worker vraća: loading (još se učitava), canSkip (Enter = bez kamere), end (tabla gotova).
import { newBoot, stepBoot } from './boot-tick.js';
import { drawBoot } from '../gfx/juice.js';
import { RETRO } from '../config.js';

let cv = null, g = null, st = {}, bw = 1, bh = 1, last = 0, sent = {};
const B = newBoot();
const raf = self.requestAnimationFrame ? cb => self.requestAnimationFrame(cb) : cb => setTimeout(() => cb(performance.now()), 16);

// Platno ima samo piksele igre (~480x270); glavna nit ga CSS-om uvećava celim brojem, bez zamućenja.
function size(W, H) {
  const PX = Math.max(1, Math.floor(Math.min(W, H) / RETRO.rows));
  bw = Math.ceil(W / PX); bh = Math.ceil(H / PX);
  cv.width = bw; cv.height = bh; g.imageSmoothingEnabled = false;
}

function send(k, v) { if (sent[k] !== v) { sent[k] = v; self.postMessage({ [k]: v }); } }

function frame(now) {
  const raw = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
  const end = stepBoot(B, st, raw);
  g.setTransform(1, 0, 0, 1, 0, 0);
  drawBoot(g, bw, bh, B.t, B.LOAD);
  send('loading', !B.LOAD.done); send('canSkip', B.LOAD.canSkip);
  if (end) { send('end', true); return; }
  raf(frame);
}

self.onmessage = ({ data }) => {
  if (data.init) { cv = data.init.canvas; g = cv.getContext('2d', { alpha: false }); st = data.init.st; size(data.init.W, data.init.H); raf(frame); }
  if (data.st) st = data.st;
  if (data.size && cv) size(data.size.W, data.size.H);
};
