// Nadogradnje: 9 kartica, svaka do nivoa 3. Nova nadogradnja = nov unos ovde. Sve kuke dobijaju nivo (lv) kao prvi argument.
//   k: ključ   n: ime (kaže efekat)   d: duži opis (za debug i čitače ekrana)   max: najveći nivo (3)
//   tag: kategorija (boja kartice, vidi TAGS)
//   glove: ikonica na kartici = poza iz igre koju kartica jača: fist | palm | gun | two (dve pesnice) | heart (pasivno)
//   lines: tačno šta dobijaš na nivou 1, 2 i 3, najviše četiri reči (kartica pokazuje samo red sledećeg nivoa)
//   scene: mini animacija na kartici (gfx/cardscenes.js); nivo 3 je EVOLUCIJA (zlatna kartica, novo ponašanje)
//   stats(s, lv)            menja statistike (vidi BASE_STATS); lv je ukupan nivo, pa se nivoi sabiraju unutra
//   onPick(lv)              jednom, kad se izabere
//   hp(lv)                  koliko maksimalnog zdravlja nadogradnja dodaje na nivou lv (debug ga koristi)
//   update(lv, dt) · onFire(lv) · onHit(lv, e, dmg) · onProjectileHit(lv, it, e)
// Balans: nivo 1 i 2 daju oko +20 do 30% kao stare kartice, nivo 3 daje novo ponašanje umesto većeg broja.
import { P, S } from '../core/state.js';
import { MAGNET } from '../config.js';
import { explode } from '../systems/combat.js';
import { ftext } from '../systems/fx.js';

// Kategorije nadogradnji: ime → slovo boje iz palette.js (boja oznake, trake i manžetne rukavice).
export const TAGS = { GOMILA: 'B', ODBRANA: 'n', PUCANJE: 'o', BLASTER: 'b', SUPER: 'p', ZDRAVLJE: 'g', NAPAD: 'r', KRETANJE: 'y' };

// Polazne statistike pre nadogradnji. Sistemi čitaju samo ove brojeve, nikad ime nadogradnje.
export const BASE_STATS = () => ({
  pull: 1, range: MAGNET.range, dmg: 1, spin: 1, light: 1, armor: 0, fire: 1, regen: 0,
  capN: 0, capM: 0,          // dodatni komadi i nosivost gomile
  pullHit: 0,                // otpad koji magnet vuče udara neprijatelje na putu (deo njegove štete)
  knock: 1, grind: 0, ram: 1, // ram = šteta gomile pri udaru (vrtnja)        // odbacivanje gomilom; grind = dok stojiš, gomila se vrti duplo i udara punom snagom
  crumble: 0, thorns: 0,     // komad se raspada kasnije (s); šteta neprijatelju koji grize gomilu
  fireCd: 1, recoil: 1, pierce: 0, // punjenje i trzaj ispaljivanja; ispaljen otpad probija neprijatelje
  recall: 0, recallR: 0, recallPull: 1, recallHit: 0, // bumerang: domet vraćanja, jačina, šteta na povratku
  boomP: 0, boomR: 0, boomD: 0, // šansa da ispaljen komad eksplodira, poluprečnik, šteta
  shotRate: 1, shotDmg: 1, homing: 0, shotPierce: 0, // blaster: brzina paljbe, navođenje (rad/s), kroz koliko neprijatelja prolazi
  energy: 1, novaR: 1, novaDmg: 1, echo: 0, // supernova: punjenje, domet, šteta, drugi talas
  grabHeal: 0,               // zdravlje za svaki komad koji magnet prikupi na gomilu
});

