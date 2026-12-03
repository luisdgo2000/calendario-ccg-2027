// Funciones puras que convierten los datos en HTML.
// Las usa la página (app.js) y también build.mjs para pre-renderizar el primer mes.

export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const DIAS_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
export const MESES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

export const ico = (nombre, clase = 'ico') =>
  `<svg class="${clase}" aria-hidden="true" focusable="false"><use href="#i-${nombre}"></use></svg>`;

// ---------- Fechas (siempre en UTC para no depender de la zona del teléfono) ----------
export function partes(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}
export function utc(iso) {
  const { y, m, d } = partes(iso);
  return new Date(Date.UTC(y, m - 1, d));
}
export const isoDe = (date) => date.toISOString().slice(0, 10);
export const diaSemana = (iso) => utc(iso).getUTCDay(); // 0 = domingo
export const esFinde = (iso) => { const w = diaSemana(iso); return w === 0 || w === 6; };
export function sumarDias(iso, n) {
  const t = utc(iso); t.setUTCDate(t.getUTCDate() + n); return isoDe(t);
}
export const diasEntre = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);

export function fechaLarga(iso) {
  const { m, d } = partes(iso);
  return `${DIAS[diaSemana(iso)]} ${d} de ${MESES[m - 1]}`;
}
export function rangoTexto(ini, fin) {
  const a = partes(ini), b = partes(fin);
  if (a.m === b.m) return `del ${a.d} al ${b.d} de ${MESES[b.m - 1]}`;
  return `del ${a.d} de ${MESES[a.m - 1]} al ${b.d} de ${MESES[b.m - 1]}`;
}
export function horario(ev) {
  if (ev.h) {
    const [h, mi] = ev.h.split(':').map(Number);
    const h12 = ((h + 11) % 12) + 1;
    return `${h12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'a.m.' : 'p.m.'}`;
  }
  if (ev.todo) return 'Todo el día';
  return esFinde(ev.f) ? 'Hora por confirmar' : 'De noche, hora por confirmar';
}

// ---------- Índice ----------
export function indexar(datos) {
  const porFecha = new Map();
  const porId = new Map();
  for (const e of datos.eventos) {
    if (!porFecha.has(e.f)) porFecha.set(e.f, []);
    porFecha.get(e.f).push(e);
    porId.set(e.id, e);
  }
  const periodoPorId = new Map(datos.periodos.map((p) => [p.id, p]));
  const cat = new Map(datos.categorias.map((c) => [c.id, c]));
  cat.set('libre', { id: 'libre', nombre: 'Semana libre' });
  const mesDe = (iso) => datos.meses[partes(iso).m - 1];
  const periodosEn = (iso) => datos.periodos.filter((p) => p.ini <= iso && iso <= p.fin);
  const eventosDelMes = (m) => datos.eventos.filter((e) => partes(e.f).m === m);
  const periodosDelMes = (m) => {
    const ini = `${datos.anio}-${String(m).padStart(2, '0')}-01`;
    const fin = sumarDias(m === 12 ? `${datos.anio + 1}-01-01` : `${datos.anio}-${String(m + 1).padStart(2, '0')}-01`, -1);
    return datos.periodos.filter((p) => p.ini <= fin && p.fin >= ini);
  };
  return { datos, porFecha, porId, periodoPorId, cat, mesDe, periodosEn, eventosDelMes, periodosDelMes };
}

const marca = (c) => `<span class="marca m-${c}" aria-hidden="true"></span>`;

