// Crta svet u mali bafer (1 piksel bafera = RETRO.pixel piksela ekrana), pa ga uveća bez zamućenja.
// Slojevi: tlo → polje magneta → otpad → neprijatelji → gomila i igrač → efekti → HUD → CRT.
import { app, view, cam, G, P, S, junk, pile, enemies, bullets, parts, texts, bolts } from '../core/state.js';
import { CAMERA, RETRO } from '../config.js';
import { PAL } from '../data/palette.js';
import { rnd } from '../util/math.js';
import { canvas, prect, pring, pline, ptext } from './pixel.js';
import { drawGround } from './ground.js';
import { drawItem, drawEnemy, drawPlayer } from './entities.js';
import { drawHud } from './hud.js';
import { drawCrt } from './crt.js';

const buf = canvas(1, 1), b = buf.getContext('2d');
const V = { Z: 1, ox: 0, oy: 0, bw: 1, bh: 1 };
const toB = (x, y) => [Math.round(x * V.Z + V.ox), Math.round(y * V.Z + V.oy)];

export function render() {
  const { ctx, W, H, DPR } = view, PX = W < CAMERA.mobileWidth ? RETRO.pixelMobile : RETRO.pixel;
  const bw = Math.ceil(W / PX), bh = Math.ceil(H / PX);
  if (buf.width !== bw || buf.height !== bh) { buf.width = bw; buf.height = bh; }
  b.imageSmoothingEnabled = false;
  const Z = cam.z / PX, tr = G.tr * G.tr, sh = tr * CAMERA.shake / PX;
  Object.assign(V, { Z, bw, bh,
    ox: Math.round(bw / 2 - cam.x * Z + (Math.random() * 2 - 1) * sh),
    oy: Math.round(bh / 2 - cam.y * Z + (Math.random() * 2 - 1) * sh) });
  const vis = (x, y, r) => { const sx = x * Z + V.ox, sy = y * Z + V.oy, m = r * Z + 8; return sx > -m && sx < bw + m && sy > -m && sy < bh + m; };
  const playing = app.mode !== 'menu';

  b.setTransform(1, 0, 0, 1, 0, 0);
  drawGround(b, V, vis);
  if (playing) drawField();
  drawLooseJunk(vis);
  b.setTransform(1, 0, 0, 1, 0, 0);
  drawBullets();
  for (const e of enemies) if (vis(e.x, e.y, e.r * 1.5)) drawEnemy(b, e, V);
  if (playing || pile.length) drawPileAndPlayer();
  b.setTransform(1, 0, 0, 1, 0, 0);
  drawEffects();
  if (app.hitboxes) drawHitboxes();
  if (G.hurtF > 0) { b.fillStyle = 'rgba(232,64,58,' + G.hurtF * .45 + ')'; b.fillRect(0, 0, bw, bh); }
  if (playing) drawHud(b, bw, bh);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, bw * PX * DPR, bh * PX * DPR);
  drawCrt(ctx, PX);
}

// Polje magneta: tačkasti prstenovi koji putuju ka igraču i "mravlje" linije do komada koje vuče.
function drawField() {
  const [px, py] = toB(P.x, P.y), R0 = G.pileR * V.Z, R2 = (G.pileR + S.range) * V.Z;
  for (let i = 0; i < 3; i++) { const f = 1 - ((G.t * .55 + i / 3) % 1); pring(b, px, py, R0 + (R2 - R0) * f, 'rgba(70,217,240,' + (.25 * (1 - f) + .06) + ')', 4, G.t * .3); }
  b.fillStyle = 'rgba(70,217,240,.5)';
  const off = (G.t * 40) % 6;
  for (const it of junk) {
    if (it.st !== 0 || it.hv !== 1) continue;
    const [x, y] = toB(it.x, it.y), dx = px - x, dy = py - y, L = Math.hypot(dx, dy);
    for (let s = off; s < L; s += 6) b.fillRect(Math.round(x + dx * s / L), Math.round(y + dy * s / L), 1, 1);
  }
}

