---
name: Programación CCG 2027
description: Almanaque de cosecha. El año de la iglesia como un cafetal que se puede leer.
colors:
  suelo: "#EEF2EC"
  superficie: "#F9FBF7"
  superficie-2: "#E4EBE2"
  tinta: "#13201A"
  tinta-2: "#46574B"
  hoja: "#2E6B3E"
  grano: "#B42318"
  grano-hondo: "#961C13"
  sobre-grano: "#FFFFFF"
  paja: "#B8860B"
  cielo: "#D9E4DA"
  cat-culto: "#2E7D46"
  cat-oracion: "#4153B4"
  cat-liderazgo: "#8A5A2B"
  cat-ministerios: "#0E7C86"
  cat-formacion: "#66741A"
  cat-amt: "#5B6677"
  cat-especial: "#9C3D8F"
  cat-libre: "#7D6B57"
typography:
  display-hero:
    fontFamily: "Bricolage, Atkinson, system-ui, sans-serif"
    fontSize: "clamp(4.6rem, 22vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.035em"
  display-mes:
    fontFamily: "Bricolage, Atkinson, system-ui, sans-serif"
    fontSize: "clamp(3rem, 14vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  numeral-dia:
    fontFamily: "Bricolage, Atkinson, system-ui, sans-serif"
    fontSize: "2.3rem"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "-0.04em"
  titulo-hoja:
    fontFamily: "Bricolage, Atkinson, system-ui, sans-serif"
    fontSize: "clamp(1.7rem, 6vw, 2.2rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.03em"
  cuerpo:
    fontFamily: "Atkinson, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
  versiculo:
    fontFamily: "Atkinson, system-ui, sans-serif"
    fontSize: "1.2rem"
    fontWeight: 400
    lineHeight: 1.45
rounded:
  contenedor: "14px"
  control: "999px"
spacing:
  margen-movil: "16px"
  margen-tableta: "28px"
  margen-escritorio: "44px"
  ancho-max: "1180px"
components:
  boton-primario:
    backgroundColor: "{colors.grano}"
    textColor: "{colors.sobre-grano}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "50px"
  boton-primario-hover:
    backgroundColor: "{colors.grano-hondo}"
  boton-secundario:
    backgroundColor: "{colors.superficie}"
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    padding: "0 22px"
    height: "50px"
  chip:
    textColor: "{colors.tinta}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "44px"
  chip-activo:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.suelo}"
  banda-proximo:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.contenedor}"
  rotulo-proximo:
    backgroundColor: "{colors.hoja}"
    textColor: "{colors.suelo}"
  pase:
    backgroundColor: "{colors.superficie-2}"
    rounded: "{rounded.contenedor}"
  hoja:
    backgroundColor: "{colors.superficie}"
    rounded: "{rounded.contenedor}"
---

## Overview

Un almanaque costarricense en una finca de café. El año 2027 de la iglesia CCG es una finca con 12 parcelas, una por mes, separadas por senderos (4 filas de 3, una por trimestre). Cada parcela es la hoja del mes en perspectiva: lunes a domingo de izquierda a derecha y las semanas de arriba hacia abajo. Cada día es un bloque de tierra y cada evento un grano de café, del color de su tipo, en la mata de su día. Las temporadas (ayuno, semanas libres, semanas de oración) tiñen los bloques. Un letrero con el nombre del mes encabeza cada parcela. El 3D (three.js) es la portada y una mejora: el programa se lee entero en el DOM, sin WebGL y sin movimiento.

Modo: *Operate*. La gente viene a encontrar un evento en segundos desde el teléfono. Público de todas las edades, incluidos adultos mayores: tipografía hiperlegible, contraste AA o mejor, áreas táctiles de 44 px.

## Colors

Estrategia: neutros de niebla y tinta verde, más **un solo color de acción**.

- **Grano (rojo cereza)** solo en lo que se puede tocar como acción principal: botones primarios y el anillo de selección del 3D. Nunca como estado decorativo.
- **Hoja (verde)** para identidad y estados: la cifra «2027», el rótulo «Hoy/Próximo», el día de hoy, los fines de semana y los títulos del pie.
- **Paja (dorado)** es exclusivo del ayuno. Ninguna categoría puede usar dorado.
- **Barbecho (pardo rayado)** marca las semanas libres: tierra en descanso.
- Siete categorías de evento con color fijo (culto, oración, liderazgo, ministerios, formación, AMT, especial). Siempre acompañadas de su nombre: el color nunca es la única pista.

El fondo de la página y la niebla del 3D son el mismo color, así el cafetal se disuelve en la página. Modo oscuro completo vía `prefers-color-scheme` (valores en el sidecar). Sin negro ni blanco puros de fondo.

## Typography

- **Bricolage Grotesque** (variable, autoalojada) para cifras y titulares a escala de almanaque: «2027», el nombre del mes, el número de cada día, el número del pase. Peso 700 a 800, interletrado negativo (mínimo -0.04em), máximo 6rem.
- **Atkinson Hyperlegible Next** (autoalojada) para todo lo que se lee: eventos, versículos, ayudas. Base 17 px en teléfono y 18 px en escritorio. Itálica solo en el versículo del mes.
- Cifras tabulares en toda la página.

