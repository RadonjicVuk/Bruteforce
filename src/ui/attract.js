// Živa scena na početnoj strani (arkadni "attract" ekran): pravi sprajtovi igrača, droida i otpada.
// Petlja: hod i skupljanje otpada → ispaljivanje (droidi desno padaju) → supernova (punjenje, eksplozija, droidi odleću)
// → izbor nadogradnje. Kartica kontrole koja odgovara fazi svetli (li[data-phase] na početnoj strani).
import { app } from '../core/state.js';
import { PAL } from '../data/palette.js';
import { SPR } from '../gfx/sprites.js';
import { drawSheet, hasSheet } from '../gfx/sheets.js';
import { btext, textWidth as tw } from '../gfx/font.js';

const W = 320, H = 80; // bafer scene u pikselima igre, uvećava se CSS-om (pixelated)
const JUNKS = ['gear', 'cell', 'pipe', 'canister', 'spikeball', 'panel', 'barrel', 'engine'];
const R = (b, x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
let FLOOR = null; // pod hangara, učitava se u startAttract (ne pri uvozu, zbog headless testova)

function sheet(b, role, anim, t, x, y, k, flip, white) {
  if (!hasSheet(role)) return;
  const m = b.getTransform(); // drawSheet postavlja svoju transformaciju; zadrži pomeraj od drmanja
  drawSheet(b, role, anim, Math.max(0, t), x + m.e, y + m.f, k, flip, white ? 'white' : 'n');
  b.setTransform(m);
}
function junk(b, k, x, y, s, white) {
  const sp = SPR[k]; if (!sp) return; const im = white ? sp.w : sp.n, w = Math.round(im.width * s), h = Math.round(im.height * s);
  b.drawImage(im, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
}
// jedno slovo bitmap fontom (za SUPERNOVA! gde svako slovo skače posebno)
const glyph = (b, c, x, y, col, k) => btext(b, c, x, y, col, k);

// strip reč (POW!) kao u igri: žuta slova sa crnom senkom, iskoči pa nestane
function pow(b, word, x, y, age) { if (age < 0 || age > .45) return; const k = age < .06 ? 3 : 2;
  btext(b, word, x + 1, y + 1 - age * 12, PAL.k, k, 'center'); btext(b, word, x, y - age * 12, age < .06 ? PAL.w : PAL.y, k, 'center', PAL.R); }

// Faze (sekunde): hod 0–4.5, pucanj 4.5–6, supernova 6–8.6 (punjenje 6–6.9, eksplozija 6.9), izbor 8.6–10.6
const PH = [['move', 0, 4.5], ['fire', 4.5, 6], ['super', 6, 8.6], ['pick', 8.6, 10.6]], LOOP = 10.6, PICK0 = 8.6;
// pseudo-slučajno, isto u svakom frejmu (da se iskre ne tresu nasumično)
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function phaseAt(t) { const u = t % LOOP; return PH.find(p => u >= p[1] && u < p[2])[0]; }

function drawScene(b, W, H, t, floor) {
  const u = t % LOOP, ph = phaseAt(t);
  // pod hangara
  b.imageSmoothingEnabled = false;
  const bA = u - 6.9, amp = bA > 0 && bA < .6 ? Math.ceil(5 * (1 - bA / .6)) : 0;
  b.save(); if (amp) b.translate(Math.round((rnd(Math.floor(t * 60)) - .5) * 2 * amp), Math.round((rnd(Math.floor(t * 60) + 9) - .5) * 2 * amp));
  if (floor && floor.width) { const fw = floor.width / 4, fh = floor.height / 4; for (let y = 0; y < H; y += fh) for (let x = 0; x < W; x += fw) b.drawImage(floor, x, y, fw, fh); }
  else { b.fillStyle = '#121d29'; b.fillRect(0, 0, W, H); }
  b.fillStyle = 'rgba(0,0,0,.35)'; b.fillRect(0, 0, W, H);

  // igrač: šeta levo-desno dok skuplja, stane kad puca
  const walking = u < 4.5, wx = Math.sin(Math.min(u, 4.5) * .7) * W * .18;
  const px = W * .42 + wx, py = H * .58 + (walking ? Math.sin(u * 1.6) * 4 : 0);
  const dir = walking ? Math.cos(u * .7) : 1, flip = dir < 0 && ph === 'move';

  // droidi desno (padaju od otpada) i levo/gore (padaju od supernove)
  const fireAt = 4.6, ring0 = 6.9, boom = u - ring0;
  const right = [{ r: 'battle_droid', d: 44 }, { r: 'super_battle_droid', d: 74 }, { r: 'battle_droid', d: 100 }];
  const ringD = [{ r: 'super_battle_droid', ox: -78, oy: -8 }, { r: 'battle_droid', ox: -46, oy: 14 }, { r: 'battle_droid', ox: -110, oy: 12 }];
  const fpx = W * .42 + Math.sin(4.5 * .7) * W * .18, fpy = H * .58; // gde igrač stoji kad puca
  const deaths = [];
  right.forEach((d, i) => { const tx = fpx + d.d, x = u < fireAt ? tx + (fireAt - u) * 14 : tx, y = fpy + (i - 1) * 9;
    const hitT = fireAt + .12 + d.d / 220, since = u - hitT;
    if (u > PICK0) return;
    if (since < 0) sheet(b, d.r, 'walk', t + i * .3, x, y, .9, true); else { sheet(b, d.r, 'death', since, x, y, .9, true, since < .08); deaths.push([x, y - 22, since, ['POW!', 'BAM!', 'KRC!'][i]]); } });
  if (u > 4.8 && u < PICK0) ringD.forEach((d, i) => { const k = 1.3 - Math.max(0, Math.min(u, ring0) - 4.8) * .2, dist = Math.abs(d.ox * k);
    const hitT = ring0 + .1 + dist / 260, since = u - hitT;
    let x = fpx + d.ox * k, y = fpy + d.oy;
    if (since < 0) { sheet(b, d.r, 'walk', u < ring0 ? t + i * .2 : ring0 + i * .2, x, y, .9, x > fpx); return; } // stoje zamrznuti dok traje punjenje
    const fly = Math.min(since, .5); x += Math.sign(d.ox) * (fly * 160 - fly * fly * 120); y -= Math.max(0, 28 * fly - 70 * fly * fly) * 1.5; // odbačeni unazad u luku
    sheet(b, d.r, 'death', since, x, y, .9, x > fpx, since < .1 && Math.floor(since * 40) % 2 === 0);
    if (since < .35) for (let q = 0; q < 8; q++) { const a = rnd(i * 9 + q) * 6.283, r = since * (60 + rnd(q) * 60); R(b, x + Math.cos(a) * r, y - 10 + Math.sin(a) * r * .7, 2, 2, q % 3 ? PAL.y : PAL.w); }
  });
  // garež od supernove ostaje na podu
  if (boom > 0 && u < PICK0) { for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, r = 22 + rnd(i) * 14; R(b, fpx + Math.cos(a) * r, fpy + 2 + Math.sin(a) * r * .45, 3, 2, 'rgba(0,0,0,.5)'); } }
  // otpad: tokom hoda doleće jedan po jedan i vrti se; pri pucnju odleti desno
  const n = Math.min(JUNKS.length, 2 + Math.floor(u * 1.4));
  for (let i = 0; i < JUNKS.length; i++) {
    const a = i / JUNKS.length * Math.PI * 2 + t * 2.6, r = 18 + (i % 2) * 5;
    let x = px + Math.cos(a) * r, y = py - 4 + Math.sin(a) * r * .6;
    if (ph === 'move') { if (i >= n) { // leži na podu dok ne bude privučen
        const sx = (i * 73) % W, sy = H * .25 + (i * 37) % (H * .6); junk(b, JUNKS[i], sx, sy, .55); continue; }
      const age = u * 1.4 - (i - 2); if (age < 1 && i >= 2) { const sx = (i * 73) % W, sy = H * .25 + (i * 37) % (H * .6), f = Math.floor(age * 5) / 5; x = sx + (x - sx) * f; y = sy + (y - sy) * f; } }
    else if (ph === 'fire' || u >= 4.5) { const fl = Math.max(0, u - fireAt); x = fpx + Math.cos(a) * r + fl * 220 * (1 + i * .05); y = fpy - 4 + (i - 4) * 3; if (x > W + 20) continue; }
    junk(b, JUNKS[i], x, y, .55, ph === 'fire' && Math.floor(t * 12) % 2 === 0);
  }
  sheet(b, 'player', walking ? 'walk' : 'idle', t, ph === 'move' ? px : fpx, ph === 'move' ? py : fpy, 1, flip);

  // SUPERNOVA. Punjenje: ekran tamni, energija se sliva u igrača, on treperi belo. Pa eksplozija: beli ekran,
  // zraci svetla, tri debela talasa, drmanje, droidi odleću, velika slova SUPERNOVA! udare u ekran.
  const ch = u - 6;
  if (ch > 0 && ch < .9) { const f = ch / .9;
    b.fillStyle = 'rgba(0,0,20,' + (f * .55).toFixed(2) + ')'; b.fillRect(-10, -10, W + 20, H + 20);
    for (let i = 0; i < 36; i++) { const a = rnd(i) * 6.283 + i, ph0 = (f * 2 + rnd(i + 50)) % 1, r = (1 - ph0) * (70 + rnd(i + 7) * 40);
      const x = fpx + Math.cos(a) * r, y = fpy - 6 + Math.sin(a) * r * .6, c = i % 3 ? PAL.y : i % 2 ? PAL.w : PAL.o;
      R(b, x, y, 2, 2, c); R(b, x + (fpx - x) * .08, y + (fpy - 6 - y) * .08, 1, 1, c); } // trag ka centru
    const cr = Math.round((1 - f) * 40 / 3) * 3 + 6; // prsten se skuplja ka igraču
    for (let i = 0; i < 32; i++) { const a = i / 32 * 6.283 - t * 4; R(b, fpx + Math.cos(a) * cr, fpy - 6 + Math.sin(a) * cr * .6, 2, 1, PAL.y); }
    const g = 4 + f * 8; [[g + 3, PAL.o], [g + 1.5, PAL.y], [g * .6, PAL.w]].forEach(([r, c]) => { b.fillStyle = c; for (let yy = -r; yy <= r; yy++) { const hw = Math.round(Math.sqrt(r * r - yy * yy) * 1.3); b.fillRect(Math.round(fpx - hw), Math.round(fpy - 8 + yy * .8), hw * 2, 1); } }); // jezgro raste iza lika
    sheet(b, 'player', 'idle', t, fpx, fpy - (Math.floor(t * 20) % 2), 1, false, Math.floor(t * (8 + f * 20)) % 2 === 0); // lik iznad tame, treperi sve brže
  }
  if (boom > 0 && boom < 1.6) {
    // 1) beli blic pa crveni pa nestane
    if (boom < .06) { b.fillStyle = '#fff'; b.fillRect(-10, -10, W + 20, H + 20); }
    else if (boom < .12) { b.fillStyle = 'rgba(255,224,44,.6)'; b.fillRect(-10, -10, W + 20, H + 20); }
    // 2) zraci svetla iz centra, rotiraju se i blede
    if (boom < .9) { const n = 14, L = 40 + boom * 400, fade = boom < .5 ? 1 : 1 - (boom - .5) / .4;
      b.globalAlpha = Math.max(0, fade) * .8;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283 + boom * 1.2, w = .07; b.fillStyle = i % 2 ? PAL.y : PAL.w;
        b.beginPath(); b.moveTo(fpx, fpy - 6); b.lineTo(fpx + Math.cos(a - w) * L, fpy - 6 + Math.sin(a - w) * L * .6); b.lineTo(fpx + Math.cos(a + w) * L, fpy - 6 + Math.sin(a + w) * L * .6); b.fill(); }
      b.globalAlpha = 1; }
    // 3) tri debela talasa u koracima (beli, žuti, narandžasti), svaki malo kasni
    [[0, PAL.w, 5], [.08, PAL.y, 4], [.16, PAL.o, 3]].forEach(([d, c, th]) => { const a0 = boom - d; if (a0 < 0 || a0 > .8) return;
      const rr = Math.floor(a0 * 260 / 4) * 4, n = Math.max(24, rr | 0);
      for (let i = 0; i < n; i++) { const a = i / n * 6.283; R(b, fpx + Math.cos(a) * rr - th / 2, fpy - 6 + Math.sin(a) * rr * .6 - th / 2, th, th, c); } });
    // 4) jezgro: bela kugla koja se raspadne
    if (boom < .3) { const g = Math.round((.3 - boom) * 80); R(b, fpx - g / 2, fpy - 6 - g * .3, g, g * .6, PAL.w); }
    // 5) iskre lete na sve strane
    for (let i = 0; i < 40; i++) { const a = rnd(i + 200) * 6.283, sp = 80 + rnd(i + 300) * 160, r = sp * Math.min(boom, .7) - 40 * boom * boom;
      if (boom > .9) break; R(b, fpx + Math.cos(a) * r, fpy - 6 + Math.sin(a) * r * .6, 2, 2, i % 4 ? PAL.y : PAL.w); }
  }
  deaths.forEach(([x, y, s, w]) => pow(b, w, x, y, s));
  if (boom > .05 && boom < 1.5) { const word = 'SUPERNOVA!', k = boom < .12 ? 5 : 4, y0 = H * .16;
    [...word].forEach((c, i) => { const land = .05 + i * .03, a0 = boom - land; if (a0 < 0) return;
      const dy = a0 < .05 ? -12 : Math.floor(t * 10 - i) % 5 === 0 ? -2 : 0, x0 = W / 2 - tw(word, k) / 2 + i * 4 * k;
      glyph(b, c, x0 + k, y0 + dy + k, PAL.k, k); glyph(b, c, x0, y0 + dy, a0 < .05 ? PAL.w : boom > 1.2 && Math.floor(t * 12) % 2 ? PAL.o : PAL.y, k); }); }
  b.restore();

  // izbor nadogradnje: tri kartice, druga se puni (2 prsta)
  if (ph === 'pick') { const v = u - PICK0, f = Math.min(1, Math.max(0, (v - .3) / 1.2)), cols = [PAL.g, PAL.B, PAL.r];
    b.fillStyle = 'rgba(0,0,0,.6)'; b.fillRect(0, 0, W, H);
    for (let i = 0; i < 3; i++) { const w = 30, h = 40, x = W / 2 - 50 + i * 35, y = H / 2 - 20 + (v < .1 * (i + 1) ? 30 : 0) + (i === 1 && f > 0 ? -3 : 0);
      R(b, x - 1, y - 1, w + 2, h + 2, i === 1 && f >= 1 && Math.floor(t * 10) % 2 ? PAL.y : PAL.d); R(b, x, y, w, h, '#0a0b16');
      if (i === 1) R(b, x, y + h - h * f, w, h * f, '#3a3410'); R(b, x, y, w, 3, cols[i]);
      btext(b, String(i + 1), x + w / 2, y + 12, i === 1 ? PAL.y : PAL.S, 2, 'center'); }
    if (f >= 1) btext(b, 'IZABRANO!', W / 2, H / 2 + 26, PAL.y, 1, 'center'); }
  return ph;
}

let cv, g, legend = [], last = '';
export function startAttract(canvasEl, legendEls) {
  FLOOR = new Image(); FLOOR.src = 'assets/backgrounds/hangar_floor.png';
  cv = canvasEl; cv.width = W; cv.height = H;
  g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  legend = [...legendEls];
  requestAnimationFrame(frame);
}
function frame(now) {
  requestAnimationFrame(frame);
  if (app.mode !== 'menu' || !cv.offsetParent) return; // crta samo dok je meni na ekranu
  const ph = drawScene(g, W, H, now / 1000, FLOOR);
  if (ph !== last) { last = ph; for (const el of legend) el.classList.toggle('on', el.dataset.phase === ph); }
}