// ---------- Mes ----------
export function htmlMes(idx, m, { vista = 'agenda', filtro = 'todas', hoy = '' } = {}) {
  const { datos, cat } = idx;
  const mes = datos.meses[m - 1];
  const eventos = idx.eventosDelMes(m);
  const periodos = idx.periodosDelMes(m);
  const visibles = filtro === 'todas' ? eventos : eventos.filter((e) => e.c === filtro);

  const conteo = new Map();
  for (const e of eventos) conteo.set(e.c, (conteo.get(e.c) || 0) + 1);
  const chips = [`<button class="chip" data-filtro="todas" aria-pressed="${filtro === 'todas'}">Todos <span class="chip-n">${eventos.length}</span></button>`]
    .concat(datos.categorias.filter((c) => conteo.get(c.id)).map((c) =>
      `<button class="chip" data-filtro="${c.id}" aria-pressed="${filtro === c.id}">${marca(c.id)}${esc(c.nombre)} <span class="chip-n">${conteo.get(c.id)}</span></button>`))
    .join('');

  const listaPeriodos = periodos.length ? `<ul class="periodos" aria-label="Temporadas de ${MESES[m - 1]}">${periodos.map((p) =>
    `<li><button class="periodo p-${p.c} t-${p.tipo}" data-periodo="${p.id}"><span class="periodo-t">${esc(p.t)}</span><span class="periodo-r">${rangoTexto(p.ini, p.fin)}</span></button></li>`).join('')}</ul>` : '';

  const cuerpo = !visibles.length
    ? `<div class="vacio"><p>No hay eventos de <strong>${esc(cat.get(filtro).nombre)}</strong> en ${MESES[m - 1]}.</p><button class="btn btn-sec" data-filtro="todas">Ver todos</button></div>`
    : (vista === 'cuadricula' ? htmlCuadricula(idx, m, visibles, hoy) : htmlAgenda(idx, m, visibles, hoy));

  return `<article class="mes" data-mes="${m}" aria-labelledby="mes-t">
  <header class="mes-cabeza">
    <h2 class="mes-nombre" id="mes-t">${esc(mes.nombre)} <span class="mes-anio">${datos.anio}</span></h2>
    <p class="mes-cargo">Mes a cargo de <strong>${esc(mes.encargados)}</strong></p>
    <blockquote class="mes-versiculo"><p>«${esc(mes.versiculo.texto)}»</p><cite>${esc(mes.versiculo.cita)}</cite></blockquote>
  </header>
  ${listaPeriodos}
  <div class="herramientas">
    <div class="chips" role="group" aria-label="Filtrar por tipo de evento">${chips}</div>
    <div class="vistas" role="group" aria-label="Forma de ver el mes"><span class="vistas-pulgar" aria-hidden="true"></span>
      <button class="vista-btn" data-vista="agenda" aria-pressed="${vista === 'agenda'}">${ico('list-bullets')}<span>Agenda</span></button>
      <button class="vista-btn" data-vista="cuadricula" aria-pressed="${vista === 'cuadricula'}">${ico('squares-four')}<span>Cuadrícula</span></button>
    </div>
  </div>
  <div class="mes-cuerpo">${cuerpo}</div>
</article>`;
}

// ---------- Agenda ----------
function htmlAgenda(idx, m, eventos, hoy) {
  const { datos } = idx;
  const fechas = [...new Set(eventos.map((e) => e.f))].sort();
  const primero = `${datos.anio}-${String(m).padStart(2, '0')}-01`;
  // Hitos: periodos que empiezan este mes (o que vienen del mes anterior).
  const hitos = idx.periodosDelMes(m).map((p) => ({ p, en: p.ini < primero ? primero : p.ini }));
  const items = [];
  const filas = fechas.map((f) => ({ f, tipo: 'dia' })).concat(hitos.map((h) => ({ f: h.en, tipo: 'hito', h })));
  filas.sort((a, b) => (a.f === b.f ? (a.tipo === 'hito' ? -1 : 1) : a.f < b.f ? -1 : 1));

  let n = 0;
  for (const fila of filas) {
    if (fila.tipo === 'hito') {
      const { p } = fila.h;
      const verbo = p.ini < primero ? 'Continúa' : 'Empieza';
      items.push(`<li class="hito p-${p.c} t-${p.tipo}" style="--i:${n++}"><button data-periodo="${p.id}"><span class="hito-v">${verbo}</span> <strong>${esc(p.t)}</strong> <span class="hito-r">${rangoTexto(p.ini, p.fin)}</span></button></li>`);
      continue;
    }
    const f = fila.f;
    const { d } = partes(f);
    const w = diaSemana(f);
    const evs = eventos.filter((e) => e.f === f);
    const libre = idx.periodosEn(f).some((p) => p.tipo === 'libre');
    items.push(`<li class="dia${f === hoy ? ' es-hoy' : ''}${w === 0 || w === 6 ? ' finde' : ''}${libre ? ' en-libre' : ''}" id="d-${f}" style="--i:${n++}">
  <div class="dia-fecha"><span class="dia-num">${d}</span><span class="dia-sem">${DIAS_CORTO[w]}</span>${f === hoy ? '<span class="dia-hoy">Hoy</span>' : ''}</div>
  <ul class="eventos">${evs.map((e) => `<li><button class="evento" data-evento="${e.id}">${marca(e.c)}<span class="evento-t">${esc(e.t)}</span>${e.h || e.todo ? `<span class="evento-h">${horario(e)}</span>` : ''}</button></li>`).join('')}</ul>
</li>`);
  }
  return `<ol class="agenda">${items.join('')}</ol>`;
}

