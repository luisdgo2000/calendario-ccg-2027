import {
  indexar, htmlMes, htmlProximo, htmlEvento, htmlPeriodo, htmlDia, htmlResultados, htmlSelector, htmlSuscripcion,
  MESES, DIAS_CORTO, partes, diaSemana, normalizar,
} from './render.js';
import { icsDe } from './ics.js';
// Motion: animaciones con resorte por hardware (versión mini, ~3 KB + resorte ~2 KB).
import { animate } from 'motion/mini';
import { spring } from 'motion';

const $ = (s, r = document) => r.querySelector(s);
const datos = JSON.parse($('#datos').textContent);
const idx = indexar(datos);
const ANIO = datos.anio;

const mqReducido = matchMedia('(prefers-reduced-motion: reduce)');
const mqOscuro = matchMedia('(prefers-color-scheme: dark)');
const mqAncho = matchMedia('(min-width: 760px)');
const reducido = () => mqReducido.matches;

// ---------- Hoy (se puede forzar con ?hoy=2027-03-15 para revisar) ----------
const hoy = (() => {
  const q = new URLSearchParams(location.search).get('hoy');
  if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
})();
const mesInicial = hoy < `${ANIO}-01-01` ? 1 : hoy > `${ANIO}-12-31` ? 12 : partes(hoy).m;
const slug = (m) => normalizar(MESES[m - 1]);

// Dispositivo, para abrir la guía de suscripción en la pestaña correcta.
const dispositivo = (() => {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone';
  if (/Android/.test(ua)) return 'android';
  return 'computadora';
})();

let vistaGuardada = null;
try { vistaGuardada = localStorage.getItem('ccg-vista'); } catch { /* sin almacenamiento */ }
const estado = {
  mes: mesInicial,
  vista: vistaGuardada || (mqAncho.matches ? 'cuadricula' : 'agenda'),
  filtro: 'todas',
};
let escena = null;

// ---------- Mes ----------
const contenedor = $('#calendario');
function pintarMes({ direccion = 0, animar = false } = {}) {
  contenedor.innerHTML = htmlMes(idx, estado.mes, { vista: estado.vista, filtro: estado.filtro, hoy });
  document.querySelectorAll('.barra-meses [data-mes]').forEach((b) => b.setAttribute('aria-current', String(Number(b.dataset.mes) === estado.mes)));
  $('#movil-mes-t').textContent = idx.datos.meses[estado.mes - 1].nombre;
  $('#movil-ant').disabled = estado.mes === 1;
  $('#movil-sig').disabled = estado.mes === 12;
  // Centra el mes activo en la barra moviendo solo la barra (scrollIntoView también movería la página).
  const chip = document.querySelector(`.barra-meses [data-mes="${estado.mes}"]`);
  const lista = chip && chip.parentElement;
  if (lista && lista.scrollWidth > lista.clientWidth) lista.scrollLeft = chip.offsetLeft - (lista.clientWidth - chip.offsetWidth) / 2;
  posicionarPulgar();
  if (animar) {
    const art = contenedor.firstElementChild;
    art.style.setProperty('--dir', String(direccion));
    art.classList.add(reducido() ? 'anima-suave' : 'anima');
    setTimeout(() => art.classList.remove('anima', 'anima-suave'), 900);
  }
}

// El pulgar del selector Agenda/Cuadrícula se desliza al botón activo.
function posicionarPulgar(desde = null) {
  const caja = contenedor.querySelector('.vistas');
  if (!caja) return;
  const pulgar = caja.querySelector('.vistas-pulgar');
  const activo = caja.querySelector('[aria-pressed="true"]');
  const r0 = caja.getBoundingClientRect(), r = activo.getBoundingClientRect();
  const x = r.left - r0.left, w = r.width;
  pulgar.style.width = `${w}px`;
  pulgar.style.transform = `translateX(${x}px)`;
  if (desde && !reducido()) {
    animate(pulgar, { transform: [`translateX(${desde.left - r0.left}px)`, `translateX(${x}px)`], width: [`${desde.width}px`, `${w}px`] },
      { type: spring, bounce: 0.18, duration: 0.45 });
  }
}

function cambiarMes(m, { teclado = false } = {}) {
  m = Math.min(12, Math.max(1, m));
  if (m === estado.mes) return;
  const dir = Math.sign(m - estado.mes);
  estado.mes = m;
  estado.filtro = 'todas';
  pintarMes({ direccion: dir, animar: !teclado });
  history.replaceState(null, '', `#${slug(m)}`);
  const cab = contenedor.getBoundingClientRect();
  if (cab.top < 0) contenedor.scrollIntoView({ block: 'start', behavior: teclado || reducido() ? 'instant' : 'smooth' });
}

