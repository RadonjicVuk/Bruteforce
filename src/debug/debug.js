// Debug meni (` ili F2). Nova debug komanda = nov red u DEBUG_KEYS, panel se sam ažurira.
import { app, G, P, S, junk, pile, enemies, parts, cam } from '../core/state.js';
import { JUNK_TYPES as JT, junkIndex } from '../data/junk.js';
import { UPGRADES } from '../data/upgrades.js';
import { PILE, PLAYER } from '../config.js';
import { rnd, TAU } from '../util/math.js';
import { ftext } from '../systems/fx.js';
import { killE, hurtP } from '../systems/combat.js';
import { mkJunk, jtype } from '../systems/junk.js';
import { attach } from '../systems/pile.js';
import { computeStats } from '../systems/upgrades.js';
import { spawnAround } from '../systems/enemies.js';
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
  { code: 'KeyH', label: () => 'izleči', run() { P.hp = P.mhp; } },
  { code: 'KeyJ', label: () => '+50 otpada okolo', run() { for (let i = 0; i < 50; i++) { const a = rnd(0, TAU), d = rnd(120, 420); mkJunk(jtype(junkIndex('barrel')), P.x + Math.cos(a) * d, P.y + Math.sin(a) * d); } } },
  { code: 'KeyC', label: () => 'šatl + sanduk pored tebe', run() { mkJunk(JT[junkIndex('car')], P.x + 200, P.y); mkJunk(JT[junkIndex('cart')], P.x - 200, P.y); } },
  { code: 'KeyO', label: () => '+100 komada direktno na gomilu', run() { computeStats(); for (let i = 0; i < 100 && pile.length < PILE.max; i++) attach(mkJunk(jtype(junkIndex('cart')), P.x, P.y)); } },
  { code: 'KeyZ', label: () => 'umri (test kraja igre)', run() { G.god = false; P.inv = 0; hurtP(Math.ceil(P.hp), P.x + 1, P.y); } },
  { code: 'KeyT', label: () => 'usporeno: ' + onOff(app.timeScale < 1), run() { app.timeScale = app.timeScale < 1 ? 1 : .3; } },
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
    + '\n\nneprijatelji ' + enemies.length + '  otpad ' + junk.length + '  gomila ' + pile.length
    + '\nčestice ' + parts.length + '  zoom ' + cam.z.toFixed(2) + '  nosivost ' + G.capM.toFixed(1)
    + '\nnivoi ' + JSON.stringify(G.lv);
}
