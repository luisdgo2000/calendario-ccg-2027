// Construye el sitio desde src/ (y src/datos.json, que sale de PROGRAMACION_CCG_2027.md):
//   dist/index.html + dist/assets/escena-<hash>.js + dist/fuentes/   → para subir a un hosting o dominio
//   dist/calendario-ccg-2027.html                                    → un solo archivo para mandar
// Variable opcional SITIO_URL=https://tu-dominio para que la vista previa al compartir lleve la imagen.
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { indexar, htmlMes, htmlProximo, MESES } from './src/render.js';

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(RAIZ, 'src');
const DIST = path.join(RAIZ, 'dist');
const NM = path.join(RAIZ, 'node_modules');
const SITIO = (process.env.SITIO_URL || '').replace(/\/$/, '');
const UNICO = 'calendario-ccg-2027.html';

const datos = JSON.parse(await fs.readFile(path.join(SRC, 'datos.json'), 'utf8'));
const idx = indexar(datos);

// ---------- JavaScript ----------
const comun = { bundle: true, minify: true, format: 'esm', write: false, target: ['es2020', 'safari15'], logLevel: 'warning' };
const [appJs, escenaJs] = await Promise.all([
  build({ ...comun, entryPoints: [path.join(SRC, 'app.js')], legalComments: 'none' }),
  build({ ...comun, entryPoints: [path.join(SRC, 'escena3d.js')], legalComments: 'eof' }),
]);
const app = appJs.outputFiles[0].text;
const escena = escenaJs.outputFiles[0].text;
const hashEscena = createHash('sha256').update(escena).digest('hex').slice(0, 10);
const nombreEscena = `assets/escena-${hashEscena}.js`;

// ---------- Fuentes ----------
const FUENTES = {
  __F_BRICOLAGE__: ['@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2', 'bricolage-wght.woff2'],
  __F_ATK400__: ['@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-400-normal.woff2', 'atkinson-400.woff2'],
  __F_ATK700__: ['@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-700-normal.woff2', 'atkinson-700.woff2'],
  __F_ATK400I__: ['@fontsource/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-400-italic.woff2', 'atkinson-400-italica.woff2'],
};
const fuentes = {};
for (const [k, [rel, nombre]] of Object.entries(FUENTES)) fuentes[k] = { nombre, bytes: await fs.readFile(path.join(NM, rel)) };

const cssCrudo = await fs.readFile(path.join(SRC, 'estilos.css'), 'utf8');
async function css(enLinea) {
  let t = cssCrudo;
  for (const [k, f] of Object.entries(fuentes)) {
    t = t.replaceAll(k, enLinea ? `"data:font/woff2;base64,${f.bytes.toString('base64')}"` : `"fuentes/${f.nombre}"`);
  }
  return (await transform(t, { loader: 'css', minify: true, target: ['safari15', 'chrome100'] })).code;
}

// ---------- Íconos (Phosphor, SVG de la librería) ----------
const ICONOS = ['x', 'magnifying-glass', 'caret-left', 'caret-right', 'calendar-plus', 'share-network', 'list-bullets', 'squares-four', 'plant', 'arrow-right', 'apple-logo', 'android-logo', 'desktop', 'copy'];
const interior = async (n) => (await fs.readFile(path.join(NM, '@phosphor-icons/core/assets/regular', `${n}.svg`), 'utf8'))
  .replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
const simbolos = (await Promise.all(ICONOS.map(async (n) => `<symbol id="i-${n}" viewBox="0 0 256 256">${await interior(n)}</symbol>`))).join('');
const usar = (n) => `<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-${n}"></use></svg>`;
const planta = await interior('plant');
const favicon = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="64" fill="#13201A"/><g transform="translate(40 36) scale(.69)" fill="#6CC487">${planta}</g></svg>`)}`;

// ---------- Pre-render ----------
const generado = datos.generado;
const fechaBonita = (() => { const [y, m, d] = generado.split('-').map(Number); return `${d} de ${MESES[m - 1]} de ${y}`; })();
const botonesMeses = datos.meses.map((m) =>
  `<button class="mes-btn" data-mes="${m.n}" aria-current="${m.n === 1}" aria-label="${m.nombre}">${m.nombre.slice(0, 3)}</button>`).join('');
const seguro = (s) => s.replace(/<\/script/gi, '<\\/script');
const json = JSON.stringify(datos).replace(/</g, '\\u003c');

