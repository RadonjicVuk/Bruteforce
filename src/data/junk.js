// Vrste otpada, od najlakšeg ka najtežem. Redosled je bitan (nosivost, drop tabele).
// Nova vrsta = novi objekat ovde sa draw(g, r[, varijanta]). Sprite se pravi automatski.
//   k: ključ  n: ime u igri  r: poluprečnik  m: masa  d: šteta  hp: koliko udaraca trpi na gomili
//   w: težina pojavljivanja  variants: (opciono) lista boja, pravi više spriteova
import { TAU } from '../util/math.js';
import { OUT, lg, rr } from '../util/canvas.js';

export const JUNK_TYPES = [
  { k: 'screw', n: 'šraf', r: 6, m: 1, d: 7, hp: 2, w: 30,
    draw(g, r) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = lg(g, r, '#eef0f3', '#737a84'); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.3; g.stroke(); g.strokeStyle = '#2b2f35'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-r * .55, 0); g.lineTo(r * .55, 0); g.moveTo(0, -r * .55); g.lineTo(0, r * .55); g.stroke(); } },

  { k: 'nail', n: 'ekser', r: 7, m: 1, d: 8, hp: 1, w: 26,
    draw(g, r) { g.strokeStyle = OUT; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.strokeStyle = '#c9cdd2'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#d6d9dd'; g.beginPath(); g.arc(-r, 0, 2.8, 0, TAU); g.fill(); g.lineWidth = 1; g.strokeStyle = OUT; g.stroke(); } },

  { k: 'bolt', n: 'navrtka', r: 7, m: 2, d: 10, hp: 3, w: 20,
    draw(g, r) { g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = lg(g, r, '#d5dae0', '#646b74'); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.3; g.stroke(); g.beginPath(); g.arc(0, 0, r * .45, 0, TAU); g.fillStyle = '#34383e'; g.fill(); } },

  { k: 'can', n: 'limenka', r: 9, m: 2, d: 9, hp: 2, w: 14,
    draw(g, r) { rr(g, -r * .65, -r * .95, r * 1.3, r * 1.9, 3); g.fillStyle = lg(g, r, '#ef5446', '#8a1b13'); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.4; g.stroke(); g.fillStyle = '#c9cdd2'; g.fillRect(-r * .65, -r * .95, r * 1.3, 2.2); g.fillRect(-r * .65, r * .95 - 2.2, r * 1.3, 2.2); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(-r * .65, -1, r * 1.3, 2.4); } },

  { k: 'gear', n: 'zupčanik', r: 11, m: 4, d: 15, hp: 4, w: 9,
    draw(g, r) { g.beginPath(); const n = 9; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, q = i % 2 ? r * .76 : r; g.lineTo(Math.cos(a - .12) * q, Math.sin(a - .12) * q); g.lineTo(Math.cos(a + .12) * q, Math.sin(a + .12) * q); } g.closePath(); g.fillStyle = lg(g, r, '#b9bfc7', '#545a62'); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.4; g.stroke(); g.beginPath(); g.arc(0, 0, r * .5, 0, TAU); g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke(); g.beginPath(); g.arc(0, 0, r * .26, 0, TAU); g.fillStyle = '#2b2f35'; g.fill(); } },

  { k: 'wrench', n: 'ključ', r: 13, m: 5, d: 18, hp: 4, w: 6,
    draw(g, r) { g.strokeStyle = OUT; g.lineWidth = 7; g.beginPath(); g.moveTo(-r * .4, 0); g.lineTo(r * .95, 0); g.stroke(); g.strokeStyle = '#c3c8ce'; g.lineWidth = 4.6; g.stroke(); g.beginPath(); g.arc(-r * .6, 0, r * .42, 0, TAU); g.fillStyle = '#c3c8ce'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); g.globalCompositeOperation = 'destination-out'; g.fillRect(-r * 1.1, -r * .15, r * .55, r * .3); g.globalCompositeOperation = 'source-over'; } },

  { k: 'pipe', n: 'cev', r: 15, m: 7, d: 20, hp: 5, w: 5,
    draw(g, r) { rr(g, -r * .95, -r * .28, r * 1.9, r * .56, 2); g.fillStyle = lg(g, r, '#9aa0a7', '#454a50'); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(196,98,45,.55)'; [[-.4, .05, 3], [.3, -.1, 2.4], [.65, .1, 2]].forEach(([x, y, s]) => { g.beginPath(); g.arc(x * r, y * r, s, 0, TAU); g.fill(); }); g.fillStyle = '#2f3338'; g.fillRect(-r * .95, -r * .28, 3, r * .56); g.fillRect(r * .95 - 3, -r * .28, 3, r * .56); } },

  { k: 'barrel', n: 'bure', r: 18, m: 12, d: 26, hp: 7, w: 3,
    draw(g, r) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fillStyle = lg(g, r, '#f6bd3b', '#9c5a0a'); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.8; g.stroke(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.4; [.72, .45].forEach(k => { g.beginPath(); g.arc(0, 0, r * k, 0, TAU); g.stroke(); }); g.fillStyle = '#2b2f35'; g.beginPath(); g.arc(r * .45, -r * .2, 2.6, 0, TAU); g.fill(); } },

  { k: 'cart', n: 'kolica', r: 24, m: 25, d: 40, hp: 10, w: 1.1,
    draw(g, r) { const w = r * 1.7, h = r * 1.2; rr(g, -w / 2, -h / 2, w, h, 4); g.fillStyle = 'rgba(180,188,198,.28)'; g.fill(); g.strokeStyle = OUT; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#cfd4da'; g.lineWidth = 2.2; g.stroke(); g.lineWidth = .9; g.strokeStyle = 'rgba(207,212,218,.7)'; g.beginPath(); for (let x = -w / 2 + 6; x < w / 2; x += 6) { g.moveTo(x, -h / 2); g.lineTo(x, h / 2); } for (let y = -h / 2 + 6; y < h / 2; y += 6) { g.moveTo(-w / 2, y); g.lineTo(w / 2, y); } g.stroke(); g.strokeStyle = '#d8392b'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-w / 2 - 4, -h / 2 + 2); g.lineTo(-w / 2 - 4, h / 2 - 2); g.stroke(); g.fillStyle = '#1a1a1a'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { g.beginPath(); g.arc(a * (w / 2 - 4), b * (h / 2 + 1), 2.6, 0, TAU); g.fill(); }); } },

  { k: 'car', n: 'auto', r: 40, m: 60, d: 75, hp: 18, w: .35,
    variants: ['#2f7fd1', '#d6452f', '#e2b22c', '#3f9a59', '#d9dde2'],
    draw(g, r, col) { const L = r * 1.9, Wd = r * 1.0; g.fillStyle = '#111'; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => g.fillRect(a * L * .3 - 5, b * Wd / 2 - (b < 0 ? 3 : 0) - (b < 0 ? 0 : 3), 10, 3)); rr(g, -L / 2, -Wd / 2, L, Wd, 9); g.fillStyle = lg(g, r, col, '#1b1b1f'); g.fill(); rr(g, -L / 2, -Wd / 2, L, Wd, 9); g.fillStyle = col; g.globalAlpha = .65; g.fill(); g.globalAlpha = 1; g.strokeStyle = OUT; g.lineWidth = 2.4; g.stroke(); g.fillStyle = '#24303b'; g.beginPath(); g.moveTo(L * .12, -Wd * .38); g.lineTo(L * .3, -Wd * .42); g.lineTo(L * .3, Wd * .42); g.lineTo(L * .12, Wd * .38); g.closePath(); g.fill(); g.fillRect(-L * .36, -Wd * .34, L * .1, Wd * .68); rr(g, -L * .24, -Wd * .36, L * .34, Wd * .72, 5); g.fillStyle = 'rgba(255,255,255,.14)'; g.fill(); g.fillStyle = '#ffe58a'; g.fillRect(L / 2 - 4, -Wd * .4, 3, 7); g.fillRect(L / 2 - 4, Wd * .4 - 7, 3, 7); g.fillStyle = '#b8261b'; g.fillRect(-L / 2 + 1, -Wd * .4, 3, 6); g.fillRect(-L / 2 + 1, Wd * .4 - 6, 3, 6); } },
];

export const junkIndex = k => JUNK_TYPES.findIndex(t => t.k === k);
export const junkType = k => JUNK_TYPES[junkIndex(k)];