// ---------- Hojas (detalle de evento, día y temporada) ----------
const hoja = $('#hoja');
const hojaPanel = $('.hoja-panel', hoja);
const hojaContenido = $('#hoja-contenido');
const hojaVolver = $('#hoja-volver');
let pilaHoja = [];
let origenFoco = null;

// Abrir una fecha en escritorio: la ficha crece desde el día o evento que tocaste (y vuelve a él al cerrar).
let origenMorph = null;
const RESORTE_FICHA = { type: spring, bounce: 0.14, duration: 0.55 };
// Escala uniforme (según el área del origen) hacia el centro del origen: la ficha nunca se deforma
// ni se estira como una franja cuando el origen es una fila ancha de la agenda.
function transformDesde(rect, panel) {
  const fin = panel.getBoundingClientRect();
  const dx = rect.left + rect.width / 2 - (fin.left + fin.width / 2);
  const dy = rect.top + rect.height / 2 - (fin.top + fin.height / 2);
  const s = Math.min(0.85, Math.max(0.3, Math.sqrt((rect.width * rect.height) / (fin.width * fin.height))));
  return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${s.toFixed(3)})`;
}
const visibleEnPantalla = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; };
function mostrarDialogo(dlg, desde = null) {
  if (dlg.open) return;
  origenFoco = document.activeElement;
  dlg.showModal();
  const panel = dlg.querySelector('.hoja-panel');
  if (desde && dlg === hoja && mqAncho.matches && !reducido() && visibleEnPantalla(desde)) {
    origenMorph = desde;
    dlg.dataset.morph = '';
    dlg.dataset.estado = 'abierto';
    animate(panel, { transform: [transformDesde(desde.getBoundingClientRect(), panel), 'translate(0px, 0px) scale(1)'], opacity: [0, 1] },
      { ...RESORTE_FICHA, opacity: { duration: 0.18 } });
    animate(dlg.querySelector('.velo'), { opacity: [0, 1] }, { duration: 0.26 });
    return;
  }
  origenMorph = null;
  delete dlg.dataset.morph;
  dlg.dataset.estado = 'entrando';
  requestAnimationFrame(() => requestAnimationFrame(() => { dlg.dataset.estado = 'abierto'; }));
}
function ocultarDialogo(dlg, { instantaneo = false } = {}) {
  if (!dlg.open) return;
  const terminar = () => {
    dlg.close(); delete dlg.dataset.estado; delete dlg.dataset.morph;
    const panel = dlg.querySelector('.hoja-panel');
    panel?.style.removeProperty('transform'); panel?.style.removeProperty('opacity');
    panel?.querySelector('.hoja-contenido')?.style.removeProperty('opacity');
    dlg.querySelector('.velo')?.style.removeProperty('opacity');
    if (dlg === hoja) document.querySelectorAll('[data-abierto]').forEach((x) => delete x.dataset.abierto);
    if (origenFoco && document.contains(origenFoco)) origenFoco.focus({ preventScroll: true });
  };
  if (instantaneo || reducido()) { terminar(); return; }
  const panel = dlg.querySelector('.hoja-panel');
  const velo = dlg.querySelector('.velo');
  // De regreso al origen, si sigue a la vista: se encoge hacia él y se desvanece del todo junto con el velo.
  // El estado final se fija en línea antes de animar, para que al terminar no haya un cuadro de regreso.
  if (dlg === hoja && origenMorph && document.contains(origenMorph) && mqAncho.matches && visibleEnPantalla(origenMorph)) {
    const hacia = transformDesde(origenMorph.getBoundingClientRect(), panel);
    origenMorph = null;
    panel.style.transform = hacia; panel.style.opacity = '0'; velo.style.opacity = '0';
    Promise.all([
      animate(panel, { transform: ['translate(0px, 0px) scale(1)', hacia], opacity: [1, 0] }, { duration: 0.2, ease: [0.23, 1, 0.32, 1] }),
      animate(velo, { opacity: [1, 0] }, { duration: 0.2, ease: 'linear' }),
    ]).then(terminar, terminar);
    return;
  }
  // Salida normal: se quitan los estilos que dejó la apertura para que la transición CSS pueda correr.
  origenMorph = null;
  delete dlg.dataset.morph;
  panel.style.removeProperty('transform'); panel.style.removeProperty('opacity'); velo.style.removeProperty('opacity');
  dlg.dataset.estado = 'saliendo';
  let hecho = false;
  const fin = () => { if (!hecho) { hecho = true; panel.removeEventListener('transitionend', alTerminar); terminar(); } };
  // Solo cuenta la transición del propio panel (las de botones o filas internas también llegan aquí).
  const alTerminar = (e) => { if (e.target === panel && e.propertyName === 'transform') fin(); };
  panel.addEventListener('transitionend', alTerminar);
  setTimeout(fin, 340);
}

// El contenido de la ficha entra escalonado (y el pase, como un boleto que se voltea).
function entradaFicha() {
  hojaContenido.classList.remove('entra');
  void hojaContenido.offsetWidth;
  hojaContenido.classList.add('entra');
}
function abrirHoja(html, hash, { apilar = false, desde = null } = {}) {
  if (apilar && hoja.open) pilaHoja.push(hojaContenido.innerHTML); else pilaHoja = [];
  hojaContenido.innerHTML = html;
  hojaVolver.hidden = pilaHoja.length === 0;
  entradaFicha();
  if (desde && document.contains(desde) && !hoja.open) desde.dataset.abierto = '';
  if (!hoja.open) {
    history.pushState({ hoja: 1 }, '', hash);
    mostrarDialogo(hoja, desde && document.contains(desde) ? desde : null);
  } else {
    history.replaceState({ hoja: 1 }, '', hash);
  }
  hojaContenido.scrollTop = 0;
  enfocarTitulo();
}
// El foco va al título de la ficha (no al botón de cerrar): lo anuncian los lectores de pantalla y no deja un anillo en la X.
function enfocarTitulo() {
  const t = $('#hoja-t', hojaContenido);
  if (!t) return;
  t.setAttribute('tabindex', '-1');
  t.focus({ preventScroll: true });
}
function cerrarHoja({ instantaneo = false } = {}) {
  if (history.state && history.state.hoja) { cierreInstantaneo = instantaneo; history.back(); }
  else ocultarDialogo(hoja, { instantaneo });
}
let cierreInstantaneo = false;
window.addEventListener('popstate', () => {
  if (hoja.open && !(history.state && history.state.hoja)) {
    ocultarDialogo(hoja, { instantaneo: cierreInstantaneo });
    cierreInstantaneo = false;
    // Solo limpia el # si quedó apuntando a un evento; si el usuario fue a otro mes, se respeta.
    if (/^#(evento|temporada|dia)-/.test(location.hash)) history.replaceState(null, '', `#${slug(estado.mes)}`);
  }
});

