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
const SEEDED=JUNK.start.loose+JUNK.start.starters;
reset();seedJunk();assert.equal(junk.length,SEEDED);assert(junk.every(j=>!j.t.debris));
assert(junk.every(j=>j.keep));{step(JUNK.farLife+1);assert.equal(junk.length,SEEDED,'početni otpad ne nestaje');}assert.equal(junk.filter(j=>j.giant).length,1);
reset();for(let i=0;i<10;i++)attach(mkJunk(JT[0],0,0));assert.equal(pile.length,8);assert.equal(G.pileMass,16);const first=pile[0];step(5);assert.equal(pile.length,8);assert(junk.includes(first));for(let i=junk.length-1;i>=0;i--)if(junk[i].st!==1)junk.splice(i,1);fire();assert.equal(pile.length,0);assert(junk.every(j=>j.st===2));step(3);assert(junk.every(j=>j.st===0));
reset();for(let i=0;i<4;i++)attach(mkJunk(JT[0],0,0));step(PILE.crumbleAt+PILE.crumbleJitter+.5);assert.equal(pile.length,0); // raspadanje gomile
reset();for(let i=0;i<4;i++)attach(mkJunk(JT[4],0,0));assert.equal(pile.length,2);assert.equal(G.pileMass,24);assert(attach(mkJunk(JT[3],0,0)));assert.equal(G.pileMass,32);assert(!attach(mkJunk(JT[0],0,0)));detach(pile[0],0,0,0);assert.equal(G.pileMass,20);assert(attach(mkJunk(JT[4],0,0)));G.lv.mag=3;computeStats();updatePile(.01);assert.equal(G.capM,42);assert.equal(G.capN,10);
reset();const expired=mkJunk(JT[0],0,0);expired.life=.1;const distant=mkJunk(JT[0],JUNK.farDistance+100,0);step(.2);assert(!junk.includes(expired));step(JUNK.farLife+.1);assert(!junk.includes(distant));
reset();G.junkT=2;step(1.9);assert.equal(junk.length,0);step(.2);assert.equal(junk.length,1);assert(G.junkT>=JUNK.ambientEvery-.2 && G.junkT<=JUNK.ambientEvery+JUNK.ambientJitter);for(let i=0;i<JUNK.ambientMaxLoose;i++)mkJunk(JT[0],50,0);G.junkT=0;const before=junk.length;step(.02);assert.equal(junk.length,before);
for(const [k,t] of Object.entries(ENEMIES)){reset();const e=spawnEnemy(k,80,0);killE(e);killE(e);const expected=t.boss?6:Math.min(3,t.drop);assert.equal(G.pendingScrap.length,expected);assert.equal(junk.length,0);const a=SHEETS[t.role].anims.death;step(a.frames/a.fps+.1);assert.equal(junk.length,expected,k);assert(junk.every(j=>DEBRIS[t.role].includes(j.t)));G.hold=true;step(2);assert(pile.length>0,k+' pull');const d=pile[0];fire();assert.equal(d.st,2,k+' fire');}
reset();for(let i=0;i<JUNK.max+20;i++)mkJunk(JT[0],0,0);assert.equal(junk.length,JUNK.max);
reset();seedJunk();G.toSpawn=999;G.spawnT=0;G.bossQ=1;for(let i=0;i<1800;i++){update(1/60);updateFx(1/60);assert(pile.length<=G.capN);assert(pile.reduce((s,j)=>s+j.m,0)<=G.capM);assert(junk.length<=JUNK.max);assert(junk.every(j=>Number.isFinite(j.x)&&Number.isFinite(j.y)));}console.log('PASS: '+ALL_OBJECTS.length+' PNG files, spawn and despawn, capacity, all 8 enemy salvage drops, pull/fire, 1800 simulation ticks');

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
G.lv.mag=2;computeStats();refreshCapacity();assert.equal(G.capM,54);assert.equal(G.capN,12);
startWave();skipWave();assert.equal(G.capM,60);assert.equal(G.capN,13);
for(let i=0;i<14;i++)attach(mkJunk(JT[0],0,0));assert.equal(pile.length,13);
resetState();assert.equal(G.capM,32);assert.equal(G.capN,8);assert.equal(G.clearedWaves,0);
console.log('PASS: four sizes, scaled collision/mass/damage/HP/render, wave rewards, no duplicates, upgrade stacking and restart');

