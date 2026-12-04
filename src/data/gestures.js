// Pokreti ruke. Nov pokret = nov unos ovde, sistem (systems/gestures.js) ga sam prepoznaje i poziva.
//   k: ključ   n: ime   d: opis (za budući level-up meni)
//   unlocked: da li je dostupan od početka (kasnije ga nadogradnja može otključati)
//   detect(h): da li ruka trenutno pravi ovaj pokret. h = { fingers, x, y, lm } iz core/hand.js
//              Prvi unos koji odgovara pobeđuje, pa preciznije pokrete stavljaj gore.
//   hold: true dok traje pokret telekineza privlači otpad (G.hold)
//   confirm: koliko sekundi pokret mora da traje pre nego što se prihvati (podrazumevano HAND.confirm)
//   Kuke: onStart(), onHold(dt), onEnd()
import { fire } from '../systems/pile.js';
import { trySuper } from '../systems/super.js';
import { ENERGY } from '../config.js';

export const GESTURES = [
  { k: 'peace', n: 'Znak V', d: 'Kažiprst i srednji prst gore: kad je energija puna, SUPERNOVA.', unlocked: true, hold: false,
    confirm: ENERGY.confirm,
    detect: h => h.up[1] && h.up[2] && !h.up[3] && !h.up[4],
    onHold() { trySuper(); } }, // na svakom frejmu, pa radi i kad se energija napuni dok držiš V

  { k: 'fist', n: 'Stisnuta šaka', d: 'Telekineza drži i privlači sav otpad oko tebe.', unlocked: true, hold: true,
    detect: h => h.fingers <= 1 },

  { k: 'open', n: 'Otvoren dlan', d: 'Pusti sve: otpad odleti u pravcu gde si okrenut.', unlocked: true, hold: false,
    detect: h => h.fingers >= 4,
    onStart() { fire(); } },

  // Primer za kasnije (zaključan): kažiprst ispružen = ručno vučeš gomilu ka pravcu ruke.
  // { k: 'point', n: 'Kažiprst', d: 'Pomeri otpad rukom.', unlocked: false, hold: true,
  //   detect: h => h.fingers === 1 && ..., onHold(dt) { ... } },
];
