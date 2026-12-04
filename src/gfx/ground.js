// World-anchored pixel-art hangar deck. Repeated tile, no screen-space sliding.
import { WORLD, RETRO } from '../config.js';
import { PAL } from '../data/palette.js';

let floor = null;
export function buildGround() {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => { floor = img; resolve(); };
    img.onerror = () => { console.warn('Hangar floor missing; using deck fallback.'); resolve(); };
    img.src = 'assets/backgrounds/hangar_floor.png';
  });
}

export function drawGround(b, V) {
  const { Z, ox, oy, bw, bh } = V, H = WORLD.half;
  b.fillStyle = '#121d29'; b.fillRect(0, 0, bw, bh);
  const x0 = Math.round(-H * Z + ox), y0 = Math.round(-H * Z + oy), x1 = Math.round(H * Z + ox), y1 = Math.round(H * Z + oy);
  const cx0 = Math.max(0, x0), cy0 = Math.max(0, y0), cx1 = Math.min(bw, x1), cy1 = Math.min(bh, y1);
  if (cx1 > cx0 && cy1 > cy0) {
    b.fillStyle = '#293847'; b.fillRect(cx0, cy0, cx1 - cx0, cy1 - cy0);
    if (floor) {
      const tw = floor.width * RETRO.unitsPerPx, th = floor.height * RETRO.unitsPerPx;
      // Center the landing pad at the starting position; tile stays fixed as the camera pans and zooms.
      const ax = -tw / 2, ay = -th / 2;
      const wx0 = ax + Math.floor(((cx0 - ox) / Z - ax) / tw) * tw;
      const wy0 = ay + Math.floor(((cy0 - oy) / Z - ay) / th) * th;
      b.save(); b.beginPath(); b.rect(cx0, cy0, cx1-cx0, cy1-cy0); b.clip();
      b.imageSmoothingEnabled = false;
      for (let wx = wx0; wx * Z + ox < cx1; wx += tw) {
        const x = Math.round(wx*Z+ox), w = Math.round((wx+tw)*Z+ox)-x;
        for (let wy = wy0; wy * Z + oy < cy1; wy += th) {
          const y = Math.round(wy*Z+oy), h = Math.round((wy+th)*Z+oy)-y;
          b.drawImage(floor,x,y,w,h);
        }
      }
      b.restore();
    }
  }
  // Existing visible arena boundary, without changing collisions.
  b.fillStyle = PAL.y;
  for (let x = x0; x <= x1; x += 8) if (x >= -4 && x <= bw) { b.fillRect(x, y0 - 1, 4, 1); b.fillRect(x, y1, 4, 1); }
  for (let y = y0; y <= y1; y += 8) if (y >= -4 && y <= bh) { b.fillRect(x0 - 1, y, 1, 4); b.fillRect(x1, y, 1, 4); }
}
