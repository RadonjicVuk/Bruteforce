// Crtanje "juice" efekata u baferu niske rezolucije: strip reči u oblačićima sa šiljcima, tragovi na podu,
// blic ekrana, strip table na početku talasa i uvodna tabla pri pokretanju. Stanje je u systems/fx.js.
import { G, words, decals } from '../core/state.js';
import { JUICE, ENERGY } from '../config.js';
import { PAL } from '../data/palette.js';
import { HIT_WORDS } from '../data/hitwords.js';
import { canvas, prect } from './pixel.js';
import { btext, textWidth } from './font.js';
import { TAU } from '../util/math.js';

const col = c => PAL[c] || c;

// Zvezdasti oblačić ("BUM" iz stripa) pikselima: red po red, bez zamućenja.
// fill(x, y, w) crta vodoravni niz piksela; rx, ry = poluprečnici; spikes = broj šiljaka; amp = dubina šiljaka.
function burstRows(cx, cy, rx, ry, spikes, amp, seed, fill) {
  const H = Math.ceil(ry * (1 + amp)) + 1, Wd = Math.ceil(rx * (1 + amp)) + 1;
  const edge = a => { const f = (a / TAU * spikes + seed * spikes) % 1; return 1 + amp * (1 - 2 * Math.abs(f - .5)) * 2 - amp * .5; };
  for (let y = -H; y <= H; y++) {
    let run = null;
    for (let x = -Wd; x <= Wd + 1; x++) {
      const nx = x / rx, ny = y / ry, inside = x <= Wd && Math.hypot(nx, ny) <= edge(Math.atan2(ny, nx) + Math.PI);
      if (inside && run === null) run = x;
      if (!inside && run !== null) { fill(cx + run, cy + y, x - run); run = null; }
    }
  }
}

// Oblačić sa rečju se iscrta jednom u mali canvas i čuva na samoj reči.
export function wordImage(w) {
  if (w.img) return w.img;
  const W = HIT_WORDS[w.tier], k = W.k, tw = textWidth(w.txt, k), th = 5 * k;
  const rx = Math.round(tw / 2 + 2 + k), ry = Math.round(th / 2 + 2 + k), amp = .22;
  const cw = Math.ceil(rx * 2 * (1 + amp)) + 6, ch = Math.ceil(ry * 2 * (1 + amp)) + 6, cx = cw >> 1, cy = ch >> 1;
  const c = canvas(cw, ch), g = c.getContext('2d');
  const layer = (grow, color) => { g.fillStyle = color; burstRows(cx, cy, rx + grow, ry + grow, W.spikes, amp, w.seed, (x, y, n) => g.fillRect(x, y, n, 1)); };
  layer(1, PAL.k); layer(0, col(W.edge)); layer(-1, col(W.bg));
  btext(g, w.txt, cx, cy - (th >> 1), col(W.c), k, 'center', W.c === 'k' ? null : PAL.k);
  return (w.img = c);
}

export function drawWords(b, toB) {
  for (const w of words) {
    const age = w.ml - w.l;
    const img = wordImage(w), [x, y] = toB(w.x, w.y);
    const s = age < .04 ? 1.25 : 1; // "pop": mala → velika → legne, pa se skupi
    const dw = Math.round(img.width * s), dh = Math.round(img.height * s);
    b.drawImage(img, Math.round(x - dw / 2), Math.round(y - dh / 2), dw, dh);
  }
}

// Tragovi na podu: unapred nacrtane mrlje (gar, ulje) u 8 oblika, proređene šahovski da se vidi pod ispod.
const STAMPS = [];
function stamp(v, c) {
  const key = v + c;
  if (STAMPS[key]) return STAMPS[key];
  const R = 12, cv = canvas(R * 2 + 1, R * 2 + 1), g = cv.getContext('2d');
  let s = v * 9301 + 49297; const rand = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const blobs = Array.from({ length: 5 }, () => [(rand() - .5) * R, (rand() - .5) * R, R * (.35 + rand() * .4)]);
  for (let y = 0; y <= R * 2; y++) for (let x = 0; x <= R * 2; x++) {
    const inBlob = blobs.some(([bx, by, br]) => (x - R - bx) ** 2 + (y - R - by) ** 2 < br * br);
    if (inBlob && ((x + y) % 2 === 0 || rand() < .25)) { g.fillStyle = c; g.fillRect(x, y, 1, 1); }
  }
  return (STAMPS[key] = cv);
}

