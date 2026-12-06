// Arkadni HUD u baferu niske rezolucije, bitmap fontom 3x5 (gfx/font.js).
import { G, P, pile, enemies, hand } from '../core/state.js';
import { ENERGY, JUICE, RETRO } from '../config.js';
import { GESTURES } from '../data/gestures.js';
import { PAL } from '../data/palette.js';
import { prect } from './pixel.js';
import { btext, textWidth } from './font.js';
import { FIST, PALM, handCanvas } from './hands.js';
import { isGun } from '../systems/blaster.js';

const pad = 4;

// Male pixel ikonice za HUD (slova su boje iz palete, '.' je providno).
const HEART = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', 'Rrrrrrr', '.RrrrR.', '..RrR..', '...R...'];
// slomljeno srce (nisko zdravlje): pukotina cik-cak po sredini, polovine malo razmaknute
const HEART_BROKEN = ['.rr..rr.', 'rwr.rrrr', 'rrrr.rrr', 'Rrr.rrrr', '.Rrr.rR.', '..R.rR..', '....R...'];
const BOLT = ['..yyy', '.yyy.', 'yyyy.', '.yyyy', '..yy.', '.yy..', 'yy...'];
const GEAR = ['..s.s..', '.sssss.', 'ssSSSss', '.sS.Ss.', 'ssSSSss', '.sssss.', '..s.s..'];
function icon(b, rows, x, y, swap) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch !== '.') prect(b, x + i, y + j, 1, 1, (swap && swap[ch]) || PAL[ch]); } });
}
// Tekst gde svako slovo ima svoj pomak po y (dy(i) u pikselima), za slova koja skakuću.
function waveText(b, txt, x, y, col, k, dy, shadow) {
  [...String(txt).toUpperCase()].forEach((c, i) => btext(b, c, x + i * 4 * k, y + dy(i), col, k, 'left', shadow));
}
// Oznaka LVL UP posle talasa: strelica + natpis u boji reda (zdravlje crveno, energija žuto, gomila zeleno), poskakuje, pred kraj trepće. lu = sekunde od kraja talasa.
function lvlUp(b, x, y, lu, c = PAL.g, sh = PAL.G) {
  if (lu > 2.1 && Math.floor(lu * 8) % 2) return;
  y -= lu < .12 ? 3 : Math.floor(lu * 3) % 2;
  ['..g..', '.ggg.', 'ggggg', '.ggg.', '.ggg.'].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') prect(b, x + i, y + j, 1, 1, c); });
  btext(b, 'LVL UP', x + 7, y, lu < .12 ? PAL.w : c, 1, 'left', sh);
}
const EB = { n: 0, popI: -1, popT: -9, full: false, fullT: -9 }; // stanje trake energije za bljesak segmenata
const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');

