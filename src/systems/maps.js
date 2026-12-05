// Koje mape su kupljene i koja je izabrana. Pamti se u pregledaču (localStorage), pa ostaje i posle zatvaranja.
// Pravo plaćanje još ne postoji: buyMap samo označi mapu kao kupljenu. Kad dođu mikrotransakcije,
// buyMap treba da pozove plaćanje i tek posle uspeha da doda mapu u owned.
import { MAPS } from '../data/maps.js';

const KEY = 'magnetko.maps';
const st = { owned: new Set(MAPS.filter(m => !m.price).map(m => m.k)), sel: MAPS[0].k };

try {
  const s = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (s) { for (const k of s.owned || []) if (MAPS.some(m => m.k === k)) st.owned.add(k); if (st.owned.has(s.sel)) st.sel = s.sel; }
} catch { /* nema localStorage (npr. testovi u Node-u) ili je pokvaren: ostaju podrazumevane */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ owned: [...st.owned], sel: st.sel })); } catch { }
}

export const owns = k => st.owned.has(k);
export const selectedMap = () => MAPS.find(m => m.k === st.sel) || MAPS[0];
export function buyMap(k) { if (!MAPS.some(m => m.k === k)) return false; st.owned.add(k); save(); return true; }
export function selectMap(k) { if (!owns(k)) return false; st.sel = k; save(); return true; }
