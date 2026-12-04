// HUD na platnu: zdravlje, gomila, nosivost, talas, vreme, bos, natpisi.
import { view, G, P, pile, enemies } from '../core/state.js';
import { JUNK_TYPES } from '../data/junk.js';

const F = (w, s, f = 'Chakra Petch') => w + ' ' + s + 'px "' + f + '",sans-serif';

export function drawHud(ctx) {
  const { W, H } = view;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // levo gore: zdravlje, gomila, nosivost
  const x = 16, y = 16, bw = Math.min(240, W * .4);
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(x - 6, y - 6, bw + 12, 78);
  ctx.fillStyle = '#3a1210'; ctx.fillRect(x, y, bw, 14);
  ctx.fillStyle = P.hp / P.mhp < .3 && Math.floor(G.t * 6) % 2 ? '#ff8a7a' : '#e8392b';
  ctx.fillRect(x, y, bw * Math.max(0, P.hp / P.mhp), 14);
  ctx.font = F(700, 12); ctx.fillStyle = '#fff';
  ctx.fillText('ZDRAVLJE ' + Math.ceil(Math.max(0, P.hp)) + '/' + P.mhp + (G.god ? '  [GOD]' : ''), x + 4, y + 11);
  ctx.font = F(700, 15); ctx.fillStyle = '#f2c230';
  ctx.fillText('GOMILA ' + pile.length + '  ·  MASA ' + Math.round(G.pileMass), x, y + 36);
  const nxt = JUNK_TYPES.find(t => t.m > G.capM);
  ctx.font = F(500, 13); ctx.fillStyle = '#7fc4ff';
  ctx.fillText('Nosivost ' + Math.floor(G.capM) + (nxt ? '  ·  sledeće: ' + nxt.n + ' (' + nxt.m + ')' : '  ·  diže sve'), x, y + 56);

  // sredina gore: talas
  ctx.textAlign = 'center'; ctx.font = (W < 600 ? '16px' : '22px') + ' "Rubik Mono One",sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('TALAS ' + G.wave, W / 2, 34);
  ctx.font = F(500, 13); ctx.fillStyle = '#d9cfc2';
  ctx.fillText(G.wState === 'fight' ? 'neprijatelja: ' + (enemies.length + G.toSpawn) : '', W / 2, 52);

  // desno gore: vreme i ubistva
  ctx.textAlign = 'right'; const t = Math.floor(G.t);
  ctx.font = F(700, 18); ctx.fillStyle = '#fff'; ctx.fillText(Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), W - 16, 30);
  ctx.font = F(500, 13); ctx.fillStyle = '#d9cfc2'; ctx.fillText('ubistava ' + G.kills, W - 16, 48);

  // traka bosa
  const boss = enemies.find(e => e.t.boss);
  if (boss) {
    const w = Math.min(520, W * .7);
    ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - w / 2, 64, w, 12);
    ctx.fillStyle = '#ff5a3c'; ctx.fillRect(W / 2 - w / 2, 64, w * Math.max(0, boss.hp / boss.mhp), 12);
    ctx.textAlign = 'center'; ctx.font = F(700, 12); ctx.fillStyle = '#fff'; ctx.fillText(boss.t.name || 'BOS', W / 2, 90);
  }

  // dole: podsetnik za ispaljivanje
  if (pile.length >= 5) {
    ctx.textAlign = 'center'; const ready = G.fireCd <= 0;
    ctx.font = F(700, G.firstFire ? 14 : 17);
    ctx.fillStyle = ready ? (G.firstFire ? 'rgba(255,255,255,.55)' : '#fff') : 'rgba(255,255,255,.3)';
    const pulse = G.firstFire ? 0 : Math.sin(G.t * 6) * 2;
    ctx.fillText('DESNI KLIK / SPACE — ISPALI SVE (' + pile.length + ')', W / 2, H - 24 + pulse);
  }

  // veliki natpis (TALAS 3, OČIŠĆENO...)
  if (G.ban) {
    const b = G.ban, a = Math.min(1, b.t * 2, (b.ml - b.t) * 6), sc = 1 + Math.max(0, (b.t - (b.ml - .15)) * 3);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, H * .3); ctx.scale(sc, sc); ctx.textAlign = 'center';
    ctx.font = Math.min(60, W / 11) + 'px "Rubik Mono One",sans-serif';
    ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.strokeText(b.txt, 0, 0); ctx.fillStyle = b.col; ctx.fillText(b.txt, 0, 0);
    ctx.restore();
  }
}
