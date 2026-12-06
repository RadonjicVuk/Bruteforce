// Mali lokalni server bez zavisnosti. ES moduli ne rade preko file://, zato igru pokrećemo preko ovoga.
// Pokretanje: npm start   (ili: node tools/serve.mjs)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Tajni podaci (Payten) iz .env u korenu projekta, ako postoji. Vidi .env.example.
try { process.loadEnvFile(new URL('../.env', import.meta.url)); } catch { /* nema .env: prodavnica u demo režimu */ }
const { handleShop } = await import('./shop.mjs');

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (await handleShop(req, res, url)) return; // /api/maps/* (tools/shop.mjs)
  const path = decodeURIComponent(url.pathname);
  const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Nema: ' + path);
  }
}).listen(PORT, '127.0.0.1', () => console.log(`BRUTEFORCE: http://localhost:${PORT}`));
