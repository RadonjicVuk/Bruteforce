// Mape (izgled poda arene). Nova mapa = nov unos ovde; prodavnica (ui/screens.js) i crtanje (gfx/ground.js) je same pokupe.
//   k: ključ   n: ime   d: opis   price: cena u dinarima (RSD); 0 = besplatna, uvek kupljena. Server (tools/shop.mjs) naplaćuje baš ovu cenu
//   ramp: boje poda od najtamnije do najsvetlije; pod hangara se prefarba po svetlini (null = originalne boje)
//   stripe: [boja, boja] za trake upozorenja (umesto žuto-crnih)
//   mark: natpis na sletnoj platformi (bitmap font), markCol: njegova boja
//   outside: boja van arene   border: boja isprekidane ivice arene
//   deco: ukrasi i animacije poda iz gfx/mapdeco.js (motiv firme)
//   fx: boje živog poda (gfx/floorfx.js: trag, talasi, zvezde); bez njega duga
//   off: isključena mapa (Vuk: OTP i Payten zona su isključene)
//   plain: stari, običan pod (bez zvezda, živog poda i neonske ivice); to je glavna, besplatna mapa
// Kupovina: systems/maps.js (igra) + tools/shop.mjs (server, Payten).
const ALL = [
  { k: 'hangar', n: 'Hangar', d: 'Originalni hangar svemirske stanice.', price: 0,
    ramp: null, outside: '#121d29', border: '#ffe02c', plain: true },

  { k: 'neon', n: 'Neon hangar', d: 'Hangar svemirske stanice u neonu: pod svetli pod nogama i talasa se na svako ubistvo.', price: 120,
    ramp: ['#060414', '#110c2e', '#1d1648', '#2e2a70', '#6f6cc4'], stripe: ['#ff3cf0', '#16102e'],
    deco: 'neon', outside: '#03020a', border: '#ff3cf0' },

  { k: 'otp', n: 'OTP zona', d: 'Hangar u zelenim i belim bojama OTP banke.', price: 120,
    ramp: ['#03130a', '#0a3318', '#17602a', '#52ae30', '#e9f6e3'], stripe: ['#52ae30', '#ffffff'],
    mark: 'OTP BANKA', markCol: '#ffffff', deco: 'otp', off: true, fx: ['#52ae30', '#9be37a', '#ffffff', '#ffd84a'], outside: '#020c06', border: '#52ae30' },

  { k: 'payten', n: 'Payten zona', d: 'Hangar u crnoj, beloj i crvenoj boji Payten-a.', price: 120,
    ramp: ['#08080a', '#1b1b1f', '#36363c', '#8c8c94', '#f4f4f4'], stripe: ['#e4002b', '#ffffff'],
    mark: 'PAYTEN', markCol: '#e4002b', deco: 'payten', off: true, fx: ['#e4002b', '#ff5a74', '#ffffff'], outside: '#000000', border: '#e4002b' },
];

// off: true = mapa je isključena (nema je u prodavnici ni u igri), podaci ostaju za kasnije.
export const MAPS = ALL.filter(m => !m.off);
