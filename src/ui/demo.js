// Animacija na početnoj strani: kako se igra rukama.
// Levo "kamera": pesnica kruži oko otvorenog dlana, a strelica od dlana ka pesnici je pravac kretanja.
// Desno "igra": lik hoda baš u tom pravcu, a oko njega se vrti otpad. Posle kruga pesnica se otvori
// (otpad odleti i obori droide ispred lika), pa dve pesnice (supernova obori droide okolo), pa 2 prsta (izbor nadogradnje). Red u legendi koji odgovara fazi svetli (data-phase).
import { app } from '../core/state.js';
import { PAL } from '../data/palette.js';
import { JUNK_TYPES } from '../data/junk.js';
import { SPR } from '../gfx/sprites.js';
import { drawSheet, hasSheet } from '../gfx/sheets.js';
import { FIST, PALM, handCanvas } from '../gfx/hands.js';
import { prect, pline, pring } from '../gfx/pixel.js';
import { btext } from '../gfx/font.js';
import { wordImage } from '../gfx/juice.js';

const W = 200, H = 100;             // bafer u pikselima igre, uvećava se CSS-om (pixelated)
const T_MOVE = 5, T_FIRE = 1.6, T_SUPER = 1.8, T_PICK = 3, LOOP = T_MOVE + T_FIRE + T_SUPER + T_PICK;
const CAM = { x: 4, y: 12, w: 88, h: 84 }, ARENA = { x: 100, y: 12, w: 96, h: 84 };
const HC = { x: CAM.x + CAM.w / 2, y: CAM.y + CAM.h / 2 + 2 }, ORBIT = 31; // dlan u sredini kadra, pesnica na krugu
const PC = { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2 + 8 }, PR = 22; // lik hoda po krugu poluprečnika PR
const JUNK = ['gear', 'cell', 'pipe', 'canister', 'spikeball'];
// Droidi u demu: kod ispaljivanja stoje u pravcu nišana (d = udaljenost od lika), kod supernove okružuju lika (a = ugao).
// Otpad (130 px/s) ili talas supernove (70 px/s) ih pogodi, pa bljesnu, iskoči POW i odigra se animacija smrti.
const DK = .42; // veličina droida u demu
const FIRE_DROIDS = [{ role: 'battle_droid', d: 30 }, { role: 'super_battle_droid', d: 46 }];
const SUPER_DROIDS = [0, 1, 2, 3].map(i => ({ role: i % 2 ? 'super_battle_droid' : 'battle_droid', a: i * Math.PI / 2 + Math.PI / 4, d: 25 }));
const POPS = ['POW!', 'POP!', 'BAM!', 'BOOM!'].map((txt, i) => ({ txt, tier: i % 2 ? 'hit' : 'kill', seed: i * .27 }));

// Izbor nadogradnje: tri male kartice; dok držiš 2 prsta, druga se puni odozdo, pa je izabrana.
const CARD_COL = [PAL.o, PAL.y, PAL.b];
function drawPick(u) {
  const f = Math.min(1, Math.max(0, (u - .4) / 1.4)), done = f >= 1;
  for (let i = 0; i < 3; i++) {
    const w = 26, h = 44, x = ARENA.x + 6 + i * 30, y = ARENA.y + 18, on = i === 1;
    prect(b, x, y, w, h, '#0a0b16');
    if (on && f > 0) prect(b, x, y + h - h * f, w, h * f, done && Math.floor(u * 8) % 2 ? PAL.w : '#3a3410');
    const edge = on && done ? PAL.y : on ? PAL.S : PAL.d;
    prect(b, x - 1, y - 1, w + 2, 1, edge); prect(b, x - 1, y + h, w + 2, 1, edge); prect(b, x - 1, y, 1, h, edge); prect(b, x + w, y, 1, h, edge);
    prect(b, x, y, w, 2, CARD_COL[i]);
    btext(b, String(i + 1), x + w / 2, y + 8, on ? PAL.y : PAL.S, 2, 'center');
    for (let k = 0; k < 3; k++) prect(b, x + 5, y + 24 + k * 5, w - 10 - (k === 2 ? 6 : 0), 2, PAL.d); // "tekst" kartice
  }
  if (done) btext(b, 'IZABRANO!', ARENA.x + ARENA.w / 2, ARENA.y + 72, PAL.y, 1, 'center');
}

