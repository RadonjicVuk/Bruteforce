// Muzika: originalne teme u duhu svemirske opere (fanfare limenih duvača, vojni doboš, timpani), u chiptune zvuku.
// Nisu prepisane melodije iz filmova, samo stil. Nova pesma = nov unos u TRACKS; koja svira kad bira systems/music.js.
//   bpm: tempo   bars: broj taktova (svaki takt = 16 šesnaestina)   loop: ponavlja se (false = odsvira jednom)
//   delay: sekundi tišine pre početka (npr. da prvo prođe zvuk poraza)   rush: ubrzava sa brojem neprijatelja (MUSIC.rush*)
//   voices: { wave, vol, notes, cut?, vib?, shift? }: notes su tokeni odvojeni razmakom, jedan po šesnaestini:
//           'D4', 'Bb3', 'F#5' = nota, '-' = drži prethodnu, '.' = tišina. cut = niskopropusni filter (Hz),
//           vib = vibrato (deo frekvencije), shift = pomeraj u polustepenima (npr. -12 = oktava niže)
//   drums: jedan znak po šesnaestini: k bas bubanj, t timpan, s doboš, r tihi doboš (rolna), h činela, '.' ništa
import { mnote, mnoise } from '../core/audio.js';

// --- pomoćne funkcije za pisanje taktova ---
const hold = (n, len = 16) => [n, ...Array(len - 1).fill('-')].join(' ');
const whole = (...ns) => ns.map(n => hold(n)).join(' '); // svaka nota traje ceo takt
const REST = hold('.');
const rep = (s, k) => Array(k).fill(s).join(' ');
// Ritam p (16 znakova: x, y, z = prvi, drugi, treći ton akorda, '-' drži, '.' tišina) za svaki akord ('D3 A3').
const pat = (p, ...chords) => chords.map(c => { const n = c.split(' '); return [...p].map(ch => ch === 'x' ? n[0] : ch === 'y' ? n[1] : ch === 'z' ? n[2] : ch).join(' '); }).join(' ');

// Bubnjevi (t = vreme u sekundama audio sata).
export const DRUMS = {
  k: t => mnote(120, t, .22, 'triangle', .35, { f2: 40 }),
  t: t => { mnote(98, t, .55, 'triangle', .32, { f2: 70 }); mnoise(t, .25, .06, 400); },
  s: t => { mnoise(t, .14, .16, 2200, 'highpass'); mnote(190, t, .07, 'square', .03, { f2: 120 }); },
  r: t => mnoise(t, .07, .06, 2600, 'highpass'),
  h: t => mnoise(t, .03, .035, 7000, 'highpass'),
};

const LEAD = { wave: 'square', cut: 2600, vib: .006 };

