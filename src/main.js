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

try { await Promise.all([buildSprites(),loadSheets(),buildGround()]); } catch (err) { document.getElementById('play').disabled=true; document.getElementById('play').textContent='Nedostaju spriteovi'; throw err; }
setupInput();
bindScreens({ onStart: start, onResume: () => setPause(false), onMenu: toMenu });
newGame(); // svet iza menija
startLoop();
// Kamera i model za ruke se učitavaju odmah (dok je početna strana), a ne kad krene partija:
// učitavanje biblioteke i modela i prvo prepoznavanje inače zakoče prve sekunde igre.
autoStartHand();
