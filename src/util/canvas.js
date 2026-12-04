// Pomoćne funkcije za crtanje spriteova.
export const OUT = '#15110e'; // boja obrisa

export function lg(g, r, a, b) {
  const q = g.createLinearGradient(-r, -r, r, r);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  return q;
}

export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
}