## Layout

Teléfono primero. Una columna en menos de 760 px, con barra inferior fija (mes anterior, mes, siguiente, buscar) que aparece al pasar la portada. Desde 760 px, barra de meses fija arriba y cuadrícula de lunes a domingo por defecto. Ancho máximo 1180 px. Márgenes de 16, 28 y 44 px.

Orden de la página: portada 3D con título abajo a la izquierda y dos acciones; banda «Próximo/Hoy» montada sobre el borde inferior de la portada; mes (nombre, encargados, versículo, temporadas, filtros, agenda o cuadrícula); pie con visión, misión y «Suscribirme al calendario». Más espacio arriba de cada título que debajo.

## Elevation & Depth

Profundidad real en el 3D; en el DOM, dos sombras neutras teñidas con la tinta (nunca halos de color): `sombra` para elementos en reposo y `sombra-alta` para la banda Próximo, las hojas y la barra inferior. Desenfoque de fondo solo en las barras fijas que pasan sobre contenido en movimiento, con alternativa sólida para `prefers-reduced-transparency`.

## Shapes

Dos radios y una regla: **los controles de una línea son píldoras (999px); los contenedores y las filas son de 14px.** Las celdas de la cuadrícula no llevan radio: el contenedor de 14px las recorta. El pase lleva perforación (línea discontinua y dos muescas) entre la fecha y los datos.

## Components

- **Agenda:** fila por día con numeral grande y día de la semana; eventos como filas tocables con su grano de color; las temporadas entran como franjas («Empieza…/Continúa…»). Días de semana libre con baldosa de barbecho detrás de la fecha.
- **Cuadrícula:** número del día arriba, bandas de temporada en carriles debajo y luego los eventos; en teléfono, solo granos.
- **Pase (detalle):** hoja inferior en teléfono (arrastrable para cerrar) y diálogo centrado en escritorio. Fecha, horario («De noche, hora por confirmar» salvo el culto de las 6:00 p.m.), tipo, temporadas que lo contienen, encargados del mes, «Agregar a mi calendario» (.ics) y «Compartir».
- **Buscador:** en todo el año, sin importar tildes, con sugerencias.
- **Guía de suscripción («El calendario en tu teléfono»):** hoja con pestañas iPhone, Android y Computadora (abre la del dispositivo detectado), un botón primario por dispositivo (en Android abre Chrome, porque Google solo deja agregar calendarios desde el navegador), pasos numerados con los nombres exactos de los botones del teléfono resaltados como teclas, secciones plegables para el plan B y para ocultar o quitar, y una nota de que las horas son de referencia.
- **Portada 3D (solo visual, no recibe clics):** parte de la finca entera y baja al mes actual; luego recorre la finca sola, una parcela cada 7,5 s, y cada parcela rebrota al llegar. De día: sombras de nubes, pétalos de flor de café, una bandada de pájaros y mariposas morpho; de noche: luciérnagas; siempre: viento en la GPU. La planicie alrededor lleva árboles de sombra (poró con copa naranja), arbustos, zacate, flores silvestres, piedras, dos riachuelos con agua en movimiento, una cerca de madera con entrada y dos carretas típicas pintadas; los elementos grandes nunca van en la franja frente a la cámara (el tilt-shift los volvería manchas detrás del título). Efectos con `postprocessing` (pmndrs) según el equipo: escritorio bloom + tilt-shift (maqueta) + viñeta + MSAA; teléfono bloom a media resolución + viñeta; si va lento, baja de nivel solo.
- **Movimiento en el calendario:** al pasar el cursor por un día de la cuadrícula, su número crece y sus granos saltan en cadena; en la agenda, el resaltado de la fila se revela de izquierda a derecha y el grano salta. Al abrir una fecha en escritorio, la ficha crece desde el centro del día o evento tocado con escala uniforme (resorte de Motion; nunca se deforma ni se estira como franja) y al cerrar con el botón se encoge hacia él desvaneciéndose del todo junto con el velo; el día abierto queda enmarcado en verde. El contenido de la ficha entra escalonado y el pase se voltea como un boleto. El pulgar de Agenda/Cuadrícula se desliza con resorte. Acciones de teclado sin animación; con movimiento reducido, solo fundidos.

## Do's and Don'ts

- Hacer: generar todo desde `PROGRAMACION_CCG_2027.md`; nunca copiar eventos a mano.
- Hacer: decir «hora por confirmar» mientras no haya horarios reales.
- Hacer: dejar el 3D fuera cuando no hay WebGL, hay ahorro de datos o el WebGL es por software.
- No: usar rojo cereza en estados que no se tocan, ni dorado fuera del ayuno.
- No: rótulos pequeños en mayúsculas sobre los títulos, texto vertical rotado, franjas laterales de color en filas, ni guiones largos en el texto visible.
- No: mostrar los bloques de una hora del Google Calendar como si fueran horarios reales.
