// Demo plaćanje za razvoj i prezentaciju: nema kartice ni novca, samo potvrda u igri.
import { REVIVE } from '../config.js';

export function mockPay(product, onStatus) {
  onStatus('DEMO režim: pravo plaćanje nije podešeno.');
  return new Promise(resolve => {
    const box = document.createElement('div');
    box.className = 'scr';
    box.id = 'payDemo';
    box.innerHTML = '<div class="box"><h2>DEMO PLAĆANJE</h2>'
      + '<p>Ovo nije pravo plaćanje. U pravoj igri ovde se otvara Payten stranica za plaćanje karticom.</p>'
      + '<p>Proizvod: <b>' + product.toUpperCase() + '</b> · ' + REVIVE.label + '</p>'
      + '<div class="row"><button id="payOk">Potvrdi (demo)</button> <button id="payNo" class="alt">Otkaži</button></div></div>';
    document.body.appendChild(box);
    const done = ok => { box.remove(); resolve({ ok, demo: true }); };
    box.querySelector('#payOk').onclick = () => done(true);
    box.querySelector('#payNo').onclick = () => done(false);
  });
}
