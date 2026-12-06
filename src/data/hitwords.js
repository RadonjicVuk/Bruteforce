// Strip reči koje iskaču pri pogocima (POW, POP, BOOM...), na engleskom, kratko i često kao pop efekti u BTD6. Nova reč = novi string u nizu.
// Sitne i kratke, kao u BTD6, i samo kad pogodiš neprijatelja.
// c = boja slova, bg = oblačić, edge = ivica oblačića (slova iz data/palette.js), k = uvećanje fonta, spikes = broj šiljaka.
export const HIT_WORDS = {
  hit:  { words: ['POP', 'PING', 'TINK', 'BONK', 'CLANK'], c: 'k', bg: 'w', edge: 'w', k: 1, spikes: 7 },
  big:  { words: ['POW!', 'BAM!', 'WHAM!', 'CRACK!'], c: 'k', bg: 'y', edge: 'y', k: 1, spikes: 8 },
  kill: { words: ['POP!', 'POW!', 'BOOM!', 'SMASH!'], c: 'w', bg: 'r', edge: 'r', k: 1, spikes: 8 },
  boss: { words: ['KABOOM!'], c: 'y', bg: 'r', edge: 'y', k: 2, spikes: 10 },
};

export const BOSS_TAGLINE = 'HAILFIRE DROID STIŽE';
