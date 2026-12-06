// Deljeno stanje igre. Objekti i nizovi se nikad ne zamenjuju, samo menjaju u mestu,
// pa ih svaki modul može bezbedno da importuje.
import { PLAYER, PILE } from '../config.js';

export const app = { mode: 'boot', bootT: 0, loading: true, debug: false, hitboxes: false, timeScale: 1, muted: false, crt: true }; // mode: boot | menu | play | pick | tip | pause | over; loading: još se učitava (ui/loader.js), uvodna tabla čeka
export const view = { cv: null, ctx: null, W: 0, H: 0, DPR: 1 };
// ppu: CSS piksela po svetskoj jedinici, sx/sy: centar kamere na ekranu, viewW/H: koliko sveta se vidi (računa gfx/render.js)
export const cam = { x: 0, y: 0, z: 1, ppu: 1, sx: 0, sy: 0, viewW: 640, viewH: 360 };
export const input = { keys: {}, mx: 0, my: 0, fire: 0, super: 0 };
// Ruke sa kamere (core/hand.js): on = kamera uključena, seen = bar jedna šaka u kadru,
// hands = vidljive ruke (do 2): { x, y (sredina dlana, 0..1, već kao ogledalo), fingers, up, fist, open, slot (0 levo, 1 desno), lm },
// ar = širina/visina kadra, gesture = ključ aktivnog pokreta iz data/gestures.js
export const hand = { on: false, status: '', seen: false, hands: [], ar: 4 / 3, gesture: null, video: null, detMs: 0 }; // detMs: koliko traje prepoznavanje jedne slike (debug panel)

export const G = {};      // stanje partije (talas, ubistva, gomila...)
export const P = {};      // igrač
export const S = {};      // izvedene statistike iz nadogradnji, računaju se svaki frejm

export const junk = [];   // sav otpad: st 0 slobodan, 1 na gomili, 2 leti, 3 na gomili rivala
export const pile = [];   // otpad koji je trenutno na gomili, redom kako je zakačen
export const enemies = [];
export const bullets = [];
export const shots = [];   // metci igračevog blastera (systems/blaster.js): { x, y, vx, vy, l }
export const parts = [];
export const texts = [];
export const bolts = [];
export const corpses = []; // animacije smrti iz sprite sheetova: { role, x, y, flip, t }
export const words = [];   // strip reči (systems/fx.js → gfx/juice.js): { x, y, txt, tier, l, ml, vx }
export const decals = [];  // tragovi na podu (gar, ulje): { x, y, r, c, v, l, ml }

// Filtriranje niza u mestu.
export function prune(a, keep) {
  let j = 0;
  for (let i = 0; i < a.length; i++) if (keep(a[i])) a[j++] = a[i];
  a.length = j;
}

export function resetState() {
  for (const k in G) delete G[k];
  Object.assign(G, {
    t: 0, wave: 0, kills: 0, best: 0, clearedWaves: 0, rewardedWave: 0,
    toSpawn: 0, spawnT: 0, wState: 'fight', clearT: 0, bossQ: 0,
    lv: {},          // nivoi nadogradnji po ključu
    vars: {},        // slobodan prostor za stanje nadogradnji (tajmeri i sl.)
    god: false, spin: 0, slot: 0, fireCd: 0, fired: 0, firstFire: false,
    hs: 0, hurtF: 0, ban: null, shake: 0, flash: 0, flashC: '#ffffff', wordT: 0, combo: 0, comboT: 0, comboPop: 0, slowT: 0, splash: null, junkT: 2, pendingScrap: [],
    pileR: PLAYER.core, pileMass: 0, capM: PILE.capBase, capN: PILE.max, energy: 0, superT: 0, nova: null, lvlUpAt: -99,
  });
  Object.assign(P, { x: 0, y: 0, vx: 0, vy: 0, hp: PLAYER.hp, mhp: PLAYER.hp, inv: 0, face: 0 });
  for (const a of [junk, pile, enemies, bullets, shots, parts, texts, bolts, corpses, words, decals]) a.length = 0;
  cam.x = 0;
  cam.y = 0;
}
