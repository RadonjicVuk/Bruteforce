// Simulacija za balans: bot igra igru bez pregledača i meri tok partije.
// Pokreni: node tools/balance-sim.mjs [broj partija=12] [max minuta=12]
// Bot igra tastaturom (bez kamere, pa telekineza uvek vuče): skuplja otpad dok gomila nije puna, onda nabija
// najbliže neprijatelje, ispaljuje kad mu je grupa ispred, puca blasterom kad je neko ispred, beži kad je opkoljen,
// a nadogradnje bira nasumično.

// Najmanji lažni DOM: ekrani igre samo upisuju u elemente, simulaciji to ne treba.
const el = () => new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => '' : k === 'classList' ? { add() {}, remove() {}, toggle() {} } : k === 'style' ? { setProperty() {} } : k === 'querySelectorAll' ? () => [] : el()), set: () => true, apply: () => el() });
globalThis.document = { getElementById: () => el(), createElement: () => el() };
globalThis.setTimeout = () => 0;

const { app, G, P, S, input, enemies, junk, pile, bullets } = await import('../src/core/state.js');
const { start, update } = await import('../src/core/game.js');
const { updateFx } = await import('../src/systems/fx.js');
const { choose } = await import('../src/ui/screens.js');
const { ENERGY } = await import('../src/config.js');

const RUNS = +process.argv[2] || 12, MAXMIN = +process.argv[3] || 12, DT = 1 / 30;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function steer(vx, vy) {
  const K = input.keys; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) K[k] = 0;
  const l = Math.hypot(vx, vy); if (l < 1e-6) return;
  vx /= l; vy /= l;
  if (vx > .38) K.KeyD = 1; if (vx < -.38) K.KeyA = 1; if (vy > .38) K.KeyS = 1; if (vy < -.38) K.KeyW = 1;
}

function bot() {
  let near = null, nd = 1e9, cx = 0, cy = 0, crowd = 0;
  for (const e of enemies) { const d = dist(e, P); if (d < nd) { nd = d; near = e; } if (d < G.pileR + 110) { crowd++; cx += e.x - P.x; cy += e.y - P.y; } }
  let loose = null, ld = 1e9;
  for (const it of junk) if (it.st === 0 && it.pt <= 0) { const d = dist(it, P); if (d < ld) { ld = d; loose = it; } }
  // izmicanje: metak koji ide ka tebi i stiže za < 0.45 s → korak u stranu
  for (const b of bullets) {
    const dx = P.x - b.x, dy = P.y - b.y, sp = Math.hypot(b.vx, b.vy) || 1, along = (dx * b.vx + dy * b.vy) / sp;
    if (along > 0 && along / sp < .45 && Math.abs((dx * b.vy - dy * b.vx) / sp) < 30) { steer(-b.vy, b.vx); return fireAndSuper(); }
  }
  const full = pile.length >= G.capN * .7 || G.pileMass >= G.capM * .7;
  if (crowd >= 3 && (pile.length < 3 || P.hp < P.mhp * .35)) steer(-cx, -cy);              // opkoljen: beži
  else if (!full && loose && (ld < 500 || !near)) steer(loose.x - P.x, loose.y - P.y);     // skupljaj
  else if (near) steer(near.x - P.x, near.y - P.y);                                         // nabijaj
  else if (loose) steer(loose.x - P.x, loose.y - P.y);
  else steer(-P.x, -P.y);
  fireAndSuper();
}