export function drawDecals(b, V, toB) {
  for (const d of decals) {
    const a = d.l / d.ml;
    if (a < .3 && Math.floor(d.l * 10 + d.v) % 2) continue; // bledi treperenjem
    const img = stamp(d.v, d.c), sz = Math.max(3, Math.round(d.r * 2 * V.Z)), [x, y] = toB(d.x, d.y);
    b.drawImage(img, Math.round(x - sz / 2), Math.round(y - sz / 2), sz, sz);
  }
}

// Blic: proređeno (svaki treći red, par frejmova), da ne bude bolno za oči.
export function drawFlash(b, bw, bh) {
  if (!(G.flash > 0)) return;
  b.fillStyle = G.flashC;
  const off = Math.floor(G.flash * 120) % 3;
  for (let y = off; y < bh; y += 3) b.fillRect(0, y, bw, 1);
}

// Tekst sa crnim obrisom i senkom (strip natpis).
function bold(b, txt, x, y, c, k, sh) {
  const o = Math.max(1, k >> 2), d = Math.max(1, k >> 1); // debljina obrisa, pomeraj senke
  if (sh) for (let i = 1; i <= d; i++) btext(b, txt, x + i, y + i + o, sh, k, 'center'); // senka ispod obrisa
  for (let oy = -o; oy <= o; oy++) for (let ox = -o; ox <= o; ox++) if (ox || oy) btext(b, txt, x + ox, y + oy, PAL.k, k, 'center');
  btext(b, txt, x, y, c, k, 'center');
}

// Kosa strip tabla preko ekrana: uleti s leva, stoji, izleti desno. Brze linije, raster tačkice, veliki natpis.
export function drawSplash(b, bw, bh) {
  const sp = G.splash;
  if (!sp) return;
  const t = sp.t, inT = .2, outT = .25, boss = sp.kind === 'boss';
  const ease = q => 1 - (1 - q) ** 3;
  const off = t < inT ? -(1 - ease(t / inT)) * bw * 1.2 : t > sp.ml - outT ? ease((t - (sp.ml - outT)) / outT) * bw * 1.2 : 0;
  const k = Math.max(2, Math.min(6, Math.floor(bw / 90))), ph = k * 5 + 30, cy = Math.round(bh * .34), y0 = cy - (ph >> 1), skew = .35;
  const fill = boss ? PAL.r : PAL.y, dots = boss ? PAL.R : PAL.o, lines = boss ? PAL.o : PAL.w;
  const X = y => Math.round(off - (y - y0) * skew); // levi kraj kose trake za red y
  for (let y = y0 - 3; y < y0 + ph + 3; y++) {
    const edge = y < y0 || y >= y0 + ph;
    prect(b, X(y) - 4, y, bw + 8 + ph, 1, edge ? PAL.k : fill);
  }
  // raster tačkice: gušće ka dnu, kao u stripu
  for (let y = y0 + 2; y < y0 + ph; y += 3) for (let x = 0; x < bw + ph; x += 3) {
    const f = (y - y0) / ph; if (((x * 7 + y * 13) % 10) / 10 > f * .9) continue;
    prect(b, X(y) + x + ((y / 3) % 2 ? 1 : 0), y, 1, 1, dots);
  }
  // brze linije kroz tablu
  for (let i = 0; i < 9; i++) {
    const ly = y0 + 3 + ((i * 37 + Math.floor(t * 40) * 11) % (ph - 6)), lx = ((i * 97 + t * 900) % (bw + 200)) - 100, ll = 20 + (i * 23) % 50;
    prect(b, X(ly) + lx + 40, ly, ll, 1, lines);
  }
  const shakeX = t < inT + .1 && t > inT ? (Math.floor(t * 60) % 2 ? 2 : -2) : 0; // tabla "udari" kad stane
  // natpis (i podnaslov) vertikalno u sredini žute trake
  const ks = Math.max(1, k >> 1), th = k * 5 + (sp.sub ? 4 + ks * 5 : 0), ty = y0 + Math.round((ph - th) / 2);
  bold(b, sp.title, bw / 2 + off + shakeX, ty, boss ? PAL.y : PAL.r, k, boss ? PAL.R : PAL.R);
  if (sp.sub) bold(b, sp.sub, bw / 2 + off * 1.3, ty + k * 5 + 4, PAL.w, ks, null);
}

