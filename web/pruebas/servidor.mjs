// Servidor estático mínimo con gzip (como un hosting real) para probar web/dist.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json', '.ics': 'text/calendar' };
const COMPRIMIR = new Set(['.html', '.js', '.css', '.json']);

export function servir(puerto = 0) {
  const srv = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x');
      let ruta = path.normalize(decodeURIComponent(url.pathname)).replace(/^([/\\])+/, '');
      if (!ruta || ruta.endsWith('/')) ruta += 'index.html';
      const archivo = path.join(RAIZ, ruta);
      if (!archivo.startsWith(RAIZ)) { res.writeHead(403).end(); return; }
      let cuerpo = await fs.readFile(archivo);
      const ext = path.extname(archivo);
      const cab = { 'Content-Type': TIPOS[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable' };
      if (COMPRIMIR.has(ext) && /gzip/.test(req.headers['accept-encoding'] || '')) { cuerpo = gzipSync(cuerpo, { level: 9 }); cab['Content-Encoding'] = 'gzip'; }
      cab['Content-Length'] = cuerpo.length;
      res.writeHead(200, cab).end(cuerpo);
    } catch { res.writeHead(404).end('No encontrado'); }
  });
  return new Promise((ok) => srv.listen(puerto, '127.0.0.1', () => ok({ srv, url: `http://127.0.0.1:${srv.address().port}/` })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url } = await servir(Number(process.env.PUERTO || 4173));
  console.log(`Sirviendo web/dist en ${url}`);
}
