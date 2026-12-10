// Crtanje pojedinačnih stvari u baferu niske rezolucije: otpad, neprijatelj, igrač.
// V = { Z, ox, oy, ss }: svetska jedinica → piksel bafera je x * Z + ox; ss je veličina sprajta (1 ili 1/2).
// Sve se okreće samo u koracima od 90°, pa pikseli ostaju celi.
import { app, G, P } from '../core/state.js';
import { PAL } from '../data/palette.js';
import { JUICE, RETRO } from '../config.js';
import { SPR, PSPR } from './sprites.js';
import { prect } from './pixel.js';
import { hasSheet, hasAnim, drawSheet } from './sheets.js';

const Q = Math.PI / 2, ROT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const quarter = a => ((Math.round(a / Q) % 4) + 4) % 4;

function drawRot(b, img, x, y, a, k) {
  const [c, n] = ROT[quarter(a)];
  b.setTransform(c * k, n * k, -n * k, c * k, Math.round(x), Math.round(y));
  b.drawImage(img, -(img.width >> 1), -(img.height >> 1));
}

export function drawItem(b, it, V) {
  const s = SPR[it.v];
  if (it.st === 1 && it.crumble - it.age < 2 && Math.floor(G.t * 6) % 2) return; // treperi pred raspadanje
  const blink = it.st === 2 && Math.floor(G.t * JUICE.junkBlink) % 2 === 0; // ispaljen otpad treperi belo, kao na početnoj
  drawRot(b, it.sc > 1.25 || blink ? s.w : s.n, it.x * V.Z + V.ox, it.y * V.Z + V.oy, it.a, V.ss * (it.size ?? 1) * it.r / it.t.r); // beli blic kad se zakači; sabijen je manji
}

export function drawEnemy(b, e, V) {
  const t = e.t;
  const cx = Math.round(e.x * V.Z + V.ox), cy = Math.round(e.y * V.Z + V.oy);
  if (!hasSheet(t.role)) return;
  let anim = 'idle', time = G.t + e.wob;
  if (e.hitT > 0 && hasAnim(t.role,e.hitAnim)) { anim=e.hitAnim; time=e.hitElapsed; }
  else if (e.at > 0 && hasAnim(t.role,e.action)) { anim=e.action; time=e.actionT; }
  else if (e.flying && hasAnim(t.role,'fly')) anim='fly';
  else if (Math.hypot(e.vx,e.vy)>15) anim=t.run && Math.hypot(e.vx,e.vy)>100 && hasAnim(t.role,'run') ? 'run' : 'walk';
  // gnječenje pri pogotku (systems/combat.js postavlja e.sqT): širi se i spljošti, pa se vrati
  const q = e.sqT > 0 ? e.sqT / JUICE.squash : 0, sq = 1 + .28 * q;
  const r=drawSheet(b,t.role,anim,time,cx+(q>.5?(Math.floor(G.t*60)%2?1:-1):0),cy,V.ss*RETRO.charScale,e.facing,e.pt>0?'poison':e.fl>0?'white':t.look||'n',sq);
  const w=Math.min(r.w,Math.round(e.r*2*V.Z)), y0=r.top;
  if (t.bar && !t.boss && e.hp < e.mhp) {
    const bw = Math.max(6, w);
    prect(b, cx - bw / 2, y0 - 3, bw, 1, PAL.d);
    prect(b, cx - bw / 2, y0 - 3, bw * Math.max(0, e.hp / e.mhp), 1, PAL.r);
  }
}

// Nišan: beli luk oko gomile sa vrhom strelice u sredini, okrenut u pravcu ciljanja (P.face).
// Luk je dug oko 15 piksela bez obzira na veličinu gomile; crna senka ispod da se vidi i na svetlom podu.
function drawAim(b, x, y, R, a) {
  const w = Math.min(.7, 7.5 / R), pts = [];
  for (let s = -w; s <= w; s += 1 / R) pts.push([Math.cos(a + s) * R, Math.sin(a + s) * R]); // luk, korak od 1 piksela
  const ux = Math.cos(a), uy = Math.sin(a), vx = -uy, vy = ux;
  for (let d = 0; d <= 3; d++) for (let q = -(3 - d); q <= 3 - d; q++) pts.push([ux * (R + 1 + d) + vx * q, uy * (R + 1 + d) + vy * q]); // vrh strelice
  for (const [c, o] of [[PAL.k, 1], [PAL.w, 0]]) for (const [px, py] of pts) prect(b, x + px, y + py + o, 1, 1, c);
}

export function drawPlayer(b, V) {
  const x = P.x * V.Z + V.ox, y = P.y * V.Z + V.oy;
  drawAim(b, x, y, (G.pileR + 12) * V.Z, P.face);
  if (app.mode !== 'over' && P.inv > 0 && Math.floor(G.t * 20) % 2) return; // treperi dok je neranjiv
  if (hasSheet('player')) {
    const dead = app.mode === 'over', hurt = G.hurtF > 0;
    const anim = dead ? 'death' : hurt && hasAnim('player', 'hit') ? 'hit' : G.atk > 0 ? 'attack' : P.walk ? 'walk' : 'idle';
    const time = dead ? performance.now() / 1000 - (G.dieAt || 0) : anim === 'attack' ? Math.max(0,.47 - G.atk) : anim === 'hit' ? .5-G.hurtF : G.t;
    const sq = G.sqP > 0 ? 1 + G.sqP * 1.6 : 1; // trzaj pri ispaljivanju
    drawSheet(b, 'player', anim, time, x, y, V.ss * RETRO.charScale, Math.cos(P.face) < 0, hurt && anim !== 'hit' ? 'white' : 'n', sq);
    return;
  }
  const fr = PSPR.frames[P.walk ? Math.floor(G.t * 6) % 2 : 0], img = G.hurtF > .25 ? fr.w : fr.c;
  const flip = Math.cos(P.face) < 0 ? -1 : 1, k = V.ss; // gleda levo ili desno, nikad naopako
  b.setTransform(flip * k, 0, 0, k, Math.round(x), Math.round(y));
  b.drawImage(img, -(img.width >> 1), -(img.height >> 1));
  b.setTransform(1, 0, 0, 1, 0, 0);
}

// Animacije smrti iz sheetova (neprijatelj je već uklonjen iz igre, ovo je samo slika).
export function drawCorpse(b, c, V) {
  if (!hasAnim(c.role, 'death')) return;
  drawSheet(b, c.role, 'death', c.t, c.x * V.Z + V.ox, c.y * V.Z + V.oy, V.ss * RETRO.charScale, c.flip, c.look || 'n');
}
