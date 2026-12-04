// Sprite sheetovi po ulozi. Ako PNG postoji u assets/sprites/, lik se crta iz njega; ako ne postoji, ostaje proceduralni crtež.
// Jedan sheet = mreža frejmova iste veličine. Svaka animacija je jedan RED u sheetu, frejmovi idu s leva na desno.
//   file: ime PNG-a u SHEET_DIR
//   frame: [širina, visina] jednog frejma u pikselima
//   scale: koliko piksela igre je jedan piksel sheeta (1 = isto kao ostali sprajtovi)
//   anchor: [x, y] tačka frejma koja stoji na poziciji lika (0..1; [.5, .5] = sredina)
//   faces: 'right' ili 'left' (u koju stranu lik gleda u sheetu; igra ga sama okreće)
//   anims: ime → { row, frames, fps, loop }   (loop: false = pusti jednom i stani na poslednjem frejmu)
// Imena animacija koje igra koristi: idle, walk, attack, hit, death. Ako neka fali:
//   walk → idle, attack → walk, hit → beli blic preko trenutnog frejma, death → obična eksplozija od čestica.
// Uloge vezuješ za neprijatelje poljem `role` u data/enemies.js, a 'player' je junak.
export const SHEET_DIR = 'assets/sprites/';

const STD = (rows = {}) => ({
  idle: { row: 0, frames: 2, fps: 3 },
  walk: { row: 1, frames: 2, fps: 6 },
  attack: { row: 2, frames: 2, fps: 10, loop: false },
  hit: { row: 3, frames: 1, fps: 1 },
  death: { row: 4, frames: 4, fps: 8, loop: false },
  ...rows,
});

export const SHEETS = {
  player:        { file: 'player.png',        frame: [14, 15], scale: 1, anchor: [.5, .5], faces: 'right', anims: STD() },
  enemy_basic:   { file: 'enemy_basic.png',   frame: [15, 10], scale: 1, anchor: [.5, .5], faces: 'right', anims: STD() },
  enemy_assault: { file: 'enemy_assault.png', frame: [13, 10], scale: 1, anchor: [.5, .5], faces: 'right', anims: STD() },
  miniboss:      { file: 'miniboss.png',      frame: [23, 18], scale: 1, anchor: [.5, .5], faces: 'right', anims: STD() },
  boss:          { file: 'boss.png',          frame: [33, 28], scale: 2, anchor: [.5, .5], faces: 'right', anims: STD() },
};
