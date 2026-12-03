# Programación CCG 2027: base para el calendario

> **Fuente:** `fuente/PROGRAMACIÓN 2027 CCG solo meses.pdf` (12 páginas, una por mes).
> **Este archivo es la fuente única.** El Apps Script (`apps-script/CalendarioCCG2027.gs`) se genera desde aquí:
> si cambias una fecha o una regla, edita este Markdown y corre `python3 generar_script.py`.

---

## 1. Configuración

El generador lee esta tabla. Solo cambia la columna **Valor**.

| Clave | Valor | Qué controla |
|---|---|---|
| `YEAR` | `2027` | Año de la programación. |
| `CALENDAR_NAME` | `Programación CCG 2027` | Calendario que se crea (o se reutiliza si ya existe con ese nombre). |
| `GOOGLE_CALENDAR_ID` | `0318be90e884f4a56e24371423d4c5cbdd301f14752966bb7011f6d8927d9726@group.calendar.google.com` | ID **público** del calendario en Google (Configuración → Integrar el calendario). Con él la página arma los botones de suscripción. Nunca pegues aquí la «dirección secreta». |
| `TIMEZONE` | `America/Costa_Rica` | Zona horaria de las horas de los eventos. |
| `HORA_INICIO_ENTRE_SEMANA` | `19` | Lunes a viernes: el primer evento del día empieza a esta hora (7 p.m.). |
| `HORA_INICIO_FIN_DE_SEMANA` | `10` | Sábado y domingo: el primer evento del día empieza a esta hora (10 a.m., como en 2026). |
| `DURACION_MINUTOS` | `60` | Duración de cada bloque. El siguiente evento del día empieza donde terminó el anterior. |

---

## 2. Reglas con las que leí el PDF

1. **Horario encadenado, sin hora real.** Todavía no hay horas definidas, así que cada actividad es un bloque de 60 min en el **orden en que aparece en la celda**: entre semana 19:00–20:00, 20:00–21:00, 21:00–22:00…; fin de semana 10:00–11:00, 11:00–12:00…
2. **Hora explícita en el PDF.** Solo aparece como «Culto 6:00pm» (sábados antes de un domingo sin culto). Ese evento va a las **18:00**. Los demás del día siguen encadenados desde la hora base y, si chocaran, saltan ese bloque.
3. **Todo el día.** `Feriado`, `Inicio trabajo de oficina` y `Cierre de oficinas` son eventos de día completo, no actividades nocturnas.
4. **Semanas = domingo a sábado.** Aplica a *Semana libre*, *Semana de Oración*, *Semana Santa* y *Semana de la Familia*. Evidencia en el PDF: cada «Semana libre» va precedida por un **«Domingo Libre»**, y cada «Semana de Oración» lleva su etiqueta gris en el **domingo anterior** a la banda.
5. **«Domingo Libre» no es un evento aparte:** es el primer día de su *Semana libre*.
6. **Bandas grises que cruzan columnas = eventos de varios días.** Se toma el ancho visual de la banda:
   - centrada en la línea sábado|domingo → **sábado a domingo** (Campamento de Hombres Casados, Paseo de Jóvenes);
   - centrada en el sábado y que entra en viernes y domingo → **viernes a domingo** (Pastores de Zona Caribe ×3, Retiro Líderes de Jóvenes).
7. **Marca de agua «AYUNO» = 40 días de ayuno.** Un solo evento de varios días (lunes a viernes de la sexta semana). «Inicio 40 días de Ayuno» y «Fin de los 40 días de Ayuno» no se crean aparte: son el primer y el último día de ese rango.
8. **Fusiones.** Cuando una celda dice «Culto…» y en la línea siguiente trae el tema del domingo (Cena del Señor, Cosecha, Operación Hormiga, Misiones), es **un solo culto**: `Culto 6:00 p.m. — Cena del Señor`. Pasa cuando el domingo queda libre y el tema se adelanta al sábado.
9. **Imágenes con significado.** El 22 de marzo trae una imagen «Ágape» y el 24 de diciembre una de «Jesús es la Navidad»: se crean como eventos.
10. **Ignorado a propósito:** el texto vertical **«Día para la familia»** de los viernes (por indicación tuya), la visión/misión, el versículo y las hormigas decorativas de Operación Hormiga. «Mes a cargo de…» y el versículo quedan como referencia en el título de cada mes y en la descripción de los eventos.
11. **Mayúsculas normalizadas** para que se lean bien en el calendario («CULTO ORACIÓN (Hombres)» → «Culto de Oración (Hombres)»).

