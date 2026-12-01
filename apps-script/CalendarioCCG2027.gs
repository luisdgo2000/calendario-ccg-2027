/************************************************************
 * PROGRAMACIÓN CCG 2027 → Google Calendar
 *
 * ARCHIVO GENERADO por generar_script.py desde PROGRAMACION_CCG_2027.md.
 * Para cambiar fechas, eventos u horas: edita el Markdown y vuelve a generar.
 *
 * Puede vivir en el mismo proyecto que el script de otro año: todo está dentro
 * del objeto CCG2027 y solo estas 3 funciones son globales.
 *
 *   vistaPreviaCCG2027()     → solo lista en el registro lo que se crearía.
 *   crearCalendarioCCG2027() → crea el calendario (si falta) y los eventos.
 *                              No duplica: se puede ejecutar varias veces.
 *   sincronizarCCG2027()     → deja el calendario igual al Markdown: crea lo nuevo, borra lo
 *                              que ya no está y actualiza descripciones. Es la que se usa para
 *                              cada cambio: los suscritos lo reciben solos.
 *   borrarEventosCCG2027()   → borra SOLO los eventos creados por este script.
 ************************************************************/

function vistaPreviaCCG2027() { CCG2027.vistaPrevia(); }
function crearCalendarioCCG2027() { CCG2027.crear(); }
function sincronizarCCG2027() { CCG2027.sincronizar(); }
function borrarEventosCCG2027() { CCG2027.borrar(); }

