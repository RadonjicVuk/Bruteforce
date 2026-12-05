// CRT efekat preko celog ekrana: jedna linija skeniranja po pikselu igre, tamne ivice, blago treperenje. V uključuje/isključuje.
import { app, view } from '../core/state.js';
import { RETRO } from '../config.js';
import { canvas } from './pixel.js';

let pattern = null, patternKey = '', overlay = null, overlayKey = '';

function scanlines(ctx, period) {
  const key = period + ':' + RETRO.scanline;
  if (key !== patternKey) {
    const c = canvas(1, period), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,' + RETRO.scanline + ')';
    const t = period < 3 ? 1 : Math.max(1, Math.round(period / 3));
    g.fillRect(0, period - t, 1, t);
    pattern = ctx.createPattern(c, 'repeat'); patternKey = key;
  }
  return pattern;
}

// Linije i tamne ivice se ne menjaju dok se ne promeni veličina ekrana, pa se crtaju jednom u
// zaseban sloj i posle samo prenose jednim drawImage umesto gradijenta i dva popunjavanja svaki frejm.
function buildOverlay(ctx, w, h, PX) {
  const key = w + 'x' + h + ':' + PX + ':' + app.crt + ':' + RETRO.scanline;
  if (key === overlayKey) return overlay;
  overlay = overlay || canvas(1, 1); overlay.width = w; overlay.height = h;
  const g = overlay.getContext('2d');
  if (app.crt && PX >= 2) { g.fillStyle = scanlines(g, PX); g.fillRect(0, 0, w, h); }
  const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (app.crt ? .7 : .5) + ')');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
  overlayKey = key;
  return overlay;
}

export function drawCrt(ctx, PX) {
  const { cv } = view, w = cv.width, h = cv.height;
  if (app.crt) { ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .012) + ')'; ctx.fillRect(0, 0, w, h); } // blago treperenje
  ctx.drawImage(buildOverlay(ctx, w, h, PX), 0, 0);
}