---

## 3. Eventos de varios días

Son de **todo el día**, con fechas **inclusivas**.

| Inicio | Fin | Evento | Cómo se ve en el PDF |
|---|---|---|---|
| 2027-01-31 | 2027-02-06 | Semana de Oración | Etiqueta en el dom 31 ene + banda en la semana del 1 feb |
| 2027-02-01 | 2027-03-12 | 40 días de Ayuno | «Inicio 40 días de Ayuno» (1 feb) → «Fin de los 40 día de Ayuno» (12 mar) + marca de agua |
| 2027-02-07 | 2027-02-13 | Semana libre | «Domingo Libre» 7 feb + «Semana libre» sobre la semana del 8 |
| 2027-03-06 | 2027-03-07 | Campamento de Hombres Casados | Banda sáb–dom |
| 2027-03-21 | 2027-03-27 | Semana Santa | Banda en la semana del 22; regla domingo–sábado |
| 2027-04-04 | 2027-04-10 | Semana libre | «Domingo Libre» 4 abr + «Semana libre» sobre la semana del 5 |
| 2027-04-17 | 2027-04-18 | Paseo de Jóvenes | Banda sáb–dom |
| 2027-04-23 | 2027-04-25 | Pastores de Zona Caribe | Banda centrada en el sábado que cruza vie–dom ⚠️ |
| 2027-04-25 | 2027-05-01 | Semana de Oración | Etiqueta en el dom 25 abr + banda en la semana del 26 |
| 2027-05-23 | 2027-05-29 | Semana libre | «Domingo Libre» 23 may + «Semana libre» sobre la semana del 24 |
| 2027-06-06 | 2027-06-12 | Semana de Oración | Etiqueta en el dom 6 jun + banda en la semana del 7 |
| 2027-06-07 | 2027-07-16 | 40 días de Ayuno | «Inicio 40 días de Ayuno» (7 jun) → «Fin de los 40 días de Ayuno» (16 jul) + marca de agua |
| 2027-07-11 | 2027-07-17 | Semana libre | «Domingo Libre» 11 jul + «Semana libre» sobre la semana del 12 |
| 2027-07-16 | 2027-07-18 | Pastores de Zona Caribe | Banda centrada en el sábado que cruza vie–dom ⚠️ |
| 2027-07-23 | 2027-07-25 | Retiro Líderes de Jóvenes | Banda centrada en el sábado que cruza vie–dom ⚠️ |
| 2027-08-15 | 2027-08-21 | Semana de Oración | Etiqueta en el dom 15 ago (feriado) + banda en la semana del 16 |
| 2027-08-29 | 2027-09-04 | Semana libre | «Domingo Libre» 29 ago + «Semana libre» sobre la semana del 30 y la del 1 set |
| 2027-10-03 | 2027-10-09 | Semana de Oración | Etiqueta en el dom 3 oct + banda en la semana del 4 |
| 2027-10-04 | 2027-11-12 | 40 días de Ayuno | **Solo marca de agua** (4 oct → semana del 8 nov), sin texto de inicio/fin ⚠️ |
| 2027-10-10 | 2027-10-16 | Semana de la Familia | Recuadro en la semana del 11; regla domingo–sábado ⚠️ |
| 2027-10-17 | 2027-10-23 | Semana libre | «Domingo Libre» 17 oct + «Semana libre» sobre la semana del 18 |
| 2027-10-29 | 2027-10-31 | Pastores de Zona Caribe | Banda centrada en el sábado que cruza vie–dom ⚠️ |

⚠️ = inferido; ver la sección 5.

---

## 4. Eventos por día

