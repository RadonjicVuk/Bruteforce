import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { G,P,S,junk,pile,enemies,resetState,app } from '../src/core/state.js';
import { JUNK,PILE } from '../src/config.js';
import { JUNK_TYPES as JT, ALL_OBJECTS, DEBRIS } from '../src/data/junk.js';
import { ENEMIES } from '../src/data/enemies.js';
import { computeStats } from '../src/systems/upgrades.js';
import { mkJunk,seedJunk,updateJunk,ambientSize,sizeForPixels } from '../src/systems/junk.js';
import { attach,fire,updatePile,detach,refreshCapacity } from '../src/systems/pile.js';
import { spawnEnemy } from '../src/systems/enemies.js';
import { killE } from '../src/systems/combat.js';
import { updateFx } from '../src/systems/fx.js';
import { SHEETS } from '../src/data/sheets.js';
import { update } from '../src/core/game.js';
import { startWave, updateWaves, skipWave } from '../src/systems/waves.js';
import { drawItem } from '../src/gfx/entities.js';
import { SPR } from '../src/gfx/sprites.js';
function reset(){resetState();computeStats();G.wave=5;G.junkT=1e6;G.hold=false;G.god=true;app.mode='play';}
function step(t){for(let i=0;i<Math.ceil(t*60);i++){G.t+=1/60;updatePile(1/60);updateJunk(1/60);updateFx(1/60);}}
for(const t of ALL_OBJECTS) assert(existsSync(new URL('../assets/objects/'+t.file,import.meta.url)),t.file);
reset();seedJunk();assert.equal(junk.length,28);assert(junk.every(j=>!j.t.debris));assert.equal(junk.filter(j=>j.giant).length,1);
reset();for(let i=0;i<10;i++)attach(mkJunk(JT[0],0,0));assert.equal(pile.length,8);assert.equal(G.pileMass,16);const first=pile[0];step(5);assert.equal(pile.length,8);assert(junk.includes(first));for(let i=junk.length-1;i>=0;i--)if(junk[i].st!==1)junk.splice(i,1);fire();assert.equal(pile.length,0);assert(junk.every(j=>j.st===2));step(3);assert(junk.every(j=>j.st===0));
reset();for(let i=0;i<4;i++)attach(mkJunk(JT[0],0,0));step(PILE.crumbleAt+PILE.crumbleJitter+.5);assert.equal(pile.length,0); // raspadanje gomile
reset();for(let i=0;i<4;i++)attach(mkJunk(JT[4],0,0));assert.equal(pile.length,2);assert.equal(G.pileMass,24);assert(attach(mkJunk(JT[3],0,0)));assert.equal(G.pileMass,32);assert(!attach(mkJunk(JT[0],0,0)));detach(pile[0],0,0,0);assert.equal(G.pileMass,20);assert(attach(mkJunk(JT[4],0,0)));G.lv.mag=5;computeStats();updatePile(.01);assert.equal(G.capM,47);
reset();const expired=mkJunk(JT[0],0,0);expired.life=.1;const distant=mkJunk(JT[0],1000,0);step(.2);assert(!junk.includes(expired));step(4.1);assert(!junk.includes(distant));
reset();G.junkT=2;step(1.9);assert.equal(junk.length,0);step(.2);assert.equal(junk.length,1);assert(G.junkT>=1.8 && G.junkT<=3);for(let i=0;i<14;i++)mkJunk(JT[0],50,0);G.junkT=0;const before=junk.length;step(.02);assert.equal(junk.length,before);
for(const [k,t] of Object.entries(ENEMIES)){reset();const e=spawnEnemy(k,80,0);killE(e);killE(e);const expected=t.boss?6:Math.min(3,t.drop);assert.equal(G.pendingScrap.length,expected);assert.equal(junk.length,0);const a=SHEETS[t.role].anims.death;step(a.frames/a.fps+.1);assert.equal(junk.length,expected,k);assert(junk.every(j=>DEBRIS[t.role].includes(j.t)));G.hold=true;step(2);assert(pile.length>0,k+' pull');const d=pile[0];fire();assert.equal(d.st,2,k+' fire');}
reset();for(let i=0;i<JUNK.max+20;i++)mkJunk(JT[0],0,0);assert.equal(junk.length,JUNK.max);
reset();seedJunk();G.toSpawn=999;G.spawnT=0;G.bossQ=1;for(let i=0;i<1800;i++){update(1/60);updateFx(1/60);assert(pile.length<=G.capN);assert(pile.reduce((s,j)=>s+j.m,0)<=G.capM);assert(junk.length<=JUNK.max);assert(junk.every(j=>Number.isFinite(j.x)&&Number.isFinite(j.y)));}console.log('PASS: 29 PNG files, spawn and despawn, capacity, all 8 enemy salvage drops, pull/fire, 1800 simulation ticks');