const CCG2027 = (function () {

  /************************************
   * CONFIGURACIÓN BÁSICA
   ************************************/
  const YEAR = 2027;
  const CALENDAR_NAME = "Programación CCG 2027";
  const TIMEZONE = "America/Costa_Rica";
  const HORA_INICIO_ENTRE_SEMANA = 19;   // lunes a viernes (noche)
  const HORA_INICIO_FIN_DE_SEMANA = 10;  // sábado y domingo
  const DURACION_MINUTOS = 60;          // cada bloque; el siguiente empieza donde terminó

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
    ["2027-01-01", [{"t": "Feriado", "todoElDia": true}]],
    ["2027-01-03", ["Cena del Señor"]],
    ["2027-01-04", [{"t": "Inicio trabajo de oficina", "todoElDia": true}]],
    ["2027-01-05", ["Reunión General de Líderes (Cuerpo Pastoral)"]],
    ["2027-01-06", ["Culto de Oración (Hombres)", "Decoración"]],
    ["2027-01-09", ["Líderes de Hombres (Salida)", "Equipo de Matrimonios", "Retiro Líderes Adolescentes"]],
    ["2027-01-10", ["Cosecha"]],
    ["2027-01-12", ["Líderes", "Supervisores de Hombres"]],
    ["2027-01-16", ["Jóvenes Act. Inicial", "Paseo de Líderes de Mujeres", "Adolescentes Actividad Inicial"]],
    ["2027-01-17", ["Operación Hormiga"]],
    ["2027-01-18", ["Directores y Supervisores"]],
    ["2027-01-19", ["Líderes"]],
    ["2027-01-20", ["Culto de Oración (Escuela Bíblica)"]],
    ["2027-01-23", ["Diáconos Actividad Inicial", "Adolescentes Reunión para Padres"]],
    ["2027-01-24", ["Culto", "Reunión de Novios"]],
    ["2027-01-26", ["Líderes"]],
    ["2027-01-27", ["Años Dorados", "Maestros Esc. Bíblica"]],
    ["2027-01-28", ["Inicio Curso Bautismo"]],
    ["2027-01-30", ["Desayuno de Hombres Casados", "Danza"]],
    ["2027-01-31", ["Misiones"]],
    ["2027-02-01", ["Ancianos", "Ensayo Teatro Negro"]],
    ["2027-02-02", ["Líderes", "Supervisores de Hombres"]],
    ["2027-02-03", ["Culto de Oración (Adolescentes)"]],
    ["2027-02-06", [{"t": "Culto 6:00 p.m. — Cena del Señor", "hora": "18:00"}, "Inicio de Esc. Bíblica", "Esc. Capacitación Pastoral AMT"]],
    ["2027-02-07", ["Encerrona de Ancianos"]],
    ["2027-02-13", ["Equipamiento de Pastores AMT", "Paseo de Novios"]],
    ["2027-02-14", ["Cosecha"]],
    ["2027-02-15", ["Ancianos", "Ensayo Teatro Negro"]],
    ["2027-02-16", ["Líderes", "Maestros Esc. Bíblica"]],
    ["2027-02-17", ["Culto de Oración (Jóvenes)"]],
    ["2027-02-20", ["Adolescentes: Día del Amor y la Amistad"]],
    ["2027-02-21", ["Operación Hormiga"]],
    ["2027-02-22", ["Ensayo Teatro Negro"]],
    ["2027-02-23", ["Líderes", "Diáconos"]],
    ["2027-02-24", ["Años Dorados", "Maestros Esc. Bíblica", "Decoración"]],
    ["2027-02-25", ["Mujeres Reunión General"]],
    ["2027-02-27", ["Retiro para Matrimonios", "Danza"]],
    ["2027-02-28", ["Misiones", "Bautismos"]],
    ["2027-03-01", ["Ancianos", "Ensayo Teatro Negro"]],
    ["2027-03-02", ["Líderes", "Supervisores de Hombres", "Maestros Esc. Bíblica"]],
    ["2027-03-03", ["Culto de Oración (Mujeres)"]],
    ["2027-03-06", ["Esc. Capacitación Pastoral AMT"]],
    ["2027-03-07", ["Cena del Señor"]],
    ["2027-03-08", ["Ensayo Teatro Negro"]],
    ["2027-03-09", ["Reunión General de Líderes (Mujeres)", "Concilio AMT"]],
    ["2027-03-10", ["Reunión de Padres Esc. Bíblica"]],
    ["2027-03-13", ["Danza", "Pastores de Zona Central", "Congreso Servidores AMT"]],
    ["2027-03-14", ["Cosecha"]],
    ["2027-03-15", ["Ancianos", "Ensayo Teatro Negro"]],
    ["2027-03-16", ["Líderes"]],
    ["2027-03-17", ["Culto de Oración (Hombres)"]],
    ["2027-03-18", ["Ensayo Teatro Negro"]],
    ["2027-03-20", ["Jóvenes AMT: Reunión de Líderes", "Matrimonios Reunión General"]],
    ["2027-03-21", ["Operación Hormiga", "Reunión de Novios"]],
    ["2027-03-22", ["Ágape"]],
    ["2027-03-28", ["Culto de Resurrección — Misiones"]],
    ["2027-03-30", ["Líderes", "Diáconos"]],
    ["2027-03-31", ["Culto de Oración (Escuela Bíblica)", "Años Dorados"]],
    ["2027-04-01", ["Inicio Taller de Dones"]],
    ["2027-04-03", [{"t": "Culto 6:00 p.m. — Cena del Señor", "hora": "18:00"}, "Culto Infantil Escuela Bíblica", "Esc. Capacitación Pastoral AMT"]],
    ["2027-04-04", ["Paseo de Ancianos"]],
    ["2027-04-10", ["Pastores de Zona Central"]],
    ["2027-04-11", ["Cosecha"]],
    ["2027-04-12", ["Ancianos"]],
    ["2027-04-13", ["Líderes", "Supervisores de Hombres"]],
    ["2027-04-14", ["Culto de Oración (Adolescentes)"]],
    ["2027-04-17", ["Capacitación Equipo de Enseñanza", "Hombres Casados Reunión Presencial"]],
    ["2027-04-18", ["Operación Hormiga"]],
    ["2027-04-20", ["Líderes"]],
    ["2027-04-21", ["Años Dorados", "Maestros Esc. Bíblica"]],
    ["2027-04-22", ["Mujeres Reunión General"]],
    ["2027-04-24", ["Rey y sus Colaboradores", "AMT Congreso de Servidores Caribe"]],
    ["2027-04-25", ["Misiones", "Reunión de Novios"]],
    ["2027-04-26", ["Ancianos"]],
    ["2027-04-27", ["Líderes", "Diáconos"]],
    ["2027-04-28", ["Culto de Oración (Jóvenes)", "Decoración"]],
    ["2027-05-01", [{"t": "Feriado", "todoElDia": true}]],
    ["2027-05-02", ["Cena del Señor"]],
    ["2027-05-04", ["Reunión General de Líderes (Cuerpo Pastoral)"]],
    ["2027-05-05", ["Equipo de Matrimonios"]],
    ["2027-05-08", ["Diáconos Actividad Especial", "Equipamiento de Pastores y Ancianos AMT"]],
    ["2027-05-09", ["Cosecha"]],
    ["2027-05-10", ["Directores y Supervisores"]],
    ["2027-05-11", ["Líderes", "Supervisores de Hombres", "Maestros Esc. Bíblica", "Concilio AMT"]],
    ["2027-05-12", ["Culto de Oración (Mujeres)"]],
    ["2027-05-15", ["Seminario de Liderazgo AMT"]],
    ["2027-05-16", ["Operación Hormiga"]],
    ["2027-05-18", ["Líderes"]],
    ["2027-05-19", ["Años Dorados"]],
    ["2027-05-22", [{"t": "Culto 6:00 p.m.", "hora": "18:00"}, "Desayuno de Hombres Casados"]],
    ["2027-05-30", ["Misiones", "Reunión de Novios"]],
    ["2027-05-31", ["Ancianos"]],
    ["2027-06-01", ["Asamblea General ACMG", "Supervisores de Hombres"]],
    ["2027-06-02", ["Culto de Oración (Hombres)", "Decoración"]],
    ["2027-06-03", ["Inicio Curso Bautismo"]],
    ["2027-06-05", ["Matrimonios Reunión General", "AMT Jóvenes: Puntarenas"]],
    ["2027-06-06", ["Cena del Señor"]],
    ["2027-06-08", ["Líderes", "Concilio AMT"]],
    ["2027-06-09", ["Maestros Esc. Bíblica"]],
    ["2027-06-12", ["Retiro de Mujeres", "Danza", "Pastores de Zona Central"]],
    ["2027-06-13", ["Cosecha"]],
    ["2027-06-14", ["Ancianos"]],
    ["2027-06-15", ["Líderes"]],
    ["2027-06-16", ["Culto de Oración (Escuela Bíblica)"]],
    ["2027-06-18", ["Vigilia Líderes de Adolescentes"]],
    ["2027-06-19", [{"t": "Culto 6:00 p.m. — Operación Hormiga", "hora": "18:00"}, "Asamblea AMT"]],
    ["2027-06-22", ["Líderes"]],
    ["2027-06-23", ["Años Dorados"]],
    ["2027-06-26", ["Celebración Día del Padre", "Esc. Capacitación Pastoral AMT"]],
    ["2027-06-27", ["Misiones", "Bautismos", "Reunión de Novios"]],
    ["2027-06-28", ["Ancianos"]],
    ["2027-06-29", ["Líderes", "Diáconos"]],
    ["2027-06-30", ["Culto de Oración (Adolescentes)"]],
    ["2027-07-03", ["Encerrona Directores y Supervisores", "Danza"]],
    ["2027-07-04", ["Cena del Señor"]],
    ["2027-07-05", ["Ensayo Teatro Negro"]],
    ["2027-07-06", ["Reunión General de Líderes (Adolescentes)"]],
    ["2027-07-10", [{"t": "Culto 6:00 p.m. — Cosecha", "hora": "18:00"}]],
    ["2027-07-18", ["Operación Hormiga"]],
    ["2027-07-19", ["Ancianos", "Ensayo Teatro Negro"]],
    ["2027-07-20", ["Líderes", "Maestros Esc. Bíblica"]],
    ["2027-07-21", ["Culto de Oración (Jóvenes)"]],
    ["2027-07-24", ["Encerrona Equipo Enseñanza", "Desayuno de Hombres Casados – Retiro de Líderes"]],
    ["2027-07-25", ["Misiones", "Reunión de Novios"]],
    ["2027-07-26", ["Ensayo Teatro Negro"]],
    ["2027-07-27", ["Líderes", "Diáconos"]],
    ["2027-07-28", ["Años Dorados", "Decoración"]],
    ["2027-07-31", ["Rey y sus Colaboradores"]],
    ["2027-08-01", ["Cena del Señor"]],
    ["2027-08-02", ["Ensayo Teatro Negro"]],
    ["2027-08-03", ["Líderes", "Supervisores de Hombres"]],
    ["2027-08-04", ["Culto de Oración (Mujeres)"]],
    ["2027-08-05", ["Inicio Taller de Dones"]],
    ["2027-08-07", ["Jóvenes Talleres", "Adolescentes Reunión de Padres", "Equipo de Matrimonios"]],
    ["2027-08-08", ["Cosecha"]],
    ["2027-08-09", ["Ancianos", "Ensayo Teatro Negro"]],
    ["2027-08-10", ["Líderes"]],
    ["2027-08-14", [{"t": "Culto 6:00 p.m. — Operación Hormiga", "hora": "18:00"}]],
    ["2027-08-15", [{"t": "Feriado", "todoElDia": true}]],
    ["2027-08-16", ["Ensayo Teatro Negro"]],
    ["2027-08-17", ["Líderes", "Maestros Esc. Bíblica"]],
    ["2027-08-18", ["Culto de Oración (Hombres)"]],
    ["2027-08-21", ["Desayuno de Hombres Casados", "Danza", "Esc. Capacitación Pastoral AMT", "Celebración Día de la Madre"]],
    ["2027-08-22", ["Culto", "Reunión de Novios"]],
    ["2027-08-23", ["Ancianos", "Ensayo Teatro Negro"]],
    ["2027-08-24", ["Líderes", "Diáconos"]],
    ["2027-08-25", ["Años Dorados"]],
    ["2027-08-26", ["Ensayo Teatro Negro"]],
    ["2027-08-27", ["Mujeres Vigilia"]],
    ["2027-08-28", [{"t": "Culto 6:00 p.m. — Misiones", "hora": "18:00"}, "Culto Infantil", "Presentación de Teatro Negro", "Jóvenes AMT: Reunión de Líderes"]],
    ["2027-09-01", ["Decoración"]],
    ["2027-09-05", ["Cena del Señor"]],
    ["2027-09-06", ["Directores y Supervisores"]],
    ["2027-09-07", ["Reunión General de Líderes (Cuerpo Pastoral)", "Maestros Esc. Bíblica"]],
    ["2027-09-08", ["Culto de Oración (Escuela Bíblica)"]],
    ["2027-09-11", ["Esc. Bíblica: Celebración Día del Niño y la Niña", "Adolescentes: Día del Niño"]],
    ["2027-09-12", ["Culto Típico — Cosecha"]],
    ["2027-09-14", ["Líderes", "Concilio AMT"]],
    ["2027-09-15", [{"t": "Feriado", "todoElDia": true}]],
    ["2027-09-18", ["Esc. Capacitación Pastoral AMT"]],
    ["2027-09-19", ["Operación Hormiga"]],
    ["2027-09-20", ["Ancianos"]],
    ["2027-09-21", ["Líderes", "Supervisores de Hombres"]],
    ["2027-09-22", ["Culto de Oración (Adolescentes)"]],
    ["2027-09-23", ["Inicio Curso Bautismo"]],
    ["2027-09-25", ["Desayuno de Hombres Casados", "Danza"]],
    ["2027-09-26", ["Misiones", "Reunión de Novios"]],
    ["2027-09-28", ["Líderes", "Diáconos"]],
    ["2027-09-29", ["Años Dorados", "Decoración"]],
    ["2027-10-02", ["Seminario de Liderazgo AMT"]],
    ["2027-10-03", ["Cena del Señor", "Encerrona de Ancianos"]],
    ["2027-10-04", ["Ancianos"]],
    ["2027-10-05", ["Líderes", "Supervisores de Hombres", "Maestros Esc. Bíblica"]],
    ["2027-10-06", ["Culto de Oración (Jóvenes)"]],
    ["2027-10-09", ["Escuela para Matrimonios"]],
    ["2027-10-10", ["Cosecha"]],
    ["2027-10-16", [{"t": "Culto 6:00 p.m. — Operación Hormiga", "hora": "18:00"}]],
    ["2027-10-24", ["Culto — Operación Hormiga", "Reunión General de Ancianos AMT"]],
    ["2027-10-26", ["Líderes"]],
    ["2027-10-27", ["Culto de Oración (Mujeres)", "Decoración"]],
    ["2027-10-28", ["Mujeres Reunión General"]],
    ["2027-10-29", ["Adolescentes Vigilia"]],
    ["2027-10-30", ["Desayuno de Hombres Casados", "Danza", "Diáconos Act. Especial"]],
    ["2027-10-31", ["Misiones", "Bautismos", "Reunión de Novios"]],
    ["2027-11-02", ["Reunión General de Líderes (Hombres)"]],
    ["2027-11-03", ["Maestros Esc. Bíblica"]],
    ["2027-11-06", ["Jóvenes Act. General"]],
    ["2027-11-07", ["Cena del Señor"]],
    ["2027-11-08", ["Directores y Supervisores"]],
    ["2027-11-09", ["Líderes", "Supervisores de Hombres", "Concilio AMT"]],
    ["2027-11-10", ["Culto de Oración (Hombres)"]],
    ["2027-11-13", ["Danza"]],
    ["2027-11-14", ["Cosecha"]],
    ["2027-11-16", ["Líderes", "Maestros Esc. Bíblica"]],
    ["2027-11-17", ["Años Dorados"]],
    ["2027-11-20", ["Hombres Casados Reunión Presencial", "Retiro Líderes de Adolescentes", "Esc. Capacitación Pastoral AMT"]],
    ["2027-11-21", ["Operación Hormiga"]],
    ["2027-11-22", ["Ancianos"]],
    ["2027-11-23", ["Líderes"]],
    ["2027-11-24", ["Culto de Oración (Escuela Bíblica)"]],
    ["2027-11-27", ["Matrimonios Cena de Gala"]],
    ["2027-11-28", ["Misiones", "Reunión de Novios"]],
    ["2027-11-30", ["Líderes", "Diáconos"]],
    ["2027-12-04", ["Mujeres Act. Final", "Danza", "Adolescentes Act. Final"]],
    ["2027-12-05", ["Cena del Señor", "Graduación Esc. Bíblica"]],
    ["2027-12-06", ["Ancianos"]],
    ["2027-12-07", ["Líderes", "Supervisores de Hombres"]],
    ["2027-12-08", ["Culto de Oración (Adolescentes)"]],
    ["2027-12-10", ["Equipo Matrimonios Cierre"]],
    ["2027-12-11", ["Rey y sus Colaboradores", "Fiesta Esc. Bíblica"]],
    ["2027-12-12", ["Cosecha", "Cierre Esc. Bíblica", "Adolescentes Act. Final de Líderes"]],
    ["2027-12-14", ["Líderes"]],
    ["2027-12-17", [{"t": "Cierre de oficinas", "todoElDia": true}]],
    ["2027-12-18", ["Jóvenes Act. Final", "Líderes de Hombres Casados (Salida)"]],
    ["2027-12-19", ["Operación Hormiga", "Act. Final Maestros Escuela Bíblica"]],
    ["2027-12-22", ["Culto de Oración (Jóvenes)"]],
    ["2027-12-24", ["Jesús es la Navidad"]],
    ["2027-12-26", ["Misiones"]]
  ];

  // [inicio, fin (inclusive), título]: eventos de todo el día que duran varios días.
  const EVENTOS_VARIOS_DIAS = [
    ["2027-01-31", "2027-02-06", "Semana de Oración"],
    ["2027-02-01", "2027-03-12", "40 días de Ayuno"],
    ["2027-02-07", "2027-02-13", "Semana libre"],
    ["2027-03-06", "2027-03-07", "Campamento de Hombres Casados"],
    ["2027-03-21", "2027-03-27", "Semana Santa"],
    ["2027-04-04", "2027-04-10", "Semana libre"],
    ["2027-04-17", "2027-04-18", "Paseo de Jóvenes"],
    ["2027-04-23", "2027-04-25", "Pastores de Zona Caribe"],
    ["2027-04-25", "2027-05-01", "Semana de Oración"],
    ["2027-05-23", "2027-05-29", "Semana libre"],
    ["2027-06-06", "2027-06-12", "Semana de Oración"],
    ["2027-06-07", "2027-07-16", "40 días de Ayuno"],
    ["2027-07-11", "2027-07-17", "Semana libre"],
    ["2027-07-16", "2027-07-18", "Pastores de Zona Caribe"],
    ["2027-07-23", "2027-07-25", "Retiro Líderes de Jóvenes"],
    ["2027-08-15", "2027-08-21", "Semana de Oración"],
    ["2027-08-29", "2027-09-04", "Semana libre"],
    ["2027-10-03", "2027-10-09", "Semana de Oración"],
    ["2027-10-04", "2027-11-12", "40 días de Ayuno"],
    ["2027-10-10", "2027-10-16", "Semana de la Familia"],
    ["2027-10-17", "2027-10-23", "Semana libre"],
    ["2027-10-29", "2027-10-31", "Pastores de Zona Caribe"]
  ];

  const ENCARGADOS_MES = {
    1: "Daniel y Maciel",
    2: "Edgar y Gabriela",
    3: "Pablo y Shirley",
    4: "Maritza Sánchez",
    5: "David y Evelyn",
    6: "José e Ilse",
    7: "Daniel y Maciel",
    8: "Edgar y Gabriela",
    9: "Pablo y Shirley",
    10: "Maritza Sánchez",
    11: "David y Evelyn",
    12: "José e Ilse"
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