// Jedan droid: hoda ka liku dok ga ne pogodi (hitAt = vreme pogotka u fazi), pa beli blic, POW i smrt.
function droid(role, x, y, px, u, hitAt, i) {
  if (!hasSheet(role)) return;
  const flip = x > px, since = u - hitAt;
  if (since < 0) { drawSheet(b, role, 'walk', performance.now() / 1000 + i * .3, x, y, DK, flip); return; }
  drawSheet(b, role, 'death', since, x, y, DK, flip, since < .08 ? 'white' : 'n');
  if (since < .35) { // iskra i pop reč iznad droida
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + i, r = 3 + since * 40; prect(b, x + Math.cos(a) * r, y - 6 + Math.sin(a) * r, 1, 1, k % 2 ? PAL.y : PAL.w); }
    const img = wordImage(POPS[i % POPS.length]), s = since < .04 ? 1.25 : 1;
    b.drawImage(img, Math.round(x - img.width * s / 2), Math.round(y - 20 - img.height * s / 2), Math.round(img.width * s), Math.round(img.height * s));
  }
}

let cv, b, legend = [], t0 = performance.now();

export function startDemo(canvasEl, legendEls) {
  cv = canvasEl; cv.width = W; cv.height = H;
  b = cv.getContext('2d'); b.imageSmoothingEnabled = false;
  legend = [...legendEls];
  requestAnimationFrame(frame);
}

// debela pixel strelica od a ka b, sa vrhom (crta se preko šaka, pa se vidi cela dužina)
function arrow(ax, ay, bx, by, c) {
  const a = Math.atan2(by - ay, bx - ax);
  for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    pline(b, ax + ox, ay + oy, bx + ox, by + oy, c);
    for (const s of [-1, 1]) { const q = a + Math.PI + s * .6; pline(b, bx + ox, by + oy, bx + ox + Math.cos(q) * 7, by + oy + Math.sin(q) * 7, c); }
  }
}

// šaka centrirana na dlan (slika je 16x19, dlan je oko (8, 12))
const hand = (img, x, y) => b.drawImage(img, Math.round(x - 8), Math.round(y - 12));

