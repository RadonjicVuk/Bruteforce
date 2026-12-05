// One Euro filter (Casiez i dr., 2012): niskopropusni filter čija granična frekvencija raste sa brzinom.
// Miran signal se jako izglađuje (nema podrhtavanja), a brz pokret skoro ne kasni.
// p = objekat sa minCutoff, beta, dCutoff (čita se svaki put, pa promene u config-u važe odmah).
const alpha = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));

export function oneEuro(p) {
  let x = null, dx = 0;
  return {
    reset() { x = null; dx = 0; },
    step(v, dt) {
      if (x === null || !(dt > 0)) { x = v; return v; }
      dx += ((v - x) / dt - dx) * alpha(p.dCutoff, dt);
      x += (v - x) * alpha(p.minCutoff + p.beta * Math.abs(dx), dt);
      return x;
    },
  };
}
