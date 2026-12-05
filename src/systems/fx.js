// Efekti: čestice, prstenovi, leteći tekst, zamrzavanje (hit-stop), natpisi,
// i "juice": tresenje ekrana, blic, strip reči, kombo, usporenje, tragovi na podu, strip table.
// Ovde je samo stanje efekata; crta ih gfx/render.js i gfx/juice.js.
import { G, parts, texts, bolts, corpses, words, decals, prune } from '../core/state.js';
import { SHEETS } from '../data/sheets.js';
import { JUICE } from '../config.js';
import { HIT_WORDS, COMBO_WORDS } from '../data/hitwords.js'; // reči iskaču samo kad pogodiš neprijatelja (systems/combat.js)
import { rnd, TAU } from '../util/math.js';

// k: 0 iskra (linija), 1 komadić, 2 prsten (s = poluprečnik), 3 dim/vatra, 4 oblačić dima (raste), 5 blesak (zvezdica)
export function part(x, y, vx, vy, l, c, s, k) {
  if (parts.length > 900) return;
  parts.push({ x, y, vx, vy, l, ml: l, c, s, k });
}
export function sparks(x, y, n, sp, c) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * sp; part(x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.15, .4), c || '#ffe02c', rnd(1, 2.2), 0); }
}
export const ring = (x, y, R, c, l) => part(x, y, 0, 0, l || .35, c || '#ffffff', R, 2);
export function ftext(x, y, txt, c, s) {
  if (texts.length > 60) texts.shift();
  texts.push({ x, y, txt, c, s: s || 16, l: .7 });
}
export const hitstop = t => { G.hs = Math.max(G.hs, t); };
export const banner = (txt, t, col) => { G.ban = { txt, t, ml: t, col: col || '#ffe02c' }; };

// --- juice ---

// Tresenje: dodaje traumu (0..1). Pomeraj ekrana računa gfx/render.js.
// cap: do koliko najviše ovaj udarac sme da digne traumu (sitni pogoci ne treba da tresu ekran bez prestanka).
export const shake = (tr, cap = 1) => { const s = G.shake || 0; G.shake = Math.max(s, Math.min(cap, s + tr)); };
// Blic celog ekrana na t sekundi (crta se proređeno, preko sveta).
export const flash = (t, c) => { if (t >= (G.flash || 0)) { G.flash = t; G.flashC = c || '#ffffff'; } };

// Blesak na mestu udarca: zvezdica + par iskri.
export function impact(x, y, big, c) {
  part(x, y, 0, 0, big ? .16 : .1, c || '#ffffff', big ? 9 : 5, 5);
  sparks(x, y, big ? 7 : 3, big ? 360 : 240, c);
}

// Oblačići dima (eksplozije, smrt).
export function puff(x, y, n, R, c) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(15, 70); part(x + Math.cos(a) * rnd(0, R), y + Math.sin(a) * rnd(0, R), Math.cos(a) * v, Math.sin(a) * v - 20, rnd(.45, .9), c || '#6c6c80', rnd(3, 7), 4); }
}

// Strip reč (KLIK, BUM, TRAS...). tier je ključ iz data/hitwords.js; force preskače šansu i razmak.
export function word(x, y, tier, force, txt, chance = JUICE.wordChance) {
  const W = HIT_WORDS[tier];
  if (!W) return;
  if (!force && (G.wordT > 0 || Math.random() > chance)) return;
  if (words.length >= JUICE.wordMax) { if (!force) return; words.shift(); }
  txt = txt || W.words[Math.floor(Math.random() * W.words.length)];
  if (!txt) return;
  G.wordT = JUICE.wordGap;
  words.push({ x: x + rnd(-10, 10), y, txt, tier, l: JUICE.wordLife, ml: JUICE.wordLife, vx: rnd(-25, 25), seed: Math.random() });
}

// Trag na podu (gar od eksplozije, ulje iz droida). Crta ga gfx/juice.js ispod svega.
export function decal(x, y, r, c) {
  if (decals.length >= JUICE.decals) decals.shift();
  decals.push({ x, y, r, c: c || '#000000', v: Math.floor(Math.random() * 8), l: JUICE.decalLife, ml: JUICE.decalLife });
}

// Kombo: svako ubistvo produži niz; na pragovima iz COMBO_WORDS iskoči pohvala.
export function comboKill(x, y) {
  G.combo = G.comboT > 0 ? G.combo + 1 : 1;
  G.comboT = JUICE.comboWindow;
  if (G.combo >= JUICE.comboMin) G.comboPop = .25;
  const c = COMBO_WORDS.find(q => q.n === G.combo);
  if (c) shake(.15);
}

// Strip tabla preko ekrana (početak talasa, bos). kind: 'wave' | 'boss'.
export function splash(title, sub, kind) {
  G.splash = { title, sub, kind: kind || 'wave', t: 0, ml: JUICE.splash };
  G.ban = null; // stari natpis (npr. nagrada za talas) bi se preklopio sa tablom
}

// Tresenje i blic teku u stvarnom vremenu (core/loop.js), da ih usporenje i hit-stop ne razvuku.
export function updateFxReal(raw) {
  G.shake = Math.max(0, (G.shake || 0) - JUICE.shakeDecay * raw);
  G.flash = Math.max(0, (G.flash || 0) - raw);
}

// Usporenje (stvarno vreme, troši ga core/loop.js).
export const slowmo = t => { G.slowT = Math.max(G.slowT || 0, t); };

export function updateFx(dt) {
  for (const p of parts) {
    p.l -= dt;
    if (p.k !== 2 && p.k !== 5) { p.x += p.vx * dt; p.y += p.vy * dt; const f = Math.exp(-dt * (p.k === 1 ? 4 : 3)); p.vx *= f; p.vy *= f; }
  }
  prune(parts, p => p.l > 0);
  for (const t of texts) { t.l -= dt; t.y -= 40 * dt; }
  prune(texts, t => t.l > 0);
  for (const b of bolts) b.l -= dt;
  prune(bolts, b => b.l > 0);
  for (const c of corpses) c.t += dt;
  prune(corpses, c => { const a=SHEETS[c.role].anims.death; return c.t < a.frames/a.fps; });
  for (const w of words) { w.l -= dt; w.y -= 18 * dt; w.x += w.vx * dt; w.vx *= Math.exp(-dt * 3); }
  prune(words, w => w.l > 0);
  for (const d of decals) d.l -= dt;
  prune(decals, d => d.l > 0);
  if (G.ban) { G.ban.t -= dt; if (G.ban.t <= 0) G.ban = null; }
  if (G.splash) { G.splash.t += dt; if (G.splash.t >= G.splash.ml) G.splash = null; }
  G.hurtF = Math.max(0, G.hurtF - dt);
  G.wordT = (G.wordT || 0) - dt;
  G.comboPop = Math.max(0, (G.comboPop || 0) - dt);
  G.sqP = Math.max(0, (G.sqP || 0) - dt);
  if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
}
