// Portada 3D, solo visual: el año como una finca de café con 12 parcelas (una por mes), cada una
// dispuesta como la hoja de su mes. La cámara recorre la finca sola, mes a mes, y las matas rebrotan
// al llegar. Efectos de cámara con «postprocessing» (pmndrs), que une varios efectos en una pasada.
// No recibe toques: el calendario se usa abajo. Se carga después del contenido.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, PlaneGeometry, ShaderMaterial, Mesh,
  InstancedMesh, CylinderGeometry, SphereGeometry, ShapeGeometry, Shape, BoxGeometry, MeshLambertMaterial,
  HemisphereLight, DirectionalLight, Object3D, Vector3, Vector2, BufferGeometry, BufferAttribute, Points,
  AdditiveBlending, MeshBasicMaterial, Sprite, SpriteMaterial, CanvasTexture, SRGBColorSpace,
  DoubleSide, HalfFloatType, UnsignedByteType, ConeGeometry, IcosahedronGeometry, DodecahedronGeometry,
} from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, TiltShiftEffect, VignetteEffect, KernelSize } from 'postprocessing';

// ---------- Medidas de la finca ----------
const COL = 1.2;
const FILA = 1.2;
const BALDOSA = 0.96;
const BASE = 0.12;
const ALTO_B = 0.16;
const TOPE = BASE + ALTO_B;
const SENDERO = 3.0;
const ANCHO_P = 7 * COL;
const FONDO_P = 6 * FILA;
const PASO_X = ANCHO_P + SENDERO;
const PASO_Z = FONDO_P + SENDERO;
const PARADA = 7.5;                 // segundos en cada parcela durante el recorrido

const TEMAS = {
  claro: {
    niebla: '#EEF2EC', pasto: '#a6b896', sendero: '#d9ccb4', cantero: '#5e4634', tierra: '#8a6c52', tierraFinde: '#977a5f',
    tallo: '#4f7b4c', hoja: '#3e7a47', luzCielo: '#ffffff', luzSuelo: '#9b8a6c', luzSol: '#fff3dc', rotulo: '#13201A', tabla: '#f6f1e6',
    brillo: 0.18, velo: 0.72, sombra: 0.32, nubes: 0.2, noche: false,
    bloomUmbral: 0.92, bloomIntensidad: 0.35, vineta: 0.26,
    copas: ['#5f8f4e', '#527f45', '#6c9a55', '#4a7740'], poro: '#e0812f', tronco: '#6b5040', arbusto: '#4f7b45',
    zacate: ['#7fa35f', '#6d9450', '#8db06a'], flores: ['#ffffff', '#f4d03f', '#e8a3c4', '#a04a96', '#f39c4a'], piedra: '#9a9388',
    madera: '#7a5a3f', carreta: '#c4402c', agua: '#8fc3cf', brilloAgua: 0.28, mariposas: ['#2b7bff', '#3d8cff', '#f2c230'],
    cat: { culto: '#2E7D46', oracion: '#4153B4', liderazgo: '#8A5A2B', ministerios: '#0E7C86', formacion: '#6E7D1C', amt: '#5B6677', especial: '#9C3D8F' },
    periodo: { libre: '#cfc6b8', ayuno: '#e2b33e', oracion: '#8f9ce6', especial: '#cf8fc6', ministerios: '#6fc0c7', amt: '#a7b2c2', liderazgo: '#d3a06c' },
  },
  oscuro: {
    niebla: '#0C1410', pasto: '#1b2a1d', sendero: '#3a3226', cantero: '#1d150e', tierra: '#3b2d21', tierraFinde: '#45362a',
    tallo: '#4e8456', hoja: '#5d9a66', luzCielo: '#9fb2ff', luzSuelo: '#1a140d', luzSol: '#c8d4ff', rotulo: '#E5EDE4', tabla: '#25352b',
    brillo: 0.85, velo: 0.7, sombra: 0.5, nubes: 0, noche: true,
    bloomUmbral: 0.3, bloomIntensidad: 1.15, vineta: 0.55,
    copas: ['#2c4a2c', '#263f27', '#335433', '#203820'], poro: '#8a4a1c', tronco: '#2e2219', arbusto: '#243b24',
    zacate: ['#2f4a2c', '#294226', '#365436'], flores: ['#cfd8c8', '#b9a54a', '#a9708c', '#7c3f74', '#a8683a'], piedra: '#3c3b36',
    madera: '#3a2a1d', carreta: '#6e2a1f', agua: '#1a3a46', brilloAgua: 0.4, mariposas: ['#2b7bff', '#3d8cff', '#f2c230'],
    cat: { culto: '#5CC27F', oracion: '#8E9CFF', liderazgo: '#D49A63', ministerios: '#3FC1CC', formacion: '#BFD05C', amt: '#9DABBF', especial: '#E182D5' },
    periodo: { libre: '#5c5446', ayuno: '#a07d1c', oracion: '#3f4c9c', especial: '#7c3f74', ministerios: '#1f6f76', amt: '#4c5768', liderazgo: '#7a5634' },
  },
};
const NOMBRES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const NIVELES = ['bajo', 'medio', 'alto'];