Las actividades van **en el orden del PDF**, separadas por ` · `. Ese orden define los bloques (1.º = 19:00 entre semana o 10:00 el fin de semana, 2.º = una hora después, etc.).
Marcadores: `[todo el día]` para eventos de día completo y `[18:00]` para una hora fija tomada del PDF. Los días sin actividades no aparecen.

### Enero 2027 · Mes a cargo de Daniel y Maciel
> «Si tu presencia no va conmigo, no nos saques de aquí». Moisés (Éxodo 33:15)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-01-01 | Vie | Feriado [todo el día] |
| 2027-01-03 | Dom | Cena del Señor |
| 2027-01-04 | Lun | Inicio trabajo de oficina [todo el día] |
| 2027-01-05 | Mar | Reunión General de Líderes (Cuerpo Pastoral) |
| 2027-01-06 | Mié | Culto de Oración (Hombres) · Decoración |
| 2027-01-09 | Sáb | Líderes de Hombres (Salida) · Equipo de Matrimonios · Retiro Líderes Adolescentes |
| 2027-01-10 | Dom | Cosecha |
| 2027-01-12 | Mar | Líderes · Supervisores de Hombres |
| 2027-01-16 | Sáb | Jóvenes Act. Inicial · Paseo de Líderes de Mujeres · Adolescentes Actividad Inicial |
| 2027-01-17 | Dom | Operación Hormiga |
| 2027-01-18 | Lun | Directores y Supervisores |
| 2027-01-19 | Mar | Líderes |
| 2027-01-20 | Mié | Culto de Oración (Escuela Bíblica) |
| 2027-01-23 | Sáb | Diáconos Actividad Inicial · Adolescentes Reunión para Padres |
| 2027-01-24 | Dom | Culto · Reunión de Novios |
| 2027-01-26 | Mar | Líderes |
| 2027-01-27 | Mié | Años Dorados · Maestros Esc. Bíblica |
| 2027-01-28 | Jue | Inicio Curso Bautismo |
| 2027-01-30 | Sáb | Desayuno de Hombres Casados · Danza |
| 2027-01-31 | Dom | Misiones |

### Febrero 2027 · Mes a cargo de Edgar y Gabriela
> «…porque a su tiempo segaremos, si no desmayamos». Pablo (Gálatas 6:9)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-02-01 | Lun | Ancianos · Ensayo Teatro Negro |
| 2027-02-02 | Mar | Líderes · Supervisores de Hombres |
| 2027-02-03 | Mié | Culto de Oración (Adolescentes) |
| 2027-02-06 | Sáb | Culto 6:00 p.m. — Cena del Señor [18:00] · Inicio de Esc. Bíblica · Esc. Capacitación Pastoral AMT |
| 2027-02-07 | Dom | Encerrona de Ancianos |
| 2027-02-13 | Sáb | Equipamiento de Pastores AMT · Paseo de Novios |
| 2027-02-14 | Dom | Cosecha |
| 2027-02-15 | Lun | Ancianos · Ensayo Teatro Negro |
| 2027-02-16 | Mar | Líderes · Maestros Esc. Bíblica |
| 2027-02-17 | Mié | Culto de Oración (Jóvenes) |
| 2027-02-20 | Sáb | Adolescentes: Día del Amor y la Amistad |
| 2027-02-21 | Dom | Operación Hormiga |
| 2027-02-22 | Lun | Ensayo Teatro Negro |
| 2027-02-23 | Mar | Líderes · Diáconos |
| 2027-02-24 | Mié | Años Dorados · Maestros Esc. Bíblica · Decoración |
| 2027-02-25 | Jue | Mujeres Reunión General |
| 2027-02-27 | Sáb | Retiro para Matrimonios · Danza |
| 2027-02-28 | Dom | Misiones · Bautismos |

