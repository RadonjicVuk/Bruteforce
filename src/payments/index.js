// Ulaz za plaćanja: igra zove samo buyRevive(), a ovde se bira provajder (demo ili Payten).
import { PAYMENTS } from './config.js';
import { mockPay } from './mock.js';
import { paytenPay } from './payten.js';

let provider = null;

export async function resolveProvider() {
  if (provider) return provider;
  if (PAYMENTS.provider !== 'auto') return (provider = PAYMENTS.provider);
  try {
    const r = await fetch(PAYMENTS.api + '/config');
    provider = r.ok && (await r.json()).provider === 'payten' ? 'payten' : 'mock';
  } catch { provider = 'mock'; } // nema servera (npr. statični artifact)
  return provider;
}

// onStatus(tekst) javlja ekranu šta se dešava. Vraća { ok: true } tek kad je plaćanje potvrđeno.
export async function buyRevive(onStatus = () => {}) {
  const p = await resolveProvider();
  return p === 'payten' ? paytenPay('revive', onStatus) : mockPay('revive', onStatus);
}
