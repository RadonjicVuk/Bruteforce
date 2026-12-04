// Zvučni efekti. Novi zvuk = nova funkcija ovde, pa SFX.ime() bilo gde.
import { tone, nz, thr } from '../core/audio.js';
import { rnd } from '../util/math.js';

export const SFX = {
  clink(m) { if (!thr('clink', 30)) return; const f = 2400 / Math.sqrt(m) * rnd(0.88, 1.12); tone(f, 0.09, 'sine', 0.1); tone(f * 2.76, 0.06, 'sine', 0.05); if (m > 8) tone(f * 0.4, 0.18, 'triangle', 0.12, f * 0.3); },
  hit() { if (!thr('hit', 45)) return; nz(0.06, 0.22, 1700, 'bandpass'); tone(rnd(140, 200), 0.07, 'square', 0.05, 60); },
  clank() { if (!thr('clank', 70)) return; tone(rnd(480, 700), 0.16, 'triangle', 0.1, 280); nz(0.05, 0.14, 3000, 'highpass'); },
  kill(big) { if (!thr('kill', 35)) return; nz(big ? 0.4 : 0.14, big ? 0.5 : 0.26, big ? 900 : 1600, 'lowpass', 90); tone(big ? 90 : 170, big ? 0.32 : 0.12, 'sawtooth', 0.09, 40); },
  fire(m) { const s = Math.min(1, m / 300); nz(0.45 + s * 0.6, 0.6, 2600, 'lowpass', 70); tone(120, 0.35 + s * 0.4, 'sawtooth', 0.22, 30); tone(58, 0.6, 'sine', 0.45, 24); },
  boom() { if (!thr('boom', 60)) return; nz(0.38, 0.42, 1300, 'lowpass', 60); tone(72, 0.3, 'sine', 0.3, 30); },
  hurt() { tone(230, 0.25, 'sawtooth', 0.18, 70); nz(0.15, 0.28, 800); },
  zap() { if (!thr('zap', 70)) return; nz(0.12, 0.18, 5000, 'highpass'); tone(rnd(900, 1400), 0.1, 'square', 0.05, 200); },
  up() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.2, 'triangle', 0.14, 0, i * 0.07)); },
  wave() { [392, 523, 659].forEach((f, i) => tone(f, 0.28, 'square', 0.06, 0, i * 0.11)); },
  rip() { if (!thr('rip', 90)) return; tone(1300, 0.28, 'sine', 0.09, 140); nz(0.2, 0.1, 4000, 'highpass'); },
  slam() { nz(0.6, 0.6, 500, 'lowpass', 40); tone(50, 0.5, 'sine', 0.5, 25); },
  over() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.38, 'triangle', 0.18, 0, i * 0.18)); },
};
