// Živ pod arene (preko pločica, ispod otpada): LED ćelije koje reaguju na igru.
//   - trag: ćelije ispod igrača zasvetle i polako se gase (boja kruži kroz dugu)
//   - ubistvo: talas kroz ćelije iz tačke gde je droid pao (jači i šareniji kako raste kombo)
//   - supernova: ogroman šareni talas preko cele arene
//   - kombo: ceo pod lagano "pulsira" u ritmu dok kombo traje
//   - van arene: zvezdano nebo sa paralaksom umesto ravne boje
// Brojevi su u FLOOR (config.js), boje u mapi (data/maps.js → fx). Sve se crta celim pikselima, bez zamućenja.
import { app, G, P, corpses } from '../core/state.js';
import { FLOOR, WORLD, RETRO } from '../config.js';

const lit = new Map();      // ključ ćelije → { t: vreme paljenja, c: boja }
const waves = [];           // talasi: { x, y, t, c: [boje], sp, life, w }
const seen = new WeakSet(); // leševi koji su već pokrenuli talas
let lastNova = null, lastT = 0;

const RAINBOW = ['#ff3cf0', '#ff2c2c', '#ff8a1c', '#ffe02c', '#3cf04a', '#2cf0ff', '#2c5cff'];
const pal = m => m.fx || RAINBOW;

// Ćelije su poravnate sa pločicom poda (sletna platforma u sredini), korak FLOOR.cell piksela igre.
const cellU = () => FLOOR.cell * RETRO.unitsPerPx; // u svetskim jedinicama

function light(cx, cy, c, t) { lit.set(cx + ',' + cy, { t, c, x: cx, y: cy }); }

// Prati igru (poziva se iz drawFloorFx, jednom po frejmu): novi leševi, supernova, korak igrača.
function track(t, m) {
  const C = pal(m), U = cellU();
  if (app.mode === 'play') {
    const cx = Math.floor(P.x / U), cy = Math.floor(P.y / U);
    light(cx, cy, C[Math.floor(t * FLOOR.trailHue) % C.length], t);
  }
  for (const c of corpses) if (!seen.has(c)) {
    seen.add(c);
    const k = Math.min(1, ((G.combo || 1) - 1) / 8); // 0 = prvo ubistvo, 1 = kombo 9+
    if (waves.length >= FLOOR.maxWaves) waves.shift(); // masovno ubijanje ne sme da zatrpa pod
    waves.push({ x: c.x, y: c.y, t, c: k > .5 ? C : [C[(G.kills || 0) % C.length]], sp: FLOOR.waveSpeed, life: FLOOR.waveLife * (1 + k), w: 1 + Math.round(k * 2) });
  }
  if (G.nova && G.nova.fired && lastNova !== G.nova) {
    lastNova = G.nova;
    waves.push({ x: G.nova.x, y: G.nova.y, t, c: C, sp: FLOOR.waveSpeed * 2.2, life: FLOOR.novaLife, w: 4 });
  }
  if (t - lastT > 1) lit.clear(); // posle pauze/menija ne pali stari trag odjednom
  lastT = t;
  for (const [k, v] of lit) if (t - v.t > FLOOR.trailLife) lit.delete(k);
  for (let i = waves.length - 1; i >= 0; i--) if (t - waves[i].t > waves[i].life) waves.splice(i, 1);
}

// Zvezde: dva sloja paralakse, ponavljaju se na 256x256 piksela. Crtaju se samo van arene.
const STARS = [];
for (let i = 0, s = 7; i < 90; i++) { s = (s * 16807) % 2147483647; const x = s % 256; s = (s * 16807) % 2147483647; const y = s % 256; s = (s * 16807) % 2147483647; STARS.push([x, y, s % 3, s % 17]); }

export function drawSpace(b, V, m, t) {
  const { bw, bh, ox, oy } = V;
  b.fillStyle = m.outside; b.fillRect(0, 0, bw, bh);
  const C = pal(m);
  for (let L = 0; L < 2; L++) {
    const par = L ? .5 : .25, sx = Math.round(ox * par), sy = Math.round(oy * par);
    for (const [x0, y0, kind, ph] of STARS) {
      if ((kind === 2) !== !!L) continue;
      const x = ((x0 + sx) % 256 + 256) % 256, y = ((y0 + sy) % 256 + 256) % 256;
      for (let X = x; X < bw; X += 256) for (let Y = y; Y < bh; Y += 256) {
        const tw = Math.sin(t * 2 + ph) > .6;
        b.fillStyle = L ? (tw ? '#ffffff' : C[ph % C.length]) : (tw ? '#8a8ab0' : '#3a3a5a');
        b.fillRect(X, Y, 1, 1);
        if (L && tw && ph % 3 === 0) { b.fillRect(X - 1, Y, 3, 1); b.fillRect(X, Y - 1, 1, 3); }
      }
    }
  }
}

// Crtanje: posle pločica poda, unutar isečka arene (pozivalac postavi clip).
export function drawFloorFx(b, V, m, t) {
  track(t, m);
  const { Z, ox, oy, bw, bh } = V, U = cellU(), s = U * Z, H = WORLD.half;
  if (s < 3) return; // previše sitno
  const gap = s >= 8 ? 1 : 0, C = pal(m);
  const cell = (cx, cy, c, a) => {
    if (Math.abs(cx * U) > H + U || Math.abs(cy * U) > H + U) return;
    const x = Math.round(cx * U * Z + ox), y = Math.round(cy * U * Z + oy);
    if (x > bw || y > bh || x + s < 0 || y + s < 0) return;
    b.globalAlpha = a; b.fillStyle = c;
    b.fillRect(x + gap, y + gap, Math.round((cx + 1) * U * Z + ox) - x - gap * 2, Math.round((cy + 1) * U * Z + oy) - y - gap * 2);
  };
  b.globalCompositeOperation = 'lighter';

  // kombo: ceo vidljiv pod treperi šahovski u ritmu (slabo, da ne smeta čitanju igre)
  const combo = G.combo || 0;
  if (app.mode === 'play' && combo >= 5) {
    const a = Math.min(FLOOR.comboMax, (combo - 4) * .01), beat = Math.floor(t * 4) % 2;
    const x0 = Math.floor(-ox / Z / U), y0 = Math.floor(-oy / Z / U), x1 = Math.ceil((bw - ox) / Z / U), y1 = Math.ceil((bh - oy) / Z / U);
    for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (((cx + cy * 3) & 3) === beat * 2) cell(cx, cy, C[((cx * 3 + cy * 5) & 0xffff) % C.length], a);
  }

  // talasi: prsten ćelija na udaljenosti r od centra
  for (const w of waves) {
    const age = t - w.t, r = age * w.sp, fade = 1 - age / w.life, rc = r / U;
    const cx0 = Math.floor(w.x / U), cy0 = Math.floor(w.y / U), R = Math.ceil(rc) + w.w;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const d = Math.hypot(dx, dy), k = rc - d;
      if (k < 0 || k > w.w) continue;
      cell(cx0 + dx, cy0 + dy, w.c[(Math.floor(d) + Math.floor(age * 8)) % w.c.length], fade * FLOOR.waveAlpha * (1 - k / (w.w + 1)));
    }
  }

  // trag igrača
  for (const v of lit.values()) cell(v.x, v.y, v.c, FLOOR.trailAlpha * (1 - (t - v.t) / FLOOR.trailLife));

  b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1;
}
