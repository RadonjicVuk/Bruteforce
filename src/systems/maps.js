// Koje mape su kupljene i koja je izabrana. Kupovina i čuvanje su zajednički sa skinovima: systems/shop.js.
import { MAPS } from '../data/maps.js';
import { collection } from './shop.js';

const C = collection('map', MAPS, 'magnetko.maps', 'mapa');

export const owns = C.owns;
export const selectedMap = C.selected;
export const selectMap = C.select;
export const buyMap = C.buy;
