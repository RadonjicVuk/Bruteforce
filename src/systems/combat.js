// Šteta, smrt neprijatelja, povreda igrača i eksplozije.
import { G, P, S, enemies, corpses } from '../core/state.js';
import { SHEETS } from '../data/sheets.js';
import { PLAYER, WAVES, JUICE } from '../config.js';
import { DEBRIS } from '../data/junk.js';
import { rnd, TAU } from '../util/math.js';
import { SFX } from '../data/sounds.js';
import { part, sparks, ring, ftext, hitstop, banner, shake, flash, word, puff, decal, comboKill, slowmo } from './fx.js';
import { emit } from './upgrades.js';
import { queueScrap } from './junk.js';
import { gameOver } from '../core/game.js';
import { gainEnergy } from './super.js';
import { rivalShield } from './rival.js';

export function hurtE(e, dmg, nx, ny, kb) {
  if (e.dead) return;
  if (e.t.rival) dmg = rivalShield(e, dmg, nx, ny); // rivalova gomila je oklop
  e.hp -= dmg; e.fl = .08;
  const anims = SHEETS[e.t.role].anims;
  if (e.hitT <= 0) {
    e.hitAnim = e.flying && anims.fly_hit ? 'fly_hit' : dmg >= 65 && anims.knockdown && !e.t.boss ? 'knockdown' : 'hit';
    const a = anims[e.hitAnim]; e.hitT = a.frames / a.fps; e.hitElapsed = 0;
  }
  e.kx += nx * kb / e.mass; e.ky += ny * kb / e.mass;
  // juice: gnječenje sprajta, tresenje, strip reč (KLIK za sitno, TRAS za jako; ubistvo ima svoju reč)
  const big = dmg >= JUICE.bigHit;
  e.sqT = JUICE.squash;
  shake(big ? JUICE.shake.bigHit : JUICE.shake.hit, big ? .6 : .25);
  if (big) hitstop(.035);
  if (e.hp > 0) word(e.x, e.y - e.r - 6, big ? 'big' : 'hit', big);
  emit('onHit', e, dmg);
  if (dmg >= 14) ftext(e.x + rnd(-8, 8), e.y - e.r, Math.round(dmg) + '', dmg >= 60 ? '#ff8a1c' : '#ffffff', dmg >= 60 ? 22 : 15);
  if (e.hp <= 0) killE(e);
}

export function killE(e) {
  if (e.dead) return;
  e.dead = 1; G.kills++;
  if (e.t.role) corpses.push({ role: e.t.role, x: e.x, y: e.y, flip: e.facing, t: 0, look: e.t.look });
  const t = e.t, big = e.r >= 25;
  for (let i = 0; i < 8 + e.r * .6; i++) { const a = rnd(0, TAU), v = rnd(60, big ? 420 : 260); part(e.x, e.y, Math.cos(a) * v, Math.sin(a) * v, rnd(.4, .9), Math.random() < .5 ? t.c : t.c2, rnd(2, big ? 7 : 4), 1); }
  sparks(e.x, e.y, 10, 320, '#ff8a1c'); ring(e.x, e.y, e.r * 2.4, t.c, .35);
  if (big) hitstop(t.boss ? .2 : .06);
  // juice: tresenje, dim, gar na podu, strip reč, kombo; bos još i blic i usporenje
  shake(t.boss ? JUICE.shake.boss : big ? JUICE.shake.bigKill : JUICE.shake.kill, t.boss || big ? 1 : .45);
  puff(e.x, e.y, big ? 9 : 4, e.r * .6);
  decal(e.x, e.y, e.r * (big ? 1.1 : .8), Math.random() < .5 ? '#000000' : t.c2);
  word(e.x, e.y - e.r - 4, t.boss ? 'boss' : 'kill', t.boss, null, .5);
  comboKill(e.x, e.y - e.r);
  if (t.boss) { flash(.08); slowmo(.9); }
  SFX.kill(big);
  if (t.boss) banner('BOS UNIŠTEN', 1.8, '#ff8a1c');
  dropLoot(e);
  gainEnergy(e);
}

function dropLoot(e) {
  const t=e.t, variants=DEBRIS[t.role]; if(!variants) return;
  const anim=SHEETS[t.role].anims.death, delay=anim.frames/anim.fps;
  const count=t.boss?6:Math.min(3,Math.max(1,t.drop));
  const start=Math.floor(Math.random()*variants.length);
  for(let i=0;i<count;i++) queueScrap(variants[(start+i)%variants.length],e.x,e.y,delay,t.boss);
}

export function hurtP(dmg, fx, fy) {
  if (G.god || P.inv > 0) return;
  dmg = Math.round(dmg * (1 + WAVES.dmgPerWave * Math.max(0, G.wave - 1)));
  P.hp -= dmg; P.inv = PLAYER.invuln; G.hurtF = .5;
  hitstop(.06); SFX.hurt();
  const d = Math.hypot(P.x - fx, P.y - fy) || 1;
  P.vx += (P.x - fx) / d * PLAYER.hurtKnockback; P.vy += (P.y - fy) / d * PLAYER.hurtKnockback;
  ftext(P.x, P.y - 30, '-' + dmg, '#ff2c2c', 20);
  shake(JUICE.shake.hurt);
  if (P.hp <= 0) gameOver();
}

export function explode(x, y, R, dmg) {
  ring(x, y, R, '#ff8a1c', .3); ring(x, y, R * .6, '#ffffff', .2);
  for (let i = 0; i < 14; i++) { const a = rnd(0, TAU), v = rnd(80, R * 4); part(x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.25, .5), Math.random() < .5 ? '#ff8a1c' : '#ffe02c', rnd(3, 6), 3); }
  SFX.boom();
  shake(JUICE.shake.boom); puff(x, y, 8, R * .5, '#30304a'); decal(x, y, R * .55, '#000000');
  for (const e of enemies) { const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy); if (d < R + e.r) hurtE(e, dmg, dx / (d || 1), dy / (d || 1), 260); }
}
