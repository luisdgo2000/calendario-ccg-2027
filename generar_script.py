#!/usr/bin/env python3
"""Genera apps-script/CalendarioCCG2027.gs a partir de PROGRAMACION_CCG_2027.md.

El Markdown es la fuente única. Este script:
  1. lee la configuración, los eventos de varios días y los eventos por día;
  2. valida (fecha real, día de la semana correcto, mes correcto, sin duplicados,
     marcadores válidos, rangos bien formados);
  3. escribe el .gs con los datos incrustados.

Uso:  python3 generar_script.py        (solo stdlib, Python 3.9+)
"""
import datetime as dt
import json
import pathlib
import re
import sys

RAIZ = pathlib.Path(__file__).resolve().parent
MD = RAIZ / "PROGRAMACION_CCG_2027.md"
SALIDA = RAIZ / "apps-script" / "CalendarioCCG2027.gs"

DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"]  # date.weekday(): 0 = lunes
MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio",
         "Agosto", "Setiembre", "Octubre", "Noviembre", "Diciembre"]
CLAVES_CONFIG = {"YEAR", "CALENDAR_NAME", "GOOGLE_CALENDAR_ID", "TIMEZONE", "HORA_INICIO_ENTRE_SEMANA",
                 "HORA_INICIO_FIN_DE_SEMANA", "DURACION_MINUTOS"}
SEPARADOR = " · "
RE_MARCADOR = re.compile(r"^(.*?)\s*\[(todo el día|\d{1,2}:\d{2})\]$")
RE_MES = re.compile(r"^### (\w+) (\d{4}) · Mes a cargo de (.+)$")

errores = []


def error(linea, msg):
    errores.append("línea %d: %s" % (linea, msg))


def celdas(linea):
    return [c.strip() for c in linea.strip().strip("|").split("|")]


def es_fila_datos(linea):
    return linea.startswith("|") and not re.match(r"^\|\s*-", linea)


def fecha(texto, n):
    try:
        return dt.date.fromisoformat(texto)
    except ValueError:
        error(n, "fecha inválida: %r" % texto)
        return None


def leer():
    config, rangos, dias, encargados = {}, [], [], {}
    seccion, mes_actual = None, None
    for n, linea in enumerate(MD.read_text(encoding="utf-8").splitlines(), 1):
        if linea.startswith("## "):
            seccion = linea[3:5]
            mes_actual = None
            continue
        m = RE_MES.match(linea)
        if m and seccion == "4.":
            nombre, anio, quien = m.groups()
            if nombre not in MESES:
                error(n, "mes desconocido: %s" % nombre)
                continue
            mes_actual = MESES.index(nombre) + 1
            encargados[mes_actual] = quien.strip()
            continue
        if not es_fila_datos(linea):
            continue
        c = celdas(linea)
        if c[0] in ("Clave", "Inicio", "Fecha", "#"):
            continue  # encabezado de tabla

        if seccion == "1.":
            clave, valor = c[0].strip("`"), c[1].strip("`")
            if clave in CLAVES_CONFIG:
                config[clave] = valor

        elif seccion == "3.":
            ini, fin = fecha(c[0], n), fecha(c[1], n)
            if ini and fin:
                if fin <= ini:
                    error(n, "el rango debe durar 2 días o más (%s → %s)" % (ini, fin))
                rangos.append({"inicio": ini, "fin": fin, "t": c[2], "linea": n})

        elif seccion == "4.":
            if mes_actual is None:
                error(n, "fila de eventos fuera de un mes")
                continue
            f = fecha(c[0], n)
            if not f:
                continue
            if f.month != mes_actual:
                error(n, "%s está bajo el mes %s" % (f, MESES[mes_actual - 1]))
            if DIAS[f.weekday()] != c[1]:
                error(n, "%s es %s, no %s" % (f, DIAS[f.weekday()], c[1]))
            items = []
            for crudo in c[2].split(SEPARADOR):
                crudo = crudo.strip()
                if not crudo:
                    error(n, "actividad vacía (¿separador repetido?)")
                    continue
                mm = RE_MARCADOR.match(crudo)
                if "[" in crudo and not mm:
                    error(n, "marcador no reconocido en %r" % crudo)
                    continue
                if not mm:
                    items.append(crudo)
                elif mm.group(2) == "todo el día":
                    items.append({"t": mm.group(1), "todoElDia": True})
                else:
                    h, mi = map(int, mm.group(2).split(":"))
                    if not (0 <= h < 24 and 0 <= mi < 60):
                        error(n, "hora inválida en %r" % crudo)
                    items.append({"t": mm.group(1), "hora": "%02d:%02d" % (h, mi)})
            dias.append({"fecha": f, "items": items, "linea": n})
    return config, rangos, dias, encargados