// Uvodna tabla pri pokretanju (app.mode 'boot'): slova BRUTEFORCE padaju jedno po jedno i udaraju (beli blesak, prašina),
// iza njih eksplodira strip oblačić, žuto-crne trake uleću gore i dole, pa se slogan otkuca slovo po slovo.
// Dok se igra još učitava (ui/loader.js) tabla stoji na sloganu i ispod njega pokazuje traku učitavanja.
// t = sekunde od početka (stoji dok se čeka), now = stvarno vreme za sitne animacije koje teku i dok tabla čeka.
const LOGO = 'BRUTEFORCE', TAG = 'SILA JE SADA U TVOJOJ RUCI';
export function drawBoot(b, bw, bh, t, load = null) {
  const now = performance.now() / 1000;
  b.fillStyle = PAL.k; b.fillRect(0, 0, bw, bh);
  const k = Math.max(3, Math.min(10, Math.floor(bw / 45))), lw = textWidth(LOGO, k), cx = bw >> 1, cy = Math.round(bh * .4);
  const hitAt = i => .25 + i * .09 + .12, landed = hitAt(LOGO.length - 1);
  let sx = 0, sy = 0;
  // tresenje kad slovo udari i kad pukne oblačić
  for (let i = 0; i <= LOGO.length; i++) {
    const hit = i < LOGO.length ? hitAt(i) : landed;
    const d = t - hit; if (d > 0 && d < .12) { const a = (i < LOGO.length ? 2 : 6) * (1 - d / .12); sx += Math.round((Math.random() * 2 - 1) * a); sy += Math.round((Math.random() * 2 - 1) * a); }
  }
  const pop = Math.min(1, Math.max(0, (t - landed) / .12)), rx = (lw / 2 + 14) * (.4 + .6 * pop), ry = (k * 5 / 2 + 14) * (.4 + .6 * pop);
  if (t > landed) {
    // brze linije iz centra (vrte se i dok tabla čeka)
    const n = 28, rot = now * .4;
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rot, r0 = lw * .45 + ((i * 17) % 20), r1 = Math.max(bw, bh);
      for (let r = r0; r < r1; r += 2) prect(b, cx + Math.cos(a) * r + sx, cy + Math.sin(a) * r * .6 + sy, 1, 1, i % 2 ? PAL.d : PAL.B);
    }
    // oblačić diše u koracima
    const br = pop < 1 ? 0 : Math.floor(now * 3) % 2;
    for (const [grow, c] of [[3, PAL.k], [2, PAL.o], [-1, PAL.y]]) {
      b.fillStyle = c; burstRows(cx + sx, cy + sy, rx + grow + br, ry + grow + br, 16, .28, .13, (x, y, w) => b.fillRect(x, y, w, 1));
    }
  }
  // žuto-crne trake uleću gore i dole kad pukne oblačić i klize
  if (t > landed) {
    const th = Math.max(4, k), q = Math.min(1, (t - landed) / .2), off = Math.round((1 - q) * th * 2), sh = Math.floor(now * 8) % 8;
    for (const [y0, dir] of [[-off, 1], [bh - th + off, -1]]) {
      prect(b, 0, y0, bw, th, PAL.y);
      for (let x = -16 + ((sh * dir * 2) % 16 + 16) % 16; x < bw + th; x += 16) for (let r = 0; r < th; r++) prect(b, x + r - th, y0 + r, 8, 1, PAL.k);
    }
  }
  // slova: padaju, udare (beli blesak + prašina), posle skakuću u talasu kao naslovi u meniju
  let x = cx - lw / 2;
  for (let i = 0; i < LOGO.length; i++) {
    const t0 = .25 + i * .09, q = Math.min(1, Math.max(0, (t - t0) / .12)), lx = x + (4 * k - k) / 2;
    if (t >= t0) {
      const hop = t > landed + .3 ? [0, -2, -1, 0, 0, 0, 0, 0][((Math.floor(now * 6 - i * .7) % 8) + 8) % 8] * Math.max(1, k >> 2) : 0;
      const y = cy - (k * 5 >> 1) - (1 - q) ** 2 * bh * .6 + hop, d = t - hitAt(i);
      bold(b, LOGO[i], lx + sx, y + sy, d >= 0 && d < .07 ? PAL.w : PAL.r, k, PAL.R);
      if (d >= 0 && d < .25) { const f = d / .25; // prašina levo i desno od slova
        for (let j = 0; j < 3; j++) { const px = (2 + j * 3 + f * 10) * Math.max(1, k >> 2); prect(b, lx + sx - px, cy + (k * 5 >> 1) + 1 - j - f * 4, 1, 1, PAL.s); prect(b, lx + sx + px, cy + (k * 5 >> 1) + 1 - j - f * 4, 1, 1, PAL.s); }
      }
    }
    x += 4 * k;
  }
  // slogan se otkuca ispod oblačića, sa crnom podlogom da se lepo čita
  const sk = Math.max(1, k >> 2) + 1, ty = Math.round(cy + ry * 1.28 + 12);
  if (t > landed + .2) {
    const nch = Math.min(TAG.length, Math.floor((t - landed - .2) * 60)), s = TAG.slice(0, nch), tw = textWidth(TAG, sk);
    prect(b, cx - tw / 2 - 3, ty - 3, tw + 6, 5 * sk + 6, PAL.k);
    btext(b, s, cx - tw / 2 + sk, ty + sk, PAL.B, sk); btext(b, s, cx - tw / 2, ty, PAL.b, sk);
    if (nch < TAG.length && Math.floor(now * 8) % 2) prect(b, cx - tw / 2 + nch * 4 * sk, ty, 3 * sk, 5 * sk, PAL.b);
  }
  // traka učitavanja: samo ako je tabla morala da stane i čeka
  if (load && load.held) drawLoadBar(b, cx, ty + 5 * sk + 12, Math.round(Math.min(lw * .8, bw * .6)), load, now, sk);
  // kraj: ekran se "zatvara" rešetkom
  const end = JUICE.boot - .35;
  if (t > end) { const f = (t - end) / .35, step = Math.max(1, Math.round(6 * (1 - f))); b.fillStyle = PAL.k; for (let y = 0; y < bh; y++) if (y % step === 0) b.fillRect(0, y, bw, 1); }
}