export const TRACKS = {
  // Početna strana: herojska fanfara u B-duru.
  menu: { bpm: 104, bars: 8, loop: true,
    voices: [
      { ...LEAD, vol: .05, notes: [
        'Bb4 - - D5 F5 - - - - - - - Eb5 - D5 -',
        'C5 - - - Bb4 - - - G4 - - - - - - -',
        'G4 - - Bb4 Eb5 - - - - - - - F5 - G5 -',
        'A5 - - - - - - - F5 - - - C5 - - -',
        'Bb4 - - D5 F5 - - - Bb5 - - - A5 - G5 -',
        'G5 - - - F5 - Eb5 - F5 - - - - - - -',
        'Eb5 - - - C5 - - - Ab4 - C5 - Eb5 - - -',
        'D5 - - - - - - - C5 - - - . . . .',
      ].join(' ') },
      { wave: 'triangle', vol: .07, notes: whole('D4', 'Eb4', 'G4', 'A4', 'D4', 'G4', 'C4', 'A4') },
      { wave: 'triangle', vol: .06, notes: whole('F4', 'G4', 'Bb4', 'C5', 'F4', 'Bb4', 'Eb4', 'C5') },
      { wave: 'triangle', vol: .2, notes: pat('x...y...x.x.y...', 'Bb2 Bb3', 'C3 C4', 'Eb3 Eb4', 'F2 F3', 'Bb2 Bb3', 'Eb3 Eb4', 'Ab2 Ab3', 'F2 F3') },
    ],
    drums: 't...s...t...s.rr'.repeat(7) + 't...s.s.rrrrssss' },

  // Talas: marš u d-molu. Prvih 8 taktova rogovi i ostinato, drugih 8 i glavna melodija.
  battle: { bpm: 126, bars: 16, loop: true, rush: true,
    voices: [
      { wave: 'sawtooth', cut: 2200, vib: .005, vol: .045, notes: rep(REST, 8) + ' ' + [
        'D5 - - - - - - - A4 - - - D5 - E5 -',
        'F5 - - - E5 - D5 - E5 - - - - - - -',
        'D5 - - - - - - - F5 - - - Bb5 - - -',
        'A5 - - - G5 - - - E5 - - - C5 - - -',
        'D5 - - - - - - - A5 - - - - - G5 -',
        'F5 - - - - - E5 - D5 - - - Bb4 - - -',
        'C5 - - - D5 - - - F5 - - - E5 - D5 -',
        'C#5 - - - - - - - E5 - - - A4 - - -',
      ].join(' ') },
      { wave: 'square', cut: 1500, vib: .004, vol: .035, notes: rep(whole('A3', 'A3', 'D4', 'E4', 'F4', 'G4', 'F4', 'E4'), 2) }, // rogovi
      { wave: 'square', cut: 1800, vol: .028, notes: rep(pat('x.xxy.x.x.xxy.x.', 'D3 A3', 'D3 A3', 'Bb2 F3', 'C3 G3', 'D3 A3', 'G2 D3', 'Bb2 F3', 'A2 E3'), 2) }, // ostinato
      { wave: 'triangle', vol: .2, notes: rep(pat('x...x...x...x.x.', 'D3', 'D3', 'Bb2', 'C3', 'D3', 'G2', 'Bb2', 'A2'), 2) },
    ],
    drums: ('k.h.s.h.k.k.s.ss'.repeat(7) + 'k.h.s.h.rrrrssss').repeat(2) },

  // Bos: teška, spora tema u c-molu, melodija udvojena oktavom niže.
  boss: { bpm: 92, bars: 8, loop: true,
    voices: [
      ...[0, -12].map((shift, i) => ({ wave: i ? 'square' : 'sawtooth', cut: i ? 900 : 1500, vib: .005, vol: i ? .03 : .055, shift, notes: [
        'C4 - - - - - - - - - - - Eb4 - D4 -',
        'C4 - - - - - - - Ab3 - - - - - - -',
        'G4 - - - - - - - F#4 - - - G4 - - -',
        'Ab4 - - - - - - - F4 - - - Db4 - - -',
        'C5 - - - - - - - B4 - - - C5 - - -',
        'Eb5 - - - D5 - - - C5 - - - Ab4 - - -',
        'G4 - - - Ab4 - - - F4 - - - Eb4 - - -',
        'D4 - - - - - - - B3 - - - G3 - - -',
      ].join(' ') })),
      { wave: 'triangle', vol: .06, notes: whole('Eb4', 'C4', 'Eb4', 'F4', 'Eb4', 'C4', 'Ab3', 'B3') },
      { wave: 'triangle', vol: .05, notes: whole('G4', 'Eb4', 'G4', 'Ab4', 'G4', 'Eb4', 'C4', 'D4') },
      { wave: 'square', cut: 1200, vol: .03, notes: pat('x.xxx.xxx.xxx.y.', 'C3 Eb3', 'Ab2 C3', 'C3 Eb3', 'Db3 F3', 'C3 Eb3', 'Ab2 C3', 'F2 Ab2', 'G2 B2') },
      { wave: 'triangle', vol: .22, notes: pat('x-------x-------', 'C3', 'Ab2', 'C3', 'Db3', 'C3', 'Ab2', 'F2', 'G2') },
    ],
    drums: 't...t...t...s.s.'.repeat(7) + 't.t.t.t.ssssssss' },

  // Predah (kraj talasa, izbor nadogradnje, uputstvo): mirna, tajanstvena tema sa harfom.
  calm: { bpm: 76, bars: 8, loop: true,
    voices: [
      { wave: 'triangle', vol: .15, vib: .006, notes: [
        'E5 - - - - - - - - - - - D5 - C5 -',
        'A4 - - - - - - - - - - - - - - -',
        'G4 - - - - - - - C5 - - - E5 - - -',
        'D5 - - - - - - - - - - - - - - -',
        'E5 - - - - - - - A5 - - - G5 - - -',
        'F5 - - - - - - - E5 - - - C5 - - -',
        'D5 - - - - - - - F5 - - - A5 - - -',
        'G#5 - - - - - - - - - - - B4 - - -',
      ].join(' ') },
      { wave: 'square', cut: 1600, vol: .016, notes: pat('x.y.z.y.x.y.z.y.', 'A3 C4 E4', 'F3 A3 C4', 'C4 E4 G4', 'G3 B3 D4', 'A3 C4 E4', 'F3 A3 C4', 'D4 F4 A4', 'E3 G#3 B3') },
      { wave: 'triangle', vol: .16, notes: whole('A2', 'F2', 'C3', 'G2', 'A2', 'F2', 'D3', 'E2') },
    ],
    drums: '' },

  // Poraz: kratka tužna tema, jednom, posle zvuka pada.
  over: { bpm: 66, bars: 4, loop: false, delay: 1.4,
    voices: [
      { wave: 'triangle', vol: .16, vib: .006, notes: 'A4 - - - - - - - G4 - - - F4 - - - E4 - - - - - - - D4 - - - C#4 - - - ' + hold('D4') + ' ' + REST },
      { wave: 'triangle', vol: .1, notes: whole('D3', 'Bb2', 'A2', 'D3') },
      { wave: 'triangle', vol: .07, notes: whole('F3', 'D3', 'E3', 'F3') },
    ],
    drums: 't...............' + '.'.repeat(48) },
};
