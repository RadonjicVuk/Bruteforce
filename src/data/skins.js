// Skinovi igrača (prefarbani sprite sheet junaka). Nov skin = nov unos ovde; prodavnica (ui/screens.js),
// crtanje (gfx/sheets.js) i server (tools/shop.mjs) ga sami pokupe.
//   k: ključ   n: ime   d: opis   price: cena u dinarima (RSD); 0 = besplatan, uvek kupljen. Server naplaćuje baš ovu cenu
//   role: čiji sheet se prefarbava (data/sheets.js)   col: boja kartice u prodavnici
//   paint: prefarbavanje po grupama piksela (gfx/pixel.js → skinPixel); null = originalne boje
//     warm  = tunika, kosa, lice (smeđe/narandžasto)   cool = pantalone i čizme (tamnoplavo)   blade = mač (svetlo cijan)
//     svaka grupa: h = nova nijansa (0–360), s = množi zasićenje, l = množi svetlinu
//   off: isključen skin (nema ga u prodavnici ni u igri), podaci ostaju za kasnije
const ALL = [
  { k: 'jedi', n: 'Džedaj', d: 'Originalni izgled: smeđa tunika i plavi mač.', price: 0, role: 'player', col: '#4fd8ff', paint: null },

  { k: 'sith', n: 'Sit', d: 'Crni plašt i crveni mač. Mračna strana sile.', price: 100, role: 'player', col: '#ff2b3a',
    paint: { warm: { h: 350, s: .15, l: .42 }, cool: { h: 0, s: .5, l: .8 }, blade: { h: 355, s: 1.2, l: 1 } } },

  { k: 'zlato', n: 'Zlatni', d: 'Sve zlato i beli mač. Za igrače koji vole da se vide.', price: 150, role: 'player', col: '#ffd84a',
    paint: { warm: { h: 45, s: 1.4, l: 1.35 }, cool: { h: 35, s: 1, l: 1.2 }, blade: { h: 50, s: .15, l: 1.3 } } },

  { k: 'otrov', n: 'Otrovni', d: 'Kiselo zelena tunika i ljubičasti mač.', price: 100, role: 'player', col: '#3cf04a',
    paint: { warm: { h: 110, s: 1.3, l: 1.05 }, cool: { h: 270, s: 1.2, l: 1 }, blade: { h: 290, s: 1.2, l: 1 } } },

  { k: 'led', n: 'Ledeni', d: 'Ledeno plava odeća i beli mač.', price: 120, role: 'player', col: '#bfe9ff',
    paint: { warm: { h: 200, s: .8, l: 1.45 }, cool: { h: 215, s: .6, l: 1.6 }, blade: { h: 190, s: .25, l: 1.2 } } },
];

export const SKINS = ALL.filter(s => !s.off);
