// Pruebas del Apps Script (apps-script/CalendarioCCG2027.gs) contra un Google Calendar simulado.
// Uso: node pruebas/apps-script.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

process.env.TZ = 'America/Costa_Rica';
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const GS = path.resolve(AQUI, '..', '..', 'apps-script', 'CalendarioCCG2027.gs');
const fuente = await fs.readFile(GS, 'utf8');

// ---------- Google Calendar simulado (compartido entre corridas, como el real) ----------
const calendarios = [];
const nuevoEvento = (titulo, ini, fin, todo, desc) => {
  const tags = {}; let d = desc || '', s = ini, f = fin, vivo = true;
  return { tags, get vivo() { return vivo; },
    setTag(k, v) { tags[k] = v; }, getTag(k) { return tags[k] || null; }, setColor() {},
    isAllDayEvent: () => todo, getAllDayStartDate: () => s, getAllDayEndDate: () => f,
    getStartTime: () => s, getEndTime: () => f, getTitle: () => titulo,
    getDescription: () => d, setDescription(x) { d = x; }, setTime(a, b) { s = a; f = b; }, deleteEvent() { vivo = false; } };
};
const CalendarApp = {
  EventColor: { RED: '11', GRAY: '8', MAUVE: '3', PALE_BLUE: '1', PALE_GREEN: '2', YELLOW: '5' },
  getCalendarsByName: (n) => calendarios.filter((c) => c.nombre === n),
  createCalendar(nombre) {
    const eventos = [];
    const c = { nombre, eventos,
      getEvents: (a, b) => eventos.filter((e) => e.vivo && e.getStartTime() < b && e.getEndTime() >= a),
      createEvent(t, i, f, o) { const e = nuevoEvento(t, i, f, false, o && o.description); eventos.push(e); return e; },
      createAllDayEvent(t, i, x, o) {
        const fin = x instanceof Date ? x : new Date(i.getFullYear(), i.getMonth(), i.getDate() + 1);
        const e = nuevoEvento(t, i, fin, true, (x instanceof Date ? o : x) && (x instanceof Date ? o : x).description); eventos.push(e); return e;
      } };
    calendarios.push(c); return c;
  },
};
const registro = [];
const Utilities = {
  sleep() {},
  parseDate(str) { const m = str.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/); return new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4] + 6, +m[5])); },
  formatDate(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; },
};
function correr(codigo, funcion) {
  const ctx = { CalendarApp, Utilities, Session: { getScriptTimeZone: () => 'America/Costa_Rica' }, Logger: { log: (s) => registro.push(String(s)) }, Date, Set, Map, Object, String, Number, Math, JSON };
  vm.createContext(ctx);
  vm.runInContext(codigo, ctx);
  vm.runInContext(`${funcion}()`, ctx);
  return registro[registro.length - 1];
}
const vivos = () => calendarios[0].eventos.filter((e) => e.vivo);
const res = [];
const ok = (nombre, cond, detalle = '') => { res.push(!!cond); console.log(`${cond ? 'OK ' : 'FALLA'}  ${nombre}${detalle ? ` (${detalle})` : ''}`); };
const num = (msg, k) => Number((msg.match(new RegExp(`${k}: (\\d+)`)) || [])[1]);

// 1) Primera carga
const r1 = correr(fuente, 'crearCalendarioCCG2027');
ok('La primera carga crea los 353 eventos', vivos().length === 353, r1);
const manual = calendarios[0].createEvent('Evento agregado a mano', new Date(Date.UTC(2027, 0, 5, 2)), new Date(Date.UTC(2027, 0, 5, 3)));

// 2) Una carga hecha con el script anterior: descripciones sin «Hora por confirmar»
vivos().forEach((e) => e.setDescription(e.getDescription().replace(/^Hora por confirmar[^.]*\. /, '')));
const r2 = correr(fuente, 'sincronizarCCG2027');
const conNota = vivos().filter((e) => /^Hora por confirmar/.test(e.getDescription())).length;
ok('Sincronizar sobre la carga anterior solo actualiza descripciones', num(r2, 'Creados') === 0 && num(r2, 'Borrados') === 0 && num(r2, 'Actualizados') === conNota, r2);
ok('Los 317 eventos con hora de referencia dicen «Hora por confirmar»; los del culto de 6 p.m. y los de todo el día no', conNota === 317, `${conNota}`);

// 3) Cambios en el Markdown: quitar un evento, renombrar otro y alargar una temporada
const cambiado = fuente
  .replace('["2027-01-03", ["Cena del Señor"]],', '')
  .replace('["2027-01-30", ["Desayuno de Hombres Casados", "Danza"]]', '["2027-01-30", ["Desayuno de Hombres Casados", "Danza (ensayo general)"]]')
  .replace('["2027-03-06", "2027-03-07", "Campamento de Hombres Casados"]', '["2027-03-06", "2027-03-08", "Campamento de Hombres Casados"]');
ok('(control) el script modificado sí cambió', cambiado !== fuente && !cambiado.includes('["2027-01-03", ["Cena del Señor"]]'));
const r3 = correr(cambiado, 'sincronizarCCG2027');
ok('Solo se toca lo que cambió: 3 borrados y 2 creados', num(r3, 'Borrados') === 3 && num(r3, 'Creados') === 2 && num(r3, 'Actualizados') === 0, r3);
ok('El calendario queda con 352 eventos del script', vivos().filter((e) => e.getTag('ccg2027')).length === 352);
const camp = vivos().find((e) => e.getTitle() === 'Campamento de Hombres Casados');
ok('La temporada alargada termina el día nuevo', camp && Utilities.formatDate(camp.getAllDayEndDate()) === '2027-03-09');

// 4) Sin cambios: sincronizar de nuevo no toca nada
const r4 = correr(cambiado, 'sincronizarCCG2027');
ok('Sincronizar dos veces seguidas no cambia nada', num(r4, 'Creados') === 0 && num(r4, 'Borrados') === 0 && num(r4, 'Actualizados') === 0, r4);
ok('Nunca toca eventos agregados a mano', manual.vivo && manual.getTitle() === 'Evento agregado a mano');

console.log(`\n${res.filter(Boolean).length}/${res.length} pruebas del Apps Script pasan.`);
process.exitCode = res.every(Boolean) ? 0 : 1;
