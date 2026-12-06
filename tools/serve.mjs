// Mali server bez zavisnosti: služi igru i API prodavnice. ES moduli ne rade preko file://, zato igru pokrećemo preko ovoga.
// Pokretanje: npm start   (ili: node tools/serve.mjs)
// Na hostingu: HOST=0.0.0.0, PORT daje hosting, a Payten podaci su promenljive okruženja (vidi .env.example i HOSTING.md).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Tajni podaci (Payten) iz .env u korenu projekta, ako postoji. Promenljive koje je već postavio hosting imaju prednost.
try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* nema .env: hosting ih daje sam, ili demo režim */ }
const { handleShop } = await import('./shop.mjs');

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.env.PORT) || 5173;
const HOST = process.env.HOST || '127.0.0.1'; // lokalno samo ovaj računar; na hostingu 0.0.0.0
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };

// Javno je SAMO ono što igra učitava. Sve ostalo (.env, .data/ sa kupovinama, PDF-ovi sa šiframa, tools/, .git/...) ne postoji za pregledač.
const PUBLIC_DIRS = ['src', 'css', 'assets'];
function publicFile(path) {
  if (path === '/' || path === '/index.html') return join(ROOT, 'index.html');
  const file = normalize(join(ROOT, path));
  const rel = file.slice(ROOT.length + 1).split(sep);
  if (!file.startsWith(ROOT + sep) || !PUBLIC_DIRS.includes(rel[0]) || rel.some(p => p.startsWith('.'))) return null;
  return file;
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (await handleShop(req, res, url)) return; // /api/shop/* (tools/shop.mjs)
    const file = publicFile(decodeURIComponent(url.pathname));
    if (!file) { res.writeHead(404).end('Nema.'); return; }
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404).end('Nema.'); // nepostojeći fajl ili pokvarena adresa (%zz): server ne sme da padne
  }
}).listen(PORT, HOST, () => console.log(`BRUTEFORCE: http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`));