### Marzo 2027 · Mes a cargo de Pablo y Shirley
> «Sea el nombre de Jehová bendito». Job (Job 1:21)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-03-01 | Lun | Ancianos · Ensayo Teatro Negro |
| 2027-03-02 | Mar | Líderes · Supervisores de Hombres · Maestros Esc. Bíblica |
| 2027-03-03 | Mié | Culto de Oración (Mujeres) |
| 2027-03-06 | Sáb | Esc. Capacitación Pastoral AMT |
| 2027-03-07 | Dom | Cena del Señor |
| 2027-03-08 | Lun | Ensayo Teatro Negro |
| 2027-03-09 | Mar | Reunión General de Líderes (Mujeres) · Concilio AMT |
| 2027-03-10 | Mié | Reunión de Padres Esc. Bíblica |
| 2027-03-13 | Sáb | Danza · Pastores de Zona Central · Congreso Servidores AMT |
| 2027-03-14 | Dom | Cosecha |
| 2027-03-15 | Lun | Ancianos · Ensayo Teatro Negro |
| 2027-03-16 | Mar | Líderes |
| 2027-03-17 | Mié | Culto de Oración (Hombres) |
| 2027-03-18 | Jue | Ensayo Teatro Negro |
| 2027-03-20 | Sáb | Jóvenes AMT: Reunión de Líderes · Matrimonios Reunión General |
| 2027-03-21 | Dom | Operación Hormiga · Reunión de Novios |
| 2027-03-22 | Lun | Ágape |
| 2027-03-28 | Dom | Culto de Resurrección — Misiones |
| 2027-03-30 | Mar | Líderes · Diáconos |
| 2027-03-31 | Mié | Culto de Oración (Escuela Bíblica) · Años Dorados |

### Abril 2027 · Mes a cargo de Maritza Sánchez
> «Heme aquí, envíame a mí». Isaías (Isaías 6:8)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-04-01 | Jue | Inicio Taller de Dones |
| 2027-04-03 | Sáb | Culto 6:00 p.m. — Cena del Señor [18:00] · Culto Infantil Escuela Bíblica · Esc. Capacitación Pastoral AMT |
| 2027-04-04 | Dom | Paseo de Ancianos |
| 2027-04-10 | Sáb | Pastores de Zona Central |
| 2027-04-11 | Dom | Cosecha |
| 2027-04-12 | Lun | Ancianos |
| 2027-04-13 | Mar | Líderes · Supervisores de Hombres |
| 2027-04-14 | Mié | Culto de Oración (Adolescentes) |
| 2027-04-17 | Sáb | Capacitación Equipo de Enseñanza · Hombres Casados Reunión Presencial |
| 2027-04-18 | Dom | Operación Hormiga |
| 2027-04-20 | Mar | Líderes |
| 2027-04-21 | Mié | Años Dorados · Maestros Esc. Bíblica |
| 2027-04-22 | Jue | Mujeres Reunión General |
| 2027-04-24 | Sáb | Rey y sus Colaboradores · AMT Congreso de Servidores Caribe |
| 2027-04-25 | Dom | Misiones · Reunión de Novios |
| 2027-04-26 | Lun | Ancianos |
| 2027-04-27 | Mar | Líderes · Diáconos |
| 2027-04-28 | Mié | Culto de Oración (Jóvenes) · Decoración |

### Mayo 2027 · Mes a cargo de David y Evelyn
> «Cuánto alaba mi alma al Señor». María (Lucas 1:46)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-05-01 | Sáb | Feriado [todo el día] |
| 2027-05-02 | Dom | Cena del Señor |
| 2027-05-04 | Mar | Reunión General de Líderes (Cuerpo Pastoral) |
| 2027-05-05 | Mié | Equipo de Matrimonios |
| 2027-05-08 | Sáb | Diáconos Actividad Especial · Equipamiento de Pastores y Ancianos AMT |
| 2027-05-09 | Dom | Cosecha |
| 2027-05-10 | Lun | Directores y Supervisores |
| 2027-05-11 | Mar | Líderes · Supervisores de Hombres · Maestros Esc. Bíblica · Concilio AMT |
| 2027-05-12 | Mié | Culto de Oración (Mujeres) |
| 2027-05-15 | Sáb | Seminario de Liderazgo AMT |
| 2027-05-16 | Dom | Operación Hormiga |
| 2027-05-18 | Mar | Líderes |
| 2027-05-19 | Mié | Años Dorados |
| 2027-05-22 | Sáb | Culto 6:00 p.m. [18:00] · Desayuno de Hombres Casados |
| 2027-05-30 | Dom | Misiones · Reunión de Novios |
| 2027-05-31 | Lun | Ancianos |

