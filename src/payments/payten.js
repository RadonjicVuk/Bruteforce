// Pravo plaćanje preko Payten hosted payment page.
// 1) server napravi Payten sesiju (sa tajnim kredencijalima) i vrati adresu stranice za plaćanje,
// 2) stranica se otvara u novom prozoru, da partija ostane živa u ovom,
// 3) Payten vraća kupca na naš server, server proveri hash i zapamti ishod,
// 4) igra pita server za status dok ne dobije "paid" ili "failed".
import { PAYMENTS } from './config.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));

export async function paytenPay(product, onStatus) {
  let closed = 0;
  const win = window.open('about:blank', 'payten', 'width=520,height=760'); // odmah, dok traje klik (inače ga blokira pregledač)
  try {
    onStatus('Otvaram plaćanje...');
    const r = await fetch(PAYMENTS.api + '/' + product, { method: 'POST' });
    const s = await r.json().catch(() => ({}));
    if (!r.ok || !s.url) throw new Error(s.error || 'Server nije napravio plaćanje.');
    if (win) win.location.href = s.url; else window.open(s.url, '_blank');
    onStatus('Završi plaćanje u novom prozoru...');
    const end = Date.now() + PAYMENTS.timeoutS * 1000;
    while (Date.now() < end) {
      await sleep(PAYMENTS.pollMs);
      const q = await fetch(PAYMENTS.api + '/status?id=' + encodeURIComponent(s.id)).then(x => x.json()).catch(() => ({}));
      if (q.status === 'paid') return { ok: true, id: s.id };
      if (q.status === 'failed') { onStatus('Plaćanje nije prošlo.'); return { ok: false }; }
      if (win && win.closed && ++closed > 2) break; // prozor zatvoren bez plaćanja
    }
    onStatus('Plaćanje nije završeno.');
    return { ok: false };
  } catch (e) {
    if (win) win.close();
    onStatus(e.message);
    return { ok: false };
  }
}