// Traka učitavanja na uvodnoj tabli: segmenti se pune u koracima (poslednji trepće belo), procenat desno,
// ispod šta se učitava. Kad čeka dozvolu za kameru: DOZVOLI KAMERU GORE trepće; posle ENTER: BEZ KAMERE.
function drawLoadBar(b, cx, y, w, L, now, s) {
  const n = 20, gap = 1, sw = Math.max(2, Math.floor((w - (n - 1) * gap) / n)), bw = n * sw + (n - 1) * gap, x0 = Math.round(cx - bw / 2), h = 3 * s;
  const on = Math.round(L.p * n), done = L.done, c = done ? PAL.g : PAL.y;
  prect(b, x0 - 3, y - 3, bw + 6, h + 6, PAL.k); prect(b, x0 - 2, y - 2, bw + 4, 1, PAL.d); prect(b, x0 - 2, y + h + 1, bw + 4, 1, PAL.d);
  prect(b, x0 - 2, y - 2, 1, h + 4, PAL.d); prect(b, x0 + bw + 1, y - 2, 1, h + 4, PAL.d);
  for (let i = 0; i < n; i++) {
    const lit = i < on, head = lit && i === on - 1 && !done && Math.floor(now * 6) % 2;
    prect(b, x0 + i * (sw + gap), y, sw, h, lit ? (head ? PAL.w : c) : PAL.d);
    if (lit) prect(b, x0 + i * (sw + gap), y, sw, 1, PAL.w); // svetla ivica gore
  }
  btext(b, Math.floor(L.p * 100) + '%', x0 + bw + 6, y + ((h - 5 * s) >> 1), c, s);
  const blink = Math.floor(now * 2) % 2;
  let msg = done ? 'SPREMNO' : L.msg ? L.msg + '.'.repeat(1 + Math.floor(now * 3) % 3) : '', mc = done ? PAL.g : PAL.S;
  if (!done && L.camAsk) { msg = 'DOZVOLI KAMERU GORE'; mc = blink ? PAL.y : PAL.o; }
  if (msg) btext(b, msg, cx, y + h + 4 + 2 * s, mc, s, 'center');
  if (!done && L.canSkip) btext(b, 'ENTER: BEZ KAMERE', cx, y + h + 4 + 9 * s, blink ? PAL.w : PAL.s, s, 'center');
}

