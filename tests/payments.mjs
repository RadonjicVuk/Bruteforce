// Revive i Payten server: hash, rute bez kredencijala, oživljavanje zadržava gomilu.
import assert from 'node:assert/strict';
import { paytenHash, verifyReturn, paytenReady, handlePayments } from '../tools/payten.mjs';
import { G, P, pile, enemies, app, resetState } from '../src/core/state.js';
import { REVIVE } from '../src/config.js';
import { computeStats } from '../src/systems/upgrades.js';
import { canRevive, revive } from '../src/systems/revive.js';
import { mkJunk } from '../src/systems/junk.js';
import { attach } from '../src/systems/pile.js';
import { spawnEnemy } from '../src/systems/enemies.js';
import { JUNK_TYPES as JT } from '../src/data/junk.js';
import { ENEMIES } from '../src/data/enemies.js';

const f = { merchantPaymentId: 'revive-1', customerId: 'c1', sessionToken: 'TOK', responseCode: '00', random: 'r4nd' };
const h = paytenHash(f, 'tajna');
assert.equal(h.length, 128);
assert(verifyReturn({ ...f, sdSha512: h.toUpperCase() }, 'tajna'));
assert(!verifyReturn({ ...f, sdSha512: h }, 'druga'));
assert(!verifyReturn({ ...f, responseCode: '99', sdSha512: h }, 'tajna'));
assert(!verifyReturn({ ...f }, 'tajna'));

for (const k of Object.keys(process.env)) if (k.startsWith('PAYTEN_')) delete process.env[k];
assert(!paytenReady());
const call = async (method, path) => { let code, body; const res = { writeHead(c) { code = c; return this; }, end(b) { body = b; } };
  const handled = await handlePayments({ method }, res, new URL(path, 'http://x')); return { handled, code, body: body && JSON.parse(body) }; };
assert.deepEqual((await call('GET', '/api/payments/config')).body, { provider: 'mock' });
assert.equal((await call('POST', '/api/payments/revive')).code, 503);
assert.equal((await call('GET', '/index.html')).handled, false);

resetState(); computeStats(); G.wave = 3; app.mode = 'play';
for (let i = 0; i < 5; i++) attach(mkJunk(JT[0], 0, 0));
const e = spawnEnemy(Object.keys(ENEMIES).find(k => !ENEMIES[k].boss), 40, 0);
P.hp = 0; app.mode = 'over';
assert(canRevive());
revive();
assert.equal(app.mode, 'play'); assert.equal(pile.length, 5); assert.equal(G.wave, 3);
assert.equal(P.hp, Math.ceil(P.mhp * REVIVE.hpFrac)); assert.equal(P.inv, REVIVE.inv); assert(e.kx > 0);
app.mode = 'over'; assert(!canRevive(), 'samo jednom po partiji');
resetState(); app.mode = 'over'; assert(canRevive(), 'nova partija ima novi revive');
console.log('PASS: Payten hash, rute bez kredencijala (demo), revive čuva gomilu i talas, limit po partiji');
