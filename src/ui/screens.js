// HTML ekrani: meni, izbor nadogradnje, pauza, kraj igre.
import { app, G } from '../core/state.js';
import { HAND } from '../config.js';
import { SFX } from '../data/sounds.js';
import { rollChoices, applyUpgrade, level } from '../systems/upgrades.js';
import { startWave } from '../systems/waves.js';
import { TAGS } from '../data/upgrades.js';
import { PAL } from '../data/palette.js';
import { handImage, iconImage, FIST, PALM } from '../gfx/hands.js';
import { startDemo } from './demo.js';
import { MAPS } from '../data/maps.js';
import { owns, selectedMap, buyMap, selectMap, syncMaps, shopProvider, handlePaymentReturn } from '../systems/maps.js';
import { mapPreview } from '../gfx/ground.js';

const $ = id => document.getElementById(id);
const SCREENS = ['menu', 'over', 'pick', 'pause', 'maps'];
let choices = [];

export function hideAll() { for (const s of SCREENS) $(s).classList.add('hid'); }
export function showPause(on) { $('pause').classList.toggle('hid', !on); }
export function showMenu() { $('menu').classList.remove('hid'); $('play').focus(); }
// Kraj uvodne strip table (gfx/juice.js → drawBoot): istekla je ili je igrač pritisnuo taster / kliknuo.
export function endBoot() { if (app.mode !== 'boot') return; app.mode = 'menu'; if (!mapsOpen()) showMenu(); }

export function openPick() {
  G.wState = 'pick';
  choices = rollChoices(3);
  $('pickT').textContent = 'TALAS ' + G.wave + ' OČIŠĆEN';
  $('cards').innerHTML = choices.map(card).join('');
  app.mode = 'pick';
  setPickProgress(null, 0, '');
  $('pick').classList.remove('hid');
}

// Kartica nadogradnje: gore znak rukom (koliko prstiju pokazati) i taster, pa ikonica, kategorija, ime,
// nivoi, opis i šta tačno dobijaš (sada → posle). Boja kartice je boja kategorije (TAGS u data/upgrades.js).
function card(u, i) {
  const l = level(u.k), n = i + 1, col = PAL[TAGS[u.tag]] || PAL.y;
  const pips = u.max < 20 ? '<div class="pips">' + Array.from({ length: u.max }, (_, j) => '<i class="' + (j < l ? 'on' : j === l ? 'nx' : '') + '"></i>').join('') + '</div>' : '';
  const fx = !u.fx ? '' : l ? '<span class="fx">' + u.fx(l) + '<br>→ <b>' + u.fx(l + 1) + '</b></span>' : '<span class="fx"><b>' + u.fx(1) + '</b></span>';
  const ico = u.icon ? '<img class="ico" alt="" src="' + iconImage(u.icon) + '" style="width:' + u.icon[0].length * 4 + 'px;height:' + u.icon.length * 4 + 'px">' : '';
  return '<button class="card" data-i="' + i + '" style="--tag:' + col + '">'
    + '<div class="sign"><img class="hand" alt="' + n + (n === 1 ? ' prst' : ' prsta') + '" src="' + handImage(n) + '">'
    + '<span class="or">ili</span><span class="key">' + n + '</span></div>'
    + '<div class="head">' + ico + '<div><span class="tag">' + (u.tag || '') + '</span><span class="t">' + u.n + '</span></div></div>'
    + '<div class="lvl">' + pips + '<span class="n">' + (l ? 'nivo ' + l + ' > ' + (l + 1) : 'NOVO') + '</span></div>'
    + '<span class="d">' + u.d + '</span>' + fx + '</button>';
}

// --- prodavnica mapa (dugme "Mape" na početnoj strani) ---

export const mapsOpen = () => !$('maps').classList.contains('hid');
export function openMaps() { renderMaps(); $('menu').classList.add('hid'); $('maps').classList.remove('hid'); $('mapsBack').focus(); }
export function closeMaps() { $('maps').classList.add('hid'); $('menu').classList.remove('hid'); $('mapsBtn').focus(); }

// Kartica po mapi: pregled poda, ime, opis i dugme (Kupi → Izaberi → Izabrana).
function renderMaps() {
  const sel = selectedMap().k;
  $('mapcards').innerHTML = MAPS.map(m => {
    const own = owns(m.k), on = m.k === sel;
    const btn = on ? '<button class="pick on" disabled>✓ Izabrana</button>'
      : own ? '<button class="pick alt" data-sel="' + m.k + '">Izaberi</button>'
      : '<button class="pick buy" data-buy="' + m.k + '">Kupi · ' + m.price + ' RSD</button>';
    return '<div class="mapcard' + (on ? ' on' : '') + '" style="--mc:' + m.border + '">'
      + '<canvas width="168" height="84" data-prev="' + m.k + '"></canvas>'
      + '<div class="mt"><span class="t">' + m.n + '</span>' + (own ? '' : '<span class="price">' + m.price + ' RSD</span>') + '</div>'
      + '<span class="d">' + m.d + '</span>' + btn + '</div>';
  }).join('');
  $('mapcards').querySelectorAll('canvas').forEach(c => mapPreview(MAPS.find(m => m.k === c.dataset.prev), c));
  $('mapsNote').textContent = shopProvider() === 'payten'
    ? 'Plaćanje karticom preko Payten-a. Posle plaćanja vraćaš se ovde.'
    : 'Demo: server nema Payten podatke (.env), pa je kupovina besplatna.';
}
const mapsMsg = (text, ok) => { const e = $('mapsMsg'); e.textContent = text || ''; e.className = 'small ' + (ok ? 'ok' : 'err'); };

// Ruka bira karticu (systems/handpick.js): i = kartica koja se puni, f = 0..1, info = šta kamera vidi.
export function setPickProgress(i, f, info) {
  $('pickHand').textContent = info ? info + (i !== null ? ' · drži još ' + (HAND.pickHold * (1 - f)).toFixed(1) + ' s' : '') : '';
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
  setTimeout(() => { if (app.mode === 'over') $('over').classList.remove('hid'); }, 700);
}

export function bindScreens({ onStart, onResume, onMenu }) {
  $('play').onclick = onStart;
  $('again').onclick = onStart;
  $('resume').onclick = onResume;
  $('toMenu').onclick = onMenu;
  $('overMenu').onclick = onMenu;
  $('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) choose(+b.dataset.i); });
  $('mapsBtn').onclick = openMaps;
  $('mapsBack').onclick = closeMaps;
  $('mapcards').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.buy) { // Payten: odlazak na stranicu za plaćanje; demo: odmah otključano
      b.disabled = true; b.textContent = 'Otvaram plaćanje...'; mapsMsg('');
      buyMap(b.dataset.buy).then(r => { if (r.redirect) return; if (r.error) mapsMsg(r.error); else SFX.up(); renderMaps(); });
      return;
    }
    if (b.dataset.sel) selectMap(b.dataset.sel);
    renderMaps();
  });
  // kupljene mape sa servera; posle povratka sa Paytena otvori prodavnicu i javi ishod
  syncMaps().then(handlePaymentReturn).then(r => { if (mapsOpen()) renderMaps(); if (r) { openMaps(); mapsMsg(r.text, r.ok); } });
  // početna strana: male šake u legendi i animacija kako se igra rukama
  const img = { palm: PALM('y').toDataURL(), fist: FIST('b').toDataURL() };
  document.querySelectorAll('.legend img, .pickhelp img').forEach(el => { const h = el.dataset.h; el.src = img[h] || handImage(+h); });
  startDemo($('demo'), document.querySelectorAll('.legend li'));
}
