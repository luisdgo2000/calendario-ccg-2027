// Archivos .ics (iCalendar, RFC 5545) para guardar eventos en el calendario del teléfono.
import { horario, sumarDias } from './render.js';

const ZONA = 'America/Costa_Rica';
const VTIMEZONE = [
  'BEGIN:VTIMEZONE', `TZID:${ZONA}`, 'BEGIN:STANDARD', 'DTSTART:19700101T000000',
  'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'END:STANDARD', 'END:VTIMEZONE',
];

const texto = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const fechaIcs = (iso) => iso.replace(/-/g, '');

// Parte las líneas a 75 octetos sin cortar un carácter UTF-8 por la mitad.
function plegar(linea) {
  const enc = new TextEncoder();
  if (enc.encode(linea).length <= 75) return linea;
  const out = [];
  let actual = '', tam = 0, limite = 75;
  for (const ch of linea) {
    const n = enc.encode(ch).length;
    if (tam + n > limite) { out.push(actual); actual = ' '; tam = 1; limite = 75; }
    actual += ch; tam += n;
  }
  out.push(actual);
  return out.join('\r\n');
}

function vevento({ uid, titulo, ini, fin, hora, descripcion, sello }) {
  const l = ['BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${sello}`];
  if (hora) {
    const [h, m] = hora.split(':');
    const hf = String(Number(h) + 1).padStart(2, '0');
    l.push(`DTSTART;TZID=${ZONA}:${fechaIcs(ini)}T${h}${m}00`, `DTEND;TZID=${ZONA}:${fechaIcs(ini)}T${hf}${m}00`);
  } else {
    l.push(`DTSTART;VALUE=DATE:${fechaIcs(ini)}`, `DTEND;VALUE=DATE:${fechaIcs(sumarDias(fin, 1))}`, 'TRANSP:TRANSPARENT');
  }
  l.push(`SUMMARY:${texto(titulo)}`, `DESCRIPTION:${texto(descripcion)}`, 'END:VEVENT');
  return l;
}

function envolver(vevents, nombre) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CCG//Programacion 2027//ES', 'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH', `X-WR-CALNAME:${texto(nombre)}`, `X-WR-TIMEZONE:${ZONA}`, ...VTIMEZONE, ...vevents.flat(), 'END:VCALENDAR']
    .map(plegar).join('\r\n') + '\r\n';
}

const sello = () => new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

function veventoDe(idx, x, s) {
  const anio = idx.datos.anio;
  if (x.ini) { // periodo
    return vevento({ uid: `${x.id}-${x.ini}@ccg${anio}`, titulo: x.t, ini: x.ini, fin: x.fin, sello: s,
      descripcion: `Programación CCG ${anio}.` });
  }
  const mes = idx.mesDe(x.f);
  return vevento({ uid: `${x.id}@ccg${anio}`, titulo: x.t, ini: x.f, fin: x.f, hora: x.h, sello: s,
    descripcion: `${horario(x)}. Programación CCG ${anio}. Mes a cargo de ${mes.encargados}.` });
}

export function icsDe(idx, x) {
  return envolver([veventoDe(idx, x, sello())], `Programación CCG ${idx.datos.anio}`);
}

export function icsAnio(idx) {
  const s = sello();
  const todos = idx.datos.periodos.map((p) => veventoDe(idx, p, s)).concat(idx.datos.eventos.map((e) => veventoDe(idx, e, s)));
  return envolver(todos, `Programación CCG ${idx.datos.anio}`);
}
