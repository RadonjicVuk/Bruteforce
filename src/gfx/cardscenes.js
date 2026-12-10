// Mini animacije na karticama nadogradnji: petlja od 1–2 s koja pokazuje šta kartica radi, umesto rečenice.
// Crta se u malom baferu 128x80 sa pravim sprajtovima iz igre (Anakin, B1 i Super droid, otpad, pod hangara),
// pa se uvećava kao i igra. Kartica bira scenu po imenu (data/upgrades.js → scene) i nivou koji nudi.
// Pokreće je ui/screens.js → openPick(); petlja staje sama kad tabla za izbor nestane.
import { app } from '../core/state.js';
import { drawSheet, hasSheet } from './sheets.js';
import { SPR } from './sprites.js';
import { drawNovaUnder, drawNovaOver, drawReadyAura } from './juice.js';
import { ENERGY } from '../config.js';

export const SCENE_W = 128, SCENE_H = 80;
const SS = .95; // veličina sprajtova (kao igra kad je kamera malo odmaknuta)
const JK = ['barrel', 'panel', 'gear', 'pipe', 'cell', 'cart', 'canister', 'spikeball'];
const C = { p: '#2cf0ff', e: '#ff2c2c', y: '#ffe02c', o: '#ff8a1c', g: '#3cf04a', w: '#ffffff', m: '#ff3cf0', d: '#30304a' };

let X = null, floor = null, floorImg = null, running = false;

function loadFloor() {
  if (floorImg || typeof Image === 'undefined') return;
  floorImg = new Image();
  floorImg.onload = () => { floor = X0().createPattern(floorImg, 'repeat'); if (floor.setTransform) floor.setTransform(new DOMMatrix().scale(.4)); };
  floorImg.src = 'assets/backgrounds/hangar_floor.png';
}
const X0 = () => document.createElement('canvas').getContext('2d');

// --- sitni alati za crtanje ---
const R = (x, y, w, h, c) => { X.fillStyle = c; X.fillRect(Math.round(x), Math.round(y), w, h); };
const ease = k => (k < 0 ? 0 : k > 1 ? 1 : k);
function ground() {
  X.setTransform(1, 0, 0, 1, 0, 0);
  if (floor) { X.fillStyle = floor; X.fillRect(0, 0, SCENE_W, SCENE_H); X.fillStyle = 'rgba(0,0,0,.35)'; X.fillRect(0, 0, SCENE_W, SCENE_H); }
  else R(0, 0, SCENE_W, SCENE_H, '#121d29');
}
const ring = (x, y, r, c, n = 28) => { for (let a = 0; a < n; a++) { const q = a / n * 6.283; R(x + Math.cos(q) * r, y + Math.sin(q) * r * .8, 2, 2, c); } };
const sparks = (x, y, t, c) => { for (let i = 0; i < 6; i++) { const q = i * 1.05 + t * 3, d = 4 + (t * 40 % 8); R(x + Math.cos(q) * d, y + Math.sin(q) * d, 1, 1, c); } };
const scorch = (x, y, r) => { for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy * 2 <= r * r && (xx + yy) & 1) R(x + xx, y + yy, 1, 1, '#0008'); }; // garež na podu
const shot = (x, y) => { R(x - 13, y - 1, 6, 2, '#2c5cff'); R(x - 8, y - 2, 8, 4, '#2c5cff'); R(x - 9, y - 1, 9, 2, C.p); R(x - 2, y - 2, 5, 5, C.p); R(x - 1, y - 1, 3, 3, C.w); }; // debeo kao metak u igri
const plus = (x, y, c) => { R(x - 2, y, 5, 1, c); R(x, y - 2, 1, 5, c); };
// komad otpada (pravi sprajt iz assets/objects), okrenut u koracima od 90° kao u igri
function junk(x, y, i, a = 0, k = .42) {
  const s = SPR[JK[i % JK.length]]; if (!s) return;
  const img = s.n, q = ((Math.round(a / 1.5708) % 4) + 4) % 4, [c, n] = [[1, 0], [0, 1], [-1, 0], [0, -1]][q];
  X.setTransform(c * k, n * k, -n * k, c * k, Math.round(x), Math.round(y));
  X.drawImage(img, -(img.width >> 1), -(img.height >> 1));
  X.setTransform(1, 0, 0, 1, 0, 0);
}
const orbit = (x, y, n, rad, sp, t) => { for (let i = 0; i < n; i++) { const a = t * sp + i / n * 6.283; junk(x + Math.cos(a) * rad, y + Math.sin(a) * rad * .75, i, a + i); } };
const hero = (x, y, t, anim = 'idle') => { if (hasSheet('player')) drawSheet(X, 'player', anim, anim === 'attack' ? t % .45 : t, x, y + 4, SS, false); };
const foe = (x, y, t, hit, role = 'battle_droid') => { if (hasSheet(role)) drawSheet(X, role, 'walk', t, x, y + 6, SS, true, hit && (t * 20 | 0) % 2 ? 'white' : 'n'); };