def validar(config, rangos, dias, encargados):
    faltan = CLAVES_CONFIG - set(config)
    if faltan:
        error(0, "faltan claves de configuración: %s" % ", ".join(sorted(faltan)))
        return
    anio = int(config["YEAR"])
    for k in ("HORA_INICIO_ENTRE_SEMANA", "HORA_INICIO_FIN_DE_SEMANA", "DURACION_MINUTOS"):
        if not config[k].isdigit():
            error(0, "%s debe ser un número entero" % k)
    vistos = set()
    for d in dias:
        if d["fecha"].year != anio:
            error(d["linea"], "%s no es del año %d" % (d["fecha"], anio))
        if d["fecha"] in vistos:
            error(d["linea"], "fecha repetida: %s" % d["fecha"])
        vistos.add(d["fecha"])
    for r in rangos:
        if r["inicio"].year != anio or r["fin"].year != anio:
            error(r["linea"], "rango fuera del año %d" % anio)
    if sorted(encargados) != list(range(1, 13)):
        error(0, "faltan meses en la sección 4: %s" % sorted(set(range(1, 13)) - set(encargados)))


def js(valor):
    return json.dumps(valor, ensure_ascii=False)


def generar(config, rangos, dias, encargados):
    filas_dias = ",\n".join(
        "    [%s, %s]" % (js(d["fecha"].isoformat()), js(d["items"])) for d in dias)
    filas_rangos = ",\n".join(
        "    [%s, %s, %s]" % (js(r["inicio"].isoformat()), js(r["fin"].isoformat()), js(r["t"]))
        for r in sorted(rangos, key=lambda r: (r["inicio"], r["fin"])))
    filas_enc = ",\n".join("    %d: %s" % (m, js(q)) for m, q in sorted(encargados.items()))
    reemplazos = {
        "__YEAR__": config["YEAR"],
        "__CALENDAR_NAME__": js(config["CALENDAR_NAME"]),
        "__TIMEZONE__": js(config["TIMEZONE"]),
        "__HORA_ES__": config["HORA_INICIO_ENTRE_SEMANA"],
        "__HORA_FS__": config["HORA_INICIO_FIN_DE_SEMANA"],
        "__DURACION__": config["DURACION_MINUTOS"],
        "__EVENTOS_POR_DIA__": filas_dias,
        "__EVENTOS_VARIOS_DIAS__": filas_rangos,
        "__ENCARGADOS__": filas_enc,
    }
    texto = PLANTILLA
    for k, v in reemplazos.items():
        texto = texto.replace(k, v)
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(texto, encoding="utf-8")


