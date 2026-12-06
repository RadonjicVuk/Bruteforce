// Star Wars roster: only the eight supplied enemy characters can spawn.
import { G, P, pile, bullets } from '../core/state.js';
import { rnd } from '../util/math.js';
import { SFX } from './sounds.js';
import { PAL } from './palette.js';
import { part, ring } from '../systems/fx.js';
import { rivalBusy, rivalThrow } from '../systems/rival.js';
import { RIVAL } from '../config.js';
import { spawnEnemy } from '../systems/enemies.js';
import { SHEETS } from './sheets.js';

export function playAction(e, name = 'attack') {
  if (e.at > 0 || e.hitT > 0) return false;
  const a = SHEETS[e.t.role].anims[name];
  if (!a) return false;
  e.action = name; e.at = a.frames / a.fps; e.actionT = 0;
  return true;
}
function shoot(e, i, speed, color, damage, spread = 0) {
  const a = Math.atan2(i.ny,i.nx) + spread, nx = Math.cos(a), ny = Math.sin(a);
  bullets.push({ x: e.x + nx * e.r * .7, y: e.y + ny * e.r * .7, vx: nx * speed, vy: ny * speed, l: 3, color, damage });
  part(e.x + nx * e.r, e.y + ny * e.r, nx * 70, ny * 70, .18, color, 3, 3);
}
function ranged({range, cooldown, speed=270, color=PAL.r, damage=8, action='attack', count=1}) {
  return (e,dt,i) => {
    const R = range + Math.min(G.pileR*.35,100);
    if (i.d < R*.65) { i.tx = -i.nx*e.sp*.45; i.ty = -i.ny*e.sp*.45; }
    else if (i.d < R*.92) { i.tx = 0; i.ty = 0; }
    if (e.at > 0) { i.tx *= .15; i.ty *= .15; }
    e.cd -= dt;
    if (e.cd <= 0 && i.d < R && playAction(e,action)) {
      e.cd = rnd(cooldown*.85,cooldown*1.2);
      for(let n=0;n<count;n++) shoot(e,i,speed,color,damage,(n-(count-1)/2)*.13);
    }
  };
}
export const ENEMIES = {
  battle: { role:'battle_droid', name:'B1 BATTLE DROID', r:16,hp:28,s:88,d:9,bite:1,drop:1,c:PAL.o,c2:PAL.y,spawn:{from:1,weight:()=>10},
    behavior:ranged({range:230,cooldown:4.5,damage:4}) },
  guard: { role:'neimoidian_guard',name:'NEIMOIDIAN GUARD',r:16,hp:36,s:125,d:9,bite:1,drop:1,c:PAL.y,c2:PAL.n,spawn:{from:2,weight:w=>3+w*.3},run:true, behavior(e,dt,i) { if (i.d < G.pileR+75) {i.tx*=.55; i.ty*=.55;} } },
  super: { role:'super_battle_droid',name:'SUPER BATTLE DROID',r:20,hp:75,s:65,d:13,bite:2,drop:2,c:PAL.b,c2:PAL.S,spawn:{from:2,weight:w=>3+w*.35},
    behavior:ranged({range:260,cooldown:2.9,damage:8,speed:280}) },
  assault: { role:'assault_droid',name:'ASSAULT DROID',r:21,hp:95,s:82,d:16,bite:2,drop:3,c:PAL.r,c2:PAL.S,spawn:{from:3,weight:w=>2+w*.35},
    behavior:ranged({range:290,cooldown:3.1,action:'shoot',damage:8}) },
  destroyer: { role:'destroyer_droid',name:'DROIDEKA',r:22,hp:115,s:104,d:12,bite:2,drop:3,bar:1,c:PAL.r,c2:PAL.b,spawn:{from:4,weight:w=>2+w*.22},
    behavior(e,dt,i) {
      const R=285+Math.min(G.pileR*.35,100), close=i.d<R;
      e.cd-=dt;
      if(close) {
        i.tx=0;i.ty=0;
        if(!e.deployed && playAction(e,'deploy')) e.deployed=true;
        if(e.deployed && e.cd<=0 && e.at<=0) {
          if(e.shieldNext) { playAction(e,'shield'); e.shieldNext=false; e.cd=.8; }
          else if(playAction(e,'attack')) { e.shieldNext=true;e.cd=2.0; shoot(e,i,310,PAL.r,7,-.06);shoot(e,i,310,PAL.r,7,.06); }
        }
      } else if(e.at<=0) e.deployed=false;
    } },
  vulture: { role:'vulture_droid',name:'VULTURE DROID',r:25,hp:120,s:118,d:15,bite:2,drop:4,c:PAL.o,c2:PAL.r,spawn:{from:5,weight:w=>2+w*.25},
    behavior(e,dt,i) {
      if(e.at<=0 && e.hitT<=0) e.flying=i.d>G.pileR+125;
      e.cd-=dt;
      if(e.flying && i.d<370+G.pileR*.4 && e.cd<=0 && playAction(e,'fly_attack')) { e.cd=2.7; shoot(e,i,330,PAL.r,9); }
      if(!e.flying && i.d<G.pileR+e.r+26 && playAction(e,'attack')) { i.tx*=.5;i.ty*=.5; }
    } },
  magna: { role:'magnaguard',name:'MAGNAGUARD',r:29,hp:180,s:66,d:23,bite:3,drop:5,bar:1,c:PAL.s,c2:PAL.r,spawn:{from:6,weight:w=>1+w*.3},
    behavior(e,dt,i) {
      e.cd-=dt;
      if(e.cd<=0 && i.d<G.pileR+e.r+45 && playAction(e,'heavy')) { e.cd=3; ring(e.x,e.y,65,PAL.r,.25); }
    } },
  // Rivalski magnet (systems/rival.js): mračna verzija tebe sa svojom gomilom otpada. Prilazi dovoljno blizu da ti otima komade,
  // baca svoju gomilu na tebe (bez gomile puca kao nekad), zove B1 pojačanje, a pri kraju puni supernovu za dvoboj.
  boss: { role:'hailfire_droid',name:'RIVALSKI MAGNET',r:62,hp:1100,s:46,d:35,bite:4,drop:30,bar:1,boss:1,rival:1,look:'dark',c:PAL.p,c2:PAL.d,
    behavior(e,dt,i) {
      if(rivalBusy(e)){i.tx=0;i.ty=0;e.moving=false;return;} // puni supernovu: stoji i vuče duplo jače
      e.cd-=dt;
      if(i.d<RIVAL.keepDist+G.pileR*.25){i.tx=0;i.ty=0; if(e.moving && e.at<=0) playAction(e,'stop'); e.moving=false;}
      else e.moving=true;
      if(e.cd<=0 && i.d<520 && playAction(e,'attack')) {
        e.cd=5; SFX.slam(); ring(e.x,e.y,180,PAL.p,.4);
        if(!rivalThrow(e)) for(let k=0;k<5;k++) shoot(e,i,235,PAL.p,12,(k-2)*.19);
        for(let k=0;k<2;k++) spawnEnemy('battle',e.x+rnd(-80,80),e.y+rnd(-80,80));
      }
    } },
};
