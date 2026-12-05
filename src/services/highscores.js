// Highscore lista: Firestore kad je Firebase podešen, inače localStorage u ovom pregledaču.
// Igra zove samo scoreOf, submitScore i topScores.
import { HIGHSCORES as H } from '../config.js';
import { FIREBASE_CONFIG } from './firebase.config.js';

let db = null, fs = null, failed = false;

export const online = () => !!FIREBASE_CONFIG && !failed;
export const forceLocal = () => { failed = true; }; // testovi i rad bez mreže

export function scoreOf({ kills, wave, best }) {
  return Math.min(H.maxScore, Math.round(kills * H.perKill + Math.max(0, wave - 1) * H.perWave + best * H.perPile));
}

export function cleanName(s) {
  return String(s || '').toUpperCase().replace(/[^A-Z0-9ŠĐČĆŽ _-]/g, '').trim().slice(0, H.nameMax) || 'ANONIM';
}

async function firestore() {
  if (db) return db;
  const [app, f] = await Promise.all([import(H.sdk + 'firebase-app.js'), import(H.sdk + 'firebase-firestore.js')]);
  fs = f;
  db = f.getFirestore(app.initializeApp(FIREBASE_CONFIG));
  return db;
}

const store = () => globalThis.localStorage;
function localList() {
  try { return JSON.parse(store()?.getItem(H.localKey) || '[]'); } catch { return []; }
}
function localSave(entry) {
  const list = [...localList(), entry].sort((a, b) => b.score - a.score).slice(0, 50);
  try { store()?.setItem(H.localKey, JSON.stringify(list)); } catch { /* privatni režim i sl. */ }
}

// entry = { name, score, wave, kills, time }. Vraća { ok, where: 'online' | 'local' }.
export async function submitScore(entry) {
  const e = { name: cleanName(entry.name), score: Math.floor(entry.score), wave: Math.floor(entry.wave), kills: Math.floor(entry.kills), time: Math.floor(entry.time) };
  if (online()) {
    try {
      const d = await firestore();
      await fs.addDoc(fs.collection(d, H.collection), { ...e, at: fs.serverTimestamp() });
      return { ok: true, where: 'online' };
    } catch (err) { console.warn('Firebase upis nije uspeo, čuvam lokalno:', err); failed = true; }
  }
  localSave({ ...e, at: Date.now() });
  return { ok: true, where: 'local' };
}

export async function topScores(n = H.top) {
  if (online()) {
    try {
      const d = await firestore();
      const snap = await fs.getDocs(fs.query(fs.collection(d, H.collection), fs.orderBy('score', 'desc'), fs.limit(n)));
      return snap.docs.map(x => x.data());
    } catch (err) { console.warn('Firebase čitanje nije uspelo, prikazujem lokalno:', err); failed = true; }
  }
  return localList().slice(0, n);
}