### Junio 2027 · Mes a cargo de José e Ilse
> «Con todo, yo me alegraré en Jehová». Habacuc (Habacuc 3:18)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-06-01 | Mar | Asamblea General ACMG · Supervisores de Hombres |
| 2027-06-02 | Mié | Culto de Oración (Hombres) · Decoración |
| 2027-06-03 | Jue | Inicio Curso Bautismo |
| 2027-06-05 | Sáb | Matrimonios Reunión General · AMT Jóvenes: Puntarenas |
| 2027-06-06 | Dom | Cena del Señor |
| 2027-06-08 | Mar | Líderes · Concilio AMT |
| 2027-06-09 | Mié | Maestros Esc. Bíblica |
| 2027-06-12 | Sáb | Retiro de Mujeres · Danza · Pastores de Zona Central |
| 2027-06-13 | Dom | Cosecha |
| 2027-06-14 | Lun | Ancianos |
| 2027-06-15 | Mar | Líderes |
| 2027-06-16 | Mié | Culto de Oración (Escuela Bíblica) |
| 2027-06-18 | Vie | Vigilia Líderes de Adolescentes |
| 2027-06-19 | Sáb | Culto 6:00 p.m. — Operación Hormiga [18:00] · Asamblea AMT |
| 2027-06-22 | Mar | Líderes |
| 2027-06-23 | Mié | Años Dorados |
| 2027-06-26 | Sáb | Celebración Día del Padre · Esc. Capacitación Pastoral AMT |
| 2027-06-27 | Dom | Misiones · Bautismos · Reunión de Novios |
| 2027-06-28 | Lun | Ancianos |
| 2027-06-29 | Mar | Líderes · Diáconos |
| 2027-06-30 | Mié | Culto de Oración (Adolescentes) |

### Julio 2027 · Mes a cargo de Daniel y Maciel
> «Yo y mi casa serviremos a Jehová». Josué (Josué 24:15)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-07-03 | Sáb | Encerrona Directores y Supervisores · Danza |
| 2027-07-04 | Dom | Cena del Señor |
| 2027-07-05 | Lun | Ensayo Teatro Negro |
| 2027-07-06 | Mar | Reunión General de Líderes (Adolescentes) |
| 2027-07-10 | Sáb | Culto 6:00 p.m. — Cosecha [18:00] |
| 2027-07-18 | Dom | Operación Hormiga |
| 2027-07-19 | Lun | Ancianos · Ensayo Teatro Negro |
| 2027-07-20 | Mar | Líderes · Maestros Esc. Bíblica |
| 2027-07-21 | Mié | Culto de Oración (Jóvenes) |
| 2027-07-24 | Sáb | Encerrona Equipo Enseñanza · Desayuno de Hombres Casados – Retiro de Líderes |
| 2027-07-25 | Dom | Misiones · Reunión de Novios |
| 2027-07-26 | Lun | Ensayo Teatro Negro |
| 2027-07-27 | Mar | Líderes · Diáconos |
| 2027-07-28 | Mié | Años Dorados · Decoración |
| 2027-07-31 | Sáb | Rey y sus Colaboradores |

