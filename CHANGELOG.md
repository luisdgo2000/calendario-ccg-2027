# Changelog

Todos los cambios notables de este proyecto se documentan aquí.
El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [SemVer](https://semver.org/lang/es/).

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
