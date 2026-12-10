// HTML ekrani: meni, izbor nadogradnje, pauza, kraj igre.
import { app, G } from '../core/state.js';
import { HAND } from '../config.js';
import { SFX } from '../data/sounds.js';
import { rollChoices, applyUpgrade, level } from '../systems/upgrades.js';
import { startWave } from '../systems/waves.js';
import { TAGS } from '../data/upgrades.js';
import { PAL } from '../data/palette.js';
import { handImage, gloveImage, FIST, PALM } from '../gfx/hands.js';
import { startCardScenes, SCENE_W, SCENE_H } from '../gfx/cardscenes.js';
import { startAttract } from './attract.js';
import { splitLetters, countUp, addShine } from './juice-ui.js';
import { MAPS } from '../data/maps.js';
import { SKINS } from '../data/skins.js';
import { owns, selectedMap, buyMap, selectMap } from '../systems/maps.js';
import { ownsSkin, selectedSkin, buySkin, selectSkin } from '../systems/skins.js';
import { syncShop, shopProvider, handlePaymentReturn } from '../systems/shop.js';
import { mapPreview } from '../gfx/ground.js';
import { drawSheet, hasSheet } from '../gfx/sheets.js';
import { stopBootWorker } from './loader.js';
import { openTip, closeTip, tipAfterWave } from './tip.js';

const $ = id => document.getElementById(id);
const SCREENS = ['menu', 'over', 'pick', 'pause', 'maps', 'tip'];
let choices = [];

export function hideAll() { for (const s of SCREENS) $(s).classList.add('hid'); }
export function showPause(on) { $('pause').classList.toggle('hid', !on); if (on) replay($('pause')); }
export function showMenu() { $('menu').classList.remove('hid'); replay($('menu')); $('play').focus(); }
// Kraj uvodne strip table (gfx/juice.js → drawBoot): istekla je ili je igrač pritisnuo taster / kliknuo.
export function endBoot() { if (app.mode !== 'boot') return; stopBootWorker(); app.mode = 'menu'; if (!mapsOpen()) showMenu(); }

export function openPick() {
  G.wState = 'pick';
  choices = rollChoices(3);
  $('pickT').dataset.t = 'TALAS ' + G.wave + ' OČIŠĆEN'; splitLetters($('pickT'));
  $('cards').innerHTML = choices.map(card).join('');
  app.mode = 'pick';
  setPickProgress(null, 0, '');
  $('pick').classList.remove('hid');
  replay($('pick'));
  startCardScenes($('cards'));
}

// Ponovo pusti ulazne animacije table (tabla se pali, slova padaju, kartice se dele, drmanje).
function replay(el) {
  el.querySelectorAll('.tv-on, .drop .ch, .shake, .stats.pop div, #cards .card').forEach(n => { n.style.animation = 'none'; void n.offsetWidth; n.style.animation = ''; });
}

