// Uputstvo za blaster: posle izbora nadogradnje na kraju 1. talasa iskoči tabla (app.mode 'tip'), svet stoji.
// Zatvara se pozom pištolja (drži TIP.hold sekundi), Enterom, razmakom ili klikom; tek onda kreće 2. talas.
import { app, hand } from '../core/state.js';
import { SFX } from '../data/sounds.js';
import { startWave } from '../systems/waves.js';
import { isGun } from '../systems/blaster.js';
import { handCanvas, PALM } from '../gfx/hands.js';
import { splitLetters } from './juice-ui.js';

const $ = id => document.getElementById(id);
const HOLD = .6; // koliko sekundi držiš pištolj da zatvoriš uputstvo
let t = 0, imgs = false;

export const tipAfterWave = w => w === 1; // posle kog talasa iskače

export function openTip() {
  if (!imgs) { // rukavice iz igre: pištolj (crvena manžetna) i otvoren dlan
    imgs = true;
    const gun = handCanvas(1, 'r', true).toDataURL(), palm = PALM('y').toDataURL();
    document.querySelectorAll('#tip img').forEach(el => { el.src = el.dataset.h === 'palm' ? palm : gun; });
  }
  t = 0;
  app.mode = 'tip';
  $('tipKeys').textContent = hand.on ? 'Pokaži pištolj da kreneš · Enter' : 'Bez kamere: drži X · Enter da kreneš';
  $('tipHold').style.setProperty('--f', 0);
  $('tipHold').style.display = hand.on ? '' : 'none'; // traka ima smisla samo sa kamerom
  splitLetters($('tipT'));
  const el = $('tip');
  el.classList.remove('hid');
  el.querySelectorAll('.tv-on, .drop .ch, .ctl li').forEach(n => { n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; });
  SFX.up();
}

export function closeTip() {
  if (app.mode !== 'tip') return;
  $('tip').classList.add('hid');
  app.mode = 'play';
  startWave();
}

// Svaki frejm (core/loop.js), dt u stvarnom vremenu: poza pištolja puni traku i zatvara uputstvo.
export function updateTip(dt) {
  if (app.mode !== 'tip') return;
  const gun = hand.on && hand.hands.some(isGun);
  t = gun ? t + dt : Math.max(0, t - dt * 2);
  $('tipHold').style.setProperty('--f', Math.min(1, t / HOLD));
  if (t >= HOLD) closeTip();
}
