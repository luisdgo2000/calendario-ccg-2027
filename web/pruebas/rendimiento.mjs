// Pruebas de velocidad y fluidez (Playwright + Chromium + CDP). Uso: node pruebas/rendimiento.mjs
// Perfiles: escritorio sin límites y «teléfono medio» (CPU 4× más lenta, red Slow 4G: 150 ms, 1,6 Mbps).
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { servir } from './servidor.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.join(AQUI, 'resultados');
await fs.mkdir(SALIDA, { recursive: true });

const PERFILES = [
  { id: 'escritorio', nombre: 'Escritorio (sin límites)', ctx: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 }, cpu: 1, red: null,
    metas: { lcp: 1200, cls: 0.05, tbt: 100, inicialKB: 130, escenaKB: 180, fpsReposo: 55, p95: 25 } },
  { id: 'telefono', nombre: 'Teléfono medio (CPU ×4, Slow 4G)', ctx: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, cpu: 4,
    red: { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 },
    metas: { lcp: 2500, cls: 0.1, tbt: 300, inicialKB: 130, escenaKB: 180, fpsReposo: 50, p95: 34 } },
];

const OBSERVADOR = () => {
  window.__m = { lcp: 0, cls: 0, largas: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.largas.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
  window.__grabar = () => { const d = []; let previo = 0, vivo = true;
    const f = (t) => { if (previo) d.push(t - previo); previo = t; if (vivo) requestAnimationFrame(f); };
    requestAnimationFrame(f); return () => { vivo = false; return d; }; };
};

function resumir(deltas, ms) {
  const o = [...deltas].sort((a, b) => a - b);
  const p = (q) => o[Math.min(o.length - 1, Math.floor(o.length * q))] || 0;
  return { cuadros: deltas.length, fps: +(deltas.length / (ms / 1000)).toFixed(1), p50: +p(0.5).toFixed(1), p95: +p(0.95).toFixed(1), max: +(o[o.length - 1] || 0).toFixed(1),
    largos: +((deltas.filter((x) => x > 34).length / Math.max(1, deltas.length)) * 100).toFixed(1) };
}
async function medir(page, ms, accion) {
  await page.evaluate(() => { window.__parar = window.__grabar(); });
  const t0 = Date.now();
  if (accion) await accion();
  const resto = ms - (Date.now() - t0);
  if (resto > 0) await page.waitForTimeout(resto);
  const d = await page.evaluate(() => window.__parar());
  return resumir(d, Math.max(ms, Date.now() - t0));
}

const { srv, url } = await servir();
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const informe = { fecha: new Date().toISOString(), perfiles: [] };

for (const pf of PERFILES) {
  const ctx = await browser.newContext(pf.ctx);
  const page = await ctx.newPage();
  await page.addInitScript(OBSERVADOR);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (pf.red) await cdp.send('Network.emulateNetworkConditions', pf.red);
  if (pf.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: pf.cpu });

  const t0 = Date.now();
  await page.goto(url + '?hoy=2027-03-15', { waitUntil: 'load' });
  await page.locator('#escena.lista').waitFor({ timeout: 60000 });
  const listaMuro = Date.now() - t0;
  await page.waitForTimeout(3500);

  const carga = await page.evaluate(() => {
    const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0;
    const lista = performance.getEntriesByName('escena:lista')[0]?.startTime || 0;
    const nav = performance.getEntriesByType('navigation')[0];
    const recursos = performance.getEntriesByType('resource');
    const escena = recursos.filter((r) => r.name.includes('/assets/escena-')).reduce((a, r) => a + r.transferSize, 0);
    const otros = recursos.filter((r) => !r.name.includes('/assets/escena-')).reduce((a, r) => a + r.transferSize, 0);
    const tbt = window.__m.largas.filter(([s]) => s >= fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
    return { fcp, lcp: window.__m.lcp, cls: window.__m.cls, tbt, tareasLargas: window.__m.largas.length, escenaLista: lista,
      inicialKB: (nav.transferSize + otros) / 1024, escenaKB: escena / 1024, peticiones: recursos.length + 1,
      heapMB: performance.memory ? performance.memory.usedJSHeapSize / 1048576 : null };
  });
  const gpu = await page.evaluate(() => window.__escena.info());

  // Fluidez
  const reposo = await medir(page, 3000);
  // La portada recorre la finca sola (una parada cada 7,5 s): 9 s incluyen al menos un vuelo entre parcelas.
  const vuelos = await medir(page, 9000);
  let barrido = null;
  if (pf.id === 'escritorio') {
    await page.evaluate(() => document.querySelector('#calendario').scrollIntoView());
    await page.locator('[data-vista="cuadricula"]').click();
    await page.waitForTimeout(400);
    const celdas = await page.locator('.celda-btn').evaluateAll((els) => els.slice(0, 18).map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }));
    barrido = await medir(page, 2600, async () => { for (const [x, y] of celdas) { await page.mouse.move(x, y, { steps: 4 }); await page.waitForTimeout(40); } });
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
  }
  const desplazar = await medir(page, 2600, async () => {
    for (let i = 0; i < 16; i++) { await page.mouse.wheel(0, 140); await page.waitForTimeout(110); }
  });
  const cambioMes = await medir(page, 3200, async () => {
    for (let i = 0; i < 4; i++) {
      if (pf.id === 'escritorio') await page.locator(`.barra-meses [data-mes="${5 + i}"]`).click();
      else await page.locator('#movil-sig').click();
      await page.waitForTimeout(650);
    }
  });
  const hoja = await medir(page, 2400, async () => {
    await page.locator('.mes .evento, .mes .celda-btn:not([disabled])').first().click();
    await page.waitForTimeout(900);
    await page.keyboard.press('Escape');
  });
  await page.screenshot({ path: path.join(SALIDA, `rendimiento-${pf.id}.png`) });

  const m = pf.metas;
  const chequeos = [
    ['LCP (pintura del contenido principal)', `${Math.round(carga.lcp)} ms`, `< ${m.lcp} ms`, carga.lcp < m.lcp],
    ['CLS (saltos de diseño)', carga.cls.toFixed(3), `< ${m.cls}`, carga.cls < m.cls],
    ['TBT (bloqueo del hilo, incluye cargar el 3D)', `${Math.round(carga.tbt)} ms`, `< ${m.tbt} ms`, carga.tbt < m.tbt],
    ['Peso inicial transferido (sin el 3D)', `${carga.inicialKB.toFixed(1)} KB`, `< ${m.inicialKB} KB`, carga.inicialKB < m.inicialKB],
    ['Peso del 3D (three.js, se baja después)', `${carga.escenaKB.toFixed(1)} KB`, `< ${m.escenaKB} KB`, carga.escenaKB < m.escenaKB],
    ['Fluidez en reposo (cuadros/s de la página)', `${reposo.fps}`, `≥ ${m.fpsReposo}`, reposo.fps >= m.fpsReposo],
    ['Recorrido de la portada 3D (con efectos): p95 por cuadro', `${vuelos.p95} ms`, `< ${m.p95} ms`, vuelos.p95 < m.p95],
    ...(barrido ? [['Pasar el cursor por 18 días de la cuadrícula: p95 por cuadro', `${barrido.p95} ms`, `< ${m.p95} ms`, barrido.p95 < m.p95]] : []),
    ['Desplazamiento de la página: p95 por cuadro', `${desplazar.p95} ms`, `< ${m.p95} ms`, desplazar.p95 < m.p95],
    ['Cambio de mes (DOM): p95 por cuadro', `${cambioMes.p95} ms`, `< ${m.p95} ms`, cambioMes.p95 < m.p95],
    ['Abrir y cerrar una fecha (ficha que crece desde el día): p95 por cuadro', `${hoja.p95} ms`, `< ${m.p95} ms`, hoja.p95 < m.p95],
  ];
  informe.perfiles.push({ ...pf, carga, listaMuro, gpu, fluidez: { reposo, vuelos, ...(barrido ? { barrido } : {}), desplazar, cambioMes, hoja }, chequeos });
  console.log(`\n${pf.nombre}`);
  for (const [n, v, meta, bien] of chequeos) console.log(`  ${bien ? 'OK   ' : 'FALLA'} ${n}: ${v} (meta ${meta})`);
  console.log(`  FCP ${Math.round(carga.fcp)} ms · escena lista a los ${Math.round(carga.escenaLista)} ms · ${carga.peticiones} peticiones · heap ${carga.heapMB?.toFixed(1)} MB · efectos ${gpu.nivel} (${gpu.efectos.join(', ') || 'ninguno'}) · DPR ${gpu.dpr}`);
  await ctx.close();
}
await browser.close();
srv.close();

