// Tastatura i miš. Sve kontrole su ovde.
import { app, input } from './state.js';
import { initAudio } from './audio.js';
import { start, setPause } from './game.js';
import { choose } from '../ui/screens.js';
import { toggleDebug, handleDebugKey } from '../debug/debug.js';
import { toggleHand } from './hand.js';

const NO_SCROLL = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F2'];

function onKey(c) {
  if (c === 'Backquote' || c === 'F2') return toggleDebug();
  if (c === 'KeyM') { app.muted = !app.muted; return; }
  if (c === 'KeyV') { app.crt = !app.crt; return; }
  if (c === 'KeyF') { toggleHand(); return; }
  const m = app.mode;
  if (m === 'menu' && (c === 'Enter' || c === 'Space')) return start();
  if (m === 'over' && !app.paying && (c === 'KeyR' || c === 'Enter')) return start(); // ne restartuj dok traje plaćanje revive-a
  if (m === 'pick' && /^Digit[1-3]$/.test(c)) return choose(+c[5] - 1);
  if ((c === 'Escape' || c === 'KeyP') && (m === 'play' || m === 'pause')) return setPause(m === 'play');
  if (m === 'play' && (c === 'Space' || c === 'KeyE')) input.fire = 1;
  if (m === 'play' && c === 'KeyQ') input.super = 1;
  if (app.debug && m === 'play') handleDebugKey(c);
}

export function setupInput() {
  const K = input.keys;
  addEventListener('keydown', e => {
    if (e.target instanceof HTMLInputElement) return; // kucanje imena za highscore ne pokreće kontrole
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
    if (e.button === 2 && app.mode === 'play') input.fire = 1;
  });
  addEventListener('contextmenu', e => e.preventDefault());
}
