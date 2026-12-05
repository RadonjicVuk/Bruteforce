// Mape (izgled poda arene). Nova mapa = nov unos ovde; prodavnica (ui/screens.js) i crtanje (gfx/ground.js) je same pokupe.
//   k: ključ   n: ime   d: opis   price: cena u dinarima (RSD); 0 = besplatna, uvek kupljena. Server (tools/shop.mjs) naplaćuje baš ovu cenu
//   ramp: boje poda od najtamnije do najsvetlije; pod hangara se prefarba po svetlini (null = originalne boje)
//   stripe: [boja, boja] za trake upozorenja (umesto žuto-crnih)
//   mark: natpis na sletnoj platformi (bitmap font), markCol: njegova boja
//   outside: boja van arene   border: boja isprekidane ivice arene
//   deco: ukrasi i animacije poda iz gfx/mapdeco.js (motiv firme)
// Kupovina: systems/maps.js (igra) + tools/shop.mjs (server, Payten).
export const MAPS = [
  { k: 'hangar', n: 'Hangar', d: 'Originalni hangar svemirske stanice.', price: 0,
    ramp: null, outside: '#121d29', border: '#ffe02c' },

  { k: 'otp', n: 'OTP zona', d: 'Hangar u zelenim i belim bojama OTP banke.', price: 120,
    ramp: ['#03130a', '#0a3318', '#17602a', '#52ae30', '#e9f6e3'], stripe: ['#52ae30', '#ffffff'],
    mark: 'OTP BANKA', markCol: '#ffffff', deco: 'otp', outside: '#020c06', border: '#52ae30' },

  { k: 'payten', n: 'Payten zona', d: 'Hangar u crnoj, beloj i crvenoj boji Payten-a.', price: 120,
    ramp: ['#08080a', '#1b1b1f', '#36363c', '#8c8c94', '#f4f4f4'], stripe: ['#e4002b', '#ffffff'],
    mark: 'PAYTEN', markCol: '#e4002b', deco: 'payten', outside: '#000000', border: '#e4002b' },
];
