// Pruebas funcionales del calendario (Playwright + Chromium). Uso: node pruebas/funcional.mjs
import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { servir } from './servidor.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(AQUI, '..');
const SALIDA = path.join(AQUI, 'resultados');
await fs.mkdir(SALIDA, { recursive: true });
const datos = JSON.parse(await fs.readFile(path.join(WEB, 'src', 'datos.json'), 'utf8'));
const AXE = await fs.readFile(path.join(WEB, 'node_modules', 'axe-core', 'axe.min.js'), 'utf8');
const GPU = ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'];

const res = [];
const ok = (grupo, nombre, cond, detalle = '') => { res.push({ grupo, nombre, ok: !!cond, detalle: String(detalle) }); console.log(`${cond ? 'OK ' : 'FALLA'}  [${grupo}] ${nombre}${detalle ? ` (${detalle})` : ''}`); };
const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const porMes = (m) => datos.eventos.filter((e) => Number(e.f.slice(5, 7)) === m).length;
const HOY = '?hoy=2027-03-15';

const { srv, url } = await servir();
const browser = await chromium.launch({ headless: true, args: GPU });

async function pagina(opc = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...opc });
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  return { ctx, page, errores };
}
async function axe(page, etiqueta) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => (await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.length} nodo(s), p. ej. ${v.nodes[0].target.join(' ')}`));
  ok('Accesibilidad', `axe-core sin fallas graves (${etiqueta})`, r.length === 0, r.join(' | '));
}

// ---------- Escritorio ----------
{
  const { ctx, page, errores } = await pagina();
  await page.goto(url + HOY);
  await page.locator('#escena.lista').waitFor({ timeout: 15000 });
  ok('Carga', 'El título dice «Programación 2027»', (await page.locator('h1').innerText()).replace(/\s+/g, ' ').trim() === 'Programación 2027');
  ok('Carga', 'La escena 3D cargó y se ve', await page.locator('#escena.lista').count() === 1);
  ok('Carga', 'Abre en el mes de «hoy» (marzo con ?hoy=2027-03-15)', (await page.locator('.mes-nombre').innerText()).startsWith('Marzo'));
  ok('Carga', 'La banda «Hoy» muestra los eventos del 15 de marzo', (await page.locator('#proximo .evento').count()) === datos.eventos.filter((e) => e.f === '2027-03-15').length);

  // Conteo de eventos por mes, en agenda y en cuadrícula
  for (const vista of ['agenda', 'cuadricula']) {
    let total = 0; const malos = [];
    for (let m = 1; m <= 12; m++) {
      await page.locator(`.barra-meses [data-mes="${m}"]`).click();
      await page.locator(`.mes[data-mes="${m}"]`).waitFor();
      if (m === 1) { await page.locator(`[data-vista="${vista}"]`).click(); await page.locator(`.mes[data-mes="1"]`).waitFor(); }
      const n = await page.locator(vista === 'agenda' ? '.agenda .evento' : '.cuadricula .ce').count();
      total += n;
      if (n !== porMes(m)) malos.push(`${m}: ${n}≠${porMes(m)}`);
    }
    ok('Datos', `Vista ${vista}: cada mes muestra todos sus eventos (total ${total})`, total === datos.eventos.length && !malos.length, malos.join(', '));
  }
  // Bandas de temporada en la cuadrícula
  await page.locator('.barra-meses [data-mes="2"]').click();
  const bandasFeb = await page.locator('.banda').allInnerTexts();
  ok('Datos', 'Febrero (cuadrícula) dibuja las bandas de Semana de Oración, Ayuno y Semana libre',
    ['Semana de Oración', '40 días de Ayuno', 'Semana libre'].every((t) => bandasFeb.includes(t)));

  // Filtro por categoría
  await page.locator('[data-vista="agenda"]').click();
  await page.locator('[data-filtro="culto"]').click();
  const cultosFeb = datos.eventos.filter((e) => e.f.startsWith('2027-02') && e.c === 'culto').length;
  ok('Interacción', 'El filtro «Cultos» deja solo los cultos de febrero', (await page.locator('.agenda .evento').count()) === cultosFeb, `${cultosFeb} cultos`);
  await page.locator('[data-filtro="todas"]').first().click();

  // Teclado: flechas y búsqueda con «/»
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.keyboard.press('ArrowRight');
  ok('Teclado', 'La flecha derecha pasa a marzo', (await page.locator('.mes-nombre').innerText()).startsWith('Marzo'));
  await page.keyboard.press('/');
  await page.locator('#buscador[data-estado="abierto"]').waitFor();
  await page.waitForTimeout(450);
  await page.locator('#busca-q').fill('bautismo');
  await page.waitForTimeout(200);
  const esperados = datos.eventos.filter((e) => norm(e.t).includes('bautismo')).length + datos.periodos.filter((p) => norm(p.t).includes('bautismo')).length;
  ok('Búsqueda', '«bautismo» encuentra todos los eventos que lo mencionan (sin importar tildes)', (await page.locator('#busca-res .resultado').count()) === esperados, `${esperados} esperados`);
  await page.locator('#busca-q').fill('semana libre');
  await page.waitForTimeout(200);
  ok('Búsqueda', '«semana libre» encuentra las 6 semanas libres', (await page.locator('#busca-res [data-periodo]').count()) === datos.periodos.filter((p) => p.tipo === 'libre').length);
  await axe(page, 'buscador abierto');
  await page.keyboard.press('Escape');
  ok('Teclado', 'Escape cierra el buscador', (await page.locator('#buscador[open]').count()) === 0);

  // Detalle y archivo .ics de un evento
  await page.goto(url + HOY + '#evento-2027-01-06-1');
  await page.locator('#hoja[open]').waitFor();
  const hojaTxt = await page.locator('#hoja-contenido').innerText();
  ok('Detalle', 'El enlace #evento abre el detalle correcto', hojaTxt.includes('Culto de Oración (Hombres)') && hojaTxt.includes('miércoles') && hojaTxt.includes('De noche, hora por confirmar'));
  ok('Detalle', 'No inventa temporadas: el 6 de enero no cae en ninguna', !hojaTxt.includes('Durante'));
  await page.waitForTimeout(500); // que termine de aparecer: axe mide el color real, no el de la transición
  await axe(page, 'detalle abierto');
  const [descarga1] = await Promise.all([page.waitForEvent('download'), page.locator('#hoja [data-accion="ics-evento"]').click()]);
  const ics1 = await fs.readFile(await descarga1.path(), 'utf8');
  ok('Calendario', '.ics de un evento: 1 evento, todo el día, 6 de enero', (ics1.match(/BEGIN:VEVENT/g) || []).length === 1 && ics1.includes('DTSTART;VALUE=DATE:20270106'));
  await page.keyboard.press('Escape');
  ok('Teclado', 'Escape cierra el detalle', (await page.locator('#hoja[open]').count()) === 0);

  // Día con varios eventos y temporada que cruza meses
  await page.goto(url + HOY + '#dia-2027-08-28');
  await page.locator('#hoja[open]').waitFor();
  ok('Detalle', 'El sábado 28 de agosto lista sus 4 actividades', (await page.locator('#hoja-contenido .evento').count()) === 4);
  await page.locator('#hoja-contenido .evento').first().click();
  ok('Detalle', 'Desde la lista del día se entra al evento y aparece «Volver»', await page.locator('#hoja-volver').isVisible());
  ok('Detalle', 'El culto de las 6 p.m. muestra su hora real', (await page.locator('#hoja-contenido').innerText()).includes('6:00 p.m.'));
  await page.goto(url + HOY + '#setiembre');
  ok('Navegación', 'El enlace #setiembre abre setiembre', (await page.locator('.mes-nombre').innerText()).startsWith('Setiembre'));

  // .ics de un evento: formato válido
  const lineas1 = ics1.split('\r\n');
  ok('Calendario', '.ics válido: líneas de 75 octetos o menos y fin de línea CRLF', lineas1.every((l) => Buffer.byteLength(l) <= 75) && !/[^\r]\n/.test(ics1));

  // Suscripción al calendario (computadora): sin descarga del año, guía con Google Calendar y dirección para copiar
  ok('Suscripción', 'Ya no se ofrece descargar el año entero (llenaba el teléfono de eventos de todo el día)', (await page.locator('[data-accion="ics-anio"]').count()) === 0);
  await page.goto(url + HOY);
  await page.locator('.portada [data-accion="suscribir"]').click();
  await page.locator('#hoja[data-estado="abierto"]').waitFor();
  await page.waitForTimeout(700);
  const sus = datos.suscripcion;
  ok('Suscripción', '«Suscribirme al calendario» abre la guía y deja el enlace #suscribirse para compartirla',
    (await page.locator('#hoja-t').innerText()).includes('El calendario en tu teléfono') && new URL(page.url()).hash === '#suscribirse');
  ok('Suscripción', 'En computadora abre la pestaña Computadora con el botón de Google Calendar',
    (await page.locator('.sus-tab[aria-pressed="true"]').innerText()).trim() === 'Computadora' && (await page.locator('.sus-panel:not([hidden]) .sus-boton').getAttribute('href')) === sus.google);
  const ID_PUBLICO = '0318be90e884f4a56e24371423d4c5cbdd301f14752966bb7011f6d8927d9726@group.calendar.google.com';
  ok('Suscripción', 'El botón de Google lleva el ID público del calendario', new URL(sus.google).searchParams.get('cid') === ID_PUBLICO);
  ok('Suscripción', 'El enlace de Google usa «render?cid=» (el formato «u/0?cid=» pierde el calendario en Android)', new URL(sus.google).pathname === '/calendar/render');
  await page.locator('.sus-panel:not([hidden]) details summary').first().click();
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.locator('.sus-panel:not([hidden]) [data-accion="copiar-ics"]').click();
  ok('Suscripción', '«Copiar dirección» copia la dirección pública .ics', (await page.evaluate(() => navigator.clipboard.readText())) === sus.ics && sus.ics.endsWith('/public/basic.ics'));
  await page.locator('.sus-tab[data-sus="android"]').click();
  ok('Suscripción', 'Las pestañas cambian de dispositivo', await page.locator('#sus-android').isVisible() && !(await page.locator('#sus-computadora').isVisible()));
  await page.waitForTimeout(300);
  await axe(page, 'guía de suscripción');
  const html = await page.content();
  ok('Suscripción', 'La página nunca incluye la dirección secreta del calendario', !html.includes('private-'));

  // Texto visible sin guiones largos y sin errores
  const visible = await page.evaluate(() => document.body.innerText);
  ok('Contenido', 'Ningún guion largo (— o –) en el texto visible', !/[—–]/.test(visible));
  await page.waitForTimeout(900); // que termine la entrada del mes antes de medir contraste
  await axe(page, 'escritorio, modo claro');
  ok('Carga', 'Sin errores de JavaScript en escritorio', errores.length === 0, errores.join(' | '));
  await page.screenshot({ path: path.join(SALIDA, 'escritorio.png'), fullPage: false });
  await ctx.close();
}

// ---------- Portada 3D solo visual y animaciones del calendario ----------
{
  const { ctx, page, errores } = await pagina();
  await page.goto(url + HOY);
  await page.locator('#escena.lista').waitFor({ timeout: 15000 });
  const info = await page.evaluate(() => window.__escena.info());
  ok('Portada', 'En escritorio usa efectos de cámara completos (bloom, tilt-shift, viñeta, MSAA)', info.nivel === 'alto' && info.efectos.includes('tilt-shift') && info.efectos.includes('bloom'), info.efectos.join(', '));
  ok('Portada', 'La portada 3D no recibe clics (es solo visual)', (await page.evaluate(() => getComputedStyle(document.querySelector('#escena')).pointerEvents)) === 'none');
  await page.mouse.click(1000, 300);
  await page.waitForTimeout(300);
  ok('Portada', 'Tocar el cafetal no abre ninguna fecha', (await page.locator('#hoja[open]').count()) === 0);
  const mes0 = info.mes;
  await page.waitForFunction((m) => window.__escena.info().mes !== m, mes0, { timeout: 16000 }).catch(() => {});
  ok('Portada', 'La cámara recorre la finca sola y pasa al mes siguiente', (await page.evaluate(() => window.__escena.info().mes)) === mes0 % 12 + 1);

  await page.evaluate(() => document.querySelector('#calendario').scrollIntoView());
  await page.locator('[data-vista="cuadricula"]').click();
  await page.waitForTimeout(500);
  const celda = page.locator('.celda-btn:not([disabled])').nth(6);
  await celda.hover();
  await page.waitForTimeout(450);
  const hover = await celda.evaluate((el) => ({ num: getComputedStyle(el.querySelector('.celda-num')).transform, grano: getComputedStyle(el.querySelector('.marca')).transform }));
  ok('Calendario', 'Al pasar el cursor por un día, su número crece y sus granos saltan', hover.num !== 'none' && hover.grano !== 'none', `${hover.num} · ${hover.grano}`);

  // Abrir un día: la ficha nace del día tocado
  await page.evaluate(() => {
    window.__m = []; const t0 = performance.now();
    const f = () => { const d = document.querySelector('#hoja'); if (d.open) { const r = d.querySelector('.hoja-panel').getBoundingClientRect(); window.__m.push([performance.now() - t0, r.left, r.top, r.width, r.height]); }
      if (performance.now() - t0 < 900) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  await celda.click();
  const origen = await celda.boundingBox();
  await page.waitForTimeout(900);
  const m = await page.evaluate(() => window.__m);
  const [, l0, t0, w0, h0] = m[0], [, lf, , wf] = m[m.length - 1];
  // Escala uniforme: nace centrada en el día tocado, en pequeño y sin deformarse, y crece hasta su lugar.
  const cx0 = l0 + w0 / 2, cy0 = t0 + h0 / 2, cxo = origen.x + origen.width / 2, cyo = origen.y + origen.height / 2;
  ok('Ficha', 'Al abrir un día, la ficha nace centrada en el día tocado (en pequeño, sin deformarse) y crece hasta su lugar',
    Math.hypot(cx0 - cxo, cy0 - cyo) < 30 && w0 < wf * 0.6 && Math.abs(w0 / h0 - 560 / (m[m.length - 1][4])) < 0.15 && wf > 500 && Math.abs(lf + wf / 2 - 720) < 4,
    `primer cuadro ${Math.round(w0)}×${Math.round(h0)} con centro a ${Math.round(Math.hypot(cx0 - cxo, cy0 - cyo))} px del día; final ${Math.round(wf)} px`);
  ok('Ficha', 'El día abierto queda marcado mientras se ve su ficha', (await celda.getAttribute('data-abierto')) !== null);
  ok('Ficha', 'El contenido entra escalonado y el pase se voltea como boleto', await page.evaluate(() => document.querySelector('#hoja-contenido').classList.contains('entra')));
  await page.keyboard.press('Escape'); // Escape cierra al instante (acción de teclado); el regreso animado se prueba con el botón
  await page.goto(url + HOY);
  await page.evaluate(() => document.querySelector('#calendario').scrollIntoView());
  await page.waitForTimeout(400);
  const celda2 = page.locator('.celda-btn:not([disabled])').nth(6);
  await celda2.click();
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    window.__c = [];
    const f = () => { const d = document.querySelector('#hoja'); if (d.open) { window.__c.push(d.querySelector('.hoja-panel').getBoundingClientRect().width); requestAnimationFrame(f); } };
    requestAnimationFrame(f);
  });
  await page.locator('#hoja .cerrar').click();
  await page.waitForTimeout(500);
  const anchos = await page.evaluate(() => window.__c);
  ok('Ficha', 'Al cerrar con el botón, la ficha vuelve encogiéndose hacia el día', anchos.length > 2 && Math.min(...anchos) < 400, `${anchos.length} cuadros, mínimo ${Math.round(Math.min(...anchos))} px`);
  ok('Ficha', 'Al cerrar, el día deja de estar marcado', (await page.locator('[data-abierto]').count()) === 0);

  // Agenda: el resaltado se revela de izquierda a derecha
  await page.locator('[data-vista="agenda"]').click();
  await page.waitForTimeout(500);
  const pulgar = await page.evaluate(() => { const c = document.querySelector('.vistas'), p = c.querySelector('.vistas-pulgar'), a = c.querySelector('[aria-pressed="true"]');
    return Math.abs(p.getBoundingClientRect().left - a.getBoundingClientRect().left) < 2; });
  ok('Calendario', 'El pulgar de Agenda/Cuadrícula se desliza hasta el botón activo', pulgar);
  const fila = page.locator('.agenda .evento').nth(2);
  const antes = await fila.evaluate((el) => getComputedStyle(el, '::before').clipPath);
  await fila.hover();
  await page.waitForTimeout(400);
  const despues = await fila.evaluate((el) => getComputedStyle(el, '::before').clipPath);
  ok('Calendario', 'Al pasar el cursor por un evento, el resaltado se revela de izquierda a derecha', antes !== despues && /inset\(0px/.test(despues), `${antes} → ${despues}`);
  ok('Portada', 'Sin errores de JavaScript con las animaciones nuevas', errores.length === 0, errores.join(' | '));
  await ctx.close();
}
{
  const { ctx, page } = await pagina({ reducedMotion: 'reduce' });
  await page.goto(url + HOY);
  await page.evaluate(() => document.querySelector('#calendario').scrollIntoView());
  await page.locator('[data-vista="cuadricula"]').click();
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    window.__m = []; const t0 = performance.now();
    const f = () => { const d = document.querySelector('#hoja'); if (d.open) window.__m.push(d.querySelector('.hoja-panel').getBoundingClientRect().width); if (performance.now() - t0 < 500) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  });
  await page.locator('.celda-btn:not([disabled])').nth(6).click();
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => window.__m);
  ok('Movimiento', 'Con «reducir movimiento» la ficha no viaja desde el día (solo aparece)', m.length > 0 && Math.min(...m) > 500, `ancho mínimo ${Math.round(Math.min(...m))} px`);
  await ctx.close();
}

// ---------- Cerrar una actividad: sin tirones ni destello oscuro ----------
{
  const sondear = () => {
    window.__s = []; const t0 = performance.now();
    const f = () => { const d = document.querySelector('#hoja');
      if (d.open) window.__s.push([d.querySelector('.hoja-panel').getBoundingClientRect().width, +getComputedStyle(d.querySelector('.velo')).opacity, +getComputedStyle(d.querySelector('.hoja-panel')).opacity]);
      else window.__s.push(null);
      if (performance.now() - t0 < 600) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  };
  const casos = [
    ['escritorio, día de la cuadrícula', {}, async (p) => { await p.evaluate(() => document.querySelector('#calendario').scrollIntoView()); await p.locator('[data-vista="cuadricula"]').click(); await p.waitForTimeout(300); await p.locator('.celda-btn:not([disabled])').nth(6).click(); }],
    ['escritorio, actividad de la agenda', {}, async (p) => { await p.evaluate(() => document.querySelector('#calendario').scrollIntoView()); await p.locator('[data-vista="agenda"]').click(); await p.waitForTimeout(300); await p.locator('.agenda .evento').nth(2).click(); }],
    ['escritorio, actividad desde la búsqueda', {}, async (p) => { await p.keyboard.press('/'); await p.locator('#busca-q').fill('bautismo'); await p.waitForTimeout(250); await p.locator('#busca-res .resultado').first().click(); }],
    ['teléfono, actividad de la agenda', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, async (p) => { await p.evaluate(() => document.querySelector('#calendario').scrollIntoView()); await p.locator('.agenda .evento').nth(2).click(); }],
  ];
  for (const [nombre, opc, abrir] of casos) {
    const { ctx, page, errores } = await pagina(opc);
    await page.goto(url + HOY); await page.locator('.mes').waitFor();
    await abrir(page); await page.waitForTimeout(900);
    await page.evaluate(sondear);
    await page.locator('#hoja .cerrar').click();
    await page.waitForTimeout(700);
    const s = await page.evaluate(() => window.__s);
    const abiertos = s.filter(Boolean);
    const cerrado = s.indexOf(null);
    const sube = abiertos.some((x, i) => i > 0 && x[1] > abiertos[i - 1][1] + 0.02);
    const crece = abiertos.some((x) => x[0] > abiertos[0][0] + 2);
    const ultimo = abiertos[abiertos.length - 1];
    const sinGolpe = ultimo && (ultimo[2] <= 0.05 || ultimo[1] <= 0.05);
    ok('Cierre', `${nombre}: la X cierra, el velo solo se aclara y la ficha se desvanece sin estirarse`,
      cerrado > 0 && !sube && !crece && sinGolpe && errores.length === 0,
      `cerró en el cuadro ${cerrado}; velo que vuelve a oscurecer: ${sube ? 'sí' : 'no'}; se estira: ${crece ? 'sí' : 'no'}; último cuadro velo ${ultimo?.[1].toFixed(2)} / ficha ${ultimo?.[2].toFixed(2)}`);
    await ctx.close();
  }
  const { ctx, page } = await pagina();
  await page.goto(url + HOY); await page.locator('#escena.lista').waitFor({ timeout: 15000 });
  const pl = await page.evaluate(() => window.__escena.info().planicie);
  ok('Portada', 'La planicie tiene árboles, arbustos, zacate, flores, piedras, cerca, carretas, mariposas y riachuelos',
    pl.arboles >= 40 && pl.arbustos >= 60 && pl.zacate >= 400 && pl.flores >= 300 && pl.piedras >= 40 && pl.tramosCerca > 40 && pl.carretas === 2 && pl.mariposas >= 8 && pl.riachuelos === 2,
    Object.entries(pl).map(([k, v]) => `${k} ${v}`).join(', '));
  await ctx.close();
}

// ---------- Suscripción en iPhone y Android (con su navegador real) ----------
{
  const UA = {
    iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
    android: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  };
  for (const [disp, nombre, esperado] of [['iphone', 'iPhone', datos.suscripcion.webcal], ['android', 'Android', datos.suscripcion.android]]) {
    const { ctx, page, errores } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: UA[disp] });
    await page.goto(url + HOY + '#suscribirse');
    await page.locator('#hoja[open]').waitFor();
    const activa = (await page.locator('.sus-tab[aria-pressed="true"]').innerText()).trim();
    const href = await page.locator('.sus-panel:not([hidden]) .sus-boton').getAttribute('href');
    ok('Suscripción', `En ${nombre} abre su pestaña y el botón correcto (${disp === 'iphone' ? 'webcal://' : 'Chrome → Google Calendar'})`, activa === nombre && href === esperado, `${activa} · ${href.slice(0, 48)}…`);
    ok('Suscripción', `En ${nombre} la guía tiene pasos numerados, ayuda y cómo quitarlo`,
      (await page.locator('.sus-panel:not([hidden]) .pasos li').count()) >= 3 && (await page.locator('.sus-panel:not([hidden]) details').count()) >= 2 && errores.length === 0);
    await ctx.close();
  }
  // Android: Google no deja agregar calendarios desde su app, así que el botón abre Chrome (fuera de WhatsApp
  // y sin que la app de Calendar capture el enlace) en «render?cid=», y si no hay Chrome cae al mismo enlace.
  {
    const a = datos.suscripcion.android;
    const fallback = decodeURIComponent((a.match(/S\.browser_fallback_url=([^;]+)/) || [])[1] || '');
    ok('Suscripción', 'Android abre Chrome con el calendario y, si no hay Chrome, el mismo enlace en el navegador',
      a.startsWith('intent://calendar.google.com/calendar/render?cid=') && a.includes(';scheme=https;') && a.includes(';package=com.android.chrome;') && a.endsWith(';end') && fallback === datos.suscripcion.google);
    const i = datos.suscripcion.icsx5;
    const fb = decodeURIComponent((i.match(/S\.browser_fallback_url=([^;]+)/) || [])[1] || '');
    ok('Suscripción', 'Android sin cuenta de Google: ICSx⁵ con la dirección puesta (o su página en Google Play)',
      i.startsWith('intent://calendar.google.com/calendar/ical/') && i.includes('/public/basic.ics#Intent;scheme=webcal;package=at.bitfire.icsdroid;') && fb === 'https://play.google.com/store/apps/details?id=at.bitfire.icsdroid');
    const { ctx, page } = await pagina({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: UA.android });
    await page.goto(url + HOY + '#suscribirse');
    await page.locator('#hoja[open]').waitFor();
    const panel = page.locator('#sus-android');
    ok('Suscripción', 'La guía de Android explica que se agrega desde Chrome y ofrece «Sitio para computadoras» como plan B',
      (await panel.innerText()).includes('Chrome') && (await panel.innerText()).includes('Sitio para computadoras'));
    await panel.locator('details', { hasText: 'Sin cuenta de Google' }).locator('summary').click();
    ok('Suscripción', 'La sección «Sin cuenta de Google» tiene el botón de ICSx⁵ y no dice que es gratis en Google Play',
      (await panel.locator(`a[href="${i}"]`).count()) === 1 && !(await panel.innerText()).includes('app gratuita'));
    await ctx.close();
  }
  for (const f of ['dist/index.html', 'dist/calendario-ccg-2027.html']) {
    const txt = await fs.readFile(path.join(WEB, f), 'utf8');
    ok('Suscripción', `${f} no contiene la dirección secreta`, !txt.includes('private-'));
  }
}

// ---------- Pantalla baja: la página no debe moverse sola al cargar ----------
{
  const { ctx, page } = await pagina({ viewport: { width: 1280, height: 640 } });
  await page.goto(url + HOY);
  await page.locator('.mes').waitFor();
  await page.waitForTimeout(400);
  ok('Carga', 'En una pantalla baja (1280×640) la página arranca arriba, sin desplazarse sola', (await page.evaluate(() => window.scrollY)) === 0);
  await ctx.close();
}

// ---------- Modo oscuro ----------
{
  const { ctx, page, errores } = await pagina({ colorScheme: 'dark' });
  await page.goto(url + HOY);
  await page.locator('#escena.lista').waitFor({ timeout: 15000 });
  await axe(page, 'modo oscuro');
  await page.emulateMedia({ colorScheme: 'light' });
  await page.waitForTimeout(300);
  ok('Tema', 'Cambiar de oscuro a claro con la página abierta no da errores', errores.length === 0, errores.join(' | '));
  await ctx.close();
}

// ---------- Teléfono ----------
for (const ancho of [320, 360, 390, 414]) {
  const { ctx, page, errores } = await pagina({ viewport: { width: ancho, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await page.goto(url + HOY);
  await page.locator('.mes').waitFor();
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok('Teléfono', `${ancho}px: sin desplazamiento horizontal`, desborde <= 0, `${desborde}px`);
  if (ancho === 390) {
    const visibleArriba = await page.locator('#barra-movil').getAttribute('data-visible');
    await page.locator('#calendario').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    ok('Teléfono', 'La barra inferior aparece al pasar la portada', visibleArriba !== 'true' && (await page.locator('#barra-movil').getAttribute('data-visible')) === 'true');
    const chicos = await page.evaluate(() => [...document.querySelectorAll('.barra-movil button, .chip, .evento, .vista-btn, .periodo, .btn')]
      .filter((b) => b.offsetParent).map((b) => b.getBoundingClientRect()).filter((r) => r.width < 44 || r.height < 40).length);
    ok('Teléfono', 'Botones con área táctil de al menos 44 × 40 px', chicos === 0, `${chicos} chicos`);
    await page.locator('#movil-sig').click();
    ok('Teléfono', 'El botón «siguiente» de la barra pasa a abril', (await page.locator('.mes-nombre').innerText()).startsWith('Abril'));
    await page.locator('.agenda .evento').first().click();
    await page.locator('#hoja[data-estado="abierto"]').waitFor();
    await page.waitForTimeout(450);
    const caja = await page.locator('#hoja .hoja-arrastre').boundingBox();
    await page.mouse.move(caja.x + 40, caja.y + 10);
    await page.mouse.down();
    await page.mouse.move(caja.x + 40, caja.y + 120, { steps: 3 });
    await page.mouse.move(caja.x + 40, caja.y + 420, { steps: 3 });
    await page.mouse.up();
    await page.waitForTimeout(500);
    ok('Teléfono', 'Arrastrar la hoja hacia abajo la cierra', (await page.locator('#hoja[open]').count()) === 0);
    await page.screenshot({ path: path.join(SALIDA, 'telefono.png') });
    await axe(page, 'teléfono 390px');
  }
  ok('Teléfono', `${ancho}px: sin errores de JavaScript`, errores.length === 0, errores.join(' | '));
  await ctx.close();
}

// ---------- Movimiento reducido ----------
{
  const { ctx, page } = await pagina({ reducedMotion: 'reduce' });
  await page.goto(url + HOY);
  await page.locator('#escena.lista').waitFor({ timeout: 15000 });
  await page.waitForTimeout(1500);
  const a = await page.evaluate(() => window.__escena.info().dibujados);
  await page.waitForTimeout(1200);
  const b = await page.evaluate(() => window.__escena.info().dibujados);
  ok('Movimiento', 'Con «reducir movimiento» la escena no se anima sola (dibuja solo cuando cambia algo)', b - a <= 1, `${b - a} cuadros en 1.2 s`);
  await page.locator('.barra-meses [data-mes="7"]').click();
  await page.waitForTimeout(300);
  const c = await page.evaluate(() => window.__escena.info().dibujados);
  ok('Movimiento', '…ni se mueve al cambiar de mes abajo: la portada es independiente del calendario', c - b <= 1, `${c - b} cuadros`);
  await ctx.close();
}
{
  const { ctx, page } = await pagina();
  await page.goto(url + HOY);
  await page.locator('#escena.lista').waitFor({ timeout: 15000 });
  await page.waitForTimeout(3500); // termina la entrada (las matas crecen ~1.7 s) y la cámara se asienta
  const a = await page.evaluate(() => window.__escena.info().dibujados);
  await page.waitForTimeout(1000);
  const b = await page.evaluate(() => window.__escena.info().dibujados);
  await page.evaluate(() => document.querySelector('#calendario').scrollIntoView());
  await page.waitForTimeout(600);
  const c = await page.evaluate(() => window.__escena.info().dibujados);
  await page.waitForTimeout(1000);
  const d = await page.evaluate(() => window.__escena.info().dibujados);
  ok('Rendimiento', 'En reposo la escena dibuja a unos 30 cuadros por segundo (ahorra batería)', b - a >= 20 && b - a <= 40, `${b - a} cuadros/s`);
  ok('Rendimiento', 'Fuera de la vista la escena se detiene', d - c <= 1, `${d - c} cuadros/s`);
  await ctx.close();
}

// ---------- Sin WebGL ----------
{
  const b2 = await chromium.launch({ headless: true, args: ['--disable-webgl', '--disable-3d-apis'] });
  const ctx = await b2.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errores = []; page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(url + HOY);
  await page.waitForTimeout(2500);
  ok('Respaldo', 'Sin WebGL: el calendario funciona y queda el campo dibujado con CSS', (await page.locator('.agenda .evento, .cuadricula .ce').count()) > 0 && (await page.locator('#escena.lista').count()) === 0 && errores.length === 0, errores.join(' | '));
  await b2.close();
}

// ---------- GPU por software ----------
{
  const b3 = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu'] });
  const ctx = await b3.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errores = []; page.on('pageerror', (e) => errores.push(e.message));
  await page.goto(url + HOY);
  await page.waitForTimeout(3000);
  const motor = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const i = g && g.getExtension('WEBGL_debug_renderer_info'); return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : 'sin WebGL'; });
  ok('Respaldo', 'Con WebGL por software (sin GPU) no se carga el 3D y la página sigue ágil', (await page.locator('#escena.lista').count()) === 0 && (await page.locator('.mes').count()) === 1 && errores.length === 0, motor);
  await b3.close();
}

// ---------- Archivo único ----------
{
  const { ctx, page, errores } = await pagina();
  await page.goto(pathToFileURL(path.join(WEB, 'dist', 'calendario-ccg-2027.html')).href + HOY);
  await page.locator('#escena.lista').waitFor({ timeout: 15000 }).catch(() => {});
  ok('Archivo único', 'Abre desde el archivo, sin servidor, con la escena 3D', (await page.locator('#escena.lista').count()) === 1 && (await page.locator('.mes').count()) === 1, errores.join(' | '));
  await ctx.close();
}

await browser.close();
srv.close();
const fallas = res.filter((r) => !r.ok);
await fs.writeFile(path.join(SALIDA, 'funcional.json'), JSON.stringify({ fecha: new Date().toISOString(), total: res.length, fallas: fallas.length, pruebas: res }, null, 2));
console.log(`\n${res.length - fallas.length}/${res.length} pruebas funcionales pasan.`);
process.exitCode = fallas.length ? 1 : 0;
