// Debug meni (` ili F2). Nova debug komanda = nov red u DEBUG_KEYS, panel se sam ažurira.
import { app, G, P, S, junk, pile, enemies, parts, cam } from '../core/state.js';
import { JUNK_TYPES as JT, junkIndex } from '../data/junk.js';
import { UPGRADES } from '../data/upgrades.js';
import { PLAYER, HAND } from '../config.js';
import { rnd, TAU } from '../util/math.js';
import { ftext } from '../systems/fx.js';
import { killE, hurtP } from '../systems/combat.js';
import { mkJunk, jtype, ambientSize } from '../systems/junk.js';
import { attach, refreshCapacity } from '../systems/pile.js';
import { computeStats } from '../systems/upgrades.js';
import { ENEMIES } from '../data/enemies.js';
import { spawnAround, spawnEnemy } from '../systems/enemies.js';
import { skipWave } from '../systems/waves.js';
import { openPick } from '../ui/screens.js';

const onOff = v => (v ? 'ON' : 'off');

export const DEBUG_KEYS = [
  { code: 'KeyG', label: () => 'god mode: ' + onOff(G.god), run() { G.god = !G.god; ftext(P.x, P.y - 40, G.god ? 'GOD ON' : 'GOD OFF', '#2cf0ff', 18); } },
  { code: 'KeyN', label: () => 'preskoči talas', run: skipWave },
  { code: 'KeyK', label: () => 'ubij sve', run() { for (const e of enemies.slice()) killE(e); } },
  { code: 'KeyU', label: () => 'odmah nadogradnja', run() { if (G.wState === 'fight') openPick(); } },
  { code: 'KeyL', label: () => '+1 nivo svih nadogradnji', run() { for (const u of UPGRADES) G.lv[u.k] = Math.min(u.max, (G.lv[u.k] || 0) + 1); P.mhp = PLAYER.hp + PLAYER.hpPerWave * Math.max(0, G.wave - 1) + 30 * (G.lv.hp || 0); P.hp = P.mhp; } },
  { code: 'KeyB', label: () => 'pozovi bosa', run() { spawnAround('boss', 1); } },
  { code: 'KeyY', label: () => 'test svih 8 neprijatelja', run() { Object.keys(ENEMIES).forEach((k,i) => { const a=i/8*TAU; spawnEnemy(k,P.x+Math.cos(a)*145,P.y+Math.sin(a)*145); }); } },
  { code: 'KeyH', label: () => 'izleči', run() { P.hp = P.mhp; } },
  { code: 'KeyJ', label: () => '+10 objekata okolo', run() { for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), d = rnd(120, 420), t=jtype(junkIndex('barrel')); mkJunk(t, P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, ambientSize(t)); } } },
  { code: 'KeyC', label: () => 'kontejner + sanduk pored tebe', run() { const car=JT[junkIndex('car')], cart=JT[junkIndex('cart')]; mkJunk(car, P.x + 200, P.y, ambientSize(car)); mkJunk(cart, P.x - 200, P.y, ambientSize(cart)); } },
  { code: 'KeyO', label: () => 'napuni gomilu do limita', run() { computeStats(); refreshCapacity(); for (let i=0;i<G.capN && pile.length<G.capN;i++){const j=mkJunk(JT[0],P.x,P.y); if(!attach(j)) break;} } },
  { code: 'KeyZ', label: () => 'umri (test kraja igre)', run() { G.god = false; P.inv = 0; hurtP(Math.ceil(P.hp), P.x + 1, P.y); } },
  { code: 'KeyT', label: () => 'usporeno: ' + onOff(app.timeScale < 1), run() { app.timeScale = app.timeScale < 1 ? 1 : .3; } },
  { code: 'KeyI', label: () => 'nišan rukom: ' + HAND.aimMode, run() { HAND.aimMode = HAND.aimMode === 'joystick' ? 'center' : 'joystick'; ftext(P.x, P.y - 40, 'NIŠAN: ' + HAND.aimMode.toUpperCase(), '#2cf0ff', 18); } },
  { code: 'KeyR', label: () => 'filter ruke: ' + onOff(HAND.filter), run() { HAND.filter = !HAND.filter; ftext(P.x, P.y - 40, HAND.filter ? 'FILTER ON' : 'FILTER OFF', '#2cf0ff', 18); } },
  { code: 'KeyX', label: () => 'hitboksovi: ' + onOff(app.hitboxes), run() { app.hitboxes = !app.hitboxes; } },
];

const panel = () => document.getElementById('debugPanel');

export function toggleDebug() { app.debug = !app.debug; panel().classList.toggle('hid', !app.debug); }

export function handleDebugKey(code) {
  const k = DEBUG_KEYS.find(d => d.code === code);
  if (k) k.run();
}

export function updateDebugPanel(fps) {
  if (!app.debug) return;
  panel().textContent = 'DEBUG (' + fps + ' fps)\n'
    + DEBUG_KEYS.map(d => d.code.replace('Key', '') + '  ' + d.label()).join('\n')
    + '\n\nneprijatelji ' + enemies.length + '  otpad ' + junk.length + '  gomila ' + pile.length + '/' + G.capN
    + '\nčestice ' + parts.length + '  zoom ' + cam.z.toFixed(2) + '  nosivost ' + G.capM.toFixed(1)
    + '\nnivoi ' + JSON.stringify(G.lv);
}
