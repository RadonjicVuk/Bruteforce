// Tok partije: nova igra, start, pauza, kraj i redosled ažuriranja u jednom frejmu.
import { app, G, P, resetState } from './state.js';
import { initAudio } from './audio.js';
import { SFX } from '../data/sounds.js';
import { computeStats, emit } from '../systems/upgrades.js';
import { seedJunk, updateJunk } from '../systems/junk.js';
import { updatePlayer } from '../systems/player.js';
import { updateGestures } from '../systems/gestures.js';
import { updateBlaster } from '../systems/blaster.js';
import { updatePile } from '../systems/pile.js';
import { updateEnemies, updateBullets } from '../systems/enemies.js';
import { startWave, updateWaves } from '../systems/waves.js';
import { updateMusic } from '../systems/music.js';
import { updateSuper } from '../systems/super.js';
import { updateRivals } from '../systems/rival.js';
import { hideAll, showPause, showOver, showMenu } from '../ui/screens.js';
import { autoStartHand } from './hand.js';
import { shake } from '../systems/fx.js';

export function newGame() {
  resetState();
  seedJunk();
  computeStats();
}

export function start() {
  initAudio();
  autoStartHand(); // igra se rukama: kamera se uključuje sama (F je isključuje)
  newGame();
  hideAll();
  app.mode = 'play';
  startWave();
}

export function setPause(on) {
  app.mode = on ? 'pause' : 'play';
  showPause(on);
}

// Iz pauze ili sa ekrana kraja igre nazad na početnu stranu: partija se prekida, iza menija je nov svet (kao pri pokretanju).
export function toMenu() {
  newGame();
  app.mode = 'menu';
  hideAll();
  showMenu();
}

export function gameOver() {
  app.mode = 'over';
  G.dieAt = performance.now() / 1000; // za animaciju smrti junaka
  SFX.over();
  shake(.8);
  showOver();
}

// Redosled je bitan: igrač → blaster → gomila → otpad → neprijatelji → rival → projektili → nadogradnje → talasi → muzika.
export function update(dt) {
  G.t += dt;
  computeStats();
  updateGestures(dt);
  updatePlayer(dt);
  updateBlaster(dt);
  updatePile(dt);
  updateJunk(dt);
  updateEnemies(dt);
  updateRivals(dt);
  updateBullets(dt);
  emit('update', dt);
  updateSuper(dt);
  updateWaves(dt);
  updateMusic(dt);
}