function fireAndSuper() {
  // blaster (X): kad je neprijatelj ispred, u dometu metka
  { const fx = Math.cos(P.face), fy = Math.sin(P.face); input.keys.KeyX = enemies.some(e => { const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); return d < 400 && (dx * fx + dy * fy) / d > .9; }) ? 1 : 0; }
  // ispali kad je bar 2 neprijatelja u kupi ispred i gomila nije prazna
  if (pile.length >= Math.max(4, G.capN * .75) && G.fireCd <= 0) {
    let n = 0; const fx = Math.cos(P.face), fy = Math.sin(P.face);
    for (const e of enemies) { const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy); if (d < 480 && d > G.pileR && (dx * fx + dy * fy) / d > .9) n++; }
    if (n >= 3 || (n >= 1 && enemies.length <= 3)) input.fire = 1;
  }
  if (G.energy >= ENERGY.max && enemies.filter(e => dist(e, P) < 380).length >= 5) input.super = 1;
}

const runs = [], dmgBy = {};
for (let r = 0; r < RUNS; r++) {
  start();
  const waves = []; let w = { wave: 1, t0: 0, minHp: P.hp, fires: 0, supers: 0, pileSum: 0, ticks: 0, mhp: P.mhp }; let fired = 0, lastE = 0;
  while (G.t < MAXMIN * 60) {
    if (app.mode === 'pick') { choose(Math.floor(Math.random() * 3)); if (process.env.NOUP || process.env.FORCE) { const n = Object.values(G.lv).reduce((a, b) => a + b, 0); for (const k in G.lv) delete G.lv[k]; if (process.env.FORCE) G.lv[process.env.FORCE] = Math.min(3, n); } continue; }
    if (app.mode === 'over') break;
    bot();
    if (G.wave !== w.wave) { waves.push({ ...w, dur: G.t - w.t0 }); w = { wave: G.wave, t0: G.t, minHp: P.hp, fires: 0, supers: 0, pileSum: 0, ticks: 0, mhp: P.mhp }; }
    if (G.energy < lastE - 50) w.supers++;
    lastE = G.energy;
    const hp0 = P.hp, touch = enemies.filter(e => dist(e, P) < 16 + e.r + 8).map(e => e.k);
    update(DT); updateFx(DT); G.hs = 0;
    if (P.hp < hp0) { const k = touch.length ? 'telo:' + touch[0] : 'metak'; dmgBy[k] = (dmgBy[k] || 0) + hp0 - P.hp; }
    if (G.fired !== fired) { w.fires += G.fired - fired; fired = G.fired; }
    w.minHp = Math.min(w.minHp, P.hp); w.pileSum += pile.length; w.ticks++;
  }
  waves.push({ ...w, dur: G.t - w.t0, died: app.mode === 'over' });
  runs.push({ waves, wave: G.wave, died: app.mode === 'over', t: G.t, kills: G.kills, lv: { ...G.lv } });
  console.log(`partija ${r + 1}: talas ${G.wave}${app.mode === 'over' ? ' (poginuo)' : ' (živ)'}, ${Math.round(G.t)} s, ubistava ${G.kills}`);
}

// zbir po talasima
const byW = {};
for (const r of runs) for (const w of r.waves) (byW[w.wave] ||= []).push(w);
const avg = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
console.log('\ntalas | partija | trajanje s | min HP % | max HP | ispaljivanja | gomila prosek | supernova | ginu ovde');
for (const k of Object.keys(byW).map(Number).sort((a, b) => a - b)) {
  const L = byW[k], fin = L.filter(w => !w.died);
  console.log([k, L.length, avg(L.map(w => w.dur)).toFixed(0), (avg(L.map(w => w.minHp / w.mhp)) * 100).toFixed(0), avg(L.map(w => w.mhp)).toFixed(0),
    avg(L.map(w => w.fires)).toFixed(1), avg(L.map(w => w.pileSum / w.ticks)).toFixed(1), avg(L.map(w => w.supers)).toFixed(2), L.filter(w => w.died).length].join(' | '));
}
console.log('\nšteta po izvoru:', Object.entries(dmgBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v)).join(', '));
const deaths = runs.filter(r => r.died).map(r => r.wave);
console.log('\nprosečan talas smrti:', deaths.length ? avg(deaths).toFixed(1) : '-', '| preživelo do kraja:', runs.length - deaths.length, '/', runs.length);
