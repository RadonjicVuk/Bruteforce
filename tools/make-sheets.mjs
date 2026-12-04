// Pravi ORIGINALNE placeholder sprite sheetove u assets/sprites/ iz pixel mreža iz igre.
// Pokretanje: node tools/make-sheets.mjs   (bez zavisnosti, PNG se piše ručno)
// Raspored svakog sheeta (redovi): 0 idle, 1 walk, 2 attack, 3 hit, 4 death. Mere frejma su u src/data/sheets.js.
// Kad nacrtaš pravi sheet, samo ga sačuvaj preko ovog fajla pod istim imenom (ili promeni config).
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { PAL } from '../src/data/palette.js';
import { PLAYER_ART } from '../src/data/player.js';
import { ENEMIES } from '../src/data/enemies.js';
import { SHEETS, SHEET_DIR } from '../src/data/sheets.js';

const mirror = rows => rows.map(r => r + [...r.slice(0, -1)].reverse().join(''));
const altOf = (rows, alt) => alt ? rows.slice(0, rows.length - alt.length).concat(alt) : rows;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];

// --- frejmovi kao nizovi stringova ---
const shift = (rows, dx, dy) => rows.map((_, y) => { const r = rows[y - dy] || ''; return (dx > 0 ? '.'.repeat(dx) + r : r.slice(-dx)); });
const recolor = (rows, fn) => rows.map((r, y) => [...r].map((c, x) => (c === '.' ? '.' : fn(c, x, y))).join(''));
const HOT = { r: 'y', R: 'r', b: 'w', B: 'b', g: 'y', o: 'y', y: 'w', S: 's', s: 'w', n: 'o', N: 'n', d: 'S', p: 'w' };

function strip(base, alt) {
  const A = base, B = alt;
  return [
    [shift(A, 1, 0), shift(A, 1, 1)],                                                        // idle: diše
    [shift(A, 1, 0), shift(B, 1, 0)],                                                        // walk: koraci
    [shift(recolor(A, c => HOT[c] || c), 2, 0), shift(A, 1, 0)],                              // attack: zablista i trzne napred
    [shift(recolor(A, (c, x, y) => ((x + y) % 2 ? 'w' : 'r')), 1, 0)],                       // hit: belo-crveni šah
    [0, 1, 2, 3].map(k => shift(recolor(A, (c, x, y) => {                                     // death: raspada se u iskre
      const h = (x * 7 + y * 13) % 4;
      if (k === 0) return h ? HOT[c] || c : 'w';
      if (k === 1) return h < 2 ? '.' : 'o';
      if (k === 2) return h < 3 ? '.' : 'y';
      return h < 3 || (x + y) % 3 ? '.' : 'd';
    }), 1, k)),
  ];
}

function png(w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function writeSheet(role, base, alt) {
  const cfg = SHEETS[role], [fw, fh] = cfg.frame, rows = strip(base, alt);
  const cols = Math.max(...Object.values(cfg.anims).map(a => a.frames)), W = fw * cols, H = fh * rows.length;
  const px = Buffer.alloc(W * H * 4);
  const ox = Math.floor((fw - 1 - Math.max(...base.map(r => r.length))) / 2), oy = Math.floor((fh - 1 - base.length) / 2);
  rows.forEach((frames, ry) => frames.forEach((fr, fx) => fr.forEach((line, y) => [...line].forEach((c, x) => {
    const X = fx * fw + ox + x, Y = ry * fh + oy + y;
    if (c === '.' || c === ' ' || X < fx * fw || X >= (fx + 1) * fw || Y < ry * fh || Y >= (ry + 1) * fh) return;
    const [r, g, b, a] = hex(PAL[c] || '#ff00ff'), i = (Y * W + X) * 4;
    px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
  }))));
  mkdirSync(SHEET_DIR, { recursive: true });
  writeFileSync(SHEET_DIR + cfg.file, png(W, H, px));
  console.log(role.padEnd(14), cfg.file, W + 'x' + H);
}

writeSheet('player', PLAYER_ART.rows, altOf(PLAYER_ART.rows, PLAYER_ART.alt));
for (const [k, t] of Object.entries(ENEMIES)) {
  if (!t.role || !SHEETS[t.role]) continue;
  const sp = t.sprite, ex = r => (sp.mirror !== false ? mirror(r) : r);
  writeSheet(t.role, ex(sp.rows), ex(altOf(sp.rows, sp.alt)));
}