function enfocarFecha(f) {
  const m = partes(f).m;
  if (m !== estado.mes) cambiarMes(m);
}
function abrirEvento(id, opciones) {
  const ev = idx.porId.get(id); if (!ev) return;
  enfocarFecha(ev.f);
  abrirHoja(htmlEvento(idx, ev), `#evento-${id}`, opciones);
}
function abrirPeriodo(id, opciones) {
  const p = idx.periodoPorId.get(id); if (!p) return;
  enfocarFecha(p.ini < `${ANIO}-${String(estado.mes).padStart(2, '0')}-01` && p.fin >= `${ANIO}-${String(estado.mes).padStart(2, '0')}-01` ? `${ANIO}-${String(estado.mes).padStart(2, '0')}-01` : p.ini);
  abrirHoja(htmlPeriodo(idx, p), `#temporada-${id}`, opciones);
}
function abrirDia(f, desde = null) {
  const evs = idx.porFecha.get(f) || [];
  if (!evs.length) return;
  enfocarFecha(f);
  if (evs.length === 1) { abrirEvento(evs[0].id, { desde }); return; }
  abrirHoja(htmlDia(idx, f), `#dia-${f}`, { desde });
}
hojaVolver.addEventListener('click', () => {
  const previo = pilaHoja.pop();
  if (previo == null) return;
  hojaContenido.innerHTML = previo;
  hojaVolver.hidden = pilaHoja.length === 0;
  entradaFicha();
  enfocarTitulo();
});
hoja.addEventListener('cancel', (e) => { e.preventDefault(); cerrarHoja({ instantaneo: true }); });