// Every new game has exactly one oversized prop; subsequent spawns stay smaller.
for(let k=0;k<100;k++) {
  reset();seedJunk();assert.equal(junk.length,SEEDED);
  const giant=junk.filter(j=>j.t.pixels*j.size>26);
  assert.equal(giant.length,1);assert.equal(giant[0].t.k,'car');assert.equal(giant[0].size*giant[0].t.pixels,44);
  assert(junk.filter(j=>!j.giant).every(j=>j.t.pixels*j.size<=21.00001));
  for(const {pixels} of JUNK.sizes) assert(junk.some(j=>!j.giant&&Math.abs(j.t.pixels*j.size-pixels)<1e-8));
}
reset();G.junkT=0;for(let k=0;k<1200;k++) {updateJunk(1/60);assert(junk.every(j=>j.t.pixels*j.size<=21.00001));}
console.log('PASS: exactly one 44px giant, all other ambient props <=21px, all sizes present, later spawns capped');

// Novi predmeti: kanister eksplodira pri udaru, šiljata kugla prolazi bez usporavanja.
{
  const { separate } = await import('../src/systems/enemies.js');
  const T = k => JT.find(t => t.k === k);
  for (const k of ['gear','pipe','canister','engine','spikeball']) assert(T(k), k);
  reset(); const tgt = spawnEnemy('battle', 60, 0); tgt.hp = tgt.mhp = 1e6; const near = spawnEnemy('battle', 90, 20); near.hp = near.mhp = 1e6;
  const can = mkJunk(T('canister'), 0, 0); can.st = 2; can.vx = 900; can.vy = 0; can.hits = new Set();
  for (let i = 0; i < 10 && junk.includes(can); i++) updateJunk(1/60);
  assert(!junk.includes(can), 'kanister nestaje u eksploziji'); assert(near.hp < near.mhp, 'eksplozija pogađa i susede');
  reset(); const e2 = spawnEnemy('battle', 60, 0); e2.hp = e2.mhp = 1e6;
  const sb = mkJunk(T('spikeball'), 0, 0); sb.st = 2; sb.vx = 900; sb.vy = 0; sb.hits = new Set();
  const pl = mkJunk(T('pipe'), 0, 300); pl.st = 2; pl.vx = 900; pl.vy = 0; pl.hits = new Set(); const e3 = spawnEnemy('battle', 60, 300); e3.hp = e3.mhp = 1e6;
  for (let i = 0; i < 8; i++) updateJunk(1/60);
  assert(sb.hits.has(e2) && pl.hits.has(e3)); assert(Math.abs(sb.vx) > Math.abs(pl.vx) * 1.15, 'kugla ne usporava od udarca');
  // mreža za razmicanje: posle razmicanja nema većih preklapanja, ni oko bosa
  reset(); for (let i = 0; i < 150; i++) spawnEnemy(i ? 'battle' : 'boss', Math.random() * 300 - 150, Math.random() * 300 - 150);
  for (let i = 0; i < 300; i++) separate();
  let worst = 0; for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) { const a = enemies[i], b = enemies[j]; worst = Math.max(worst, (a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y)) / (a.r + b.r)); }
  assert(worst < .15, 'preklapanje ' + worst.toFixed(2));
  console.log('PASS: 5 novih predmeta, kanister eksplodira, kugla probija, mreža razmiče neprijatelje (najveće preklapanje ' + (worst * 100).toFixed(0) + '%)');
}

// Juice: ubistvo daje strip reč, tresenje, gar i kombo; nizovi efekata ostaju ograničeni; sve nestaje posle par sekundi.
{
  const { words, decals } = await import('../src/core/state.js');
  const { JUICE } = await import('../src/config.js');
  const { hurtE } = await import('../src/systems/combat.js');
  reset();
  for (let i = 0; i < 4; i++) { const e = spawnEnemy('battle', 80 + i * 40, 0); hurtE(e, 1e6, 1, 0, 0); }
  assert(words.length > 0, 'strip reč posle ubistva'); assert.equal(decals.length, 4, 'gar na podu');
  assert.equal(G.combo, 4, 'kombo broji uzastopna ubistva');
  for (let i = 0; i < 300; i++) { const e = spawnEnemy('battle', 0, 0); e.hp = e.mhp = 1e9; hurtE(e, JUICE.bigHit, 1, 0, 0); G.wordT = 0; }
  assert(words.length <= JUICE.wordMax, 'najviše wordMax reči');
  for (let i = 0; i < 200; i++) { const e = spawnEnemy('battle', 0, 0); killE(e); }
  assert(decals.length <= JUICE.decals, 'ograničen broj tragova');
  const { updateFxReal } = await import('../src/systems/fx.js');
  step(JUICE.decalLife + JUICE.comboWindow + 1);
  updateFxReal(1); // tresenje i blic teku u stvarnom vremenu (core/loop.js)
  assert.equal(words.length, 0); assert.equal(decals.length, 0); assert.equal(G.combo, 0);
  console.log('PASS: juice (strip reči, gar, kombo, granice nizova)');
}