// Size variants keep render, collision, mass, damage and durability synchronized.
reset();
for (const {pixels} of JUNK.sizes) {
  const scale=sizeForPixels(JT[3],pixels);
  const j=mkJunk(JT[3],0,0,scale);
  assert.equal(j.size,scale);assert.equal(j.r,Math.max(1,Math.round(JT[3].r*scale)));
  assert.equal(j.m,Math.max(1,Math.round(JT[3].m*scale)));assert.equal(j.t.d,Math.round(JT[3].d*scale));
  assert.equal(j.hp,Math.max(1,Math.round(JT[3].hp*scale)));assert.equal(JT[3].m,8);
  let transform;SPR[j.v]={n:{width:34,height:26},w:{width:34,height:26}};
  drawItem({setTransform(...args){transform=args;},drawImage(){}},j,{Z:.5,ox:0,oy:0,ss:1});
  assert.equal(Math.hypot(transform[0],transform[1]),scale);
}
assert.equal(mkJunk(DEBRIS.battle_droid[0],0,0,2).size,1);
for(let i=0;i<100;i++){const t=JT[i%JT.length], size=ambientSize(t);assert(JUNK.sizes.some(v=>Math.abs(v.pixels-size*t.pixels)<1e-8));}
// Start at base; reward exactly once on clear, immediately before upgrade choice.
resetState();computeStats();startWave();assert.equal(G.capM,32);assert.equal(G.capN,8);
G.toSpawn=0;updateWaves(.01);assert.equal(G.capM,38);assert.equal(G.capN,9);
updateWaves(.01);skipWave();assert.equal(G.capM,38);
startWave();assert.equal(G.capM,38);assert.equal(G.capN,9);
G.toSpawn=0;updateWaves(.01);assert.equal(G.capM,44);assert.equal(G.capN,10);
G.lv.mag=2;refreshCapacity();assert.equal(G.capM,50);
startWave();skipWave();assert.equal(G.capM,56);assert.equal(G.capN,11);
for(let i=0;i<12;i++)attach(mkJunk(JT[0],0,0));assert.equal(pile.length,11);
resetState();assert.equal(G.capM,32);assert.equal(G.capN,8);assert.equal(G.clearedWaves,0);
console.log('PASS: four sizes, scaled collision/mass/damage/HP/render, wave rewards, no duplicates, upgrade stacking and restart');

// Every new game has exactly one oversized prop; subsequent spawns stay smaller.
for(let k=0;k<100;k++) {
  reset();seedJunk();assert.equal(junk.length,28);
  const giant=junk.filter(j=>j.t.pixels*j.size>26);
  assert.equal(giant.length,1);assert.equal(giant[0].t.k,'car');assert.equal(giant[0].size*giant[0].t.pixels,44);
  assert(junk.filter(j=>!j.giant).every(j=>j.t.pixels*j.size<=21.00001));
  for(const {pixels} of JUNK.sizes) assert(junk.some(j=>!j.giant&&Math.abs(j.t.pixels*j.size-pixels)<1e-8));
}
reset();G.junkT=0;for(let k=0;k<1200;k++) {updateJunk(1/60);assert(junk.every(j=>j.t.pixels*j.size<=21.00001));}
console.log('PASS: exactly one 44px giant, all other ambient props <=21px, all sizes present, later spawns capped');