// Arrastrar hacia abajo para cerrar (en el teléfono).
(() => {
  let ini = null;
  const asa = $('.hoja-arrastre', hoja);
  asa.addEventListener('pointerdown', (e) => {
    if (mqAncho.matches || e.button !== 0 || e.target.closest('button')) return;
    ini = { y: e.clientY, t: performance.now() };
    asa.setPointerCapture(e.pointerId);
    hojaPanel.style.transition = 'none';
  });
  asa.addEventListener('pointermove', (e) => {
    if (!ini) return;
    const dy = e.clientY - ini.y;
    const y = dy < 0 ? -Math.sqrt(-dy) * 2 : dy;           // hacia arriba con fricción
    hojaPanel.style.transform = `translateY(${y}px)`;
  });
  const soltar = (e) => {
    if (!ini) return;
    const dy = e.clientY - ini.y;
    const vel = dy / Math.max(1, performance.now() - ini.t);
    ini = null;
    hojaPanel.style.removeProperty('transition');
    if (dy > hojaPanel.offsetHeight * 0.3 || vel > 0.11) { hojaPanel.style.removeProperty('transform'); cerrarHoja(); }
    else hojaPanel.style.removeProperty('transform');
  };
  asa.addEventListener('pointerup', soltar);
  asa.addEventListener('pointercancel', soltar);
})();

// ---------- Búsqueda ----------
const buscador = $('#buscador');
const buscaQ = $('#busca-q');
const buscaRes = $('#busca-res');
let temporizador = 0;
const SUGERENCIAS = ['Bautismos', 'Retiro', 'Semana libre', 'Cena del Señor', 'Jóvenes', 'Ayuno'];
function pintarSugerencias() {
  buscaRes.innerHTML = `<p class="busca-n">Algunas ideas</p><div class="sugerencias">${SUGERENCIAS.map((s) => `<button class="chip" data-sugerencia="${s}">${s}</button>`).join('')}</div>`;
}
function abrirBuscador() {
  if (!buscaQ.value.trim()) pintarSugerencias();
  mostrarDialogo(buscador); buscaQ.focus(); buscaQ.select();
}
buscaQ.addEventListener('input', () => {
  clearTimeout(temporizador);
  temporizador = setTimeout(() => { if (buscaQ.value.trim()) buscaRes.innerHTML = htmlResultados(idx, buscaQ.value); else pintarSugerencias(); }, 70);
});
buscador.addEventListener('cancel', (e) => { e.preventDefault(); ocultarDialogo(buscador, { instantaneo: true }); });
// En un campo de búsqueda el primer Escape solo borra el texto: aquí un Escape cierra de una vez.
buscaQ.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); ocultarDialogo(buscador, { instantaneo: true }); } });

// ---------- Selector de meses ----------
const selector = $('#selector');
function abrirSelector() {
  $('#selector-lista').innerHTML = htmlSelector(idx, estado.mes);
  mostrarDialogo(selector);
  $('#selector-lista [aria-current="true"]')?.focus();
}
selector.addEventListener('cancel', (e) => { e.preventDefault(); ocultarDialogo(selector, { instantaneo: true }); });

