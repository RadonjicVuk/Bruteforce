// Crta svet u mali bafer (~320x180 piksela igre), pa ga uvećava CELIM brojem, bez zamućenja i polu-piksela.
// Slojevi: tlo → polje magneta → otpad → neprijatelji → gomila i igrač → efekti → HUD → CRT.
import { app, view, cam, G, P, S, junk, pile, enemies, bullets, shots, parts, texts, bolts, corpses } from '../core/state.js';
import { RETRO, JUNK, JUICE } from '../config.js';
import { PAL } from '../data/palette.js';
import { rnd } from '../util/math.js';
import { canvas, prect, pring, pline } from './pixel.js';
import { btext } from './font.js';
import { drawGround } from './ground.js';
import { drawItem, drawEnemy, drawPlayer, drawCorpse } from './entities.js';
import { drawHud, drawStats, drawLvlMarks, drawHandPreview, drawHandGloves } from './hud.js';
import { drawCrt } from './crt.js';
import { drawWords, drawDecals, drawFlash, drawSplash, drawBoot, drawNovaUnder, drawNovaOver, drawReadyAura } from './juice.js';
import { superReady } from '../systems/super.js';
import { LOAD, bootInWorker } from '../ui/loader.js';
import { drawRivalWorld, drawRivalPile, foeTrail } from './rival.js';

const buf = canvas(1, 1), b = buf.getContext('2d');
const sbuf = canvas(200, 34), sb = sbuf.getContext('2d'), lbuf = canvas(1, 1), lb = lbuf.getContext('2d'); // lbuf: LVL UP oznake preko statistika // statistike levo gore, uvećavaju se posebno (RETRO.statScale)
const hbuf = canvas(1, 1), hb = hbuf.getContext('2d'); // HUD u manjem baferu, pa uvećan (RETRO.hudScale)
const V = { Z: 1, ox: 0, oy: 0, bw: 1, bh: 1, ss: 1, PX: 1 };
const toB = (x, y) => [Math.round(x * V.Z + V.ox), Math.round(y * V.Z + V.oy)];

// Veličina bafera i uvećanje: kraća strana ekrana ima ~RETRO.rows piksela igre.
function layout() {
  const { cv, DPR } = view, PX = Math.max(1, Math.floor(Math.min(cv.width, cv.height) / RETRO.rows));
  const bw = Math.ceil(cv.width / PX), bh = Math.ceil(cv.height / PX);
  if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
  const Z = cam.z / RETRO.unitsPerPx;
  Object.assign(V, { PX, bw, bh, Z, ss: cam.z >= RETRO.halfBelow ? 1 : .5 });
  // kamera zna koliko CSS piksela je jedna svetska jedinica (za miš) i koliko sveta se vidi
  cam.ppu = Z * PX / DPR; cam.sx = (bw >> 1) * PX / DPR; cam.sy = (bh >> 1) * PX / DPR;
  cam.viewW = bw / Z; cam.viewH = bh / Z;
}

// Uvodna strip tabla (i traka učitavanja na njoj). Ne treba joj ništa od sprajtova, pa se crta i pre nego što stignu.
export function renderBoot() {
  const { ctx, cv } = view;
  layout();
  const { bw, bh } = V;
  if (bootInWorker()) return drawCrt(ctx, V.PX); // tablu crta njen Worker na svom platnu (ui/boot-worker.js)
  b.setTransform(1, 0, 0, 1, 0, 0); b.imageSmoothingEnabled = false;
  drawBoot(b, bw, bh, app.bootT, LOAD);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, bw * V.PX, bh * V.PX); // bafer pokriva ceo ekran, crna podloga ispod nije potrebna
  drawCrt(ctx, V.PX);
}

