// Strip reči koje iskaču pri pogocima (POW, POP, BOOM...), na engleskom, kratko i često kao pop efekti u BTD6. Nova reč = novi string u nizu.
// c = boja slova, bg = oblačić, edge = ivica oblačića (slova iz data/palette.js), k = uvećanje fonta, spikes = broj šiljaka.
export const HIT_WORDS = {
  hit:   { words: ['POP', 'POP', 'PING', 'TINK', 'BONK', 'CLANK', 'THUD'], c: 'k', bg: 'w', edge: 'y', k: 1, spikes: 9 },
  big:   { words: ['POW!', 'BAM!', 'WHAM!', 'CRACK!', 'BONK!', 'SMACK!'], c: 'r', bg: 'y', edge: 'w', k: 2, spikes: 11 },
  kill:  { words: ['POP!', 'POW!', 'BOOM!', 'SMASH!', 'CRUNCH!', 'KAPOW!'], c: 'y', bg: 'r', edge: 'w', k: 2, spikes: 12 },
  boom:  { words: ['KABOOM!', 'BOOM!', 'BLAM!'], c: 'r', bg: 'y', edge: 'o', k: 2, spikes: 14 },
  boss:  { words: ['KABLAMMO!', 'KAPOWW!'], c: 'y', bg: 'r', edge: 'w', k: 3, spikes: 16 },
  fire:  { words: ['WHOOSH!', 'FWOOM!', 'ZOOM!'], c: 'B', bg: 'w', edge: 'b', k: 2, spikes: 10 },
  hurt:  { words: ['OUCH!', 'OOF!', 'ARGH!'], c: 'w', bg: 'R', edge: 'r', k: 2, spikes: 8 },
  super: { words: ['ZAPOW!', 'KRAKOOM!'], c: 'B', bg: 'b', edge: 'w', k: 3, spikes: 18 },
  combo: { words: [], c: 'k', bg: 'g', edge: 'w', k: 2, spikes: 12 },
};

// Pohvale za kombo (uzastopna ubistva). n = broj ubistava u nizu.
export const COMBO_WORDS = [
  { n: 5, txt: 'NICE!' }, { n: 10, txt: 'AWESOME!' }, { n: 15, txt: 'MAGNETIC!' },
  { n: 25, txt: 'UNSTOPPABLE!' }, { n: 40, txt: 'FORCE MASTER!' }, { n: 60, txt: 'LEGENDARY!' },
];

export const BOSS_TAGLINE = 'GLAVNI DROID STIŽE';