// Kretanje rukama: razmak između ruku ne utiče na brzinu, samo pravac (od otvorene šake ka pesnici).
{
  const { hand, input } = await import('../src/core/state.js');
  const { handMove } = await import('../src/systems/gestures.js');
  const { updatePlayer } = await import('../src/systems/player.js');
  const speedAt = gap => {
    reset(); hand.on = true; hand.ar = 1;
    hand.hands = [{ open: true, fist: false, x: .5, y: .5 }, { open: false, fist: true, x: .5 + gap, y: .5 }];
    const m = handMove(); assert(m, 'razmak ' + gap); assert(Math.abs(Math.hypot(m[0], m[1]) - 1) < 1e-9); assert(m[0] > 0 && Math.abs(m[1]) < 1e-9);
    P.x = P.y = P.vx = P.vy = 0; input.keys = {};
    for (let i = 0; i < 120; i++) updatePlayer(1 / 60);
    return Math.hypot(P.vx, P.vy);
  };
  const speeds = [.03, .1, .2, .45, .8].map(speedAt);
  for (const v of speeds) assert(Math.abs(v - speeds[0]) < 1e-6, 'brzina ' + speeds.join(', '));
  assert(speeds[0] > 30);
  hand.hands = [{ open: true, fist: false, x: .5, y: .5 }]; assert.equal(handMove(), null);
  hand.on = false; hand.hands = [];
  console.log('PASS: kretanje rukama ide istom brzinom bez obzira na razmak ruku (' + speeds[0].toFixed(1) + ')');
}

// Blaster: ruka kao pištolj (palac + kažiprst) puca u pravcu gledanja; drugi oblici ne pucaju; izbor nadogradnje ignoriše pištolj.
{
  const { hand, shots, enemies: EN, P: PL, G: GG } = await import('../src/core/state.js');
  const { isGun } = await import('../src/systems/blaster.js');
  const { BLASTER } = await import('../src/config.js');
  const gun = { x: .3, y: .5, up: [true, true, false, false, false], fingers: 2, fist: false, open: false, slot: 0 };
  const two = { x: .3, y: .5, up: [false, true, true, false, false], fingers: 2, fist: false, open: false, slot: 0 };
  assert(isGun(gun)); assert(!isGun(two)); assert(!isGun({ up: [true, true, true, true, true] }));
  reset(); GG.toSpawn = 0; GG.spawnT = 1e9; PL.face = 0;
  const e = spawnEnemy('battle', 120, 0), hp0 = e.hp; e.s = 0;
  hand.on = true; hand.hands.length = 0; hand.hands.push(two);
  for (let i = 0; i < 30; i++) update(1 / 60);
  assert.equal(shots.length, 0, '2 prsta (kažiprst + srednji) ne pucaju');
  hand.hands[0] = gun;
  let fired = 0; shots.push = function (...a) { fired++; return Array.prototype.push.apply(this, a); };
  for (let i = 0; i < 60; i++) update(1 / 60);
  delete shots.push;
  assert(fired >= BLASTER.rate - 1 && fired <= BLASTER.rate + 1, 'brzina paljbe ' + fired);
  assert(e.hp < hp0 || e.dead, 'metak pogađa neprijatelja ispred');
  assert(shots.length && shots.every(s => s.vx > 0 && Math.abs(s.vy) < s.vx * .2), 'puca u pravcu gledanja');
  // pištolj + otvoren dlan: hoda od dlana ka pištolju i puca u tom pravcu
  hand.hands.length = 0; hand.hands.push({ ...gun, x: .7, y: .5, slot: 1 }, { x: .3, y: .5, up: [true, true, true, true, true], fingers: 5, open: true, fist: false, slot: 0 });
  const x0 = PL.x; let walkFired = 0; shots.push = function (...a) { walkFired++; return Array.prototype.push.apply(this, a); };
  for (let i = 0; i < 30; i++) update(1 / 60);
  delete shots.push;
  assert(PL.x > x0 + 20, 'hoda dok puca ' + (PL.x - x0)); assert(hand.blaster && walkFired >= 2, 'puca dok hoda ' + walkFired + ' ' + hand.blaster); assert(Math.abs(PL.face) < .01);
  hand.on = false; hand.hands.length = 0; for (let i = 0; i < 60; i++) update(1 / 60);
  console.log('PASS: blaster (poza pištolja puca ' + fired + '/s u pravcu gledanja i pogađa, 2 prsta ne pucaju, puca i dok hoda)');
}