export function render() {
  const { ctx, cv } = view;
  layout();
  const { bw, bh, Z } = V;
  V.ox = (bw >> 1) - Math.round(cam.x * Z);
  V.oy = (bh >> 1) - Math.round(cam.y * Z);
  // tresenje ekrana: ceo svet se pomeri za ceo broj piksela (trauma² * shakeMax)
  if ((app.mode === 'play' || app.mode === 'over') && G.shake > 0) {
    const a = JUICE.shakeMax * G.shake * G.shake;
    V.ox += Math.round(rnd(-a, a)); V.oy += Math.round(rnd(-a, a));
  }
  const vis = (x, y, r) => { const sx = x * Z + V.ox, sy = y * Z + V.oy, m = r * Z + 8; return sx > -m && sx < bw + m && sy > -m && sy < bh + m; };
  const playing = app.mode !== 'menu' && app.mode !== 'boot';
  if (app.mode === 'boot') return renderBoot(); // uvodna strip tabla, svet se još ne crta

  b.setTransform(1, 0, 0, 1, 0, 0);
  b.imageSmoothingEnabled = false;
  drawGround(b, V, vis);
  drawDecals(b, V, toB);
  if (playing) drawField();
  drawLooseJunk(vis);
  b.setTransform(1, 0, 0, 1, 0, 0);
  drawBullets();
  drawShots();
  for (const c of corpses) drawCorpse(b, c, V);
  if (playing) drawRivalWorld(b, toB, Z); // rivalski magnet: polje, vuča, konopci
  for (const e of enemies) if (vis(e.x, e.y, e.r * 2.5)) drawEnemy(b, e, V);
  drawRivalPile(b, V, vis);
  if (playing) { b.setTransform(1, 0, 0, 1, 0, 0); drawNovaUnder(b, bw, bh, toB); } // supernova: tama i punjenje ispod igrača
  if (playing || pile.length) drawPileAndPlayer();
  b.setTransform(1, 0, 0, 1, 0, 0);
  drawEffects();
  if (playing) drawNovaOver(b, bw, bh, toB); // zraci, talasi, natpis
  if (app.hitboxes) drawHitboxes();
  drawFlash(b, bw, bh);
  if (playing) drawSplash(b, bw, bh);
  if (G.hurtF > 0) { const t = Math.ceil(G.hurtF * 6); prect(b, 0, 0, bw, t, PAL.r); prect(b, 0, bh - t, bw, t, PAL.r); prect(b, 0, 0, t, bh, PAL.r); prect(b, bw - t, 0, t, bh, PAL.r); }
  const hs = RETRO.hudScale, hw = Math.ceil(bw / hs), hh = Math.ceil(bh / hs);
  if (hbuf.width !== hw || hbuf.height !== hh) { hbuf.width = hw; hbuf.height = hh; } else { hb.setTransform(1, 0, 0, 1, 0, 0); hb.clearRect(0, 0, hw, hh); }
  hb.imageSmoothingEnabled = false;
  const S = Math.max(1, Math.round(hs * V.PX * RETRO.statScale)); // statistike: celobrojno uvećanje da pikseli ostanu oštri
  if (playing) { sb.setTransform(1, 0, 0, 1, 0, 0); sb.clearRect(0, 0, sbuf.width, sbuf.height); sb.imageSmoothingEnabled = false; drawStats(sb); }
  if (playing) drawHud(hb, hw, hh);
  if (lbuf.width !== hw || lbuf.height !== hh) { lbuf.width = hw; lbuf.height = hh; } else lb.clearRect(0, 0, hw, hh);
  let lvlN = 0; // LVL UP oznake: sloj se prenosi na ekran samo dok ih ima (inače je prazan prelaz preko celog ekrana)
  if (playing) { lb.setTransform(1, 0, 0, 1, 0, 0); lb.imageSmoothingEnabled = false; lvlN = drawLvlMarks(lb, S / (hs * V.PX)); }
  drawHandPreview(hb, hw, hh);
  b.setTransform(1, 0, 0, 1, 0, 0); b.imageSmoothingEnabled = false;
  b.drawImage(hbuf, 0, 0, hw * hs, hh * hs);
  drawHandGloves(b, bw, bh);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, bw * V.PX, bh * V.PX); // bafer pokriva ceo ekran, crna podloga ispod nije potrebna
  if (playing) { ctx.drawImage(sbuf, 0, 0, sbuf.width * S, sbuf.height * S); if (lvlN) ctx.drawImage(lbuf, 0, 0, hw * hs * V.PX, hh * hs * V.PX); }
  drawCrt(ctx, V.PX);
}