// LVL UP oznake: drawStats ih samo zapamti (u koordinatama statistika), a crtaju se u običnom HUD-u, sitnije od statistika.
const LVL = [];
// f = koliko je HUD piksela jedan piksel statistika; oznaka je centrirana po visini reda.
// Zdravlje i energija: oznaka sedi na desnom kraju trake; gomila: posle broja.
export function drawLvlMarks(b, f) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const w = 7 + textWidth('LVL UP');
  for (const [x, y, lu, c, sh, onBar] of LVL) { // onBar: preko kraja trake (desno poravnato, crna podloga), da ne udari u natpise na sredini
    const X = onBar ? Math.round(x * f) - w - 1 : Math.round(x * f), Y = Math.round((y + 2.5) * f - 2.5);
    if (onBar && !(lu > 2.1 && Math.floor(lu * 8) % 2)) prect(b, X - 2, Y - 2, w + 3, 9, PAL.k);
    lvlUp(b, X, Y, lu, c, sh);
  }
}
// Levo gore: statistike. Crtaju se u svoj mali bafer koji render.js uvećava jače od ostatka HUD-a (RETRO.statScale), celim brojem piksela.
export function drawStats(b) {
  b.setTransform(1, 0, 0, 1, 0, 0); LVL.length = 0;
  // levo gore: srce + traka zdravlja, munja + traka energije, zupčanik + broj predmeta na gomili (bez brojki i natpisa)
  const segs = 16, bx = pad + 10, filled = Math.ceil(segs * Math.max(0, P.hp / P.mhp)), low = P.hp / P.mhp < .3 && Math.floor(G.t * 3.5) % 2;
  // posle talasa sve tri statistike (zdravlje, energija, gomila) dobiju LVL UP: ikonica bljesne, pored iskoči oznaka u boji reda
  const lu = G.t - G.lvlUpAt, lvl = lu >= 0 && lu < 2.6, lvlBlink = lvl && Math.floor(lu * 4) % 2;
  // srce kuca (2 koraka), brže kad je zdravlje nisko; segmenti imaju svetliju gornju ivicu
  const beat = Math.floor(G.t * (P.hp / P.mhp < .3 ? 6 : 2.4)) % 2;
  const broken = P.hp / P.mhp < .3; // nisko zdravlje: srce je slomljeno (i dalje kuca), traka trepće tamnije
  icon(b, broken ? HEART_BROKEN : HEART, pad - beat - (broken ? 1 : 0), pad - 1 - beat, lvlBlink ? { r: PAL.w } : null);
  for (let i = 0; i < segs; i++) { const on = i < filled; prect(b, bx + i * 3, pad, 2, 5, on ? (low ? PAL.R : PAL.r) : PAL.d); if (on) prect(b, bx + i * 3, pad, 2, 1, low ? PAL.r : '#ff8a7a'); }
  if (G.god) btext(b, 'GOD', bx + 4 + segs * 3, pad, PAL.b);
  else if (lvl) LVL.push([bx + segs * 3, pad, lu, PAL.r, PAL.R, true]);
  // energija za super moć: svaki novi segment bljesne belo; kad se napuni, traka blesne cela i zadrhti,
  // pa dok je puna: okvir oko trake pulsira, beli sjaj trči kroz nju, iskre se dižu iz nje, munja poskakuje
  const ef = Math.min(1, G.energy / ENERGY.max), full = ef >= 1, blink = full && Math.floor(G.t * 3) % 2;
  const nSeg = Math.floor(segs * ef);
  if (nSeg > EB.n) { EB.popI = nSeg - 1; EB.popT = G.t; }
  if (full && !EB.full) EB.fullT = G.t;
  EB.n = nSeg; EB.full = full;
  const since = G.t - EB.fullT, burst = full && since < .35, ey = pad + 8;
  const jx = burst ? (Math.floor(G.t * 40) % 3) - 1 : 0, jy = burst ? (Math.floor(G.t * 33) % 3) - 1 : 0;
  // munja stalno ima malu animaciju kao srce: trzne gore u ritmu (pola takta posle srca) i povremeno kratko blesne kao varnica
  const zap = Math.floor(G.t * 2.4 + .5) % 2, spark = G.t % 1.7 < .07;
  const hop = full ? (Math.floor(G.t * 3) % 2 ? -1 : 0) : -zap;
  icon(b, BOLT, pad + 1 + jx + (full ? 0 : -zap), pad + 7 + jy + hop, blink || burst || spark ? { y: PAL.w } : lvlBlink ? { y: PAL.w } : null);
  if (full) { // okvir od crtica koje stalno putuju oko trake (kao okviri tabli u css/juice-ui.css)
    const x0 = bx - 2 + jx, y0 = ey - 2 + jy, w = segs * 3 + 3, h = 9, per = 2 * (w + h - 2), off = Math.floor(G.t * 12);
    for (let q = 0; q < per; q++) {
      const x = q < w ? x0 + q : q < w + h - 1 ? x0 + w - 1 : q < 2 * w + h - 2 ? x0 + w - 1 - (q - w - h + 2) : x0, y = q < w ? y0 : q < w + h - 1 ? y0 + q - w + 1 : q < 2 * w + h - 2 ? y0 + h - 1 : y0 + h - 1 - (q - 2 * w - h + 3);
      const m = (q - off + per * 9) % 6; if (m < 3) prect(b, x, y, 1, 1, burst ? PAL.w : m === 0 ? PAL.w : PAL.b);
    }
    // sitne strujice: kratka cik-cak munja preskoči preko trake nekoliko puta u sekundi
    const z = Math.floor(G.t * 7), zt = (G.t * 7) % 1;
    if (zt < .5) { const r = q => { const v = Math.sin((z * 7 + q) * 127.1) * 43758.5; return v - Math.floor(v); };
      let x = x0 + 2 + Math.floor(r(1) * (w - 12)), y = y0 + (r(2) < .5 ? 0 : h - 1);
      for (let k = 0; k < 5; k++) { const nx = x + 1 + Math.floor(r(k + 3) * 3), ny = Math.max(y0 - 2, Math.min(y0 + h + 1, y + (y <= y0 + 1 ? 1 : -1) * (1 + Math.floor(r(k + 9) * 3)))); prect(b, x, Math.min(y, ny), 1, Math.abs(ny - y) + 1, k % 2 ? PAL.w : PAL.y); x = nx; y = ny; }
    }
  }
  const run = Math.floor(G.t * 18) % (segs + 6);
  for (let i = 0; i < segs; i++) {
    const on = i < nSeg, pop = i === EB.popI && G.t - EB.popT < .15;
    const c = !on ? PAL.d : burst || pop ? PAL.w : full && Math.abs(i - run) < 2 ? PAL.w : PAL.b;
    prect(b, bx + i * 3 + jx, ey + jy - (pop ? 1 : 0), 2, 5 + (pop ? 1 : 0), c);
    if (on && c === PAL.b) prect(b, bx + i * 3 + jx, ey + jy, 2, 1, '#a8faff'); // svetlija gornja ivica
  }
  if (full) for (let i = 0; i < 8; i++) { // iskre se dižu iz trake
    const life = (G.t * 1.2 + i * .37) % 1, x = bx + ((i * 23 + Math.floor(G.t * 1.2 + i * .37) * 11) % (segs * 3)), y = ey - 1 - Math.round(life * 7);
    prect(b, x, y, 1, 1, life < .4 ? PAL.w : i % 2 ? PAL.b : PAL.y);
  }
  const superTxt = hand.on ? 'DVE PESNICE!' : 'Q: SUPER!';
  if (full) waveText(b, superTxt, bx + 5 + segs * 3 + jx, ey + jy, blink ? PAL.w : PAL.b, 1, i => Math.floor(G.t * 6 + i) % 4 === 0 ? -1 : 0);
  if (lvl) LVL.push([bx + segs * 3, ey, lu, PAL.y, PAL.o, true]);
  // gomila: samo koliko predmeta nosiš (od koliko može), crveno kad je puna
  // gomila posle talasa raste (+komad, +nosivost): zupčanik i broj bljesnu zeleno, pored LVL UP
  icon(b, GEAR, pad, pad + 16 - (lvlBlink ? 1 : 0), lvlBlink ? { s: PAL.g, S: PAL.G } : null);
  const ct = pile.length + '/' + G.capN;
  btext(b, ct, bx, pad + 17, lvlBlink ? PAL.g : pile.length >= G.capN ? PAL.r : PAL.w);
  if (lvl) LVL.push([bx + textWidth(ct) + 5, pad + 17, lu, PAL.g, PAL.G]);
}

