// Koje mape su kupljene i koja je izabrana.
// Kupovina ide preko servera (tools/shop.mjs → Payten): server pamti šta je koji igrač platio, a igra to pita na startu.
// Igrač je nasumičan ID sačuvan u pregledaču (nema naloga). Izabrana mapa i keš kupljenih su u localStorage.
// Ako server nema Payten podatke (demo režim), "Kupi" samo otključa mapu, kao ranije.
import { MAPS } from '../data/maps.js';

const KEY = 'magnetko.maps', CUST = 'magnetko.customer';
const st = { owned: new Set(MAPS.filter(m => !m.price).map(m => m.k)), sel: MAPS[0].k, provider: 'demo' };
const ls = (() => { try { return globalThis.localStorage || null; } catch { return null; } })(); // Node (testovi): nema

try {
  const s = JSON.parse(ls?.getItem(KEY) || 'null');
  if (s) { for (const k of s.owned || []) if (MAPS.some(m => m.k === k)) st.owned.add(k); if (st.owned.has(s.sel)) st.sel = s.sel; }
} catch { /* pokvaren zapis: ostaju podrazumevane */ }

function save() { try { ls?.setItem(KEY, JSON.stringify({ owned: [...st.owned], sel: st.sel })); } catch { } }

export function customerId() {
  let c = ls?.getItem(CUST);
  if (!c || !/^[a-z0-9-]{8,40}$/.test(c)) { c = 'igrac-' + Math.random().toString(36).slice(2, 12); ls?.setItem(CUST, c); }
  return c;
}

export const owns = k => st.owned.has(k);
export const selectedMap = () => MAPS.find(m => m.k === st.sel) || MAPS[0];
export const shopProvider = () => st.provider;
export function selectMap(k) { if (!owns(k)) return false; st.sel = k; save(); return true; }
function grant(k) { if (MAPS.some(m => m.k === k)) { st.owned.add(k); save(); } }

// Na startu: da li server ima Payten i šta je ovaj igrač već platio.
export async function syncMaps() {
  try {
    const [c, o] = await Promise.all([
      fetch('/api/maps/config').then(r => r.json()),
      fetch('/api/maps/owned?customer=' + encodeURIComponent(customerId())).then(r => r.json()),
    ]);
    st.provider = c.provider || 'demo';
    for (const k of o.owned || []) grant(k);
  } catch { st.provider = 'demo'; } // nema servera sa API-jem (npr. statički hosting)
}

// Kupovina. Payten: server napravi plaćanje, a mi odemo na Paytenovu stranicu (vraća nas na igru posle plaćanja).
// Demo: mapa se odmah otključa. Vraća { redirect } ili { ok } ili { error }.
export async function buyMap(k) {
  if (st.provider !== 'payten') { grant(k); selectMap(k); return { ok: true }; }
  const r = await fetch('/api/maps/buy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ map: k, customer: customerId() }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.url) return { error: j.error || 'Plaćanje nije moglo da počne.' };
  location.href = j.url;
  return { redirect: true };
}

// Posle povratka sa Paytena: ?kupljeno=mapa, ?placanje=neuspelo ili ?placanje=provera&id=... (banka još nije javila).
// Vraća poruku za prikaz ili null. Adresa se očisti, da osvežavanje stranice ne ponavlja poruku.
export async function handlePaymentReturn() {
  const q = new URLSearchParams(location.search);
  if (!q.has('kupljeno') && !q.has('placanje')) return null;
  history.replaceState(null, '', location.pathname);
  const done = k => { grant(k); selectMap(k); const m = MAPS.find(x => x.k === k); return { ok: true, text: 'Plaćeno! ' + (m ? m.n : 'Mapa') + ' je tvoja i izabrana.' }; };
  if (q.has('kupljeno')) { await syncMaps(); return owns(q.get('kupljeno')) ? done(q.get('kupljeno')) : { ok: false, text: 'Plaćanje nije potvrđeno.' }; }
  if (q.get('placanje') === 'provera' && q.get('id')) {
    for (let i = 0; i < 20; i++) { // banka ima do 3 minuta da odgovori; proveravamo 60 s
      const s = await fetch('/api/maps/status?id=' + encodeURIComponent(q.get('id'))).then(r => r.json()).catch(() => ({}));
      if (s.status === 'paid') return done(s.map);
      if (s.status === 'failed' || s.status === 'unknown') break;
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  return { ok: false, text: 'Plaćanje nije prošlo.' };
}
