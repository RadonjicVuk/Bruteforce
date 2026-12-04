// Ulazna tačka: priprema platno, slike i kontrole, pa pokreće petlju.
import { view } from './core/state.js';
import { newGame, start, setPause } from './core/game.js';
import { setupInput } from './core/input.js';
import { startLoop } from './core/loop.js';
import { buildSprites } from './gfx/sprites.js';
import { buildGround } from './gfx/ground.js';
import { loadSheets } from './gfx/sheets.js';
import { bindScreens } from './ui/screens.js';

view.cv = document.getElementById('c');
view.ctx = view.cv.getContext('2d');

function resize() {
  view.DPR = Math.min(2, devicePixelRatio || 1);
  view.W = innerWidth; view.H = innerHeight;
  view.cv.width = Math.round(view.W * view.DPR);
  view.cv.height = Math.round(view.H * view.DPR);
}
addEventListener('resize', resize);
resize();

buildSprites();
loadSheets(); // PNG sheetovi iz assets/sprites/ (ako postoje) zamenjuju proceduralne crteže čim se učitaju
buildGround();
setupInput();
bindScreens({ onStart: start, onResume: () => setPause(false) });
newGame(); // svet iza menija
startLoop();
