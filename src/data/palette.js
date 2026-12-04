// ARKADA-16: tvrda paleta automata s početka 80-ih. Crna pozadina, jarke boje, bez obrisa.
// Slovo = boja u pixel mrežama (data/junk.js, data/enemies.js, data/player.js). '.' je providno.
export const PAL = {
  k: '#000000', // crna (na crnoj pozadini = rupa)
  w: '#ffffff', // bela
  s: '#b8b8c8', // svetli čelik
  S: '#6c6c80', // čelik
  d: '#30304a', // tamni čelik
  r: '#ff2c2c', // crvena
  R: '#a01818', // tamno crvena
  o: '#ff8a1c', // narandžasta
  y: '#ffe02c', // žuta
  g: '#3cf04a', // zelena
  G: '#18902c', // tamno zelena
  b: '#2cf0ff', // cijan
  B: '#2c5cff', // plava
  p: '#ff3cf0', // ljubičasta
  n: '#c8641c', // rđa
  N: '#7a3a10', // tamna rđa
};

// Boje tla (van palete sprajtova).
export const WORLD_COLORS = {
  outside: '#000000',
  inside: '#05060d',
  dots: '#1c1e30',
  debris: '#14162a',
};