// Rivalski magnet (bos): otima komade, ti ih vraćaš pesnicom, gomila mu je oklop, baca je na tebe; nema supernovu.
{
  const R = await import('../src/systems/rival.js');
  const { RIVAL } = await import('../src/config.js');
  const { hurtE } = await import('../src/systems/combat.js');
  const tick = (t, f) => { for (let i = 0; i < Math.ceil(t * 60); i++) { G.t += 1 / 60; updatePile(1 / 60); R.updateRivals(1 / 60); updateJunk(1 / 60); if (f) f(); } };
  const setup = hold => { reset(); G.capN = 20; G.capM = 200; for (let i = 0; i < 8; i++) attach(mkJunk(JT[3], 0, 0)); updatePile(.1); const e = spawnEnemy('boss', 150, 0); G.hold = hold; return e; };
  assert(ENEMIES.boss.rival, 'bos je rivalski magnet');
  // otimanje: bez pesnice otme više nego sa pesnicom
  let e = setup(false); tick(4); const stolenIdle = R.rivalPile(e).length;
  assert(stolenIdle > 0 && pile.length + stolenIdle === 8, 'otima komade ' + stolenIdle);
  assert(junk.filter(j => j.st === 3).every(j => j.owner === e));
  e = setup(true); tick(4); const stolenHold = R.rivalPile(e).length;
  assert(stolenHold < stolenIdle && stolenHold > 0, 'pesnica drži jače, ali ne potpuno ' + stolenHold + ' < ' + stolenIdle);
  // vuče i slobodan otpad
  reset(); e = spawnEnemy('boss', 600, 0); const loose = mkJunk(JT[1], 600, 120); tick(2); assert.equal(loose.st, 3, 'vuče slobodan otpad');
  // vraćanje: njegov komad tik uz tebe, pesnica ga vraća na tvoju gomilu
  reset(); e = spawnEnemy('boss', 150, 0); R.updateRivals(0); const own = mkJunk(JT[3], 150, 0); R.rivalAttach(e, own); e.x = 40; G.hold = true;
  let back = false; tick(4, () => { e.x = 40; e.y = 0; if (own.st === 1 && pile.includes(own)) back = true; }); assert(back, 'pesnica vraća komad');
  // oklop: sa gomilom prima manje štete, a pogoci obijaju komade
  reset(); e = spawnEnemy('boss', 300, 0); e.hp = e.mhp = 1e6; for (let i = 0; i < 8; i++) R.rivalAttach(e, mkJunk(JT[3], 300, 0));
  let h0 = e.hp; hurtE(e, 100, 1, 0, 0); const armored = h0 - e.hp; assert(armored < 100 && armored >= 100 * (1 - RIVAL.armorMax), 'oklop ' + armored);
  for (let i = 0; i < 60; i++) hurtE(e, 100, 1, 0, 0); assert(R.rivalPile(e).length < 8, 'pogoci obijaju komade');
  // bacanje: bačen komad leti ka tebi i boli
  reset(); G.god = false; P.inv = 0; e = spawnEnemy('boss', 250, 0); for (let i = 0; i < 5; i++) R.rivalAttach(e, mkJunk(JT[3], 250, 0));
  R.updateRivals(1 / 60); assert(R.rivalThrow(e)); assert(junk.every(j => j.st !== 3)); assert(junk.some(j => j.foe));
  const hp0 = P.hp; for (let i = 0; i < 120; i++) { e.x = 250; updateJunk(1 / 60); } assert(P.hp < hp0, 'bačen otpad boli'); assert(junk.every(j => !j.foe || j.st === 2));
  // nema supernovu: ni posle dugo vremena na niskom zdravlju
  reset(); G.god = false; P.inv = 0; e = spawnEnemy('boss', 600, 0); e.hp = e.mhp * .1; const ph = P.hp, en0 = G.energy; tick(8); assert(!e.nova && P.hp === ph && G.energy === en0, 'bez supernove');
  // smrt: njegova gomila se rasipa
  reset(); e = spawnEnemy('boss', 200, 0); R.updateRivals(0); for (let i = 0; i < 5; i++) R.rivalAttach(e, mkJunk(JT[3], 200, 0)); killE(e); R.updateRivals(1 / 60); assert(junk.every(j => j.st !== 3), 'rasipa se posle smrti');
  // cela igra sa bosom: bez NaN i bez izgubljenih komada
  reset(); G.god = true; seedJunk(); G.toSpawn = 0; G.bossQ = 1; G.hold = true;
  for (let i = 0; i < 2400; i++) { update(1 / 60); updateFx(1 / 60); assert(junk.every(j => Number.isFinite(j.x) && Number.isFinite(j.y))); assert(junk.every(j => j.st !== 3 || (j.owner && R.rivalPile(j.owner).includes(j)))); }
  console.log('PASS: rivalski magnet (otima ' + stolenIdle + ' bez pesnice / ' + stolenHold + ' sa pesnicom, vraćanje, oklop, bacanje, bez supernove, rasipanje posle smrti)');
}