export const UPGRADES = [
  { k: 'mag', n: 'Veći magnet', tag: 'GOMILA', glove: 'fist', scene: 'mag', max: 3,
    d: 'Telekineza vuče sa veće daljine. Na 2. nivou nosiš komad više, a na 3. otpad koji vučeš udara neprijatelje usput.',
    lines: ['+30% domet, +1 komad', '+1 komad, lakše', 'otpad udara usput'],
    stats(s, lv) { s.range *= 1.3; s.pull += .3; s.capN += 1; s.capM += 4; if (lv >= 2) { s.capN += 1; s.capM += 6; s.light *= 1.33; } if (lv >= 3) s.pullHit = .5; } },

  { k: 'spin', n: 'Brža vrtnja', tag: 'GOMILA', glove: 'fist', scene: 'spin', max: 3,
    d: 'Gomila se vrti brže i jače udara. Na 3. nivou, kad stojiš, gomila melje punom snagom.',
    lines: ['+30% vrtnja', '+30% udarac', 'stani i melji'],
    stats(s, lv) { s.spin += .3 * Math.min(lv, 2); s.ram += .25 * Math.min(lv, 2); if (lv >= 2) s.knock *= 1.3; if (lv >= 3) s.grind = 1; } },

  { k: 'armor', n: 'Čvršći oklop', tag: 'ODBRANA', glove: 'fist', scene: 'armor', max: 3,
    d: 'Komadi gomile trpe više udaraca i sporije trunu. Na 3. nivou neprijatelj koji grize gomilu prima štetu.',
    lines: ['+2 udarca komadu', '+2, sporije trune', 'grize? boli ga'],
    stats(s, lv) { s.armor += 2 * Math.min(lv, 2); if (lv >= 2) s.crumble += 10; if (lv >= 3) s.thorns = 8; } },

  { k: 'cannon', n: 'Jači hitac', tag: 'PUCANJE', glove: 'palm', scene: 'cannon', max: 3,
    d: 'Ispaljen otpad leti brže i jače udara, puniš brže. Na 3. nivou ispaljen otpad probija neprijatelje.',
    lines: ['+30% šteta', 'brže punjenje', 'probija sve'],
    stats(s, lv) { s.fire += .3; s.dmg += .15 * Math.min(lv, 2); if (lv >= 2) { s.fireCd *= .73; s.recoil *= .5; } if (lv >= 3) s.pierce = 1; } },

  { k: 'recall', n: 'Otpad se vraća', tag: 'PUCANJE', glove: 'palm', scene: 'rec', max: 3,
    d: 'Ispaljen otpad se sam vraća ka tebi dok telekineza vuče. Na 3. nivou udara neprijatelje i na povratku.',
    lines: ['vraća se blizu', 'sa cele mape', 'udara i nazad'],
    stats(s, lv) { s.recall = 1; s.recallR = lv >= 2 ? MAGNET.recallRange : 600; if (lv >= 2) s.recallPull = 1.6; if (lv >= 3) s.recallHit = .6; } },

  { k: 'boom', n: 'Otpad eksplodira', tag: 'PUCANJE', glove: 'palm', scene: 'boom', max: 3,
    d: 'Deo ispaljenog otpada eksplodira pri prvom pogotku. Na 3. nivou svaki komad.',
    lines: ['1 od 3 komada', '2 od 3 komada', 'svaki komad'],
    stats(s, lv) { s.boomP = [0, .34, .67, 1][lv]; s.boomR = [0, 65, 75, 85][lv]; s.boomD = [0, 22, 28, 34][lv]; },
    onProjectileHit(lv, it) { if (it.ex) return; it.ex = 1; if (Math.random() < S.boomP) explode(it.x, it.y, S.boomR, S.boomD * S.dmg); } },

  { k: 'blast', n: 'Pametni blaster', tag: 'BLASTER', glove: 'gun', scene: 'blast', max: 3,
    d: 'Blaster puca brže. Na 2. nivou meci traže najbližu metu, a na 3. prolaze kroz neprijatelja.',
    lines: ['+30% paljba i šteta', 'metak traži metu', 'metak probija'],
    stats(s, lv) { s.shotRate *= 1.3; s.shotDmg *= 1.25; if (lv >= 2) { s.homing = 3.5; s.shotDmg *= 1.25; } if (lv >= 3) s.shotPierce = 1; } },

  { k: 'nova', n: 'Jača supernova', tag: 'SUPER', glove: 'two', scene: 'nova', max: 3,
    d: 'Supernova se puni brže i dalje udara. Na 3. nivou ide i drugi talas, a razbacani otpad se vraća u gomilu.',
    lines: ['+40% punjenje', '+25% domet', 'eho: dupli talas'],
    stats(s, lv) { s.energy *= 1.4; if (lv >= 2) { s.novaR *= 1.25; s.novaDmg *= 1.3; } if (lv >= 3) s.echo = 1; } },

  { k: 'heal', n: 'Otpad leči', tag: 'ZDRAVLJE', glove: 'heart', scene: 'heal', max: 3,
    d: 'Svaki komad otpada koji magnet prikupi vraća zdravlje. Na 2. nivou i više maksimalnog zdravlja.',
    lines: ['svaki komad +1 HP', '+30 maks. zdravlja', 'svaki komad +2 HP'],
    hp: lv => (lv >= 2 ? 30 : 0),
    stats(s, lv) { s.grabHeal = lv >= 3 ? 2 : 1; },
    onPick(lv) { const add = this.hp(lv) - this.hp(lv - 1); if (add) { P.mhp += add; P.hp = Math.min(P.mhp, P.hp + add); ftext(P.x, P.y - 34, '+' + add + ' MAKS', '#3cf04a', 18); } } },
];

// Nudi se kad su sve ostale nadogradnje na maksimumu.
export const FALLBACK = { k: 'heal50', n: 'Popravka', d: 'Odmah vraća pola zdravlja.', max: 99, once: true,
  tag: 'ZDRAVLJE', glove: 'heart', scene: 'heal', lines: ['pola zdravlja nazad'],
  onPick() { P.hp = Math.min(P.mhp, P.hp + P.mhp * .5); } };
