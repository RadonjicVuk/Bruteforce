// Prodavnica (mape i skinovi) preko Payten Payment Gateway (MSU API v2, hosted payment page).
// Tok: igra → POST /api/shop/buy → mi napravimo Payten sesiju → igrač plaća na Paytenovoj strani →
// Payten ga vraća na /api/shop/return → mi proverimo plaćanje kod Paytena (QUERYTRANSACTION) → zapišemo kupovinu.
// Artikal je "vrsta:ključ", npr. map:neon ili skin:sith. Cena se uvek uzima iz data/maps.js i data/skins.js, nikad od pregledača.
// Kartica nikad ne prolazi kroz igru ni kroz ovaj server. Pristupni podaci su u .env (vidi .env.example), nikad u kodu.
// Bez podataka u .env prodavnica radi u demo režimu (kupovina bez plaćanja).
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { MAPS } from '../src/data/maps.js';
import { SKINS } from '../src/data/skins.js';

const env = k => process.env[k] || '';
const CFG = {
  api: () => env('PAYTEN_API_URL') || 'https://entegrasyon.asseco-see.com.tr/msu/api/v2',
  payUrl: () => env('PAYTEN_PAY_URL') || 'https://entegrasyon.asseco-see.com.tr/chipcard/pay3d/{token}',
  merchant: () => env('PAYTEN_MERCHANT'),
  user: () => env('PAYTEN_MERCHANT_USER'),
  password: () => env('PAYTEN_MERCHANT_PASSWORD'),
  secret: () => env('PAYTEN_SECRET_KEY'), // nije obavezan: ako postoji, proverava se i potpis (sdSha512) na povratku
  // PUBLIC_URL ako je zadat; na Render-u sam od sebe RENDER_EXTERNAL_URL (Render-ova *.onrender.com adresa; za bruteforce.page mora PUBLIC_URL); lokalno localhost
  publicUrl: () => (env('PUBLIC_URL') || env('RENDER_EXTERNAL_URL') || 'http://localhost:' + (process.env.PORT || 5173)).replace(/\/$/, ''),
};
const ready = () => !!(CFG.merchant() && CFG.user() && CFG.password());
const creds = () => ({ MERCHANT: CFG.merchant(), MERCHANTUSER: CFG.user(), MERCHANTPASSWORD: CFG.password() });

// katalog: artikal → cena u RSD (samo ono što se prodaje; besplatno se ne naplaćuje)
const CATALOG = Object.fromEntries([...MAPS.map(m => ['map:' + m.k, m.price]), ...SKINS.map(s => ['skin:' + s.k, s.price])].filter(([, p]) => p > 0));
const priceOf = item => CATALOG[item] || 0;

// --- kupovine (po igraču) se čuvaju u fajlu, da prežive restart servera ---
// DATA_DIR: na hostingu fascikla na trajnom disku (inače se kupovine izgube pri svakom novom deploy-u)
const DIR = env('DATA_DIR') ? pathToFileURL(env('DATA_DIR').replace(/[\\/]?$/, '/')) : new URL('../.data/', import.meta.url), FILE = new URL('purchases.json', DIR);
let db = { owned: {}, orders: {} }; // owned: igrač → [artikli], orders: id → { item, customer, token, amount, status, at }
try { db = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* prvi put: nema fajla */ }
// stari zapis (pre skinova) je čuvao samo ključ mape: 'neon' → 'map:neon'
for (const c in db.owned) db.owned[c] = db.owned[c].map(k => k.includes(':') ? k : 'map:' + k);
for (const o of Object.values(db.orders)) if (o.map && !o.item) { o.item = 'map:' + o.map; delete o.map; }
const save = () => { mkdirSync(DIR, { recursive: true }); writeFileSync(FILE, JSON.stringify(db, null, 1)); };
const grant = (customer, item) => { const a = db.owned[customer] ||= []; if (!a.includes(item)) a.push(item); };

const validCustomer = c => typeof c === 'string' && /^[a-z0-9-]{8,40}$/.test(c);
const amountStr = n => Number(n).toFixed(2);

async function msu(params) {
  const r = await fetch(CFG.api(), { method: 'POST', body: new URLSearchParams({ ...creds(), ...params }), signal: AbortSignal.timeout(20000) });
  return r.json().catch(() => ({}));
}

// 1) nova kupovina: Payten sesija sa našim ID-jem, cenom i adresom povratka
async function startOrder(item, customer) {
  const price = priceOf(item);
  if (!price) throw new Error('Taj artikal se ne prodaje.');
  const id = 'b' + Date.now().toString(36) + randomBytes(3).toString('hex'); // kratko (neke banke primaju najviše 20 znakova)
  const j = await msu({
    ACTION: 'SESSIONTOKEN', SESSIONTYPE: 'PAYMENTSESSION', MERCHANTPAYMENTID: id, CUSTOMER: customer,
    AMOUNT: amountStr(price), CURRENCY: 'RSD', SESSIONEXPIRY: '1h',
    RETURNURL: CFG.publicUrl() + '/api/shop/return',
    EXTRA: JSON.stringify({ SALE: 'YES' }), // odmah naplata (SALE), ne samo rezervacija (PREAUTH); vidi Payten CIT primer
  });
  if (j.responseCode !== '00' || !j.sessionToken) throw new Error('Payten: ' + (j.responseMsg || j.errorMsg || 'nije napravljena sesija'));
  db.orders[id] = { item, customer, token: j.sessionToken, amount: price, status: 'pending', at: Date.now() };
  save();
  return { id, url: CFG.payUrl().replace('{token}', encodeURIComponent(j.sessionToken)) };
}

