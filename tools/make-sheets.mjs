// The project now uses supplied PNG atlases, not procedural placeholder enemies.
import { existsSync } from 'node:fs';
import { SHEETS,SHEET_DIR } from '../src/data/sheets.js';
for (const [role,cfg] of Object.entries(SHEETS)) {
  if (!existsSync(SHEET_DIR+cfg.file)) throw new Error('Missing sprite: '+role);
  console.log(role+': '+cfg.file+' (preserved)');
}
