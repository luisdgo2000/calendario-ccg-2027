# Changelog

Todos los cambios notables de este proyecto se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [SemVer](https://semver.org/lang/es/).

## [1.2.0] - 2026-12-03

### Corregido

- Android: el botón «Agregar a mi Google Calendar» perdía el calendario. Google mandaba el enlace `u/0?cid=` a su versión móvil, que no permite agregar calendarios. Ahora usa `render?cid=`, que llega con el calendario, y abre Chrome (no el navegador de WhatsApp ni la app de Calendar, que no puede agregarlo).
- La guía decía que ICSx⁵ es gratis: es de pago en Google Play y gratis en F-Droid.

### Cambiado

- La guía de Android explica que el calendario se agrega en Chrome y luego aparece solo en la app, con «Sitio para computadoras» como plan B y un botón para abrir ICSx⁵ con la dirección puesta.

## [1.1.0] - 2026-12-01

### Agregado

- Suscripción al calendario de Google desde la página: guía «El calendario en tu teléfono» que reconoce iPhone, Android o computadora, con un botón por dispositivo, pasos simples, plan B y cómo ocultarlo o quitarlo. Enlace directo `#suscribirse` para compartir.
- `GOOGLE_CALENDAR_ID` en la configuración del Markdown; el generador rechaza la dirección secreta.
- `sincronizarCCG2027` en el Apps Script: deja Google Calendar igual al Markdown tocando solo lo que cambió.
- Los eventos con hora de referencia dicen «Hora por confirmar» en su descripción.
- Pruebas del Apps Script con un calendario simulado y pruebas de la suscripción.

### Cambiado

- «Agregar todo a mi calendario» (descarga del año, que no se actualizaba y llenaba el teléfono de eventos de todo el día) pasa a «Suscribirme al calendario».

### Corregido

- Al cerrar una actividad ya no hay tirón ni destello oscuro; en el teléfono la X vuelve a cerrar la ficha.

## [1.0.0] - 2026-12-01

### Agregado

- `PROGRAMACION_CCG_2027.md`: la programación 2027 completa (331 eventos por día y 22 de varios días), leída del PDF oficial, con sus reglas de interpretación y las dudas pendientes.
- `generar_script.py` y `apps-script/CalendarioCCG2027.gs`: carga a Google Calendar (vista previa, carga sin duplicados y borrado solo de lo creado por el script). Convive con el script de 2026 en el mismo proyecto de Apps Script.
- Calendario web (`web/`): agenda y cuadrícula por mes, búsqueda sin tildes, filtros por tipo, ficha de cada evento con «Agregar a mi calendario» (.ics) y «Compartir», enlaces directos y modo claro y oscuro.
- Portada 3D (three.js + postprocessing): la finca de 12 parcelas que se recorre sola, con planicie viva y efectos de cámara según el equipo.
- Animaciones del calendario con Motion: hover en la cuadrícula y la agenda, y la ficha que crece desde el día tocado.
- Pruebas con Playwright: 70 funcionales y 21 metas de velocidad (escritorio y teléfono medio emulado).
- Publicación en GitHub Pages desde `docs/` (`npm run publicar`).

### Pendiente

- Seis dudas de interpretación del PDF (sección 5 del Markdown).
- Horarios reales de las actividades.
