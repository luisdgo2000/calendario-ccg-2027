# Reporte de pruebas · Calendario CCG 2027

Generado: 3/12/2026, 11:14:44 a. m.. Navegador: Chromium (Playwright 1.61) con GPU real.

## Pruebas funcionales: 87/87 pasan

| Grupo | Prueba | Resultado |
|---|---|---|
| Carga | El título dice «Programación 2027» | Pasa |
| Carga | La escena 3D cargó y se ve | Pasa |
| Carga | Abre en el mes de «hoy» (marzo con ?hoy=2027-03-15) | Pasa |
| Carga | La banda «Hoy» muestra los eventos del 15 de marzo | Pasa |
| Datos | Vista agenda: cada mes muestra todos sus eventos (total 331) | Pasa |
| Datos | Vista cuadricula: cada mes muestra todos sus eventos (total 331) | Pasa |
| Datos | Febrero (cuadrícula) dibuja las bandas de Semana de Oración, Ayuno y Semana libre | Pasa |
| Interacción | El filtro «Cultos» deja solo los cultos de febrero | Pasa |
| Teclado | La flecha derecha pasa a marzo | Pasa |
| Búsqueda | «bautismo» encuentra todos los eventos que lo mencionan (sin importar tildes) | Pasa |
| Búsqueda | «semana libre» encuentra las 6 semanas libres | Pasa |
| Accesibilidad | axe-core sin fallas graves (buscador abierto) | Pasa |
| Teclado | Escape cierra el buscador | Pasa |
| Detalle | El enlace #evento abre el detalle correcto | Pasa |
| Detalle | No inventa temporadas: el 6 de enero no cae en ninguna | Pasa |
| Accesibilidad | axe-core sin fallas graves (detalle abierto) | Pasa |
| Calendario | .ics de un evento: 1 evento, todo el día, 6 de enero | Pasa |
| Teclado | Escape cierra el detalle | Pasa |
| Detalle | El sábado 28 de agosto lista sus 4 actividades | Pasa |
| Detalle | Desde la lista del día se entra al evento y aparece «Volver» | Pasa |
| Detalle | El culto de las 6 p.m. muestra su hora real | Pasa |
| Navegación | El enlace #setiembre abre setiembre | Pasa |
| Calendario | .ics válido: líneas de 75 octetos o menos y fin de línea CRLF | Pasa |
| Suscripción | Ya no se ofrece descargar el año entero (llenaba el teléfono de eventos de todo el día) | Pasa |
| Suscripción | «Suscribirme al calendario» abre la guía y deja el enlace #suscribirse para compartirla | Pasa |
| Suscripción | En computadora abre la pestaña Computadora con el botón de Google Calendar | Pasa |
| Suscripción | El botón de Google lleva el ID público del calendario | Pasa |
| Suscripción | El enlace de Google usa «render?cid=» (el formato «u/0?cid=» pierde el calendario en Android) | Pasa |
| Suscripción | «Copiar dirección» copia la dirección pública .ics | Pasa |
| Suscripción | Las pestañas cambian de dispositivo | Pasa |
| Accesibilidad | axe-core sin fallas graves (guía de suscripción) | Pasa |
| Suscripción | La página nunca incluye la dirección secreta del calendario | Pasa |
| Contenido | Ningún guion largo (— o –) en el texto visible | Pasa |
| Accesibilidad | axe-core sin fallas graves (escritorio, modo claro) | Pasa |
| Carga | Sin errores de JavaScript en escritorio | Pasa |
| Portada | En escritorio usa efectos de cámara completos (bloom, tilt-shift, viñeta, MSAA) | Pasa |
| Portada | La portada 3D no recibe clics (es solo visual) | Pasa |
| Portada | Tocar el cafetal no abre ninguna fecha | Pasa |
| Portada | La cámara recorre la finca sola y pasa al mes siguiente | Pasa |
| Calendario | Al pasar el cursor por un día, su número crece y sus granos saltan | Pasa |
| Ficha | Al abrir un día, la ficha nace centrada en el día tocado (en pequeño, sin deformarse) y crece hasta su lugar | Pasa |
| Ficha | El día abierto queda marcado mientras se ve su ficha | Pasa |
| Ficha | El contenido entra escalonado y el pase se voltea como boleto | Pasa |
| Ficha | Al cerrar con el botón, la ficha vuelve encogiéndose hacia el día | Pasa |
| Ficha | Al cerrar, el día deja de estar marcado | Pasa |
| Calendario | El pulgar de Agenda/Cuadrícula se desliza hasta el botón activo | Pasa |
| Calendario | Al pasar el cursor por un evento, el resaltado se revela de izquierda a derecha | Pasa |
| Portada | Sin errores de JavaScript con las animaciones nuevas | Pasa |
| Movimiento | Con «reducir movimiento» la ficha no viaja desde el día (solo aparece) | Pasa |
| Cierre | escritorio, día de la cuadrícula: la X cierra, el velo solo se aclara y la ficha se desvanece sin estirarse | Pasa |
| Cierre | escritorio, actividad de la agenda: la X cierra, el velo solo se aclara y la ficha se desvanece sin estirarse | Pasa |
| Cierre | escritorio, actividad desde la búsqueda: la X cierra, el velo solo se aclara y la ficha se desvanece sin estirarse | Pasa |
| Cierre | teléfono, actividad de la agenda: la X cierra, el velo solo se aclara y la ficha se desvanece sin estirarse | Pasa |
| Portada | La planicie tiene árboles, arbustos, zacate, flores, piedras, cerca, carretas, mariposas y riachuelos | Pasa |
| Suscripción | En iPhone abre su pestaña y el botón correcto (webcal://) | Pasa |
| Suscripción | En iPhone la guía tiene pasos numerados, ayuda y cómo quitarlo | Pasa |
| Suscripción | En Android abre su pestaña y el botón correcto (Chrome → Google Calendar) | Pasa |
| Suscripción | En Android la guía tiene pasos numerados, ayuda y cómo quitarlo | Pasa |
| Suscripción | Android abre Chrome con el calendario y, si no hay Chrome, el mismo enlace en el navegador | Pasa |
| Suscripción | Android sin cuenta de Google: ICSx⁵ con la dirección puesta (o su página en Google Play) | Pasa |
| Suscripción | La guía de Android explica que se agrega desde Chrome y ofrece «Sitio para computadoras» como plan B | Pasa |
| Suscripción | La sección «Sin cuenta de Google» tiene el botón de ICSx⁵ y no dice que es gratis en Google Play | Pasa |
| Suscripción | dist/index.html no contiene la dirección secreta | Pasa |
| Suscripción | dist/calendario-ccg-2027.html no contiene la dirección secreta | Pasa |
| Carga | En una pantalla baja (1280×640) la página arranca arriba, sin desplazarse sola | Pasa |
| Accesibilidad | axe-core sin fallas graves (modo oscuro) | Pasa |
| Tema | Cambiar de oscuro a claro con la página abierta no da errores | Pasa |
| Teléfono | 320px: sin desplazamiento horizontal | Pasa |
| Teléfono | 320px: sin errores de JavaScript | Pasa |
| Teléfono | 360px: sin desplazamiento horizontal | Pasa |
| Teléfono | 360px: sin errores de JavaScript | Pasa |
| Teléfono | 390px: sin desplazamiento horizontal | Pasa |
| Teléfono | La barra inferior aparece al pasar la portada | Pasa |
| Teléfono | Botones con área táctil de al menos 44 × 40 px | Pasa |
| Teléfono | El botón «siguiente» de la barra pasa a abril | Pasa |
| Teléfono | Arrastrar la hoja hacia abajo la cierra | Pasa |
| Accesibilidad | axe-core sin fallas graves (teléfono 390px) | Pasa |
| Teléfono | 390px: sin errores de JavaScript | Pasa |
| Teléfono | 414px: sin desplazamiento horizontal | Pasa |
| Teléfono | 414px: sin errores de JavaScript | Pasa |
| Movimiento | Con «reducir movimiento» la escena no se anima sola (dibuja solo cuando cambia algo) | Pasa |
| Movimiento | …ni se mueve al cambiar de mes abajo: la portada es independiente del calendario | Pasa |
| Rendimiento | En reposo la escena dibuja a unos 30 cuadros por segundo (ahorra batería) | Pasa |
| Rendimiento | Fuera de la vista la escena se detiene | Pasa |
| Respaldo | Sin WebGL: el calendario funciona y queda el campo dibujado con CSS | Pasa |
| Respaldo | Con WebGL por software (sin GPU) no se carga el 3D y la página sigue ágil | Pasa |
| Archivo único | Abre desde el archivo, sin servidor, con la escena 3D | Pasa |

## Escritorio (sin límites): 11/11 metas cumplidas

| Métrica | Resultado | Meta | |
|---|---|---|---|
| LCP (pintura del contenido principal) | 88 ms | < 1200 ms | Pasa |
| CLS (saltos de diseño) | 0.000 | < 0.05 | Pasa |
| TBT (bloqueo del hilo, incluye cargar el 3D) | 11 ms | < 100 ms | Pasa |
| Peso inicial transferido (sin el 3D) | 115.9 KB | < 130 KB | Pasa |
| Peso del 3D (three.js, se baja después) | 156.3 KB | < 180 KB | Pasa |
| Fluidez en reposo (cuadros/s de la página) | 119.7 | ≥ 55 | Pasa |
| Recorrido de la portada 3D (con efectos): p95 por cuadro | 16.6 ms | < 25 ms | Pasa |
| Pasar el cursor por 18 días de la cuadrícula: p95 por cuadro | 9.9 ms | < 25 ms | Pasa |
| Desplazamiento de la página: p95 por cuadro | 9.7 ms | < 25 ms | Pasa |
| Cambio de mes (DOM): p95 por cuadro | 9.4 ms | < 25 ms | Pasa |
| Abrir y cerrar una fecha (ficha que crece desde el día): p95 por cuadro | 9.3 ms | < 25 ms | Pasa |

FCP 88 ms · escena 3D lista a los 185 ms · 6 peticiones · memoria JS 9.5 MB · efectos de cámara: nivel alto (bloom, tilt-shift, viñeta, msaa) · resolución 1.75×.

| Escenario | Cuadros/s | p50 | p95 | Peor cuadro | Cuadros > 34 ms |
|---|---|---|---|---|---|
| Reposo en la portada | 119.7 | 8.3 ms | 10 ms | 10.4 ms | 0 % |
| Recorrido de la portada | 111.7 | 8.3 ms | 16.6 ms | 17.5 ms | 0 % |
| Cursor por la cuadrícula | 119.3 | 8.3 ms | 9.9 ms | 10.3 ms | 0 % |
| Desplazar la página | 118.9 | 8.3 ms | 9.7 ms | 16.7 ms | 0 % |
| Cambiar de mes | 119.4 | 8.3 ms | 9.4 ms | 10.3 ms | 0 % |
| Abrir y cerrar una fecha | 119.2 | 8.3 ms | 9.3 ms | 10.4 ms | 0 % |

## Teléfono medio (CPU ×4, Slow 4G): 10/10 metas cumplidas

| Métrica | Resultado | Meta | |
|---|---|---|---|
| LCP (pintura del contenido principal) | 492 ms | < 2500 ms | Pasa |
| CLS (saltos de diseño) | 0.000 | < 0.1 | Pasa |
| TBT (bloqueo del hilo, incluye cargar el 3D) | 76 ms | < 300 ms | Pasa |
| Peso inicial transferido (sin el 3D) | 115.9 KB | < 130 KB | Pasa |
| Peso del 3D (three.js, se baja después) | 156.3 KB | < 180 KB | Pasa |
| Fluidez en reposo (cuadros/s de la página) | 119.5 | ≥ 50 | Pasa |
| Recorrido de la portada 3D (con efectos): p95 por cuadro | 9.8 ms | < 34 ms | Pasa |
| Desplazamiento de la página: p95 por cuadro | 9.9 ms | < 34 ms | Pasa |
| Cambio de mes (DOM): p95 por cuadro | 9.9 ms | < 34 ms | Pasa |
| Abrir y cerrar una fecha (ficha que crece desde el día): p95 por cuadro | 10 ms | < 34 ms | Pasa |

FCP 408 ms · escena 3D lista a los 1893 ms · 6 peticiones · memoria JS 9.5 MB · efectos de cámara: nivel medio (bloom, viñeta) · resolución 1.5×.

| Escenario | Cuadros/s | p50 | p95 | Peor cuadro | Cuadros > 34 ms |
|---|---|---|---|---|---|
| Reposo en la portada | 119.5 | 8.3 ms | 9.8 ms | 10.3 ms | 0 % |
| Recorrido de la portada | 119.9 | 8.3 ms | 9.8 ms | 10.4 ms | 0 % |
| Desplazar la página | 119.4 | 8.3 ms | 9.9 ms | 10.4 ms | 0 % |
| Cambiar de mes | 117.7 | 8.3 ms | 9.9 ms | 49.7 ms | 0.2 % |
| Abrir y cerrar una fecha | 119.3 | 8.3 ms | 10 ms | 15.1 ms | 0 % |

## Cómo leer esto

- **LCP, CLS y TBT** son las métricas de Core Web Vitals que usa Google. El TBT aquí es más estricto que el de Lighthouse: cuenta también la carga del 3D.
- **Cuadros/s** mide la fluidez de la página completa. En reposo, la escena 3D se dibuja a ~30 cuadros por segundo a propósito para ahorrar batería; la página sigue respondiendo a 60.
- **p95 por cuadro**: el 95 % de los cuadros tardó menos que eso. 16,7 ms = 60 cuadros/s; 33 ms = 30 cuadros/s.
- El perfil de teléfono emula la CPU y la red de un teléfono de gama media, pero la GPU es la de esta computadora. En un teléfono real la escena baja sola su resolución si va lenta.
- Sin WebGL, con «ahorro de datos» o en redes 2G, el 3D no se descarga y queda un campo dibujado con CSS.