await fs.writeFile(path.join(SALIDA, 'rendimiento.json'), JSON.stringify(informe, null, 2));

// ---------- Reporte en Markdown (junto con las funcionales, si ya corrieron) ----------
let funcional = null;
try { funcional = JSON.parse(await fs.readFile(path.join(SALIDA, 'funcional.json'), 'utf8')); } catch { /* aún no corren */ }
const L = ['# Reporte de pruebas · Calendario CCG 2027', '', `Generado: ${new Date().toLocaleString('es-CR')}. Navegador: Chromium (Playwright 1.61) con GPU real.`, ''];
if (funcional) {
  L.push(`## Pruebas funcionales: ${funcional.total - funcional.fallas}/${funcional.total} pasan`, '', '| Grupo | Prueba | Resultado |', '|---|---|---|');
  for (const r of funcional.pruebas) L.push(`| ${r.grupo} | ${r.nombre} | ${r.ok ? 'Pasa' : `**Falla**${r.detalle ? `: ${r.detalle}` : ''}`} |`);
  L.push('');
}
for (const p of informe.perfiles) {
  const pasan = p.chequeos.filter((c) => c[3]).length;
  L.push(`## ${p.nombre}: ${pasan}/${p.chequeos.length} metas cumplidas`, '', '| Métrica | Resultado | Meta | |', '|---|---|---|---|');
  for (const [n, v, meta, bien] of p.chequeos) L.push(`| ${n} | ${v} | ${meta} | ${bien ? 'Pasa' : '**Falla**'} |`);
  const f = p.fluidez;
  L.push('', `FCP ${Math.round(p.carga.fcp)} ms · escena 3D lista a los ${Math.round(p.carga.escenaLista)} ms · ${p.carga.peticiones} peticiones · memoria JS ${p.carga.heapMB?.toFixed(1)} MB · efectos de cámara: nivel ${p.gpu.nivel} (${p.gpu.efectos.join(', ') || 'ninguno'}) · resolución ${p.gpu.dpr}×.`, '',
    '| Escenario | Cuadros/s | p50 | p95 | Peor cuadro | Cuadros > 34 ms |', '|---|---|---|---|---|---|');
  for (const [n, k] of [['Reposo en la portada', 'reposo'], ['Recorrido de la portada', 'vuelos'], ['Cursor por la cuadrícula', 'barrido'], ['Desplazar la página', 'desplazar'], ['Cambiar de mes', 'cambioMes'], ['Abrir y cerrar una fecha', 'hoja']]) {
    const x = f[k]; if (!x) continue; L.push(`| ${n} | ${x.fps} | ${x.p50} ms | ${x.p95} ms | ${x.max} ms | ${x.largos} % |`);
  }
  L.push('');
}
L.push('## Cómo leer esto', '',
  '- **LCP, CLS y TBT** son las métricas de Core Web Vitals que usa Google. El TBT aquí es más estricto que el de Lighthouse: cuenta también la carga del 3D.',
  '- **Cuadros/s** mide la fluidez de la página completa. En reposo, la escena 3D se dibuja a ~30 cuadros por segundo a propósito para ahorrar batería; la página sigue respondiendo a 60.',
  '- **p95 por cuadro**: el 95 % de los cuadros tardó menos que eso. 16,7 ms = 60 cuadros/s; 33 ms = 30 cuadros/s.',
  '- El perfil de teléfono emula la CPU y la red de un teléfono de gama media, pero la GPU es la de esta computadora. En un teléfono real la escena baja sola su resolución si va lenta.',
  '- Sin WebGL, con «ahorro de datos» o en redes 2G, el 3D no se descarga y queda un campo dibujado con CSS.');
await fs.writeFile(path.join(SALIDA, 'REPORTE.md'), L.join('\n') + '\n');
console.log(`\nReporte → ${path.relative(process.cwd(), path.join(SALIDA, 'REPORTE.md'))}`);
const fallas = informe.perfiles.flatMap((p) => p.chequeos.filter((c) => !c[3]));
process.exitCode = fallas.length ? 1 : 0;