// Kartica nadogradnje se čita odozgo za manje od sekunde: rukavica (koju pozu jača) i ime (šta radi),
// mini animacija sa sprajtovima iz igre (gfx/cardscenes.js), lampice nivoa i jedan red: šta dobijaš na sledećem nivou.
// Nivo 3 je EVOLUCIJA: zlatna kartica sa pokretnim okvirom, jer donosi novo ponašanje. Boja = kategorija (TAGS).
function card(u, i) {
  const l = u.once ? 0 : level(u.k), nl = l + 1, ch = TAGS[u.tag] || 'y', col = PAL[ch] || PAL.y;
  const evo = !u.once && nl >= 3 && u.max === 3;
  const pips = u.max < 20 ? '<div class="pips">' + Array.from({ length: u.max }, (_, j) => '<i class="' + (j < l ? 'on' : j === l ? 'nx' : '') + '"></i>').join('') + '</div>' : '';
  const g = gloveImage(u.glove || 'fist', ch), k = u.glove === 'heart' ? 5 : u.glove === 'two' ? 2 : 3;
  const line = (u.lines && (u.lines[Math.min(nl, u.lines.length) - 1])) || u.d;
  return '<button class="card' + (evo ? ' evo' : '') + '" data-i="' + i + '" style="--tag:' + col + '" aria-label="' + u.n + ': ' + line + '. ' + u.d + '">'
    + (evo ? '<span class="ribbon">★ EVOLUCIJA ★</span><span class="evo-frame march fast"></span>' : '')
    + '<div class="head"><img class="ico" alt="" src="' + g.src + '" style="width:' + g.w * k + 'px;height:' + g.h * k + 'px">'
    + '<div><span class="tag">' + (u.tag || '') + '</span><span class="t">' + u.n + '</span></div></div>'
    + (u.scene ? '<div class="scrn"><canvas width="' + SCENE_W + '" height="' + SCENE_H + '" data-scene="' + u.scene + '" data-lv="' + Math.min(nl, 3) + '"></canvas></div>' : '')
    + '<div class="lvl">' + pips + '<span class="n">' + (u.once ? 'ODMAH' : l ? 'NIVO ' + l + ' > ' + nl : 'NOVO') + '</span></div>'
    + '<span class="fx"><b>' + line + '</b></span></button>';
}

// --- prodavnica (dugme "Prodavnica" na početnoj strani): mape i skinovi, plaćanje preko Payten-a (systems/shop.js) ---

// Odeljak prodavnice po vrsti artikla: gde se crta, spisak i šta se sa njim radi.
const SHOP = {
  map: { el: 'mapcards', list: MAPS, owns, sel: () => selectedMap().k, select: selectMap, buy: buyMap, col: m => m.border, w: 168, h: 84 },
  skin: { el: 'skincards', list: SKINS, owns: ownsSkin, sel: () => selectedSkin().k, select: selectSkin, buy: buySkin, col: s => s.col, w: 96, h: 72 },
};

export const mapsOpen = () => !$('maps').classList.contains('hid');
export function openMaps() { renderMaps(); $('menu').classList.add('hid'); $('maps').classList.remove('hid'); $('mapsBack').focus(); animSkins(); }
export function closeMaps() { $('maps').classList.add('hid'); $('menu').classList.remove('hid'); $('mapsBtn').focus(); }

// Kartica po artiklu: pregled, ime, opis i dugme (Kupi → Izaberi → Izabrano).
function renderMaps() {
  for (const [kind, S] of Object.entries(SHOP)) {
    const sel = S.sel();
    $(S.el).innerHTML = S.list.map((m, i) => {
      const own = S.owns(m.k), on = m.k === sel, a = ' data-kind="' + kind + '" data-k="' + m.k + '"';
      const btn = on ? '<button class="pick on" disabled>✓ Izabrano</button>'
        : own ? '<button class="pick alt" data-act="sel"' + a + '>Izaberi</button>'
        : '<button class="pick buy juicy" data-act="buy"' + a + '>Kupi · ' + m.price + ' RSD</button>';
      return '<div class="mapcard deal' + (on ? ' on march' : '') + '" style="--i:' + i + ';--mc:' + S.col(m) + ';--mw:4px;--ml:8px">'
        + '<canvas width="' + S.w + '" height="' + S.h + '" data-prev="' + m.k + '"></canvas>'
        + '<div class="mt"><span class="t">' + m.n + '</span>' + (own ? '' : '<span class="price swing">' + m.price + ' RSD</span>') + '</div>'
        + '<span class="d">' + m.d + '</span>' + btn + '</div>';
    }).join('');
  }
  $('mapcards').querySelectorAll('canvas').forEach(c => mapPreview(MAPS.find(m => m.k === c.dataset.prev), c));
  drawSkins(performance.now() / 1000);
  $('mapsNote').textContent = shopProvider() === 'payten'
    ? 'Plaćanje karticom preko Payten-a. Posle plaćanja vraćaš se ovde.'
    : 'Demo: server nema Payten podatke (.env), pa je kupovina besplatna.';
}

