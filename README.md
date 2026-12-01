# Programación CCG 2027

El calendario del año 2027 de la iglesia CCG: todos los eventos, mes a mes, en una página web que se puede compartir y en Google Calendar.

**Ver el calendario:** <https://luisdgo2000.github.io/calendario-ccg-2027/>
**Suscribirse en el teléfono (iPhone o Android):** <https://luisdgo2000.github.io/calendario-ccg-2027/#suscribirse>

Todo sale de un solo archivo, [`PROGRAMACION_CCG_2027.md`](PROGRAMACION_CCG_2027.md), leído del PDF oficial de la programación. De ahí se generan:

- **La página web** (`web/`): agenda y cuadrícula por mes, búsqueda, filtros, ficha de cada evento con «Agregar a mi calendario» y «Compartir». La portada es una finca de café en 3D donde cada mes es una parcela.
- **El script de Google Calendar** ([`apps-script/CalendarioCCG2027.gs`](apps-script/CalendarioCCG2027.gs)): crea el calendario «Programación CCG 2027» con todos los eventos y lo mantiene al día con `sincronizarCCG2027`. La gente se suscribe a ese calendario desde la página, así que cada cambio les llega solo, sin tocar sus teléfonos.

Los horarios todavía no están definidos: la página dice «hora por confirmar».

## Requisitos

- Python 3.9 o superior (solo biblioteca estándar).
- Node.js 20 o superior, para construir y probar la página.

## Uso

### Cambiar un evento

1. Edita [`PROGRAMACION_CCG_2027.md`](PROGRAMACION_CCG_2027.md) (fecha, día y actividades, en el formato que ya trae).
2. Regenera lo que necesites:

```bash
python3 generar_script.py          # apps-script/CalendarioCCG2027.gs (valida cada fecha contra su día)
cd web && npm install              # una vez
npm run publicar                   # construye la página y la copia a docs/ (GitHub Pages)
npm test                           # pruebas funcionales y de velocidad
```

3. En Apps Script, pega el `.gs` nuevo y ejecuta `sincronizarCCG2027`: los suscritos reciben el cambio solos.
4. Sube los cambios a `main`: GitHub Pages publica `docs/` sola.

### Cargar en Google Calendar

Pega `apps-script/CalendarioCCG2027.gs` en un proyecto de [Apps Script](https://script.google.com), ejecuta `vistaPreviaCCG2027` para revisar y luego `crearCalendarioCCG2027`. Para que la gente se pueda suscribir, el calendario debe ser público en Google Calendar (Configuración → Permisos de acceso a los eventos). Los pasos completos están en la sección 6 del Markdown.

## Estructura

```
PROGRAMACION_CCG_2027.md   fuente única: configuración, reglas y todos los eventos
generar_script.py          Markdown → Apps Script (con validaciones)
generar_web.py             Markdown → web/src/datos.json
apps-script/               script para Google Calendar
web/                       página web: src/, pruebas/, build.mjs (ver web/README.md)
docs/                      página publicada (la sirve GitHub Pages)
PRODUCT.md, DESIGN.md      contexto del producto y sistema de diseño
```

## Seguridad

El proyecto no usa contraseñas, tokens ni llaves. El PDF original de la iglesia no se versiona.

## Documentación

- [`web/README.md`](web/README.md): cómo está hecha la página y sus pruebas.
- [`web/pruebas/resultados/REPORTE.md`](web/pruebas/resultados/REPORTE.md): último reporte de pruebas.
- [`DESIGN.md`](DESIGN.md) y [`CHANGELOG.md`](CHANGELOG.md).

## Licencia

Todos los derechos reservados. Ver [`LICENSE`](LICENSE).
