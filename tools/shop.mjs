// Prodaja mapa preko Payten Payment Gateway (MSU API v2, hosted payment page).
// Tok: igra → POST /api/maps/buy → mi napravimo Payten sesiju → igrač plaća na Paytenovoj strani →
// Payten ga vraća na /api/maps/return → mi proverimo plaćanje kod Paytena (QUERYTRANSACTION) → zapišemo kupovinu.
// Kartica nikad ne prolazi kroz igru ni kroz ovaj server. Pristupni podaci su u .env (vidi .env.example), nikad u kodu.
// Bez podataka u .env prodavnica radi u demo režimu (kupovina bez plaćanja).
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { MAPS } from '../src/data/maps.js';

const env = k => process.env[k] || '';
const CFG = {
  api: () => env('PAYTEN_API_URL') || 'https://entegrasyon.asseco-see.com.tr/msu/api/v2',
  payUrl: () => env('PAYTEN_PAY_URL') || 'https://entegrasyon.asseco-see.com.tr/chipcard/pay3d/{token}',
  merchant: () => env('PAYTEN_MERCHANT'),
  user: () => env('PAYTEN_MERCHANT_USER'),
  password: () => env('PAYTEN_MERCHANT_PASSWORD'),
  secret: () => env('PAYTEN_SECRET_KEY'), // nije obavezan: ako postoji, proverava se i potpis (sdSha512) na povratku
  publicUrl: () => (env('PUBLIC_URL') || 'http://localhost:' + (process.env.PORT || 5173)).replace(/\/$/, ''),
};
const ready = () => !!(CFG.merchant() && CFG.user() && CFG.password());
const creds = () => ({ MERCHANT: CFG.merchant(), MERCHANTUSER: CFG.user(), MERCHANTPASSWORD: CFG.password() });

// --- kupovine (po igraču) se čuvaju u fajlu, da prežive restart servera ---
const DIR = new URL('../.data/', import.meta.url), FILE = new URL('purchases.json', DIR);
let db = { owned: {}, orders: {} }; // owned: igrač → [mape], orders: id → { map, customer, token, amount, status, at }
try { db = JSON.parse(readFileSync(FILE, 'utf8')); } catch { /* prvi put: nema fajla */ }
const save = () => { mkdirSync(DIR, { recursive: true }); writeFileSync(FILE, JSON.stringify(db, null, 1)); };
const grant = (customer, map) => { const a = db.owned[customer] ||= []; if (!a.includes(map)) a.push(map); };

const validCustomer = c => typeof c === 'string' && /^[a-z0-9-]{8,40}$/.test(c);
const priceOf = k => { const m = MAPS.find(x => x.k === k); return m && m.price > 0 ? m.price : 0; }; // cena se uzima ovde, ne od pregledača
const amountStr = n => Number(n).toFixed(2);

async function msu(params) {
  const r = await fetch(CFG.api(), { method: 'POST', body: new URLSearchParams({ ...creds(), ...params }), signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  return j;
}

// 1) nova kupovina: Payten sesija sa našim ID-jem, cenom i adresom povratka
async function startOrder(map, customer) {
  const price = priceOf(map);
  if (!price) throw new Error('Mapa se ne prodaje.');
  const id = 'm' + Date.now().toString(36) + randomBytes(3).toString('hex'); // kratko (neke banke primaju najviše 20 znakova)
  const j = await msu({
    ACTION: 'SESSIONTOKEN', SESSIONTYPE: 'PAYMENTSESSION', MERCHANTPAYMENTID: id, CUSTOMER: customer,
    AMOUNT: amountStr(price), CURRENCY: 'RSD', SESSIONEXPIRY: '1h',
    RETURNURL: CFG.publicUrl() + '/api/maps/return',
  });
  if (j.responseCode !== '00' || !j.sessionToken) throw new Error('Payten: ' + (j.responseMsg || j.errorMsg || 'nije napravljena sesija'));
  db.orders[id] = { map, customer, token: j.sessionToken, amount: price, status: 'pending', at: Date.now() };
  save();
  return { id, url: CFG.payUrl().replace('{token}', encodeURIComponent(j.sessionToken)) };
}

// 2) da li je kupovina stvarno plaćena: pitamo Payten (ne verujemo onome što je stiglo kroz pregledač)
async function confirmOrder(id) {
  const o = db.orders[id];
  if (!o || o.status !== 'pending') return o;
  const j = await msu({ ACTION: 'QUERYTRANSACTION', MERCHANTPAYMENTID: id });
  const list = Array.isArray(j.transactionList) ? j.transactionList : [];
  const paid = list.find(t => t.transactionType === 'SALE' && t.transactionStatus === 'AP' && t.pgTranReturnCode === '00'
    && Math.abs(Number(t.amount) - o.amount) < .005 && (!t.currency || t.currency === 'RSD'));
  if (paid) { o.status = 'paid'; o.pgTranId = paid.pgTranId; grant(o.customer, o.map); save(); console.log('Payten: plaćeno', id, o.map, paid.pgTranId); }
  else if (list.length) console.log('Payten: transakcija nije odobrena', id, list.map(t => t.transactionStatus + '/' + t.pgTranReturnCode).join(', '));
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

// Vraća true ako je zahtev obrađen (/api/maps/*).
export async function handleShop(req, res, url) {
  if (!url.pathname.startsWith('/api/maps/')) return false;
  const route = url.pathname.slice('/api/maps/'.length);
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
      return json(res, 200, await startOrder(String(b.map), b.customer)), true;
    }
    if (route === 'status') { // igra pita posle povratka (ako banka kasni, ponovo proverava kod Paytena)
      const o = await confirmOrder(url.searchParams.get('id'));
      return json(res, 200, o ? { status: o.status, map: o.map } : { status: 'unknown' }), true;
    }
    if (route === 'return') { // Payten vraća igrača ovde (POST forma ili GET)
      const f = Object.fromEntries(new URLSearchParams(req.method === 'POST' ? await readBody(req) : url.search));
      const id = f.merchantPaymentId, o = db.orders[id];
      if (!o) return back(res, { placanje: 'nepoznato' }), true;
      if (o.status === 'pending' && f.sessionToken && f.sessionToken !== o.token) return back(res, { placanje: 'neuspelo' }), true;
      if (o.status === 'pending' && f.responseCode && f.responseCode !== '00') { o.status = 'failed'; save(); }
      else if (o.status === 'pending' && signatureOk(f)) await confirmOrder(id);
      return back(res, o.status === 'paid' ? { kupljeno: o.map } : o.status === 'failed' ? { placanje: 'neuspelo' } : { placanje: 'provera', id }), true;
    }
    json(res, 404, { error: 'Nema rute.' });
  } catch (e) { console.warn('Payten:', e.message); json(res, 502, { error: e.message }); }
  return true;
}