// ---------- Guardar en el calendario y compartir ----------
function descargar(nombre, contenido) {
  const url = URL.createObjectURL(new Blob([contenido], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const aviso = $('#aviso');
let avisoT = 0;
function avisar(texto) {
  aviso.textContent = texto;
  aviso.dataset.visible = 'true';
  clearTimeout(avisoT);
  avisoT = setTimeout(() => { aviso.dataset.visible = 'false'; }, 2600);
}
async function compartir(id) {
  const x = idx.porId.get(id) || idx.periodoPorId.get(id);
  const esEvento = idx.porId.has(id);
  const hash = esEvento ? `#evento-${id}` : `#temporada-${id}`;
  const fecha = esEvento ? x.f : x.ini;
  const { m, d } = partes(fecha);
  const texto = `${x.t}: ${DIAS_CORTO[diaSemana(fecha)]} ${d} de ${MESES[m - 1]}. Programación CCG ${ANIO}.`;
  const web = location.protocol.startsWith('http');
  const url = web ? `${location.origin}${location.pathname}${hash}` : undefined;
  try {
    if (navigator.share) { await navigator.share({ title: x.t, text: texto, url }); return; }
    await navigator.clipboard.writeText(url ? `${texto} ${url}` : texto);
    avisar('Copiado para compartir');
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    avisar('No se pudo compartir desde este navegador');
  }
}

// ---------- Suscripción al calendario ----------
function abrirSuscripcion(desde = null, { apilar = false } = {}) {
  abrirHoja(htmlSuscripcion(idx, dispositivo), '#suscribirse', { desde, apilar });
}
async function copiarDireccion(boton) {
  const url = idx.datos.suscripcion.ics;
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    const campo = Object.assign(document.createElement('textarea'), { value: url });
    document.body.append(campo); campo.select(); document.execCommand('copy'); campo.remove();
  }
  const texto = boton.querySelector('span');
  if (texto) { texto.textContent = 'Copiada'; setTimeout(() => { texto.textContent = 'Copiar dirección'; }, 2200); }
  avisar('Dirección copiada');
}
async function compartirGuia() {
  const web = location.protocol.startsWith('http');
  const url = web ? `${location.origin}${location.pathname}#suscribirse` : undefined;
  const texto = `Suscríbete al calendario de la iglesia CCG ${ANIO}: los cambios llegan solos a tu teléfono.`;
  try {
    if (navigator.share) { await navigator.share({ title: `Programación CCG ${ANIO}`, text: texto, url }); return; }
    await navigator.clipboard.writeText(url ? `${texto} ${url}` : texto);
    avisar('Enlace de la guía copiado');
  } catch (err) { if (!err || err.name !== 'AbortError') avisar('No se pudo compartir desde este navegador'); }
}

// ---------- Clics (delegación) ----------
document.addEventListener('click', (e) => {
  const t = e.target.closest('button, a');
  if (!t) {
    if (e.target.closest('[data-cerrar-velo]')) {
      const dlg = e.target.closest('dialog');
      if (dlg === hoja) cerrarHoja(); else ocultarDialogo(dlg);
    }
    return;
  }
  const ds = t.dataset;
  if (ds.sugerencia) {
    buscaQ.value = ds.sugerencia;
    buscaRes.innerHTML = htmlResultados(idx, ds.sugerencia);
    buscaQ.focus();
  } else if (ds.evento) {
    const desdeLista = hoja.open && t.closest('#hoja-contenido');
    if (buscador.open) ocultarDialogo(buscador, { instantaneo: true });
    abrirEvento(ds.evento, { apilar: !!desdeLista, desde: desdeLista || t.closest('#buscador') ? null : t });
  } else if (ds.periodo) {
    const desdeHoja = hoja.open && t.closest('#hoja-contenido');
    if (buscador.open) ocultarDialogo(buscador, { instantaneo: true });
    abrirPeriodo(ds.periodo, { apilar: !!desdeHoja, desde: desdeHoja || t.closest('#buscador') ? null : t });
  } else if (ds.dia) {
    abrirDia(ds.dia, t);
  } else if (ds.mes) {
    if (selector.open) ocultarDialogo(selector);
    cambiarMes(Number(ds.mes));
  } else if (ds.filtro) {
    estado.filtro = ds.filtro;
    pintarMes();
    const chip = contenedor.querySelector(`.chips [data-filtro="${ds.filtro}"]`);
    chip?.focus({ preventScroll: true });
    if (chip && !reducido()) animate(chip, { transform: ['scale(0.93)', 'scale(1)'] }, { type: spring, bounce: 0.35, duration: 0.35 });
  } else if (ds.vista) {
    const desdeRect = contenedor.querySelector('.vistas [aria-pressed="true"]')?.getBoundingClientRect();
    estado.vista = ds.vista;
    try { localStorage.setItem('ccg-vista', ds.vista); } catch { /* sin almacenamiento */ }
    pintarMes();
    contenedor.querySelector(`[data-vista="${ds.vista}"]`)?.focus({ preventScroll: true });
    if (desdeRect) posicionarPulgar(desdeRect);
  } else if (ds.accion === 'suscribir') {
    abrirSuscripcion(hoja.open ? null : t, { apilar: hoja.open && !!t.closest('#hoja-contenido') });
  } else if (ds.sus) {
    hojaContenido.querySelectorAll('.sus-tab').forEach((b) => b.setAttribute('aria-pressed', String(b === t)));
    hojaContenido.querySelectorAll('.sus-panel').forEach((pn) => { pn.hidden = pn.id !== `sus-${ds.sus}`; });
  } else if (ds.accion === 'copiar-ics') {
    copiarDireccion(t);
  } else if (ds.accion === 'compartir-guia') {
    compartirGuia();
  } else if (ds.accion === 'ics-evento' || ds.accion === 'ics-periodo') {
    const x = ds.accion === 'ics-evento' ? idx.porId.get(ds.id) : idx.periodoPorId.get(ds.id);
    descargar(`ccg-${(x.f || x.ini)}-${normalizar(x.t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.ics`, icsDe(idx, x));
  } else if (ds.accion === 'compartir') {
    compartir(ds.id);
  } else if (ds.accion === 'buscar') {
    abrirBuscador();
  } else if (ds.accion === 'selector') {
    abrirSelector();
  } else if (ds.accion === 'mes-ant') {
    cambiarMes(estado.mes - 1);
  } else if (ds.accion === 'mes-sig') {
    cambiarMes(estado.mes + 1);
  } else if (ds.accion === 'compartir-pagina') {
    const url = location.protocol.startsWith('http') ? location.href.split('#')[0] : undefined;
    (navigator.share ? navigator.share({ title: document.title, url }) : navigator.clipboard.writeText(url || document.title).then(() => avisar('Enlace copiado')))
      .catch(() => {});
  } else if (ds.cerrar !== undefined) {
    const dlg = t.closest('dialog');
    if (dlg === hoja) cerrarHoja(); else ocultarDialogo(dlg);
  }
});

// Flechas izquierda/derecha cambian de mes (sin animación: es una acción de teclado).
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  if (document.querySelector('dialog[open]') || e.target.closest('input, textarea, [contenteditable]')) return;
  if (e.target.closest('.chips, .vistas')) return;
  if (e.key === 'ArrowLeft') cambiarMes(estado.mes - 1, { teclado: true });
  else if (e.key === 'ArrowRight') cambiarMes(estado.mes + 1, { teclado: true });
  else if (e.key === '/') { e.preventDefault(); abrirBuscador(); }
});

