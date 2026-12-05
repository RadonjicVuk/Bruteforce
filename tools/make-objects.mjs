// Pravi PNG-ove za dodatne predmete za bacanje (assets/objects/), u stilu postojećih: plavi čelik,
// tamni obris, svetlo odozgo levo. Pokreni: node tools/make-objects.mjs
// Novi predmet = nova funkcija u ART + unos u src/data/junk.js.
import zlib from 'node:zlib';
import { writeFileSync } from 'node:fs';

const OUT = new URL('../assets/objects/', import.meta.url);
const C = {
  O: '#0c1630', // obris
  d: '#152c59', 1: '#203e78', 2: '#395c98', 3: '#6a94ce', 4: '#a9c2df', 5: '#d6e4f2',
  r: '#7a1c14', R: '#c8321c', o: '#ff8a1c', y: '#ffe02c', k: '#1a1a24',
  c: '#1c566d', b: '#66d9ea', B: '#d2fcff',
};

function grid(w, h) {
  const px = Array.from({ length: h }, () => Array(w).fill(null));
  const g = {
    w, h, px,
    set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) px[y][x] = c; },
    get(x, y) { return x >= 0 && y >= 0 && x < w && y < h ? px[y][x] : null; },
    rect(x0, y0, rw, rh, c) { for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) g.set(x, y, typeof c === 'function' ? c(x, y) : c); },
    // disk sa senčenjem: shade(nx, ny) dobija normalu u -1..1
    disc(cx, cy, r, c) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy <= r * r) g.set(x, y, typeof c === 'function' ? c(dx / r, dy / r) : c); } },
    clear(cx, cy, r) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) px[y][x] = 'X'; },
    // obris: providan piksel uz popunjen postaje O; 'X' (rupa) se na kraju briše
    outline() {
      const add = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!px[y][x] || px[y][x] === 'X')
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const q = g.get(x + a, y + b); return q && q !== 'X' && q !== 'O'; })) add.push([x, y]);
      for (const [x, y] of add) px[y][x] = 'O';
      for (const row of px) for (let x = 0; x < w; x++) if (row[x] === 'X') row[x] = null;
    },
  };
  return g;
}

// svetlo odozgo levo: -1 (senka) .. 1 (odsjaj)
const lit = (nx, ny) => -(nx * .6 + ny * .8);
const steel = l => l > .55 ? '4' : l > .15 ? '3' : l > -.3 ? '2' : '1';

const ART = {
  gear() { // zupčanik sa 8 zubaca i rupom u sredini
    const g = grid(19, 19), c = 9;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      for (let r = 6; r <= 8.4; r += .5) for (let s = -1.2; s <= 1.2; s += .5) {
        const x = c + Math.cos(a) * r - Math.sin(a) * s, y = c + Math.sin(a) * r + Math.cos(a) * s;
        g.set(x, y, steel(lit(Math.cos(a), Math.sin(a))));
      }
    }
    g.disc(c, c, 6.4, (nx, ny) => steel(lit(nx, ny)));
    g.disc(c, c, 3.6, (nx, ny) => steel(lit(-nx, -ny) - .3)); // udubljen prsten
    g.clear(c, c, 1.6);
    g.outline();
    return g;
  },
  pipe() { // cev sa prirubnicama na krajevima
    const g = grid(27, 9);
    g.rect(2, 2, 23, 5, (x, y) => ['4', '3', '3', '2', '1'][y - 2]);
    for (const x0 of [0, 23]) g.rect(x0, 1, 4, 7, (x, y) => (y === 1 ? '4' : y >= 6 ? '1' : x === x0 ? '3' : '2'));
    g.rect(11, 2, 1, 5, 'd'); g.rect(16, 2, 1, 5, 'd'); // šavovi
    g.outline();
    return g;
  },
  canister() { // crveni kanister goriva sa žuto-crnom trakom: eksplodira kad udari
    const g = grid(15, 21);
    g.rect(1, 4, 13, 16, (x, y) => (x <= 2 ? 'o' : x >= 12 ? 'r' : 'R'));
    g.rect(1, 3, 13, 1, 'r'); g.rect(1, 19, 13, 1, 'r');
    g.rect(1, 10, 13, 4, (x, y) => ((x + y) % 4 < 2 ? 'y' : 'k')); // traka upozorenja
    g.rect(4, 0, 4, 3, (x, y) => (y === 0 ? '4' : '2')); g.rect(9, 1, 3, 2, '1'); // čep i ručka
    g.rect(3, 5, 1, 4, 'y'); // odsjaj
    g.outline();
    return g;
  },
  engine() { // težak motor: rebra za hlađenje i cijan jezgro
    const g = grid(29, 21);
    g.rect(1, 4, 27, 15, (x, y) => (y <= 5 ? '3' : y >= 16 ? '1' : '2'));
    for (let x = 3; x < 27; x += 3) g.rect(x, 2, 2, 3, (xx, y) => (y === 2 ? '4' : '3')); // rebra
    g.rect(2, 7, 7, 9, (x, y) => (x % 2 ? 'd' : '1')); // rešetka
    g.disc(17.5, 11.5, 5, (nx, ny) => steel(lit(nx, ny) - .4));
    g.disc(17.5, 11.5, 3, 'c'); g.disc(17.5, 11.5, 2, 'b'); g.set(17, 11, 'B'); g.set(16, 10, 'B');
    g.rect(24, 8, 3, 2, 'o'); g.rect(24, 12, 3, 2, 'o'); // lampice
    g.rect(0, 18, 4, 2, '1'); g.rect(25, 18, 4, 2, '1'); // nožice
    g.outline();
    return g;
  },
  spikeball() { // šiljata kugla: prolazi kroz neprijatelje
    const g = grid(19, 19), c = 9;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + Math.PI / 8;
      for (let r = 4.5; r <= 9; r += .4) {
        const w = r < 7 ? .9 : 0;
        for (let s = -w; s <= w; s += .5) g.set(c + Math.cos(a) * r - Math.sin(a) * s, c + Math.sin(a) * r + Math.cos(a) * s, r > 7.5 ? '5' : '3');
      }
    }
    g.disc(c, c, 5.4, (nx, ny) => steel(lit(nx, ny) - .1));
    g.set(c - 2, c - 2, '5'); g.set(c - 1, c - 2, '4');
    g.outline();
    return g;
  },
};

const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = buf => { let c = -1; for (const x of buf) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4), cc = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); l.writeUInt32BE(d.length); cc.writeUInt32BE(crc(td)); return Buffer.concat([l, td, cc]); };

function png(g) {
  const ih = Buffer.alloc(13); ih.writeUInt32BE(g.w, 0); ih.writeUInt32BE(g.h, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc(g.h * (g.w * 4 + 1));
  g.px.forEach((row, y) => row.forEach((c, x) => {
    if (!c) return;
    const hex = C[c], i = y * (g.w * 4 + 1) + 1 + x * 4;
    raw[i] = parseInt(hex.slice(1, 3), 16); raw[i + 1] = parseInt(hex.slice(3, 5), 16); raw[i + 2] = parseInt(hex.slice(5, 7), 16); raw[i + 3] = 255;
  }));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const FILES = { gear: 'gear.png', pipe: 'pipe.png', canister: 'fuel_canister.png', engine: 'engine_block.png', spikeball: 'spike_ball.png' };
for (const [k, f] of Object.entries(FILES)) {
  const g = ART[k]();
  writeFileSync(new URL(f, OUT), png(g));
  console.log(f, g.w + 'x' + g.h);
}
