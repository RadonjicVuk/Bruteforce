// Nadogradnje. Nova nadogradnja = nov unos ovde. Sve kuke dobijaju nivo (lv) kao prvi argument.
//   k: ključ  n: ime  d: opis  max: maksimalni nivo
//   tag: kategorija (boja kartice, vidi TAGS)   icon: pixel mreža ikonice (slova iz palette.js)
//   fx(lv): kratko šta nadogradnja daje na nivou lv; kartica prikazuje sada → posle izbora
//   stats(s, lv)            menja statistike (vidi BASE_STATS)
//   onPick(lv)              jednom, kad se izabere
//   update(lv, dt)          svaki frejm
//   onFire(lv)              kad igrač ispali gomilu
//   onHit(lv, e, dmg)       svaki put kad neprijatelj primi štetu
//   onProjectileHit(lv, it, e)  kad ispaljen komad pogodi neprijatelja
import { G, P, S, enemies, pile, bolts } from '../core/state.js';
import { MAGNET } from '../config.js';
import { SFX } from './sounds.js';
import { ring, sparks } from '../systems/fx.js';
import { hurtE, explode } from '../systems/combat.js';

// Kategorije nadogradnji: ime → slovo boje iz palette.js (boja oznake i okvira kartice).
export const TAGS = { NAPAD: 'r', PUCANJE: 'o', GOMILA: 'b', ODBRANA: 'B', KRETANJE: 'y', ZDRAVLJE: 'g' };

// Polazne statistike pre nadogradnji.
export const BASE_STATS = () => ({ pull: 1, range: MAGNET.range, dmg: 1, spin: 1, light: 1, armor: 0, fire: 1, recall: 0, regen: 0 });