function frame(now) {
  requestAnimationFrame(frame);
  if (app.mode !== 'menu' || !cv.offsetParent) return; // crta samo dok je meni na ekranu
  const t = ((now - t0) / 1000) % LOOP;
  const phase = t < T_MOVE ? 'move' : t < T_MOVE + T_FIRE ? 'fire' : t < T_MOVE + T_FIRE + T_SUPER ? 'super' : 'pick';
  for (const el of legend) el.classList.toggle('on', el.dataset.phase === phase);

  b.setTransform(1, 0, 0, 1, 0, 0);
  b.fillStyle = PAL.k; b.fillRect(0, 0, W, H);
  // okviri: kamera levo, igra desno
  for (const [r, label] of [[CAM, 'TVOJE RUKE'], [ARENA, 'TVOJ LIK']]) {
    b.fillStyle = '#05060d'; b.fillRect(r.x, r.y, r.w, r.h);
    for (let x = r.x + 4; x < r.x + r.w; x += 8) for (let y = r.y + 4; y < r.y + r.h; y += 8) prect(b, x, y, 1, 1, '#1c1e30');
    prect(b, r.x, r.y - 1, r.w, 1, PAL.d); prect(b, r.x, r.y + r.h, r.w, 1, PAL.d);
    prect(b, r.x - 1, r.y, 1, r.h, PAL.d); prect(b, r.x + r.w, r.y, 1, r.h, PAL.d);
    btext(b, label, r.x + r.w / 2, 4, PAL.S, 1, 'center');
  }
  btext(b, '>', 96, 52, PAL.S, 1, 'center');

  // pravac: pesnica obiđe krug za T_MOVE sekundi; posle ostaje gde je stala (pravac ispaljivanja)
  const th = (Math.min(t, T_MOVE) / T_MOVE) * Math.PI * 2 - Math.PI / 2;
  const fx = HC.x + Math.cos(th) * ORBIT, fy = HC.y + Math.sin(th) * ORBIT;
  // lik: brzina u pravcu th, pa po krugu (integral pravca), kreće i završava na istom mestu
  const px = PC.x + PR * Math.sin(th), py = PC.y - PR * Math.cos(th);
  const face = th, flip = Math.cos(face) < 0;

  if (phase === 'move') {
    hand(PALM('y'), HC.x, HC.y);
    hand(FIST('b'), fx, fy);
    arrow(HC.x, HC.y, fx - Math.cos(th) * 4, fy - Math.sin(th) * 4, PAL.r);
  } else if (phase === 'fire') {
    hand(PALM('y'), HC.x, HC.y);
    hand(PALM('y'), fx, fy);
    if (Math.floor(t * 6) % 2) btext(b, 'OTVORI!', HC.x, CAM.y + CAM.h - 8, PAL.y, 1, 'center');
  } else if (phase === 'pick') {
    hand(handCanvas(2, 'b'), HC.x, HC.y);
    if (Math.floor(t * 6) % 2) btext(b, 'DRŽI 2 PRSTA!', HC.x, CAM.y + CAM.h - 8, PAL.y, 1, 'center');
  } else {
    hand(FIST('b'), HC.x - 14, HC.y);
    hand(FIST('b'), HC.x + 14, HC.y);
    if (Math.floor(t * 6) % 2) btext(b, 'STISNI OBE!', HC.x, CAM.y + CAM.h - 8, PAL.b, 1, 'center');
  }

  // otpad: tokom kretanja se vrti oko lika (na početku doleće sa strane), kod ispaljivanja odleti u pravcu nišana
  b.save(); b.beginPath(); b.rect(ARENA.x, ARENA.y, ARENA.w, ARENA.h); b.clip();
  JUNK.forEach((k, i) => {
    const t1 = JUNK_TYPES.find(q => q.k === k), img = SPR[k] && SPR[k].n;
    if (!img || !t1) return;
    const a0 = i / JUNK.length * Math.PI * 2, s = 11 / Math.max(img.width, img.height);
    let x, y;
    if (phase === 'move') {
      const a = a0 + t * 2.4, r = 18, pull = Math.min(1, t / .9);       // privlačenje na početku kruga
      const sx = PC.x + Math.cos(a0) * 70, sy = PC.y + Math.sin(a0) * 60;
      x = sx + (px + Math.cos(a) * r - sx) * pull; y = sy + (py + Math.sin(a) * r - sy) * pull;
    } else if (phase === 'fire') {
      const u = t - T_MOVE, a = a0 + T_MOVE * 2.4, spread = (i - 2) * .12;
      x = px + Math.cos(a) * 18 * Math.max(0, 1 - u * 4) + Math.cos(face + spread) * u * 130;
      y = py + Math.sin(a) * 18 * Math.max(0, 1 - u * 4) + Math.sin(face + spread) * u * 130;
    } else return;
    b.drawImage(img, Math.round(x - img.width * s / 2), Math.round(y - img.height * s / 2), Math.round(img.width * s), Math.round(img.height * s));
  });
  // droidi u pravcu nišana: prilaze dok se lik vraća na početak, pa padaju kad ih ispaljen otpad stigne
  const ex = PC.x - PR, ey = PC.y; // lik završava krug ovde i nišani nagore
  if (phase === 'move' && t > T_MOVE - 2.2) FIRE_DROIDS.forEach((q, i) => { const w = (T_MOVE - t) * 12; droid(q.role, ex, ey - q.d - w, ex, -1, 0, i); });
  if (phase === 'fire') { const u = t - T_MOVE; FIRE_DROIDS.forEach((q, i) => droid(q.role, ex, ey - q.d, ex, u, q.d / 130 + .02, i)); }
  if (phase === 'super') { // supernova: prstenovi iz lika obaraju sve droide okolo
    const u = t - T_MOVE - T_FIRE;
    SUPER_DROIDS.forEach((q, i) => { const d = q.d + Math.max(0, .3 - u) * 20; droid(q.role, px + Math.cos(q.a) * d, py + Math.sin(q.a) * d * .8, px, u, d / 70, i + 1); });
    for (let k = 0; k < 3; k++) { const r = (u * 70 - k * 12); if (r > 2) pring(b, px, py, r, k ? PAL.b : PAL.w, 2); }
  }
  // lik: hoda dok se kreće, inače stoji; okrenut levo ili desno prema pravcu
  if (phase === 'pick') drawPick(t - T_MOVE - T_FIRE - T_SUPER);
  else if (hasSheet('player')) drawSheet(b, 'player', phase === 'move' ? 'walk' : phase === 'fire' && t - T_MOVE < .45 ? 'attack' : 'idle', phase === 'fire' ? t - T_MOVE : t, px, py, .8, flip);
  b.restore();
}
