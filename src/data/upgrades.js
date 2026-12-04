// Nadogradnje. Nova nadogradnja = nov unos ovde. Sve kuke dobijaju nivo (lv) kao prvi argument.
//   k: ključ  n: ime  d: opis  max: maksimalni nivo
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

// Polazne statistike pre nadogradnji.
export const BASE_STATS = () => ({ pull: 1, range: MAGNET.range, dmg: 1, spin: 1, light: 1, armor: 0, fire: 1, recall: 0, regen: 0 });

export const UPGRADES = [
  { k: 'mag', n: 'Jača telekineza', d: '+35% domet i snaga privlačenja. Teške stvari podižeš ranije.', max: 5,
    stats(s, lv) { s.pull += .35 * lv; s.range *= 1 + .3 * lv; } },

  { k: 'dmg', n: 'Kaljeni čelik', d: '+25% štete od svakog komada otpada.', max: 6,
    stats(s, lv) { s.dmg += .25 * lv; } },

  { k: 'spin', n: 'Turbo rotacija', d: 'Gomila se vrti 30% brže i jače udara.', max: 4,
    stats(s, lv) { s.spin += .3 * lv; } },

  { k: 'light', n: 'Aluminijumske kosti', d: 'Velika gomila te mnogo manje usporava.', max: 4,
    stats(s, lv) { s.light += .5 * lv; } },

  { k: 'armor', n: 'Zavareni spojevi', d: 'Svaki komad trpi još 2 udarca pre nego što otpadne.', max: 4,
    stats(s, lv) { s.armor += 2 * lv; } },

  { k: 'boom', n: 'Eksplozivni otpad', d: 'Ispaljen otpad eksplodira pri prvom pogotku.', max: 4,
    onProjectileHit(lv, it) { if (it.ex) return; it.ex = 1; explode(it.x, it.y, 55 + 22 * lv, (10 + 18 * lv) * S.dmg); } },

  { k: 'rust', n: 'Otrovna rđa', d: 'Udarci truju neprijatelje. Šteta kroz vreme.', max: 4,
    onHit(lv, e) { e.pt = 3; e.pd = Math.max(e.pd, 5 * lv); } },

  { k: 'tesla', n: 'Munja uma', d: 'Munja povremeno skače po najbližim neprijateljima. Jača što je gomila veća.', max: 4,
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
    stats(s, lv) { s.fire += .3 * lv; } },

  { k: 'shock', n: 'Udarni talas', d: 'Kad ispališ, talas odbaci i povredi sve oko tebe.', max: 3,
    onFire(lv) {
      const R = 240 + G.pileR;
      ring(P.x, P.y, R, '#2cf0ff', .4);
      for (const e of enemies) { const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d < R) hurtE(e, 15 * lv * S.dmg, dx / d, dy / d, 700); }
    } },

  { k: 'recall', n: 'Bumerang', d: 'Ispaljen otpad se sam vraća ka tebi sa celog otpada.', max: 1,
    stats(s, lv) { s.recall = lv; } },

  { k: 'hp', n: 'Debeli namotaj', d: '+30 maksimalnog zdravlja i puno lečenje.', max: 5,
    onPick() { P.mhp += 30; P.hp = P.mhp; } },

  { k: 'regen', n: 'Samopopravka', d: 'Obnavljaš 1.5 zdravlja u sekundi.', max: 3,
    stats(s, lv) { s.regen += 1.5 * lv; } },
];

// Nudi se kad su sve ostale nadogradnje na maksimumu.
export const FALLBACK = { k: 'heal', n: 'Popravka', d: 'Odmah vraća 50 zdravlja.', max: 99, once: true,
  onPick() { P.hp = Math.min(P.mhp, P.hp + 50); } };