// Nove kartice: 9 komada do nivoa 3, statistike po nivoima, bumerang, prikupljen otpad leči, eho i probijanje
{
  const { UPGRADES } = await import('../src/data/upgrades.js');
  const { applyUpgrade } = await import('../src/systems/upgrades.js');
  assert.equal(UPGRADES.length, 9);
  for (const u of UPGRADES) { assert.equal(u.max, 3, u.k); assert.equal(u.lines.length, 3, u.k); assert(u.glove && u.scene, u.k); for (const l of u.lines) assert(l.split(' ').length <= 4, l); }
  reset(); for (const u of UPGRADES) G.lv[u.k] = 3; computeStats();
  assert(S.pullHit > 0 && S.grind && S.thorns && S.pierce && S.recallHit && S.boomP === 1 && S.homing && S.shotPierce && S.echo && S.grabHeal, 'nivo 3 uključuje novo ponašanje');
  // zdravlje: +30 maks na 2. nivou
  reset(); const m0 = P.mhp, hu = UPGRADES.find(u => u.k === 'heal'); applyUpgrade(hu); assert.equal(P.mhp, m0); applyUpgrade(hu); assert.equal(P.mhp, m0 + 30);
  // prikupljen komad vraća zdravlje (nivo 2: +1 HP po komadu)
  reset(); G.lv.heal = 2; computeStats(); P.mhp = 100; P.hp = 50; for (let i = 0; i < 4; i++) attach(mkJunk(JT[0], 0, 0));
  assert.equal(P.hp, 54, 'komad +1 HP');
  // bumerang: ispaljen komad 500 daleko se vraća (nivo 1 domet 600), bez bumeranga ostaje
  for (const lv of [0, 1]) {
    reset(); G.lv.recall = lv; computeStats(); G.hold = true; P.x = P.y = 0;
    const it = mkJunk(JT[0], 500, 0); it.fired = 1; it.pt = 0;
    step(.3); assert(lv ? it.vx < -50 : Math.abs(it.vx) < 1, 'bumerang nivo ' + lv + ' vx ' + it.vx);
  }
  console.log('PASS: 9 kartica × 3 nivoa (nivo 3 = novo ponašanje), +30 maks HP na 2. nivou, prikupljen otpad leči, bumerang vraća otpad');
}

// Muzika: sve pesme se čitaju, svaki glas i bubnjevi imaju tačno bars × 16 šesnaestina, pesma se bira po stanju igre
{
  const { TRACKS, DRUMS } = await import('../src/data/music.js');
  const M = await import('../src/systems/music.js');
  assert.equal(Math.round(M.noteFreq('A4')), 440); assert.equal(Math.round(M.noteFreq('Bb3')), 233); assert.equal(Math.round(M.noteFreq('C#5')), 554);
  for (const k of Object.keys(TRACKS)) {
    const t = M.parseTrack(k);
    t.ev.forEach((ev, i) => assert.equal(ev.length, t.steps, k + ' glas ' + i));
    assert(!t.dr.length || t.dr.length === t.steps, k + ' bubnjevi ' + t.dr.length);
    for (const c of t.dr) assert(c === '.' || DRUMS[c], k + ' bubanj ' + c);
  }
  reset(); app.mode = 'menu'; assert.equal(M.pickTrack(), 'menu');
  app.mode = 'play'; G.wState = 'fight'; assert.equal(M.pickTrack(), 'battle');
  spawnEnemy('boss', 500, 0); assert.equal(M.pickTrack(), 'boss');
  app.mode = 'pause'; assert.equal(M.pickTrack(), 'boss');
  app.mode = 'pick'; assert.equal(M.pickTrack(), 'calm');
  app.mode = 'over'; assert.equal(M.pickTrack(), 'over');
  console.log('PASS: muzika (' + Object.keys(TRACKS).length + ' pesama, tačni taktovi, izbor pesme po stanju igre)');
}
