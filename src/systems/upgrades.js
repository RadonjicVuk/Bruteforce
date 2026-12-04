// Pokreće nadogradnje: računa statistike i poziva kuke iz data/upgrades.js.
import { G, S } from '../core/state.js';
import { UPGRADES, BASE_STATS, FALLBACK } from '../data/upgrades.js';
import { ri } from '../util/math.js';

export const level = k => G.lv[k] || 0;

export function computeStats() {
  const s = BASE_STATS();
  for (const u of UPGRADES) { const lv = level(u.k); if (lv && u.stats) u.stats(s, lv); }
  for (const k in S) delete S[k];
  Object.assign(S, s);
}

// emit('onFire'), emit('update', dt), emit('onHit', e, dmg)...
export function emit(hook, ...args) {
  for (const u of UPGRADES) { const lv = level(u.k); if (lv && u[hook]) u[hook](lv, ...args); }
}

// 3 nasumične nadogradnje koje nisu na maksimumu.
export function rollChoices(n = 3) {
  const av = UPGRADES.filter(u => level(u.k) < u.max), out = [];
  while (out.length < n && av.length) out.push(av.splice(ri(0, av.length - 1), 1)[0]);
  while (out.length < n) out.push(FALLBACK);
  return out;
}

export function applyUpgrade(u) {
  if (!u.once) G.lv[u.k] = level(u.k) + 1;
  if (u.onPick) u.onPick(level(u.k));
}
