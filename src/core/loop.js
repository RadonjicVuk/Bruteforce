// Glavna petlja: vreme, hit-stop, kamera, crtanje.
import { app, cam, G, P, input } from './state.js';
import { CAMERA } from '../config.js';
import { clamp } from '../util/math.js';
import { update } from './game.js';
import { readHand } from './hand.js';
import { updateFx } from '../systems/fx.js';
import { render } from '../gfx/render.js';
import { updateDebugPanel } from '../debug/debug.js';

let last = performance.now(), fps = 60, fpsT = 0, fpsN = 0;

function updateCamera(raw) {
  const tz = clamp(CAMERA.zoomMax - G.pileR / CAMERA.zoomPileDiv, CAMERA.zoomMin, CAMERA.zoomMax);
  cam.z += (tz - cam.z) * (1 - Math.exp(-raw * CAMERA.zoomSpeed));
  const play = app.mode === 'play';
  const lx = play ? (input.mx - cam.sx) * CAMERA.lead / cam.ppu : 0, ly = play ? (input.my - cam.sy) * CAMERA.lead / cam.ppu : 0;
  const kc = 1 - Math.exp(-raw * CAMERA.follow);
  cam.x += (P.x + lx - cam.x) * kc;
  cam.y += (P.y + ly - cam.y) * kc;
}

function frame(now) {
  const raw = Math.min(.05, (now - last) / 1000);
  last = now;
  fpsT += raw; fpsN++;
  if (fpsT >= .5) { fps = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; }

  if (app.mode === 'play') {
    let dt = raw * app.timeScale;
    if (G.hs > 0) { G.hs -= raw; dt = 0; } // hit-stop: kratko zamrzavanje
    if (dt > 0) { update(dt); updateFx(dt); }
  } else if (app.mode === 'over') updateFx(raw);
  if (app.mode !== 'pause' && app.mode !== 'pick') G.tr = Math.max(0, G.tr - raw * CAMERA.shakeDecay);

  readHand();
  updateCamera(raw);
  render();
  updateDebugPanel(fps);
  requestAnimationFrame(frame);
}

export function startLoop() { requestAnimationFrame(frame); }