// ---------- Escena 3D (después del contenido) ----------
function urlEscena() {
  const src = document.getElementById('escena-src');
  if (src) return URL.createObjectURL(new Blob([src.textContent], { type: 'text/javascript' }));
  return document.documentElement.dataset.escena;
}
function cargarEscena() {
  const canvas = $('#escena');
  const con = navigator.connection;
  if (!canvas || (con && (con.saveData || /(^|-)2g$/.test(con.effectiveType || '')))) return;
  // Sin GPU real (WebGL por software) la escena saturaría la página: en ese caso queda el campo en CSS.
  const prueba = document.createElement('canvas');
  const opciones = { failIfMajorPerformanceCaveat: true };
  const gl = prueba.getContext('webgl2', opciones) || prueba.getContext('webgl', opciones);
  if (!gl) return;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const motor = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(motor)) return;
  import(/* @vite-ignore */ urlEscena()).then((mod) => {
    escena = mod.iniciar({
      canvas, datos, mes: estado.mes, hoy, reducido: reducido(), oscuro: mqOscuro.matches,
      onListo: () => canvas.classList.add('lista'),
    });
    window.__escena = escena;
  }).catch(() => { /* sin 3D: queda el campo dibujado con CSS */ });
}
mqOscuro.addEventListener('change', (e) => escena && escena.cambiarTema(e.matches));

// La barra inferior del teléfono aparece cuando ya pasaste la portada.
const barraMovil = $('#barra-movil');
new IntersectionObserver(([e]) => { barraMovil.dataset.visible = String(!e.isIntersecting); }, { rootMargin: '-35% 0px 0px 0px' })
  .observe($('.portada'));

// ---------- Arranque ----------
$('#proximo').innerHTML = htmlProximo(idx, hoy);
function enrutar({ inicio = false } = {}) {
  const h = decodeURIComponent(location.hash.slice(1));
  const mesHash = MESES.findIndex((n) => normalizar(n) === h) + 1;
  if (mesHash) { if (inicio) estado.mes = mesHash; else cambiarMes(mesHash); }
  if (inicio) pintarMes();
  if (h.startsWith('evento-')) abrirEvento(h.slice(7));
  else if (h.startsWith('temporada-')) abrirPeriodo(h.slice(10));
  else if (h.startsWith('dia-')) abrirDia(h.slice(4));
  else if (h === 'suscribirse') abrirSuscripcion();
}
enrutar({ inicio: true });
// Un enlace con # abierto sobre la página ya cargada (pushState/replaceState no disparan este evento).
addEventListener('hashchange', () => enrutar());

const enReposo = window.requestIdleCallback || ((fn) => setTimeout(fn, 250));
if (document.readyState === 'complete') enReposo(cargarEscena, { timeout: 1500 });
else addEventListener('load', () => enReposo(cargarEscena, { timeout: 1500 }), { once: true });
