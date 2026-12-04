// Talasi: stvaranje neprijatelja, čišćenje talasa, prelaz na izbor nadogradnje.
import { G, P, enemies } from '../core/state.js';
import { WAVES, PILE, PLAYER } from '../config.js';
import { ri, rnd, clamp } from '../util/math.js';
import { SFX } from '../data/sounds.js';
import { banner } from './fx.js';
import { PAL } from '../data/palette.js';
import { spawnAround, pickEnemyType } from './enemies.js';
import { openPick } from '../ui/screens.js';
import { refreshCapacity } from './pile.js';

function rewardWave() {
  if (G.wave <= G.rewardedWave) return;
  G.rewardedWave = G.wave;
  G.clearedWaves++;
  refreshCapacity();
}

function finishWave(delay) {
  rewardWave();
  G.wState = 'clear'; G.clearT = delay;
  banner('+' + PILE.capPerWave + ' MASA  +' + PILE.slotsPerWave + ' KOM', 1.6, PAL.b);
  SFX.up();
}

export function startWave() {
  const w = ++G.wave;
  refreshCapacity();
  if (w > 1) { P.mhp += PLAYER.hpPerWave; P.hp = Math.min(P.mhp, P.hp + PLAYER.hpPerWave); } // zdravlje raste sa talasima
  G.toSpawn = Math.round(WAVES.base + w * WAVES.perWave + w * w * WAVES.quad);
  G.spawnT = WAVES.firstSpawn; G.wState = 'fight';
  G.bossQ = w % WAVES.bossEvery === 0 ? 1 : 0;
  if (G.bossQ) G.toSpawn = Math.round(G.toSpawn * .5);
  banner(G.bossQ ? 'TALAS ' + w + ' · BOS' : 'TALAS ' + w, 2.2, G.bossQ ? PAL.r : PAL.y);
  SFX.wave();
}

export function updateWaves(dt) {
  if (G.wState === 'fight') {
    if (G.bossQ) { G.bossQ = 0; spawnAround('boss', 1); SFX.slam(); G.tr = Math.max(G.tr, .6); }
    if (G.toSpawn > 0) {
      G.spawnT -= dt;
      if (G.spawnT <= 0 && enemies.length < WAVES.maxAlive) {
        const n = Math.min(G.toSpawn, ri(2, 4 + Math.floor(G.wave / 2)));
        for (let i = 0; i < n; i++) spawnAround(pickEnemyType(G.wave), 1);
        G.toSpawn -= n;
        G.spawnT = clamp(2.3 - G.wave * .12, .55, 2.3) * rnd(.7, 1.2);
      }
    } else if (!enemies.length) {
      finishWave(WAVES.clearDelay);
    }
  } else if (G.wState === 'clear') {
    G.clearT -= dt;
    if (G.clearT <= 0) openPick();
  }
}

// Za debug: odmah završi talas.
export function skipWave() {
  for (const e of enemies) e.dead = 1;
  enemies.length = 0;
  G.toSpawn = 0; G.bossQ = 0;
  if (G.wState === 'fight') finishWave(.2);
}