// Pregled skina: junak u tom skinu na podu izabrane mape, smenjuje mirovanje, hod i napad.
const SKIN_ANIMS = ['idle', 'walk', 'attack'];
function drawSkins(t) {
  if (!hasSheet('player')) return;
  const anim = SKIN_ANIMS[Math.floor(t / 2.4) % SKIN_ANIMS.length], m = selectedMap();
  $('skincards').querySelectorAll('canvas').forEach(c => {
    const sk = SKINS.find(s => s.k === c.dataset.prev), g = c.getContext('2d');
    mapPreview(m, c);
    drawSheet(g, sk.role, anim, anim === 'attack' ? t % .5 : t, c.width / 2, c.height * .56, 1.6, false, 'skin:' + sk.k);
  });
}
function animSkins() {
  if (!mapsOpen()) return;
  drawSkins(performance.now() / 1000);
  requestAnimationFrame(animSkins);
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
  if (tipAfterWave(G.wave)) openTip(); // posle 1. talasa: uputstvo za blaster, pa tek onda sledeći talas
  else startWave();
}

// Kraj igre: statistika iskače jedna po jedna, a brojke se odbrojavaju od nule (ui/juice-ui.js).
const clock = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
export function showOver() {
  const t = Math.floor(G.t);
  const rows = [['Talas', G.wave, String], ['Ubistava', G.kills, String], ['Najveća gomila', G.best, n => n + ' kom'], ['Vreme', t, clock]];
  $('ostats').innerHTML = rows.map(([a], i) => '<div style="--i:' + i + '">' + a + '<b class="count">0</b></div>').join('');
  setTimeout(() => {
    if (app.mode !== 'over') return;
    $('over').classList.remove('hid'); replay($('over'));
    $('ostats').querySelectorAll('b').forEach((el, i) => { const [, v, f] = rows[i]; el.textContent = f(0); setTimeout(() => countUp(el, v, 700, f), 600 + i * 150); });
  }, 700);
}

export function bindScreens({ onStart, onResume, onMenu }) {
  $('play').onclick = onStart;
  $('again').onclick = onStart;
  $('resume').onclick = onResume;
  $('toMenu').onclick = onMenu;
  $('overMenu').onclick = onMenu;
  $('tip').addEventListener('click', closeTip);
  $('cards').addEventListener('click', e => { const b = e.target.closest('.card'); if (b) choose(+b.dataset.i); });
  $('mapsBtn').onclick = openMaps;
  $('mapsBack').onclick = closeMaps;
  $('maps').addEventListener('click', e => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const S = SHOP[b.dataset.kind], k = b.dataset.k;
    if (b.dataset.act === 'buy') { // Payten: odlazak na stranicu za plaćanje; demo: odmah otključano
      b.disabled = true; b.textContent = 'Otvaram plaćanje...'; mapsMsg('');
      S.buy(k).then(r => { if (r.redirect) return; if (r.error) mapsMsg(r.error); else SFX.up(); renderMaps(); });
      return;
    }
    S.select(k);
    renderMaps();
  });
  // kupljeno sa servera (mape i skinovi); posle povratka sa Paytena otvori prodavnicu i javi ishod
  syncShop().then(handlePaymentReturn).then(r => { if (mapsOpen()) renderMaps(); if (r) { openMaps(); mapsMsg(r.text, r.ok); } });
  // početna strana: male šake u legendi i animacija kako se igra rukama
  const img = { palm: PALM('y').toDataURL(), fist: FIST('b').toDataURL() };
  document.querySelectorAll('.legend img').forEach(el => { const h = el.dataset.h; el.src = img[h] || handImage(+h); });
  startAttract($('demo'), document.querySelectorAll('.legend li'));
  // juice: naslovi razbijeni na slova (skakuću u css/juice-ui.css), odsjaj preko glavnih dugmadi
  document.querySelectorAll('.split').forEach(splitLetters);
  document.querySelectorAll('button.juicy').forEach((el, i) => addShine(el, i * .5));
}
