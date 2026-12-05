// Pokreti rukama (obe ruke). Nov pokret = nov unos ovde, sistem (systems/gestures.js) ga sam prepoznaje i poziva.
//   k: ključ   n: ime   d: opis
//   unlocked: da li je dostupan od početka (kasnije ga nadogradnja može otključati)
//   detect(h): da li ruke trenutno prave ovaj pokret. h = hand iz core/state.js,
//              h.hands = vidljive ruke: { x, y, fingers, up, fist, open, slot, lm }
//              Prvi unos koji odgovara pobeđuje, pa preciznije pokrete stavljaj gore.
//   hold: true dok traje pokret telekineza privlači otpad (G.hold)
//   confirm: koliko sekundi pokret mora da traje pre nego što se prihvati (podrazumevano HAND.confirm)
//   Kuke: onStart(), onHold(dt), onEnd()
// Kretanje (od otvorene šake ka pesnici) računa systems/gestures.js → handMove(), svaki frejm.
import { fire } from '../systems/pile.js';
import { trySuper } from '../systems/super.js';
import { ENERGY } from '../config.js';
import { isGun } from '../systems/blaster.js';

const two = h => h.hands.length === 2;
const fists = h => h.hands.filter(x => x.fist).length;
const opens = h => h.hands.filter(x => x.open).length;
const grips = h => h.hands.filter(x => x.fist || isGun(x)).length; // pesnica ili pištolj (blaster)

export const GESTURES = [
  { k: 'fist2', n: 'Dve pesnice', d: 'Obe ruke stisnute: kad je energija puna, SUPERNOVA.', unlocked: true, hold: true,
    confirm: ENERGY.confirm,
    detect: h => two(h) && fists(h) === 2,
    onHold() { trySuper(); } }, // na svakom frejmu, pa radi i kad se energija napuni dok držiš

  { k: 'move', n: 'Pesnica + dlan', d: 'Ideš od otvorene šake ka pesnici (ili ka pištolju, pa usput pucaš), telekineza skuplja otpad.', unlocked: true, hold: true,
    detect: h => two(h) && grips(h) === 1 && opens(h) === 1 },

  { k: 'open2', n: 'Dva dlana', d: 'Otvoriš i pesnicu: otpad odleti u pravcu kretanja.', unlocked: true, hold: false,
    detect: h => two(h) && opens(h) === 2,
    onStart() { fire(); } },
];
