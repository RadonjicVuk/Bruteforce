// Highscore bez Firebase-a: skor, čišćenje imena, lokalna lista sortirana po skoru.
import assert from 'node:assert/strict';
const mem = {};
globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); } };
const { scoreOf, cleanName, submitScore, topScores, online, forceLocal } = await import('../src/services/highscores.js');
forceLocal(); // test ne sme da piše u pravu Firebase bazu
const { HIGHSCORES: H } = await import('../src/config.js');

assert.equal(online(), false);
assert.equal(scoreOf({ kills: 3, wave: 2, best: 4 }), 3 * H.perKill + H.perWave + 4 * H.perPile);
assert.equal(scoreOf({ kills: 1e9, wave: 1, best: 0 }), H.maxScore);
assert.equal(cleanName('  vuk<script>  '), 'VUKSCRIPT');
assert.equal(cleanName(''), 'ANONIM');
assert.equal(cleanName('a'.repeat(30)).length, H.nameMax);
for (const [name, score] of [['A', 50], ['B', 900], ['C', 300]]) assert.equal((await submitScore({ name, score, wave: 2, kills: 1, time: 30.7 })).where, 'local');
const top = await topScores(2);
assert.deepEqual(top.map(s => s.name), ['B', 'C']);
assert.equal(top[0].time, 30);
console.log('PASS: skor, ime, lokalna lista (bez Firebase-a)');