export function drawHud(b, bw, bh) {
  b.setTransform(1, 0, 0, 1, 0, 0);
  const narrow = bw < 260;


  // sredina: talas
  { const k = narrow ? 1 : 2, txt = 'TALAS ' + G.wave; // slova povremeno poskoče u talasu
    waveText(b, txt, bw / 2 - textWidth(txt, k) / 2, pad, PAL.w, k, i => Math.floor(G.t * 5 - i) % 8 === 0 ? -1 : 0, PAL.R); }
  if (G.wState === 'fight') btext(b, 'NEPRIJATELJA ' + (enemies.length + G.toSpawn), bw / 2, pad + (narrow ? 8 : 13), PAL.S, 1, 'center');

  // desno: vreme i ubistva
  btext(b, clock(Math.floor(G.t)), bw - pad, pad, PAL.w, 1, 'right');
  btext(b, 'UBIJENO ' + G.kills, bw - pad, pad + 8, PAL.S, 1, 'right');
  // kombo: uzastopna ubistva; brojka "iskoči" pri svakom novom ubistvu, traka pokazuje koliko još traje niz
  if (G.combo >= JUICE.comboMin) {
    const pop = G.comboPop > .15 ? 2 : 1, y = pad + 17;
    btext(b, 'KOMBO', bw - pad - textWidth('X' + G.combo, 2) - 3, y + 5, PAL.o, 1, 'right');
    const j = pop > 1 ? (Math.floor(G.t * 60) % 3) - 1 : 0; // iskoči i zadrhti pri novom ubistvu
    btext(b, 'X' + G.combo, bw - pad + j, y + (pop > 1 ? -2 : 0), pop > 1 ? PAL.w : PAL.y, 2, 'right', PAL.R);
    const w = 30, f = Math.max(0, G.comboT / JUICE.comboWindow);
    prect(b, bw - pad - w, y + 12, w, 1, PAL.d); prect(b, bw - pad - w, y + 12, w * f, 1, PAL.o);
  }

  // bos
  const boss = enemies.find(e => e.t.boss);
  if (boss) {
    const w = Math.round(Math.min(160, bw * .5)), x = Math.round(bw / 2 - w / 2), y = pad + 22;
    prect(b, x, y, w, 3, PAL.R); prect(b, x, y, w * Math.max(0, boss.hp / boss.mhp), 3, PAL.r);
    if (!boss.t.rival) btext(b, boss.t.name || 'BOS', bw / 2, y + 6, PAL.o, 1, 'center'); // rivalski magnet: samo traka, bez natpisa
  }

  // veliki natpis, treperi pred kraj
  if (G.ban) {
    const bn = G.ban, k = textWidth(bn.txt, 3) < bw - 8 ? 3 : 2;
    if (!(bn.t < .4 && Math.floor(bn.t * 16) % 2)) btext(b, bn.txt, bw / 2, Math.round(bh * .3), bn.col, k, 'center', PAL.d);
  }
}

