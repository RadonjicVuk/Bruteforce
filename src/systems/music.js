// Bas ritam tokom talasa. Što je više neprijatelja živo, to brže svira.
import { G, enemies } from '../core/state.js';
import { MUSIC } from '../config.js';
import { clamp } from '../util/math.js';
import { SFX } from '../data/sounds.js';

export function updateMusic(dt) {
  if (G.wState !== 'fight') return;
  const v = G.vars;
  v.beatT = (v.beatT ?? 0) - dt;
  if (v.beatT > 0) return;
  v.beatT = clamp(MUSIC.slow - enemies.length * MUSIC.perEnemy, MUSIC.fast, MUSIC.slow);
  v.beatI = ((v.beatI ?? -1) + 1) % MUSIC.notes.length;
  SFX.beat(MUSIC.notes[v.beatI]);
}
