// Chiptune zvučni efekti (square, triangle, krckavi šum). Novi zvuk = nova funkcija ovde, pa SFX.ime() bilo gde.
import { tone, nz, thr } from '../core/audio.js';
import { rnd } from '../util/math.js';

export const SFX = {
  clink(m) { if (!thr('clink', 30)) return; const f = Math.min(2000, 1600 / Math.sqrt(m)) * rnd(.94, 1.06); tone(f, .04, 'square', .05); tone(f * 1.5, .05, 'square', .04, 0, .035); if (m > 8) tone(f * .25, .15, 'triangle', .18, f * .12); },
  blast() { if (!thr('blast', 60)) return; tone(rnd(1300, 1500), .07, 'square', .05, 300); nz(.04, .12, 5000, 'highpass'); },
  hit() { if (!thr('hit', 45)) return; nz(.05, .2, 3000, 'lowpass'); tone(rnd(180, 240), .06, 'square', .05, 70); },
  clank() { if (!thr('clank', 70)) return; tone(rnd(500, 620), .12, 'square', .05, 120); },
  kill(big) { if (!thr('kill', 35)) return; nz(big ? .45 : .15, big ? .45 : .25, big ? 1500 : 3500, 'lowpass', big ? 100 : 400); tone(big ? 300 : 600, big ? .35 : .12, 'square', .06, big ? 40 : 80); },
  fire(m) { const s = Math.min(1, m / 300); nz(.4 + s * .6, .55, 4000, 'lowpass', 80); tone(440, .3 + s * .4, 'square', .12, 40); tone(110, .5 + s * .3, 'triangle', .4, 30); },
  boom() { if (!thr('boom', 60)) return; nz(.35, .4, 2500, 'lowpass', 80); tone(160, .25, 'square', .06, 30); },
  hurt() { tone(420, .12, 'square', .12, 120); tone(300, .18, 'square', .12, 60, .1); },
  zap() { if (!thr('zap', 70)) return; [1568, 1175, 1568, 2093].forEach((f, i) => tone(f, .03, 'square', .04, 0, i * .025)); },
  up() { [523, 659, 784, 1047].forEach((f, i) => tone(f, .08, 'square', .07, 0, i * .06)); tone(1047, .25, 'triangle', .12, 0, .24); },
  wave() { [392, 392, 523].forEach((f, i) => tone(f, .1, 'square', .07, 0, i * .12)); tone(784, .3, 'square', .06, 0, .36); },
  rip() { if (!thr('rip', 90)) return; tone(300, .25, 'square', .06, 1600); },
  charge() { tone(110, .75, 'square', .05, 1400); tone(55, .75, 'triangle', .3, 440); nz(.7, .12, 6000, 'highpass'); }, // punjenje supernove (zvuk raste)
  slam() { nz(.6, .6, 1200, 'lowpass', 50); tone(90, .5, 'triangle', .5, 30); },
  over() { [523, 466, 392, 330, 262].forEach((f, i) => tone(f, .2, 'square', .08, 0, i * .2)); tone(131, .8, 'triangle', .3, 65, 1); },
  beat(f) { tone(f, .12, 'triangle', .28); tone(f * 2, .05, 'square', .025); },
};
