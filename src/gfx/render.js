// Crta ceo svet po slojevima: tlo → polje magneta → otpad → neprijatelji → gomila i igrač → efekti → HUD.
import { app, view, cam, G, P, S, junk, pile, enemies, bullets, parts, texts, bolts } from '../core/state.js';
import { CAMERA } from '../config.js';
import { rnd, TAU } from '../util/math.js';
import { drawGround } from './ground.js';
import { drawItem, drawEnemy, drawPlayer } from './entities.js';
import { drawHud } from './hud.js';

export function render() {
  const { ctx, cv, W, H, DPR } = view;
  const Z = cam.z * DPR;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0d0b0a'; ctx.fillRect(0, 0, cv.width, cv.height);
  const tr = G.tr * G.tr, shx = (Math.random() * 2 - 1) * tr * CAMERA.shake, shy = (Math.random() * 2 - 1) * tr * CAMERA.shake;
  const cx = cam.x + shx, cy = cam.y + shy, ox = cv.width / 2 - cx * Z, oy = cv.height / 2 - cy * Z;
  const vw = W / 2 / cam.z + 80, vh = H / 2 / cam.z + 80, x0 = cx - vw, x1 = cx + vw, y0 = cy - vh, y1 = cy + vh;
  const vis = (x, y, r) => x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1;
  const playing = app.mode !== 'menu';

  ctx.setTransform(Z, 0, 0, Z, ox, oy);
  drawGround(ctx, x0, y0, x1, y1, vis);
  if (playing) drawField(ctx);
  drawLooseJunk(ctx, Z, ox, oy, vis);
  ctx.setTransform(Z, 0, 0, Z, ox, oy);
  for (const b of bullets) { ctx.fillStyle = '#b6e36a'; ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, TAU); ctx.fill(); ctx.strokeStyle = '#33461a'; ctx.lineWidth = 2; ctx.stroke(); }
  for (const e of enemies) if (vis(e.x, e.y, e.r * 1.5)) drawEnemy(ctx, e, Z, ox, oy);
  ctx.setTransform(Z, 0, 0, Z, ox, oy);
  if (playing || pile.length) drawPileAndPlayer(ctx, Z, ox, oy);
  drawEffects(ctx);
  if (app.hitboxes) drawHitboxes(ctx);

  // ekranski sloj
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (G.hurtF > 0) { ctx.fillStyle = 'rgba(220,30,20,' + G.hurtF * .5 + ')'; ctx.fillRect(0, 0, W, H); }
  if (playing) drawHud(ctx);
}

// Plavi prstenovi magnetnog polja i linije ka komadima koje vuče.
function drawField(ctx) {
  const R2 = G.pileR + S.range;
  ctx.lineWidth = 2 / cam.z; ctx.setLineDash([6, 10]);
  for (let i = 0; i < 3; i++) { const f = 1 - ((G.t * .55 + i / 3) % 1); ctx.strokeStyle = 'rgba(110,180,255,' + (.22 * (1 - f) + .03) + ')'; ctx.beginPath(); ctx.arc(P.x, P.y, G.pileR + (R2 - G.pileR) * f, 0, TAU); ctx.stroke(); }
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(127,196,255,.16)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (const it of junk) if (it.st === 0 && it.hv === 1) { ctx.moveTo(it.x, it.y); ctx.lineTo(P.x, P.y); }
  ctx.stroke();
}

function drawLooseJunk(ctx, Z, ox, oy, vis) {
  for (const it of junk) {
    if (it.st === 1 || !vis(it.x, it.y, it.r * 2)) continue;
    ctx.setTransform(Z, 0, 0, Z, ox, oy);
    if (it.st === 0) {
      ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(it.x + 2, it.y + 3, it.r * .9, it.r * .7, 0, 0, TAU); ctx.fill();
      if (it.hv === 2) { ctx.strokeStyle = 'rgba(255,80,60,.55)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(it.x, it.y, it.r + 6, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
    } else {
      ctx.strokeStyle = 'rgba(255,220,140,.25)'; ctx.lineWidth = it.r * .8; ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(it.x - it.vx * .03, it.y - it.vy * .03); ctx.stroke();
    }
    drawItem(ctx, it, Z, ox, oy);
  }
}

function drawPileAndPlayer(ctx, Z, ox, oy) {
  const R = G.pileR;
  const gl = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, R + 40);
  gl.addColorStop(0, 'rgba(127,196,255,.18)'); gl.addColorStop(1, 'rgba(127,196,255,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(P.x, P.y, R + 40, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(P.x + 4, P.y + 6, R * .95, R * .8, 0, 0, TAU); ctx.fill();
  for (const it of pile) drawItem(ctx, it, Z, ox, oy);
  ctx.setTransform(Z, 0, 0, Z, ox, oy);
  drawPlayer(ctx);
}

function drawEffects(ctx) {
  ctx.globalCompositeOperation = 'lighter';
  for (const b of bolts) {
    const n = 7; ctx.beginPath(); ctx.moveTo(b.a.x, b.a.y);
    for (let i = 1; i < n; i++) { const t = i / n; ctx.lineTo(b.a.x + (b.b.x - b.a.x) * t + rnd(-14, 14), b.a.y + (b.b.y - b.a.y) * t + rnd(-14, 14)); }
    ctx.lineTo(b.b.x, b.b.y);
    ctx.strokeStyle = 'rgba(127,196,255,.8)'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.8; ctx.stroke();
  }
  for (const e of enemies) if (e.zap > 0) {
    ctx.strokeStyle = 'rgba(127,196,255,' + e.zap * 2.5 + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y);
    for (let i = 1; i < 6; i++) { const t = i / 6; ctx.lineTo(e.x + (P.x - e.x) * t + rnd(-12, 12), e.y + (P.y - e.y) * t + rnd(-12, 12)); }
    ctx.stroke();
  }
  for (const p of parts) {
    const a = p.l / p.ml;
    if (p.k === 0) { ctx.strokeStyle = p.c; ctx.globalAlpha = a; ctx.lineWidth = p.s; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * .04, p.y - p.vy * .04); ctx.stroke(); }
    else if (p.k === 2) { ctx.globalAlpha = a * .8; ctx.strokeStyle = p.c; ctx.lineWidth = 3 + 6 * a; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1 - a * a) + 4, 0, TAU); ctx.stroke(); }
    else if (p.k === 3) { ctx.globalAlpha = a * .7; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (2 - a), 0, TAU); ctx.fill(); }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const p of parts) if (p.k === 1) { ctx.globalAlpha = Math.min(1, p.l / p.ml * 2); ctx.fillStyle = p.c; ctx.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s); }
  ctx.globalAlpha = 1;
  for (const t of texts) {
    ctx.globalAlpha = Math.min(1, t.l * 2.5); ctx.font = '700 ' + t.s + 'px "Chakra Petch",sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(t.txt, t.x, t.y); ctx.fillStyle = t.c; ctx.fillText(t.txt, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawHitboxes(ctx) {
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#0f0'; for (const e of enemies) { ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.stroke(); }
  ctx.strokeStyle = '#ff0'; ctx.beginPath(); ctx.arc(P.x, P.y, G.pileR, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#0ff'; for (const it of pile) { ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, TAU); ctx.stroke(); }
}