// Polje magneta: "mravlje" linije do komada koje vuče (tačkasti prstenovi oko igrača su izbačeni, Vuk ih ne voli).
function drawField() {
  const [px, py] = toB(P.x, P.y);
  b.fillStyle = PAL.B;
  const off = Math.floor(G.t * 20) % 4;
  for (const it of junk) {
    if (it.st !== 0 || it.hv !== 1) continue;
    const [x, y] = toB(it.x, it.y), dx = px - x, dy = py - y, L = Math.hypot(dx, dy);
    for (let s = off; s < L; s += 4) b.fillRect(Math.round(x + dx * s / L), Math.round(y + dy * s / L), 1, 1);
  }
}

function drawLooseJunk(vis) {
  for (const it of junk) {
    if (it.st === 1 || it.st === 3 || !vis(it.x, it.y, it.r * 2)) continue; // st 3 (gomila rivala) se crta preko njega
    const [x, y] = toB(it.x, it.y);
    b.setTransform(1, 0, 0, 1, 0, 0);
    if (it.st === 0 && it.hv === 2 && Math.floor(G.t * 2.5) % 2) pring(b, x, y, (it.r + 5) * V.Z, PAL.R, 3); // preteško
    if (it.st === 2 && !foeTrail(b, it, x, y, V.Z)) { b.fillStyle = PAL.o; for (let k = 1; k < 4; k++) b.fillRect(Math.round(x - it.vx * .012 * k * V.Z), Math.round(y - it.vy * .012 * k * V.Z), 1, 1); }
    if(it.st===0 && it.life<JUNK.warnTime && Math.floor(G.t*5)%2) continue;
    drawItem(b, it, V);
  }
}

// Metci igračevog blastera: debeo "chunky" plazma metak: tamnoplavi omotač koji se sužava ka repu, cijan jezgro, glava 4x4 koja treperi belo.
function drawShots() {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const f = Math.floor(G.t * 20) % 2;
  for (const s of shots) {
    const [x, y] = toB(s.x, s.y), d = Math.hypot(s.vx, s.vy) || 1, dx = s.vx / d, dy = s.vy / d;
    for (let k = 14; k >= 0; k--) { const w = k > 10 ? 2 : k > 5 ? 3 : 4; prect(b, Math.round(x - dx * k - w / 2), Math.round(y - dy * k - w / 2), w, w, PAL.B); } // omotač
    for (let k = 10; k >= 0; k--) { const w = k > 6 ? 1 : 2; prect(b, Math.round(x - dx * k - w / 2), Math.round(y - dy * k - w / 2), w, w, PAL.b); } // jezgro
    prect(b, x - 2, y - 2, 5, 5, PAL.b); prect(b, x - 1, y - 1, 3, 3, f ? PAL.w : '#a8faff'); // glava
  }
}

function drawBullets() {
  for (const bl of bullets) {
    const [x, y] = toB(bl.x, bl.y), f = Math.floor(G.t * 10) % 2;
    const d=Math.hypot(bl.vx,bl.vy)||1, dx=bl.vx/d,dy=bl.vy/d;
    pline(b,x-dx*5,y-dy*5,x,y,bl.color||PAL.r);
    prect(b,x-1,y-1,3,3,bl.color||PAL.r);
    prect(b, x, y, 1, 1, PAL.w);
  }
}

