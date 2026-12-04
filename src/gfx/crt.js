// CRT efekat preko celog ekrana: jedna linija skeniranja po pikselu igre, tamne ivice, blago treperenje. V uključuje/isključuje.
import { app, view } from '../core/state.js';
import { RETRO } from '../config.js';
import { canvas } from './pixel.js';

let pattern = null, patternKey = '';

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

export function drawCrt(ctx, PX) {
  const { cv } = view, w = cv.width, h = cv.height;
  if (app.crt) {
    if (PX >= 2) { ctx.fillStyle = scanlines(ctx, PX); ctx.fillRect(0, 0, w, h); }
    ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .012) + ')';
    ctx.fillRect(0, 0, w, h);
  }
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (app.crt ? .7 : .5) + ')');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}
