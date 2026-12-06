// Prodavnica: zajednički deo za sve što se kupuje (mape, skinovi). Svaka vrsta je "zbirka" (collection):
// spisak artikala iz data/, šta je kupljeno i šta je izabrano (localStorage). Kupovina ide preko servera
// (tools/shop.mjs → Payten): server pamti šta je koji igrač platio, a igra to pita na startu.
// Artikal na serveru je "vrsta:ključ" (map:neon, skin:sith). Igrač je nasumičan ID u pregledaču (nema naloga).
// Ako server nema Payten podatke (demo režim), "Kupi" samo otključa artikal.

const CUST = 'magnetko.customer';
const ls = (() => { try { return globalThis.localStorage || null; } catch { return null; } })(); // Node (testovi): nema
const KINDS = {}; // vrsta → zbirka
let provider = 'demo';

export function customerId() {
  let c = ls?.getItem(CUST);
  if (!c || !/^[a-z0-9-]{8,40}$/.test(c)) { c = 'igrac-' + Math.random().toString(36).slice(2, 12); ls?.setItem(CUST, c); }
  return c;
}
export const shopProvider = () => provider;

// kind: 'map' | 'skin' ...   list: artikli ({ k, n, price })   key: gde se čuva u localStorage   label: reč za poruke
export function collection(kind, list, key, label) {
  const st = { owned: new Set(list.filter(m => !m.price).map(m => m.k)), sel: list[0].k };
  try {
    const s = JSON.parse(ls?.getItem(key) || 'null');
    if (s) { for (const k of s.owned || []) if (list.some(m => m.k === k)) st.owned.add(k); if (st.owned.has(s.sel)) st.sel = s.sel; }
  } catch { /* pokvaren zapis: ostaju podrazumevane */ }
  const save = () => { try { ls?.setItem(key, JSON.stringify({ owned: [...st.owned], sel: st.sel })); } catch { } };
  const c = {
    kind, list, label,
    owns: k => st.owned.has(k),
    selected: () => list.find(m => m.k === st.sel) || list[0],
    select(k) { if (!st.owned.has(k)) return false; st.sel = k; save(); return true; },
    grant(k) { if (list.some(m => m.k === k)) { st.owned.add(k); save(); } },
    buy: k => buy(c, k),
  };
  return KINDS[kind] = c;
}

const split = item => { const i = String(item).indexOf(':'); return [KINDS[item.slice(0, i)], item.slice(i + 1)]; };

// Na startu: da li server ima Payten i šta je ovaj igrač već platio.
export async function syncShop() {
  try {
    const [c, o] = await Promise.all([
      fetch('/api/shop/config').then(r => r.json()),
      fetch('/api/shop/owned?customer=' + encodeURIComponent(customerId())).then(r => r.json()),
    ]);
    provider = c.provider || 'demo';
    for (const item of o.owned || []) { const [col, k] = split(item); col?.grant(k); }
  } catch { provider = 'demo'; } // nema servera sa API-jem (npr. statički hosting)
}

// Kupovina. Payten: server napravi plaćanje, a mi odemo na Paytenovu stranicu (vraća nas na igru posle plaćanja).
// Demo: artikal se odmah otključa i izabere. Vraća { redirect } ili { ok } ili { error }.
async function buy(col, k) {
  if (provider !== 'payten') { col.grant(k); col.select(k); return { ok: true }; }
  const r = await fetch('/api/shop/buy', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ item: col.kind + ':' + k, customer: customerId() }) })
    .catch(() => null);
  const j = r ? await r.json().catch(() => ({})) : {};
  if (!r || !r.ok || !j.url) return { error: j.error || 'Plaćanje nije moglo da počne.' };
  location.href = j.url;
  return { redirect: true };
}

// Posle povratka sa Paytena: ?kupljeno=vrsta:ključ, ?placanje=neuspelo ili ?placanje=provera&id=... (banka još nije javila).
// Vraća poruku za prikaz ili null. Adresa se očisti, da osvežavanje stranice ne ponavlja poruku.
export async function handlePaymentReturn() {
  const q = new URLSearchParams(location.search);
  if (!q.has('kupljeno') && !q.has('placanje')) return null;
  history.replaceState(null, '', location.pathname);
  const done = item => {
    const [col, k] = split(item);
    if (!col || !col.owns(k)) return { ok: false, text: 'Plaćanje nije potvrđeno.' };
    col.select(k);
    const m = col.list.find(x => x.k === k);
    return { ok: true, text: 'Plaćeno! Otključano i izabrano: ' + col.label + ' ' + (m ? m.n : k) + '.' };
  };
  if (q.has('kupljeno')) { await syncShop(); return done(q.get('kupljeno')); }
  if (q.get('placanje') === 'provera' && q.get('id')) {
    for (let i = 0; i < 20; i++) { // banka ima do 3 minuta da odgovori; proveravamo 60 s
      const s = await fetch('/api/shop/status?id=' + encodeURIComponent(q.get('id'))).then(r => r.json()).catch(() => ({}));
      if (s.status === 'paid') { await syncShop(); return done(s.item); }
      if (s.status === 'failed' || s.status === 'unknown') break;
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  return { ok: false, text: 'Plaćanje nije prošlo.' };
}
