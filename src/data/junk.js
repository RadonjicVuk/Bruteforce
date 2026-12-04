// Vrste otpada, od najlakšeg ka najtežem. Redosled je bitan (nosivost, drop tabele).
// Nova vrsta = novi objekat ovde sa pixel mrežom u `art`. Sprite se pravi sam (+ bela verzija za "blic").
//   k: ključ  n: ime u igri  r: poluprečnik  m: masa  d: šteta  hp: koliko udaraca trpi na gomili
//   w: težina pojavljivanja
//   art: redovi pixel mreže (slova iz data/palette.js, '.' providno), 1 piksel = 2 svetske jedinice
//        mirror: true → redovi su leva polovina + srednja kolona
//   variants: (opciono) lista slova boje; art je onda funkcija art(slovo) → redovi

// Sanduk: teretni kontejner sa ukrštenim gredama.
function crateArt() {
  const W = 22, H = 15, rows = [];
  for (let y = 0; y < H; y++) {
    let r = '';
    for (let x = 0; x < W; x++) {
      const edge = y === 0 || y === H - 1 || x === 0 || x === W - 1, inner = y === 1 || y === H - 2 || x === 1 || x === W - 2;
      const t = x / (W - 1), d1 = Math.abs(y - t * (H - 1)) < .9, d2 = Math.abs(y - (1 - t) * (H - 1)) < .9;
      r += edge ? 'o' : inner ? 'n' : d1 || d2 ? 'o' : (x + y) % 4 === 0 ? 'n' : 'N';
    }
    rows.push(r);
  }
  return rows;
}

// Šatl: mali svemirski brod odozgo, nos nadesno. c = boja krila.
const SHADE = { b: 'B', r: 'R', y: 'o', g: 'G', s: 'S' };
function shuttleArt(c) {
  const W = 36, H = 18, sh = SHADE[c] || 'S', g = Array.from({ length: H }, () => Array(W).fill('.'));
  for (let y = 0; y < H; y++) {
    const dy = Math.abs(y - 8.5);
    if (dy > 3) { const k = dy - 3, x0 = Math.round(8 + k), x1 = Math.round(23 - k * 2); for (let x = x0; x <= x1; x++) g[y][x] = dy > 7 ? sh : (x === x1 ? sh : c); }
    else { const x1 = Math.round(33 - dy * 1.6); for (let x = 2; x <= x1; x++) g[y][x] = dy > 2 ? 'S' : 's'; }
  }
  for (let y = 7; y <= 10; y++) for (let x = 24; x <= 27; x++) g[y][x] = 'b';   // kabina
  g[7][24] = 'w';
  for (let x = 6; x <= 20; x++) g[8][x] = c;                                     // pruga
  for (const y of [6, 7, 10, 11]) { g[y][0] = 'o'; g[y][1] = 'y'; }              // motori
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

  { k: 'cart', n: 'sanduk', r: 24, m: 25, d: 40, hp: 10, w: 1.1, art: crateArt() },

  { k: 'car', n: 'šatl', r: 40, m: 60, d: 75, hp: 18, w: .35,
    variants: ['b', 'r', 'y', 'g', 's'], art: shuttleArt },
];

export const junkIndex = k => JUNK_TYPES.findIndex(t => t.k === k);
export const junkType = k => JUNK_TYPES[junkIndex(k)];