const plantilla = await fs.readFile(path.join(SRC, 'index.html'), 'utf8');
function armar({ enLinea, cssMin }) {
  const og = existsSync(path.join(DIST, 'og.png')) && !enLinea
    ? `<meta property="og:image" content="${SITIO ? `${SITIO}/og.png` : 'og.png'}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:image:alt" content="Programación CCG 2027 sobre un cafetal de noche">`
    : '';
  const apple = existsSync(path.join(DIST, 'icono-180.png')) && !enLinea ? '<link rel="apple-touch-icon" href="icono-180.png">' : '';
  const precargas = enLinea ? '' : ['__F_BRICOLAGE__', '__F_ATK400__']
    .map((k) => `<link rel="preload" href="fuentes/${fuentes[k].nombre}" as="font" type="font/woff2" crossorigin>`).join('\n');
  const reemplazos = {
    __ESCENA_URL__: enLinea ? '' : `./${nombreEscena}`,
    __OG_IMAGEN__: og + (SITIO && !enLinea ? `\n<meta property="og:url" content="${SITIO}/">\n<link rel="canonical" href="${SITIO}/">` : ''),
    __FAVICON__: favicon,
    __APPLE_ICON__: apple,
    __PRECARGAS__: precargas,
    __CSS__: cssMin,
    __ICONOS__: simbolos,
    __ICONO_PLANTA__: usar('plant'),
    __ICONO_COMPARTIR__: usar('share-network'),
    __ICONO_CAL__: usar('calendar-plus'),
    __ICONO_BUSCAR__: usar('magnifying-glass'),
    __ICONO_ANT__: usar('caret-left'),
    __ICONO_SIG__: usar('caret-right'),
    __ICONO_X__: usar('x'),
    __PROXIMO__: htmlProximo(idx, generado),
    __BOTONES_MESES__: botonesMeses,
    __MES__: htmlMes(idx, 1, { vista: 'agenda' }),
    __VISION__: datos.vision,
    __MISION__: datos.mision,
    __ACTUALIZADO__: fechaBonita,
    __TOTAL__: String(datos.eventos.length + datos.periodos.length),
    __DATOS__: json,
    __ESCENA_INLINE__: enLinea ? `<script type="text/plain" id="escena-src">${seguro(escena)}</script>` : '',
    __APP__: seguro(app),
  };
  const faltan = [...new Set(plantilla.match(/__[A-Z0-9_]+__/g))].filter((k) => !(k in reemplazos));
  if (faltan.length) throw new Error(`Marcadores sin reemplazar: ${faltan.join(', ')}`);
  let html = plantilla;
  for (const [k, v] of Object.entries(reemplazos)) html = html.split(k).join(v);
  return html;
}

await fs.mkdir(path.join(DIST, 'assets'), { recursive: true });
await fs.mkdir(path.join(DIST, 'fuentes'), { recursive: true });
for (const f of await fs.readdir(path.join(DIST, 'assets'))) if (f.startsWith('escena-')) await fs.rm(path.join(DIST, 'assets', f));
await fs.writeFile(path.join(DIST, nombreEscena), escena);
for (const f of Object.values(fuentes)) await fs.writeFile(path.join(DIST, 'fuentes', f.nombre), f.bytes);
const indexHtml = armar({ enLinea: false, cssMin: await css(false) });
const unicoHtml = armar({ enLinea: true, cssMin: await css(true) });
await fs.writeFile(path.join(DIST, 'index.html'), indexHtml);
await fs.writeFile(path.join(DIST, UNICO), unicoHtml);

// ---------- Resumen de pesos ----------
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const fila = (nombre, txt) => { const b = Buffer.from(txt); console.log(`  ${nombre.padEnd(34)} ${kb(b.length).padStart(10)}   gzip ${kb(gzipSync(b, { level: 9 }).length).padStart(9)}`); };
console.log('Listo → web/dist/');
fila('index.html (HTML+CSS+datos+app)', indexHtml);
fila('  de eso, app.js', app);
fila(`${nombreEscena} (three.js)`, escena);
fila(`${UNICO} (todo en uno)`, unicoHtml);
console.log(`  fuentes                             ${kb(Object.values(fuentes).reduce((a, f) => a + f.bytes.length, 0)).padStart(10)}   (woff2, ya comprimidas)`);
