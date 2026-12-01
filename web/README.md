# Calendario web · Programación CCG 2027

Página pública con los 353 eventos del año, una finca de café en 3D (three.js) como portada, búsqueda, filtros y botón para guardar eventos en el calendario del teléfono. Todo sale de `../PROGRAMACION_CCG_2027.md`.

## Qué publicar

| Archivo | Para qué |
|---|---|
| `dist/` (toda la carpeta) | Subir a un hosting o dominio. En GitHub se publica copiada en `../docs/` con `npm run publicar` (GitHub Pages: <https://luisdgo2000.github.io/calendario-ccg-2027/>). La página carga primero el contenido (26 KB) y después, en segundo plano, el 3D (136 KB). |
| `dist/calendario-ccg-2027.html` | Un solo archivo con todo adentro, para mandarlo por WhatsApp o correo. Funciona sin internet, salvo para compartir enlaces. |

**Hosting sugerido (gratis):** Netlify (arrastrar la carpeta `dist/` a app.netlify.com/drop), Cloudflare Pages o GitHub Pages. En un hosting propio, subir el contenido de `dist/` a la raíz del dominio.

Cuando ya tengas el dominio, reconstruye con su dirección para que la vista previa de WhatsApp y Facebook muestre la imagen:

```bash
SITIO_URL=https://tu-dominio.org npm run tarjeta
```

## Comandos

Requiere Node 20+ (en esta máquina: `~/Developer/.tooling/node/bin`) y Python 3.9+.

```bash
npm install            # una vez
npm run build          # datos desde el Markdown + sitio en dist/
npm run tarjeta        # imagen para compartir (og.png), ícono del iPhone y reconstruye
npm run servir         # ver dist/ en http://127.0.0.1:4173
npm test               # pruebas funcionales y de velocidad → pruebas/resultados/REPORTE.md
```

## Cambiar una fecha o un evento

1. Edita `../PROGRAMACION_CCG_2027.md` (la misma fuente que usa el Apps Script).
2. `npm run tarjeta` (reconstruye todo) y `npm test`.
3. Vuelve a subir `dist/`.

## Cómo está hecho

- `src/render.js`: arma el HTML del mes, la agenda, la cuadrícula y el detalle (funciones puras; el build las usa para pre-renderizar).
- `src/app.js`: navegación, hojas de detalle, búsqueda, archivos .ics, compartir y enlaces directos (`#marzo`, `#evento-2027-01-06-1`, `#dia-2027-08-28`, `#temporada-p3`). Para revisar otra fecha: `?hoy=2027-03-15`.
- `src/escena3d.js`: la portada, solo visual. La finca de 12 parcelas que se recorre sola, con nubes, pétalos, pájaros o luciérnagas y viento. Efectos de cámara con [postprocessing](https://github.com/pmndrs/postprocessing) (une varios efectos en una pasada): bloom, tilt-shift, viñeta y MSAA en escritorio; bloom a media resolución en teléfono; baja de nivel solo si el equipo va lento. Se dibuja solo cuando se ve y a ~30 cuadros por segundo en reposo. No se carga sin WebGL, con ahorro de datos, en 2G o con WebGL por software.
- Animaciones del calendario: CSS para el *hover* y [Motion](https://motion.dev) (versión mini, ~5 KB con resortes) para la ficha que crece desde el día tocado, el pulgar de Agenda/Cuadrícula y los filtros.
- `src/estilos.css`: diseño «almanaque de cosecha» (ver `../DESIGN.md`), claro y oscuro según el teléfono.
- Fuentes autoalojadas: Bricolage Grotesque y Atkinson Hyperlegible Next. Íconos: Phosphor.

## Pruebas

- `pruebas/apps-script.mjs`: el Apps Script contra un Google Calendar simulado (primera carga, sincronización que solo toca lo que cambió, sin tocar eventos agregados a mano).
- `pruebas/funcional.mjs`: datos completos por mes en agenda y cuadrícula, búsqueda, filtros, teclado, enlaces, archivos .ics válidos, teléfono de 320 a 414 px, arrastrar para cerrar, movimiento reducido, sin WebGL, WebGL por software, archivo único, guía de suscripción (iPhone, Android y computadora, sin la dirección secreta) y accesibilidad con axe-core (claro, oscuro y con diálogos abiertos).
- `pruebas/rendimiento.mjs`: LCP, CLS, TBT, peso transferido y fluidez (cuadros por segundo y p95) en escritorio y en un teléfono medio emulado (CPU ×4, red Slow 4G).
- `pruebas/lighthouse.mjs`: Lighthouse de Google. En la máquina donde se hizo no logró controlar el Chrome de Playwright (se cuelga incluso con una página vacía); con un Chrome normal instalado debería funcionar (`CHROME_PATH=... npm run lighthouse`).