### Agosto 2027 · Mes a cargo de Edgar y Gabriela
> «¿A quién iremos? Tú tienes palabras de vida eterna». Pedro (Juan 6:68)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-08-01 | Dom | Cena del Señor |
| 2027-08-02 | Lun | Ensayo Teatro Negro |
| 2027-08-03 | Mar | Líderes · Supervisores de Hombres |
| 2027-08-04 | Mié | Culto de Oración (Mujeres) |
| 2027-08-05 | Jue | Inicio Taller de Dones |
| 2027-08-07 | Sáb | Jóvenes Talleres · Adolescentes Reunión de Padres · Equipo de Matrimonios |
| 2027-08-08 | Dom | Cosecha |
| 2027-08-09 | Lun | Ancianos · Ensayo Teatro Negro |
| 2027-08-10 | Mar | Líderes |
| 2027-08-14 | Sáb | Culto 6:00 p.m. — Operación Hormiga [18:00] |
| 2027-08-15 | Dom | Feriado [todo el día] |
| 2027-08-16 | Lun | Ensayo Teatro Negro |
| 2027-08-17 | Mar | Líderes · Maestros Esc. Bíblica |
| 2027-08-18 | Mié | Culto de Oración (Hombres) |
| 2027-08-21 | Sáb | Desayuno de Hombres Casados · Danza · Esc. Capacitación Pastoral AMT · Celebración Día de la Madre |
| 2027-08-22 | Dom | Culto · Reunión de Novios |
| 2027-08-23 | Lun | Ancianos · Ensayo Teatro Negro |
| 2027-08-24 | Mar | Líderes · Diáconos |
| 2027-08-25 | Mié | Años Dorados |
| 2027-08-26 | Jue | Ensayo Teatro Negro |
| 2027-08-27 | Vie | Mujeres Vigilia |
| 2027-08-28 | Sáb | Culto 6:00 p.m. — Misiones [18:00] · Culto Infantil · Presentación de Teatro Negro · Jóvenes AMT: Reunión de Líderes |

### Setiembre 2027 · Mes a cargo de Pablo y Shirley
> «…mas yo vengo a ti en el nombre de Jehová de los ejércitos…». David (1 Samuel 17:45)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-09-01 | Mié | Decoración |
| 2027-09-05 | Dom | Cena del Señor |
| 2027-09-06 | Lun | Directores y Supervisores |
| 2027-09-07 | Mar | Reunión General de Líderes (Cuerpo Pastoral) · Maestros Esc. Bíblica |
| 2027-09-08 | Mié | Culto de Oración (Escuela Bíblica) |
| 2027-09-11 | Sáb | Esc. Bíblica: Celebración Día del Niño y la Niña · Adolescentes: Día del Niño |
| 2027-09-12 | Dom | Culto Típico — Cosecha |
| 2027-09-14 | Mar | Líderes · Concilio AMT |
| 2027-09-15 | Mié | Feriado [todo el día] |
| 2027-09-18 | Sáb | Esc. Capacitación Pastoral AMT |
| 2027-09-19 | Dom | Operación Hormiga |
| 2027-09-20 | Lun | Ancianos |
| 2027-09-21 | Mar | Líderes · Supervisores de Hombres |
| 2027-09-22 | Mié | Culto de Oración (Adolescentes) |
| 2027-09-23 | Jue | Inicio Curso Bautismo |
| 2027-09-25 | Sáb | Desayuno de Hombres Casados · Danza |
| 2027-09-26 | Dom | Misiones · Reunión de Novios |
| 2027-09-28 | Mar | Líderes · Diáconos |
| 2027-09-29 | Mié | Años Dorados · Decoración |

### Octubre 2027 · Mes a cargo de Maritza Sánchez
> «…no se haga mi voluntad, sino la tuya». Jesús (Lucas 22:42)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-10-02 | Sáb | Seminario de Liderazgo AMT |
| 2027-10-03 | Dom | Cena del Señor · Encerrona de Ancianos |
| 2027-10-04 | Lun | Ancianos |
| 2027-10-05 | Mar | Líderes · Supervisores de Hombres · Maestros Esc. Bíblica |
| 2027-10-06 | Mié | Culto de Oración (Jóvenes) |
| 2027-10-09 | Sáb | Escuela para Matrimonios |
| 2027-10-10 | Dom | Cosecha |
| 2027-10-16 | Sáb | Culto 6:00 p.m. — Operación Hormiga [18:00] |
| 2027-10-24 | Dom | Culto — Operación Hormiga · Reunión General de Ancianos AMT |
| 2027-10-26 | Mar | Líderes |
| 2027-10-27 | Mié | Culto de Oración (Mujeres) · Decoración |
| 2027-10-28 | Jue | Mujeres Reunión General |
| 2027-10-29 | Vie | Adolescentes Vigilia |
| 2027-10-30 | Sáb | Desayuno de Hombres Casados · Danza · Diáconos Act. Especial |
| 2027-10-31 | Dom | Misiones · Bautismos · Reunión de Novios |

