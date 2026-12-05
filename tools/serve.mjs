// Mali lokalni server bez zavisnosti. ES moduli ne rade preko file://, zato igru pokrećemo preko ovoga.
// Pokretanje: npm start   (ili: node tools/serve.mjs)
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handlePayments } from './payten.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PORT = Number(process.env.PORT) || 5173;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp3': 'audio/mpeg' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (await handlePayments(req, res, url)) return; // /api/payments/* (tools/payten.mjs)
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
}).listen(PORT, '127.0.0.1', () => console.log(`MAGNETKO: http://localhost:${PORT}`));
