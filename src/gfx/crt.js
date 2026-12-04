// CRT efekat preko celog ekrana: linije skeniranja, tamne ivice, blago treperenje. Uključi/isključi sa V.
import { app, view } from '../core/state.js';
import { RETRO } from '../config.js';
import { canvas } from './pixel.js';

let pattern = null, patternKey = '';

function scanlines(ctx, period) {
  const key = period + ':' + RETRO.scanline;
  if (key !== patternKey) {
    const c = canvas(1, period), g = c.getContext('2d');
    g.fillStyle = 'rgba(0,0,0,' + RETRO.scanline + ')';
    g.fillRect(0, period - Math.max(1, Math.round(period / 3)), 1, Math.max(1, Math.round(period / 3)));
    pattern = ctx.createPattern(c, 'repeat'); patternKey = key;
  }
  return pattern;
}

export function drawCrt(ctx, PX) {
  const { cv, DPR } = view, w = cv.width, h = cv.height;
  if (app.crt) {
    ctx.fillStyle = scanlines(ctx, Math.max(2, Math.round(PX * DPR)));
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .012) + ')';
    ctx.fillRect(0, 0, w, h);
  }
  const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .72);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (app.crt ? .7 : .5) + ')');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
}