function drawLooseJunk(vis) {
  for (const it of junk) {
    if (it.st === 1 || !vis(it.x, it.y, it.r * 2)) continue;
    const [x, y] = toB(it.x, it.y);
    b.setTransform(1, 0, 0, 1, 0, 0);
    if (it.st === 0 && it.hv === 2) pring(b, x, y, (it.r + 6) * V.Z, PAL.r, 3, G.t); // preteško
    if (it.st === 2) { b.fillStyle = 'rgba(255,210,63,.55)'; for (let k = 1; k < 4; k++) b.fillRect(Math.round(x - it.vx * .012 * k * V.Z), Math.round(y - it.vy * .012 * k * V.Z), 2, 2); }
    drawItem(b, it, V, it.st !== 2);
  }
}

function drawBullets() {
  for (const bl of bullets) {
    const [x, y] = toB(bl.x, bl.y), s = Math.max(2, Math.round(6 * V.Z));
    prect(b, x - s / 2 - 1, y - s / 2 - 1, s + 2, s + 2, PAL.k);
    prect(b, x - s / 2, y - s / 2, s, s, PAL.g);
    prect(b, x - s / 2, y - s / 2, s / 3, s / 3, '#c8f58c');
  }
}

function drawPileAndPlayer() {
  const [px, py] = toB(P.x, P.y);
  b.setTransform(1, 0, 0, 1, 0, 0);
  pring(b, px, py, (G.pileR + 5) * V.Z, 'rgba(70,217,240,.35)', 3, -G.spin);
  for (const it of pile) drawItem(b, it, V, true);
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
    const [ax, ay] = toB(bo.a.x, bo.a.y), [bx, by] = toB(bo.b.x, bo.b.y), amp = 14 * V.Z;
    zigzag(ax + 1, ay, bx + 1, by, 7, amp, PAL.b);
    zigzag(ax, ay, bx, by, 7, amp, PAL.w);
  }
  for (const e of enemies) if (e.zap > 0) { const [ex, ey] = toB(e.x, e.y), [px, py] = toB(P.x, P.y); zigzag(ex, ey, px, py, 6, 12 * V.Z, PAL.b); }
  for (const p of parts) {
    const a = p.l / p.ml;
    if (Math.random() > a + .3) continue; // gašenje "treperenjem" umesto providnosti
    const [x, y] = toB(p.x, p.y);
    if (p.k === 0) { const s = Math.max(1, Math.round(p.s * V.Z)); prect(b, x, y, s, s, p.c); prect(b, x - p.vx * .025 * V.Z, y - p.vy * .025 * V.Z, 1, 1, p.c); }
    else if (p.k === 1) { const s = Math.max(1, Math.round(p.s * V.Z)); prect(b, x - s / 2, y - s / 2, s, s, p.c); }
    else if (p.k === 2) pring(b, x, y, (p.s * (1 - a * a) + 4) * V.Z, p.c, 2);
    else { const s = Math.max(1, Math.round(p.s * (2 - a) * V.Z)); prect(b, x - s / 2, y - s / 2, s, s, p.c); }
  }
  for (const t of texts) {
    if (t.l < .25 && Math.floor(t.l * 24) % 2) continue;
    const [x, y] = toB(t.x, t.y);
    ptext(b, t.txt, x, y - 4, t.c, t.s >= 20 ? 16 : 8);
  }
}

function drawHitboxes() {
  for (const e of enemies) { const [x, y] = toB(e.x, e.y); pring(b, x, y, e.r * V.Z, '#0f0', 2); }
  const [px, py] = toB(P.x, P.y); pring(b, px, py, G.pileR * V.Z, '#ff0', 2);
  for (const it of pile) { const [x, y] = toB(it.x, it.y); pring(b, x, y, it.r * V.Z, '#0ff', 3); }
}
