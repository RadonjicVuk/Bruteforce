// Glavna petlja: vreme, hit-stop, kamera, crtanje.
import { app, cam, G, P } from './state.js';
import { CAMERA, JUICE } from '../config.js';
import { clamp } from '../util/math.js';
import { update } from './game.js';
import { readHand } from './hand.js';
import { updateHandPick } from '../systems/handpick.js';
import { updateTip } from '../ui/tip.js';
import { updateFx, updateFxReal } from '../systems/fx.js';
import { render } from '../gfx/render.js';
import { updateNova } from '../systems/super.js';
import { updateDebugPanel } from '../debug/debug.js';
import { tickBoot } from '../ui/loader.js';
import { updateMusic } from '../systems/music.js';

let last = performance.now(), fps = 60, fpsT = 0, fpsN = 0;

function updateCamera(raw) {
  const tz = clamp(CAMERA.zoomMax - G.pileR / CAMERA.zoomPileDiv, CAMERA.zoomMin, CAMERA.zoomMax);
  cam.z += (tz - cam.z) * (1 - Math.exp(-raw * CAMERA.zoomSpeed));
  const play = app.mode === 'play';
  const lx = play ? Math.cos(P.face) * CAMERA.lead : 0, ly = play ? Math.sin(P.face) * CAMERA.lead : 0;
  const kc = 1 - Math.exp(-raw * CAMERA.follow);
  cam.x += (P.x + lx - cam.x) * kc;
  cam.y += (P.y + ly - cam.y) * kc;
}

function frame(now) {
  const raw = Math.min(.05, (now - last) / 1000);
  last = now;
  fpsT += raw; fpsN++;
  if (fpsT >= .5) { fps = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; }
  readHand(); // ruke pre update(): igra koristi najnoviji rezultat sa kamere, ne onaj iz prošlog frejma

  if (app.mode === 'play') {
    let dt = raw * app.timeScale;
    if (G.slowT > 0) { G.slowT -= raw; dt *= JUICE.slowScale; } // usporenje (poslednje ubistvo u talasu, bos, supernova)
    if (G.hs > 0) { G.hs -= raw; dt = 0; } // hit-stop: kratko zamrzavanje
    if (dt > 0) { update(dt); updateFx(dt); }
  } else if (app.mode === 'over') updateFx(raw);
  if (app.mode === 'play' || app.mode === 'over') updateFxReal(raw);
  if (app.mode === 'play') updateNova(raw); // supernova: punjenje i prikaz teku u stvarnom vremenu (hit-stop ih ne zaustavlja)
  else if (app.mode === 'boot') tickBoot(raw); // uvodna tabla; čeka na sloganu dok se učitava (ui/loader.js)

  updateHandPick(raw);
  updateTip(raw);
  updateMusic(); // u svakom modu, po audio satu
  updateCamera(raw);
  render();
  updateDebugPanel(fps);
  requestAnimationFrame(frame);
}

export function startLoop() { requestAnimationFrame(frame); }