export const UPGRADES = [
  { k: 'mag', n: 'Jača telekineza', d: '+35% snaga, +30% domet i +3 ukupna nosivost po nivou.', max: 5,
    tag: 'GOMILA', fx: lv => `snaga ${100 + 35 * lv}% · domet ${100 + 30 * lv}%`,
    icon: ['rr.....BB', 'rr.....BB', 'ss.....ss', 'ss.....ss', 'ss.....ss', 'sss...sss', '.sssssss.', '..sssss..'],
    stats(s, lv) { s.pull += .35 * lv; s.range *= 1 + .3 * lv; } },

  { k: 'dmg', n: 'Kaljeni čelik', d: '+25% štete od svakog komada otpada.', max: 6,
    tag: 'NAPAD', fx: lv => `šteta ${100 + 25 * lv}%`,
    icon: ['.......ww', '......wws', '.....wws.', '....wws..', '.y.wws...', '.yyws....', '..yy.....', '.y.yy....', 'y........'],
    stats(s, lv) { s.dmg += .25 * lv; } },

  { k: 'spin', n: 'Turbo rotacija', d: 'Gomila se vrti 30% brže i jače udara.', max: 4,
    tag: 'GOMILA', fx: lv => `vrtnja ${100 + 30 * lv}%`,
    icon: ['...bbbb..', '..b....bb', '.b....bbb', '.b.......', '.b.......', '.b.....b.', '..b...b..', '...bbb...'],
    stats(s, lv) { s.spin += .3 * lv; } },

  { k: 'light', n: 'Aluminijumske kosti', d: 'Velika gomila te mnogo manje usporava.', max: 4,
    tag: 'KRETANJE', fx: lv => `usporenje od gomile ${Math.round(100 / (1 + .5 * lv))}%`,
    icon: ['......yy', '.....yyy', '....yysy', '...yysy.', '..yysy..', '.yysy...', '.ysy....', 's.......'],
    stats(s, lv) { s.light += .5 * lv; } },

  { k: 'armor', n: 'Zavareni spojevi', d: 'Svaki komad trpi još 2 udarca pre nego što otpadne.', max: 4,
    tag: 'ODBRANA', fx: lv => `+${2 * lv} udarca po komadu`,
    icon: ['BBBBBBB', 'BsssssB', 'BswwwsB', 'BswwwsB', '.BswsB.', '.BsssB.', '..BsB..', '...B...'],
    stats(s, lv) { s.armor += 2 * lv; } },

  { k: 'boom', n: 'Eksplozivni otpad', d: 'Ispaljen otpad eksplodira pri prvom pogotku.', max: 4,
    tag: 'PUCANJE', fx: lv => `eksplozija ${55 + 22 * lv} · šteta ${10 + 18 * lv}`,
    icon: ['......oy', '.....o..', '..SSSS..', '.SwSSSS.', 'SwSSSSSS', 'SSSSSSSS', '.SSSSSS.', '..SSSS..'],
    onProjectileHit(lv, it) { if (it.ex) return; it.ex = 1; explode(it.x, it.y, 55 + 22 * lv, (10 + 18 * lv) * S.dmg); } },

  { k: 'rust', n: 'Otrovna rđa', d: 'Udarci truju neprijatelje. Šteta kroz vreme.', max: 4,
    tag: 'NAPAD', fx: lv => `otrov ${5 * lv} štete/s`,
    icon: ['...g....', '..ggg...', '..ggg...', '.ggwgg..', 'gggwggg.', 'ggggggg.', '.ggGgg..', '..GGG...'],
    onHit(lv, e) { e.pt = 3; e.pd = Math.max(e.pd, 5 * lv); } },

  { k: 'tesla', n: 'Munja uma', d: 'Munja povremeno skače po najbližim neprijateljima. Jača što je gomila veća.', max: 4,
    tag: 'NAPAD', fx: lv => `${1 + lv} skoka · svakih ${(1.8 / (1 + lv * .25)).toFixed(1)} s`,
    icon: ['....bbb', '...bbb.', '..bbb..', '.bbbbbb', '....bb.', '...bb..', '..bb...', '.b.....'],
    update(lv, dt) {
      if (!enemies.length) return;
      G.vars.teslaT = (G.vars.teslaT ?? 1) - dt;
      if (G.vars.teslaT > 0) return;
      G.vars.teslaT = 1.8 / (1 + lv * .25);
      let from = { x: P.x, y: P.y }, R = 300 + G.pileR;
      const hit = new Set(), dmg = (8 + pile.length * .12) * lv * S.dmg;
      for (let c = 0; c < 1 + lv; c++) {
        let best = null, bd = R * R;
        for (const e of enemies) { if (e.dead || hit.has(e)) continue; const q = (e.x - from.x) ** 2 + (e.y - from.y) ** 2; if (q < bd) { bd = q; best = e; } }
        if (!best) break;
        hit.add(best);
        bolts.push({ a: { x: from.x, y: from.y }, b: { x: best.x, y: best.y }, l: .18 });
        sparks(best.x, best.y, 6, 250, '#2cf0ff');
        hurtE(best, dmg, 0, 0, 0);
        from = best; R = 220;
      }
      if (hit.size) SFX.zap();
    } },

  { k: 'cannon', n: 'Topovska cev', d: 'Ispaljivanje +30% brže, jače, kraće punjenje.', max: 4,
    tag: 'PUCANJE', fx: lv => `ispaljivanje ${100 + 30 * lv}%`,
    icon: ['....o...', '....oo..', 'ssssooo.', 'ssssoooo', 'ssssooo.', '....oo..', '....o...'],
    stats(s, lv) { s.fire += .3 * lv; } },

  { k: 'shock', n: 'Udarni talas', d: 'Kad ispališ, talas odbaci i povredi sve oko tebe.', max: 3,
    tag: 'PUCANJE', fx: lv => `talas ${15 * lv} štete`,
    icon: ['..bbbbb..', '.b.....b.', 'b..bbb..b', 'b.b...b.b', 'b.b.w.b.b', 'b.b...b.b', 'b..bbb..b', '.b.....b.', '..bbbbb..'],
    onFire(lv) {
      const R = 240 + G.pileR;
      ring(P.x, P.y, R, '#2cf0ff', .4);
      for (const e of enemies) { const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d < R) hurtE(e, 15 * lv * S.dmg, dx / d, dy / d, 700); }
    } },

  { k: 'recall', n: 'Bumerang', d: 'Ispaljen otpad se sam vraća ka tebi sa celog otpada.', max: 1,
    tag: 'PUCANJE', fx: lv => lv ? 'otpad se vraća' : 'otpad ostaje gde padne',
    icon: ['yyyy....', 'yyyyy...', '...yyy..', '....yyy.', '....yyy.', '...yyy..', 'yyyyy...', 'yyyy....'],
    stats(s, lv) { s.recall = lv; } },

  { k: 'hp', n: 'Debeli namotaj', d: '+30 maksimalnog zdravlja i puno lečenje.', max: 5,
    tag: 'ZDRAVLJE', fx: lv => `max zdravlje +${30 * lv}`,
    icon: ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'],
    onPick() { P.mhp += 30; P.hp = P.mhp; } },

  { k: 'regen', n: 'Samopopravka', d: 'Obnavljaš 1.5 zdravlja u sekundi.', max: 3,
    tag: 'ZDRAVLJE', fx: lv => `+${1.5 * lv} zdravlja/s`,
    icon: ['..ggg..', '..gwg..', 'ggggggg', 'gwwwwwg', 'ggggggg', '..gwg..', '..ggg..'],
    stats(s, lv) { s.regen += 1.5 * lv; } },
];

// Nudi se kad su sve ostale nadogradnje na maksimumu.
export const FALLBACK = { k: 'heal', n: 'Popravka', d: 'Odmah vraća 50 zdravlja.', max: 99, once: true,
  tag: 'ZDRAVLJE', icon: ['..rrr..', '..rwr..', 'rrrrrrr', 'rwwwwwr', 'rrrrrrr', '..rwr..', '..rrr..'],
  onPick() { P.hp = Math.min(P.mhp, P.hp + 50); } };
