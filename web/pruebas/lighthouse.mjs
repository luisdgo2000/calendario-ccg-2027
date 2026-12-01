// Lighthouse (Google) en modo teléfono y escritorio contra web/dist. Uso: node pruebas/lighthouse.mjs
// Usa el Chromium de Playwright y lighthouse@13.5.0 vía npx (se descarga la primera vez).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from './servidor.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.join(AQUI, 'resultados');
const { srv, url } = await servir();
// Se puede indicar otro Chrome con CHROME_PATH (en este entorno Lighthouse no logró controlar el Chrome de Playwright).
const chrome = process.env.CHROME_PATH || chromium.executablePath();
const filas = [];
for (const modo of ['movil', 'escritorio']) {
  const archivo = path.join(SALIDA, `lighthouse-${modo}`);
  const args = ['--yes', 'lighthouse@13.5.0', `${url}?hoy=2027-03-15`, '--quiet', `--chrome-path=${chrome}`,
    '--chrome-flags=--headless=new --use-angle=metal --enable-gpu', '--output=json', '--output=html', `--output-path=${archivo}`,
    '--only-categories=performance,accessibility,best-practices,seo'];
  if (modo === 'escritorio') args.push('--preset=desktop');
  try {
    execFileSync('npx', args, { stdio: ['ignore', 'ignore', 'pipe'], timeout: 240000, env: { ...process.env, CHROME_PATH: chrome } });
    const r = JSON.parse(await fs.readFile(`${archivo}.report.json`, 'utf8'));
    const c = r.categories, a = r.audits;
    filas.push([modo === 'movil' ? 'Teléfono (Slow 4G, CPU ×4)' : 'Escritorio',
      ...['performance', 'accessibility', 'best-practices', 'seo'].map((k) => Math.round(c[k].score * 100)),
      a['largest-contentful-paint'].displayValue, a['total-blocking-time'].displayValue, a['cumulative-layout-shift'].displayValue]);
    console.log(modo, filas.at(-1).join(' · '));
  } catch (e) { console.log(`Lighthouse ${modo} no pudo correr: ${String(e.stderr || e.message).slice(-400)}`); }
}
srv.close();
if (filas.length) {
  const md = ['', '## Lighthouse (Google)', '', '| Perfil | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP | TBT | CLS |', '|---|---|---|---|---|---|---|---|',
    ...filas.map((f) => `| ${f.join(' | ')} |`), '', 'Informes completos: `lighthouse-movil.report.html` y `lighthouse-escritorio.report.html`.', ''].join('\n');
  const rep = path.join(SALIDA, 'REPORTE.md');
  let txt = ''; try { txt = await fs.readFile(rep, 'utf8'); } catch { /* sin reporte */ }
  txt = txt.replace(/\n## Lighthouse \(Google\)[\s\S]*?(?=\n## |$)/, '');
  await fs.writeFile(rep, txt.replace('\n## Cómo leer esto', `${md}\n## Cómo leer esto`));
}
