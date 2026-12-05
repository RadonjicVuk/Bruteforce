// Animacija na početnoj strani: kako se igra rukama.
// Levo "kamera": pesnica kruži oko otvorenog dlana, a strelica od dlana ka pesnici je pravac kretanja.
// Desno "igra": lik hoda baš u tom pravcu, a oko njega se vrti otpad. Posle kruga pesnica se otvori
// (otpad odleti), pa dve pesnice (supernova). Red u legendi koji odgovara fazi svetli (data-phase).
import { app } from '../core/state.js';
import { PAL } from '../data/palette.js';
import { JUNK_TYPES } from '../data/junk.js';
import { SPR } from '../gfx/sprites.js';
import { drawSheet, hasSheet } from '../gfx/sheets.js';
import { FIST, PALM } from '../gfx/hands.js';
import { prect, pline, pring } from '../gfx/pixel.js';
import { btext } from '../gfx/font.js';

const W = 200, H = 100;             // bafer u pikselima igre, uvećava se CSS-om (pixelated)
const T_MOVE = 5, T_FIRE = 1.6, T_SUPER = 1.8, LOOP = T_MOVE + T_FIRE + T_SUPER;
const CAM = { x: 4, y: 12, w: 88, h: 84 }, ARENA = { x: 100, y: 12, w: 96, h: 84 };
const HC = { x: CAM.x + CAM.w / 2, y: CAM.y + CAM.h / 2 + 2 }, ORBIT = 31; // dlan u sredini kadra, pesnica na krugu
const PC = { x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2 + 8 }, PR = 22; // lik hoda po krugu poluprečnika PR
const JUNK = ['gear', 'cell', 'pipe', 'canister', 'spikeball'];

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
  const phase = t < T_MOVE ? 'move' : t < T_MOVE + T_FIRE ? 'fire' : 'super';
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
  if (phase === 'super') { // supernova: prstenovi iz lika
    const u = t - T_MOVE - T_FIRE;
    for (let k = 0; k < 3; k++) { const r = (u * 70 - k * 12); if (r > 2) pring(b, px, py, r, k ? PAL.b : PAL.w, 2); }
  }
  // lik: hoda dok se kreće, inače stoji; okrenut levo ili desno prema pravcu
  if (hasSheet('player')) drawSheet(b, 'player', phase === 'move' ? 'walk' : phase === 'fire' && t - T_MOVE < .45 ? 'attack' : 'idle', phase === 'fire' ? t - T_MOVE : t, px, py, .8, flip);
  b.restore();
}