const utc = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const isoDe = (t) => new Date(t).toISOString().slice(0, 10);
const suave = (x) => 1 - Math.pow(1 - x, 3);
const vaiven = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const rebote = (x) => { const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

// Ruido para las sombras de las nubes (lo comparten el suelo y todos los materiales).
const GLSL_NUBES = `
  float hN(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(hN(i), hN(i+vec2(1.,0.)), f.x), mix(hN(i+vec2(0.,1.)), hN(i+vec2(1.,1.)), f.x), f.y); }
  float nubeEn(vec2 p){ p = p * .045 + vec2(uTiempo * .018, uTiempo * .008);
    return smoothstep(.48, .8, rN(p) * .65 + rN(p * 2.3) * .35); }`;

export function iniciar({ canvas, datos, mes = 1, hoy = '', reducido = false, oscuro = false, onListo }) {
  const anio = datos.anio;
  const t0 = Date.UTC(anio, 0, 1);
  const nDias = Math.round((Date.UTC(anio + 1, 0, 1) - t0) / 86400000);
  const indiceDe = (f) => Math.round((utc(f) - t0) / 86400000);
  const tactil = matchMedia('(pointer: coarse)').matches;

  // ---------- Parcelas y días ----------
  const parcelas = [];
  for (let m = 1; m <= 12; m++) {
    const r = Math.floor((m - 1) / 3), c = (m - 1) % 3;
    const desfase = (new Date(Date.UTC(anio, m - 1, 1)).getUTCDay() + 6) % 7;
    const enMes = new Date(Date.UTC(anio, m, 0)).getUTCDate();
    parcelas.push({ m, cx: (c - 1) * PASO_X, cz: -r * PASO_Z, desfase, nSem: Math.ceil((desfase + enMes) / 7) });
  }
  const porFecha = new Map();
  for (const e of datos.eventos) { if (!porFecha.has(e.f)) porFecha.set(e.f, []); porFecha.get(e.f).push(e.c); }
  const tipoDia = new Array(nDias).fill(null);
  const prioridad = { libre: 4, semana: 3, actividad: 2, ayuno: 1 };
  for (const p of datos.periodos) {
    for (let i = indiceDe(p.ini); i <= indiceDe(p.fin); i++) {
      if (!tipoDia[i] || prioridad[p.tipo] > prioridad[tipoDia[i].tipo]) tipoDia[i] = p;
    }
  }
  const dias = [];
  for (let i = 0; i < nDias; i++) {
    const f = isoDe(t0 + i * 86400000);
    const m = Number(f.slice(5, 7)), d = Number(f.slice(8, 10));
    const P = parcelas[m - 1];
    const k = P.desfase + d - 1, col = k % 7, w = Math.floor(k / 7);
    dias.push({ i, f, m, col, w, x: P.cx - ANCHO_P / 2 + (col + 0.5) * COL, z: P.cz - (P.nSem * FILA) / 2 + (w + 0.5) * FILA,
      evs: porFecha.get(f) || [], periodo: tipoDia[i] });
  }
  const conMata = dias.filter((d) => d.evs.length);

  // ---------- Motor ----------
  const renderer = new WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance', alpha: false, failIfMajorPerformanceCaveat: true });
  let dpr = Math.min(window.devicePixelRatio || 1, tactil ? 1.5 : 1.75);
  renderer.setPixelRatio(dpr);
  const scene = new Scene();
  const camera = new PerspectiveCamera(40, 1, 0.1, 160);
  let tema = TEMAS[oscuro ? 'oscuro' : 'claro'];
  scene.background = new Color(tema.niebla);
  scene.fog = new Fog(tema.niebla, 24, 64);
  const hemi = new HemisphereLight(tema.luzCielo, tema.luzSuelo, 1.55);
  const sol = new DirectionalLight(tema.luzSol, 1.5);
  sol.position.set(-7, 12, 6);
  scene.add(hemi, sol);
  const uniGlobal = { uTiempo: { value: 0 }, uNubes: { value: reducido ? tema.nubes * 0.6 : tema.nubes } };

  // ---------- Suelo: pasto afuera, sendero dentro de la finca, sombras de nubes ----------
  const finca = { x0: -1.5 * PASO_X, x1: 1.5 * PASO_X, z0: -3.5 * PASO_Z, z1: 0.5 * PASO_Z };
  const uniSuelo = { ...uniGlobal, uPasto: { value: new Color(tema.pasto) }, uSendero: { value: new Color(tema.sendero) }, uNiebla: { value: new Color(tema.niebla) },
    uCamara: { value: new Vector3() }, uCerca: { value: 24 }, uLejos: { value: 64 },
    uAgua: { value: new Color(tema.agua) }, uBrilloAgua: { value: tema.brilloAgua } };
  const suelo = new Mesh(new PlaneGeometry(220, 220, 1, 1), new ShaderMaterial({
    uniforms: uniSuelo,
    vertexShader: 'varying vec3 vM; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vM = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uPasto, uSendero, uNiebla, uCamara, uAgua; uniform float uCerca, uLejos, uTiempo, uNubes, uBrilloAgua; varying vec3 vM;
      ${GLSL_NUBES}
      float cauce(vec2 p, float base, float signo){ return abs(p.x - (base + signo * (sin(p.y * .11) * 2.4 + sin(p.y * .047 + 1.7) * 1.6))); }
      void main(){
        float dx = max(${finca.x0.toFixed(2)} - vM.x, vM.x - ${finca.x1.toFixed(2)});
        float dz = max(${finca.z0.toFixed(2)} - vM.z, vM.z - ${finca.z1.toFixed(2)});
        float fuera = smoothstep(-0.4, 0.8, max(dx, dz) + (rN(vM.xz * .6) - .5) * 1.4);
        vec3 sendero = uSendero * (.9 + .16 * rN(vM.xz * 4.));
        vec3 pasto = uPasto * (.82 + .3 * rN(vM.xz * 1.3)) * (.92 + .1 * rN(vM.xz * 9.));
        vec3 col = mix(sendero, pasto, fuera);
        // Dos riachuelos por la planicie: orilla de barro, agua que corre y destellos.
        float d = min(cauce(vM.xz, ${(finca.x0 - 7).toFixed(2)}, 1.), cauce(vM.xz, ${(finca.x1 + 7.5).toFixed(2)}, -1.));
        float agua = (1. - smoothstep(.72, .98, d)) * fuera;
        float orilla = (1. - smoothstep(.98, 1.6, d)) * fuera;
        vec3 colAgua = uAgua * (.86 + .28 * rN(vec2(vM.x * 2., vM.z * .6 - uTiempo * .9)));
        colAgua += uBrilloAgua * smoothstep(.74, .92, rN(vec2(vM.x * 5., vM.z * 1.6 - uTiempo * 1.7)));
        col = mix(col, col * .76, orilla * (1. - agua));
        col = mix(col, colAgua, agua);
        col *= 1. - uNubes * nubeEn(vM.xz);
        col = mix(col, uNiebla, smoothstep(uCerca, uLejos, length(vM - uCamara)));
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  }));
  suelo.rotation.x = -Math.PI / 2;
  suelo.position.set(0, 0, -1.5 * PASO_Z);
  scene.add(suelo);

  // ---------- Viento y nubes dentro de los materiales (todo en la GPU) ----------
  const inyectar = (mat, { viento = false, emisivo = null } = {}) => {
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniGlobal, { uMeceo: { value: reducido ? 0 : viento === true ? 0.022 : (viento || 0) } });
      s.vertexShader = 'uniform float uTiempo; uniform float uMeceo; varying vec3 vMundoN;\n' + s.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
          float fase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3;
        #else
          float fase = 0.0;
        #endif
        float alto = max(mvPosition.y - ${TOPE.toFixed(3)}, 0.0);
        mvPosition.x += sin(uTiempo * 1.3 + fase) * uMeceo * alto * alto;
        mvPosition.z += cos(uTiempo * 1.05 + fase) * uMeceo * 0.55 * alto * alto;
        vMundoN = mvPosition.xyz;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
      s.fragmentShader = `uniform float uTiempo; uniform float uNubes; varying vec3 vMundoN;\n${GLSL_NUBES}\n` + s.fragmentShader
        .replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 - uNubes * nubeEn(vMundoN.xz);\n#include <opaque_fragment>');
      if (emisivo) {
        s.uniforms.uBrillo = emisivo;
        s.fragmentShader = 'uniform float uBrillo;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor * uBrillo;');
      }
    };
  };

  // ---------- Canteros, bloques, matas, hojas, granos, sombras y letreros ----------
  const lambert = (opc = {}, iny) => { const m = new MeshLambertMaterial({ color: '#ffffff', ...opc }); inyectar(m, iny); return m; };
  const canteros = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), lambert(), 12);
  const bloques = new InstancedMesh(new BoxGeometry(BALDOSA, ALTO_B, BALDOSA).translate(0, ALTO_B / 2, 0), lambert(), nDias);
  const tallos = new InstancedMesh(new CylinderGeometry(0.035, 0.06, 1, 6, 1).translate(0, 0.5, 0), lambert({}, { viento: true }), conMata.length);
  const hojaForma = new Shape();
  hojaForma.moveTo(0, 0); hojaForma.quadraticCurveTo(0.15, 0.1, 0.34, 0); hojaForma.quadraticCurveTo(0.15, -0.1, 0, 0);
  const hojas = new InstancedMesh(new ShapeGeometry(hojaForma, 4), lambert({ side: DoubleSide }, { viento: true }), conMata.length * 2);
  const brillo = { value: tema.brillo };
  const granoInfo = [];
  conMata.forEach((d) => d.evs.forEach((c, k) => granoInfo.push({ d, k, c })));
  const granos = new InstancedMesh(new SphereGeometry(0.115, 14, 10), lambert({}, { viento: true, emisivo: brillo }), granoInfo.length);
  const postes = new InstancedMesh(new CylinderGeometry(0.06, 0.07, 1, 6).translate(0, 0.5, 0), lambert(), 12);
  const cvS = document.createElement('canvas'); cvS.width = cvS.height = 64;
  { const cx = cvS.getContext('2d'); const g = cx.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.fillRect(0, 0, 64, 64); }
  const matSombra = new MeshBasicMaterial({ map: new CanvasTexture(cvS), color: '#000000', transparent: true, opacity: tema.sombra, depthWrite: false });
  const sombras = new InstancedMesh(new PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2), matSombra, conMata.length);
  scene.add(canteros, bloques, sombras, tallos, hojas, granos, postes);

  const letreros = [];
  const pintarLetrero = (spr) => {
    const cv = spr.userData.cv, cx = cv.getContext('2d');
    cx.clearRect(0, 0, cv.width, cv.height);
    cx.fillStyle = tema.tabla;
    cx.beginPath(); cx.roundRect(6, 6, cv.width - 12, cv.height - 12, 26); cx.fill();
    cx.font = '800 80px Bricolage, "Atkinson", system-ui, sans-serif';
    cx.fillStyle = tema.rotulo; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(spr.userData.texto, cv.width / 2, cv.height / 2 + 4);
    spr.material.map.needsUpdate = true;
  };
  const posLetrero = (P) => [P.cx, P.cz - (P.nSem * FILA) / 2 - 1.0];
  parcelas.forEach((P) => {
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 150;
    const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    const spr = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: true }));
    spr.userData = { cv, texto: NOMBRES[P.m - 1] };
    const [x, z] = posLetrero(P);
    spr.position.set(x, 1.75, z); spr.scale.set(2.9, 0.68, 1);
    pintarLetrero(spr);
    scene.add(spr); letreros.push(spr);
  });

  // ---------- Colocación y crecimiento ----------
  const o = new Object3D();
  const altura = (n) => 0.55 + 0.27 * n;
  const crecer = new Float32Array(nDias).fill(reducido ? 1 : 0);
  const colocar = (soloMes = 0) => {
    conMata.forEach((d, j) => {
      if (soloMes && d.m !== soloMes) return;
      const g = Math.max(crecer[d.i], 0.001), h = altura(d.evs.length) * g;
      o.rotation.set(0, 0, 0);
      o.position.set(d.x, TOPE, d.z); o.scale.set(1, h, 1); o.updateMatrix(); tallos.setMatrixAt(j, o.matrix);
      o.position.y = TOPE + 0.004; o.scale.set(g, 1, g); o.updateMatrix(); sombras.setMatrixAt(j, o.matrix);
      for (let k = 0; k < 2; k++) {
        o.position.set(d.x, TOPE + h * (k ? 0.55 : 0.28), d.z);
        o.rotation.set(0, (d.i * 1.7 + k * Math.PI) % (Math.PI * 2), k ? 0.55 : 0.35);
        o.scale.setScalar(g * 1.25); o.updateMatrix(); hojas.setMatrixAt(j * 2 + k, o.matrix);
      }
    });
    granoInfo.forEach((gr, q) => {
      if (soloMes && gr.d.m !== soloMes) return;
      const d = gr.d, g = Math.max(crecer[d.i], 0.001), h = altura(d.evs.length);
      const a = gr.k * 2.39996 + d.i * 0.9;
      o.rotation.set(0, 0, 0);
      o.position.set(d.x + Math.cos(a) * 0.13, TOPE + (h - 0.1 - gr.k * 0.23) * g, d.z + Math.sin(a) * 0.13);
      o.scale.setScalar(g); o.updateMatrix(); granos.setMatrixAt(q, o.matrix);
    });
    tallos.instanceMatrix.needsUpdate = true; hojas.instanceMatrix.needsUpdate = true;
    granos.instanceMatrix.needsUpdate = true; sombras.instanceMatrix.needsUpdate = true;
  };
  parcelas.forEach((P, q) => {
    o.rotation.set(0, 0, 0);
    o.position.set(P.cx, 0, P.cz); o.scale.set(ANCHO_P + 0.5, BASE, P.nSem * FILA + 0.5); o.updateMatrix(); canteros.setMatrixAt(q, o.matrix);
    const [x, z] = posLetrero(P);
    o.position.set(x, 0, z); o.scale.set(1, 1.4, 1); o.updateMatrix(); postes.setMatrixAt(q, o.matrix);
  });
  dias.forEach((d) => { o.position.set(d.x, BASE, d.z); o.scale.set(1, 1, 1); o.updateMatrix(); bloques.setMatrixAt(d.i, o.matrix); });
  colocar();
  [canteros, bloques, postes].forEach((x) => { x.instanceMatrix.needsUpdate = true; x.computeBoundingSphere(); });
  const medirLimites = () => [tallos, hojas, granos, sombras].forEach((x) => x.computeBoundingSphere());
  if (reducido) medirLimites();

  // ---------- Planicie: árboles de sombra (poró), arbustos, zacate, flores, piedras, cerca, carretas ----------
  let semilla = 2027;
  const azar = () => { semilla |= 0; semilla = (semilla + 0x6D2B79F5) | 0; let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const entre = (a, b) => a + azar() * (b - a);
  const cauceX = (z, base, signo) => base + signo * (Math.sin(z * 0.11) * 2.4 + Math.sin(z * 0.047 + 1.7) * 1.6);
  const enCauce = (x, z, margen) => Math.abs(x - cauceX(z, finca.x0 - 7, 1)) < margen || Math.abs(x - cauceX(z, finca.x1 + 7.5, -1)) < margen;
  const enFinca = (x, z, m) => x > finca.x0 - m && x < finca.x1 + m && z > finca.z0 - m && z < finca.z1 + m;
  // La franja frente a la finca queda casi a los pies de la cámara: ahí solo van zacate y flores
  // (un árbol o una piedra ahí se vería como una mancha desenfocada detrás del título).
  const enFrente = (x, z) => z > finca.z1 - 1 && x > finca.x0 - 12 && x < finca.x1 + 12;
  const puntoPlanicie = (margenFinca, margenCauce, grande = true) => {
    for (let n = 0; n < 80; n++) {
      const x = entre(finca.x0 - 20, finca.x1 + 20), z = entre(finca.z0 - 14, finca.z1 + 17);
      if (!enFinca(x, z, margenFinca) && !enCauce(x, z, margenCauce) && !(grande && enFrente(x, z))) return [x, z];
    }
    return [finca.x0 - 12, finca.z0 + 6];
  };
  const k = tactil ? 0.6 : 1;
  const N = { arboles: Math.round(46 * k), arbustos: Math.round(70 * k), zacate: Math.round(420 * k), flores: Math.round(360 * k), piedras: Math.round(50 * k) };

  // Árboles: tronco + copa facetada (low-poly). Un tercio son poró, con la copa salpicada de naranja.
  const arboles = [];
  while (arboles.length < N.arboles) {
    const [x, z] = puntoPlanicie(2.2, 2.4);
    if (arboles.some((a) => Math.hypot(a.x - x, a.z - z) < 3.2)) continue;
    arboles.push({ x, z, h: entre(1.5, 2.6), r: entre(1.1, 1.9), giro: entre(0, 6.28), poro: azar() < 0.33, tono: Math.floor(azar() * 4) });
  }
  const troncos = new InstancedMesh(new CylinderGeometry(0.11, 0.18, 1, 6).translate(0, 0.5, 0), lambert({}, { viento: 0.002 }), arboles.length);
  const copas = new InstancedMesh(new IcosahedronGeometry(1, 1), lambert({ flatShading: true }, { viento: 0.0035 }), arboles.length);
  arboles.forEach((a, i) => {
    o.rotation.set(0, a.giro, 0);
    o.position.set(a.x, 0, a.z); o.scale.set(1, a.h, 1); o.updateMatrix(); troncos.setMatrixAt(i, o.matrix);
    o.position.set(a.x, a.h + a.r * 0.45, a.z); o.scale.set(a.r, a.r * 0.72, a.r); o.updateMatrix(); copas.setMatrixAt(i, o.matrix);
  });
  // Arbustos, zacate, flores y piedras
  const arbustos = new InstancedMesh(new IcosahedronGeometry(1, 0), lambert({ flatShading: true }, { viento: 0.03 }), N.arbustos);
  for (let i = 0; i < N.arbustos; i++) {
    const [x, z] = puntoPlanicie(1.4, 1.5); const r = entre(0.35, 0.8);
    o.rotation.set(0, entre(0, 6.28), 0); o.position.set(x, r * 0.45, z); o.scale.set(r, r * 0.75, r); o.updateMatrix(); arbustos.setMatrixAt(i, o.matrix);
  }
  const zacate = new InstancedMesh(new ConeGeometry(0.05, 0.46, 3).translate(0, 0.23, 0), lambert({}, { viento: 0.35 }), N.zacate);
  const puntasZacate = [];
  for (let i = 0; i < N.zacate; i++) {
    const [x, z] = puntoPlanicie(0.9, 1.15, false); const h = entre(0.6, 1.25);
    o.rotation.set(entre(-0.25, 0.25), entre(0, 6.28), entre(-0.25, 0.25)); o.position.set(x, 0, z); o.scale.set(1, h, 1); o.updateMatrix(); zacate.setMatrixAt(i, o.matrix);
    puntasZacate.push([x, 0.46 * h, z]);
  }
  const flores = new InstancedMesh(new IcosahedronGeometry(0.065, 0), lambert({}, { viento: 0.35 }), N.flores);
  for (let i = 0; i < N.flores; i++) {
    // Más de la mitad brotan en la punta de una mata de zacate; el resto, sueltas en la planicie.
    let px, py, pz;
    if (azar() < 0.55) [px, py, pz] = puntasZacate[Math.floor(azar() * puntasZacate.length)];
    else { [px, pz] = puntoPlanicie(0.9, 1.2, false); py = 0.2; }
    o.rotation.set(0, 0, 0); o.position.set(px + entre(-0.05, 0.05), py + 0.02, pz + entre(-0.05, 0.05)); o.scale.setScalar(entre(0.8, 1.3)); o.updateMatrix(); flores.setMatrixAt(i, o.matrix);
  }
  const piedras = new InstancedMesh(new DodecahedronGeometry(1, 0), lambert({ flatShading: true }), N.piedras);
  for (let i = 0; i < N.piedras; i++) {
    const cerca = i % 3 === 0;   // algunas a la orilla de los riachuelos
    let x, z;
    if (cerca) { z = entre(finca.z0 - 10, finca.z1 - 1); x = (i % 2 ? cauceX(z, finca.x0 - 7, 1) : cauceX(z, finca.x1 + 7.5, -1)) + (azar() < 0.5 ? -1 : 1) * entre(1.0, 1.5); }
    else [x, z] = puntoPlanicie(1.2, 1.2);
    const r = entre(0.18, 0.5);
    o.rotation.set(entre(0, 3), entre(0, 6.28), entre(0, 3)); o.position.set(x, r * 0.25, z); o.scale.set(r, r * 0.6, r * entre(0.8, 1.2)); o.updateMatrix(); piedras.setMatrixAt(i, o.matrix);
  }
  // Cerca de madera alrededor de la finca (con entrada al frente)
  const cx0 = finca.x0 + 0.4, cx1 = finca.x1 - 0.4, cz0 = finca.z0 + 0.2, cz1 = finca.z1 - 0.2;
  const tramos = [];
  const lado = (ax, az, bx, bz) => {
    const largo = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(largo / 2.4));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      if (az === cz1 && bz === cz1 && Math.abs((x0 + x1) / 2) < 1.8) continue;   // entrada
      tramos.push([x0, z0, x1, z1]);
    }
  };
  lado(cx0, cz1, cx1, cz1); lado(cx1, cz1, cx1, cz0); lado(cx1, cz0, cx0, cz0); lado(cx0, cz0, cx0, cz1);
  const postesCerca = new InstancedMesh(new BoxGeometry(0.12, 0.78, 0.12).translate(0, 0.39, 0), lambert(), tramos.length * 2);
  const reglas = new InstancedMesh(new BoxGeometry(1, 0.07, 0.06), lambert(), tramos.length * 2);
  tramos.forEach(([x0, z0, x1, z1], i) => {
    o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
    o.position.set(x0, 0, z0); o.updateMatrix(); postesCerca.setMatrixAt(i * 2, o.matrix);
    o.position.set(x1, 0, z1); o.updateMatrix(); postesCerca.setMatrixAt(i * 2 + 1, o.matrix);
    const largo = Math.hypot(x1 - x0, z1 - z0);
    o.rotation.set(0, -Math.atan2(z1 - z0, x1 - x0), 0); o.scale.set(largo, 1, 1);
    for (let r = 0; r < 2; r++) { o.position.set((x0 + x1) / 2, r ? 0.62 : 0.34, (z0 + z1) / 2); o.updateMatrix(); reglas.setMatrixAt(i * 2 + r, o.matrix); }
  });
  // Carretas típicas pintadas (patrimonio costarricense) en dos cruces de senderos
  const cvR = document.createElement('canvas'); cvR.width = cvR.height = 256;
  {
    const g = cvR.getContext('2d'); const cxr = 128;
    const anillos = [['#c4402c', 128], ['#f4c430', 112], ['#1f5fa8', 96], ['#ffffff', 80], ['#c4402c', 64], ['#f4c430', 40], ['#1f5fa8', 18]];
    for (const [col, r] of anillos) { g.fillStyle = col; g.beginPath(); g.arc(cxr, cxr, r, 0, 6.283); g.fill(); }
    g.strokeStyle = '#1b1b1b'; g.lineWidth = 6;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; g.beginPath(); g.moveTo(cxr + Math.cos(a) * 22, cxr + Math.sin(a) * 22); g.lineTo(cxr + Math.cos(a) * 120, cxr + Math.sin(a) * 120); g.stroke(); }
    for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * 6.283; g.fillStyle = i % 2 ? '#ffffff' : '#2e8b57'; g.beginPath(); g.arc(cxr + Math.cos(a) * 88, cxr + Math.sin(a) * 88, 9, 0, 6.283); g.fill(); }
  }
  const texRueda = new CanvasTexture(cvR); texRueda.colorSpace = SRGBColorSpace;
  const matRuedaLado = lambert(), matRuedaCara = new MeshLambertMaterial({ map: texRueda });
  inyectar(matRuedaCara);
  const CARRETAS = [[-PASO_X / 2, -PASO_Z / 2 - 0.2, 0.55], [PASO_X / 2, -2.5 * PASO_Z - 0.2, -0.4]];
  const cajas = new InstancedMesh(new BoxGeometry(1.0, 0.42, 1.55).translate(0, 0.62, 0), lambert(), CARRETAS.length);
  const lanzas = new InstancedMesh(new BoxGeometry(0.08, 0.08, 1.7).translate(0, 0.45, 1.55), lambert(), CARRETAS.length);
  const ruedas = new InstancedMesh(new CylinderGeometry(0.5, 0.5, 0.12, 28).rotateZ(Math.PI / 2), [matRuedaLado, matRuedaCara, matRuedaCara], CARRETAS.length * 2);
  CARRETAS.forEach(([x, z, giro], i) => {
    o.rotation.set(0, giro, 0); o.scale.set(1, 1, 1); o.position.set(x, 0, z); o.updateMatrix();
    cajas.setMatrixAt(i, o.matrix); lanzas.setMatrixAt(i, o.matrix);
    for (let r = 0; r < 2; r++) {
      const dx = (r ? 0.6 : -0.6);
      o.position.set(x + Math.cos(giro) * dx, 0.5, z - Math.sin(giro) * dx); o.updateMatrix(); ruedas.setMatrixAt(i * 2 + r, o.matrix);
    }
  });
  const planicie = [troncos, copas, arbustos, zacate, flores, piedras, postesCerca, reglas, cajas, lanzas, ruedas];
  planicie.forEach((x) => { x.instanceMatrix.needsUpdate = true; x.computeBoundingSphere(); });
  scene.add(...planicie);
  const colorearPlanicie = () => {
    const pc = new Color(), poro = new Color(tema.poro);
    arboles.forEach((a, i) => {
      troncos.setColorAt(i, pc.set(tema.tronco));
      pc.set(tema.copas[a.tono]); if (a.poro) pc.lerp(poro, 0.45); copas.setColorAt(i, pc);
    });
    for (let i = 0; i < N.arbustos; i++) arbustos.setColorAt(i, pc.set(tema.arbusto).offsetHSL(0, 0, ((i * 37) % 9 - 4) * 0.012));
    for (let i = 0; i < N.zacate; i++) zacate.setColorAt(i, pc.set(tema.zacate[i % 3]));
    for (let i = 0; i < N.flores; i++) flores.setColorAt(i, pc.set(tema.flores[i % 5]));
    for (let i = 0; i < N.piedras; i++) piedras.setColorAt(i, pc.set(tema.piedra).offsetHSL(0, 0, ((i * 53) % 7 - 3) * 0.02));
    for (let i = 0; i < postesCerca.count; i++) postesCerca.setColorAt(i, pc.set(tema.madera));
    for (let i = 0; i < reglas.count; i++) reglas.setColorAt(i, pc.set(tema.madera).offsetHSL(0, 0, 0.04));
    for (let i = 0; i < CARRETAS.length; i++) { cajas.setColorAt(i, pc.set(tema.carreta)); lanzas.setColorAt(i, pc.set(tema.madera)); }
    for (let i = 0; i < ruedas.count; i++) ruedas.setColorAt(i, pc.set(tema.noche ? '#6b6b6b' : '#ffffff'));
    planicie.forEach((x) => { if (x.instanceColor) x.instanceColor.needsUpdate = true; });
  };
  colorearPlanicie();

  // ---------- Color: la parcela del momento nítida, las demás veladas ----------
  const velo = new Float32Array(13);
  const veloMeta = new Float32Array(13);
  const c = new Color(), nieblaC = new Color();
  let bases = [];
  const calcularBases = () => {
    bases = dias.map((d) => {
      const b = new Color(d.col >= 5 ? tema.tierraFinde : tema.tierra);
      if (d.periodo) b.lerp(new Color(tema.periodo[d.periodo.tipo === 'ayuno' ? 'ayuno' : d.periodo.c] || tema.periodo.libre), d.periodo.tipo === 'libre' ? 0.6 : 0.55);
      return b;
    });
  };
  const colorear = () => {
    nieblaC.set(tema.niebla);
    const v = (m) => velo[m] * tema.velo;
    parcelas.forEach((P, q) => { canteros.setColorAt(q, c.set(tema.cantero).lerp(nieblaC, v(P.m))); postes.setColorAt(q, c); });
    dias.forEach((d) => bloques.setColorAt(d.i, c.copy(bases[d.i]).lerp(nieblaC, v(d.m))));
    conMata.forEach((d, j) => {
      tallos.setColorAt(j, c.set(tema.tallo).lerp(nieblaC, v(d.m)));
      hojas.setColorAt(j * 2, c.set(tema.hoja).lerp(nieblaC, v(d.m))); hojas.setColorAt(j * 2 + 1, c);
    });
    granoInfo.forEach((g, q) => granos.setColorAt(q, c.set(tema.cat[g.c] || tema.cat.ministerios).lerp(nieblaC, v(g.d.m))));
    [canteros, postes, bloques, tallos, hojas, granos].forEach((x) => { x.instanceColor.needsUpdate = true; });
    letreros.forEach((s, q) => { s.material.opacity = 1 - velo[q + 1] * 0.5; });
  };

  // ---------- Luciérnagas (de noche) ----------
  const nLuz = tactil ? 70 : 130;
  const geoLuz = new BufferGeometry();
  {
    const p = new Float32Array(nLuz * 3), f = new Float32Array(nLuz);
    for (let i = 0; i < nLuz; i++) { p[i * 3] = (Math.random() - 0.5) * 13; p[i * 3 + 1] = 0.5 + Math.random() * 2.6; p[i * 3 + 2] = (Math.random() - 0.5) * 11; f[i] = Math.random(); }
    geoLuz.setAttribute('position', new BufferAttribute(p, 3)); geoLuz.setAttribute('aFase', new BufferAttribute(f, 1));
  }
  const uniPart = { uTiempo: uniGlobal.uTiempo, uPixel: { value: dpr }, uCentro: { value: new Vector3() } };
  const luciernagas = new Points(geoLuz, new ShaderMaterial({
    uniforms: { ...uniPart, uColor: { value: new Color('#e9f59a') } }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `uniform float uTiempo, uPixel; uniform vec3 uCentro; attribute float aFase; varying float vB;
      void main(){ vec3 p = position + uCentro;
        p.x += sin(uTiempo * .35 + aFase * 6.283) * .45; p.y += sin(uTiempo * .6 + aFase * 12.) * .22; p.z += cos(uTiempo * .28 + aFase * 9.) * .45;
        vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = 52. * uPixel / -mv.z; vB = .45 + .55 * max(0., sin(uTiempo * 1.8 + aFase * 30.)); }`,
    fragmentShader: `uniform vec3 uColor; varying float vB;
      void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, 0., d); gl_FragColor = vec4(uColor * 1.6, a * a * vB);
        #include <colorspace_fragment>
      }`,
  }));
  luciernagas.frustumCulled = false;

  // ---------- Pétalos de flor de café (de día): caen girando con el viento ----------
  const nPet = tactil ? 40 : 75;
  const geoPet = new BufferGeometry();
  {
    const p = new Float32Array(nPet * 3), f = new Float32Array(nPet), g = new Float32Array(nPet);
    for (let i = 0; i < nPet; i++) { p[i * 3] = (Math.random() - 0.5) * 16; p[i * 3 + 2] = (Math.random() - 0.5) * 13; f[i] = Math.random(); g[i] = Math.random() * 6.283; }
    geoPet.setAttribute('position', new BufferAttribute(p, 3)); geoPet.setAttribute('aFase', new BufferAttribute(f, 1)); geoPet.setAttribute('aGiro', new BufferAttribute(g, 1));
  }
  const petalos = new Points(geoPet, new ShaderMaterial({
    uniforms: uniPart, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTiempo, uPixel; uniform vec3 uCentro; attribute float aFase; attribute float aGiro; varying float vGiro; varying float vAlfa;
      void main(){
        float H = 6.;
        float caida = mod(uTiempo * (.32 + aFase * .22) + aFase * H, H);
        vec3 p = position + uCentro; p.y = H + .3 - caida;
        p.x += sin(uTiempo * .7 + aFase * 20.) * .55 + caida * .45; p.z += cos(uTiempo * .5 + aFase * 13.) * .35;
        vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = 30. * uPixel / -mv.z;
        vGiro = aGiro + uTiempo * (1. + aFase * 1.8);
        vAlfa = smoothstep(0., .7, caida) * smoothstep(H, H - .9, caida);
      }`,
    fragmentShader: `varying float vGiro; varying float vAlfa;
      void main(){
        vec2 q = gl_PointCoord - .5; float s = sin(vGiro), co = cos(vGiro);
        q = vec2(co * q.x - s * q.y, s * q.x + co * q.y);
        float d = length(vec2(q.x * 2.1, q.y));
        float a = smoothstep(.5, .32, d) * vAlfa * .9;
        gl_FragColor = vec4(mix(vec3(1.), vec3(1., .93, .95), q.y + .5), a);
        #include <colorspace_fragment>
      }`,
  }));
  petalos.frustumCulled = false;

  // ---------- Pájaros (de día): una bandada que cruza la finca de vez en cuando ----------
  const ala = new BufferGeometry();
  ala.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -0.12, 0, 0, 0.16, -0.62, 0.02, 0.02, 0, 0, -0.12, 0.62, 0.02, 0.02, 0, 0, 0.16]), 3));
  ala.computeVertexNormals();
  const matPajaro = new MeshBasicMaterial({ color: '#2f3b33', side: DoubleSide, fog: true });
  matPajaro.onBeforeCompile = (s) => {
    s.uniforms.uTiempo = uniGlobal.uTiempo;
    s.vertexShader = 'uniform float uTiempo;\n' + s.vertexShader.replace('#include <begin_vertex>',
      `vec3 transformed = vec3(position);
       #ifdef USE_INSTANCING
         float f = instanceMatrix[3].x * .9 + instanceMatrix[3].z * 1.7;
       #else
         float f = 0.;
       #endif
       transformed.y += sin(uTiempo * 9. + f) * abs(position.x) * .55;`);
  };
  const nPaj = 7;
  const pajaros = new InstancedMesh(ala, matPajaro, nPaj);
  pajaros.frustumCulled = false;
  const CICLO_PAJ = 24;

  // Mariposas morpho (azules) y amarillas: revolotean sobre la parcela del momento (de día).
  const alaM = new BufferGeometry();
  alaM.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, -0.1, 0, 0, 0.1, -0.2, 0, 0.12, 0, 0, -0.1, -0.2, 0, 0.12, -0.18, 0, -0.14,
    0, 0, -0.1, 0.2, 0, 0.12, 0, 0, 0.1, 0, 0, -0.1, 0.18, 0, -0.14, 0.2, 0, 0.12]), 3));
  const matMariposa = new MeshBasicMaterial({ color: '#ffffff', side: DoubleSide, fog: true });
  matMariposa.onBeforeCompile = (sh) => {
    sh.uniforms.uTiempo = uniGlobal.uTiempo;
    sh.vertexShader = 'uniform float uTiempo;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `vec3 transformed = vec3(position);
       #ifdef USE_INSTANCING
         float f = instanceMatrix[3].x * 3.1 + instanceMatrix[3].z * 2.3;
       #else
         float f = 0.;
       #endif
       float a = sin(uTiempo * 17. + f) * 1.15;
       transformed.y = abs(position.x) * sin(a);
       transformed.x = position.x * cos(a);`);
  };
  const nMar = tactil ? 6 : 10;
  const mariposas = new InstancedMesh(alaM, matMariposa, nMar);
  mariposas.frustumCulled = false;
  for (let i = 0; i < nMar; i++) mariposas.setColorAt(i, new Color(tema.mariposas[i % 3]));
  const moverMariposas = (tiempo) => {
    mariposas.visible = !tema.noche && !reducido;
    if (!mariposas.visible) return;
    for (let i = 0; i < nMar; i++) {
      const t = tiempo * 0.55 + i * 9.7;
      const x = foco.x + Math.sin(t * 0.37 + i) * 4.6 + Math.sin(t * 1.9 + i * 2.1) * 0.35;
      const z = foco.y + Math.cos(t * 0.29 + i * 1.7) * 3.6 + Math.cos(t * 1.6 + i) * 0.3;
      const dx = Math.cos(t * 0.37 + i) * 0.37 * 4.6, dz = -Math.sin(t * 0.29 + i * 1.7) * 0.29 * 3.6;
      o.position.set(x, 1.5 + Math.sin(t * 1.3 + i) * 0.45, z);
      o.rotation.set(0, Math.atan2(dx, dz), 0); o.scale.setScalar(0.95); o.updateMatrix(); mariposas.setMatrixAt(i, o.matrix);
    }
    mariposas.instanceMatrix.needsUpdate = true;
  };

  scene.add(luciernagas, petalos, pajaros, mariposas);
  const aplicarModo = () => { luciernagas.visible = tema.noche; petalos.visible = !tema.noche; };
  aplicarModo();

  // ---------- Hoy ----------
  if (hoy && hoy.startsWith(String(anio))) {
    const d = dias[indiceDe(hoy)];
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const cx = cv.getContext('2d'); const g = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.35, 'rgba(255,200,120,.55)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    cx.fillStyle = g; cx.fillRect(0, 0, 64, 64);
    const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace;
    const farol = new Sprite(new SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: oscuro ? 1 : 0.6 }));
    farol.position.set(d.x, TOPE + (d.evs.length ? altura(d.evs.length) + 0.25 : 0.45), d.z); farol.scale.setScalar(0.65);
    scene.add(farol);
  }

  // ---------- Efectos de cámara (postprocessing): calidad según el equipo ----------
  // 2 alto: bloom + tilt-shift + viñeta + MSAA · 1 medio: bloom a media resolución + viñeta · 0 bajo: sin efectos.
  let nivel = tactil ? 1 : 2;
  const mediaPrecision = renderer.extensions.has('EXT_color_buffer_half_float') || renderer.extensions.has('EXT_color_buffer_float');
  let composer = null;
  const armarEfectos = () => {
    if (composer) { composer.dispose(); composer = null; }
    if (nivel === 0) return;
    composer = new EffectComposer(renderer, { frameBufferType: mediaPrecision ? HalfFloatType : UnsignedByteType, multisampling: nivel === 2 ? 4 : 0 });
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new BloomEffect({ mipmapBlur: true, luminanceThreshold: tema.bloomUmbral, luminanceSmoothing: 0.25, intensity: tema.bloomIntensidad, radius: 0.72, resolutionScale: nivel === 2 ? 1 : 0.5 });
    composer.addPass(new EffectPass(camera, bloom, new VignetteEffect({ offset: 0.32, darkness: tema.vineta })));
    // Tilt-shift: la parcela del momento nítida y la finca de fondo desenfocada, como una maqueta.
    if (nivel === 2) composer.addPass(new EffectPass(camera, new TiltShiftEffect({ offset: -0.02, focusArea: 0.66, feather: 0.3, kernelSize: KernelSize.MEDIUM })));
    composer.setSize(canvas.clientWidth || 1, canvas.clientHeight || 1, false);
  };

  // ---------- Cámara: recorre la finca sola, parcela por parcela ----------
  let mesTour = mes;
  const foco = new Vector2(parcelas[mes - 1].cx, parcelas[mes - 1].cz);
  const focoMeta = foco.clone();
  const paralaje = new Vector2(), paralajeMeta = new Vector2();
  let vertical = false;
  const pos = new Vector3(), mira = new Vector3();
  const posVista = new Vector3(4, 46, 18), miraVista = new Vector3(0, 0, -1.5 * PASO_Z);
  let pedir = () => {};
  const encuadrar = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    if (composer) composer.setSize(w, h, false);
    camera.aspect = w / h; vertical = camera.aspect < 0.9;
    camera.fov = vertical ? 48 : 38; camera.updateProjectionMatrix();
    uniPart.uPixel.value = renderer.getPixelRatio();
    pedir();
  };
  let intro = reducido ? 1 : 0;
  const ubicarCamara = (tiempo) => {
    const salto = Math.min(foco.distanceTo(focoMeta) * 0.3, 4.5);
    const deriva = reducido ? 0 : Math.sin(tiempo * 0.12) * 0.25;
    if (vertical) {
      pos.set(foco.x + 1.2 + paralaje.x + deriva, 20.5 + salto + paralaje.y, foco.y + 15.5);
      mira.set(foco.x + 0.1, 0, foco.y + 4.6);
    } else {
      pos.set(foco.x + 8.6 + paralaje.x + deriva, 13.6 + salto + paralaje.y, foco.y + 13.8);
      mira.set(foco.x - 4.4, 0, foco.y + 3.6);
    }
    if (intro < 1) { const e = vaiven(intro); pos.lerpVectors(posVista, pos, e); mira.lerpVectors(miraVista, mira, e); }
    const dist = pos.distanceTo(mira);
    scene.fog.near = uniSuelo.uCerca.value = dist + 4;
    scene.fog.far = uniSuelo.uLejos.value = dist + 42;
    camera.position.copy(pos); camera.lookAt(mira);
    uniSuelo.uCamara.value.copy(pos);
    uniPart.uCentro.value.set(foco.x, TOPE, foco.y + 0.5);
  };
  const moverPajaros = (tiempo) => {
    const t = (tiempo % CICLO_PAJ) / 9;                     // cruzan en 9 s y luego descansan
    pajaros.visible = !tema.noche && !reducido && t < 1;
    if (!pajaros.visible) return;
    const x0 = foco.x - 26 + t * 52;
    for (let i = 0; i < nPaj; i++) {
      const fila = Math.ceil(i / 2), lado = i % 2 ? 1 : -1;
      o.position.set(x0 - fila * 0.9, 7.2 + Math.sin(tiempo * 0.8 + i) * 0.15 + fila * 0.08, foco.y - 3 + lado * fila * 0.75);
      o.rotation.set(0, -Math.PI / 2 + 0.08, 0); o.scale.setScalar(0.85); o.updateMatrix(); pajaros.setMatrixAt(i, o.matrix);
    }
    pajaros.instanceMatrix.needsUpdate = true;
  };
  const brote = new Float32Array(nDias).fill(-1);
  const irA = (m, tiempo) => {
    mesTour = m;
    focoMeta.set(parcelas[m - 1].cx, parcelas[m - 1].cz);
    for (let q = 1; q <= 12; q++) veloMeta[q] = q === m ? 0 : 1;
    const llegada = tiempo + Math.min(0.8, foco.distanceTo(focoMeta) * 0.045);
    for (const d of conMata) if (d.m === m) brote[d.i] = llegada + (d.col + d.w * 2) * 0.03;
  };

  // ---------- Bucle (solo cuando se ve) ----------
  let visible = true, pedido = false, ultimo = 0, listo = false, tiempo = 0, lentos = 0, dibujados = 0, ultimoDibujo = 0;
  let broteActivo = false, proximaParada = Infinity;
  const asentada = () => intro >= 1 && foco.distanceTo(focoMeta) < 0.004 && paralaje.distanceTo(paralajeMeta) < 0.002 && !broteActivo
    && velo.every((x, k) => Math.abs(x - veloMeta[k]) < 0.002);
  const necesitaSeguir = () => visible && !document.hidden && (!reducido || !asentada());
  pedir = () => { if (!pedido && visible && !document.hidden) { pedido = true; requestAnimationFrame(cuadro); } };
  function cuadro(ahora) {
    pedido = false;
    const dt = Math.min(0.05, ultimo ? (ahora - ultimo) / 1000 : 0.016);
    ultimo = ahora;
    if (!reducido) tiempo += dt;

    // Calidad adaptable: si va lento, primero se quitan efectos y después se baja la resolución.
    if (dt > 1 / 38) lentos++; else lentos = Math.max(0, lentos - 1);
    if (lentos > 45) {
      lentos = 0;
      if (nivel > 0) { nivel--; armarEfectos(); } else if (dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); }
      encuadrar();
    }

    // En reposo solo se mueven viento, nubes, pétalos o luciérnagas: ~30 cuadros por segundo bastan.
    if (asentada() && listo && !reducido && ahora - ultimoDibujo < 31) { if (necesitaSeguir()) pedir(); return; }

    if (intro < 1) {
      intro = Math.min(1, intro + dt / 2.6);
      const P = parcelas[mesTour - 1];
      for (const d of conMata) {
        const lejos = Math.hypot(d.x - P.cx, d.z - P.cz) / 30;
        crecer[d.i] = suave(Math.min(1, Math.max(0, (intro - 0.1 - lejos * 0.4) / 0.45)));
      }
      colocar();
      if (intro === 1) { medirLimites(); proximaParada = tiempo + PARADA; }
    } else if (!reducido && tiempo >= proximaParada) {
      irA(mesTour % 12 + 1, tiempo);
      proximaParada = tiempo + PARADA;
    }
    let reColocar = broteActivo;
    broteActivo = false;
    for (const d of conMata) {
      if (brote[d.i] < 0) continue;
      const x = (tiempo - brote[d.i]) / 0.5;
      reColocar = true;
      if (x >= 1) { crecer[d.i] = 1; brote[d.i] = -1; } else { crecer[d.i] = x <= 0 ? 0.35 : 0.35 + 0.65 * rebote(x); broteActivo = true; }
    }
    if (reColocar) colocar(mesTour);

    foco.lerp(focoMeta, reducido ? 1 : 1 - Math.exp(-dt * 2.2));
    paralaje.lerp(paralajeMeta, reducido ? 1 : 1 - Math.exp(-dt * 3));
    if (intro >= 0.55) {
      let cambio = false;
      for (let m = 1; m <= 12; m++) {
        const antes = velo[m];
        velo[m] += (veloMeta[m] - velo[m]) * (reducido ? 1 : 1 - Math.exp(-dt * 5));
        if (Math.abs(veloMeta[m] - velo[m]) < 0.002) velo[m] = veloMeta[m];
        if (velo[m] !== antes) cambio = true;
      }
      if (cambio) colorear();
    }
    uniGlobal.uTiempo.value = tiempo;
    moverPajaros(tiempo);
    moverMariposas(tiempo);
    ubicarCamara(tiempo);
    if (composer) composer.render(dt); else renderer.render(scene, camera);
    dibujados++; ultimoDibujo = ahora;
    if (!listo) { listo = true; performance.mark('escena:lista'); onListo && onListo(); }
    if (necesitaSeguir()) pedir();
  }

  const io = new IntersectionObserver((ents) => { visible = ents[0].isIntersecting; if (visible) { ultimo = 0; pedir(); } });
  io.observe(canvas);
  const alCambiarVisibilidad = () => { if (!document.hidden) { ultimo = 0; pedir(); } };
  document.addEventListener('visibilitychange', alCambiarVisibilidad);
  const ro = new ResizeObserver(encuadrar);
  ro.observe(canvas);

  // Paralaje suave con el ratón (solo visual; la escena no recibe clics).
  const alMover = (e) => {
    if (e.pointerType !== 'mouse' || reducido || !visible) return;
    const r = canvas.getBoundingClientRect();
    if (e.clientY > r.bottom) return;
    paralajeMeta.set(((e.clientX - r.left) / r.width - 0.5) * 0.9, -((e.clientY - r.top) / r.height - 0.5) * 0.45);
    pedir();
  };
  window.addEventListener('pointermove', alMover, { passive: true });

  // ---------- Arranque ----------
  for (let m = 1; m <= 12; m++) veloMeta[m] = m === mes ? 0 : 1;
  if (reducido) velo.set(veloMeta);
  calcularBases();
  colorear();
  armarEfectos();
  encuadrar();
  ubicarCamara(0);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { letreros.forEach(pintarLetrero); pedir(); });
  pedir();

  return {
    cambiarTema(esOscuro) {
      tema = TEMAS[esOscuro ? 'oscuro' : 'claro'];
      scene.background.set(tema.niebla); scene.fog.color.set(tema.niebla);
      hemi.color.set(tema.luzCielo); hemi.groundColor.set(tema.luzSuelo); sol.color.set(tema.luzSol);
      uniSuelo.uPasto.value.set(tema.pasto); uniSuelo.uSendero.value.set(tema.sendero); uniSuelo.uNiebla.value.set(tema.niebla);
      uniSuelo.uAgua.value.set(tema.agua); uniSuelo.uBrilloAgua.value = tema.brilloAgua; colorearPlanicie();
      uniGlobal.uNubes.value = reducido ? tema.nubes * 0.6 : tema.nubes;
      brillo.value = tema.brillo; matSombra.opacity = tema.sombra;
      calcularBases(); colorear(); letreros.forEach(pintarLetrero); aplicarModo(); armarEfectos();
      pedir();
    },
    info() {
      const gl = renderer.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return { gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'desconocido', dpr, dibujados, nivel: NIVELES[nivel], mes: mesTour,
        efectos: nivel === 2 ? ['bloom', 'tilt-shift', 'viñeta', 'msaa'] : nivel === 1 ? ['bloom', 'viñeta'] : [],
        planicie: { arboles: arboles.length, arbustos: N.arbustos, zacate: N.zacate, flores: N.flores, piedras: N.piedras, tramosCerca: tramos.length, carretas: CARRETAS.length, mariposas: nMar, riachuelos: 2 },
        llamadas: renderer.info.render.calls, triangulos: renderer.info.render.triangles };
    },
    destruir() {
      io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', alCambiarVisibilidad);
      window.removeEventListener('pointermove', alMover);
      if (composer) composer.dispose();
      renderer.dispose();
    },
  };
}
