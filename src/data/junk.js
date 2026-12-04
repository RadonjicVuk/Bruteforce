// Vrste otpada, od najlakšeg ka najtežem. Redosled je bitan (nosivost, drop tabele).
// Nova vrsta = novi objekat ovde sa pixel mrežom u `art`. Sprite se pravi sam (+ bela verzija za "blic").
//   k: ključ  n: ime u igri  r: poluprečnik  m: masa  d: šteta  hp: koliko udaraca trpi na gomili
//   w: težina pojavljivanja
//   art: redovi pixel mreže (slova iz data/palette.js, '.' providno), 1 piksel = 2 svetske jedinice
//        mirror: true → redovi su leva polovina + srednja kolona
//   variants: (opciono) lista slova boje; art je onda funkcija art(slovo) → redovi

// Kolica: korpa od žice sa crvenom drškom.
function cartArt() {
  const W = 22, H = 15, rows = [];
  for (let y = 0; y < H; y++) {
    let r = '';
    for (let x = 0; x < W; x++) {
      if (x === 0) r += y > 1 && y < H - 2 ? 'r' : '.';
      else if (x === 1) r += '.';
      else if (y === 0 || y === H - 1 || x === 2 || x === W - 1) r += 's';
      else r += x % 3 === 2 || y % 3 === 0 ? 'S' : '.';
    }
    rows.push(r);
  }
  return rows;
}

// Auto odozgo, okrenut nadesno. c = boja karoserije.
const SHADE = { b: 'B', r: 'R', y: 'o', g: 'G', s: 'S' };
function carArt(c) {
  const W = 36, H = 18, sh = SHADE[c] || 'S', g = Array.from({ length: H }, () => Array(W).fill('.'));
  const set = (x0, x1, y0, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[y][x] = ch; };
  set(6, 10, 0, 17, 'd'); set(25, 29, 0, 17, 'd');         // gume
  set(1, 34, 1, 16, c);                                      // karoserija
  set(1, 34, 1, 1, sh); set(1, 34, 16, 16, sh);              // bokovi u senci
  for (const [x, y] of [[1, 1], [34, 1], [1, 16], [34, 16]]) g[y][x] = '.';
  set(23, 26, 3, 14, 'd');                                   // šoferšajbna
  set(5, 7, 4, 13, 'd');                                     // zadnje staklo
  set(11, 19, 4, 4, 'w');                                    // odsjaj na krovu
  set(34, 34, 2, 3, c === 'y' ? 'w' : 'y'); set(34, 34, 14, 15, c === 'y' ? 'w' : 'y'); // farovi
  set(1, 1, 2, 3, c === 'r' ? 'o' : 'r'); set(1, 1, 14, 15, c === 'r' ? 'o' : 'r');     // stop svetla
  return g.map(r => r.join(''));
}

export const JUNK_TYPES = [
  { k: 'screw', n: 'šraf', r: 6, m: 1, d: 7, hp: 2, w: 30,
    art: ['.sss.', 'ssSss', 'sSSSs', 'ssSss', '.sss.'] },

  { k: 'nail', n: 'ekser', r: 7, m: 1, d: 8, hp: 1, w: 26,
    art: ['s.......', 'Sssssssw', 's.......'] },

  { k: 'bolt', n: 'navrtka', r: 7, m: 2, d: 10, hp: 3, w: 20,
    art: ['.ssss.', 'ssSSss', 'sS..Ss', 'sS..Ss', 'ssSSss', '.ssss.'] },

  { k: 'can', n: 'limenka', r: 9, m: 2, d: 9, hp: 2, w: 14,
    art: ['.sss.', 'rrrrr', 'rwrrr', 'rwrrr', 'rrrrr', 'rrrrR', 'RrrrR', '.sss.'] },

  { k: 'gear', n: 'zupčanik', r: 11, m: 4, d: 15, hp: 4, w: 9, mirror: true,
    art: ['..S.S', '.SSSS', 'SSsss', '.Ssdd', 'SSsd.', '.Ssdd', 'SSsss', '.SSSS', '..S.S'] },

  { k: 'wrench', n: 'ključ', r: 13, m: 5, d: 18, hp: 4, w: 6,
    art: ['ss.ss.......', 's...s.......', 'ss..ssssssss', 's...s.......', 'ss.ss.......'] },

  { k: 'pipe', n: 'cev', r: 15, m: 7, d: 20, hp: 5, w: 5,
    art: ['dSSSSSSSSSSSSd', 'dssssnssssnssd', 'dSSSnSSSSSSSSd', 'dSSSSSSSSSSSSd'] },

  { k: 'barrel', n: 'bure', r: 18, m: 12, d: 26, hp: 7, w: 3, mirror: true,
    art: ['.....ooo', '...ooooo', '..ooyyyy', '.ooyyyyy', '.oyyoooo', 'ooyoyyyy', 'ooyoyyyy', 'ooyoyykk', 'ooyoyyyy', 'ooyoyyyy', '.oyyoooo', '.ooyyyyy', '..ooyyyy', '...ooooo', '.....ooo'] },

  { k: 'cart', n: 'kolica', r: 24, m: 25, d: 40, hp: 10, w: 1.1, art: cartArt() },

  { k: 'car', n: 'auto', r: 40, m: 60, d: 75, hp: 18, w: .35,
    variants: ['b', 'r', 'y', 'g', 's'], art: carArt },
];

export const junkIndex = k => JUNK_TYPES.findIndex(t => t.k === k);
export const junkType = k => JUNK_TYPES[junkIndex(k)];
