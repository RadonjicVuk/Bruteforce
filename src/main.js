// Ulazna tačka: priprema platno, slike i kontrole, pa pokreće petlju.
import { view } from './core/state.js';
import { newGame, start, setPause, toMenu } from './core/game.js';
import { setupInput } from './core/input.js';
import { startLoop } from './core/loop.js';
import { buildSprites } from './gfx/sprites.js';
import { buildGround } from './gfx/ground.js';
import { loadSheets } from './gfx/sheets.js';
import { bindScreens } from './ui/screens.js';
import { autoStartHand } from './core/hand.js';
import { trackLoad, tickBoot, startBootWorker } from './ui/loader.js';
import { renderBoot } from './gfx/render.js';

view.cv = document.getElementById('c');
view.ctx = view.cv.getContext('2d');

function resize() {
  // Platno u CSS pikselima, bez devicePixelRatio: igra je pixel art (~480x270), a CSS je uvećava bez zamućenja
  // (image-rendering: pixelated). Na skaliranju 150-200% puna rezolucija je bila 3-4x više piksela i obarala igru na 30 fps.
  view.DPR = 1;
  view.W = innerWidth; view.H = innerHeight;
  view.cv.width = Math.round(view.W * view.DPR);
  view.cv.height = Math.round(view.H * view.DPR);
}
addEventListener('resize', resize);
resize();

// Uvodna strip tabla kreće odmah, dok se sprajtovi još učitavaju (crta je ova mala petlja dok ne krene glavna).
// Na sloganu tabla čeka dok se sve ne učita i pokazuje traku (ui/loader.js, gfx/juice.js → drawBoot).
// Tabla ide u svoj Worker na svom platnu (ui/loader.js → startBootWorker), da se pomera i dok se model za ruke priprema.
startBootWorker();
let early = true, last = performance.now();
requestAnimationFrame(function pre(now) {
  if (!early) return;
  tickBoot(Math.min(.05, (now - last) / 1000)); last = now;
  renderBoot();
  requestAnimationFrame(pre);
});
// Kamera i model za ruke se učitavaju odmah, paralelno sa sprajtovima (dozvola se traži dok je uvodna tabla),
// a ne kad krene partija: učitavanje biblioteke i modela i prvo prepoznavanje inače zakoče prve sekunde igre.
autoStartHand();
trackLoad('font', document.fonts.ready);
try { await Promise.all([trackLoad('spr', Promise.all([buildSprites(), loadSheets()])), trackLoad('arena', buildGround())]); } catch (err) { document.getElementById('play').disabled=true; document.getElementById('play').textContent='Nedostaju spriteovi'; throw err; }
setupInput();
bindScreens({ onStart: start, onResume: () => setPause(false), onMenu: toMenu });
newGame(); // svet iza menija
early = false;
startLoop();