// --- SUPERNOVA (stanje G.nova iz systems/super.js; t u stvarnim sekundama, punjenje traje ENERGY.charge) ---
// Pod igračem: ekran tamni, iskre se slivaju u igrača, prsten se skuplja, vatrena kugla raste iza njega.
// Iznad svega: beli pa žuti blic, rotirajući zraci, tri debela talasa, iskre, natpis SUPERNOVA! slovo po slovo.
const nrnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }; // isto u svakom frejmu
const NOVA_WORD = 'SUPERNOVA!';

// n i kMax: kartica nadogradnje (gfx/cardscenes.js) crta istu animaciju u maloj sceni sa svojim stanjem i manjim natpisom.
export function drawNovaUnder(b, bw, bh, toB, n = G.nova) {
  if (!n || n.t >= ENERGY.charge) return;
  const f = n.t / ENERGY.charge, [cx, cy0] = toB(n.x, n.y), cy = cy0 - 4;
  b.fillStyle = 'rgba(0,0,20,' + (f * .55).toFixed(2) + ')'; b.fillRect(0, 0, bw, bh);
  for (let i = 0; i < 48; i++) { // iskre teku ka centru, sa kratkim tragom
    const a = nrnd(i) * TAU + i, q = (f * 2 + nrnd(i + 50)) % 1, r = (1 - q) * (90 + nrnd(i + 7) * 60);
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .7, c = i % 3 ? PAL.y : i % 2 ? PAL.w : PAL.o;
    prect(b, x, y, 2, 2, c); prect(b, x + (cx - x) * .08, y + (cy - y) * .08, 1, 1, c);
  }
  const cr = Math.round((1 - f) * 50 / 3) * 3 + 8; // prsten se skuplja ka igraču
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU - n.t * 4; prect(b, cx + Math.cos(a) * cr, cy + Math.sin(a) * cr * .7, 2, 1, PAL.y); }
  const g = 5 + f * 10; // vatrena kugla iza igrača: narandžasta, žuta, bela
  for (const [r, c] of [[g + 3, PAL.o], [g + 1.5, PAL.y], [g * .6, PAL.w]]) {
    b.fillStyle = c;
    for (let yy = -r; yy <= r; yy++) { const hw = Math.round(Math.sqrt(r * r - yy * yy) * 1.3); b.fillRect(Math.round(cx - hw), Math.round(cy - 2 + yy * .8), hw * 2, 1); }
  }
}

