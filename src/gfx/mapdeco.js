// Ukrasi mapa (data/maps.js → deco): motiv firme nacrtan na pod (bake) i animacije preko poda (anim).
// Sve koordinate su u pikselima pločice poda (320x256, sletna platforma u sredini, trake gore i dole).
//   bake(g, m)    jednom, na prefarbanu pločicu
//   anim(b, t, m) svaki frejm, za svaku vidljivu pločicu (pozivalac postavi transformaciju na pločicu); t = sekunde
import { pline } from './pixel.js';

const TAU = Math.PI * 2;
const STRIPES = [[3, 6], [249, 253]];            // redovi traka upozorenja
const SIDE = [[36, 96], [36, 160], [284, 96], [284, 160]]; // prazne bočne ploče (levo i desno od platforme)

// pixel luk (pun, bez rupa) od a0 do a1
function arc(g, cx, cy, R, c, a0 = 0, a1 = TAU, w = 1) {
  g.fillStyle = c;
  const n = Math.ceil(Math.abs(a1 - a0) * R * 1.6) + 1;
  for (let i = 0; i <= n; i++) {
    const a = a0 + (a1 - a0) * i / n;
    for (let k = 0; k < w; k++) g.fillRect(Math.round(cx + Math.cos(a) * (R + k)), Math.round(cy + Math.sin(a) * (R + k)), 1, 1);
  }
}
const px = (g, x, y, c, s = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), s, s); };

// tačka na izlomljenoj liniji pts, u = 0..1 po dužini
function along(pts, u) {
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  let d = u * L;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) { const k = d / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; }
    d -= seg[i];
  }
  return pts[pts.length - 1];
}

// svetlosni talas koji klizi preko traka (širina wd, brzina sp)
function sweep(b, t, c, wd, sp, alpha) {
  const x = ((t * sp) % 400) - 40;
  b.globalAlpha = alpha; b.fillStyle = c;
  for (const [y0, y1] of STRIPES) b.fillRect(Math.round(x), y0, wd, y1 - y0 + 1);
  b.globalAlpha = 1;
}

// --- OTP: trezor i zlatnici ---
const DIAL = { x: 160, y: 124, r: 20 };
const otp = {
  bake(g, m) {
    const c = m.stripe[0], l = m.ramp[4];
    g.globalAlpha = .7;
    arc(g, DIAL.x, DIAL.y, DIAL.r, c, 0, TAU, 2);                   // spoljni prsten trezora
    arc(g, DIAL.x, DIAL.y, DIAL.r - 7, c);                         // unutrašnji prsten
    for (let i = 0; i < 24; i++) {                                 // podeoci brojčanika
      const a = i / 24 * TAU, r0 = DIAL.r + 3, r1 = DIAL.r + (i % 6 ? 4 : 7);
      pline(g, DIAL.x + Math.cos(a) * r0, DIAL.y + Math.sin(a) * r0, DIAL.x + Math.cos(a) * r1, DIAL.y + Math.sin(a) * r1, i % 6 ? c : l);
    }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; px(g, DIAL.x + Math.cos(a) * (DIAL.r - 3) - 1, DIAL.y + Math.sin(a) * (DIAL.r - 3) - 1, l, 2); } // zavrtnji
    for (const [x, y] of SIDE) {                                   // zlatnici (naslagani)
      for (let k = 2; k >= 0; k--) { arc(g, x, y - k * 3, 6, '#000000', 0, TAU, 1); for (let r = 5; r >= 0; r--) arc(g, x, y - k * 3, r, r > 3 ? '#e0b030' : '#ffd84a'); }
      px(g, x - 1, y - 9, '#fff3b0', 2);
    }
    g.globalAlpha = 1;
  },
  anim(b, t, m) {
    // svetla tačka kruži oko trezora (kao kad se okreće šifra), sa repom
    for (let k = 0; k < 7; k++) {
      const a = t * 1.8 - k * .12;
      b.globalAlpha = 1 - k / 7;
      px(b, DIAL.x + Math.cos(a) * (DIAL.r + .5) - 1, DIAL.y + Math.sin(a) * (DIAL.r + .5) - 1, k ? m.stripe[0] : '#ffffff', 2);
    }
    b.globalAlpha = .25 + .2 * Math.sin(t * 2.2);                  // prsten "diše"
    arc(b, DIAL.x, DIAL.y, DIAL.r + 9, m.stripe[0]);
    b.globalAlpha = 1;
    SIDE.forEach(([x, y], i) => {                                  // zlatnici svetlucaju
      const s = Math.sin(t * 2.6 + i * 1.9);
      if (s > .82) { const k = s > .94 ? 3 : 2; b.fillStyle = '#ffffff'; b.fillRect(x + 3 - k, y - 9, 2 * k - 1, 1); b.fillRect(x + 2, y - 9 - k + 1, 1, 2 * k - 1); }
    });
    sweep(b, t, '#ffffff', 22, 90, .45);
  },
};

