export const TAU = Math.PI * 2;
export const GA = 2.39996323; // zlatni ugao, za raspored komada na gomili

export const rnd = (a, b) => a + Math.random() * (b - a);
export const ri = (a, b) => Math.floor(rnd(a, b + 1));
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Nasumičan izbor sa težinama: wf(o) vraća težinu za element o.
export function wpick(list, wf) {
  let s = 0;
  for (const o of list) s += wf(o);
  let r = Math.random() * s;
  for (const o of list) {
    r -= wf(o);
    if (r <= 0) return o;
  }
  return list[0];
}