### Noviembre 2027 · Mes a cargo de David y Evelyn
> «…¿No te he dicho que si crees, verás la gloria de Dios?». Jesús (Juan 11:40)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-11-02 | Mar | Reunión General de Líderes (Hombres) |
| 2027-11-03 | Mié | Maestros Esc. Bíblica |
| 2027-11-06 | Sáb | Jóvenes Act. General |
| 2027-11-07 | Dom | Cena del Señor |
| 2027-11-08 | Lun | Directores y Supervisores |
| 2027-11-09 | Mar | Líderes · Supervisores de Hombres · Concilio AMT |
| 2027-11-10 | Mié | Culto de Oración (Hombres) |
| 2027-11-13 | Sáb | Danza |
| 2027-11-14 | Dom | Cosecha |
| 2027-11-16 | Mar | Líderes · Maestros Esc. Bíblica |
| 2027-11-17 | Mié | Años Dorados |
| 2027-11-20 | Sáb | Hombres Casados Reunión Presencial · Retiro Líderes de Adolescentes · Esc. Capacitación Pastoral AMT |
| 2027-11-21 | Dom | Operación Hormiga |
| 2027-11-22 | Lun | Ancianos |
| 2027-11-23 | Mar | Líderes |
| 2027-11-24 | Mié | Culto de Oración (Escuela Bíblica) |
| 2027-11-27 | Sáb | Matrimonios Cena de Gala |
| 2027-11-28 | Dom | Misiones · Reunión de Novios |
| 2027-11-30 | Mar | Líderes · Diáconos |

### Diciembre 2027 · Mes a cargo de José e Ilse
> «…se llamará su nombre Admirable, Consejero, Dios Fuerte, Padre Eterno, Príncipe de Paz». Isaías (Isaías 9:6)

| Fecha | Día | Actividades (en orden) |
|---|---|---|
| 2027-12-04 | Sáb | Mujeres Act. Final · Danza · Adolescentes Act. Final |
| 2027-12-05 | Dom | Cena del Señor · Graduación Esc. Bíblica |
| 2027-12-06 | Lun | Ancianos |
| 2027-12-07 | Mar | Líderes · Supervisores de Hombres |
| 2027-12-08 | Mié | Culto de Oración (Adolescentes) |
| 2027-12-10 | Vie | Equipo Matrimonios Cierre |
| 2027-12-11 | Sáb | Rey y sus Colaboradores · Fiesta Esc. Bíblica |
| 2027-12-12 | Dom | Cosecha · Cierre Esc. Bíblica · Adolescentes Act. Final de Líderes |
| 2027-12-14 | Mar | Líderes |
| 2027-12-17 | Vie | Cierre de oficinas [todo el día] |
| 2027-12-18 | Sáb | Jóvenes Act. Final · Líderes de Hombres Casados (Salida) |
| 2027-12-19 | Dom | Operación Hormiga · Act. Final Maestros Escuela Bíblica |
| 2027-12-22 | Mié | Culto de Oración (Jóvenes) |
| 2027-12-24 | Vie | Jesús es la Navidad |
| 2027-12-26 | Dom | Misiones |

---

## 5. Pendientes por confirmar

Ya están cargados con la interpretación de la columna «Cómo quedó». Si alguna está mal, se corrige en este archivo y se regenera el script.

| # | Tema | Cómo quedó | Duda |
|---|---|---|---|
| 1 | **Pastores de Zona Caribe** (23–25 abr, 16–18 jul, 29–31 oct) y **Retiro Líderes de Jóvenes** (23–25 jul) | Viernes a domingo | La banda nace en el viernes y llega al domingo. ¿Son de viernes a domingo o de viernes a sábado? |
| 2 | Retiros que en el PDF ocupan **solo el sábado**: Retiro Líderes Adolescentes (9 ene), Retiro para Matrimonios (27 feb), Retiro de Mujeres (12 jun), Retiro Líderes de Adolescentes (20 nov) | Un solo día | No tienen banda. ¿Empiezan el viernes? |
| 3 | **Tercer ayuno** | 4 oct – 12 nov | Sale solo de la marca de agua; no hay texto de inicio ni de fin. Sigue el mismo patrón que los otros dos (lunes → viernes, 40 días). |
| 4 | **Semana Santa** y **Semana de la Familia** | 21–27 mar y 10–16 oct (domingo a sábado) | El recuadro de la Semana de la Familia solo cubre miércoles 13 a sábado 16. ¿Toda la semana o solo esos días? |
| 5 | **Operación Hormiga duplicada** en octubre | Cargada el sáb 16 (Culto 6 p.m.) y el dom 24 | El 24 parece un error de copia: el 4.º domingo suele ser «Culto» a secas. |
| 6 | **Domingo 20 de junio** (Día del Padre) | Sin evento | Está vacío, pero no dice «Domingo Libre»; Operación Hormiga se adelantó al sábado 19. |

