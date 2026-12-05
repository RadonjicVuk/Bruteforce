// Strip reči koje iskaču pri pogocima, kao u stripu. Nova reč = novi string u nizu.
// c = boja slova, bg = oblačić, edge = ivica oblačića (slova iz data/palette.js), k = uvećanje fonta, spikes = broj šiljaka.
export const HIT_WORDS = {
  hit:   { words: ['KLIK', 'TUP', 'BAM', 'TOK', 'KLANK', 'ZVEK', 'BOC', 'PUC'], c: 'k', bg: 'w', edge: 'y', k: 1, spikes: 9 },
  big:   { words: ['TRAS!', 'BAM!', 'KRC!', 'PRAS!', 'TRES!', 'ZVEKK!', 'BENG!'], c: 'r', bg: 'y', edge: 'o', k: 2, spikes: 11 },
  kill:  { words: ['BUM!', 'TRAS!', 'KRŠ!', 'PRAS!', 'ŠKRC!', 'PUF!', 'KRAH!'], c: 'y', bg: 'r', edge: 'o', k: 2, spikes: 12 },
  boom:  { words: ['BUUM!', 'KABUM!', 'BUM!', 'BRUM!'], c: 'r', bg: 'o', edge: 'y', k: 2, spikes: 14 },
  boss:  { words: ['KABUUUM!', 'KRAJ!'], c: 'y', bg: 'r', edge: 'w', k: 3, spikes: 16 },
  fire:  { words: ['FIJU!', 'ŠUUŠ!', 'VUUM!', 'ZUUM!'], c: 'B', bg: 'w', edge: 'b', k: 2, spikes: 10 },
  hurt:  { words: ['AU!', 'JAO!', 'UH!', 'AJ!'], c: 'w', bg: 'R', edge: 'r', k: 2, spikes: 8 },
  super: { words: ['FUUŠŠ!', 'VRUUM!'], c: 'B', bg: 'b', edge: 'w', k: 3, spikes: 18 },
  combo: { words: [], c: 'k', bg: 'g', edge: 'w', k: 2, spikes: 12 },
};

// Pohvale za kombo (uzastopna ubistva). n = broj ubistava u nizu.
export const COMBO_WORDS = [
  { n: 5, txt: 'SJAJNO!' }, { n: 10, txt: 'RAZBIJAŠ!' }, { n: 15, txt: 'MAGNETNO!' },
  { n: 25, txt: 'NEZAUSTAVLJIV!' }, { n: 40, txt: 'SILA JE S TOBOM!' }, { n: 60, txt: 'LEGENDA!' },
];

// Strip table na početku talasa: nasumičan podnaslov ispod "TALAS N".
export const WAVE_TAGLINES = ['SPREMI MAGNET!', 'STIŽU DROIDI!', 'SKUPLJAJ OTPAD!', 'DRŽI GOMILU!', 'BEZ PANIKE!', 'NAVALI!'];
export const BOSS_TAGLINE = 'GLAVNI DROID STIŽE';
