// MAGNETKO-16: ograničena paleta. Sve slike se svode na ove boje.
// Slovo = boja u pixel mrežama (data/enemies.js, data/player.js). '.' je providno.
export const PAL = {
  k: '#0d0e17', // crna, obris
  d: '#373e52', // tamni čelik
  S: '#6b7590', // čelik
  s: '#c2c9d6', // svetli čelik
  w: '#f4f1e8', // bela
  R: '#8e1f24', // tamno crvena
  r: '#e8403a', // crvena
  o: '#f58a2c', // narandžasta
  y: '#ffd23f', // žuta
  N: '#5b2a1c', // tamna rđa
  n: '#a9552d', // rđa
  G: '#2f6b3b', // tamno zelena
  g: '#7ac74f', // zelena
  B: '#3a5fd6', // plava
  b: '#46d9f0', // cijan
  p: '#c25aa0', // ljubičasta
};

// Boje na koje se svode automatski pikselizovani sprajtovi (otpad).
export const QUANT = Object.values(PAL);

// Boje sveta koje nisu u paleti slika (tlo, mrak).
export const WORLD_COLORS = {
  outside: '#07080d',
  inside: '#141725',
  dots: '#262b40',
  stripe: '#3a3420',
  oil: '#10121d',
  track: '#191b28',
};