// ---------- Cuadrícula (lunes a domingo, como el PDF) ----------
function htmlCuadricula(idx, m, eventos, hoy) {
  const { datos } = idx;
  const primero = `${datos.anio}-${String(m).padStart(2, '0')}-01`;
  const desfase = (diaSemana(primero) + 6) % 7; // lunes = 0
  const enMes = new Date(Date.UTC(datos.anio, m, 0)).getUTCDate();
  const semanas = Math.ceil((desfase + enMes) / 7);
  const porFecha = new Map();
  for (const e of eventos) { if (!porFecha.has(e.f)) porFecha.set(e.f, []); porFecha.get(e.f).push(e); }

  const cabeza = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="cg-dia" aria-hidden="true">${d}</div>`).join('');
  const filas = [];
  for (let s = 0; s < semanas; s++) {
    const inicio = sumarDias(primero, s * 7 - desfase);
    const fin = sumarDias(inicio, 6);
    // Bandas: periodos que tocan esta semana, en carriles para que no se encimen.
    const bandas = idx.periodosDelMes(m).filter((p) => p.ini <= fin && p.fin >= inicio)
      .sort((a, b) => diasEntre(b.ini, b.fin) - diasEntre(a.ini, a.fin));
    const carriles = [];
    const htmlBandas = bandas.map((p) => {
      const a = Math.max(0, diasEntre(inicio, p.ini));
      const b = Math.min(6, diasEntre(inicio, p.fin));
      let carril = carriles.findIndex((ocupado) => ocupado.every(([x, y]) => b < x || a > y));
      if (carril < 0) { carril = carriles.length; carriles.push([]); }
      carriles[carril].push([a, b]);
      return `<button class="banda p-${p.c} t-${p.tipo}" data-periodo="${p.id}" style="grid-column:${a + 1}/${b + 2};grid-row:${carril + 2}" title="${esc(p.t)}, ${rangoTexto(p.ini, p.fin)}">${esc(p.t)}</button>`;
    }).join('');
    const celdas = [];
    for (let i = 0; i < 7; i++) {
      const f = sumarDias(inicio, i);
      const fuera = partes(f).m !== m;
      const evs = fuera ? [] : (porFecha.get(f) || []);
      const { d } = partes(f);
      const clase = `celda${fuera ? ' fuera' : ''}${f === hoy ? ' es-hoy' : ''}${i >= 5 ? ' finde' : ''}`;
      if (fuera) { celdas.push(`<div class="${clase}" style="grid-column:${i + 1}" aria-hidden="true"><span class="celda-num">${d}</span></div>`); continue; }
      const nombre = `${fechaLarga(f)}${evs.length ? `, ${evs.length} ${evs.length === 1 ? 'evento' : 'eventos'}` : ', sin eventos'}`;
      celdas.push(`<div class="${clase}" style="grid-column:${i + 1}">
  <button class="celda-btn" data-dia="${f}" aria-label="${esc(nombre)}"${evs.length ? '' : ' disabled'}><span class="celda-num">${d}</span>
  ${evs.length ? `<ul class="celda-evs">${evs.map((e, k) => `<li class="ce" style="--k:${k}">${marca(e.c)}<span class="ce-t">${esc(e.t)}</span></li>`).join('')}</ul>` : ''}</button>
</div>`);
    }
    const k = carriles.length;
    filas.push(`<div class="semana" style="--carriles:${k};grid-template-rows:2.1rem ${k ? `repeat(${k}, 1.6rem) ` : ''}1fr">${celdas.join('')}${htmlBandas}</div>`);
  }
  return `<div class="cuadricula"><div class="cg-cabeza">${cabeza}</div>${filas.join('')}</div>`;
}

// ---------- Próximo ----------
export function proximo(idx, hoy) {
  const { datos } = idx;
  const ini = `${datos.anio}-01-01`, fin = `${datos.anio}-12-31`;
  if (hoy > fin) return { estado: 'termino' };
  const desde = hoy < ini ? ini : hoy;
  const evs = datos.eventos.filter((e) => e.f >= desde);
  if (!evs.length) return { estado: 'termino' };
  const f = evs[0].f;
  return { estado: hoy < ini ? 'antes' : f === hoy ? 'hoy' : 'proximo', fecha: f, eventos: evs.filter((e) => e.f === f), faltan: diasEntre(hoy, ini) };
}

export function htmlProximo(idx, hoy) {
  const p = proximo(idx, hoy);
  if (p.estado === 'termino') {
    return `<h2 class="prox-rotulo">Programación ${idx.datos.anio}</h2><p class="prox-fin">El programa de este año terminó. Gracias por ser parte.</p>`;
  }
  const { m, d } = partes(p.fecha);
  const rotulo = p.estado === 'hoy' ? 'Hoy' : 'Próximo';
  // Siempre una línea de cuenta, para que la banda no cambie de alto entre estados.
  const dd = (n) => `${n} ${n === 1 ? 'día' : 'días'}`;
  const hasta = diasEntre(hoy, p.fecha);
  const cuenta = `<p class="prox-cuenta">${p.estado === 'antes' ? `El año empieza en <strong>${dd(p.faltan)}</strong>`
    : p.estado === 'hoy' ? '<strong>Es hoy</strong>' : `Faltan <strong>${dd(hasta)}</strong>`}</p>`;
  return `<h2 class="prox-rotulo">${rotulo}</h2>
<div class="prox-fecha" aria-hidden="true"><span class="prox-num">${d}</span><span class="prox-mes">${MESES_CORTO[m - 1]}</span></div>
<div class="prox-cuerpo">
  <p class="prox-dia">${fechaLarga(p.fecha)}</p>
  <ul class="prox-evs">${p.eventos.map((e) => `<li><button class="evento" data-evento="${e.id}">${marca(e.c)}<span class="evento-t">${esc(e.t)}</span>${ico('arrow-right', 'ico ico-fin')}</button></li>`).join('')}</ul>
  ${cuenta}
</div>`;
}

// ---------- Detalle ----------
function pase(iso, filas) {
  const { m, d } = partes(iso);
  return `<div class="pase">
  <div class="pase-fecha"><span class="pase-num">${d}</span><span class="pase-mes">${MESES_CORTO[m - 1]}</span><span class="pase-sem">${DIAS[diaSemana(iso)]}</span></div>
  <dl class="pase-datos">${filas.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
</div>`;
}

export function htmlEvento(idx, ev) {
  const mes = idx.mesDe(ev.f);
  const durante = idx.periodosEn(ev.f);
  return `${pase(ev.f, [['Horario', esc(horario(ev))], ['Tipo', `${marca(ev.c)}${esc(idx.cat.get(ev.c).nombre)}`]])}
<h2 class="hoja-titulo" id="hoja-t">${esc(ev.t)}</h2>
<p class="hoja-fecha">${fechaLarga(ev.f)} de ${idx.datos.anio}</p>
${durante.length ? `<p class="hoja-durante">Durante ${durante.map((p) => `<button class="tag p-${p.c} t-${p.tipo}" data-periodo="${p.id}">${esc(p.t)}</button>`).join(' ')}</p>` : ''}
<p class="hoja-cargo">Mes a cargo de ${esc(mes.encargados)}</p>
<div class="hoja-acciones">
  <button class="btn btn-pri" data-accion="ics-evento" data-id="${ev.id}">${ico('calendar-plus')}Agregar a mi calendario</button>
  <button class="btn btn-sec" data-accion="compartir" data-id="${ev.id}">${ico('share-network')}Compartir</button>
</div>
<p class="hoja-sus">¿Quieres todos los eventos en tu teléfono? <button class="enlace" data-accion="suscribir">Suscríbete al calendario</button></p>`;
}

export function htmlPeriodo(idx, p) {
  const dias = diasEntre(p.ini, p.fin) + 1;
  const nota = { libre: 'Semana sin actividades regulares.', ayuno: 'Cuarenta días de ayuno de la iglesia.' }[p.tipo] || '';
  return `${pase(p.ini, [['Hasta', fechaLarga(p.fin)], ['Duración', `${dias} días`]])}
<h2 class="hoja-titulo" id="hoja-t">${esc(p.t)}</h2>
<p class="hoja-fecha">${rangoTexto(p.ini, p.fin)} de ${idx.datos.anio}</p>
${nota ? `<p class="hoja-nota">${nota}</p>` : ''}
<div class="hoja-acciones">
  <button class="btn btn-pri" data-accion="ics-periodo" data-id="${p.id}">${ico('calendar-plus')}Agregar a mi calendario</button>
  <button class="btn btn-sec" data-accion="compartir" data-id="${p.id}">${ico('share-network')}Compartir</button>
</div>`;
}

export function htmlDia(idx, iso) {
  const evs = idx.porFecha.get(iso) || [];
  const durante = idx.periodosEn(iso);
  return `<h2 class="hoja-titulo" id="hoja-t">${fechaLarga(iso).replace(/^./, (c) => c.toUpperCase())}</h2>
${durante.length ? `<p class="hoja-durante">Durante ${durante.map((p) => `<button class="tag p-${p.c} t-${p.tipo}" data-periodo="${p.id}">${esc(p.t)}</button>`).join(' ')}</p>` : ''}
<ul class="hoja-lista">${evs.map((e, n) => `<li style="--n:${n}"><button class="evento" data-evento="${e.id}">${marca(e.c)}<span class="evento-t">${esc(e.t)}</span><span class="evento-h">${horario(e)}</span>${ico('caret-right', 'ico ico-fin')}</button></li>`).join('')}</ul>`;
}

// ---------- Búsqueda ----------
export const normalizar = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function buscar(idx, consulta) {
  const q = normalizar(consulta.trim());
  if (q.length < 2) return [];
  const palabras = q.split(/\s+/);
  const calza = (t) => { const n = normalizar(t); return palabras.every((p) => n.includes(p)); };
  const res = idx.datos.periodos.filter((p) => calza(p.t)).map((p) => ({ tipo: 'periodo', f: p.ini, x: p }))
    .concat(idx.datos.eventos.filter((e) => calza(e.t)).map((e) => ({ tipo: 'evento', f: e.f, x: e })));
  return res.sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
}

export function htmlResultados(idx, consulta) {
  const res = buscar(idx, consulta);
  if (normalizar(consulta.trim()).length < 2) return '';
  if (!res.length) return `<p class="busca-vacio">No encontré «${esc(consulta.trim())}». Prueba con otra palabra, por ejemplo «retiro» o «culto».</p>`;
  let mesActual = 0;
  const out = [`<p class="busca-n" role="status">${res.length} ${res.length === 1 ? 'resultado' : 'resultados'}</p><ol class="busca-lista">`];
  for (const r of res) {
    const { m, d } = partes(r.f);
    if (m !== mesActual) { mesActual = m; out.push(`<li class="busca-mes" aria-hidden="true">${idx.datos.meses[m - 1].nombre}</li>`); }
    const fecha = `<span class="busca-f"><span class="busca-d">${d}</span> ${DIAS_CORTO[diaSemana(r.f)]}</span>`;
    out.push(r.tipo === 'evento'
      ? `<li><button class="resultado" data-evento="${r.x.id}">${fecha}${marca(r.x.c)}<span class="evento-t">${esc(r.x.t)}</span></button></li>`
      : `<li><button class="resultado" data-periodo="${r.x.id}">${fecha}${marca(r.x.c)}<span class="evento-t">${esc(r.x.t)} <span class="busca-r">${rangoTexto(r.x.ini, r.x.fin)}</span></span></button></li>`);
  }
  out.push('</ol>');
  return out.join('');
}

// ---------- Selector de meses ----------
export function htmlSelector(idx, mesActual) {
  return `<ol class="selector">${idx.datos.meses.map((mes) => {
    const n = idx.eventosDelMes(mes.n).length;
    return `<li><button class="sel-mes" data-mes="${mes.n}" aria-current="${mes.n === mesActual ? 'true' : 'false'}"><span class="sel-n">${esc(mes.nombre)}</span><span class="sel-c">${n} eventos</span></button></li>`;
  }).join('')}</ol>`;
}

// ---------- Suscripción al calendario (iPhone, Android y computadora) ----------
const tecla = (t) => `<strong class="tecla">${t}</strong>`;
const pasos = (lista) => `<ol class="pasos">${lista.map((p, i) => `<li><span class="paso-n" aria-hidden="true">${i + 1}</span><p>${p}</p></li>`).join('')}</ol>`;
const mas = (titulo, cuerpo) => `<details class="sus-mas"><summary>${titulo}${ico('caret-right', 'ico sus-flecha')}</summary><div class="sus-mas-cuerpo">${cuerpo}</div></details>`;
const copiar = (sus) => `<div class="sus-direccion"><code>${esc(sus.ics)}</code><button class="btn btn-sec sus-copiar" data-accion="copiar-ics">${ico('copy')}<span>Copiar dirección</span></button></div>`;

export function htmlSuscripcion(idx, dispositivo = 'computadora') {
  const sus = idx.datos.suscripcion;
  const nombre = 'Programación CCG ' + idx.datos.anio;
  const nombres = { iphone: 'iPhone', android: 'Android', computadora: 'computadora' };
  const pestana = (id, icono, texto) => `<button class="sus-tab" data-sus="${id}" aria-pressed="${dispositivo === id}" aria-controls="sus-${id}">${ico(icono)}<span>${texto}</span></button>`;
  const panel = (id, contenido) => `<section class="sus-panel" id="sus-${id}" aria-label="${nombres[id]}"${dispositivo === id ? '' : ' hidden'}>${contenido}</section>`;

  const iphone = `
  <a class="btn btn-pri sus-boton" href="${esc(sus.webcal)}">${ico('apple-logo')}Suscribirme en el iPhone</a>
  ${pasos([
    `Toca el botón ${tecla('Suscribirme en el iPhone')}.`,
    `El iPhone te pregunta si quieres suscribirte: toca ${tecla('Suscribirse')}.`,
    `Toca ${tecla('Agregar')}, arriba a la derecha. ¡Listo!`,
    `Abre la app ${tecla('Calendario')}: ahí verás los eventos de la iglesia.`,
  ])}
  <p class="sus-nota">Cuando la iglesia cambie algo, el cambio llega solo a tu iPhone (a veces tarda unas horas).</p>
  ${mas('¿No se abrió nada?', `<p>Copia la dirección del calendario:</p>${copiar(sus)}${pasos([
    `Abre la app ${tecla('Calendario')} y toca ${tecla('Calendarios')}, abajo.`,
    `Toca ${tecla('Agregar calendario')} y luego ${tecla('Agregar calendario suscrito')}.`,
    `Pega la dirección y toca ${tecla('Suscribirse')}. Después, ${tecla('Agregar')}.`,
  ])}`)}
  ${mas('Ocultarlo o quitarlo', `<p><b>Para ocultarlo un rato:</b> en ${tecla('Calendario')}, toca ${tecla('Calendarios')} y quita la marca de «${nombre}». Para volver a verlo, márcalo otra vez.</p>
    <p><b>Para quitarlo del todo:</b> en ${tecla('Calendarios')}, toca la ⓘ junto a «${nombre}» y luego ${tecla('Eliminar calendario')}.</p>`)}`;

  const android = `
  <a class="btn btn-pri sus-boton" href="${esc(sus.android)}">${ico('android-logo')}Agregar a mi Google Calendar</a>
  <p class="sus-nota">Google solo permite agregar calendarios desde el navegador, no desde su app. Por eso el botón abre Chrome; después el calendario aparece solo en la app.</p>
  ${pasos([
    `Toca el botón ${tecla('Agregar a mi Google Calendar')}. Se abre Chrome.`,
    `Si te lo pide, entra con tu cuenta de Google (la misma de tu teléfono).`,
    `Toca ${tecla('Agregar')} cuando pregunte si quieres agregar el calendario.`,
    `¿No aparece ${tecla('Agregar')}? Toca ${tecla('⋮')} (arriba a la derecha), marca ${tecla('Sitio para computadoras')} y vuelve a tocar el botón de esta página.`,
    `Abre la app ${tecla('Google Calendar')}: en unos minutos aparece «${nombre}».`,
  ])}
  <p class="sus-nota">Cuando la iglesia cambie algo, el cambio llega solo a tu teléfono.</p>
  ${mas('No lo veo en la app', `<p>En ${tecla('Google Calendar')}, toca ${tecla('☰')} (el menú) y marca «${nombre}».</p>
    <p>Si no aparece en la lista: ${tecla('☰')} → ${tecla('Configuración')} → «${nombre}» → activa ${tecla('Sincronizar')}.</p>
    <p>¿Usas el calendario de Samsung? Si tu cuenta de Google está en el teléfono, también aparece ahí.</p>`)}
  ${mas('Si nada de esto funciona', `<p>Hazlo una sola vez desde una computadora, con la misma cuenta de Google: abre esta página, elige ${tecla('Computadora')} y haz clic en ${tecla('Agregar a Google Calendar')}. El calendario pasa solo a tu teléfono.</p>`)}
  ${mas('Ocultarlo o quitarlo', `<p><b>Para ocultarlo un rato:</b> en ${tecla('Google Calendar')}, toca ${tecla('☰')} y quita la marca de «${nombre}».</p>
    <p><b>Para quitarlo del todo:</b> entra a calendar.google.com en una computadora, toca ${tecla('⋮')} junto a «${nombre}» y elige ${tecla('Anular suscripción')}.</p>`)}
  ${mas('Sin cuenta de Google', `<p>La app ${tecla('ICSx⁵')} agrega el calendario al teléfono sin cuenta de Google (es de pago en Google Play y gratis en F-Droid). Si ya la tienes, este botón la abre con la dirección puesta:</p>
    <a class="btn btn-sec sus-app" href="${esc(sus.icsx5)}">${ico('android-logo')}Abrir en ICSx⁵</a>
    <p>O cópiala y pégala en la app:</p>${copiar(sus)}`)}`;

  const computadora = `
  <a class="btn btn-pri sus-boton" href="${esc(sus.google)}" target="_blank" rel="noopener">${ico('desktop')}Agregar a Google Calendar</a>
  ${pasos([
    `Haz clic en ${tecla('Agregar a Google Calendar')} y entra con tu cuenta de Google si te lo pide.`,
    `Haz clic en ${tecla('Agregar')}. Si usas la misma cuenta en tu teléfono, el calendario aparece también ahí.`,
  ])}
  ${mas('Outlook, Mac u otro calendario', `<p>Copia la dirección del calendario:</p>${copiar(sus)}
    <p><b>Outlook:</b> ${tecla('Agregar calendario')} → ${tecla('Suscribirse desde la web')} → pega la dirección.</p>
    <p><b>Mac (app Calendario):</b> ${tecla('Archivo')} → ${tecla('Nueva suscripción a calendario')} → pega la dirección.</p>`)}`;

  return `<h2 class="hoja-titulo" id="hoja-t">El calendario en tu teléfono</h2>
<p class="sus-lead">Te suscribes una sola vez y los cambios llegan solos. Lo puedes ocultar o quitar cuando quieras.</p>
<div class="sus-tabs" role="group" aria-label="Elige tu dispositivo">${pestana('iphone', 'apple-logo', 'iPhone')}${pestana('android', 'android-logo', 'Android')}${pestana('computadora', 'desktop', 'Computadora')}</div>
${panel('iphone', iphone)}${panel('android', android)}${panel('computadora', computadora)}
<p class="sus-horas">Las horas que verás en tu calendario son de referencia: los horarios reales están por confirmar.</p>
<button class="btn btn-sec sus-compartir" data-accion="compartir-guia">${ico('share-network')}Enviar esta guía a alguien</button>`;
}
