// Pixel šake za kartice nadogradnje: koliko prstiju treba pokazati kameri (1, 2 ili 3).
// Šaka je bela rukavica okrenuta dlanom ka igraču, palac je savijen preko dlana (jer se i on broji kao prst).
import { gridCanvas } from './pixel.js';

const W = 16, H = 19;
// kolone prstiju (po 2 piksela) i red gde počinje vrh kad je prst ispružen: kažiprst, srednji, domali, mali
const FINGERS = [{ x: 3, tip: 2 }, { x: 6, tip: 0 }, { x: 9, tip: 1 }, { x: 12, tip: 4 }];

// n = broj ispruženih prstiju (kažiprst, pa srednji, pa domali...), cuff = slovo boje manžetne iz palete,
// thumb = palac ispružen u stranu (otvoren dlan) umesto savijen preko dlana
export function handRows(n, cuff = 'b', thumb = false) {
  const g = Array.from({ length: H }, () => new Array(W).fill('.'));
  const put = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = c; };
  FINGERS.forEach((f, i) => {
    if (i < n) for (let y = f.tip; y <= 9; y++) { put(f.x, y, 'w'); put(f.x + 1, y, 'w'); }
    else { put(f.x, 8, 's'); put(f.x + 1, 8, 's'); } // savijen prst: samo siv zglob iznad dlana
  });
  for (let y = 9; y <= 15; y++) for (let x = 3; x <= 13; x++) put(x, y, 'w');   // dlan
  for (let y = 10; y <= 14; y++) put(14, y, 'w');                               // ivica dlana
  if (thumb) for (const [x, y] of [[0, 7], [1, 7], [0, 8], [1, 8], [1, 9], [2, 9], [1, 10], [2, 10], [2, 11], [2, 12]]) put(x, y, 'w'); // palac u stranu
  else {
    for (let x = 3; x <= 8; x++) { put(x, 11, 's'); put(x, 12, 's'); }          // palac preko dlana
    for (let x = 4; x <= 8; x++) put(x, 13, 'S');
    put(2, 11, 'w'); put(2, 12, 'w'); put(2, 13, 'w');                          // koren palca
  }
  for (let y = 16; y <= 18; y++) for (let x = 4; x <= 12; x++) put(x, y, y === 16 ? 'S' : cuff); // manžetna
  return g.map(r => r.join(''));
}

const canv = {};
// Šaka kao canvas (za crtanje u canvas-u, npr. demo na početnoj strani).
export function handCanvas(n, cuff = 'b', thumb = false) {
  const k = n + cuff + thumb;
  return canv[k] ||= gridCanvas(handRows(n, cuff, thumb));
}
export const FIST = cuff => handCanvas(0, cuff);
export const PALM = cuff => handCanvas(4, cuff, true);

const cache = {};
// Slika šake kao data URL (za <img> u HTML kartici), pravi se jednom po broju i boji.
export function handImage(n, cuff = 'b') {
  const k = n + cuff;
  return cache[k] ||= gridCanvas(handRows(n, cuff)).toDataURL();
}

const icons = new Map();
// Ikonica nadogradnje iz pixel mreže (data/upgrades.js → icon), kao data URL.
export function iconImage(rows) {
  if (!rows) return '';
  if (!icons.has(rows)) icons.set(rows, gridCanvas(rows).toDataURL());
  return icons.get(rows);
}

// Rukavica na kartici nadogradnje: poza iz igre koju kartica jača (data/upgrades.js → glove), manžetna u boji kategorije.
//   fist = pesnica (telekineza), palm = otvoren dlan (ispaljivanje), gun = pištolj (blaster), two = dve pesnice (supernova), heart = pasivno
const HEART = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
const gloves = {};
export function gloveImage(g, cuff = 'b') {
  const k = g + cuff;
  if (gloves[k]) return gloves[k];
  let c;
  if (g === 'palm') c = gridCanvas(handRows(4, cuff, true));
  else if (g === 'gun') c = gridCanvas(handRows(1, cuff, true));
  else if (g === 'heart') c = gridCanvas(HEART);
  else if (g === 'two') { // dve pesnice jedna do druge
    const f = gridCanvas(handRows(0, cuff)); c = document.createElement('canvas'); c.width = f.width * 2 + 1; c.height = f.height;
    const x = c.getContext('2d'); x.drawImage(f, 0, 0); x.drawImage(f, f.width + 1, 0);
  } else c = gridCanvas(handRows(0, cuff));
  return (gloves[k] = { src: c.toDataURL(), w: c.width, h: c.height });
}