function drawPileAndPlayer() {
  const [px, py] = toB(P.x, P.y);
  b.setTransform(1, 0, 0, 1, 0, 0);
  if (app.mode === 'play' && superReady() && !G.nova) drawReadyAura(b, px, py, V.Z, G.t); // supernova spremna
  pring(b, px, py, (G.pileR + 5) * V.Z, PAL.d, 4, -G.spin);
  for (const it of pile) drawItem(b, it, V);
  b.setTransform(1, 0, 0, 1, 0, 0);
  drawPlayer(b, V);
}

function zigzag(x0, y0, x1, y1, n, amp, col) {
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = i === n ? x1 : x0 + (x1 - x0) * t + rnd(-amp, amp), y = i === n ? y1 : y0 + (y1 - y0) * t + rnd(-amp, amp);
    pline(b, px, py, x, y, col); px = x; py = y;
  }
}

function drawEffects() {
  for (const bo of bolts) {
    const [ax, ay] = toB(bo.a.x, bo.a.y), [bx, by] = toB(bo.b.x, bo.b.y), amp = 10 * V.Z;
    zigzag(ax, ay, bx, by, 6, amp, Math.floor(G.t * 30) % 2 ? PAL.b : PAL.w);
  }
  for (const e of enemies) if (e.zap > 0) { const [ex, ey] = toB(e.x, e.y), [px, py] = toB(P.x, P.y); zigzag(ex, ey, px, py, 5, 8 * V.Z, PAL.b); }
  for (const p of parts) {
    const a = p.l / p.ml;
    if (Math.random() > a + .3) continue; // gašenje treperenjem, bez providnosti
    const [x, y] = toB(p.x, p.y);
    if (p.k === 0) { prect(b, x, y, 1, 1, p.c); if (a > .5) prect(b, x - p.vx * .02 * V.Z, y - p.vy * .02 * V.Z, 1, 1, p.c); }
    else if (p.k === 1) { const s = p.s * V.Z > 1.5 ? 2 : 1; prect(b, x, y, s, s, p.c); }
    else if (p.k === 2) pring(b, x, y, (p.s * (1 - a * a) + 4) * V.Z, p.c, 3);
    else if (p.k === 4) { // oblačić dima: raste i proređuje se
      const r = Math.max(1, Math.round(p.s * (1.6 - a) * V.Z * .6)), c = a > .6 ? p.c : PAL.d;
      for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r && ((xx + yy + x + y) & 1 || a > .7)) prect(b, x + xx, y + yy, 1, 1, c);
    }
    else if (p.k === 5) { // blesak udarca: zvezdica koja se širi pa skuplja
      const r = Math.max(1, Math.round(p.s * Math.sin(a * Math.PI) * V.Z + 1));
      prect(b, x - r, y, r * 2 + 1, 1, p.c); prect(b, x, y - r, 1, r * 2 + 1, p.c);
      if (r > 2) { const q = r >> 1; for (let i = 1; i <= q; i++) { prect(b, x - i, y - i, 1, 1, PAL.y); prect(b, x + i, y - i, 1, 1, PAL.y); prect(b, x - i, y + i, 1, 1, PAL.y); prect(b, x + i, y + i, 1, 1, PAL.y); } }
    }
    else { const s = Math.min(3, Math.max(1, Math.round(p.s * (2 - a) * V.Z * .5))); prect(b, x - (s >> 1), y - (s >> 1), s, s, a > .5 ? p.c : PAL.d); }
  }
  for (const t of texts) {
    if (t.l < .25 && Math.floor(t.l * 24) % 2) continue;
    const [x, y] = toB(t.x, t.y);
    btext(b, t.txt, x, y - 3, t.c, t.s >= 20 ? 2 : 1, 'center');
  }
  drawWords(b, toB);
}

function drawHitboxes() {
  for (const e of enemies) { const [x, y] = toB(e.x, e.y); pring(b, x, y, e.r * V.Z, '#0f0', 2); }
  const [px, py] = toB(P.x, P.y); pring(b, px, py, G.pileR * V.Z, '#ff0', 2);
  for (const it of pile) { const [x, y] = toB(it.x, it.y); pring(b, x, y, it.r * V.Z, '#0ff', 3); }
}
