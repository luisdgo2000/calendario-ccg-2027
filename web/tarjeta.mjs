// Genera dist/og.png (vista previa al compartir, 1200×630) y dist/icono-180.png (pantalla de inicio en iPhone)
// a partir de la propia página, y vuelve a construir para que el HTML las enlace. Uso: node tarjeta.mjs
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from './pruebas/servidor.mjs';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(RAIZ, 'dist');
const { srv, url } = await servir();
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });

const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'dark' });
const page = await ctx.newPage();
await page.goto(url + '?hoy=2027-03-15');
await page.addStyleTag({ content: `.acciones,.proximo,.barra-meses,.cabecera .btn-icono,.saltar{display:none!important}
  .portada{min-height:630px!important}.portada-texto{padding-bottom:64px!important}.portada-entra>*{animation:none!important}
  .bajada{font-size:1.5rem!important;max-width:30ch!important}` });
await page.locator('#escena.lista').waitFor({ timeout: 20000 });
await page.waitForTimeout(3200);
await page.screenshot({ path: path.join(DIST, 'og.png') });
await ctx.close();

const ctx2 = await browser.newContext({ viewport: { width: 180, height: 180 } });
const p2 = await ctx2.newPage();
const href = await (async () => { const h = await fs.readFile(path.join(DIST, 'index.html'), 'utf8'); return h.match(/<link rel="icon" href="([^"]+)"/)[1]; })();
await p2.setContent(`<html><body style="margin:0;background:#13201A"><img src="${href}" width="180" height="180"></body></html>`);
await p2.waitForTimeout(200);
await p2.screenshot({ path: path.join(DIST, 'icono-180.png') });
await browser.close();
srv.close();

// Procedencia dentro de cada PNG (regla de impeccable), si la skill está instalada en esta máquina.
const IMP = path.join(os.homedir(), '.claude/skills/impeccable/scripts/impeccable');
const ORIGEN = {
  'og.png': 'ORIGEN (no generada por IA): captura de la propia página web/dist/index.html en modo oscuro a 1200x630, tomada con Playwright por web/tarjeta.mjs; escena three.js del cafetal, sin imágenes externas.',
  'icono-180.png': 'ORIGEN (no generada por IA): ícono Plant de Phosphor Icons (licencia MIT) sobre fondo #13201A, rasterizado a 180x180 por web/tarjeta.mjs.',
};
if (existsSync(IMP)) {
  for (const [f, txt] of Object.entries(ORIGEN)) {
    execFileSync(IMP, ['embed-prompt', path.join(DIST, f), '--prompt', txt], { stdio: 'ignore', env: { ...process.env, IMPECCABLE_NO_TELEMETRY: '1', DO_NOT_TRACK: '1' } });
  }
}
execFileSync(process.execPath, [path.join(RAIZ, 'build.mjs')], { stdio: 'inherit' });
console.log('Listo: dist/og.png y dist/icono-180.png');
