// Serverski deo Payten plaćanja (hosted payment page, MSU API v2). Tajni podaci se čitaju iz okruženja (.env),
// nikad se ne šalju pregledaču i ne upisuju u kod. Bez njih server javlja provider 'mock' i igra radi u demo režimu.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { REVIVE } from '../src/config.js';

const env = k => process.env[k] || '';
export const PAYTEN = {
  api: () => env('PAYTEN_API_URL') || 'https://test.merchantsafeunipay.com/msu/api/v2',
  payUrl: () => env('PAYTEN_PAY_URL'),                 // npr. https://.../{token}; tačnu adresu daje Payten
  merchant: () => env('PAYTEN_MERCHANT'),
  user: () => env('PAYTEN_MERCHANT_USER'),
  password: () => env('PAYTEN_MERCHANT_PASSWORD'),
  secret: () => env('PAYTEN_SECRET_KEY'),               // za proveru sdSha512 na povratku
  publicUrl: () => env('PUBLIC_URL') || 'http://localhost:' + (process.env.PORT || 5173),
};
export const paytenReady = () => !!(PAYTEN.merchant() && PAYTEN.user() && PAYTEN.password() && PAYTEN.secret() && PAYTEN.payUrl());

// Proizvodi: cena se određuje ovde, na serveru, pa je pregledač ne može promeniti.
const PRODUCTS = { revive: { amount: REVIVE.price, currency: REVIVE.currency } };
const payments = new Map(); // id → { status: pending | paid | failed | used, token, at }

// Payten hash: sha512(merchantPaymentId|customerId|sessionToken|responseCode|random|secretKey), hex.
export function paytenHash(p, secret) {
  return createHash('sha512').update([p.merchantPaymentId, p.customerId, p.sessionToken, p.responseCode, p.random, secret].join('|')).digest('hex');
}
export function verifyReturn(p, secret) {
  const got = String(p.sdSha512 || p.SD_SHA512 || '').toLowerCase(), want = paytenHash(p, secret);
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}

async function createSession(product) {
  const pr = PRODUCTS[product];
  if (!pr) throw new Error('Nepoznat proizvod.');
  const id = product + '-' + Date.now() + '-' + randomBytes(4).toString('hex');
  const body = new URLSearchParams({
    ACTION: 'SESSIONTOKEN', SESSIONTYPE: 'PAYMENTSESSION',
    MERCHANT: PAYTEN.merchant(), MERCHANTUSER: PAYTEN.user(), MERCHANTPASSWORD: PAYTEN.password(),
    MERCHANTPAYMENTID: id, CUSTOMER: 'player-' + randomBytes(4).toString('hex'),
    AMOUNT: pr.amount, CURRENCY: pr.currency, LANGUAGE: 'en',
    RETURNURL: PAYTEN.publicUrl() + '/api/payments/return',
  });
  const r = await fetch(PAYTEN.api(), { method: 'POST', body });
  const j = await r.json().catch(() => ({}));
  if (j.responseCode !== '00' || !j.sessionToken) throw new Error('Payten: ' + (j.responseMsg || j.errorMsg || 'greška ' + r.status));
  payments.set(id, { status: 'pending', token: j.sessionToken, at: Date.now() });
  return { id, url: PAYTEN.payUrl().replace('{token}', encodeURIComponent(j.sessionToken)) };
}

const readBody = req => new Promise((ok, no) => { let s = ''; req.on('data', c => { s += c; if (s.length > 1e5) req.destroy(); }); req.on('end', () => ok(s)); req.on('error', no); });
const json = (res, code, o) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(o)); };

// Vraća true ako je zahtev obrađen.
export async function handlePayments(req, res, url) {
  if (!url.pathname.startsWith('/api/payments/')) return false;
  const route = url.pathname.slice('/api/payments/'.length);
  try {
    if (route === 'config') return json(res, 200, { provider: paytenReady() ? 'payten' : 'mock' }), true;
    if (!paytenReady()) return json(res, 503, { error: 'Payten nije podešen (vidi PAYMENTS.md).' }), true;
    if (req.method === 'POST' && PRODUCTS[route]) return json(res, 200, await createSession(route)), true;
    if (route === 'status') {
      const p = payments.get(url.searchParams.get('id'));
      if (!p) return json(res, 404, { status: 'unknown' }), true;
      const status = p.status;
      if (status === 'paid') p.status = 'used'; // jedno plaćanje = jedan revive
      return json(res, 200, { status }), true;
    }
    if (route === 'return') {
      const f = Object.fromEntries(new URLSearchParams(req.method === 'POST' ? await readBody(req) : url.search));
      const p = payments.get(f.merchantPaymentId);
      const ok = !!p && p.token === f.sessionToken && verifyReturn(f, PAYTEN.secret()) && f.responseCode === '00';
      if (p && p.status === 'pending') p.status = ok ? 'paid' : 'failed';
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!DOCTYPE html><meta charset="utf-8"><body style="background:#000;color:#fff;font:16px monospace;padding:24px">'
        + (ok ? 'Plaćanje uspelo. Vrati se u igru.' : 'Plaćanje nije prošlo.') + '<script>setTimeout(()=>window.close(),1500)</script>');
      return true;
    }
    json(res, 404, { error: 'Nema rute.' });
  } catch (e) { json(res, 502, { error: e.message }); }
  return true;
}