// --- Payten: beskontaktno plaćanje, čipovi i transakcije ---
const NFC = { x: 150, y: 124 };
const TRACES = SIDE.map(([x, y]) => { const dx = x < 160 ? 1 : -1; return [[x + dx * 12, y], [x + dx * 22, y], [x + dx * 22, y + (y < 128 ? -26 : 26)], [x + dx * 30, y + (y < 128 ? -26 : 26)]]; });
const payten = {
  bake(g, m) {
    const red = m.stripe[0], l = m.ramp[3];
    g.globalAlpha = .55;
    for (let i = 0; i < 4; i++) arc(g, NFC.x, NFC.y, 6 + i * 5, l, -.95, .95, 2); // lukovi beskontaktnog plaćanja (gase se, svetle u anim)
    px(g, NFC.x - 1, NFC.y - 1, red, 3);
    g.globalAlpha = .85;
    for (const [x, y] of SIDE) {                                   // čip kartice: zlatni kontakti sa tamnim prorezima
      g.fillStyle = '#000000'; g.fillRect(x - 12, y - 9, 25, 19);
      g.fillStyle = '#a8862e'; g.fillRect(x - 11, y - 8, 23, 17);
      g.fillStyle = '#e6c766'; g.fillRect(x - 10, y - 7, 21, 15);
      g.fillStyle = '#fff0a8'; g.fillRect(x - 10, y - 7, 21, 1);
      g.fillStyle = '#4a3810';
      g.fillRect(x - 10, y - 2, 21, 1); g.fillRect(x - 10, y + 3, 21, 1);   // vodoravni prorezi
      g.fillRect(x - 4, y - 7, 1, 15); g.fillRect(x + 4, y - 7, 1, 15);     // uspravni prorezi
      g.fillStyle = '#c9a54a'; g.fillRect(x - 3, y - 1, 7, 4);              // srednji kontakt
    }
    g.globalAlpha = .55;
    for (const tr of TRACES) for (let i = 1; i < tr.length; i++) pline(g, tr[i - 1][0], tr[i - 1][1], tr[i][0], tr[i][1], l); // strujne linije
    for (const tr of TRACES) { const [x, y] = tr[tr.length - 1]; px(g, x - 1, y - 1, l, 3); }
    g.globalAlpha = 1;
  },
  anim(b, t, m) {
    const red = m.stripe[0], n = Math.floor(t * 3.2) % 6;           // lukovi svetle redom, pa kratka pauza
    for (let i = 0; i < 4; i++) if (i < n) { b.globalAlpha = i === n - 1 ? 1 : .7; arc(b, NFC.x, NFC.y, 6 + i * 5, red, -.95, .95, 2); }
    b.globalAlpha = 1;
    TRACES.forEach((tr, i) => {                                    // impulsi transakcija putuju po linijama
      const u = (t * .55 + i * .27) % 1, [x, y] = along(tr, u);
      px(b, x - 1, y - 1, red, 3); px(b, x, y, '#ffffff', 1);
    });
    SIDE.forEach(([x, y], i) => { const s = Math.sin(t * 3 + i * 2.3); if (s > .85) { b.globalAlpha = (s - .85) * 6; b.fillStyle = '#ffffff'; b.fillRect(x - 10 + Math.round((s - .85) * 120), y - 7, 3, 15); b.globalAlpha = 1; } }); // odsjaj preko čipa
    sweep(b, t, red, 10, 160, .8);
    sweep(b, t + 1.2, '#ffffff', 4, 160, .7);
  },
};

// --- Neon hangar: osnovna mapa, arkadni neon (magenta, cijan, žuta) ---
const OCT = [[128, 52], [193, 52], [238, 97], [238, 160], [193, 205], [128, 205], [83, 160], [83, 97], [128, 52]]; // osmougao sletne platforme
const VENTS = [[24, 35], [264, 35], [24, 201], [264, 201]];        // rešetke u uglovima (gornji levi ugao, 32x20)
const NEON = ['#ff3cf0', '#2cf0ff', '#ffe02c', '#3cf04a'];
const neon = {
  bake(g) {
    g.globalAlpha = .55;
    for (let i = 1; i < OCT.length; i++) pline(g, OCT[i - 1][0], OCT[i - 1][1], OCT[i][0], OCT[i][1], '#5a2a9a'); // osmougao u ljubičastom
    g.globalAlpha = 1;
  },
  anim(b, t) {
    // dva svetla jure po osmouglu platforme (cijan i magenta), sa repom
    for (let j = 0; j < 2; j++) for (let k = 0; k < 10; k++) {
      const [x, y] = along(OCT, ((t * .22 + j * .5 - k * .006) % 1 + 1) % 1);
      b.globalAlpha = 1 - k / 10; px(b, x - 1, y - 1, k ? NEON[j] : '#ffffff', 2);
    }
    // krstić u sredini kuca
    const p = .5 + .5 * Math.sin(t * 4);
    b.globalAlpha = .35 + .5 * p; b.fillStyle = '#ff3cf0';
    b.fillRect(158, 122, 5, 1); b.fillRect(160, 120, 1, 5);
    arc(b, 160, 122, 10 + Math.round(p * 3), '#2cf0ff', 0, TAU, 1);
    // rešetke u uglovima svetle odozdo, svaka svojom bojom, kao da ispod radi motor
    VENTS.forEach(([x, y], i) => {
      const f = .25 + .25 * Math.sin(t * 3 + i * 1.7) + (Math.sin(t * 17 + i) > .93 ? .4 : 0);
      b.globalAlpha = f; b.fillStyle = NEON[i];
      for (let r = 3; r < 18; r += 3) b.fillRect(x + 2, y + r, 28, 1);
    });
    // lampice na bočnim zidovima pale se redom (talas odozgo nadole)
    for (let i = 0; i < 8; i++) {
      const on = (Math.floor(t * 8) - i) % 8 === 0 || (Math.floor(t * 8) - i) % 8 === 1;
      b.globalAlpha = on ? 1 : .3; b.fillStyle = on ? NEON[(i + Math.floor(t)) % 4] : '#2cf0ff';
      b.fillRect(4, 9 + i * 32, 4, 2); b.fillRect(311, 9 + i * 32, 4, 2);
    }
    b.globalAlpha = 1;
    sweep(b, t, '#ffffff', 16, 120, .5);
    sweep(b, t + 1.7, '#2cf0ff', 6, 120, .6);
  },
};

export const DECO = { otp, payten, neon };
