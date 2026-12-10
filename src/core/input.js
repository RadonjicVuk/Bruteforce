// Tastatura i miš. Sve kontrole su ovde.
import { app, input } from './state.js';
import { initAudio } from './audio.js';
import { start, setPause } from './game.js';
import { choose, mapsOpen, closeMaps, endBoot } from '../ui/screens.js';
import { toggleDebug, handleDebugKey } from '../debug/debug.js';
import { toggleHand } from './hand.js';
import { skipCamera } from '../ui/loader.js';
import { closeTip } from '../ui/tip.js';

const NO_SCROLL = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F2'];

function onKey(c) {
  if (c === 'Backquote' || c === 'F2') return toggleDebug();
  if (c === 'KeyM') { app.muted = !app.muted; return; }
  if (c === 'KeyV') { app.crt = !app.crt; return; }
  if (c === 'KeyF') { toggleHand(); return; }
  const m = app.mode;
  if (app.loading) { if (c === 'Enter') skipCamera(); return; } // dok se učitava: Enter = ne čekaj kameru (ui/loader.js)
  if (m === 'boot') return endBoot(); // bilo koji taster preskače uvodnu tablu
  if (mapsOpen()) { if (c === 'Escape') closeMaps(); return; } // u prodavnici mapa rade samo miš i Esc
  if (m === 'menu' && (c === 'Enter' || c === 'Space')) return start();
  if (m === 'over' && (c === 'KeyR' || c === 'Enter')) return start();
  if (m === 'pick' && /^Digit[1-3]$/.test(c)) return choose(+c[5] - 1);
  if (m === 'tip' && (c === 'Enter' || c === 'Space')) return closeTip();
  if ((c === 'Escape' || c === 'KeyP') && (m === 'play' || m === 'pause')) return setPause(m === 'play');
  if (m === 'play' && (c === 'Space' || c === 'KeyE')) input.fire = 1;
  if (m === 'play' && c === 'KeyQ') input.super = 1;
  if (app.debug && m === 'play') handleDebugKey(c);
}

export function setupInput() {
  const K = input.keys;
  addEventListener('keydown', e => {
    if (NO_SCROLL.includes(e.code)) e.preventDefault();
    K[e.code] = 1;
    initAudio();
    if (!e.repeat) onKey(e.code);
  });
  addEventListener('keyup', e => { K[e.code] = 0; });
  addEventListener('blur', () => { for (const k in K) K[k] = 0; if (app.mode === 'play') setPause(true); });
  addEventListener('mousemove', e => { input.mx = e.clientX; input.my = e.clientY; });
  addEventListener('mousedown', e => {
    initAudio();
    input.mx = e.clientX; input.my = e.clientY;
    if (app.loading) return skipCamera();
    if (app.mode === 'boot') return endBoot();
    if (e.button === 2 && app.mode === 'play') input.fire = 1;
  });
  addEventListener('contextmenu', e => e.preventDefault());
}