export function drawNovaOver(b, bw, bh, toB, n = G.nova, kMax = 6) {
  if (!n) return;
  const [cx, cy0] = toB(n.x, n.y), cy = cy0 - 4, boom = n.t - ENERGY.charge;
  if (boom < 0) { if (Math.floor(n.t * (8 + n.t / ENERGY.charge * 20)) % 2 === 0) { b.fillStyle = 'rgba(255,255,255,.18)'; b.fillRect(0, 0, bw, bh); } return; }
  const big = Math.max(bw, bh);
  if (boom < .06) { b.fillStyle = PAL.w; b.fillRect(0, 0, bw, bh); return; } // beli blic preko svega
  if (boom < .12) { b.fillStyle = 'rgba(255,224,44,.6)'; b.fillRect(0, 0, bw, bh); }
  if (boom < .9) { // zraci svetla
    const L = 40 + boom * big * 1.4, fade = boom < .5 ? 1 : 1 - (boom - .5) / .4;
    b.globalAlpha = Math.max(0, fade) * .75;
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU + boom * 1.2, w = .07; b.fillStyle = i % 2 ? PAL.y : PAL.w;
      b.beginPath(); b.moveTo(cx, cy); b.lineTo(cx + Math.cos(a - w) * L, cy + Math.sin(a - w) * L * .7); b.lineTo(cx + Math.cos(a + w) * L, cy + Math.sin(a + w) * L * .7); b.fill();
    }
    b.globalAlpha = 1;
  }
  for (const [d, c, th] of [[0, PAL.w, 5], [.08, PAL.y, 4], [.16, PAL.o, 3]]) { // tri debela talasa u koracima
    const a0 = boom - d; if (a0 < 0 || a0 > .8) continue;
    const rr = Math.floor(a0 * big * 1.1 / 4) * 4, k = Math.max(24, rr | 0);
    for (let i = 0; i < k; i++) { const a = i / k * TAU; prect(b, cx + Math.cos(a) * rr - th / 2, cy + Math.sin(a) * rr * .7 - th / 2, th, th, c); }
  }
  if (boom < .3) { const g = Math.round((.3 - boom) * 90); prect(b, cx - g / 2, cy - g * .3, g, g * .6, PAL.w); } // jezgro se raspadne
  if (boom < .9) for (let i = 0; i < 50; i++) { // iskre na sve strane
    const a = nrnd(i + 200) * TAU, sp = 90 + nrnd(i + 300) * 200, r = sp * Math.min(boom, .7) - 40 * boom * boom;
    prect(b, cx + Math.cos(a) * r, cy + Math.sin(a) * r * .7, 2, 2, i % 4 ? PAL.y : PAL.w);
  }
  // SUPERNOVA! slova udaraju jedno po jedno, pa skakuću; pred kraj trepću i nestanu
  if (boom > .05 && boom < ENERGY.show - .1) {
    const k = Math.min(kMax, Math.max(3, Math.min(6, Math.floor(bw / 70)))) + (boom < .12 ? 1 : 0), x0 = Math.round(bw / 2 - textWidth(NOVA_WORD, k) / 2), y0 = Math.round(bh * .2);
    if (boom > ENERGY.show - .4 && Math.floor(boom * 16) % 2) return;
    [...NOVA_WORD].forEach((c, i) => {
      const a0 = boom - .05 - i * .03; if (a0 < 0) return;
      const dy = a0 < .05 ? -k * 3 : Math.floor(boom * 10 - i) % 5 === 0 ? -k : 0, x = x0 + i * 4 * k, col = a0 < .05 ? PAL.w : PAL.y;
      for (let o = 1; o <= Math.max(1, k >> 1); o++) btext(b, c, x + o, y0 + dy + o, PAL.R, k); // senka
      btext(b, c, x, y0 + dy, col, k);
    });
  }
}

// Puna energija (supernova spremna): sjaj na podu ispod igrača diše, iskre se dižu oko njega, a povremeno pucne mala munja.
// Crta se ispod igrača (gfx/render.js → drawPileAndPlayer). t = G.t.
export function drawReadyAura(b, px, py, Z, t) {
  const R = Math.max(10, Math.round(16 * Z)), pulse = Math.floor(t * 2.5) % 2;
  for (let yy = -R; yy <= R; yy++) { // sjaj na podu: elipsa, proređena šahovski
    const hw = Math.round(Math.sqrt(R * R - yy * yy) * 1.6), y = py + 4 + Math.round(yy * .45);
    for (let x = -hw; x <= hw; x++) if ((x + yy + (pulse ? 1 : 0)) & 1) prect(b, px + x, y, 1, 1, Math.abs(x) > hw - 3 ? PAL.b : PAL.B);
  }
  for (let i = 0; i < 16; i++) { // iskre se dižu
    const life = (t * .9 + nrnd(i + 5)) % 1, x = px + Math.round((nrnd(i) - .5) * R * 2.6), y = py + 6 - Math.round(life * R * 2.2);
    prect(b, x, y, 1, life < .5 ? 2 : 1, life < .3 ? PAL.w : i % 3 ? PAL.b : PAL.y);
  }
  const zap = Math.floor(t * 2.5); // mala munja 1 od 2.5 puta u sekundi, kratko
  if ((t * 2.5) % 1 < .25) {
    const a = nrnd(zap) * TAU; let x = px, y = py - 4;
    for (let k = 1; k <= 4; k++) { const nx = px + Math.cos(a) * R * 1.2 * k / 4 + (nrnd(zap + k) - .5) * 6, ny = py - 4 + Math.sin(a) * R * .8 * k / 4 + (nrnd(zap + k + 9) - .5) * 6;
      const n = Math.max(Math.abs(nx - x), Math.abs(ny - y)) | 0; for (let q = 0; q <= n; q++) prect(b, x + (nx - x) * q / (n || 1), y + (ny - y) * q / (n || 1), 1, 1, k === 4 ? PAL.w : PAL.b); x = nx; y = ny; }
  }
}