// Scene: (t u sekundama, lv = nivo koji kartica nudi). Nivo 3 pokazuje novo ponašanje.
const SCENES = {
  mag(t, lv) { const px = 28, py = 40, k = t % 2 / 2;
    for (let i = 0; i < 3; i++) { const s = ease(k * 1.4 - i * .15), sx = 104 - i * 6, sy = 14 + i * 24; junk(sx + (px + 14 - sx) * s, sy + (py - sy) * s, i + 1, t * 6); }
    ring(px, py, 46 + (t * 24 % 8), '#2cf0ff55', 36);
    if (lv >= 3) { const h = k > .3 && k < .48; foe(82, 40, t, h); if (h) sparks(82, 36, t, C.y); }
    orbit(px, py, lv > 1 ? 6 : 5, 15, 2, t); hero(px, py, t); },
  spin(t, lv) { const px = 60, py = 40;
    if (lv >= 3) { foe(92, 40, t, (t * 6 | 0) % 2); sparks(84, 36, t, C.y); }
    else { const k = t % 1.6 / 1.6, ex = 120 - 36 * ease(k * 1.5); foe(ex, 40, t, k > .6 && k < .72); }
    orbit(px, py, 7, 20, lv >= 3 ? 7 : 2 + lv, t); hero(px, py, t); },
  armor(t, lv) { const px = 46, py = 40, k = t % 1.5 / 1.5, bx = 124 - 52 * ease(k * 1.6);
    foe(lv >= 3 ? 92 : 116, lv >= 3 ? 44 : 30, t, lv >= 3 && (t * 2 | 0) % 2);
    if (k < .62) R(bx, 33, 6, 2, C.e); else ring(px + 22, 36, 3 + (k - .6) * 16, C.g, 10);
    orbit(px, py, 6, 18, 1.2, t); hero(px, py, t);
    for (let i = 0; i < lv + 1; i++) R(6 + i * 7, 6, 5, 5, k > .62 && i === lv ? C.g : '#3a3a58'); },
  cannon(t, lv) { const k = t % 1.4 / 1.4, s = ease((k - .15) * (1.6 + lv * .3));
    foe(84, 40, t, k > .3 && k < .45); foe(108, 36, t, lv >= 3 && k > .4 && k < .55, 'super_battle_droid');
    for (let i = 0; i < 5; i++) if (k > .15) junk(26 + s * 110 - i * 5, 40 + (i - 2) * 4 * s * 1.4, i, t * 9);
    if (k < .15) orbit(16, 40, 5, 12, 2, t);
    hero(16, 40, t, k > .12 && k < .35 ? 'attack' : 'idle'); },
  rec(t, lv) { const k = t % 2.4 / 2.4, px = 18, py = 40, far = lv >= 2 ? 100 : 76; let x, y;
    if (k < .45) { const s = ease(k / .45); x = px + far * s; y = py - 20 * Math.sin(s * 3.14); }
    else { const s = ease((k - .45) / .45); x = px + far * (1 - s); y = py + 20 * Math.sin(s * 3.14); }
    for (let i = 0; i < far; i += 6) R(px + i, py + (k < .45 ? -1 : 1) * Math.round(16 * Math.sin(i / far * 3.14)), 2, 1, '#ffe02c44');
    const hitBack = lv >= 3 && k > .62 && k < .72; foe(far - 12, py, t, (k > .3 && k < .4) || hitBack); if (hitBack) sparks(far - 12, py - 6, t, C.y);
    for (let i = 0; i < 3; i++) junk(x - (k < .45 ? i * 6 : -i * 6), y + i * 2 - 2, i, t * 10);
    hero(px, py, t, k < .12 ? 'attack' : 'idle'); },
  boom(t, lv) { const k = t % 1.6 / 1.6, s = ease((k - .05) * 2);
    foe(94, 40, t, s >= 1 && k < .7);
    for (let i = 0; i < 5; i++) if (s < 1) junk(22 + s * 70, 40 + (i - 2) * 6 * s, i, t * 9);
    if (s >= 1) { const r = (k - .55) * 60; for (let i = 0; i < lv; i++) { const y = 40 + (i - Math.floor(lv / 2)) * 14; if (r < 20) { ring(92, y - 4, r, C.o, 20); ring(92, y - 4, r * .5, C.y, 12); } } }
    hero(14, 40, t, k < .15 ? 'attack' : 'idle'); },
  blast(t, lv) { const ey = lv >= 2 ? 24 + 12 * Math.sin(t * 1.5) : 50;
    foe(100, ey, t, lv >= 3 && (t * 5 | 0) % 2); foe(116, ey + 8, t, lv >= 3 && (t * 5 | 0) % 3 === 1, 'super_battle_droid');
    for (let i = 0; i < 6; i++) { const ph = (t + i * .18) % 1, x = 22 + ph * 112; let y = 52; if (lv >= 2) y = 52 + (ey - 4 - 52) * ease(ph * 1.6); if (lv >= 3 || x < 98) shot(x, y); }
    hero(16, 52, t, 'attack'); },
  // Ista supernova kao u igri (gfx/juice.js): aura spremne energije, punjenje (tama, iskre se slivaju, lik treperi belo),
  // pa blic, zraci, tri talasa i SUPERNOVA! natpis; droidi odleću u luku, ostaje garež. Nivo 3: eho, drugi talas, otpad se vraća.
  nova(t, lv) { const T = 3.4, ch = ENERGY.charge, k = t % T, px = 64, py = 42, ct = k - .7, boom = ct - ch, id = (x, y) => [x, y];
    const far = lv >= 2 ? 1.25 : 1, D = [[18, 18, 0], [110, 20, 1], [16, 66, 0], [112, 66, 0]]; // droidi: x, y, super
    if (boom > 0) for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; scorch(px + Math.cos(a) * 14, py + Math.sin(a) * 10, 3); } // garež
    if (boom > 0) scorch(px, py, 6);
    if (ct < 0) drawReadyAura(X, px, py, .8, t);
    if (ct >= 0 && ct < ch) drawNovaUnder(X, SCENE_W, SCENE_H, id, { t: ct, x: px, y: py });
    D.forEach(([x, y, sup], i) => { // prilaze dok se puni, pa odlete u luku
      const dx = x - px, dy = y - py, d = Math.hypot(dx, dy), come = ease(k / .7) * .35, ex = px + dx * (1.35 - come) / far, ey = py + dy * (1.35 - come) / far;
      if (boom < 0) return foe(ex, ey, t, false, sup ? 'super_battle_droid' : 'battle_droid');
      const f = ease(boom / .7), fx = ex + dx / d * f * 90, fy = ey + dy / d * f * 50 - Math.sin(f * 3.14) * 16;
      if (fx > -20 && fx < SCENE_W + 20 && fy < SCENE_H + 20) foe(fx, fy, t, boom < .5, sup ? 'super_battle_droid' : 'battle_droid'); });
    if (boom < 0) orbit(px, py, 6, 14, ct < 0 ? 2 : 6, t);
    else { const back = lv >= 3 && boom > 1 ? ease((boom - 1) / .5) : 0; // eho: otpad se vraća
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, s = ease(boom / .5) * 70 * (1 - back) + 14 * back; junk(px + Math.cos(a) * s, py + Math.sin(a) * s * .75, i, t * 12); } }
    if (ct >= 0 && ct < ch) { if (hasSheet('player')) drawSheet(X, 'player', 'idle', t, px, py + 4, SS, false, Math.floor(ct * (8 + ct / ch * 20)) % 2 ? 'white' : 'n'); }
    else hero(px, py, t, boom > 0 && boom < .3 ? 'attack' : 'idle');
    if (ct >= 0 && boom < ENERGY.show) drawNovaOver(X, SCENE_W, SCENE_H, id, { t: ct, x: px, y: py }, 2);
    if (lv >= 3 && boom > ENERGY.echoDelay && boom < ENERGY.echoDelay + .6) { const r = (boom - ENERGY.echoDelay) * 160; ring(px, py - 4, r, C.y, 44); ring(px, py - 4, r * .6, C.m, 30); } },
  heal(t, lv) { const px = 48, py = 42, k = t % 1.6 / 1.6, s = ease(k / .45);
    orbit(px, py, 4, 16, 1, t * .5);
    if (k < .45) junk(116 - (116 - px - 16) * s, 14 + (py - 14) * s, 2, t * 8); // komad leti ka gomili...
    hero(px, py, t);
    if (k > .45) { const y = py - 18 - (k - .45) * 36; plus(px + 4, y, C.g); if (lv >= 3) plus(px + 12, y + 4, C.g); } // ... i vraća zdravlje
    R(74, 8, 46, 6, C.d); R(74, 8, (lv >= 2 ? 30 : 22) + (k > .5 ? lv * 3 : 0), 6, C.g); },
};

// Pokreni animacije za sva platna u root-u (canvas[data-scene][data-lv]). Staje kad se izađe iz izbora.
let list = [], t0 = 0;
export function startCardScenes(root) {
  if (typeof requestAnimationFrame === 'undefined' || !root || !root.querySelectorAll) return;
  loadFloor();
  list = [...root.querySelectorAll('canvas[data-scene]')].map((c, i) => ({ g: c.getContext('2d'), c, f: SCENES[c.dataset.scene], lv: +c.dataset.lv || 1, off: i * .7 }));
  t0 = performance.now();
  if (running || !list.length) return;
  running = true;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frame = now => {
    const live = list.filter(o => o.c.isConnected);
    if (app.mode !== 'pick' || !live.length) { running = false; return; }
    const t = still ? .9 : (now - t0) / 1000;
    for (const o of live) { if (!o.f) continue; X = o.g; X.imageSmoothingEnabled = false; ground(); o.f(t + o.off, o.lv); X.setTransform(1, 0, 0, 1, 0, 0); }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