---

## 6. Google Calendar: cargarlo, mantenerlo y compartirlo

### Primera carga

1. En <https://script.google.com> abre un proyecto (sirve el mismo de 2026) y pega **todo** `apps-script/CalendarioCCG2027.gs` en un archivo propio, por ejemplo «Calendario 2027». Puede convivir con el script de 2026: todo va dentro del objeto `CCG2027` y solo `vistaPreviaCCG2027`, `crearCalendarioCCG2027`, `sincronizarCCG2027` y `borrarEventosCCG2027` son globales, así que no choca con su `YEAR` ni con su `CALENDAR_NAME`.
2. En **Configuración del proyecto**, pon la zona horaria **(GMT-06:00) Hora central – Costa Rica**.
3. Ejecuta `vistaPreviaCCG2027`: no escribe nada, solo lista en el registro lo que se va a crear. Revísalo.
4. Ejecuta `crearCalendarioCCG2027`: crea el calendario «Programación CCG 2027» (si no existe) y los eventos. La primera vez Google pide permisos de Calendar.
5. Si se corta por el límite de 6 minutos de Apps Script, vuelve a ejecutarlo: no duplica, y retoma donde quedó.

### Cada cambio (sin tocar los teléfonos de nadie)

1. Edita este Markdown y corre `python3 generar_script.py`.
2. Pega el `apps-script/CalendarioCCG2027.gs` nuevo en el mismo archivo de Apps Script (reemplaza todo).
3. Ejecuta `sincronizarCCG2027`: crea lo nuevo, borra lo que ya no está y actualiza descripciones. No toca los eventos agregados a mano. Quien esté suscrito ve el cambio solo.
4. Actualiza la página: `cd web && npm run publicar` y sube los cambios a `main`.

`borrarEventosCCG2027` queda para empezar de cero (borra **solo** lo que creó el script).

### Hacer público el calendario (una sola vez)

Para que la gente se pueda suscribir, el calendario tiene que ser público:

1. Abre <https://calendar.google.com> en una computadora y entra a **Configuración** (el engranaje).
2. A la izquierda, en **Configuración de mis calendarios**, elige **Programación CCG 2027**.
3. En **Permisos de acceso a los eventos**, marca **Hacer que esté disponible públicamente** y elige **Ver todos los detalles del evento**.

La página arma sus botones de suscripción con `GOOGLE_CALENDAR_ID` (sección 1). Usa siempre la **dirección pública**; la «dirección secreta en formato iCal» no se comparte.

### Cómo se suscribe la gente

En la página, el botón **Suscribirme al calendario** abre una guía que reconoce el dispositivo. El enlace directo a la guía es `https://luisdgo2000.github.io/calendario-ccg-2027/#suscribirse`, para mandarlo por WhatsApp.

- **iPhone:** un botón abre el diálogo de suscripción del Calendario (`webcal://`). Se oculta o se quita desde **Calendarios**.
- **Android:** el botón abre Chrome (no la app ni el navegador de WhatsApp) en `calendar.google.com/calendar/render?cid=…`, la persona toca «Agregar» y el calendario pasa solo a la app Google Calendar (y al calendario de Samsung si la cuenta está en el teléfono). Google no permite suscribirse desde su app, por eso se hace en el navegador. Plan B: en Chrome, ⋮ → «Sitio para computadoras». Sin cuenta de Google: la app ICSx⁵ (de pago en Google Play, gratis en F-Droid).
- **Computadora, Outlook, Mac:** botón de Google Calendar o la dirección pública para copiar.
