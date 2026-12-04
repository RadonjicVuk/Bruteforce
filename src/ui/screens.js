// HTML ekrani: meni, izbor nadogradnje, pauza, kraj igre.
import { app, G } from '../core/state.js';
import { HAND } from '../config.js';
import { SFX } from '../data/sounds.js';
import { rollChoices, applyUpgrade, level } from '../systems/upgrades.js';
import { startWave } from '../systems/waves.js';
import { REVIVE } from '../config.js';
import { canRevive, revive } from '../systems/revive.js';
import { buyRevive } from '../payments/index.js';

const $ = id => document.getElementById(id);
const SCREENS = ['menu', 'over', 'pick', 'pause'];
let choices = [];

export function hideAll() { for (const s of SCREENS) $(s).classList.add('hid'); }
export function showPause(on) { $('pause').classList.toggle('hid', !on); }

export function openPick() {
  G.wState = 'pick';
  choices = rollChoices(3);
  $('pickT').textContent = 'TALAS ' + G.wave + ' OČIŠĆEN';
  $('cards').innerHTML = choices.map((u, i) => {
    const l = level(u.k);
    const pips = u.max < 20 ? '<div class="pips">' + Array.from({ length: u.max }, (_, j) => '<i class="' + (j < l + 1 ? 'on' : '') + '"></i>').join('') + '</div>' : '';
    return '<button class="card" data-i="' + i + '"><span class="n">' + (i + 1) + (l ? ' · nivo ' + (l + 1) : ' · novo') + '</span><span class="t">' + u.n + '</span>' + pips + '<span>' + u.d + '</span></button>';
  }).join('');
  app.mode = 'pick';
  setPickProgress(null, 0, '');
  $('pick').classList.remove('hid');
}

// Ruka bira karticu (systems/handpick.js): i = kartica koja se puni, f = 0..1, info = šta kamera vidi.
export function setPickProgress(i, f, info) {
  $('pickHand').textContent = info ? info + (i !== null ? ' · drži još ' + Math.ceil(HAND.pickHold * (1 - f)) + ' s' : '') : '';
  $('cards').querySelectorAll('.card').forEach((c, k) => {
    c.classList.toggle('held', k === i);
    c.style.setProperty('--fill', k === i ? f : 0);
  });
}

export function choose(i) {
  const u = choices[i];
  if (!u || app.mode !== 'pick') return;
  applyUpgrade(u);
  $('pick').classList.add('hid');
  app.mode = 'play';
  SFX.up();
  startWave();
}

export function showOver() {
  const t = Math.floor(G.t);
  $('ostats').innerHTML = [['Talas', G.wave], ['Ubistava', G.kills], ['Najveća gomila', G.best + ' kom'], ['Vreme', Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')]]
    .map(([a, b]) => '<div>' + a + '<b>' + b + '</b></div>').join('');
  const rb = $('revive');
  rb.textContent = 'Oživi · ' + REVIVE.label;
  rb.disabled = false;
  rb.classList.toggle('hid', !canRevive());
  $('reviveMsg').textContent = '';
  setTimeout(() => { if (app.mode === 'over') $('over').classList.remove('hid'); }, 700);
}

export function bindScreens({ onStart, onResume }) {
  $('play').onclick = onStart;
  $('again').onclick = onStart;
  $('revive').onclick = buyAndRevive;
  $('resume').onclick = onResume;
  $('cam').onclick = () => import('../core/hand.js').then(m => m.toggleHand());
  $('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) choose(+b.dataset.i); });
}

// Revive se kupuje (src/payments/), a tek posle potvrde igra nastavlja.
async function buyAndRevive() {
  const rb = $('revive');
  if (rb.disabled || !canRevive()) return;
  rb.disabled = true; $('again').disabled = true; app.paying = true;
  const res = await buyRevive(t => { $('reviveMsg').textContent = t; });
  app.paying = false; $('again').disabled = false;
  if (res.ok && canRevive()) { $('over').classList.add('hid'); revive(); return; }
  rb.disabled = false;
}
