// CRT efekat preko celog ekrana: jedna linija skeniranja po pikselu igre i tamne ivice. V uključuje/isključuje.
// Sloj je HTML element preko platna (CSS gradijenti), a ne crtanje u platno: tako ga sklapa kompozitor jednom,
// umesto dva prelaza preko celog ekrana svaki frejm (to je obaralo fps na velikim ekranima).
// Menja se samo kad se promeni veličina ekrana, veličina piksela igre ili V.
import { app, view } from '../core/state.js';
import { RETRO } from '../config.js';

let el = null, key = '';

function layer() {
  if (el) return el;
  el = document.createElement('div');
  el.id = 'crt';
  el.style.cssText = 'position:fixed;inset:0;pointer-events:none';
  (document.getElementById('boot') || view.cv).after(el); // iza platna (i table, dok je ima): ispod menija i ekrana (oni su kasnije u HTML-u)
  return el;
}

export function drawCrt(ctx, PX) {
  const w = view.W, h = view.H, k = w + 'x' + h + ':' + PX + ':' + app.crt + ':' + RETRO.scanline;
  if (k === key) return;
  key = k;
  const L = [];
  if (app.crt && PX >= 2) { // tamna linija na dnu svakog reda piksela igre
    const t = PX < 3 ? 1 : Math.max(1, Math.round(PX / 3)), c = 'rgba(0,0,0,' + RETRO.scanline + ')';
    L.push('repeating-linear-gradient(to bottom,transparent 0 ' + (PX - t) + 'px,' + c + ' ' + (PX - t) + 'px ' + PX + 'px)');
  }
  const r0 = Math.min(w, h) * .35, r1 = Math.max(w, h) * .72;
  L.push('radial-gradient(circle at 50% 50%,rgba(0,0,0,0) ' + r0 + 'px,rgba(0,0,0,' + (app.crt ? .7 : .5) + ') ' + r1 + 'px)');
  layer().style.background = L.join(',');
}
