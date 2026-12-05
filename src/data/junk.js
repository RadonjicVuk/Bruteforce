// Predmeti iz okoline + tri dela oklopa po neprijatelju. Slike novih predmeta pravi tools/make-objects.mjs.
//   boom: eksplodira kad ispaljen udari neprijatelja (poluprečnik i šteta rastu sa veličinom)
//   pierce: ispaljen prolazi kroz neprijatelje bez usporavanja
export const OBJECT_DIR = 'assets/objects/';
export const JUNK_TYPES = [
  {k:'cell', pixels:21, n:'ENERGETSKA CELIJA', file:'power_cell.png', r:11,m:2,d:12,hp:2,w:34},
  {k:'panel', pixels:25, n:'METALNA PLOCA', file:'metal_panel.png', r:13,m:3,d:15,hp:3,w:27},
  {k:'barrel', pixels:25, n:'BURE', file:'barrel.png', r:15,m:5,d:22,hp:4,w:22},
  {k:'cart', pixels:34, n:'SANDUK', file:'cargo_crate.png', r:19,m:8,d:32,hp:5,w:13},
  {k:'car', pixels:44, n:'TESKI KONTEJNER', file:'heavy_cargo.png', r:24,m:12,d:48,hp:7,w:4},
  {k:'gear', pixels:19, n:'ZUPCANIK', file:'gear.png', r:10,m:3,d:20,hp:3,w:20},
  {k:'pipe', pixels:27, n:'CEV', file:'pipe.png', r:13,m:3,d:17,hp:4,w:20},
  {k:'canister', pixels:21, n:'KANISTER GORIVA', file:'fuel_canister.png', r:11,m:3,d:12,hp:2,w:12, boom:true},
  {k:'engine', pixels:29, n:'MOTOR', file:'engine_block.png', r:16,m:10,d:40,hp:6,w:6},
  {k:'spikeball', pixels:19, n:'SILJATA KUGLA', file:'spike_ball.png', r:10,m:5,d:26,hp:4,w:10, pierce:true},
];
const roles = ['battle_droid','super_battle_droid','neimoidian_guard','assault_droid','destroyer_droid','vulture_droid','magnaguard','hailfire_droid'];
export const DEBRIS = Object.fromEntries(roles.map((role,i)=>[role,Array.from({length:3},(_,j)=>{
  const m = (i===7?6:i>=3?3:2)+j;
  return {k:role+'_'+j,n:'DEO OKLOPA',file:role+'_'+j+'.png',r:8+j*2+(i===7?3:0),m,d:8+m*2,hp:2+j,w:0,debris:true};
})]));
export const ALL_OBJECTS = [...JUNK_TYPES,...Object.values(DEBRIS).flat()];
export const junkIndex = k => JUNK_TYPES.findIndex(t => t.k === k);
export const junkType = k => JUNK_TYPES[junkIndex(k)];