// 2) da li je kupovina stvarno plaćena: pitamo Payten (ne verujemo onome što je stiglo kroz pregledač)
async function confirmOrder(id) {
  const o = db.orders[id];
  if (!o || o.status !== 'pending') return o;
  const j = await msu({ ACTION: 'QUERYTRANSACTION', MERCHANTPAYMENTID: id });
  const list = Array.isArray(j.transactionList) ? j.transactionList : [];
  // Odobreno = status AP bez greške. Neki nalozi (npr. Halk u test okruženju) rade PREAUTH umesto SALE: i to je odobren iznos.
  // pgTranReturnCode u listi često ne postoji, pa se proverava samo ako ga ima.
  const paid = list.find(t => ['SALE', 'PREAUTH'].includes(t.transactionType) && t.transactionStatus === 'AP' && !t.errorCode
    && (t.pgTranReturnCode === undefined || t.pgTranReturnCode === '00')
    && Math.abs(Number(t.amount) - o.amount) < .005 && (!t.currency || t.currency === 'RSD'));
  if (paid) { o.status = 'paid'; o.pgTranId = paid.pgTranId; grant(o.customer, o.item); save(); console.log('Payten: plaćeno', id, o.item, paid.pgTranId); }
  else if (list.length) console.log('Payten: transakcija nije odobrena', id, list.map(t => t.transactionType + ' ' + t.transactionStatus + ' ' + (t.errorCode || '')).join(', '));
  return o;
}

// potpis sa povratka (ako imamo tajni ključ): sha512(merchantPaymentId|customerId|sessionToken|responseCode|random|secretKey)
function signatureOk(f) {
  const secret = CFG.secret();
  if (!secret) return true; // bez ključa se oslanjamo samo na QUERYTRANSACTION
  const want = createHash('sha512').update([f.merchantPaymentId, f.customerId, f.sessionToken, f.responseCode, f.random, secret].join('|')).digest('hex');
  const got = String(f.sdSha512 || f.SD_SHA512 || '').toLowerCase();
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

const readBody = req => new Promise((ok, no) => { let s = ''; req.on('data', c => { s += c; if (s.length > 1e5) req.destroy(); }); req.on('end', () => ok(s)); req.on('error', no); });
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };
const back = (res, q) => { res.writeHead(303, { Location: '/?' + new URLSearchParams(q) }); res.end(); };

// Vraća true ako je zahtev obrađen (/api/shop/*).
export async function handleShop(req, res, url) {
  if (!url.pathname.startsWith('/api/shop/')) return false;
  const route = url.pathname.slice('/api/shop/'.length);
  try {
    if (route === 'config') return json(res, 200, { provider: ready() ? 'payten' : 'demo', currency: 'RSD' }), true;
    if (route === 'owned') {
      const c = url.searchParams.get('customer');
      return json(res, 200, { owned: validCustomer(c) ? db.owned[c] || [] : [] }), true;
    }
    if (!ready()) return json(res, 503, { error: 'Payten nije podešen (.env).' }), true;
    if (route === 'buy' && req.method === 'POST') {
      const b = JSON.parse(await readBody(req) || '{}');
      if (!validCustomer(b.customer)) return json(res, 400, { error: 'Neispravan igrač.' }), true;
      return json(res, 200, await startOrder(String(b.item), b.customer)), true;
    }
    if (route === 'status') { // igra pita posle povratka (ako banka kasni, ponovo proverava kod Paytena)
      const o = await confirmOrder(url.searchParams.get('id'));
      return json(res, 200, o ? { status: o.status, item: o.item } : { status: 'unknown' }), true;
    }
    if (route === 'return') { // Payten vraća igrača ovde (POST forma ili GET)
      const f = Object.fromEntries(new URLSearchParams(req.method === 'POST' ? await readBody(req) : url.search));
      const id = f.merchantPaymentId, o = db.orders[id];
      if (!o) return back(res, { placanje: 'nepoznato' }), true;
      if (o.status === 'pending' && f.sessionToken && f.sessionToken !== o.token) return back(res, { placanje: 'neuspelo' }), true;
      if (o.status === 'pending' && f.responseCode && f.responseCode !== '00') {
        o.status = 'failed'; save();
        console.log('Payten: odbijeno', id, f.responseCode, f.errorCode || '', f.responseMsg || '', f.errorMsg || '', f.mdStatus ? 'mdStatus ' + f.mdStatus : '');
      }
      else if (o.status === 'pending' && signatureOk(f)) await confirmOrder(id);
      return back(res, o.status === 'paid' ? { kupljeno: o.item } : o.status === 'failed' ? { placanje: 'neuspelo' } : { placanje: 'provera', id }), true;
    }
    json(res, 404, { error: 'Nema rute.' });
  } catch (e) { console.warn('Payten:', e.message); json(res, 502, { error: e.message }); }
  return true;
}
