// Koji skinovi igrača su kupljeni i koji je izabran. Kupovina i čuvanje su zajednički sa mapama: systems/shop.js.
// Prefarbavanje sheeta radi gfx/sheets.js (pita selectedSkin pri crtanju).
import { SKINS } from '../data/skins.js';
import { collection } from './shop.js';

const C = collection('skin', SKINS, 'magnetko.skins', 'skin');

export const ownsSkin = C.owns;
export const selectedSkin = C.selected;
export const selectSkin = C.select;
export const buySkin = C.buy;