PLANTILLA = r"""/************************************************************
 * PROGRAMACIÓN CCG __YEAR__ → Google Calendar
 *
 * ARCHIVO GENERADO por generar_script.py desde PROGRAMACION_CCG___YEAR__.md.
 * Para cambiar fechas, eventos u horas: edita el Markdown y vuelve a generar.
 *
 * Puede vivir en el mismo proyecto que el script de otro año: todo está dentro
 * del objeto CCG__YEAR__ y solo estas 3 funciones son globales.
 *
 *   vistaPreviaCCG__YEAR__()     → solo lista en el registro lo que se crearía.
 *   crearCalendarioCCG__YEAR__() → crea el calendario (si falta) y los eventos.
 *                              No duplica: se puede ejecutar varias veces.
 *   sincronizarCCG__YEAR__()     → deja el calendario igual al Markdown: crea lo nuevo, borra lo
 *                              que ya no está y actualiza descripciones. Es la que se usa para
 *                              cada cambio: los suscritos lo reciben solos.
 *   borrarEventosCCG__YEAR__()   → borra SOLO los eventos creados por este script.
 ************************************************************/

function vistaPreviaCCG__YEAR__() { CCG__YEAR__.vistaPrevia(); }
function crearCalendarioCCG__YEAR__() { CCG__YEAR__.crear(); }
function sincronizarCCG__YEAR__() { CCG__YEAR__.sincronizar(); }
function borrarEventosCCG__YEAR__() { CCG__YEAR__.borrar(); }

const CCG__YEAR__ = (function () {

  /************************************
   * CONFIGURACIÓN BÁSICA
   ************************************/
  const YEAR = __YEAR__;
  const CALENDAR_NAME = __CALENDAR_NAME__;
  const TIMEZONE = __TIMEZONE__;
  const HORA_INICIO_ENTRE_SEMANA = __HORA_ES__;   // lunes a viernes (noche)
  const HORA_INICIO_FIN_DE_SEMANA = __HORA_FS__;  // sábado y domingo
  const DURACION_MINUTOS = __DURACION__;          // cada bloque; el siguiente empieza donde terminó

  // Duraciones distintas por evento (el título empieza con la clave), en minutos.
  // Ejemplo: descomenta la línea para volver al culto de oración de 7 a 9 p.m. de 2026.
  const DURACIONES_ESPECIALES = {
    // 'Culto de Oración': 120,
  };

  // Color de los eventos de todo el día y de varios días (el título empieza con la clave).
  const COLORES = {
    'Feriado': CalendarApp.EventColor.RED,
    'Semana libre': CalendarApp.EventColor.GRAY,
    'Semana de Oración': CalendarApp.EventColor.MAUVE,
    'Semana Santa': CalendarApp.EventColor.PALE_BLUE,
    'Semana de la Familia': CalendarApp.EventColor.PALE_GREEN,
    '40 días de Ayuno': CalendarApp.EventColor.YELLOW,
  };

  const ETIQUETA = 'ccg' + YEAR;      // marca los eventos que crea este script
  const PAUSA_MS = 150;               // pausa entre escrituras para no saturar Calendar
  const LIMITE_MS = 5 * 60 * 1000;    // se detiene antes del límite de 6 min de Apps Script

  /************************************
   * DATOS (generados desde el Markdown)
   * Un evento es un texto (bloque encadenado), {t, hora} (hora fija del PDF)
   * o {t, todoElDia: true}.
   ************************************/
  const EVENTOS_POR_DIA = [
__EVENTOS_POR_DIA__
  ];

  // [inicio, fin (inclusive), título]: eventos de todo el día que duran varios días.
  const EVENTOS_VARIOS_DIAS = [
__EVENTOS_VARIOS_DIAS__
  ];

  const ENCARGADOS_MES = {
__ENCARGADOS__
  };

  /************************************
   * ACCIONES
   ************************************/
  function vistaPrevia() {
    revisarZonaHoraria_();
    const plan = planificar_();
    plan.forEach(function (e) { Logger.log(describir_(e)); });
    Logger.log('Vista previa: ' + plan.length + ' eventos. No se creó nada.');
  }

  function crear() {
    revisarZonaHoraria_();
    const inicioReloj = Date.now();
    const calendar = getOrCreateCalendar_(CALENDAR_NAME);
    const existentes = cargarExistentes_(calendar);
    const plan = planificar_();
    let creados = 0, omitidos = 0;

    for (let i = 0; i < plan.length; i++) {
      if (Date.now() - inicioReloj > LIMITE_MS) {
        Logger.log('Pausa por tiempo: ' + creados + ' creados en esta corrida, faltan ' +
                   (plan.length - i) + '. Vuelve a ejecutar crearCalendarioCCG' + YEAR + ' para continuar.');
        return;
      }
      const e = plan[i];
      if (existentes.has(e.clave)) { omitidos++; continue; }

      crearEvento_(calendar, e);
      existentes.add(e.clave);
      creados++;
      Utilities.sleep(PAUSA_MS);
    }
    Logger.log('Listo. Creados: ' + creados + '. Ya existían: ' + omitidos +
               '. Total del plan: ' + plan.length + ' en "' + CALENDAR_NAME + '".');
  }

  // Deja el calendario igual al plan del Markdown sin rehacerlo todo: solo toca lo que cambió.
  // Nunca toca eventos agregados a mano (no llevan la etiqueta del script).
  function sincronizar() {
    revisarZonaHoraria_();
    const inicioReloj = Date.now();
    const calendar = getOrCreateCalendar_(CALENDAR_NAME);
    const plan = planificar_();
    const porClave = new Map(plan.map(function (e) { return [e.clave, e]; }));
    const tz = Session.getScriptTimeZone();
    const dia = function (d) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd'); };
    const vistos = new Set();
    let borrados = 0, actualizados = 0, creados = 0;
    const eventos = calendar.getEvents(new Date(YEAR, 0, 1), new Date(YEAR + 1, 0, 1));
    for (let i = 0; i < eventos.length; i++) {
      if (Date.now() - inicioReloj > LIMITE_MS) {
        Logger.log('Pausa por tiempo. Vuelve a ejecutar sincronizarCCG' + YEAR + ' para terminar (sigue donde quedó).');
        return;
      }
      const ev = eventos[i];
      if (!ev.getTag(ETIQUETA)) continue;
      const todo = ev.isAllDayEvent();
      const clave = todo ? clave_(ev.getTitle(), true, ev.getAllDayStartDate()) : clave_(ev.getTitle(), false, ev.getStartTime());
      const e = porClave.get(clave);
      const finDistinto = e && (e.todoElDia
        ? dia(ev.getAllDayEndDate()) !== dia(e.finExclusivo || new Date(e.inicio.getFullYear(), e.inicio.getMonth(), e.inicio.getDate() + 1))
        : ev.getEndTime().getTime() !== e.fin.getTime());
      if (!e || vistos.has(clave) || (e.todoElDia && finDistinto)) {
        ev.deleteEvent(); borrados++; Utilities.sleep(PAUSA_MS); continue;   // ya no está, está repetido o cambió de días
      }
      vistos.add(clave);
      let cambio = false;
      if (finDistinto) { ev.setTime(e.inicio, e.fin); cambio = true; }
      if ((ev.getDescription() || '') !== e.descripcion) { ev.setDescription(e.descripcion); cambio = true; }
      if (cambio) { actualizados++; Utilities.sleep(PAUSA_MS); }
    }
    for (let i = 0; i < plan.length; i++) {
      if (vistos.has(plan[i].clave)) continue;
      if (Date.now() - inicioReloj > LIMITE_MS) {
        Logger.log('Pausa por tiempo. Vuelve a ejecutar sincronizarCCG' + YEAR + ' para terminar (sigue donde quedó).');
        return;
      }
      crearEvento_(calendar, plan[i]); creados++; Utilities.sleep(PAUSA_MS);
    }
    Logger.log('Sincronizado. Creados: ' + creados + '. Actualizados: ' + actualizados + '. Borrados: ' + borrados +
               '. Total del plan: ' + plan.length + '. Los suscritos verán los cambios solos.');
  }

  function crearEvento_(calendar, e) {
    let ev;
    if (e.todoElDia && e.finExclusivo) ev = calendar.createAllDayEvent(e.titulo, e.inicio, e.finExclusivo, { description: e.descripcion });
    else if (e.todoElDia) ev = calendar.createAllDayEvent(e.titulo, e.inicio, { description: e.descripcion });
    else ev = calendar.createEvent(e.titulo, e.inicio, e.fin, { description: e.descripcion });
    ev.setTag(ETIQUETA, '1');
    if (e.color) ev.setColor(e.color);
    return ev;
  }

  function borrar() {
    const cals = CalendarApp.getCalendarsByName(CALENDAR_NAME);
    if (!cals || cals.length === 0) { Logger.log('No existe el calendario "' + CALENDAR_NAME + '".'); return; }
    const inicioReloj = Date.now();
    const events = cals[0].getEvents(new Date(YEAR, 0, 1), new Date(YEAR + 1, 0, 1));
    let borrados = 0;
    for (let i = 0; i < events.length; i++) {
      if (Date.now() - inicioReloj > LIMITE_MS) {
        Logger.log('Pausa por tiempo: ' + borrados + ' borrados. Vuelve a ejecutar borrarEventosCCG' + YEAR + '.');
        return;
      }
      if (events[i].getTag(ETIQUETA)) {
        events[i].deleteEvent();
        borrados++;
        Utilities.sleep(PAUSA_MS);
      }
    }
    Logger.log('Borrados ' + borrados + ' eventos creados por el script (los demás no se tocaron).');
  }

  /************************************
   * PLANIFICACIÓN (sin tocar Calendar)
   ************************************/
  function planificar_() {
    const plan = [];

    EVENTOS_VARIOS_DIAS.forEach(function (r) {
      const inicio = fechaLocal_(r[0]);
      const fin = fechaLocal_(r[1]);
      plan.push({
        titulo: r[2], todoElDia: true, inicio: inicio,
        finExclusivo: new Date(fin.getFullYear(), fin.getMonth(), fin.getDate() + 1),
        etiquetaFecha: r[0] + ' → ' + r[1],
        descripcion: descripcion_(r[0]), color: colorDe_(r[2]),
        clave: clave_(r[2], true, inicio)
      });
    });

    EVENTOS_POR_DIA.forEach(function (d) {
      planificarDia_(d[0], d[1]).forEach(function (e) { plan.push(e); });
    });
    return plan;
  }

  function planificarDia_(fecha, items) {
    const dow = fechaLocal_(fecha).getDay();             // 0 = domingo, 6 = sábado
    const base = (dow === 0 || dow === 6) ? HORA_INICIO_FIN_DE_SEMANA : HORA_INICIO_ENTRE_SEMANA;
    const fijos = items
      .filter(function (it) { return typeof it === 'object' && it.hora; })
      .map(function (it) { const m = aMinutos_(it.hora); return [m, m + duracionDe_(it.t)]; });

    let cursor = base * 60;
    const out = [];
    // Quien se suscriba verá estos bloques como horas: la descripción aclara que son de referencia.
    const notaHora = (dow === 0 || dow === 6)
      ? 'Hora por confirmar (la hora que ves es de referencia). '
      : 'Hora por confirmar: actividad de noche (la hora que ves es de referencia). ';
    items.forEach(function (it) {
      const titulo = typeof it === 'string' ? it : it.t;
      if (typeof it === 'object' && it.todoElDia) {
        const inicio = fechaLocal_(fecha);
        out.push({ titulo: titulo, todoElDia: true, inicio: inicio, etiquetaFecha: fecha,
                   descripcion: descripcion_(fecha), color: colorDe_(titulo),
                   clave: clave_(titulo, true, inicio) });
        return;
      }
      let ini, fin;
      if (typeof it === 'object' && it.hora) {
        ini = aMinutos_(it.hora);
        fin = ini + duracionDe_(titulo);
      } else {
        const dur = duracionDe_(titulo);
        let movido = true;
        while (movido) {                                  // salta los bloques de hora fija
          movido = false;
          fijos.forEach(function (f) {
            if (cursor < f[1] && cursor + dur > f[0]) { cursor = f[1]; movido = true; }
          });
        }
        ini = cursor;
        fin = cursor + dur;
        cursor = fin;
      }
      const inicio = fechaHora_(fecha, ini);
      out.push({ titulo: titulo, todoElDia: false, inicio: inicio, fin: fechaHora_(fecha, fin),
                 etiquetaFecha: fecha + ' ' + hhmm_(ini) + '–' + hhmm_(fin),
                 descripcion: (typeof it === 'object' && it.hora ? '' : notaHora) + descripcion_(fecha), clave: clave_(titulo, false, inicio) });
    });
    return out;
  }

  /************************************
   * HELPERS
   ************************************/
  function getOrCreateCalendar_(name) {
    const cals = CalendarApp.getCalendarsByName(name);
    if (cals && cals.length > 0) return cals[0];
    return CalendarApp.createCalendar(name, { timeZone: TIMEZONE });
  }

  // Una sola lectura del año entero para saber qué ya existe (mismo título + mismo inicio).
  function cargarExistentes_(calendar) {
    const set = new Set();
    calendar.getEvents(new Date(YEAR, 0, 1), new Date(YEAR + 1, 0, 1)).forEach(function (ev) {
      if (ev.isAllDayEvent()) set.add(clave_(ev.getTitle(), true, ev.getAllDayStartDate()));
      else set.add(clave_(ev.getTitle(), false, ev.getStartTime()));
    });
    return set;
  }

  function clave_(titulo, todoElDia, inicio) {
    return todoElDia
      ? titulo + '|D|' + Utilities.formatDate(inicio, Session.getScriptTimeZone(), 'yyyy-MM-dd')
      : titulo + '|T|' + inicio.getTime();
  }

  // Medianoche local del script: CalendarApp solo usa el día en los eventos de todo el día.
  function fechaLocal_(iso) {
    const p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  // Hora exacta en la zona TIMEZONE, sin importar la zona del proyecto.
  function fechaHora_(iso, minutos) {
    return Utilities.parseDate(iso + ' ' + hhmm_(minutos), TIMEZONE, 'yyyy-MM-dd HH:mm');
  }

  function aMinutos_(hhmm) {
    const p = hhmm.split(':').map(Number);
    return p[0] * 60 + p[1];
  }

  function hhmm_(minutos) {
    return String(Math.floor(minutos / 60)).padStart(2, '0') + ':' + String(minutos % 60).padStart(2, '0');
  }

  function duracionDe_(titulo) {
    const k = Object.keys(DURACIONES_ESPECIALES).find(function (k) { return titulo.indexOf(k) === 0; });
    return k ? DURACIONES_ESPECIALES[k] : DURACION_MINUTOS;
  }

  function colorDe_(titulo) {
    const k = Object.keys(COLORES).find(function (k) { return titulo.indexOf(k) === 0; });
    return k ? COLORES[k] : null;
  }

  function descripcion_(iso) {
    const mes = Number(iso.split('-')[1]);
    return 'Programación CCG ' + YEAR + ' · Mes a cargo de ' + ENCARGADOS_MES[mes];
  }

  function describir_(e) {
    return (e.todoElDia ? '[todo el día] ' : '') + e.etiquetaFecha + '  ' + e.titulo;
  }

  function revisarZonaHoraria_() {
    const tz = Session.getScriptTimeZone();
    if (tz !== TIMEZONE) {
      Logger.log('AVISO: la zona horaria del proyecto es ' + tz + ' y la programación usa ' + TIMEZONE +
                 '. Cámbiala en Configuración del proyecto para que los eventos de todo el día caigan en su fecha.');
    }
  }

  return { vistaPrevia: vistaPrevia, crear: crear, sincronizar: sincronizar, borrar: borrar };
})();
"""


def main():
    config, rangos, dias, encargados = leer()
    validar(config, rangos, dias, encargados)
    if errores:
        print("No se generó el script. Corrige el Markdown:")
        for e in errores:
            print("  -", e)
        sys.exit(1)
    generar(config, rangos, dias, encargados)

    items = [it for d in dias for it in d["items"]]
    todo_dia = sum(1 for it in items if isinstance(it, dict) and it.get("todoElDia"))
    fijos = sum(1 for it in items if isinstance(it, dict) and it.get("hora"))
    print("OK → %s" % SALIDA.relative_to(RAIZ))
    print("  días con actividades:      %d" % len(dias))
    print("  eventos encadenados:       %d" % (len(items) - todo_dia - fijos))
    print("  eventos con hora fija:     %d" % fijos)
    print("  eventos de todo el día:    %d" % todo_dia)
    print("  eventos de varios días:    %d" % len(rangos))
    print("  TOTAL a crear:             %d" % (len(items) + len(rangos)))


if __name__ == "__main__":
    main()