// Mali prozor u donjem desnom uglu: umesto snimka kamere tu su dve pixel rukavice koje ponavljaju
// položaj i oblik tvojih ruku (pesnica, otvoren dlan, broj prstiju).
const GW = 16, GH = 19; // veličina rukavice (gfx/hands.js)
function gloveOf(q) {
  if (isGun(q)) return handCanvas(1, 'r', true); // pištolj (blaster): kažiprst napred, palac gore, crvena manžetna
  if (q.fist) return FIST('b');
  if (q.open) return PALM('y');
  return handCanvas(q.up.slice(1).filter(Boolean).length, 'S', q.up[0]); // između: tačno ispruženi prsti
}
// Kad kamera nije uključena: kratka poruka dole desno (F: KAMERA, UČITAVAM, NEMA KAMERE).
export function drawHandPreview(b, bw, bh) {
  if (hand.on) return;
  b.setTransform(1, 0, 0, 1, 0, 0);
  btext(b, hand.status || 'F: KAMERA', bw - pad, bh - 9, hand.status ? PAL.o : PAL.d, 1, 'right');
}

// Prozor sa rukavicama: crta se u glavnom baferu (ne u HUD-u), pa su rukavice upola manje od HUD ikonica.
// Samo prikaz: igra čita pokrete direktno iz kamere (core/hand.js), rukavice samo pokazuju šta je pročitano.
export function drawHandGloves(b, bw, bh) {
  if (!hand.on) return;
  b.setTransform(1, 0, 0, 1, 0, 0);
  const hs = RETRO.hudScale, w = 96, h = 60, x = bw - w - pad * hs, y = bh - h - pad * hs;
  b.globalAlpha = .55; prect(b, x, y, w, h, PAL.k); b.globalAlpha = 1;
  prect(b, x - 1, y - 1, w + 2, 1, PAL.B); prect(b, x - 1, y + h, w + 2, 1, PAL.B);
  prect(b, x - 1, y, 1, h, PAL.B); prect(b, x + w, y, 1, h, PAL.B);
  // centar rukavice prati centar šake (hand.js već daje ogledalo, x 0..1 kako ih igrač vidi)
  const at = q => [Math.round(x + GW / 2 + q.x * (w - GW)), Math.round(y + GH / 2 + q.y * (h - GH))];
  // kod kretanja crvene tačkice od dlana ka pesnici
  const f = hand.hands.find(q => q.fist) || hand.hands.find(isGun), o = hand.hands.find(q => q.open);
  if (hand.gesture === 'move' && f && o) {
    const [ox, oy] = at(o), [fx, fy] = at(f);
    for (let i = 1; i < 6; i++) prect(b, ox + (fx - ox) * i / 6, oy + (fy - oy) * i / 6, 1, 1, PAL.r);
  }
  for (const q of hand.hands) {
    const [cx, cy] = at(q), img = gloveOf(q);
    // palčevi gledaju ka sredini: leva rukavica je ogledalo crteža
    if (q.slot === 0) { b.setTransform(-1, 0, 0, 1, cx + GW / 2, cy - GH / 2); b.drawImage(img, 0, 0); b.setTransform(1, 0, 0, 1, 0, 0); }
    else b.drawImage(img, cx - GW / 2, cy - GH / 2);
  }
}
