// voxel.js — mundo TODO 3D de vóxeles para el motor Pixel RPG (18/11/2026).
// El escenario, los objetos y Chispa son modelos de cubos (InstancedMesh) con luz, sombras y niebla;
// se renderiza a 2× la resolución del búfer (360×640 en vertical) y se escala por vecino más cercano:
// así queda la "textura de píxel por encima" pero con calidad. La interfaz (ventanas, títulos, diálogo)
// sigue siendo pixel art 2D dibujada encima.
// Los objetos (props) van en una segunda pasada con cámara ortográfica en coordenadas de pantalla y se
// encuadran por su esfera envolvente: nunca se cortan por los bordes.
import * as THREE from './vendor/three.module.js';
import { W, H } from './px.js';

export const K = 2, RW = W * K, RH = H * K;
const cv = document.createElement('canvas'); cv.width = RW; cv.height = RH;
let R = null;
try {
  R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true });
  R.setPixelRatio(1); R.setSize(RW, RH, false);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.outputColorSpace = THREE.SRGBColorSpace; R.autoClear = false;
} catch (e) { console.warn('sin WebGL: no hay mundo de vóxeles', e); }
export const HAYVOX = !!R;
export const voxCanvas = cv;

// —— vóxeles ——
const hsh = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const BOX = new THREE.BoxGeometry(1, 1, 1);
export class Vox {
  constructor() { this.m = new Map(); this.glow = new Set(); }
  set(x, y, z, c) { this.m.set(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`, c); return this; }
  get(x, y, z) { return this.m.get(`${x},${y},${z}`); }
  del(x, y, z) { this.m.delete(`${Math.round(x)},${Math.round(y)},${Math.round(z)}`); return this; }
  box(x0, y0, z0, x1, y1, z1, c) { for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) this.set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); return this; }
  ball(cx, cy, cz, r, c, sy = 1) { const R2 = r * r; for (let x = Math.floor(-r); x <= r; x++) for (let y = Math.floor(-r * sy); y <= r * sy; y++) for (let z = Math.floor(-r); z <= r; z++) if (x * x + (y / sy) ** 2 + z * z <= R2 + r * .6) this.set(cx + x, cy + y, cz + z, typeof c === 'function' ? c(x, y, z) : c); return this; }
  cyl(cx, cz, y0, y1, r, c) { const R2 = r * r; for (let x = Math.floor(-r); x <= r; x++) for (let z = Math.floor(-r); z <= r; z++) if (x * x + z * z <= R2 + r * .6) for (let y = y0; y < y1; y++) this.set(cx + x, y, cz + z, typeof c === 'function' ? c(x, y, z) : c); return this; }
  luz(...cs) { cs.forEach(c => this.glow.add(c)); return this; }
  // malla: un InstancedMesh para lo iluminado y otro para lo que brilla; quita los cubos tapados por los 6 lados
  build(o = {}) {
    const jit = o.jit ?? .07, g = new THREE.Group(), lit = [], emi = [];
    for (const [k, c] of this.m) {
      const [x, y, z] = k.split(',').map(Number);
      if (this.m.has(`${x + 1},${y},${z}`) && this.m.has(`${x - 1},${y},${z}`) && this.m.has(`${x},${y + 1},${z}`) && this.m.has(`${x},${y - 1},${z}`) && this.m.has(`${x},${y},${z + 1}`) && this.m.has(`${x},${y},${z - 1}`)) continue;
      (this.glow.has(c) ? emi : lit).push([x, y, z, c]);
    }
    const mk = (arr, mat, sombra) => {
      if (!arr.length) return null;
      const im = new THREE.InstancedMesh(BOX, mat, arr.length), M = new THREE.Matrix4(), col = new THREE.Color();
      arr.forEach(([x, y, z, c], i) => { M.makeTranslation(x + .5, y + .5, z + .5); im.setMatrixAt(i, M); const j = 1 + (hsh(x, y, z) - .5) * 2 * jit; col.setHex(c).multiplyScalar(j); im.setColorAt(i, col); });
      im.castShadow = sombra && o.sombra !== false; im.receiveShadow = sombra && o.recibe !== false; g.add(im); return im;
    };
    mk(lit, new THREE.MeshLambertMaterial({ color: 0xffffff }), true);
    mk(emi, new THREE.MeshBasicMaterial({ color: 0xffffff }), false);
    if (o.centrar) { const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()); g.children.forEach(m => m.position.sub(c)); }
    return g;
  }
}

// —— paleta (ENDESGA-32, la misma del pixel art) ——
export const P = {
  ink: 0x181425, night: 0x262b44, dslate: 0x3a4466, slate: 0x5a6988, steel: 0x8b9bb4, silver: 0xc0cbdc, white: 0xffffff,
  red: 0xe43b44, crimson: 0xa22633, orange: 0xf77622, amber: 0xfeae34, yellow: 0xfee761, lime: 0x63c74d, green: 0x3e8948,
  dgreen: 0x265c42, teal: 0x193c3e, navy: 0x124e89, blue: 0x0099db, cyan: 0x2ce8f5, sand: 0xead4aa, tan: 0xe4a672,
  brown: 0xb86f50, dbrown: 0x733e39, umber: 0x3e2731, plum: 0x68386c, rose: 0xb55088, pink: 0xf6757a, skin: 0xe8b796,
};

// —— utilidades de escena ——
function cielo(cols) {   // degradado vertical como fondo
  const c = document.createElement('canvas'); c.width = 2; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
  cols.forEach((h, i) => gr.addColorStop(i / (cols.length - 1), '#' + h.toString(16).padStart(6, '0'))); g.fillStyle = gr; g.fillRect(0, 0, 2, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; return t;
}
function luces(scene, o = {}) {
  scene.add(new THREE.HemisphereLight(o.cielo ?? 0xbfd8ff, o.suelo ?? 0x3a4466, o.amb ?? 1.1));
  const d = new THREE.DirectionalLight(o.sol ?? 0xfff1d6, o.int ?? 2.2); d.position.set(...(o.dir || [-30, 50, 40])); d.castShadow = true;
  const s = o.sombra ?? 60; Object.assign(d.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 1, far: 300 }); d.shadow.mapSize.set(1024, 1024); d.shadow.bias = -.0008;
  d.target.position.set(...(o.mira || [0, 0, 0])); scene.add(d, d.target); return d;
}
function estrellas(scene, n = 160, r = 180, ymin = 10) {
  const p = []; for (let i = 0; i < n; i++) { const a = hsh(i, 1, 2) * Math.PI * 2, e = .08 + hsh(i, 3, 4) * 1.2; p.push(Math.cos(a) * Math.cos(e) * r, ymin + Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r - 40); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false })); scene.add(pts); return pts;
}
const cam = (fov = 45) => new THREE.PerspectiveCamera(fov, RW / RH, .5, 600);

// —— modelos (props) ——
const MOD = {};
export function modelo(nombre) { if (!MOD[nombre] && FAB[nombre]) { const g = FAB[nombre](); const s = new THREE.Box3().setFromObject(g).getBoundingSphere(new THREE.Sphere()); g.userData.r = s.radius; MOD[nombre] = g; } return MOD[nombre]; }
const FAB = {
  avion: () => {   // avión de línea: fuselaje blanco, alas plata, cola roja, ventanillas
    const v = new Vox();
    for (let x = -14; x <= 14; x++) { const r = x > 10 ? 2.6 - (x - 10) * .5 : x < -10 ? 2.6 - (-10 - x) * .35 : 2.6; for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (y * y + z * z <= r * r + .6) v.set(x, y, z, P.white); }
    for (let x = -10; x <= 9; x += 2) { v.set(x, 1, 3, P.navy); v.set(x, 1, -3, P.navy); }
    v.box(11, 0, -2, 13, 2, 3, P.navy);                       // cabina
    v.box(-4, -1, -18, 4, 0, 18, P.silver);                    // alas
    for (let z = -18; z < 18; z++) { const k = Math.abs(z) / 18 * 4 | 0; for (let x = -4; x < -4 + k; x++) v.del(x, -1, z); }
    v.box(-2, -4, -10, 3, -2, -7, P.slate); v.box(-2, -4, 7, 3, -2, 10, P.slate);   // motores
    v.box(-15, 1, -7, -11, 2, 7, P.silver);                    // estabilizador
    for (let y = 2; y < 10; y++) v.box(-15 + (y - 2) * .4 | 0, y, -1, -11 + (y - 2) * .3 | 0, y + 1, 1, P.red);
    v.set(0, -1, 18, P.red); v.set(0, -1, -18, P.lime); v.luz(P.red, P.lime);
    const g = v.build({ centrar: true }); g.rotation.set(.35, -.7, .12); const w = new THREE.Group(); w.add(g); return w;
  },
  torre: () => {
    const v = new Vox();
    v.cyl(0, 0, 0, 22, 2, (x, y) => y % 6 === 0 ? P.steel : P.silver);
    v.cyl(0, 0, 22, 23, 5, P.slate); v.cyl(0, 0, 23, 27, 5, (x, y, z) => (Math.abs(x) + Math.abs(z)) % 3 === 0 ? P.dslate : P.cyan);
    v.cyl(0, 0, 27, 28, 6, P.dslate); v.cyl(0, 0, 28, 29, 3, P.slate); v.box(0, 29, 0, 1, 33, 1, P.ink); v.set(0, 33, 0, P.red);
    v.luz(P.cyan, P.red);
    const g = v.build({ centrar: true }); g.rotation.x = .12; const w = new THREE.Group(); w.add(g); return w;
  },
  radar: () => {
    const v = new Vox();
    v.cyl(0, 0, 0, 3, 5, P.slate); v.cyl(0, 0, 3, 9, 1, P.silver);
    const w = new THREE.Group(); w.add(v.build({ centrar: false }));
    const a = new Vox();   // antena parabólica que gira
    for (let x = -8; x <= 8; x++) for (let y = -5; y <= 5; y++) { const z = Math.round((x * x) / 22 + (y * y) / 12); a.set(x, y, -z, P.white); a.set(x, y, -z - 1, P.silver); }
    a.box(0, -1, -3, 1, 1, 4, P.ink); a.set(0, 0, 4, P.lime); a.luz(P.lime);
    const ga = a.build(); ga.position.set(0, 11, 0); ga.rotation.x = -.35; ga.name = 'antena'; w.add(ga);
    w.children[0].position.y = 0; const b = new THREE.Box3().setFromObject(w), c = b.getCenter(new THREE.Vector3()); w.children.forEach(m => m.position.sub(c));
    const r = new THREE.Group(); r.add(w); return r;
  },
};

// Chispa en vóxeles: bombilla amarilla, casquillo a rayas, ojos cerrados, sonrisa roja y brazo que saluda
function chispaVox() {
  const g = new THREE.Group(), v = new Vox(), Rb = 7, cy = 15;
  v.ball(0, cy, 0, Rb, (x, y, z) => (x < -2 && y > 2 && z > 2) ? 0xfff6c0 : P.yellow);
  v.cyl(0, 0, 3, 8, 3.6, (x, y) => (y % 2 ? P.amber : P.dbrown)); v.cyl(0, 0, 1, 3, 2.6, P.dslate); v.set(0, 0, 0, P.ink);
  const front = (x, y) => Math.round(Math.sqrt(Math.max(0, Rb * Rb + Rb * .6 - x * x - (y - cy) ** 2)));
  for (const [x, y] of [[-4, 17], [-3, 18], [-2, 17], [2, 17], [3, 18], [4, 17]]) v.set(x, y, front(x, y), P.ink);   // ojos cerrados ^ ^
  v.set(0, 15, front(0, 15) + 1, P.orange); v.set(-1, 14, front(-1, 14) + 1, P.orange);                          // nariz <
  g.add(v.build({ jit: .04 }));
  const b = new Vox(); for (const [x, y] of [[-3, 0], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, 0]]) b.set(x, y, 0, P.red);
  const boca = b.build({ jit: 0 }); boca.position.set(0, 12, front(0, 12) + .2); boca.name = 'boca'; g.add(boca);
  const a = new Vox(); a.box(0, 0, 0, 2, 7, 2, P.yellow); const brazo = a.build(); brazo.position.set(-1, 0, -1);
  const hombro = new THREE.Group(); hombro.position.set(Rb - 1, cy + 1, -1); hombro.add(brazo); hombro.name = 'brazo'; g.add(hombro);
  g.userData.alto = cy + Rb + 1; return g;
}


const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ss = x => x * x * (3 - 2 * x);
function avionMundo(sc) { const m = modelo('avion').clone(); m.children[0].rotation.set(0, 0, 0); m.scale.setScalar(sc); return m; }
function pose(m, x, y, z, yaw, pitch, roll) { m.position.set(x, y, z); m.rotation.set(roll, yaw, 0, 'YXZ'); m.children[0].rotation.set(0, 0, pitch); }
// —— escenarios ——
const ESC = {};
const FABE = {
  aeropuerto: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.plum, P.rose]); s.fog = new THREE.Fog(0x3a2a4a, 90, 320);
    luces(s, { cielo: 0x9a8ac8, suelo: 0x7a7aa0, amb: 1.5, sol: 0xc8d0ff, int: 1.3, dir: [40, 70, 50], sombra: 120 });
    const v = new Vox();
    v.box(-160, -1, -90, 160, 0, 40, (x, y, z) => Math.abs(z) <= 7 ? P.night : P.dslate);                 // suelo y pista
    for (let x = -160; x < 160; x += 6) v.box(x, -1, 0, x + 3, 0, 1, P.white);
    for (let x = -160; x < 160; x += 2) { v.set(x, -1, -7, P.silver); v.set(x, -1, 7, P.silver); }
    v.box(-70, 0, -48, 10, 9, -34, P.slate); v.box(-72, 9, -50, 12, 10, -32, P.dslate);                  // terminal
    for (let x = -68; x < 8; x += 3) for (const y of [2, 5]) v.box(x, y, -34, x + 2, y + 2, -33, (hsh(x, y, 1) > .25) ? P.amber : P.navy);
    v.cyl(30, -40, 0, 26, 2, P.silver); v.cyl(30, -40, 26, 27, 6, P.slate);                               // torre de control
    v.cyl(30, -40, 27, 31, 6, (x, y, z) => (Math.abs(x) + Math.abs(z)) % 3 === 0 ? P.dslate : P.cyan); v.cyl(30, -40, 31, 32, 7, P.dslate);
    for (let i = 0; i < 34; i++) { const x = -150 + Math.floor(hsh(i, 9, 9) * 300), z = -80 - Math.floor(hsh(i, 8, 8) * 10), h = 6 + Math.floor(hsh(i, 7, 7) * 26); v.box(x, 0, z, x + 8, h, z + 8, P.night);
      for (let y = 2; y < h - 1; y += 3) if (hsh(i, y, 3) > .5) v.set(x + 3, y, z + 8, P.amber); }
    v.luz(P.cyan, P.amber); s.add(v.build());
    const luzP = new Vox(), luzA = new Vox();
    for (let x = -160; x < 160; x += 8) { luzP.set(x, 0, -8, P.cyan); luzP.set(x, 0, 8, P.cyan); luzA.set(x + 4, 0, -8, P.amber); luzA.set(x + 4, 0, 8, P.amber); }
    luzP.luz(P.cyan); luzA.luz(P.amber); const g1 = luzP.build(), g2 = luzA.build(); s.add(g1, g2);
    const bal = new Vox(); bal.set(30, 33, -40, P.red).luz(P.red); const gb = bal.build(); s.add(gb);
    [-40, 50].forEach((x, i) => { const m = avionMundo(.55); m.position.set(x, 4, -22); m.rotation.y = i ? Math.PI : 0; s.add(m); });
    const flota = Array.from({ length: 8 }, () => { const m = avionMundo(.55); s.add(m); m.visible = false; return m; });
    estrellas(s, 220, 220, 20);
    const c = cam(46);
    return { s, c, flota, upd(t) { g1.visible = Math.floor(t * 2) % 2 === 0; g2.visible = !g1.visible; gb.visible = Math.floor(t * 1.5) % 2 === 0; flota.forEach(m => m.visible = false);
      const x = Math.sin(t * .06) * 22; c.position.set(x, 9, 44); c.lookAt(x * .6, 7, -10); },
      acc: {
        // tres aviones aterrizan uno detrás de otro: descienden, levantan el morro, tocan pista y frenan
        aterrizajes(lt) {
          for (let i = 0; i < 3; i++) { const u = lt - i * 2.5; const m = flota[i]; if (u < 0) continue; m.visible = true;
            if (u < 3.4) { const k = u / 3.4; pose(m, -46 + 38 * k, 40 * (1 - k) ** 1.15 + 2.6, 0, 0, -.14 + .22 * ss(clamp((k - .75) / .25, 0, 1)), 0); }
            else { const r = Math.min(1, (u - 3.4) / 2.4), d = 36 * (r - r * r / 2); pose(m, -8 + d, 2.6, 0, 0, .08 * (1 - r), 0); } }
          c.position.set(-10, 8, 80); c.lookAt(-10, 5.5, 0);
        },
        // el cielo lleno: decenas de aviones cruzando a distintas alturas
        cielo_lleno(lt) {
          for (let i = 0; i < 8; i++) { const m = flota[i], dir = i % 2 ? -1 : 1, y = 40 + i * 8, z = -30 + (i % 3) * 18, x = ((i * 23 + lt * 16 * dir) % 90 + 90) % 90 - 45 - 12;
            m.visible = true; pose(m, x, y, z, dir > 0 ? 0 : Math.PI, 0, .15 * dir); }
          c.position.set(0, 10, 70); c.lookAt(0, 62, -20);
        },
      } };
  },
  radar: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.ink); s.fog = new THREE.Fog(P.ink, 40, 110);
    luces(s, { cielo: 0x4a6a5a, suelo: 0x181425, amb: .7, sol: 0x9fe8b0, int: .9, dir: [10, 40, 40], sombra: 40 });
    const v = new Vox();
    v.box(-40, -1, -30, 40, 0, 30, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? P.night : P.dslate);
    v.box(-40, 0, -16, 40, 34, -14, P.night);
    for (let i = -3; i <= 3; i++) { const x = i * 10 - 4;
      v.box(x, 0, -2, x + 8, 5, 4, P.slate); v.box(x, 5, 0, x + 8, 9, 2, P.dslate);
      v.box(x + 1, 6, 2, x + 7, 8, 3, (xx, yy) => (hsh(xx, yy, i) > .5 ? P.lime : P.dgreen));
      for (let k = 0; k < 6; k++) v.set(x + 1 + k, 5, 3, [P.amber, P.red, P.lime][(k + i + 9) % 3]); }
    v.luz(P.lime, P.amber, P.red); s.add(v.build());
    const tc = document.createElement('canvas'); tc.width = tc.height = 128; const tg = tc.getContext('2d');
    const tex = new THREE.CanvasTexture(tc); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
    const pan = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: tex })); pan.position.set(0, 18, -13.9); s.add(pan);
    const marco = new Vox(); marco.box(-14, 4, -15, 14, 32, -14, P.slate); s.add(marco.build());
    const glow = new THREE.PointLight(0x63c74d, 30, 40, 1.6); glow.position.set(0, 18, -6); s.add(glow);
    const c = cam(48); let ruta = -1;
    const pinta = t => {   // pantalla: anillos, barrido, aviones con estela y (si ruta ≥ 0) un avión guiado por su ruta
      tg.fillStyle = '#0b1a12'; tg.fillRect(0, 0, 128, 128); tg.strokeStyle = '#265c42'; tg.lineWidth = 1;
      for (let k = 1; k <= 4; k++) { tg.beginPath(); tg.arc(64, 64, k * 15, 0, Math.PI * 2); tg.stroke(); }
      tg.beginPath(); tg.moveTo(4, 64); tg.lineTo(124, 64); tg.moveTo(64, 4); tg.lineTo(64, 124); tg.stroke();
      const a = t * 1.6; for (let d = 0; d < 20; d++) { tg.strokeStyle = `rgba(99,199,77,${(1 - d / 20) * .7})`; tg.beginPath(); tg.moveTo(64, 64); tg.lineTo(64 + Math.cos(a - d * .03) * 60, 64 + Math.sin(a - d * .03) * 60); tg.stroke(); }
      for (let i = 0; i < 10; i++) { const ang = hsh(i, 2, 2) * 6.28, sp = 3 + hsh(i, 3, 3) * 3, ph = (t * sp + hsh(i, 4, 4) * 120) % 120 - 60;
        const x = 64 + Math.cos(ang) * ph, y = 64 + Math.sin(ang) * ph; tg.fillStyle = '#3e8948'; for (let k = 1; k < 4; k++) tg.fillRect(Math.round(x - Math.cos(ang) * k * 3), Math.round(y - Math.sin(ang) * k * 3), 1, 1);
        tg.fillStyle = '#bfff9f'; tg.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); }
      if (ruta >= 0) {   // ruta: entra por la izquierda, gira 90° y sigue hacia arriba
        const P0 = [10, 90], P1 = [64, 90], P2 = [64, 14], L1 = 54, L2 = 76, tot = L1 + L2, dib = clamp(ruta * 1.6, 0, 1) * tot;
        tg.strokeStyle = '#feae34'; tg.setLineDash([4, 3]); tg.beginPath(); tg.moveTo(...P0); tg.lineTo(P0[0] + Math.min(dib, L1), 90); if (dib > L1) tg.lineTo(64, 90 - (dib - L1)); tg.stroke(); tg.setLineDash([]);
        const av = clamp((ruta - .25) / .75, 0, 1) * tot, px = av < L1 ? P0[0] + av : 64, py = av < L1 ? 90 : 90 - (av - L1);
        tg.fillStyle = '#fee761'; tg.fillRect(Math.round(px) - 2, Math.round(py) - 2, 5, 5); tg.fillStyle = '#feae34'; tg.font = '8px monospace'; tg.fillText('IB3500', Math.round(px) + 4, Math.round(py) - 3);
      }
      tex.needsUpdate = true; glow.intensity = 24 + Math.sin(t * 3) * 6;
    };
    return { s, c, upd(t) { ruta = -1; pinta(t); const z = 46 - Math.sin(t * .05) * 6; c.position.set(Math.sin(t * .08) * 6, 14, z); c.lookAt(0, 15, -10); },
      acc: {
        // la cámara se acerca a la pantalla mientras el controlador traza la ruta de un avión
        pantalla(lt, dur, t) { ruta = clamp(lt / Math.max(1, dur - .3), 0, 1); pinta(t); const k = ss(clamp(lt / (dur * .7), 0, 1)); c.position.set(0, 16 + 2 * k, 48 - 26 * k); c.lookAt(0, 18, -14); },
      } };
  },
  aerovias: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, P.cyan, 0xd8f6ff]); s.fog = new THREE.Fog(0xbfe8ff, 140, 380);
    luces(s, { cielo: 0xd8f0ff, suelo: 0x3e8948, amb: 1.25, sol: 0xfff3d0, int: 2.4, dir: [-40, 80, 50], sombra: 140 });
    const tierra = new Vox(); for (let x = -40; x < 40; x++) for (let z = -40; z < 20; z++) { const f = hsh(x >> 2, 0, z >> 2); tierra.set(x, 0, z, f > .66 ? P.lime : f > .33 ? P.green : f > .1 ? P.sand : P.blue); }
    const gt = tierra.build({ jit: .03, sombra: false }); gt.scale.setScalar(6); gt.position.set(0, -70, -60); s.add(gt);
    const nubes = []; for (let i = 0; i < 10; i++) { const n = new Vox(); for (let k = 0; k < 4; k++) n.ball(k * 4 - 6, (k % 2) * 2, 0, 4 + (k % 3), P.white); const g = n.build({ jit: .03 }); g.position.set(-130 + i * 28, -26 + (i % 3) * 28, -50 - (i % 4) * 20); g.scale.setScalar(1.4); s.add(g); nubes.push(g); }
    const NIV = [-6, 6, 18, 30], carriles = NIV.map((y, i) => { const l = new Vox(), col = i % 2 ? P.cyan : P.orange; for (let x = 0; x < 300; x += 4) l.set(x, 0, 0, col); l.luz(col); const g = l.build({ sombra: false }); const piv = new THREE.Group(); piv.position.set(-150, y - 4, 0); piv.add(g); s.add(piv); return piv; });
    const flota = Array.from({ length: 8 }, () => { const m = avionMundo(.38); s.add(m); m.visible = false; return m; });
    const barra = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: P.yellow })); barra.visible = false; s.add(barra);
    const tope = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: P.yellow })); m.visible = false; s.add(m); return m; });
    const regla = (a, b, k) => {   // barra amarilla de a hasta (a→b)·k, con topes
      const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) * k; if (L < .1) return;
      barra.visible = true; barra.scale.set(dx ? L : 1.2, dy ? L : 1.2, 1.2); barra.position.set(a[0] + dx * k / 2, a[1] + dy * k / 2, 3);
      tope.forEach((m, i) => { m.visible = i === 0 || k >= 1; const p = i ? [a[0] + dx * k, a[1] + dy * k] : a; m.scale.set(dx ? 1.2 : 5, dx ? 5 : 1.2, 1.2); m.position.set(p[0], p[1], 3); });
    };
    const c = cam(46), base = t => { carriles.forEach(p => { p.scale.x = 1; p.visible = true; }); flota.forEach(m => m.visible = false); barra.visible = false; tope.forEach(m => m.visible = false);
      nubes.forEach((n, i) => { n.position.x = ((-130 + i * 28 + t * 2) % 280 + 280) % 280 - 140; }); };
    const vuelo = (t, n = 8) => { for (let i = 0; i < n; i++) { const L = i % 4, dir = L % 2 ? -1 : 1, x = ((i * 31 + L * 17 + t * 9 * dir) % 110 + 110) % 110 - 55; flota[i].visible = true; pose(flota[i], x, NIV[L], 0, dir > 0 ? 0 : Math.PI, 0, 0); } };
    return { s, c, upd(t) { base(t); vuelo(t); c.position.set(Math.sin(t * .05) * 4, 12, 92); c.lookAt(0, 12, 0); },
      acc: {
        // los carriles se dibujan de izquierda a derecha y cada avión se coloca en el suyo
        carriles(lt, dur, t) { carriles.forEach((p, i) => { p.scale.x = clamp((lt - i * .3) / 1.6, .001, 1); });
          for (let i = 0; i < 4; i++) { const m = flota[i], dir = i % 2 ? -1 : 1, y0 = NIV[i] + (i % 2 ? 7 : -7), k = ss(clamp((lt - .8 - i * .3) / 1.2, 0, 1)); m.visible = true; flota[i + 4].visible = false;
            pose(m, (i % 2 ? 9 : -9) + lt * 3 * dir, y0 + (NIV[i] - y0) * k, 0, dir > 0 ? 0 : Math.PI, 0, (1 - k) * .35 * dir); }
          c.position.set(0, 12, 92); c.lookAt(0, 12, 0); },
        // dos aviones en el mismo carril, separados ~9 km: la regla se estira entre los dos
        separacion(lt) { flota.forEach(m => m.visible = false); carriles.forEach((p, i) => p.visible = i === 1); const x = -26 + lt * 5, y = NIV[1];
          [0, 1].forEach(i => { flota[i].visible = true; pose(flota[i], x + i * 28, y, 0, 0, 0, 0); });
          regla([x + 6, y + 5], [x + 22, y + 5], ss(clamp((lt - .6) / 1.4, 0, 1)));
          c.position.set(x + 14, 12, 100); c.lookAt(x + 14, 9, 0); },
        // dos aviones se cruzan: uno pasa 300 m por encima del otro
        cruce(lt, dur) { flota.forEach(m => m.visible = false); carriles.forEach((p, i) => p.visible = i === 1 || i === 2); const u = lt / dur, xa = -24 + u * 48, xb = 24 - u * 48;
          flota[0].visible = flota[1].visible = true; pose(flota[0], xa, NIV[1], 0, 0, 0, 0); pose(flota[1], xb, NIV[2], 0, Math.PI, 0, 0);
          const k = ss(clamp((lt - dur * .35) / 1.2, 0, 1)); if (k > 0) regla([(xa + xb) / 2, NIV[1] + 3], [(xa + xb) / 2, NIV[2] - 3], k);
          c.position.set(0, 13, 88); c.lookAt(0, 11, 0); },
        // todos los carriles: los naranjas (impares) hacia el este, los cian (pares) hacia el oeste
        este_oeste(lt, dur, t) { vuelo(t * 1.6); c.position.set(0, 12, 96); c.lookAt(0, 12, 0); },
        // de frente: la cámara va detrás de un avión y el que viene de cara pasa por encima
        de_frente(lt, dur) { flota.forEach(m => m.visible = false); carriles.forEach(p => p.visible = false); const u = lt / dur, xa = -14 + u * 14, xb = 70 - u * 110;
          flota[0].visible = flota[1].visible = true; pose(flota[0], xa, NIV[1], 0, 0, 0, 0); pose(flota[1], xb, NIV[2], 0, Math.PI, 0, 0);
          c.position.set(xa - 20, NIV[1] + 4, 40); c.lookAt(xa + 10, NIV[1] - 1, 0); },
      } };
  },
  puerta: () => {   // cuarto final: pared de ladrillo, puerta con luz cálida y suelo de madera
    const s = new THREE.Scene(); s.background = new THREE.Color(P.ink); s.fog = new THREE.Fog(P.ink, 50, 120);
    luces(s, { cielo: 0x9a8ac8, suelo: 0x3e2731, amb: .8, sol: 0xffe2b0, int: 1.6, dir: [30, 50, 50], sombra: 50 });
    const v = new Vox();
    v.box(-40, -1, -20, 40, 0, 30, (x, y, z) => (z % 3 === 0 ? P.dbrown : P.brown));
    v.box(-40, 0, -14, 40, 40, -12, (x, y) => ((y % 4 === 0) || ((x + (y >> 2) * 3) % 7 === 0)) ? P.umber : (hsh(x, y, 0) > .5 ? P.crimson : 0x8a2a32));
    for (let y = 0; y < 22; y++) for (let x = -6; x < 6; x++) v.del(x, y, -13), v.del(x, y, -14);
    v.box(-6, 0, -16, 6, 22, -15, P.amber); v.box(-7, 22, -13, 7, 23, -11, P.slate);
    v.luz(P.amber); s.add(v.build());
    const l = new THREE.PointLight(0xfeae34, 120, 60, 1.6); l.position.set(0, 10, -10); s.add(l);
    estrellas(s, 0);
    const c = cam(44);
    return { s, c, upd(t) { l.intensity = 110 + Math.sin(t * 4) * 12; c.position.set(Math.sin(t * .07) * 8, 12, 46); c.lookAt(0, 11, -10); } };
  },
};

// ———————————————————— 19/11/2026: HD (píxeles), escaños (29-N) y GTA 6 (Leonida) ————————————————————
// utilidades nuevas: bloques dinámicos (un InstancedMesh que se recoloca cada fotograma), pantallas con textura y cámara "mira"
class Bloques {
  constructor(n, basic = false) { this.n = n; this.im = new THREE.InstancedMesh(BOX, basic ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
    this.im.castShadow = !basic; this.im.receiveShadow = !basic; this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.S = new THREE.Vector3(); this.V = new THREE.Vector3(); this.col = new THREE.Color(); this.i = 0;
    this.im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let k = 0; k < n; k++) this.im.setColorAt(k, this.col.setHex(0xffffff)); this.im.frustumCulled = false; }
  ini() { this.i = 0; return this; }
  pon(x, y, z, sx, sy, sz, c, ry = 0) { if (this.i >= this.n) return; this.Q.setFromEuler(this.E.set(0, ry, 0)); this.M.compose(this.V.set(x, y, z), this.Q, this.S.set(Math.max(1e-3, sx), Math.max(1e-3, sy), Math.max(1e-3, sz))); this.im.setMatrixAt(this.i, this.M); this.im.setColorAt(this.i, typeof c === 'number' ? this.col.setHex(c) : c); this.i++; }
  fin() { this.M.makeScale(0, 0, 0); for (let k = this.i; k < this.n; k++) this.im.setMatrixAt(k, this.M); this.im.count = this.n; this.im.instanceMatrix.needsUpdate = true; if (this.im.instanceColor) this.im.instanceColor.needsUpdate = true; }
}
function pantalla(w, h, pw, ph) { const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; const g = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex })); return { m, g, cv, tex }; }
// cámara en p mirando a q, con el objetivo algo por encima del centro (lo importante entre el 10 % y el 60 % de la altura)
function mira(c, p, q, sube = .1) { c.position.set(...p); const d = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); c.lookAt(q[0], q[1] - sube * d, q[2]); }
const lerp = (a, b, k) => a + (b - a) * k, hx = h => '#' + h.toString(16).padStart(6, '0');
function actor(n, sc = 1) { const m = modelo(n).clone(); m.scale.setScalar(sc); return m; }

// imagen de la "tele": atardecer en la costa con un velero; se dibuja a cualquier resolución
function paisaje(g, W2, H2, t) {
  const gr = g.createLinearGradient(0, 0, 0, H2 * .6); gr.addColorStop(0, '#124e89'); gr.addColorStop(.6, '#f6757a'); gr.addColorStop(1, '#feae34'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
  g.fillStyle = '#fee761'; g.beginPath(); g.arc(W2 * .68, H2 * .5, H2 * .16, 0, 7); g.fill();
  g.fillStyle = '#68386c'; g.beginPath(); g.moveTo(0, H2 * .62); g.lineTo(W2 * .18, H2 * .36); g.lineTo(W2 * .34, H2 * .55); g.lineTo(W2 * .48, H2 * .42); g.lineTo(W2 * .6, H2 * .62); g.fill();
  g.fillStyle = '#0099db'; g.fillRect(0, H2 * .6, W2, H2 * .4); g.fillStyle = '#2ce8f5'; for (let k = 0; k < 6; k++) g.fillRect(((k * 37 + t * 9) % 110) / 100 * W2 - W2 * .05, H2 * (.68 + k * .05), W2 * .12, Math.max(1, H2 * .012));
  const bx = ((t * 6) % 140) / 100 * W2 - W2 * .2; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(bx, H2 * .68); g.lineTo(bx + W2 * .06, H2 * .48); g.lineTo(bx + W2 * .07, H2 * .68); g.fill(); g.fillStyle = '#733e39'; g.fillRect(bx - W2 * .02, H2 * .68, W2 * .11, H2 * .04);
  g.fillStyle = '#3e8948'; g.fillRect(W2 * .06, H2 * .45, W2 * .015, H2 * .2); g.fillStyle = '#63c74d'; g.beginPath(); g.arc(W2 * .067, H2 * .44, H2 * .07, 0, 7); g.fill();
}
const _tmp = document.createElement('canvas'), _tg = _tmp.getContext('2d');
// pinta en la pantalla el paisaje a 'res' columnas (bloques nítidos) o, con borroso, estirado y suavizado
function emitir(P2, res, t, o = {}) {
  const { g, cv } = P2, w = Math.max(2, Math.round(res)), h = Math.max(2, Math.round(res * cv.height / cv.width)); _tmp.width = w; _tmp.height = h; paisaje(_tg, w, h, t);
  g.imageSmoothingEnabled = !!o.borroso; g.filter = o.borroso ? 'blur(2px)' : 'none'; g.drawImage(_tmp, 0, 0, cv.width, cv.height); g.filter = 'none';
  if (o.marca) { g.fillStyle = o.marcaCol || '#fee761'; g.fillRect(cv.width - 46, 6, 40, 20); g.fillStyle = '#181425'; g.font = 'bold 16px monospace'; g.fillText(o.marca, cv.width - 42, 22); }
  if (o.canal != null) { g.fillStyle = '#63c74d'; g.font = 'bold 20px monospace'; g.fillText('CH ' + o.canal, 8, 24); }
  P2.tex.needsUpdate = true;
}
function apagar(P2, k) { const { g, cv } = P2; g.fillStyle = '#0b0b12'; g.fillRect(0, 0, cv.width, cv.height); if (k > 0) { g.fillStyle = '#ffffff'; const hh = Math.max(1, cv.height * k * k); g.fillRect(cv.width * (.5 - k / 2), (cv.height - hh) / 2, cv.width * k, hh); } P2.tex.needsUpdate = true; }
// colores de la imagen a una rejilla de cols×filas
function rejilla(cols, filas) { _tmp.width = cols; _tmp.height = filas; paisaje(_tg, cols, filas, 3); const d = _tg.getImageData(0, 0, cols, filas).data, out = []; for (let i = 0; i < cols * filas; i++) out.push(new THREE.Color(`rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`)); return out; }
// letras 5×7 para escribir con vóxeles
const F57 = { P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'], I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'], E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'] };

Object.assign(FAB, {
  tele: () => {   // televisor plano con marco negro, peana y piloto rojo
    const v = new Vox(); v.box(-10, 0, 0, 10, 12, 2, P.ink); v.box(-9, 1, 2, 9, 11, 3, P.night); v.box(-2, -3, 0, 2, 0, 2, P.dslate); v.box(-5, -4, -2, 5, -3, 3, P.slate); v.set(8, 0, 2, P.red); v.luz(P.red);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  mando: () => {   // mando a distancia con botones de colores
    const v = new Vox(); v.box(-2, 0, -1, 2, 14, 1, P.dslate); v.box(-2, 14, -1, 2, 15, 1, P.slate); v.set(0, 12, 1, P.red);
    for (let y = 3; y < 11; y += 2) for (const x of [-1, 1]) v.set(x, y, 1, [P.silver, P.white][(y + x + 9) % 2]); v.set(-1, 1, 1, P.lime); v.set(1, 1, 1, P.cyan); v.luz(P.red, P.lime, P.cyan);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  urna: () => {   // urna transparente con ranura y papeletas dentro
    const v = new Vox(); for (let x = -5; x <= 5; x++) for (let y = 0; y <= 10; y++) for (let z = -4; z <= 4; z++) if (Math.abs(x) === 5 || Math.abs(z) === 4 || y === 0 || y === 10) v.set(x, y, z, (y === 10 || y === 0) ? P.navy : 0xd8f6ff);
    for (let x = -2; x <= 2; x++) v.del(x, 10, 0); for (let i = 0; i < 9; i++) v.box(-4 + (i % 4) * 2, 1 + (i >> 2), -2 + (i % 3) * 2, -2 + (i % 4) * 2, 2 + (i >> 2), -1 + (i % 3) * 2, P.white);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  escano: () => {   // escaño: sillón rojo con respaldo y patas
    const v = new Vox(); v.box(-3, 2, -3, 3, 4, 3, P.crimson); v.box(-3, 4, -3, 3, 10, -1, P.red); v.box(-4, 2, -3, -3, 6, 3, P.dbrown); v.box(3, 2, -3, 4, 6, 3, P.dbrown); v.box(-3, 0, -2, -2, 2, -1, P.ink); v.box(2, 0, -2, 3, 2, -1, P.ink); v.box(-3, 0, 1, -2, 2, 2, P.ink); v.box(2, 0, 1, 3, 2, 2, P.ink);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  coche: () => {   // descapotable retro de los 80, rosa con franja blanca
    const v = new Vox(); v.box(-10, 2, -4, 10, 5, 4, P.pink); v.box(-10, 4, -4, 10, 5, -3, P.white); v.box(-10, 4, 3, 10, 5, 4, P.white); v.box(-3, 5, -4, 4, 6, 4, P.rose); v.box(-6, 3, -3, 3, 6, 3, P.umber); v.del(0, 5, 0);
    v.box(4, 6, -3, 5, 8, 3, 0xbfe8ff); v.box(10, 3, -3, 11, 4, -1, P.yellow); v.box(10, 3, 1, 11, 4, 3, P.yellow); v.box(-11, 3, -3, -10, 4, -1, P.red); v.box(-11, 3, 1, -10, 4, 3, P.red); v.luz(P.yellow, P.red);
    for (const [x, z] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) v.box(x - 2, 0, z - (z < 0 ? 1 : 0), x + 2, 3, z + (z < 0 ? 0 : 1), P.ink);
    const w = new THREE.Group(); const g = v.build({ centrar: true }); w.add(g); return w;
  },
  palmera: () => {   // palmera: tronco curvo a franjas y hojas que caen
    const v = new Vox(); for (let y = 0; y < 22; y++) { const x = Math.round(Math.sin(y / 9) * 3); v.box(x - 1, y, -1, x + 1, y + 1, 1, y % 3 ? P.tan : P.brown); }
    const top = [Math.round(Math.sin(22 / 9) * 3), 22]; for (let a = 0; a < 6; a++) { const ang = a / 6 * Math.PI * 2; for (let r = 1; r < 9; r++) v.set(top[0] + Math.cos(ang) * r, top[1] + 1 - (r * r) / 14, Math.sin(ang) * r, r % 3 ? P.green : P.lime); }
    v.ball(top[0], top[1], 0, 1.4, P.dbrown);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  caja: () => {   // caja de juego genérica con portada de atardecer y palmera (sin marcas)
    const v = new Vox(); v.box(-6, 0, -1, 6, 17, 1, P.ink);
    for (let x = -5; x < 5; x++) for (let y = 1; y < 16; y++) v.set(x, y, 1, y > 11 ? P.navy : y > 7 ? P.rose : y > 4 ? P.orange : P.blue);
    v.box(-1, 7, 1, 3, 11, 2, P.yellow); for (let y = 2; y < 12; y++) v.set(-4 + (y > 8 ? 1 : 0), y, 2, P.dbrown); for (let k = -2; k <= 2; k++) v.set(-4 + k, 12 - Math.abs(k) * .5, 2, P.green); v.luz(P.yellow);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
});

Object.assign(FABE, {
  // —— HD: el salón con la tele ——
  salon: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.umber); s.fog = new THREE.Fog(P.umber, 90, 200);
    luces(s, { cielo: 0xffd8b0, suelo: 0x3e2731, amb: 1.2, sol: 0xffe2b0, int: 1.4, dir: [30, 60, 60], sombra: 60 });
    const v = new Vox();
    v.box(-50, -1, -20, 50, 0, 60, (x, y, z) => ((x >> 2) + (z >> 3)) % 2 ? P.brown : P.dbrown);
    v.box(-50, 0, -22, 50, 50, -20, (x, y) => (x % 8 === 0 ? P.plum : 0x5a3060));
    v.box(-30, 0, -19, 30, 6, -12, P.dbrown); v.box(-30, 6, -19, 30, 7, -12, P.brown);                       // mueble
    v.box(36, 0, -18, 38, 26, -16, P.ink); v.ball(37, 28, -17, 4, P.amber); v.luz(P.amber);                     // lámpara
    for (let i = 0; i < 5; i++) v.box(-44 + i * 3, 30, -20, -42 + i * 3, 38 + (i % 2) * 3, -19, [P.red, P.cyan, P.lime, P.yellow, P.orange][i]);   // libros
    v.box(-22, 0, -2, 22, 1, 22, (x, y, z) => ((x + z) % 6 === 0 ? P.orange : P.crimson));   // alfombra
    v.box(-46, 0, -10, -34, 8, 2, P.navy); v.box(-46, 8, -10, -44, 16, 2, P.blue);   // butaca a un lado
    s.add(v.build());
    const tvs = [0, 1].map(() => { const tv = actor('tele', 1); const P2 = pantalla(18, 10, 256, 144); P2.m.position.set(0, 2, 2.6); tv.add(P2.m); s.add(tv); tv.userData.P = P2; return tv; });
    const mando = actor('mando', .45); s.add(mando);
    const l = new THREE.PointLight(0x9fd8ff, 60, 70, 1.6); l.position.set(0, 14, 6); s.add(l);
    const c = cam(46), quieto = t => { tvs[0].position.set(0, 11, -14); tvs[0].rotation.set(0, 0, 0); tvs[0].visible = true; tvs[1].visible = false; mando.visible = false; };
    return { s, c, upd(t) { quieto(t); emitir(tvs[0].userData.P, 256, t); mira(c, [Math.sin(t * .1) * 4, 15, 38], [0, 13, -14], .06); },
      acc: {
        // la tele se enciende y la imagen pasa de bloques gordos a nítida; la cámara se acerca
        encendido(lt, dur, t) { const P2 = tvs[0].userData.P; if (lt >= 0 && lt < .08) apagar(P2, .5 + lt / .16); else { const k = ss(clamp((lt - .6) / (dur * .6), 0, 1)); emitir(P2, lerp(12, 256, k * k), t, { marca: k > .98 ? 'HD' : null }); }
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 17 - 2 * k, 62 - 26 * k], [0, 13, -14], .05); l.intensity = 60; },
        // el mando cambia de canal: cada canal salta de la baja definición a HD
        zapping(lt, dur, t) { const P2 = tvs[0].userData.P, n = Math.floor(lt / (dur / 3)), u = (lt % (dur / 3)) / (dur / 3); mando.visible = true;
          const pulsa = u < .12 ? Math.sin(u / .12 * Math.PI) : 0; mando.position.set(-7, 6.5 - pulsa * .8, 18); mando.rotation.set(-.9 - pulsa * .2, .3, -.15);
          if (u < .1) apagar(P2, 0); else emitir(P2, u < .45 ? 40 : 256, t + n * 7, { canal: 7 + n * 3, marca: u < .45 ? 'SD' : 'HD', marcaCol: u < .45 ? '#c0cbdc' : '#fee761', borroso: u < .45 });
          mira(c, [8, 15, 42], [1, 11, -12], .05); },
        // dos teles iguales: a la izquierda la señal antigua, a la derecha la HD
        dos_teles(lt, dur, t) { tvs[0].position.set(-11.5, 11, -14); tvs[1].position.set(11.5, 11, -14); tvs[1].visible = true; tvs[0].rotation.y = .12; tvs[1].rotation.y = -.12;
          emitir(tvs[0].userData.P, 40, t, { borroso: true, marca: 'SD', marcaCol: '#c0cbdc' }); emitir(tvs[1].userData.P, 256, t, { marca: 'HD' });
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [Math.sin(k * 1.2 - .6) * 10, 15, 82 - 6 * k], [0, 13, -14], .07); },
      } };
  },
  // —— HD: dentro de la imagen, un muro de píxeles de vóxeles ——
  pixeles: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.dslate]); s.fog = new THREE.Fog(P.ink, 120, 260);
    luces(s, { cielo: 0xd8e0ff, suelo: 0x262b44, amb: 1.5, sol: 0xffffff, int: 1.6, dir: [-20, 40, 80], sombra: 60 });
    const v = new Vox(); for (let x = -80; x < 80; x += 1) for (let z = -40; z < 60; z += 1) if ((x & 7) === 0 || (z & 7) === 0) v.set(x, -12, z, P.dslate); v.luz(P.dslate); s.add(v.build({ sombra: false }));
    const CW = 14, CH = 8, FW = 32, FH = 18, ANCHO = 32, gC = rejilla(CW, CH), gF = rejilla(FW, FH), B = new Bloques(FW * FH + CW * CH + 10); s.add(B.im);
    const c = cam(46), mezcla = new THREE.Color();
    const fino = (k = 1, dz = () => 0) => { const b = ANCHO / FW; for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) B.pon(-ANCHO / 2 + b * (i + .5), ANCHO * 9 / 32 - b * (j + .5) + 4, dz(i, j), b * .92 * k, b * .92 * k, b * .9, gF[j * FW + i]); };
    const grueso = (b, cx, cy, caida = () => 0, borra = 0) => { for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { let col = gC[j * CW + i];
      if (borra > 0) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, d]) => gC[clamp(j + d, 0, CH - 1) * CW + clamp(i + a, 0, CW - 1)]); mezcla.copy(col); n.forEach(q => mezcla.lerp(q, borra * .22)); col = mezcla.clone(); }
      B.pon(cx - CW * b / 2 + b * (i + .5), cy + CH * b / 2 - b * (j + .5) + caida(i, j), 0, b * (borra > 0 ? 1.04 : .94), b * (borra > 0 ? 1.04 : .94), b * .9, col); } };
    return { s, c, upd(t) { B.ini(); fino(1, (i, j) => Math.sin(t * 2 + i * .4 + j * .3) * .3); B.fin(); mira(c, [Math.sin(t * .1) * 6, 10, 72], [0, 9, 0], .08); },
      acc: {
        // la cámara se mete en la imagen hasta ver que son cubitos de colores
        zoom(lt, dur, t) { B.ini(); fino(1, (i, j) => Math.sin(t * 3 + i * .5 + j * .4) * .6 * ss(clamp(lt / dur, 0, 1))); B.fin(); const k = ss(clamp(lt / (dur * .85), 0, 1)); mira(c, [lerp(0, 6, k), lerp(9, 13, k), lerp(78, 22, k)], [lerp(0, 4, k), lerp(9, 12, k), 0], .05); },
        // la imagen antigua: pocos bloques gordos que caen fila a fila
        gruesos(lt, dur) { B.ini(); const b = ANCHO / CW; grueso(b, 0, 13, (i, j) => { const u = clamp((lt - j * .18 - i * .02) / .5, 0, 1); return (1 - ss(u)) * 40; }); B.fin(); mira(c, [0, 10, 76], [0, 9, 0], .08); },
        // cada bloque gordo se parte en bloques pequeños: cinco veces más puntos
        dividir(lt, dur) { B.ini(); const k = ss(clamp((lt - .3) / (dur * .6), 0, 1)), bC = ANCHO / CW, bF = ANCHO / FW;
          for (let j = 0; j < FH; j++) for (let i = 0; i < FW; i++) { const u = (i + .5) / FW, w = (j + .5) / FH, pi = Math.min(CW - 1, Math.floor(u * CW)), pj = Math.min(CH - 1, Math.floor(w * CH));
            const x0 = -ANCHO / 2 + bC * (pi + .5), y0 = 13 + CH * bC / 2 - bC * (pj + .5), x1 = -ANCHO / 2 + bF * (i + .5), y1 = ANCHO * 9 / 32 - bF * (j + .5) + 4, sz = lerp(bC * .94, bF * .92, k);
            B.pon(lerp(x0, x1, k), lerp(y0, y1, k), Math.sin(k * Math.PI) * (((i * 7 + j * 3) % 5) - 2) * 2, sz, sz, sz * .95, mezcla.copy(gC[pj * CW + pi]).lerp(gF[j * FW + i], k).clone()); }
          B.fin(); mira(c, [0, 10, 76 + 4 * k], [0, 9, 0], .08); },
        // la imagen pequeña se estira para llenar la pantalla: bloques enormes y colores corridos
        estirar(lt, dur) { B.ini(); const k = ss(clamp((lt - .2) / (dur * .55), 0, 1)); grueso(lerp(1.1, ANCHO / CW * 1.25, k), 0, 13, () => 0, k); B.fin(); mira(c, [0, 10, 80], [0, 9, 0], .08); },
      } };
  },
  // —— HD: la palabra PIXEL hecha de vóxeles ——
  mosaico: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.plum, P.rose]); s.fog = new THREE.Fog(0x5a3060, 120, 260);
    luces(s, { cielo: 0xffe0f0, suelo: 0x3a4466, amb: 1.4, sol: 0xfff1d6, int: 1.8, dir: [-30, 60, 60], sombra: 70 });
    const v = new Vox(); v.box(-60, -1, -30, 60, 0, 40, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? P.dslate : P.slate); s.add(v.build());
    const cubos = []; 'PIXEL'.split('').forEach((ch, li) => F57[ch].forEach((row, j) => row.split('').forEach((b, i) => { if (b === '1') cubos.push([li * 6 + i - 14.5, 6 - j, li]); })));
    const B = new Bloques(cubos.length + 4); s.add(B.im); const cols = [P.red, P.orange, P.yellow, P.lime, P.cyan];
    const c = cam(46), dibuja = (lt, t) => { B.ini(); cubos.forEach(([x, y, li], n) => { const u = lt == null ? 1 : clamp((lt - li * .35 - (6 - y) * .04) / .6, 0, 1), e = u < 1 ? (1 - ss(u)) * 30 : 0;
      B.pon(x * 1.6, 8 + y * 1.6 + e + Math.sin(t * 3 + x * .5) * .25, 0, 1.5, 1.5, 1.5, cols[li], (1 - u) * 3); }); B.fin(); };
    return { s, c, upd(t) { dibuja(null, t); mira(c, [Math.sin(t * .12) * 8, 16, 104], [0, 12, 0], .1); },
      acc: { letras(lt, dur, t) { dibuja(lt, t); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-12, 6, k), 16, 108 - 6 * k], [0, 12, 0], .1); } } };
  },

  // —— escaños: el hemiciclo con 350 asientos ——
  hemiciclo: () => {
    const s = new THREE.Scene(); s.background = cielo([P.umber, P.dbrown, P.crimson]); s.fog = new THREE.Fog(0x3e2731, 120, 260);
    luces(s, { cielo: 0xffe2b0, suelo: 0x3e2731, amb: 1.3, sol: 0xfff1d6, int: 1.8, dir: [20, 70, 50], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 40, (x, y, z) => (Math.hypot(x, z + 10) < 7 ? P.navy : ((x + z) & 3) ? P.dbrown : P.brown)); v.box(-6, 0, 0, 6, 3, 3, P.brown); v.box(-3, 3, 0, 3, 5, 3, P.dbrown);   // suelo, tribuna
    for (let x = -66; x < 66; x += 12) v.box(x, 0, -44, x + 4, 40, -40, P.sand); v.box(-70, 40, -46, 70, 44, -38, P.tan); s.add(v.build());
    const SE = hemiSitios(), B = new Bloques(SE.length * 2 + 4); B.im.scale.setScalar(.5); s.add(B.im);
    const c = cam(46);
    const pinta = (f, dy = () => 0) => { B.ini(); SE.forEach(([x, z, y, a], i) => { const col = f(i); B.pon(x, y + 1 + dy(i), z, 2.2, 1.4, 2, col, a); B.pon(x - Math.sin(a) * 1.0, y + 2.6 + dy(i), z - Math.cos(a) * 1.0, 2.2, 2.4, .6, col, a); }); B.fin(); };
    return { s, c, SE, upd(t) { pinta(() => P.crimson); mira(c, [Math.sin(t * .08) * 8, 55, 72], [0, 3, -10], .02); },
      acc: {
        // los 350 escaños se encienden fila a fila, de dentro afuera
        encender(lt, dur) { pinta(i => (lt > .3 + SE[i][4] * .22 + SE[i][5] * .5 ? P.yellow : P.crimson), i => { const d = lt - .3 - SE[i][4] * .22 - SE[i][5] * .5; return d > 0 && d < .3 ? Math.sin(d / .3 * Math.PI) * 2 : 0; }); mira(c, [0, 56, 74], [0, 3, -10], .02); },
        // los escaños salen volando hacia el cielo, a repartirse por provincias
        vuelo(lt, dur) { const k = clamp(lt / dur, 0, 1); pinta(() => P.yellow, i => { const d = clamp((lt - .2 - (i % 50) * .03) / 1.6, 0, 1); return ss(d) * 70 * (1 + (i % 7) * .1); }); mira(c, [0, 55 + 20 * ss(k), 74], [0, 3 + 35 * ss(k), -10], .02); },
      } };
  },
  // —— escaños: 52 peanas (50 provincias, Ceuta y Melilla) donde caen los escaños ——
  provincias: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, 0xbfe8ff]); s.fog = new THREE.Fog(0xbfe8ff, 140, 300);
    luces(s, { cielo: 0xd8f0ff, suelo: 0x3e8948, amb: 1.3, sol: 0xfff3d0, int: 2.0, dir: [-30, 70, 50], sombra: 70 });
    const v = new Vox(); v.box(-70, -2, -60, 70, -1, 50, (x, y, z) => ((x >> 3) + (z >> 3)) % 2 ? P.blue : P.navy); v.box(-26, -1, -40, 26, 0, 46, P.sand); v.box(-25, 0, -39, 25, 1, 37, P.tan); s.add(v.build());
    const PE = []; for (let j = 0; j < 10; j++) for (let i = 0; i < 5; i++) PE.push([-18 + i * 9, -34 + j * 7.4]); PE.push([-5, 42], [5, 42]);   // Ceuta y Melilla, aparte
    const peso = PE.map((p, i) => i >= 50 ? 0 : (i === 19 ? 30 : i === 12 ? 24 : i === 40 ? 13 : i === 30 ? 11 : 1 + (hsh(i, 5, 5) * 5 | 0)));
    const tot = peso.reduce((a, b) => a + b, 0), extra = peso.map(p => Math.round(p / tot * 248)); let dif = 248 - extra.reduce((a, b) => a + b, 0); extra[19] += dif;
    const B = new Bloques(52 * 2 + 400); s.add(B.im);
    const c = cam(46);
    const dibuja = (kb, ke, alto) => { B.ini(); PE.forEach(([x, z], i) => { const h = 1 + (alto ? peso[i] * .2 * alto : 0), isla = i >= 50; B.pon(x, 1 + h / 2, z, 7, h, 6, isla ? P.cyan : P.silver);
      const n0 = isla ? 1 : 2, n = n0 + extra[i]; for (let q = 0; q < n; q++) { const u = q < n0 ? clamp((kb - (i % 13) * .04 - q * .1) / .45, 0, 1) : clamp((ke - q * .06 - (i % 9) * .03) / .4, 0, 1); if (u <= 0) continue;
        const cx = x - 2.55 + (q % 4) * 1.7, cy = 1 + h + 1 + Math.floor(q / 4) * 1.5, cz = z; B.pon(cx, cy + (1 - ss(u)) * 30, cz, 1.5, 1.3, 2, q < n0 ? P.red : P.orange); } }); B.fin(); };
    return { s, c, upd(t) { dibuja(9, 9, 1); mira(c, [Math.sin(t * .08) * 6, 96, 96], [0, 0, 14], .02); },
      acc: {
        // dos escaños caen en cada provincia (uno en Ceuta y otro en Melilla)
        base(lt, dur) { dibuja(lt * 1.2, 0, 0); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 98 - 6 * k, 98 - 6 * k], [0, 0, 14], .02); },
        // las provincias con más gente crecen y reciben más escaños
        crecer(lt, dur) { const k = ss(clamp((lt - .2) / 1.5, 0, 1)); dibuja(9, lt * 1.4, k); mira(c, [lerp(0, 14, ss(clamp(lt / dur, 0, 1))), 96, 96], [0, 3, 14], .02); },
      } };
  },
  // —— escaños: la mesa del recuento (D'Hondt) y un hemiciclo al fondo ——
  recuento: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.dslate]); s.fog = new THREE.Fog(P.night, 120, 260);
    luces(s, { cielo: 0xd8e0ff, suelo: 0x262b44, amb: 1.4, sol: 0xfff1d6, int: 1.9, dir: [-20, 70, 60], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -150, 70, 0, 40, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? P.dslate : P.slate); v.box(-25, 0, -8, 25, 3, 8, P.brown); v.box(-25, 3, -8, 25, 4, 8, P.dbrown); s.add(v.build());
    const urnas = [-18, -6, 6, 18].map(x => { const u = actor('urna', .7); u.position.set(x, 8, 4); s.add(u); return u; });
    const esc = Array.from({ length: 8 }, () => { const e = actor('escano', .5); s.add(e); e.visible = false; return e; });
    const VOT = [30, 22, 12, 2], COL = [P.cyan, P.amber, P.pink, P.steel], B = new Bloques(900); s.add(B.im);
    const SE = hemiSitios(); const HB = new Bloques(SE.length * 2); HB.im.scale.setScalar(.5); HB.im.position.set(0, 0, -62); s.add(HB.im);
    const barra = new THREE.Mesh(new THREE.BoxGeometry(50, .5, .5), new THREE.MeshBasicMaterial({ color: P.red })); barra.visible = false; s.add(barra);
    const c = cam(46);
    // columnas de papeletas: partido p, divisor d → altura VOT[p]/d (en papeletas apiladas)
    const COLS = []; for (let p = 0; p < 3; p++) for (let d = 1; d <= 4; d++) COLS.push({ p, d, v: VOT[p] / d }); const orden = [...COLS].sort((a, b) => b.v - a.v);
    const pila = (x, z, n, col, cae = 0) => { for (let q = 0; q < Math.round(n); q++) B.pon(x, 4.6 + q * .7 - cae, z, 2.4, .5, 2.2, q % 2 ? col : new THREE.Color(col).multiplyScalar(.85)); };
    const hemi = (n, rojo) => { HB.ini(); SE.forEach(([x, z, y, a], i) => { const col = i < n ? P.yellow : P.crimson; HB.pon(x, y + 1, z, 2.2, 1.4, 2, col, a); HB.pon(x - Math.sin(a), y + 2.6, z - Math.cos(a), 2.2, 2.4, .6, col, a); }); HB.fin(); };
    const xCol = (p, d) => -18 + p * 12 + (d - 1) * 2.8;
    return { s, c, upd(t) { B.ini(); for (let p = 0; p < 4; p++) pila(-18 + p * 12, -2, VOT[p] * .5, COL[p]); B.fin(); esc.forEach(e => e.visible = false); barra.visible = false; urnas.forEach(u => u.visible = true); hemi(0); mira(c, [Math.sin(t * .1) * 8, 30, 84], [0, 9, 0], .06); },
      acc: {
        // cada montón de votos se divide entre 1, 2, 3 y 4: columnas cada vez más bajas
        dividir(lt, dur) { urnas.forEach(u => u.visible = false); B.ini(); COLS.forEach(({ p, d, v }) => { const u = ss(clamp((lt - .4 - (d - 1) * .5) / .6, 0, 1)); if (d === 1 || u > 0) pila(lerp(-18 + p * 12, xCol(p, d), d === 1 ? 1 : u), -2, v * .5 * (d === 1 ? 1 : u), COL[p]); }); B.fin();
          mira(c, [0, 30, 84], [0, 8, 0], .06); },
        // las columnas más altas, una a una, se llevan un escaño
        escanos(lt, dur) { urnas.forEach(u => u.visible = false); B.ini(); COLS.forEach(({ p, d, v }) => pila(xCol(p, d), -2, v * .5, COL[p])); B.fin();
          orden.slice(0, 6).forEach((o, i) => { const u = clamp((lt - .3 - i * .45) / .4, 0, 1); const e = esc[i]; e.visible = u > 0; e.position.set(xCol(o.p, o.d), 4.6 + o.v * .5 * .7 + 3 + (1 - ss(u)) * 14, -2); e.rotation.y = (1 - u) * 3; });
          mira(c, [0, 30, 82], [0, 10, 0], .06); },
        // el que no llega al 3 %: su montón se queda bajo la línea roja y se hunde
        barrera(lt, dur) { B.ini(); for (let p = 0; p < 4; p++) { const cae = p === 3 ? ss(clamp((lt - 1.2) / 1.2, 0, 1)) * 4 : 0; pila(-18 + p * 12, -2, VOT[p] * .5, COL[p], cae); } B.fin();
          barra.visible = true; barra.scale.y = barra.scale.z = 1; barra.position.set(0, 4.6 + 1.6, -2); barra.scale.x = ss(clamp(lt / .8, 0, 1)); urnas.forEach(u => u.visible = false); mira(c, [4, 20, 62], [2, 6, 0], .06); },
        // al fondo, el hemiciclo se llena hasta 176: la mitad más uno
        mayoria(lt, dur) { B.ini(); B.fin(); urnas.forEach(u => u.visible = false); hemi(Math.round(176 * ss(clamp((lt - .3) / (dur * .6), 0, 1)))); mira(c, [0, 60, 22], [0, 2, -72], .02); },
      } };
  },

  // —— GTA 6: la tienda de noche con la cola de gente ——
  tienda: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.plum]); s.fog = new THREE.Fog(0x262b44, 90, 220);
    luces(s, { cielo: 0x9a8ac8, suelo: 0x262b44, amb: 1.2, sol: 0xc8d0ff, int: 1.2, dir: [40, 60, 60], sombra: 70 });
    const v = new Vox(); v.box(-80, -1, -30, 80, 0, 50, (x, y, z) => z > 8 ? (((x >> 2) & 1) && z === 20 ? P.yellow : P.night) : P.slate);
    v.box(-30, 0, -26, 30, 30, -18, P.dslate); v.box(-24, 0, -18, 24, 14, -17, P.ink); v.box(-32, 30, -28, 32, 32, -16, P.slate);   // fachada
    for (let x = -60; x < 60; x += 16) if (Math.abs(x) > 30) { const h = 24 + (hsh(x, 1, 1) * 30 | 0); v.box(x, 0, -40, x + 12, h, -30, P.night); for (let y = 3; y < h - 2; y += 4) for (let k = 2; k < 11; k += 3) if (hsh(x + k, y, 2) > .5) v.set(x + k, y, -30, P.amber); }
    for (let x = -22; x <= 22; x += 2) { v.set(x, 26, -17, (x / 2) % 2 ? P.pink : P.cyan); v.set(x, 19, -17, (x / 2) % 2 ? P.cyan : P.pink); } v.luz(P.amber, P.pink, P.cyan, P.yellow); s.add(v.build());
    const persiana = new Vox(); persiana.box(-24, 0, 0, 24, 14, 1, (x, y) => y % 2 ? P.silver : P.steel); const gp = persiana.build(); gp.position.set(0, 0, -16.9); s.add(gp);
    const interior = new THREE.PointLight(0xfeae34, 0, 60, 1.4); interior.position.set(0, 8, -12); s.add(interior);
    const panel = pantalla(20, 8, 160, 64); panel.m.position.set(0, 9, -15.7); s.add(panel.m);
    const caja = actor('caja', .9); caja.position.set(0, 8, -10); s.add(caja);
    const P0 = new Bloques(40 * 3); s.add(P0.im); const ropa = [P.red, P.blue, P.lime, P.orange, P.rose, P.cyan, P.yellow, P.teal];
    const gente = (av, brazos) => { P0.ini(); for (let i = 0; i < 18; i++) { const x = -6 - i * 4.2 + av, z = 2 + (i % 2) * 1.5, bob = Math.abs(Math.sin(av * 2 + i)) * .4;
      P0.pon(x, 2.5 + bob, z, 2.2, 4, 1.6, ropa[i % 8]); P0.pon(x, 5.5 + bob, z, 1.8, 1.8, 1.6, P.skin); P0.pon(x, 6.6 + bob, z, 1.9, .6, 1.7, i % 3 ? P.dbrown : P.ink);
      if (brazos > 0) { P0.pon(x - 1.4, 5 + bob + brazos * 2, z, .6, 3, .6, P.skin); } } P0.fin(); };
    const anio = (y, k) => { const g = panel.g; g.fillStyle = '#181425'; g.fillRect(0, 0, 160, 64); g.fillStyle = k ? '#fee761' : '#f6757a'; g.font = 'bold 44px monospace'; g.fillText(String(y), 26, 48); panel.tex.needsUpdate = true; };
    const c = cam(46);
    return { s, c, upd(t) { gente(0, 0); gp.position.y = 0; interior.intensity = 0; caja.visible = false; panel.m.visible = true; anio(2026, 1); mira(c, [Math.sin(t * .1) * 6, 13, 66], [0, 10, -10], .06); },
      acc: {
        // la cola avanza mientras el cartel cuenta los años: de 2013 a 2026
        cola(lt, dur) { gente(lt * 1.2, 0); const y = Math.min(2026, 2013 + Math.max(0, Math.floor(lt / (dur * .75) * 13))); anio(y, y === 2026); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 0, k), 12, 68], [lerp(-6, 0, k), 9, -10], .04); },
        // sube la persiana, sale la luz y aparece el juego; la gente levanta los brazos
        abrir(lt, dur, t) { const k = ss(clamp((lt - .2) / 1.4, 0, 1)); gp.position.y = k * 13.5; interior.intensity = 140 * k; caja.visible = k > .3; panel.m.visible = k < .3; caja.scale.setScalar(.9 + .5 * k); caja.position.set(0, 8 + Math.sin(t * 2) * .4, -6); caja.rotation.y = Math.sin(t * 1.3) * .45;
          gente(lt * .4 + 1.5, k > .6 ? Math.abs(Math.sin(t * 6)) : 0); mira(c, [0, 13, 58], [0, 10, -10], .08); },
        // la cámara sube por encima de la ciudad
        subir(lt, dur, t) { gente(2, 1); gp.position.y = 13.5; interior.intensity = 140; panel.m.visible = false; caja.visible = true; caja.scale.setScalar(1.4); caja.position.set(0, 8, -6); caja.rotation.y = Math.sin(t * 1.3) * .45; const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 14 + 80 * k, 62 - 10 * k], [0, 8 - 6 * k, -10], .04); },
      } };
  },
  // —— GTA 6: Leonida, una península inventada con su ciudad y sus cayos ——
  leonida: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, P.cyan]); s.fog = new THREE.Fog(0x8fd8ff, 200, 420);
    luces(s, { cielo: 0xd8f0ff, suelo: 0x0099db, amb: 1.3, sol: 0xfff3d0, int: 2.2, dir: [-40, 90, 40], sombra: 120 });
    const mar = new Vox(); mar.box(-110, -2, -110, 110, -1, 110, (x, y, z) => ((x * 3 + z * 7) % 11 === 0 ? P.cyan : P.blue)); mar.luz(P.cyan); s.add(mar.build({ sombra: false }));
    // forma de península: ancha arriba (norte, z negativa) y que se estrecha al sur
    const enTierra = (x, z) => { if (z < -70) return x > -90 && x < 40; const ancho = z < -40 ? 26 : 26 - (z + 40) * .28; const cx = 8 + Math.sin(z * .04) * 5; return Math.abs(x - cx) < ancho && z < 52; };
    const filas = []; for (let z = -90; z < 56; z += 2) { const f = new Vox(); for (let x = -90; x < 60; x += 2) if (enTierra(x, z)) { const h = hsh(x >> 3, 1, z >> 3); f.box(x, -1, z, x + 2, 1, z + 2, Math.abs(x - 8 - Math.sin(z * .04) * 5) > (z < -40 ? 23 : 23 - (z + 40) * .28) ? P.sand : h > .75 ? P.dgreen : h > .2 ? P.green : P.teal); }
      const g = f.build({ jit: .04 }); s.add(g); filas.push([z, g]); }
    const ciudad = new Vox(); for (let i = 0; i < 26; i++) { const x = 20 + (i % 5) * 3, z = 30 + Math.floor(i / 5) * 3, h = 3 + (hsh(i, 2, 2) * 14 | 0); ciudad.box(x, 1, z, x + 2, 1 + h, z + 2, [P.pink, P.cyan, P.white, P.sand][i % 4]); }
    const gc = ciudad.build(); s.add(gc);
    const cayos = new Vox(); for (let i = 0; i < 9; i++) { const x = 6 - i * 7, z = 58 + i * 3.2; cayos.ball(x, -1, z, 2 + (i % 3) * .6, P.sand, .4); cayos.set(x, 1, z, P.green); if (i) cayos.box(x, 0, z - 2, x + 7, 1, z - 1, P.silver); } s.add(cayos.build());
    const palms = Array.from({ length: 10 }, (_, i) => { const p = actor('palmera', .45); p.position.set(-8 + (i % 5) * 9, 6, -10 + Math.floor(i / 5) * 30); s.add(p); return p; });
    const c = cam(46);
    const crece = k => { filas.forEach(([z, g], i) => { const u = clamp(k * filas.length * 1.2 - i, 0, 1); g.position.y = (1 - ss(u)) * -8; g.visible = u > 0; }); palms.forEach(p => p.visible = k > .9); gc.scale.y = clamp((k - .8) * 5, .02, 1); };
    return { s, c, upd(t) { crece(1); mira(c, [Math.sin(t * .05) * 10, 190, 130], [5, 0, 16], .0); },
      acc: {
        // la península sale del mar de norte a sur: Leonida = Florida
        mapa(lt, dur) { crece(clamp(lt / (dur * .8), 0, 1)); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 200 - 10 * k, 124 + 10 * k], [5, 0, 16], 0); },
        // la cámara baja en picado hasta la gran ciudad del sureste
        bajar(lt, dur) { crece(1); gc.scale.y = 1 + .3 * ss(clamp(lt / dur, 0, 1)); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 46, k), lerp(190, 34, k), lerp(130, 92, k)], [lerp(5, 26, k), 0, lerp(16, 36, k)], 0); },
      } };
  },
  // —— GTA 6: Vice City al atardecer, playa, neones, coches y el puente de los cayos ——
  vicecity: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.plum, P.rose, P.orange]); s.fog = new THREE.Fog(0xb55088, 140, 320);
    luces(s, { cielo: 0xffc8e0, suelo: 0x124e89, amb: 1.4, sol: 0xffb070, int: 1.9, dir: [60, 40, 40], sombra: 120 });
    const v = new Vox(); v.box(-120, -1, -40, 120, 0, 12, (x, y, z) => z > 4 ? (x % 6 < 3 && z === 8 ? P.yellow : P.dslate) : P.slate);   // acera y carretera
    v.box(-120, -1, 12, 120, 0, 30, P.sand); v.box(-120, -2, 30, 120, -1, 140, (x, y, z) => (x * 3 + z * 5) % 13 === 0 ? P.cyan : P.blue);
    v.ball(-10, 40, -120, 18, P.yellow); v.luz(P.yellow, P.cyan); s.add(v.build());
    const NE = []; const edif = []; for (let i = 0; i < 11; i++) { const x = -100 + i * 19, h = 18 + (hsh(i, 3, 3) * 34 | 0), e = new Vox(); e.box(0, 0, 0, 14, h, 12, [P.white, P.sand, P.pink, 0xd8f6ff][i % 4]);
      for (let y = 3; y < h - 2; y += 4) for (let k = 2; k < 13; k += 3) e.set(k, y, 12, hsh(i, y, k) > .5 ? P.navy : P.cyan); const g = e.build(); g.position.set(x, 0, -36); s.add(g); edif.push(g);
      const n = new Vox(); for (let k = 0; k < 14; k++) n.set(k, h - 2, 12.2, i % 2 ? P.pink : P.cyan); n.luz(P.pink, P.cyan); const gn = n.build({ sombra: false }); gn.position.set(x, 0, -36); s.add(gn); NE.push(gn); }
    for (let i = 0; i < 9; i++) { const p = actor('palmera', .55); p.position.set(-96 + i * 24, 7, 10); s.add(p); }
    const puente = new Vox(); for (let x = -40; x < 200; x++) { puente.set(x, 2, 0, P.silver); puente.set(x, 2, 1, P.silver); puente.set(x, 2, 2, P.silver); if (x % 10 === 0) puente.box(x, -6, 0, x + 1, 2, 3, P.steel); }
    for (let i = 0; i < 8; i++) { const x = -20 + i * 30; puente.ball(x, -2, 1, 5, P.sand, .35); puente.set(x + 3, 0, 4, P.green); }
    const gpu = puente.build(); gpu.position.set(60, 0, 90); s.add(gpu);
    const coche = actor('coche', .5), poli = actor('coche', .5); s.add(coche, poli);
    const sirena = new THREE.Mesh(new THREE.BoxGeometry(2, .8, 1.2), new THREE.MeshBasicMaterial({ color: P.red })); poli.add(sirena); sirena.position.set(0, 7, 0);
    const c = cam(46);
    return { s, c, upd(t) { NE.forEach(n => n.visible = true); const x = ((t * 14) % 240) - 120; coche.position.set(x, 1.7, 7); coche.rotation.y = 0; poli.visible = false; mira(c, [Math.sin(t * .08) * 10, 16, 80], [0, 14, -10], .06); },
      acc: {
        // se encienden los neones, edificio a edificio, mientras pasa un descapotable
        neon(lt, dur, t) { NE.forEach((n, i) => n.visible = lt > .3 + i * .18); coche.position.set(-60 + lt * 22, 1.7, 7); poli.visible = false; const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 10, k), 18, 84], [lerp(-24, 8, k), 16, -10], .06); },
        // Lucía y Jason huyen en el descapotable; detrás, un coche con sirena
        persecucion(lt, dur, t) { const x = -50 + lt * 30; coche.position.set(x, 1.7 + Math.abs(Math.sin(t * 9)) * .2, 7); poli.visible = true; poli.position.set(x - 16 + Math.sin(t * 2) * 2, 1.7, 5.5); sirena.material.color.setHex(Math.floor(t * 6) % 2 ? P.red : P.blue);
          mira(c, [x + 8, 14, 62], [x - 8, 6, 5], .06); },
        // el puente de los cayos: islotes unidos por una carretera sobre el mar
        cayos(lt, dur, t) { poli.visible = false; const x = 30 + lt * 20; coche.position.set(60 + x - 40, 5, 91.5); coche.rotation.y = 0; const k = ss(clamp(lt / dur, 0, 1)); mira(c, [60 + x - 40 + lerp(24, 8, k), 18, 134], [60 + x - 36, 1, 91], -.07); },
      } };
  },
});
// ———————————— 20/11/2026: terremoto (aviso en el móvil), Black Friday (Filadelfia) y Juegos del Hambre (el doble de tributos) ————————————
// figura de una persona en un Bloques: cuerpo, cabeza y pelo (ag = agacharse 0..1)
function persona(B, x, y, z, ropa, o = {}) { const s = o.s || 1, h = 1 - (o.ag || 0) * .45;
  B.pon(x, y + 2.2 * h * s, z, 2 * s, 4.4 * h * s, 1.5 * s, ropa); B.pon(x, y + (4.4 * h + .9) * s, z, 1.7 * s, 1.7 * s, 1.6 * s, P.skin); B.pon(x, y + (4.4 * h + 1.9) * s, z, 1.8 * s, .6 * s, 1.7 * s, o.pelo ?? P.dbrown);
  if (o.movil) B.pon(x + .9 * s, y + (3.4 * h) * s, z + .9 * s, .7 * s, 1.1 * s, .3 * s, o.movil); }
// texto en una pantalla (se redibuja solo si cambia)
function rotular(P2, lineas, fg, bg, px, o = {}) { const k = lineas.join('|') + fg + bg + px; if (P2._k === k) return; P2._k = k; const { g, cv, tex } = P2;
  g.fillStyle = bg; g.fillRect(0, 0, cv.width, cv.height); if (o.borde) { g.strokeStyle = o.borde; g.lineWidth = 4; g.strokeRect(2, 2, cv.width - 4, cv.height - 4); }
  g.font = `bold ${px}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  lineas.forEach((l, i) => { g.fillStyle = Array.isArray(fg) ? fg[i] : fg; g.fillText(l, cv.width / 2, cv.height / 2 + (i - (lineas.length - 1) / 2) * px * 1.12); }); tex.needsUpdate = true; }
function centra(w) { const b = new THREE.Box3().setFromObject(w), c = b.getCenter(new THREE.Vector3()); w.children.forEach(m => m.position.sub(c)); const r = new THREE.Group(); r.add(w); return r; }
const bola = (col, r = 1) => new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: col }));

Object.assign(FAB, {
  // —— terremoto ——
  movil: () => {   // móvil de pantalla grande (la pantalla se pinta aparte)
    const v = new Vox(); v.box(-4, 0, 0, 4, 15, 1, P.ink); v.box(-3, 1, 1, 3, 14, 2, P.night); v.set(0, 13, 2, P.slate); v.box(-1, 0, 1, 1, 1, 2, P.slate);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w;
  },
  casa: () => {   // casa de dos aguas con chimenea y ventanas encendidas
    const v = new Vox(); v.box(-5, 0, -4, 5, 7, 4, P.sand);
    for (let y = 7; y < 12; y++) v.box(-6 + (y - 7), y, -5, 6 - (y - 7), y + 1, 5, y % 2 ? P.red : P.crimson);
    v.box(3, 9, -2, 5, 14, 0, P.brown); v.box(-1, 0, 4, 1, 4, 5, P.dbrown);
    for (const x of [-3, 3]) { v.box(x - 1, 3, 4, x + 1, 5, 5, P.amber); v.box(x - 1, 3, -5, x + 1, 5, -4, P.amber); } v.luz(P.amber);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  sensor: () => {   // estación sísmica: caseta, panel solar, mástil y luz verde
    const v = new Vox(); v.box(-3, 0, -3, 3, 5, 3, P.silver); v.box(-4, 5, -4, 4, 6, 4, P.dslate); v.box(-1, 1, 3, 1, 4, 4, P.slate);
    v.box(0, 6, 0, 1, 15, 1, P.steel); v.box(-2, 12, 0, 3, 13, 1, P.steel); v.set(0, 15, 0, P.lime); v.box(4, 2, -3, 5, 7, 3, P.navy); v.luz(P.lime);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  // —— Black Friday ——
  bolsa: () => {   // bolsa de compras negra con asas y etiqueta de descuento
    const v = new Vox(); v.box(-5, 0, -2, 5, 11, 2, P.ink); v.box(-3, 11, 0, -2, 14, 1, P.silver); v.box(2, 11, 0, 3, 14, 1, P.silver); v.box(-2, 13, 0, 2, 14, 1, P.silver);
    v.box(-3, 3, 2, 3, 8, 3, P.yellow); for (let i = 0; i < 4; i++) v.set(-2 + i + (i > 1 ? 1 : 0), 4 + i, 3, P.red); v.set(-2, 7, 3, P.red); v.set(2, 4, 3, P.red); v.luz(P.yellow);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  agente: () => {   // policía de tráfico de los años 60: gorra, placa, silbato y un brazo que se mueve
    const v = new Vox(); v.box(-2, 0, -1, 2, 6, 1, P.navy); v.box(-3, 6, -2, 3, 13, 2, P.navy); v.box(-3, 8, -2, 3, 9, 2, P.ink); v.set(-2, 11, 2, P.yellow);
    v.box(-2, 13, -2, 2, 17, 2, P.skin); v.set(-1, 15, 2, P.ink); v.set(1, 15, 2, P.ink); v.box(-2, 17, -2, 2, 19, 2, P.navy); v.box(-2, 17, 2, 2, 18, 4, P.ink); v.set(0, 18, 2, P.yellow);
    v.set(0, 14, 2, P.silver); v.set(0, 14, 3, P.silver); v.box(-5, 6, -1, -3, 12, 1, P.navy); v.box(-5, 4, -1, -3, 6, 1, P.white); v.box(-2, -1, -1, 2, 0, 2, P.ink); v.luz(P.yellow);
    const w = new THREE.Group(); w.add(v.build());
    const a = new Vox(); a.box(0, -6, -1, 2, 0, 1, P.navy); a.box(0, -8, -1, 2, -6, 1, P.white); const ga = a.build(); const hombro = new THREE.Group(); hombro.position.set(3, 12.5, 0); hombro.add(ga); hombro.name = 'brazo'; w.add(hombro);
    return centra(w);
  },
  libro: () => {   // libro de cuentas abierto: tapas rojas, lomo y renglones
    const v = new Vox(); v.box(-14, 0, -10, 14, 1, 10, P.crimson); v.box(-1, 0, -10, 1, 2, 10, P.dbrown);
    v.box(-13, 1, -9, -1, 2, 9, P.white); v.box(1, 1, -9, 13, 2, 9, P.white); for (let z = -8; z <= 8; z += 2) { v.box(-12, 2, z, -2, 2.4, z + 1, P.silver); v.box(2, 2, z, 12, 2.4, z + 1, P.silver); }
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w;
  },
  // —— Juegos del Hambre (sin personajes ni símbolos de la saga: objetos genéricos) ——
  cuerno: () => {   // gran cuerno dorado con cajas y mochilas en la boca
    const v = new Vox();
    for (let x = 0; x <= 26; x++) { const r = 7 - x * .23, cy = 7 + (x > 15 ? (x - 15) ** 2 * .09 : 0); for (let y = -8; y <= 8; y++) for (let z = -8; z <= 8; z++) { const d = Math.hypot(y, z); if (d <= r + .3 && (d > r - 1.3 || x > 20)) v.set(x, Math.round(cy + y), z, (x >> 2) % 2 ? P.amber : P.yellow); } }
    for (let i = 0; i < 7; i++) v.box(-3 - (i % 3) * 3, 0, -5 + (i % 4) * 3, -1 - (i % 3) * 3, 2 + (i % 2), -3 + (i % 4) * 3, [P.brown, P.green, P.orange, P.slate][i % 4]);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .05 })); return w;
  },
  tren: () => {   // tren bala plateado con franja y ventanillas
    const v = new Vox(); v.box(-20, 1, -3, 20, 7, 3, P.silver); for (let x = 20; x < 27; x++) { const h = 7 - (x - 20) * .8; v.box(x, 1, -3 + (x - 20) * .3 | 0, x + 1, Math.max(2, h), 3 - (x - 20) * .3 | 0, P.silver); }
    v.box(-20, 4, 3, 20, 6, 4, P.navy); v.box(-20, 4, -4, 20, 6, -3, P.navy); v.box(-20, 1, 3, 25, 2, 4, P.red); v.box(-20, 1, -4, 25, 2, -3, P.red); v.box(-18, 0, -2, 22, 1, 2, P.ink); v.set(26, 2, 0, P.yellow); v.luz(P.yellow);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
  pino: () => {   // pino de capas
    const v = new Vox(); v.box(-1, 0, -1, 1, 5, 1, P.dbrown); for (let k = 0; k < 4; k++) { const y0 = 4 + k * 4, r = 6 - k * 1.4; for (let y = 0; y < 5; y++) v.cyl(0, 0, y0 + y, y0 + y + 1, r * (1 - y / 6), k % 2 ? P.green : P.dgreen); }
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w;
  },
});

Object.assign(FABE, {
  // —— terremoto 1: un pueblo de California, el móvil que avisa y la grieta ——
  falla: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, P.cyan, 0xd8f6ff]); s.fog = new THREE.Fog(0xbfe8ff, 120, 260);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.25, sol: 0xfff1d6, int: 2.1, dir: [-40, 70, 50], sombra: 90 });
    const v = new Vox(); v.box(-100, -5, -90, 100, 0, 60, (x, y, z) => y === -1 ? (Math.abs(z + 5) < 3 ? P.slate : hsh(x >> 2, 1, z >> 2) > .7 ? P.green : P.lime) : P.brown);
    for (let i = 0; i < 9; i++) { const x = -80 + i * 20, h = 6 + hsh(i, 5, 5) * 8 | 0; v.ball(x, -2, -88, 14 + h, (X, Y) => Y > 10 ? P.silver : P.dgreen, .5); } s.add(v.build());
    const casas = [[-26, -24], [-10, -30], [8, -26], [26, -22], [-34, 8], [-18, 14], [18, 12], [34, 6], [0, -48], [-44, -40], [44, -38]].map(([x, z], i) => { const m = actor('casa', .8); m.position.set(x, 5, z); m.rotation.y = (hsh(i, 9, 9) - .5) * .8; m.userData.b = [x, z]; s.add(m); return m; });
    const G = new Bloques(140); s.add(G.im);
    const grieta = k => { G.ini(); for (let z = 55; z > -90; z -= 1.2) { const u = (55 - z) / 145; if (u > k) break; const x = Math.sin(z * .07) * 5 + Math.sin(z * .23) * 1.5, w2 = 1.6 + Math.sin(z * .5) * .6; G.pon(x, -.35, z, w2 * Math.min(1, (k - u) * 8), 1, 1.4, P.ink); } G.fin(); };
    const movil = actor('movil', .75); s.add(movil); const scr = pantalla(6, 13, 60, 130); scr.m.position.z = 1.06; movil.add(scr.m);
    const hora = () => rotular(scr, ['10:42', '', '', ''], '#c0cbdc', '#262b44', 14);
    const alerta = on => rotular(scr, on ? ['⚠', 'ALERTA', 'SÍSMICA', '', 'AGÁCHATE'] : ['10:42'], on ? ['#fee761', '#ffffff', '#ffffff', '#fff', '#fee761'] : '#c0cbdc', on ? '#e43b44' : '#262b44', on ? 13 : 14);
    const tiembla = (a, t) => casas.forEach((m, i) => { const [x, z] = m.userData.b; m.position.set(x + Math.sin(t * 41 + i) * a, 5 + Math.abs(Math.sin(t * 37 + i * 2)) * a * .6, z + Math.cos(t * 33 + i) * a * .5); m.rotation.z = Math.sin(t * 29 + i) * a * .05; });
    const c = cam(46);
    return { s, c, upd(t) { tiembla(0, t); grieta(0); movil.visible = true; movil.position.set(0, 7, 30); movil.rotation.set(-.05, Math.sin(t * .6) * .15, 0); hora(); mira(c, [0, 14, 70], [0, 7, 30], .02); },
      acc: {
        // el móvil vibra con la alerta roja; al fondo, el pueblo aún tranquilo… y empieza a temblar
        vibra(lt, dur, t) { const on = lt > .25; alerta(on); movil.position.set(on ? Math.sin(t * 70) * .25 : 0, 7, 30); movil.rotation.set(-.05, -.2 + Math.sin(t * .8) * .1, on ? Math.sin(t * 55) * .04 : 0);
          tiembla(lt > dur * .7 ? .4 * (lt - dur * .7) : 0, t); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(4, -2, k), 13, lerp(74, 78, k)], [0, 7, 30], .02); },
        // sacudida: las casas tiemblan y el suelo se abre en una grieta
        sacudida(lt, dur, t) { movil.visible = false; const a = 1.3 * Math.min(1, lt * 2) * (1 - .5 * clamp((lt - dur * .7) / (dur * .3), 0, 1)); tiembla(a, t); grieta(ss(clamp(lt / (dur * .7), 0, 1)));
          const sh = Math.sin(t * 47) * a * .5; mira(c, [sh, 52 + sh, 104], [0, 0, -14], .04); },
        // la cámara se acerca a la grieta y baja hacia el suelo
        bajar(lt, dur, t) { movil.visible = false; tiembla(.15, t); grieta(1); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 4, k), lerp(52, 6, k), lerp(104, 22, k)], [lerp(0, 2, k), lerp(0, -8, k), lerp(-14, -6, k)], .04); },
      } };
  },
  // —— terremoto 2: el suelo en corte, con las ondas P (azules) y S (rojas) ——
  ondas: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, P.cyan]); s.fog = new THREE.Fog(0x124e89, 200, 400);
    luces(s, { cielo: 0xd8f0ff, suelo: 0x733e39, amb: 1.4, sol: 0xfff1d6, int: 1.8, dir: [-30, 60, 80], sombra: 60 });
    const v = new Vox(); v.box(-22, -40, -6, 22, 0, 6, (x, y, z) => { const j = hsh(x, y, z); if (y === -1) return j > .5 ? P.green : P.lime; if (y > -4) return P.brown; if (y > -15) return j > .8 ? P.brown : P.tan; if (y > -27) return j > .85 ? P.dbrown : P.brown; return j > .8 ? P.umber : P.dbrown; });
    for (let y = -31; y < -1; y++) { const x = Math.round(-12 + (y + 31) * .28); v.set(x, y, 5, P.ink); v.set(x + 1, y, 5, P.ink); } s.add(v.build({ jit: .05 }));
    const casas = [-6, 2, 10, 17].map((x, i) => { const m = actor('casa', .36); m.position.set(x, 2.3, 0); m.userData.x = x; s.add(m); return m; });
    const sensor = actor('sensor', .42); sensor.position.set(-17, 3.4, 1); s.add(sensor); const luzS = bola(P.lime, .9); luzS.position.set(-17, 7.4, 1.3); s.add(luzS);
    const H = [-12, -30], foco = bola(P.yellow, 1.6); foco.position.set(H[0], H[1], 6.4); s.add(foco);
    const B = new Bloques(700, true); s.add(B.im);
    const anillo = (r, col, wig, t) => { if (r <= .3) return; const N = Math.max(14, Math.min(160, r * 4 | 0)); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, rr = r + wig * Math.sin(a * 16 + t * 24); const x = H[0] + Math.cos(a) * rr, y = H[1] + Math.sin(a) * rr; if (Math.abs(x) < 21.6 && y < -.3 && y > -39.6) B.pon(x, y, 6.6, .95, .95, .5, col); } };
    const llega = (r, x) => r > Math.hypot(x - H[0], H[1]);
    const tiembla = (a, t) => casas.forEach((m, i) => { m.position.x = m.userData.x + Math.sin(t * 43 + i) * a; m.position.y = 2.3 + Math.abs(Math.sin(t * 39 + i)) * a * .7; m.rotation.z = Math.sin(t * 31 + i) * a * .12; });
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); B.fin(); tiembla(0, t); foco.scale.setScalar(.6); luzS.material.color.setHex(P.dslate); mira(c, [Math.sin(t * .1) * 4, -14, 125], [0, -18, 0], .12); },
      acc: {
        // la falla se rompe en el foco y salen ondas de los dos tipos, una y otra vez
        rotura(lt, dur, t) { foco.scale.setScalar(1 + Math.abs(Math.sin(lt * 7)) * .8); B.ini(); for (let k = 0; k < 3; k++) { anillo(((lt * 12) + k * 9) % 27, P.cyan, 0, t); anillo(((lt * 7) + k * 9) % 27, P.red, .5, t); } B.fin(); tiembla(.08, t); },
        // las ondas P, rápidas: llegan al sensor (luz verde) y casi no mueven las casas
        ondas_p(lt, dur, t) { const r = lt * 36 / (dur * .55); B.ini(); anillo(r, P.cyan, 0, t); anillo(r - 2, P.blue, 0, t); B.fin(); foco.scale.setScalar(.8);
          luzS.material.color.setHex(llega(r, -17) ? (Math.floor(t * 6) % 2 ? P.lime : P.yellow) : P.dslate); tiembla(llega(r, 0) ? .06 : 0, t); },
        // detrás, las ondas S, lentas y onduladas: cuando llegan arriba, las casas se sacuden
        ondas_s(lt, dur, t) { const rp = 50 + lt * 30, r = lt * 34 / (dur * .6); B.ini(); anillo(rp, P.cyan, 0, t); anillo(r, P.red, .9, t); anillo(r - 2, P.orange, .9, t); B.fin(); foco.scale.setScalar(.8);
          luzS.material.color.setHex(P.lime); tiembla(llega(r, 0) ? .7 : .03, t); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(-14, -10, k), lerp(125, 118, k)], [0, -18, 0], .12); },
      } };
  },
  // —— terremoto 3: el aviso sale del sensor y llega a los móviles antes que la sacudida ——
  aviso: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, P.cyan, 0xe8f8ff]); s.fog = new THREE.Fog(0xcfeeff, 140, 300);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.3, sol: 0xfff1d6, int: 2, dir: [40, 70, 50], sombra: 80 });
    const v = new Vox(); v.box(-110, -2, -110, 110, 0, 60, (x, y, z) => (Math.abs(z - 8) < 3 || Math.abs(x - 4) < 3) ? P.slate : hsh(x >> 2, 3, z >> 2) > .7 ? P.green : P.lime); s.add(v.build());
    const casas = [[-14, -22], [2, -26], [18, -20], [-6, -8], [14, -6], [26, -32], [-24, -36], [8, -42]].map(([x, z], i) => { const m = actor('casa', .7); m.position.set(x, 4.4, z); m.userData.b = [x, z]; s.add(m); return m; });
    const iconos = casas.map(m => { const b = bola(P.red, 1.3); s.add(b); return b; });
    const sensor = actor('sensor', .9); sensor.position.set(-18, 8, 14); s.add(sensor); const luzS = bola(P.lime, 1.1); luzS.position.set(-18, 16, 14.5); s.add(luzS);
    const cartel = pantalla(22, 10, 176, 80); cartel.m.position.set(6, 17, -14); s.add(cartel.m); const poste = new THREE.Mesh(new THREE.BoxGeometry(1, 12, 1), new THREE.MeshLambertMaterial({ color: P.steel })); poste.position.set(6, 6, -14.6); s.add(poste);
    const B = new Bloques(900, true), Pp = new Bloques(40 * 4); s.add(B.im, Pp.im);
    const gente = [[-10, 10], [-4, 12], [2, 10], [8, 13], [14, 10], [20, 12], [-16, 14], [-1, 16], [11, 17], [24, 16]];
    const pon = (ag, alerta, t) => { Pp.ini(); gente.forEach(([x, z], i) => persona(Pp, x, 0, z, [P.red, P.blue, P.orange, P.rose, P.teal][i % 5], { s: .9, ag, movil: alerta ? (Math.floor(t * 8 + i) % 2 ? P.red : P.yellow) : P.ink })); Pp.fin(); };
    const arcos = (lt, t) => { for (let k = 0; k < 3; k++) { const r = ((lt * 70) + k * 26) % 78; if (r < 2) continue; const N = r * 2.2 | 0; for (let i = 0; i <= N; i++) { const a = Math.PI * i / N; B.pon(-18 + Math.cos(a) * r, 16 + Math.sin(a) * r * .5, 14 - Math.sin(a) * r * .55, 1, 1, 1, k % 2 ? P.yellow : P.amber); } } };
    const onda = (r, t) => { const N = 120; for (let i = 0; i < N; i++) { const a = -.2 + i / N * 1.3; const x = -120 + Math.cos(a) * r, z = 30 - Math.sin(a) * r; if (x > -60 && x < 60 && z > -60 && z < 50) B.pon(x, .5 + Math.abs(Math.sin(i * .7 + t * 9)) * 1.2, z, 3, 1.5, 3, i % 2 ? P.brown : P.dbrown); } };
    const tiembla = (a, t) => casas.forEach((m, i) => { const [x, z] = m.userData.b; m.position.set(x + Math.sin(t * 41 + i) * a, 4.4 + Math.abs(Math.sin(t * 37 + i)) * a * .5, z); });
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); B.fin(); pon(0, false, t); iconos.forEach(b => b.visible = false); tiembla(0, t); cartel.m.visible = true; poste.visible = true; luzS.material.color.setHex(P.lime); rotular(cartel, ['PUEBLO', 'TRANQUILO'], '#ffffff', '#3a4466', 22, { borde: '#c0cbdc' }); mira(c, [Math.sin(t * .1) * 6, 30, 92], [0, 6, -8], .07); },
      acc: {
        // el sensor nota las ondas P y lanza el aviso: arcos de luz que llegan a todas las casas y móviles
        senal(lt, dur, t) { B.ini(); arcos(lt, t); onda(20 + lt * 6, t); B.fin(); luzS.material.color.setHex(Math.floor(t * 8) % 2 ? P.yellow : P.lime);
          const llegado = lt * 70; iconos.forEach((b, i) => { const [x, z] = casas[i].userData.b; const ok = llegado > Math.hypot(x + 18, z - 14); b.visible = ok; b.position.set(x, 14 + Math.sin(t * 5 + i) * .6, z); });
          pon(0, llegado > 30, t); rotular(cartel, llegado > 30 ? ['¡ALERTA', 'SÍSMICA!'] : ['PUEBLO', 'TRANQUILO'], llegado > 30 ? '#fee761' : '#ffffff', llegado > 30 ? '#e43b44' : '#3a4466', 22, { borde: '#ffffff' });
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-4, 4, k), 30, 96], [0, 6, -8], .07); },
        // cuenta atrás: la gente se agacha y se cubre; al final llega la sacudida
        cubrirse(lt, dur, t) { const ag = ss(clamp((lt - .3) / 1.2, 0, 1)), n = Math.max(0, Math.ceil(8 * (1 - lt / (dur * .85)))); B.ini(); onda(40 + lt * 17, t); B.fin(); pon(ag, true, t);
          iconos.forEach((b, i) => { const [x, z] = casas[i].userData.b; b.visible = true; b.position.set(x, 14, z); }); tiembla(lt > dur * .85 ? .8 : 0, t);
          rotular(cartel, n > 0 ? ['AGÁCHATE', String(n) + ' s'] : ['¡YA', 'LLEGA!'], '#fee761', '#e43b44', 22, { borde: '#ffffff' }); mira(c, [0, 26, 80], [2, 4, -2], .08); },
        // red de móviles vista desde arriba: el anillo de ondas P pasa y cada móvil que lo nota se enciende
        red(lt, dur, t) { B.ini(); const r = lt * 22; for (let i = 0; i < 330; i++) { const x = (hsh(i, 1, 7) - .5) * 90, z = (hsh(i, 2, 7) - .5) * 100 - 10, d = Math.hypot(x + 30, z + 20), on = d < r;
            B.pon(x, .6 + (on ? Math.max(0, 1.5 - (r - d) * .3) * 3 : 0), z, 2.2, .8, 3.4, on ? ((r - d) < 6 ? P.white : P.cyan) : P.ink); }
          const N = Math.max(20, r * 3 | 0); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; const x = -30 + Math.cos(a) * r, z = -20 + Math.sin(a) * r; if (Math.abs(x) < 50 && z > -62 && z < 44) B.pon(x, .3, z, 1.2, .4, 1.2, P.blue); } B.fin();
          iconos.forEach(b => b.visible = false); cartel.m.visible = false; poste.visible = false; Pp.ini(); Pp.fin(); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(120, 132, k), lerp(56, 48, k)], [0, 0, -12], .0); },
      } };
  },

  // —— Black Friday 1: la tienda, la cola, el calendario y el apagón ——
  escaparate: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.navy]); s.fog = new THREE.Fog(0x262b44, 100, 230);
    luces(s, { cielo: 0x9aa8d8, suelo: 0x262b44, amb: 1.25, sol: 0xd8e0ff, int: 1.2, dir: [30, 60, 70], sombra: 70 });
    const v = new Vox(); v.box(-90, -1, -30, 90, 0, 60, (x, y, z) => z > 10 ? ((x % 8 < 4) && z === 24 ? P.white : P.night) : P.slate);
    v.box(-34, 0, -26, 34, 34, -18, P.dslate); v.box(-36, 34, -28, 36, 36, -16, P.slate); v.box(-30, 2, -18, -8, 16, -17, 0x2a5f8a); v.box(8, 2, -18, 30, 16, -17, 0x2a5f8a);
    for (let x = -70; x < 70; x += 15) if (Math.abs(x) > 38) { const h = 26 + (hsh(x, 2, 1) * 30 | 0); v.box(x, 0, -40, x + 12, h, -30, P.night); for (let y = 3; y < h - 2; y += 4) for (let k = 2; k < 11; k += 3) if (hsh(x + k, y, 3) > .55) v.set(x + k, y, -30, P.amber); }
    v.luz(P.amber); s.add(v.build());
    const puerta = new Vox(); puerta.box(-7, 0, 0, 7, 16, 1, (x, y) => y % 2 ? P.silver : P.steel); const gp = puerta.build(); gp.position.set(0, 0, -16.9); s.add(gp);
    const interior = new THREE.PointLight(0xfee761, 0, 70, 1.3); interior.position.set(0, 8, -10); s.add(interior);
    const letrero = pantalla(30, 13, 240, 104); letrero.m.position.set(0, 25, -16.8); s.add(letrero.m);
    const cartelI = pantalla(10, 7, 100, 70), cartelD = pantalla(10, 7, 100, 70); cartelI.m.position.set(-14, 10, -16.8); cartelD.m.position.set(14, 10, -16.8); s.add(cartelI.m, cartelD.m);
    const bolsas = [0, 1, 2, 3].map(() => { const b = actor('bolsa', .5); s.add(b); return b; });
    const cal = new THREE.Group(); cal.position.set(0, 14, 16); s.add(cal); const atras = pantalla(16, 18, 128, 144), frente = pantalla(16, 18, 128, 144); atras.m.position.set(0, 0, -.05); cal.add(atras.m);
    const bisagra = new THREE.Group(); bisagra.position.set(0, 9, 0); frente.m.position.set(0, -9, 0); bisagra.add(frente.m); cal.add(bisagra);
    const anillas = new THREE.Mesh(new THREE.BoxGeometry(14, .8, .8), new THREE.MeshLambertMaterial({ color: P.steel })); anillas.position.set(0, 9.2, .2); cal.add(anillas);
    const pie = new THREE.Mesh(new THREE.BoxGeometry(1, 6, 1), new THREE.MeshLambertMaterial({ color: P.dslate })); pie.position.set(0, -12, -.5); cal.add(pie);
    const pag = (P2, dia, n, sub, col) => { const k = dia + n + sub; if (P2._k === k) return; P2._k = k; const { g, cv, tex } = P2; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 144); g.fillStyle = col; g.fillRect(0, 0, 128, 34);
      g.fillStyle = '#fff'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(dia, 64, 18); g.fillStyle = '#181425'; g.font = 'bold 66px monospace'; g.fillText(n, 64, 84); g.fillStyle = col; g.font = 'bold 13px monospace'; sub.split('|').forEach((l, i) => g.fillText(l, 64, 124 + i * 14 - (sub.includes('|') ? 7 : 0))); tex.needsUpdate = true; };
    const Pp = new Bloques(36 * 4); s.add(Pp.im); const ropa = [P.red, P.blue, P.lime, P.orange, P.rose, P.cyan, P.yellow, P.teal];
    const cola = (entra, salta) => { Pp.ini(); for (let i = 0; i < 30; i++) { const fila = i % 3, col = Math.floor(i / 3), x0 = (col - 4.5) * 4.6, z0 = 2 + fila * 4.5; const kk = clamp(entra * 2.2 - i / 30, 0, 1);
        const x = lerp(x0, 0, kk), z = lerp(z0, -18, kk); if (z < -14.5) continue; persona(Pp, x, Math.abs(Math.sin(salta * 9 + i)) * salta * .6, z, ropa[i % 8], { s: 1 }); } Pp.fin(); };
    const letreros = (negro) => { rotular(letrero, ['BLACK', 'FRIDAY'], [negro > 0 ? `rgb(${255 - negro * 230 | 0},${255 - negro * 230 | 0},${255 - negro * 210 | 0})` : '#ffffff', '#fee761'], '#181425', 44, { borde: '#fee761' }); rotular(cartelI, ['-50%'], '#fee761', '#e43b44', 34); rotular(cartelD, ['-70%'], '#fee761', '#e43b44', 34); };
    const c = cam(46);
    return { s, c, upd(t) { cola(0, 0); gp.position.y = 0; interior.intensity = 0; bolsas.forEach(b => b.visible = false); cal.visible = false; letrero.m.visible = true; letreros(0); mira(c, [Math.sin(t * .1) * 5, 16, 92], [0, 16, -12], .12); },
      acc: {
        // se abre la persiana y la cola entra corriendo; salen bolsas volando
        rebajas(lt, dur, t) { letrero.m.visible = false; const k = ss(clamp((lt - .2) / 1.2, 0, 1)); gp.position.y = k * 15.5; interior.intensity = 160 * k; cola(clamp((lt - .6) / (dur * 1.1), 0, 1), k > .5 ? 1 : 0);
          bolsas.forEach((b, i) => { const u = clamp((lt - 1.2 - i * .35) / 1.4, 0, 1); b.visible = u > 0 && u < 1; b.position.set(lerp(0, (i - 1.5) * 12, u), 6 + Math.sin(u * Math.PI) * 18, lerp(-14, 10, u)); b.rotation.set(u * 3, u * 5 + i, 0); });
          const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 16, lerp(98, 90, kc)], [0, 16, -12], .12); },
        // el calendario pasa la hoja: del jueves 26 (Acción de Gracias) al viernes 27
        calendario(lt, dur, t) { cal.visible = true; cola(.15, 0); gp.position.y = 15.5; interior.intensity = 160; pag(atras, 'VIERNES', '27', 'NOVIEMBRE', '#181425'); pag(frente, 'JUEVES', '26', 'ACCIÓN DE|GRACIAS', '#f77622');
          const k = ss(clamp((lt - dur * .35) / .9, 0, 1)); bisagra.rotation.x = -k * Math.PI * .98; frente.m.visible = k < .97; cal.rotation.y = Math.sin(t * .7) * .12; mira(c, [0, 16, 82], [0, 14, 16], .085); },
        // ¿por qué «negro»? se apaga todo y solo queda la palabra BLACK… a oscuras
        apagon(lt, dur, t) { const k = ss(clamp((lt - .3) / 1.4, 0, 1)); cola(.15, 0); gp.position.y = 15.5 * (1 - k); interior.intensity = 160 * (1 - k); letreros(k); const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(16, 20, kc), lerp(92, 84, kc)], [0, 17, -12], .12); },
      } };
  },
  // —— Black Friday 2: el libro de cuentas, de rojo a negro ——
  cuentas: () => {
    const s = new THREE.Scene(); s.background = cielo([P.umber, P.dbrown, P.brown]); s.fog = new THREE.Fog(0x3e2731, 120, 240);
    luces(s, { cielo: 0xffe8c8, suelo: 0x3e2731, amb: 1.3, sol: 0xfff0d0, int: 2, dir: [-30, 80, 30], sombra: 50 });
    const v = new Vox(); v.box(-50, -4, -40, 50, 0, 40, (x, y, z) => y === -1 ? ((z >> 2) % 2 ? P.brown : P.tan) : P.dbrown);
    v.box(26, 0, -18, 30, 2, -14, P.dslate); v.box(27, 2, -17, 29, 20, -15, P.dslate); v.box(18, 18, -19, 30, 22, -13, P.amber); v.luz(P.amber);   // flexo
    for (let i = 0; i < 5; i++) v.cyl(-28, 14, i, i + 1, 3, P.yellow); v.cyl(-22, 20, 0, 3, 3, P.yellow); s.add(v.build());   // monedas
    const libro = actor('libro', 1.3); libro.position.set(0, 2, 0); s.add(libro);
    const izq = pantalla(15, 22, 120, 176), der = pantalla(15, 22, 120, 176); [izq, der].forEach((p2, i) => { p2.m.rotation.x = -Math.PI / 2; p2.m.position.set(i ? 9.5 : -9.5, 3.85, 0); s.add(p2.m); });
    const R0 = ['-1.200', '-850', '-430', '-90'], N0 = ['+300', '+1.500', '+2.900', '+4.800'];
    const hoja = (P2, filas, cols, tit) => { const k = filas.join() + cols.join(); if (P2._k === k) return; P2._k = k; const { g, tex } = P2; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 120, 176); g.fillStyle = '#8b9bb4'; for (let y = 40; y < 176; y += 30) g.fillRect(6, y + 12, 108, 2);
      g.font = 'bold 15px monospace'; g.textAlign = 'center'; g.fillStyle = '#3a4466'; g.fillText(tit, 60, 22); g.font = 'bold 22px monospace'; filas.forEach((f, i) => { g.fillStyle = cols[i]; g.fillText(f, 60, 60 + i * 30); }); tex.needsUpdate = true; };
    const c = cam(46);
    return { s, c, upd(t) { hoja(izq, R0, R0.map(() => '#e43b44'), 'ENERO-OCT'); hoja(der, R0, R0.map(() => '#e43b44'), 'NOVIEMBRE'); mira(c, [Math.sin(t * .15) * 8, 72, 58], [0, 2, 0], .1); },
      acc: {
        // la página de noviembre pasa de números rojos a negros, fila a fila
        rojo_negro(lt, dur, t) { hoja(izq, R0, R0.map(() => '#e43b44'), 'ENERO-OCT'); const f = R0.map((r, i) => lt > dur * (.4 + i * .12) ? N0[i] : r); hoja(der, f, f.map(x => x[0] === '+' ? '#181425' : '#e43b44'), 'NOVIEMBRE');
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 6, k), lerp(74, 66, k), lerp(60, 54, k)], [lerp(0, 4, k), 2, 0], .1); },
      } };
  },
  // —— Black Friday 3: Filadelfia en los años 60, atascos, gentío y el cartel de «Big Friday» ——
  filadelfia: () => {
    const s = new THREE.Scene(); s.background = cielo([P.steel, P.silver, 0xe8eef5]); s.fog = new THREE.Fog(0xc0cbdc, 110, 260);
    luces(s, { cielo: 0xe8eef8, suelo: 0x5a6988, amb: 1.35, sol: 0xfff4e0, int: 1.7, dir: [-40, 70, 40], sombra: 90 });
    const v = new Vox(); v.box(-40, -1, -140, 40, 0, 70, (x, y, z) => Math.abs(x) > 12 ? P.silver : (x === 0 && (z >> 2) % 2 ? P.yellow : P.dslate));
    v.box(-70, -1, -14, 70, 0, -2, (x, y, z) => Math.abs(x) > 12 ? P.silver : ((x >> 1) % 2 ? P.white : P.dslate));   // cruce con paso de cebra
    for (let i = 0; i < 7; i++) for (const sd of [-1, 1]) { const z = -130 + i * 26, h = 22 + (hsh(i, sd, 4) * 26 | 0), x0 = sd < 0 ? -40 : 16, col = [P.brown, P.dbrown, P.tan, P.crimson][(i + (sd > 0 ? 2 : 0)) % 4];
      if (z > -16 && z < 0) continue; v.box(x0, 0, z, x0 + 24, h, z + 22, col); for (let y = 4; y < h - 2; y += 5) for (let k = 2; k < 21; k += 4) v.box(sd < 0 ? x0 + 24 : x0 - 1, y, z + k, sd < 0 ? x0 + 25 : x0, y + 3, z + k + 2, hsh(i, y, k) > .4 ? P.navy : P.amber);
      v.box(sd < 0 ? x0 + 24 : x0 - 2, 6, z + 3, sd < 0 ? x0 + 26 : x0, 9, z + 19, [P.red, P.lime, P.blue][(i + sd + 3) % 3]); }
    v.box(-6, 0, -175, 6, 60, -163, P.sand); v.box(-3, 60, -172, 3, 74, -166, P.tan); v.cyl(0, -169, 74, 80, 2, P.silver); v.box(-3, 50, -163, 3, 56, -162, P.white); v.luz(P.amber); s.add(v.build());   // torre del reloj al fondo
    const agente = actor('agente', .55); agente.position.set(0, 6.2, -8); s.add(agente); const peana = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 1, 12), new THREE.MeshLambertMaterial({ color: P.white })); peana.position.set(0, .5, -8); s.add(peana);
    const brazo = agente.getObjectByName('brazo');
    const Cc = new Bloques(30 * 4), Pp = new Bloques(90 * 4); s.add(Cc.im, Pp.im); const colC = [P.red, P.blue, P.lime, P.yellow, P.rose, P.teal, P.orange, P.sand];
    const coches = (av, t) => { Cc.ini(); for (let i = 0; i < 26; i++) { const carril = i % 2, x = carril ? 5 : -5, dir = carril ? -1 : 1, z0 = (carril ? -120 : 60) + dir * -1 * 0 + (Math.floor(i / 2)) * 10.5 * (carril ? 1 : -1);
        const z = z0 + dir * av * (1 + .1 * Math.sin(i)), col = colC[i % 8], bot = Math.abs(Math.sin(t * 8 + i)) * .1; if (z > -16 && z < 0) continue;
        Cc.pon(x, 1.8 + bot, z, 5, 2.2, 9, col); Cc.pon(x, 3.6 + bot, z + dir * .5, 4.4, 1.6, 5, P.silver); Cc.pon(x, .7, z - 3, 5.4, 1.4, 1.6, P.ink); Cc.pon(x, .7, z + 3, 5.4, 1.4, 1.6, P.ink); } Cc.fin(); };
    const gentio = (n, t) => { Pp.ini(); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, x = sd * (14.5 + (i % 5) * 1.6), z = -110 + ((i * 37) % 160) + Math.sin(t * 1.5 + i) * 1.2; if (z > -15 && z < -1) continue; persona(Pp, x, 0, z, [P.crimson, P.navy, P.dbrown, P.plum, P.teal, P.slate][i % 6], { pelo: i % 3 ? P.dbrown : P.ink }); } Pp.fin(); };
    const banda = new THREE.Group(); s.add(banda); const cart = pantalla(30, 8, 240, 64); cart.m.position.set(15, 0, 0); banda.add(cart.m); banda.position.set(-15, 30, -40);
    rotular(cart, ['★ BIG FRIDAY ★'], '#e43b44', '#ffffff', 30, { borde: '#124e89' });
    const c = cam(46);
    return { s, c, upd(t) { coches(0, t); gentio(40, t); banda.visible = false; brazo.rotation.z = 0; agente.rotation.y = 0; mira(c, [Math.sin(t * .1) * 4, 18, 46], [0, 10, -20], .05); },
      acc: {
        // llegada: la cámara baja desde los tejados hasta el cruce
        llegar(lt, dur, t) { coches(lt * 2, t); gentio(40, t); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(95, 20, k), lerp(70, 46, k)], [0, lerp(20, 10, k), lerp(-60, -20, k)], .04); },
        // atasco: los coches casi no avanzan, la acera se llena y el policía no para de hacer señas
        atasco(lt, dur, t) { coches(lt * .6, t); gentio(Math.min(90, 40 + lt * 18 | 0), t); brazo.rotation.z = 2.6 + Math.sin(t * 7) * .5; agente.rotation.y = Math.sin(t * 1.3) * .6; mira(c, [lerp(10, 4, ss(clamp(lt / dur, 0, 1))), 16, 36], [0, 8, -12], .08); },
        // las tiendas cuelgan «Big Friday»… se descuelga y nadie le hace caso
        cartel(lt, dur, t) { coches(lt * .6, t); gentio(90, t); brazo.rotation.z = 2.6 + Math.sin(t * 7) * .5; banda.visible = true; const sube = ss(clamp(lt / 1.2, 0, 1)), cae = ss(clamp((lt - dur * .55) / 1, 0, 1));
          banda.position.set(-15, lerp(6, 30, sube), -40); banda.rotation.z = -cae * 1.25; mira(c, [0, 18, 34], [0, 18, -40], .1); },
      } };
  },

  // —— Juegos 1: la arena con el cuerno dorado y los tributos en sus plataformas ——
  arena: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, P.cyan]); s.fog = new THREE.Fog(0x9fd8f0, 130, 300);
    luces(s, { cielo: 0xe0f0ff, suelo: 0x265c42, amb: 1.25, sol: 0xfff1d6, int: 2.2, dir: [-40, 80, 40], sombra: 70 });
    const v = new Vox(); v.box(-120, -2, -120, 120, 0, 120, (x, y, z) => { const d = Math.hypot(x, z); return d < 30 ? (hsh(x, 1, z) > .8 ? P.tan : P.sand) : hsh(x >> 2, 2, z >> 2) > .6 ? P.green : P.dgreen; });
    v.box(40, -2, -80, 90, -1, -40, P.blue); s.add(v.build({ jit: .05 }));
    for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2 + hsh(i, 1, 1) * .2, r = 44 + hsh(i, 2, 2) * 30, p = actor('pino', .9 + hsh(i, 3, 3) * .6); p.position.set(Math.cos(a) * r, 9, Math.sin(a) * r); s.add(p); }
    const cuerno = actor('cuerno', .75); cuerno.position.set(0, 5, 0); cuerno.rotation.y = Math.PI / 2 + .3; s.add(cuerno);
    const B = new Bloques(48 * 5); s.add(B.im); const col12 = [P.red, P.orange, P.yellow, P.lime, P.green, P.teal, P.cyan, P.blue, P.navy, P.plum, P.rose, P.pink];
    const plataformas = (k2, t) => { B.ini(); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, x = Math.cos(a) * 20, z = Math.sin(a) * 20, nueva = i % 2 === 1, y = nueva ? lerp(-5, 0, k2) : 0; if (nueva && k2 <= 0) continue;
        B.pon(x, y + .5, z, 2.6, 1, 2.6, P.steel); persona(B, x, y + 1, z, col12[Math.floor(i / 4) % 12], { s: .75, pelo: i % 3 ? P.dbrown : P.ink }); } B.fin(); };
    const cielo2 = pantalla(26, 12, 208, 96); cielo2.m.position.set(0, 21, -22); s.add(cielo2.m);
    const c = cam(46);
    return { s, c, upd(t) { plataformas(1, t); cielo2.m.visible = false; const a = t * .05; mira(c, [Math.sin(a) * 70, 52, Math.cos(a) * 70], [0, 0, 0], .06); },
      acc: {
        // 24 plataformas… y de la tierra salen otras 24: 48 tributos
        duplicar(lt, dur, t) { plataformas(ss(clamp((lt - dur * .3) / (dur * .45), 0, 1)), t); mira(c, [0, 60, 78], [0, -2, 0], .05); },
        // vuelta alrededor de la arena
        vuelta(lt, dur, t) { plataformas(1, t); const a = .3 + lt * .32; mira(c, [Math.sin(a) * 88, 44, Math.cos(a) * 88], [0, 2, 0], .06); },
        // en el cielo, el número de los Juegos retrocede del 74 al 50
        atras(lt, dur, t) { plataformas(1, t); cielo2.m.visible = true; const n = Math.round(lerp(74, 50, ss(clamp((lt - .3) / (dur * .7), 0, 1)))); rotular(cielo2, [n + '.º', 'JUEGOS'], n === 50 ? '#fee761' : '#ffffff', '#124e89', 40, { borde: '#fee761' }); mira(c, [0, 24, 84], [0, 21, -22], .0); },
        // la cámara sube hasta ver el círculo entero desde arriba
        subir(lt, dur, t) { plataformas(1, t); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(40, 112, k), lerp(78, 30, k)], [0, 0, 0], .04); },
      } };
  },
  // —— Juegos 2: la capital y los doce distritos, con los hitos de 25 años y el tren de tributos ——
  distritos: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, 0xbfe8ff]); s.fog = new THREE.Fog(0xb0d8f0, 150, 320);
    luces(s, { cielo: 0xe0f0ff, suelo: 0x265c42, amb: 1.3, sol: 0xfff1d6, int: 2, dir: [-30, 80, 60], sombra: 80 });
    const v = new Vox(); v.box(-110, -2, -110, 110, 0, 90, (x, y, z) => hsh(x >> 3, 4, z >> 3) > .65 ? P.green : P.lime);
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, x = Math.cos(a) * 7, z = -34 + Math.sin(a) * 5, h = 18 + (i % 3) * 8; v.box(x - 2, 0, z - 2, x + 2, h, z + 2, i % 2 ? P.white : P.silver); v.set(x, h, z, P.yellow); } v.box(-3, 0, -37, 3, 34, -31, P.white); v.ball(0, 34, -34, 4, P.silver); v.luz(P.yellow);
    const D = []; for (let i = 0; i < 12; i++) { const a = Math.PI * (.08 + .84 * i / 11), x = -Math.cos(a) * 34, z = -34 + Math.sin(a) * 40; D.push([x, z]);
      for (let k = 0; k < 3; k++) v.box(x - 3 + k * 2.2 | 0, 0, z - 1 + (k % 2) * 2 | 0, (x - 3 + k * 2.2 | 0) + 2, 3, (z - 1 + (k % 2) * 2 | 0) + 2, [P.brown, P.tan, P.sand][k]);
      const n = Math.hypot(x, z + 34) | 0; for (let r = 4; r < n - 3; r++) { const u = r / n; v.set(x * (1 - u), 0, z * (1 - u) + -34 * u, P.slate); } }
    s.add(v.build({ jit: .05 }));
    const tren = actor('tren', .32); s.add(tren);
    const hitos = [25, 50, 75].map((n, i) => { const g = new THREE.Group(); const col = new THREE.Mesh(new THREE.BoxGeometry(6, 14, 6), new THREE.MeshLambertMaterial({ color: i === 1 ? P.amber : P.silver })); col.position.y = 7; g.add(col);
      const p2 = pantalla(5.4, 5, 54, 50); p2.m.position.set(0, 10, 3.05); g.add(p2.m); rotular(p2, [String(n)], i === 1 ? '#181425' : '#3a4466', i === 1 ? '#fee761' : '#ffffff', 30); g.position.set((i - 1) * 13, 0, 34); s.add(g); return g; });
    const B = new Bloques(48 * 3); s.add(B.im); const col12 = [P.red, P.orange, P.yellow, P.lime, P.green, P.teal, P.cyan, P.blue, P.navy, P.plum, P.rose, P.pink];
    const tributos = (n, ida) => { B.ini(); D.forEach(([x, z], d) => { for (let k = 0; k < n; k++) { const ox = (k - 1.5) * 1.6, u = ida, X = lerp(x + ox, ox * .5, u), Z = lerp(z + 4, -28, u); persona(B, X, 0, Z, col12[d], { s: .8 }); } }); B.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { tributos(0, 0); hitos.forEach(h => { h.visible = false; h.scale.y = 1; }); tren.visible = false; mira(c, [Math.sin(t * .05) * 8, 104, 78], [0, 0, -16], .04); },
      acc: {
        // tres hitos de piedra: 25, 50 y 75 años; el de 50 brilla en oro
        hitos(lt, dur, t) { hitos.forEach((h, i) => { const k = ss(clamp((lt - .2 - i * .5) / .7, 0, 1)); h.visible = k > 0; h.scale.set(1, Math.max(.01, k), 1); h.position.y = i === 1 && lt > 2 ? Math.abs(Math.sin(t * 3)) * .6 : 0; });
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 4, k), 24, lerp(126, 118, k)], [0, 10, 30], .1); },
        // cada distrito saca dos tributos… y luego dos más; todos van hacia la capital y sale el tren
        envio(lt, dur, t) { const n = lt < dur * .38 ? 2 : 4; tributos(n, ss(clamp((lt - dur * .6) / (dur * .4), 0, 1))); tren.visible = lt > dur * .7; const u = clamp((lt - dur * .7) / (dur * .3), 0, 1); tren.position.set(0, 1.5, lerp(10, -26, u)); tren.rotation.y = Math.PI / 2;
          mira(c, [0, 104, 78], [0, 0, -16], .04); },
      } };
  },
  // —— Juegos 3: la plaza del distrito, el foco sobre un chico de 16 años y, años después, el mentor ——
  mentor: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.slate]); s.fog = new THREE.Fog(0x262b44, 90, 200);
    luces(s, { cielo: 0x9aa8c8, suelo: 0x262b44, amb: 1.05, sol: 0xc8d0ff, int: 1.1, dir: [30, 60, 60], sombra: 60 });
    const v = new Vox(); v.box(-70, -1, -60, 70, 0, 60, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? P.dslate : P.slate); v.box(-16, 0, -22, 16, 3, -10, P.dbrown); v.box(-16, 3, -22, 16, 4, -21, P.brown);
    for (let x = -60; x < 60; x += 14) { const h = 14 + (hsh(x, 6, 6) * 10 | 0); v.box(x, 0, -44, x + 12, h, -34, P.night); v.box(x + 2, h - 6, -34, x + 4, h - 3, -33, P.amber); } v.luz(P.amber); s.add(v.build());
    const panel = pantalla(26, 10, 208, 80); panel.m.position.set(0, 13, -21.5); s.add(panel.m); rotular(panel, ['DISTRITO 12', 'COSECHA 50'], ['#fee761', '#ffffff'], '#181425', 24, { borde: '#c0cbdc' });
    const foco = new THREE.SpotLight(0xfff1c0, 0, 90, .22, .4, 1); foco.position.set(0, 50, 10); s.add(foco, foco.target); const cono = new THREE.Mesh(new THREE.ConeGeometry(4.5, 46, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: .16, depthWrite: false })); s.add(cono);
    const B = new Bloques(60 * 3), H = new Bloques(4 * 4); s.add(B.im, H.im);
    const plaza = (sale) => { B.ini(); for (let i = 0; i < 48; i++) { const x = (i % 12 - 5.5) * 3.6, z = 4 + Math.floor(i / 12) * 4.2; if (i === 17 && sale > 0) continue; persona(B, x, 0, z, [P.slate, P.steel, P.dslate, P.silver][i % 4], { s: .9, pelo: i % 2 ? P.dbrown : P.ink }); } B.fin(); };
    const chico = (u, s2, mayor, t) => { const x = lerp((17 % 12 - 5.5) * 3.6, 0, u), z = lerp(4 + 4.2, -16, u), y = u > .7 ? 3 : 0; H.ini(); persona(H, x, y, z, mayor ? P.dbrown : P.teal, { s: s2, pelo: mayor ? P.tan : P.dbrown }); if (mayor > 0) persona(H, x + lerp(14, 4.5, mayor), 3, z + 1, P.green, { s: .8, pelo: P.dbrown }); H.fin();
      foco.target.position.set(x, y, z); cono.position.set(x, y + 23, z); };
    const c = cam(46);
    return { s, c, upd(t) { plaza(0); H.ini(); H.fin(); foco.intensity = 0; cono.visible = false; mira(c, [Math.sin(t * .1) * 5, 24, 84], [0, 6, -8], .08); },
      acc: {
        // el foco cae sobre un chico entre la gente y él sube al escenario
        chico(lt, dur, t) { const u = ss(clamp((lt - dur * .3) / (dur * .6), 0, 1)); plaza(1); chico(u, .9, 0, t); foco.intensity = 900; cono.visible = true; const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(26, 20, k), lerp(86, 64, k)], [0, 6, lerp(-4, -12, k)], .1); },
        // años después: el chico crece (pelo más claro) y llega una aprendiz a su lado
        crecer(lt, dur, t) { const k = ss(clamp((lt - .3) / (dur * .5), 0, 1)); plaza(1); chico(1, lerp(.9, 1.15, k), Math.max(.001, ss(clamp((lt - dur * .45) / (dur * .45), 0, 1))), t); foco.intensity = 900; cono.visible = true; mira(c, [4, 18, 58], [2, 7, -14], .1); },
      } };
  },
});
// sitios del hemiciclo: 350 asientos en filas semicirculares → [x, z, y, ángulo, fila, fracción]
function hemiSitios() { const out = []; const filas = 10; let quedan = 350; for (let f = 0; f < filas; f++) { const r = 14 + f * 3.6, n = f === filas - 1 ? quedan : Math.round(350 * r / (filas * 14 + 3.6 * 45)); quedan -= n;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + Math.PI * (i + .5) / n; out.push([Math.sin(a) * r, -20 - Math.cos(a) * r * -1 * -1 + 0, f * 1.2, a, f, i / n]); } }
  // orden de izquierda a derecha (por ángulo) para que la mayoría se llene como un abanico
  return out.map(p => [p[0], -20 - Math.cos(p[3]) * (14 + p[4] * 3.6), p[2], p[3], p[4], p[5]]).sort((A, B2) => A[3] - B2[3]); }

export const voxTiene = n => HAYVOX && !!FABE[n];
function esc(n) { return ESC[n] || (ESC[n] = FABE[n]()); }

// —— pasada de objetos: cámara ortográfica en coordenadas del búfer (x → derecha, y → abajo) ——
const PS = new THREE.Scene();
{ PS.add(new THREE.HemisphereLight(0xeef4ff, 0x3a4466, 1.3)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-.6, .9, 1); PS.add(d); }
const PC = new THREE.OrthographicCamera(0, W, 0, -H, -500, 500); PC.position.z = 200;
const POOL = {}; let usados = {};
function instancia(nombre) { const n = (usados[nombre] = (usados[nombre] || 0) + 1); const L = POOL[nombre] || (POOL[nombre] = []); if (!L[n - 1]) { const m = nombre === 'chispa' ? chispaVox() : modelo(nombre).clone(); PS.add(m); L.push(m); } return L[n - 1]; }

let actual = null, accion = null;
export function voxFrame(lugar) { actual = lugar; accion = null; for (const k in POOL) POOL[k].forEach(m => m.visible = false); usados = {}; }
export const voxActivo = () => !!actual;
// objeto 3D centrado en (cx, cy) que cabe en un círculo de diámetro `size` (píxeles del búfer), siempre dentro de la pantalla
export function voxProp(nombre, cx, cy, size, t, p = 1) {
  if (!actual || !FAB[nombre] || p <= 0) return false;
  const m = instancia(nombre), r = modelo(nombre).userData.r, rad = size / 2;
  const e = p < 1 ? 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2 : 1;   // entra con rebote
  m.scale.setScalar(rad / r * Math.max(.05, e));
  const mx = rad + 2, my = rad + 2;
  m.position.set(Math.min(W - mx, Math.max(mx, cx)), -Math.min(H - my, Math.max(my, cy)), 0);
  m.rotation.set(0, Math.sin(t * .7) * .5 + (1 - p) * 2.5, 0);
  const an = m.getObjectByName('antena'); if (an) an.rotation.y = t * 2.2;
  m.visible = true; return true;
}
export function voxChispa(x, floor, o = {}) {
  if (!actual) return false;
  const m = instancia('chispa'), s = o.s || 1, alto = m.userData.alto, k = 30 * s / alto;
  m.scale.setScalar(k); m.position.set(x, -(floor - (o.hop || 0) * 6 * s - (o.bob || 0) * s), 0);
  m.rotation.set(.12, Math.sin((o.t || 0) * .9) * .35, 0);
  const b = m.getObjectByName('boca'); if (b) b.scale.set(1, 1 + (o.talk || 0) * 2.2 + (o.surprise ? 2 : 0), 1);
  const br = m.getObjectByName('brazo'); if (br) br.rotation.z = o.wave ? .6 + Math.sin((o.t || 0) * 12) * .5 : -.25;
  m.visible = true; return true;
}
// render: escenario completo + objetos encima
export function voxRender(t) {
  if (!actual) return null;
  const e = esc(actual); e.upd(t); if (accion && e.acc && e.acc[accion.n]) e.acc[accion.n](accion.lt, accion.dur, t);
  R.clear(); R.render(e.s, e.c); R.clearDepth(); R.render(PS, PC);
  return cv;
}
export function voxApagar() { actual = null; accion = null; }
export function voxAccion(n, lt, dur) { accion = n ? { n, lt, dur } : null; }

// ———————————————————— 21/11/2026: lluvia en Galicia, «Solo en casa» y F1 en Las Vegas ————————————————————
// lluvia (o nieve) en una caja: n gotas que caen y vuelven a empezar
function llueve(B, x0, x1, z0, z1, y0, y1, t, n, col = P.cyan, v = 42, o = {}) {
  const h = y1 - y0; for (let i = 0; i < n; i++) { let x = x0 + hsh(i, 5, 1) * (x1 - x0); const z = z0 + hsh(i, 6, 2) * (z1 - z0), y = y1 - ((t * v * (.8 + hsh(i, 8, 4) * .4) + hsh(i, 7, 3) * h) % h);
    if (o.copo) { x += Math.sin(t * 1.3 + i) * .8; B.pon(x, y, z, .55, .55, .55, col); } else B.pon(x + (o.inc || 0) * (y1 - y), y, z, .22, 2.4, .22, col); } }
// nubarrón de bloques: bolas de cubos alrededor de (x, y, z)
function nubarron(B, x, y, z, r, col, sem = 0, base) { for (let k = 0; k < 9; k++) { const a = hsh(k, sem, 11) * 6.28, d = hsh(k, sem, 12) * r * .8, s = r * (.55 + hsh(k, sem, 13) * .45);
  B.pon(x + Math.cos(a) * d, y + (hsh(k, sem, 14) - .3) * r * .5, z + Math.sin(a) * d * .6, s * 1.6, s * .9, s * 1.2, k < 3 && base != null ? base : col); } }
// coche de F1 genérico (sin equipos ni marcas), morro hacia +x
function f1(c1, c2) { const v = new Vox();
  v.box(-12, 1, -2, 12, 3, 2, c1); v.box(12, 1, -1, 17, 2, 1, c1); v.box(16, 0, -6, 19, 1, 6, c2);                 // chasis, morro y alerón delantero
  v.box(-6, 1, -4, 4, 3, 4, c1); v.box(-6, 3, -2, 0, 5, 2, c1); v.box(-3, 3, -1, 2, 4, 1, P.ink); v.box(-1, 5, 0, 3, 6, 1, P.ink);   // pontones, toma de aire, cabina, halo
  v.box(-1, 4, -1, 1, 5, 1, P.yellow); v.box(-15, 6, -5, -12, 7, 5, c2); v.box(-14, 2, -1, -13, 6, 1, P.ink);       // casco, alerón trasero
  v.box(-14, 1, -5, -12, 7, -4, c1); v.box(-14, 1, 4, -12, 7, 5, c1); v.box(4, 2, -2, 12, 3, 2, c2);
  for (const [x, z] of [[10, -5], [10, 5], [-10, -5], [-10, 5]]) v.box(x - 2, -1, z - 1, x + 2, 3, z + 1, P.ink);
  const w = new THREE.Group(); w.add(v.build({ centrar: false })); w.children[0].position.y = 1; return w; }
// la casa de ladrillo de la película (versión propia: dos plantas, ventanas blancas y tejado de pizarra con nieve)
function casaLad(v, x0, z0, puerta = true) { const zf = z0 + 14;
  v.box(x0, 0, z0, x0 + 30, 18, zf, (x, y) => (y % 3 === 0 || (x + ((y / 3) | 0) * 2) % 5 === 0) ? 0x9a6a5a : (hsh(x, y, 7) > .5 ? P.crimson : 0x8a2a32));
  const ven = (cx, y0) => { v.box(x0 + cx - 2, y0, zf, x0 + cx + 2, y0 + 6, zf + 1, P.white); v.box(x0 + cx - 1, y0 + 1, zf, x0 + cx + 1, y0 + 5, zf + 1, P.amber);
    v.box(x0 + cx - 3, y0, zf, x0 + cx - 2, y0 + 6, zf + 1, P.dgreen); v.box(x0 + cx + 2, y0, zf, x0 + cx + 3, y0 + 6, zf + 1, P.dgreen); };
  [4, 10, 20, 26].forEach(cx => ven(cx, 3)); [4, 10, 15, 20, 26].forEach(cx => ven(cx, 11));
  v.box(x0 + 12, 0, zf, x0 + 18, 9, zf + 1, P.white); v.box(x0 + 13, 0, zf, x0 + 17, 8, zf + 1, puerta ? P.dgreen : P.amber); v.box(x0 + 11, -1, zf, x0 + 19, 0, zf + 4, P.silver);
  for (let k = 0; k < 8; k++) v.box(x0 - 1 + (k > 5 ? 2 : 0), 18 + k, z0 - 1 + k, x0 + 31 - (k > 5 ? 2 : 0), 19 + k, zf + 1 - k, k === 7 ? P.white : (k % 2 ? P.dslate : P.slate));
  v.box(x0 - 1, 18, zf, x0 + 31, 19, zf + 1, P.white); v.box(x0 + 3, 18, z0 + 5, x0 + 6, 29, z0 + 8, P.crimson); v.box(x0 + 24, 18, z0 + 5, x0 + 27, 29, z0 + 8, P.crimson); v.luz(P.amber); }
function abeto(v, x, z, h = 14) { v.box(x, 0, z, x + 1, 3, z + 1, P.dbrown); for (let y = 3; y < h; y++) { const r = (h - y) * .42; v.cyl(x, z, y, y + 1, r, y % 3 === 0 ? P.white : P.dgreen); } v.set(x, h, z, P.white); }

Object.assign(FAB, {
  // —— lluvia en Galicia ——
  nube: () => { const v = new Vox(); [[0, 0, 0, 7], [-8, -1, 1, 5], [8, -1, -1, 5.5], [-3, 3, -1, 5], [4, 3, 1, 4.5], [0, 0, -4, 5]].forEach(([x, y, z, r]) => v.ball(x, y, z, r, (X, Y) => y + Y < -3 ? P.steel : (y + Y < -1 ? P.silver : P.white)));
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  faro: () => {   // faro gallego a franjas rojas y blancas sobre una roca, con la linterna encendida
    const v = new Vox(); v.ball(0, 0, 0, 6, P.slate, .5); v.cyl(0, 0, 2, 24, 3, (x, y) => ((y - 2) >> 2) % 2 ? P.red : P.white); v.cyl(0, 0, 24, 25, 4.6, P.dslate);
    v.cyl(0, 0, 25, 29, 2.6, (x, y, z) => (x + z) % 2 ? P.yellow : P.amber); v.cyl(0, 0, 29, 31, 3, P.red); v.set(0, 31, 0, P.dslate); v.luz(P.yellow, P.amber);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w; },
  horreo: () => {   // hórreo de piedra: pies con tornarratos, cámara de tablas, tejado de teja y cruz
    const v = new Vox(); for (const x of [-8, 0, 8]) for (const z of [-2, 2]) { v.box(x - 1, 0, z - 1, x + 1, 4, z + 1, P.steel); v.box(x - 2, 4, z - 2, x + 2, 5, z + 2, P.silver); }
    v.box(-10, 5, -3, 10, 11, 3, (x, y, z) => (Math.abs(z) === 3 && x % 2) ? P.dbrown : P.brown); v.box(-10, 5, -3, -9, 11, 3, P.silver); v.box(9, 5, -3, 10, 11, 3, P.silver);
    for (let k = 0; k < 4; k++) v.box(-11, 11 + k, -4 + k, 11, 12 + k, 4 - k, k % 2 ? P.crimson : P.orange); v.box(9, 15, 0, 10, 20, 1, P.silver); v.box(9, 17, -1, 10, 18, 2, P.silver);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w; },
  termometro: () => {   // termómetro de pared: marco blanco, rayas, bulbo rojo y columna ('mercurio') que sube y baja
    const v = new Vox(); v.box(-3, -2, -1, 4, 30, 0, P.white); for (let y = 2; y < 28; y += 3) v.box(2, y, 0, 3, y + 1, 1, P.ink); v.ball(0, 0, 0, 2.2, P.red); v.box(0, 0, 0, 1, 28, 1, P.silver);
    const w = new THREE.Group(); w.add(v.build({ centrar: false, jit: .02 }));
    const m = new Vox(); m.box(0, 0, 0, 1, 1, 1, P.red); const gm = m.build({ jit: 0 }); gm.position.set(0, 1.5, .3); gm.scale.set(1, 26, 1); gm.name = 'mercurio'; w.add(gm); return centra(w); },
  // —— Solo en casa ——
  casa_ladrillo: () => { const v = new Vox(); casaLad(v, -15, -7); const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w; },
  claqueta: () => {   // claqueta de cine: pizarra negra y palo a rayas que se abre ('palo')
    const v = new Vox(); v.box(-10, 0, 0, 10, 12, 2, P.ink); for (const y of [4, 8]) v.box(-9, y, 2, 9, y + 1, 3, P.white); v.box(-10, 12, 0, 10, 14, 2, (x) => ((x + 20) >> 1) % 2 ? P.white : P.ink);
    const w = new THREE.Group(); w.add(v.build());
    const p = new Vox(); p.box(0, 0, 0, 20, 2, 2, (x) => ((x) >> 1) % 2 ? P.white : P.ink); const gp = p.build(); gp.position.set(0, 0, 0); const piv = new THREE.Group(); piv.position.set(-10, 14, 0); piv.add(gp); piv.name = 'palo'; w.add(piv);
    return centra(w); },
  camara_cine: () => {   // cámara de cine clásica con dos bobinas y objetivo
    const v = new Vox(); v.box(-6, 0, -3, 6, 7, 3, P.dslate); v.box(6, 2, -2, 10, 5, 2, P.ink); v.box(10, 1, -3, 11, 6, 3, P.slate); v.set(11, 3, 0, P.cyan);
    for (const x of [-3, 3]) { for (let a = 0; a < 6.28; a += .3) v.set(x + Math.round(Math.cos(a) * 3.5), 11 + Math.round(Math.sin(a) * 3.5), 0, P.slate); v.box(x, 7, 0, x + 1, 11, 1, P.slate); v.set(x, 11, 0, P.silver); }
    v.box(-1, -6, -1, 1, 0, 1, P.steel); v.luz(P.cyan); const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w; },
  // —— F1 en Las Vegas ——
  monoplaza: () => { const g = f1(P.silver, P.cyan); return centra(g); },
  motor: () => {   // unidad de potencia: bloque gris, culatas, turbo y tubos
    const v = new Vox(); v.box(-7, 0, -4, 7, 6, 4, P.slate); for (const z of [-4, 3]) v.box(-6, 6, z, 6, 9, z + 1, P.steel); v.box(-6, 6, -3, 6, 7, 3, P.dslate);
    for (let x = -5; x <= 5; x += 2) { v.box(x, 6, -5, x + 1, 7, -4, P.orange); v.box(x, 6, 4, x + 1, 7, 5, P.orange); } v.ball(8, 4, 0, 2.5, P.silver); v.box(-8, 1, -2, -7, 5, 2, P.ink); v.box(-2, 9, -1, 2, 10, 1, P.red);
    const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w; },
  letrero: () => {   // letrero luminoso de casino: marco de bombillas y estrella
    const v = new Vox(); v.box(-1, 0, 0, 1, 14, 2, P.steel); v.box(-10, 14, 0, 10, 26, 2, P.plum);
    for (let x = -10; x < 10; x++) { v.set(x, 14, 2, x % 2 ? P.yellow : P.amber); v.set(x, 25, 2, x % 2 ? P.amber : P.yellow); } for (let y = 14; y < 26; y++) { v.set(-10, y, 2, y % 2 ? P.yellow : P.amber); v.set(9, y, 2, y % 2 ? P.amber : P.yellow); }
    for (const [x, y] of [[0, 23], [-1, 21], [0, 21], [1, 21], [-3, 20], [-2, 20], [2, 20], [3, 20], [-1, 19], [0, 19], [1, 19], [-2, 17], [2, 17], [-2, 18], [2, 18]]) v.set(x, y, 2, P.pink);
    v.luz(P.yellow, P.amber, P.pink); const w = new THREE.Group(); w.add(v.build({ centrar: true })); return w; },
});

Object.assign(FABE, {
  // —— lluvia 1: un pueblo de la costa gallega bajo la lluvia, con faro y hórreo; al fondo, el mar ——
  costa: () => {
    const s = new THREE.Scene(); s.background = cielo([P.dslate, P.slate, P.steel]); s.fog = new THREE.Fog(0x8b9bb4, 80, 260);
    luces(s, { cielo: 0xc0cbdc, suelo: 0x265c42, amb: 1.6, sol: 0xdfe8ff, int: 1.0, dir: [-30, 60, 40], sombra: 90 });
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(700, 400), new THREE.MeshLambertMaterial({ color: P.navy })); mar.rotation.x = -Math.PI / 2; mar.position.set(0, -6, -200); s.add(mar);
    const v = new Vox(); v.box(-90, -8, -16, 90, 0, 70, (x, y, z) => { if (y === -1) return Math.abs(x - 2) < 3 ? P.steel : (hsh(x >> 2, 1, z >> 2) > .6 ? P.green : P.dgreen); return hsh(x, y, z) > .5 ? P.slate : P.dslate; });
    for (let x = -90; x < 90; x++) for (let k = 0; k < 4; k++) if (hsh(x, k, 9) > .45) v.del(x, -1 - k, -16 + k), v.del(x, -2 - k, -16 + k);   // acantilado roto
    const piedra = (x, z, w, d, col) => { v.box(x, 0, z, x + w, 7, z + d, (X, Y, Z) => hsh(X, Y, Z) > .5 ? P.silver : P.steel); for (let k = 0; k < 4; k++) v.box(x - 1 + k, 7 + k, z - 1, x + w + 1 - k, 8 + k, z + d + 1, col); v.box(x + 2, 2, z + d, x + 4, 5, z + d + 1, P.amber); v.box(x + w - 4, 0, z + d, x + w - 2, 5, z + d + 1, P.dbrown); };
    piedra(-34, 6, 11, 8, P.crimson); piedra(-20, -4, 10, 8, P.orange); piedra(10, 4, 12, 8, P.crimson); piedra(26, 16, 10, 8, P.orange); piedra(-44, 24, 10, 8, P.orange); piedra(30, -6, 9, 7, P.crimson);
    for (let z = -12; z < 70; z += 3) { v.box(-50, 0, z, -49, 2, z + 1, P.steel); } v.luz(P.amber); s.add(v.build());
    const faro = actor('faro', .9); faro.position.set(13, 13, -12); s.add(faro); const horreo = actor('horreo', .7); horreo.position.set(-16, 7, 14); s.add(horreo);
    const B = new Bloques(1100, true), N = new Bloques(260), Pp = new Bloques(120); s.add(B.im, N.im, Pp.im);
    const haz = new THREE.Mesh(new THREE.BoxGeometry(60, 1.4, 1.4), new THREE.MeshBasicMaterial({ color: 0xfee761, transparent: true, opacity: .45 })); haz.position.set(13, 26, -12); s.add(haz);
    const gente = [[-14, 26, 1], [6, 30, -1], [-2, 20, 1], [18, 24, -1]];
    const camina = (t, prisa) => { Pp.ini(); gente.forEach(([x0, z, d], i) => { const x = x0 + d * ((t * (2 + prisa * 4) + i * 7) % 30 - 15); persona(Pp, x, 0, z, [P.navy, P.red, P.teal, P.amber][i], { s: 1.1 });
      Pp.pon(x, 8.6, z, 5.2, .5, 5.2, [P.red, P.yellow, P.blue, P.rose][i]); Pp.pon(x, 9.1, z, 3, .5, 3, [P.red, P.yellow, P.blue, P.rose][i]); Pp.pon(x, 7, z, .3, 3, .3, P.ink); }); Pp.fin(); };
    const cielo2 = (t, oscuro, avance) => { N.ini(); for (let i = 0; i < 14; i++) { const x = -80 + i * 13, z = lerp(-170, -30, avance) - (i % 3) * 14, y = 34 + (i % 4) * 5; nubarron(N, x + Math.sin(t * .3 + i) * 2, y, z, 9 + (i % 3) * 2, oscuro ? P.dslate : P.slate, i, P.night); } N.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); llueve(B, -50, 50, -10, 80, 0, 50, t, 520, 0x9fd8ff, 44, { inc: .12 }); B.fin(); cielo2(t, false, .6); camina(t, 0); haz.rotation.y = t * 1.6;
        mira(c, [Math.sin(t * .08) * 5, 34, 118], [0, 8, 0], .06); },
      acc: {
        // chaparrón: la lluvia arrecia, la gente corre con paraguas y la cámara se acerca al pueblo
        chaparron(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)); B.ini(); llueve(B, -50, 50, -10, 80, 0, 50, t, 600 + 450 * k, 0x9fd8ff, 52, { inc: .16 }); B.fin(); camina(t, 1); cielo2(t, true, .7);
          mira(c, [lerp(-4, 3, k), lerp(36, 26, k), lerp(124, 100, k)], [0, 8, 0], .06); },
        // la cámara se gira hacia el mar: una pared de nubes oscuras llega desde el horizonte
        mirar_mar(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)); B.ini(); llueve(B, -50, 50, -10, 80, 0, 50, t, 700, 0x9fd8ff, 50, { inc: .16 }); B.fin(); camina(t, 1); cielo2(t, true, .2 + .7 * k);
          mira(c, [3, lerp(26, 34, k), lerp(100, 84, k)], [0, lerp(8, 26, k), lerp(0, -90, k)], .06); },
      } };
  },
  // —— lluvia 2: el Atlántico visto desde arriba; el viento del oeste empuja los frentes hacia Galicia (a la derecha) ——
  atlantico: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, P.cyan]); s.fog = new THREE.Fog(0x0099db, 160, 380);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x124e89, amb: 1.4, sol: 0xfff1d6, int: 1.8, dir: [-40, 80, 30], sombra: 90 });
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(800, 600), new THREE.MeshLambertMaterial({ color: P.navy })); mar.rotation.x = -Math.PI / 2; mar.position.y = -.5; s.add(mar);
    const costa = z => 18 + Math.sin(z * .21) * 3 + Math.sin(z * .57) * 1.6 + (z < -20 ? (z + 20) * -.15 : 0);   // costa recortada (rías)
    const v = new Vox(); for (let z = -90; z < 70; z++) { const x0 = Math.round(costa(z)); for (let x = x0; x < 110; x++) { const h = Math.max(1, Math.round(1 + (x - x0) * .35 + Math.sin(x * .3 + z * .2) * 2.5 + (hsh(x >> 2, 4, z >> 2) - .5) * 3)), hh = Math.min(h, 16);
      for (let y = 0; y < hh; y++) v.set(x, y, z, y === hh - 1 ? (hh > 12 ? P.silver : hh > 6 ? P.dgreen : (x - x0 < 2 ? P.sand : P.green)) : P.brown); } }
    s.add(v.build());
    const nubes = Array.from({ length: 12 }, (_, i) => { const m = actor('nube', .9 + hsh(i, 1, 1) * .5); s.add(m); return m; });
    const B = new Bloques(900, true); s.add(B.im);
    const vientos = (t, n, v2) => { for (let i = 0; i < n; i++) { const z = -70 + hsh(i, 2, 5) * 120, y = 6 + hsh(i, 3, 5) * 18, L = 140, x = -100 + ((t * v2 + hsh(i, 4, 5) * L) % L); B.pon(x, y, z, 7, .35, .35, P.white); } };
    const vapor = (t, n) => { for (let i = 0; i < n; i++) { const x = -70 + hsh(i, 6, 6) * 80, z = -60 + hsh(i, 7, 6) * 100, y = ((t * 5 + hsh(i, 8, 6) * 18) % 18); if (x < costa(z) - 2) B.pon(x, y, z, .7, .7, .7, P.cyan); } };
    const pon = (i, x, y, z) => { nubes[i].visible = true; nubes[i].position.set(x, y, z); };
    const c = cam(46);
    return { s, c, upd(t) { nubes.forEach((m, i) => { m.visible = false; m.scale.setScalar(.5 + hsh(i, 1, 1) * .3); }); B.ini(); vientos(t, 60, 20); B.fin(); mira(c, [-8, 112, 78], [6, 0, -14], .02); },
      acc: {
        // viento del oeste: rayas blancas que cruzan el océano de izquierda a derecha, y alguna nube que se deja llevar
        viento_oeste(lt, dur, t) { B.ini(); vientos(t, 150, 32); B.fin(); for (let i = 0; i < 4; i++) pon(i, -60 + ((lt * 12 + i * 30) % 90), 22 + i * 2, -40 + i * 22);
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, -6, k), 112, 80], [lerp(0, 6, k), 0, -14], .02); },
        // el frente: el mar se evapora, la humedad sube y se forma una fila de nubes que avanza hacia la costa
        frente(lt, dur, t) { B.ini(); vientos(t, 70, 32); vapor(t, 260); B.fin(); const k = clamp(lt / dur, 0, 1), xf = -70 + 60 * k;
          for (let i = 0; i < 9; i++) { const z = -70 + i * 15, sc = ss(clamp(k * 1.6 - i * .05, 0, 1)); nubes[i].scale.setScalar(.15 + sc * .5); pon(i, xf + Math.sin(i * 1.7) * 6, 24, z); }
          mira(c, [-14, 116, 80], [-2, 0, -14], .02); },
        // llegada: las nubes chocan con la costa, se amontonan y empieza a llover sobre tierra
        llegada(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)); B.ini(); vientos(t, 40, 32);
          for (let i = 0; i < 9; i++) { const z = -70 + i * 15, x = Math.min(costa(z) + 2, -10 + 34 * k + Math.sin(i * 1.7) * 6); nubes[i].scale.setScalar(.7); pon(i, x, 24 + (x > costa(z) - 4 ? 4 : 0), z); }
          if (k > .4) llueve(B, 10, 40, -70, 60, 2, 20, t, 360 * (k - .3), 0x9fd8ff, 40); B.fin(); mira(c, [lerp(-8, 2, k), lerp(112, 74, k), lerp(78, 66, k)], [lerp(6, 16, k), 0, -10], .02); },
      } };
  },
  // —— lluvia 3: la montaña en corte; el aire sube por la ladera, se enfría, se hace nube y llueve ——
  ladera: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, P.cyan, 0xd8f6ff]); s.fog = new THREE.Fog(0xbfe8ff, 200, 400);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.4, sol: 0xfff1d6, int: 1.9, dir: [-30, 60, 80], sombra: 70 });
    const alt = x => x < -18 ? -2 : x < 16 ? 40 * ss((x + 18) / 34) - 2 : Math.max(10, 38 - (x - 16) * .7);
    const v = new Vox(); for (let x = -60; x < 60; x++) { const h = Math.round(alt(x)); for (let z = -7; z < 7; z++) { if (h < 0) { v.set(x, -2, z, P.navy); v.set(x, -1, z, P.blue); continue; }
      for (let y = -8; y <= h; y++) v.set(x, y, z, y === h ? (h > 32 ? P.silver : P.green) : y > h - 3 ? P.dgreen : (hsh(x, y, z) > .8 ? P.dbrown : P.brown)); } }
    for (let i = 0; i < 12; i++) { const x = -14 + i * 2.6 | 0, h = Math.round(alt(x)); if (h > 30) continue; v.box(x, h + 1, -6, x + 1, h + 3, -5, P.dbrown); v.ball(x, h + 4, -5.5, 1.6, P.dgreen); } s.add(v.build({ jit: .05 }));
    const termo = actor('termometro', .8); termo.position.set(-19, 28, 2); s.add(termo); const merc = termo.getObjectByName('mercurio');
    const B = new Bloques(900, true), Nb = new Bloques(160); s.add(B.im, Nb.im);
    const ruta = u => { const x = lerp(-34, 18, u); return [x, Math.max(alt(x), 0) + 5 + (x < -18 ? 1 : 0)]; };
    const parcela = (u, nube, oscuro, t) => { const [x, y] = ruta(u); Nb.ini(); const r = 3.5 + nube * 5, n = 18 + (nube * 14 | 0); for (let k = 0; k < n; k++) { const a = hsh(k, 3, 3) * 6.28, d = hsh(k, 4, 3) * r;
      const col = nube > .05 ? (oscuro > .5 ? P.slate : (oscuro > .2 ? P.silver : P.white)) : (k % 3 ? P.cyan : P.white); const sz = nube > .05 ? 2.4 + nube * 1.5 : 1.8;
      Nb.pon(x + Math.cos(a) * d, y + Math.sin(a) * d * .6 + 1 + Math.sin(t * 2 + k) * .2, 8 + hsh(k, 5, 3) * 2, sz, sz * .8, sz, col); } Nb.fin(); return [x, y]; };
    const flechas = (t, u0, u1) => { for (let i = 0; i < 24; i++) { const u = u0 + ((t * .12 + i / 24) % 1) * (u1 - u0), [x, y] = ruta(u); B.pon(x, y - 1.5, 8.5, 1.6, .3, .3, P.white, -Math.atan2(alt(x + 1) - alt(x - 1), 2) * 0); } };
    const temp = y => clamp(1 - y / 50, .15, 1);
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); flechas(t, 0, 1); B.fin(); parcela(.05, 0, 0, t); termo.position.set(-19, 28, 2); merc.scale.y = 26 * temp(0); mira(c, [Math.sin(t * .1) * 3, 22, 108], [0, 18, 0], .08); },
      acc: {
        // la burbuja de aire (azul) llega del mar y sube por la ladera
        subida(lt, dur, t) { const u = .02 + .55 * ss(clamp(lt / dur, 0, 1)); B.ini(); flechas(t, 0, 1); B.fin(); const [, y] = parcela(u, 0, 0, t); merc.scale.y = 26 * temp(y); },
        // arriba se enfría: los cubos se vuelven nube, la nube se oscurece y llueve en la ladera
        condensa(lt, dur, t) { const k = clamp(lt / dur, 0, 1), u = .57 + .3 * ss(k); const nube = ss(clamp(k * 2, 0, 1)), osc = clamp(k * 1.6 - .5, 0, 1); const [x, y] = parcela(u, nube, osc, t);
          B.ini(); flechas(t, .6, 1); if (osc > .1) for (let i = 0; i < 200 * osc; i++) { const xx = x - 6 + hsh(i, 9, 9) * 12, hh = y - Math.max(0, alt(xx)), yy = y - ((t * 30 + hsh(i, 8, 8) * hh) % hh); B.pon(xx, yy, 8 + hsh(i, 7, 7) * 3, .25, 2, .25, 0x9fd8ff); } B.fin();
          merc.scale.y = 26 * temp(y); mira(c, [2, 30, 104], [4, 28, 0], .08); },
        // el termómetro viaja con el aire: cada salto hacia arriba, la columna baja un poco
        termometro(lt, dur, t) { const k = clamp(lt / dur, 0, 1), u = .2 + .6 * k; const [x, y] = parcela(u, k > .5 ? .6 : 0, 0, t); termo.position.set(x - 8, y + 6, 4); merc.scale.y = 26 * temp(y) * (1 - .15 * k);
          B.ini(); for (let h = 0; h < 40; h += 5) B.pon(-40, h, 8, 3, .4, .4, P.white); flechas(t, 0, 1); B.fin(); mira(c, [x * .6 - 3, y + 10, 92], [x * .8 - 3, y + 10, 0], .08); },
      } };
  },
});

Object.assign(FABE, {
  // —— Solo en casa 1: calle nevada de noche y la casa de ladrillo; se encienden las luces y se abre la puerta ——
  nevada: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.navy, P.dslate]); s.fog = new THREE.Fog(0x262b44, 90, 240);
    luces(s, { cielo: 0x9ab0e0, suelo: 0xc0cbdc, amb: 1.25, sol: 0xb8c8ff, int: 1.1, dir: [30, 70, 60], sombra: 80 });
    const v = new Vox(); v.box(-100, -2, -80, 100, 0, 90, (x, y, z) => (z > 26 && z < 40) ? (hsh(x >> 1, 2, z >> 1) > .85 ? P.white : P.steel) : (hsh(x, 1, z) > .2 ? P.white : P.silver));
    v.box(-2, 0, 10, 2, 1, 26, P.silver); casaLad(v, -15, -10, false);
    for (const [x, z, c1] of [[-62, -6, P.navy], [36, -4, P.sand], [-70, 50, P.teal], [40, 52, P.plum]]) { v.box(x, 0, z, x + 22, 12, z + 12, c1); for (let k = 0; k < 6; k++) v.box(x - 1, 12 + k, z - 1 + k, x + 23, 13 + k, z + 13 - k, k === 5 ? P.white : P.dslate);
      for (const dx of [4, 16]) v.box(x + dx, 4, z + (z > 20 ? -1 : 12), x + dx + 3, 8, z + (z > 20 ? 0 : 13), P.amber); }
    [[-28, 6], [26, 8], [-40, -20], [44, -24], [-22, 20], [22, 20]].forEach(([x, z], i) => abeto(v, x, z, 13 + (i % 3) * 3));
    for (const x of [-34, 34]) { v.box(x, 0, 24, x + 1, 13, 25, P.ink); v.box(x - 1, 13, 23, x + 2, 15, 26, P.yellow); } v.luz(P.amber, P.yellow); s.add(v.build());
    const piv = new THREE.Group(); piv.position.set(-2, 0, 4.5); const pv = new Vox(); pv.box(0, 0, 0, 4, 8, 1, P.dgreen); pv.set(3, 4, 1, P.yellow); const pm = pv.build({ jit: .02 }); piv.add(pm); s.add(piv);
    const calida = new THREE.PointLight(0xfeae34, 0, 40, 1.6); calida.position.set(0, 5, 8); s.add(calida);
    const L = new Bloques(160, true), Sn = new Bloques(500, true), Pp = new Bloques(30); s.add(L.im, Sn.im, Pp.im);
    const bombillas = []; for (let x = -16; x <= 16; x += 1.5) bombillas.push([x, 18.3, 5.2]); for (let y = 0; y <= 18; y += 1.5) { bombillas.push([-15.8, y, 4.6]); bombillas.push([15.8, y, 4.6]); }
    for (let x = -11; x <= 11; x += 1.5) bombillas.push([x, 9.6, 5]);
    const COL = [P.red, P.lime, P.yellow, P.blue, P.orange];
    const luces2 = (n, t) => { L.ini(); bombillas.forEach(([x, y, z], i) => { if (i < n) L.pon(x, y, z, .8, .8, .8, COL[(i + (Math.floor(t * 2) % 5)) % 5]); }); L.fin(); };
    const nieve = t => { Sn.ini(); llueve(Sn, -60, 60, -30, 80, 0, 50, t, 480, P.white, 4, { copo: true }); Sn.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { nieve(t); luces2(0, t); piv.rotation.y = 0; calida.intensity = 0; Pp.ini(); Pp.fin(); mira(c, [Math.sin(t * .08) * 5, 22, 104], [0, 12, 0], .08); },
      acc: {
        // las luces de Navidad se encienden una a una y la cámara se acerca a la casa
        luces(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)); luces2(Math.floor(bombillas.length * clamp(lt / (dur * .8), 0, 1)), t); mira(c, [lerp(-6, 0, k), lerp(26, 20, k), lerp(116, 96, k)], [0, 12, 0], .08); },
        // se abre la puerta, sale luz cálida y un hombre con abrigo baja los escalones hasta la nieve
        puerta_abre(lt, dur, t) { luces2(bombillas.length, t); const a = ss(clamp(lt / .9, 0, 1)); piv.rotation.y = -1.7 * a; calida.intensity = 60 * a;
          const w = clamp((lt - 1) / (dur - 1.2), 0, 1); Pp.ini(); if (lt > .8) persona(Pp, Math.sin(w * 6) * .3, w > .3 ? 0 : 0, lerp(3, 18, w), P.dgreen, { s: 1.6, pelo: P.tan }); Pp.fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(4, 8, k), 13, lerp(88, 76, k)], [0, 9, 6], .08); },
      } };
  },
  // —— Solo en casa 2: el plató, con una réplica de la fachada, focos, grúa, claqueta y equipo de rodaje ——
  plato: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.ink); s.fog = new THREE.Fog(P.ink, 90, 200);
    luces(s, { cielo: 0x9a8ac8, suelo: 0x3a4466, amb: 1.1, sol: 0xffe2b0, int: 1.8, dir: [20, 60, 70], sombra: 70 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 70, (x, y, z) => ((x >> 3) + (z >> 3)) % 2 ? P.night : P.dslate); v.box(-70, 0, -52, 70, 60, -50, P.ink);
    casaLad(v, -15, -24, true); v.box(-16, 0, -26, 16, 1, -24, P.dbrown);
    for (const x of [-17, 16]) for (let y = 0; y < 30; y += 6) { v.box(x, y, -26, x + 1, y + 6, -25, P.steel); v.box(x, y, -26, x + 1, y + 1, -10, P.steel); }   // andamios de la réplica
    v.box(-20, 0, 26, 20, 1, 30, P.slate); for (let x = -20; x < 20; x += 3) v.box(x, 1, 27, x + 1, 2, 29, P.dbrown);   // vía del travelling
    for (const [x, z] of [[-30, 10], [30, 12], [-34, -8], [34, -6]]) { v.box(x, 0, z, x + 1, 22, z + 1, P.steel); v.box(x - 3, 22, z - 2, x + 4, 27, z + 3, P.slate); v.box(x - 2, 23, z + 3, x + 3, 26, z + 4, P.yellow); }
    for (const x of [-22, 18]) { v.box(x, 0, 36, x + 4, 4, 40, P.dbrown); v.box(x, 4, 39, x + 4, 9, 40, P.navy); v.box(x, 4, 36, x + 4, 5, 39, P.navy); }   // sillas de director
    v.luz(P.yellow); s.add(v.build());
    for (const [x, z] of [[-30, 10], [30, 12]]) { const l = new THREE.SpotLight(0xffe8b0, 400, 140, .6, .5, 1.4); l.position.set(x, 24, z); l.target.position.set(0, 6, -10); s.add(l, l.target); }
    const claq = actor('claqueta', .9); s.add(claq); const palo = claq.getObjectByName('palo');
    const brazo = new THREE.Group(); brazo.position.set(26, 6, 22); s.add(brazo); const bv = new Vox(); bv.box(0, -1, -1, 40, 1, 1, P.amber); bv.box(-8, -2, -2, 0, 2, 2, P.slate); const gb = bv.build(); gb.position.x = -40; brazo.add(gb);
    const base = new Vox(); base.box(23, 0, 19, 29, 6, 25, P.slate); s.add(base.build());
    const camc = actor('camara_cine', .7); s.add(camc);
    const tablero = pantalla(18, 14, 144, 112); tablero.m.position.set(-24, 14, 18); tablero.m.rotation.y = .5; s.add(tablero.m); const pata = new Vox(); pata.box(-26, 0, 17, -25, 7, 18, P.dbrown); pata.box(-22, 0, 19, -21, 7, 20, P.dbrown); s.add(pata.build());
    const Pp = new Bloques(60); s.add(Pp.im);
    const equipo = t => { [[-26, 32, P.navy], [24, 34, P.rose], [10, 30, P.teal]].forEach(([x, z, c1], i) => persona(Pp, x + Math.sin(t * .5 + i) * 1.5, 0, z, c1, { s: 1.4 })); };
    const grua = a => { brazo.rotation.z = a; const p = new THREE.Vector3(-40, 0, 0).applyEuler(brazo.rotation).add(brazo.position); camc.position.set(p.x, p.y + 4, p.z); camc.rotation.y = -Math.PI / 2 + .3; };
    const c = cam(46);
    return { s, c, upd(t) { claq.visible = false; tablero.m.visible = true; rotular(tablero, ['RODAJE', 'SOLO EN', 'CASA'], '#ffffff', '#181425', 20, { borde: '#feae34' }); grua(-.15); Pp.ini(); equipo(t); Pp.fin(); mira(c, [Math.sin(t * .1) * 6, 26, 110], [0, 12, -6], .08); },
      acc: {
        // la claqueta se cierra delante del plató: ¡acción!
        claqueta(lt, dur, t) { claq.visible = true; claq.position.set(0, 18, 46); claq.rotation.set(0, Math.sin(t * .6) * .15, 0); const cierra = lt < .9 ? -.7 * ss(lt / .9) : -.7 * (1 - ss(clamp((lt - .9) / .15, 0, 1)));
          palo.rotation.z = lt > 1.05 ? 0 : -cierra * -1; palo.rotation.z = lt < 1.05 ? .7 * ss(clamp(lt / .9, 0, 1)) * (lt > .9 ? 1 - (lt - .9) / .15 : 1) : 0;
          mira(c, [0, 20, 112], [0, 14, 20], .08); },
        // la grúa sube la cámara de cine por la fachada mientras la nuestra la sigue
        grua(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)); grua(-.15 + .75 * k); mira(c, [lerp(30, 12, k), lerp(10, 40, k), lerp(96, 84, k)], [lerp(-6, -4, k), lerp(8, 24, k), -10], .08); },
        // un padre y sus dos hijos cruzan delante de la casa; los niños corren delante
        familia(lt, dur, t) { grua(.6); const k = clamp(lt / dur, 0, 1); Pp.ini(); equipo(t); const x = lerp(-20, 14, k);
          persona(Pp, x, 0, 6, P.dgreen, { s: 1.6, pelo: P.tan }); persona(Pp, x + 7 + Math.sin(t * 6) * .5, Math.abs(Math.sin(t * 7)) * .8, 8, P.red, { s: .9, pelo: P.amber }); persona(Pp, x + 11, Math.abs(Math.sin(t * 7 + 1)) * .8, 5, P.blue, { s: .8 }); Pp.fin();
          mira(c, [lerp(-6, 6, k), 12, 66], [lerp(-6, 6, k), 7, 0], .08); },
        // el calendario de rodaje: las hojas pasan y la fecha de estreno sigue en interrogación
        calendario(lt, dur, t) { grua(.6); const M = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']; const i = Math.floor(lt * 6);
          rotular(tablero, lt < dur * .55 ? ['ESTRENO', M[i % 12], '¿?'] : ['ESTRENO', '¿ ? ?', ''], ['#feae34', '#ffffff', '#e43b44'], '#181425', 22, { borde: '#feae34' }); tablero.m.position.set(-24, 14, 18);
          mira(c, [-4, 17, 66], [-22, 13, 18], .06); },
      } };
  },
  // —— Solo en casa 3: Winnetka desde el aire, nevado, junto al lago Míchigan y con Chicago al fondo ——
  winnetka: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, P.cyan, 0xd8f6ff]); s.fog = new THREE.Fog(0xcfe6ff, 160, 420);
    luces(s, { cielo: 0xe8f4ff, suelo: 0xc0cbdc, amb: 1.4, sol: 0xfff1d6, int: 1.8, dir: [-40, 70, 50], sombra: 120 });
    const lago = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), new THREE.MeshLambertMaterial({ color: 0x7fb8e0 })); lago.rotation.x = -Math.PI / 2; lago.position.set(0, -1.4, -300); s.add(lago);
    const v = new Vox(); v.box(-120, -3, -70, 120, 0, 120, (x, y, z) => ((x + 200) % 24 < 3 || (z + 200) % 24 < 3) ? P.steel : (hsh(x, 2, z) > .15 ? P.white : P.silver));
    for (let x = -120; x < 120; x++) for (let k = 0; k < 3; k++) if (hsh(x, 5, k) > .4) v.set(x, -1, -71 - k, P.sand);
    for (let i = 0; i < 70; i++) { const gx = -108 + (i % 10) * 24, gz = -56 + Math.floor(i / 10) * 24; if (Math.abs(gx - 4) < 10 && Math.abs(gz - 16) < 10) continue; const x = gx + 6, z = gz + 6, c1 = [P.sand, P.silver, P.crimson, P.navy, P.tan][i % 5];
      v.box(x, 0, z, x + 10, 6, z + 8, c1); for (let k = 0; k < 3; k++) v.box(x - 1, 6 + k, z - 1 + k, x + 11, 7 + k, z + 9 - k, k === 2 ? P.white : P.slate); if (hsh(i, 3, 3) > .4) abeto(v, x - 4, z + 10, 9); }
    for (let i = 0; i < 16; i++) { const x = -150 + i * 12 + (hsh(i, 1, 9) * 6 | 0), h = 30 + (hsh(i, 2, 9) * 70 | 0); v.box(x, 0, -330, x + 9, h, -322, (X, Y) => (Y % 4 === 1 && X % 3) ? P.silver : P.slate); }
    s.add(v.build());
    const casa = actor('casa_ladrillo', .55); casa.position.set(10, 6.4, 22); s.add(casa);
    const pin = new THREE.Group(); const pv = new Vox(); pv.ball(0, 8, 0, 3, P.red); pv.cyl(0, 0, 0, 5, 1, P.red); pv.set(0, 9, 3, P.white); pin.add(pv.build({ centrar: false })); s.add(pin);
    const Sn = new Bloques(400, true); s.add(Sn.im);
    const c = cam(46);
    return { s, c, upd(t) { Sn.ini(); llueve(Sn, -60, 60, -40, 80, 0, 60, t, 300, P.white, 4, { copo: true }); Sn.fin(); pin.position.set(10, 17 + Math.sin(t * 3) * 1.2, 22); pin.rotation.y = t;
        mira(c, [Math.sin(t * .08) * 10, 60, 120], [6, 4, 0], .06); },
      acc: {
        // vuelo desde el lago y los rascacielos de Chicago hasta la casa marcada con el alfiler rojo
        vuelo_lago(lt, dur, t) { const k = ss(clamp(lt / Math.min(dur, 4.5), 0, 1)); mira(c, [lerp(-30, 4, k), lerp(70, 42, k), lerp(-40, 92, k)], [lerp(-20, 10, k), lerp(30, 8, k), lerp(-320, 18, k)], .05); },
      } };
  },
});

Object.assign(FABE, {
  // —— F1 1: la recta del Strip de noche, con muros, vallas y torres iluminadas; vuelta rápida, crono y parrilla ——
  strip: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.plum, P.rose]); s.fog = new THREE.Fog(0x3a2a4a, 120, 330);
    luces(s, { cielo: 0x9a8ac8, suelo: 0x5a5a80, amb: 1.4, sol: 0xc8d0ff, int: 1.2, dir: [30, 70, 40], sombra: 120 });
    const v = new Vox(); v.box(-60, -1, -260, 60, 0, 80, (x, y, z) => Math.abs(x) < 11 ? (Math.abs(x) === 10 ? P.white : (z === 0 || z === 1) ? ((x + z) % 2 ? P.white : P.ink) : P.night) : P.dslate);
    for (let z = -260; z < 80; z += 2) for (const x of [-11, 11]) v.set(x, -1, z, (z >> 1) % 2 ? P.red : P.white);
    for (const x of [-14, 13]) { v.box(x, 0, -260, x + 1, 2, 80, P.silver); v.box(x, 2, -260, x + 1, 6, 80, (X, Y, Z) => (Z % 3 === 0 || Y === 5) ? P.steel : P.navy); }
    for (let i = 0; i < 22; i++) { const lado = i % 2 ? 1 : -1, z = -250 + (i >> 1) * 30, x0 = lado > 0 ? 22 : -42, w = 20, h = 30 + (hsh(i, 2, 2) * 60 | 0), col = [P.rose, P.cyan, P.amber, P.yellow, P.pink][i % 5];
      v.box(x0, 0, z, x0 + w, h, z + 20, P.night); for (let y = 3; y < h - 2; y += 3) for (let zz = z + 1; zz < z + 19; zz += 2) if (hsh(i, y, zz) > .35) v.set(lado > 0 ? x0 - 1 : x0 + w, y, zz, hsh(i, y, zz + 1) > .5 ? col : P.amber);
      v.box(x0, h, z, x0 + w, h + 2, z + 20, col); }
    v.luz(P.rose, P.cyan, P.amber, P.yellow, P.pink); s.add(v.build());
    const coches = [[P.silver, P.cyan], [P.navy, P.red], [P.silver, P.teal], [P.orange, P.ink], [P.red, P.yellow], [P.green, P.white]].map(([a, b]) => { const m = f1(a, b); m.scale.setScalar(.36); s.add(m); return m; });
    const torre = pantalla(12, 18, 96, 144); torre.m.position.set(-19, 18, -4); torre.m.rotation.y = .7; s.add(torre.m); const pie = new Vox(); pie.box(-20, 0, -5, -18, 9, -3, P.slate); s.add(pie.build());
    const tags = [0, 1, 2].map(() => { const p = pantalla(5, 2.5, 60, 30); s.add(p.m); return p; });
    const B = new Bloques(200, true); s.add(B.im);
    const parrilla = i => [i % 2 ? 4 : -4, -10 - i * 9];
    const coloca = (m, x, z, yaw = -Math.PI / 2) => { m.visible = true; m.position.set(x, .4, z); m.rotation.set(0, yaw, 0); };
    const tabla = filas => rotular(torre, filas, ['#fee761', '#ffffff', '#ffffff', '#c0cbdc'], '#181425', 20, { borde: '#e43b44' });
    const c = cam(46);
    return { s, c, upd(t) { coches.forEach(m => m.visible = false); tags.forEach(p => p.m.visible = false); B.ini(); B.fin(); tabla(['LAS VEGAS', 'CLASIF.']); mira(c, [5, 7, 50], [0, 6, -40], .04); },
      acc: {
        // un coche plateado viene a toda velocidad por la recta y pasa junto a la cámara
        vuelta_rapida(lt, dur, t) { const z = -90 + lt * 55; coloca(coches[0], 0, z, Math.PI / 2 * -1 + Math.PI); coches[0].rotation.y = -Math.PI / 2;
          coches[0].rotation.y = Math.PI / 2 * -1; coches[0].position.y = .4 + Math.sin(t * 40) * .05; B.ini(); for (let i = 0; i < 30; i++) B.pon((hsh(i, 1, 1) - .5) * 20, 1 + hsh(i, 2, 1) * 8, z - 6 - ((t * 120 + i * 7) % 40), .2, .2, 5, P.white); B.fin();
          const sh = z > 20 ? Math.sin(t * 50) * .3 : 0; mira(c, [5 + sh, 5, 48], [lerp(0, 0, 0), 4, Math.min(z, 30) - 30], .02); },
        // cruza la meta y el panel de tiempos pone a Antonelli el primero
        cronometro(lt, dur, t) { const z = -60 + lt * 70; coloca(coches[0], 0, Math.min(z, 70)); coches[0].rotation.y = -Math.PI / 2;
          tabla(lt < 1 ? ['LAS VEGAS', 'CLASIF.'] : ['1 ANT', '2 VER', '3 RUS', 'TOP 3']); mira(c, [6, 15, 46], [-14, 14, -6], .04); },
        // la parrilla: el plateado (el más rápido) se va del primer puesto al sexto y todos los demás suben uno
        parrilla(lt, dur, t) { const k = ss(clamp((lt - .6) / 2.2, 0, 1)); coloca(coches[0], lerp(-4, 6, Math.sin(k * Math.PI) * 1.4 > 1 ? 1 : 0) * 0 + lerp(parrilla(0)[0], parrilla(5)[0], k), lerp(parrilla(0)[1], parrilla(5)[1], k));
          for (let i = 1; i < 6; i++) { const [x0, z0] = parrilla(i), [x1, z1] = parrilla(i - 1); coloca(coches[i], lerp(x0, x1, k), lerp(z0, z1, k)); }
          [[coches[1], 'VER', '#124e89'], [coches[2], 'RUS', '#3a4466'], [coches[0], 'ANT', '#e43b44']].forEach(([m, txt, bg], i) => { const p = tags[i]; p.m.visible = true; p.m.position.set(m.position.x, 6, m.position.z); p.m.lookAt(c.position); rotular(p, [txt], '#ffffff', bg, 20); });
          mira(c, [8, 42, 34], [0, 0, -28], .03); },
        // primer plano del plateado, ahora sexto, con una luz roja que parpadea encima
        retroceso(lt, dur, t) { coloca(coches[0], parrilla(5)[0], parrilla(5)[1]); for (let i = 1; i < 6; i++) { const [x, z] = parrilla(i - 1); coloca(coches[i], x, z); }
          const p = tags[0]; p.m.visible = true; p.m.position.set(parrilla(5)[0], 6 + Math.sin(t * 4) * .3, parrilla(5)[1]); p.m.lookAt(c.position); rotular(p, [Math.floor(t * 4) % 2 ? '?' : '¿?'], '#ffffff', Math.floor(t * 4) % 2 ? '#e43b44' : '#a22633', 22);
          mira(c, [parrilla(5)[0] + 14, 10, parrilla(5)[1] + 24], [parrilla(5)[0], 3, parrilla(5)[1]], .05); },
      } };
  },
  // —— F1 2: el garaje del equipo; los motores de la temporada en un banco… y llega el sexto ——
  garaje: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.ink); s.fog = new THREE.Fog(P.ink, 80, 160);
    luces(s, { cielo: 0xdfe8ff, suelo: 0x3a4466, amb: 1.4, sol: 0xffffff, int: 1.6, dir: [10, 60, 60], sombra: 60 });
    const v = new Vox(); v.box(-50, -1, -40, 50, 0, 60, (x, y, z) => (x % 8 === 0 || z % 8 === 0) ? P.slate : P.steel); v.box(-50, 0, -42, 50, 40, -40, (x, y) => y > 30 ? P.dslate : (x % 10 === 0 ? P.slate : P.night));
    for (const x of [-50, 49]) v.box(x, 0, -40, x + 1, 40, 60, P.night); for (let x = -40; x < 40; x += 10) v.box(x, 38, -40, x + 6, 39, 40, P.white);
    v.box(-36, 0, 0, 36, 7, 6, P.dslate); v.box(-37, 7, -1, 37, 8, 7, P.silver); for (let x = -34; x < 34; x += 4) v.box(x, 2, 6, x + 3, 6, 7, P.slate);   // banco de trabajo
    for (let x = -44; x < -30; x += 3) v.box(x, 10, -40, x + 2, 30, -39, [P.red, P.amber, P.blue, P.lime, P.orange][(x + 44) / 3 | 0]);   // herramientas en la pared
    v.luz(P.white); s.add(v.build());
    const coche = f1(P.silver, P.cyan); coche.scale.setScalar(.6); coche.position.set(4, 3, -24); coche.rotation.y = -.25; s.add(coche); const gato = new Vox(); gato.box(-6, 0, -26, 14, 3, -22, P.red); s.add(gato.build());
    const motores = Array.from({ length: 6 }, (_, i) => { const m = actor('motor', .5); s.add(m); return m; });
    const etis = Array.from({ length: 6 }, () => { const p = pantalla(4, 3, 40, 30); s.add(p.m); return p; });
    const sirena = bola(P.red, 1.6); sirena.position.set(34, 20, -36); s.add(sirena); const carro = new Vox(); carro.box(-6, 0, -4, 6, 1, 4, P.dslate); for (const x of [-5, 4]) for (const z of [-4, 3]) carro.box(x, -2, z, x + 1, 0, z + 1, P.ink); const gc = carro.build(); s.add(gc);
    const X = i => -20 + i * 8;
    const pon = (i, x, y, z, rojo, sc = 1) => { const m = motores[i]; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(.5 * sc); m.rotation.y = .4;
      const p = etis[i]; p.m.visible = sc > .5; p.m.position.set(x, 1.5, 7.2); rotular(p, [String(i + 1)], '#ffffff', rojo ? '#e43b44' : '#3e8948', 22); };
    const c = cam(46);
    return { s, c, upd(t) { motores.forEach(m => m.visible = false); etis.forEach(p => p.m.visible = false); sirena.visible = false; gc.visible = false; mira(c, [Math.sin(t * .1) * 6, 32, 100], [0, 8, -4], .08); },
      acc: {
        // los motores de la temporada aparecen uno a uno sobre el banco
        motores(lt, dur, t) { for (let i = 0; i < 5; i++) { const p = clamp((lt - .3 - i * (dur * .14)) / .35, 0, 1); if (p > 0) pon(i, X(i), 11 + (1 - ss(p)) * 8, 3, false, ss(p)); }
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 4, k), 30, 96], [0, 9, 0], .08); },
        // llega el sexto en un carro: la etiqueta se pone roja y la sirena gira
        sexto(lt, dur, t) { for (let i = 0; i < 5; i++) pon(i, X(i), 11, 3, false); const k = ss(clamp(lt / (dur * .45), 0, 1)), x = lerp(60, X(5), k);
          gc.visible = true; gc.position.set(x, 2, 18); pon(5, x, 6.6, 18, k > .95); if (k > .95) { sirena.visible = Math.floor(t * 6) % 2 === 0; } mira(c, [10, 30, 100], [6, 8, 4], .08); },
      } };
  },
  // —— F1 3: los casinos de noche desde el aire, con la estela de luz de los coches por la avenida ——
  casinos: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.plum]); s.fog = new THREE.Fog(0x262b44, 140, 380);
    luces(s, { cielo: 0x8a7ab8, suelo: 0x3a4466, amb: 1.1, sol: 0xb8c0ff, int: .9, dir: [30, 70, 40], sombra: 150 });
    const v = new Vox(); v.box(-90, -1, -340, 90, 0, 100, (x, y, z) => Math.abs(x) < 9 ? (Math.abs(x) > 7 ? P.white : P.ink) : P.night);
    for (let i = 0; i < 30; i++) { const lado = i % 2 ? 1 : -1, z = -330 + (i >> 1) * 28, w = 16 + (hsh(i, 1, 4) * 8 | 0), x0 = lado > 0 ? 14 : -14 - w, h = 24 + (hsh(i, 2, 4) * 80 | 0), col = [P.rose, P.cyan, P.amber, P.yellow, P.pink, P.lime][i % 6];
      for (let y = 0; y < h; y++) { const r = y > h * .7 ? 1 : 0; v.box(x0 + r, y, z + r, x0 + w - r, y + 1, z + 18 - r, (X, Y, Z) => ((Y % 3 === 1) && hsh(X, Y, Z) > .45) ? col : (hsh(X, Y, Z + 3) > .93 ? P.amber : P.night)); }
      v.box(x0, h, z, x0 + w, h + 1, z + 18, col); }
    v.luz(P.rose, P.cyan, P.amber, P.yellow, P.pink, P.lime); s.add(v.build());
    const letreros = [[12, -40], [-12, -110], [12, -180], [-12, -250]].map(([x, z]) => { const m = actor('letrero', .7); m.position.set(x, 10, z); m.rotation.y = x > 0 ? -.5 : .5; s.add(m); return m; });
    const B = new Bloques(260, true); s.add(B.im);
    const estela = t => { B.ini(); for (let k = 0; k < 3; k++) { const cab = 100 - ((t * 140 + k * 140) % 440); for (let i = 0; i < 60; i++) B.pon(k - 1, .6, cab + i * 1.2, .7, .5, 1.3, i < 3 ? P.white : (i < 25 ? P.red : P.crimson)); } B.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { estela(t); letreros.forEach((m, i) => m.visible = true); mira(c, [Math.sin(t * .1) * 10, 80, 120], [0, 10, -60], .06); },
      acc: {
        // la cámara vuela por encima de la avenida; los letreros parpadean y pasan las estelas de los coches
        neones(lt, dur, t) { estela(t); letreros.forEach((m, i) => m.visible = Math.floor(t * 3 + i) % 4 !== 0); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 6, k), lerp(90, 46, k), lerp(140, 30, k)], [0, 10, lerp(-60, -120, k)], .06); },
      } };
  },
});

// ———————————————————— 22/11/2026: la luz de noche, las medallas y el penalti de once metros ————————————————————
const colLerp = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k, 0, 1));
const PERFIL = [5, 4, 4, 3, 3, 4, 6, 8, 7, 5, 3, 2, 2, 2, 2, 3, 5, 7, 8, 9, 10, 9, 8, 6];   // precio relativo por horas: valle al mediodía, pico de 20 a 21 h
// gráfica de 24 barras en una pantalla; `hasta` = barras ya dibujadas, `sel` = hora resaltada
function grafica(P2, hasta, sel, titulo, parpadeo = false) { const k = `${hasta | 0}|${sel}|${titulo}|${parpadeo}`; if (P2._k === k) return; P2._k = k; const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height;
  g.fillStyle = '#181425'; g.fillRect(0, 0, W2, H2); g.strokeStyle = '#feae34'; g.lineWidth = 3; g.strokeRect(2, 2, W2 - 4, H2 - 4);
  g.font = 'bold 16px monospace'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText(titulo, W2 / 2, 18);
  const bw = (W2 - 16) / 24; for (let h = 0; h < Math.min(24, hasta); h++) { const v = PERFIL[h] / 10, bh = v * (H2 - 44);
    g.fillStyle = h === sel ? (parpadeo ? '#ffffff' : '#e43b44') : (v > .75 ? '#f77622' : v > .45 ? '#feae34' : '#63c74d'); g.fillRect(8 + h * bw + 1, H2 - 14 - bh, bw - 2, bh); }
  g.fillStyle = '#c0cbdc'; g.font = 'bold 11px monospace'; ['0', '12', '20', '24'].forEach((s, i) => g.fillText(s, 8 + [0, 12, 20.5, 23.6][i] * bw, H2 - 3)); tex.needsUpdate = true; }
// bloque de pisos español: fachada clara con balcones y tejado de teja
function pisos(v, x0, z0, w, h, col, fondo = 8) { v.box(x0, 0, z0, x0 + w, h, z0 + fondo, (x, y) => (y % 4 === 0) ? P.silver : col);
  for (let y = 4; y < h - 1; y += 4) for (let x = x0 + 1; x < x0 + w - 1; x += 3) { v.box(x, y - 3, z0 + fondo, x + 2, y - 1, z0 + fondo + 1, P.dslate); if ((x + y) % 2) v.box(x, y - 4, z0 + fondo, x + 2, y - 3, z0 + fondo + 2, P.steel); }
  for (let k = 0; k < 3; k++) v.box(x0 - 1 + k, h + k, z0 - 1 + k, x0 + w + 1 - k, h + k + 1, z0 + fondo + 1 - k, k % 2 ? P.crimson : P.brown); }
// ventanas de una fachada como bloques que se encienden (frac 0..1)
function ventanas(L, edificios, frac, t, colOn = P.amber) { L.ini(); edificios.forEach(([x0, z0, w, h, fondo], e) => { for (let y = 4; y < h - 1; y += 4) for (let x = x0 + 1; x < x0 + w - 1; x += 3) { const r = hsh(x, y, e);
  if (r < frac) L.pon(x + 1, y - 2, z0 + fondo + 1.12, 2, 2, .2, r > .85 ? P.yellow : (r > frac - .05 && Math.floor(t * 8) % 2 ? P.white : colOn)); } }); L.fin(); }
// trazo de energía: cubos que viajan por una polilínea (ruta de puntos), n cubos, velocidad v
function flujo(B, ruta, n, t, v, col, sz = 1.1) { const seg = []; let L = 0; for (let i = 1; i < ruta.length; i++) { const d = Math.hypot(...ruta[i].map((c, j) => c - ruta[i - 1][j])); seg.push(d); L += d; }
  for (let k = 0; k < n; k++) { let s = ((t * v + k * L / n) % L), i = 0; while (i < seg.length - 1 && s > seg[i]) { s -= seg[i]; i++; } const a = ruta[i], b = ruta[i + 1], u = s / seg[i];
    B.pon(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), sz, sz, sz, col); } }
// pitch de fútbol: césped a franjas y líneas (1 m = 2 unidades; portería en z = zg mirando a +z)
function cesped(v, x0, x1, z0, z1, zg, o = {}) { v.box(x0, -1, z0, x1, 0, z1, (x, y, z) => { const ax = Math.abs(x), dz = z - zg;
  if (o.lineas !== false && ((ax === 40 && dz >= 0 && dz <= 33) || (dz === 33 && ax <= 40) || (ax === 18 && dz >= 0 && dz <= 11) || (dz === 11 && ax <= 18) || (dz === 0))) return P.white;
  if (o.punto && ax <= 0 && dz === 22) return P.white; return ((z - zg) >> 3) % 2 ? P.green : 0x4a9a52; }); }

Object.assign(FAB, {
  // —— la luz de noche ——
  placa: () => {   // placa solar: celdas azules con rejilla plateada, sobre un poste
    const v = new Vox(); v.box(-8, 0, -5, 8, 1, 5, (x, y, z) => (x % 4 === 0 || z % 3 === 0) ? P.silver : ((x + z) % 2 ? P.navy : P.blue)); v.box(-8, -1, -5, 8, 0, 5, P.slate);
    const g = v.build({ jit: .03 }); g.rotation.x = .5; const w = new THREE.Group(); w.add(g); const p = new Vox(); p.box(0, -8, 0, 1, -1, 1, P.steel); w.add(p.build()); return centra(w); },
  molino: () => {   // aerogenerador: torre blanca, góndola y tres aspas ('aspas') que giran
    const v = new Vox(); for (let y = 0; y < 44; y++) v.cyl(0, 0, y, y + 1, 1.6 - y * .015, y < 2 ? P.steel : P.white); v.box(-2, 44, -3, 3, 47, 4, P.white); v.box(-1, 45, 4, 2, 46, 5, P.silver);
    const w = new THREE.Group(); w.add(v.build({ jit: .02 }));
    const a = new Vox(); for (let k = 0; k < 3; k++) { const an = k * Math.PI * 2 / 3; for (let r = 1; r < 20; r++) { const x = Math.round(Math.cos(an) * r), y = Math.round(Math.sin(an) * r); a.set(x, y, 0, r > 16 ? P.red : P.white); if (r < 12) a.set(x + Math.round(-Math.sin(an)), y + Math.round(Math.cos(an)), 0, P.white); } }
    a.set(0, 0, 0, P.silver); a.set(0, 0, 1, P.silver); const ga = a.build({ jit: 0 }); const piv = new THREE.Group(); piv.position.set(.5, 45.5, 5.5); ga.position.set(-.5, -.5, -.5); piv.add(ga); piv.name = 'aspas'; w.add(piv); return w; },
  central: () => {   // central de ciclo combinado: nave gris, dos chimeneas a franjas y la turbina naranja
    const v = new Vox(); v.box(-14, 0, -8, 14, 12, 8, (x, y) => y % 4 === 0 ? P.silver : P.steel); for (let x = -12; x < 12; x += 4) v.box(x, 4, 8, x + 2, 9, 9, P.dslate);
    for (let k = 0; k < 5; k++) v.box(-15 + k, 12 + k, -9, 15 - k, 13 + k, 9, k % 2 ? P.slate : P.dslate);
    for (const x of [-8, 6]) v.cyl(x, -2, 12, 38, 2.4, (X, y) => ((y >> 2) % 2) ? P.red : P.white); v.box(15, 0, -4, 24, 8, 4, P.slate); v.cyl(19, 0, 8, 10, 3, P.orange); v.luz(P.orange);
    const w = new THREE.Group(); w.add(v.build({ centrar: false })); return w; },
  // —— las medallas ——
  medalla: () => {   // medalla: cinta roja con franja dorada, disco de oro y estrella en relieve
    const v = new Vox(); v.box(-3, 8, 0, 4, 18, 1, (x) => Math.abs(x) < 1 ? P.yellow : P.crimson); v.box(-4, 7, -1, 5, 8, 2, P.amber);
    for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) if (x * x + y * y <= 40) { v.set(x, y, 0, x * x + y * y > 28 ? P.amber : P.yellow); v.set(x, y, -1, P.amber); }
    for (const [x, y] of [[0, 4], [0, 3], [-1, 2], [0, 2], [1, 2], [-3, 1], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [3, 1], [-1, 0], [0, 0], [1, 0], [-2, -1], [2, -1], [-2, -2], [2, -2]]) v.set(x, y, 1, P.orange);
    v.luz(P.yellow); const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  sello: () => {   // sello de caucho: pomo de madera, mango y base con la goma roja
    const v = new Vox(); v.ball(0, 16, 0, 3, P.brown); v.cyl(0, 0, 5, 14, 1.4, P.dbrown); v.box(-6, 2, -4, 7, 5, 5, P.brown); v.box(-6, 0, -4, 7, 2, 5, P.red);
    const w = new THREE.Group(); w.add(v.build({ centrar: false })); return w; },
  carpeta: () => {   // carpeta de expediente: cartón beige con pestaña, papeles y goma
    const v = new Vox(); v.box(-8, 0, -6, 8, 1, 6, P.tan); v.box(-7, 1, -5, 7, 2, 5, P.white); v.box(-8, 2, -6, 8, 3, 6, P.sand); v.box(-3, 2, 6, 3, 3, 7, P.sand); v.box(-8, 3, -1, 8, 3.5, 0, P.red);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .02 })); return w; },
  // —— el penalti ——
  porteria: () => {   // portería: postes blancos y red de malla gris (7,32 × 2,44 m a escala 2:1)
    const v = new Vox(); for (const x of [-8, 7]) v.box(x, 0, 0, x + 1, 5, 1, P.white); v.box(-8, 5, 0, 8, 6, 1, P.white);
    for (let x = -7; x < 7; x++) for (let y = 0; y < 5; y++) for (let z = -5; z < 0; z++) { const lado = x === -7 || x === 6, fondo = z === -5, techo = y === 4; if ((lado || fondo || techo) && (x + y + z) % 2 === 0) v.set(x, y, z, P.silver); }
    const w = new THREE.Group(); w.add(v.build({ centrar: false, jit: .02 })); return w; },
  balon: () => { const v = new Vox(); v.ball(0, 0, 0, 3, (x, y, z) => ((x + 4) % 3 === 0 && (y + 4) % 3 === 0) || (Math.abs(x) + Math.abs(y) + Math.abs(z)) === 4 && (x + z) % 2 === 0 ? P.ink : P.white);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .02 })); return w; },
  balon_cuero: () => { const v = new Vox(); v.ball(0, 0, 0, 3, (x, y, z) => (y === 0 || x === 0) ? P.dbrown : (hsh(x, y, z) > .5 ? P.brown : 0xa0603f)); v.set(0, 3, 3, P.sand); v.set(0, 2, 3, P.sand);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .02 })); return w; },
});

Object.assign(FABE, {
  // —— luz 1: una ciudad española al anochecer; se encienden las ventanas y el panel de precios marca la hora punta ——
  anochecer: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.rose); s.fog = new THREE.Fog(0x3a2a4a, 140, 330);
    const sol = luces(s, { cielo: 0xffd8b0, suelo: 0x3a4466, amb: 1.3, sol: 0xffb070, int: 1.4, dir: [60, 40, -20], sombra: 90 });
    const v = new Vox(); v.box(-110, -1, -120, 110, 0, 80, (x, y, z) => (z > 0 && z < 12) ? (z === 6 && x % 6 < 3 ? P.white : P.dslate) : ((x % 30 === 0) ? P.dslate : P.steel));
    const edif = []; const fila = (z0, alto, sem) => { let x = -78; let i = 0; while (x < 70) { const w = 10 + (hsh(i, sem, 1) * 6 | 0), h = alto + (hsh(i, sem, 2) * 14 | 0); edif.push([x, z0, w, h, 8]); pisos(v, x, z0, w, h, [P.sand, P.tan, 0xf2e6c8, P.pink, P.silver][(i + sem) % 5]); x += w + 2; i++; } };
    fila(-10, 16, 1); fila(-34, 26, 2); fila(-60, 34, 3);
    for (let x = -70; x < 70; x += 16) { v.box(x, 0, 13, x + 1, 9, 14, P.ink); v.box(x - 1, 9, 12, x + 2, 10, 15, P.dslate); }   // farolas
    const pv = new Vox(); pv.box(17, 0, -5, 19, 36, -3, P.slate); pv.box(15, 36, -5, 21, 37, -3, P.dslate); s.add(pv.build());   // poste del panel de precios
    s.add(v.build());
    const L = new Bloques(1600, true), F = new Bloques(20, true), Pp = new Bloques(40); s.add(L.im, F.im, Pp.im);
    const sun = bola(P.orange, 7); s.add(sun); const panel = pantalla(22, 15, 240, 164); panel.m.position.set(18, 44, -3.4); s.add(panel.m);
    const cieloK = k => { s.background = k < .5 ? colLerp(0xf6a070, P.rose, k * 2) : colLerp(P.rose, P.night, (k - .5) * 2); s.fog.color.copy(s.background); sol.intensity = 1.4 * (1 - k * .7);
      sun.position.set(40, lerp(34, -12, k), -200); };
    const farolas = on => { F.ini(); if (on) for (let x = -70; x < 70; x += 16) F.pon(x + .5, 9.3, 13.5, 2.4, .8, 2.4, P.yellow); F.fin(); };
    const gente = t => { Pp.ini(); for (let i = 0; i < 5; i++) { const d = i % 2 ? 1 : -1, x = d * (((t * 5 + i * 31) % 140) - 70); persona(Pp, x, 0, 3 + i * 1.6, [P.navy, P.red, P.teal, P.plum, P.amber][i], { s: 1.1 }); } Pp.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { cieloK(.55); ventanas(L, edif, .25, t); farolas(true); gente(t); panel.m.visible = false; mira(c, [Math.sin(t * .08) * 4, 34, 128], [0, 16, -20], .1); },
      acc: {
        // el sol se pone tras los bloques, el cielo pasa de naranja a noche y se van encendiendo las ventanas
        anochecer(lt, dur, t) { const k = ss(clamp(lt / (dur * 1.15), 0, 1)); cieloK(k * .9); ventanas(L, edif, .05 + .55 * k, t); farolas(k > .45); mira(c, [lerp(-6, 2, k), lerp(30, 36, k), lerp(140, 122, k)], [0, 16, -20], .12); },
        // el panel de precios dibuja las 24 horas y la barra de 20 a 21 h se pone roja
        reloj(lt, dur, t) { cieloK(.9); ventanas(L, edif, .6, t); farolas(true); panel.m.visible = true; const k = clamp(lt / (dur * .6), 0, 1);
          grafica(panel, 2 + k * 22, k > .9 ? 20 : -1, 'PRECIO DE HOY', Math.floor(t * 4) % 2 === 0); const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, 16, kc), 42, lerp(70, 52, kc)], [18, 42, -3], .1); },
        // primer plano de una fachada: las ventanas se encienden por plantas, de abajo arriba
        encender(lt, dur, t) { cieloK(.95); const k = clamp(lt / (dur * .8), 0, 1); L.ini(); edif.forEach(([x0, z0, w, h, fo], e) => { for (let y = 4; y < h - 1; y += 4) for (let x = x0 + 1; x < x0 + w - 1; x += 3) { const on = (y / 36) < k * 1.2 - hsh(x, 3, e) * .2 || hsh(x, y, e) < .2;
            if (on) L.pon(x + 1, y - 2, z0 + fo + 1.12, 2, 2, .2, hsh(x, y, e) > .7 ? P.yellow : P.amber); } }); L.fin(); farolas(true); gente(t);
          const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-2, 4, kc), lerp(12, 18, kc), lerp(62, 54, kc)], [2, 13, -6], .1); },
      } };
  },
  // —— luz 2: la red eléctrica: el campo de placas, la central de gas y la ciudad al fondo, unidos por torres ——
  parque_solar: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x7fc8ff); s.fog = new THREE.Fog(0xbfe8ff, 160, 360);
    const sol = luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.4, sol: 0xfff1d6, int: 1.9, dir: [-30, 80, 40], sombra: 110 });
    const v = new Vox(); v.box(-110, -1, -130, 110, 0, 70, (x, y, z) => (x < -4 && x > -56 && z > -18 && z < 40) ? P.sand : (hsh(x >> 2, 1, z >> 2) > .7 ? P.dgreen : P.green));
    const edif = []; let x = -40, i = 0; while (x < 40) { const w = 10 + (hsh(i, 9, 1) * 5 | 0), h = 18 + (hsh(i, 9, 2) * 22 | 0); edif.push([x, -100, w, h, 8]); pisos(v, x, -100, w, h, [P.sand, P.tan, P.silver, P.pink][i % 4]); x += w + 2; i++; }
    const torre = (tx, tz) => { for (let y = 0; y < 22; y++) { const r = Math.max(1, 3 - y * .1) | 0; v.set(tx - r, y, tz, P.steel); v.set(tx + r, y, tz, P.steel); if (y % 4 === 0) v.box(tx - r, y, tz, tx + r + 1, y + 1, tz + 1, P.silver); } v.box(tx - 5, 22, tz, tx + 6, 23, tz + 1, P.steel); };
    const T = [[-30, -24], [-18, -56], [-6, -84], [30, -32], [18, -62]]; T.forEach(([a, b]) => torre(a, b)); s.add(v.build());
    const placas = []; for (const pz of [-8, 4, 16, 28]) for (const px of [-46, -32, -18]) { const m = actor('placa', .72); m.position.set(px, 5, pz); s.add(m); placas.push(m); }
    const cen = actor('central', .85); cen.position.set(32, 0, -4); s.add(cen);
    const B = new Bloques(400, true), L = new Bloques(700, true), Hm = new Bloques(80); s.add(B.im, L.im, Hm.im);
    const sun = bola(P.yellow, 8); s.add(sun); const turb = new THREE.PointLight(0xf77622, 0, 50, 1.4); turb.position.set(48, 10, -4); s.add(turb);
    const cartel = pantalla(26, 11, 208, 88); cartel.m.position.set(-12, 40, -90); s.add(cartel.m);
    const rS = [[-30, 22, -24], [-18, 22, -56], [-6, 22, -84], [0, 16, -92]], rG = [[40, 12, -4], [30, 22, -32], [18, 22, -62], [-6, 22, -84], [0, 16, -92]];
    const cieloK = k => { s.background = k < .5 ? colLerp(0x7fc8ff, 0xf6a070, k * 2) : colLerp(0xf6a070, P.night, (k - .5) * 2); s.fog.color.copy(s.background); sol.intensity = 1.9 * (1 - k * .75);
      sun.position.set(lerp(-40, 80, k), lerp(110, -10, k), -220); sun.material.color.set(k > .3 ? P.orange : P.yellow); };
    const precio = (txt, col) => rotular(cartel, txt, '#ffffff', col, 30, { borde: '#ffffff' });
    const humo = (t, n) => { Hm.ini(); for (let k = 0; k < n; k++) for (const cx of [25.2, 37.1]) { const u = ((t * .4 + k / n) % 1); Hm.pon(cx + Math.sin(k * 3 + t) * u * 3, 33 + u * 24, -5.7, 2 + u * 4, 2 + u * 4, 2 + u * 4, u > .6 ? P.silver : P.steel); } Hm.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { cieloK(0); B.ini(); B.fin(); ventanas(L, edif, 0, t); humo(t, 0); turb.intensity = 0; precio(['PRECIO', 'BAJO'], '#3e8948'); placas.forEach(m => m.rotation.y = 0); mira(c, [Math.sin(t * .08) * 6, 64, 100], [-4, 6, -30], .08); },
      acc: {
        // sol de mediodía: las placas brillan y una corriente de cubos amarillos viaja por las torres hasta la ciudad
        placas(lt, dur, t) { cieloK(.05); B.ini(); flujo(B, rS, 70, t, 40, P.yellow); B.fin(); placas.forEach((m, j) => m.rotation.y = Math.sin(t * .5 + j) * .05);
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-34, -14, k), lerp(52, 62, k), lerp(86, 104, k)], [lerp(-30, -10, k), 2, lerp(4, -36, k)], .08); },
        // el sol baja, el cielo se vuelve naranja y la corriente amarilla se va apagando
        puesta(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)); cieloK(.1 + .8 * k); B.ini(); flujo(B, rS, Math.round(70 * (1 - k)), t, 40, P.yellow); B.fin(); ventanas(L, edif, .4 * k, t);
          mira(c, [lerp(-10, 4, k), lerp(60, 52, k), lerp(116, 104, k)], [-4, 14, -44], .08); },
        // de noche en la ciudad todas las ventanas se encienden y una columna roja de demanda crece a su lado
        demanda(lt, dur, t) { cieloK(.95); const k = ss(clamp(lt / (dur * .8), 0, 1)); ventanas(L, edif, .4 + .6 * k, t); B.ini(); for (let y = 0; y < 30 * k; y += 2) B.pon(14, y + 1, -86, 6, 1.6, 6, y > 20 ? P.red : y > 10 ? P.orange : P.amber); B.fin();
          precio(['DEMANDA', '+ + +'], '#a22633'); mira(c, [lerp(-4, 6, k), 34, lerp(-24, -36, k)], [4, 18, -96], .1); },
        // la central de gas arranca: humo en las chimeneas, la turbina brilla y llega una corriente naranja; el cartel se pone en rojo
        gas(lt, dur, t) { cieloK(.95); ventanas(L, edif, 1, t); humo(t, 10); turb.intensity = 80; B.ini(); flujo(B, rG, 60, t, 40, P.orange); B.fin();
          const k = ss(clamp(lt / dur, 0, 1)); precio(lt > dur * .55 ? ['PRECIO', 'ALTO'] : ['GAS', 'ON'], lt > dur * .55 ? '#e43b44' : '#f77622');
          mira(c, [lerp(86, 40, k), lerp(44, 56, k), lerp(96, 74, k)], [lerp(30, 6, k), lerp(26, 26, k), lerp(-4, -70, k)], .1); },
      } };
  },
  // —— luz 3: primavera, colinas con molinos girando deprisa y placas al sol; el cartel del precio baja de cero ——
  eolico: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xd8f6ff]); s.fog = new THREE.Fog(0xd8f6ff, 160, 380);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.5, sol: 0xfff1d6, int: 2.0, dir: [-40, 80, 50], sombra: 120 });
    const alt = (x, z) => Math.max(0, 8 + Math.sin(x * .05) * 7 + Math.cos(z * .06 + x * .02) * 6);
    const v = new Vox(); for (let x = -100; x < 100; x += 1) for (let z = -160; z < 60; z += 1) { const h = Math.round(alt(x, z)); for (let y = Math.max(0, h - 2); y <= h; y++) v.set(x, y, z, y < h ? P.dgreen : (hsh(x, z, 3) > .93 ? [P.yellow, P.pink, P.white, P.rose][(hsh(x, z, 4) * 4) | 0] : (hsh(x >> 2, 5, z >> 2) > .5 ? P.green : P.lime))); }
    s.add(v.build({ jit: .04 }));
    const mol = [[-36, -40], [-8, -70], [22, -46], [48, -90], [-60, -100], [6, -130]].map(([x, z]) => { const m = actor('molino', .8); m.position.set(x, alt(x, z), z); m.rotation.y = .2; s.add(m); return m; });
    const asp = mol.map(m => m.getObjectByName('aspas'));
    for (const [x, z] of [[-20, 10], [-6, 14], [8, 10], [22, 14]]) { const m = actor('placa', .6); m.position.set(x, alt(x, z) + 4, z); s.add(m); }
    const cartel = pantalla(20, 12, 160, 96); cartel.m.position.set(-2, 34, -20); s.add(cartel.m); const pp = new Vox(); pp.box(-3, Math.round(alt(-2, -20)), -21, -1, 28, -20, P.dbrown); s.add(pp.build());
    const B = new Bloques(200, true); s.add(B.im);
    const viento = (t, n) => { B.ini(); for (let i = 0; i < n; i++) { const z = -120 + hsh(i, 2, 5) * 150, y = 20 + hsh(i, 3, 5) * 30, x = -110 + ((t * 40 + hsh(i, 4, 5) * 220) % 220); B.pon(x, y, z, 8, .35, .35, P.white); } B.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { asp.forEach((a, i) => a.rotation.z = t * 1.2 + i); viento(t, 30); rotular(cartel, ['PRECIO', '40 €'], '#ffffff', '#3e8948', 28, { borde: '#fee761' }); mira(c, [Math.sin(t * .08) * 6, 44, 96], [0, 22, -40], .08); },
      acc: {
        // los molinos giran cada vez más rápido con el viento y el cartel del precio baja hasta pasar de cero
        molinos(lt, dur, t) { const k = clamp(lt / (dur * .8), 0, 1); asp.forEach((a, i) => a.rotation.z = t * (1.5 + 5 * k) + i); viento(t, 120);
          const p = Math.round(lerp(40, -2, ss(k))); rotular(cartel, ['PRECIO', `${p} €`], '#ffffff', p > 0 ? '#3e8948' : '#124e89', 28, { borde: '#fee761' });
          const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 10, kc), lerp(50, 38, kc), lerp(110, 60, kc)], [lerp(-16, -2, kc), lerp(26, 30, kc), lerp(-50, -20, kc)], .08); },
      } };
  },
});

Object.assign(FABE, {
  // —— medallas 1: sala de honores con una vitrina de ocho medallas sobre cojines rojos ——
  vitrina: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.umber); s.fog = new THREE.Fog(P.umber, 100, 200);
    luces(s, { cielo: 0xffe8c8, suelo: 0x733e39, amb: 1.4, sol: 0xfff1d6, int: 1.6, dir: [10, 60, 70], sombra: 60 });
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 60, (x, y, z) => ((x >> 3) + (z >> 3)) % 2 ? P.white : P.silver);
    v.box(-70, 0, -42, 70, 60, -40, (x, y) => y < 12 ? (x % 6 === 0 ? P.umber : P.dbrown) : (y === 12 ? P.amber : P.crimson));
    for (const x of [-46, -26, 24, 44]) { v.box(x, 0, -40, x + 4, 50, -36, (X, Y) => X === x + 1 ? P.silver : P.white); v.box(x - 1, 50, -41, x + 5, 52, -35, P.sand); }
    for (const x of [-60, 52]) for (let y = 14; y < 56; y++) v.box(x, y, -40, x + 8, y + 1, -39, (y % 6 < 3) ? P.crimson : 0x8a2a32);   // cortinajes
    v.box(-28, 0, -6, 28, 10, 6, (x, y) => y === 9 ? P.amber : P.dbrown); for (let i = 0; i < 8; i++) v.box(-24 + i * 6.5 | 0, 10, -2, (-24 + i * 6.5 | 0) + 5, 11, 2, P.crimson);
    v.box(-30, 0, 16, 30, 6, 24, P.dbrown); v.box(-31, 6, 15, 31, 7, 25, P.brown);   // mesa delante
    v.luz(P.amber); s.add(v.build());
    const vidrio = new THREE.Mesh(new THREE.BoxGeometry(56, 18, 12), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: .12, depthWrite: false })); vidrio.position.set(0, 20, 0); s.add(vidrio);
    const marco = new Vox(); for (const x of [-28, 27]) for (const z of [-6, 5]) marco.box(x, 10, z, x + 1, 29, z + 1, P.amber); marco.box(-28, 29, -6, 28, 30, 6, P.amber); s.add(marco.build());
    const X = i => -21.5 + i * 6.5;
    const med = Array.from({ length: 8 }, (_, i) => { const m = actor('medalla', .38); s.add(m); return m; });
    const car = Array.from({ length: 8 }, () => { const m = actor('carpeta', .36); s.add(m); return m; });
    const tags = Array.from({ length: 8 }, () => { const p = pantalla(4, 3, 40, 30); s.add(p.m); return p; });
    const plaq = [0, 1].map(() => { const p = pantalla(12, 4.3, 196, 70); s.add(p.m); return p; });
    const pon = (i, x, y, z, sc = 1, ry = 0) => { const m = med[i]; m.visible = true; m.position.set(x, y, z); m.scale.setScalar(.38 * sc); m.rotation.y = ry; };
    const base = t => { for (let i = 0; i < 8; i++) pon(i, X(i), 17, 0, 1, Math.sin(t * .8 + i) * .25); };
    const c = cam(46);
    return { s, c, upd(t) { car.forEach(m => m.visible = false); tags.forEach(p => p.m.visible = false); plaq.forEach(p => p.m.visible = false); base(t); mira(c, [Math.sin(t * .1) * 4, 30, 100], [0, 24, 0], .1); },
      acc: {
        // las ocho medallas salen una a una de la vitrina y bajan a una carpeta de expediente, numerada, sobre la mesa
        ocho(lt, dur, t) { for (let i = 0; i < 8; i++) { const p = ss(clamp((lt - .2 - i * dur * .09) / .5, 0, 1)); const x = X(i);
            if (p <= 0) { pon(i, x, 17, 0, 1, Math.sin(t * .8 + i) * .25); continue; }
            pon(i, x, lerp(17, 12, p) + Math.sin(p * Math.PI) * 8, lerp(0, 20, p), 1, p * 6.28); car[i].visible = true; car[i].position.set(x, 7.6, 20); car[i].rotation.set(0, 0, 0);
            const tg = tags[i]; tg.m.visible = true; tg.m.position.set(x, 4, 25.3); rotular(tg, [String(i + 1)], '#ffffff', '#a22633', 22); }
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-4, 2, k), lerp(30, 34, k), lerp(104, 96, k)], [0, 21, 8], .06); },
        // siete medallas en fila (personas) y la octava, más grande, aparte (el sindicato)
        siete_uno(lt, dur, t) { const k = ss(clamp((lt - .3) / 1.2, 0, 1)); for (let i = 0; i < 7; i++) pon(i, X(i) - 5 * k, 17, 0, 1, Math.sin(t * .8 + i) * .25);
          pon(7, lerp(X(7), 19, k), lerp(17, 20, k), lerp(0, 14, k), 1 + .5 * k, t * .8);
          tags.forEach((p, i) => { p.m.visible = k > .5; if (i < 7) { p.m.position.set(X(i) - 5 * k, 26, 0); rotular(p, [String(i + 1)], '#ffffff', '#124e89', 22); } else { p.m.position.set(19, 30, 14); rotular(p, ['+1'], '#ffffff', '#a22633', 22); } });
          mira(c, [4, 30, 108], [2, 24, 2], .06); },
        // la cámara se acerca a dos medallas con su placa: Pilar Primo de Rivera y Pedro Barrié de la Maza
        nombres(lt, dur, t) { base(t); const ps = [[2, 'PILAR PRIMO', 'DE RIVERA'], [5, 'PEDRO BARRIÉ', 'DE LA MAZA']];
          ps.forEach(([i, a, b], j) => { const p = plaq[j]; p.m.visible = true; p.m.position.set(X(i), 27.5, 6.2); rotular(p, [a, b], '#fee761', '#3e2731', 22, { borde: '#feae34' }); pon(i, X(i), 18 + Math.sin(t * 2 + j) * .4, 0, 1.2, Math.sin(t) * .3); });
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-2, 4, k), 22, 78], [1.25, 22, 0], .06); },
      } };
  },
  // —— medallas 2: el archivo del ministerio: estanterías de expedientes, la mesa, el libro de la ley y el sello ——
  archivo: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.ink); s.fog = new THREE.Fog(P.ink, 90, 180);
    luces(s, { cielo: 0xfff1d6, suelo: 0x733e39, amb: 1.3, sol: 0xfff1d6, int: 1.7, dir: [-20, 60, 60], sombra: 60 });
    const v = new Vox(); v.box(-60, -1, -40, 60, 0, 50, (x, y, z) => (z % 4 === 0) ? P.dbrown : P.brown); v.box(-60, 0, -42, 60, 50, -40, P.dslate);
    for (let y = 0; y < 40; y += 8) { v.box(-56, y, -40, 56, y + 1, -34, P.dbrown); for (let x = -55; x < 55; x += 2) if (hsh(x, y, 1) > .15) v.box(x, y + 1, -39, x + 2, y + 6 + (hsh(x, y, 2) * 2 | 0), -35, [P.tan, P.sand, P.navy, P.crimson, P.dgreen][(hsh(x, y, 3) * 5) | 0]); }
    v.box(-22, 0, -6, 22, 10, 8, P.dbrown); v.box(-23, 10, -7, 23, 11, 9, P.brown);   // mesa
    v.box(14, 11, -4, 22, 13, 4, P.slate); v.box(14, 13, -4, 22, 14, -3, P.slate);   // bandeja de entrada
    v.box(-20, 11, -5, -18, 12, -3, P.ink); v.box(-19, 12, -4, -18, 22, -3, P.ink); v.box(-21, 22, -5, -15, 24, -2, P.dgreen); v.luz(P.yellow);   // flexo
    v.box(-6, 0, 20, 6, 7, 26, P.crimson); v.box(-6, 7, 25, 6, 20, 26, P.crimson); for (const x of [-6, 5]) for (const z of [20, 25]) v.box(x, -1, z, x + 1, 0, z + 1, P.ink);   // silla vacía
    s.add(v.build());
    const lamp = new THREE.PointLight(0xfee761, 60, 40, 1.4); lamp.position.set(-17, 20, -2); s.add(lamp);
    // libro de la ley: hojas blancas y tapa azul que se abre ('tapa')
    const lb = new Vox(); lb.box(0, 0, 0, 12, 2, 9, P.white); lb.box(0, -1, 0, 12, 0, 9, P.navy); const gl = lb.build({ jit: .02 }); const libro = new THREE.Group(); libro.add(gl); libro.position.set(-10, 11, -2); s.add(libro);
    const tv = new Vox(); tv.box(0, 0, 0, 12, 1, 9, P.navy); tv.box(4, 1, 3, 8, 1.2, 6, P.amber); const gt = tv.build({ jit: .02 }); const tapa = new THREE.Group(); tapa.position.set(-10, 13, -2); tapa.add(gt); s.add(tapa);
    const pag = pantalla(11, 8.4, 132, 100); pag.m.rotation.x = -Math.PI / 2; pag.m.position.set(-4, 13.15, 2.5); s.add(pag.m);
    const med = actor('medalla', .5); s.add(med); const preg = pantalla(6, 4, 60, 40); s.add(preg.m);
    const car = actor('carpeta', .7); car.position.set(4, 12.5, 2); s.add(car); const sel = actor('sello', .6); s.add(sel); const marca = pantalla(9, 4, 120, 52); marca.m.rotation.x = -Math.PI / 2; s.add(marca.m);
    const cal = pantalla(16, 12, 128, 96); cal.m.position.set(30, 30, -33.8); s.add(cal.m);
    const C = new Bloques(40); s.add(C.im);
    const c = cam(46);
    return { s, c, upd(t) { tapa.rotation.z = 0; pag.m.visible = false; med.visible = false; preg.m.visible = false; sel.position.set(4, 24, 2); marca.m.visible = false; C.ini(); C.fin();
        rotular(cal, ['PLAZO', 'NOV'], ['#fee761', '#ffffff'], '#a22633', 26); mira(c, [Math.sin(t * .1) * 5, 30, 80], [0, 12, 0], .1); },
      acc: {
        // la medalla flota sobre la silla vacía y gira, con un signo de interrogación encima
        silla_vacia(lt, dur, t) { med.visible = true; med.position.set(0, 26 + Math.sin(t * 2) * .8, 23); med.rotation.y = t * 1.5; preg.m.visible = true; preg.m.position.set(0, 33, 23);
          rotular(preg, [Math.floor(t * 3) % 2 ? '¿?' : '?'], '#ffffff', '#a22633', 26); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(18, 8, k), 30, lerp(86, 76, k)], [0, 25, 18], .08); },
        // el libro de la ley se abre sobre la mesa y aparece la página con el título
        ley(lt, dur, t) { const k = ss(clamp((lt - .2) / 1.2, 0, 1)); tapa.rotation.z = Math.PI * .98 * k; pag.m.visible = k > .7;
          rotular(pag, ['LEY 20/2022', 'MEMORIA', 'DEMOCRÁTICA'], ['#a22633', '#181425', '#181425'], '#ffffff', 16); const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, -6, kc), lerp(44, 38, kc), lerp(52, 40, kc)], [-5, 14, 2], .02); },
        // llegan cartas de alegaciones volando a la bandeja y el calendario del plazo pasa sus días
        alegaciones(lt, dur, t) { tapa.rotation.z = Math.PI * .98; pag.m.visible = true; C.ini(); for (let i = 0; i < 9; i++) { const p = clamp((lt - i * .3) / .9, 0, 1); if (p <= 0) continue; const e = ss(p);
            C.pon(lerp(-40 + i * 3, 18, e), lerp(36, 13.6 + Math.min(i, 8) * .35, e) + Math.sin(e * Math.PI) * 8, lerp(30, 0, e), 4, .3, 3, i % 2 ? P.white : P.sand, (1 - e) * 4); } C.fin();
          rotular(cal, ['PLAZO', `DÍA ${1 + Math.min(10, Math.floor(lt * 3))}`], ['#fee761', '#ffffff'], '#a22633', 26); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, 22, k), 30, lerp(60, 66, k)], [lerp(14, 24, k), lerp(14, 22, k), -6], .06); },
        // el sello baja sobre la carpeta y deja la marca roja de la resolución
        sello(lt, dur, t) { tapa.rotation.z = Math.PI * .98; pag.m.visible = true; const g = clamp((lt - .4) / .5, 0, 1), up = lt > 1.1 ? ss(clamp((lt - 1.1) / .6, 0, 1)) : 0;
          sel.position.set(4, lerp(24, 13.6, g * g) + up * 10, 2); marca.m.visible = lt > .9; marca.m.position.set(4, 14.6, 2); rotular(marca, ['RESOLUCIÓN'], '#e43b44', '#ead4aa', 18, { borde: '#e43b44' });
          mira(c, [10, 30, 34], [4, 13, 2], .04); },
      } };
  },
  // —— medallas 3: la imprenta del boletín: rodillos que giran, pliegos que salen y la página de 2023 ——
  imprenta: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.night); s.fog = new THREE.Fog(P.night, 100, 220);
    luces(s, { cielo: 0xdfe8ff, suelo: 0x3a4466, amb: 1.4, sol: 0xffffff, int: 1.6, dir: [-30, 60, 60], sombra: 70 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 60, (x, y, z) => (x % 10 === 0 || z % 10 === 0) ? P.dslate : P.slate); v.box(-70, 0, -52, 70, 50, -50, P.dslate);
    for (const z of [-12, 10]) v.box(-30, 0, z, -10, 24, z + 2, P.steel); v.box(-30, 24, -12, -10, 26, 12, P.slate); v.box(-34, 0, -12, -30, 18, 12, P.dslate);   // bastidor de la rotativa
    v.box(-10, 4, -8, 40, 6, 8, P.ink); for (let x = -8; x < 40; x += 6) v.box(x, 0, -8, x + 1, 4, -7, P.steel), v.box(x, 0, 7, x + 1, 4, 8, P.steel);   // cinta
    v.box(42, 0, -9, 58, 3, 9, P.dbrown); s.add(v.build());
    const rod = [8, 14, 20].map(y => { const r = new Vox(); r.cyl(0, 0, -10, 10, 3, (x, Y, z) => (x + z) % 3 === 0 ? P.silver : P.steel); const g = r.build({ jit: .02 }); const p = new THREE.Group(); p.add(g); p.rotation.x = Math.PI / 2; const q = new THREE.Group(); q.add(p); q.position.set(-20, y, 0); s.add(q); return q; });
    const B = new Bloques(160); s.add(B.im);
    const hoja = pantalla(22, 30, 176, 240); hoja.m.position.set(14, 30, -10); s.add(hoja.m); const med = actor('medalla', .55); s.add(med);
    const c = cam(46);
    return { s, c, upd(t) { rod.forEach((r, i) => r.rotation.z = -t * 3 * (i % 2 ? -1 : 1)); B.ini(); for (let i = 0; i < 12; i++) { const u = ((t * .4 + i / 12) % 1); B.pon(lerp(-10, 40, u), 6.4, 0, 9, .25, 12, P.white); } B.fin();
        hoja.m.visible = true; med.position.set(24, 40, -6); med.rotation.y = Math.sin(t) * .4;
        rotular(hoja, ['BOLETÍN', '— 2023 —', '', 'MEDALLA', 'RETIRADA', 'A FRANCO'], ['#181425', '#a22633', '#181425', '#181425', '#181425', '#181425'], '#ffffff', 22, { borde: '#181425' }); mira(c, [Math.sin(t * .1) * 5, 34, 86], [6, 16, -2], .08); },
      acc: {
        // los rodillos giran, los pliegos salen por la cinta y se apilan; la cámara sube hasta la página de 2023
        imprenta(lt, dur, t) { const n = Math.min(14, Math.floor(lt * 4)); B.ini(); for (let i = 0; i < 12; i++) { const u = ((t * .5 + i / 12) % 1); B.pon(lerp(-10, 42, u), 6.4, 0, 9, .25, 12, P.white); }
            for (let i = 0; i < n; i++) B.pon(50, 3.3 + i * .5, 0, 10, .4, 13, i % 2 ? P.white : P.silver); B.fin(); rod.forEach((r, i) => r.rotation.z = -t * 6 * (i % 2 ? -1 : 1));
          const k = ss(clamp(lt / dur, 0, 1)); med.position.set(24, 40, -6); mira(c, [lerp(-10, 14, k), lerp(26, 34, k), lerp(80, 74, k)], [lerp(-4, 14, k), lerp(14, 34, k), -6], .06); },
      } };
  },
});

Object.assign(FABE, {
  // —— penalti 1: el estadio de noche con la grada llena; el penalti se va por encima del larguero y luego llega el 2-1 ——
  estadio: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.navy]); s.fog = new THREE.Fog(0x262b44, 130, 300);
    luces(s, { cielo: 0xdfe8ff, suelo: 0x265c42, amb: 1.5, sol: 0xffffff, int: 1.8, dir: [20, 80, 50], sombra: 90 });
    const zg = -30, v = new Vox(); cesped(v, -64, 64, -40, 70, zg);
    for (let k = 0; k < 12; k++) { v.box(-80, k * 2.5, -44 - k * 3, 80, k * 2.5 + 2.5, -41 - k * 3, k % 4 === 3 ? P.white : P.slate); for (const sx of [-1, 1]) v.box(sx > 0 ? 66 + k * 3 : -69 - k * 3, k * 2.5, -44, sx > 0 ? 69 + k * 3 : -66 - k * 3, k * 2.5 + 2.5, 80, P.slate); }
    for (const [x, z] of [[-70, -48], [70, -48]]) { v.box(x - 1, 0, z, x + 1, 60, z + 2, P.steel); v.box(x - 6, 60, z - 1, x + 6, 66, z + 2, P.white); } v.luz(P.white); s.add(v.build());
    const por = actor('porteria', 1); por.position.set(0, 0, zg); s.add(por); const bal = actor('balon', .45); s.add(bal);
    const marcador = pantalla(30, 12, 240, 96); marcador.m.position.set(-36, 44, -66); marcador.m.rotation.x = -.2; s.add(marcador.m);
    const G = new Bloques(1500), Pp = new Bloques(60); s.add(G.im, Pp.im);
    const COLS = [P.white, P.white, P.white, P.silver, P.navy, P.amber, P.red, P.purple || P.plum, P.skin];
    const grada = (t, salto) => { G.ini(); for (let k = 0; k < 12; k++) for (let x = -78; x < 78; x += 2.2) { const j = salto ? Math.abs(Math.sin(t * 9 + x * .7 + k)) * 1.2 : 0; G.pon(x, k * 2.5 + 3 + j, -42.5 - k * 3, 1.4, 1.6, 1.2, COLS[(hsh(x * 10 | 0, k, 1) * COLS.length) | 0]); }
      for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) for (let z = -40; z < 78; z += 2.4) G.pon(sx * (67.5 + k * 3), k * 2.5 + 3 + (salto ? Math.abs(Math.sin(t * 9 + z + k)) : 0), z, 1.2, 1.6, 1.4, COLS[(hsh(z * 10 | 0, k, 2) * COLS.length) | 0]); G.fin(); };
    const score = (a, b) => rotular(marcador, [`RMA ${a}-${b} CEL`], '#ffffff', '#181425', 30, { borde: '#fee761' });
    const spot = zg + 22;
    const c = cam(46);
    return { s, c, upd(t) { grada(t, false); score(1, 1); bal.position.set(0, .9, spot); Pp.ini(); Pp.fin(); mira(c, [Math.sin(t * .1) * 4, 10, 24], [0, 3, zg], .06); },
      acc: {
        // carrera, disparo y el balón se va alto por encima del larguero hacia la grada; el portero se tira al otro lado
        chut_alto(lt, dur, t) { grada(t, false); score(1, 1); const tk = .9; const run = clamp(lt / tk, 0, 1); Pp.ini();
          persona(Pp, lerp(-3, -.8, run), 0, lerp(spot + 8, spot + 1.2, run), P.white, { s: .58, pelo: P.ink });
          const dv = clamp((lt - tk) / .5, 0, 1); persona(Pp, lerp(0, -5, ss(dv)), Math.sin(dv * Math.PI) * 1.4, zg + 1, P.lime, { s: .58, ag: dv * .5 });
          for (const [x, z, col] of [[-14, spot + 12, P.white], [12, spot + 10, P.blue], [-20, spot + 4, P.blue], [18, spot + 6, P.white]]) persona(Pp, x, 0, z, col, { s: .58 }); Pp.fin();
          const f = clamp((lt - tk) / 1.4, 0, 1); bal.position.set(lerp(0, 4, f), .9 + f * 16 - f * f * 3, lerp(spot, zg - 24, f)); bal.rotation.x = f * 12;
          mira(c, [lerp(8, 5, f), lerp(4.5, 7, f), spot + 28], [0, lerp(3, 6, f), zg + 3], .0); },
        // otro disparo desde el borde del área: el balón entra por la escuadra, la red se mueve y la grada salta; 2-1
        gol_final(lt, dur, t) { const f = clamp((lt - .4) / .8, 0, 1), dentro = f >= 1; grada(t, dentro); score(dentro ? 2 : 1, 1); Pp.ini();
          persona(Pp, -12, 0, zg + 28, P.white, { s: .58 }); persona(Pp, lerp(0, 5, ss(f)), 0, zg + 1, P.lime, { s: .58, ag: f * .4 }); persona(Pp, -4, 0, zg + 12, P.blue, { s: .58 }); persona(Pp, 6, 0, zg + 16, P.blue, { s: .58 });
          if (dentro) for (let i = 0; i < 3; i++) persona(Pp, -12 + i * 2.5, Math.abs(Math.sin(t * 8 + i)) * 1.5, zg + 26 - i, P.white, { s: .58 }); Pp.fin();
          bal.position.set(lerp(-11, 6.4, f), lerp(.9, 4.2, f) + Math.sin(f * Math.PI) * 2, lerp(zg + 27, zg - 2 - (dentro ? 1.5 : 0), f)); bal.rotation.y = f * 8; por.position.z = zg - (dentro && lt < 1.6 ? Math.sin((lt - 1.2) * 12) * .3 : 0);
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(24, 10, k), lerp(14, 22, k), lerp(zg + 40, zg + 50, k)], [lerp(-2, -10, k), lerp(3, 14, k), lerp(zg + 6, zg - 30, k)], .06); },
      } };
  },
  // —— penalti 2: el área vista desde arriba, de día: la cinta métrica, las yardas, la línea antigua y el punto ——
  medida: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xd8f6ff]); s.fog = new THREE.Fog(0xd8f6ff, 140, 300);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.5, sol: 0xfff1d6, int: 1.9, dir: [-30, 80, 40], sombra: 80 });
    const zg = -20, v = new Vox(); cesped(v, -70, 70, -40, 70, zg); v.box(-70, 0, -42, 70, 6, -40, P.navy); for (let x = -70; x < 70; x += 12) v.box(x, 6, -42, x + 6, 7, -40, P.white); s.add(v.build());
    const por = actor('porteria', 1); por.position.set(0, 0, zg); s.add(por); const bal = actor('balon', .45); s.add(bal); const cue = actor('balon_cuero', .5); s.add(cue);
    const B = new Bloques(220, true), Pp = new Bloques(20); s.add(B.im, Pp.im);
    const et = pantalla(6, 2.6, 168, 72); s.add(et.m); const spot = zg + 22, YD = 1.8288;
    const rotEt = (txt, x, y, z, bg = '#181425') => { et.m.visible = true; et.m.position.set(x, y, z); et.m.lookAt(c.position); rotular(et, txt, '#ffffff', bg, 28, { borde: '#fee761' }); };
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); B.pon(0, .06, spot, 1.4, .12, 1.4, P.white); B.fin(); bal.visible = true; bal.position.set(0, .9, spot); cue.visible = false; et.m.visible = false; Pp.ini(); Pp.fin(); mira(c, [26, 30, 20], [0, 0, zg + 10], .06); },
      acc: {
        // una cinta métrica amarilla se desenrolla desde la línea de gol hasta el punto: 11 metros
        medir(lt, dur, t) { const k = ss(clamp((lt - .2) / (dur * .6), 0, 1)), L = 22 * k; B.ini(); B.pon(0, .06, spot, 1.4, .12, 1.4, P.white); B.pon(0, .15, zg + L / 2, .9, .1, L, P.yellow);
            for (let m = 0; m <= L; m += 2) B.pon(0, .22, zg + m, 1.3, .08, .2, P.ink); B.pon(0, .6, zg + L, 1.6, 1.2, 1.2, P.amber); B.fin(); bal.position.set(0, .9, spot);
          if (k > .95) rotEt(['11 M'], 5, 3, spot - 9); mira(c, [lerp(6, 2, k), 36, spot + 20], [0, 0, zg + 7], .04); },
        // aparecen doce bloques de una yarda, rojos y blancos, uno detrás de otro
        yardas(lt, dur, t) { const n = Math.min(12, Math.floor(lt / (dur * .7) * 12) + 1); B.ini(); for (let i = 0; i < n; i++) B.pon(0, .5, zg + YD * (i + .5), 2.2, 1, YD * .96, i % 2 ? P.white : P.red); B.fin(); bal.visible = false;
          rotEt([`${n} YARDA${n > 1 ? 'S' : ''}`], 5, 3, zg + YD * n - 2); mira(c, [2, 36, spot + 20], [0, 0, zg + 7], .04); },
        // al lado de las 12 yardas, 11 bloques azules de un metro: el último se queda en 0,97
        equivale(lt, dur, t) { const k = clamp((lt - .3) / (dur * .6), 0, 1), n = Math.ceil(11 * k); B.ini(); for (let i = 0; i < 12; i++) B.pon(-1.5, .5, zg + YD * (i + .5), 2, 1, YD * .96, i % 2 ? P.white : P.red);
            for (let i = 0; i < n; i++) { const l = i === 10 ? 1.94 : 2; B.pon(1.5, .5, zg + i * 2 + l / 2, 2, 1, l * .96, i % 2 ? P.white : P.blue); } B.fin(); bal.visible = false;
          mira(c, [2, 36, spot + 20], [0, 0, zg + 7], .04); },
        // sin punto: una línea blanca cruza todo el campo y el balón de cuero se mueve por ella; el jugador elige su sitio
        linea(lt, dur, t) { const k = ss(clamp(lt / 1.2, 0, 1)); B.ini(); B.pon(0, .08, spot, 130 * k, .14, 1, P.white); B.fin(); bal.visible = false; cue.visible = true; const x = Math.sin(lt * 1.6) * 7;
          cue.position.set(x, .9, spot); cue.rotation.z = -x; Pp.ini(); persona(Pp, x - 1.5, 0, spot + 3, P.white, { s: .58, pelo: P.dbrown }); Pp.fin();
          mira(c, [0, 24, spot + 34], [0, 0, spot - 4], .06); },
        // la línea se encoge hasta convertirse en el punto, que destella, y el balón cae encima
        punto(lt, dur, t) { const k = ss(clamp(lt / 1.1, 0, 1)); B.ini(); B.pon(0, .08, spot, lerp(130, 1.4, k), .14, lerp(1, 1.4, k), P.white); if (k > .9) { const r = 1.4 + ((lt * 6) % 4); B.pon(0, .05, spot, r, .05, r, P.yellow); } B.fin();
          bal.visible = false; cue.visible = true; const f = clamp((lt - 1.1) / .5, 0, 1); cue.position.set(0, lerp(10, .9, f * f), spot); Pp.ini(); Pp.fin();
          const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 12, kc), lerp(24, 18, kc), lerp(spot + 34, spot + 22, kc)], [0, 0, spot - 4], .06); },
      } };
  },
  // —— penalti 3: Milford (Irlanda), 1891: un prado entre muros de piedra, casas encaladas y un portero con gorra ——
  milford: () => {
    const s = new THREE.Scene(); s.background = cielo([P.steel, P.silver, 0xe8eef6]); s.fog = new THREE.Fog(0xdfe6ee, 120, 280);
    luces(s, { cielo: 0xe8eef6, suelo: 0x3e8948, amb: 1.6, sol: 0xfff1d6, int: 1.5, dir: [-30, 70, 50], sombra: 90 });
    const alt = (x, z) => z < -40 ? Math.max(0, (-40 - z) * .18 + Math.sin(x * .06) * 4) : 0;
    const v = new Vox(); for (let x = -90; x < 90; x++) for (let z = -130; z < 60; z++) { const h = Math.round(alt(x, z)); v.set(x, h, z, hsh(x >> 1, 7, z >> 1) > .5 ? P.green : 0x4a9a52); if (h > 0) v.set(x, h - 1, z, P.dgreen); }
    for (const [x0, z0, x1, z1] of [[-60, -30, 60, -29], [-60, -30, -59, 40], [59, -30, 60, 40]]) v.box(x0, 1, z0, x1, 3, z1, (x, y, z) => hsh(x, y, z) > .5 ? P.silver : P.steel);
    const casita = (x, z) => { v.box(x, 1, z, x + 14, 8, z + 8, P.white); v.box(x + 6, 1, z + 8, x + 9, 6, z + 9, P.dbrown); v.box(x + 2, 4, z + 8, x + 4, 6, z + 9, P.navy); v.box(x + 10, 4, z + 8, x + 12, 6, z + 9, P.navy);
      for (let k = 0; k < 4; k++) v.box(x - 1, 8 + k, z - 1 + k, x + 15, 9 + k, z + 9 - k, k % 2 ? P.amber : P.sand); v.box(x + 11, 8, z + 2, x + 13, 14, z + 4, P.slate); };
    casita(-50, -48); casita(-28, -56); casita(30, -50); casita(48, -44);
    for (const x of [-8, 7]) v.box(x, 1, -16, x + 1, 6, -15, P.white); v.box(-8, 6, -16, 8, 7, -15, P.white);   // portería antigua con larguero
    for (const [x, z] of [[-70, -10], [72, 0], [-40, -90], [60, -100]]) { v.box(x, 1, z, x + 2, 9, z + 2, P.dbrown); v.ball(x + 1, 13, z + 1, 5, P.dgreen); }
    v.box(16, 1, 6, 17, 7, 7, P.dbrown); s.add(v.build());
    const letrero = pantalla(8, 3.4, 168, 72); letrero.m.position.set(16.5, 8.5, 7.2); letrero.m.rotation.y = -.5; s.add(letrero.m);
    const cue = actor('balon_cuero', .3); s.add(cue); const Pp = new Bloques(30); s.add(Pp.im);
    const c = cam(46);
    return { s, c, upd(t) { rotular(letrero, ['MILFORD', '1891'], '#fee761', '#733e39', 26, { borde: '#3e2731' }); Pp.ini(); persona(Pp, 0, 1, -14, P.lime, { s: .6, pelo: P.ink }); Pp.fin(); cue.position.set(0, 1.9, 4); mira(c, [Math.sin(t * .1) * 4, 14, 40], [0, 4, -14], .08); },
      acc: {
        // el portero salta de un poste al otro; un jugador chuta el balón de cuero desde la línea y el portero lo atrapa
        portero(lt, dur, t) { const dv = Math.sin(lt * 3); Pp.ini(); const px = dv * 5, py = 1 + Math.abs(Math.cos(lt * 3)) * 1.2; persona(Pp, px, py, -14, P.lime, { s: .6, pelo: P.ink });
          persona(Pp, -2, 1, 10, P.crimson, { s: .6, pelo: P.dbrown }); persona(Pp, -40, 1, 14, P.navy, { s: .6 }); persona(Pp, 36, 1, 18, P.navy, { s: .6 }); Pp.fin();
          const f = ((lt * .5) % 1); cue.position.set(lerp(-1, px, f), 1.9 + Math.sin(f * Math.PI) * 3, lerp(9, -13, f)); cue.rotation.x = -f * 10;
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(22, 6, k), lerp(16, 12, k), lerp(44, 30, k)], [lerp(14, 0, k), lerp(7, 4, k), lerp(4, -12, k)], .08); },
      } };
  },
});

// ———————————— 23/11/2026: el viento sur en Bilbao (Foehn), la veda de encuestas del 29-N y el Reino de León ————————————
// viento: rayas blancas que viajan por una caja en la dirección (dx, dz)
function rachas(B, x0, x1, y0, y1, z0, z1, t, n, v = 40, dir = 'z', col = P.white, L = 7) {
  for (let i = 0; i < n; i++) { const a = hsh(i, 21, 1), b = hsh(i, 22, 2), y = y0 + hsh(i, 23, 3) * (y1 - y0);
    if (dir === 'z') { const z = z0 + ((t * v * (.8 + b * .4) + a * (z1 - z0)) % (z1 - z0)); B.pon(x0 + b * (x1 - x0), y, z, .3, .3, L, col); }
    else { const x = x0 + ((t * v * (.8 + b * .4) + a * (x1 - x0)) % (x1 - x0)); B.pon(x, y, z0 + b * (z1 - z0), L, .3, .3, col); } } }
// bola de aire hecha de cubos (se recolorea en cada fotograma)
function parcela(B, x, y, z, r, col) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const d = a * a + b * b + c * c; if (d <= r * r + .5 && d >= (r - 1.3) ** 2) B.pon(x + a, y + b, z + c, 1, 1, 1, col); } }

Object.assign(FAB, {
  // —— viento sur ——
  veleta: () => {   // veleta de hierro: mástil, cruz de los puntos cardinales y flecha con cola ('flecha') que gira
    const v = new Vox(); v.box(0, 0, 0, 1, 14, 1, P.ink); v.box(-4, 9, 0, 5, 10, 1, P.dslate); v.box(0, 9, -4, 1, 10, 5, P.dslate); v.set(0, 9, 5, P.red); v.luz(P.red);
    const w = new THREE.Group(); w.add(v.build({ centrar: false, jit: .02 }));
    const f = new Vox(); f.box(-6, 0, 0, 6, 1, 1, P.ink); for (const [x, y] of [[6, 0], [5, 1], [5, -1], [4, 2], [4, -2]]) f.set(x, y, 0, P.amber); for (let y = -2; y <= 2; y++) f.box(-7, y, 0, -5, y + 1, 1, P.ink); f.luz(P.amber);
    const gf = f.build({ jit: 0 }); const piv = new THREE.Group(); piv.position.set(.5, 14.5, .5); gf.position.set(0, 0, -.5); piv.add(gf); piv.name = 'flecha'; w.add(piv); return w; },
  puente_ria: () => {   // puente blanco de arco sobre la ría: tablero, arco inclinado y tirantes
    const v = new Vox(); v.box(-16, 4, -3, 16, 5, 3, P.silver); v.box(-16, 5, -3, 16, 6, -2, P.white); v.box(-16, 5, 2, 16, 6, 3, P.white);
    for (let x = -14; x <= 14; x++) { const y = 5 + Math.round(10 * (1 - (x / 14) ** 2)); v.box(x, y, -1, x + 1, y + 2, 1, P.white); if (x % 3 === 0) v.box(x, 6, 0, x + 1, y, 1, P.steel); }
    for (const x of [-17, 16]) v.box(x, 0, -4, x + 2, 5, 4, P.steel);
    const w = new THREE.Group(); w.add(v.build({ centrar: false, jit: .02 })); return w; },
  caserio: () => {   // caserío vasco: muros blancos, entramado de madera, balcón, contraventanas verdes y tejado de teja a dos aguas
    const v = new Vox(); v.box(-15, 0, -10, 15, 14, 10, (x, y, z) => (z === 9 && (x % 6 === 0 || y === 7)) ? P.dbrown : P.white);
    for (const x of [-10, -4, 4, 10]) { v.box(x - 1, 9, 10, x + 2, 13, 11, P.navy); v.box(x - 2, 9, 10, x - 1, 13, 11, P.dgreen); v.box(x + 2, 9, 10, x + 3, 13, 11, P.dgreen); }
    v.box(-6, 0, 10, 6, 6, 11, P.dbrown); v.box(-7, 6, 10, 7, 7, 11, P.umber); v.box(-14, 7, 10, 14, 8, 13, P.brown); for (let x = -14; x < 14; x += 2) v.box(x, 8, 12, x + 1, 10, 13, P.dbrown);
    for (let k = 0; k < 9; k++) v.box(-17, 14 + k, -12 + k * 1.2 | 0, 17, 15 + k, 12 - k * 1.2 | 0, k % 2 ? P.red : P.crimson);
    v.box(8, 14, -2, 11, 24, 1, P.silver); const w = new THREE.Group(); w.add(v.build({ centrar: false })); return w; },
});

Object.assign(FABE, {
  // —— viento sur 1: la ría de Bilbao con sol, el puente blanco, los montes al sur y, detrás, la meseta bajo la niebla ——
  ria: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xd8f6ff]); s.fog = new THREE.Fog(0xd8f6ff, 160, 360);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.5, sol: 0xfff1d6, int: 2.0, dir: [-30, 70, 60], sombra: 110 });
    const alt = (x, z) => z < -100 ? Math.min(46, (-100 - z) * .9 + Math.sin(x * .07) * 5 + 2) : 0;
    const v = new Vox(); for (let x = -90; x < 90; x++) for (let z = -260; z < 60; z++) { if (z >= -100) { const rio = Math.abs(x + Math.sin(z * .03) * 3) < 8; v.set(x, -1, z, rio ? (hsh(x, z, 1) > .8 ? P.cyan : P.blue) : (Math.abs(x + Math.sin(z * .03) * 3) < 10 ? P.silver : P.steel)); continue; }
      let h = Math.round(alt(x, z)); if (z < -150) h = Math.max(30, Math.round(46 - (-150 - z) * .5)); v.set(x, h, z, z < -150 ? (hsh(x >> 2, 3, z >> 2) > .5 ? P.tan : P.sand) : (hsh(x >> 2, 4, z >> 2) > .55 ? P.dgreen : P.green)); if (h > 0) v.set(x, h - 1, z, P.dgreen); }
    const edif = []; for (const sd of [-1, 1]) { let z = -96, i = 0; while (z < 30) { const w = 8 + (hsh(i, sd + 5, 1) * 4 | 0), h = 14 + (hsh(i, sd + 5, 2) * 22 | 0), x0 = sd > 0 ? 14 + (i % 2) * 2 : -14 - 10 - (i % 2) * 2; pisos(v, x0, z, 10, h, [P.sand, P.tan, 0xf2e6c8, P.silver, P.pink][(i + (sd > 0 ? 2 : 0)) % 5], w); edif.push([x0, z, 10, h, w]); z += w + 2; i++; } }
    s.add(v.build());
    const pu = actor('puente_ria', 1); pu.position.set(0, -1, -20); s.add(pu); const pu2 = actor('puente_ria', 1); pu2.position.set(0, -1, -70); s.add(pu2);
    const B = new Bloques(500, true), Nb = new Bloques(900, true), Pp = new Bloques(120), F = new Bloques(40); s.add(B.im, Nb.im, Pp.im, F.im);
    const sun = bola(P.yellow, 8); sun.position.set(-60, 120, -300); s.add(sun);
    const niebla = () => { Nb.ini(); for (let x = -90; x < 90; x += 6) for (let z = -258; z < -160; z += 6) Nb.pon(x + hsh(x, z, 2) * 3, 38 + hsh(x, z, 3) * 3, z, 7, 3 + hsh(x, z, 4) * 3, 7, hsh(x, z, 5) > .5 ? P.white : 0xe8eef6); Nb.fin(); };
    const banderas = (t, f) => { F.ini(); for (const x of [-11, 11]) for (let z = -90; z < 30; z += 24) { F.pon(x, 4, z, .4, 8, .4, P.ink); for (let k = 0; k < 4; k++) F.pon(x, 7.2 + Math.sin(t * 9 + k + z) * .4 * f, z + 1 + k * 1.1 * f + .2, .3, 2, 1.1, k % 2 ? P.red : P.white); } F.fin(); };
    const gente = t => { Pp.ini(); for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, z = -90 + ((t * 3 * sd + i * 23) % 120 + 120) % 120; persona(Pp, sd * 11.5, 0, z, [P.red, P.yellow, P.lime, P.cyan, P.pink, P.orange][i % 6], { s: .7 }); } Pp.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { s.fog.far = 360; niebla(); banderas(t, .3); gente(t); B.ini(); rachas(B, -40, 40, 6, 40, -150, 50, t, 30, 30); B.fin(); mira(c, [Math.sin(t * .1) * 4, 34, 80], [0, 14, -50], .1); },
      acc: {
        // el viento del sur baja de los montes y barre la ría: rachas hacia la cámara, banderas que ondean y la gente en manga corta
        llega_sur(lt, dur, t) { const k = clamp(lt / (dur * .6), 0, 1); banderas(t, .3 + k * .7); B.ini(); rachas(B, -40, 40, 6, 44, -150, -150 + 210 * Math.max(.15, k), t, 30 + 90 * k, 45); B.fin();
          const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 0, kc), lerp(36, 28, kc), lerp(88, 66, kc)], [0, 14, -50], .1); },
        // la cámara sube por encima de los montes: delante la ría con sol; detrás, la meseta tapada por la niebla
        dos_mundos(lt, dur, t) { s.fog.far = 600; banderas(t, 1); B.ini(); rachas(B, -40, 40, 30, 60, -200, 40, t, 40, 45); B.fin(); const k = ss(clamp(lt / (dur * .9), 0, 1));
          mira(c, [0, lerp(36, 150, k), lerp(80, 110, k)], [0, lerp(14, 30, k), lerp(-50, -190, k)], .1); },
      } };
  },
  // —— viento sur 2: la montaña en corte, de la meseta (izquierda) al mar (derecha); una bola de aire la cruza ——
  cordillera: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xd8f6ff]); s.fog = new THREE.Fog(0xd8f6ff, 220, 420);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.5, sol: 0xfff1d6, int: 2.0, dir: [10, 70, 60], sombra: 120 });
    const h = x => x < -26 ? 18 : x < 0 ? 18 + (x + 26) / 26 * 28 : x < 32 ? 46 * (1 - x / 32) ** 1.3 : 0;
    const v = new Vox(); for (let x = -90; x < 100; x++) { const H2 = Math.round(h(x)); for (let z = -30; z < 10; z++) { if (x >= 34) { v.set(x, -1, z, hsh(x, z, 1) > .85 ? P.cyan : P.blue); continue; }
      for (let y = -2; y <= H2; y++) { const sup = y === H2; v.set(x, y, z, sup ? (x < -26 ? (hsh(x, z, 2) > .5 ? P.tan : P.sand) : (H2 > 38 ? P.slate : (hsh(x >> 1, 3, z >> 1) > .5 ? P.green : P.dgreen))) : (z === 9 ? (y % 6 < 3 ? P.brown : P.dbrown) : P.dbrown)); } } }
    for (const x of [24, 28]) v.box(x, Math.round(h(x)) + 1, -6, x + 3, Math.round(h(x)) + 5, -2, P.white);   // casitas de la costa
    for (let x = 34; x < 42; x += 3) v.box(x - 10, 1, 2, x - 7, 6, 6, P.white);
    s.add(v.build({ jit: .05 }));
    const A = new Bloques(520), Nb = new Bloques(500, true), B = new Bloques(300, true), M = new Bloques(60, true); s.add(A.im, Nb.im, B.im, M.im);
    const sun = bola(P.yellow, 7); sun.position.set(70, 110, -260); s.add(sun);
    const et = pantalla(9, 4.5, 180, 90); s.add(et.m); const marcas = [0, 1, 2, 3].map(() => { const p = pantalla(9, 4.5, 112, 56); s.add(p.m); return p; });
    const ruta = u => { if (u < .25) { const x = lerp(-62, -26, u / .25); return [x, 30 + Math.sin(u * 30) * .4]; } if (u < .5) { const k = (u - .25) / .25, x = lerp(-26, -1, k); return [x, h(x) + 6]; }
      if (u < .9) { const k = (u - .5) / .4, x = lerp(-1, 28, k); return [x, h(x) + 6]; } const x = lerp(28, 40, (u - .9) / .1); return [x, 7]; };
    const colU = u => u < .5 ? colLerp(0x4fb0ff, 0x1a4fd0, u / .5) : colLerp(0x2c7fd6, 0xff6a3a, (u - .5) / .45);
    const bolaAire = (u, t) => { const [x, y] = ruta(u); A.ini(); parcela(A, x, y + Math.sin(t * 3) * .3, -10, 4, colU(u)); for (let i = 1; i < 7; i++) { const [tx, ty] = ruta(Math.max(0, u - i * .012)); if (u - i * .012 > 0) A.pon(tx, ty, -10, 1.2, 1.2, 1.2, colU(u - i * .012)); } A.fin(); return [x, y]; };
    const nieblaM = (o) => { Nb.ini(); for (let x = -88; x < -24; x += 5) for (let z = -28; z < 8; z += 6) Nb.pon(x, 21 + hsh(x, z, 3) * 2, z, 6, 4 + hsh(x, z, 4) * 2, 6, hsh(x, z, 5) > .5 ? P.white : 0xe8eef6); Nb.fin(); };
    const capa = (k, t) => { B.ini(); if (k > 0) { nubarron(B, -6, 52, -10, 9 * k, P.white, 3, P.silver); nubarron(B, -14, 46, -8, 7 * k, P.white, 5, P.silver); llueve(B, -22, -4, -14, -6, 26, 44, t, Math.round(50 * k), P.cyan, 30); } B.fin(); };
    const lbl = (txt, x, y, bg = '#124e89') => { et.m.visible = true; et.m.position.set(x, y, -6); rotular(et, txt, '#ffffff', bg, 46, { borde: '#ffffff' }); };
    const c = cam(46);
    return { s, c, upd(t) { nieblaM(); capa(0, t); M.ini(); M.fin(); et.m.visible = false; marcas.forEach(p => p.m.visible = false); bolaAire(0, t); mira(c, [-10, 70, 190], [-10, 24, -10], .06); },
      acc: {
        // la bola de aire, fresca, flota sobre la meseta tapada de niebla, con un interrogante encima
        pregunta(lt, dur, t) { const [x, y] = bolaAire(0, t); lbl([Math.floor(t * 2) % 2 ? '?' : '¿?'], x, y + 8); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-58, -50, k), lerp(44, 40, k), lerp(80, 66, k)], [x + 4, y - 2, -10], .1); },
        // la bola sale hacia la montaña y la cámara se aleja hasta ver la meseta, la sierra y el mar
        cruzar(lt, dur, t) { const u = .25 * ss(clamp(lt / dur, 0, 1)); const [x, y] = bolaAire(u, t); const k = ss(clamp(lt / (dur * .8), 0, 1)); mira(c, [lerp(-50, -12, k), lerp(40, 80, k), lerp(66, 200, k)], [lerp(x, -12, k), lerp(y, 24, k), -10], .06); },
        // sube por la ladera, se enfría (azul) y deja una nube con lluvia sobre la cumbre
        subir(lt, dur, t) { const p = clamp(lt / (dur * .9), 0, 1), u = .25 + .25 * ss(p); const [x, y] = bolaAire(u, t); capa(clamp(p * 1.5, 0, 1), t);
          if (p > .6) lbl(['FRÍO'], x - 10, y + 6, '#124e89'); mira(c, [lerp(-30, -8, p), lerp(66, 76, p), 130], [lerp(-18, -4, p), lerp(30, 38, p), -10], .08); },
        // baja por el otro lado ya seco: se va poniendo naranja y aparecen las marcas +1 cada cien metros
        bajar(lt, dur, t) { const p = clamp(lt / (dur * .95), 0, 1), u = .5 + .4 * p; const [x, y] = bolaAire(u, t); capa(1, t); marcas.forEach((m, i) => { const ui = .52 + i * .1; m.m.visible = u > ui; if (u > ui) { const [mx, my] = ruta(ui); m.m.position.set(mx + 6, my + 7, -4); rotular(m, ['+1'], '#ffffff', '#f77622', 34, { borde: '#fee761' }); } });
          mira(c, [lerp(4, 18, p), lerp(76, 56, p), 150], [lerp(4, 18, p), lerp(38, 22, p), -10], 0); },
        // llega a la costa caliente, roja, junto a las casas; brilla y el sol luce
        foehn(lt, dur, t) { const p = clamp(lt / (dur * .5), 0, 1), u = .9 + .1 * ss(p); const [x, y] = bolaAire(u, t); capa(1, t); M.ini(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + t; M.pon(x + Math.cos(a) * (6 + Math.sin(t * 4) * .5), y + Math.sin(a) * 6, -10, .8, .8, .8, P.yellow); } M.fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(14, 34, k), lerp(52, 34, k), lerp(116, 84, k)], [lerp(14, 34, k), lerp(16, 9, k), -10], .1); },
      } };
  },
  // —— viento sur 3: el caserío en la ladera verde, ovejas, montes y la veleta del tejado que gira al sur ——
  caserio: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xd8f6ff]); s.fog = new THREE.Fog(0xd8f6ff, 140, 320);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.5, sol: 0xfff1d6, int: 2.0, dir: [-40, 70, 60], sombra: 80 });
    const alt = (x, z) => Math.max(0, z < -40 ? (-40 - z) * .5 + Math.sin(x * .05) * 6 : 0);
    const v = new Vox(); for (let x = -90; x < 90; x++) for (let z = -180; z < 60; z++) { const H2 = Math.round(alt(x, z)); v.set(x, H2, z, hsh(x >> 1, 9, z >> 1) > .9 ? P.yellow : (hsh(x >> 2, 8, z >> 2) > .5 ? P.green : P.lime)); if (H2 > 0) v.set(x, H2 - 1, z, P.dgreen); }
    for (let x = -60; x < 60; x += 3) v.box(x, 1, 30, x + 1, 4, 31, P.dbrown); v.box(-60, 3, 30, 60, 4, 31, P.brown);   // cercado
    for (const [x, z] of [[-40, -10], [44, -20], [-56, -60], [60, -70]]) { v.box(x, 0, z, x + 2, 10, z + 2, P.dbrown); v.ball(x + 1, 14, z + 1, 5, P.dgreen); }
    s.add(v.build());
    const ca = actor('caserio', 1); ca.position.set(0, 0, -10); s.add(ca); const ve = actor('veleta', 1); ve.position.set(9, 24, -11); s.add(ve); const fl = ve.getObjectByName('flecha');
    const B = new Bloques(200, true), O = new Bloques(60); s.add(B.im, O.im);
    const ovejas = t => { O.ini(); for (let i = 0; i < 6; i++) { const x = -30 + i * 11 + Math.sin(t * .3 + i) * 2, z = 14 + (i % 2) * 6; O.pon(x, 1.6, z, 3.2, 2.2, 2, P.white); O.pon(x + 2, 2.2, z, 1.2, 1.4, 1.2, P.ink); for (const dx of [-1, 1]) O.pon(x + dx, .4, z, .5, .8, .5, P.ink); } O.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { ovejas(t); fl.rotation.y = Math.sin(t) * .4; B.ini(); rachas(B, -50, 50, 6, 40, -100, 25, t, 40, 40); B.fin(); mira(c, [Math.sin(t * .1) * 6, 26, 66], [0, 16, -10], .1); },
      acc: {
        // la veleta gira deprisa con las rachas y se queda apuntando al sur, hacia los montes de donde viene el viento
        veleta(lt, dur, t) { ovejas(t); const k = clamp(lt / (dur * .55), 0, 1); fl.rotation.y = k < 1 ? lt * 9 * (1 - k) + ss(k) * (Math.PI / 2) : Math.PI / 2 + Math.sin(t * 6) * .06;
          B.ini(); rachas(B, -50, 50, 6, 40, -100, 25, t, 70, 50); B.fin(); const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 8, kc), lerp(30, 40, kc), lerp(80, 84, kc)], [lerp(0, 6, kc), lerp(24, 44, kc), -10], .1); },
      } };
  },
});

Object.assign(FAB, {
  // —— veda de encuestas ——
  candado: () => {   // candado rojo: arco de acero y cuerpo con ojo de cerradura
    const v = new Vox(); v.box(-6, 0, -2, 7, 10, 3, (x, y) => y === 9 || y === 0 ? P.crimson : P.red); v.box(0, 3, 3, 1, 7, 4, P.ink); v.box(-1, 3, 3, 2, 5, 4, P.ink);
    for (let a = 0; a <= 16; a++) { const an = Math.PI * a / 16, x = Math.round(Math.cos(an) * 4.5), y = 10 + Math.round(Math.sin(an) * 5.5); v.box(x, y, -1, x + 1, y + 1, 2, P.silver); }
    for (const x of [-5, 4]) v.box(x, 10, -1, x + 1, 12, 2, P.silver);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .02 })); return w; },
  periodico: () => {   // periódico doblado: cabecera negra, columnas grises y una gráfica de barras de colores neutros
    const v = new Vox(); v.box(-10, 0, -7, 10, 1, 7, P.white); v.box(-10, 1, -7, 10, 2, -5, P.ink);
    for (let z = -3; z < 7; z += 2) v.box(-9, 1, z, -1, 1.2, z + 1, P.steel); [[1, 3, P.blue], [3, 6, P.amber], [5, 4, P.lime], [7, 2, P.plum]].forEach(([x, h, c]) => v.box(x, 1, 5 - h * 1.5 | 0, x + 2, 2, 6, c));
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .02 })); return w; },
  sandia: () => { const v = new Vox(); v.ball(0, 0, 0, 5, (x, y, z) => (Math.abs(Math.round(Math.atan2(z, x) * 3)) % 2 ? P.green : P.dgreen), .8); const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  naranja: () => { const v = new Vox(); v.ball(0, 0, 0, 3, P.orange); v.set(0, 3, 0, P.green); v.set(1, 3, 0, P.lime); const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .05 })); return w; },
  // —— Reino de León ——
  corona: () => {   // corona real de oro con piedras rojas y verdes
    const v = new Vox(); for (let a = 0; a < 40; a++) { const an = a / 40 * 6.283, x = Math.round(Math.cos(an) * 7), z = Math.round(Math.sin(an) * 7); v.box(x, 0, z, x + 1, 4, z + 1, P.amber); if (a % 5 === 0) { v.box(x, 4, z, x + 1, 8, z + 1, P.yellow); v.set(x, 8, z, P.white); } if (a % 10 === 2) v.set(x, 2, z, P.red); if (a % 10 === 7) v.set(x, 2, z, P.lime); }
    v.box(-1, 0, -1, 2, 10, 2, P.yellow); v.box(-2, 8, 0, 3, 9, 1, P.yellow); v.luz(P.red, P.lime);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  pergamino: () => {   // pergamino con rodillos de madera y renglones de tinta
    const v = new Vox(); v.box(-10, 0, -8, 10, 1, 8, P.sand); for (let z = -6; z < 7; z += 2) v.box(-8, 1, z, 6 - (z * 7 % 5), 1.2, z + 1, P.dbrown); v.box(-6, 1, -7, 6, 1.2, -6, P.crimson);
    for (const z of [-9, 8]) v.box(-12, 0, z, 12, 2, z + 1, P.brown); const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  estandarte: () => {   // estandarte morado con un león rampante sencillo, en su mástil
    const v = new Vox(); v.box(0, 0, 0, 1, 24, 1, P.dbrown); v.set(0, 24, 0, P.amber); v.box(1, 12, 0, 11, 23, 1, P.plum);
    for (const [x, y] of [[4, 14], [5, 15], [6, 15], [5, 16], [6, 16], [7, 16], [5, 17], [6, 17], [6, 18], [7, 19], [6, 20], [7, 20], [8, 21], [4, 16], [8, 17], [8, 15]]) v.set(x, y, 1, P.white);
    const w = new THREE.Group(); w.add(v.build({ centrar: false, jit: .02 })); return w; },
});

Object.assign(FABE, {
  // —— encuestas 1: la redacción de un periódico: mesas, pantallas y la gran pantalla de la encuesta ——
  redaccion: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.night); s.fog = new THREE.Fog(P.night, 120, 240);
    luces(s, { cielo: 0xeef4ff, suelo: 0x3a4466, amb: 1.4, sol: 0xffffff, int: 1.6, dir: [-20, 70, 60], sombra: 70 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 60, (x, y, z) => ((x >> 3) + (z >> 3)) % 2 ? P.slate : P.dslate); v.box(-70, 0, -52, 70, 60, -50, (x, y) => y % 12 === 0 ? P.slate : P.steel);
    for (let x = -66; x < 66; x += 12) v.box(x, 44, -50, x + 8, 56, -49, P.cyan); v.luz(P.cyan);   // ventanales con la ciudad
    for (const z of [-10, 12]) for (const x of [-36, -12, 12, 36]) { v.box(x - 8, 0, z, x + 8, 8, z + 6, P.dbrown); v.box(x - 9, 8, z - 1, x + 9, 9, z + 7, P.brown); v.box(x - 3, 9, z, x + 3, 14, z + 1, P.ink); v.box(x - 1, 9, z + 1, x + 1, 10, z + 3, P.ink); }
    s.add(v.build());
    const mon = []; for (const z of [-10, 12]) for (const x of [-36, -12, 12, 36]) { const p = pantalla(5, 4, 40, 32); p.m.position.set(x, 11.6, z + 1.1); s.add(p.m); mon.push(p); }
    const big = pantalla(44, 24, 352, 192); big.m.position.set(0, 30, -49); s.add(big.m); const cal = pantalla(14, 16, 112, 128); cal.m.position.set(46, 26, -49); s.add(cal.m);
    const cand = actor('candado', 1.1); s.add(cand); const per = actor('periodico', .8); per.position.set(-12, 10, 15); s.add(per);
    const Pp = new Bloques(40), H = new Bloques(60); s.add(Pp.im, H.im);
    const barras = (k, gris) => { const { g, cv, tex } = big; const kk = `${(k * 40) | 0}${gris}`; if (big._k === kk) return; big._k = kk; g.fillStyle = gris ? '#3a4466' : '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = gris ? '#8b9bb4' : '#181425'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText('ENCUESTA', cv.width / 2, 30);
      ['#0099db', '#feae34', '#63c74d', '#b55088', '#e43b44'].forEach((c, i) => { const hh = [.7, .55, .4, .3, .2][i] * 130 * k; g.fillStyle = gris ? '#5a6988' : c; g.fillRect(40 + i * 60, 180 - hh, 44, hh); }); tex.needsUpdate = true; };
    const gente = t => { Pp.ini(); [[-36, 18], [-12, -4], [12, 18], [36, -4], [24, 30]].forEach(([x, z], i) => persona(Pp, x + (i === 4 ? Math.sin(t * .6) * 20 : 0), 0, z, [P.navy, P.teal, P.plum, P.crimson, P.amber][i], { s: .9 })); Pp.fin(); };
    const dia = d => rotular(cal, ['NOV', d], ['#ffffff', '#181425'], '#e43b44', 34, { borde: '#ffffff' });
    const c = cam(46);
    return { s, c, upd(t) { gente(t); barras(1, false); cand.visible = false; H.ini(); H.fin(); dia('LUN 23'); mon.forEach((p, i) => rotular(p, [i % 2 ? '▮▮' : '▮'], '#2ce8f5', '#124e89', 14)); mira(c, [Math.sin(t * .1) * 5, 30, 96], [0, 22, -20], .1); },
      acc: {
        // la gráfica de la encuesta crece en la gran pantalla y un candado rojo cae encima: la pantalla se apaga en gris
        sellar(lt, dur, t) { const k = clamp(lt / 1, 0, 1), f = clamp((lt - 1.2) / .5, 0, 1); barras(ss(k), f >= 1); cand.visible = lt > 1.2; cand.position.set(0, lerp(70, 28, f * f), -45); cand.rotation.z = (1 - f) * .6 + (f >= 1 ? Math.sin((lt - 1.7) * 18) * Math.exp(-(lt - 1.7) * 5) * .2 : 0);
          const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 0, kc), lerp(30, 30, kc), lerp(100, 78, kc)], [0, 26, -40], .1); },
        // el calendario de la pared pasa sus hojas, que salen volando, hasta el domingo 29
        calendario(lt, dur, t) { barras(1, true); cand.visible = true; cand.position.set(0, 28, -45); const DIAS = ['LUN 23', 'MAR 24', 'MIÉ 25', 'JUE 26', 'VIE 27', 'SÁB 28', 'DOM 29'], n = Math.min(6, Math.floor(lt / (dur * .7) * 6.99)); dia(DIAS[n]);
          H.ini(); for (let i = 0; i < n; i++) { const u = clamp((lt - i * dur * .7 / 7) / 1.2, 0, 1); if (u < 1) H.pon(46 + u * 20 - i, 26 - u * 30, -48 + u * 30, 12, .3, 10, P.white, u * 5); } H.fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, 40, k), 34, lerp(90, 66, k)], [lerp(20, 44, k), 32, -48], .1); },
      } };
  },
  // —— encuestas 2: el colegio electoral en un gimnasio: canasta, mesas con urnas de cristal, cabinas y la tira de días ——
  colegio: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.umber); s.fog = new THREE.Fog(P.umber, 120, 240);
    luces(s, { cielo: 0xfff1d6, suelo: 0x733e39, amb: 1.5, sol: 0xfff1d6, int: 1.6, dir: [20, 70, 60], sombra: 70 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 60, (x, y, z) => (z % 5 === 0) ? P.brown : P.tan); for (let x = -60; x < 60; x++) { v.set(x, 0, 20, P.white); } v.box(-70, 0, -52, 70, 50, -50, (x, y) => y < 14 ? P.navy : P.sand);
    v.box(-2, 26, -50, 2, 40, -46, P.steel); v.box(-8, 30, -46, 8, 40, -45, P.white); v.box(-3, 30, -45, 3, 31, -40, P.orange);   // canasta
    for (const x of [-28, 0, 28]) { v.box(x - 10, 0, -8, x + 10, 8, 0, P.white); v.box(x - 11, 8, -9, x + 11, 9, 1, P.silver); }
    for (const x of [50, 58]) { v.box(x - 3, 0, -30, x + 3, 16, -24, P.steel); v.box(x - 3, 2, -24, x + 3, 15, -23, (X, y) => (X + y) % 3 ? P.navy : P.blue); }
    s.add(v.build());
    const vid = new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: .35, depthWrite: false }); const urnas = [-28, 0, 28].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 6, 6), vid); m.position.set(x, 12, -4); s.add(m); return m; });
    const tiras = ['MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'].map((d, i) => { const p = pantalla(9, 7, 72, 56); p.m.position.set(-27.5 + i * 11, 22, -49); s.add(p.m); return [p, d]; });
    const preg = pantalla(10, 8, 80, 64); s.add(preg.m); const panel = pantalla(26, 15, 208, 120); s.add(panel.m); const cand = actor('candado', .5); s.add(cand);
    const Pp = new Bloques(80), Pa = new Bloques(80); s.add(Pp.im, Pa.im);
    const dias = n => tiras.forEach(([p, d], i) => rotular(p, [d, i === 5 ? 'VOTO' : (i < n ? 'NO' : '')], '#ffffff', i === 5 ? '#3e8948' : (i < n ? '#e43b44' : '#5a6988'), 20, { borde: '#ffffff' }));
    const cola = (t, mueve) => { Pp.ini(); Pa.ini(); for (let i = 0; i < 9; i++) { const x = -28 + (i % 3) * 28, u = mueve ? ((t * .25 + i * .37) % 1) : (i / 9); const z = lerp(40, 3, u); persona(Pp, x + (i % 2 ? 2 : -2), 0, z, [P.navy, P.red, P.teal, P.plum, P.amber, P.green, P.pink, P.slate, P.dbrown][i], { s: .9 });
        if (mueve && u > .85) Pa.pon(x, lerp(14, 10, (u - .85) / .15), -4, 2, .2, 1.4, P.white); } Pp.fin(); Pa.fin(); };
    const grafico = (k, x) => { const { g, cv, tex } = panel; const kk = `${(k * 30) | 0}${x}`; if (panel._k === kk) return; panel._k = kk; g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height);
      ['#0099db', '#feae34', '#63c74d', '#b55088'].forEach((c, i) => { const hh = [.8, .6, .45, .3][(i + ((k * 3) | 0)) % 4] * 90 * Math.min(1, k * 2); g.fillStyle = c; g.fillRect(24 + i * 44, 110 - hh, 32, hh); });
      if (x) { g.strokeStyle = '#e43b44'; g.lineWidth = 12; g.beginPath(); g.moveTo(10, 10); g.lineTo(198, 110); g.moveTo(198, 10); g.lineTo(10, 110); g.stroke(); } tex.needsUpdate = true; };
    const c = cam(46);
    return { s, c, upd(t) { dias(0); cola(t, true); preg.m.visible = false; panel.m.visible = false; cand.visible = false; mira(c, [Math.sin(t * .1) * 5, 44, 110], [0, 10, 0], .05); },
      acc: {
        // el gimnasio vacío; sobre las urnas aparece un gran interrogante
        pregunta(lt, dur, t) { cola(t, false); Pp.ini(); Pp.fin(); preg.m.visible = true; preg.m.position.set(0, 24 + Math.sin(t * 2), -2); rotular(preg, [Math.floor(t * 2) % 2 ? '?' : '¿?'], '#ffffff', '#e43b44', 40, { borde: '#ffffff' });
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 0, k), lerp(46, 40, k), lerp(116, 96, k)], [0, 12, -6], .06); },
        // la tira de la pared: de martes a sábado las casillas se ponen en rojo una a una; el domingo, en verde
        cinco_dias(lt, dur, t) { cola(t, false); dias(Math.min(5, Math.floor(lt / (dur * .75) * 5) + 1)); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, 0, k), 26, lerp(60, 48, k)], [lerp(-14, 0, k), 22, -49], .08); },
        // un panel de encuesta se acerca a la fila de votantes, lo tacha una X roja y desaparece; la gente vota tranquila
        condicionar(lt, dur, t) { dias(5); cola(t, true); const k = ss(clamp(lt / 1.2, 0, 1)), x = lt > 1.5, out = clamp((lt - 2.2) / .6, 0, 1); panel.m.visible = out < 1; panel.m.position.set(0, lerp(50, 30, k) + out * 30, lerp(-40, 14, k)); grafico(clamp(lt / 1.5, 0, 1), x);
          mira(c, [6, 32, 116], [0, 24, 6], .1); },
        // una encuestadora pregunta en la calle, las barras crecen... y el candado cierra el gráfico: no se puede publicar
        encuestar(lt, dur, t) { dias(5); Pp.ini(); persona(Pp, -6 + Math.sin(lt) * 2, 0, 30, P.lime, { s: 1, movil: P.white }); for (let i = 0; i < 5; i++) persona(Pp, 2 + i * 4, 0, 26 + (i % 2) * 4, [P.navy, P.red, P.teal, P.plum, P.amber][i], { s: .9 }); Pp.fin(); Pa.ini(); Pa.fin();
          panel.m.visible = true; panel.m.position.set(4, 24, 24); grafico(clamp(lt / (dur * .5), .05, 1), false); cand.visible = lt > dur * .55; const f = clamp((lt - dur * .55) / .4, 0, 1); cand.position.set(4, lerp(50, 23, f * f), 25);
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 6, k), 28, lerp(116, 104, k)], [2, 20, 24], .1); },
      } };
  },
  // —— encuestas 3: un valle de Andorra: montañas, casas de piedra con pizarra, un puesto de fruta y el quiosco ——
  andorra: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xd8f6ff]); s.fog = new THREE.Fog(0xd8f6ff, 150, 340);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.5, sol: 0xfff1d6, int: 2.0, dir: [-30, 70, 60], sombra: 90 });
    const alt = (x, z) => { const d = Math.abs(x) - 26; return d > 0 ? Math.min(90, d * 1.2 + Math.sin(z * .08 + x * .03) * 6) : 0; };
    const v = new Vox(); for (let x = -100; x < 100; x++) for (let z = -200; z < 60; z++) { const zz = z < -60 ? 0 : 1; let H2 = Math.round(alt(x, z) + (z < -80 ? (-80 - z) * .6 : 0)); H2 = Math.max(0, H2);
      v.set(x, H2, z, H2 > 60 ? P.white : H2 > 30 ? (hsh(x, z, 2) > .5 ? P.steel : P.slate) : (H2 > 0 ? (hsh(x >> 2, 4, z >> 2) > .5 ? P.dgreen : P.green) : (Math.abs(x) < 4 ? P.slate : P.green))); if (H2 > 0) v.set(x, H2 - 1, z, P.dgreen); }
    const casa = (x, z) => { v.box(x, 0, z, x + 12, 10, z + 10, (X, Y, Z) => hsh(X, Y, Z) > .5 ? P.steel : P.silver); v.box(x + 4, 0, z + 10, x + 7, 6, z + 11, P.dbrown); v.box(x + 9, 5, z + 10, x + 11, 8, z + 11, P.amber); for (let k = 0; k < 5; k++) v.box(x - 1, 10 + k, z - 1 + k, x + 13, 11 + k, z + 11 - k, P.dslate); };
    casa(-22, -30); casa(10, -36); casa(-18, -60); casa(12, -66);
    v.box(-14, 0, 6, 14, 6, 12, P.dbrown); v.box(-15, 6, 5, 15, 7, 13, P.brown); for (let x = -15; x < 15; x++) v.box(x, 16, 4, x + 1, 17, 14, ((x + 15) >> 2) % 2 ? P.red : P.white); for (const x of [-15, 14]) v.box(x, 0, 12, x + 1, 16, 13, P.dbrown);   // puesto
    v.box(20, 0, 0, 30, 14, 8, P.dgreen); v.box(19, 14, -1, 31, 15, 9, P.lime); s.add(v.build());
    const san = Array.from({ length: 5 }, () => { const m = actor('sandia', .5); s.add(m); return m; }), nar = Array.from({ length: 8 }, () => { const m = actor('naranja', .5); s.add(m); return m; });
    const F = new Bloques(60); s.add(F.im); const per = actor('periodico', .9); s.add(per); const hoja = pantalla(16, 11, 192, 132); s.add(hoja.m);
    const c = cam(46);
    const pila = (k, t) => { F.ini(); const H = [5, 3, 4, 2]; const pos = [-10, -3.5, 3.5, 10];
      for (let i = 0; i < 5; i++) { const on = i < Math.round(H[0] * k); san[i].visible = on; san[i].position.set(pos[0], 9.5 + i * 3.6, 9); san[i].rotation.y = i; }
      for (let i = 0; i < 8; i++) { const col = i < 4 ? 1 : 2, j = i % 4, n = col === 1 ? H[1] : H[2]; const on = j < Math.round(n * k); nar[i].visible = on; nar[i].position.set(pos[col] + (col === 2 ? 0 : 0), 8.5 + j * 2.8, 9); }
      for (let j = 0; j < Math.round(H[3] * k); j++) F.pon(pos[3], 8.5 + j * 2.6, 9, 2.4, 2.4, 2.4, P.yellow); F.fin(); };
    const papel = () => { const { g, cv, tex } = hoja; if (hoja._k) return; hoja._k = 1; g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#181425'; g.fillRect(0, 0, cv.width, 26); g.fillStyle = '#ffffff'; g.font = 'bold 20px monospace'; g.textAlign = 'center'; g.fillText('MERCADO', cv.width / 2, 19);
      [['#265c42', 4], ['#f77622', 3], ['#f77622', 3.6], ['#fee761', 2]].forEach(([c, h], i) => { for (let k = 0; k < h; k++) { g.fillStyle = c; g.beginPath(); g.arc(40 + i * 38, 118 - k * 20, 9, 0, 6.3); g.fill(); } }); tex.needsUpdate = true; };
    return { s, c, upd(t) { pila(1, t); per.position.set(25, 15.6, 4); per.rotation.y = Math.sin(t * .5) * .2; hoja.m.visible = false; mira(c, [Math.sin(t * .1) * 6, 30, 76], [0, 16, -10], .1); },
      acc: {
        // en el puesto, las frutas se apilan como las barras de una encuesta; en el quiosco, el periódico sale con su «gráfica» de frutas
        frutas(lt, dur, t) { const k = clamp(lt / (dur * .55), 0, 1); pila(k, t); papel(); const f = ss(clamp((lt - dur * .45) / .8, 0, 1)); hoja.m.visible = f > 0; hoja.m.position.set(lerp(25, 0, f), lerp(16, 30, f), lerp(4, 10, f)); hoja.m.scale.setScalar(Math.max(.05, f));
          const kc = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 2, kc), lerp(24, 28, kc), lerp(66, 84, kc)], [0, lerp(16, 24, kc), 6], .1); },
      } };
  },
});

Object.assign(FABE, {
  // —— Reino de León 1: estadio de día, grada blanca, el banquillo y el letrero de la tribuna ——
  reino: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xd8f6ff]); s.fog = new THREE.Fog(0xd8f6ff, 150, 320);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x3e8948, amb: 1.5, sol: 0xfff1d6, int: 1.9, dir: [-30, 80, 50], sombra: 90 });
    const zg = -30, v = new Vox(); cesped(v, -64, 64, -40, 70, zg);
    for (let k = 0; k < 10; k++) { v.box(-80, k * 2.5, -44 - k * 3, 80, k * 2.5 + 2.5, -41 - k * 3, k % 3 === 2 ? P.red : P.white); for (const sx of [-1, 1]) v.box(sx > 0 ? 66 + k * 3 : -69 - k * 3, k * 2.5, -44, sx > 0 ? 69 + k * 3 : -66 - k * 3, k * 2.5 + 2.5, 80, k % 3 === 2 ? P.red : P.silver); }
    v.box(-80, 25, -75, 80, 27, -40, P.slate); for (let x = -78; x < 80; x += 12) v.box(x, 0, -76, x + 1, 25, -75, P.steel);   // cubierta de la tribuna
    v.box(-12, 0, 14, 12, 1, 22, P.slate); v.box(-12, 1, 21, 12, 7, 22, P.navy); v.box(-13, 7, 13, 13, 8, 23, P.cyan);   // banquillo con techo
    for (let x = -10; x < 11; x += 3) v.box(x, 1, 18, x + 2, 3, 20, P.red); s.add(v.build());
    const por = new Vox(); for (const x of [-8, 7]) por.box(x, 0, 0, x + 1, 5, 1, P.white); por.box(-8, 5, 0, 8, 6, 1, P.white); for (let x = -7; x < 7; x++) for (let y = 0; y < 5; y++) if ((x + y) % 2 === 0) por.set(x, y, -4, P.silver); const gp = por.build({ jit: .02 }); gp.position.set(0, 0, zg); s.add(gp);
    const bal = new Bloques(4), G = new Bloques(1200), Pp = new Bloques(60); s.add(bal.im, G.im, Pp.im);
    const marc = pantalla(30, 11, 240, 88); marc.m.position.set(40, 34, -52); s.add(marc.m); const letr = pantalla(38, 4.75, 448, 56); letr.m.position.set(0, 30.5, -40.2); s.add(letr.m);
    const COLS = [P.white, P.white, P.white, P.silver, P.red, P.skin, P.navy];
    const grada = (t, salto) => { G.ini(); for (let k = 0; k < 10; k++) for (let x = -78; x < 78; x += 2.4) { const j = salto ? Math.abs(Math.sin(t * 9 + x * .7 + k)) * 1.2 : 0; G.pon(x, k * 2.5 + 3 + j, -42.5 - k * 3, 1.4, 1.6, 1.2, COLS[(hsh(x * 10 | 0, k, 1) * COLS.length) | 0]); } G.fin(); };
    const score = a => rotular(marc, [`CYD ${a}-0 ZAM`], '#ffffff', '#181425', 30, { borde: '#fee761' });
    const balon = (x, y, z) => { bal.ini(); bal.pon(x, y, z, 2, 2, 2, P.white); bal.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { grada(t, false); score(2); balon(0, .7, zg + 30); Pp.ini(); persona(Pp, 0, 1, 18, P.ink, { s: .6 }); Pp.fin(); rotular(letr, ['REINO DE LEÓN'], '#fee761', '#a22633', 40, { borde: '#ffffff' }); mira(c, [Math.sin(t * .1) * 4, 18, 50], [0, 6, zg], .08); },
      acc: {
        // dos goles seguidos: el balón entra, la red tiembla, la grada salta y el marcador pasa a 1-0 y a 2-0
        goles(lt, dur, t) { const g1 = clamp((lt - .3) / .7, 0, 1), g2 = clamp((lt - 1.9) / .7, 0, 1), n = (g1 >= 1 ? 1 : 0) + (g2 >= 1 ? 1 : 0); grada(t, n > 0 && (lt < 1.7 || lt > 2.6)); score(n);
          const f = g2 > 0 ? g2 : g1, sx = g2 > 0 ? 8 : -9, ex = g2 > 0 ? -5 : 5; balon(lerp(sx, ex, f), lerp(.7, 3.5, f) + Math.sin(f * Math.PI) * 2, lerp(zg + 24, zg - 2, f));
          Pp.ini(); persona(Pp, lerp(0, g2 > 0 ? -5 : 5, ss(f)), 0, zg + 1, P.lime, { s: .58, ag: f * .4 }); persona(Pp, sx - 1, 0, zg + 26, P.white, { s: .58 }); persona(Pp, -3, 0, zg + 12, P.red, { s: .58 }); persona(Pp, 6, 0, zg + 15, P.red, { s: .58 });
          if (n) for (let i = 0; i < 3; i++) persona(Pp, sx - 3 + i * 2.5, Math.abs(Math.sin(t * 8 + i)) * 1.5, zg + 22 - i, P.white, { s: .58 }); Pp.fin();
          mira(c, [lerp(-6, 6, ss(clamp(lt / dur, 0, 1))), 13, zg + 42], [0, 4, zg + 2], .04); },
        // en el banquillo, el nuevo entrenador salta y los suplentes se levantan a celebrarlo
        banquillo(lt, dur, t) { grada(t, true); score(2); balon(30, .7, -10); Pp.ini(); persona(Pp, 0, 1 + Math.abs(Math.sin(t * 7)) * 1.6, 25, P.ink, { s: .7, pelo: P.dslate }); for (let i = 0; i < 6; i++) persona(Pp, -9 + i * 3.6, 1 + (lt > .8 ? Math.abs(Math.sin(t * 8 + i)) : 0), 19, P.white, { s: .6, ag: lt > .8 ? 0 : .4 }); Pp.fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(26, 14, k), lerp(16, 15, k), lerp(84, 76, k)], [0, 6, 18], .06); },
        // la cámara sube por la grada hasta el letrero de la tribuna: REINO DE LEÓN, que destella
        letrero(lt, dur, t) { grada(t, false); score(2); const fl = Math.floor(t * 4) % 2; rotular(letr, ['REINO DE LEÓN'], fl ? '#fee761' : '#ffffff', '#a22633', 40, { borde: '#fee761' });
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(14, 26, k), lerp(40, 52, k)], [0, lerp(8, 27, k), lerp(zg, -40, k)], .06); },
      } };
  },
  // —— Reino de León 2: la ciudad amurallada de León hacia el año 910, con estandartes; al fondo, Zamora junto a su río ——
  corte: () => {
    const s = new THREE.Scene(); s.background = cielo([0x7fc8ff, 0xfee0b0, 0xf6a070]); s.fog = new THREE.Fog(0xfee0b0, 200, 520);
    luces(s, { cielo: 0xfff1d6, suelo: 0x3e8948, amb: 1.4, sol: 0xffd8a0, int: 1.9, dir: [-60, 50, 40], sombra: 100 });
    const v = new Vox(); for (let x = -120; x < 120; x++) for (let z = -330; z < 70; z++) { const rio = Math.abs(z + 250 + Math.sin(x * .05) * 8) < 5; v.set(x, -1, z, rio ? P.blue : (hsh(x >> 3, 2, z >> 3) > .6 ? 0xc8b46a : (hsh(x >> 2, 3, z >> 2) > .5 ? P.green : 0x7a9a3a))); }
    const muralla = (cx, cz, r, hh) => { for (let a = 0; a < 64; a++) { const an = a / 64 * 6.283, x = Math.round(cx + Math.cos(an) * r), z = Math.round(cz + Math.sin(an) * r * .8); v.box(x, 0, z, x + 2, hh, z + 2, (X, Y) => Y === hh - 1 && (X + z) % 2 ? P.sand : P.tan); if (a % 8 === 0) v.cyl(x, z, 0, hh + 3, 2.5, P.sand); }
      for (let i = 0; i < 26; i++) { const an = hsh(i, cx, 1) * 6.283, d = hsh(i, cx, 2) * r * .75, x = Math.round(cx + Math.cos(an) * d), z = Math.round(cz + Math.sin(an) * d * .8); v.box(x, 0, z, x + 5, 5, z + 5, P.white); v.box(x, 5, z, x + 5, 6, z + 5, P.red); } };
    muralla(0, -20, 34, 9); v.box(-8, 0, -30, 8, 18, -16, P.sand); v.box(-9, 18, -31, 9, 19, -15, P.tan); for (const [x, z] of [[-8, -30], [6, -30], [-8, -18], [6, -18]]) v.box(x, 18, z, x + 2, 24, z + 2, P.sand);   // palacio
    muralla(-40, -250, 22, 7); s.add(v.build());
    const cor = actor('corona', 1.4); s.add(cor); const est = [[-16, -14], [16, -14], [-30, -2], [30, -2]].map(([x, z]) => { const m = actor('estandarte', 1); m.position.set(x, 0, z); s.add(m); return m; });
    const T = new Bloques(500, true); s.add(T.im); const lb = ['LEÓN', 'ZAMORA'].map(n => { const p = pantalla(52, 14, 208, 56); rotular(p, [n], '#ffffff', '#68386c', 34, { borde: '#fee761' }); s.add(p.m); return p; });
    const c = cam(46);
    return { s, c, upd(t) { cor.position.set(0, 40 + Math.sin(t * 1.5), -22); cor.rotation.y = t * .6; est.forEach(m => m.position.y = 0); T.ini(); T.fin(); lb.forEach(p => p.m.visible = false); mira(c, [Math.sin(t * .1) * 6, 50, 90], [0, 12, -22], .1); },
      acc: {
        // la corona baja del cielo y se posa sobre el palacio de León; los estandartes morados suben en sus mástiles
        capital(lt, dur, t) { const f = ss(clamp(lt / (dur * .6), 0, 1)); cor.position.set(0, lerp(90, 30, f) + Math.sin(t * 1.5) * .6, -22); cor.rotation.y = t * .8; est.forEach((m, i) => m.position.y = lerp(-26, 0, ss(clamp((lt - .3 - i * .25) / .8, 0, 1))));
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-20, 6, k), lerp(50, 62, k), lerp(116, 126, k)], [0, lerp(22, 20, k), -22], .1); },
        // la cámara sube: el reino se pinta de morado desde León hasta Zamora, junto a su río
        mapa(lt, dur, t) { cor.position.set(0, 34, -22); cor.rotation.y = t * .8; const k = ss(clamp(lt / (dur * .8), 0, 1)); T.ini(); for (let i = 0; i < 26; i++) { const u = clamp(k * 26 - i, 0, 1); if (u <= 0) continue; const z = -20 - i * 9, x = lerp(0, -40, i / 26); T.pon(x, .2, z, 30 * u + 10, .2, 10, P.plum); } T.fin();
          lb[0].m.visible = true; lb[0].m.position.set(0, 46, -10); lb[1].m.visible = k > .6; lb[1].m.position.set(-40, 40, -236); lb.forEach(p => p.m.lookAt(c.position));
          mira(c, [lerp(10, 0, k), lerp(70, 200, k), lerp(70, 60, k)], [lerp(0, -20, k), 0, lerp(-30, -130, k)], .06); },
      } };
  },
  // —— Reino de León 3: las Cortes de 1188 en una sala románica: el rey, los obispos, los nobles y los ciudadanos ——
  cortes: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.umber); s.fog = new THREE.Fog(P.umber, 110, 220);
    luces(s, { cielo: 0xffe8c8, suelo: 0x733e39, amb: 1.3, sol: 0xffd8a0, int: 1.7, dir: [30, 60, 60], sombra: 70 });
    const v = new Vox(); v.box(-50, -1, -50, 50, 0, 60, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? P.tan : P.sand); v.box(-50, 0, -52, 50, 50, -50, P.sand);
    for (const x of [-40, -20, 0, 20, 40]) { if (x) v.box(x - 2, 0, -50, x + 2, 26, -46, P.tan); }
    for (let x = -40; x < 40; x++) { const m = ((x + 40) % 20) - 10; const y = 26 + Math.round(Math.sqrt(Math.max(0, 100 - m * m))); v.box(x, y, -50, x + 1, y + 2, -46, (x % 2) ? P.red : P.amber); v.box(x, y + 2, -50, x + 1, 50, -49, P.sand); }
    for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) v.box(sd > 0 ? 10 + k * 5 : -13 - k * 5, 0, -20, sd > 0 ? 13 + k * 5 : -10 - k * 5, 3 + k, 30, P.dbrown);   // bancos
    v.box(-8, 0, -46, 8, 3, -36, P.crimson); v.box(-4, 3, -44, 4, 15, -40, P.amber); v.box(-5, 3, -41, 5, 6, -38, P.amber); v.luz(P.amber);   // trono
    v.box(-6, 0, -4, 6, 7, 6, P.dbrown); v.box(-7, 7, -5, 7, 8, 7, P.brown); s.add(v.build());
    const rey = new Bloques(4), Pp = new Bloques(120); s.add(rey.im, Pp.im); const cor = actor('corona', .32); s.add(cor); const per = actor('pergamino', .7); s.add(per);
    for (const [x, z] of [[-30, -40], [30, -40]]) { const m = actor('estandarte', 1.1); m.position.set(x, 0, z); s.add(m); }
    const lamp = new THREE.PointLight(0xfeae34, 50, 60, 1.4); lamp.position.set(0, 30, 0); s.add(lamp);
    const sentados = k => { Pp.ini(); const grupos = [[-1, P.white, P.ink], [-1, P.crimson, P.dbrown], [1, P.plum, P.amber], [1, P.green, P.dbrown], [1, P.brown, P.ink], [-1, P.navy, P.dbrown]];
      grupos.forEach(([sd, ropa, pelo], gi) => { const fila = gi % 3; for (let i = 0; i < 6; i++) { const u = clamp(k * 1.6 - (gi * 6 + i) / 36, 0, 1); if (u <= 0) continue; const xf = sd * (11.5 + fila * 5), zf = -16 + i * 7.5; persona(Pp, xf, lerp(0, 3 + fila, u), lerp(56, zf, u), ropa, { s: .8, pelo, ag: u >= 1 ? .3 : 0 }); } }); Pp.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { rey.ini(); rey.pon(0, 7.5, -41, 3, 6, 2, P.plum); rey.pon(0, 11.6, -41, 2.4, 2.4, 2.2, P.skin); rey.pon(0, 13, -41.2, 2.5, 1, 2.3, P.white); rey.fin(); cor.position.set(0, 14.5, -41); cor.rotation.y = t * .5;
        sentados(1); per.position.set(0, 8.8, 1); per.scale.set(.7, .7, .7); mira(c, [Math.sin(t * .1) * 4, 30, 80], [0, 12, -16], .1); },
      acc: {
        // entran los representantes y se sientan en los bancos; sobre la mesa se desenrolla el pergamino de los decretos
        cortes(lt, dur, t) { sentados(clamp(lt / (dur * .7), 0, 1)); const f = ss(clamp((lt - dur * .3) / 1, 0, 1)); per.scale.set(.7 * Math.max(.05, f), .7, .7);
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 4, k), lerp(32, 26, k), lerp(90, 60, k)], [0, lerp(12, 10, k), lerp(-16, -10, k)], .1); },
      } };
  },
});

// ———————— 24/11/2026: el A350 de fibra de carbono (Air Europa), los Mundiales femeninos de 2031 y 2035 y los tres 1-0 de España ————————
// trocea un Vox en n rodajas por x (para cambiar el avión de metal a carbono pieza a pieza): hijos 'r0'…'r(n-1)'
function rodajas(v, n, x0, x1, o = {}) { const parts = Array.from({ length: n }, () => new Vox());
  for (const [k, c] of v.m) { const x = +k.split(',')[0], i = clamp(Math.floor((x - x0) / (x1 - x0) * n), 0, n - 1); parts[i].m.set(k, c); }
  const w = new THREE.Group(); parts.forEach((p, i) => { v.glow.forEach(c => p.glow.add(c)); const g = p.build({ jit: o.jit ?? .05 }); g.name = 'r' + i; w.add(g); }); return w; }
// A350: fuselaje ancho, alas en flecha con winglets curvados, dos motores grandes, tren de aterrizaje. Morro hacia +x; el eje del fuselaje en y = 0
function a350v(tipo) {   // tipo: 'metal' (blanco), 'carbono' (piel de fibra) o 'viejo' (aluminio pulido, sin winglets, generación anterior)
  const v = new Vox(), CAR = (x, y, z) => ((x + y + z) & 1) ? 0x22222e : 0x3a3a4a;
  const piel = tipo === 'carbono' ? CAR : tipo === 'viejo' ? ((x, y, z) => (x % 4 === 0 ? P.steel : P.silver)) : (() => P.white);
  const ala = tipo === 'carbono' ? CAR : tipo === 'viejo' ? (() => P.steel) : (() => P.silver);
  for (let x = -24; x <= 24; x++) { const r = x > 17 ? 3.3 - (x - 17) * .38 : x < -12 ? 3.3 - (-12 - x) * .2 : 3.3, cy = x < -12 ? (-12 - x) * .16 : 0;
    for (let y = -4; y <= 6; y++) for (let z = -4; z <= 4; z++) { const dy = y - cy; if (dy * dy + z * z <= r * r + .5) v.set(x, y, z, x > 21 ? (tipo === 'carbono' ? P.silver : piel(x, y, z)) : piel(x, y, z)); } }
  for (let x = -14; x <= 17; x += 2) for (const z of [-3, 3]) v.set(x, 1, z, P.navy);   // ventanillas
  for (const z of [-2, -1, 1, 2]) v.set(21, 1, z, P.ink); v.set(21, 1, 0, P.ink);   // cabina
  if (tipo !== 'carbono') for (let x = -18; x <= 20; x++) for (const z of [-3, 3]) v.set(x, -2, z, tipo === 'viejo' ? P.slate : P.navy);   // franja
  for (const sd of [-1, 1]) { for (let a = 3; a <= 26; a++) { const le = 6 - (a - 3) * .55, ch = Math.max(3, 10 - (a - 3) * .28), y = -1 + Math.round((a - 3) * .09);
      for (let x = Math.round(le - ch); x <= Math.round(le); x++) v.set(x, y, sd * a, x >= Math.round(le) - 0 && tipo === 'carbono' ? P.silver : ala(x, y, sd * a)); }
    if (tipo !== 'viejo') { const xt = Math.round(6 - 23 * .55); for (let k = 1; k <= 4; k++) v.box(xt - 3 + k, 1 + k - 1, sd * (26 + (k < 2 ? 1 : 1)), xt - 1 + k, 2 + k - 1, sd * (26 + 1) + 1, tipo === 'carbono' ? 0x22222e : P.navy); }
    v.set(Math.round(6 - 23 * .55), 1, sd * 26, sd > 0 ? P.lime : P.red);
    const ex = 4, ez = sd * 9; for (let x = ex - 3; x <= ex + 4; x++) for (let y = -6; y <= -2; y++) for (let z = ez - 2; z <= ez + 2; z++) if ((y + 4) ** 2 + (z - ez) ** 2 <= 4.6) v.set(x, y, z, x === ex + 4 && (y + 4) ** 2 + (z - ez) ** 2 <= 1.5 ? P.ink : x === ex + 4 ? P.slate : P.silver);   // motor
    for (let a = 2; a <= 10; a++) { const le = -17 - (a - 2) * .5; for (let x = Math.round(le - 4 + a * .2); x <= Math.round(le); x++) v.set(x, 2 + Math.round(a * .05), sd * a, ala(x, 2, sd * a)); } }
  for (let y = 3; y <= 14; y++) { const le = -15 - (y - 3) * .62, ch = 7 - (y - 3) * .3; for (let x = Math.round(le - ch); x <= Math.round(le); x++) v.set(x, y, 0, tipo === 'carbono' ? CAR(x, y, 0) : tipo === 'viejo' ? P.steel : (y > 9 ? P.cyan : P.navy)); }
  for (const [x, z] of [[19, 0], [2, -3], [2, 3]]) { v.box(x, -6, z, x + 1, -3, z + 1, P.ink); v.box(x - 1, -7, z, x + 1, -6, z + 1, P.dslate); }   // tren
  v.luz(P.lime, P.red); return v;
}
// fuegos artificiales: n cohetes que suben y estallan en bolas de cubos (ciclo de per segundos)
function fuegos(B, t, x0, x1, y0, y1, z, cols, n = 5, per = 2.6) { for (let i = 0; i < n; i++) { const ph = ((t + i * per / n) % per) / per, x = lerp(x0, x1, hsh(i, Math.floor((t + i * per / n) / per), 3)), hy = lerp(y0, y1, hsh(i, 7, Math.floor((t + i * per / n) / per)));
  const col = cols[(i + Math.floor((t + i * per / n) / per)) % cols.length];
  if (ph < .3) { B.pon(x, lerp(y0 - 20, hy, ph / .3), z, .8, 2, .8, P.amber); continue; }
  const e = (ph - .3) / .7, r = 3 + e * 12, s = 1.6 * (1 - e) + .2; for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283, b = (hsh(k, i, 9) - .5) * 2.2; B.pon(x + Math.cos(a) * Math.cos(b) * r, hy + Math.sin(b) * r - e * e * 6, z + Math.sin(a) * Math.cos(b) * r, s, s, s, col); } } }
// bandera en un mástil con tres franjas que ondean (en un Bloques)
function banderaB(B, x, y, z, cols, t, s = 1, vert = false) { B.pon(x, y + 4 * s, z, .35 * s, 8 * s, .35 * s, P.silver);
  for (let k = 0; k < 6; k++) { const ond = Math.sin(t * 6 + k * .9 + x) * .35 * s * (k / 6); for (let f = 0; f < 3; f++) { const c = cols[vert ? (k * 3 / 6 | 0) : f];
    B.pon(x + .5 * s + k * .55 * s, y + 7.4 * s - f * .8 * s, z + ond, .56 * s, .8 * s, .25 * s, c); } } }
Object.assign(FAB, {
  // —— el A350 ——
  a350: () => rodajas(a350v('metal'), 8, -26, 26),        // de metal (blanco con franja y cola azules)
  a350c: () => rodajas(a350v('carbono'), 8, -26, 26),     // la misma silueta con la piel de fibra de carbono (morro, bordes y motores de metal)
  avion_viejo: () => rodajas(a350v('viejo'), 1, -26, 26), // la generación anterior: aluminio pulido, sin winglets
  bobina: () => {   // bobina de fibra de carbono: discos de acero y el hilo negro enrollado; eje horizontal (gira el hijo 'giro')
    const v = new Vox(); v.cyl(0, 0, -6, -5, 7, P.silver); v.cyl(0, 0, 5, 6, 7, P.silver); v.cyl(0, 0, -5, 5, 5, (x, y, z) => (y & 1) ? 0x22222e : 0x3a3a4a); v.cyl(0, 0, -7, 7, 1, P.steel);
    const g = v.build({ jit: .03 }); g.rotation.z = Math.PI / 2; const piv = new THREE.Group(); piv.add(g); piv.name = 'giro'; const w = new THREE.Group(); w.add(piv); return w; },
  pesa: () => {   // pesa de latón de balanza antigua, con asa
    const v = new Vox(); v.cyl(0, 0, 0, 2, 4, P.amber); v.cyl(0, 0, 2, 6, 3, (x, y) => y === 4 ? P.orange : P.amber); v.cyl(0, 0, 6, 7, 2, P.orange); v.box(-2, 7, 0, 3, 8, 1, P.dbrown); v.box(-2, 8, 0, -1, 10, 1, P.dbrown); v.box(2, 8, 0, 3, 10, 1, P.dbrown); v.box(-2, 10, 0, 3, 11, 1, P.dbrown);
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  // —— los Mundiales femeninos ——
  estadio_mini: () => {   // estadio en miniatura para el mapa: cuenco blanco, césped y cuatro focos que brillan
    const v = new Vox(); for (let x = -6; x <= 6; x++) for (let z = -5; z <= 5; z++) { const d = (x / 6) ** 2 + (z / 5) ** 2; if (d <= 1.05) v.box(x, 0, z, x + 1, d > .5 ? 1 + Math.round((d - .5) * 6) : 1, z + 1, d > .5 ? ((x + z) & 1 ? P.white : P.silver) : P.green); }
    for (const [x, z] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) { v.box(x, 0, z, x + 1, 7, z + 1, P.steel); v.set(x, 7, z, P.yellow); } v.luz(P.yellow); const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  papel_picado: () => {   // guirnalda de papel picado: banderitas de colores con agujeros, colgadas de un cordel
    const v = new Vox(); v.box(-15, 8, 0, 16, 9, 1, P.ink); const cs = [P.pink, P.lime, P.yellow, P.cyan, P.orange, P.rose];
    for (let k = 0; k < 6; k++) { const x0 = -15 + k * 5 + 1; for (let x = x0; x < x0 + 4; x++) for (let y = 2; y < 8; y++) if (!((x - x0 === 1 || x - x0 === 2) && (y === 4 || y === 6)) && !(y === 2 && (x - x0) % 2)) v.set(x, y, 0, cs[k]); }
    const w = new THREE.Group(); w.add(v.build({ jit: .02, centrar: true })); return w; },
  cohete: () => {   // cohete de fuegos artificiales: tubo a rayas, cono y mecha encendida
    const v = new Vox(); v.cyl(0, 0, 0, 8, 1.4, (x, y) => y % 3 === 0 ? P.white : P.red); v.cyl(0, 0, 8, 9, 1, P.amber); v.set(0, 9, 0, P.amber); v.box(0, -6, 0, 1, 0, 1, P.brown); v.set(0, -7, 0, P.yellow); v.luz(P.yellow);
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  // —— los tres 1-0 ——
  copa: () => {   // copa dorada genérica: peana verde, pie, cáliz y dos asas
    const v = new Vox(); v.cyl(0, 0, 0, 2, 4, P.dgreen); v.cyl(0, 0, 2, 3, 4, P.green); v.cyl(0, 0, 3, 5, 3, P.amber); v.cyl(0, 0, 5, 9, 1.4, P.yellow);
    for (let y = 9; y <= 17; y++) v.cyl(0, 0, y, y + 1, 2 + (y - 9) * .5, (x, yy, z) => (x * x + z * z) > (1 + (y - 9) * .5) ** 2 || y === 9 ? ((x + yy) % 4 === 0 ? P.amber : P.yellow) : undefined);
    for (const [k, c] of [...v.m]) if (c === undefined) v.m.delete(k);
    for (const sd of [-1, 1]) for (let y = 11; y <= 16; y++) { const x = sd * (4 + Math.round(Math.sin((y - 11) / 5 * Math.PI) * 2.4) + 2); v.set(x, y, 0, P.amber); }
    v.luz(); const w = new THREE.Group(); w.add(v.build({ jit: .05, centrar: true })); return w; },
  copa_euro: () => {   // copa plateada genérica de campeón continental: base negra, cuerpo alto y asas finas
    const v = new Vox(); v.cyl(0, 0, 0, 3, 4, P.ink); v.cyl(0, 0, 3, 4, 3, P.steel);
    for (let y = 4; y <= 22; y++) { const r = y < 8 ? 1.2 : y < 18 ? 1.6 + (y - 8) * .2 : 3.6; v.cyl(0, 0, y, y + 1, r, (x, yy) => (yy % 5 === 0 ? P.steel : P.white)); }
    for (const sd of [-1, 1]) { for (let y = 10; y <= 21; y++) v.set(sd * (4 + (y > 12 && y < 20 ? 2 : 1)), y, 0, P.silver); for (const y of [10, 21]) for (let a = 2; a <= 5; a++) v.set(sd * a, y, 0, P.silver); }
    const w = new THREE.Group(); w.add(v.build({ jit: .05, centrar: true })); return w; },
  foco: () => {   // torre de focos de estadio: mástil de celosía y panel de focos encendidos
    const v = new Vox(); for (let y = 0; y < 46; y++) { v.set(0, y, 0, P.steel); v.set(2, y, 0, P.steel); if (y % 4 === 0) v.box(0, y, 0, 3, y + 1, 1, P.slate); }
    v.box(-4, 46, -1, 7, 54, 1, P.dslate); for (let x = -3; x < 7; x += 2) for (let y = 47; y < 54; y += 2) v.set(x, y, 1, P.white); v.luz(P.white);
    const w = new THREE.Group(); w.add(v.build({ jit: .02 })); return w; },
});
Object.assign(FABE, {
  // —— A350 1: Barajas por la mañana: la T4 con su techo ondulado y pilares de colores, la pista y los A350 en las pasarelas ——
  barajas: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8ff, 0xdff4ff]); s.fog = new THREE.Fog(0xdff4ff, 180, 420);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x5a6988, amb: 1.45, sol: 0xfff1d6, int: 2.1, dir: [-40, 80, 60], sombra: 120 });
    const v = new Vox();
    for (let x = -170; x < 170; x++) for (let z = -110; z < 170; z++) { let c;
      if (z >= 18 && z < 38) c = (z === 27 && (x >> 2) % 3 === 0) ? P.white : (z === 18 || z === 37) ? P.silver : P.dslate;   // pista
      else if (z >= -34 && z < 10) c = (z === 2 && (x & 3) < 2) ? P.yellow : P.slate;   // plataforma y calle de rodaje
      else if (z < -64) c = hsh(x >> 3, 1, z >> 3) > .5 ? 0x8fae5a : 0xa9b86a; else c = hsh(x >> 2, 2, z >> 2) > .5 ? P.green : 0x4a9a52; v.set(x, -1, z, c); }
    v.box(-100, 0, -62, 100, 10, -36, (x, y, z) => z === -36 ? (y % 3 === 0 ? P.silver : (hsh(x, y, 5) > .85 ? P.white : P.cyan)) : P.silver);   // terminal acristalada
    const TC = [P.navy, P.blue, P.cyan, P.lime, P.yellow, P.amber, P.orange, P.red];
    for (let x = -104; x < 104; x++) { const y = 12 + Math.round(Math.sin(x * .09) * 2); v.box(x, y, -66, x + 1, y + 1, -28, (X, Y, Z) => (Z === -28 || Z === -66) ? P.steel : ((X + Z) % 7 === 0 ? P.silver : P.white)); }
    for (let x = -100; x <= 100; x += 8) { const y = 12 + Math.round(Math.sin(x * .09) * 2), c = TC[clamp(Math.floor((x + 100) / 201 * TC.length), 0, TC.length - 1)]; v.box(x, 0, -30, x + 1, y, -29, c); v.box(x - 1, y - 1, -31, x + 2, y, -28, c); }
    for (const gx of [-64, -22, 22, 64]) { v.box(gx - 1, 4, -36, gx + 2, 7, -24, P.silver); v.box(gx - 1, 0, -26, gx + 2, 4, -25, P.steel); }   // pasarelas
    v.cyl(130, -50, 0, 34, 3, (x, y) => y % 6 === 0 ? P.steel : P.silver); v.cyl(130, -50, 34, 39, 6, (x, y, z) => (Math.abs(x) + Math.abs(z)) % 3 === 0 ? P.dslate : P.cyan); v.cyl(130, -50, 39, 40, 7, P.dslate); v.set(130, 41, -50, P.red);
    for (let x = -170; x < 170; x += 3) { const h = 6 + Math.round(Math.abs(Math.sin(x * .03)) * 14); v.box(x, 0, -110, x + 3, h, -104, hsh(x, 8, 1) > .5 ? 0x8fa0b8 : 0xa3b4c8); }   // sierra al fondo
    v.luz(P.red); s.add(v.build());
    const yo = 5.6, avi = actor('a350', 1); s.add(avi);
    const fila = [0, 1, 2, 3, 4].map(() => { const m = actor('a350', 1); s.add(m); return m; });
    const gates = [-64, 22, 64].map(gx => { const m = actor('a350', 1); m.position.set(gx, yo, -6); m.rotation.y = Math.PI / 2; s.add(m); return m; });
    const B = new Bloques(200, true); s.add(B.im);
    const c = cam(46);
    const estela = (x, y, z) => { B.ini(); for (let k = 1; k < 14; k++) B.pon(x - 22 - k * 3, y - 1, z + (k & 1 ? 9 : -9), 2.6, .8 + k * .05, .8 + k * .05, 0xffffff); B.fin(); };
    return { s, c, upd(t) { avi.position.set(-40, yo, 27); avi.rotation.set(0, 0, 0); fila.forEach(m => m.visible = false); B.ini(); B.fin();
        mira(c, [Math.sin(t * .1) * 6 + 20, 16, 136], [-46, 8, 26], .03); },
      acc: {
        // el A350 acelera por la pista, levanta el morro y despega hacia la cámara
        despega(lt, dur, t) { const k = clamp(lt / dur, 0, 1), x = -70 + 150 * k * k * .85 + 20 * k, up = ss(clamp((k - .5) / .3, 0, 1)), h = Math.max(0, k - .62) ** 2 * 120;
          avi.position.set(x, yo + h, 27); avi.rotation.set(0, 0, .2 * up); if (h > 1) estela(x, yo + h, 27); else { B.ini(); B.fin(); }
          mira(c, [x + 66, 16 + h * .6, 136], [x - 4, yo + h * .8 + 3, 26], .03); },
        // fila de A350 rodando hacia las pasarelas de la T4; detrás, más aviones que vienen
        flota(lt, dur, t) { avi.position.set(0, -50, 0); const k = clamp(lt / dur, 0, 1);
          fila.forEach((m, i) => { m.visible = true; m.position.set(120 - k * 70 + i * 58, yo, 2); m.rotation.y = Math.PI; });
          mira(c, [lerp(205, 185, k), lerp(46, 40, k), 40], [lerp(60, 40, k), 4, 0], .05); },
      } };
  },
  // —— A350 2: el taller de materiales compuestos: hangar con el A350 al fondo, la bobina de fibra, la báscula, la prensa y el panel por capas ——
  taller: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x262b44); s.fog = new THREE.Fog(0x262b44, 160, 300);
    luces(s, { cielo: 0xeef4ff, suelo: 0x3a4466, amb: 1.6, sol: 0xffffff, int: 1.8, dir: [-20, 80, 50], sombra: 110 });
    const v = new Vox(); v.box(-110, -1, -100, 110, 0, 70, (x, y, z) => (z === 6 || x === -50 || x === 50) && (x & 3) < 2 ? P.yellow : ((x >> 3) + (z >> 3)) % 2 ? P.silver : 0xb0bccd);
    v.box(-110, 0, -102, 110, 60, -100, (x, y) => (x % 12 === 0) ? P.dslate : (y > 40 && y < 46 ? P.navy : P.slate)); for (const sx of [-112, 110]) v.box(sx, 0, -100, sx + 2, 60, 70, (x, y, z) => z % 12 === 0 ? P.dslate : P.slate);
    for (let x = -100; x <= 100; x += 25) v.box(x, 58, -100, x + 6, 59, 70, P.white); v.luz(P.white);
    v.box(-50, 0, 8, -8, 4, 22, P.dslate);   // banco de la bobina
    v.box(-12, 0, 10, 12, 2, 30, P.steel); v.box(-10, 2, 12, 10, 3, 28, P.silver);   // báscula
    v.box(22, 0, 12, 26, 8, 28, P.slate); v.box(40, 0, 12, 44, 8, 28, P.slate); v.box(20, 26, 8, 46, 30, 32, P.orange); v.box(22, 8, 8, 24, 26, 10, P.steel); v.box(42, 8, 8, 44, 26, 10, P.steel);   // prensa
    v.box(54, 0, 10, 84, 6, 30, P.dslate); s.add(v.build());
    const avi = actor('a350', 1.15), avc = actor('a350c', 1.15); for (const m of [avi, avc]) { m.position.set(0, 6.5, -50); m.rotation.y = -.25; s.add(m); }
    const bob = actor('bobina', 1); bob.position.set(-40, 12, 14); s.add(bob);
    const pesas = [0, 1, 2, 3, 4, 5].map(() => { const m = actor('pesa', .8); s.add(m); return m; });
    const avm = actor('a350', .28); s.add(avm);
    const B = new Bloques(900), G = new Bloques(200, true); s.add(B.im, G.im);
    const CAR = k => (k & 1) ? 0x22222e : 0x3a3a4a;
    const barril = (k, t) => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + t * 1.5; for (let y = 0; y < 14; y++) { const neg = (y / 14) < k; B.pon(-26 + y * 1.05, 11 + Math.sin(a) * 4.5, 14 + Math.cos(a) * 4.5, 1.05, 1.3, 1.3, neg ? CAR(i + y) : P.silver); } } };
    const hilo = (t) => { for (let k = 0; k < 10; k++) B.pon(lerp(-38, -24, k / 10), 17 - k * .1 + Math.sin(t * 6 + k) * .15, 14, 1.5, .3, .3, 0x22222e); };
    const vigas = (dob) => { B.pon(33, 9.5, 15, 22, 1.4, 3, P.silver); B.pon(33, 9.5 - dob, 25, 22, 1.4, 3, 0x2a2a36); };
    const panel = (n, k, t) => { for (let i = 0; i < n; i++) { const f = i === n - 1 ? k : 1, ori = i % 3, y = 6.5 + i * .7, x = lerp(110, 0, ss(f)); for (let s2 = 0; s2 < 10; s2++) {
        if (ori === 0) B.pon(69 + x, y, 12 + s2 * 1.8 + .9, 28, .6, 1.5, CAR(s2 + i)); else if (ori === 1) B.pon(56 + s2 * 2.8 + 1.4 + x, y, 20, 2.6, .6, 18, CAR(s2 + i)); else B.pon(56 + s2 * 2.8 + 1.4 + x, y, 20, 2.6, .6, 18, CAR(s2 + i + 1), .78); }
        } };
    const c = cam(46);
    const base = () => { B.ini(); G.ini(); avi.visible = true; avc.visible = false; pesas.forEach(m => m.visible = false); avm.visible = false; bob.getObjectByName('giro').rotation.x = 0; };
    return { s, c, upd(t) { base(); barril(.3, 0); vigas(0); panel(6, 1, t); B.fin(); G.fin(); mira(c, [Math.sin(t * .1) * 6, 30, 70], [0, 10, -40], .06); },
      acc: {
        // la bobina gira y enrolla el hilo negro de carbono sobre un tubo que se va oscureciendo
        pregunta(lt, dur, t) { base(); const k = clamp(lt / dur, 0, 1); bob.getObjectByName('giro').rotation.x = -t * 3; barril(.15 + k * .8, t); hilo(t); vigas(0); panel(6, 1, t); B.fin(); G.fin();
          mira(c, [lerp(-40, -24, ss(k)), 30, lerp(84, 78, k)], [-29, 11, 14], .02); },
        // pesas que caen una a una sobre el avión en la báscula; el depósito de combustible baja con cada kilo
        kilos(lt, dur, t) { base(); barril(.95, 0); vigas(0); panel(6, 1, t); avm.visible = true; let n = 0, hund = 0;
          pesas.forEach((m, i) => { const f = clamp((lt - .2 - i * .42) / .4, 0, 1); m.visible = f > 0; if (f >= 1) n++; const xi = -7 + (i % 3) * 7, zi = 15 + (i / 3 | 0) * 10; m.position.set(xi, 3 + lerp(40, 0, f * f) + (f >= 1 ? 0 : 0), zi); }); hund = n * .15;
          avm.position.set(0, 4.6 - hund + 1, 20); avm.rotation.y = .5; for (const m of pesas) if (m.visible && m.position.y < 4) m.position.y = 3 - hund;
          const lv = 1 - n * .13; B.pon(-4 + 22, 1 + 7 * lv, 34, 4, 14 * lv, 4, P.amber); B.pon(-4 + 22, 8, 34, 4.6, 14.6, 4.6, P.white); B.fin(); G.fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 6, k), 32, 80], [4, 8, 24], .03); },
        // ¿más frágil? la prensa baja sobre una viga de aluminio y otra de carbono
        fragil(lt, dur, t) { base(); barril(.95, 0); panel(6, 1, t); const k = ss(clamp(lt / (dur * .8), 0, 1)); B.pon(33, 26 - k * 13, 20, 24, 2, 16, P.orange); B.pon(33, 21 - k * 13 + 5, 20, 2, 10, 2, P.steel); vigas(0); B.fin(); G.fin();
          mira(c, [lerp(40, 34, k), 26, 94], [33, 13, 20], .02); },
        // capa a capa: tiras de carbono cruzadas con resina dorada; después una pesa cae encima y el panel no se dobla
        capas(lt, dur, t) { base(); barril(.95, 0); vigas(0); const per = (dur * .7) / 6, n = Math.min(6, Math.floor(lt / per) + 1), k = clamp((lt - (n - 1) * per) / per, 0, 1); panel(n, n === 6 && lt > per * 6 ? 1 : k, t);
          const f = clamp((lt - dur * .75) / .35, 0, 1); pesas[0].visible = f > 0; pesas[0].position.set(69, 11 + lerp(36, 0, f * f), 20); B.fin(); G.fin();
          mira(c, [lerp(92, 80, ss(clamp(lt / dur, 0, 1))), 40, 82], [69, 8, 20], .03); },
        // el A350 del hangar se vuelve de fibra de carbono de la cola al morro: el 53 %
        piezas(lt, dur, t) { base(); barril(.95, 0); vigas(0); panel(6, 1, t); B.fin(); G.fin(); avc.visible = true; const k = clamp((lt - .3) / (dur * .65), 0, 1), n = Math.round(k * 8);
          for (let i = 0; i < 8; i++) { avi.getObjectByName('r' + i).visible = i >= n; avc.getObjectByName('r' + i).visible = i < n; }
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-40, -10, q), lerp(40, 46, q), 52], [0, 2, -50], -.08); },
      } };
  },
  // —— A350 3: en vuelo sobre un mar de nubes al atardecer ——
  crucero: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, 0x6a7cc8, 0xf6a070, 0xfee0b0]); s.fog = new THREE.Fog(0xf6c49a, 160, 380);
    luces(s, { cielo: 0xffe0c0, suelo: 0x5a6988, amb: 1.4, sol: 0xffd8a0, int: 2.2, dir: [60, 40, 60], sombra: 80 });
    const sun = bola(0xfff1a0, 14); sun.position.set(120, 20, -300); s.add(sun);
    const N = new Bloques(1400), B = new Bloques(400, true); s.add(N.im, B.im);
    const avc = actor('a350c', 1), avv = actor('avion_viejo', 1); s.add(avc, avv);
    for (const m of [avc]) for (let i = 0; i < 8; i++) m.getObjectByName('r' + i).visible = true;
    const nubes = t => { N.ini(); for (let i = 0; i < 260; i++) { const x = ((hsh(i, 1, 1) * 600 - t * 40) % 600 + 600) % 600 - 300, z = hsh(i, 2, 2) * 420 - 330, r = 8 + hsh(i, 3, 3) * 14;
        N.pon(x, -40 + hsh(i, 4, 4) * 4, z, r * 1.6, r * .5, r, hsh(i, 5, 5) > .4 ? 0xffffff : 0xffe8d8); N.pon(x + r * .4, -36 + hsh(i, 6, 6) * 3, z, r * .9, r * .4, r * .7, 0xfff4ec); } N.fin(); };
    const lab = ['ANTES', 'A350'].map(n => { const p = pantalla(14, 3.5, 112, 28); rotular(p, [n], n === 'A350' ? '#2ce8f5' : '#c0cbdc', '#181425', 20, { borde: '#ffffff' }); s.add(p.m); return p; });
    const c = cam(46);
    return { s, c, upd(t) { nubes(t); avv.visible = false; lab.forEach(p => p.m.visible = false); avc.position.set(0, Math.sin(t * 1.2) * .6, 0); avc.rotation.set(Math.sin(t * .7) * .03, 0, 0); B.ini(); B.fin();
        mira(c, [lerp(40, 46, Math.sin(t * .1) * .5 + .5), 14, 70], [0, 0, 0], -.05); },
      acc: {
        // dos aviones en paralelo con el mismo combustible: el de antes vacía su depósito; al A350 le sobra una cuarta parte
        combustible(lt, dur, t) { avv.visible = true; const k = clamp(lt / (dur * .85), 0, 1); avv.position.set(0, 8 + Math.sin(t * 1.1) * .5, -6); avc.position.set(0, -9 + Math.sin(t * 1.2) * .5, 6); avc.rotation.set(0, 0, 0); avv.rotation.set(0, 0, 0);
          B.ini(); for (const [m, gasto, col] of [[avv, 1, P.steel], [avc, .75, P.cyan]]) { const lv = 1 - gasto * k, y = m.position.y + 8.5, z = m.position.z, x = m.position.x + 6; B.pon(x, y, z, 1.2, 3.2, 30.4, P.ink); B.pon(x + .3, y, z - 15 + 15 * lv, 1.2, 2.4, 30 * lv, lv < .1 ? P.red : P.amber);
            for (let d = 0; d < 10 * gasto; d++) { const u = ((t * 1.4 + d / 10) % 1); B.pon(m.position.x - 2 - u * 50, m.position.y - 4, z + (d & 1 ? 9 : -9), .8, .8, .8, P.amber); } } B.fin();
          lab[0].m.visible = lab[1].m.visible = true; lab[0].m.position.set(8, 8 + 12.5, -6); lab[1].m.position.set(8, -9 + 12.5, 6); lab.forEach(p => p.m.lookAt(c.position));
          mira(c, [110, 2, 14], [0, -1.5, 0], .0); },
        // la cámara recorre el ala de punta a punta con una cinta métrica amarilla: casi 65 metros
        alas(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)); avc.position.set(0, 0, 0); avc.rotation.set(0, Math.PI / 2 * 0, 0); B.ini(); const L = clamp(lt / (dur * .6), 0, 1);
          for (let z = -27; z <= -27 + 54 * L; z += 1) B.pon(-2 - (Math.abs(z) - 3) * .55, 1.6, z, 1.6, .3, 1, (Math.round(z) % 5 === 0) ? P.ink : P.yellow);
          const bl = Math.floor(t * 3) % 2; B.pon(-6.6, 1.5, 26.5, 1.6, 1.6, 1.6, bl ? P.lime : 0x1a3a1a); B.pon(-6.6, 1.5, -26.5, 1.6, 1.6, 1.6, bl ? P.red : 0x3a1a1a); B.fin();
          mira(c, [lerp(-10, 2, k), lerp(96, 92, k), 44], [-4, 0, 0], .12); },
      } };
  },
});
// mapa del Atlántico norte a 0,5 grados por cubo: x = (lon + 55)·2, z = (35 − lat)·2
const MAPA = {
  usa: [[-124.7, 48.4], [-123, 46], [-124.2, 42], [-120.5, 34.5], [-117.1, 32.5], [-114.7, 32.7], [-111, 31.3], [-106.5, 31.8], [-104.5, 29.6], [-103, 29], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 25.9], [-97.4, 27.8], [-94.5, 29.5], [-89.5, 29.2], [-89, 30.3], [-85, 29.7], [-83, 29], [-82.6, 27.5], [-81, 25.2], [-80, 26.8], [-81.4, 30.5], [-79, 33.5], [-75.5, 35.5], [-76, 38.5], [-74, 40.6], [-70, 41.7], [-70.7, 43.1], [-67, 44.8], [-67.8, 47], [-69.2, 47.4], [-71.5, 45], [-75, 45], [-79, 43.3], [-83, 42], [-82.5, 45.5], [-84.7, 46.5], [-89.5, 48], [-95, 49], [-123, 49]],
  mex: [[-117.1, 32.5], [-114.7, 32.7], [-111, 31.3], [-106.5, 31.8], [-104.5, 29.6], [-103, 29], [-101.4, 29.8], [-99.5, 27.5], [-97.4, 25.9], [-97.7, 22], [-96, 19], [-94.5, 18.2], [-91, 18.7], [-90.4, 21], [-87, 21.5], [-87.5, 18.3], [-88.3, 17.8], [-90.5, 17.8], [-91.4, 16.1], [-92.2, 14.5], [-94, 16], [-96.5, 15.7], [-98.5, 16.3], [-101, 17.5], [-103.5, 18.3], [-105.7, 20.4], [-105.3, 22], [-108, 25], [-109.5, 26.5], [-112.2, 29], [-114.7, 31.5], [-114.8, 30], [-112.5, 27], [-110, 23.2], [-109.5, 23.1], [-111.5, 26], [-114, 28], [-115.7, 30]],
  cam: [[-92.2, 14.5], [-91.4, 16.1], [-90.5, 17.8], [-88.3, 17.8], [-88, 15.9], [-84, 15.8], [-83.2, 15], [-83.5, 11], [-85.7, 11.1], [-85.7, 9.9], [-87.5, 13], [-89.4, 13.5], [-91.4, 13.9]],
  cri: [[-85.7, 11.2], [-83.6, 10.9], [-83, 10], [-82.5, 9.5], [-82.9, 8.1], [-83.6, 8.4], [-84.6, 9.6], [-85.9, 9.9]],
  pan: [[-82.5, 9.5], [-79.5, 9.6], [-77.4, 8.6], [-78, 7.3], [-80.5, 7.5], [-81.7, 8.2], [-82.9, 8.1]],
  cub: [[-85, 21.9], [-82, 23.1], [-77.5, 22], [-74.2, 20.2], [-77.5, 19.9], [-80, 21.8], [-82.5, 22.2]],
  jam: [[-78.6, 18.4], [-76.9, 18.7], [-76, 18.1], [-76.9, 17.6], [-78.4, 18]],
  esp: [[-74.4, 19.8], [-71.6, 19.9], [-68.4, 18.6], [-71.5, 17.6], [-74.4, 18.3]],
  can: [[-125, 49], [-95, 49], [-89.5, 48], [-84.7, 46.5], [-82.5, 45.5], [-79, 43.3], [-75, 45], [-71.5, 45], [-69.2, 47.4], [-67.8, 47], [-67, 44.8], [-64, 45.5], [-61, 45.5], [-60, 47], [-65, 49], [-64, 51], [-56, 51.5], [-60, 55], [-62, 58.5], [-65, 60.5], [-125, 60.5]],
  gbr: [[-5.7, 50], [-3, 50.6], [1.4, 51.2], [1.7, 52.7], [0.3, 53.4], [-0.5, 54.5], [-1.6, 55.6], [-2.1, 57.7], [-3.4, 58.6], [-5, 58.6], [-6.2, 57.5], [-5.6, 55.4], [-4.8, 54.8], [-3.1, 54], [-3, 53.4], [-4.6, 53.3], [-4.3, 52.2], [-5.3, 51.7], [-3.4, 51.4]],
  irl: [[-10, 51.6], [-6.2, 52.2], [-6, 53.9], [-5.5, 54.6], [-7.3, 55.4], [-8.5, 54.9], [-10.1, 54.2], [-9.9, 53], [-10.4, 52]],
  eur: [[-9.3, 43.2], [-8.9, 37], [-6, 36.2], [-2, 36.7], [0, 38.7], [3.2, 42], [6, 43], [9, 44.2], [12, 44], [15, 42], [15, 54.5], [10.6, 54.4], [8.8, 54], [5, 53.4], [4, 51.4], [1.6, 50.9], [-1.5, 48.7], [-4.6, 48.5], [-1.8, 46.5], [-1.5, 43.4]],
  afr: [[-17, 21], [-16, 24], [-13, 27.7], [-9.8, 29.8], [-9.6, 32.5], [-6.8, 34], [-5.9, 35.8], [-2, 35.1], [3, 36.8], [10, 37.3], [11, 33], [15, 32], [15, 4], [-8, 4.5], [-13, 8], [-17, 14.7]],
  sam: [[-77.4, 8.6], [-75.5, 10.8], [-71.5, 12.4], [-68, 10.6], [-62, 10.7], [-60, 8.5], [-55, 6], [-50, 4], [-79, 4]],
};
const enPol = (x, y, pol) => { let d = false; for (let i = 0, j = pol.length - 1; i < pol.length; j = i++) { const [xi, yi] = pol[i], [xj, yj] = pol[j]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) d = !d; } return d; };
const mx = lon => (lon + 55) * 2, mz = lat => (35 - lat) * 2;
const BAND = [[P.red, P.white, P.red], [P.navy, P.yellow, P.navy], [P.green, P.white, P.red], [P.blue, P.white, P.blue], [P.ink, P.red, P.yellow], [P.red, P.yellow, P.red], [P.lime, P.yellow, P.blue], [P.white, P.blue, P.white], [P.orange, P.white, P.green], [P.crimson, P.white, P.navy], [P.yellow, P.navy, P.red], [P.dgreen, P.white, P.dgreen]];

Object.assign(FABE, {
  // —— Mundial femenino 1: el Atlántico norte en vóxeles: América a la izquierda, el Reino Unido y España a la derecha ——
  oceano: () => {
    const s = new THREE.Scene(); s.background = cielo([P.navy, P.blue, 0x9fdcff]); s.fog = new THREE.Fog(0x9fdcff, 260, 560);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x124e89, amb: 1.5, sol: 0xfff1d6, int: 1.9, dir: [-30, 90, 60], sombra: 170 });
    const HOST = { usa: P.navy, mex: P.green, cri: P.red, jam: P.yellow, gbr: P.crimson }, plano = new Vox(), on = {}, off = {};
    for (const h in HOST) { on[h] = new Vox(); off[h] = new Vox(); }
    for (let X = -146; X < 146; X++) for (let Z = -54; Z < 200; Z++) { const lon = X / 2 - 55, lat = 35 - Z / 2; let pais = null;
      for (const k of ['usa', 'mex', 'cri', 'jam', 'gbr', 'cam', 'pan', 'cub', 'esp', 'can', 'irl', 'eur', 'afr', 'sam']) if (enPol(lon, lat, MAPA[k])) { pais = k; break; }
      if (pais === 'irl' && lat > 54.05 && lon > -8.2) pais = 'gbr';
      if (!pais) { plano.set(X, -1, Z, hsh(X >> 1, 1, Z >> 1) > .9 ? P.cyan : (hsh(X, 2, Z) > .5 ? P.blue : 0x0a8ad0)); continue; }
      if (HOST[pais]) { const c = (hsh(X, 3, Z) > .5 ? 1 : .88); on[pais].set(X, 1, Z, new THREE.Color(HOST[pais]).multiplyScalar(c).getHex()); on[pais].set(X, 0, Z, P.dslate); off[pais].set(X, 0, Z, hsh(X >> 2, 4, Z >> 2) > .5 ? P.sand : P.tan); continue; }
      plano.set(X, 0, Z, pais === 'can' || pais === 'eur' ? (hsh(X >> 2, 5, Z >> 2) > .5 ? P.green : 0x4a9a52) : pais === 'afr' ? P.tan : (hsh(X >> 2, 6, Z >> 2) > .5 ? P.dgreen : P.green)); }
    s.add(plano.build({ jit: .04 })); const G = {}; for (const h in HOST) { G[h] = { on: on[h].build({ jit: .03 }), off: off[h].build({ jit: .04 }) }; s.add(G[h].on, G[h].off); }
    const SED = { usa: [[-118.3, 34], [-74, 40.7], [-97, 32.8], [-84.4, 33.7], [-122.4, 37.8]], mex: [[-99.1, 19.4], [-103.4, 20.7], [-100.3, 25.7]], cri: [[-84.1, 9.9]], jam: [[-76.8, 18]], gbr: [[-0.1, 51.5], [-2.2, 53.5], [-4.25, 55.9], [-3.2, 51.5], [-5.9, 54.6]] };
    const est = {}; for (const h in SED) est[h] = SED[h].map(([lo, la]) => { const m = actor('estadio_mini', 1); m.userData.e = h === 'gbr' ? .55 : 1; m.position.set(mx(lo), 4, mz(la)); s.add(m); return m; });
    const F = new Bloques(1500), c = cam(46);
    s.add(F.im);
    const pais = (h, k, t) => { const g = G[h]; g.on.visible = k > 0; g.off.visible = k <= 0; g.on.position.y = k > 0 ? ss(k) * 1.5 + (k >= 1 ? Math.sin(t * 3) * .15 : 0) : 0; est[h].forEach((m, i) => { const u = clamp(k * 1.6 - i * .12, 0, 1); m.visible = u > 0; m.scale.setScalar(m.userData.e * Math.max(.05, ss(u))); m.position.y = 1.5 + 3 * m.userData.e; m.rotation.y = t * .5 + i; }); };
    const todos = (k, t) => { for (const h in HOST) pais(h, k, t); };
    return { s, c, upd(t) { todos(0, t); F.ini(); F.fin(); mira(c, [-40 + Math.sin(t * .1) * 6, 120, 160], [-40, 0, 10], .08); },
      acc: {
        // 48 banderas salen del mar en el centro del Atlántico, en oleadas, mientras la cámara pasa rasante
        banderas(lt, dur, t) { todos(0, t); F.ini(); for (let i = 0; i < 48; i++) { const col = i % 8, fila = i / 8 | 0, u = clamp((lt - .05 - (col + fila) * .06) / .45, 0, 1); if (u <= 0) continue;
            banderaB(F, -14 + col * 4.4 + (fila & 1) * 1.2, lerp(-12, 0, ss(u)) - 1, 12 + fila * 5.5, BAND[(i * 5) % BAND.length], t, .62, i % 3 === 0); } F.fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 6, k), lerp(18, 26, k), lerp(78, 86, k)], [2, 1, 26], .04); },
        // la cámara vuela sobre América: Estados Unidos, México, Costa Rica y Jamaica se levantan y salen sus estadios
        america(lt, dur, t) { F.ini(); F.fin(); for (const h of ['usa', 'mex', 'cri', 'jam']) pais(h, clamp((lt - .3 - ['usa', 'mex', 'cri', 'jam'].indexOf(h) * .45) / .6, 0, 1), t); pais('gbr', 0, t);
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-70, -96, k), lerp(150, 190, k), lerp(150, 176, k)], [-96, 0, lerp(0, 8, k)], .02); },
        // la cámara cruza el Atlántico hacia el este: el Reino Unido se levanta en rojo con sus estadios
        reino_unido(lt, dur, t) { F.ini(); F.fin(); for (const h of ['usa', 'mex', 'cri', 'jam']) pais(h, 1, t); pais('gbr', clamp((lt - dur * .45) / .6, 0, 1), t);
          const k = ss(clamp(lt / (dur * .6), 0, 1)); mira(c, [lerp(-60, 100, k), lerp(170, 95, k), lerp(170, 60, k)], [lerp(-80, 100, k), 0, lerp(10, -30, k)], .04); },
      } };
  },
  // —— Mundial femenino 2: el cuadro del torneo sobre un tablero de césped: grupos de selecciones y las cuatro sedes en las esquinas ——
  cuadro: () => {
    const s = new THREE.Scene(); s.background = cielo([0x262b44, 0x3a4466, 0x5a6988]); s.fog = new THREE.Fog(0x3a4466, 150, 300);
    luces(s, { cielo: 0xeef4ff, suelo: 0x3a4466, amb: 1.6, sol: 0xffffff, int: 1.9, dir: [-30, 80, 50], sombra: 80 });
    const ZON = [[-36, -22, P.navy], [36, -22, P.green], [-36, 34, P.red], [36, 34, P.yellow]];
    const v = new Vox(); v.box(-56, -3, -40, 56, 0, 52, (x, y, z) => y < -1 ? P.dbrown : ((x === -56 + 2 || x === 53 || z === -38 || z === 49 || x === 0) ? P.white : ((z >> 3) % 2 ? P.green : 0x4a9a52)));
    v.box(-60, -6, -44, 60, -3, 56, P.umber); s.add(v.build());
    const Z = new Bloques(8, true), T = new Bloques(800), Bl = new Bloques(260), A = new Bloques(60, true); s.add(Z.im, T.im, Bl.im, A.im);
    const pads = []; for (let g = 0; g < 12; g++) { const gx = -27 + (g % 4) * 18, gz = -16 + (g / 4 | 0) * 16; for (let i = 0; i < 4; i++) pads.push([gx - 4.5 + (i % 2) * 9, gz - 3 + (i >> 1) * 6]); }
    const qs = ZON.map(() => { const p = pantalla(6, 6, 48, 48); rotular(p, ['?'], '#fee761', '#181425', 40, { borde: '#ffffff' }); s.add(p.m); return p; });
    const equipo = (x, y, z, i) => { const c3 = BAND[i % BAND.length]; T.pon(x, y + 1.5, z, 4, 3, 4, P.white); for (let f = 0; f < 3; f++) T.pon(x - 1.33 + f * 1.33, y + 3.2, z, 1.33, .5, 4, c3[f]); };
    const zonas = (glow, t) => { Z.ini(); ZON.forEach(([x, z, col], i) => Z.pon(x, .2 + (glow ? Math.abs(Math.sin(t * 4 + i)) * .6 : 0), z, 34, .5, 20, col)); Z.fin(); };
    const c = cam(46);
    const base = (t) => { zonas(false, t); qs.forEach(p => p.m.visible = false); T.ini(); Bl.ini(); A.ini(); };
    const fin = () => { T.fin(); Bl.fin(); A.fin(); };
    return { s, c, upd(t) { base(t); for (let i = 0; i < 48; i++) equipo(pads[i][0], 0, pads[i][1], i); fin(); mira(c, [Math.sin(t * .1) * 6, 92, 100], [0, 0, 6], .06); },
      acc: {
        // las cuatro esquinas de las sedes brillan con interrogantes; en el centro, los 32 equipos de 2023
        pregunta(lt, dur, t) { base(t); zonas(true, t); for (let i = 0; i < 32; i++) equipo(pads[i][0], 0, pads[i][1], i); qs.forEach((p, i) => { p.m.visible = true; p.m.position.set(ZON[i][0] * .6, 9 + Math.sin(t * 3 + i) * .8, ZON[i][1] * .8); p.m.lookAt(c.position); }); fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 0, k), lerp(110, 120, k), lerp(110, 118, k)], [0, 0, 6], .04); },
        // de 32 a 48: dieciséis selecciones nuevas caen del cielo y rebotan en sus casillas
        crece(lt, dur, t) { base(t); for (let i = 0; i < 48; i++) { if (i < 32) { equipo(pads[i][0], 0, pads[i][1], i); continue; } const u = clamp((lt - .4 - (i - 32) * .1) / .5, 0, 1); if (u <= 0) continue;
            const y = u < .75 ? lerp(50, 0, (u / .75) ** 2) : Math.sin((u - .75) / .25 * Math.PI) * 2.5; equipo(pads[i][0], y, pads[i][1], i); } fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 8, k), lerp(100, 92, k), lerp(96, 92, k)], [0, 0, lerp(4, 10, k)], .05); },
        // los partidos: balones que salen de los grupos y se apilan detrás: 64 blancos como en 2023 y 40 dorados más (104)
        partidos(lt, dur, t) { base(t); for (let i = 0; i < 48; i++) equipo(pads[i][0], 0, pads[i][1], i); const n = Math.min(104, Math.floor(clamp((lt - .3) / (dur * .7), 0, 1) * 104));
          for (let b = 0; b < 104; b++) { const tx = -26 + (b % 13) * 4.3, ty = 3 + (b / 13 | 0) * 4.3, tz = -34; if (b < n) Bl.pon(tx, ty, tz, 3.4, 3.4, 3.4, b < 64 ? P.white : P.yellow); else if (b < n + 3) { const f = clamp(n + 3 - b - (lt * 20 % 1), 0, 1), p0 = pads[(b * 7) % 48]; Bl.pon(lerp(p0[0], tx, 1 - f), lerp(3, ty, 1 - f) + Math.sin((1 - f) * Math.PI) * 10, lerp(p0[1], tz, 1 - f), 2.4, 2.4, 2.4, b < 64 ? P.white : P.yellow); } } fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 6, k), lerp(70, 64, k), lerp(96, 100, k)], [0, 14, -14], .04); },
        // las 48 selecciones se reparten por las cuatro sedes y unos aviones de cubos van y vienen entre ellas
        reparte(lt, dur, t) { base(t); zonas(true, t); const k = ss(clamp(lt / (dur * .55), 0, 1));
          for (let i = 0; i < 48; i++) { const zz = ZON[i % 4], j = i / 4 | 0, dx = -12 + (j % 4) * 8, dz = -5 + (j / 4 | 0) * 5; equipo(lerp(pads[i][0], zz[0] + dx, k), Math.sin(k * Math.PI) * 8, lerp(pads[i][1], zz[1] + dz, k), i); }
          for (let a = 0; a < 6; a++) { const A0 = ZON[a % 4], A1 = ZON[(a + 1 + (a >> 2)) % 4], u = ((t * .5 + a / 6) % 1); A.pon(lerp(A0[0], A1[0], u), 14 + Math.sin(u * Math.PI) * 10, lerp(A0[1], A1[1], u), 4, 1, 1.2, P.white); A.pon(lerp(A0[0], A1[0], u), 14.4 + Math.sin(u * Math.PI) * 10, lerp(A0[1], A1[1], u), 1.2, .6, 5, P.white); }
          fin(); mira(c, [0, lerp(110, 130, k), lerp(110, 122, k)], [0, 0, 6], .03); },
      } };
  },
  // —— Mundial femenino 3: estadio en México de noche, con papel picado y fuegos artificiales verdes, blancos y rojos ——
  mexico: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, 0x3a2a5a]); s.fog = new THREE.Fog(P.night, 170, 340);
    luces(s, { cielo: 0x9fb4ff, suelo: 0x262b44, amb: 1.0, sol: 0xfff1d6, int: 1.3, dir: [-30, 80, 60], sombra: 100 }); estrellas(s, 140, 260, 40);
    const v = new Vox(); cesped(v, -64, 64, -40, 70, -30, { lineas: false });
    for (let k = 0; k < 12; k++) { const r = 74 + k * 3; for (let a = 0; a < 180; a++) { const an = a / 180 * 6.283, x = Math.round(Math.cos(an) * r), z = Math.round(15 + Math.sin(an) * r * .75); if (z > 60) continue; v.box(x, k * 2.6, z, x + 2, k * 2.6 + 2.6, z + 2, k % 4 === 3 ? P.dslate : P.slate); } }
    v.box(-110, 32, -74, 110, 34, -60, P.dslate); s.add(v.build());
    const G = new Bloques(1400, true), F = new Bloques(700, true); s.add(G.im, F.im);
    const pp = [0, 1, 2, 3].map(i => { const m = actor('papel_picado', 1.3); m.position.set(-40 + (i & 1) * 50 + (i >> 1) * 15, 44 - (i >> 1) * 6, -10 + (i >> 1) * 22); s.add(m); return m; });
    const coh = [0, 1, 2].map(i => { const m = actor('cohete', .9); s.add(m); return m; });
    const lc = new THREE.PointLight(0xfeae34, 60, 140, 1.2); lc.position.set(0, 40, 0); s.add(lc);
    const MX = [P.lime, P.white, P.red, P.green];
    const grada = (t, k) => { G.ini(); for (let r = 0; r < 12; r++) for (let a = 0; a < 90; a++) { const an = a / 90 * 6.283, x = Math.cos(an) * (75 + r * 3), z = 15 + Math.sin(an) * (75 + r * 3) * .75; if (z > 58) continue; const on = hsh(a, r, 2) < .35 + k * .5;
        G.pon(x, r * 2.6 + 3 + (on ? Math.abs(Math.sin(t * 7 + a)) * k * .8 : 0), z, 1.4, 1.2, 1.4, on ? MX[(a + r) % 3] : 0x262b44); } G.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { grada(t, .3); F.ini(); fuegos(F, t, -60, 60, 60, 90, -50, [P.lime, P.white, P.red], 4); F.fin(); coh.forEach(m => m.visible = false); pp.forEach((m, i) => m.rotation.z = Math.sin(t * 2 + i) * .05);
        mira(c, [Math.sin(t * .1) * 8, 30, 96], [0, 34, -30], .0); },
      acc: {
        // se encienden las gradas, suben tres cohetes y estallan en verde, blanco y rojo sobre el estadio
        primera(lt, dur, t) { const k = clamp(lt / dur, 0, 1); grada(t, .3 + k * .7); F.ini(); fuegos(F, t, -60, 60, 60, 92, -40, [P.lime, P.white, P.red], 6, 2.2); F.fin();
          coh.forEach((m, i) => { const u = clamp((lt - i * .5) / 1.2, 0, 1); m.visible = u > 0 && u < 1; m.position.set(-30 + i * 30, lerp(4, 70, u * u), -20); });
          mira(c, [lerp(-10, 10, ss(k)), lerp(22, 30, k), lerp(100, 90, k)], [0, lerp(30, 40, k), -30], -.02); },
      } };
  },
});
Object.assign(FABE, {
  // —— Tres 1-0 1: sala de trofeos con tres peanas: tres copas doradas y sus marcadores 1-0 con el año ——
  salon_trofeos: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(P.ink); s.fog = new THREE.Fog(P.ink, 120, 240);
    luces(s, { cielo: 0xffe8c8, suelo: 0x3e2731, amb: 1.1, sol: 0xfff1d6, int: 1.6, dir: [20, 80, 60], sombra: 60 });
    const v = new Vox(); v.box(-60, -1, -50, 60, 0, 60, (x, y, z) => ((x >> 2) + (z >> 2)) % 2 ? P.silver : P.white); v.box(-8, 0, -50, 8, .5 | 0 + 1, 60, P.crimson);
    v.box(-60, 0, -52, 60, 50, -50, (x, y) => (y % 10 === 0 || x % 15 === 0) ? P.umber : P.dbrown); v.box(-60, 30, -50, 60, 31, -49, P.amber); v.luz(P.amber);
    for (const x of [-20, 0, 20]) { v.box(x - 5, 0, -26, x + 6, 12, -16, P.white); v.box(x - 6, 12, -27, x + 7, 13, -15, P.silver); }
    v.box(-40, 0, 10, 40, 3, 22, P.dslate); v.box(-41, 3, 9, 41, 4, 23, P.slate); s.add(v.build());   // escenario
    const copas = [-20, 0, 20].map(x => { const m = actor('copa', .72); s.add(m); return m; });
    const tab = ['2010', '2023', '2026'].map((a, i) => { const p = pantalla(10, 7.5, 80, 60); rotular(p, ['1-0', a], ['#fee761', '#ffffff'], '#181425', 22, { borde: '#e43b44' }); p.m.position.set(-20 + i * 20, 6, -15.4); s.add(p.m); return p; });
    const focos = [-20, 0, 20].map(x => { const l = new THREE.SpotLight(0xfff1d6, 0, 90, .35, .5, 1); l.position.set(x, 45, 10); l.target.position.set(x, 13, -21); s.add(l, l.target); return l; });
    const Pp = new Bloques(80), Fl = new Bloques(20, true); s.add(Pp.im, Fl.im);
    const c = cam(46);
    const pon = (k, t) => copas.forEach((m, i) => { const u = clamp(k * 3 - i, 0, 1); m.visible = u > 0; m.position.set(-20 + i * 20, 13 + 6.9 + lerp(-14, 0, ss(u)) + (u >= 1 ? Math.sin(t * 2 + i) * .3 : 0), -21); m.rotation.y = t * .6 + i; focos[i].intensity = 900 * ss(u); tab[i].m.visible = u > .5; });
    return { s, c, upd(t) { pon(1, t); Pp.ini(); Pp.fin(); Fl.ini(); Fl.fin(); mira(c, [Math.sin(t * .1) * 3, 32, 104], [0, 15, -21], .02); },
      acc: {
        // las tres copas suben una tras otra a sus peanas, se encienden sus focos y sus marcadores 1-0
        tres_copas(lt, dur, t) { pon(clamp((lt - .1) / (dur * .75), 0, 1), t); Pp.ini(); Pp.fin(); Fl.ini(); Fl.fin(); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(30, 32, k), lerp(96, 104, k)], [0, 15, -21], .02); },
        // tres seleccionadores de traje suben al escenario delante de las copas; los fotógrafos disparan sus flashes
        reunion(lt, dur, t) { pon(1, t); Pp.ini(); const k = clamp(lt / (dur * .6), 0, 1); ['', '', ''].forEach((_, i) => persona(Pp, lerp(-46 + i * 4, -10 + i * 10, ss(clamp(k * 1.3 - i * .15, 0, 1))), 4, 16, [P.ink, P.navy, P.dslate][i], { s: 1.25, pelo: [P.silver, P.white, P.dbrown][i] }));
          for (let i = 0; i < 5; i++) persona(Pp, -24 + i * 12, 0, 40, [P.slate, P.brown, P.navy, P.dgreen, P.plum][i], { s: 1.1, movil: P.ink }); Pp.fin();
          Fl.ini(); for (let i = 0; i < 5; i++) if (hsh(i, Math.floor(t * 6), 4) > .7 && k > .7) Fl.pon(-23 + i * 12, 6, 38.5, 2.2, 2.2, 1, P.white); Fl.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 6, q), 34, lerp(112, 104, q)], [0, 12, -4], .02); },
      } };
  },
  // —— Tres 1-0 2: estadio de noche con cuatro torres de focos; la misma portería para las tres finales ——
  finales: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.night, P.dslate]); s.fog = new THREE.Fog(P.night, 170, 330);
    luces(s, { cielo: 0xd8e8ff, suelo: 0x265c42, amb: 1.3, sol: 0xf4f8ff, int: 1.8, dir: [-20, 90, 50], sombra: 90 }); estrellas(s, 120, 260, 50);
    const zg = -30, v = new Vox(); cesped(v, -64, 64, -40, 70, zg, { punto: true });
    for (let k = 0; k < 11; k++) { v.box(-82, k * 2.6, -46 - k * 3, 82, k * 2.6 + 2.6, -43 - k * 3, P.slate); for (const sx of [-1, 1]) v.box(sx > 0 ? 68 + k * 3 : -71 - k * 3, k * 2.6, -46, sx > 0 ? 71 + k * 3 : -68 - k * 3, k * 2.6 + 2.6, 90, P.slate); }
    s.add(v.build());
    const por = new Vox(); for (const x of [-8, 7]) por.box(x, 0, 0, x + 1, 5, 1, P.white); por.box(-8, 5, 0, 8, 6, 1, P.white); for (let x = -7; x < 7; x++) for (let y = 0; y < 5; y++) if ((x + y) % 2 === 0) por.set(x, y, -4, P.silver); const gp = por.build({ jit: .02 }); gp.position.set(0, 0, zg); s.add(gp);
    for (const [x, z] of [[-78, -48], [78, -48], [-78, 70], [78, 70]]) { const m = actor('foco', 1); m.position.set(x, 0, z); m.rotation.y = Math.atan2(-x, -z) + Math.PI / 2 * 0; m.lookAt(0, 0, 0); s.add(m); }
    const marc = pantalla(26, 9.1, 320, 112); marc.m.position.set(0, 10, -44); s.add(marc.m);
    const copas = [0, 1].map(() => { const m = actor('copa', .85); s.add(m); return m; });
    const G = new Bloques(1500), Pp = new Bloques(80), bal = new Bloques(2), F = new Bloques(500, true); s.add(G.im, Pp.im, bal.im, F.im);
    const grada = (t, salto, col2) => { G.ini(); for (let k = 0; k < 11; k++) for (let x = -80; x < 80; x += 2.4) { const j = salto ? Math.abs(Math.sin(t * 9 + x * .7 + k)) * 1.2 : 0; const r = hsh(x * 10 | 0, k, 1); G.pon(x, k * 2.6 + 3 + j, -44.5 - k * 3, 1.4, 1.6, 1.2, r < .45 ? P.red : r < .6 ? P.yellow : r < .85 ? col2 : P.skin); } G.fin(); };
    const score = (a, rv, an, extra) => rotular(marc, [`ESP ${a}-0 ${rv}`, an + (extra ? ' · PRÓRROGA' : '')], ['#ffffff', '#fee761'], '#181425', 34, { borde: '#e43b44' });
    const c = cam(46);
    // una final: el balón sale del área, la portera o el portero se lanza, gol, el marcador pasa a 1-0 y la grada salta
    const final = (lt, dur, t, rv, col2, an, extra, fem) => { const g = clamp((lt - .8) / .8, 0, 1), gol = g >= 1; grada(t, gol, col2); score(gol ? 1 : 0, rv, an, extra); copas.forEach(m => m.visible = false); F.ini(); F.fin();
      bal.ini(); bal.pon(lerp(4, -4.5, g), lerp(.8, 3.4, g) + Math.sin(g * Math.PI) * 1.6, lerp(zg + 20, zg - 2, g), 1.8, 1.8, 1.8, P.white); bal.fin();
      const pelo = fem ? P.dbrown : P.ink; Pp.ini(); persona(Pp, lerp(0, 4, ss(g)), Math.sin(g * Math.PI) * 1.5, zg + 1.5, col2 === P.white ? P.ink : P.lime, { s: .62, ag: g * .5 });
      persona(Pp, 5, gol ? Math.abs(Math.sin(t * 8)) * 2 : 0, zg + 22 - (gol ? 4 : 0), P.red, { s: .62, pelo });
      for (let i = 0; i < 4; i++) persona(Pp, -12 + i * 7, gol ? Math.abs(Math.sin(t * 7 + i)) * 1.4 : 0, zg + 12 + (i & 1) * 5, i % 2 ? P.red : col2, { s: .62, pelo }); Pp.fin();
      const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 8, k), lerp(32, 36, k), zg + lerp(66, 72, k)], [0, 4, zg + 6], .0); };
    return { s, c, upd(t) { grada(t, false, P.white); score(0, '???', 'FINAL', false); copas.forEach(m => m.visible = false); bal.ini(); bal.fin(); Pp.ini(); Pp.fin(); F.ini(); F.fin(); mira(c, [Math.sin(t * .1) * 6, 30, 50], [0, 18, -40], -.02); },
      acc: {
        // la cámara sube sobre el estadio iluminado; el marcador gigante pregunta
        pregunta(lt, dur, t) { grada(t, false, P.white); rotular(marc, ['¿RÉCORD?', 'ESPAÑA'], ['#fee761', '#ffffff'], '#181425', 34, { borde: '#e43b44' }); bal.ini(); bal.fin(); Pp.ini(); Pp.fin(); F.ini(); F.fin(); copas.forEach(m => m.visible = false);
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 0, k), lerp(14, 34, k), lerp(70, 56, k)], [0, lerp(10, 30, k), -50], -.04); },
        f2010(lt, dur, t) { final(lt, dur, t, 'NED', P.orange, '2010', true, false); },
        f2023(lt, dur, t) { final(lt, dur, t, 'ENG', P.white, '2023', false, true); },
        f2026(lt, dur, t) { final(lt, dur, t, 'ARG', 0x7fc8ff, '2026', true, false); },
        // dos copas doradas suben en el centro del campo, rodeadas de jugadores y jugadoras de rojo, entre fuegos artificiales
        doble(lt, dur, t) { grada(t, true, P.yellow); rotular(marc, ['1-0 · 1-0 · 1-0', 'ESPAÑA'], ['#fee761', '#ffffff'], '#e43b44', 32, { borde: '#fee761' }); bal.ini(); bal.fin();
          const u = ss(clamp(lt / 1.2, 0, 1)); copas.forEach((m, i) => { m.visible = true; m.position.set(-9 + i * 18, lerp(-10, 8, u) + Math.sin(t * 2 + i) * .3, 12); m.rotation.y = t * .7 + i * 2; });
          Pp.ini(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; persona(Pp, Math.cos(a) * 16 + (i < 5 ? -7 : 7) * 0, Math.abs(Math.sin(t * 7 + i)) * 1.6, 12 + Math.sin(a) * 10, P.red, { s: .8, pelo: i % 2 ? P.dbrown : P.ink }); } Pp.fin();
          F.ini(); fuegos(F, t, -50, 50, 50, 75, -50, [P.red, P.yellow, P.white], 5); F.fin();
          const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 6, k), lerp(28, 32, k), lerp(88, 96, k)], [0, 9, 12], .0); },
      } };
  },
  // —— Tres 1-0 3: podio de campeones al aire libre, de noche, con dos copas plateadas y confeti rojo y amarillo ——
  podio: () => {
    const s = new THREE.Scene(); s.background = cielo([P.ink, P.navy, P.plum]); s.fog = new THREE.Fog(P.navy, 140, 280);
    luces(s, { cielo: 0xd8e8ff, suelo: 0x3a4466, amb: 1.2, sol: 0xfff1d6, int: 1.8, dir: [-20, 80, 60], sombra: 60 }); estrellas(s, 120, 240, 30);
    const v = new Vox(); v.box(-60, -1, -60, 60, 0, 60, (x, y, z) => ((x >> 3) + (z >> 3)) % 2 ? P.dslate : P.slate);
    v.box(-22, 0, -12, -2, 8, 6, P.red); v.box(2, 0, -12, 22, 8, 6, P.red); v.box(-23, 8, -13, -1, 9, 7, P.yellow); v.box(1, 8, -13, 23, 9, 7, P.yellow);
    v.box(-60, 0, -42, 60, 40, -40, (x, y) => ((x + 60) >> 4) % 2 ? P.crimson : P.red); v.box(-60, 34, -40, 60, 35, -39, P.yellow); v.luz(P.yellow); s.add(v.build());
    const eu = [0, 1].map(() => { const m = actor('copa_euro', 1); s.add(m); return m; });
    const tab = ['2012', '2024'].map((a, i) => { const p = pantalla(12, 4, 96, 32); rotular(p, [a], '#fee761', '#181425', 26, { borde: '#ffffff' }); p.m.position.set(-12 + i * 24, 4.5, 6.2); s.add(p.m); return p; });
    const Cf = new Bloques(500, true); s.add(Cf.im); const c = cam(46);
    const conf = (t, n) => { Cf.ini(); for (let i = 0; i < n; i++) { const x = hsh(i, 1, 3) * 90 - 45, z = hsh(i, 2, 3) * 50 - 20, y = 60 - ((t * (6 + hsh(i, 3, 3) * 5) + hsh(i, 4, 3) * 60) % 60); Cf.pon(x + Math.sin(t * 3 + i) * 2, y, z, 1, .3, .7, [P.red, P.yellow, P.white][i % 3], t * 4 + i); } Cf.fin(); };
    const pon = (u, t) => eu.forEach((m, i) => { m.position.set(-12 + i * 24, 9 + 11.5 + lerp(-20, 0, ss(clamp(u * 1.6 - i * .5, 0, 1))), -3); m.rotation.y = t * .7 + i * 1.5; });
    return { s, c, upd(t) { pon(1, t); conf(t, 260); mira(c, [Math.sin(t * .1) * 6, 30, 104], [0, 15, -3], .02); },
      acc: {
        // las dos copas plateadas suben girando a lo alto del podio, con sus años, bajo una lluvia de confeti
        euro(lt, dur, t) { pon(clamp(lt / (dur * .6), 0, 1), t); conf(t, Math.round(lerp(40, 480, clamp(lt / dur, 0, 1)))); const k = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 6, k), lerp(26, 30, k), lerp(96, 106, k)], [0, 15, -3], .02); },
      } };
  },
});

// ———————— 25/11/2026: la caída mundial de Microsoft (código rojo), el permiso por nacimiento de 20 semanas y Mario Kart World 1.9.0 ————————
Object.assign(FAB, {
  // —— la caída de Microsoft ——
  servidor: () => {   // armario de servidores: chasis oscuro, bandejas con rejilla y huecos para los LED (los LED de estado van en un Bloques aparte); base en y = 0, frente hacia +z
    const v = new Vox(); v.box(-4, 0, -3, 4, 22, 3, (x, y, z) => (x === -4 || x === 3) ? P.dslate : P.night);
    for (let y = 2; y < 21; y += 2) v.box(-3, y, 3, 3, y + 1, 4, (x) => (x & 1) ? P.slate : P.dslate);
    v.box(-4, 22, -3, 4, 23, 3, P.steel); v.box(-4, 0, 3, 4, 1, 4, P.steel);
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  sobre: () => {   // sobre de correo: blanco con la solapa en V y el sello rojo
    const v = new Vox(); v.box(-5, -3, 0, 5, 4, 1, P.white);
    for (let x = -5; x < 5; x++) { const y = 3 - Math.round(Math.abs(x + .5) * .7); v.set(x, y, 1, P.silver); }
    v.box(2, 1, 1, 4, 3, 2, P.red); const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  sirena: () => {   // luz de alarma: base gris y cúpula roja que gira (hijo 'giro') con un foco blanco dentro
    const v = new Vox(); v.cyl(0, 0, 0, 2, 4, P.steel); const w = new THREE.Group(); w.add(v.build({ jit: .03 }));
    const c = new Vox(); c.cyl(0, 0, 0, 5, 3, (x, y, z) => x > 0 && Math.abs(z) < 2 ? P.white : P.red); c.cyl(0, 0, 5, 6, 2, P.red); c.luz(P.red, P.white);
    const g = c.build({ jit: .02 }); g.position.y = 2; const piv = new THREE.Group(); piv.add(g); piv.name = 'giro'; w.add(piv); return w; },
});
// mano de un reloj de pared (en el plano x-y, mirando a +z): cubos a lo largo del ángulo a (0 = las 12)
function manecilla(B, cx, cy, cz, a, L, g, col) { for (let r = 0; r <= L; r += .8) B.pon(cx + Math.sin(a) * r, cy + Math.cos(a) * r, cz, g, g, .6, col); }
Object.assign(FABE, {
  // —— Microsoft 1: oficina diáfana con doce mesas; los monitores muestran el correo y los sobres vuelan de mesa en mesa ——
  oficinas: () => {
    const s = new THREE.Scene(), cieloDia = new THREE.Color(0x9fdcff), cieloNoche = new THREE.Color(0x101830); s.background = cieloDia.clone(); s.fog = new THREE.Fog(0xb8c8dc, 150, 320);
    luces(s, { cielo: 0xeef4ff, suelo: 0x5a6988, amb: 1.5, sol: 0xfff1d6, int: 1.7, dir: [-30, 80, 60], sombra: 90 });
    const v = new Vox();
    v.box(-70, -1, -52, 70, 0, 50, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? 0x8b9bb4 : 0x9aaac2);   // moqueta
    v.box(-70, 0, -54, 70, 48, -52, (x, y) => (y >= 8 && y < 30 && ((x + 70) % 20) >= 3) ? undefined : (y % 8 === 0 ? P.slate : P.silver));   // fachada con ventanales
    for (const [k, c] of [...v.m]) if (c === undefined) v.m.delete(k);
    for (let x = -70; x < 70; x += 20) v.box(x, 8, -54, x + 3, 30, -52, P.steel);
    for (let x = -200; x < 200; x += 9) { const h = 14 + Math.round(hsh(x, 3, 1) * 50); v.box(x, -30, -150, x + 7, h, -142, hsh(x, 1, 2) > .5 ? 0x8fa0b8 : 0xa3b4c8); }   // ciudad al fondo
    for (const sx of [-74, 70]) v.box(sx, 0, -52, sx + 4, 48, 50, P.silver);
    const MES = []; for (const z of [-26, -12, 2]) for (const x of [-18, -6, 6, 18]) MES.push([x, z]);
    for (const [x, z] of MES) { v.box(x - 4, 5, z - 3, x + 5, 6, z + 3, P.tan); v.box(x - 4, 0, z - 3, x - 3, 5, z - 2, P.dslate); v.box(x + 4, 0, z - 3, x + 5, 5, z - 2, P.dslate); v.box(x - 4, 0, z + 2, x - 3, 5, z + 3, P.dslate); v.box(x + 4, 0, z + 2, x + 5, 5, z + 3, P.dslate);
      v.box(x, 6, z - 2, x + 1, 8, z - 1, P.ink); v.box(x - 1, 6, z, x + 3, 7, z + 2, P.dslate); }   // pie del monitor y teclado
    s.add(v.build({ jit: .04 }));
    const cara = new Vox(); cara.cyl(0, 0, -1, 0, 8, P.dslate); cara.cyl(0, 0, 0, 1, 7, P.white); for (let h = 0; h < 12; h++) { const a = h / 12 * 6.283; cara.set(Math.round(Math.sin(a) * 6), 1, Math.round(-Math.cos(a) * 6), P.ink); }
    const reloj = new THREE.Group(); const gr = cara.build({ jit: .01 }); gr.rotation.x = Math.PI / 2; reloj.add(gr); reloj.position.set(0, 38, -51); s.add(reloj);
    const sob = Array.from({ length: 10 }, () => { const m = actor('sobre', .45); s.add(m); return m; });
    const B = new Bloques(260), L = new Bloques(80, true), M = new Bloques(60, true); s.add(B.im, L.im, M.im);
    const c = cam(46);
    // estado de cada monitor: 1 encendido con el correo, 0 apagado (con un aviso rojo que parpadea)
    const pinta = (on, t, gente = true) => { L.ini(); B.ini(); MES.forEach(([x, z], i) => { const k = on(i); L.pon(x + .5, 10, z - 1.6, 7, 4.4, .4, k ? 0x2ce8f5 : 0x0b0b12);
        if (k) { L.pon(x + .5, 10.2, z - 1.3, 3, 2, .3, P.white); L.pon(x + .5, 10.9, z - 1.2, 3, .3, .3, P.blue); } else if (Math.floor(t * 3) % 2) L.pon(x + .5, 10, z - 1.3, .8, 2.6, .3, P.red);
        if (gente) persona(B, x + .5, 2, z + 5, [P.blue, P.orange, P.green, P.rose, P.navy, P.crimson][i % 6], { s: 1.15, ag: .35, pelo: [P.dbrown, P.ink, P.amber][i % 3] }); });
      B.fin(); L.fin(); };
    const vuela = (t, k) => sob.forEach((m, i) => { const a = MES[i % 12], b = MES[(i * 5 + 3) % 12], u = ((t * .5 + i * .37) % 1);
        const x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), y = 13 + Math.sin(u * Math.PI) * 8; m.visible = true;
        if (k > 0) { const f = clamp(k * 1.6 - i * .06, 0, 1); m.position.set(x, lerp(y, 6.5, f * f), z); m.rotation.set(f * 1.3, t * .3 + i, 0); } else { m.position.set(x, y, z); m.rotation.set(0, Math.atan2(b[0] - a[0], b[1] - a[1]) - Math.PI / 2, Math.sin(t * 4 + i) * .2); } });
    const manos = (h) => { M.ini(); manecilla(M, 0, 38, -49.4, h / 12 * 6.283, 4.2, 1, P.ink); manecilla(M, 0, 38, -49.1, h * 6.283, 5.8, .7, P.red); M.fin(); };
    return { s, c, upd(t) { pinta(() => 1, t); vuela(t, 0); manos(10.1 + t / 600); s.background.copy(cieloDia);
        mira(c, [Math.sin(t * .1) * 5, 50, 96], [0, 5, -12], .02); },
      acc: {
        // los monitores se apagan en una ola que cruza la oficina; los sobres caen sobre las mesas
        apagon(lt, dur, t) { const k = clamp((lt - .5) / (dur * .7), 0, 1); const ord = MES.map(([x, z]) => Math.hypot(x + 22, z + 26) / 60);
          pinta(i => ord[i] > k, t); vuela(t, k); manos(10.1); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 6, q), lerp(52, 46, q), lerp(100, 90, q)], [0, 6, -12], .01); },
        // el reloj de la pared da vueltas: fuera se hace de noche y vuelve a amanecer, y los monitores siguen negros
        reloj(lt, dur, t) { const k = clamp(lt / (dur * .9), 0, 1); pinta(() => 0, t); sob.forEach(m => m.visible = false); manos(17 + k * 23);
          const n = (Math.cos(k * 6.283) * -.5 + .5); s.background.copy(cieloDia).lerp(cieloNoche, Math.sin(k * Math.PI)); 
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, -4, q), 30, lerp(48, 40, q)], [0, 30, -50], -.04); },
      } };
  },
  // —— Microsoft 2: la sala de las pasarelas: cinco armarios de servidores que reciben el correo y lo reparten ——
  pasarelas: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x181425); s.fog = new THREE.Fog(0x181425, 140, 260);
    luces(s, { cielo: 0xc8d8ff, suelo: 0x262b44, amb: 1.25, sol: 0xdfe8ff, int: 1.6, dir: [-30, 70, 60], sombra: 80 });
    const v = new Vox(); v.box(-90, -1, -60, 90, 0, 60, (x, y, z) => (x % 6 === 0 || z % 6 === 0) ? P.dslate : P.slate);
    v.box(-90, 0, -62, 90, 40, -60, (x, y) => y % 10 === 0 ? P.dslate : P.night); for (let x = -80; x <= 80; x += 20) v.box(x, 38, -60, x + 8, 39, 40, P.white); v.luz(P.white);
    for (let x = -88; x < 90; x += 10) for (const z of [-44, -32]) v.box(x, 0, z, x + 8, 18, z + 5, (X, Y, Z) => Z === z + 4 && Y % 3 === 1 && (X & 1) ? P.lime : P.dslate);   // filas de armarios al fondo
    v.box(-64, 0, 14, -56, 10, 30, P.navy); v.box(56, 0, 14, 64, 10, 30, P.dgreen);   // puerta de entrada y salida
    v.luz(P.lime); s.add(v.build({ jit: .04 }));
    const XS = [-20, -10, 0, 10, 20], rk = XS.map(x => { const m = actor('servidor', 1); m.position.set(x, 0, -6); s.add(m); return m; });
    const B = new Bloques(700), G = new Bloques(260, true); s.add(B.im, G.im);
    const lab = [['ENTRA'], ['SALE']].map(l => { const p = pantalla(10, 3, 80, 24); rotular(p, l, '#ffffff', '#124e89', 18); s.add(p.m); return p; });
    lab[0].m.position.set(-60, 13, 22); lab[1].m.position.set(60, 13, 22); rotular(lab[1], ['SALE'], '#ffffff', '#265c42', 18);
    const c = cam(46);
    // st[i]: 0 bien, 0..1 cargado (ámbar), 2 caído (rojo y humo)
    const leds = (st, t, rot) => { G.ini(); XS.forEach((x, i) => { if (rot && Math.abs(rot[i]) > .02) return; const e = st[i];
        for (let y = 3; y < 21; y += 2) for (const dx of [-2, 0, 2]) { const on = hsh(i, y * 3 + dx, Math.floor(t * 6)) > .35; const col = e >= 2 ? (Math.floor(t * 4 + y) % 2 ? P.red : 0x3a1010) : e > 0 ? (on ? P.amber : 0x4a3010) : (on ? P.lime : 0x1a3a1a); G.pon(x + dx + .5, y + .5, -2.4, 1, .6, .4, col); } }); G.fin(); };
    const humo = (i, t) => { for (let k = 0; k < 8; k++) { const u = (t * .6 + k / 8) % 1; B.pon(XS[i] + Math.sin(k * 2 + t) * 2, 23 + u * 14, -6 + Math.cos(k) * 1.5, 1.5 + u * 2, 1.5 + u * 2, 1.5 + u * 2, 0x6a7088); } };
    // sobres que viajan de la entrada al servidor dest(j) y de ahí a la salida; si el destino está caído o atascado, se apilan delante
    const ENT = [-60, 4, 22], SAL = [60, 4, 22];
    const correo = (t, n, dest, ok) => { for (let j = 0; j < n; j++) { const u = (t * .32 + j / n) % 1, d = dest(j, Math.floor(t * .32 + j / n)); if (d < 0) continue; const X = XS[d], F = [X, 4, 0];
        let p; if (u < .5) { const f = u / .5; p = [lerp(ENT[0], F[0], f), 4 + Math.sin(f * Math.PI) * 6, lerp(ENT[2], F[2], f)]; }
        else { if (!ok(d)) continue; const f = (u - .5) / .5; p = [lerp(F[0], SAL[0], f), 4 + Math.sin(f * Math.PI) * 6, lerp(F[2], SAL[2], f)]; }
        B.pon(p[0], p[1], p[2], 2.6, 1.7, .4, P.white); B.pon(p[0] + .7, p[1] + .3, p[2] + .25, .6, .6, .2, P.red); } };
    const pila = (i, n) => { for (let k = 0; k < n; k++) B.pon(XS[i] + ((k % 3) - 1) * 2.7, .9 + Math.floor(k / 3) * 1.8, 1.5 + (k % 2) * .4, 2.6, 1.7, .5, k % 4 ? P.white : P.silver); };
    const pose0 = () => rk.forEach((m, i) => { m.position.set(XS[i], 0, -6); m.rotation.set(0, 0, 0); });
    return { s, c, upd(t) { pose0(); B.ini(); correo(t, 10, j => j % 5, () => true); B.fin(); leds([0, 0, 0, 0, 0], t); lab.forEach(p => p.m.visible = true);
        mira(c, [Math.sin(t * .1) * 8, 38, 112], [0, 9, -4], .06); },
      acc: {
        // la cámara pasa entre los armarios: los sobres se quedan quietos en el aire, a medio camino
        pregunta(lt, dur, t) { pose0(); const k = ss(clamp(lt / dur, 0, 1)); B.ini(); correo(1.3, 14, j => j % 5, () => false); B.fin(); leds([2, 2, 2, 2, 2], t);
          mira(c, [lerp(-60, -24, k), lerp(24, 32, k), lerp(80, 100, k)], [0, 9, -4], .06); },
        // los sobres entran, cada uno a un armario por turnos, y salen hacia la puerta verde
        reparto(lt, dur, t) { pose0(); B.ini(); correo(t, 15, j => j % 5, () => true); B.fin(); leds([0, 0, 0, 0, 0], t); const k = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(-6, 6, k), 40, 118], [0, 8, 2], .06); },
        // demasiados sobres al del centro: se le apilan delante, sus luces pasan a ámbar y luego a rojo, y echa humo
        atasco(lt, dur, t) { pose0(); const k = clamp(lt / (dur * .85), 0, 1); B.ini(); correo(t, 15, j => (j % 3 === 0 ? 2 : j % 5), d => d !== 2); pila(2, Math.round(k * 15)); if (k > .7) humo(2, t); B.fin();
          leds([0, 0, k > .7 ? 2 : k + .01, 0, 0], t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(14, 6, q), lerp(32, 28, q), lerp(96, 80, q)], [0, 9, -2], .05); },
        // cascada: el tráfico del caído salta a sus vecinos, que se atascan y caen; luego los de los extremos
        cascada(lt, dur, t) { pose0(); const k = clamp(lt / (dur * .9), 0, 1), tc = [.55, .25, 0, .25, .55].map(a => clamp((k - a) / .3, 0, 1));
          const st = tc.map(f => f >= 1 ? 2 : f > 0 ? f : 0), vivos = st.map(e => e < 2); B.ini();
          correo(t, 15, j => { const d = j % 5; if (vivos[d]) return d; const alt = [d - 1, d + 1, d - 2, d + 2].find(a => a >= 0 && a < 5 && vivos[a]); return alt ?? d; }, d => st[d] === 0);
          st.forEach((e, i) => { if (e > 0) pila(i, Math.round(Math.min(1, e === 2 ? 1 : e) * 9)); if (e >= 2) humo(i, t + i); }); B.fin(); leds(st, t);
          mira(c, [0, 38, 116], [0, 9, -4], .06); },
        // como fichas de dominó: los armarios caen uno sobre otro y casi todas las luces se apagan
        domino(lt, dur, t) { const k = clamp(lt / (dur * .8), 0, 1), rot = XS.map((x, i) => { const f = ss(clamp(k * 5 - i * .9, 0, 1)); return -(i < 4 ? .5 : 1.25) * f; });
          rk.forEach((m, i) => { m.rotation.set(0, 0, rot[i]); m.position.set(XS[i] - 4 + 4 * Math.cos(rot[i]), 0, -6); });
          B.ini(); for (let i = 0; i < 5; i++) if (Math.abs(rot[i]) > .1) humo(i, t + i); B.fin(); leds([2, 2, 2, 2, 2], t, rot); lab.forEach(p => p.m.visible = false);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-36, -16, q), 30, lerp(92, 100, q)], [2, 6, -6], .04); },
      } };
  },
  // —— Microsoft 3: la sala de crisis: mesa larga con portátiles, la pantalla de la pared y la sirena roja ——
  sala_roja: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x181425); s.fog = new THREE.Fog(0x181425, 120, 240);
    luces(s, { cielo: 0xd8e0ff, suelo: 0x262b44, amb: 1.2, sol: 0xffffff, int: 1.3, dir: [-20, 70, 60], sombra: 70 });
    const roja = new THREE.PointLight(0xff3030, 0, 0, 0); roja.position.set(0, 26, 0); s.add(roja);
    const v = new Vox(); v.box(-60, -1, -50, 60, 0, 50, (x, y, z) => ((x + z) >> 2) & 1 ? P.dslate : P.slate);
    v.box(-60, 0, -42, 60, 40, -40, (x, y) => y % 8 === 0 ? P.dslate : P.night); for (const sx of [-60, 58]) v.box(sx, 0, -40, sx + 2, 40, 50, P.night);
    v.box(-22, -4 + 4, -26, 22, 7, -25, P.dslate);
    v.box(-20, 6, -12, 20, 7, 4, P.dbrown); for (const [x, z] of [[-18, -10], [17, -10], [-18, 2], [17, 2]]) v.box(x, 0, z, x + 1, 6, z + 1, P.ink);   // mesa
    for (let x = -16; x <= 14; x += 6) for (const z of [-9, 1]) { v.box(x, 7, z, x + 4, 8, z + 3, P.steel); }   // portátiles (base)
    s.add(v.build({ jit: .04 }));
    const pan = pantalla(40, 20, 200, 100); pan.m.position.set(0, 22, -39.5); s.add(pan.m);
    const sir = actor('sirena', 1.4); sir.position.set(0, 33, -38); s.add(sir);
    const B = new Bloques(200), L = new Bloques(40, true); s.add(B.im, L.im);
    const dib = (k, t, rojo) => { const { g, cv, tex } = pan, W2 = cv.width, H2 = cv.height; g.fillStyle = rojo ? '#3a0a10' : '#0b1830'; g.fillRect(0, 0, W2, H2);
      g.fillStyle = rojo ? (Math.floor(t * 3) % 2 ? '#e43b44' : '#a22633') : '#2ce8f5'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText(rojo ? 'CÓDIGO ROJO' : 'ESTADO: OK', W2 / 2, 26);
      const h = Math.max(1, Math.round(lerp(24, 1, k))); for (let i = 0; i < 24; i++) { g.fillStyle = i < h ? (h > 1 ? '#feae34' : '#63c74d') : '#262b44'; g.fillRect(12 + i * 7.3, 46, 6, 22); }
      g.fillStyle = '#ffffff'; g.font = 'bold 20px monospace'; g.fillText(h > 1 ? `${h} H` : 'MENOS DE 1 H', W2 / 2, 90); tex.needsUpdate = true; };
    const gente = (t, alza) => { B.ini(); const R2 = [P.blue, P.orange, P.green, P.rose, P.navy, P.crimson, P.plum, P.teal];
      [-15, -9, -3, 3, 9, 15].forEach((x, i) => { persona(B, x, 0, 9, R2[i], { s: 1.6, ag: .25, pelo: [P.ink, P.dbrown, P.amber][i % 3] }); if (alza && i % 2 === 0) B.pon(x + 1.6, 11 + Math.sin(t * 5 + i) * .5, 9, .9, 3, .9, P.skin); });
      [-13, -1, 11].forEach((x, i) => persona(B, x, 0, -18, R2[i + 5], { s: 1.6, pelo: [P.dbrown, P.ink, P.amber][i % 3] })); B.fin();
      L.ini(); for (let x = -16; x <= 14; x += 6) for (const z of [-9, 1]) L.pon(x + 2, 9.2, z + (z < 0 ? .3 : 2.7), 4, 2.4, .3, Math.floor(t * 2 + x) % 3 ? 0x2ce8f5 : P.red); L.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { roja.intensity = 0; sir.getObjectByName('giro').rotation.y = 0; dib(0, t, false); gente(t, false);
        mira(c, [Math.sin(t * .1) * 6, 34, 92], [0, 18, -20], .02); },
      acc: {
        // la sirena gira, la sala se tiñe de rojo y la pantalla baja la meta de 24 horas a menos de una
        codigo_rojo(lt, dur, t) { const k = clamp((lt - .6) / (dur * .75), 0, 1); sir.getObjectByName('giro').rotation.y = t * 5; roja.intensity = 2.2 + Math.sin(t * 10) * 1.4; dib(k, t, true); gente(t, true);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(14, -4, q), lerp(34, 30, q), lerp(96, 84, q)], [0, 19, -20], .02); },
      } };
  },
});
Object.assign(FAB, {
  // —— el permiso por nacimiento ——
  cuna: () => {   // cuna de madera con barrotes, colchón azul claro y mantita a rayas; base en y = 0
    const v = new Vox(); for (const [x, z] of [[-8, -5], [7, -5], [-8, 4], [7, 4]]) v.box(x, 0, z, x + 1, 14, z + 1, P.brown);
    v.box(-8, 4, -5, 8, 5, 5, P.dbrown); v.box(-7, 5, -4, 7, 7, 4, 0xbfe8ff); v.box(-2, 7, -4, 7, 8, 4, (x, y, z) => (z & 1) ? P.pink : P.white); v.box(-7, 7, -2, -4, 8, 2, P.white);
    for (let x = -8; x < 8; x += 2) { v.box(x, 5, -5, x + 1, 13, -4, P.tan); v.box(x, 5, 4, x + 1, 13, 5, P.tan); } v.box(-8, 13, -5, 8, 14, -4, P.brown); v.box(-8, 13, 4, 8, 14, 5, P.brown);
    for (let z = -5; z < 5; z += 2) { v.box(-8, 5, z, -7, 13, z + 1, P.tan); v.box(7, 5, z, 8, 13, z + 1, P.tan); }
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  carrito: () => {   // carrito de bebé: capota azul, cuerpo blanco, asa y cuatro ruedas; base en y = 0, delante hacia +x
    const v = new Vox(); for (const [x, z] of [[-4, -4], [4, -4], [-4, 3], [4, 3]]) v.box(x - 1, 0, z, x + 2, 3, z + 1, P.ink);
    v.box(-5, 3, -3, 6, 4, 3, P.steel); v.box(-5, 4, -3, 6, 9, 3, (x, y) => y === 8 ? P.cyan : P.white);
    for (let a = 0; a < 7; a++) { const x0 = -5 + a, y0 = 9 + Math.round(Math.sin(a / 6 * Math.PI) * 0) ; v.box(-5, 9, -3, -5 + 7 - a, 9 + a, 3, P.blue); }
    for (const [k, c] of [...v.m]) { const [x, y] = k.split(',').map(Number); if (y > 9 && x > -5 + 7 - (y - 9) * 1.2) v.m.delete(k); }
    v.box(-8, 9, -3, -7, 15, -2, P.dslate); v.box(-8, 9, 2, -7, 15, 3, P.dslate); v.box(-9, 14, -3, -8, 15, 3, P.ink); v.box(-7, 4, -3, -5, 5, -2, P.dslate); v.box(-7, 4, 2, -5, 5, 3, P.dslate);
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  balanza: () => {   // balanza de dos platos: peana y columna de latón; el brazo (hijo 'brazo') se inclina; los platos van aparte
    const v = new Vox(); v.cyl(0, 0, 0, 2, 6, P.dbrown); v.cyl(0, 0, 2, 3, 4, P.amber); v.cyl(0, 0, 3, 24, 1, P.amber); v.ball(0, 25, 0, 1.6, P.yellow);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 }));
    const b = new Vox(); b.box(-15, 0, 0, 16, 1, 1, P.amber); b.box(-15, -1, 0, -14, 0, 1, P.yellow); b.box(15, -1, 0, 16, 0, 1, P.yellow);
    const gb = b.build({ jit: .02 }); gb.position.set(-.5, -.5, -.5); const piv = new THREE.Group(); piv.add(gb); piv.position.y = 25; piv.name = 'brazo'; w.add(piv); return w; },
});
Object.assign(FABE, {
  // —— Permiso 1: el cuarto del bebé: cuna con móvil, ventana, calendario en la pared; el carrito entra con la familia ——
  cuarto_bebe: () => {
    const s = new THREE.Scene(); s.background = cielo([0x7fc8ff, 0xdff4ff]); s.fog = new THREE.Fog(0xfff4ec, 150, 300);
    luces(s, { cielo: 0xfff4e8, suelo: 0x8a6a5a, amb: 1.6, sol: 0xfff1d6, int: 1.7, dir: [30, 80, 70], sombra: 80 });
    const v = new Vox(); v.box(-50, -1, -40, 50, 0, 50, (x, y, z) => (z % 5 === 0) ? P.brown : (((x + (z / 5 | 0) * 7) % 16) === 0 ? P.dbrown : P.tan));   // tarima
    v.box(-50, 0, -42, 50, 44, -40, (x, y) => (y >= 12 && y < 32 && x >= -32 && x < -10) ? undefined : (y < 3 ? P.white : (((x >> 2) + (y >> 2)) & 1 ? 0xfde0e6 : 0xfff0f2)));   // pared con ventana
    v.box(-52, 0, -42, -50, 44, 50, (x, y, z) => (y < 3 ? P.white : ((z >> 2) & 1 ? 0xd6f0ff : 0xe8f8ff)));
    for (const [k, c] of [...v.m]) if (c === undefined) v.m.delete(k);
    v.box(-33, 11, -41, -9, 12, -39, P.white); v.box(-33, 32, -41, -9, 33, -39, P.white); v.box(-22, 12, -41, -21, 32, -40, P.white);   // marco
    v.box(-80, -10, -90, 80, 6, -88, P.green); for (let x = -80; x < 80; x += 12) abeto(v, x, -80, 22 + (x % 3) * 3);
    v.box(-16, 0, 6, 16, 1, 26, (x, y, z) => ((x + z) % 6 < 3) ? P.cyan : P.white);   // alfombra
    v.box(24, 0, -38, 44, 18, -32, P.white); v.box(24, 9, -38, 44, 10, -31, P.tan); for (const [x, c] of [[27, P.red], [32, P.yellow], [37, P.lime], [41, P.blue]]) v.box(x, 10, -36, x + 3, 13, -33, c);   // cómoda con juguetes
    s.add(v.build({ jit: .04 }));
    const cuna = actor('cuna', 1.2); cuna.position.set(-10, 0, -24); s.add(cuna);
    const car = actor('carrito', 1.2); s.add(car);
    const cal = pantalla(15, 17, 128, 144); cal.m.position.set(14, 25, -39.6); s.add(cal.m);
    const B = new Bloques(260), H = new Bloques(60, true); s.add(B.im, H.im);
    const hoja = (d, n) => rotular(cal, ['NOVIEMBRE', d, n], ['#a22633', '#181425', '#e43b44'], '#fff4ec', 22);
    const c = cam(46);
    const movil = t => { H.ini(); const cx = -10, cz = -24, y = 25; H.pon(cx, y + 6, cz, .4, 6, .4, P.white);
      for (let k = 0; k < 5; k++) { const a = t * 1.2 + k / 5 * 6.283; H.pon(cx + Math.cos(a) * 5, y - 1, cz + Math.sin(a) * 5, .3, 3, .3, P.white); H.pon(cx + Math.cos(a) * 5, y - 3.5, cz + Math.sin(a) * 5, 2, 2, 2, [P.yellow, P.pink, P.cyan, P.lime, P.orange][k]); } H.fin(); };
    const papis = (x, z, t, anda) => { const p = anda ? Math.sin(t * 8) * .5 : 0; persona(B, x + 11, Math.abs(p) * .4, z - 4, P.navy, { s: 2.4, pelo: P.ink }); persona(B, x + 12, Math.abs(-p) * .4, z + 5, P.rose, { s: 2.3, pelo: P.amber }); };
    // hojas del calendario que caen
    const hojas = (k, t) => { for (let i = 0; i < 6; i++) { const f = clamp(k * 7 - i, 0, 1); if (f <= 0 || f >= 1) continue; B.pon(14 + f * 22 + Math.sin(f * 9 + i) * 2, 25 - f * 25, -38 + f * 6, 7, 8, .3, 0xfff4ec, f * 2); } };
    return { s, c, upd(t) { B.ini(); car.position.set(12, 0, 2); car.rotation.y = Math.PI; papis(12, 2, t, false); B.fin(); movil(t); hoja('MARTES', '24');
        mira(c, [Math.sin(t * .1) * 6 + 2, 42, 104], [2, 12, -14], .0); },
      acc: {
        // el carrito entra desde la derecha empujado por la familia y se para junto a la cuna; el móvil gira
        llega_bebe(lt, dur, t) { const k = ss(clamp(lt / (dur * .85), 0, 1)), x = lerp(50, 4, k); B.ini(); car.position.set(x, 0, 4); car.rotation.y = Math.PI; papis(x, 4, t, k < .99); B.fin(); movil(t); hoja('LUNES', '23');
          mira(c, [lerp(10, 2, k), 42, 106], [lerp(10, 2, k), 12, -12], .0); },
        // las hojas del calendario caen hasta el martes 24
        martes(lt, dur, t) { const k = clamp(lt / (dur * .7), 0, 1); B.ini(); car.position.set(4, 0, 4); car.rotation.y = Math.PI; papis(4, 4, t, false); hojas(k, t); B.fin(); movil(t); hoja(k < .6 ? 'LUNES' : 'MARTES', k < .6 ? '23' : '24');
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(4, 12, q), lerp(40, 30, q), lerp(96, 22, q)], [lerp(4, 14, q), lerp(14, 24, q), -38], .0); },
      } };
  },
  // —— Permiso 2: el camino de las semanas: dos carriles de 20 casillas en un parque, uno por progenitor ——
  semanario: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x9fdcff, 0xe8f8ff]); s.fog = new THREE.Fog(0xe8f8ff, 170, 340);
    luces(s, { cielo: 0xeef8ff, suelo: 0x4a7a4a, amb: 1.5, sol: 0xfff1d6, int: 2, dir: [-40, 80, 50], sombra: 110 });
    const v = new Vox(); v.box(-90, -1, -170, 90, 0, 70, (x, y, z) => hsh(x >> 2, 1, z >> 2) > .5 ? P.green : 0x4a9a52);
    for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * (28 + hsh(i, 2, 2) * 40), z = 40 - i * 8; abeto(v, Math.round(x), Math.round(z), 14 + Math.round(hsh(i, 3, 3) * 8)); }
    v.box(-16, 0, -152, 16, 1, 36, P.sand); s.add(v.build({ jit: .04 }));
    const car = actor('carrito', 1); s.add(car);
    const B = new Bloques(500), G = new Bloques(120, true); s.add(B.im, G.im);
    const ZT = i => 28 - i * 8;   // casilla i (0..19)
    const casillas = (nA, nB, n20, ext) => { B.ini(); for (const [x, n, col] of [[-7, nA, P.lime], [7, nB, P.cyan]]) for (let i = 0; i < 20; i++) {
        if (i === 19) { if (n20 <= 0) continue; const y = lerp(40, 1.2, ss(Math.min(1, n20))); B.pon(x, y, ZT(i), 6.2, 1.4, 6.2, P.amber); continue; }
        B.pon(x, 1.2, ZT(i), 6.2, 1, 6.2, i < n ? col : (i % 2 ? P.white : P.silver)); } };
    const papis = (fa, fb, t) => { for (const [x, f, ropa, pelo] of [[-7, fa, P.navy, P.ink], [7, fb, P.rose, P.amber]]) { const z = lerp(36, ZT(Math.min(19, f)), f > 0 ? 1 : 0) , anda = Math.sin(t * 9) * .4;
        const zz = f <= 0 ? 36 : lerp(ZT(Math.floor(f)), ZT(Math.min(19, Math.floor(f) + 1)), f % 1); persona(B, x, 1.7 + Math.abs(anda), zz, ropa, { s: 2.2, pelo }); } };
    const c = cam(46);
    return { s, c, upd(t) { car.visible = false; casillas(19, 19, 1, 0); papis(0, 0, t); B.fin(); G.ini(); G.fin();
        mira(c, [Math.sin(t * .1) * 6, 44, 84], [0, 0, -40], .02); },
      acc: {
        // el carrito y los dos progenitores al principio del camino; la cámara vuela por encima de las casillas
        pregunta(lt, dur, t) { car.visible = true; car.position.set(0, 1.5, 40); car.rotation.y = Math.PI / 2; casillas(0, 0, 0); papis(0, 0, t); B.fin(); G.ini(); G.fin(); const k = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(-34, 0, k), lerp(36, 50, k), lerp(110, 116, k)], [0, 0, lerp(16, -40, k)], .02); },
        // cada uno avanza por su carril encendiendo casillas; al llegar a la 19 cae del cielo la casilla 20, dorada
        veinte(lt, dur, t) { car.visible = false; const k = clamp(lt / (dur * .65), 0, 1), n = k * 19, f20 = clamp((lt - dur * .68) / .5, 0, 1); casillas(Math.floor(n), Math.floor(n), f20); papis(Math.min(n, 18.99) + (f20 >= 1 ? clamp((lt - dur * .8) / .4, 0, 1) : 0), Math.min(n, 18.99) + (f20 >= 1 ? clamp((lt - dur * .8) / .4, 0, 1) : 0), t); B.fin(); G.ini(); G.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, 14, q), lerp(46, 52, q), lerp(80, 40, q)], [0, 0, lerp(-30, -100, q)], .02); },
        // un muro de cristal sube entre los carriles: una casilla intenta saltar al otro lado y rebota; después dos barras se llenan al 100 %
        cobro(lt, dur, t) { car.visible = false; casillas(19, 19, 1); papis(19, 19, t); const m = ss(clamp(lt / .6, 0, 1)), j = clamp((lt - .7) / 1.2, 0, 1), xj = -7 + Math.sin(j * Math.PI) * 6, yj = 3 + Math.sin(j * Math.PI) * 9;
          if (j > 0 && j < 1) B.pon(xj, yj, -40, 4, 1.2, 4, P.lime, j * 6);
          const f = ss(clamp((lt - dur * .45) / (dur * .4), 0, 1)); for (const [x, col] of [[-7, P.lime], [7, P.cyan]]) { B.pon(x, 2 + 9 * f, -138, 6, 18 * f, 4, col); B.pon(x, 20.5, -138, 6.4, 1, 4.4, P.white); }
          B.fin(); G.ini(); G.pon(0, 1 + 4 * m, -50, .6, 8 * m, 170, 0xbfefff); G.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-50, -40, q), lerp(46, 52, q), lerp(10, -20, q)], [0, 6, lerp(-50, -110, q)], .02); },
      } };
  },
  // —— Permiso 3: la sala de la Diputación Permanente: escaños en filas, la mesa, banderas, el atril y la balanza ——
  diputacion: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x3e2731); s.fog = new THREE.Fog(0x3e2731, 140, 260);
    luces(s, { cielo: 0xfff0d8, suelo: 0x733e39, amb: 1.4, sol: 0xfff1d6, int: 1.7, dir: [-30, 80, 60], sombra: 90 });
    const v = new Vox(); v.box(-60, -1, -50, 60, 0, 60, (x, y, z) => (Math.abs(x) < 6) ? P.crimson : (((x + z) >> 2) & 1 ? P.dbrown : P.brown));
    v.box(-60, 0, -52, 60, 46, -50, (x, y) => (x % 10 === 0 || y % 12 === 0) ? P.dbrown : P.brown); for (const sx of [-62, 60]) v.box(sx, 0, -50, sx + 2, 46, 60, P.dbrown);
    v.box(-30, 0, -46, 30, 4, -34, P.dbrown); v.box(-26, 4, -44, 26, 10, -38, P.brown); v.box(-26, 10, -44, 26, 11, -37, P.tan);   // mesa de la presidencia
    for (let x = -24; x < 26; x += 8) v.box(x, 4, -48, x + 4, 16, -45, P.crimson);   // sillones
    for (let f = 0; f < 4; f++) { const z = 4 + f * 9, y = f * 1.5; for (const sd of [-1, 1]) { v.box(sd > 0 ? 8 : -46, 0, z, sd > 0 ? 46 : -8, Math.round(y) + 1, z + 8, P.dbrown); v.box(sd > 0 ? 8 : -46, Math.round(y) + 1, z, sd > 0 ? 46 : -8, Math.round(y) + 5, z + 2, P.brown); } }
    s.add(v.build({ jit: .04 }));
    const atr = actor('atril', 1); atr.position.set(0, 0, -16); s.add(atr);
    const bal = actor('balanza', 1); bal.position.set(0, 0, -16); s.add(bal);
    const cal = pantalla(14, 10, 96, 72); cal.m.position.set(-20, 30, -49.5); s.add(cal.m);
    const B = new Bloques(500), F = new Bloques(80); s.add(B.im, F.im);
    const SITIOS = []; for (let f = 0; f < 4; f++) for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) SITIOS.push([sd * (12 + i * 9), f * 1.5 + 1, 10 + f * 9]);
    const banderas = t => { F.ini(); banderaB(F, -40, 0, -46, [P.red, P.yellow, P.red], t, 2.4); banderaB(F, 30, 0, -46, [P.navy, P.yellow, P.navy], t, 2.4); F.fin(); };
    const gente = (alz, t) => { SITIOS.forEach(([x, y, z], i) => { persona(B, x, y, z, [P.navy, P.dslate, P.plum, P.teal, P.crimson][i % 5], { s: 1.7, ag: .3, pelo: [P.ink, P.dbrown, P.silver, P.amber][i % 4] });
      if (i < alz) { B.pon(x + 1.6, y + 9.5, z, .8, 3, .8, P.skin); B.pon(x + 1.6, y + 11.6, z, 2, 1.4, .3, P.lime); } }); };
    const dias = n => rotular(cal, ['PLAZO', n > 0 ? `DÍA ${n} / 30` : '30 DÍAS'], ['#feae34', '#ffffff'], '#181425', 16, { borde: '#feae34' });
    const c = cam(46);
    const base = () => { atr.visible = true; bal.visible = false; };
    return { s, c, upd(t) { base(); B.ini(); gente(0, t); B.fin(); banderas(t); dias(0);
        mira(c, [Math.sin(t * .1) * 6, 56, 104], [0, 10, -20], .0); },
      acc: {
        // una carpeta con lazo rojo baja volando y se posa en el atril; un sello la marca: real decreto-ley
        decreto(lt, dur, t) { base(); const k = ss(clamp(lt / (dur * .55), 0, 1)); B.ini(); gente(0, t); const x = lerp(40, 0, k), y = lerp(50, 19.6, k), z = lerp(20, -16, k);
          B.pon(x, y, z, 9, .8, 6.5, P.amber, (1 - k) * 3); B.pon(x, y + .5, z, 1.2, .3, 6.6, P.red, (1 - k) * 3);
          const sl = clamp((lt - dur * .65) / .3, 0, 1); if (sl > 0) { B.pon(2.4, lerp(30, 20.6, ss(sl)), -15, 3, 1.4, 3, P.red); B.pon(2.4, lerp(32, 22.4, ss(sl)), -15, 1.2, 3, 1.2, P.dbrown); }
          B.fin(); banderas(t); dias(0); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(18, 6, q), lerp(48, 40, q), lerp(90, 62, q)], [0, 16, -16], .03); },
        // los diputados levantan la mano con su tarjeta verde uno a uno; el plazo de la pared corre de 30 días a la votación
        votacion(lt, dur, t) { base(); const k = clamp(lt / (dur * .85), 0, 1); B.ini(); gente(Math.round(k * SITIOS.length), t); B.fin(); banderas(t); dias(Math.max(1, Math.round(30 * k)));
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 6, q), lerp(60, 54, q), lerp(108, 100, q)], [0, 10, -10], .0); },
        // la balanza: dieciséis bloques rosas y dieciséis azules caen en los platos hasta quedar igualados
        igualdad(lt, dur, t) { atr.visible = false; bal.visible = true; const k = clamp(lt / (dur * .75), 0, 1), na = Math.min(16, Math.round(k * 22)), nb = Math.min(16, Math.round(k * 16));
          const ang = clamp((na - nb) * .03, -.3, .3); bal.getObjectByName('brazo').rotation.z = ang; B.ini(); gente(0, t);
          for (const [sd, n, col] of [[-1, na, P.pink], [1, nb, P.cyan]]) { const px = sd * 15, yy = 25 + sd * Math.sin(ang) * 15 - 9;
            B.pon(px, yy + 5, -16, .3, 9, .3, P.amber); B.pon(px, yy, -16, 9, .6, 9, P.yellow); for (let i = 0; i < n; i++) B.pon(px + ((i % 4) - 1.5) * 2, yy + 1 + Math.floor(i / 4) * 1.6, -16 + ((i >> 1) & 1 ? 1 : -1), 1.8, 1.4, 1.8, col); }
          B.fin(); banderas(t); dias(0); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 6, q), 40, lerp(84, 74, q)], [0, 18, -16], .0); },
      } };
  },
});
Object.assign(FAB, {
  atril: () => {   // atril de madera con micrófono
    const v = new Vox(); v.box(-4, 0, -3, 5, 2, 4, P.dbrown); v.box(-2, 2, -1, 3, 16, 2, P.brown); v.box(-6, 16, -4, 7, 18, 5, P.dbrown); v.box(-6, 18, -4, 7, 19, 4, P.tan);
    v.box(0, 19, -3, 1, 24, -2, P.ink); v.ball(0, 24, -2, 1, P.slate); const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
});
// kart genérico (sin personajes ni marcas): chasis de color, piloto con casco blanco y visera, cuatro ruedas gordas; morro hacia +x, base en y = 0
function kartV(col, col2 = P.white) { const v = new Vox();
  for (const [x, z] of [[-4, -4], [3, -4], [-4, 3], [3, 3]]) v.box(x - 1, 0, z, x + 2, 3, z + 1, (X, Y) => Y === 1 && X === x ? P.steel : P.ink);
  v.box(-5, 1, -3, 6, 3, 3, col); v.box(5, 1, -3, 7, 2, 3, col2); v.box(-6, 2, -3, -5, 4, 3, P.dslate); v.box(-6, 4, -3, -5, 5, 3, col);   // chasis, morro y alerón
  v.box(-3, 3, -2, 1, 4, 2, P.ink); v.box(-3, 4, -2, -2, 7, 2, P.ink);   // asiento
  v.box(-2, 3, -2, 1, 7, 2, col2 === P.white ? P.navy : col2); v.box(1, 5, -1, 3, 6, 1, P.dslate); v.box(2, 5, -2, 3, 7, 2, P.dslate);   // piloto y volante
  v.ball(-.5, 9, 0, 2.2, (x, y, z) => (x > .8 && y > -1 && y < 1.2) ? P.ink : P.white);   // casco con visera
  v.box(-7, 2, -2, -6, 3, -1, P.steel); v.box(-7, 2, 1, -6, 3, 2, P.steel);   // escapes
  const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; }
Object.assign(FAB, {
  // —— Mario Kart World 1.9.0 ——
  kart: () => kartV(P.red), kart_b: () => kartV(P.blue), kart_v: () => kartV(P.lime, P.dgreen), kart_a: () => kartV(P.yellow, P.orange), kart_m: () => kartV(P.plum, P.pink), kart_n: () => kartV(P.orange, P.amber),
  dron: () => {   // dron con cámara: cuatro rotores (hijos 'rotor') y piloto rojo de grabación
    const v = new Vox(); v.box(-2, 0, -2, 3, 2, 3, P.dslate); v.box(-1, -2, -1, 2, 0, 2, P.ink); v.set(1, -1, 2, P.cyan); v.set(0, 2, 0, P.red); v.luz(P.red, P.cyan);
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { v.box(Math.min(x, 0), 1, 0, Math.max(x, 0) + 1, 2, 1, P.steel); v.box(0, 1, Math.min(z, 0), 1, 2, Math.max(z, 0) + 1, P.steel); v.box(x, 2, z, x + 1, 3, z + 1, P.ink); }
    const w = new THREE.Group(); w.add(v.build({ jit: .03 }));
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { const r = new Vox(); r.box(-3, 0, 0, 4, 1, 1, P.silver); const g = r.build({ jit: 0 }); g.position.set(-.5, 0, -.5); const p = new THREE.Group(); p.add(g); p.position.set(x + .5, 3.2, z + .5); p.name = 'rotor'; w.add(p); }
    return w; },
  carrete: () => {   // carrete de película: dos discos con agujeros y la cinta enrollada; eje en z
    const v = new Vox(); for (const z of [-2, 2]) { for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = x * x + y * y; if (d <= 38 && !(d >= 8 && d <= 22 && ((Math.atan2(y, x) + 7) * 1.6 | 0) % 2)) v.set(x, y, z, P.silver); } }
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (x * x + y * y <= 18) for (let z = -1; z <= 1; z++) v.set(x, y, z, x * x + y * y <= 3 ? P.steel : 0x2a2a36);
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
});
// circuito ovalado (dos rectas de 80 y dos curvas de radio R) → [x, z, yaw] en la distancia u
const OV = { L: 40, R: 20 }; OV.P = 4 * OV.L + 2 * Math.PI * OV.R;
function oval(u) { const { L, R } = OV, A = Math.PI * R; u = ((u % OV.P) + OV.P) % OV.P; let x, z;
  if (u < L) { x = u; z = R; } else if (u < L + A) { const a = Math.PI / 2 - (u - L) / R; x = L + Math.cos(a) * R; z = Math.sin(a) * R; }
  else if (u < 3 * L + A) { x = L - (u - L - A); z = -R; } else if (u < 3 * L + 2 * A) { const a = -Math.PI / 2 - (u - 3 * L - A) / R; x = -L + Math.cos(a) * R; z = Math.sin(a) * R; }
  else { x = -L + (u - 3 * L - 2 * A); z = R; } return [x, z]; }
function enOval(m, u, y = 0) { const [x, z] = oval(u), [x2, z2] = oval(u + 1); m.position.set(x, y, z); m.rotation.set(0, Math.atan2(-(z2 - z), x2 - x), 0); }
const ovD = (x, z) => { const ax = Math.abs(x); return ax <= OV.L ? Math.abs(Math.abs(z) - OV.R) : Math.abs(Math.hypot(ax - OV.L, z) - OV.R); };
Object.assign(FABE, {
  // —— Mario Kart 1: circuito del desierto: óvalo de asfalto con pianos, dunas, cactus, grada y el semáforo de salida ——
  pista_arena: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0099db, 0x7fd0ff, 0xffe6b0]); s.fog = new THREE.Fog(0xffe6b0, 170, 360);
    luces(s, { cielo: 0xfff4e0, suelo: 0xb08a50, amb: 1.5, sol: 0xfff1d6, int: 2.2, dir: [-40, 90, 50], sombra: 110 });
    const v = new Vox();
    for (let x = -110; x < 110; x++) for (let z = -90; z < 90; z++) { const d = ovD(x + .5, z + .5); let c, y = -1;
      if (d < 6) c = (Math.abs(x) < 1.5 && z > 0) ? (((z + (x < 0 ? 1 : 0)) & 1) ? P.white : P.ink) : (hsh(x, 1, z) > .9 ? 0x4a5370 : P.dslate);
      else if (d < 7.5) c = ((Math.floor((x + z) / 2)) & 1) ? P.red : P.white;
      else { c = hsh(x >> 2, 3, z >> 2) > .5 ? P.sand : 0xf0dcb0; if (d > 30) y = Math.round(Math.max(0, Math.sin(x * .05) * Math.cos(z * .07) * 5 + (d - 30) * .06)) - 1; }
      v.set(x, y, z, c); if (y > -1) v.box(x, -1, z, x + 1, y, z + 1, P.tan); }
    for (let i = 0; i < 18; i++) { const x = Math.round(hsh(i, 1, 9) * 200 - 100), z = Math.round(hsh(i, 2, 9) * 160 - 80); if (ovD(x, z) < 14) continue; const h = 6 + (i % 4) * 2;
      v.box(x, 0, z, x + 2, h, z + 2, P.green); v.box(x - 3, 3, z, x, 4, z + 2, P.green); v.box(x - 3, 4, z, x - 2, 7, z + 2, P.green); v.box(x + 2, 4, z, x + 5, 5, z + 2, P.green); v.box(x + 4, 5, z, x + 5, 8, z + 2, P.green); }
    for (let f = 0; f < 5; f++) v.box(-36, f * 2, -37 - f * 3, 36, f * 2 + 2, -34 - f * 3, (x) => f === 4 ? P.slate : (hsh(x, f, 3) > .5 ? [P.red, P.blue, P.yellow, P.lime][x & 3] : P.silver));   // grada
    v.box(-36, 10, -50, 36, 12, -48, P.slate);
    v.box(-2, 0, 9, 0, 18, 11, P.steel); v.box(-2, 0, 31, 0, 18, 33, P.steel); v.box(-2, 18, 9, 0, 20, 33, P.dslate);   // pórtico de salida
    s.add(v.build({ jit: .05 }));
    const KN = ['kart', 'kart_b', 'kart_v', 'kart_a', 'kart_m', 'kart_n'], ks = KN.map(n => { const m = actor(n, 1); s.add(m); return m; });
    const Lz = new Bloques(12, true), B = new Bloques(200); s.add(Lz.im, B.im);
    const luzS = (n, verde) => { Lz.ini(); for (let i = 0; i < 3; i++) Lz.pon(-.5, 16, 15 + i * 6, 1.4, 2.6, 2.6, verde ? P.lime : (i < n ? P.red : 0x3a1a1a)); Lz.fin(); };
    const polvo = (m, t) => { for (let k = 0; k < 4; k++) { const u = (t * 2 + k / 4) % 1, a = m.rotation.y; B.pon(m.position.x - Math.cos(a) * (6 + u * 8), .6 + u * 2, m.position.z + Math.sin(a) * (6 + u * 8) + Math.sin(k * 3) * 2, 1 + u * 1.4, 1 + u * 1.4, 1 + u * 1.4, 0xf0dcb0); } };
    const parrilla = () => ks.forEach((m, i) => { m.position.set(-8 - Math.floor(i / 2) * 11, 0, OV.R + (i % 2 ? 2.6 : -2.6)); m.rotation.set(0, 0, 0); });
    const c = cam(46);
    return { s, c, upd(t) { parrilla(); luzS(0, false); B.ini(); B.fin();
        mira(c, [Math.sin(t * .1) * 6 - 30, 38, 102], [-18, 3, 20], .06); },
      acc: {
        // semáforo rojo, rojo, rojo… ¡verde!: los seis karts salen derrapando hacia la cámara
        salida(lt, dur, t) { const go = 1.25, n = Math.min(3, Math.floor(lt / .4) + 1); luzS(n, lt > go); B.ini();
          ks.forEach((m, i) => { const st = -8 - Math.floor(i / 2) * 11, e = Math.max(0, lt - go - i * .06), d = 14 * e * e + 4 * e; m.position.set(st + d, 0, OV.R + (i % 2 ? 2.6 : -2.6)); m.rotation.set(0, Math.sin(e * 9 + i) * .04, 0); if (e > 0) polvo(m, t + i); });
          B.fin(); const cx = Math.min(ks[2].position.x, 60); mira(c, [cx - 12, 38, 100], [cx, 3, 20], .07); },
        // vuelta al óvalo: los karts toman la curva en fila, adelantándose; la cámara los sigue
        carrera(lt, dur, t) { luzS(0, true); B.ini(); const u0 = 30 + lt * 34;
          ks.forEach((m, i) => { const u = u0 - i * 9 + Math.sin(lt * 1.3 + i) * 3; enOval(m, u); const [x, z] = oval(u), lat = Math.sin(lt * 1.7 + i * 2) * 2.5; const a = m.rotation.y; m.position.x += Math.sin(a) * lat; m.position.z += Math.cos(a) * lat; polvo(m, t + i); });
          B.fin(); const [cx, cz] = oval(u0 - 20); mira(c, [cx * .5, 60, cz * .5 + 90], [cx, 2, cz], .08); },
      } };
  },
  // —— Mario Kart 2: la remezcla en la playa: un circuito de piezas sueltas que se levantan y se recolocan con curvas y un salto nuevos ——
  remezcla: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0099db, 0x8fdcff, 0xe8fbff]); s.fog = new THREE.Fog(0xe8fbff, 170, 360);
    luces(s, { cielo: 0xf0fbff, suelo: 0xc8a870, amb: 1.5, sol: 0xfff1d6, int: 2.2, dir: [-40, 90, 50], sombra: 120 });
    const v = new Vox(); for (let x = -110; x < 110; x++) for (let z = -200; z < 90; z++) { const mar = x > 34 + Math.sin(z * .05) * 4; v.set(x, mar ? -2 : -1, z, mar ? (hsh(x >> 1, 1, z >> 1) > .85 ? P.cyan : (x > 50 ? P.blue : 0x0abde0)) : (hsh(x >> 2, 2, z >> 2) > .5 ? P.sand : 0xf2e0b8)); }
    for (let i = 0; i < 9; i++) { const px = -40 - (i % 2) * 12, pz = 40 - i * 26;   // palmeras de playa hechas aquí mismo
      for (let y = 0; y < 16; y++) v.box(px + Math.round(y * y / 60), y, pz, px + Math.round(y * y / 60) + 2, y + 1, pz + 2, y % 3 ? P.brown : P.dbrown);
      const tx = px + 4, ty = 16; for (let a = 0; a < 6; a++) { const an = a / 6 * 6.283; for (let r = 1; r < 9; r++) v.set(tx + Math.cos(an) * r, ty + 1 - Math.round(r * r / 16), pz + 1 + Math.sin(an) * r, r % 2 ? P.green : P.lime); } v.box(tx - 1, ty, pz, tx + 2, ty + 2, pz + 2, P.dgreen); }
    s.add(v.build({ jit: .04 }));
    const kr = actor('kart', 1), kg = actor('kart_b', 1), dr = actor('dron', 1.1); s.add(kr, kg, dr);
    const N = 46, B = new Bloques(N * 4 + 200), G = new Bloques(120, true); s.add(B.im, G.im);
    const rec = pantalla(8, 3, 64, 24); s.add(rec.m); rotular(rec, ['● REC'], '#e43b44', '#181425', 16);
    // trazado viejo (recto con una curva suave) y trazado nuevo (eses y un salto); f = 0 viejo, 1 nuevo, por pieza
    const via = (sN, f) => { const z = 40 - sN * 220, xa = Math.sin(sN * 3.1) * 6, xb = Math.sin(sN * 9.4) * 15, yb = Math.max(0, Math.sin((sN - .55) / .12 * Math.PI)) * (sN > .55 && sN < .67 ? 7 : 0);
      return [lerp(xa, xb, f), lerp(0, yb, f), z]; };
    const fPieza = (i, k) => ss(clamp(k * 1.8 - i / N * .8, 0, 1));
    const pista = (k, t) => { for (let i = 0; i < N; i++) { const sN = i / N, f = fPieza(i, k), [x, y, z] = via(sN, f), [x2, , z2] = via(sN + 1 / N, f), a = Math.atan2(x2 - x, z2 - z), sube = Math.sin(f * Math.PI) * 14;
        B.pon(x, y + sube, z, 12, 1, 5.2, i % 2 ? P.dslate : 0x4a5370, a); B.pon(x + Math.cos(a) * 6.6, y + sube + .2, z - Math.sin(a) * 6.6, 1.2, 1.2, 5.2, i % 2 ? P.red : P.white, a); B.pon(x - Math.cos(a) * 6.6, y + sube + .2, z + Math.sin(a) * 6.6, 1.2, 1.2, 5.2, i % 2 ? P.white : P.red, a); } };
    const enVia = (m, sN, f) => { const [x, y, z] = via(sN, f), [x2, y2, z2] = via(sN + .01, f); m.position.set(x, y + .8, z); m.rotation.set(0, Math.atan2(-(x2 - x), -(z2 - z)) * 0 + Math.atan2(-(z2 - z), x2 - x), 0); };
    const fantasma = () => { G.ini(); for (let i = 0; i < 60; i++) { const [x, , z] = via(i / 60, 0); G.pon(x, .6, z, 1, .4, 1, P.cyan); } G.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); pista(0, t); B.fin(); G.ini(); G.fin(); kg.visible = false; dr.visible = false; rec.m.visible = false; enVia(kr, .1, 0);
        mira(c, [Math.sin(t * .1) * 6, 52, 96], [0, 0, -40], .02); },
      acc: {
        // el kart recorre de memoria el trazado de siempre, marcado con puntos azules
        pregunta(lt, dur, t) { B.ini(); pista(0, t); B.fin(); fantasma(); kg.visible = false; dr.visible = false; rec.m.visible = false; const sN = clamp(lt / dur, 0, 1) * .6 + .05; enVia(kr, sN, 0);
          const [x, , z] = via(sN, 0); mira(c, [x - 10, 40, z + 70], [x, 2, z - 20], .04); },
        // las piezas saltan una a una y caen formando eses y un salto; el kart estrena las curvas nuevas
        remezcla(lt, dur, t) { const k = clamp(lt / (dur * .7), 0, 1); B.ini(); pista(k, t); B.fin(); G.ini(); G.fin(); kg.visible = false; dr.visible = false; rec.m.visible = false;
          const sN = clamp((lt - dur * .55) / (dur * .45), 0, 1) * .8 + .02; enVia(kr, sN, 1); if (k < 1) kr.position.y += 0; const q = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(-30, 10, q), lerp(70, 60, q), lerp(90, 80, q)], [0, 0, lerp(-50, -70, q)], .02); },
        // dos karts por las eses nuevas; un dron con cámara los sigue y graba: ● REC
        grabar(lt, dur, t) { B.ini(); pista(1, t); B.fin(); G.ini(); G.fin(); kg.visible = dr.visible = rec.m.visible = true; const sN = .15 + clamp(lt / dur, 0, 1) * .45;
          enVia(kr, sN, 1); enVia(kg, sN - .035, 1); const [x, y, z] = via(sN - .01, 1); dr.position.set(x + 6, y + 12 + Math.sin(t * 3) * .6, z + 10); dr.rotation.y = Math.PI * .8;
          dr.children.forEach(ch => { if (ch.name === 'rotor') ch.rotation.y = t * 30; }); rec.m.position.set(x + 6, y + 19, z + 10); rec.m.lookAt(c.position); rec.m.visible = Math.floor(t * 2) % 2 === 0;
          mira(c, [x - 26, y + 42, z + 90], [x + 2, y + 6, z - 8], .04); },
      } };
  },
  // —— Mario Kart 3: el salón de las repeticiones: sofá, alfombra, la tele con el menú y la estantería de carretes ——
  sala_replay: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x262b44); s.fog = new THREE.Fog(0x262b44, 140, 260);
    luces(s, { cielo: 0xfff0e0, suelo: 0x5a4a5a, amb: 1.5, sol: 0xfff1d6, int: 1.5, dir: [30, 80, 60], sombra: 90 });
    const v = new Vox(); v.box(-60, -1, -50, 60, 0, 60, (x, y, z) => (z % 4 === 0) ? P.dbrown : P.brown);
    v.box(-60, 0, -52, 60, 44, -50, (x, y) => (y < 3 ? P.white : ((x >> 3) & 1 ? 0x5a6988 : 0x506080))); for (const sx of [-62, 60]) v.box(sx, 0, -50, sx + 2, 44, 60, 0x506080);
    v.box(-24, 0, -48, 24, 6, -38, P.dbrown); v.box(-24, 6, -48, 24, 7, -37, P.tan);   // mueble de la tele
    v.box(-30, 0, -16, 30, 1, 40, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.plum : P.rose);   // alfombra
    v.box(-26, 0, 34, 26, 6, 44, P.navy); v.box(-26, 6, 40, 26, 16, 44, P.navy); v.box(-28, 0, 34, -24, 11, 44, P.blue); v.box(24, 0, 34, 28, 11, 44, P.blue);   // sofá
    v.box(36, 0, -46, 58, 2, -10, P.dbrown); v.box(36, 14, -46, 58, 15, -10, P.dbrown); v.box(36, 28, -46, 58, 29, -10, P.dbrown); v.box(56, 0, -46, 58, 30, -10, P.dbrown);   // estantería
    v.box(28, 0, -46, 36, 8, -38, P.slate); v.box(29, 8, -45, 35, 9, -39, P.ink);   // papelera
    s.add(v.build({ jit: .04 }));
    const tv = pantalla(40, 22.5, 192, 108); tv.m.position.set(0, 21, -47); s.add(tv.m);
    const rl = Array.from({ length: 6 }, () => { const m = actor('carrete', .48); s.add(m); return m; });
    const mini = Array.from({ length: 24 }, (_, i) => { const m = actor(['kart', 'kart_b', 'kart_v', 'kart_a', 'kart_m', 'kart_n'][i % 6], .55); s.add(m); return m; });
    const B = new Bloques(80); s.add(B.im);
    const KC = ['#e43b44', '#0099db', '#63c74d', '#fee761', '#68386c', '#f77622'];
    const dibTV = (modo, k, t) => { const { g, cv, tex } = tv, W2 = cv.width, H2 = cv.height; g.fillStyle = '#181425'; g.fillRect(0, 0, W2, H2);
      if (modo === 'menu') { g.fillStyle = '#feae34'; g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText('MENÚ PRINCIPAL', W2 / 2, 18);
        ['CARRERA', 'KO TOUR', 'REPETICIÓN', 'OPCIONES'].forEach((o, i) => { const sel = i === 2; g.fillStyle = sel ? '#124e89' : '#262b44'; g.fillRect(40, 28 + i * 19, W2 - 80, 16); g.fillStyle = sel ? '#ffffff' : '#8b9bb4'; g.fillText((sel ? '> ' : '') + o, W2 / 2, 40 + i * 19); }); }
      else { const cx = W2 / 2, cy = H2 / 2 + 8, sx = 1.25, sz = 1.05; g.strokeStyle = '#5a6988'; g.lineWidth = 10; g.beginPath(); for (let u = 0; u <= OV.P; u += 4) { const [x, z] = oval(u); u ? g.lineTo(cx + x * sx, cy + z * sz) : g.moveTo(cx + x * sx, cy + z * sz); } g.stroke();
        for (let i = 0; i < 6; i++) { const [x, z] = oval(k * 500 - i * 12); g.fillStyle = KC[i]; g.fillRect(cx + x * sx - 3, cy + z * sz - 3, 6, 6); }
        g.fillStyle = Math.floor(t * 2) % 2 ? '#e43b44' : '#ffffff'; g.font = 'bold 13px monospace'; g.textAlign = 'left'; g.fillText(modo === 'lleno' ? 'MEMORIA LLENA' : '▶ REPETICIÓN', 8, 15); }
      tex.needsUpdate = true; };
    const estante = (k) => { rl.forEach((m, i) => { const slot = i - k; m.visible = slot > -1.2 && slot < 5.5; const z = -42 + slot * 7;
        if (slot < 0) { const f = clamp(-slot / 1.2, 0, 1); m.position.set(lerp(46, 32, f), lerp(18.4, 6, f * f), -42); m.rotation.set(f * 3, Math.PI / 2, 0); }
        else { m.position.set(46, 18.4, z); m.rotation.set(0, Math.PI / 2, 0); } }); };
    const c = cam(46);
    const nada = () => { mini.forEach(m => m.visible = false); };
    return { s, c, upd(t) { nada(); estante(0); dibTV('menu', 0, t); B.ini(); B.fin();
        mira(c, [Math.sin(t * .1) * 6, 34, 86], [4, 18, -30], .02); },
      acc: {
        // el cursor baja hasta REPETICIÓN y la tele reproduce la carrera vista desde arriba
        repeticion(lt, dur, t) { nada(); estante(0); dibTV(lt < dur * .35 ? 'menu' : 'rep', (lt - dur * .35) / 6, t); const q = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(-6, 0, q), lerp(30, 24, q), lerp(80, 50, q)], [0, 21, -46], -.02); },
        // la estantería está llena de carretes: entra uno nuevo por la derecha y el más antiguo cae a la papelera
        memoria(lt, dur, t) { nada(); const k = ss(clamp((lt - .4) / (dur * .6), 0, 1)); estante(k); dibTV('lleno', lt / 6, t); const q = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(-50, -42, q), 30, lerp(-20, -24, q)], [42, 14, -24], .02); },
        // veinticuatro karts en miniatura forman la parrilla sobre la alfombra, de dos en dos
        parrilla(lt, dur, t) { estante(1); dibTV('rep', lt / 6, t); mini.forEach((m, i) => { const f = ss(clamp(lt * 3 - i * .1, 0, 1)); m.visible = f > 0; m.position.set(-16.5 + (i % 4) * 11, lerp(14, 2, f), -10 + Math.floor(i / 4) * 8.5); m.rotation.set(0, -Math.PI / 2, 0); });
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-24, -6, q), 62, 96], [0, 2, 12], .03); },
      } };
  },
});

// ———————————— 26/11/2026: el cráter de Dimorphos (Hera), la jornada de reflexión del 29-N y el gol 987 de Cristiano ————————————
// roca de asteroide: tonos de gris y pardo por ruido (para Vox.ball / funciones de color)
const roca = (x, y, z, s = 0) => { const h = hsh(x >> 1, y >> 1, (z >> 1) + s), k = hsh(x, y, z + s); return k > .93 ? P.silver : h > .66 ? P.steel : h > .33 ? P.slate : (k > .5 ? 0x6b5e58 : P.dslate); };
// Dimorphos: roca alargada (13 × 9 × 9); con cráter = una cara entera hundida en cuenco (en +x), con fondo de roca fresca más clara
function dimV(crater) { const v = new Vox();
  for (let x = -7; x <= 7; x++) for (let y = -5; y <= 5; y++) for (let z = -5; z <= 5; z++) { const n = hsh(x >> 1, y >> 1, z >> 1) * .22; if ((x / 7) ** 2 + (y / 4.8) ** 2 + (z / 4.8) ** 2 <= 1 + n - .1) v.set(x, y, z, roca(x, y, z, 7)); }
  if (crater) { for (let x = -1; x <= 8; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) if ((x - 11) ** 2 + y * y + z * z < 62) v.del(x, y, z);
    for (const [k, c] of [...v.m]) { const [x, y, z] = k.split(',').map(Number); const d = (x - 11) ** 2 + y * y + z * z; if (d < 78 && x > 1) v.m.set(k, d < 70 ? (hsh(x, y, z) > .5 ? P.silver : 0xa8a8b8) : P.sand); } }
  const w = new THREE.Group(); w.add(v.build({ jit: .06, centrar: true })); return w; }
Object.assign(FAB, {
  asteroide: () => {   // Didymos: peonza de roca de ~30 cubos con una cresta en el ecuador
    const v = new Vox(); v.ball(0, 0, 0, 14, (x, y, z) => roca(x, y, z), .82); for (let a = 0; a < 6.283; a += .05) { const r = 14.4; v.set(Math.cos(a) * r, 0, Math.sin(a) * r, P.steel); v.set(Math.cos(a) * r, 1, Math.sin(a) * r, P.slate); }
    for (let i = 0; i < 9; i++) { const a = hsh(i, 1, 4) * 6.283, b = (hsh(i, 2, 4) - .5) * 2, cx = Math.cos(a) * Math.cos(b) * 13, cy = Math.sin(b) * 11, cz = Math.sin(a) * Math.cos(b) * 13; v.ball(cx, cy, cz, 2.2 + hsh(i, 3, 4) * 1.5, P.dslate); }
    const w = new THREE.Group(); w.add(v.build({ jit: .05, centrar: true })); return w; },
  dimorphos: () => dimV(true), dimorphos0: () => dimV(false),
  dart: () => {   // nave DART: caja dorada con antena y dos paneles solares enrollables largos; morro (cámara) hacia +x
    const v = new Vox(); v.box(-2, -2, -2, 3, 3, 3, (x, y, z) => (x + y + z) & 1 ? P.amber : P.yellow); v.box(3, -1, -1, 4, 2, 2, P.ink); v.set(4, 0, 0, P.cyan); v.luz(P.cyan);
    for (const s of [-1, 1]) { v.box(0, 0, s > 0 ? 3 : -4, 1, 1, s > 0 ? 6 : -3, P.silver); v.cyl(.5, s * 10, 0, 1, 4.6, (x, y, z) => (Math.abs(x) + Math.abs(z)) % 3 === 0 ? P.silver : P.navy); }
    v.box(-4, -1, -1, -2, 2, 2, P.silver); v.cyl(-4.5, 0, -1, 0, 2, P.white);
    const w = new THREE.Group(); const g = v.build({ jit: .04, centrar: true }); w.add(g); return w; },
  hera: () => {   // sonda europea Hera: cuerpo dorado, dos alas de paneles en cruz, antena plato y cámara (hacia +x)
    const v = new Vox(); v.box(-3, -3, -3, 4, 4, 4, (x, y, z) => (y % 2 ? P.amber : P.orange)); v.box(4, -1, -1, 6, 2, 2, P.ink); v.set(6, 0, 0, P.cyan); v.luz(P.cyan);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) v.box(-2, 0, s > 0 ? 4 + k * 5 : -8 - k * 5, 3, 1, s > 0 ? 8 + k * 5 : -4 - k * 5, (x, y, z) => (x + z) % 2 ? P.navy : P.blue);
    v.box(0, 0, 4, 1, 1, 19, P.silver); v.box(0, 0, -19, 1, 1, -4, P.silver);
    for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 18) v.set(x, 5 + Math.round((x * x + z * z) / 9), z, P.white);
    const w = new THREE.Group(); w.add(v.build({ jit: .04, centrar: true })); return w; },
});
// fondo espacial común: estrellas y un Sol lejano
function espacio(s) { s.background = new THREE.Color(0x07060e); estrellas(s, 420, 320, -200); const sol = bola(0xfff1c0, 6); sol.position.set(-220, 90, -260); s.add(sol);
  s.add(new THREE.HemisphereLight(0x9aa8c8, 0x1a1a2a, .55)); const d = new THREE.DirectionalLight(0xfff1d6, 2.8); d.position.set(-60, 40, 30); s.add(d); return d; }
Object.assign(FABE, {
  // —— Dimorphos 1: el sistema doble en el espacio: Didymos grande, Dimorphos pequeño; DART se estrella y salta el polvo ——
  didymos: () => {
    const s = new THREE.Scene(); espacio(s);
    const dy = actor('asteroide', 1), dm = actor('dimorphos', 1), d0 = actor('dimorphos0', 1), dt = actor('dart', .9); s.add(dy, dm, d0, dt);
    const fl = bola(0xffffff, 1); fl.material.transparent = true; s.add(fl); const B = new Bloques(260, true); s.add(B.im);
    const P0 = new THREE.Vector3(40, 0, 0);
    const base = (t, crater) => { dy.rotation.y = t * .25; dm.position.copy(P0); d0.position.copy(P0); dm.visible = crater; d0.visible = !crater; dm.rotation.set(0, 0, 0); d0.rotation.set(0, 0, 0); dt.visible = false; fl.visible = false; B.ini(); B.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { base(t, true); mira(c, [P0.x + 34, 10, 30], [P0.x - 6, 0, 0], .0); },
      acc: {
        // la cámara llega desde lejos hasta la cara hundida de Dimorphos, con Didymos detrás
        llegada(lt, dur, t) { base(t, true); const q = ss(clamp(lt / dur, 0, 1)), d = lerp(90, 34, q), a = lerp(.9, .55, q);
          mira(c, [P0.x + Math.cos(a) * d, lerp(22, 6, q), Math.sin(a) * d], [P0.x - 4, -2, 0], -.02); },
        // DART cruza el cuadro y se estrella contra la cara de Dimorphos: destello, chorro de polvo y cráter
        choque(lt, dur, t) { const ti = dur * .5, hit = lt > ti; base(t, hit); const k = clamp(lt / ti, 0, 1);
          if (!hit) { dt.visible = true; dt.position.set(P0.x + lerp(44, 7, k), lerp(4, 0, k), lerp(14, 0, k)); dt.lookAt(P0); dt.rotateY(-Math.PI / 2); }
          else { const e = lt - ti; fl.visible = e < .9; fl.scale.setScalar(2 + e * 22); fl.material.opacity = clamp(1 - e / .9, 0, 1);
            B.ini(); for (let i = 0; i < 240; i++) { const a = (hsh(i, 1, 1) - .5) * 1.9, b = (hsh(i, 2, 1) - .5) * 1.9, v = 8 + hsh(i, 3, 1) * 22, r = e * v, sz = Math.max(.2, 1.2 - e * .25);
              B.pon(P0.x + 6 + Math.cos(a) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(a) * Math.cos(b) * r, sz, sz, sz, i % 3 ? 0xd8c8b0 : P.white); } B.fin(); }
          mira(c, [P0.x + 34, 12, 62], [P0.x + 16, 0, 6], .02); },
      } };
  },
  // —— Dimorphos 2: la defensa planetaria: la Tierra, una roca que se acerca y la nave que la empuja ——
  defensa: () => {
    const s = new THREE.Scene(); espacio(s);
    const v = new Vox(); v.ball(0, 0, 0, 20, (x, y, z) => { const n = hsh(x >> 2, y >> 2, z >> 2) + hsh(x >> 1, y >> 1, z >> 1) * .3; if (Math.abs(y) > 17) return P.white; return n > .95 ? P.white : n > .78 ? (Math.abs(y) < 7 ? P.sand : P.green) : n > .72 ? P.lime : (n < .2 ? P.navy : P.blue); });
    const tierra = v.build({ jit: .04, centrar: true }); s.add(tierra); const at = bola(0x7fd0ff, 21.5); at.material.transparent = true; at.material.opacity = .14; s.add(at);
    const rk = actor('asteroide', .45), dt = actor('dart', .9); s.add(rk, dt);
    const B = new Bloques(420, true); s.add(B.im); const fl = bola(0xffffff, 1); fl.material.transparent = true; s.add(fl);
    const c = cam(46);
    const nada = (t) => { tierra.rotation.y = t * .15; rk.visible = dt.visible = fl.visible = false; B.ini(); B.fin(); };
    // ruta de la roca: hacia la Tierra (vieja) o desviada (nueva) a partir de u = .5
    const ruta = (u, desv) => { const x = lerp(-150, 10, u), z = lerp(-70, 5, u), y = lerp(30, 0, u) + (desv ? Math.max(0, u - .5) ** 1.6 * 110 : 0); return [x, y, z]; };
    return { s, c, upd(t) { nada(t); mira(c, [30, 20, 90], [0, 0, 0], .02); },
      acc: {
        // en el espacio, la nave avanza despacio hacia una roca; la cámara las rodea (¿por qué?)
        pregunta(lt, dur, t) { nada(t); rk.visible = dt.visible = true; const o = new THREE.Vector3(-120, 20, -40); rk.position.copy(o); rk.rotation.set(t * .3, t * .2, 0);
          const k = clamp(lt / dur, 0, 1); dt.position.set(o.x + lerp(40, 22, k), o.y + 2, o.z + lerp(14, 6, k)); dt.lookAt(o); dt.rotateY(-Math.PI / 2);
          const a = .6 + lt * .12; mira(c, [o.x + 12 + Math.cos(a) * 84, o.y + 18, o.z + Math.sin(a) * 84], [o.x + 12, o.y, o.z + 4], .04); },
        // un escudo de satélites (cubos azules) se monta alrededor de la Tierra
        escudo(lt, dur, t) { nada(t); B.ini(); const N = 140, k = clamp(lt / (dur * .8), 0, 1);
          for (let i = 0; i < N; i++) { const f = ss(clamp(k * 1.6 - i / N * .6, 0, 1)); if (f <= 0) continue; const a = i * 2.399 + t * .2, y = 1 - 2 * (i + .5) / N, rr = Math.sqrt(1 - y * y), R2 = lerp(90, 30, f);
            B.pon(Math.cos(a) * rr * R2, y * R2, Math.sin(a) * rr * R2, 1.4, 1.4, 1.4, i % 7 ? P.cyan : P.white); } B.fin();
          const a = lt * .1; mira(c, [Math.sin(a) * 30 + 10, 26, 110], [0, 6, 0], -.02); },
        // la roca viene hacia la Tierra (rastro rojo); la nave la golpea y su rastro se curva (verde) y pasa de largo
        empujar(lt, dur, t) { nada(t); rk.visible = true; const u = clamp(lt / dur, 0, 1) * .95, hit = u > .5; const [x, y, z] = ruta(u, hit); rk.position.set(x, y, z); rk.rotation.set(t * .5, t * .3, 0);
          B.ini(); for (let i = 0; i < 60; i++) { const w = i / 60; if (w > .5 && hit) break; const [a, b, cc] = ruta(w, false); B.pon(a, b, cc, .9, .9, .9, w < u ? 0x7a2030 : P.red); }
          if (hit) for (let i = 30; i < 60; i++) { const w = i / 60, [a, b, cc] = ruta(w, true); B.pon(a, b, cc, 1, 1, 1, w < u ? P.dgreen : P.lime); }
          B.fin(); if (!hit) { dt.visible = true; const k = clamp(u / .5, 0, 1), [hx2, hy, hz] = ruta(.5, false); dt.position.set(hx2 + lerp(70, 0, k), hy + lerp(-30, 0, k), hz + lerp(50, 0, k)); dt.lookAt(rk.position); dt.rotateY(-Math.PI / 2); }
          else { const e = (u - .5) * dur; fl.visible = e < .6; const [hx2, hy, hz] = ruta(.5, false); fl.position.set(hx2, hy, hz); fl.scale.setScalar(2 + e * 18); fl.material.opacity = clamp(1 - e / .6, 0, 1); }
          mira(c, [-24, 70, 215], [-40, 8, -20], .02); },
      } };
  },
  // —— Dimorphos 3: la visita de Hera: órbitas, fotos de la cara hundida, tumbos con rocas y la comparación con un campo ——
  hera_sonda: () => {
    const s = new THREE.Scene(); espacio(s);
    const dy = actor('asteroide', 1), dm = actor('dimorphos', 1), he = actor('hera', .8), big = actor('dimorphos', 5.6); s.add(dy, dm, he, big);
    const B = new Bloques(520, true); s.add(B.im); const fl = bola(0xffffff, 1.4); fl.material.transparent = true; s.add(fl);
    const v = new Vox(); const FX = 300; cesped(v, FX - 26, FX + 26, -34, 34, -34, { lineas: false });
    v.box(FX - 26, 0, -34, FX + 26, 1, -33, P.white); v.box(FX - 26, 0, 33, FX + 26, 1, 34, P.white); v.box(FX - 26, 0, -34, FX - 25, 1, 34, P.white); v.box(FX + 25, 0, -34, FX + 26, 1, 34, P.white); v.box(FX - 26, 0, 0, FX + 26, 1, 1, P.white);
    for (const z of [-34, 33]) { v.box(FX - 4, 0, z, FX - 3, 5, z + 1, P.white); v.box(FX + 3, 0, z, FX + 4, 5, z + 1, P.white); v.box(FX - 4, 5, z, FX + 4, 6, z + 1, P.white); }
    const campo = v.build({ jit: .05 }); s.add(campo);
    const P0 = new THREE.Vector3(40, 0, 0), c = cam(46);
    const base = (t) => { dy.rotation.y = t * .25; dm.position.copy(P0); dm.rotation.set(0, 0, 0); he.visible = false; big.visible = false; fl.visible = false; B.ini(); B.fin(); };
    return { s, c, upd(t) { base(t); mira(c, [P0.x + 30, 8, 26], [P0.x, 0, 0], .0); },
      acc: {
        // vista desde arriba: la órbita vieja (roja, más grande) y la nueva (verde, más pequeña); Dimorphos pasa de una a otra
        orbita(lt, dur, t) { base(t); const k = clamp(lt / dur, 0, 1), sw = ss(clamp((k - .35) / .25, 0, 1)), R2 = lerp(46, 38, sw), a = lt * .9;
          dm.position.set(Math.cos(a) * R2, 0, Math.sin(a) * R2); dm.rotation.y = -a;
          B.ini(); for (let i = 0; i < 90; i++) { const b = i / 90 * 6.283; B.pon(Math.cos(b) * 46, 0, Math.sin(b) * 46, .9, .9, .9, P.red); if (sw > 0 && i / 90 < sw) B.pon(Math.cos(b) * 38, 0, Math.sin(b) * 38, 1.1, 1.1, 1.1, P.lime); } B.fin();
          mira(c, [0, 150, 70], [0, 0, 0], -.05); },
        // Hera llega junto a la cara hundida y hace fotos (destellos)
        foto(lt, dur, t) { base(t); he.visible = true; const k = ss(clamp(lt / (dur * .5), 0, 1)); he.position.set(P0.x + lerp(40, 16, k), lerp(10, 3, k), lerp(16, 5, k)); he.lookAt(P0); he.rotateY(-Math.PI / 2);
          const ph = (lt - dur * .45) % 1.1; if (lt > dur * .45 && ph < .25) { fl.visible = true; fl.position.copy(he.position).lerp(P0, .25); fl.scale.setScalar(1 + ph * 4); fl.material.opacity = 1 - ph / .25; }
          mira(c, [P0.x + 54, 18, 46], [P0.x + 8, 0, 2], .02); },
        // Dimorphos gira descontrolado, en tres ejes, rodeado de cientos de rocas pequeñas
        tumbos(lt, dur, t) { base(t); dm.rotation.set(lt * .9, lt * .55, Math.sin(lt * .7) * 1.2); B.ini();
          for (let i = 0; i < 380; i++) { const r = 10 + hsh(i, 1, 2) * 16, a = hsh(i, 2, 2) * 6.283 + lt * (.15 + hsh(i, 4, 2) * .2), inc = (hsh(i, 3, 2) - .5) * 1.6, sz = .3 + hsh(i, 5, 2) * .6;
            B.pon(P0.x + Math.cos(a) * r, Math.sin(a) * r * Math.sin(inc), Math.sin(a) * r * Math.cos(inc), sz, sz, sz, hsh(i, 6, 2) > .5 ? P.steel : P.slate); } B.fin();
          const a = .4 + lt * .1; mira(c, [P0.x + Math.cos(a) * 52, 12, Math.sin(a) * 52], [P0.x, 0, 0], .02); },
        // tamaño: Dimorphos a escala junto a un campo de fútbol (1 m = 2 cubos: el campo mide 105 m y la roca unos 151)
        medida(lt, dur, t) { base(t); big.visible = true; big.position.set(FX, 20, -76); big.rotation.set(0, Math.PI / 2 + Math.sin(t * .2) * .1, 0);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [FX + lerp(30, 10, q), lerp(175, 160, q), lerp(135, 120, q)], [FX, 0, -34], .03); },
      } };
  },
});

// —— jornada de reflexión ——
Object.assign(FAB, {
  megafono: () => {   // megáfono rojo y blanco: boca hacia +x
    const v = new Vox(); for (let x = 0; x <= 10; x++) { const r = 1.4 + x * .42; for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(y, z); if (d <= r && d > r - 1.2) v.set(x, y, z, x > 8 ? P.white : P.red); } }
    v.box(-4, -1, -1, 1, 2, 2, P.ink); v.box(-2, -6, -1, 0, -1, 1, P.dslate); v.cyl(-4, 0, -1, 2, 1.5, P.silver);
    const w = new THREE.Group(); w.add(v.build({ jit: .04, centrar: true })); return w; },
  valla: () => {   // valla publicitaria: dos patas y un marco de 24 × 14 (el cartel es una pantalla aparte en z = +1.2)
    const v = new Vox(); v.box(-9, 0, 0, -7, 12, 1, P.steel); v.box(7, 0, 0, 9, 12, 1, P.steel); v.box(-13, 12, 0, 13, 28, 1, P.dslate); v.box(-13, 11, 0, 13, 12, 2, P.slate); v.box(-12, 28, 1, -11, 30, 2, P.amber); v.box(11, 28, 1, 12, 30, 2, P.amber); v.luz(P.amber);
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  sobre_voto: () => {   // sobre de votación con la papeleta asomando
    const v = new Vox(); v.box(-6, 0, -4, 6, 1, 4, P.sand); for (let x = -6; x < 6; x++) { const h = 4 - Math.abs(x + .5) * .66; v.box(x, 1, 4 - Math.max(1, Math.round(h)), x + 1, 2, 4, 0xd8c098); }
    v.box(-4, 1, -3, 4, 2, 0, P.white); v.box(-3, 2, -3, 3, 2.5, -2, P.dslate);
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
});
Object.assign(FABE, {
  // —— 29-N 1: la plaza del último mitin, de noche: escenario con focos, altavoces, pantalla y público con banderitas ——
  plaza_mitin: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b0b22, 0x262b44, 0x3a4466]); s.fog = new THREE.Fog(0x262b44, 150, 300);
    s.add(new THREE.HemisphereLight(0x8090c0, 0x302838, .9)); const sp = new THREE.PointLight(0xffe6b0, 900, 160, 1.6); sp.position.set(0, 40, 10); s.add(sp);
    const v = new Vox(); v.box(-90, -1, -60, 90, 0, 90, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.slate : P.steel);
    v.box(-34, 0, -30, 34, 6, -8, P.dslate); v.box(-34, 6, -30, 34, 7, -8, P.dbrown);   // escenario
    for (const sx of [-34, 32]) { v.box(sx, 7, -30, sx + 2, 44, -28, P.ink); } v.box(-34, 42, -30, 34, 44, -28, P.ink);   // pórtico
    for (const sx of [-30, 24]) v.box(sx, 7, -26, sx + 6, 24, -20, (x, y) => y % 3 ? P.ink : P.dslate);   // altavoces
    for (let i = 0; i < 6; i++) { const z = -70 - (i % 3) * 14, x = -80 + i * 32; pisos(v, x, z, 26, 40 + (i % 3) * 8, [P.brown, P.tan, P.rose][i % 3]); }
    s.add(v.build({ jit: .05 }));
    const L = new Bloques(40, true), B = new Bloques(900); s.add(L.im, B.im);
    const scr = pantalla(36, 18, 144, 72); scr.m.position.set(0, 27, -28.5); s.add(scr.m);
    const atrilM = actor('megafono', .9); s.add(atrilM);
    const gente = Array.from({ length: 110 }, (_, i) => [-40 + (i % 14) * 6 + hsh(i, 1, 5) * 3, 6 + Math.floor(i / 14) * 6 + hsh(i, 2, 5) * 2, [P.navy, P.crimson, P.dgreen, P.plum, P.umber, P.blue][i % 6]]);
    const dib = (k, t) => { L.ini(); for (let i = 0; i < 8; i++) { const on = k < 1 - i / 8; L.pon(-28 + i * 8, 43, -27, 3, 2, 2, on ? P.yellow : 0x2a2a36); } L.fin(); sp.intensity = 900 * (1 - k) + 30; };
    const publico = (t, k, ban) => { B.ini(); gente.forEach(([x, z, col], i) => { const sal = clamp(k * 1.5 - hsh(i, 3, 5) * .5, 0, 1); if (sal >= 1) return; const zz = z + sal * 70, xx = x + (x > 0 ? 1 : -1) * sal * 20;
      const salto = k === 0 ? Math.max(0, Math.sin(t * 7 + i)) * .8 : 0; persona(B, xx, salto, zz, col); if (ban && k === 0 && i % 4 === 0) { const ond = Math.sin(t * 6 + i) * .8; B.pon(xx + 1 + ond, 9 + salto, zz, 2.4, 1.6, .2, [P.yellow, P.white, P.cyan, P.orange][i % 4]); B.pon(xx + .8, 7 + salto, zz, .2, 4, .2, P.silver); } }); B.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { dib(0, t); publico(t, 0, true); rotular(scr, ['29-N'], '#fee761', '#124e89', 34); atrilM.position.set(0, 13, -16); atrilM.rotation.set(0, Math.PI / 2, -.3);
        mira(c, [Math.sin(t * .1) * 8, 34, 92], [0, 14, -10], .04); },
      acc: {
        // fiesta de mitin; a mitad, los focos se apagan uno a uno, la pantalla se funde y el público se va a casa
        apagon(lt, dur, t) { const k = ss(clamp((lt - dur * .35) / (dur * .6), 0, 1)); dib(k, t); publico(t, k, true); atrilM.position.set(0, 13 - k * 6, -16); atrilM.rotation.set(0, Math.PI / 2, -.3 + k * 1.2);
          rotular(scr, [''], '#fee761', k > .5 ? '#181425' : '#124e89', 34);
          mira(c, [0, 30, lerp(80, 96, k)], [0, 16, -10], .0); },
        // en la pantalla del escenario pasa la hoja del calendario: VIERNES 27 → SÁBADO 28 (rojo)
        calendario(lt, dur, t) { dib(1, t); publico(t, 1, false); atrilM.position.set(0, 7.5, -16); atrilM.rotation.set(0, Math.PI / 2, .9); const f = lt > dur * .4;
          rotular(scr, f ? ['SÁBADO', '28'] : ['VIERNES', '27'], f ? '#e43b44' : '#181425', '#ffffff', 26, { borde: '#181425' }); const q = ss(clamp(lt / dur, 0, 1));
          mira(c, [0, lerp(34, 28, q), lerp(70, 50, q)], [0, 26, -28], -.02); },
      } };
  },
  // —— 29-N 2: la calle de los carteles: bloques de pisos, vallas, reloj en una farola, gente con el móvil y una furgoneta con megáfono ——
  calle_carteles: () => {
    const s = new THREE.Scene(); s.background = cielo([0x124e89, 0x5a6988, 0xf6757a]); s.fog = new THREE.Fog(0x5a6988, 140, 280);
    luces(s, { cielo: 0xe0e8ff, suelo: 0x6a5a6a, amb: 1.2, sol: 0xffd0a0, int: 1.8, dir: [60, 50, 40], sombra: 110 });
    const v = new Vox(); v.box(-120, -1, -40, 120, 0, 60, (x, y, z) => (z > -8 && z < 12) ? (z === 2 && (x >> 2) & 1 ? P.white : P.dslate) : (((x >> 2) + (z >> 2)) & 1 ? P.silver : P.steel));
    for (let i = 0; i < 8; i++) pisos(v, -118 + i * 30, -40, 26, 30 + (i * 7) % 18, [P.tan, P.brown, P.sand, P.rose][i % 4]);
    v.box(30, 0, 16, 32, 26, 18, P.ink); v.box(26, 26, 16, 36, 36, 18, P.ink); v.box(27, 27, 17, 35, 35, 18.4, P.white);   // farola con reloj
    s.add(v.build({ jit: .05 }));
    const vallas = [-60, -20, 60].map(x => { const m = actor('valla', 1); m.position.set(x, 0, -14); s.add(m); const p = pantalla(25, 15, 100, 60); p.m.position.set(x, 20, -12.8); s.add(p.m); return p; });
    const B = new Bloques(300), H2 = new Bloques(20, true); s.add(B.im, H2.im);
    const van = new Vox(); van.box(-8, 1, -4, 8, 9, 4, P.white); van.box(4, 5, -4, 8, 8, 4, P.cyan); for (const [x, z] of [[-5, -4], [4, -4], [-5, 3], [4, 3]]) van.box(x, 0, z, x + 2, 2, z + 1, P.ink);
    const vg = new THREE.Group(); vg.add(van.build({ jit: .03 })); const mg = actor('megafono', .55); mg.position.set(0, 12, 0); vg.add(mg); s.add(vg);
    const tel = pantalla(14, 26, 56, 104); s.add(tel.m);
    const COL = ['#e43b44', '#124e89', '#3e8948', '#68386c', '#f77622', '#0099db'];
    const carteles = (cubre) => vallas.forEach((p, i) => { const { g, cv, tex } = p; g.fillStyle = COL[i * 2]; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = COL[i * 2 + 1]; g.fillRect(0, 40, cv.width, 20);
      g.fillStyle = '#ffffff'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText('¡VOTA!', 50, 28); g.font = 'bold 14px monospace'; g.fillText('29-N', 50, 55);
      if (cubre > 0) { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, cv.width, cv.height * cubre); } tex.needsUpdate = true; });
    const reloj = (h) => { H2.ini(); const a = h / 12 * 6.283, m = (h % 1) * 6.283; manecilla(H2, 31, 31, 18.6, a, 2.6, .8, P.ink); manecilla(H2, 31, 31, 18.8, m, 3.6, .5, P.red); H2.fin(); };
    const paseo = (t, movil) => { B.ini(); for (let i = 0; i < 16; i++) { const x = ((hsh(i, 1, 7) * 220 + t * (i % 2 ? 4 : -4)) % 220 + 220) % 220 - 110, z = i % 2 ? -6 : 16; persona(B, x, 0, z + hsh(i, 2, 7) * 3, [P.navy, P.crimson, P.dgreen, P.plum, P.umber][i % 5], movil ? { movil: P.cyan } : {}); } B.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { carteles(0); reloj(8.4); paseo(t, false); vg.position.set(-40, 0, 6); tel.m.visible = false;
        mira(c, [Math.sin(t * .1) * 10, 26, 70], [0, 14, -12], .02); },
      acc: {
        // la furgoneta con megáfono recorre la calle de los carteles; la cámara la sigue
        pregunta(lt, dur, t) { carteles(0); reloj(23.5 + lt * .02); paseo(t, false); tel.m.visible = false; const x = lerp(-100, 20, clamp(lt / dur, 0, 1)); vg.position.set(x, 0, 6); mg.rotation.y = Math.sin(t * 3) * .3;
          mira(c, [x + 4, 30, 84], [x + 8, 10, 0], .08); },
        // el reloj llega a las doce: la furgoneta se para y los carteles se tapan de blanco
        medianoche(lt, dur, t) { const h = Math.min(24, 23.6 + lt * .14), k = ss(clamp((lt - dur * .45) / (dur * .4), 0, 1)); carteles(k); reloj(h); paseo(t * .3, false); tel.m.visible = false; vg.position.set(20, 0, 6);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(40, 0, q), lerp(30, 26, q), lerp(66, 84, q)], [lerp(31, 0, q), lerp(26, 16, q), -12], .02); },
        // un móvil gigante en la calle: los anuncios de la campaña salen tachados; la gente mira su móvil
        redes(lt, dur, t) { carteles(1); reloj(24); paseo(t, true); vg.position.set(20, 0, 6); tel.m.visible = true; tel.m.position.set(0, 18, 20); tel.m.lookAt(c.position);
          const { g, cv, tex } = tel, n = Math.min(4, Math.floor(lt / .6) + 1); g.fillStyle = '#181425'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#5a6988'; g.fillRect(0, 0, cv.width, 12);
          for (let i = 0; i < n; i++) { const y = 18 + i * 21; g.fillStyle = '#ffffff'; g.fillRect(4, y, 48, 16); g.fillStyle = COL[i]; g.fillRect(6, y + 2, 10, 12); g.fillStyle = '#8b9bb4'; g.fillRect(19, y + 4, 28, 3); g.fillRect(19, y + 9, 20, 3);
            if (lt > .6 * i + .4) { g.strokeStyle = '#e43b44'; g.lineWidth = 3; g.beginPath(); g.moveTo(4, y); g.lineTo(52, y + 16); g.moveTo(52, y); g.lineTo(4, y + 16); g.stroke(); } } tex.needsUpdate = true;
          mira(c, [0, 26, 74], [0, 16, 12], .02); },
      } };
  },
  // —— 29-N 3: el fin de semana del voto: casa en corte (sábado tranquilo), colegio electoral con cola (domingo) y, al lado, «otro país» con campaña el mismo día ——
  salon_voto: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0099db, 0x7fd0ff, 0xffe6b0]); s.fog = new THREE.Fog(0xffe6b0, 170, 340);
    luces(s, { cielo: 0xfff4e0, suelo: 0x6a6a5a, amb: 1.4, sol: 0xfff1d6, int: 2, dir: [-40, 80, 60], sombra: 130 });
    const v = new Vox(); v.box(-140, -1, -60, 160, 0, 70, (x, y, z) => z > 22 && z < 40 ? P.dslate : (((x >> 3) + (z >> 3)) & 1 ? P.lime : P.green));
    // casa en corte (x −110…−60): suelo de madera, paredes en tres lados, sofá, mesa, lámpara y ventana
    v.box(-112, 0, -20, -60, 1, 14, P.brown); v.box(-112, 1, -22, -60, 30, -20, P.sand); v.box(-114, 1, -22, -112, 30, 14, P.sand); v.box(-60, 1, -22, -58, 30, 14, P.sand);
    v.box(-96, 12, -22, -80, 24, -21, P.cyan); v.box(-104, 1, -16, -78, 6, -8, P.navy); v.box(-104, 6, -16, -78, 12, -13, P.navy); v.box(-92, 1, -2, -76, 6, 6, P.dbrown);
    v.box(-68, 1, -14, -66, 22, -12, P.dslate); v.box(-70, 22, -16, -64, 25, -10, P.yellow); v.luz(P.yellow);
    // colegio electoral (x −20…40): fachada con puerta y letrero
    v.box(-20, 0, -40, 40, 34, -10, (x, y) => y % 5 === 0 ? P.silver : P.tan); v.box(4, 0, -10, 16, 16, -9, P.dbrown); v.box(-12, 22, -10, 32, 30, -9, P.white);
    for (const x of [-16, 22, 30]) v.box(x, 8, -10, x + 6, 18, -9, P.cyan);
    // otro país (x 80…150): edificio de ladrillo con puerta
    v.box(80, 0, -40, 150, 30, -12, (x, y) => (y % 3 === 0 || (x + (y / 3 | 0) * 2) % 6 === 0) ? P.dbrown : P.brown); v.box(110, 0, -12, 120, 14, -11, P.navy);
    s.add(v.build({ jit: .05 }));
    const let1 = pantalla(42, 7, 168, 28); let1.m.position.set(10, 26, -8.8); s.add(let1.m); rotular(let1, ['COLEGIO ELECTORAL'], '#124e89', '#ffffff', 18);
    const let2 = pantalla(36, 7, 144, 28); let2.m.position.set(115, 22, -11.8); s.add(let2.m); rotular(let2, ['POLLING STATION'], '#ffffff', '#124e89', 18);
    const sob = actor('sobre_voto', .8), sob2 = actor('sobre_voto', .8), meg = actor('megafono', .6); s.add(sob, sob2, meg);
    const urn = new Vox(); urn.box(-3, 0, -3, 4, 8, 4, 0x9fe6f0); urn.box(-3, 8, -3, 4, 9, 4, P.navy); urn.box(0, 8, -1, 1, 9, 2, P.ink); const ug = new THREE.Group(); ug.add(urn.build({ jit: .02 })); ug.position.set(10, 0, -4); s.add(ug);
    const B = new Bloques(500); s.add(B.im); const c = cam(46);
    const nada = () => { sob.visible = sob2.visible = meg.visible = false; B.ini(); B.fin(); };
    return { s, c, upd(t) { nada(); mira(c, [10 + Math.sin(t * .1) * 6, 34, 96], [10, 12, -14], .02); },
      acc: {
        // sábado en casa: una persona en el sofá mira dos sobres, con calma, sin carteles ni ruido
        pensar(lt, dur, t) { nada(); B.ini(); persona(B, -91, 6, -10, P.crimson, { s: 1.3 }); B.fin(); sob.visible = sob2.visible = true;
          sob.position.set(-87, 7.2, 1); sob2.position.set(-81, 7.2, 2.5); sob.rotation.y = Math.sin(t * .6) * .2; sob2.rotation.y = -.3 + Math.sin(t * .5 + 1) * .2; const el = Math.floor(lt / 1.4) % 2; (el ? sob2 : sob).position.y = 7.2 + Math.abs(Math.sin(lt * 2.2)) * 1.5;
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [-86 + lerp(-10, 0, q), lerp(40, 32, q), lerp(72, 56, q)], [-86, 8, -6], .02); },
        // domingo: una cola de votantes entra por la puerta, cada uno mete su sobre en la urna transparente
        urnas(lt, dur, t) { nada(); B.ini(); for (let i = 0; i < 9; i++) { const u = lt * 1.6 - i * 1.1; let x, z; if (u < 0) { x = 40 + i * 2; z = 30 + i * 0; x = 30 + (-u) * 5; z = 14; } else { const f = clamp(u / 2, 0, 1); x = lerp(30, 14, f); z = lerp(14, -1, f); }
            if (u > 3.2) continue; persona(B, Math.min(x, 70), 0, z, [P.navy, P.dgreen, P.plum, P.umber, P.crimson, P.blue][i % 6]); if (u > 2 && u < 2.8) B.pon(12, lerp(11, 8, (u - 2) / .8), -.5, 2.4, .3, 1.6, P.sand); } B.fin();
          mira(c, [22, 32, 84], [12, 12, -4], .06); },
        // en otro país se hace campaña hasta el mismo día: gente con pancartas y un megáfono junto al colegio
        fuera(lt, dur, t) { nada(); meg.visible = true; meg.position.set(104, 10 + Math.sin(t * 4) * .3, 4); meg.rotation.set(0, Math.PI * .8, .2); B.ini();
          for (let i = 0; i < 10; i++) { const x = 96 + i * 4 + Math.sin(t + i) * .6, z = 8 + (i % 3) * 3, sal = Math.max(0, Math.sin(t * 6 + i)) * .6; persona(B, x, sal, z, [P.navy, P.crimson, P.amber, P.dgreen][i % 4]);
            if (i % 2) { B.pon(x, 10 + sal, z, .2, 4, .2, P.silver); B.pon(x, 12.5 + sal, z, 5, 3, .3, [P.red, P.blue, P.yellow, P.white][i % 4]); } } B.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(70, 115, q), 34, lerp(118, 110, q)], [115, 12, -8], .06); },
      } };
  },
});

// —— Cristiano 987: futbolista genérico (sin caras ni escudos) ——
function jugadorV(cam, pan, med) { const g = new THREE.Group(), v = new Vox();
  v.box(-2, 7, -1, 2, 13, 1, cam); v.box(-3, 8, -1, -2, 12, 1, cam); v.box(2, 8, -1, 3, 12, 1, cam); v.box(-2, 6, -1, 2, 8, 1, pan);
  v.box(-1, 13, -1, 1, 14, 1, P.skin); v.box(-2, 14, -2, 2, 17, 2, P.skin); v.box(-2, 17, -2, 2, 18, 2, P.dbrown); v.box(-2, 15, -2, 2, 17, -1, P.dbrown);
  v.box(-3, 7, -1, -2, 8, 1, P.skin); v.box(2, 7, -1, 3, 8, 1, P.skin);
  g.add(v.build({ jit: .03 }));
  for (const sx of [-1, 1]) { const p = new Vox(); p.box(-1, -6, -1, 1, 0, 1, (x, y) => y < -5 ? P.ink : y < -2 ? med : P.skin); const pg = p.build({ jit: .03 }); const h = new THREE.Group(); h.add(pg); h.position.set(sx * 1, 6, 0); if (sx > 0) h.name = 'pierna'; g.add(h); }
  return g; }
Object.assign(FAB, {
  jugador_am: () => jugadorV(P.yellow, P.navy, P.yellow), jugador_bl: () => jugadorV(P.white, P.white, P.white), jugador_gr: () => jugadorV(P.silver, P.dslate, P.silver),
  portero: () => jugadorV(P.lime, P.ink, P.lime),
  marcador: () => {   // marcador de estadio sobre dos pilares (la cifra es una pantalla aparte en z = +1.6)
    const v = new Vox(); v.box(-14, 0, 0, -12, 16, 2, P.steel); v.box(12, 0, 0, 14, 16, 2, P.steel); v.box(-18, 16, 0, 18, 34, 2, P.ink); v.box(-18, 34, 0, 18, 35, 2, P.amber); v.luz(P.amber);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
});
// portería de 7,3 × 2,4 m a escala 1 m = 2 cubos, con red de cuadros (en z = zg, mirando a +z)
function porteriaV(v, zg) { v.box(-8, 0, zg, -7, 6, zg + 1, P.white); v.box(7, 0, zg, 8, 6, zg + 1, P.white); v.box(-8, 6, zg, 8, 7, zg + 1, P.white);
  for (let x = -7; x < 7; x++) for (let y = 0; y < 6; y++) if ((x + y) % 2 === 0) v.set(x, y, zg - 4, P.silver); for (let z = zg - 4; z < zg; z++) for (let y = 0; y < 6; y += 2) { v.set(-8, y, z, P.silver); v.set(7, y, z, P.silver); } }
const balonB = (B, x, y, z, s = 1) => { B.pon(x, y, z, 1.1 * s, 1.1 * s, 1.1 * s, P.white); B.pon(x + .2 * s, y + .2 * s, z + .2 * s, .5 * s, .5 * s, .5 * s, P.ink); };
Object.assign(FABE, {
  // —— Cristiano 1: estadio de noche con gradas llenas, focos, portería y marcador ——
  estadio_noche: () => {
    const s = new THREE.Scene(); s.background = cielo([0x07060e, 0x124e89, 0x262b44]); s.fog = new THREE.Fog(0x124e89, 160, 320);
    luces(s, { cielo: 0xd0e0ff, suelo: 0x204030, amb: 1.2, sol: 0xffffff, int: 2.3, dir: [30, 90, 60], sombra: 90 });
    const v = new Vox(); cesped(v, -60, 60, -30, 70, -20, {}); porteriaV(v, -20);
    for (let f = 0; f < 8; f++) v.box(-70, f * 3, -42 - f * 3, 70, f * 3 + 3, -39 - f * 3, (x) => hsh(x, f, 1) > .45 ? [P.yellow, P.navy, P.white, P.yellow][x & 3] : P.dslate);   // grada de fondo
    for (const sx of [-74, 66]) v.box(sx, 0, -70, sx + 8, 70, -62, P.steel); for (const sx of [-76, 64]) v.box(sx, 70, -72, sx + 12, 76, -62, P.white); v.luz(P.white);
    s.add(v.build({ jit: .05 }));
    const mk = actor('marcador', 1); mk.position.set(24, -12, -40); s.add(mk); const scr = pantalla(34, 16, 136, 64); scr.m.position.set(24, 13, -37.8); s.add(scr.m);
    const cr = actor('jugador_am', 1), po = actor('portero', 1), ri = [actor('jugador_gr', 1), actor('jugador_gr', 1)], co = [actor('jugador_am', 1), actor('jugador_am', 1), actor('jugador_am', 1)]; s.add(cr, po, ...ri, ...co);
    const B = new Bloques(300, true); s.add(B.im);
    const cuenta = (txt, sub, col = '#fee761') => rotular(scr, sub ? [txt, sub] : [txt], [col, '#ffffff'], '#181425', sub ? 24 : 34);
    const fija = () => { cr.position.set(-2, 0, 6); cr.rotation.set(0, Math.PI, 0); po.position.set(0, 0, -18); po.rotation.set(0, 0, 0); ri.forEach((m, i) => { m.position.set(-24 + i * 48, 0, 16); m.rotation.set(0, Math.PI, 0); }); co.forEach((m, i) => { m.position.set(-30 + i * 30, 0, 30); m.rotation.set(0, Math.PI, 0); });
      [cr, ...co].forEach(m => m.getObjectByName('pierna').rotation.x = 0); };
    const c = cam(46);
    // tiro: balón desde el punto de penalti (z = 2, 11 m) a la escuadra; el portero se tira al otro lado
    const tiro = (k, B2) => { const x = lerp(0, 5.5, k), y = lerp(.6, 4.8, k) + Math.sin(k * Math.PI) * 1.4, z = lerp(2, -21, k); balonB(B2, x, y, z); };
    return { s, c, upd(t) { fija(); B.ini(); balonB(B, 0, .6, 2); B.fin(); cuenta('987', 'GOLES');
        mira(c, [Math.sin(t * .1) * 6, 22, 60], [0, 6, -14], .0); },
      acc: {
        // el marcador cuenta 985, 986, 987… y se queda en «FALTAN 13» con la portería y el balón en la red
        contador(lt, dur, t) { fija(); cr.position.set(-14, 0, 4); ri.forEach(m => m.position.x += 200); co.forEach(m => m.position.x += 200); const n = Math.min(987, 984 + Math.floor(lt / .45)); cuenta(String(n), n >= 987 ? 'FALTAN 13' : 'GOLES', n >= 987 ? '#fee761' : '#ffffff');
          B.ini(); const k = (lt % .45) / .45; if (n < 987) tiro(k, B); else balonB(B, 5.5, 1, -22); B.fin(); po.rotation.z = 0;
          mira(c, [lerp(0, 11, ss(clamp(lt / dur, 0, 1))), 20, 82], [12, 12, -30], .02); },
        // carrerilla, golpeo y gol: el portero se lanza hacia el lado contrario
        penalti(lt, dur, t) { fija(); ri.forEach(m => m.position.x += 200); co.forEach(m => m.position.x += 200); const tk = 1.1, k = clamp((lt - tk) / .5, 0, 1); cr.position.set(lerp(-5, -1, clamp(lt / tk, 0, 1)), Math.abs(Math.sin(lt * 9)) * (lt < tk ? .5 : 0), lerp(12, 4, clamp(lt / tk, 0, 1)));
          cr.getObjectByName('pierna').rotation.x = lt < tk ? Math.sin(lt * 9) * .5 : lerp(.6, -1.3, clamp((lt - tk) / .25, 0, 1));
          const dv = clamp((lt - tk - .1) / .5, 0, 1); po.position.set(lerp(0, -5, dv), Math.sin(dv * Math.PI) * 2, -18); po.rotation.set(0, 0, dv * 1.3);
          B.ini(); if (lt < tk) balonB(B, 0, .6, 2); else tiro(k, B); B.fin(); cuenta(lt > tk + .5 ? '987' : '986', 'GOLES', lt > tk + .5 ? '#fee761' : '#ffffff');
          mira(c, [-14, 20, 68], [2, 5, -16], .06); },
        // final 2-1: los jugadores de amarillo saltan, cae confeti y suben fuegos artificiales
        victoria(lt, dur, t) { fija(); cuenta('2-1', 'FINAL'); po.rotation.z = 0; [cr, ...co].forEach((m, i) => { m.position.y = Math.max(0, Math.sin(t * 6 + i * 1.3)) * 3; m.rotation.y = Math.PI + Math.sin(t * 2 + i) * .6; });
          cr.position.set(0, cr.position.y, 10); co.forEach((m, i) => m.position.set(-8 + i * 8, m.position.y, 16));
          B.ini(); for (let i = 0; i < 160; i++) { const y = 40 - ((t * 6 + hsh(i, 1, 3) * 40) % 40); B.pon(-30 + hsh(i, 2, 3) * 60 + Math.sin(t + i) * 1.5, y, -10 + hsh(i, 3, 3) * 40, .6, .6, .2, [P.yellow, P.navy, P.white][i % 3]); }
          fuegos(B, t, -50, 50, 50, 75, -60, [P.yellow, P.cyan, P.white]); B.fin();
          mira(c, [0, 26, 86], [6, 14, -10], .06); },
      } };
  },
  // —— Cristiano 2: la sala de la cuenta: un tubo de cristal con la raya de los 1.000 y seis rampas de colores (clubes y selección) ——
  taller_goles: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x262b44); s.fog = new THREE.Fog(0x262b44, 150, 300);
    luces(s, { cielo: 0xfff0e0, suelo: 0x504860, amb: 1.4, sol: 0xffffff, int: 1.7, dir: [30, 90, 70], sombra: 100 });
    const v = new Vox(); v.box(-80, -1, -60, 80, 0, 60, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dslate : P.slate); v.box(-80, 0, -62, 80, 70, -60, P.night);
    for (let y = 0; y < 60; y++) for (let a = 0; a < 6.283; a += .09) if (y < 2 || Math.floor(a / .09) % 9 === 0) v.set(Math.cos(a) * 13, y, -20 + Math.sin(a) * 13, y < 2 ? P.steel : 0x9fe6f0);
    for (let a = 0; a < 6.283; a += .06) v.set(Math.cos(a) * 13.4, 56, -20 + Math.sin(a) * 13.4, P.red); v.luz(P.red);
    const RC = [[0x3e8948, P.white], [P.red, P.red], [P.white, P.white], [P.ink, P.white], [P.red, P.dgreen], [P.yellow, P.navy]];
    RC.forEach(([c1, c2], i) => { const a = Math.PI * (.12 + i * .152), x0 = Math.cos(a) * 60, z0 = -20 - Math.sin(a) * 30 + 40; for (let k = 0; k < 28; k++) { const f = k / 28; v.box(lerp(x0, Math.cos(a) * 14, f), lerp(66, 58, f), lerp(z0, -20 + Math.sin(a) * 0, f), lerp(x0, Math.cos(a) * 14, f) + 3, lerp(66, 58, f) + 1, lerp(z0, -20, f) + 3, k % 4 < 2 ? c1 : c2); } });
    v.box(32, 0, -32, 52, 14, -12, P.steel); v.box(34, 14, -30, 50, 15, -14, P.red);   // cubo de los amistosos
    s.add(v.build({ jit: .04 }));
    const cnt = pantalla(30, 9, 120, 36); cnt.m.position.set(-28, 40, -59); s.add(cnt.m);
    const etq = pantalla(26, 7, 104, 28); etq.m.position.set(42, 32, -11.5); s.add(etq.m); rotular(etq, ['AMISTOSOS: NO'], '#ffffff', '#a22633', 14);
    const etq2 = pantalla(26, 7, 104, 28); etq2.m.position.set(0, 64, -6); s.add(etq2.m); rotular(etq2, ['META: 1.000'], '#e43b44', '#ffffff', 16);
    const B = new Bloques(1400), F = new Bloques(80); s.add(B.im, F.im);
    const tubo = (n) => { const filas = n / 987 * 52 | 0; for (let y = 0; y < filas; y++) for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283 + y * .4, r = 4 + (k % 3) * 3; B.pon(Math.cos(a) * r, 2.5 + y, -20 + Math.sin(a) * r, 1.6, 1, 1.6, k % 5 ? P.white : P.ink); } };
    const cae = (t, rate) => { for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) { const a = Math.PI * (.12 + i * .152), f = ((t * rate + k / 3 + i * .17) % 1), x0 = Math.cos(a) * 60, z0 = -20 - Math.sin(a) * 30 + 40;
      balonB(B, lerp(x0, 0, f) + 1.5, lerp(68, 58, f) + 1, lerp(z0, -20, f) + 1.5, 1.4); } };
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); tubo(120); B.fin(); F.ini(); F.fin(); rotular(cnt, ['0'], '#fee761', '#181425', 26); mira(c, [Math.sin(t * .1) * 10, 50, 104], [0, 34, -20], .0); },
      acc: {
        // el tubo está casi vacío; la cámara sube por él hasta la raya roja de los 1.000
        pregunta(lt, dur, t) { B.ini(); tubo(40); B.fin(); F.ini(); F.fin(); rotular(cnt, ['¿1.000?'], '#fee761', '#181425', 26); const q = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(-14, 10, q), lerp(24, 64, q), 92], [-8, lerp(16, 50, q), -20], .02); },
        // los balones bajan por las seis rampas (colores de cada club y de la selección) y el tubo se llena hasta 987
        suma(lt, dur, t) { const n = Math.round(987 * ss(clamp(lt / (dur * .9), 0, 1))); B.ini(); tubo(Math.max(40, n)); cae(t, .9); B.fin(); F.ini(); F.fin(); rotular(cnt, [String(n)], '#fee761', '#181425', 26);
          mira(c, [Math.sin(lt * .15) * 16, 52, 124], [-6, 34, -20], .02); },
        // un balón gris de amistoso llega por la rampa y rebota al cubo rojo: no entra en la cuenta
        oficiales(lt, dur, t) { B.ini(); tubo(987); B.fin(); rotular(cnt, ['987'], '#fee761', '#181425', 26); F.ini(); for (let i = 0; i < 3; i++) { const f = clamp((lt - i * 1.1) / 1.4, 0, 1); if (f <= 0) continue;
            const x = lerp(10, 42, f), y = 60 - f * 44 + Math.sin(f * Math.PI) * 18, z = lerp(-14, -22, f); F.pon(x, y, z, 1.6, 1.6, 1.6, P.steel); F.pon(x + .3, y + .3, z + .3, .7, .7, .7, P.dslate); } F.fin();
          mira(c, [20, 46, 112], [18, 30, -20], .04); },
      } };
  },
  // —— Cristiano 3: un estadio blanco de día: dos columnas de balones, la de toda la carrera (987) y la del Madrid (450) ——
  madrid_blanco: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0099db, 0x7fd0ff, 0xffffff]); s.fog = new THREE.Fog(0xffffff, 170, 340);
    luces(s, { cielo: 0xffffff, suelo: 0x406040, amb: 1.5, sol: 0xfff8e0, int: 2.2, dir: [-40, 90, 50], sombra: 110 });
    const v = new Vox(); cesped(v, -70, 70, -30, 60, -20, {});
    for (let f = 0; f < 9; f++) v.box(-80, f * 3, -42 - f * 3, 80, f * 3 + 3, -39 - f * 3, (x) => hsh(x, f, 2) > .4 ? [P.white, P.white, P.navy, P.silver][x & 3] : P.steel);
    v.box(-80, 27, -72, 80, 31, -66, P.white);
    s.add(v.build({ jit: .05 }));
    const jg = actor('jugador_bl', 1.4); s.add(jg); const B = new Bloques(1200); s.add(B.im);
    const e1 = pantalla(16, 5, 80, 25), e2 = pantalla(16, 5, 80, 25); s.add(e1.m, e2.m); rotular(e1, ['CARRERA'], '#ffffff', '#3a4466', 14); rotular(e2, ['MADRID'], '#124e89', '#ffffff', 14, { borde: '#124e89' });
    const col = (x, n, cl, k) => { const filas = Math.round(n / 25 * k); for (let y = 0; y < filas; y++) for (let i = 0; i < 25; i++) if (i % 5 < 5) B.pon(x + (i % 5) * 1.6 - 3.2, .6 + y * 1.25, (i / 5 | 0) * 1.6 - 3.2, 1.3, 1.1, 1.3, cl(y, i)); return filas * 1.25; };
    const c = cam(46);
    return { s, c, upd(t) { B.ini(); B.fin(); jg.position.set(0, 0, 14); jg.rotation.set(0, 0, 0); e1.m.visible = e2.m.visible = false; mira(c, [Math.sin(t * .1) * 8, 24, 80], [0, 14, 0], .02); },
      acc: {
        // las dos columnas crecen a la vez: la gris llega a 987 y la blanca se para en 450, casi la mitad
        madrid(lt, dur, t) { const k = ss(clamp(lt / (dur * .8), 0, 1)); B.ini(); const h1 = col(-12, 987, (y, i) => (y + i) % 7 ? P.silver : P.steel, k), h2 = col(12, 450, (y, i) => (y + i) % 7 ? P.white : P.navy, k); B.fin();
          e1.m.visible = e2.m.visible = true; e1.m.position.set(-12, h1 + 4, 5); e2.m.position.set(12, h2 + 4, 5); jg.position.set(22, Math.max(0, Math.sin(t * 5)) * (k >= 1 ? 2 : 0), 12); jg.rotation.set(0, -.5, 0);
          mira(c, [0, 36, 118], [0, 24, 0], .08); },
      } };
  },
});

// ———————————————————— 27/11/2026: las bolas del Gordo, la mesa electoral del 29-N y «Elf 2» ————————————————————
// bombo de la Lotería: jaula esférica de latón (hijo 'giro', gira sobre el eje x) en un soporte; centro de la esfera en y = 20
function bomboV(r = 14, H0 = 20) {
  const w = new THREE.Group(), v = new Vox();
  v.box(-r - 7, 0, -7, r + 8, 2, 8, P.brown); v.box(-r - 6, 2, -6, r + 7, 3, 7, P.amber);
  for (const sx of [-r - 5, r + 4]) { v.box(sx, 3, -1, sx + 2, H0 + 1, 2, P.amber); v.box(sx - 1, 3, -3, sx + 3, 5, 4, P.tan); }
  v.box(r + 6, H0 - 1, 0, r + 7, H0 + 1, 1, P.amber); v.box(r + 7, H0, 0, r + 8, H0 + 8, 1, P.tan); v.box(r + 7, H0 + 7, -2, r + 8, H0 + 8, 1, P.dbrown);
  w.add(v.build({ jit: .05 }));
  const c = new Vox();
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, y, z); if (Math.abs(d - r) > .55) continue;
    const rho = Math.hypot(y, z), fr = (Math.atan2(y, z) / (2 * Math.PI) + 1) * 14, bar = Math.abs(fr - Math.round(fr)) * 2 * Math.PI * rho / 14 < .6;
    if (x % 4 === 0) c.set(x, y, z, P.amber); else if (bar) c.set(x, y, z, P.tan); }
  for (const sx of [-r - 1, r]) c.box(sx, -2, -2, sx + 1, 2, 2, P.brown);
  const g = c.build({ jit: .06 }); g.position.set(-.5, -.5, -.5); const piv = new THREE.Group(); piv.add(g); piv.position.set(0, H0, 0); piv.name = 'giro'; w.add(piv); return w;
}
// bolas de boj dentro del bombo: un montón en el fondo que la jaula arrastra (a = agitación 0..1)
const _bp = (() => { const L = []; for (let i = 0; L.length < 700 && i < 9000; i++) { const x = (hsh(i, 1, 5) * 2 - 1), y = (hsh(i, 2, 5) * 2 - 1), z = (hsh(i, 3, 5) * 2 - 1); if (x * x + y * y + z * z < 1) L.push([x, y, z]); } return L.sort((a, b) => a[1] - b[1]); })();
function bolasBombo(B, cx, cy, cz, r, n, t, a = 0) { const rr = r - 1.6, th = a * .7 + Math.sin(t * 1.3) * .08 * a;
  for (let i = 0; i < Math.min(n, _bp.length); i++) { let [x, y, z] = _bp[i].map(q => q * rr); const yy = y * Math.cos(th) - z * Math.sin(th), zz = y * Math.sin(th) + z * Math.cos(th); y = yy; z = zz;
    if (a > 0) { x += Math.sin(t * 7 + i) * a * 1.2; y += (i % 6 === 0 ? Math.abs(Math.sin(t * 3.1 + i * .7)) * a * rr * 1.1 : Math.sin(t * 6 + i * 1.7) * a); }
    const d = Math.hypot(x, y, z); if (d > rr) { x *= rr / d; y *= rr / d; z *= rr / d; }
    B.pon(cx + x, cy + y, cz + z, 1.15, 1.15, 1.15, [P.sand, P.tan, 0xf3dca0][i % 3], i); } }
// cifras de 3×5 para grabar en las bolas
const DIG = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111' };
Object.assign(FAB, {
  bombo: () => bomboV(),
  bola_boj: () => {   // bola de madera de boj con el número grabado (07) por delante y por detrás
    const v = new Vox(), r = 7; v.ball(0, 0, 0, r, (x, y, z) => hsh(x, y * 3, z) > .8 ? P.tan : P.sand);
    for (const sz of [1, -1]) ['0', '7'].forEach((d, k) => { for (let i = 0; i < 15; i++) if (DIG[d][i] === '1') { const x = (k ? 1 : -3) + (i % 3) * (sz), y = 2 - (i / 3 | 0); const xx = sz > 0 ? x : -x; v.set(xx, y, sz * Math.round(Math.sqrt(Math.max(0, r * r + r * .6 - xx * xx - y * y))), P.umber); } });
    const g = new THREE.Group(); g.add(v.build({ jit: .05, centrar: true })); return g; },
  laser: () => {   // grabadora láser: bancada, columna y cabezal rojo
    const v = new Vox(); v.box(-8, 0, -6, 9, 3, 7, P.slate); v.box(-8, 3, -6, 9, 4, 7, P.steel); v.box(-7, 4, -5, -4, 22, -2, P.dslate); v.box(-7, 20, -5, 6, 23, -2, P.dslate);
    v.box(3, 16, -5, 7, 20, -1, P.ink); v.box(4, 15, -4, 6, 16, -2, P.red); v.box(-2, 21, -2, 0, 22, -1, P.lime); v.luz(P.red, P.lime);
    const g = new THREE.Group(); g.add(v.build({ jit: .04 })); return g; },
});
Object.assign(FABE, {
  // —— Gordo 1: el escenario del Teatro (telón rojo, suelo de tablas y el bombo grande en el centro) ——
  teatro_gordo: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x120a14); s.fog = new THREE.Fog(0x120a14, 150, 300);
    luces(s, { cielo: 0xfff0d0, suelo: 0x3e2731, amb: 1.2, sol: 0xfff1c0, int: 2.4, dir: [-20, 80, 60], sombra: 70 });
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 40, (x, y, z) => (z & 3) ? P.brown : P.dbrown);
    v.box(-70, 0, -46, 70, 70, -42, (x) => (x & 3) === 0 ? P.crimson : (x & 3) === 2 ? 0x8a1a2a : P.red);
    for (const sx of [-1, 1]) { v.box(sx < 0 ? -70 : 52, 0, -42, sx < 0 ? -52 : 70, 70, -10, (x, y, z) => (z & 3) ? P.red : P.crimson); }
    v.box(-56, 66, -12, 56, 72, -8, P.amber); for (const sx of [-58, 54]) v.box(sx, 0, -12, sx + 4, 72, -8, P.amber);
    for (let x = -50; x <= 50; x += 10) v.box(x, 0, 30, x + 3, 1, 33, P.amber);   // candilejas
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const bo = actor('bombo'); s.add(bo); const giro = bo.getObjectByName('giro');
    const B = new Bloques(700), G = new Bloques(260); s.add(B.im, G.im);
    const b3 = [actor('bola_boj', .55), actor('bola_boj', .55), actor('bola_boj', .55)]; b3.forEach(b => { b.visible = false; s.add(b); });
    const c = cam(46);
    const base = (t, n, a, vel) => { giro.rotation.x = t * vel; B.ini(); bolasBombo(B, 0, 20, 0, 14, n, t, a); B.fin(); G.ini(); G.fin(); b3.forEach(b => b.visible = false); };
    return { s, c, upd(t) { base(t, 420, .35, .6); mira(c, [Math.sin(t * .1) * 10, 30, 100], [0, 20, 0], -.04); },
      acc: {
        // el bombo gira lleno de bolas y la cámara se acerca despacio
        gira(lt, dur, t) { base(t, 520, .8, 1.6); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(18, 6, q), lerp(28, 26, q), lerp(104, 92, q)], [0, 20, 0], -.04); },
        // las bolas caen desde la tolva en un chorro y el bombo se va llenando
        llenar(lt, dur, t) { const k = ss(clamp(lt / (dur * .9), 0, 1)); giro.rotation.x = t * .5; B.ini(); bolasBombo(B, 0, 20, 0, 14, Math.round(lerp(60, 560, k)), t, .25); B.fin();
          G.ini(); flujo(G, [[-34, 62, 4], [-14, 46, 2], [0, 34, 0]], 60, t, 22, P.sand, 1.15); G.pon(-38, 64, 4, 10, 4, 8, P.amber); G.fin(); b3.forEach(b => b.visible = false);
          mira(c, [-8, 32, 104], [-6, 22, 0], -.02); },
        // tres bolas salen al frente y suben y bajan: ¿cuál tiene más suerte?
        pregunta(lt, dur, t) { base(t, 520, .3, .4); b3.forEach((b, i) => { b.visible = true; const k = ss(clamp((lt - i * .25) / 1, 0, 1)); b.position.set((i - 1) * 9, lerp(12, 27, k) + Math.sin(t * 2.4 + i * 2.1) * 2.2, lerp(0, 40, k)); b.rotation.set(0, Math.sin(t + i) * .5, 0); });
          mira(c, [0, 28, 104], [0, 20, 10], -.03); },
      } };
  },
  // —— Gordo 2: el taller de las bolas (láser, báscula y rampa de carreras) ——
  taller_boj: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x262b44); s.fog = new THREE.Fog(0x262b44, 140, 280);
    luces(s, { cielo: 0xf0f4ff, suelo: 0x3a4466, amb: 1.4, sol: 0xffffff, int: 2.1, dir: [-30, 80, 50], sombra: 80 });
    const v = new Vox(); v.box(-80, -1, -50, 80, 0, 50, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.slate : P.steel);
    v.box(-80, 0, -52, 80, 50, -48, (x, y) => y % 10 === 0 ? P.dslate : P.night);
    for (let y = 8; y < 44; y += 12) { v.box(-70, y, -48, 70, y + 1, -40, P.brown); for (let x = -68; x < 68; x += 7) v.box(x, y + 1, -46, x + 5, y + 5, -42, (xx, yy, zz) => hsh(xx, yy, zz) > .5 ? P.sand : P.tan); }
    v.box(-34, 0, -14, -6, 10, 4, P.dbrown);          // banco del láser
    v.box(6, 0, -10, 30, 2, 6, P.dslate); v.box(8, 2, -8, 28, 3, 4, P.silver); v.box(12, 2, -12, 24, 13, -10, P.ink);   // báscula
    // rampa de 7 carriles: baja de x = -40 (y 22) a x = 10 (y 4) y sigue plana hasta 40, en z 14..40
    for (let x = -42; x < 42; x++) { const y = x < 10 ? Math.round(lerp(22, 4, (x + 42) / 52)) : 4; v.box(x, 0, 14, x + 1, y, 40, P.brown); for (let k = 0; k <= 7; k++) v.box(x, y, 14 + k * 3.7 | 0, x + 1, y + 2, (14 + k * 3.7 | 0) + 1, P.dbrown); }
    v.box(36, 4, 14, 37, 9, 41, P.lime); v.luz(P.lime);
    s.add(v.build({ jit: .05 }));
    const la = actor('laser', 1.3); la.position.set(-20, 10, 3); s.add(la);
    const bola = actor('bola_boj', .5); s.add(bola);
    const pan = pantalla(10, 4, 60, 24); pan.m.position.set(18, 9, -9.8); s.add(pan.m);
    const B = new Bloques(80, true), R7 = []; for (let i = 0; i < 7; i++) { const b = actor('bola_boj', .27); s.add(b); R7.push(b); }
    const c = cam(46);
    const r7 = (f) => R7.forEach((b, i) => { const x = lerp(-38, 32, f), y = (x < 10 ? lerp(22, 4, (x + 42) / 52) : 4) + 2.2; b.position.set(x, y, 15.8 + i * 3.7); b.rotation.set(0, 0, -f * 22); });
    return { s, c, upd(t) { bola.position.set(-13.5, 18.8, -1.5); bola.rotation.set(0, t * .8, 0); B.ini(); B.fin(); rotular(pan, ['0,0'], '#63c74d', '#181425', 18); r7(0); mira(c, [0, 44, 110], [0, 14, 0], .0); },
      acc: {
        // la bola gira bajo el cabezal y el haz rojo graba la cifra (chispas naranjas)
        laser(lt, dur, t) { bola.position.set(-13.5, 18.8, -1.5); bola.rotation.set(0, t * 1.6, 0); B.ini(); const on = Math.sin(t * 18) > -.3; if (on) B.pon(-13.5, 25.9, -1.5, .5, 7.3, .5, P.red);
          for (let i = 0; i < 6; i++) { const ph = (t * 3 + i / 6) % 1; B.pon(-13.5 + Math.cos(i * 1.7) * ph * 5, 22.3 + ph * 3 - ph * ph * 6, -1.5 + Math.sin(i * 1.7) * ph * 5, .5, .5, .5, P.orange); } B.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-2, -8, q), 28, lerp(74, 66, q)], [-14, 23, -1.5], .02); },
        // la bola cae en la báscula: 3,0 gramos; una regla de 18 mm la mide
        bascula(lt, dur, t) { const f = clamp(lt / .9, 0, 1), y = lerp(26, 6.5, f * f) + (f >= 1 ? Math.abs(Math.sin((lt - .9) * 9)) * Math.exp(-(lt - .9) * 4) * 1.5 : 0); bola.position.set(18, y, -2); bola.rotation.set(0, t, 0);
          rotular(pan, [f >= 1 ? (lt > 1.4 ? '3,0 g' : (Math.random() * 3).toFixed(1)) : '0,0'], '#63c74d', '#181425', 18);
          B.ini(); const j = clamp((lt - 1.6) / .8, 0, 1); B.pon(lerp(8, 14.2, j), 6.6, 2.6, 1, 6, 1, P.cyan); B.pon(lerp(28, 21.8, j), 6.6, 2.6, 1, 6, 1, P.cyan); B.pon(18, 3.4, 2.6, 22, .6, 1, P.cyan); B.fin();
          mira(c, [22, 18, 52], [18, 8, -2], .06); },
        // siete bolas iguales bajan por la rampa a la vez y llegan a la meta empatadas
        iguales(lt, dur, t) { const f = clamp((lt - .3) / (dur * .75), 0, 1); r7(f * f * (f < 1 ? 1 : 1)); B.ini(); if (f >= 1) for (let i = 0; i < 7; i++) B.pon(36.5, 10 + Math.sin(t * 8 + i) * .4, 15.8 + i * 3.7, 1, 1.4, 1.4, P.lime); B.fin();
          bola.position.set(-13.5, 18.8, -1.5); mira(c, [88, 36, 27], [R7[3].position.x, R7[3].position.y, 27], .06); },
      } };
  },
  // —— Gordo 3: el bombo de cerca: gira, se para y deja caer una bola por el canal; luego, en la báscula grande ——
  bombo_giro: () => {
    const s = new THREE.Scene(); s.background = cielo([0x124e89, 0x262b44, 0x181425]); s.fog = new THREE.Fog(0x181425, 150, 300);
    luces(s, { cielo: 0xfff0d0, suelo: 0x3a4466, amb: 1.3, sol: 0xfff1c0, int: 2.3, dir: [30, 80, 60], sombra: 70 });
    const v = new Vox(); v.box(-70, -5, -40, 70, -4, 40, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.navy : P.night);
    v.box(-30, -4, -12, 30, 0, 14, P.dslate); v.box(-31, -1, -13, 31, 0, 15, P.steel);   // plataforma de la báscula
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI; v.set(Math.round(Math.cos(a) * 6) + 31, Math.round(Math.sin(a) * 6) + 10, -2, P.white); }
    v.box(24, 3, -4, 38, 18, -3, P.ink); v.box(30, -4, -4, 32, 3, -3, P.steel);                                                 // esfera de la báscula
    v.box(-4, 0, 16, 4, 4, 22, P.amber); v.box(-3, 2, 17, 3, 4, 21, P.ink);               // copa donde cae la bola
    s.add(v.build({ jit: .05 }));
    const bo = actor('bombo'); s.add(bo); const giro = bo.getObjectByName('giro');
    const bola = actor('bola_boj', .2); s.add(bola);
    const B = new Bloques(620), N = new Bloques(60, true), P2 = new Bloques(40); s.add(B.im, N.im, P2.im);
    const aguja = (k) => { N.ini(); manecilla(N, 31, 10, -2.5, lerp(-Math.PI / 2, Math.PI / 2 * .95, k), 5.5, .8, P.red); N.fin(); };
    const canal = (op) => { P2.ini(); for (let i = 0; i < 10; i++) P2.pon(0, 6 - i * .5, 4 + i * 1.3, 3, .5, 1.4, P.silver); if (op) P2.pon(0, 5.6, 0, 2.2, .4, 2.2, P.ink); P2.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { giro.rotation.x = t * .7; B.ini(); bolasBombo(B, 0, 20, 0, 14, 480, t, .4); B.fin(); aguja(0); canal(false); bola.visible = false; mira(c, [Math.sin(t * .1) * 10, 30, 96], [0, 18, 0], -.04); },
      acc: {
        // gira deprisa, frena, se abre la portezuela y una bola baja por el canal hasta la copa
        mezcla(lt, dur, t) { const T = dur * .55, k = clamp(lt / T, 0, 1), w = (1 - k) * 3.2 + .1; const u = Math.min(lt, T); giro.rotation.x = 3.2 * (u - u * u / (2 * T));
          B.ini(); bolasBombo(B, 0, 20, 0, 14, 480, t, w / 3.2); B.fin(); aguja(0); canal(k >= 1);
          const f = clamp((lt - dur * .58) / (dur * .35), 0, 1); bola.visible = f > 0; bola.position.set(0, f < .3 ? lerp(7, 6, f / .3) : 6 - (f - .3) / .7 * 3, f < .3 ? 0 : lerp(4, 18.5, (f - .3) / .7)); bola.rotation.set(f * 8, 0, 0);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, 16, q), lerp(30, 22, q), lerp(92, 66, q)], [0, lerp(18, 10, q), lerp(0, 10, q)], -.05); },
        // la cámara se aleja: el bombo está sobre una báscula y la aguja sube hasta 850 kilos; dos personas al lado para comparar
        peso(lt, dur, t) { giro.rotation.x = t * .3; B.ini(); bolasBombo(B, 0, 20, 0, 14, 480, t, .2); persona(B, -14, 0, 24, P.navy, { s: 2.3, pelo: P.ink }); persona(B, -7, 0, 25, P.crimson, { s: 2.2, pelo: P.amber }); B.fin();
          aguja(ss(clamp((lt - .4) / (dur * .6), 0, 1))); canal(false); bola.visible = false; mira(c, [9, 30, 136], [9, 18, 0], .06); },
      } };
  },
});
// reloj de pared dibujado en una pantalla (h en horas decimales)
function relojP(P2, h, fondo = '#ffffff') { const k = (h * 60 | 0) + fondo; if (P2._k === k) return; P2._k = k; const { g, cv, tex } = P2, W2 = cv.width, r = W2 / 2 - 3;
  g.fillStyle = '#262b44'; g.fillRect(0, 0, W2, W2); g.fillStyle = fondo; g.beginPath(); g.arc(W2 / 2, W2 / 2, r, 0, 7); g.fill(); g.fillStyle = '#181425';
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillRect(W2 / 2 + Math.sin(a) * (r - 5) - 2, W2 / 2 - Math.cos(a) * (r - 5) - 2, 4, 4); }
  const mano = (a, L, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(W2 / 2, W2 / 2); g.lineTo(W2 / 2 + Math.sin(a) * L, W2 / 2 - Math.cos(a) * L); g.stroke(); };
  mano((h % 12) / 12 * 6.283, r * .5, 5, '#181425'); mano((h % 1) * 6.283, r * .8, 3, '#e43b44'); tex.needsUpdate = true; }
const ROPA = [P.blue, P.orange, P.green, P.rose, P.navy, P.crimson, P.plum, P.teal, P.amber, P.lime, P.brown, P.slate];
const PELO = [P.ink, P.dbrown, P.amber, P.steel, P.umber];
Object.assign(FAB, {
  urna_cristal: () => {   // urna de cristal con aristas blancas y tapa azul con ranura
    const v = new Vox(); v.box(-5, 0, -4, 6, 10, 5, (x, y, z) => (x === -5 || x === 5) && (z === -4 || z === 4) || y === 0 ? P.white : (y + x + z) % 5 === 0 ? 0xd8f4ff : 0x9fd8f0);
    v.box(-5, 10, -4, 6, 12, 5, P.navy); v.box(-3, 11, 0, 4, 12, 1, P.ink); v.box(-2, 4, 5, 3, 7, 6, P.white);
    const g = new THREE.Group(); g.add(v.build({ jit: .03, centrar: true })); return g; },
  carta: () => {   // sobre de notificación: blanco, solapa y sello rojo
    const v = new Vox(); v.box(-9, -6, 0, 10, 7, 1, P.white); for (let x = -9; x < 10; x++) { const y = 6 - Math.abs(x) * .6 | 0; v.set(x, y, 1, P.silver); }
    v.box(-1, 1, 1, 2, 4, 2, P.red); v.box(-7, -4, 1, 1, -3, 2, P.steel); v.box(-7, -2, 1, 4, -1, 2, P.steel); v.luz(P.red);
    const g = new THREE.Group(); g.add(v.build({ jit: .02, centrar: true })); return g; },
  birrete: () => {   // birrete de graduación: placa negra, gorro y borla dorada
    const v = new Vox(); v.cyl(0, 0, 0, 3, 4, P.ink); v.box(-7, 3, -7, 8, 4, 8, P.ink); v.set(0, 4, 0, P.amber); for (let i = 0; i < 6; i++) v.set(i, 4, i, P.amber); v.box(6, -1, 6, 7, 4, 7, P.amber);
    const g = new THREE.Group(); g.add(v.build({ jit: .03, centrar: true })); return g; },
});
Object.assign(FABE, {
  // —— Mesa 1: el salón de plenos: el censo de vecinos, la pantalla del sorteo y la mesa con la urna delante ——
  ayto_sorteo: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x3e2731); s.fog = new THREE.Fog(0x3e2731, 160, 300);
    luces(s, { cielo: 0xfff4e0, suelo: 0x5a4040, amb: 1.4, sol: 0xfff1d6, int: 2.1, dir: [-30, 80, 60], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -60, 70, 0, 50, (x, y, z) => ((x + 200) % 6 < 3) !== ((z + 200) % 12 < 6) ? P.brown : P.tan);
    v.box(-70, 0, -62, 70, 64, -56, (x, y) => y < 14 ? P.dbrown : (y % 16 === 0 ? P.tan : P.sand));
    v.box(-28, 26, -56, 28, 56, -55, P.ink); v.box(-30, 56, -56, 30, 58, -54, P.amber);   // marco de la pantalla
    v.box(-20, 0, -4, 20, 7, 4, P.navy); v.box(-21, 7, -5, 21, 8, 5, P.silver);           // mesa electoral
    s.add(v.build({ jit: .05 }));
    const pan = pantalla(54, 28, 216, 112); pan.m.position.set(0, 41, -54.5); s.add(pan.m);
    const ur = actor('urna_cristal', .7); ur.position.set(14, 12.2, 0); s.add(ur);
    const ca = actor('carta', 1); ca.visible = false; s.add(ca);
    const B = new Bloques(400), L = new Bloques(40, true); s.add(B.im, L.im);
    const sitio = i => [(i % 7 - 3) * 7, -50 + (i / 7 | 0) * 6], ELEG = [17, 9, 25], SILLA = [[0, -10], [-10, -10], [10, -10]];
    const ROL = ['PRESIDENTE', 'VOCAL 1', 'VOCAL 2'];
    const dib = (t, k) => { const st = k.map(q => q >= 1 ? 1 : 0).join(''), fr = Math.floor(t * 12); const key = st + (k.some(q => q > 0 && q < 1) ? fr : ''); if (pan._k === key) return; pan._k = key;
      const { g, cv, tex } = pan; g.fillStyle = '#0b1830'; g.fillRect(0, 0, cv.width, cv.height); g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillStyle = '#feae34'; g.fillText('SORTEO PÚBLICO · MESA 1', 108, 16);
      for (let r = 0; r < 3; r++) { const q = k[r], y = 40 + r * 26; g.fillStyle = q >= 1 ? '#fee761' : '#262b44'; g.fillRect(12, y - 12, 192, 22); g.fillStyle = q >= 1 ? '#181425' : '#c0cbdc';
        const n = q >= 1 ? 1000 + ELEG[r] * 37 : (q > 0 ? 1000 + Math.floor(hsh(fr, r, 3) * 8999) : 0); g.font = 'bold 13px monospace'; g.fillText(ROL[r] + ': ' + (n ? 'VECINO ' + n : '· · ·'), 108, y + 4); } tex.needsUpdate = true; };
    const gente = (t, ida, marca) => { B.ini(); L.ini(); for (let i = 0; i < 35; i++) { let [x, z] = sitio(i); let ag = 0; const e = ELEG.indexOf(i);
        if (e >= 0 && ida[e] > 0) { const q = ss(ida[e]); x = lerp(x, SILLA[e][0], q); z = lerp(z, SILLA[e][1], q); ag = 0; }
        persona(B, x, Math.max(0, Math.sin(t * 9 + i) * (e >= 0 && ida[e] > 0 && ida[e] < 1 ? .6 : 0)), z, ROPA[i % 12], { s: 1.6, ag, pelo: PELO[i % 5] });
        if (e >= 0 && marca[e] > 0) { L.pon(x, 14 + Math.sin(t * 4) * .5, z, 1.4, 1.4, 1.4, P.yellow); if (marca[e] < 1) L.pon(x, 30, z, .8, 30, .8, P.yellow); } }
      B.fin(); L.fin(); };
    const c = cam(46);
    return { s, c, upd(t) { ca.visible = false; dib(t, [1, 1, 1]); gente(t, [0, 0, 0], [0, 0, 0]); mira(c, [Math.sin(t * .1) * 8, 60, 104], [0, 8, -14], .02); },
      acc: {
        // tres vecinos salen del grupo y se sientan en la mesa de la urna
        mesa(lt, dur, t) { const k = [0, 1, 2].map(i => clamp((lt - .2 - i * .35) / 1.6, 0, 1)); dib(t, [0, 0, 0]); gente(t, k, k.map(q => q > 0 ? 1 : 0)); mira(c, [Math.sin(t * .2) * 6, 64, 96], [0, 0, -14], .0); },
        // la pantalla baraja números y se para en tres: un rayo amarillo señala a cada elegido
        sorteo(lt, dur, t) { const k = [0, 1, 2].map(i => clamp((lt - .3 - i * dur * .25) / (dur * .22), 0, 1)); dib(t, k); gente(t, [0, 0, 0], k.map(q => q >= 1 ? (lt < dur * .9 ? .5 : 1) : 0));
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(56, 48, q), lerp(104, 96, q)], [0, 22, -30], .02); },
        // llega la carta de la Junta Electoral: vuela desde la pantalla hasta la cámara y se para delante
        carta(lt, dur, t) { dib(t, [1, 1, 1]); gente(t, [0, 0, 0], [1, 1, 1]); const f = ss(clamp(lt / (dur * .6), 0, 1)); ca.visible = true; ca.position.set(lerp(0, 0, f), lerp(40, 34, f), lerp(-50, 52, f)); ca.rotation.set(Math.sin(t * 3) * .15, (1 - f) * 6.283 * 1.5, Math.sin(t * 2) * .08); ca.scale.setScalar(lerp(.6, 1, f));
          mira(c, [0, 52, 104], [0, 20, -10], .02); },
      } };
  },
  // —— Mesa 2: el gimnasio del colegio electoral: ventanas que cambian con la hora, reloj, urna, cabina y cola ——
  aula_voto: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x262b44); s.fog = new THREE.Fog(0x262b44, 160, 300);
    const amb = new THREE.HemisphereLight(0xf0f4ff, 0x5a4a40, 1.3); s.add(amb); const sol = luces(s, { cielo: 0xf0f4ff, suelo: 0x5a4a40, amb: 0, sol: 0xffffff, int: 2, dir: [-30, 80, 60], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 50, (x, y, z) => (x + 200) % 10 === 0 ? P.dbrown : P.tan);
    v.box(-70, 0, -52, 70, 52, -48, (x, y) => y < 12 ? P.steel : P.silver); for (const sx of [-72, 68]) v.box(sx, 0, -48, sx + 4, 52, 40, P.silver);
    for (let x = -60; x < 60; x += 20) v.box(x, 22, -48.5, x + 14, 36, -47.5, P.white);              // marcos de ventanas
    v.box(30, 0, -48.5, 42, 20, -47.5, P.dbrown);                                                     // puerta
    v.box(-16, 0, -4, 16, 7, 4, P.white); v.box(-17, 7, -5, 17, 8, 5, P.navy);                         // mesa
    for (const x of [-8, 0, 8]) v.box(x - 2, 0, -12, x + 2, 4, -8, P.dbrown);
    v.box(-44, 0, -20, -30, 22, -6, P.slate); v.box(-43, 2, -6, -31, 20, -5, P.crimson);               // cabina con cortina
    s.add(v.build({ jit: .05 }));
    const VEN = new Bloques(12, true); s.add(VEN.im);
    const rel = pantalla(10, 10, 64, 64); rel.m.position.set(-2, 42, -47.4); s.add(rel.m);
    const mul = pantalla(22, 9, 132, 54); mul.m.position.set(0, 30, 6); s.add(mul.m); rotular(mul, ['¡MULTA!'], '#ffffff', '#e43b44', 30, { borde: '#181425' });
    const ur = actor('urna_cristal', 1); ur.position.set(0, 14, 0); s.add(ur);
    const B = new Bloques(260), L = new Bloques(30, true); s.add(B.im, L.im);
    const cielo2 = (h) => h < 8.5 ? colLerp(0x124e89, 0xf77622, (h - 7.5)) : h < 18 ? colLerp(0xf77622, 0x7fd0ff, (h - 8.5) * 2) : colLerp(0x7fd0ff, 0x181425, (h - 18) / 2.5);
    const ventanas2 = (h) => { VEN.ini(); const col = cielo2(h); for (let x = -60; x < 60; x += 20) VEN.pon(x + 7, 29, -47.2, 12, 12, .5, col); VEN.fin(); };
    const mesa = (t, sent, sup, k) => { // 3 sentados, 6 suplentes de pie que se van con k
      for (let i = 0; i < 3; i++) persona(B, [-8, 0, 8][i], 0, -10, ROPA[i + 3], { s: 1.7, ag: sent ? .4 : 0, pelo: PELO[i] });
      if (sup) for (let i = 0; i < 6; i++) { const q = ss(clamp(k * 1.4 - i * .07, 0, 1)); persona(B, lerp(-15 + i * 6, 36, q), Math.abs(Math.sin(t * 9 + i)) * (q > 0 && q < 1 ? .6 : 0), lerp(-20, -44, q), ROPA[(i + 7) % 12], { s: 1.7, pelo: PELO[(i + 2) % 5] }); } };
    const c = cam(46);
    const vista = (t) => mira(c, [Math.sin(t * .1) * 6, 60, 92], [0, 8, -14], .02);
    return { s, c, upd(t) { ur.position.x = 0; ventanas2(12); relojP(rel, 12); mul.m.visible = false; amb.intensity = 1.3; sol.intensity = 2; B.ini(); mesa(t, true, false, 0); B.fin(); L.ini(); L.fin(); vista(t); },
      acc: {
        // amanece: el reloj marca las 8, entran los nueve (titulares y suplentes), se sientan tres y los suplentes se van
        madrugar(lt, dur, t) { const k = clamp(lt / dur, 0, 1); const h = lerp(7.6, 8.1, k); ventanas2(h); relojP(rel, 8 + k * .05); amb.intensity = lerp(.7, 1.3, k);
          B.ini(); const ent = ss(clamp(k * 2.2, 0, 1)); for (let i = 0; i < 3; i++) persona(B, lerp(36, [-8, 0, 8][i], ent), 0, lerp(-44, -10, ent), ROPA[i + 3], { s: 1.7, ag: ent >= 1 ? .4 : 0, pelo: PELO[i] });
          for (let i = 0; i < 6; i++) { const e2 = ss(clamp(k * 2.2 - .1 - i * .05, 0, 1)), q = ss(clamp((k - .62) * 3 - i * .05, 0, 1)); persona(B, q > 0 ? lerp(-15 + i * 6, 36, q) : lerp(36, -15 + i * 6, e2), 0, q > 0 ? lerp(-20, -44, q) : lerp(-44, -20, e2), ROPA[(i + 7) % 12], { s: 1.7, pelo: PELO[(i + 2) % 5] }); }
          B.fin(); L.ini(); L.fin(); mul.m.visible = false; vista(t); },
        // de 9 a 20 h en unos segundos: la cola vota, los sobres caen en la urna, anochece y se vuelcan los votos en la mesa
        recuento(lt, dur, t) { const k = clamp(lt / dur, 0, 1), h = lerp(9, 20.3, Math.min(1, k / .75)); ventanas2(h); relojP(rel, h); mul.m.visible = false; amb.intensity = h > 19 ? lerp(1.3, .9, (h - 19)) : 1.3;
          B.ini(); mesa(t, true, false, 0); const vol = k < .75; if (vol) for (let i = 0; i < 6; i++) { const f = ((lt * .55 + i / 6) % 1); const x = f < .5 ? lerp(36, 4, f * 2) : lerp(4, 36, (f - .5) * 2), z = f < .5 ? lerp(-44, 12, f * 2) : lerp(12, -44, (f - .5) * 2);
              persona(B, x, Math.abs(Math.sin(t * 9 + i)) * .5, z, ROPA[(i * 5) % 12], { s: 1.7, pelo: PELO[i % 5] }); if (f > .45 && f < .5) B.pon(1, lerp(20, 13, (f - .45) * 20), 4, 2, .3, 1.2, P.white); }
          const n = Math.round(Math.min(1, k / .75) * 30); for (let i = 0; i < n && vol; i++) B.pon(-3 + (i % 6) * 1.2, 8.6 + (i / 6 | 0) * .4, -2 + hsh(i, 1, 1) * 4, 1.6, .3, 1.1, P.white);
          if (!vol) { const q = ss((k - .75) / .25); for (let i = 0; i < 30; i++) { const pile = i % 3; B.pon(lerp(0, -10 + pile * 10, q) + hsh(i, 2, 2), 8.4 + (i / 3 | 0) * .35 * q, lerp(0, 2.5, q), 2.2, .3, 1.5, i % 3 === 1 ? P.yellow : P.white); } }
          B.fin(); L.ini(); L.fin(); mira(c, [Math.sin(t * .2) * 8, 56, 84], [0, 8, -10], .02); },
        // se apagan las luces: la silla de la presidencia está vacía bajo un foco y baja el cartel de la multa
        obligatorio(lt, dur, t) { ventanas2(20.5); relojP(rel, 8); amb.intensity = .45; sol.intensity = .3; B.ini(); persona(B, -8, 0, -10, ROPA[4], { s: 1.7, ag: .4, pelo: PELO[1] }); persona(B, 8, 0, -10, ROPA[5], { s: 1.7, ag: .4, pelo: PELO[2] }); B.fin();
          L.ini(); L.pon(0, 12.5, -10.5, 4.4, 4.4, .6, Math.floor(t * 4) % 2 ? P.red : P.crimson); L.pon(0, 12.5, -10.2, 3, 3, .6, P.ink); L.fin();
          const f = ss(clamp((lt - .5) / 1.2, 0, 1)); ur.position.x = 12; mul.m.visible = f > 0; mul.m.position.set(0, lerp(56, 30, f), -2); mira(c, [0, 58, 88], [0, 10, -10], .02); },
      } };
  },
  // —— Mesa 3: la oficina del lunes: monedas de la dieta, el reloj que se adelanta cinco horas y el birrete ——
  lunes_libre: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x3a4466); s.fog = new THREE.Fog(0x3a4466, 160, 300);
    luces(s, { cielo: 0xfff8e8, suelo: 0x5a6988, amb: 1.4, sol: 0xfff1d6, int: 2.2, dir: [40, 80, 60], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 50, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.steel : P.silver);
    v.box(-70, 0, -52, 70, 56, -48, (x, y) => y < 10 ? P.dslate : P.sand); v.box(-50, 18, -48.5, -14, 40, -47.5, P.white); v.box(-48, 20, -48.2, -16, 38, -47.8, 0x7fd0ff);
    v.box(26, 0, -48.5, 38, 22, -47.5, P.dbrown); v.box(-8, 0, -24, 22, 9, -16, P.brown); v.box(2, 9, -22, 10, 15, -21, P.ink); v.box(3, 10, -21.2, 9, 14, -20.8, P.cyan);   // mesa y ordenador
    v.box(-30, 0, 10, 30, 3, 20, P.dslate);                                                                                          // peana
    v.box(-41, 30, -47.6, -23, 31, -47, P.amber); v.luz(P.cyan);
    s.add(v.build({ jit: .05 }));
    const rel = pantalla(14, 14, 64, 64); rel.m.position.set(10, 38, -47.4); s.add(rel.m);
    const cal = pantalla(14, 9, 84, 54); cal.m.position.set(-14, 26, -47.4); cal.m.visible = false; s.add(cal.m); rotular(cal, ['LUNES', '30'], ['#e43b44', '#181425'], '#ffffff', 18);
    const dip = pantalla(14, 5.6, 160, 64); dip.m.position.set(13, 22, 14); s.add(dip.m); rotular(dip, ['BACHILLERATO'], '#3e2731', '#ead4aa', 20, { borde: '#a22633' });
    const bi = actor('birrete', .55); s.add(bi);
    const B = new Bloques(200), L = new Bloques(60, true); s.add(B.im, L.im);
    const monedas = (n) => { for (let i = 0; i < n; i++) { const st = i / 10 | 0, h = i % 10; B.pon(-21 + st * 7, 3.4 + h * .9, 15, 4.6, .7, 4.6, h % 2 ? P.amber : P.yellow); } };
    const c = cam(46);
    return { s, c, upd(t) { relojP(rel, 9); dip.m.visible = false; bi.visible = false; B.ini(); persona(B, 6, 0, -14, P.navy, { s: 1.8, ag: .4, pelo: P.ink }); B.fin(); L.ini(); L.fin(); mira(c, [Math.sin(t * .1) * 6, 36, 96], [0, 14, -8], .02); },
      acc: {
        // caen las monedas hasta 7 pilas (setenta euros); luego el reloj corre cinco horas y la persona se va a casa
        lunes(lt, dur, t) { const k = clamp(lt / (dur * .45), 0, 1), j = ss(clamp((lt - dur * .5) / (dur * .4), 0, 1)); relojP(rel, 9 + j * 5); dip.m.visible = false; bi.visible = false;
          B.ini(); monedas(Math.round(k * 70)); if (k < 1) { const f = (lt * 4) % 1; B.pon(-21 + ((Math.round(k * 70)) / 10 | 0) * 7, lerp(30, 4, f), 15, 4.6, .7, 4.6, P.yellow); }
          const w = clamp((j - .55) / .45, 0, 1); persona(B, lerp(6, 32, w), w > 0 && w < 1 ? Math.abs(Math.sin(t * 9)) * .6 : 0, lerp(-14, -44, w), P.navy, { s: 1.8, ag: w > 0 ? 0 : .4, pelo: P.ink }); B.fin();
          L.ini(); if (j > 0 && j < 1) for (let i = 0; i < 6; i++) L.pon(10 + Math.sin(i + t * 9) * 8, 38 + Math.cos(i + t * 9) * 8, -47, .8, .8, .8, P.yellow); L.fin(); mira(c, [Math.sin(t * .2) * 6, 40, 96], [0, 8, -4], .04); },
        // el presidente de la mesa sube a la peana, le cae un birrete y aparece el título de bachillerato
        titulo(lt, dur, t) { relojP(rel, 14); B.ini(); persona(B, 0, 3, 15, P.navy, { s: 2.6, pelo: P.ink }); B.fin(); const f = ss(clamp(lt / 1.4, 0, 1)); bi.visible = true; bi.position.set(0, lerp(50, 23.2, f), 15); bi.rotation.set(.15, t * (1 - f) * 4, .1);
          dip.m.visible = lt > 1.3; dip.m.scale.setScalar(ss(clamp((lt - 1.3) / .4, 0, 1)) + .001); L.ini(); if (f >= 1) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + t; L.pon(Math.cos(a) * 9, 18 + Math.sin(a * 2) * 3, 15 + Math.sin(a) * 9, .7, .7, .7, i % 2 ? P.yellow : P.white); } L.fin();
          mira(c, [0, 30, 78], [4, 16, 10], .04); },
      } };
  },
});
Object.assign(FAB, {
  guitarra: () => {   // guitarra eléctrica genérica: cuerpo rojo de doble corte, golpeador blanco, mástil y clavijero
    const v = new Vox();
    for (let x = -9; x <= 9; x++) for (let y = -11; y <= 8; y++) { const a = (x / 9) ** 2 + ((y + 3) / 9) ** 2, b = ((x - 3) / 5) ** 2 + ((y - 5) / 4) ** 2, cut = (x < -2 && y > 3 && ((x + 6) / 4) ** 2 + ((y - 7) / 4) ** 2 < 1);
      if ((a < 1 || (b < 1 && x > 0)) && !cut) for (let z = -1; z <= 1; z++) v.set(x, y, z, z === 1 && x > -6 && x < 5 && y < 2 && y > -9 ? P.white : P.red); }
    v.box(-3, -5, 2, 4, -3, 3, P.ink); v.box(-3, 1, 2, 4, 3, 3, P.ink); v.box(-2, -9, 2, 3, -8, 3, P.silver); v.set(6, -7, 2, P.silver); v.set(6, -9, 2, P.silver);
    v.box(-1, 8, -1, 2, 30, 1, P.dbrown); for (let y = 10; y < 30; y += 3) v.box(-1, y, 1, 2, y + 1, 2, P.silver);
    v.box(-2, 30, -1, 3, 37, 1, P.ink); for (let y = 31; y < 37; y += 2) { v.set(-3, y, 0, P.silver); v.set(3, y, 0, P.silver); }
    const g = new THREE.Group(); g.add(v.build({ jit: .03, centrar: true })); return g; },
  maquina_escribir: () => {   // máquina de escribir verde con teclas, rodillo y una hoja
    const v = new Vox(); v.box(-9, 0, -6, 10, 4, 7, P.dgreen); v.box(-8, 4, -6, 9, 7, 0, P.dgreen);
    for (let r = 0; r < 3; r++) for (let x = -7; x <= 7; x += 2) v.set(x + (r & 1), 4 + r * .5 | 0, 5 - r * 2, P.white);
    v.box(-11, 7, -5, 12, 9, -2, P.ink); v.box(-6, 9, -4, 7, 17, -3, P.white); v.box(12, 7, -4, 14, 8, -3, P.silver);
    const g = new THREE.Group(); g.add(v.build({ jit: .03, centrar: true })); return g; },
  micro_pod: () => {   // micrófono de pódcast en su brazo, con rejilla y luz roja
    const v = new Vox(); v.box(-4, 0, -4, 5, 1, 5, P.ink); v.box(0, 1, 0, 1, 10, 1, P.steel); for (let i = 0; i < 8; i++) v.set(i, 10 + i, 0, P.steel);
    v.cyl(8, 0, 16, 26, 2.6, (x, y) => y % 2 ? P.silver : P.slate); v.box(7, 26, -1, 10, 27, 2, P.red); v.luz(P.red);
    const g = new THREE.Group(); g.add(v.build({ jit: .03, centrar: true })); return g; },
  elfo_malo: () => {   // elfo malvado genérico: abrigo morado, orejas puntiagudas, gorro largo negro y ojos rojos
    const v = new Vox(); v.box(-2, 0, -1, 0, 3, 1, P.ink); v.box(1, 0, -1, 3, 3, 1, P.ink); v.box(-3, 3, -2, 4, 10, 3, P.plum); v.box(-3, 5, -2, 4, 6, 3, P.ink); v.set(0, 5, 3, P.amber);
    v.box(-4, 5, -1, -3, 9, 1, P.plum); v.box(4, 5, -1, 5, 9, 1, P.plum); v.box(-2, 10, -2, 3, 15, 3, P.skin); v.set(-3, 13, 0, P.skin); v.set(-4, 14, 0, P.skin); v.set(3, 13, 0, P.skin); v.set(4, 14, 0, P.skin);
    v.set(-1, 13, 3, P.red); v.set(1, 13, 3, P.red); v.box(-1, 11, 3, 2, 12, 4, P.umber); v.luz(P.red);
    for (let y = 15; y < 23; y++) { const r = (23 - y) * .35; v.box(Math.round(-r - .5), y, Math.round(-r - .5), Math.round(r + 1.5), y + 1, Math.round(r + 1.5), y === 15 ? P.dslate : P.ink); } v.set(2, 23, 0, P.ink); v.set(3, 23, 0, P.red);
    const g = new THREE.Group(); g.add(v.build({ jit: .04, centrar: true })); return g; },
  trineo: () => {   // trineo de madera con patines dorados
    const v = new Vox(); v.box(-10, 3, -5, 11, 5, 6, P.brown); v.box(-10, 5, -5, -8, 12, 6, P.dbrown); v.box(-10, 5, -5, 11, 8, -4, P.dbrown); v.box(-10, 5, 5, 11, 8, 6, P.dbrown);
    for (const z of [-4, 4]) { v.box(-11, 0, z, 13, 1, z + 1, P.amber); v.set(13, 1, z, P.amber); v.set(14, 2, z, P.amber); v.set(-6, 1, z, P.amber); v.set(-6, 2, z, P.amber); v.set(6, 1, z, P.amber); v.set(6, 2, z, P.amber); }
    const g = new THREE.Group(); g.add(v.build({ jit: .04, centrar: true })); return g; },
});
// tele con una escena navideña genérica (calle nevada, árbol con luces, casa con ventanas encendidas)
function teleNav(P2, t, i) { const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height; g.fillStyle = '#124e89'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#ffffff'; g.fillRect(0, H2 * .75, W2, H2 * .25);
  g.fillStyle = '#733e39'; g.fillRect(W2 * .55, H2 * .4, W2 * .35, H2 * .36); g.fillStyle = '#a22633'; g.beginPath(); g.moveTo(W2 * .5, H2 * .42); g.lineTo(W2 * .725, H2 * .2); g.lineTo(W2 * .95, H2 * .42); g.fill();
  g.fillStyle = '#feae34'; g.fillRect(W2 * .62, H2 * .5, 6, 6); g.fillRect(W2 * .78, H2 * .5, 6, 6);
  g.fillStyle = '#265c42'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(W2 * .25, H2 * (.18 + k * .16)); g.lineTo(W2 * (.1 - k * .03), H2 * (.42 + k * .16)); g.lineTo(W2 * (.4 + k * .03), H2 * (.42 + k * .16)); g.fill(); }
  g.fillStyle = '#fee761'; g.fillRect(W2 * .25 - 3, H2 * .14, 6, 6); for (let k = 0; k < 6; k++) { g.fillStyle = (Math.floor(t * 3) + k + i) % 2 ? '#e43b44' : '#2ce8f5'; g.fillRect(W2 * (.17 + (k % 3) * .08), H2 * (.32 + (k / 3 | 0) * .18), 3, 3); }
  g.fillStyle = '#ffffff'; for (let k = 0; k < 14; k++) g.fillRect((hsh(k, i, 1) * W2 + t * 3) % W2, (hsh(k, i, 2) * H2 + t * 14 * (1 + hsh(k, 1, i))) % H2, 2, 2); tex.needsUpdate = true; }
const conoLuz = (col, h, r) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 16, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide })); m.geometry.translate(0, -h / 2, 0); return m; };
Object.assign(FABE, {
  // —— Elf 1: escenario de concierto navideño: guitarra gigante, máquina de escribir que suelta hojas, focos y nieve ——
  escenario_rock: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0b16); s.fog = new THREE.Fog(0x0b0b16, 150, 280);
    const amb = new THREE.HemisphereLight(0xb0b8ff, 0x262b44, 1.1); s.add(amb); luces(s, { amb: 0, sol: 0xd8e0ff, int: 1.6, dir: [20, 80, 60], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 40, (x, y, z) => z > 20 ? P.night : ((z & 3) ? P.ink : P.umber));
    v.box(-70, 0, -52, 70, 70, -48, P.ink); v.box(-60, 62, -40, 60, 64, -38, P.steel); for (const sx of [-60, 58]) v.box(sx, 0, -40, sx + 2, 64, -38, P.steel);
    for (const sx of [-44, 32]) { v.box(sx, 0, -30, sx + 12, 24, -20, P.ink); for (let y = 2; y < 24; y += 3) v.box(sx + 1, y, -20, sx + 11, y + 2, -19, P.dslate); }   // amplificadores
    for (let y = 0; y < 26; y++) { const r = (26 - y) * .33; v.cyl(50, -6, y, y + 1, r, (x, yy, z) => hsh(x, yy, z) > .9 ? P.red : hsh(x, yy, z) > .82 ? P.yellow : P.dgreen); } v.box(50, 26, -6, 51, 28, -5, P.yellow);
    v.box(-16, 0, 10, -8, 7, 18, P.steel); v.luz(P.red, P.yellow); s.add(v.build({ jit: .05 }));
    const LED = new Bloques(9 * 14, true); s.add(LED.im);
    const gu = actor('guitarra', .75); s.add(gu); const mq = actor('maquina_escribir', .7); mq.position.set(-12, 12, 14); s.add(mq);
    const TV = []; for (let i = 0; i < 9; i++) { const p = pantalla(26, 17, 104, 68); p.m.position.set(((i % 3) - 1) * 30, 50 - (i / 3 | 0) * 20, -47.4); s.add(p.m); TV.push(p); }
    const conos = [-40, -14, 14, 40].map((x, i) => { const cc = conoLuz([P.cyan, P.amber, P.rose, P.lime][i], 62, 12); cc.position.set(x, 62, -36); s.add(cc); return cc; });
    const B = new Bloques(260), N = new Bloques(260, true); s.add(B.im, N.im);
    const led = (t, on) => { LED.ini(); if (on) for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) LED.pon(-52 + j * 8, 34 + i * 3.4, -47.6, 7, 3, .4, ((i + j + Math.floor(t * 4)) % 5 === 0) ? P.red : ((i * j + Math.floor(t * 3)) % 7 === 0 ? P.yellow : 0x1a2040)); LED.fin(); };
    const hojas = (t, n, alto) => { for (let i = 0; i < n; i++) { const f = ((t * .45 + i / n) % 1), a = i * 2.4 + f * 5; B.pon(-12 + Math.cos(a) * f * 18, 18 + f * alto, 14 + Math.sin(a) * f * 10 - f * 20, 3, .2, 4, P.white, a); } };
    const nieve = (t) => { N.ini(); llueve(N, -40, 40, -40, 30, 0, 70, t, 110, P.white, 9, { copo: true }); N.fin(); };
    const c = cam(46);
    const base = (t, foc) => { mq.visible = true; TV.forEach(p => p.m.visible = false); led(t, true); conos.forEach((cc, i) => { cc.visible = foc; cc.rotation.set(Math.sin(t * 1.3 + i) * .5, 0, Math.sin(t * 1.1 + i * 2) * .45); }); gu.position.set(4, 26, -6); gu.visible = true; gu.rotation.set(0, Math.sin(t * .6) * .4, -.5); };
    return { s, c, upd(t) { base(t, true); amb.intensity = 1.1; B.ini(); hojas(t, 8, 30); B.fin(); nieve(t); mira(c, [Math.sin(t * .1) * 8, 30, 96], [0, 22, -6], .02); },
      acc: {
        // la guitarra vibra con el riff, los focos barren y la máquina de escribir escupe las hojas del guion
        riff(lt, dur, t) { base(t, true); gu.rotation.set(Math.sin(t * 13) * .05, Math.sin(t * .8) * .5, -.5 + Math.sin(t * 9) * .08); gu.position.y = 26 + Math.abs(Math.sin(t * 4.5)) * 1.5;
          B.ini(); hojas(t, 18, 40); B.fin(); nieve(t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 8, q), 32, lerp(104, 92, q)], [0, 24, -4], .02); },
        // la pared de LED se convierte en nueve teles que se encienden una a una con una película navideña
        teles(lt, dur, t) { base(t, false); led(t, false); TV.forEach((p, i) => { p.m.visible = lt > .25 + i * .22; if (p.m.visible) teleNav(p, t, i); }); gu.visible = false;
          B.ini(); B.fin(); nieve(t); mira(c, [0, 38, 92], [0, 32, -40], .04); },
        // todo se apaga menos un foco sobre el guion, que pasa sus hojas solo
        pregunta(lt, dur, t) { base(t, false); led(t, false); amb.intensity = .5; conos[1].visible = true; conos[1].position.set(-12, 62, 14); conos[1].rotation.set(0, 0, 0);
          B.ini(); for (let i = 0; i < 12; i++) B.pon(-12, 12.5 + i * .3, 14, 8, .25, 10, i === 11 ? P.red : P.white); for (let i = 0; i < 2; i++) { const f = ((t * .8 + i * .5) % 1); B.pon(-12 - Math.cos(f * Math.PI) * 4, 16.5 + Math.sin(f * Math.PI) * 4, 14, 8 * Math.abs(Math.cos(f * Math.PI)) + .3, .25, 10, P.white); } B.fin();
          mq.visible = false; gu.visible = false; nieve(t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, -6, q), lerp(38, 34, q), lerp(92, 74, q)], [-12, 14, 14], .04); },
      } };
  },
});
Object.assign(FABE, {
  // —— Elf 2: el despacho de la productora de noche: micro del pódcast, lámpara, guion, monedas y calendario ——
  productora: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x181425); s.fog = new THREE.Fog(0x181425, 150, 280);
    const amb = new THREE.HemisphereLight(0xc8c0ff, 0x3e2731, 1.1); s.add(amb); const sol = luces(s, { amb: 0, sol: 0xd8d0ff, int: 1.3, dir: [-30, 80, 60], sombra: 70 });
    const lamp = new THREE.PointLight(0xffc870, 900, 0, 1.6); lamp.position.set(-6, 22, -6); s.add(lamp);
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 40, (x, y, z) => hsh(x >> 1, 0, z >> 1) > .5 ? P.plum : 0x5a2f5e);
    v.box(-70, 0, -52, 70, 60, -48, (x, y) => y < 8 ? P.umber : P.dbrown); v.box(-12, 18, -48.5, 30, 46, -47.5, P.ink);
    for (let i = 0; i < 40; i++) { const x = -10 + Math.floor(hsh(i, 2, 2) * 38), h = 2 + Math.floor(hsh(i, 3, 3) * 18); v.box(x, 19, -48.6, x + 3, 19 + h, -48, P.night); if (hsh(i, 4, 4) > .4) v.set(x + 1, 19 + h - 2, -47.9, P.amber); }
    for (const [x, col] of [[-44, P.red], [-30, P.blue], [40, P.lime], [54, P.orange]]) { v.box(x - 5, 22, -48.5, x + 5, 38, -47.5, P.amber); v.box(x - 4, 23, -48.6, x + 4, 37, -47.4, col); }
    v.box(-24, 0, -16, 24, 10, 0, P.brown); v.box(-25, 10, -17, 25, 11, 1, P.dbrown);   // mesa
    v.box(-8, 11, -12, -6, 20, -10, P.ink); v.box(-10, 20, -12, -2, 22, -6, P.ink); v.box(14, 11, -12, 20, 13, -7, P.ink); v.box(15, 13, -11, 19, 14, -8, P.slate);   // lámpara y teléfono
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const mic = actor('micro_pod', 1.1); mic.position.set(-16, 26, -6); s.add(mic);
    const aire = pantalla(18, 6, 108, 36); aire.m.position.set(-34, 46, -47.4); s.add(aire.m);
    const cal = pantalla(10, 10, 72, 72); cal.m.position.set(17, 17, -9); cal.m.rotation.y = -.25; s.add(cal.m);
    const B = new Bloques(520), L = new Bloques(80, true); s.add(B.im, L.im);
    const guion = (amar) => { for (let i = 0; i < 10; i++) B.pon(4, 11.6 + i * .3, -6, 8, .25, 10, i === 9 ? colLerp(P.red, 0x7a3a30, amar).getHex() : colLerp(P.white, P.tan, amar).getHex()); };
    const calen = (y) => { const k = String(y); if (cal._k === k) return; cal._k = k; const { g, cv, tex } = cal; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 72, 72); g.fillStyle = '#e43b44'; g.fillRect(0, 0, 72, 20);
      g.fillStyle = '#ffffff'; g.font = 'bold 13px monospace'; g.textAlign = 'center'; g.fillText('AÑO', 36, 15); g.fillStyle = '#181425'; g.font = 'bold 22px monospace'; g.fillText(k, 36, 50); tex.needsUpdate = true; };
    const c = cam(46);
    const base = (t, on, luz) => { rotular(aire, ['EN EL AIRE'], on ? '#ffffff' : '#5a6988', on ? '#e43b44' : '#262b44', 16); lamp.intensity = 900 * luz; amb.intensity = lerp(.45, 1.1, luz); sol.intensity = 1.3 * luz; calen(2003); };
    return { s, c, upd(t) { base(t, false, 1); B.ini(); guion(0); B.fin(); L.ini(); L.fin(); mira(c, [Math.sin(t * .1) * 6, 34, 86], [0, 18, -10], .02); },
      acc: {
        // se enciende «EN EL AIRE» y salen ondas del micrófono mientras habla
        podcast(lt, dur, t) { base(t, true, 1); B.ini(); guion(0); B.fin(); L.ini(); for (let r = 0; r < 4; r++) { const f = ((t * .9 + r / 4) % 1), R2 = 3 + f * 12, y = 32, x = -12; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; L.pon(x + Math.cos(a) * R2, y + Math.sin(a) * R2, -4, .7, .7, .7, f < .5 ? P.cyan : P.blue); } } L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, -10, q), 34, lerp(78, 66, q)], [-13, 28, -6], .05); },
        // la lámpara se va apagando sobre el guion: la idea se apaga
        apagando(lt, dur, t) { const k = 1 - ss(clamp((lt - .4) / (dur * .75), 0, 1)); base(t, false, Math.max(.05, k)); B.ini(); guion(0); B.fin(); L.ini(); for (let i = 0; i < 14; i++) L.pon(4 + Math.sin(i * 3 + t * .5) * 6, 13 + ((t * .6 + hsh(i, 1, 1)) % 1) * 9, -6 + Math.cos(i * 2 + t * .4) * 5, .3, .3, .3, P.silver); L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, 6, q), lerp(34, 28, q), lerp(60, 44, q)], [2, 14, -6], .04); },
        // dos estrellas (siluetas con estrella encima) y detrás crecen pilas y pilas de monedas: hoy cuestan muchísimo más
        dinero(lt, dur, t) { base(t, false, 1); const k = ss(clamp(lt / (dur * .85), 0, 1)); B.ini(); guion(0);
          for (const [x, cl] of [[-12, P.navy], [12, P.crimson]]) { persona(B, x, 11, 4, cl, { s: 2, pelo: P.ink }); for (let st = 0; st < 3; st++) { const n = Math.round(k * (10 + st * 9)); for (let h = 0; h < n; h++) B.pon(x - 6 + st * 6, 11.4 + h * .9, -10, 4.4, .7, 4.4, h % 2 ? P.amber : P.yellow); } }
          B.fin(); L.ini(); for (const x of [-12, 12]) L.pon(x, 30 + Math.sin(t * 3 + x) * .6, 4, 2, 2, .6, P.yellow); L.fin(); mira(c, [0, lerp(40, 46, k), 88], [0, lerp(10, 16, k), -6], .04); },
        // el calendario pasa de 2003 a hoy, el guion amarillea y le salen telarañas
        tiempo(lt, dur, t) { base(t, false, .8); const k = ss(clamp(lt / (dur * .8), 0, 1)); calen(Math.round(lerp(2003, 2026, k))); B.ini(); guion(k);
          if (k > .3) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI; B.pon(4 + Math.cos(a) * 5 * k, 16 + Math.sin(a) * 4 * k, -6, .25, .25 + 6 * k * Math.abs(Math.sin(a + .5)), .25, P.silver); } B.fin(); L.ini(); L.fin();
          mira(c, [8, 32, 62], [10, 15, -8], .04); },
      } };
  },
  // —— Elf 3: el Polo Sur de noche: aurora, poste a rayas, pingüinos y los elfos malvados con el trineo ——
  polo_sur: () => {
    const s = new THREE.Scene(); s.background = cielo([0x07060e, 0x124e89, 0x193c3e]); s.fog = new THREE.Fog(0x193c3e, 150, 300); estrellas(s, 220, 220, 20);
    luces(s, { cielo: 0xc0f0ff, suelo: 0x8b9bb4, amb: 1.3, sol: 0xd8f0ff, int: 1.6, dir: [-40, 70, 50], sombra: 90 });
    const v = new Vox(); v.box(-90, -1, -70, 90, 0, 50, (x, y, z) => hsh(x, 0, z) > .97 ? P.steel : hsh(x >> 2, 1, z >> 2) > .5 ? P.white : P.silver);
    for (let i = 0; i < 14; i++) { const x = -80 + hsh(i, 5, 5) * 160, z = -66 + hsh(i, 6, 6) * 20, r = 5 + hsh(i, 7, 7) * 9; v.ball(Math.round(x), 0, Math.round(z), r, (a, b) => b > r * .3 ? P.white : P.silver, .6); }
    v.cyl(-28, -18, 0, 16, 1, (x, y) => (y >> 1) & 1 ? P.red : P.white); v.ball(-28, 18, -18, 2.6, P.silver);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; v.box(Math.round(-28 + Math.cos(a) * 8), 0, Math.round(-18 + Math.sin(a) * 8), Math.round(-28 + Math.cos(a) * 8) + 1, 8, Math.round(-18 + Math.sin(a) * 8) + 1, P.steel); }
    s.add(v.build({ jit: .04 }));
    const tr = actor('trineo', 1); s.add(tr); const EL = [0, 1, 2, 3].map(() => { const e = actor('elfo_malo', .55); s.add(e); return e; });
    const AU = new Bloques(160, true), B = new Bloques(260); s.add(AU.im, B.im);
    const aurora = (t) => { AU.ini(); for (let r = 0; r < 2; r++) for (let i = 0; i < 60; i++) { const x = -110 + i * 3.7, y = 30 + r * 9 + Math.sin(i * .25 + t * .8 + r) * 6; AU.pon(x, y, -90 - r * 10, 3.8, 6 + Math.sin(i * .5 + t) * 3, 1, (i + r) % 3 ? P.lime : P.cyan); } AU.fin(); };
    const convoy = (x, t, mov) => { tr.position.set(x + 14, 2.6, 4); tr.rotation.set(0, Math.PI, 0); EL.forEach((e, i) => { e.position.set(x - 4 - (i >> 1) * 7, 6 + (mov ? Math.abs(Math.sin(t * 8 + i)) * 1.4 : 0), 4 + (i & 1 ? 4 : -4)); e.rotation.set(0, -Math.PI / 2, mov ? Math.sin(t * 8 + i) * .1 : 0); });
      persona(B, x + 12, 4, 4, P.red, { s: 1.7, pelo: P.white }); B.pon(x + 12, 13.2, 4, 2.2, 1.6, 2.2, P.red); B.pon(x + 12, 14.4, 4, .9, .9, .9, P.white); B.pon(x + 11.2, 8.2, 4, 1, 2.4, 1.8, P.white);
      for (let i = 0; i < 2; i++) for (let k = 0; k < 8; k++) B.pon(x + 1.5 - k * 1.3, 6.5, 4 + (i ? 4 : -4) * k / 8, 1.3, .3, .3, P.amber); };
    const pinguinos = (t) => { for (let i = 0; i < 6; i++) { const x = 24 + (i % 3) * 5, z = -10 + (i / 3 | 0) * 6, h = Math.abs(Math.sin(t * 3 + i)) * .5; B.pon(x, 3 + h, z, 3, 6, 2.6, P.ink); B.pon(x, 3 + h, z + 1.2, 2, 4.4, .6, P.white); B.pon(x, 7 + h, z + 1.5, .8, .6, 1, P.orange); } };
    const c = cam(46);
    return { s, c, upd(t) { aurora(t); B.ini(); convoy(-6, t, false); pinguinos(t); B.fin(); mira(c, [Math.sin(t * .1) * 10, 28, 80], [0, 6, -2], .04); },
      acc: {
        // los elfos tiran del trineo con Papá Noel atado y cruzan el hielo; los pingüinos miran
        secuestro(lt, dur, t) { aurora(t); const x = lerp(30, -26, clamp(lt / dur, 0, 1)); B.ini(); convoy(x, t, true); pinguinos(t); B.fin(); mira(c, [x + 10, 30, 86], [x + 5, 6, 0], .04); },
      } };
  },
});

// ———————————————————— 28/11/2026: el megavatio-hora, los resultados del 29-N y la Copa Davis ————————————————————
// microondas genérico (16 × 9 × 10, frente en +z): hijo 'luz' (interior encendido, se muestra/oculta) y 'plato' que gira
function microV() { const w = new THREE.Group(), v = new Vox();
  v.box(0, 0, 0, 16, 9, 10, P.silver); v.box(0, 0, 0, 16, 1, 10, P.steel); v.box(1, 1, 10, 11, 8, 11, P.slate); v.box(2, 2, 10, 10, 7, 11, P.ink);
  v.box(12, 6, 10, 15, 8, 11, P.ink); v.set(12, 6, 10, P.lime); v.set(13, 6, 10, P.lime); v.set(14, 6, 10, P.lime);
  for (let y = 2; y < 5; y++) for (let x = 12; x < 15; x += 2) v.set(x, y, 10, P.dslate); v.box(10, 3, 11, 11, 6, 12, P.steel); v.luz(P.lime);
  w.add(v.build({ jit: .04 }));
  const luz = new THREE.Mesh(new THREE.BoxGeometry(8, 5, .2), new THREE.MeshBasicMaterial({ color: 0xffc860, transparent: true, opacity: .8 })); luz.position.set(6, 4.5, 11.15); luz.name = 'luz'; luz.visible = false; w.add(luz);
  const pv = new Vox(); pv.cyl(0, 0, 0, 1, 2.6, P.white); pv.box(-1, 1, -1, 1, 2, 1, P.orange); const pl = pv.build({ jit: .03 }); const piv = new THREE.Group(); piv.add(pl); piv.position.set(6, 2.2, 5); piv.name = 'plato'; w.add(piv);
  return w; }
Object.assign(FAB, {
  microondas: () => microV(),
  // contador de la luz de disco (10 × 14 × 3) con el disco 'disco' que gira delante de la ventana
  contador: () => { const w = new THREE.Group(), v = new Vox();
    v.box(0, 0, 0, 10, 14, 3, P.silver); v.box(0, 0, 0, 10, 1, 3, P.steel); v.box(1, 7, 3, 9, 13, 4, P.ink); v.box(2, 2, 3, 8, 5, 4, P.night);
    for (let x = 2; x < 8; x += 2) v.set(x, 3, 3, P.white); v.box(3, -3, 1, 7, 0, 2, P.ink); w.add(v.build({ jit: .04 }));
    const d = new Vox(); d.cyl(0, 0, 0, 1, 3.4, P.steel); d.set(3, 0, 0, P.red); d.set(-3, 0, 0, P.red); const g = d.build({ jit: .02 }); g.position.set(-.5, -.5, -.5); const piv = new THREE.Group(); piv.add(g); piv.position.set(5, 9.5, 3.8); piv.name = 'disco'; w.add(piv);
    return w; },
  // máquina de vapor de balancín (tipo Watt): cilindro a la izquierda (x = -18), balancín 'balancin' sobre el pilar (0, 29), volante 'volante' en (16, 14)
  maquina_vapor: () => { const w = new THREE.Group(), v = new Vox();
    v.box(-26, 0, -7, 28, 3, 8, P.dslate); v.box(-25, 3, -6, 27, 4, 7, P.slate);
    v.cyl(-18, 0, 4, 20, 4.5, (x, y) => y % 5 === 0 ? P.amber : P.dbrown); v.cyl(-18, 0, 20, 21, 5.2, P.amber);
    v.box(-2, 4, -3, 2, 28, 3, P.brown); v.box(-3, 4, -4, 3, 7, 4, P.dbrown); v.box(-3, 27, -3, 3, 29, 3, P.dbrown);
    v.box(13, 4, -5, 15, 15, -3, P.brown); v.box(13, 4, 3, 15, 15, 5, P.brown);   // soportes del eje del volante
    v.box(-34, 0, -18, -24, 46, -10, (x, y) => y % 3 === 0 ? P.dbrown : P.brown); v.box(-35, 44, -19, -23, 47, -9, P.umber);   // chimenea de ladrillo
    v.box(-32, 3, -10, -20, 13, -1, P.crimson);   // caldera
    w.add(v.build({ jit: .06 }));
    const b = new Vox(); b.box(-20, -1, -1, 21, 2, 2, P.umber); b.box(-21, -2, -1, -18, 3, 2, P.amber); b.box(18, -2, -1, 21, 3, 2, P.amber); const bg = b.build({ jit: .04 }); bg.position.set(0, -.5, -.5);
    const piv = new THREE.Group(); piv.add(bg); piv.position.set(0, 29.5, 0); piv.name = 'balancin'; w.add(piv);
    const f = new Vox(); for (let x = -11; x <= 11; x++) for (let y = -11; y <= 11; y++) { const r = Math.hypot(x, y); if (r > 9.3 && r < 11.2) f.set(x, y, 0, P.ink); else if (r < 9.4 && (Math.abs(x) < 1 || Math.abs(y) < 1 || Math.abs(x - y) < .8 || Math.abs(x + y) < .8)) f.set(x, y, 0, P.slate); }
    f.box(-1, -1, -1, 2, 2, 2, P.amber); f.set(6, 0, 1, P.red); const fg = f.build({ jit: .04 }); fg.position.set(-.5, -.5, -.5); const pv = new THREE.Group(); pv.add(fg); pv.position.set(16, 14, 6); pv.name = 'volante'; w.add(pv);
    return w; },
});
// moneda: disco plano de cobre (céntimo) o dorado
const monedaB = (B, x, y, z, col = P.tan, s = 1) => { B.pon(x, y, z, 2.2 * s, .45 * s, 2.2 * s, col); B.pon(x, y, z, 1.5 * s, .5 * s, 2.8 * s, col); B.pon(x, y, z, 2.8 * s, .5 * s, 1.5 * s, col); };
// signo de interrogación de bloques (5 × 7) en el plano x-y
const INTERR = ['01110', '10001', '00001', '00010', '00100', '00000', '00100'];
function interrB(B, x, y, z, s, col) { INTERR.forEach((f, j) => [...f].forEach((q, i) => { if (q === '1') B.pon(x + (i - 2) * s, y + (6 - j) * s, z, s, s, s, col); })); }
Object.assign(FABE, {
  // —— MWh 1: la fachada de una casa con el contador de la luz; el cable trae la energía y salen monedas ——
  contador: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b1a3a, 0x124e89, 0x68386c]); s.fog = new THREE.Fog(0x262b44, 160, 320);
    luces(s, { cielo: 0xc8d8ff, suelo: 0x3a4466, amb: 1.2, sol: 0xffe0b0, int: 2.0, dir: [40, 70, 80], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 70, (x, y, z) => z > 6 ? (((x >> 2) + (z >> 2)) & 1 ? P.dslate : P.slate) : ((x + z) & 1 ? P.silver : P.steel));
    v.box(-30, 0, -22, 24, 44, -12, (x, y) => y % 6 === 0 ? P.tan : P.sand); v.box(-32, 44, -24, 26, 47, -10, P.dbrown);
    for (const [x0, y0] of [[-24, 26], [-10, 26], [6, 26], [-24, 10], [-10, 10]]) { v.box(x0, y0, -12, x0 + 8, y0 + 10, -11, P.white); v.box(x0 + 1, y0 + 1, -12, x0 + 7, y0 + 9, -10, P.amber); v.box(x0 + 3, y0 + 1, -11, x0 + 4, y0 + 9, -10, P.white); }
    v.box(-2, 0, -12, 6, 16, -11, P.dbrown); v.box(-3, 16, -12, 7, 17, -10, P.white); v.set(4, 7, -10, P.amber);
    v.box(34, 0, -8, 36, 52, -6, P.dbrown); v.box(30, 50, -8, 40, 51, -6, P.dbrown);   // poste de la luz
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const ct = actor('contador', 1.2); ct.position.set(9, 6, -11); s.add(ct); const disco = ct.getObjectByName('disco');
    const B = new Bloques(260), F = new Bloques(80, true); s.add(B.im, F.im);
    const ruta = [[38, 51, -7], [24, 42, -10], [17, 30, -9.5], [15, 22, -8.5]];
    const cable = new Bloques(60); s.add(cable.im); cable.ini(); for (let i = 0; i < 3; i++) { const a = ruta[i], b = ruta[i + 1]; for (let k = 0; k < 14; k++) { const u = k / 14; cable.pon(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u), .6, .6, .6, P.ink); } } cable.fin();
    const c = cam(46);
    const base = (t, vel, nf) => { disco.rotation.y = t * vel; F.ini(); flujo(F, ruta, nf, t, 14, P.yellow, 1); F.fin(); };
    return { s, c, upd(t) { base(t, 2, 6); B.ini(); B.fin(); mira(c, [6, 40, 92], [10, 12, -6], .08); },
      acc: {
        // el disco gira deprisa, la energía baja por el cable y del contador saltan monedas que caen a la acera
        precio(lt, dur, t) { base(t, 9, 14); B.ini(); for (let i = 0; i < 26; i++) { const t0 = i * .13, u = lt - t0; if (u < 0) continue; const T = 1.1, f = Math.min(u, T);
            const x = 15 + Math.cos(i * 2.3) * f * 9, z = -7 + f * 6 + Math.sin(i * 1.7) * 2, y = Math.max(.3 + (i % 5) * .45 * (u > T ? 1 : 0), 18 + f * 14 - f * f * 26);
            monedaB(B, x, u > T ? .3 + (i % 4) * .5 : y, z, P.amber, .9); } B.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(2, 8, q), lerp(42, 36, q), lerp(98, 84, q)], [10, 12, -6], .08); },
        // la cámara se acerca al contador; encima sube un interrogante de bloques
        pregunta(lt, dur, t) { base(t, 5, 10); B.ini(); for (let i = 0; i < 26; i++) monedaB(B, 15 + Math.cos(i * 2.3) * 9.9, .3 + (i % 4) * .5, -.4 + Math.sin(i * 1.7) * 2, P.amber, .9);
          const k = ss(clamp(lt / .8, 0, 1)); interrB(B, 15, lerp(10, 26, k) + Math.sin(t * 3) * .6, -6, 1.3, P.yellow); B.fin();
          mira(c, [12, 34, 66], [14, 16, -8], .08); },
      } };
  },
  // —— MWh 2: la cocina: una bombilla de 10 W y un microondas de 1.000 W; medidores y reloj de pared ——
  cocina_vatios: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x3a4466); s.fog = new THREE.Fog(0x3a4466, 160, 320);
    luces(s, { cielo: 0xfff4e0, suelo: 0x5a6988, amb: 1.3, sol: 0xfff1d6, int: 2.0, dir: [-20, 70, 70], sombra: 70 });
    const v = new Vox(); v.box(-60, -1, -30, 60, 0, 50, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.sand : P.white);
    v.box(-60, 0, -32, 60, 60, -28, (x, y) => (x % 4 === 0 || y % 4 === 0) ? P.silver : P.white);
    v.box(-40, 0, -28, 40, 13, -10, P.navy); v.box(-41, 13, -29, 41, 15, -8, P.brown); for (let x = -36; x < 40; x += 13) v.box(x, 4, -10, x + 1, 9, -9, P.silver);
    v.box(-3, 30, -28, 3, 34, -27, P.white); v.box(-2, 31, -27, -1, 33, -26, P.ink); v.box(1, 31, -27, 2, 33, -26, P.ink);   // enchufe
    // lámpara de mesa
    v.box(-20, 15, -18, -12, 16, -10, P.dslate); v.box(-17, 16, -15, -15, 25, -13, P.steel);
    s.add(v.build({ jit: .04 }));
    const bulbo = bola(0x5a6988, 2.6); bulbo.position.set(-15.5, 27.5, -13.5); s.add(bulbo);
    const halo = bola(0xfee761, 4.5); halo.material.transparent = true; halo.material.opacity = .25; halo.position.copy(bulbo.position); s.add(halo);
    const mo = actor('microondas', 1.15); mo.position.set(1, 15, -24); s.add(mo); const luz = mo.getObjectByName('luz'), plato = mo.getObjectByName('plato');
    const reloj = pantalla(9, 9, 48, 48); reloj.m.position.set(10, 33.5, -27.9); s.add(reloj.m);
    const e1 = pantalla(9, 3.6, 72, 28), e2 = pantalla(12, 3.6, 96, 28); e1.m.position.set(-15.5, 41.5, -27.9); e2.m.position.set(10, 41.5, -27.9); s.add(e1.m, e2.m);
    rotular(e1, ['10 W'], '#fee761', '#181425', 20); rotular(e2, ['1.000 W'], '#fee761', '#181425', 20);
    const B = new Bloques(200, true), G = new Bloques(80); s.add(B.im, G.im);
    const c = cam(46);
    const r1 = [[-1.5, 30, -27], [-1.5, 22, -27], [-9, 17, -24], [-15.5, 17, -14]], r2 = [[1.5, 30, -27], [1.5, 24, -27], [6, 24, -25]];
    const medidor = (x, k, col) => { for (let i = 0; i < 10; i++) G.pon(x, 32 + i * 1, -27.4, 2.4, .8, .6, i < Math.round(k * 10) ? col : P.dslate); };
    const estado = (t, kb, km, lamp, micro) => { bulbo.material.color.setHex(lamp ? 0xfee761 : 0x5a6988); halo.visible = lamp; luz.visible = micro; plato.rotation.y = micro ? t * 2 : 0;
      B.ini(); if (lamp) flujo(B, r1, 2, t, 4, P.yellow, .9); if (micro) flujo(B, r2, 12, t, 26, P.yellow, .9); B.fin(); G.ini(); medidor(-20.5, kb, P.lime); medidor(21.5, km, P.red); G.fin(); };
    return { s, c, upd(t) { estado(t, 0, 0, false, false); relojP(reloj, 12); mira(c, [0, 40, 100], [0, 22, -20], .08); },
      acc: {
        // primero se enciende la bombilla (poca energía, despacio); luego el microondas (mucha, deprisa)
        potencia(lt, dur, t) { const a = clamp(lt / .5, 0, 1), b = clamp((lt - dur * .45) / .6, 0, 1); estado(t, a * .1, b, a > 0, b > 0); relojP(reloj, 12);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 2, q), 40, 100], [lerp(-4, 2, q), 22, -20], .08); },
        // el microondas funciona y el reloj de pared da una vuelta entera: una hora
        una_hora(lt, dur, t) { estado(t, .1, 1, true, true); const k = clamp(lt / (dur * .85), 0, 1); relojP(reloj, 12 + k);
          mira(c, [8, 36, 80], [8, 24, -22], .08); },
      } };
  },
  // —— MWh 3: una nave con mil microondas (20 × 50) que se encienden; monedas de céntimo y el sol del mediodía ——
  nave_microondas: () => {
    const s = new THREE.Scene(); const noche = 0x181425, dia = 0x8fd3ff; s.background = new THREE.Color(noche); s.fog = new THREE.Fog(noche, 260, 560);
    luces(s, { cielo: 0xd0e0ff, suelo: 0x3a4466, amb: 1.25, sol: 0xfff1d6, int: 1.9, dir: [-60, 120, 80], sombra: 200, mira: [0, 0, -140] });
    const v = new Vox(); v.box(-90, -1, -330, 90, 0, 40, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dslate : P.slate); s.add(v.build({ jit: .04, sombra: false }));
    const pos = []; for (let r = 0; r < 50; r++) for (let q = 0; q < 20; q++) pos.push([(q - 9.5) * 7, -r * 6]); pos.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
    const CU = new Bloques(1000), VE = new Bloques(1000, true), M = new Bloques(80), PZ = new Bloques(40, true); s.add(CU.im, VE.im, M.im, PZ.im);
    CU.ini(); pos.forEach(([x, z]) => CU.pon(x, 1.4, z, 4.8, 2.8, 3.2, P.silver)); CU.fin();
    const sol = bola(0xfff1c0, 9); s.add(sol); sol.visible = false;
    const cartel = pantalla(10, 1.9, 252, 48); cartel.m.position.set(-1, 8.5, -6); s.add(cartel.m); cartel.m.visible = false;
    const c = cam(46);
    const encender = (n, t) => { VE.ini(); pos.forEach(([x, z], i) => VE.pon(x - .7, 1.5, z + 1.62, 2.8, 1.8, .1, i < n ? (((i * 7 + Math.floor(t * 3)) % 11) ? 0xffc860 : 0xffe9a0) : P.ink)); VE.fin(); };
    const pila = (n, lt, fuera = 0, lf = 0) => { M.ini(); for (let i = 0; i < n; i++) { const ti = i * .07, u = clamp((lt - ti) / .35, 0, 1); monedaB(M, 6.5, lerp(14, .3 + i * .5, u * u), 2.5, P.tan, .8); }
      for (let i = 0; i < fuera; i++) { const u = clamp((lf - .6 - i * .15) / .9, 0, 1); if (u < 1) monedaB(M, 6.5 + u * (8 + i * 3), .3 + (n + i) * .5 + u * 16 - u * u * 6, 2.5 - u * 6, P.tan, .8); } M.fin(); };
    const cielo2 = (k) => { const col = colLerp(noche, dia, k); s.background = col; s.fog.color = col; };
    return { s, c, upd(t) { cielo2(0); encender(1, t); M.ini(); M.fin(); PZ.ini(); PZ.fin(); sol.visible = false; cartel.m.visible = false; mira(c, [0, 8, 26], [0, 2, 0], -.03); },
      acc: {
        // de un microondas a mil: se van encendiendo en ondas y la cámara sube hasta ver la nave entera
        mil(lt, dur, t) { const k = clamp(lt / (dur * .8), 0, 1); encender(Math.round(lerp(1, 1000, k * k)), t); const q = ss(clamp(lt / (dur * .9), 0, 1));
          mira(c, [0, lerp(8, 230, q), lerp(26, 130, q)], [0, 0, lerp(0, -150, q)], lerp(-.03, -.1, q)); },
        // de vuelta al primer microondas: caen veintiún céntimos y se apilan al lado
        centimos(lt, dur, t) { encender(1000, t); pila(21, lt); mira(c, [12, 22, 34], [3, 3, 0], .07); },
        // amanece y sale el sol del mediodía: cuatro monedas salen volando y quedan diecisiete
        barata(lt, dur, t) { const k = ss(clamp(lt / 1.2, 0, 1)); cielo2(k); sol.visible = true; sol.position.set(-60, lerp(-10, 70, k), -260); encender(1000, t); pila(17, 9, 4, lt);
          cartel.m.visible = true; rotular(cartel, ['12:00 - 13:00'], '#feae34', '#181425', 30); mira(c, [12, 22, 36], [2, 4, -2], .07); },
      } };
  },
  // —— MWh 4: el taller de James Watt: la máquina de vapor de balancín funcionando ——
  taller_watt: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x3e2731); s.fog = new THREE.Fog(0x3e2731, 160, 320);
    luces(s, { cielo: 0xffe8c8, suelo: 0x3e2731, amb: 1.25, sol: 0xffd9a0, int: 2.2, dir: [50, 80, 60], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -30, 70, 0, 50, (x, y, z) => (x & 3) ? P.brown : P.dbrown);
    v.box(-70, 0, -32, 70, 70, -28, (x, y) => ((y % 3 === 0) || ((x + (Math.floor(y / 3) & 1) * 3) % 6 === 0)) ? P.umber : P.dbrown);
    v.box(30, 26, -28, 50, 50, -27, P.yellow); v.box(39, 26, -28, 41, 50, -26, P.umber); v.box(30, 37, -28, 50, 39, -26, P.umber);   // ventana con luz de día
    v.box(-60, 0, 10, -44, 12, 22, P.dbrown); v.box(-61, 12, 9, -43, 13, 23, P.brown);   // banco de trabajo
    v.luz(P.yellow); s.add(v.build({ jit: .05 }));
    const m = actor('maquina_vapor'); s.add(m); const bal = m.getObjectByName('balancin'), vol = m.getObjectByName('volante');
    const B = new Bloques(160), H = new Bloques(90, true); s.add(B.im, H.im);
    const c = cam(46);
    const anima = (t, w) => { const f = t * w, sy = Math.sin(f) * 6; vol.rotation.z = f; bal.rotation.z = Math.asin(sy / 19);
      const yl = 29.5 - sy, yr = 29.5 + sy, cx = 16 + Math.cos(f) * 6, cy = 14 + Math.sin(f) * 6;
      B.ini(); B.pon(-18, (21 + yl) / 2, .5, 1.2, yl - 21, 1.2, P.silver); B.pon(-18, 21 + Math.max(0, yl - 26) * .3, .5, 7, 1.4, 7, P.slate);
      const dx = cx - 19, dy = cy - yr; B.pon(19 + dx / 2, yr + dy / 2, 4, 1.4, Math.hypot(dx, dy), 1.4, P.silver); B.pon(cx, cy, 7.2, 1.6, 1.6, 1.6, P.amber); B.fin();
      H.ini(); for (let i = 0; i < 30; i++) { const ph = ((t * .45 + i / 30) % 1); H.pon(-29 + Math.sin(i * 2.1 + t) * ph * 4, 47 + ph * 26, -14 + Math.cos(i * 1.3) * ph * 3, 1.5 + ph * 4.5, 1.5 + ph * 4.5, 1.5 + ph * 4.5, ph > .7 ? P.silver : P.white); }
      for (let i = 0; i < 14; i++) { const ph = ((t * 1.2 + i / 14) % 1); H.pon(-18 + Math.cos(i * 1.9) * (2 + ph * 6), 21 + ph * 6, Math.sin(i * 1.9) * (2 + ph * 6), .8 + ph * 2, .8 + ph * 2, .8 + ph * 2, P.white); } H.fin(); };
    return { s, c, upd(t) { anima(t, 2.2); mira(c, [Math.sin(t * .15) * 30, 46, 116], [0, 22, 0], .08); },
      acc: {
        // la máquina arranca: el volante gira, el balancín sube y baja y sale el vapor; la cámara da media vuelta
        vapor(lt, dur, t) { anima(t, lerp(1, 2.6, clamp(lt / 2, 0, 1))); const q = ss(clamp(lt / dur, 0, 1)); const a = lerp(.05, .45, q); mira(c, [Math.sin(a) * 112, lerp(42, 48, q), Math.cos(a) * 112], [0, 22, 0], .08); },
        vapor_fin(lt, dur, t) { anima(t, 2.6); mira(c, [46, 50, 124], [-2, 22, 0], .1); },
      } };
  },
});
// —— 29-N: reloj de calle, pantallón de resultados y saca de correos ——
Object.assign(FAB, {
  // reloj de calle: poste verde con caja negra arriba (la esfera es una pantalla aparte, centrada en y = 25, z = 2.1)
  reloj_calle: () => { const v = new Vox(); v.box(-2, 0, -2, 3, 2, 3, P.dgreen); v.box(-1, 2, -1, 2, 19, 2, P.dgreen); v.box(-4, 19, -2, 5, 31, 2, P.ink); v.box(-5, 31, -2, 6, 32, 2, P.dgreen); v.set(0, 32, 0, P.amber); v.luz(P.amber);
    const g = new THREE.Group(); g.add(v.build({ jit: .04 })); return g; },
  // pantallón de resultados: patas y marco (la imagen es una pantalla aparte de 24 × 14 centrada en y = 19, z = 1.6)
  pantallon: () => { const v = new Vox(); for (const sx of [-10, 9]) v.box(sx, 0, -1, sx + 2, 12, 1, P.slate); v.box(-14, 11, -1, 14, 27, 1, P.ink); v.box(-14, 26, -1, 14, 27, 1, P.steel); v.box(-3, 27, -1, 3, 28, 1, P.red); v.luz(P.red);
    const g = new THREE.Group(); g.add(v.build({ jit: .03 })); return g; },
  // saca de correos (voto desde el extranjero) con cuerda y etiqueta
  saca: () => { const v = new Vox(); v.ball(0, 5, 0, 5, (x, y, z) => hsh(x, y, z) > .7 ? P.sand : P.tan, 1.1); v.box(-1, 10, -1, 2, 13, 2, P.tan); v.box(-2, 10, -2, 3, 11, 3, P.dbrown); v.box(2, 6, 4, 5, 9, 5, P.white); v.set(3, 8, 5, P.red);
    const g = new THREE.Group(); g.add(v.build({ jit: .05, centrar: true })); return g; },
});
// lon/lat → mapa de España (4 unidades por grado)
const ex = lon => (lon + 8) * 4, ez = lat => (40 - lat) * 4;
const ESP = [[-9.3, 43.2], [-8, 43.7], [-5, 43.5], [-1.8, 43.4], [0.7, 42.8], [3.2, 42.4], [3.2, 41.9], [0.9, 41], [0, 39.9], [-0.3, 39.4], [0.2, 38.7], [-0.7, 37.6], [-2.1, 36.7], [-4.4, 36.7], [-5.6, 36], [-6.4, 36.8], [-7.4, 37.2], [-8.9, 37], [-8.8, 38.7], [-9.5, 38.8], [-8.9, 40.2], [-8.9, 42]];
const POR = [[-8.9, 37], [-7.4, 37.2], [-7.5, 38], [-7, 38.9], [-7, 39.7], [-6.9, 41], [-6.2, 41.6], [-8.1, 42], [-8.9, 42], [-8.9, 40.2], [-9.5, 38.8], [-8.8, 38.7]];
const ISLAS = [[-16.6, 28.3, 2.6], [-15.6, 27.95, 2.2], [-13.6, 29.05, 1.8], [-14.0, 28.4, 2.2], [-17.85, 28.65, 1.6], [-17.2, 28.1, 1.3], [-18.0, 27.75, 1.2], [3.0, 39.6, 2.4], [4.1, 39.95, 1.2], [1.4, 38.95, 1.1]];
Object.assign(FABE, {
  // —— 29-N 1: el colegio electoral de noche, el reloj de la calle y el pantallón de resultados ——
  colegio_noche: () => {
    const s = new THREE.Scene(); s.background = cielo([0x07060e, 0x181425, 0x262b44]); s.fog = new THREE.Fog(0x181425, 170, 340); estrellas(s, 120, 220, 40);
    luces(s, { cielo: 0x9fb4e8, suelo: 0x262b44, amb: 1.15, sol: 0xc8d4ff, int: 1.6, dir: [30, 80, 90], sombra: 90 });
    const v = new Vox(); v.box(-80, -1, -40, 80, 0, 70, (x, y, z) => z > 8 ? (((x >> 2) + (z >> 2)) & 1 ? P.night : P.dslate) : ((x + z) & 1 ? P.steel : P.slate));
    v.box(-44, 0, -30, 20, 34, -14, (x, y) => (y % 4 === 0 || (x + (y >> 2) * 2) % 8 === 0) ? P.dbrown : P.brown); v.box(-46, 34, -32, 22, 36, -12, P.slate);
    for (let x = -40; x < 18; x += 10) for (const y0 of [6, 20]) if (!(y0 === 6 && x > -20 && x < 0)) { v.box(x, y0, -14, x + 7, y0 + 9, -13, P.white); v.box(x + 1, y0 + 1, -14, x + 6, y0 + 8, -12, P.amber); }
    v.box(-16, 0, -14, -4, 15, -13, P.white); v.box(-18, 15, -15, -2, 17, -11, P.slate);   // marco de la puerta
    v.box(-15, 0, -15, -5, 14, -13, P.amber);   // interior iluminado
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const cartel = pantalla(18, 3, 144, 24); cartel.m.position.set(-12, 28, -11.9); s.add(cartel.m); rotular(cartel, ['COLEGIO ELECTORAL'], '#ffffff', '#124e89', 16);
    const rc = actor('reloj_calle'); rc.position.set(30, 0, 0); s.add(rc); const esf = pantalla(8, 8, 48, 48); esf.m.position.set(30.5, 25, 2.15); s.add(esf.m);
    const pt = actor('pantallon'); pt.position.set(56, 0, -6); s.add(pt); const pp = pantalla(26, 14, 156, 84); pp.m.position.set(56, 19, -4.4); s.add(pp.m);
    const B = new Bloques(120), Q = new Bloques(40, true); s.add(B.im, Q.im);
    const c = cam(46);
    const panel = (k) => { const { g, cv, tex } = pp; const key = Math.round(k * 20); if (pp._k === key) return; pp._k = key; g.fillStyle = '#181425'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = '#ffffff'; g.font = 'bold 15px monospace'; g.textAlign = 'center'; g.fillText('ESCRUTADO', cv.width / 2, 22); g.fillStyle = '#feae34'; g.font = 'bold 30px monospace'; g.fillText(k > 0 ? (k * 4).toFixed(1).replace('.', ',') + ' %' : '0,0 %', cv.width / 2, 56);
      g.fillStyle = '#3a4466'; g.fillRect(14, 66, cv.width - 28, 8); g.fillStyle = '#63c74d'; g.fillRect(14, 66, (cv.width - 28) * k * .04, 8); tex.needsUpdate = true; };
    const puerta = (k) => { B.pon(-10, 7, lerp(-12.4, -12.4, k), 10 * k + .01, 14, .8, P.navy); };
    const gente = (lt, n) => { for (let i = 0; i < n; i++) { const u = clamp((lt - i * .35) / 2.4, 0, 1); persona(B, -10 + (i - 1) * 3 + u * (i % 2 ? 26 : -30), 0, -10 + u * 22 + i * 2, ROPA[i % 12], { s: 2.2, pelo: PELO[i % 5] }); } };
    return { s, c, upd(t) { relojP(esf, 20); panel(0); B.ini(); puerta(1); B.fin(); Q.ini(); Q.fin(); mira(c, [-6, 40, 128], [-4, 12, -10], .1); },
      acc: {
        // las ocho en el reloj: los últimos votantes salen y la puerta se cierra
        cierre(lt, dur, t) { relojP(esf, 19.99 + clamp(lt / 1.2, 0, 1) * .01); panel(0); B.ini(); puerta(ss(clamp((lt - 1.2) / 1, 0, 1))); gente(lt, 4); B.fin(); Q.ini(); Q.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, -2, q), 40, lerp(132, 122, q)], [lerp(-8, 0, q), 12, -10], .1); },
        // el reloj corre de las ocho a las nueve; el pantallón sigue a cero
        espera(lt, dur, t) { const k = clamp(lt / (dur * .9), 0, 1); relojP(esf, 20 + k * .99); panel(0); B.ini(); puerta(1); B.fin(); Q.ini(); Q.fin();
          const q = ss(clamp(lt / 1.5, 0, 1)); mira(c, [lerp(-2, 46, q), lerp(40, 32, q), lerp(122, 96, q)], [lerp(0, 46, q), lerp(12, 16, q), -6], .08); },
        // un interrogante sale sobre el pantallón
        pregunta(lt, dur, t) { relojP(esf, 20.99); panel(0); B.ini(); puerta(1); B.fin(); Q.ini(); interrB(Q, 56, lerp(28, 32, ss(clamp(lt / .7, 0, 1))) + Math.sin(t * 3) * .5, -4, 1.2, P.yellow); Q.fin(); mira(c, [48, 32, 96], [48, 16, -6], .08); },
      } };
  },
  // —— 29-N 2: el mapa de España con dos relojes: la península a las ocho y Canarias a las siete ——
  mapa_horas: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b1a3a, 0x124e89, 0x193c3e]); s.fog = new THREE.Fog(0x124e89, 200, 400);
    luces(s, { cielo: 0xe0ecff, suelo: 0x124e89, amb: 1.3, sol: 0xfff1d6, int: 2.0, dir: [-40, 90, 60], sombra: 120, mira: [0, 0, 20] });
    const v = new Vox(); v.box(-70, -2, -50, 70, -1, 80, (x, y, z) => hsh(x >> 1, 0, z >> 1) > .85 ? P.blue : P.navy);
    for (let x = -64; x < 64; x++) for (let z = -40; z < 70; z++) { const lon = x / 4 - 8, lat = 40 - z / 4;
      if (enPol(lon, lat, ESP)) v.box(x, -1, z, x + 1, enPol(lon, lat, POR) ? 1 : 2, z + 1, enPol(lon, lat, POR) ? P.steel : (hsh(x >> 2, 1, z >> 2) > .5 ? P.lime : P.green));
      else if (ISLAS.some(([lo, la, r]) => Math.hypot(x - ex(lo), z - ez(la)) < r)) v.box(x, -1, z, x + 1, 2, z + 1, hsh(x, 2, z) > .5 ? P.lime : P.green); }
    s.add(v.build({ jit: .05 }));
    const r1 = pantalla(8, 8, 48, 48), r2 = pantalla(8, 8, 48, 48); s.add(r1.m, r2.m);
    const p1 = [ex(-3.7), 14, ez(40.4)], p2 = [ex(-15.8), 14, ez(28.2)]; r1.m.position.set(...p1); r2.m.position.set(...p2);
    const et1 = pantalla(10, 2.6, 100, 26), et2 = pantalla(10, 2.6, 100, 26); et1.m.position.set(p1[0], 8.6, p1[2]); et2.m.position.set(p2[0], 8.6, p2[2]); s.add(et1.m, et2.m);
    rotular(et1, ['PENÍNSULA'], '#ffffff', '#181425', 15); rotular(et2, ['CANARIAS'], '#ffffff', '#181425', 15);
    const pt = actor('pantallon', .9); pt.position.set(ex(-3.7), 0, ez(43.6) - 14); s.add(pt); const pp = pantalla(23.4, 12.6, 156, 84); pp.m.position.set(ex(-3.7), 17.1, ez(43.6) - 12.5); s.add(pp.m);
    const POL = [[ex(-3.7) - 6, ez(40.4) + 4], [ex(-5.6), ez(37.4)], [ex(-0.4), ez(39.5)], [ex(-8.4), ez(43.3)], [ex(2.2), ez(41.4)], [ex(-15.4), ez(28.1)], [ex(-16.3), ez(28.5)], [ex(-13.9), ez(28.5)]];
    const B = new Bloques(260), F = new Bloques(120, true); s.add(B.im, F.im);
    const c = cam(46);
    const reloj = (h) => { r1.m.lookAt(c.position); r2.m.lookAt(c.position); et1.m.lookAt(c.position.x, 8.6, c.position.z); et2.m.lookAt(c.position.x, 8.6, c.position.z); relojP(r1, h); relojP(r2, h - 1); };
    const panel = (k) => { const { g, cv, tex } = pp; const key = Math.round(k * 30); if (pp._k === key) return; pp._k = key; g.fillStyle = '#181425'; g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = '#ffffff'; g.font = 'bold 15px monospace'; g.textAlign = 'center'; g.fillText(k > 0 ? 'RESULTADOS' : 'ESPERANDO…', cv.width / 2, 22);
      [P.blue, P.red, P.lime, P.plum, P.amber].forEach((col, i) => { const h = k * (20 + hsh(i, 4, 9) * 30); g.fillStyle = hx(col); g.fillRect(18 + i * 26, 76 - h, 18, h); }); tex.needsUpdate = true; };
    // colegios: casitas con la luz encendida (abierto) o apagada; en Canarias, gente entrando
    const colegios = (abiertoP, abiertoC, t) => { POL.forEach(([x, z], i) => { const can = i >= 5, ab = can ? abiertoC : abiertoP; B.pon(x, 3.5, z, 4, 3, 3, P.sand); B.pon(x, 5.4, z, 4.6, .8, 3.6, P.crimson); B.pon(x, 3, z + 1.55, 1.2, 2, .2, ab ? P.amber : P.ink);
        if (can && ab) for (let j = 0; j < 2; j++) { const u = ((t * .5 + j * .5 + i * .3) % 1); persona(B, x + 2.5 - u * 2.5, 2, z + 4.5 - u * 2.5, ROPA[(i + j) % 12], { s: .55 }); } }); };
    return { s, c, upd(t) { reloj(20); panel(0); B.ini(); colegios(false, true, t); B.fin(); F.ini(); F.fin(); mira(c, [ex(-3.7), 64, ez(40.4) + 72], [ex(-3.7), 4, ez(40.4)], .13); },
      acc: {
        // la península (20:00, colegios cerrados) y la cámara viaja a Canarias (19:00, gente votando)
        husos(lt, dur, t) { reloj(20); panel(0); B.ini(); colegios(false, true, t); B.fin(); F.ini(); F.fin(); const q = ss(clamp((lt - .8) / (dur * .6), 0, 1));
          mira(c, [lerp(ex(-3.7), ex(-15.8), q), 64, lerp(ez(40.4) + 72, ez(28.2) + 72, q)], [lerp(ex(-3.7), ex(-15.8), q), 4, lerp(ez(40.4), ez(28.2), q)], .13); },
        // las nueve: cierran en Canarias y los datos vuelan de todas partes al pantallón, que se llena de barras
        nueve(lt, dur, t) { const k = clamp(lt / 1, 0, 1); reloj(20 + k * .999); const on = lt > 1.1; B.ini(); colegios(false, !on, t); B.fin();
          F.ini(); if (on) POL.forEach(([x, z], i) => flujo(F, [[x, 7, z], [lerp(x, ex(-3.7), .5), 24, lerp(z, ez(43.6) - 12, .5)], [ex(-3.7), 18, ez(43.6) - 12]], 4, t + i * .2, 40, P.yellow, 1.1)); F.fin();
          panel(on ? clamp((lt - 1.4) / 2, 0, 1) : 0); const q = ss(clamp(lt / 1.6, 0, 1));
          mira(c, [lerp(ex(-15.8), ex(-7), q), lerp(64, 150, q), lerp(ez(28.2) + 72, ez(34) + 50, q)], [lerp(ex(-15.8), ex(-7), q), 4, lerp(ez(28.2), ez(39.5), q)], lerp(.13, .1, q)); },
      } };
  },
  // —— 29-N 3: la mesa electoral cuenta las papeletas a mano; luego llegan las sacas del voto exterior y el viernes 4 ——
  mesa_recuento: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x262b44); s.fog = new THREE.Fog(0x262b44, 150, 300);
    luces(s, { cielo: 0xfff4e0, suelo: 0x3a4466, amb: 1.35, sol: 0xfff1d6, int: 2.0, dir: [-30, 80, 70], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 50, (x, y, z) => (z & 3) ? P.tan : P.brown);
    v.box(-70, 0, -42, 70, 55, -38, (x, y) => y < 14 ? P.lime : (y === 14 ? P.dgreen : P.sand)); for (let x = -54; x < 60; x += 22) { v.box(x, 22, -38, x + 12, 40, -37, P.white); v.box(x + 1, 23, -38, x + 11, 39, -36, 0x0b1a3a); }
    v.box(-26, 10, -12, 26, 12, 4, P.silver); for (const [x, z] of [[-24, -10], [23, -10], [-24, 1], [23, 1]]) v.box(x, 0, z, x + 1, 10, z + 1, P.steel);   // mesa
    v.box(-3, 12, -8, 4, 21, -2, 0xdfeaff); v.box(-4, 21, -9, 5, 22, -1, P.steel); v.box(-1, 21, -6, 2, 22, -4, P.ink);   // urna
    s.add(v.build({ jit: .04 }));
    const cal = pantalla(10, 10, 60, 60); cal.m.position.set(25, 30, -37.8); s.add(cal.m);
    const sacas = []; for (let i = 0; i < 4; i++) { const m = actor('saca', .9); s.add(m); sacas.push(m); }
    const B = new Bloques(420), G = new Bloques(60); s.add(B.im, G.im);
    const c = cam(46);
    const COLS = [P.blue, P.red, P.lime, P.plum, P.amber];
    const calendario = (dia) => { const { g, cv, tex } = cal; if (cal._k === dia) return; cal._k = dia; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 60, 60); g.fillStyle = '#e43b44'; g.fillRect(0, 0, 60, 16);
      g.fillStyle = '#ffffff'; g.font = 'bold 12px monospace'; g.textAlign = 'center'; g.fillText(dia === 4 ? 'VIERNES' : 'DOMINGO', 30, 12); g.fillStyle = '#181425'; g.font = 'bold 30px monospace'; g.fillText(String(dia), 30, 46); g.font = 'bold 9px monospace'; g.fillText(dia === 4 ? 'DICIEMBRE' : 'NOVIEMBRE', 30, 57); tex.needsUpdate = true; };
    const mesa = (n, t, mano) => { persona(B, -16, 0, -17, P.navy, { s: 3.5, pelo: P.ink }); persona(B, 0, 0, -18, P.crimson, { s: 3.5, pelo: P.amber }); persona(B, 16, 0, -17, P.teal, { s: 3.5, pelo: P.dbrown });
      for (let i = 0; i < n; i++) { const p = i % 5, h = Math.floor(i / 5); B.pon(-16 + p * 8, 12.3 + h * .32, 0, 4.2, .28, 3, P.white); B.pon(-16 + p * 8 - 1.2, 12.33 + h * .32, 0, 1.2, .3, 1, COLS[p]); }
      if (mano) { const u = (t * 2.2) % 1, p = Math.floor(t * 2.2) % 5; B.pon(lerp(.5, -16 + p * 8, u), 22 + Math.sin(u * Math.PI) * 6, lerp(-5, 0, u), 3.4, .3, 2.4, P.white); B.pon(lerp(.5, -16 + p * 8, u) - 1, 22.1 + Math.sin(u * Math.PI) * 6, lerp(-5, 0, u), 1, .3, .9, COLS[p]); } };
    const ocultaSacas = () => sacas.forEach(m => m.visible = false);
    return { s, c, upd(t) { calendario(29); ocultaSacas(); B.ini(); mesa(60, t, false); B.fin(); G.ini(); G.fin(); mira(c, [0, 40, 92], [0, 16, -6], .07); },
      acc: {
        // los tres de la mesa sacan las papeletas una a una y las montañas crecen
        a_mano(lt, dur, t) { calendario(29); ocultaSacas(); B.ini(); mesa(Math.round(lerp(10, 120, clamp(lt / dur, 0, 1))), t, true); B.fin(); G.ini(); G.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, 6, q), lerp(42, 36, q), lerp(84, 74, q)], [0, 15, -4], .07); },
        // llegan las sacas del voto exterior y el calendario salta al viernes 4
        oficial(lt, dur, t) { calendario(lt > dur * .72 ? 4 : 29); B.ini(); mesa(120, t, false); B.fin(); G.ini(); G.fin();
          sacas.forEach((m, i) => { m.visible = true; const u = ss(clamp((lt - i * .35) / 1.1, 0, 1)); m.position.set(lerp(80, 50 - i * 8, u), 5 + Math.abs(Math.sin(u * Math.PI * 3)) * (1 - u) * 4, -24 + (i % 2) * 5); m.rotation.y = i; });
          mira(c, [26, 46, 96], [22, 14, -12], .08); },
        fin_recuento(lt, dur, t) { calendario(4); B.ini(); mesa(120, t, false); B.fin(); sacas.forEach((m, i) => { m.visible = true; m.position.set(50 - i * 8, 5, -24 + (i % 2) * 5); m.rotation.y = i; }); mira(c, [16, 48, 110], [14, 14, -12], .1); },
      } };
  },
});
const DAVIS_RES = ['ESP 2 - 0 GBR', 'FINAL: ITALIA'];   // resultado de la semifinal (se fija al cerrarse)
// —— Copa Davis: tenistas genéricos, la ponchera de 1900 y el trofeo con sus bases ——
// tenista (alto ~19): hijo 'brazo' (pivote en el hombro derecho, con raqueta) que se balancea
function tenistaV(cam, pan, pelo = P.dbrown) { const w = new THREE.Group(), v = new Vox();
  v.box(-3, 0, -1, -1, 2, 2, P.white); v.box(1, 0, -1, 3, 2, 2, P.white); v.box(-3, 2, -1, -1, 7, 1, P.skin); v.box(1, 2, -1, 3, 7, 1, P.skin);
  v.box(-3, 7, -1, 3, 10, 1, pan); v.box(-3, 10, -1, 3, 15, 1, cam); v.box(-4, 11, -1, -3, 15, 1, cam); v.box(-4, 8, -1, -3, 11, 1, P.skin);
  v.box(-2, 15, -1, 2, 19, 2, P.skin); v.box(-2, 18, -1, 2, 20, 2, pelo); v.box(-2, 15, -1, 2, 18, -1, pelo); v.set(-1, 17, 1, P.ink); v.set(1, 17, 1, P.ink);
  w.add(v.build({ jit: .04 }));
  const a = new Vox(); a.box(0, -4, 0, 1, 0, 1, cam); a.box(0, -7, 0, 1, -4, 1, P.skin); a.box(0, -9, 0, 1, -7, 1, P.ink); for (let y = -15; y <= -9; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) === 2 || y === -15 || y === -9 || ((x + y) & 1)) a.set(x, y, 0, Math.abs(x) === 2 || y === -15 || y === -9 ? P.red : P.white);
  const ag = a.build({ jit: .03 }); const piv = new THREE.Group(); piv.add(ag); piv.position.set(3.5, 14.5, 0); piv.name = 'brazo'; w.add(piv); return w; }
Object.assign(FAB, {
  tenista_r: () => tenistaV(P.red, P.yellow, P.ink),
  tenista_a: () => tenistaV(P.navy, P.white, P.amber),
  // ponchera de plata de 1900 (cuenco ancho con pie y asas)
  ponchera: () => { const v = new Vox(); v.cyl(0, 0, 0, 1, 5, P.silver); v.cyl(0, 0, 1, 4, 2, P.steel); v.cyl(0, 0, 4, 5, 4, P.silver);
    for (let y = 5; y < 13; y++) { const r = 5 + (y - 5) * .75; for (let x = -Math.ceil(r); x <= r; x++) for (let z = -Math.ceil(r); z <= r; z++) { const d = Math.hypot(x, z); if (d <= r && d > r - 1.3) v.set(x, y, z, (y === 8 && (Math.atan2(z, x) * 4 | 0) % 2) ? P.white : P.silver); else if (d <= r - 1.3 && y === 5) v.set(x, y, z, P.steel); } }
    for (const sx of [-1, 1]) { v.box(sx * 11 - (sx > 0 ? 0 : 1), 9, 0, sx * 11 + (sx > 0 ? 2 : -1) , 10, 1, P.silver); v.box(sx > 0 ? 12 : -13, 10, 0, sx > 0 ? 13 : -12, 12, 1, P.silver); }
    const g = new THREE.Group(); g.add(v.build({ jit: .05, centrar: true })); return g; },
  // el trofeo de hoy: la ponchera sobre la bandeja de 1920 y las bases de madera con placas
  ensaladera: () => { const v = new Vox(); v.cyl(0, 0, 0, 6, 14, P.dbrown); v.cyl(0, 0, 6, 12, 11, P.brown); for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2; v.set(Math.round(Math.cos(an) * 11.5), 3, Math.round(Math.sin(an) * 11.5), P.amber); v.set(Math.round(Math.cos(an) * 10.5), 9, Math.round(Math.sin(an) * 10.5), P.amber); }
    v.cyl(0, 0, 12, 13, 13, P.silver); v.cyl(0, 0, 13, 15, 4, P.steel);
    for (let y = 15; y < 25; y++) { const r = 5 + (y - 15) * .7; for (let x = -Math.ceil(r); x <= r; x++) for (let z = -Math.ceil(r); z <= r; z++) { const d = Math.hypot(x, z); if (d <= r && d > r - 1.3) v.set(x, y, z, y === 19 ? P.white : P.silver); } }
    v.luz(P.amber); const g = new THREE.Group(); g.add(v.build({ jit: .05, centrar: true })); return g; },
});
Object.assign(FABE, {
  // —— Davis 1: la pista azul cubierta de Bolonia, gradas llenas y el marcador colgado ——
  pista_bolonia: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0b16); s.fog = new THREE.Fog(0x0b0b16, 170, 340);
    luces(s, { cielo: 0xf4f8ff, suelo: 0x262b44, amb: 1.35, sol: 0xffffff, int: 2.0, dir: [-20, 100, 40], sombra: 90 });
    const v = new Vox(); v.box(-40, -1, -50, 40, 0, 50, P.navy); v.box(-12, 0, -25, 12, .1, 25, P.blue);
    v.box(-12, 0, -25, 12, 0, 25, P.blue);
    for (let z = -25; z <= 24; z++) { v.set(-12, 0, z, P.white); v.set(11, 0, z, P.white); v.set(-9, 0, z, P.white); v.set(8, 0, z, P.white); }
    for (let x = -12; x <= 11; x++) { v.set(x, 0, -25, P.white); v.set(x, 0, 24, P.white); }
    for (let x = -9; x <= 8; x++) { v.set(x, 0, -13, P.white); v.set(x, 0, 12, P.white); } for (let z = -13; z <= 12; z++) v.set(0, 0, z, P.white);
    for (let x = -13; x <= 12; x++) { v.set(x, 3, 0, P.white); for (let y = 1; y < 3; y++) if ((x + y) & 1) v.set(x, y, 0, P.ink); } v.box(-14, 0, 0, -13, 4, 1, P.steel); v.box(13, 0, 0, 14, 4, 1, P.steel);
    // gradas a los lados y al fondo
    for (let k = 0; k < 8; k++) { v.box(-40 - k * 3, k * 3, -50, -37 - k * 3, k * 3 + 3, 50, P.dslate); v.box(37 + k * 3, k * 3, -50, 40 + k * 3, k * 3 + 3, 50, P.dslate); v.box(-62, k * 3, -53 - k * 3, 62, k * 3 + 3, -50 - k * 3, P.dslate); }
    s.add(v.build({ jit: .04 }));
    const pub = new Bloques(900); s.add(pub.im); pub.ini(); for (let k = 0; k < 8; k++) for (let i = 0; i < 34; i++) { const z = -48 + i * 3; const c1 = ROPA[(i * 7 + k * 3) % 12]; pub.pon(-38.5 - k * 3, k * 3 + 4, z, 1.6, 2, 1.6, c1); pub.pon(38.5 + k * 3, k * 3 + 4, z, 1.6, 2, 1.6, ROPA[(i * 5 + k) % 12]); }
    for (let k = 0; k < 8; k++) for (let i = 0; i < 40; i++) pub.pon(-60 + i * 3, k * 3 + 4, -51.5 - k * 3, 1.6, 2, 1.6, ROPA[(i * 3 + k * 5) % 12]); pub.fin();
    const mar = pantalla(30, 13, 180, 78); mar.m.position.set(0, 52, -60); s.add(mar.m); const mv = new Vox(); mv.box(-16, 44, -62, 17, 60, -61, P.ink); s.add(mv.build({ jit: .02 }));
    const j1 = actor('tenista_r', .55), j2 = actor('tenista_a', .55); s.add(j1, j2); const b1 = j1.getObjectByName('brazo'), b2 = j2.getObjectByName('brazo'); j2.rotation.y = Math.PI;
    const B = new Bloques(260, true); s.add(B.im);
    const c = cam(46);
    const res = DAVIS_RES;
    const marcador = (l1, l2, hi) => { const { g, cv, tex } = mar; const k = l1 + l2 + hi; if (mar._k === k) return; mar._k = k; g.fillStyle = '#181425'; g.fillRect(0, 0, 180, 78);
      g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillStyle = hi ? '#fee761' : '#ffffff'; g.fillText(l1, 90, 32); g.fillStyle = '#2ce8f5'; g.fillText(l2, 90, 64); tex.needsUpdate = true; };
    // peloteo: la bola va de un fondo a otro (periodo 1,3 s) y los jugadores la siguen
    const juego = (t, fin) => { const P0 = 1.3, n = Math.floor(t / P0), u = (t % P0) / P0, ida = n % 2 === 0, xa = Math.sin(n * 2.7) * 7, xb = Math.sin((n + 1) * 2.7) * 7;
      const za = ida ? 24 : -24, zb = ida ? -24 : 24, bx = lerp(xa, xb, u), bz = lerp(za, zb, u), by = 5 + Math.sin(u * Math.PI) * 9 - (u > .8 ? (u - .8) * 20 : 0);
      const xn = ida ? xa : xb, xf = ida ? xb : xa; j1.position.set(lerp(j1.position.x || 0, (ida ? xa : xb) + 2, .2), 0, 27); j2.position.set(lerp(j2.position.x || 0, (ida ? xb : xa) - 2, .2), 0, -27);
      b1.rotation.z = ida && u < .2 ? -1.2 + u * 8 : .3; b2.rotation.z = !ida && u < .2 ? -1.2 + u * 8 : .3;
      if (!fin) B.pon(bx, Math.max(.6, by), bz, .9, .9, .9, P.yellow); return [bx, by, bz]; };
    return { s, c, upd(t) { B.ini(); juego(t); B.fin(); marcador('ESP  -  GBR', 'SEMIFINAL', false); mira(c, [0, 62, 104], [0, 0, -2], .1); },
      acc: {
        // último punto: la bola pasa, el jugador de rojo levanta los brazos y cae confeti
        punto(lt, dur, t) { B.ini(); const f = lt > 1.2; juego(f ? 1.2 * 1.3 + .4 : lt * 1.3, f); if (f) { b1.rotation.z = Math.PI * .95; j1.position.y = Math.abs(Math.sin((lt - 1.2) * 6)) * 1.5;
            for (let i = 0; i < 120; i++) { const ph = ((lt - 1.2) * .5 + hsh(i, 1, 1)) % 1; B.pon(-30 + hsh(i, 2, 1) * 60, 50 - ph * 50, -30 + hsh(i, 3, 1) * 60, .7, .7, .7, [P.red, P.yellow, P.white, P.cyan][i % 4]); } }
          B.fin(); marcador('ESP  -  GBR', 'SEMIFINAL', false); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 8, q), lerp(60, 52, q), lerp(108, 96, q)], [0, 0, 0], .1); },
        peloteo(lt, dur, t) { B.ini(); juego(t); B.fin(); marcador('ESP  -  GBR', 'SEMIFINAL', false); mira(c, [Math.sin(t * .2) * 8, 62, 104], [0, 0, -2], .1); },
        // la cámara sube al marcador con el resultado
        marcador(lt, dur, t) { B.ini(); juego(t, true); B.fin(); marcador(res[0], res[1], true); const q = ss(clamp(lt / 1.4, 0, 1)); mira(c, [0, lerp(62, 48, q), lerp(104, 20, q)], [0, lerp(0, 48, q), lerp(-2, -60, q)], lerp(.1, .06, q)); },
      } };
  },
  // —— Davis 2: Boston, 1900: un jardín con pista de hierba y la ponchera de plata en una mesa ——
  boston_1900: () => {
    const s = new THREE.Scene(); s.background = cielo([0xd8c39a, 0xead4aa, 0xf3e6c8]); s.fog = new THREE.Fog(0xead4aa, 150, 300);
    luces(s, { cielo: 0xfff4dc, suelo: 0x6b5e40, amb: 1.4, sol: 0xfff1d0, int: 2.0, dir: [40, 80, 50], sombra: 80 });
    const v = new Vox(); v.box(-80, -1, -60, 80, 0, 60, (x, y, z) => ((z >> 2) & 1) ? 0x7fa860 : 0x6f9a52);
    for (let z = -25; z <= 24; z++) { v.set(-12, 0, z, P.white); v.set(11, 0, z, P.white); } for (let x = -12; x <= 11; x++) { v.set(x, 0, -25, P.white); v.set(x, 0, 24, P.white); v.set(x, 0, 12, P.white); v.set(x, 0, -13, P.white); }
    for (let x = -13; x <= 12; x++) { v.set(x, 3, 0, P.white); for (let y = 1; y < 3; y++) if ((x + y) & 1) v.set(x, y, 0, P.dslate); }
    v.box(-40, 0, -70, 40, 30, -60, P.white); v.box(-42, 30, -72, 42, 34, -58, P.dbrown); for (let x = -36; x < 40; x += 10) v.box(x, 8, -60, x + 5, 20, -59, P.dslate);   // casa del club
    for (const [x, z] of [[-50, -40], [50, -30], [-56, 10], [54, 20]]) { v.box(x, 0, z, x + 2, 12, z + 2, P.dbrown); v.ball(x + 1, 18, z + 1, 7, P.dgreen); }
    v.box(20, 0, 30, 36, 8, 40, P.white); v.box(19, 8, 29, 37, 9, 41, P.white);   // mesa con mantel
    s.add(v.build({ jit: .05 }));
    const po = actor('ponchera', .45); po.position.set(28, 12.2, 35); s.add(po);
    const j1 = actor('tenista_a', .55), j2 = actor('tenista_a', .55); j2.rotation.y = Math.PI; s.add(j1, j2); const b1 = j1.getObjectByName('brazo'), b2 = j2.getObjectByName('brazo');
    const B = new Bloques(160), L = new Bloques(40, true); s.add(B.im, L.im);
    const c = cam(46);
    const juego = (t) => { const P0 = 1.6, n = Math.floor(t / P0), u = (t % P0) / P0, ida = n % 2 === 0, xa = Math.sin(n * 2.1) * 6, xb = Math.sin((n + 1) * 2.1) * 6;
      j1.position.set((ida ? xa : xb) + 2, 0, 27); j2.position.set((ida ? xb : xa) - 2, 0, -27); b1.rotation.z = ida && u < .2 ? -1 + u * 6 : .3; b2.rotation.z = !ida && u < .2 ? -1 + u * 6 : .3;
      L.pon(lerp(xa, xb, u), 5 + Math.sin(u * Math.PI) * 10, lerp(ida ? 24 : -24, ida ? -24 : 24, u), .9, .9, .9, P.white); };
    // ponche que cae de la jarra al cuenco y el cucharón
    const ponche = (t, k) => { B.pon(28, 11.6 + k * 2.6, 35, 6, .5, 6, P.pink); B.pon(33, 21 + Math.sin(t * 2) * .4, 34, 3, 4, 3, P.silver); B.pon(31.2, 22, 34, 1, 1, 1, P.silver); for (let i = 0; i < 8; i++) { const ph = (t * 3 + i / 8) % 1; B.pon(31 - ph * 2.5, 21.5 - ph * 7, 34.5, .6, .8, .6, P.pink); } };
    return { s, c, upd(t) { B.ini(); B.fin(); L.ini(); juego(t); L.fin(); mira(c, [6, 50, 106], [6, 4, 6], .1); },
      acc: {
        // de cerca: una jarra llena de ponche la ponchera de plata
        ponchera(lt, dur, t) { B.ini(); ponche(t, clamp(lt / dur, 0, 1)); B.fin(); L.ini(); juego(t); L.fin(); po.rotation.y = t * .2; const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(38, 32, q), lerp(28, 26, q), lerp(84, 72, q)], [28, 13, 35], .1); },
        // la cámara se aleja: el primer partido, en hierba, con la ponchera junto a la pista
        boston(lt, dur, t) { B.ini(); B.fin(); L.ini(); juego(t); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(32, 6, q), lerp(26, 50, q), lerp(72, 106, q)], [lerp(28, 6, q), lerp(13, 4, q), lerp(35, 6, q)], .1); },
      } };
  },
  // —— Davis 3: el trofeo de hoy bajo los focos, con seis placas que se encienden (los títulos de España) ——
  trofeo_davis: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x120a1e); s.fog = new THREE.Fog(0x120a1e, 140, 280);
    luces(s, { cielo: 0xe8ecff, suelo: 0x262b44, amb: 1.2, sol: 0xffffff, int: 2.3, dir: [-20, 90, 60], sombra: 60 });
    const v = new Vox(); v.box(-60, -1, -50, 60, 0, 50, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.plum : 0x4a2a5a); v.cyl(0, 0, 0, 8, 16, P.ink); v.cyl(0, 0, 8, 9, 17, P.amber); v.luz(P.amber); s.add(v.build({ jit: .04 }));
    const tr = actor('ensaladera', .9); s.add(tr); tr.position.set(0, 20, 0);
    const foco = conoLuz(0xfff1c0, 60, 18); foco.position.set(0, 70, 0); s.add(foco);
    const placas = []; for (let i = 0; i < 6; i++) { const p = pantalla(8, 4, 64, 32); const a = (i - 2.5) * .36; p.m.position.set(Math.sin(a) * 34, 6, Math.cos(a) * 34 - 8); p.m.rotation.y = a; s.add(p.m); placas.push(p); }
    const ANOS = ['2000', '2004', '2008', '2009', '2011', '2019'];
    const B = new Bloques(160, true); s.add(B.im);
    const c = cam(46);
    const enciende = (n, t) => placas.forEach((p, i) => rotular(p, [ANOS[i]], i < n ? '#181425' : '#5a6988', i < n ? '#feae34' : '#262b44', 20));
    return { s, c, upd(t) { tr.rotation.y = t * .4; enciende(0, t); B.ini(); B.fin(); mira(c, [0, 42, 120], [0, 16, 0], .1); },
      acc: {
        // las seis placas de los títulos de España se encienden una a una
        seis(lt, dur, t) { tr.rotation.y = t * .5; const n = Math.min(6, Math.floor(lt / (dur * .6) * 6) + 1); enciende(n, t); B.ini(); for (let i = 0; i < 40; i++) { const ph = (t * .4 + hsh(i, 1, 2)) % 1; B.pon(Math.cos(i * 2.4) * (8 + ph * 18), 30 + ph * 24, Math.sin(i * 2.4) * (8 + ph * 18), .6, .6, .6, i % 2 ? P.yellow : P.white); } B.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-12, 12, q), 42, lerp(116, 124, q)], [0, 14, 0], .1); },
        trofeo_fin(lt, dur, t) { tr.rotation.y = t * .5; enciende(6, t); B.ini(); B.fin(); mira(c, [20, 48, 130], [0, 16, 0], .12); },
      } };
  },
});

// ———————————————————— 29/11/2026: el vuelo de 8,5 h a ninguna parte, la jubilación de los conductores y la F1 en Catar ————————————————————
// —— Dreamliner genérico (sin marcas): fuselaje de 50 cubos con el morro hacia +x, alas largas que se curvan hacia arriba y dos motores grandes.
// Se envuelve en un grupo cuyo hijo [0] es el que se inclina (pitch) con pose().
function dreamV(sc = 1) { const v = new Vox();
  for (let x = -25; x <= 25; x++) { const r = x > 19 ? 3 - (x - 19) * .45 : x < -16 ? 3 - (-16 - x) * .26 : 3, yc = x < -16 ? (-16 - x) * .1 : 0;
    for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) if ((y - yc) ** 2 + z * z <= r * r + .6) v.set(x, y, z, y < -1 ? P.silver : P.white); }
  for (let x = -14; x <= 17; x += 2) { v.set(x, 1, 3, P.dslate); v.set(x, 1, -3, P.dslate); }
  v.box(21, 0, -2, 23, 2, 3, P.ink);                                   // cabina
  for (let z = -26; z <= 26; z++) { const a = Math.abs(z), xb = 2 - a * .42, cu = a > 4 ? Math.round(((a - 4) / 22) ** 2 * 3) : 0, w = Math.max(2, 7 - a * .2);   // alas en flecha que se curvan
    for (let x = Math.round(xb - w); x <= Math.round(xb); x++) v.set(x, -1 + cu, z, a > 23 ? P.navy : P.silver); }
  for (const sz of [-1, 1]) { v.cyl(0, 0, 0, 0, 0, P.white); for (let x = -3; x <= 4; x++) for (let y = -3; y <= 2; y++) for (let z = -3; z <= 2; z++) if (y * y + z * z <= 6.5 + (x < 0 ? 0 : -1)) v.set(x + 2, y - 4, z + sz * 10 + (sz < 0 ? 1 : 0), x === 4 ? P.ink : P.steel); }
  v.box(-26, 1, -9, -20, 2, 10, P.silver);                             // estabilizador
  for (let y = 2; y < 12; y++) v.box(-26 + Math.round((y - 2) * .45), y, -1, -19 + Math.round((y - 2) * .1), y + 1, 2, P.navy);   // deriva
  v.set(-1, 1, 26, P.lime); v.set(-1, 1, -26, P.red); v.luz(P.red, P.lime);
  const g = v.build({ jit: .04, centrar: true }); const w = new THREE.Group(); w.add(g); w.scale.setScalar(sc); return w; }
Object.assign(FAB, {
  dreamliner: () => { const w = dreamV(); w.children[0].rotation.set(.3, -.65, .1); return w; },
  // coche de seguridad de pista: furgoneta amarilla a cuadros con baliza naranja ('giro')
  coche_pista: () => { const w = new THREE.Group(), v = new Vox();
    v.box(-6, 1, -3, 6, 5, 3, (x, y, z) => (y === 2 && ((x + z) & 1)) ? P.ink : P.yellow); v.box(1, 5, -3, 6, 8, 3, P.yellow); v.box(5, 5, -2, 6, 7, 3, P.navy); v.box(1, 6, -3, 5, 7, 3, P.navy);
    for (const [x, z] of [[-4, -3], [-4, 2], [4, -3], [4, 2]]) v.box(x - 1, 0, z, x + 1, 2, z + 1, P.ink);
    w.add(v.build({ jit: .04 })); const b = new Vox(); b.box(-1, 0, -1, 1, 1, 1, P.orange); b.set(0, 1, 0, P.amber); b.luz(P.orange, P.amber); const gb = b.build(); gb.position.set(3, 8, 0); gb.name = 'giro'; w.add(gb);
    const r = new THREE.Group(); r.add(centra(w)); return r; },
  // camión cisterna de combustible
  cisterna: () => { const v = new Vox(); v.box(8, 1, -3, 14, 8, 3, P.red); v.box(12, 5, -3, 14, 7, 3, P.navy); v.box(-14, 1, -3, 8, 2, 3, P.dslate);
    for (let x = -13; x <= 7; x++) for (let y = 0; y <= 6; y++) for (let z = -4; z <= 4; z++) if ((y - 3) ** 2 + z * z <= 12) v.set(x, y + 2, z, x % 5 === 0 ? P.steel : P.silver);
    for (const x of [-10, -5, 4, 11]) for (const z of [-4, 3]) v.box(x - 1, 0, z, x + 1, 2, z + 1, P.ink);
    const g = new THREE.Group(); g.add(v.build({ jit: .04, centrar: true })); return g; },
});
Object.assign(FABE, {
  // —— Vuelo 1: el aeropuerto de Melbourne a mediodía; el avión despega y suelta una pieza en la pista ——
  tullamarine: () => {
    const s = new THREE.Scene(); s.background = cielo([0x4fa8e8, P.blue, 0x9ad8ff, 0xd8f4ff]); s.fog = new THREE.Fog(0xcfeaff, 160, 420);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x6b8a50, amb: 1.4, sol: 0xfff3d8, int: 2.3, dir: [-50, 90, 60], sombra: 140 });
    const v = new Vox();
    v.box(-200, -1, -110, 200, 0, 60, (x, y, z) => Math.abs(z) <= 8 ? 0x4a4f62 : (((x >> 3) + (z >> 3)) & 1 ? 0x8fb860 : 0x7fa852));
    for (let x = -200; x < 200; x += 8) v.box(x, -1, 0, x + 4, 0, 1, P.white);
    for (let x = -200; x < 200; x++) { v.set(x, -1, -8, P.white); v.set(x, -1, 8, P.white); }
    for (let x = -190; x < -170; x += 2) for (let z = -6; z <= 6; z += 3) v.box(x, -1, z, x + 1, 0, z + 2, P.white);
    v.box(-90, 0, -70, 30, 12, -50, P.silver); for (let x = -90; x < 30; x++) for (let z = -72; z < -48; z++) v.set(x, 12 + Math.round(Math.sin((x + 90) / 120 * Math.PI) * 4), z, P.steel);   // terminal con techo curvo
    for (let x = -88; x < 28; x += 3) v.box(x, 2, -50, x + 2, 10, -49, P.cyan);
    v.cyl(60, -60, 0, 34, 2, P.silver); v.cyl(60, -60, 34, 35, 6, P.slate); v.cyl(60, -60, 35, 40, 6, (x, y, z) => (Math.abs(x) + Math.abs(z)) % 3 === 0 ? P.dslate : P.cyan); v.cyl(60, -60, 40, 41, 7, P.dslate);
    for (let i = 0; i < 40; i++) { const x = -190 + Math.floor(hsh(i, 9, 2) * 380), z = -104 + Math.floor(hsh(i, 8, 2) * 12); v.box(x, 0, z, x + 6, 6 + Math.floor(hsh(i, 7, 2) * 10), z + 6, hsh(i, 1, 2) > .5 ? P.dgreen : P.green); }
    v.luz(P.cyan); s.add(v.build({ jit: .05 }));
    [-60, -20].forEach(x => { const m = dreamV(.5); pose(m, x, 3.2, -38, Math.PI / 2, 0, 0); s.add(m); });
    const av = dreamV(.5); s.add(av); const coche = actor('coche_pista', .5); s.add(coche); const giro = coche.getObjectByName('giro');
    const B = new Bloques(80), L = new Bloques(40, true); s.add(B.im, L.im); const c = cam(46);
    // despegue: carrera de 0 a 3 s, rotación y subida; la pieza cae en x ≈ 20
    const vuelo = (u) => { if (u < 3) { const x = -110 + 13 * u * u; pose(av, x, 3.2, 0, 0, 0, 0); return [x, 3.2]; }
      const k = u - 3, x = -110 + 117 + 78 * k, y = 3.2 + 6 * k * k + 4 * k; pose(av, x, y, 0, 0, Math.min(.2, k * .25), 0); return [x, y]; };
    const pieza = (u) => { if (u < 2.6) return; const k = Math.min(1, (u - 2.6) / .6); B.pon(lerp(-20, 6, k), lerp(2, .5, k), lerp(0, 3, k), 1.6, .8, 1.2, P.steel, u * 3 * (1 - k)); };
    const base = () => { B.ini(); L.ini(); coche.visible = false; };
    return { s, c, upd(t) { base(); vuelo(1.5); B.fin(); L.fin(); mira(c, [-40, 26, 110], [-30, 8, 0], .1); },
      acc: {
        // gancho: el Dreamliner acelera, despega y se va; una pieza cae a la pista
        despega(lt, dur, t) { base(); const u = lt * 1.15 + .6, [x, y] = vuelo(u); pieza(u); B.fin(); L.fin(); const cx = clamp(x, -80, 30); mira(c, [cx - 16, 12 + y * .4, 78], [cx, 4 + y * .7, 0], .1); },
        // el avión, ya pequeño en el cielo, gira hacia el mar; un interrogante sobre la pista
        pregunta(lt, dur, t) { base(); const a = t * .25; pose(av, 8 + Math.cos(a) * 12, 28 + lt * 1.5, -24 + Math.sin(a) * 8, -a - Math.PI / 2, .05, -.25); B.pon(6, .5, 3, 1.6, .8, 1.2, P.steel); interrB(L, 6, 8 + Math.sin(t * 3) * .6, 3, 1.4, P.yellow); B.fin(); L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 0, q), 20, lerp(90, 70, q)], [10, 22, 0], .1); },
        // el coche de pista llega con la baliza girando hasta la pieza caída
        pieza(lt, dur, t) { base(); av.position.set(0, -50, 0); coche.visible = true; const k = ss(clamp(lt / (dur * .7), 0, 1)); coche.position.set(lerp(-60, 0, k), 2, 4); coche.rotation.y = 0; giro.rotation.y = t * 8;
          B.pon(6, .5, 3, 1.6, .8, 1.2, P.steel); if (Math.floor(t * 5) % 2) L.pon(coche.position.x + 1.5, 6.5, 4, 1.6, 1.6, 1.6, P.orange); B.fin(); L.fin(); mira(c, [lerp(-30, -6, k), 14, 46], [lerp(-30, 4, k), 2, 2], .08); },
      } };
  },
  // —— Vuelo 2: mapa del Pacífico Sur (3 cubos por grado): de Melbourne hacia Fiyi, media vuelta y regreso ——
  pacifico: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b2a52, P.navy, 0x2a7ac0]); s.fog = new THREE.Fog(0x123e70, 260, 520);
    luces(s, { cielo: 0xdff0ff, suelo: 0x124e89, amb: 1.5, sol: 0xfff3d8, int: 1.8, dir: [-40, 120, 60], sombra: 160 });
    const gx = lon => Math.round((lon - 160) * 3), gz = lat => Math.round(-(lat + 25) * 3);
    const AUS = [[129, -12], [136, -12], [142, -10.7], [143.5, -14], [145.5, -15], [146, -19], [149, -21], [153, -25], [153.5, -28.5], [152.5, -32], [150.5, -36], [148, -37.8], [146, -39], [144, -38.3], [141, -38.2], [138, -35], [136, -35], [134, -33], [131, -31.5], [126, -32.5], [118, -35], [115, -34], [113.5, -26], [114, -22], [120, -19.5], [123, -16.5], [126, -14], [129, -12]];
    const NZN = [[172.7, -34.4], [174.5, -35.5], [176, -37.6], [178.5, -37.7], [177, -39.5], [176, -41.3], [174.7, -41.3], [174.5, -39.8], [173.7, -39], [174.5, -37], [172.7, -34.4]];
    const NZS = [[172.7, -40.5], [174.3, -41.7], [173, -43.5], [171, -45.9], [169, -46.6], [166.5, -46], [168.3, -44], [170.5, -42.8], [172.7, -40.5]];
    const TAS = [[144.6, -40.7], [148.3, -40.9], [148, -43.2], [146.8, -43.6], [145.2, -42.2], [144.6, -40.7]];
    const v = new Vox();
    for (let x = -140; x <= 100; x++) for (let z = -75; z <= 70; z++) { const lon = x / 3 + 160, lat = -z / 3 - 25;
      const tierra = enPol(lon, lat, AUS) || enPol(lon, lat, NZN) || enPol(lon, lat, NZS) || enPol(lon, lat, TAS) || Math.hypot(lon - 178, lat + 17.8) < 1 || Math.hypot(lon - 179.3, lat + 16.6) < .8;
      if (tierra) { const h = hsh(x >> 1, 3, z >> 1); v.box(x, 0, z, x + 1, 2, z + 1, h > .7 ? P.tan : h > .25 ? P.green : P.lime); v.set(x, 2, z, h > .6 ? P.sand : P.green); }
      else v.set(x, 0, z, (hsh(x >> 2, 1, z >> 2) > .5) ? P.blue : 0x0a8ad0); }
    s.add(v.build({ jit: .04 }));
    const MEL = [gx(144.8), gz(-37.7)], FJI = [gx(177.5), gz(-17.8)], VUE = [gx(176), gz(-15.5)];
    const ciud = new Vox(); ciud.box(MEL[0] - 1, 2, MEL[1] - 1, MEL[0] + 2, 6, MEL[1] + 2, P.yellow); ciud.box(FJI[0] - 1, 2, FJI[1] - 1, FJI[0] + 1, 4, FJI[1] + 1, P.cyan); ciud.luz(P.yellow, P.cyan); s.add(ciud.build());
    const av = dreamV(.32); s.add(av);
    const R = new Bloques(260, true); s.add(R.im);
    const et = [pantalla(14, 4, 120, 34), pantalla(12, 4, 100, 34)]; et[0].m.position.set(MEL[0] - 4, 12, MEL[1] + 10); et[1].m.position.set(FJI[0] + 6, 12, FJI[1] - 8); et.forEach(p => s.add(p.m));
    rotular(et[0], ['MELBOURNE'], '#181425', '#fee761', 18); rotular(et[1], ['FIYI'], '#181425', '#2ce8f5', 22);
    const c = cam(46);
    // posición en la ruta: u 0→.46 ida, .46→.56 media vuelta, .56→1 regreso
    const ruta = u => { if (u < .46) { const k = u / .46; return [lerp(MEL[0], VUE[0], k), lerp(MEL[1], VUE[1], k), Math.atan2(-(VUE[1] - MEL[1]), VUE[0] - MEL[0])]; }
      const ang0 = Math.atan2(-(VUE[1] - MEL[1]), VUE[0] - MEL[0]);
      if (u < .56) { const k = (u - .46) / .1, cx = VUE[0] + Math.cos(ang0 - Math.PI / 2) * 6, cz = VUE[1] - Math.sin(ang0 - Math.PI / 2) * 6, a = ang0 + Math.PI / 2 - k * Math.PI;
        return [cx + Math.cos(a) * 6, cz - Math.sin(a) * 6, ang0 - k * Math.PI]; }
      const k = (u - .56) / .44, P1 = [VUE[0] + Math.cos(ang0 - Math.PI / 2) * 12, VUE[1] - Math.sin(ang0 - Math.PI / 2) * 12]; return [lerp(P1[0], MEL[0], k), lerp(P1[1], MEL[1], k), ang0 + Math.PI]; };
    const vuela = (u, rastro = true) => { const [x, z, a] = ruta(u); pose(av, x, 14, z, a, 0, u > .46 && u < .56 ? .5 : 0); R.ini();
      if (rastro) for (let i = 0; i < 120; i++) { const w = u * i / 120; const [rx, rz] = ruta(w); if (i % 2 === 0) R.pon(rx, 3.2, rz, 1.4, .4, 1.4, w > .46 ? P.orange : P.white); } R.fin(); return [x, z]; };
    return { s, c, upd(t) { vuela(.3); mira(c, [-10, 190, 150], [-5, 0, 5], .02); },
      acc: {
        // la ruta Melbourne → Dallas: el avión sale hacia el noreste dejando una estela
        ruta(lt, dur) { const u = .4 * ss(clamp(lt / dur, 0, 1)); vuela(u); mira(c, [-12, 180, 150], [-6, 0, 6], .02); },
        // la cámara baja sobre el avión cerca de Fiyi y lo ve dar media vuelta
        fiyi(lt, dur) { const u = lerp(.4, .56, ss(clamp(lt / dur, 0, 1))); const [x, z] = vuela(u); const q = ss(clamp(lt / (dur * .6), 0, 1)); mira(c, [lerp(-12, x - 6, q), lerp(180, 80, q), lerp(150, z + 70, q)], [lerp(-6, x, q), 4, lerp(6, z, q)], .04); },
        // regreso a Melbourne con la estela naranja hasta casa
        vuelta(lt, dur) { const u = lerp(.56, 1, ss(clamp(lt / dur, 0, 1))); vuela(u); mira(c, [-12, 185, 150], [-6, 0, 6], .02); },
      } };
  },
  // —— Vuelo 3: hangar con báscula: el avión lleno pesa más de lo que puede aterrizar; el combustible baja hasta el límite ——
  hangar_peso: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x10121c); s.fog = new THREE.Fog(0x10121c, 160, 320);
    luces(s, { cielo: 0xeef2ff, suelo: 0x3a4466, amb: 1.3, sol: 0xffffff, int: 1.9, dir: [-30, 100, 70], sombra: 90 });
    const v = new Vox(); v.box(-80, -1, -50, 80, 0, 60, (x, y, z) => ((x >> 4) + (z >> 4)) & 1 ? P.slate : 0x6a7898);
    v.box(-80, 0, -52, 80, 60, -50, (x, y) => (x % 10 === 0 || y % 12 === 0) ? P.dslate : P.night);
    for (let x = -76; x < 80; x += 12) v.box(x, 0, -50, x + 2, 60, -48, P.steel);
    v.box(-40, 0, -14, 40, 2, 14, (x, y, z) => (x === -40 || x === 39 || z === -14 || z === 13) ? P.amber : P.ink);   // plataforma de la báscula
    v.luz(P.amber); s.add(v.build({ jit: .04 }));
    const av = dreamV(.75); pose(av, 0, 11, 0, 0, 0, 0); s.add(av);
    const cis = actor('cisterna', .8); cis.position.set(58, 6, 26); cis.rotation.y = Math.PI; s.add(cis);
    const pan = pantalla(40, 11, 320, 88); pan.m.position.set(0, 26, -47.4); s.add(pan.m);
    const B = new Bloques(200, true); s.add(B.im); const c = cam(46);
    const peso = (kg, lim) => { const ok = kg <= lim + .4; rotular(pan, [`${Math.round(kg)} T`, ok ? 'PUEDE ATERRIZAR' : 'MAXIMO 193 T'], ok ? '#63c74d' : '#e43b44', '#181425', 28); };
    const llamas = (t, n) => { for (let i = 0; i < n; i++) { const ph = (t * 1.4 + hsh(i, 2, 3)) % 1, sz = i % 2 ? 1 : -1; B.pon(lerp(-8, -30, ph), 6.6 + ph * 6, sz * 7.5 + Math.sin(i) * 1.5, 1.4 - ph, 1.4 - ph, 1.4 - ph, ph < .4 ? P.amber : P.steel); } };
    return { s, c, upd(t) { peso(254, 193); B.ini(); B.fin(); mira(c, [-30, 50, 130], [0, 14, 0], .1); },
      acc: {
        // la cisterna llena los depósitos: la báscula sube a 254 toneladas y se pone en rojo
        peso(lt, dur, t) { const k = ss(clamp(lt / (dur * .8), 0, 1)); peso(lerp(150, 254, k), 193); B.ini(); for (let i = 0; i < 18; i++) { const ph = (t * 1.2 + i / 18) % 1; B.pon(lerp(50, 10, ph), 7 + Math.sin(ph * Math.PI) * 3, lerp(24, 9, ph), 1, 1, 1, P.amber); } B.fin();
          av.position.y = 11 - k * .8; const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-40, -20, q), lerp(46, 52, q), lerp(132, 120, q)], [5, 14, 0], .1); },
        // los motores queman combustible: la cifra baja de 254 a 193 y se pone en verde
        bascula(lt, dur, t) { const k = ss(clamp(lt / (dur * .85), 0, 1)); peso(lerp(254, 193, k), 193); B.ini(); llamas(t, 60); B.fin(); av.position.y = 10.2 + k * .8;
          mira(c, [lerp(-20, 10, k), 48, lerp(118, 126, k)], [0, 16, 0], .1); },
      } };
  },
  // —— Vuelo 4: de noche sobre el Pacífico; un reloj de a bordo cuenta las 17 horas de vuelo ——
  pacifico_noche: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, P.ink, P.night, 0x2a3a6a]); s.fog = new THREE.Fog(0x141a33, 120, 360);
    luces(s, { cielo: 0x8aa0e0, suelo: 0x0b1a33, amb: 1.1, sol: 0xc8d4ff, int: 1.4, dir: [40, 80, 30], sombra: 120 });
    estrellas(s, 360, 260, 0);
    const mar = new Vox(); for (let x = -120; x < 120; x++) for (let z = -120; z < 40; z++) mar.set(x, 0, z, hsh(x >> 1, 1, z >> 1) > .6 ? 0x16305a : 0x0f2448); const gm = mar.build({ jit: .03, sombra: false }); gm.scale.set(2, 1, 2); gm.position.y = -60; s.add(gm);
    const nubes = []; for (let i = 0; i < 12; i++) { const n = new Vox(); for (let k = 0; k < 4; k++) n.ball(k * 4 - 6, (k % 2) * 2, 0, 3 + (k % 3), 0x8a9ac8); const g = n.build({ jit: .04 }); g.position.set(-150 + i * 26, -30 - (i % 3) * 6, -40 - (i % 4) * 22); g.scale.setScalar(1.5); s.add(g); nubes.push(g); }
    const luna = bola(0xfff6d8, 7); luna.position.set(60, 90, -200); s.add(luna);
    const av = dreamV(.6); s.add(av); const reloj = pantalla(12, 12, 120, 120); reloj.m.position.set(8, 28, -20); s.add(reloj.m);
    const B = new Bloques(60, true); s.add(B.im); const c = cam(46);
    const horas = (h) => { relojP(reloj, h, '#fee761'); };
    return { s, c, upd(t) { nubes.forEach((n, i) => n.position.x = ((-150 + i * 26 - t * 14) % 312 + 312) % 312 - 156); pose(av, 0, 8 + Math.sin(t * .8) * .6, 0, 0, 0, Math.sin(t * .5) * .04); horas(t % 12); B.ini();
        if (Math.floor(t * 1.5) % 2) { B.pon(0, 8, 19.5, 1, 1, 1, P.lime); B.pon(0, 8, -19.5, 1, 1, 1, P.red); } B.fin(); mira(c, [-40, 26, 110], [0, 18, 0], .1); },
      acc: {
        // el reloj de a bordo da diecisiete vueltas de hora mientras el avión cruza el océano
        largo(lt, dur, t) { horas(clamp(lt / (dur * .85), 0, 1) * 17); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-40, 30, q), lerp(26, 22, q), lerp(110, 104, q)], [0, 18, 0], .1); },
        final(lt, dur, t) { horas(17); mira(c, [30, 28, 110], [0, 16, 0], .1); },
      } };
  },
});
// —— Jubilación de los conductores: camión de trailer genérico (morro hacia +x), camión de bomberos y vagoneta de mina ——
function trailerV(cab, caja) { const v = new Vox();
  v.box(-20, 2, -4, 6, 12, 4, (x, y) => (y === 11 || x === -20) ? P.silver : caja);           // remolque
  v.box(8, 2, -4, 16, 8, 4, cab); v.box(9, 8, -4, 15, 13, 4, cab); v.box(14, 9, -3, 15, 12, 4, P.navy); v.box(10, 9, -4, 13, 12, -3, P.navy); v.box(10, 9, 3, 13, 12, 4, P.navy);
  v.box(16, 3, -4, 17, 6, 4, P.silver); v.set(16, 6, -3, P.yellow); v.set(16, 6, 3, P.yellow); v.box(6, 2, -2, 8, 4, 2, P.ink);
  for (const x of [-16, -12, 0, 4, 12]) for (const z of [-4, 3]) v.box(x - 1, 0, z, x + 2, 3, z + 1, P.ink);
  v.luz(P.yellow); const g = v.build({ jit: .04 }); g.position.x = 2; const w = new THREE.Group(); w.add(g); return w; }
Object.assign(FAB, {
  trailer: () => { const w = trailerV(P.red, P.white); w.children[0].rotation.y = -.5; return w; },
  camion_bomberos: () => { const v = new Vox(); v.box(-12, 2, -4, 12, 9, 4, P.red); v.box(6, 9, -4, 12, 12, 4, P.red); v.box(11, 9, -3, 12, 11, 4, P.navy);
    v.box(-12, 9, -2, 4, 10, 2, P.silver); for (let x = -11; x < 4; x += 2) v.set(x, 10, -2, P.silver), v.set(x, 10, 1, P.silver); v.box(-12, 5, -4, 6, 6, 4, P.white);
    for (const x of [-8, 7]) for (const z of [-4, 3]) v.box(x - 1, 0, z, x + 2, 3, z + 1, P.ink); v.box(8, 12, -2, 10, 13, 2, P.cyan); v.luz(P.cyan);
    const g = new THREE.Group(); g.add(v.build({ jit: .04, centrar: true })); return g; },
  vagoneta: () => { const v = new Vox(); v.box(-6, 2, -4, 6, 8, 4, P.brown); v.box(-5, 3, -3, 5, 8, 3, P.dbrown); v.box(-5, 7, -3, 5, 9, 3, P.ink);
    for (let i = 0; i < 6; i++) v.set(-4 + i * 1.6, 9, -2 + (i % 3) * 1.5, P.ink); for (const x of [-4, 3]) for (const z of [-4, 3]) v.box(x, 0, z, x + 2, 2, z + 1, P.steel);
    const g = new THREE.Group(); g.add(v.build({ jit: .05, centrar: true })); return g; },
});
Object.assign(FABE, {
  // —— Conductores 1: autovía al amanecer con camiones en los dos sentidos y un área de descanso ——
  autovia: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a3a6a, P.plum, P.rose, P.amber]); s.fog = new THREE.Fog(0xe8a080, 150, 380);
    luces(s, { cielo: 0xffd8b0, suelo: 0x6b5e40, amb: 1.3, sol: 0xffc890, int: 2.0, dir: [-80, 40, 30], sombra: 130 });
    const v = new Vox(); v.box(-200, -1, -120, 200, 0, 60, (x, y, z) => (z >= -14 && z <= 14) ? 0x4a4f62 : (hsh(x >> 3, 1, z >> 3) > .5 ? 0xc8a868 : 0xb89858));
    for (let x = -200; x < 200; x += 8) { v.box(x, -1, -7, x + 4, 0, -6, P.white); v.box(x, -1, 7, x + 4, 0, 8, P.white); }
    v.box(-200, 0, -1, 200, 2, 1, P.silver); for (let x = -200; x < 200; x++) { v.set(x, -1, -14, P.white); v.set(x, -1, 14, P.white); }
    v.box(20, -1, -40, 90, 0, -16, 0x5a5f72); v.box(30, 0, -60, 70, 12, -44, P.sand); v.box(28, 12, -62, 72, 14, -42, P.red); for (let x = 32; x < 70; x += 6) v.box(x, 3, -44, x + 4, 9, -43, P.amber);   // área de servicio
    for (let i = 0; i < 26; i++) { const x = -190 + Math.floor(hsh(i, 3, 3) * 380), z = -110 + Math.floor(hsh(i, 4, 3) * 40); v.box(x, 0, z, x + 2, 6, z + 2, P.dbrown); v.ball(x + 1, 9, z + 1, 4, P.dgreen); }
    for (let i = 0; i < 6; i++) { const x = -150 + i * 60; v.box(x, 0, -110, x + 30, 20 + (i % 3) * 8, -100, P.plum); }
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const sol = bola(0xffe0a0, 12); sol.position.set(-220, 30, -260); s.add(sol);
    const tr = Array.from({ length: 6 }, (_, i) => { const m = trailerV([P.red, P.blue, P.green, P.orange, P.navy, P.white][i], [P.white, P.silver, P.sand, P.white, P.yellow, P.steel][i]); m.scale.setScalar(.8); s.add(m); return m; });
    const B = new Bloques(60, true); s.add(B.im); const c = cam(46);
    const circula = (t, k = 1) => tr.forEach((m, i) => { const dir = i % 2 ? -1 : 1, x = ((i * 70 + t * 22 * dir * k) % 360 + 360) % 360 - 180; m.position.set(x, 0, dir > 0 ? 9 : -9); m.rotation.y = dir > 0 ? 0 : Math.PI; m.visible = true; });
    return { s, c, upd(t) { circula(t); B.ini(); B.fin(); mira(c, [-30, 30, 90], [0, 6, 0], .1); },
      acc: {
        // camiones que pasan; la cámara sigue a uno de cerca
        camiones(lt, dur, t) { circula(t); B.ini(); B.fin(); const x = tr[0].position.x; mira(c, [x - 26, 18, 84], [x + 4, 6, 4], .1); },
        // un camión entra en el área de descanso y para; aparece un interrogante encima
        pregunta(lt, dur, t) { circula(t); const m = tr[0], k = ss(clamp(lt / (dur * .8), 0, 1)); m.position.set(lerp(-20, 50, k), 0, lerp(9, -28, ss(clamp((k - .3) / .5, 0, 1)))); m.rotation.y = 0;
          B.ini(); interrB(B, m.position.x + 4, 20 + Math.sin(t * 3) * .6, m.position.z, 1.3, P.yellow); B.fin(); mira(c, [24, 40, 96], [44, 8, -22], .1); },
      } };
  },
  // —— Conductores 2: la carretera de los años: el camión avanza hito a hito y la meta «jubilación» se acerca ——
  carretera_anos: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8f0, 0xd8f0ff]); s.fog = new THREE.Fog(0xd0ecff, 160, 360);
    luces(s, { cielo: 0xeaf6ff, suelo: 0x6b8a50, amb: 1.4, sol: 0xfff3d8, int: 2.2, dir: [-40, 90, 60], sombra: 140 });
    const v = new Vox(); v.box(-200, -1, -80, 200, 0, 170, (x, y, z) => Math.abs(z) <= 7 ? 0x4a4f62 : (((x >> 4) + (z >> 4)) & 1 ? 0x8fb860 : 0x7fa852));
    for (let x = -200; x < 200; x += 8) v.box(x, -1, 0, x + 4, 0, 1, P.yellow); s.add(v.build({ jit: .05 }));
    const tr = trailerV(P.red, P.white); tr.scale.setScalar(.8); s.add(tr);
    const hitos = []; for (let i = 0; i < 9; i++) { const p = pantalla(6, 4, 48, 32); p.m.position.set(-80 + i * 25, 9, -10); s.add(p.m); hitos.push(p); }
    const meta = pantalla(24, 6, 220, 56); s.add(meta.m); rotular(meta, ['JUBILACIÓN'], '#181425', '#fee761', 30);
    const B = new Bloques(80); s.add(B.im); const c = cam(46);
    const escena = (ano, mx, t) => { hitos.forEach((p, i) => rotular(p, [String(i + 1)], i < ano ? '#181425' : '#c0cbdc', i < ano ? '#63c74d' : '#3a4466', 22));
      B.ini(); B.pon(mx - 12, 7, -9, .8, 14, .8, P.ink); B.pon(mx + 12, 7, -9, .8, 14, .8, P.ink); for (let i = 0; i < 12; i++) B.pon(mx - 11 + i * 2, 1, 0, 2, .3, 14, i % 2 ? P.white : P.ink); B.fin();
      meta.m.position.set(mx, 16, -9); };
    return { s, c, upd(t) { tr.position.set(-90, 0, 3); escena(0, 150, t); mira(c, [-40, 34, 120], [20, 8, 0], .1); },
      acc: {
        // la petición: el camión sale y la cámara presenta la carretera con la meta al fondo
        peticion(lt, dur, t) { const k = clamp(lt / dur, 0, 1); const x = lerp(-110, -80, k); tr.position.set(x, 0, 3); escena(0, 150, t); mira(c, [x - 34 + 10 * ss(k), 30, 96], [x + 14, 8, 0], .1); },
        // coeficientes: por cada hito que pasa el camión, la meta se desliza hacia él
        coeficientes(lt, dur, t) { const k = ss(clamp(lt / (dur * .9), 0, 1)), x = lerp(-80, 70, k), ano = Math.floor((x + 80) / 25) + 1, mx = lerp(150, 110, k);
          tr.position.set(x, 0, 3); escena(Math.min(9, ano), mx, t); const cx = (x + mx) / 2; mira(c, [cx - 30, 36, 130], [cx, 8, 0], .1); },
      } };
  },
  // —— Conductores 3: la sala de la comisión: mesa larga, carpetas que llegan, gráficas en la pantalla y el calendario de diciembre ——
  comision: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1a1626); s.fog = new THREE.Fog(0x1a1626, 140, 260);
    luces(s, { cielo: 0xfff4e0, suelo: 0x3e2731, amb: 1.3, sol: 0xfff1d6, int: 1.8, dir: [-30, 90, 60], sombra: 70 });
    const v = new Vox(); v.box(-80, -1, -40, 80, 0, 120, (x, y, z) => (z % 4 === 0 ? P.dbrown : P.brown)); v.box(-60, 0, -42, 60, 50, -40, (x, y) => y % 10 === 0 ? P.tan : P.sand);
    v.box(-30, 0, -6, 30, 6, 6, P.dbrown); v.box(-31, 6, -7, 31, 7, 7, P.umber);
    for (let i = 0; i < 6; i++) { v.box(-25 + i * 10, 0, -12, -21 + i * 10, 5, -9, P.navy); v.box(-25 + i * 10, 0, 9, -21 + i * 10, 5, 12, P.navy); }
    s.add(v.build({ jit: .04 }));
    const pan = pantalla(34, 20, 200, 118); pan.m.position.set(-14, 22, -39.4); s.add(pan.m);
    const cal = pantalla(16, 18, 120, 135); cal.m.position.set(28, 22, -39.4); s.add(cal.m);
    const B = new Bloques(260); s.add(B.im); const c = cam(46);
    const gente = (t) => { for (let i = 0; i < 6; i++) { persona(B, -23 + i * 10, 2, -11, ROPA[i], { pelo: PELO[i % 5], ag: .25 }); persona(B, -23 + i * 10, 2, 11, ROPA[i + 6], { pelo: PELO[(i + 2) % 5], ag: .25 }); } };
    const graf = (k) => { const key = 'g' + Math.round(k * 20); if (pan._k === key) return; pan._k = key; const { g, cv, tex } = pan; g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, 200, 118);
      g.fillStyle = '#181425'; g.font = 'bold 13px monospace'; g.fillText('DUREZA Y RIESGOS', 10, 18); const hs = [.5, .7, .6, .85, .75, .95];
      hs.forEach((h, i) => { const hh = h * 80 * clamp(k * 1.4 - i * .12, 0, 1); g.fillStyle = i % 2 ? '#e43b44' : '#feae34'; g.fillRect(14 + i * 30, 110 - hh, 20, hh); }); tex.needsUpdate = true; };
    const calendario = (dias) => { const key = dias.join(','); if (cal._k === key) return; cal._k = key; const { g, cv, tex } = cal; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 120, 135); g.fillStyle = '#e43b44'; g.fillRect(0, 0, 120, 26);
      g.fillStyle = '#ffffff'; g.font = 'bold 14px monospace'; g.textAlign = 'center'; g.fillText('DICIEMBRE', 60, 18); g.font = '11px monospace';
      for (let d = 1; d <= 31; d++) { const col = (d) % 7, fil = Math.floor(d / 7), x = 9 + col * 16, y = 40 + fil * 19; if (dias.includes(d)) { g.fillStyle = '#63c74d'; g.fillRect(x - 7, y - 10, 15, 14); } g.fillStyle = '#181425'; g.fillText(String(d), x, y); }
      g.textAlign = 'left'; tex.needsUpdate = true; };
    const carpetas = (n, t) => { for (let i = 0; i < n; i++) B.pon(-20 + i * 8, 7.4 + (i % 2) * .3, 0, 5, .5, 3.6, [P.amber, P.blue, P.lime, P.rose, P.cyan][i % 5]); };
    return { s, c, upd(t) { B.ini(); gente(t); carpetas(5, t); B.fin(); graf(0); calendario([]); mira(c, [0, 46, 92], [4, 14, -10], .08); },
      acc: {
        // llegan las carpetas a la mesa y las barras de la gráfica crecen
        estudio(lt, dur, t) { B.ini(); gente(t); carpetas(Math.min(5, Math.floor(lt / (dur * .5) * 5) + 1), t); B.fin(); graf(clamp(lt / dur, 0, 1)); calendario([]);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, -14, q), 44, lerp(96, 84, q)], [-10, 16, -14], .08); },
        // la cámara va al calendario: el 9 y el 15 se marcan en verde
        reunion(lt, dur, t) { B.ini(); gente(t); carpetas(5, t); B.fin(); graf(1); calendario(lt > dur * .35 ? (lt > dur * .55 ? [9, 15] : [9]) : []);
          const q = ss(clamp(lt / (dur * .6), 0, 1)); mira(c, [lerp(0, 24, q), lerp(46, 36, q), lerp(92, 60, q)], [lerp(4, 28, q), lerp(14, 20, q), lerp(-10, -38, q)], lerp(.08, .04, q)); },
      } };
  },
  // —— Conductores 4: depósito de camiones de noche: se paran uno a uno; calendario de huelga en la nave ——
  deposito: () => {
    const s = new THREE.Scene(); s.background = cielo([0x07060e, P.ink, P.night]); s.fog = new THREE.Fog(0x141a33, 120, 300);
    luces(s, { cielo: 0x9aa8e0, suelo: 0x181425, amb: 1.0, sol: 0xc8d4ff, int: 1.2, dir: [30, 80, 50], sombra: 110 });
    estrellas(s, 220, 220, 30);
    const v = new Vox(); v.box(-120, -1, -80, 120, 0, 170, (x, y, z) => (x % 14 === 0 && z > -30) ? P.white : 0x3a3f52); v.box(-70, 0, -60, 70, 26, -46, P.slate); v.box(-72, 26, -62, 72, 28, -44, P.dslate);
    for (let x = -64; x < 64; x += 16) v.box(x, 0, -46, x + 12, 18, -45, P.night); s.add(v.build({ jit: .05 }));
    const tr = Array.from({ length: 7 }, (_, i) => { const m = trailerV([P.red, P.blue, P.green, P.orange, P.navy, P.white, P.crimson][i], P.white); m.scale.setScalar(.7); m.rotation.y = -Math.PI / 2; m.position.set(-42 + i * 14, 0, -16); s.add(m); return m; });
    const cal = pantalla(26, 9, 220, 76); cal.m.position.set(0, 29, -43.6); s.add(cal.m); rotular(cal, ['HUELGA', '23 Y 24 DIC'], '#ffffff', '#a22633', 26);
    const L = new Bloques(40, true); s.add(L.im); const c = cam(46);
    const faros = (n, t) => { L.ini(); tr.forEach((m, i) => { if (i >= n) { L.pon(m.position.x - 2.6, 4.6, m.position.z + 13, 1, 1, .4, P.yellow); L.pon(m.position.x + 2.6, 4.6, m.position.z + 13, 1, 1, .4, P.yellow); } }); L.fin(); };
    return { s, c, upd(t) { faros(0, t); mira(c, [0, 40, 104], [0, 12, -16], .08); },
      acc: {
        // los faros de los camiones se apagan uno a uno y aparece el cartel de la huelga
        huelga(lt, dur, t) { faros(Math.min(7, Math.floor(lt / (dur * .7) * 7)), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 20, q), lerp(36, 42, q), lerp(100, 108, q)], [0, 14, -18], .08); },
      } };
  },
  // —— Conductores 5: parque de bomberos y bocamina, dos oficios que ya se jubilan antes ——
  oficios: () => {
    const s = new THREE.Scene(); s.background = cielo([P.blue, 0x7fc8f0, 0xd8f0ff]); s.fog = new THREE.Fog(0xd0ecff, 150, 320);
    luces(s, { cielo: 0xeaf6ff, suelo: 0x6b5e40, amb: 1.4, sol: 0xfff3d8, int: 2.2, dir: [-40, 90, 60], sombra: 120 });
    const v = new Vox(); v.box(-90, -1, -70, 90, 0, 170, (x, y, z) => x < 0 ? 0x5a5f72 : (hsh(x >> 2, 2, z >> 2) > .5 ? 0x8a7258 : 0x7a6248));
    v.box(-56, 0, -50, -6, 26, -30, P.crimson); v.box(-58, 26, -52, -4, 28, -28, P.dslate); for (const x of [-52, -36, -20]) v.box(x, 0, -30, x + 14, 16, -29, P.ink);   // parque de bomberos
    for (let y = 0; y < 34; y++) for (let x = -6; x < 64; x++) { const d = Math.abs(x - 29); if (y < 34 - d * .8) v.set(x, y, -50, hsh(x, y, 5) > .5 ? P.dbrown : P.umber); }   // monte
    for (let y = 0; y < 14; y++) for (let x = 22; x < 36; x++) if ((x - 29) ** 2 / 49 + (y / 14) ** 2 < 1) { v.del(x, y, -50); v.set(x, y, -51, P.ink); }
    v.box(21, 0, -49, 23, 14, -48, P.brown); v.box(35, 0, -49, 37, 14, -48, P.brown); v.box(21, 14, -49, 37, 16, -48, P.brown);
    for (let z = -48; z < 40; z += 3) v.box(27, 0, z, 31, 1, z + 1, P.dbrown); v.box(27, 1, -48, 28, 1.5, 40, P.steel); v.box(30, 1, -48, 31, 1.5, 40, P.steel);
    s.add(v.build({ jit: .05 }));
    const bom = actor('camion_bomberos', .9); s.add(bom); const vag = actor('vagoneta', .9); s.add(vag);
    const B = new Bloques(40, true); s.add(B.im); const c = cam(46);
    const mueve = (t, k) => { bom.position.set(-13, 5, lerp(-22, 8, k)); bom.rotation.y = -Math.PI / 2; vag.position.set(29, 5, lerp(-40, 8, k)); vag.rotation.y = Math.PI / 2;
      B.ini(); if (Math.floor(t * 5) % 2) B.pon(bom.position.x, 12.5, bom.position.z + 2, 1.5, 1, 1.5, P.cyan); B.fin(); };
    return { s, c, upd(t) { mueve(t, .5); mira(c, [0, 50, 120], [6, 8, -10], .1); },
      acc: {
        // sale el camión de bomberos y la vagoneta sale de la mina
        oficios(lt, dur, t) { mueve(t, ss(clamp(lt / dur, 0, 1))); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, 10, q), 50, 122], [6, 8, -10], .1); },
        final(lt, dur, t) { mueve(t, 1); mira(c, [10, 52, 124], [6, 8, -8], .1); },
      } };
  },
});
// —— F1 en Catar: monoplaza de 2026 (genérico, sin marcas, morro hacia +x, más estrecho y con alerones móviles), semáforo de salida y bandera de cuadros ——
function mono26(c1, c2, casco = P.yellow) { const v = new Vox();
  v.box(-11, 1, -2, 10, 3, 2, c1); v.box(10, 1, -1, 16, 2, 1, c1); v.box(15, 0, -5, 18, 1, 5, c2); v.box(15, 1, -5, 17, 2, -4, c2); v.box(15, 1, 4, 17, 2, 5, c2);
  v.box(-5, 1, -3, 4, 3, 3, c1); v.box(-5, 3, -2, 1, 5, 2, c1); v.box(-2, 3, -1, 2, 4, 1, P.ink); v.box(-2, 6, -1, 3, 7, 1, P.ink); v.box(2, 4, 0, 3, 6, 1, P.ink);
  v.box(-1, 4, -1, 1, 6, 1, casco); v.box(-14, 6, -4, -11, 7, 4, c2); v.box(-14, 7, -4, -12, 8, 4, c1); v.box(-13, 2, -1, -12, 6, 1, P.ink); v.set(-14, 3, 0, P.red); v.luz(P.red);
  for (const [x, z] of [[9, -4], [9, 4], [-9, -4], [-9, 4]]) v.box(x - 2, -1, z - 1, x + 2, 3, z + 1, P.ink);
  const w = new THREE.Group(); const g = v.build({ jit: .03 }); g.position.y = 1; w.add(g); return w; }
const EQ26 = [[P.silver, P.teal], [P.silver, P.teal], [P.orange, P.ink], [P.navy, P.red], [P.red, P.white], [P.dgreen, P.lime], [P.blue, P.white], [P.white, P.blue], [P.pink, P.navy]];
Object.assign(FAB, {
  mono26: () => { const w = mono26(P.silver, P.teal); w.children[0].rotation.set(.25, -.6, 0); return centra(w); },
  semaforo_f1: () => { const v = new Vox(); v.box(-30, 30, -1, 30, 36, 2, P.ink); v.box(-32, 0, 0, -30, 36, 1, P.steel); v.box(30, 0, 0, 32, 36, 1, P.steel);
    const g = new THREE.Group(); g.add(v.build({ jit: .03, centrar: true })); return g; },
  bandera_meta: () => { const v = new Vox(); v.box(0, 0, 0, 1, 30, 1, P.silver); for (let x = 1; x < 15; x++) for (let y = 20; y < 30; y++) v.set(x, y, 0, ((x >> 1) + (y >> 1)) & 1 ? P.ink : P.white);
    const g = new THREE.Group(); g.add(v.build({ jit: .02, centrar: true })); return g; },
});
// trazado de Lusail simplificado: lazo de 2π con una recta larga abajo (z > 0) y curvas enlazadas arriba
const LUS = th => [100 * Math.cos(th), 36 * Math.sin(th) - 12 * Math.sin(2 * th) * (Math.sin(th) < 0 ? 1 : 0) + 4];
function enLus(m, th, y = 0, off = 0) { const [x, z] = LUS(th), [x2, z2] = LUS(th + .01), a = Math.atan2(-(z2 - z), x2 - x), nx = -Math.sin(a + Math.PI / 2) * 0, nz = 0;
  m.position.set(x + Math.sin(a) * off, y, z + Math.cos(a) * off); m.rotation.set(0, a + Math.PI, 0); return [x, z, a + Math.PI]; }
Object.assign(FABE, {
  // —— Catar 1: Lusail de noche: torres de focos, grada principal, recta de meta con la bandera y un pelotón ——
  lusail: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, 0x141030, 0x2a1a40]); s.fog = new THREE.Fog(0x1a1430, 180, 420);
    luces(s, { cielo: 0xf4f0ff, suelo: 0x3e2731, amb: 1.25, sol: 0xfff1d6, int: 1.9, dir: [-30, 100, 60], sombra: 150 });
    estrellas(s, 220, 260, 40);
    const v = new Vox(); v.box(-170, -1, -110, 170, 0, 170, (x, y, z) => hsh(x >> 2, 4, z >> 2) > .5 ? 0xc8a070 : 0xb89060);
    for (let i = 0; i < 1600; i++) { const th = i / 1600 * Math.PI * 2, [x, z] = LUS(th), [x2, z2] = LUS(th + .004), a = Math.atan2(z2 - z, x2 - x), nx = -Math.sin(a), nz = Math.cos(a);
      for (let o = -7; o <= 7; o++) { const col = Math.abs(o) === 7 ? ((i >> 2) & 1 ? P.red : P.white) : 0x3a3f52; v.set(x + nx * o, -1, z + nz * o, col); v.set(x + nx * o, 0, z + nz * o, col); } }
    for (let o = -6; o <= 6; o++) for (let k = 0; k < 3; k++) v.set(0 + k, 0, 40 + o, ((o + k) & 1) ? P.ink : P.white);   // línea de meta (th = π/2 → x 0, z 40)
    for (let k = 0; k < 8; k++) v.box(-60, k * 3, 56 + k * 3, 60, k * 3 + 3, 59 + k * 3, P.dslate); v.box(-62, 24, 80, 62, 26, 84, P.slate);   // grada
    for (const [x, z] of [[-120, 0], [120, 0], [-60, -50], [60, -50], [-80, 60], [80, 60], [0, -20]]) { v.box(x, 0, z, x + 2, 38, z + 2, P.steel); v.box(x - 3, 38, z - 1, x + 5, 41, z + 3, P.white); }
    v.luz(P.white); s.add(v.build({ jit: .04 }));
    const pub = new Bloques(400); s.add(pub.im); pub.ini(); for (let k = 0; k < 8; k++) for (let i = 0; i < 40; i++) pub.pon(-58 + i * 3, k * 3 + 4, 57.5 + k * 3, 1.6, 2, 1.6, ROPA[(i * 7 + k * 3) % 12]); pub.fin();
    const coches = EQ26.map(([a, b], i) => { const m = mono26(a, b); m.scale.setScalar(.7); s.add(m); return m; });
    const band = actor('bandera_meta', .8); band.position.set(-2, 12, 52); s.add(band);
    const B = new Bloques(200, true); s.add(B.im); const c = cam(46);
    const peloton = (t, sp = .55, gap = .4) => coches.map((m, i) => enLus(m, Math.PI / 2 - t * sp + i * gap, 0, (i % 2 ? 2.5 : -2.5)));
    return { s, c, upd(t) { peloton(t); B.ini(); B.fin(); band.rotation.y = 0; mira(c, [0, 60, 150], [0, 4, 10], .08); },
      acc: {
        // el pelotón pasa por la recta de meta; la cámara sigue al primero
        carrera(lt, dur, t) { const P0 = peloton(t); B.ini(); { const [x0, z0, a0] = P0[0]; B.pon(x0 + Math.cos(a0) * 9, 2.2, z0 - Math.sin(a0) * 9, 3, 1.8, 3, P.white, a0 + .4); } B.fin(); const [x, z] = P0[0]; mira(c, [x + 20, 15, z + 40], [x - 6, 3, z], .1); },
        // adelantamiento: el coche 2 pasa al 1 por fuera en la recta
        adelanto(lt, dur, t) { const k = ss(clamp(lt / dur, 0, 1)), th0 = Math.PI * .95 - lt * .3; coches.forEach((m, i) => m.visible = i < 2);
          const [x, z] = enLus(coches[0], th0, 0, 2.5); enLus(coches[1], th0 + lerp(.06, -.05, k), 0, lerp(2.5, -3.5, ss(clamp(k * 2, 0, 1))) * (k > .8 ? lerp(1, -.7, (k - .8) * 5) : 1)); B.ini(); B.fin(); mira(c, [x + 16, 18, z + 46], [x - 2, 3, z], .1); },
        // llegada: el ganador cruza la meta, la bandera ondea y saltan chispas de fuegos
        meta(lt, dur, t) { coches.forEach((m, i) => m.visible = true); const th = Math.PI / 2 + .25 - lt * .12; coches.forEach((m, i) => enLus(m, th + i * .14, 0, i % 2 ? 2.5 : -2.5)); const lx = clamp(100 * Math.cos(th), -12, 16);
          band.rotation.y = Math.sin(t * 9) * .5; B.ini(); if (lt > dur * .4) fuegos(B, t, -60, 60, 60, 90, 70, [P.amber, P.yellow, P.cyan, P.white], 6, 2); B.fin(); mira(c, [lx + 22, 16, 2], [lx - 2, 5, 42], .1); },
      } };
  },
  // —— Catar 2: parrilla de salida con el semáforo: cinco luces rojas que se encienden y se apagan ——
  parrilla_lusail: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, 0x141030, 0x2a1a40]); s.fog = new THREE.Fog(0x1a1430, 160, 360);
    luces(s, { cielo: 0xf4f0ff, suelo: 0x3e2731, amb: 1.3, sol: 0xfff1d6, int: 2.0, dir: [-30, 100, 60], sombra: 120 });
    const v = new Vox(); v.box(-30, -1, -200, 30, 0, 80, (x, y, z) => Math.abs(x) >= 14 ? (Math.abs(x) === 14 ? P.white : 0xc8a070) : 0x3a3f52);
    for (let k = 0; k < 10; k++) for (const sx of [-1, 1]) v.box(sx * 6 - 3, 0, -k * 22 - (sx > 0 ? 11 : 0), sx * 6 + 3, .3, -k * 22 - (sx > 0 ? 11 : 0) + 1, P.white);
    for (let x = -14; x < 14; x++) for (let k = 0; k < 2; k++) v.set(x, 0, 12 + k, ((x + k) & 1) ? P.ink : P.white);
    v.box(-80, 0, -200, -32, 30, 80, P.dslate); s.add(v.build({ jit: .04 }));
    const gant = actor('semaforo_f1', .6); gant.position.set(0, 20, 20); s.add(gant);
    const coches = []; for (let k = 0; k < 10; k++) for (let j = 0; j < 2; j++) { const i = k * 2 + j, [a, b] = EQ26[(i >> 1) % EQ26.length]; const m = mono26(a, b); m.scale.setScalar(.6); m.rotation.y = Math.PI / 2; s.add(m); coches.push([m, (j ? 6 : -6), -k * 22 - (j ? 11 : 0) - 6]); }
    const L = new Bloques(30, true); s.add(L.im); const c = cam(46);
    const luzes = (n) => { L.ini(); for (let i = 0; i < 5; i++) { const x = -12 + i * 6; L.pon(x, 22, 21.2, 3.4, 3.4, .5, i < n ? P.red : 0x3a1a20); } L.fin(); };
    const coloca = (avz) => coches.forEach(([m, x, z], i) => m.position.set(x, 0, z + (avz ? avz(i) : 0)));
    return { s, c, upd(t) { coloca(); luzes(0); mira(c, [-30, 30, 60], [0, 4, -20], .1); },
      acc: {
        // se encienden las cinco luces y al apagarse salen todos
        salida(lt, dur, t) { const n = lt < 2.5 ? Math.floor(lt / .45) + 1 : 0; luzes(Math.min(5, n)); const go = Math.max(0, lt - 2.6);
          const d = 9 * go * go; coloca(i => d * (1 - i * .02)); mira(c, [-6, 44, 30 + d], [0, 2, -16 + d], 0); },
        // la primera fila de cerca
        pole(lt, dur, t) { luzes(0); coloca(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-16, 16, q), 14, 12], [0, 3, -16], .1); },
      } };
  },
  // —— Catar 3: el podio bajo los focos con champán y fuegos ——
  podio_lusail: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, 0x141030, 0x2a1a40]); s.fog = new THREE.Fog(0x1a1430, 140, 300);
    luces(s, { cielo: 0xf4f0ff, suelo: 0x3e2731, amb: 1.35, sol: 0xfff1d6, int: 2.1, dir: [-20, 90, 70], sombra: 70 });
    estrellas(s, 200, 240, 30);
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 120, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? 0x3a3f52 : 0x4a4f62);
    v.box(-7, 0, -6, 7, 12, 6, P.white); v.box(-21, 0, -6, -7, 8, 6, P.silver); v.box(7, 0, -6, 21, 6, 6, P.silver);
    v.box(-50, 0, -30, 50, 34, -26, P.dslate); v.box(-52, 34, -32, 52, 36, -24, P.slate); s.add(v.build({ jit: .04 }));
    const pan = pantalla(40, 12, 300, 90); pan.m.position.set(0, 24, -25.4); s.add(pan.m);
    const B = new Bloques(320); s.add(B.im); const L = new Bloques(200, true); s.add(L.im); const c = cam(46);
    let texto = ['GP DE CATAR', '1 ANTONELLI']; const pinta = () => rotular(pan, texto, '#fee761', '#181425', 26);
    const gente = (t, salta) => { const H = [12, 8, 6], X = [0, -14, 14]; for (let i = 0; i < 3; i++) persona(B, X[i], H[i] + (salta && i === 0 ? Math.abs(Math.sin(t * 5)) * 1.5 : 0), 0, [P.silver, P.silver, P.orange][i], { s: 1.6, pelo: PELO[i] }); };
    const champan = (t) => { for (let i = 0; i < 120; i++) { const ph = (t * 1.2 + hsh(i, 1, 4)) % 1, sx = i % 2 ? 1 : -1; L.pon(sx * (14 - ph * 12) + sx * hsh(i, 3, 4) * 3, 18 + Math.sin(ph * Math.PI) * 10, 2 + hsh(i, 2, 4) * 6, .6, .6, .6, i % 3 ? P.yellow : P.white); } };
    return { s, c, texto: v => { texto = v; }, upd(t) { pinta(); B.ini(); gente(t, false); B.fin(); L.ini(); L.fin(); mira(c, [0, 30, 80], [0, 14, 0], .1); },
      acc: {
        podio(lt, dur, t) { pinta(); B.ini(); gente(t, true); B.fin(); L.ini(); if (lt > .6) champan(t); fuegos(L, t, -40, 40, 50, 70, -20, [P.amber, P.yellow, P.cyan], 5, 2); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-18, 12, q), 28, lerp(74, 70, q)], [0, 16, 0], .1); },
        final(lt, dur, t) { pinta(); B.ini(); gente(t, true); B.fin(); L.ini(); champan(t); L.fin(); mira(c, [12, 30, 84], [0, 14, 0], .1); },
      } };
  },
});

// ———————————————————— 30/11/2026: el eclipse de 2027, la participación del 29-N y las cajas Día y Noche ————————————————————
// —— Eclipse: Luna con cráteres, Sol con corona y gafas de eclipse ——
Object.assign(FAB, {
  luna_crater: () => { const v = new Vox(); v.ball(0, 0, 0, 9, (x, y, z) => { const h = hsh(x >> 1, y >> 1, z >> 1); return h > .82 ? P.slate : h > .45 ? P.steel : P.silver; });
    for (const [x, y, z, r] of [[3, 4, 7, 2.2], [-4, -2, 7.5, 1.8], [5, -4, 6, 1.5], [-2, 5, 7, 1.3]]) v.ball(x, y, z, r, P.slate);
    const g = new THREE.Group(); g.add(v.build({ jit: .05, centrar: true })); return g; },
  sol_corona: () => { const v = new Vox(); v.ball(0, 0, 0, 8, (x, y) => (y > 3 && x < -2) ? P.white : P.yellow);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; for (let r = 10; r < 13 + (i % 2) * 2; r++) v.set(Math.cos(a) * r, Math.sin(a) * r, 0, i % 2 ? P.amber : P.orange); }
    v.luz(P.yellow, P.white, P.amber, P.orange); const g = new THREE.Group(); g.add(v.build({ jit: .03, centrar: true })); return g; },
  gafas_eclipse: () => { const v = new Vox(); v.box(-11, -4, 0, 11, 4, 1, (x, y) => (Math.hypot(x + 5.5, y) < 3.4 || Math.hypot(x - 5.5, y) < 3.4) ? P.ink : (y === 3 ? P.orange : P.white));
    v.box(-11, 1, -14, -10, 3, 0, P.white); v.box(10, 1, -14, 11, 3, 0, P.white); v.set(-1, -4, 0, P.white); v.del(0, -4, 0); v.del(-1, -4, 0);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.2, -.5, 0); const w = new THREE.Group(); w.add(g); return w; },
});
// disco de eclipse para pantallas: sol amarillo con la Luna (fracción k de recorrido) y la corona en la totalidad
function discoEclipse(P2, k, rS = 1, rL = 1.04, fondo = '#0b1530') { const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height, R0 = Math.min(W2, H2) * .3;
  g.fillStyle = fondo; g.fillRect(0, 0, W2, H2); const cx = W2 / 2, cy = H2 / 2;
  if (k > .97) { g.fillStyle = '#e8f0ff'; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.fillRect(cx + Math.cos(a) * R0 * rS * 1.25 - 2, cy + Math.sin(a) * R0 * rS * 1.25 - 2, 4, 4); } }
  g.fillStyle = '#fee761'; g.beginPath(); g.arc(cx, cy, R0 * rS, 0, 6.283); g.fill();
  g.fillStyle = '#181425'; g.beginPath(); g.arc(cx + (1 - k) * R0 * 2.6, cy, R0 * rL, 0, 6.283); g.fill(); tex.needsUpdate = true; }
Object.assign(FABE, {
  // —— Eclipse 1: playa de Cádiz por la mañana; la Luna se come el Sol y el día se vuelve noche ——
  playa_eclipse: () => {
    const s = new THREE.Scene(); const DIA = 0x58b4ee, NOC = 0x0a0f24; s.background = new THREE.Color(DIA); s.fog = new THREE.Fog(0xbfe4ff, 150, 420);
    const hemi = new THREE.HemisphereLight(0xe8f4ff, 0x9a8a60, 1.4), sol = new THREE.DirectionalLight(0xfff3d8, 2.3); sol.position.set(0, 90, -120); sol.castShadow = true; Object.assign(sol.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, far: 400 }); sol.shadow.mapSize.set(1024, 1024); s.add(hemi, sol);
    const st = estrellas(s, 260, 300, 20); st.material.transparent = true;
    const v = new Vox();
    v.box(-160, -1, -40, 160, 0, 90, (x, y, z) => z < -28 ? (hsh(x >> 1, 1, z) > .5 ? P.white : P.sand) : (hsh(x, 2, z) > .8 ? P.tan : P.sand));
    for (let x = -260; x < 260; x++) for (let z = -260; z < -40; z++) if (((x ^ z) & 3) === 0 || z > -60) v.set(x, -1, z, hsh(x >> 2, 3, z >> 2) > .55 ? P.blue : 0x0a8ad0);
    for (const [x, z, col] of [[-50, -12, P.red], [34, -8, P.blue], [62, -24, P.lime]]) { v.box(x, 0, z, x + 1, 12, z + 1, P.white); v.ball(x, 12, z, 6, (a, b) => b < 0 ? null : ((a + 9) >> 2) % 2 ? col : P.white, .45); }
    for (const [x, z] of [[-60, 40], [70, 30]]) { v.box(x, 0, z, x + 2, 22, z + 2, P.dbrown); v.ball(x, 22, z, 5, P.dgreen, .6); }
    for (const k of [...v.m.keys()]) if (v.m.get(k) == null) v.m.delete(k);
    s.add(v.build({ jit: .05 }));
    const SOL = new THREE.Group(); const disco = bola(0xfee761, 14); const cor = new THREE.Mesh(new THREE.RingGeometry(14.5, 26, 32), new THREE.MeshBasicMaterial({ color: 0xe8f0ff, transparent: true, opacity: 0 })); SOL.add(cor, disco); SOL.position.set(0, 86, -200); s.add(SOL);
    const luna = bola(0x15121e, 14.6); s.add(luna);
    const B = new Bloques(160), L = new Bloques(40, true); s.add(B.im, L.im); const c = cam(46);
    const gente = (alza, t) => { B.ini(); for (let i = 0; i < 9; i++) { const x = -44 + i * 11 + (i % 2) * 3, z = -22 + (i % 3) * 5; persona(B, x, 0, z, ROPA[i % ROPA.length], { s: 1.7, pelo: PELO[i % 5] });
        if (alza) B.pon(x + 1.3, 9.4 + Math.sin(t * 3 + i) * .3, z, .8, 3, .8, P.skin); } B.fin(); };
    // k: fracción tapada (0 → 1); la oscuridad llega de golpe al final
    const pinta = (k, t) => { luna.position.set(lerp(36, 0, k), 86, -196); const d = ss(clamp((k - .8) / .2, 0, 1));
      s.background.setHex(DIA).lerp(new THREE.Color(NOC), d); s.fog.color.setHex(0xbfe4ff).lerp(new THREE.Color(0x141a33), d); hemi.intensity = lerp(1.4, .35, d); sol.intensity = lerp(2.3, .05, d);
      st.material.opacity = d; cor.material.opacity = k > .985 ? .55 + Math.sin(t * 4) * .1 : 0; };
    return { s, c, upd(t) { pinta(0, t); gente(false, t); L.ini(); L.fin(); mira(c, [0, 6, 60], [0, 14, -60], 0); },
      acc: {
        // gancho: la Luna entra por la derecha y tapa el Sol; la playa se queda de noche
        apaga(lt, dur, t) { const k = ss(clamp((lt + .35) / (dur * .9), 0, 1)); pinta(k, t); gente(k > .9, t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 0, q), 6, lerp(64, 56, q)], [0, 15, -60], 0); },
        // totalidad: la corona brilla y un interrogante aparece sobre el mar
        pregunta(lt, dur, t) { pinta(1, t); gente(true, t); L.ini(); interrB(L, 34, 40 + Math.sin(t * 3) * .8, -70, 2.2, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 6, lerp(56, 48, q)], [0, 15, -60], 0); },
      } };
  },
  // —— Eclipse 2: el Sol, la órbita de la Tierra y la Luna; una ventana muestra el cielo visto desde la Tierra ——
  orbitas: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x07060e); estrellas(s, 420, 320, -200);
    s.add(new THREE.AmbientLight(0x404060, 1.2)); const pl = new THREE.PointLight(0xfff1c0, 30000, 0, 1.6); pl.position.set(-60, 0, -40); s.add(pl);
    const sol = actor('sol_corona', 1.6); sol.position.set(-60, 0, -40); s.add(sol);
    const tv = new Vox(); tv.ball(0, 0, 0, 7, (x, y, z) => { const h = hsh(x >> 1, y >> 1, (z >> 1) + 3); return Math.abs(y) > 5 ? P.white : h > .62 ? P.green : h > .55 ? P.tan : P.blue; });
    const tierra = tv.build({ jit: .04, centrar: true }); s.add(tierra);
    const luna = actor('luna_crater', .28); s.add(luna);
    const cono = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false })); s.add(cono);
    const B = new Bloques(260, true); s.add(B.im);
    const ven = pantalla(9, 9, 120, 120); s.add(ven.m); const c = cam(46);
    // órbita de la Tierra exagerada: cerca (perihelio) a la izquierda-delante, lejos (afelio) al fondo-derecha
    const orb = u => [ -60 + Math.cos(u) * 95 + 25, 0, -40 + Math.sin(u) * 60 ];
    const coloca = (u, ul, dl) => { const [x, y, z] = orb(u); tierra.position.set(x, y, z); tierra.rotation.y += .01;
      const dir = new THREE.Vector3(-60 - x, 0, -40 - z).normalize(); const a = ul; const lx = x + dir.x * dl * Math.cos(a) - dir.z * dl * Math.sin(a), lz = z + dir.z * dl * Math.cos(a) + dir.x * dl * Math.sin(a);
      luna.position.set(lx, 0, lz); luna.rotation.y += .01; return { x, z, lx, lz, dir }; };
    const sombra = (o, on, ancho) => { cono.visible = on; if (!on) return; const L2 = Math.hypot(o.x - o.lx, o.z - o.lz); cono.scale.set(ancho, L2, ancho); cono.position.set((o.x + o.lx) / 2, 0, (o.z + o.lz) / 2);
      cono.rotation.set(0, 0, 0); cono.lookAt(o.lx, 0, o.lz); cono.rotateX(Math.PI / 2); };
    const puntos = (u1) => { B.ini(); for (let i = 0; i < 90; i++) { const w = i / 90 * Math.PI * 2, [x, , z] = orb(w); B.pon(x, 0, z, .8, .8, .8, Math.abs(((w - u1) % 6.283 + 6.283) % 6.283) < .1 ? P.yellow : P.dslate); } B.fin(); };
    const ventana = (o, k, rS, rL) => { c.updateMatrixWorld(); ven.m.position.copy(c.localToWorld(new THREE.Vector3(5.2, 6.5, -40))); ven.m.quaternion.copy(c.quaternion); discoEclipse(ven, k, rS, rL); };
    return { s, c, upd(t) { const o = coloca(2.2, 0, 16); puntos(2.2); sombra(o, false); ven.m.visible = false; mira(c, [o.x + 30, 40, o.z + 90], [o.x - 20, 6, o.z - 10], .12); },
      acc: {
        // la Luna gira alrededor de la Tierra hasta ponerse delante del Sol: su sombra cae sobre la Tierra
        alinea(lt, dur, t) { const k = ss(clamp(lt / (dur * .8), 0, 1)); const o = coloca(2.2, lerp(1.6, 0, k), 16); puntos(2.2); sombra(o, k > .95, 1); ven.m.visible = true; mira(c, [o.x + 24, 36, o.z + 80], [o.x - 14, 8, o.z - 6], .1); ventana(o, k, 1, 1.04); },
        // la Tierra recorre su órbita hasta el punto más lejano: en la ventana el Sol se encoge
        sol_lejos(lt, dur, t) { const k = ss(clamp(lt / (dur * .85), 0, 1)), u = lerp(2.2, 6.0, k); const o = coloca(u, 0, 16); puntos(u); sombra(o, false); ven.m.visible = true; mira(c, [lerp(20, 60, k), lerp(70, 90, k), lerp(110, 120, k)], [-25, 0, -40], .1); ventana(o, 0, lerp(1.15, .85, k), .9); },
        // la Luna se acerca a la Tierra: en la ventana se ve más grande y tapa el Sol con margen; la sombra se ensancha
        luna_cerca(lt, dur, t) { const k = ss(clamp(lt / (dur * .8), 0, 1)); const o = coloca(6.0, 0, lerp(22, 11, k)); puntos(6.0); sombra(o, true, lerp(.6, 1.6, k)); ven.m.visible = true; mira(c, [o.x + 26, 34, o.z + 74], [o.x - 12, 8, o.z - 6], .1); ventana(o, 1, .85, lerp(.8, 1.08, k)); },
      } };
  },
  // —— Eclipse 3: mapa del Mediterráneo (2 cubos por grado); la sombra de la Luna cruza de Gibraltar a Egipto ——
  franja_sombra: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b2a52, P.navy, 0x2a7ac0]); s.fog = new THREE.Fog(0x123e70, 300, 560);
    luces(s, { cielo: 0xdff0ff, suelo: 0x124e89, amb: 1.5, sol: 0xfff3d8, int: 1.8, dir: [-40, 120, 60], sombra: 160 });
    const gx = lon => (lon - 12) * 2, gz = lat => -(lat - 33) * 2;
    const IBE = [[-9.3, 43], [-8, 43.7], [-1.8, 43.4], [3.2, 42.3], [3.2, 41.9], [.9, 41], [-.3, 39.5], [.2, 38.8], [-.7, 37.6], [-2.1, 36.7], [-4.4, 36.7], [-5.6, 36], [-6.3, 36.8], [-7.4, 37.2], [-8.9, 37], [-8.8, 38.7], [-9.5, 39.4], [-8.7, 41.2], [-8.9, 42.2], [-9.3, 43]];
    const ITA = [[7.5, 43.8], [8.8, 44.4], [10.2, 43.9], [11, 42.5], [12.3, 41.7], [14, 40.8], [15.6, 40], [16.2, 38], [15.7, 37.9], [16.1, 39], [17.1, 39], [18.5, 40.1], [18, 40.6], [16, 41.4], [14.2, 42.4], [13.6, 43.5], [12.3, 44.6], [12.4, 45.5], [7, 46], [7.5, 43.8]];
    const BAL = [[19.4, 41.9], [19.5, 40.3], [21, 38.4], [22.2, 36.5], [23.2, 37.9], [24, 38.2], [22.6, 40.5], [24, 40.9], [26, 40.8], [26.6, 40.3], [26.2, 39.5], [26.9, 38.4], [27.3, 37], [28.2, 36.7], [30.5, 36.3], [32, 36.1], [34.6, 36.8], [36, 36.5], [37, 46], [19.4, 46]];
    const AFR = [[-13, 21], [-13, 27.8], [-9.8, 29.5], [-9.6, 30.4], [-9.8, 31.5], [-8.5, 33.3], [-6.8, 34], [-5.9, 35.8], [-5.3, 35.9], [-4.4, 35.2], [-2, 35.1], [1, 36.5], [3.2, 36.8], [6.5, 37.1], [9.8, 37.3], [11, 36.9], [10.3, 36], [11.1, 35.2], [10.2, 34.3], [10.5, 33.6], [11.5, 33.1], [15.2, 32.3], [15.7, 31.5], [18.9, 30.3], [20, 30.9], [19.9, 31.9], [20.6, 32.6], [22.5, 32.8], [25, 31.9], [27.3, 31.4], [29, 30.9], [31, 31.5], [32.3, 31.2], [34.2, 31.3], [34.9, 29.5], [34.3, 28], [33.6, 27.6], [35.5, 24], [36.5, 21], [-13, 21]];
    const ORI = [[34.2, 31.3], [35, 33], [35.9, 35.5], [37, 36.5], [37, 21], [38, 21], [37.5, 23], [35.8, 27.5], [34.9, 29.5]];
    const tierra = (lon, lat) => enPol(lon, lat, IBE) || enPol(lon, lat, ITA) || enPol(lon, lat, BAL) || enPol(lon, lat, AFR) || enPol(lon, lat, ORI) || (lat > 43.3 && lon > -1.8) || (lat > 43.1 && lon > 3 && lon < 8) || Math.hypot(lon - 14, lat - 37.5) < 1.1 || Math.hypot(lon - 9, lat - 40) < .9 || Math.hypot(lon - 2.9, lat - 39.6) < .5;
    const v = new Vox(); const TC = [];
    for (let x = -50; x <= 52; x++) for (let z = -26; z <= 26; z++) { const lon = x / 2 + 12, lat = -z / 2 + 33;
      if (tierra(lon, lat)) { const h = hsh(x >> 1, 3, z >> 1), des = lat < 31 && lon > -9; v.box(x, 0, z, x + 1, 2, z + 1, des ? (h > .5 ? P.tan : P.sand) : (h > .3 ? P.green : P.lime)); TC.push([x, z]); }
      else v.set(x, 0, z, (hsh(x >> 1, 1, z >> 1) > .5) ? P.blue : 0x0a8ad0); }
    s.add(v.build({ jit: .04 }));
    // camino de la sombra (lon, lat)
    const RUTA = [[-14, 37.2], [-5.5, 36], [3, 35.6], [10, 34.4], [20, 31.8], [28, 28.2], [32.6, 25.6], [38, 21.5]].map(([a, b]) => [gx(a), gz(b)]);
    const en = u => { const n = RUTA.length - 1, f = clamp(u, 0, .9999) * n, i = Math.floor(f), k = f - i; return [lerp(RUTA[i][0], RUTA[i + 1][0], k), lerp(RUTA[i][1], RUTA[i + 1][1], k)]; };
    const B = new Bloques(900, true), S = new Bloques(200, true); s.add(B.im, S.im);
    const et = [pantalla(14, 4, 150, 40), pantalla(12, 4, 130, 40), pantalla(12, 4, 130, 40)]; et.forEach(p => s.add(p.m));
    rotular(et[0], ['LUXOR'], '#181425', '#fee761', 24); rotular(et[1], ['CEUTA'], '#181425', '#2ce8f5', 24); rotular(et[2], ['CÁDIZ'], '#181425', '#2ce8f5', 24);
    et[0].m.position.set(gx(32.6) + 2, 9, gz(25.7) - 6); et[1].m.position.set(gx(-5.3) + 6, 9, gz(35.9) + 6); et[2].m.position.set(gx(-6.3) - 4, 12, gz(36.5) - 6);
    const solB = new Vox(); solB.ball(0, 0, 0, 4, P.yellow); solB.luz(P.yellow); const solM = solB.build();
    const c = cam(46);
    // u: posición de la sombra; deja la franja recorrida marcada en oscuro
    const pinta = (u, t) => { B.ini(); for (let i = 0; i <= 140; i++) { const w = u * i / 140, [x, z] = en(w); for (let a = -2; a <= 2; a++) B.pon(x, 2.3, z + a * .9, 1.1, .3, 1, P.night); } B.fin();
      const [x, z] = en(u); S.ini(); for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) { const d = Math.hypot(a, b); if (d < 6.5) S.pon(x + a, 2.6, z + b, 1, .3, 1, d < 2.6 ? P.ink : P.dslate); } S.fin();
      solM.position.set(x, 24 + Math.sin(t) * .5, z - 10); et.forEach(p => p.m.lookAt(c.position)); };
    return { s, c, upd(t) { pinta(.3, t); mira(c, [0, 150, 120], [0, 0, 0], .05); et.forEach(p => p.m.lookAt(c.position)); },
      acc: {
        // la sombra avanza hasta Egipto y la cámara baja sobre Luxor: allí el Sol está casi encima
        egipto(lt, dur, t) { const k = ss(clamp(lt / (dur * .8), 0, 1)), u = lerp(.5, .78, k); const [x, z] = en(u); const q = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(10, x + 6, q), lerp(150, 70, q), lerp(120, z + 70, q)], [lerp(5, x, q), 0, lerp(0, z, q)], .05); pinta(u, t); },
        // vuelta al principio: la sombra entra por el Atlántico y cruza el sur de España, Ceuta y Melilla
        espana(lt, dur, t) { const k = ss(clamp(lt / (dur * .85), 0, 1)), u = lerp(.02, .3, k); const [x, z] = en(u);
          mira(c, [gx(-4) + 6, 80, gz(36) + 76], [gx(-4), 0, gz(36)], .05); pinta(u, t); },
      } };
  },
  // —— Eclipse 4: azotea en Madrid; la gente mira con gafas el Sol tapado al 70 % ——
  mirador_eclipse: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x4a8ac8); s.fog = new THREE.Fog(0x8ab8e0, 140, 380);
    luces(s, { cielo: 0xdfeaff, suelo: 0x6a5a50, amb: 1.1, sol: 0xfff1d0, int: 1.6, dir: [0, 90, -120], sombra: 90 });
    const v = new Vox(); v.box(-70, -1, -30, 70, 0, 70, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.brown : P.tan); v.box(-70, 0, -30, 70, 4, -28, P.silver);
    for (let i = 0; i < 30; i++) { const x = -160 + i * 11, h = 20 + Math.floor(hsh(i, 2, 5) * 30); v.box(x, -40, -80 - (i % 3) * 14, x + 9, h, -72 - (i % 3) * 14, (a, y) => y % 4 === 0 && a % 3 === 0 ? P.amber : (i % 2 ? P.sand : P.tan)); }
    v.box(40, 0, 10, 52, 8, 22, P.slate); v.box(42, 8, 12, 50, 12, 20, P.steel);   // caseta de la azotea
    s.add(v.build({ jit: .05 }));
    const disco = bola(0xfee761, 12), luna = bola(0x2a3a6a, 12.3); disco.position.set(0, 70, -190); s.add(disco, luna);
    const gaf = actor('gafas_eclipse', .6); gaf.position.set(10, 36, -40); s.add(gaf);
    const B = new Bloques(120), c = cam(46); s.add(B.im);
    const pinta = (k, t) => { luna.position.set(lerp(30, 7.5, k), 70 + lerp(3, 1.5, k), -186); const d = k * .35; s.background.setHex(0x4a8ac8).lerp(new THREE.Color(0x1a2a4a), d);
      B.ini(); for (let i = 0; i < 7; i++) { const x = -30 + i * 10, z = -14 + (i % 2) * 6; persona(B, x, 0, z, ROPA[(i + 3) % ROPA.length], { s: 1.6, pelo: PELO[(i + 1) % 5] }); B.pon(x, 8.95, z + 1.4, 2.9, .9, .4, P.ink); B.pon(x + 1.2, 8.7, z + 1.1, .7, 3, .7, P.skin); } B.fin();
      gaf.rotation.y = Math.sin(t * .8) * .5; gaf.position.y = 36 + Math.sin(t * 1.4) * .6; };
    return { s, c, upd(t) { pinta(1, t); mira(c, [0, 8, 62], [0, 16, -60], 0); },
      acc: {
        // la Luna tapa el 70 % del Sol: la gente lo mira con gafas de eclipse
        setenta(lt, dur, t) { pinta(ss(clamp(lt / (dur * .7), 0, 1)), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 4, q), 8, lerp(66, 58, q)], [0, 16, -60], 0); },
        final(lt, dur, t) { pinta(1 - ss(clamp(lt / dur, 0, 1)) * .6, t); mira(c, [4, 8, 58], [0, 16, -60], 0); },
      } };
  },
});
// —— 29-N: acta de escrutinio, sobre de correo aéreo (voto desde el extranjero) y pulsador de escaño ——
Object.assign(FAB, {
  acta: () => { const v = new Vox(); v.box(-7, 0, -9, 7, 1, 9, P.white); for (let z = -6; z <= 6; z += 2) v.box(-5, 1, z, z % 4 ? 3 : 5, 2, z + 1, P.slate);
    v.ball(4, 1, 6, 2.2, P.crimson, .3); v.box(-7, 1, -9, 7, 2, -8, P.navy); const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.9, .3, 0); const w = new THREE.Group(); w.add(g); return w; },
  sobre_aereo: () => { const v = new Vox(); v.box(-9, -6, 0, 9, 6, 1, (x, y) => (x === -9 || x === 8 || y === -6 || y === 5) ? (((x + y) >> 1) & 1 ? P.red : P.navy) : P.sand);
    for (let i = 0; i < 9; i++) { v.set(-8 + i, 5 - Math.round(i * .6), 1, P.tan); v.set(8 - i, 5 - Math.round(i * .6), 1, P.tan); } v.box(4, 1, 1, 7, 4, 2, P.blue);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.1, -.4, .1); const w = new THREE.Group(); w.add(g); return w; },
  pulsador: () => { const v = new Vox(); v.box(-9, 0, -4, 9, 3, 4, P.dbrown); v.box(-8, 3, -3, 8, 4, 3, P.ink);
    [[-5, P.lime], [0, P.red], [5, P.white]].forEach(([x, col]) => v.box(x - 1, 4, -1, x + 2, 5, 2, col)); v.luz(P.lime, P.red);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.6, -.3, 0); const w = new THREE.Group(); w.add(g); return w; },
});
// asientos de un hemiciclo propio: 350 en 9 filas de un abanico de 200°, ordenados de izquierda a derecha
const ASIENTOS = (() => { const o = []; let q = 350; for (let f = 0; f < 9; f++) { const r = 18 + f * 4.2, n = f === 8 ? q : Math.round(350 * r / (9 * 18 + 4.2 * 36)); q -= n;
  for (let i = 0; i < n; i++) { const a = -1.75 + 3.5 * (i + .5) / n; o.push([Math.sin(a) * r, f * 1.5, -Math.cos(a) * r * .9, a]); } } return o.sort((A, B2) => A[3] - B2[3]); })();
Object.assign(FABE, {
  // —— 29-N 1: colegio electoral al atardecer; la cola entra a votar y el contador de participación sube ——
  colas_voto: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a2050, P.plum, P.rose, P.amber]); s.fog = new THREE.Fog(0x7a4a6a, 150, 360);
    luces(s, { cielo: 0xffd8c0, suelo: 0x4a3a50, amb: 1.2, sol: 0xffc890, int: 1.9, dir: [-60, 50, 70], sombra: 100 });
    const v = new Vox(); v.box(-120, -1, -40, 120, 0, 120, (x, y, z) => z > 18 ? 0x4a4f62 : (((x >> 2) + (z >> 2)) & 1 ? P.silver : P.steel));
    v.box(-48, 0, -40, 48, 34, -26, (x, y) => (y % 9 === 0) ? P.white : P.tan);
    for (let x = -42; x < 44; x += 10) for (let y = 4; y < 32; y += 9) if (!(x > -8 && x < 8 && y < 12)) v.box(x, y, -26, x + 5, y + 5, -25, P.amber);
    v.box(-6, 0, -26, 6, 11, -25, P.dbrown); v.box(-50, 34, -42, 50, 36, -24, P.brown);
    for (const x of [-70, 70]) { v.box(x, 0, -10, x + 1, 18, -9, P.ink); v.box(x - 1, 18, -11, x + 2, 19, -8, P.amber); }
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const pan = pantalla(24, 8, 300, 100); pan.m.position.set(0, 20, -24.6); s.add(pan.m);
    const B = new Bloques(260), L = new Bloques(60, true); s.add(B.im, L.im); const c = cam(46);
    const cont = p => rotular(pan, [`${p.toFixed(1).replace('.', ',')} %`], '#fee761', '#181425', 64);
    // la cola: 26 personas en zigzag que avanzan hacia la puerta
    const cola = (t, vel) => { B.ini(); for (let i = 0; i < 26; i++) { const u = ((i * 3.2 - t * vel) % 83 + 83) % 83; let x, z;
        if (u < 25) { x = 0; z = -22 + u; } else if (u < 52) { x = -(u - 25) * 1.6; z = 3 + ((u - 25) % 2) * .2; } else { x = -43 + (u - 52) * 1.6; z = 12; }
        if (u < 1.2) continue; persona(B, x, 0, z, ROPA[i % ROPA.length], { s: 1.15, pelo: PELO[i % 5], movil: i % 4 === 0 ? P.cyan : undefined }); if (i % 5 === 2) B.pon(x + 1.2, 2.5, z + .4, .4, 1.2, 1.6, P.white); } B.fin(); };
    return { s, c, upd(t) { pan.m.visible = true; cont(79.5); cola(t, 2.2); L.ini(); L.fin(); mira(c, [26, 18, 86], [0, 18, -10], .1); },
      acc: {
        // gancho: la cola entra al colegio y el contador sube hasta 79,5 %
        colas(lt, dur, t) { cont(79.5 * ss(clamp((lt + .5) / (dur * .9), 0, 1))); cola(t, 2.6); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(30, 18, q), 18, lerp(90, 80, q)], [0, 18, -10], .1); },
        // las columnas de participación de cada elección: la de hoy alcanza a la de 1982
        record(lt, dur, t) { cont(79.5); pan.m.visible = false; cola(t, 2.2); L.ini(); const H = [79.97, 70.5, 69.7, 76.4, 77.4, 68.7, 75.7, 73.8, 68.9, 69.7, 66.5, 71.8, 66.2, 66.6, 79.5];
          H.forEach((h, i) => { const k = i === H.length - 1 ? ss(clamp((lt - .4) / (dur * .6), 0, 1)) : 1, hh = (h - 50) * .9 * k; const x = -21 + i * 3; L.pon(x, 2 + hh / 2, 30, 2.2, hh, 2.2, i === 0 ? P.amber : i === H.length - 1 ? P.lime : P.steel); });
          L.pon(0, 2 + 29.97 * .9, 30.2, 56, .4, .4, P.white); L.fin(); mira(c, [0, 26, 150], [0, 18, 26], .02); },
        // un interrogante grande sobre la puerta del colegio
        pregunta(lt, dur, t) { cont(79.5); pan.m.visible = false; cola(t, 2.2); L.ini(); interrB(L, 0, 14 + Math.sin(t * 3) * .5, -18, 1.6, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(18, 6, q), 18, lerp(80, 66, q)], [0, 16, -18], .1); },
      } };
  },
  // —— 29-N 2: la junta electoral; el recuento provisional en la tele y el oficial con el voto del extranjero ——
  junta_recuento: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1a1420); s.fog = new THREE.Fog(0x1a1420, 120, 260);
    luces(s, { cielo: 0xfff0dd, suelo: 0x3a2a30, amb: 1.3, sol: 0xfff3e0, int: 1.8, dir: [-20, 90, 60], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 60, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dbrown : P.brown);
    v.box(-70, 0, -42, 70, 50, -40, (x, y) => y < 12 ? P.umber : (x % 14 === 0 ? P.tan : P.sand)); for (let x = -64; x < 70; x += 14) v.box(x, 0, -40, x + 3, 50, -38, P.brown);
    v.box(-34, 0, -6, 34, 8, 6, P.dbrown); v.box(-35, 8, -7, 35, 9, 7, P.tan);   // mesa larga de la junta
    s.add(v.build({ jit: .05 }));
    const tele = pantalla(34, 19, 340, 190); tele.m.position.set(0, 30, -37.5); s.add(tele.m);
    const cal = pantalla(12, 12, 120, 120); cal.m.position.set(46, 26, -37.5); s.add(cal.m);
    rotular(cal, ['VIERNES', '4'], '#181425', '#ffffff', 26);
    const acta = actor('acta', .5); s.add(acta); const av = actor('sobre_aereo', .45); s.add(av);
    const B = new Bloques(260), L = new Bloques(80, true); s.add(B.im, L.im); const c = cam(46);
    const gente = (t) => { B.ini(); for (let i = 0; i < 5; i++) { const x = -24 + i * 12; persona(B, x, 0, -11, ROPA[(i + 4) % ROPA.length], { s: 1.6, pelo: PELO[i % 5] }); B.pon(x + Math.sin(t * 3 + i) * .6, 9.6, -4, 3, .3, 4, P.white); } };
    const prov = (t, k) => { const { g, cv, tex } = tele; g.fillStyle = '#124e89'; g.fillRect(0, 0, 340, 190); g.fillStyle = '#ffffff'; g.font = 'bold 30px monospace'; g.textAlign = 'center'; g.fillText('PROVISIONAL', 170, 42);
      const cols = ['#e43b44', '#0099db', '#63c74d', '#feae34', '#b55088', '#c0cbdc']; for (let i = 0; i < 6; i++) { const h = (30 + 90 * hsh(i, 5, 1)) * (1 + Math.sin(t * 2 + i) * .02 * k); g.fillStyle = cols[i]; g.fillRect(24 + i * 50, 175 - h, 36, h); } tex.needsUpdate = true; };
    return { s, c, upd(t) { gente(t); B.fin(); L.ini(); L.fin(); prov(t, 1); acta.visible = av.visible = false; mira(c, [0, 26, 86], [0, 20, -10], .08); },
      acc: {
        // la tele de anoche: barras que aún bailan, con el rótulo PROVISIONAL parpadeando; un acta llega a la mesa
        provisional(lt, dur, t) { gente(t); B.fin(); prov(t, 6); acta.visible = true; const k = ss(clamp(lt / (dur * .7), 0, 1)); acta.position.set(lerp(-50, -6, k), lerp(30, 11, k), lerp(20, 0, k)); acta.rotation.y = (1 - k) * 4;
          L.ini(); if (Math.floor(t * 3) % 2) L.pon(0, 41.5, -37, 30, 1, .4, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 0, q), 26, lerp(92, 82, q)], [0, 22, -12], .08); },
        // los sobres del extranjero llegan volando a la mesa y se apilan; el calendario marca el viernes 4
        extranjero(lt, dur, t) { gente(t); for (let i = 0; i < 14; i++) { const ph = clamp((lt - i * .22) / 1.1, 0, 1); if (ph <= 0) continue; const x = lerp(-80 + (i % 3) * 20, -26 + (i % 6) * 10, ss(ph)), y = lerp(50, 9.6 + Math.floor(i / 6) * .8, ss(ph)) + Math.sin(ph * Math.PI) * 8, z = lerp(40, 2, ss(ph));
            B.pon(x, y, z, 6, ph < 1 ? 4 : .6, ph < 1 ? .5 : 4, P.sand, (1 - ph) * 3); B.pon(x, y + (ph < 1 ? 0 : .05), z + (ph < 1 ? .05 : 0), 6.3, ph < 1 ? .8 : .65, ph < 1 ? .55 : 4.2, P.red, (1 - ph) * 3); } B.fin();
          av.visible = true; const a = t * .9; av.position.set(16 + Math.cos(a) * 4, 30 + Math.sin(a * 2) * 2, 14); av.rotation.y = a; prov(t, 0); L.ini(); L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 8, q), 28, 86], [2, 18, -6], .08); },
      } };
  },
  // —— 29-N 3: el pleno del 23 de diciembre; los 350 escaños se llenan y se cuentan 176 síes ——
  pleno_176: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1d0f14); s.fog = new THREE.Fog(0x1d0f14, 130, 300);
    luces(s, { cielo: 0xfff0e0, suelo: 0x4a2a2a, amb: 1.4, sol: 0xfff3e0, int: 1.7, dir: [0, 100, 60], sombra: 90 });
    const v = new Vox(); v.box(-80, -1, -70, 80, 0, 50, P.crimson);
    for (let f = 0; f < 9; f++) { const r0 = 16 + f * 4.2; for (let x = -60; x <= 60; x++) for (let z = -60; z <= 10; z++) { const d = Math.hypot(x, z / .9); if (d >= r0 && d < r0 + 4.2 && Math.atan2(x, -z / .9) > -1.8 && Math.atan2(x, -z / .9) < 1.8) v.box(x, 0, z, x + 1, f * 1.5, z + 1, P.dbrown); } }
    v.box(-12, 0, 6, 12, 5, 12, P.brown); v.box(-12, 5, 6, 12, 6, 12, P.tan);   // mesa de la presidencia
    v.box(-80, 0, -72, 80, 60, -70, (x, y) => (x % 10 === 0) ? P.amber : P.umber); s.add(v.build({ jit: .05 }));
    const pan = pantalla(30, 12, 300, 120); pan.m.position.set(0, 46, -66); 
    const B = new Bloques(360), c = cam(46); s.add(B.im);
    // n: diputados sentados (por orden); si: cuántos han votado sí (luz verde)
    const pinta = (n, si, t) => { B.ini(); ASIENTOS.forEach(([x, y, z], i) => { if (i < n) { const col = i < si ? P.lime : ROPA[i % ROPA.length]; B.pon(x, y + 1.6, z, 1.6, 3.2, 1.2, col); B.pon(x, y + 3.8, z, 1.3, 1.3, 1.2, i < si ? P.lime : P.skin); } else B.pon(x, y + .6, z, 1.6, 1.2, 1.4, P.red); }); B.fin(); };
    const marc = (si) => rotular(pan, [`${si} SÍ`, si >= 176 ? 'MAYORÍA ABSOLUTA' : 'HACEN FALTA 176'], si >= 176 ? '#63c74d' : '#fee761', '#181425', 40);
    return { s, c, upd(t) { pinta(350, 0, t); marc(0); mira(c, [0, 70, 72], [0, 4, -24], .05); },
      acc: {
        // los 350 diputados ocupan su escaño en una ola de izquierda a derecha
        escanos(lt, dur, t) { const n = Math.round(350 * ss(clamp(lt / (dur * .85), 0, 1))); pinta(n, 0, t); marc(0); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 0, q), lerp(60, 70, q), lerp(80, 72, q)], [0, 4, -24], .05); },
        // votación: los síes se encienden en verde hasta 176
        mayoria(lt, dur, t) { const si = Math.round(176 * ss(clamp(lt / (dur * .8), 0, 1))); pinta(350, si, t); marc(si); mira(c, [0, 72, 70], [0, 6, -26], .05); },
      } };
  },
  // —— 29-N 4: pulsadores de un escaño; primera votación sin 176 y, 48 horas después, más síes que noes ——
  pulsadores: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1d0f14); s.fog = new THREE.Fog(0x1d0f14, 100, 240);
    luces(s, { cielo: 0xfff0e0, suelo: 0x4a2a2a, amb: 1.4, sol: 0xfff3e0, int: 1.8, dir: [-20, 90, 70], sombra: 70 });
    const v = new Vox(); v.box(-60, -1, -50, 60, 0, 50, P.crimson); v.box(-60, 0, -52, 60, 50, -50, P.umber);
    v.box(-40, 0, 0, 40, 10, 12, P.dbrown); v.box(-41, 10, -1, 41, 11, 13, P.tan); s.add(v.build({ jit: .05 }));
    const pul = []; for (let i = 0; i < 3; i++) { const p = actor('pulsador', .55); p.children[0].children[0].rotation.set(.5, 0, 0); p.position.set(-24 + i * 24, 13.5, 6); s.add(p); pul.push(p); }
    const pan = pantalla(34, 19, 320, 176); pan.m.position.set(-2, 25, -48); s.add(pan.m);
    const reloj = pantalla(10, 10, 120, 120); reloj.m.position.set(20, 27, -47.8); s.add(reloj.m);
    const L = new Bloques(40, true); s.add(L.im); const c = cam(46);
    const barras = (si, no, tit, ok) => { const { g, cv, tex } = pan; g.fillStyle = '#181425'; g.fillRect(0, 0, 320, 176); g.fillStyle = ok ? '#63c74d' : '#ffffff'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; g.fillText(tit, 160, 30);
      g.fillStyle = '#63c74d'; g.fillRect(20, 60, si * 1.5, 40); g.fillStyle = '#e43b44'; g.fillRect(20, 116, no * 1.5, 40); g.fillStyle = '#ffffff'; g.font = 'bold 20px monospace'; g.textAlign = 'left'; g.fillText('SÍ ' + Math.round(si), 26, 88); g.fillText('NO ' + Math.round(no), 26, 144); tex.needsUpdate = true; };
    const luz = (t, col) => { L.ini(); pul.forEach((p, i) => { if (Math.floor(t * 2 + i) % 2) L.pon(p.position.x + (col === P.lime ? -2.8 : 0), 15.5, 6.5, 1.6, 1, 1.6, col); }); L.fin(); };
    return { s, c, upd(t) { barras(170, 180, '1.ª VOTACIÓN', false); relojP(reloj, 0, '#ffffff'); luz(t, P.lime); reloj.m.visible = false; mira(c, [0, 34, 70], [0, 18, -10], .08); },
      acc: {
        // primera votación: 170 síes no llegan; el reloj corre 48 horas; segunda: más síes que noes
        simple(lt, dur, t) { const k1 = clamp(lt / (dur * .3), 0, 1), k2 = clamp((lt - dur * .3) / (dur * .3), 0, 1), k3 = clamp((lt - dur * .6) / (dur * .3), 0, 1);
          reloj.m.visible = true; relojP(reloj, k2 * 48 % 12, '#ffffff');
          if (k2 <= 0) barras(170 * ss(k1), 140 * ss(k1), 'NO LLEGA A 176', false); else if (k3 <= 0) barras(170, 140, `+${Math.round(k2 * 48)} HORAS`, false); else barras(170, 140 + 0 * k3, 'MÁS SÍES QUE NOES', true);
          luz(t, k3 > 0 ? P.lime : P.red); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 34, lerp(76, 68, q)], [0, 20, -12], .08); },
        final(lt, dur, t) { barras(170, 140, 'MÁS SÍES QUE NOES', true); luz(t, P.lime); mira(c, [6, 34, 66], [0, 20, -12], .08); },
      } };
  },
});
// —— Día y Noche: caja de día (sol), caja de noche (luna), consola de bolsillo genérica; cartas genéricas con emblemas ——
function emblema(g, tipo, cx, cy, r) { g.save(); g.translate(cx, cy); const C = (col) => (g.fillStyle = col);
  if (tipo === 'sol') { C('#feae34'); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * Math.PI / 4); g.fillRect(-r * .12, -r, r * .24, r * .4); g.restore(); } C('#fee761'); g.beginPath(); g.arc(0, 0, r * .55, 0, 6.283); g.fill(); }
  else if (tipo === 'luna') { C('#fee761'); g.beginPath(); g.arc(0, 0, r * .7, 0, 6.283); g.fill(); C(g._fondo || '#262b44'); g.beginPath(); g.arc(r * .35, -r * .2, r * .6, 0, 6.283); g.fill(); C('#ffffff'); g.fillRect(r * .5, r * .5, 3, 3); g.fillRect(-r * .8, -r * .7, 3, 3); }
  else if (tipo === 'agua') { C('#2ce8f5'); g.beginPath(); g.moveTo(0, -r * .8); g.quadraticCurveTo(r * .7, r * .1, 0, r * .7); g.quadraticCurveTo(-r * .7, r * .1, 0, -r * .8); g.fill(); }
  else if (tipo === 'rayo') { C('#fee761'); g.beginPath(); g.moveTo(r * .2, -r * .8); g.lineTo(-r * .4, r * .1); g.lineTo(0, r * .1); g.lineTo(-r * .2, r * .8); g.lineTo(r * .45, -r * .15); g.lineTo(r * .05, -r * .15); g.fill(); }
  else if (tipo === 'fuego') { C('#e43b44'); g.beginPath(); g.moveTo(0, -r * .85); g.quadraticCurveTo(r * .8, 0, 0, r * .75); g.quadraticCurveTo(-r * .8, 0, 0, -r * .85); g.fill(); C('#feae34'); g.beginPath(); g.arc(0, r * .3, r * .3, 0, 6.283); g.fill(); }
  else if (tipo === 'hoja') { C('#63c74d'); g.beginPath(); g.ellipse(0, 0, r * .35, r * .75, .6, 0, 6.283); g.fill(); C('#265c42'); g.fillRect(-1, -r * .6, 2, r * 1.2); }
  else if (tipo === 'hielo') { C('#ffffff'); for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * Math.PI / 3); g.fillRect(-2, -r * .8, 4, r * 1.6); g.restore(); } }
  else if (tipo === 'lazo') { C('#f6757a'); g.beginPath(); g.arc(-r * .3, -r * .15, r * .3, 0, 6.283); g.arc(r * .3, -r * .15, r * .3, 0, 6.283); g.fill(); g.beginPath(); g.moveTo(-r * .58, 0); g.lineTo(r * .58, 0); g.lineTo(0, r * .7); g.fill(); }
  else { C('#ffffff'); g.font = `bold ${r * 1.4 | 0}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 0); }
  g.restore(); }
const FONDO_EMB = { sol: '#f77622', luna: '#262b44', agua: '#124e89', rayo: '#3a4466', fuego: '#733e39', hoja: '#265c42', hielo: '#0099db', lazo: '#68386c', '?': '#5a6988' };
// carta genérica: marco de vóxeles + cara pintada (no representa ningún personaje)
function cartaV(tipo, sc = 1) { const w = new THREE.Group(), v = new Vox(); v.box(-5, -7, 0, 5, 7, 1, (x, y) => (Math.abs(x) === 5 || x === 4 || y === -7 || y === 6) ? P.amber : P.white); w.add(v.build({ jit: .02 }));
  const p = pantalla(8, 11.5, 64, 92); p.g._fondo = FONDO_EMB[tipo]; p.g.fillStyle = FONDO_EMB[tipo]; p.g.fillRect(0, 0, 64, 92); emblema(p.g, tipo, 32, 40, 24); p.g.fillStyle = '#ffffff'; p.g.fillRect(8, 74, 48, 6); p.tex.needsUpdate = true; p.m.position.set(0, 0, 1.05); w.add(p.m);
  const d = new Vox(); d.box(-5, -7, 0, 5, 7, 1, (x, y) => ((x + y) & 1) ? P.navy : P.blue); const back = d.build({ jit: .02 }); back.position.z = -1; w.add(back); w.scale.setScalar(sc); return w; }
function cajaV(sol) { const v = new Vox(), cA = sol ? P.amber : P.navy, cB = sol ? P.yellow : P.plum, emb = sol ? P.orange : P.yellow;
  v.box(-9, 0, -4, 9, 14, 4, (x, y) => (y === 13 || y === 0) ? cB : cA);
  if (sol) { v.ball(0, 7, 4, 3, emb, 1); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; v.set(Math.cos(a) * 5, 7 + Math.sin(a) * 5, 4, P.yellow); } }
  else { v.ball(0, 7, 4, 3.5, emb, 1); v.ball(1.8, 8, 5, 3, cA, 1); for (const [x, y] of [[-6, 11], [6, 3], [5, 11]]) v.set(x, y, 4, P.white); }
  v.box(-9, 14, -4, 9, 16, 4, cB); v.box(-2, 15, 4, 2, 16, 5, P.white); return v; }
Object.assign(FAB, {
  caja_dia: () => { const g = cajaV(true).build({ jit: .03, centrar: true }); g.rotation.set(.15, -.4, 0); const w = new THREE.Group(); w.add(g); return w; },
  caja_noche: () => { const g = cajaV(false).build({ jit: .03, centrar: true }); g.rotation.set(.15, .4, 0); const w = new THREE.Group(); w.add(g); return w; },
  consola_bolsillo: () => { const v = new Vox(); v.box(-18, -9, -2, 18, 9, 2, (x, y) => y === 8 ? P.silver : P.steel); v.box(-10, -6, 2, 10, 8, 3, P.dslate);
    v.box(-15, -3, 2, -12, 0, 3, P.ink); v.box(-16, -2, 2, -11, -1, 3, P.ink); v.box(-14, -4, 2, -13, 1, 3, P.ink);   // cruceta
    v.box(12, -1, 2, 14, 1, 4, P.crimson); v.box(15, 1, 2, 17, 3, 4, P.crimson); v.box(-4, -8, 2, -1, -7, 3, P.dslate); v.box(1, -8, 2, 4, -7, 3, P.dslate);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
});
Object.assign(FABE, {
  // —— Día y Noche 1: tienda de cartas; las dos cajas en el mostrador, una ventana de día y otra de noche ——
  tienda_cartas: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x221a2e); s.fog = new THREE.Fog(0x221a2e, 120, 260);
    luces(s, { cielo: 0xfff4e0, suelo: 0x3a2a40, amb: 1.4, sol: 0xfff3e0, int: 1.8, dir: [-20, 80, 70], sombra: 80 });
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 60, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.tan : P.sand);
    v.box(-70, 0, -42, 70, 56, -40, P.rose); for (const y of [16, 28, 40]) v.box(-66, y, -40, 66, y + 1, -32, P.dbrown);   // estanterías
    v.box(-30, 0, 0, 30, 10, 10, P.dbrown); v.box(-31, 10, -1, 31, 11, 11, P.brown);   // mostrador
    s.add(v.build({ jit: .05 }));
    const venD = pantalla(22, 12, 110, 60), venN = pantalla(22, 12, 110, 60); venD.m.position.set(-34, 48, -39.5); venN.m.position.set(34, 48, -39.5); s.add(venD.m, venN.m);
    [[venD, '#58b4ee', 'sol'], [venN, '#0a0f24', 'luna']].forEach(([p, f, e]) => { p.g.fillStyle = f; p.g.fillRect(0, 0, 110, 60); p.g._fondo = f; emblema(p.g, e, 55, 28, 20); p.tex.needsUpdate = true; });
    const cal = pantalla(10, 10, 120, 120); cal.m.position.set(0, 48, -39.5); 
    const dia = actor('caja_dia', .9), noc = actor('caja_noche', .9); s.add(dia, noc);
    const B = new Bloques(200), L = new Bloques(60, true); s.add(B.im, L.im); const c = cam(46);
    const est = (n) => { B.ini(); let i = 0; for (const y of [17, 29, 41]) for (let x = -62; x < 62; x += 7) { if (i++ >= n) break; if (Math.abs(x) < 12 && y === 41) continue; const sol = (i % 2) === 0; B.pon(x + 2, y + 4, -36, 5, 8, 4, sol ? P.amber : P.navy); B.pon(x + 2, y + 4, -33.9, 2, 2, .2, sol ? P.yellow : P.yellow); } B.fin(); };
    const pon = (k, t) => { const a = Math.sin(t * .8) * .3; dia.position.set(-12, 11 + 8 * k, 4); noc.position.set(12, 11 + 8 * k, 4); dia.rotation.y = a + (1 - k) * 3; noc.rotation.y = -a - (1 - k) * 3; dia.scale.setScalar(.9 * Math.max(.05, k)); noc.scale.setScalar(.9 * Math.max(.05, k)); };
    return { s, c, upd(t) { est(30); pon(1, t); L.ini(); L.fin(); mira(c, [0, 26, 74], [0, 22, -6], .1); },
      acc: {
        // gancho: las dos cajas aparecen girando sobre el mostrador
        cajas(lt, dur, t) { est(30); pon(1, t); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 26, lerp(70, 64, q)], [0, 22, -6], .1); },
        // la estantería se llena de cajas de día y de noche; el calendario marca el 6 de noviembre
        estanteria(lt, dur, t) { est(Math.round(54 * ss(clamp(lt / (dur * .8), 0, 1)))); pon(1, t); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-20, 10, q), 34, 92], [0, 30, -20], .06); },
        // un interrogante entre las dos cajas
        pregunta(lt, dur, t) { est(54); pon(1, t); L.ini(); interrB(L, 0, 20 + Math.sin(t * 3) * .5, 4, 1.2, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [0, 26, lerp(66, 56, q)], [0, 22, -2], .1); },
      } };
  },
  // —— Día y Noche 2: mesa de juego; de cada caja sale su carta, y una carta misteriosa une las dos ——
  mesa_cartas: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x14101c); s.fog = new THREE.Fog(0x14101c, 110, 240);
    luces(s, { cielo: 0xfff4e0, suelo: 0x2a2030, amb: 1.2, sol: 0xfff3e0, int: 1.9, dir: [-10, 90, 50], sombra: 70 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 60, P.umber); v.box(-36, 0, -16, 36, 12, 16, P.dbrown); v.box(-37, 12, -17, 37, 13, 17, (x, y, z) => (Math.abs(x) > 33 || Math.abs(z) > 13) ? P.brown : P.dgreen);
    s.add(v.build({ jit: .05 }));
    const dia = actor('caja_dia', .6), noc = actor('caja_noche', .6); dia.position.set(-17, 18, -4); noc.position.set(17, 18, -4); s.add(dia, noc);
    const cS = cartaV('sol', 1.1), cL = cartaV('luna', 1.1), cQ = cartaV('?', 1.1); s.add(cS, cL, cQ);
    const L = new Bloques(80, true); s.add(L.im); const c = cam(46);
    const sube = (m, x0, x1, k, t, i) => { m.position.set(lerp(x0, x1, k), lerp(16, 24, k) + Math.sin(t * 1.5 + i) * .4, lerp(-4, 4, k)); m.rotation.set(-.15, lerp(Math.PI, 0, k) + Math.sin(t + i) * .12, 0); m.visible = k > .02; };
    return { s, c, upd(t) { sube(cS, -17, -9, 1, t, 0); sube(cL, 17, 9, 1, t, 1); cQ.visible = false; L.ini(); L.fin(); mira(c, [0, 40, 96], [0, 22, 0], .1); },
      acc: {
        // de cada caja sube su carta y se da la vuelta: el sol y la luna
        dos_cartas(lt, dur, t) { const k1 = ss(clamp(lt / (dur * .4), 0, 1)), k2 = ss(clamp((lt - dur * .35) / (dur * .4), 0, 1)); sube(cS, -17, -9, k1, t, 0); sube(cL, 17, 9, k2, t, 1); cQ.visible = false; L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-8, 6, q), 40, 98], [0, 22, 0], .1); },
        // en medio aparece una carta misteriosa y dos caminos de luz van a cada carta
        mismo(lt, dur, t) { sube(cS, -17, -11, 1, t, 0); sube(cL, 17, 11, 1, t, 1); const k = ss(clamp(lt / (dur * .4), 0, 1)); cQ.visible = true; cQ.position.set(0, lerp(14, 30, k), 0); cQ.rotation.set(0, Math.sin(t * 1.2) * .3, 0); cQ.scale.setScalar(1.1 * Math.max(.05, k));
          L.ini(); if (lt > dur * .35) for (let i = 0; i < 12; i++) { const ph = (t * .8 + i / 12) % 1; for (const sx of [-1, 1]) L.pon(sx * lerp(3, 12, ph), lerp(26, 24, ph), 1, .9, .9, .9, sx < 0 ? P.yellow : P.cyan); } L.fin(); mira(c, [0, 40, 100], [0, 24, 0], .1); },
      } };
  },
  // —— Día y Noche 3: una consola de bolsillo gigante en un cuarto; su pantalla tiene reloj, día y noche ——
  consola_reloj: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1a1626); s.fog = new THREE.Fog(0x1a1626, 120, 260);
    const hemi = new THREE.HemisphereLight(0xfff4e0, 0x3a2a40, 1.3), sol = new THREE.DirectionalLight(0xfff3e0, 1.8); sol.position.set(-30, 80, 70); sol.castShadow = true; Object.assign(sol.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 300 }); s.add(hemi, sol);
    const v = new Vox(); v.box(-70, -1, -40, 70, 0, 60, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.brown : P.tan); v.box(-70, 0, -42, 70, 60, -40, P.navy);
    v.box(-30, 0, -14, 30, 10, 6, P.dbrown); v.box(-31, 10, -15, 31, 11, 7, P.brown); s.add(v.build({ jit: .05 }));
    const ven = pantalla(26, 18, 130, 90); ven.m.position.set(-36, 40, -39.5); s.add(ven.m);
    const con = actor('consola_bolsillo', 1); con.position.set(0, 21, -6); con.rotation.x = -.12; s.add(con);
    const scr = pantalla(19.6, 13.6, 196, 136); scr.m.position.set(0, 21 + 1 * Math.cos(.12), -6 + 3.1); scr.m.rotation.x = -.12; s.add(scr.m);
    const cS = cartaV('sol', .9), cL = cartaV('luna', .9); s.add(cS, cL);
    const L = new Bloques(120, true); s.add(L.im); const c = cam(46);
    // h: hora del día (0-24) en la pantalla, la ventana y la luz del cuarto
    const hora = (h) => { const dia = h >= 7 && h < 19, k = dia ? Math.sin((h - 7) / 12 * Math.PI) : 0; const cielo2 = dia ? colLerp(0xf7a050, 0x58b4ee, k) : new THREE.Color(0x0a0f24);
      for (const [p, W2, H2] of [[scr, 196, 136], [ven, 130, 90]]) { const { g, tex } = p; g.fillStyle = '#' + cielo2.getHexString(); g.fillRect(0, 0, W2, H2); g._fondo = g.fillStyle; const a = ((h - 6) / 12) * Math.PI;
        emblema(g, dia ? 'sol' : 'luna', W2 / 2 - Math.cos(dia ? a : a - Math.PI) * W2 * .35, H2 * .75 - Math.sin(dia ? a : a - Math.PI) * H2 * .5, H2 * .14);
        g.fillStyle = dia ? '#3e8948' : '#193c3e'; g.fillRect(0, H2 * .78, W2, H2 * .22); g.fillStyle = dia ? '#b86f50' : '#3e2731'; g.fillRect(W2 * .62, H2 * .58, W2 * .16, H2 * .2); g.fillStyle = dia ? '#e43b44' : '#68386c'; g.fillRect(W2 * .6, H2 * .52, W2 * .2, H2 * .07);
        if (!dia) { g.fillStyle = '#fee761'; g.fillRect(W2 * .67, H2 * .63, W2 * .04, H2 * .06); } if (p === scr) { g.fillStyle = '#181425'; g.fillRect(4, 4, 70, 24); g.fillStyle = '#ffffff'; g.font = 'bold 20px monospace'; g.textAlign = 'left'; g.fillText(`${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`, 8, 23); }
        tex.needsUpdate = true; }
      hemi.intensity = dia ? 1.3 : .6; sol.intensity = dia ? 1.8 : .25; };
    const orbe = (x, y, k, t, col) => { L.ini(); const r = 2 + k * 1.5; for (let i = 0; i < 10; i++) { const a = t * 3 + i * .63; L.pon(x + Math.cos(a) * r, y + Math.sin(a * 1.3) * r * .6, Math.sin(a) * r, .9, .9, .9, i % 2 ? P.white : col); } L.pon(x, y, 0, 2, 2, 2, P.white); L.fin(); };
    return { s, c, upd(t) { hora(12); cS.visible = cL.visible = false; L.ini(); L.fin(); mira(c, [0, 30, 90], [0, 26, -4], .1); },
      acc: {
        // el reloj de la consola corre un día entero: amanece, atardece y se hace de noche
        reloj(lt, dur, t) { hora((8 + 22 * clamp(lt / dur, 0, 1)) % 24); cS.visible = cL.visible = false; L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 6, q), 30, lerp(92, 82, q)], [0, 26, -4], .1); },
        // de día, una bola de luz se convierte en la carta del sol; de noche, en la de la luna
        evoluciona(lt, dur, t) { const m = dur / 2, dia = lt < m, u = dia ? lt / m : (lt - m) / m; hora(dia ? 12 : 23); const k = ss(clamp((u - .45) / .4, 0, 1));
          const carta = dia ? cS : cL, x = dia ? -12 : 12; (dia ? cL : cS).visible = !dia; if (!dia) { cS.position.set(-12, 41, 0); cS.rotation.set(0, Math.sin(t) * .2, 0); cS.scale.setScalar(.7); }
          carta.visible = k > .02; carta.position.set(x, 41 + Math.sin(t * 2) * .4, 0); carta.rotation.set(0, (1 - k) * 6 + Math.sin(t) * .2, 0); carta.scale.setScalar(.9 * Math.max(.05, k));
          if (k < 1) orbe(x, 41, 1 - k, t, dia ? P.yellow : P.cyan); else { L.ini(); L.fin(); } mira(c, [0, 34, 96], [0, 30, -4], .1); },
      } };
  },
  // —— Día y Noche 4: mesa redonda; ocho cartas con ocho emblemas se levantan alrededor de una carta misteriosa ——
  ocho_caminos: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x120e1a); s.fog = new THREE.Fog(0x120e1a, 110, 240);
    luces(s, { cielo: 0xfff4e0, suelo: 0x2a2030, amb: 1.2, sol: 0xfff3e0, int: 1.9, dir: [-10, 90, 50], sombra: 70 });
    const v = new Vox(); v.box(-70, -1, -50, 70, 0, 60, P.umber); v.cyl(0, 0, 0, 10, 6, P.dbrown); v.cyl(0, 0, 10, 12, 30, (x, y, z) => Math.hypot(x, z) > 27 ? P.brown : P.dgreen); s.add(v.build({ jit: .05 }));
    const T = ['agua', 'rayo', 'fuego', 'sol', 'luna', 'hoja', 'hielo', 'lazo'], cs = T.map(e => { const m = cartaV(e, .95); s.add(m); return m; }), cq = cartaV('?', 1); s.add(cq);
    const L = new Bloques(80, true); s.add(L.im); const c = cam(46);
    const pinta = (n, t, gira) => { cs.forEach((m, i) => { const a = i / 8 * Math.PI * 2 + gira, k = ss(clamp(n - i, 0, 1)); m.visible = k > .02; m.position.set(Math.sin(a) * 20, 12 + 7 * k, Math.cos(a) * 20 * .8); m.rotation.set(0, a + (1 - k) * 3, 0); m.scale.setScalar(.95 * Math.max(.05, k)); });
      cq.position.set(0, 22 + Math.sin(t * 2) * .6, 0); cq.rotation.y = t * .8; L.ini(); for (let i = 0; i < Math.floor(n); i++) { const a = i / 8 * Math.PI * 2 + gira; for (let j = 1; j < 6; j++) L.pon(Math.sin(a) * j * 3, 13, Math.cos(a) * j * 3 * .8, .7, .3, .7, P.yellow); } L.fin(); };
    return { s, c, upd(t) { pinta(8, t, t * .15); mira(c, [0, 44, 66], [0, 16, 0], .08); },
      acc: {
        // las ocho cartas se levantan una a una alrededor de la carta misteriosa
        ocho(lt, dur, t) { pinta(8.5 * clamp(lt / (dur * .8), 0, 1), t, t * .1); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, 0, q), lerp(56, 50, q), lerp(100, 92, q)], [0, 18, 0], .06); },
        final(lt, dur, t) { pinta(8, t, t * .25); mira(c, [0, 50, 92], [0, 18, 0], .06); },
      } };
  },
});

// ———————————————————— 01/12/2026: los festivos que cambian de día, el puente de diciembre y la Copa en Almendralejo ————————————————————
const DIAS_L = ['L', 'M', 'X', 'J', 'V', 'S', 'D'], MESES_L = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const dowL = (y, m, d) => (new Date(y, m, d).getDay() + 6) % 7;   // 0 = lunes … 6 = domingo
// hoja de calendario mensual en una pantalla; marcas = { día: color de fondo }; flecha = [de, a]
function mesCal(P2, y, m, marcas = {}, o = {}) { const k = `${y}|${m}|${JSON.stringify(marcas)}|${o.titulo || ''}|${o.flecha || ''}|${o.fondo || ''}`; if (P2._k === k) return; P2._k = k;
  const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height, cab = H2 * .18, fil = H2 * .11, cw = W2 / 7, rh = (H2 - cab - fil) / 6;
  g.fillStyle = o.fondo || '#ffffff'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#a22633'; g.fillRect(0, 0, W2, cab);
  g.fillStyle = '#ffffff'; g.font = `bold ${Math.round(cab * .55)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(o.titulo || `${MESES_L[m]} ${y}`, W2 / 2, cab / 2);
  g.font = `bold ${Math.round(fil * .7)}px monospace`; DIAS_L.forEach((l, i) => { g.fillStyle = i === 6 ? '#e43b44' : '#3a4466'; g.fillText(l, cw * (i + .5), cab + fil / 2); });
  const n = new Date(y, m + 1, 0).getDate(), d0 = dowL(y, m, 1); g.font = `bold ${Math.round(rh * .55)}px monospace`;
  const pos = d => { const j = d0 + d - 1; return [cw * (j % 7 + .5), cab + fil + rh * (Math.floor(j / 7) + .5)]; };
  for (let d = 1; d <= n; d++) { const [x, yy] = pos(d), col = (d0 + d - 1) % 7;
    if (marcas[d]) { g.fillStyle = marcas[d]; g.fillRect(x - cw * .46, yy - rh * .46, cw * .92, rh * .92); g.fillStyle = '#ffffff'; } else g.fillStyle = col === 6 ? '#e43b44' : '#181425';
    g.fillText(String(d), x, yy); }
  if (o.flecha) { const [a, b] = o.flecha.map(pos); g.strokeStyle = '#f77622'; g.lineWidth = Math.max(3, rh * .12); g.beginPath(); g.moveTo(a[0], a[1] + rh * .38); g.quadraticCurveTo((a[0] + b[0]) / 2, a[1] + rh * .9, b[0], b[1] + rh * .38); g.stroke(); }
  tex.needsUpdate = true; }
// posición en el mundo del centro de un día en una pantalla de calendario (centro cx, cy; tamaño w × h)
function celdaCal(y, m, d, cx, cy, w, h) { const cab = h * .18, fil = h * .11, cw = w / 7, rh = (h - cab - fil) / 6, j = dowL(y, m, 1) + d - 1;
  return [cx - w / 2 + cw * (j % 7 + .5), cy + h / 2 - cab - fil - rh * (Math.floor(j / 7) + .5)]; }
// cifras grandes de bloques (DIG) en un plano vertical
function cifraB(B, txt, x, y, z, s, col) { [...txt].forEach((ch, n) => { const f = DIG[ch]; if (!f) return; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (f[j * 3 + i] === '1') B.pon(x + (n * 4 + i - (txt.length * 4 - 1) / 2) * s, y + (2 - j) * s, z, s, s, s, col); }); }

// —— Calendario: taco de calendario de mesa y la Tierra con su anillo de días ——
Object.assign(FAB, {
  taco_calendario: () => { const v = new Vox(); v.box(-8, 0, -3, 8, 18, 3, (x, y, z) => y > 13 ? P.crimson : (z === 2 && y < 13 && (y % 2 === 0) ? P.silver : P.white));
    for (let x = -6; x <= 6; x += 3) v.box(x, 18, -1, x + 1, 20, 1, P.steel);
    const f = DIG['6']; for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (f[j * 3 + i] === '1') v.box(-3 + i * 2, 11 - j * 2, 3, -1 + i * 2, 13 - j * 2, 4, P.red);
    v.box(-6, 15, 3, 6, 17, 4, P.white); v.box(-8, -1, -4, 8, 0, 4, P.dslate);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.15, -.45, 0); const w = new THREE.Group(); w.add(g); return w; },
  tierra_dias: () => { const v = new Vox(); v.ball(0, 0, 0, 7, (x, y, z) => { const h = hsh((x + 9) >> 1, (y + 9) >> 1, (z + 9) >> 1); return Math.abs(y) > 5.6 ? P.white : h > .6 ? P.green : h > .52 ? P.sand : P.blue; });
    const g = v.build({ jit: .04, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
});
Object.assign(FABE, {
  // —— Calendario 1: plaza con un calendario gigante en la fachada; un 6 de bloques cae en la columna del domingo ——
  plaza_calendario: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a8ad8, 0x6ab8f0, 0xbfe4ff]); s.fog = new THREE.Fog(0xbfe4ff, 160, 380);
    luces(s, { cielo: 0xe8f4ff, suelo: 0x8a7a60, amb: 1.25, sol: 0xfff1d6, int: 2.0, dir: [-50, 90, 80], sombra: 110 });
    const v = new Vox(); v.box(-110, -1, -60, 110, 0, 160, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.sand : P.tan);
    v.box(-40, 0, -40, 40, 70, -28, (x, y) => (y % 10 === 0) ? P.white : P.tan);
    for (let x = -36; x < 38; x += 9) for (let y = 56; y < 68; y += 10) v.box(x, y, -28, x + 5, y + 6, -27, P.navy);
    v.box(-27, 13, -28, 27, 54, -27, P.dbrown); v.box(-42, 70, -42, 42, 72, -26, P.brown);
    for (const x of [-34, 34]) { v.box(x, 0, -26, x + 4, 12, -22, P.white); }
    for (const [x, z] of [[-70, 10], [70, 20], [-66, 70], [64, 80]]) { v.box(x, 0, z, x + 2, 14, z + 2, P.dbrown); v.ball(x + 1, 17, z + 1, 6, P.green, .8); }
    s.add(v.build({ jit: .05 }));
    const CW = 50, CH = 38, CX = 0, CY = 33.5, CZ = -26.6; const cal = pantalla(CW, CH, 368, 280); cal.m.position.set(CX, CY, CZ); s.add(cal.m);
    const taco = actor('taco_calendario', .9); taco.position.set(-44, 9, -8); s.add(taco);
    const B = new Bloques(240), L = new Bloques(160, true); s.add(B.im, L.im); const c = cam(46);
    const gente = (t, mira) => { B.ini(); for (let i = 0; i < 12; i++) { const fase = (t * .05 + i * .083) % 1, x = mira ? -40 + i * 7 : -70 + ((i * 37 + fase * 140) % 140), z = mira ? 18 + (i % 3) * 6 : 10 + (i % 4) * 14;
        persona(B, x, 0, z - 14, ROPA[i % ROPA.length], { s: 1.7, pelo: PELO[i % 5] }); } B.fin(); };
    const caida = (k, col) => { const [x, y] = celdaCal(2026, 11, 6, CX, CY, CW, CH); L.ini(); if (k > 0) cifraB(L, '6', x, lerp(y + 60, y, k), CZ + 1.5, 1.05, col); L.fin(); };
    return { s, c, upd(t) { mesCal(cal, 2026, 11, { 6: '#e43b44' }); gente(t, false); caida(1, P.yellow); taco.rotation.y = Math.sin(t * .7) * .3; mira(c, [10, 30, 160], [10, 41, -26], .02); },
      acc: {
        // gancho: un 6 gigante cae del cielo y aterriza en la columna del domingo
        domingo(lt, dur, t) { const k = clamp((lt + .3) / 1.2, 0, 1), b = k < 1 ? k * k : 1; mesCal(cal, 2026, 11, k >= 1 ? { 6: '#e43b44' } : {}); caida(b, P.yellow); gente(t, k >= 1); taco.rotation.y = Math.sin(t * .7) * .3;
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(2, 12, q), 30, lerp(166, 156, q)], [10, 41, -26], .02); },
        // el 6 va saltando de columna, año tras año, y sale un interrogante
        pregunta(lt, dur, t) { const ys = [2024, 2025, 2026, 2027], y = ys[Math.floor(lt / .6) % 4]; mesCal(cal, y, 11, { 6: '#e43b44' }, { titulo: `DICIEMBRE ${y}` });
          const [x, yy] = celdaCal(y, 11, 6, CX, CY, CW, CH); L.ini(); cifraB(L, '6', x, yy + Math.abs(Math.sin(lt * Math.PI / .6)) * 3, CZ + 1.5, 1.05, P.yellow); interrB(L, 0, 58 + Math.sin(t * 3) * .6, -20, 1.6, P.yellow); L.fin();
          gente(t, true); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [12, 30, lerp(156, 150, q)], [10, 40, -26], .02); },
      } };
  },
  // —— Calendario 2: la Tierra da la vuelta al Sol dejando 365 cubos de colores (uno por día); luego forman 52 semanas y sobra uno ——
  anillo_dias: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x07060e); estrellas(s, 420, 320, -200);
    s.add(new THREE.AmbientLight(0x505070, 1.4)); const pl = new THREE.PointLight(0xfff1c0, 9000, 0, 1.6); pl.position.set(0, 4, 0); s.add(pl);
    const solv = new Vox(); solv.ball(0, 0, 0, 7, (x, y) => (y > 3 && x < -2) ? P.white : P.yellow); solv.luz(P.yellow, P.white); const sol = solv.build({ centrar: true }); sol.position.set(0, 4, 0); s.add(sol);
    const tierra = actor('tierra_dias', .85); s.add(tierra);
    const D = new Bloques(380, true); s.add(D.im); const c = cam(46); const R0 = 32;
    const colDia = i => { const d = (3 + i) % 7; return d === 6 ? P.red : d === 5 ? P.orange : [P.blue, P.cyan, P.lime, P.teal, P.navy][d]; };
    const enAnillo = i => { const a = i / 365 * Math.PI * 2 + Math.PI / 2; return [Math.cos(a) * R0, 4, -Math.sin(a) * R0 * .82]; };
    const enMuro = i => { if (i === 364) return [0, 33, 6]; const w = Math.floor(i / 7), d = i % 7, b = w < 26 ? 0 : 1; return [-17.5 + (w % 26) * 1.36, 24 - d * 1.36 - b * 11.5, 4]; };
    const pinta = (n, k, t) => { D.ini(); for (let i = 0; i < Math.min(365, n); i++) { const p = enAnillo(i), q = enMuro(i), kk = ss(clamp(k * 1.25 - (i / 365) * .25, 0, 1));
        const x = lerp(p[0], q[0], kk), y = lerp(p[1], q[1], kk) + Math.sin(kk * Math.PI) * 10, z = lerp(p[2], q[2], kk); const extra = i === 364 && k > .95;
        D.pon(x, y + (extra ? Math.abs(Math.sin(t * 4)) * 2 : 0), z, extra ? 2.2 : 1.1, extra ? 2.2 : 1.1, extra ? 2.2 : 1.1, extra ? P.yellow : colDia(i)); } D.fin(); };
    const orbita = u => { const a = u * Math.PI * 2 + Math.PI / 2; tierra.position.set(Math.cos(a) * R0, 4, -Math.sin(a) * R0 * .82); tierra.rotation.y = u * 40; };
    return { s, c, upd(t) { orbita(0); pinta(365, 0, t); sol.rotation.y = t * .2; mira(c, [0, 96, 140], [0, 0, 0], .1); },
      acc: {
        // la Tierra recorre su órbita y deja un cubo por día: el domingo en rojo
        anillo(lt, dur, t) { const u = clamp(lt / (dur * .92), 0, 1); orbita(u); pinta(Math.floor(u * 365), 0, t); sol.rotation.y = t * .2; const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-20, 10, q), lerp(100, 94, q), lerp(136, 142, q)], [0, 0, 0], .1); },
        // los 365 cubos vuelan y forman 52 columnas de 7; sobra uno que salta en amarillo
        sobra(lt, dur, t) { const k = clamp(lt / (dur * .7), 0, 1); orbita(1); tierra.visible = k < .2; pinta(365, k, t); sol.visible = k < .3; const q = ss(clamp(lt / (dur * .6), 0, 1));
          mira(c, [lerp(0, 2, q), lerp(96, 12, q), lerp(140, 118, q)], [lerp(0, 2, q), lerp(0, 10, q), 0], lerp(.1, -.04, q)); },
      } };
  },
  // —— Calendario 3: una fila de días por año; el taco con el 6 salta de columna en columna ——
  tira_anos: () => {
    const s = new THREE.Scene(); s.background = cielo([0x58b4ee, 0x9ad4f8, 0xdff2ff]); s.fog = new THREE.Fog(0xdff2ff, 120, 300);
    luces(s, { cielo: 0xf0f8ff, suelo: 0x5a8a40, amb: 1.3, sol: 0xfff3d8, int: 1.9, dir: [-40, 80, 60], sombra: 110 });
    const AN = [2025, 2026, 2027, 2028, 2029], zr = k => 30 - k * 20, xc = c => -20 + c * 5;
    const v = new Vox(); v.box(-80, -1, -120, 80, 0, 140, (x, y, z) => hsh(x >> 2, 1, z >> 2) > .5 ? P.lime : P.green);
    AN.forEach((a, k) => { for (let cc = 0; cc < 7; cc++) v.box(xc(cc) - 1, 0, zr(k) - 2, xc(cc) + 3, 1, zr(k) + 3, cc === 6 ? P.red : cc === 5 ? P.orange : P.white); v.box(-24, 0, zr(k) - 3, 24, 0.5 | 0, zr(k) + 4, P.sand); });
    s.add(v.build({ jit: .04 }));
    const et = AN.map((a, k) => { const p = pantalla(9, 4, 90, 40); p.m.position.set(-28, 4, zr(k)); rotular(p, [String(a)], a === 2028 ? '#181425' : '#ffffff', a === 2028 ? '#fee761' : '#3a4466', 26); s.add(p.m); return p; });
    const letras = pantalla(42, 4, 420, 40); letras.m.rotation.x = -Math.PI / 2; letras.m.position.set(-4, 1.1, zr(0) + 6.5); s.add(letras.m);
    { const { g, cv, tex } = letras; g.fillStyle = '#3a4466'; g.fillRect(0, 0, cv.width, cv.height); g.font = 'bold 28px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; DIAS_L.forEach((l, i) => { g.fillStyle = i === 6 ? '#e43b44' : '#ffffff'; g.fillText(l, (xc(i) + 1 + 4 + 21) / 42 * 420, 20); }); tex.needsUpdate = true; }
    const taco = actor('taco_calendario', .3); s.add(taco); const L = new Bloques(60, true); s.add(L.im); const c = cam(46);
    const COL = [5, 6, 0, 2, 3]; const pt = k => [xc(COL[k]) + 1, zr(k) + .5];
    const salto = (k0, k1, u, alto) => { const a = pt(k0), b = pt(k1), w = ss(u); taco.position.set(lerp(a[0], b[0], w), 5 + Math.sin(u * Math.PI) * alto, lerp(a[1], b[1], w)); taco.rotation.set(0, u * Math.PI * 2, 0); };
    const brillo = (k, cc, col) => { L.pon(xc(cc) + 1, 1.3, zr(k) + .5, 4.2, .4, 5.2, col); };
    const sigue = (z, x) => { mira(c, [-6, 74, z + 100], [-6, 2, z + 2], .02); et.forEach(p => p.m.lookAt(c.position.x, 4, c.position.z)); };
    return { s, c, upd(t) { salto(1, 1, 0, 0); L.ini(); L.fin(); sigue(zr(1), 0); },
      acc: {
        // 2025: sábado → 2026: domingo (un solo paso)
        avanza(lt, dur, t) { const u = clamp((lt - .8) / 1.4, 0, 1); salto(0, 1, u, 10); L.ini(); brillo(0, 5, P.yellow); if (u >= 1) brillo(1, 6, P.yellow); L.fin(); sigue(lerp(zr(0), zr(1), ss(u)), 0); },
        // 2027: lunes; y tras el bisiesto, 2028: miércoles (salta el martes, que parpadea)
        salta(lt, dur, t) { const u1 = clamp(lt / 1, 0, 1), u2 = clamp((lt - 1.3) / 1.4, 0, 1); if (u2 <= 0) salto(1, 2, u1, 8); else salto(2, 3, u2, 9);
          L.ini(); brillo(1, 6, P.yellow); if (u1 >= 1) brillo(2, 0, P.yellow); if (u2 > 0 && u2 < 1 && Math.floor(t * 8) % 2) brillo(3, 1, P.cyan); if (u2 >= 1) brillo(3, 2, P.yellow); L.fin();
          sigue(lerp(zr(1), zr(3), ss(clamp(lt / (dur * .8), 0, 1))), 0); },
      } };
  },
  // —— Calendario 4: dos calendarios de enero (2015 y 2026) se juntan y encajan; sube el de 2037 ——
  calendarios_gemelos: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x2a2240); s.fog = new THREE.Fog(0x2a2240, 140, 300);
    luces(s, { cielo: 0xfff0e0, suelo: 0x3a2a40, amb: 1.2, sol: 0xfff1d6, int: 1.7, dir: [20, 80, 90], sombra: 90 });
    const v = new Vox(); v.box(-90, -1, -40, 90, 0, 120, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dbrown : P.brown); v.box(-90, 0, -40, 90, 60, -36, (x, y) => y % 12 === 0 ? P.amber : P.plum);
    v.box(30, 0, 16, 42, 8, 28, P.silver); s.add(v.build({ jit: .05 }));
    const W0 = 20, H0 = 18; const mk = () => { const g = new THREE.Group(); const fv = new Vox(); fv.box(-11, -10, -1, 11, 10, 0, P.umber); g.add(fv.build({ jit: .02, centrar: true })); const p = pantalla(W0, H0, 280, 252); p.m.position.z = .6; g.add(p.m); s.add(g); return { g, p }; };
    const A = mk(), Bc = mk(), Cc = mk(); mesCal(A.p, 2015, 0, {}, { titulo: 'ENERO 2015' }); mesCal(Bc.p, 2026, 0, {}, { titulo: 'ENERO 2026' }); mesCal(Cc.p, 2037, 0, {}, { titulo: 'ENERO 2037' });
    const taco = actor('taco_calendario', .55); taco.position.set(36, 14, 22); s.add(taco);
    const F = new Bloques(40, true); s.add(F.im); const c = cam(46);
    const pinta = (k, k2, t, flash) => { A.g.position.set(lerp(-31, -19, k), 22, lerp(-20, -21, k)); Bc.g.position.set(lerp(-6, -19, k), 22, lerp(-20, -19.4, k)); Cc.g.position.set(4, lerp(-12, 22, k2), -20); Cc.g.visible = k2 > 0;
      mesCal(Bc.p, 2026, 0, flash ? Object.fromEntries(Array.from({ length: 31 }, (_, i) => [i + 1, '#63c74d'])) : {}, { titulo: 'ENERO 2026' }); taco.rotation.y = t * .6; F.ini(); F.fin(); };
    return { s, c, upd(t) { pinta(1, 1, t, false); mira(c, [0, 26, 100], [0, 24, -20], -.02); },
      acc: {
        gemelos(lt, dur, t) { const k = ss(clamp((lt - .4) / 1.6, 0, 1)), k2 = ss(clamp((lt - 2.6) / 1.6, 0, 1)); pinta(k, k2, t, k >= 1 && k2 < .5 && Math.floor(lt * 6) % 2 === 0); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-12, -4, q), 26, lerp(104, 100, q)], [lerp(-12, -4, q), 24, -20], -.02); },
        final(lt, dur, t) { pinta(1, 1, t, false); mira(c, [Math.sin(t * .3) * 8, 26, 100], [0, 24, -20], -.02); },
      } };
  },
});

// —— Puente de diciembre: chincheta, despertador y maleta ——
Object.assign(FAB, {
  chincheta: () => { const v = new Vox(); v.ball(0, 10, 0, 3.2, P.red); v.box(-.5 | 0, 0, 0, 1, 7, 1, P.silver); v.cyl(0, 0, 6, 7, 2.2, P.crimson);
    const g = v.build({ jit: .03 }); const w = new THREE.Group(); w.add(g); return w; },
  despertador: () => { const v = new Vox(); for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) { const r = Math.hypot(x, y); if (r <= 7.4) v.box(x, y + 9, -2, x + 1, y + 10, 3, r > 6.2 ? P.red : P.white); }
    for (let y = 0; y < 5; y++) v.set(0, 9 + y, 3, P.ink); for (let x = 0; x < 4; x++) v.set(x, 9, 3, P.ink); v.ball(-5, 17, 0, 2.2, P.amber); v.ball(5, 17, 0, 2.2, P.amber); v.box(-6, 0, 0, -4, 3, 1, P.ink); v.box(4, 0, 0, 6, 3, 1, P.ink);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.1, -.4, 0); const w = new THREE.Group(); w.add(g); return w; },
  maleta: () => { const v = new Vox(); v.box(-6, 0, -2, 6, 14, 3, (x, y) => (x === -3 || x === 3) ? P.amber : P.navy); v.box(-2, 14, 0, 2, 17, 1, P.ink); v.box(-1, 14, 0, 1, 16, 1, P.navy); v.box(-5, -2, 0, -3, 0, 1, P.ink); v.box(3, -2, 0, 5, 0, 1, P.ink);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.1, -.5, 0); const w = new THREE.Group(); w.add(g); return w; },
});
// comunidades autónomas aproximadas: cada cubo de tierra va a la capital más cercana (con peso para las pequeñas)
const CCAA = { gal: [-7.9, 42.75, 1], ast: [-5.9, 43.3, 1.5], can: [-4.0, 43.15, 1.9], pvs: [-2.6, 43.05, 1.7], nav: [-1.6, 42.75, 1.45], rio: [-2.45, 42.3, 2.2], ara: [-.7, 41.5, .95], cat: [1.4, 41.8, 1],
  cyl: [-4.6, 41.8, .9], mad: [-3.7, 40.45, 2.2], clm: [-3.0, 39.5, 1], val: [-.45, 39.5, 1.2], ext: [-6.15, 39.2, 1], and: [-4.6, 37.5, .85], mur: [-1.45, 38.0, 1.5] };
const FEST7 = ['and', 'ara', 'ast', 'can', 'cyl', 'ext', 'mad', 'mur', 'rio', 'mel'];
const ccaaDe = (lon, lat) => { let b = null, bd = 1e9; for (const k in CCAA) { const [x, y, w] = CCAA[k], d = Math.hypot((lon - x) * .78, lat - y) * w; if (d < bd) { bd = d; b = k; } } return b; };
Object.assign(FABE, {
  // —— Puente 1: mapa de España por comunidades; las que tienen festivo el lunes 7 se levantan en amarillo con una chincheta ——
  mapa_festivos: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b1a3a, 0x124e89, 0x2a7ac0]); s.fog = new THREE.Fog(0x124e89, 220, 420);
    luces(s, { cielo: 0xe0ecff, suelo: 0x124e89, amb: 1.35, sol: 0xfff1d6, int: 1.9, dir: [-40, 90, 70], sombra: 70 });
    const gx = lon => (lon + 3) * 3, gz = lat => (40.2 - lat) * 3;
    const v = new Vox(); v.box(-60, -2, -40, 60, -1, 70, (x, y, z) => hsh(x >> 1, 0, z >> 1) > .85 ? P.blue : P.navy); s.add(v.build({ jit: .05 }));
    const CEL = [];   // [x, z, región, borde]
    const reg = {}; for (let x = -22; x <= 22; x++) for (let z = -13; z <= 16; z++) { const lon = x / 3 - 3, lat = 40.2 - z / 3; if (enPol(lon, lat, ESP) && !enPol(lon, lat, POR)) reg[`${x},${z}`] = ccaaDe(lon, lat); }
    for (const k in reg) { const [x, z] = k.split(',').map(Number), r = reg[k]; const borde = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => reg[`${x + a},${z + b}`] && reg[`${x + a},${z + b}`] !== r); CEL.push([x, z, r, borde]); }
    ISLAS.forEach(([lo, la, rr], i) => { const can = i < 7, cx = can ? (lo + 18.3) * 3 - 21 : gx(lo), cz = can ? (29.4 - la) * 3 + 14 : gz(la), r = Math.max(1, rr * .75);
      for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if (Math.hypot(x - cx, z - cz) <= r) CEL.push([x, z, can ? 'cnr' : 'bal', false]); });
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) CEL.push([Math.round(gx(-2.94)) + a, Math.round(gz(35.29)) + b, 'mel', false]);
    CEL.push([Math.round(gx(-5.32)), Math.round(gz(35.89)), 'ceu', false]);
    const marco = new Vox(); for (let x = -23; x <= -2; x++) for (let z = 11; z <= 21; z++) if (x === -23 || x === -2 || z === 11 || z === 21) marco.set(x, 0, z, P.white); s.add(marco.build({ jit: 0 }));
    const BASEC = { gal: P.green, ast: P.lime, can: P.green, pvs: P.lime, nav: P.green, rio: P.dgreen, ara: P.lime, cat: P.green, cyl: P.lime, mad: P.dgreen, clm: P.green, val: P.lime, ext: P.green, and: P.lime, mur: P.dgreen, bal: P.lime, cnr: P.lime, mel: P.green, ceu: P.green };
    const CAP = { ...Object.fromEntries(Object.entries(CCAA).map(([k, [lo, la]]) => [k, [gx(lo), gz(la)]])), mel: [gx(-2.94) + 1, gz(35.29) + 1] };
    const pins = FEST7.map(() => { const m = actor('chincheta', .26); s.add(m); return m; });
    const B = new Bloques(900), Q = new Bloques(60, true); s.add(B.im, Q.im); const c = cam(46);
    // nivel[r]: 0 normal, 0..1 sube en amarillo; todo: 0..1 toda España en lima
    const pinta = (nivel, todo, t) => { B.ini(); CEL.forEach(([x, z, r, borde]) => { const k = nivel[r] || 0, w = clamp(todo * 1.6 - (x + 25) / 50 * .6, 0, 1); const h = 2 + k * 2.5 + w * 1.5;
        let col = BASEC[r]; if (k > .5) col = P.yellow; if (w > .5) col = k > .5 ? P.amber : P.yellow; if (borde) col = k > .5 || w > .5 ? P.orange : P.dslate;
        B.pon(x + .5, h / 2 - 1, z + .5, 1, h, 1, col); }); B.fin();
      FEST7.forEach((r, i) => { const k = nivel[r] || 0, [x, z] = CAP[r]; pins[i].visible = k > .05; pins[i].position.set(x + .5, 4.2 + 2.5 * k + (1 - ss(k)) * 18, z + .5); }); };
    const vista = (q) => mira(c, [lerp(1, 4, q), lerp(112, 108, q), lerp(64, 58, q)], [3, 0, 3], .1);
    const todos = k => Object.fromEntries(FEST7.map(r => [r, k]));
    return { s, c, upd(t) { pinta(todos(1), 0, t); Q.ini(); Q.fin(); vista(0); },
      acc: {
        // gancho: nueve comunidades (y Melilla) se levantan; el resto se queda abajo
        medio_mapa(lt, dur, t) { const n = {}; FEST7.forEach((r, i) => { n[r] = ss(clamp((lt + .4 - i * .18) / .5, 0, 1)); }); pinta(n, 0, t); Q.ini(); Q.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(1, 4, q), 112, lerp(70, 64, q)], [3, 0, 3], .03); },
        pregunta(lt, dur, t) { pinta(todos(1), 0, t); Q.ini(); interrB(Q, 0, 22 + Math.sin(t * 3) * .6, -4, 1.4, P.yellow); Q.fin(); mira(c, [4, 112, 64], [3, 0, 3], .03); },
        // una a una, al oír su nombre
        nueve(lt, dur, t) { const n = {}; FEST7.forEach((r, i) => { n[r] = ss(clamp((lt - .3 - i * dur * .085) / .45, 0, 1)); }); pinta(n, 0, t); Q.ini(); Q.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-2, 5, q), 110, lerp(60, 64, q)], [3, 0, 3], .1); },
        // el martes 8: se ilumina toda España, de oeste a este
        martes(lt, dur, t) { pinta(todos(1), clamp(lt / (dur * .7), 0, 1), t); Q.ini(); Q.fin(); vista(1); },
      } };
  },
  // —— Puente 2: despacho con un calendario de pared; el 6 cae en domingo y una mesa de 17 comunidades decide si lo pasa al lunes ——
  despacho_festivo: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x3a4466); s.fog = new THREE.Fog(0x3a4466, 150, 320);
    luces(s, { cielo: 0xfff4e0, suelo: 0x4a3a40, amb: 1.25, sol: 0xfff1d6, int: 1.6, dir: [30, 90, 80], sombra: 90 });
    const v = new Vox(); v.box(-80, -1, -40, 80, 0, 110, (x, y, z) => ((x >> 2) + (z >> 3)) & 1 ? P.tan : P.brown); v.box(-80, 0, -40, 80, 60, -34, (x, y) => y < 12 ? P.slate : P.sand);
    for (const x of [-60, 52]) { v.box(x, 18, -34, x + 10, 40, -33, P.cyan); v.box(x - 1, 17, -34, x + 11, 18, -32, P.white); }
    v.box(-30, 0, -6, 30, 9, 6, P.dbrown); v.box(-31, 9, -7, 31, 10, 7, P.brown);   // mesa larga
    s.add(v.build({ jit: .05 }));
    const CW = 34, CH = 28, CX = 0, CY = 30, CZ = -33.2; const cal = pantalla(CW, CH, 340, 280); cal.m.position.set(CX, CY, CZ); s.add(cal.m);
    const des = actor('despertador', .55); des.position.set(-22, 15, 0); s.add(des);
    const B = new Bloques(200), L = new Bloques(80, true); s.add(B.im, L.im); const c = cam(46);
    const SI = [0, 1, 2, 3, 5, 7, 9, 12, 14, 16];   // 10 de los 17 sitios dicen que sí (9 comunidades + Melilla)
    const mesa = (k, t) => { B.ini(); for (let i = 0; i < 18; i++) { const fila = i < 9 ? -1 : 1, x = -26 + (i % 9) * 6.5, z = fila * 12; persona(B, x, 0, z, ROPA[i % ROPA.length], { s: 1.55, ag: .35, pelo: PELO[i % 5] });
        if (SI.includes(i)) { const a = ss(clamp(k * 10 - SI.indexOf(i) * .8, 0, 1)); if (a > 0) { B.pon(x + 1.6, 6 + a * 4, z, .7, 3 + a * 2, .7, P.skin); B.pon(x + 1.6, 9.5 + a * 5, z, 2.2, 1.6, .3, P.yellow); } } } B.fin(); };
    return { s, c, upd(t) { mesCal(cal, 2026, 11, { 6: '#e43b44' }); mesa(0, t); des.rotation.z = 0; mira(c, [4, 56, 106], [0, 16, -10], .1); },
      acc: {
        // la hoja pasa de noviembre a diciembre y el 6 se marca en la columna del domingo
        domingo(lt, dur, t) { const pas = lt > .9; mesCal(cal, 2026, pas ? 11 : 10, pas && lt > 1.6 ? { 6: '#e43b44' } : {}); cal.m.rotation.x = lt < .9 ? -ss(clamp((lt - .4) / .5, 0, 1)) * 1.4 : -1.4 * (1 - ss(clamp((lt - .9) / .5, 0, 1)));
          mesa(0, t); des.rotation.z = Math.sin(t * 30) * .04; L.ini(); if (lt > 1.6) { const [x, y] = celdaCal(2026, 11, 6, CX, CY, CW, CH); interrB(L, x + 6, y + 6 + Math.sin(t * 3) * .4, CZ + 2, .55, P.yellow); } L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-4, 4, q), lerp(30, 28, q), lerp(80, 66, q)], [0, 28, -30], .03); },
        // en la mesa, 10 de los 18 sitios levantan la tarjeta: el festivo pasa del 6 al 7
        deciden(lt, dur, t) { const k = clamp(lt / (dur * .85), 0, 1); mesCal(cal, 2026, 11, k > .5 ? { 6: '#e43b44', 7: '#f77622' } : { 6: '#e43b44' }, { flecha: k > .5 ? [6, 7] : '' }); cal.m.rotation.x = 0; mesa(k, t);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(14, 4, q), 50, lerp(134, 128, q)], [0, 24, -12], .06); },
      } };
  },
  // —— Puente 3: andén al amanecer; el panel enciende sábado, domingo, lunes y martes, y la gente sube al tren con maletas ——
  estacion_puente: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a2050, 0x68386c, 0xf77622, 0xfeae34]); s.fog = new THREE.Fog(0xb06a60, 160, 360);
    luces(s, { cielo: 0xffe0c0, suelo: 0x4a3a50, amb: 1.2, sol: 0xffc890, int: 1.9, dir: [80, 40, 60], sombra: 110 });
    const v = new Vox(); v.box(-140, -2, -60, 140, -1, 140, P.dslate); v.box(-140, -1, -12, 140, 3, 14, (x, y, z) => z > 11 ? P.yellow : P.silver);   // andén
    for (const z of [-26, -20]) v.box(-140, -1, z, 140, 0, z + 1, P.steel); for (let x = -140; x < 140; x += 4) v.box(x, -1.5 | 0, -28, x + 2, -1, -17, P.dbrown);
    for (const x of [-50, 0, 50]) { v.box(x, 3, -2, x + 2, 26, 0, P.slate); } v.box(-70, 26, -12, 70, 28, 8, P.slate);
    s.add(v.build({ jit: .05 }));
    const tv = new Vox(); for (let k = 0; k < 3; k++) { const x0 = -60 + k * 34; tv.box(x0, 0, -5, x0 + 32, 14, 5, (x, y) => y === 5 ? P.red : (y > 7 && y < 12 && x % 4 !== 0) ? P.navy : P.white); for (const dx of [8, 22]) tv.box(x0 + dx, 1, 5, x0 + dx + 3, 12, 6, P.slate); }
    tv.box(42, 0, -5, 48, 12, 5, P.white); tv.box(46, 4, -5, 49, 11, 5, P.navy); const tren = tv.build({ jit: .03 }); s.add(tren);
    const pan = pantalla(46, 9, 460, 90); pan.m.position.set(0, 20, 8.2); s.add(pan.m);
    const D4 = ['SÁB 5', 'DOM 6', 'LUN 7', 'MAR 8']; const panel = n => { const k = Math.floor(n * 4); if (pan._k === k) return; pan._k = k; const { g, cv, tex } = pan; g.fillStyle = '#181425'; g.fillRect(0, 0, cv.width, cv.height); g.font = 'bold 30px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      D4.forEach((d, i) => { const on = i < n; g.fillStyle = on ? '#feae34' : '#3a4466'; g.fillRect(8 + i * 113, 12, 104, 66); g.fillStyle = on ? '#181425' : '#8b9bb4'; g.fillText(d, 60 + i * 113, 46); }); tex.needsUpdate = true; };
    const mal = [0, 1, 2, 3, 4, 5].map(() => { const m = actor('maleta', .32); s.add(m); return m; });
    const B = new Bloques(80), c = cam(46); s.add(B.im);
    const viajeros = (u, t) => { B.ini(); for (let i = 0; i < 6; i++) { const w = clamp(u * 1.4 - i * .08, 0, 1), x0 = -40 + i * 14, x = x0, z = lerp(12, 4, w), dentro = w >= 1; const vis = !dentro;
        if (vis) persona(B, x, 3, z, ROPA[(i + 2) % ROPA.length], { s: 1.7, pelo: PELO[i % 5] }); mal[i].visible = vis; mal[i].position.set(x + 3, 6, z + .5); } B.fin(); };
    return { s, c, upd(t) { panel(4); tren.position.x = 0; viajeros(0, t); mira(c, [6, 26, 122], [0, 18, 0], .1); },
      acc: {
        cuatro(lt, dur, t) { panel(clamp(lt / (dur * .7), 0, 1) * 4 + .01); tren.position.x = 0; viajeros(clamp((lt - 1) / (dur * .8), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(16, 4, q), 26, lerp(128, 120, q)], [0, 22, 0], .1); },
        final(lt, dur, t) { panel(4); viajeros(1, t); tren.position.x = ss(clamp(lt / (dur + 1), 0, 1)) * 160; mira(c, [4, 26, 120], [0, 22, 0], .1); },
      } };
  },
});

// —— Copa en Almendralejo: autobús de equipo, copa genérica y bufanda ——
Object.assign(FAB, {
  autobus: () => { const v = new Vox(); v.box(-14, 1, -4, 14, 10, 4, (x, y, z) => y > 5 && y < 9 && x > -12 && x < 12 ? P.ink : (y === 4 ? P.white : (y < 4 ? P.green : P.dgreen)));
    v.box(13, 2, -4, 14, 9, 4, P.ink); for (const x of [-9, 9]) { v.box(x - 2, 0, -5, x + 2, 3, -4, P.ink); v.box(x - 2, 0, 4, x + 2, 3, 5, P.ink); } v.box(14, 2, -3, 15, 3, -1, P.yellow); v.box(14, 2, 1, 15, 3, 3, P.yellow); v.luz(P.yellow);
    const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  copa_rey: () => { const v = new Vox(); v.cyl(0, 0, 0, 3, 6, P.umber); v.cyl(0, 0, 3, 5, 3, P.amber); v.cyl(0, 0, 5, 10, 1.5, P.amber);
    for (let y = 10; y < 22; y++) v.cyl(0, 0, y, y + 1, 3 + Math.sin((y - 10) / 12 * Math.PI) * 3.5, (x, yy, z) => (y > 18) ? P.yellow : P.amber); for (let y = 0; y < 6; y++) { v.set(-7 - (y > 0 && y < 5 ? 1 : 0), 13 + y, 0, P.yellow); v.set(7 + (y > 0 && y < 5 ? 1 : 0), 13 + y, 0, P.yellow); }
    v.cyl(0, 0, 22, 24, 4, P.yellow); v.ball(0, 26, 0, 2, P.yellow);
    const g = v.build({ jit: .04, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  bufanda: () => { const v = new Vox(); for (let x = -12; x <= 12; x++) v.box(x, Math.round(Math.sin(x / 4) * 1.5), 0, x + 1, Math.round(Math.sin(x / 4) * 1.5) + 3, 1, ((x + 20) >> 2) % 2 ? P.green : P.white);
    for (const x of [-13, 13]) for (let i = -1; i <= 1; i++) v.set(x, Math.round(Math.sin(x / 4) * 1.5) + 1 + i, 0, P.white);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.2, -.3, .15); const w = new THREE.Group(); w.add(g); return w; },
});
// estadio pequeño de bloques: césped con líneas, gradas a los cuatro lados y cuatro torres de focos
function estadioPeq(v, W2, D2, hg, colG) { v.box(-W2, -1, -D2, W2, 0, D2, (x, y, z) => (Math.abs(x) === W2 - 3 || Math.abs(z) === D2 - 3 || z === 0 || Math.abs(Math.hypot(x, z) - 6) < .5) && Math.abs(x) <= W2 - 3 && Math.abs(z) <= D2 - 3 ? P.white : (((z + D2) >> 2) & 1 ? P.green : P.lime));
  for (let k = 0; k < hg; k++) { const c2 = k % 2 ? colG : P.silver; v.box(-W2 - 1 - k * 2, k * 2, -D2 - 1 - k * 2, W2 + 1 + k * 2, k * 2 + 2, -D2 - k * 2, c2); v.box(-W2 - 1 - k * 2, k * 2, D2 + k * 2, W2 + 1 + k * 2, k * 2 + 2, D2 + 1 + k * 2, c2);
    v.box(-W2 - 1 - k * 2, k * 2, -D2 - k * 2, -W2 - k * 2, k * 2 + 2, D2 + k * 2, c2); v.box(W2 + k * 2, k * 2, -D2 - k * 2, W2 + 1 + k * 2, k * 2 + 2, D2 + k * 2, c2); }
  const o = hg * 2 + 3, T = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (W2 + o), z = sz * (D2 + o); v.box(x, 0, z, x + 1, 34, z + 1, P.steel); v.box(x - 3, 34, z - 1, x + 4, 37, z + 2, P.silver); T.push([x + .5, 35.5, z + .5]); } return T; }
Object.assign(FABE, {
  // —— Copa 1: el estadio de Almendralejo entre viñedos; llega el autobús verde y blanco ——
  almendralejo: () => {
    const s = new THREE.Scene(); s.background = cielo([0x4a90d8, 0x8ac4f0, 0xffe0b0]); s.fog = new THREE.Fog(0xffe8c8, 170, 400);
    luces(s, { cielo: 0xfff4e0, suelo: 0x8a6a40, amb: 1.25, sol: 0xffe2b0, int: 2.0, dir: [-70, 60, 50], sombra: 120 });
    const v = new Vox(); v.box(-150, -2, -140, 150, -1, 160, (x, y, z) => (z > 40 && z < 52) ? P.dslate : ((x % 6 === 0 || x % 6 === 1) && z % 3 !== 0 && Math.abs(x) > 50 ? P.dgreen : P.tan));
    for (let x = -150; x < 150; x += 8) v.box(x, -1, 45, x + 4, 0 | 0, 47, P.white);
    v.box(-150, -1, 40, 150, -1 + 1, 52, P.dslate);
    const ofs = new Vox(); const T = estadioPeq(ofs, 30, 20, 5, P.blue); ofs.box(-12, 0, 30, 12, 9, 34, P.white); ofs.box(-4, 0, 34, 4, 6, 35, P.navy);
    const est = ofs.build({ jit: .05 }); est.position.set(0, -1, -10); s.add(v.build({ jit: .05 }), est);
    const cart = pantalla(22, 4, 220, 40); cart.m.position.set(0, 12, 25.1); s.add(cart.m); rotular(cart, ['ESTADIO'], '#ffffff', '#124e89', 24);
    const bus = actor('autobus', 1.15); s.add(bus); const L = new Bloques(60, true), B = new Bloques(140); s.add(L.im, B.im); const c = cam(46);
    const fans = (t) => { B.ini(); for (let i = 0; i < 16; i++) { const x = -50 + i * 6.5, z = 30 + (i % 3) * 3, verde = i % 4 === 0; persona(B, x, -1, z, verde ? P.green : P.blue, { s: 1.6, pelo: PELO[i % 5] });
        B.pon(x, 7.2 + Math.abs(Math.sin(t * 4 + i)) * .8, z + .9, 3.4, .8, .4, verde ? P.white : P.cyan); } B.fin(); };
    const busEn = (x) => { bus.position.set(x, 5.8, 46); bus.rotation.y = 0; };
    return { s, c, upd(t) { busEn(16); fans(t); L.ini(); L.fin(); mira(c, [-36, 66, 170], [8, 6, 10], .1); },
      acc: {
        llegada(lt, dur, t) { const k = ss(clamp((lt + .6) / (dur * .85), 0, 1)); busEn(lerp(110, 16, k)); fans(t); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-20, -36, q), lerp(62, 66, q), lerp(164, 170, q)], [lerp(26, 8, q), 6, 12], .1); },
        pregunta(lt, dur, t) { busEn(16); fans(t); L.ini(); interrB(L, 0, 30 + Math.sin(t * 3) * .8, -8, 2, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-36, -26, q), 66, lerp(170, 162, q)], [6, 8, 4], .1); },
      } };
  },
  // —— Copa 2: la escalera de categorías; un solo partido y el grande baja a jugar a casa del pequeño ——
  pizarra_copa: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x193c3e); s.fog = new THREE.Fog(0x193c3e, 150, 320);
    luces(s, { cielo: 0xeaffff, suelo: 0x262b44, amb: 1.3, sol: 0xfff1d6, int: 1.8, dir: [-30, 90, 80], sombra: 80 });
    const v = new Vox(); v.box(-90, -1, -50, 90, 0, 120, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dslate : P.slate); v.box(-90, 0, -50, 90, 70, -44, P.teal);
    const ESC = [[24, -30], [17, -18], [10, -6], [3, 6]]; ESC.forEach(([h, z], i) => v.box(-34, 0, z - 6, 4, h, z + 6, i % 2 ? P.silver : P.white));
    v.box(14, 0, 0, 34, 6, 14, P.sand); v.box(14, 6, 0, 34, 7, 14, P.lime); v.box(13, 0, -1, 15, 9, 15, P.blue); v.box(33, 0, -1, 35, 9, 15, P.blue);   // campo pequeño (casa del modesto)
    s.add(v.build({ jit: .05 }));
    const et = pantalla(14, 4, 160, 40); et.m.position.set(-15, 31, -37); s.add(et.m); rotular(et, ['PRIMERA'], '#181425', '#fee761', 24);
    const pz = pantalla(56, 20, 448, 160); pz.m.position.set(0, 48, -43.4); s.add(pz.m);
    const piz = (n) => { const k = n; if (pz._k === k) return; pz._k = k; const { g, cv, tex } = pz; g.fillStyle = '#265c42'; g.fillRect(0, 0, cv.width, cv.height); g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(6, 6, cv.width - 12, cv.height - 12);
      g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      if (n === 0) { g.fillText('IDA  +  VUELTA', cv.width / 2, cv.height / 2); } else { g.globalAlpha = .4; g.fillText('IDA  +  VUELTA', cv.width / 2, 52); g.globalAlpha = 1; g.strokeStyle = '#e43b44'; g.lineWidth = 7; g.beginPath(); g.moveTo(60, 52); g.lineTo(cv.width - 60, 52); g.stroke(); g.fillStyle = '#fee761'; g.fillText('PARTIDO ÚNICO', cv.width / 2, 115); }
      tex.needsUpdate = true; };
    const casa = pantalla(14, 3.5, 140, 35); casa.m.position.set(24, 13, 7); s.add(casa.m);
    const B = new Bloques(120), L = new Bloques(60, true); s.add(B.im, L.im); const c = cam(46);
    const ficha = (x, y, z, cA, cB) => { for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= 10) B.pon(x + a, y + .8, z + b, 1, 1.6, 1, (a + 4) % 2 ? cA : cB); };
    const balon = (x, y, z) => { B.pon(x, y, z, 2, 2, 2, P.white); B.pon(x + .4, y + .4, z + 1.01, .7, .7, .1, P.ink); B.pon(x - .5, y - .3, z + 1.01, .6, .6, .1, P.ink); };
    const pinta = (u, luz, t) => { B.ini(); const top = [-15, 24, -30], dst = [24, 7, 7]; const x = lerp(top[0], dst[0], ss(u)), z = lerp(top[2], dst[2], ss(u)), y = lerp(top[1], dst[1], u) + Math.sin(u * Math.PI) * 14;
      ficha(x, y, z, P.green, P.white); ficha(-15, 10, -6, P.blue, P.navy); B.fin(); rotular(casa, [luz ? 'EN CASA' : ''], '#181425', luz ? '#fee761' : '#3a4466', 22); casa.m.visible = luz; };
    return { s, c, upd(t) { piz(1); pinta(0, false, t); L.ini(); L.fin(); mira(c, [10, 56, 150], [0, 26, -12], .05); },
      acc: {
        // en la pizarra se tacha la vuelta: solo hay un partido; un balón bota sobre la mesa
        unico(lt, dur, t) { piz(lt > 1.2 ? 1 : 0); pinta(0, false, t); L.ini(); L.fin(); B.ini(); ficha(-15, 24, -30, P.green, P.white); ficha(-15, 10, -6, P.blue, P.navy); balon(24, 8 + Math.abs(Math.sin(t * 4)) * 6, 7); B.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 8, q), lerp(52, 56, q), lerp(150, 154, q)], [0, lerp(30, 26, q), -14], .05); },
        // la ficha verde baja la escalera y va al campo pequeño, que se ilumina «EN CASA»
        regla(lt, dur, t) { const u = clamp((lt - .5) / (dur * .7), 0, 1); piz(1); pinta(u, u > .95, t); L.ini(); if (u > .95) for (let i = 0; i < 4; i++) L.pon(14 + i * 6.5, 10 + Math.sin(t * 6 + i) * .5, 0, 1.5, 1.5, 1.5, P.yellow); L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(8, 12, q), lerp(56, 52, q), lerp(158, 172, q)], [lerp(0, 4, q), 22, -10], .05); },
      } };
  },
  // —— Copa 3: el estadio de noche; se encienden los focos a las nueve y, al subir la cámara, salen otros 27 estadios encendidos ——
  estadio_almendralejo: () => {
    const s = new THREE.Scene(); const NOC = 0x0b0f24; s.background = new THREE.Color(NOC); s.fog = new THREE.Fog(NOC, 200, 520); estrellas(s, 180, 300, 30);
    const hemi = new THREE.HemisphereLight(0x9fb4e8, 0x202030, .5); s.add(hemi); const sp = new THREE.DirectionalLight(0xfff8e8, .2); sp.position.set(0, 120, 60); sp.castShadow = true; Object.assign(sp.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80, far: 400 }); s.add(sp);
    const v = new Vox(); v.box(-260, -2, -260, 260, -1, 200, (x, y, z) => hsh(x >> 3, 2, z >> 3) > .5 ? 0x1a2a20 : 0x14201a); s.add(v.build({ jit: .05 }));
    const ev = new Vox(); const T = estadioPeq(ev, 30, 20, 5, P.blue); s.add(ev.build({ jit: .05 }));
    const conos = T.map(([x, y, z]) => { const m = conoLuz(0xfff4c0, 40, 14); m.position.set(x, y, z); m.lookAt(0, 0, 0); m.rotateX(-Math.PI / 2); m.visible = false; s.add(m); return m; });
    const focos = new Bloques(8, true); s.add(focos.im);
    const sb = pantalla(16, 6, 160, 60); sb.m.position.set(0, 18, -33); s.add(sb.m); rotular(sb, ['21:00'], '#fee761', '#181425', 40);
    const B = new Bloques(600), L = new Bloques(200, true); s.add(B.im, L.im); const c = cam(46);
    const OTROS = Array.from({ length: 27 }, (_, i) => { const a = hsh(i, 5, 1) * Math.PI * 2, r = 70 + hsh(i, 6, 2) * 100; return [Math.cos(a) * r, Math.sin(a) * r * .7 - 60]; });
    const grada = (t, k) => { B.ini(); for (let i = 0; i < 220; i++) { const lado = i % 4, j = Math.floor(i / 4), fila = j % 4, p = (j >> 2) / 14; const verde = lado === 1 && p > .3 && p < .7;
        let x, z, y = fila * 2 + 2.5; if (lado < 2) { x = lerp(-28, 28, p); z = (lado ? 1 : -1) * (21.5 + fila * 2); } else { z = lerp(-18, 18, p); x = (lado === 2 ? -1 : 1) * (31.5 + fila * 2); }
        B.pon(x, y + (k > .5 ? Math.abs(Math.sin(t * 5 + i)) * .5 : 0), z, 1.2, 1.6, 1.2, verde ? (i % 2 ? P.green : P.white) : (i % 2 ? P.blue : P.navy)); } B.fin(); };
    const enciende = (n, t) => { focos.ini(); T.forEach(([x, y, z], i) => { const on = i < n; conos[i].visible = on; focos.pon(x, y, z, 7.2, 3.2, 3.2, on ? P.white : P.dslate); }); focos.fin(); const k = n / 4; hemi.intensity = .5 + k * 1.1; sp.intensity = .2 + k * 1.6; };
    const otros = (n, t) => { L.ini(); OTROS.forEach(([x, z], i) => { if (i >= n) return; for (let a = 0; a < 16; a++) { const w = a / 16 * Math.PI * 2; L.pon(x + Math.cos(w) * 8, 1.5, z + Math.sin(w) * 5.5, 2.4, 3, 2.4, P.yellow); } L.pon(x, .4, z, 11, .6, 7, P.lime); L.pon(x, 6, z, .8, 10, .8, P.white); }); L.fin(); };
    return { s, c, upd(t) { enciende(4, t); grada(t, 1); otros(0, t); mira(c, [0, 46, 92], [0, 4, 0], .06); },
      acc: {
        gran_noche(lt, dur, t) { enciende(Math.min(4, Math.floor((lt + .2) / .6)), t); grada(t, lt > 2.4 ? 1 : 0); otros(0, t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-26, 10, q), lerp(40, 46, q), lerp(90, 88, q)], [0, 6, 0], .06); },
        veintiocho(lt, dur, t) { enciende(4, t); grada(t, 1); const q = ss(clamp(lt / (dur * .6), 0, 1)); otros(Math.floor(clamp((lt - .6) / (dur * .7), 0, 1) * 27), t); mira(c, [0, lerp(46, 200, q), lerp(92, 170, q)], [0, 0, lerp(0, -30, q)], .06); },
      } };
  },
  // —— Copa 4: la sala de la Copa; la copa en su pedestal y el cuadro de dieciseisavos con 28 huecos y 4 dorados ——
  vestuario_copa: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x181425); s.fog = new THREE.Fog(0x181425, 150, 320);
    luces(s, { cielo: 0xfff0d0, suelo: 0x2a2030, amb: 1.0, sol: 0xfff1d6, int: 1.8, dir: [0, 90, 70], sombra: 80 });
    const v = new Vox(); v.box(-90, -1, -40, 90, 0, 110, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.umber : P.dbrown); v.box(-90, 0, -40, 90, 70, -34, P.plum);
    v.cyl(0, 6, 0, 8, 7, P.silver); v.cyl(0, 6, 8, 9, 8, P.white); s.add(v.build({ jit: .05 }));
    const copa = actor('copa_rey', 1); copa.position.set(0, 21, 6); s.add(copa);
    const buf = actor('bufanda', .8); buf.position.set(30, 10, 10); s.add(buf);
    const cu = pantalla(56, 21, 560, 208); cu.m.position.set(0, 41, -33.3); s.add(cu.m);
    const cuadro = (n, k4) => { const key = `${n}|${k4}`; if (cu._k === key) return; cu._k = key; const { g, cv, tex } = cu; g.fillStyle = '#181425'; g.fillRect(0, 0, cv.width, cv.height);
      g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText('DIECISEISAVOS', cv.width / 2, 22);
      for (let i = 0; i < 32; i++) { const x = 18 + (i % 16) * 33, y = 54 + Math.floor(i / 16) * 76, oro = i % 8 === 7; g.fillStyle = oro ? (k4 ? '#fee761' : '#3a4466') : (i - Math.floor(i / 8) < n ? '#0099db' : '#3a4466'); g.fillRect(x, y, 26, 62); } tex.needsUpdate = true; };
    const L = new Bloques(120, true), B = new Bloques(40); s.add(L.im, B.im); const c = cam(46);
    const SC = [[P.red, P.white], [P.blue, P.white], [P.navy, P.red], [P.white, P.blue]];
    const cuatro = (k, t) => { B.ini(); SC.forEach(([a, b], i) => { const x = -28 + i * 10 + (i > 1 ? 26 : 0), y = 8 + Math.sin(t * 2 + i) * .5 + k * 4; B.pon(x, y, 12, 5, 6, 1, a); B.pon(x, y - 1, 12.6, 3, 2, .3, b); if (k > .5) B.pon(x, y + 3.6, 12, 3, 1.2, 1, P.yellow); }); B.fin(); };
    return { s, c, upd(t) { cuadro(28, true); copa.rotation.y = t * .5; cuatro(1, t); L.ini(); L.fin(); mira(c, [0, 34, 124], [0, 30, -10], .04); },
      acc: {
        // el cuadro se llena con los 28 ganadores y, al final, se encienden los cuatro huecos dorados de la Supercopa
        supercopa(lt, dur, t) { const n = Math.floor(clamp(lt / (dur * .6), 0, 1) * 28), k4 = lt > dur * .7; cuadro(n, k4); copa.rotation.y = t * .5; cuatro(k4 ? 1 : 0, t); L.ini(); L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 4, q), 34, lerp(128, 120, q)], [0, 30, -12], .04); },
        final(lt, dur, t) { cuadro(28, true); copa.rotation.y = t * .5; cuatro(1, t); L.ini(); L.fin(); mira(c, [Math.sin(t * .3) * 8, 34, 120], [0, 30, -10], .04); },
      } };
  },
});

// ———————————————————— 02/12/2026: granizo en verano, huelga docente en Madrid y «Vengadores: Doomsday» ————————————————————
// —— Granizo: piedra de granizo partida (capas), avioneta antigranizo y parra ——
Object.assign(FAB, {
  piedra_granizo: () => { const v = new Vox(); v.ball(0, 0, 0, 9, (x, y, z) => (Math.floor(Math.hypot(x, y, z) / 1.7) % 2) ? P.white : 0x9fd6ee);
    for (const k of [...v.m.keys()]) { if (+k.split(',')[2] > 0) v.m.delete(k); }
    const g = v.build({ jit: .04, centrar: true }); g.rotation.set(.2, -.45, 0); const w = new THREE.Group(); w.add(g); return w; },
  avioneta: () => { const v = new Vox();
    for (let x = -11; x <= 10; x++) { const r = x > 6 ? 2 - (x - 6) * .35 : x < -5 ? 2 - (-5 - x) * .2 : 2; for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if (y * y + z * z <= r * r + .5) v.set(x, y, z, y === 0 ? P.red : P.white); }
    v.box(4, 1, -1, 7, 3, 2, P.navy); v.box(-1, 0, -14, 3, 1, 15, P.white); for (const z of [-6, 6]) { v.box(0, -2, z - 1, 6, 1, z + 2, P.silver); v.box(6, -2, z - 2, 7, 2, z + 3, P.ink); }
    for (const z of [-13, 13]) v.box(0, -1, z, 3, 0, z + 1, P.orange); v.box(-12, 0, -5, -9, 1, 6, P.white); for (let y = 1; y < 6; y++) v.box(-12, y, 0, -9 + (y > 3 ? -1 : 0), y + 1, 1, P.red);
    v.luz(P.orange); const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  parra: () => { const v = new Vox(); v.box(0, 0, 0, 1, 7, 1, P.dbrown); v.box(-6, 7, 0, 7, 8, 1, P.dbrown);
    v.ball(0, 10, 0, 5, (x, y, z) => hsh(x, y, z) > .7 ? P.lime : P.green, .7); for (const [x, z] of [[-3, 3], [2, 4], [4, -2]]) { v.ball(x, 6, z, 1.4, P.plum); v.set(x, 4, z, P.plum); }
    const g = v.build({ jit: .06, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
});
// granizo cayendo: cubos blancos que rebotan en el suelo
function granizoB(B, x0, x1, z0, z1, y1, t, n, v = 55, s = .8) { for (let i = 0; i < n; i++) { const x = x0 + hsh(i, 21, 1) * (x1 - x0), z = z0 + hsh(i, 22, 2) * (z1 - z0);
  const u = (t * v * (.85 + hsh(i, 23, 3) * .3) + hsh(i, 24, 4) * (y1 + 6)) % (y1 + 6); let y = y1 - u; if (y < .5) y = .5 + Math.abs(Math.sin((-y) * .5)) * 2.5; B.pon(x, y, z, s, s, s, i % 5 ? P.white : 0xcfefff); } }
Object.assign(FABE, {
  // —— Granizo 1: viñedo de Mendoza con los Andes detrás; la tormenta tapa el sol y cae granizo que blanquea el suelo ——
  vinedo_granizo: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x5a6a88); s.fog = new THREE.Fog(0x6a7890, 150, 380);
    const d = luces(s, { cielo: 0xd8e6ff, suelo: 0x6a5a40, amb: 1.05, sol: 0xfff0d0, int: 1.3, dir: [-60, 80, 50], sombra: 110 });
    const v = new Vox(); v.box(-170, -2, -160, 170, 0, 200, (x, y, z) => P.tan);
    for (const [cx, w, h] of [[-120, 70, 70], [-50, 60, 58], [20, 80, 88], [95, 60, 64], [160, 60, 52]]) for (let y = 0; y < h; y++) { const r = (1 - y / h) * w / 2; v.box(Math.round(cx - r), y, -160, Math.round(cx + r), y + 1, -152, y > h * .7 ? P.white : (y > h * .4 ? P.steel : P.slate)); }
    for (let x = -70; x <= 70; x += 12) { v.box(x, 0, -90, x + 3, 6, 70, (xx, y, z) => y < 2 ? P.dbrown : (hsh(xx, y, z) > .85 ? P.plum : (hsh(xx, z, y) > .5 ? P.green : P.dgreen))); for (let z = -90; z < 70; z += 16) v.box(x + 1, 0, z, x + 2, 8, z + 1, P.umber); }
    s.add(v.build({ jit: .06 }));
    const par = [[-18, 8, 78], [20, 8, 84]].map(([x, y, z]) => { const m = actor('parra', 1.15); m.position.set(x, y, z); s.add(m); return m; });
    const sol = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1a0 })); sol.position.set(60, 120, -140); s.add(sol);
    const N = new Bloques(60), G = new Bloques(900, true), A = new Bloques(1400), L = new Bloques(60, true); s.add(N.im, G.im, A.im, L.im); const c = cam(46);
    const tiempo = (nub, gr, acum, t) => { const k = nub; s.background.setHex(0x8ac4f0).lerp(new THREE.Color(0x3e4660), k); s.fog.color.copy(s.background); d.intensity = lerp(2.2, .9, k); sol.position.y = 120 - k * 30;
      N.ini(); for (let i = 0; i < 6; i++) nubarron(N, lerp(-200, -120 + i * 50, ss(clamp(k * 1.2 - i * .05, 0, 1))), 92 + (i % 2) * 8, -60 - (i % 3) * 20, 34, colLerp(0xffffff, 0x4a5068, k), i, colLerp(0xdddddd, 0x262b44, k)); N.fin();
      G.ini(); if (gr > 0) granizoB(G, -60, 60, -40, 72, 70, t, Math.round(900 * gr)); G.fin();
      A.ini(); const na = Math.round(1400 * acum); for (let i = 0; i < na; i++) { const x = -70 + hsh(i, 31, 1) * 140, z = -60 + hsh(i, 32, 2) * 170; A.pon(x, .3, z, 1.4, .6, 1.4, i % 3 ? P.white : 0xdff4ff); } A.fin();
      par.forEach((m, i) => m.rotation.z = Math.sin(t * 3 + i) * .04 * gr); };
    return { s, c, upd(t) { tiempo(1, 1, .5, t); L.ini(); L.fin(); mira(c, [0, 26, 120], [0, 16, 10], .1); },
      acc: {
        granizada(lt, dur, t) { tiempo(1, 1, clamp(.15 + lt / dur * .55, 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-12, 8, q), lerp(28, 22, q), lerp(126, 112, q)], [0, lerp(18, 14, q), 10], .1); },
        pregunta(lt, dur, t) { tiempo(1, 1, .7, t); L.ini(); interrB(L, -6, 26 + Math.sin(t * 3) * .8, 30, 1.5, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(8, 0, q), 22, lerp(112, 100, q)], [0, 22, 0], .08); },
      } };
  },
  // —— Granizo 2: la nube de tormenta en corte, con la escala de altura: el aire sube, arriba hace -20, la piedra da vueltas y crece ——
  torre_tormenta: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a2a5a, 0x3a5a9a, 0x8ac4f0, 0xffd8a0]); s.fog = new THREE.Fog(0x8aa8d0, 200, 420);
    luces(s, { cielo: 0xeaf2ff, suelo: 0x8a6a40, amb: 1.25, sol: 0xffeed0, int: 1.7, dir: [-50, 80, 90], sombra: 130 });
    const v = new Vox(); v.box(-140, -2, -120, 140, 0, 200, (x, y, z) => (Math.abs(x) < 26 && z < 30) ? P.orange : (((x >> 3) + (z >> 3)) & 1 ? P.tan : P.sand));
    for (let x = -60; x <= 60; x += 12) if (Math.abs(x) > 20) v.box(x, 0, -10, x + 3, 5, 20, P.green);
    // la nube (solo la mitad de atrás: se ve por dentro)
    for (let y = 22; y < 104; y++) { const top = y >= 90, r = (top ? 40 - (y - 90) * 1.4 : 22 + Math.sin((y - 22) / 68 * Math.PI) * 8 + (y < 30 ? (30 - y) * .6 : 0)) + (hsh(y, 3, 9) - .5) * 3;
      for (let x = -Math.round(r); x <= r; x++) { const dz = Math.round(Math.sqrt(Math.max(0, r * r - x * x)) * .45) + 2; const col = y < 34 ? P.slate : (y > 80 ? P.white : P.silver);
        const z1 = -Math.floor(hsh(x >> 2, y >> 2, 5) * 3); v.box(x, y, -dz, x + 1, y + 1, z1, (xx, yy, zz) => zz === z1 - 1 ? (y < 34 ? P.dslate : y > 80 ? 0xdfefff : P.steel) : col); } }
    // escala de altura a la izquierda: 10 unidades = 1 km, del rojo (calor) al azul (frío)
    for (let y = 0; y < 104; y++) v.set(-62, y, 6, colLerp(0xe43b44, 0x2ce8f5, (y - 10) / 70).getHex()); for (let y = 0; y <= 100; y += 10) v.box(-64, y, 6, -60, y + 1, 7, P.white);
    s.add(v.build({ jit: .05 }));
    const et = [0, 5, 10].map(k => { const p2 = pantalla(12, 4, 120, 40); p2.m.position.set(-72, k * 10 + 1, 6.5); rotular(p2, [`${k} KM`], '#ffffff', '#262b44', 26); s.add(p2.m); return p2; });
    const pie = actor('piedra_granizo', .22); s.add(pie);
    const U = new Bloques(260, true), D = new Bloques(200, true), F = new Bloques(160, true); s.add(U.im, D.im, F.im); const c = cam(46);
    // corriente ascendente: rayas que suben por el centro, naranjas abajo y blancas arriba
    const sube = (t, k) => { U.ini(); for (let i = 0; i < 220 * k; i++) { const x = -12 + hsh(i, 41, 1) * 24, z = 3 + hsh(i, 42, 2) * 6, y = (t * 34 * (.8 + hsh(i, 43, 3) * .4) + hsh(i, 44, 4) * 95) % 95;
      U.pon(x + Math.sin(y * .1 + i) * 1.5, y, z, .35, 3.2, .35, colLerp(0xf77622, 0xffffff, clamp(y / 60, 0, 1))); } U.fin(); };
    // gotas que suben y se congelan; giran en el bucle de la nube
    const gotas = (t, k) => { D.ini(); for (let i = 0; i < 180 * k; i++) { const a = t * .9 + hsh(i, 51, 1) * 6.28, rx = 10 + hsh(i, 52, 2) * 12, ry = 14 + hsh(i, 53, 3) * 8, cy = 70;
      const x = Math.cos(a) * rx * (i % 2 ? 1 : -1), y = cy + Math.sin(a) * ry; D.pon(x, y, 5 + hsh(i, 54, 4) * 4, 1.3, 1.3, 1.3, y > 64 ? P.white : P.cyan); } D.fin(); };
    const frio = (k, t) => { F.ini(); for (let i = 0; i < 150 * k; i++) { const x = -48 + hsh(i, 61, 1) * 96, y = 84 + hsh(i, 62, 2) * 18; F.pon(x, y + Math.sin(t * 2 + i) * .4, 2 + hsh(i, 63, 3) * 6, 1, 1, 1, i % 2 ? 0xdff4ff : P.cyan); } F.fin(); };
    // la piedra: bucle (sube por el centro, sale de lado, baja y vuelve a entrar)
    const bucle = (u) => { const a = u * 6.28; return [Math.sin(a) * 13, 66 + Math.cos(a) * 16, 9]; };
    const piedra = (u, sc, rot) => { const [x, y, z] = bucle(u); pie.position.set(x, y, z); pie.scale.setScalar(sc); pie.rotation.y = rot; };
    return { s, c, upd(t) { sube(t, 1); gotas(t, 0); frio(0, t); piedra(t * .2, .22, t); pie.visible = false; mira(c, [0, 52, 150], [0, 52, 0], .08); },
      acc: {
        sube_aire(lt, dur, t) { sube(t, 1); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, 0, q), lerp(14, 56, q), lerp(70, 185, q)], [0, lerp(12, 56, q), 0], .06); },
        frio_arriba(lt, dur, t) { sube(t, 1); frio(clamp(lt / 1.2, 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-16, -6, q), lerp(98, 102, q), lerp(140, 124, q)], [lerp(-16, -6, q), 98, 0], .08); },
        sostiene(lt, dur, t) { sube(t, 1); frio(1, t); gotas(t, clamp(lt / 1, 0, 1)); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(6, 0, q), 70, lerp(100, 92, q)], [0, 66, 0], .1); },
        capas(lt, dur, t) { sube(t, .7); frio(1, t); gotas(t, .6); pie.visible = true; const u = lt / dur * 1.6; piedra(u, lerp(.18, .6, ss(clamp(lt / dur, 0, 1))), -.3 + Math.sin(t) * .3);
          const [x, y] = bucle(u); mira(c, [x * .6, y + 4, 52], [x * .8, y + 1, 0], .1); },
        cae(lt, dur, t) { sube(t, .25); frio(1, t); gotas(t, .3); pie.visible = true; const k = clamp(lt / (dur * .8), 0, 1), y0 = 50, y = lerp(y0, 3.5, k * k); pie.position.set(13, y, 9); pie.scale.setScalar(.6); pie.rotation.y = t * 3;
          mira(c, [lerp(10, 22, k), lerp(46, 22, k), lerp(70, 86, k)], [12, lerp(48, 12, k), 0], .1); },
      } };
  },
  // —— Granizo 3: aeródromo del sur de Mendoza; una avioneta vuela bajo la tormenta soltando bengalas de yoduro de plata ——
  pista_antigranizo: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a3050, 0x4a5870, 0x8a98a8, 0xd8c8a0]); s.fog = new THREE.Fog(0x8a90a0, 170, 400);
    luces(s, { cielo: 0xe0e8ff, suelo: 0x7a6a50, amb: 1.2, sol: 0xfff0d8, int: 1.6, dir: [-60, 80, 60], sombra: 130 });
    const v = new Vox(); v.box(-180, -2, -160, 180, 0, 220, (x, y, z) => (((x >> 4) + (z >> 4)) & 1) ? P.tan : (z > 40 ? P.green : P.sand));
    v.box(-150, 0, 50, 150, 1, 66, (x, y, z) => (z === 57 && x % 10 < 5) ? P.white : P.dslate); v.box(-90, 0, 0, -50, 14, 30, P.silver); v.box(-92, 14, -2, -48, 16, 32, P.slate); v.box(-82, 0, 30, -58, 11, 31, P.ink);
    for (let x = 30; x < 140; x += 14) v.box(x, 0, -30, x + 4, 7, 40, (xx, y, z) => hsh(xx, y, z) > .5 ? P.green : P.dgreen);
    s.add(v.build({ jit: .05 }));
    const av = actor('avioneta', 1), av2 = actor('avioneta', 1); s.add(av, av2); pose(av2, -40, 3.5, 22, -.4, 0, 0);
    const N = new Bloques(90), Fl = new Bloques(240, true); s.add(N.im, Fl.im); const c = cam(46);
    const nube = (t) => { N.ini(); for (let i = 0; i < 9; i++) nubarron(N, -120 + i * 30, 72 + (i % 3) * 6, -20 - (i % 2) * 30, 30, 0x5a6988, i, 0x3a4466); N.fin(); };
    const P0 = (u) => [lerp(-110, 110, u), 40 + Math.sin(u * 6) * 2, 10 + Math.sin(u * 3) * 10];
    const vuela = (u, t, k) => { const [x, y, z] = P0(u), [x2, , z2] = P0(u + .01); pose(av, x, y, z, Math.atan2(-(z2 - z), x2 - x), 0, Math.sin(t * 1.5) * .08);
      Fl.ini(); for (let j = 1; j < 120 * k; j++) { const uu = u - j * .004; if (uu < 0) break; const [a, b, cc] = P0(uu), sz = hsh(j, 71, 1) > .5 ? 1 : .7; for (const dz of [-13, 13]) Fl.pon(a - 1 + Math.sin(j) * .5, b - 1 + j * .12, cc + dz * .9, sz, sz, sz, j % 3 ? P.amber : P.yellow); } Fl.fin(); return [x, y, z]; };
    return { s, c, upd(t) { nube(t); vuela(.5, t, 1); mira(c, [0, 34, 120], [0, 36, 0], .1); },
      acc: {
        siembra(lt, dur, t) { nube(t); const u = lerp(.08, .75, lt / dur), [x, y, z] = vuela(u, t, 1); mira(c, [x - 30, y - 6, z + 82], [x - 8, y + 4, z], .08); },
        final(lt, dur, t) { nube(t); const u = lerp(.75, 1, clamp(lt / (dur + 2), 0, 1)), [x, y, z] = vuela(u, t, 1); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(x - 30, x - 40, q), lerp(34, 44, q), lerp(z + 82, z + 150, q)], [lerp(x - 8, x + 8, q), 36, 0], .08); },
      } };
  },
});

// —— Huelga docente: camiseta verde, pupitre y pancarta ——
Object.assign(FAB, {
  camiseta_verde: () => { const v = new Vox(); v.box(-5, 0, 0, 5, 12, 1, P.green); v.box(-9, 7, 0, -5, 12, 1, P.green); v.box(5, 7, 0, 9, 12, 1, P.green);
    v.box(-2, 11, 0, 2, 12, 1, P.white); v.del(-1, 11, 0); v.del(0, 11, 0); for (const [x, y] of [[-3, 6], [-2, 6], [-1, 6], [0, 6], [1, 6], [2, 6], [-3, 4], [-1, 4], [1, 4], [3, 4]]) v.set(x, y, 1, P.white);
    const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  pupitre: () => { const v = new Vox(); v.box(-4, 6, -3, 4, 7, 3, P.tan); for (const x of [-4, 3]) for (const z of [-3, 2]) v.box(x, 0, z, x + 1, 6, z + 1, P.steel);
    v.box(-3, 4, 4, 3, 5, 8, P.blue); v.box(-3, 5, 7, 3, 10, 8, P.blue); for (const x of [-3, 2]) v.box(x, 0, 4, x + 1, 4, 5, P.steel); v.box(-3, 0, 7, -2, 4, 8, P.steel); v.box(2, 0, 7, 3, 4, 8, P.steel);
    const g = v.build({ jit: .04, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  pancarta: () => { const v = new Vox(); for (const x of [-11, 11]) v.box(x, 0, 0, x + 1, 20, 1, P.dbrown); v.box(-10, 11, 0, 11, 19, 1, (x, y) => (y === 11 || y === 18 || x === -10 || x === 10) ? P.white : P.green);
    for (let x = -7; x <= 7; x += 2) { v.box(x, 14, 1, x + 1, 16, 2, P.white); } const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
});
Object.assign(FABE, {
  // —— Huelga 1: el colegio público, el contador de semanas en la verja y los docentes de verde con pancartas ——
  patio_huelga: () => {
    const s = new THREE.Scene(); s.background = cielo([0x4a90d8, 0x8ac4f0, 0xdff0ff]); s.fog = new THREE.Fog(0xcfe4f8, 170, 380);
    luces(s, { cielo: 0xf0f6ff, suelo: 0x6a6a70, amb: 1.25, sol: 0xfff2dc, int: 1.9, dir: [-60, 80, 70], sombra: 110 });
    const v = new Vox(); v.box(-160, -2, -120, 160, 0, 200, (x, y, z) => z > 20 && z < 60 ? P.slate : (((x >> 2) + (z >> 2)) & 1 ? P.silver : P.steel));
    v.box(-64, 0, -46, 64, 34, -34, (x, y, z) => (y % 9 === 0) ? P.sand : P.brown);
    for (let y = 3; y < 33; y += 9) for (let x = -58; x < 58; x += 8) if (!(Math.abs(x) < 6 && y < 10)) v.box(x, y, -34, x + 5, y + 5, -33, P.cyan);
    v.box(-5, 0, -34, 5, 9, -33, P.dbrown); v.box(-66, 34, -48, 66, 36, -32, P.slate);
    for (let x = -60; x <= 60; x += 2) v.box(x, 0, -12, x + 1, 7, -11, P.white); v.box(-60, 7, -12, 61, 8, -11, P.white);
    for (const x of [-90, 90]) { v.box(x, 0, -20, x + 2, 16, -18, P.dbrown); v.ball(x + 1, 20, -19, 6, P.green); }
    s.add(v.build({ jit: .05 }));
    const let1 = pantalla(40, 5, 400, 50); let1.m.position.set(0, 30, -32.9); rotular(let1, ['COLEGIO PÚBLICO'], '#ffffff', '#124e89', 34); s.add(let1.m);
    const pan = [-16, 2, 20].map(x => { const m = actor('pancarta', 1.1); m.position.set(x, 11, 14); s.add(m); return m; });
    const B = new Bloques(220), L = new Bloques(260, true); s.add(B.im, L.im); const c = cam(46);
    const gente = (k, t) => { B.ini(); for (let i = 0; i < 30; i++) { const fila = i % 3, x0 = -42 + (i / 3 | 0) * 9 + fila * 3, z = 14 + fila * 7, x = x0 + (1 - k) * 120, bob = Math.abs(Math.sin(t * 5 + i)) * .5 * (k < 1 ? 1 : .3);
        persona(B, x, bob, z, i % 7 === 3 ? P.lime : P.green, { s: 1.6, pelo: PELO[i % 5] }); } B.fin(); pan.forEach((m, j) => { m.position.x = -16 + j * 18 + (1 - k) * 120; m.position.y = 4 + Math.sin(t * 3 + j) * .4; m.position.z = 18; }); };
    const semanas = (n, t) => { L.ini(); for (let i = 0; i < 8; i++) { const x = -22.4 + i * 6.4, on = i < n; L.pon(x, 12, -10.2, 5.6, 7, 1, on ? P.green : P.slate); if (on || i === Math.floor(n)) cifraB(L, String(i + 1), x, 12, -9.5, .95, on ? P.white : P.steel); } return L; };
    return { s, c, upd(t) { gente(1, t); semanas(8, t); L.fin(); mira(c, [0, 24, 112], [0, 16, -6], .1); },
      acc: {
        huelga(lt, dur, t) { gente(ss(clamp((lt + .6) / (dur * .8), 0, 1)), t); semanas(Math.min(8, 1 + lt / (dur * .7) * 7.99), t); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, 4, q), lerp(46, 40, q), lerp(116, 108, q)], [0, 12, -10], .06); },
        pregunta(lt, dur, t) { gente(1, t); semanas(8, t); interrB(L, 0, 22 + Math.sin(t * 3) * .6, 4, 1.3, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(4, 10, q), lerp(40, 38, q), lerp(108, 100, q)], [0, 12, -10], .06); },
      } };
  },
  // —— Huelga 2: el aula; dos rejillas de horas en la pizarra (sobran 2 y 3), pupitres que se vacían y monedas en la mesa ——
  aula_horas: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0xf2e8d0); s.fog = new THREE.Fog(0xf2e8d0, 170, 320);
    luces(s, { cielo: 0xfff8ec, suelo: 0x8a7050, amb: 1.35, sol: 0xfff2dc, int: 1.6, dir: [-80, 90, 60], sombra: 90 });
    const v = new Vox(); v.box(-60, -2, -44, 60, 0, 120, (x, y, z) => ((x + z) >> 2) & 1 ? P.tan : P.sand); v.box(-60, 0, -46, 60, 50, -44, P.sand); v.box(-62, 0, -46, -60, 50, 120, P.sand);
    for (let z = -30; z < 90; z += 22) v.box(-62, 14, z, -60, 34, z + 14, P.cyan); v.box(-40, 10, -44, 40, 38, -43, P.dgreen); v.box(-41, 9, -44, 41, 10, -41, P.dbrown);
    v.box(28, 0, -32, 46, 8, -22, P.brown); s.add(v.build({ jit: .04 }));
    const des = []; for (let f = 0; f < 5; f++) for (let k = 0; k < 6; k++) { const m = actor('pupitre', .9); m.position.set(-35 + k * 14, 4.6, -6 + f * 14); s.add(m); des.push(m); }
    const et = [['SECUNDARIA', -13.4], ['PRIMARIA', 12.6]].map(([n, x]) => { const p2 = pantalla(16, 3, 200, 38); p2.m.position.set(x, 12.5, -42.8); rotular(p2, [n], '#ffffff', '#265c42', 26); s.add(p2.m); return p2; });
    const H = new Bloques(60, true), B = new Bloques(200), M = new Bloques(160); s.add(H.im, B.im, M.im); const c = cam(46);
    const rejilla = (k, t) => { H.ini(); for (const [x0, n, quita, col] of [[-21, 19, 2, P.amber], [5, 25, 3, P.cyan]]) for (let i = 0; i < n; i++) { const fila = i / 5 | 0, colm = i % 5, sale = i >= n - quita;
        let x = x0 + colm * 3.8, y = 31 - fila * 3.8, z = -42.5; if (sale) { const u = clamp(k * 1.5 - (i - (n - quita)) * .15, 0, 1); x -= u * u * 70; y += Math.sin(u * 3) * 8; z += u * 30; if (u >= 1) continue; }
        H.pon(x, y, z, 3.1, 3.1, 1.2, sale && k > 0 ? (Math.sin(t * 20) > 0 ? P.red : col) : col); } H.fin(); };
    const alumnos = (k, t) => { B.ini(); for (let i = 0; i < 30; i++) { const m = des[i], sale = i % 2 === 1, u = sale ? clamp(k * 1.6 - (i / 30) * .6, 0, 1) : 0; if (u >= 1) continue;
        const x = lerp(m.position.x, 52, u), z = lerp(m.position.z + 4, 100, u * u); persona(B, x, u > 0 ? 0 : 1, z, ROPA[i % ROPA.length], { s: 1.3, ag: u > 0 ? 0 : .5, pelo: PELO[i % 5] }); } B.fin(); };
    const dinero = (k, t) => { M.ini(); const n = Math.round(24 * k); for (let i = 0; i < n; i++) monedaB(M, 32 + (i % 2) * 6 + (i % 4 > 1 ? 0 : 0), 8.5 + (i >> 1) * .55, -27 + (i % 4 > 1 ? 3 : -2), P.amber, 1.1); M.fin(); };
    return { s, c, upd(t) { rejilla(1, t); alumnos(0, t); dinero(0, t); mira(c, [0, 24, 62], [0, 22, -42], .02); },
      acc: {
        horas(lt, dur, t) { rejilla(clamp((lt - .8) / (dur * .6), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-6, 2, q), 24, lerp(66, 58, q)], [0, 22, -42], .02); },
        ratios(lt, dur, t) { rejilla(1, t); alumnos(clamp((lt - .3) / (dur * .85), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 0, q), lerp(78, 84, q), lerp(96, 104, q)], [6, 0, 14], .06); },
        sueldo(lt, dur, t) { rejilla(1, t); alumnos(1, t); dinero(clamp((lt - .2) / (dur * .6), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, 20, q), 24, lerp(18, 10, q)], [36, 10, -26], .1); },
      } };
  },
  // —— Huelga 3: la Consejería; escalera de 6 tramos de 6 años con monedas, y la Mesa Sectorial con el 3 de diciembre ——
  consejeria: () => {
    const s = new THREE.Scene(); s.background = cielo([0x4a90d8, 0x8ac4f0, 0xe8f4ff]); s.fog = new THREE.Fog(0xd8e8f8, 180, 400);
    luces(s, { cielo: 0xf0f6ff, suelo: 0x707070, amb: 1.25, sol: 0xfff2dc, int: 1.9, dir: [-60, 90, 70], sombra: 130 });
    const v = new Vox(); v.box(-170, -2, -140, 200, 0, 200, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.silver : P.steel);
    v.box(-70, 0, -80, 70, 36, -64, P.sand); for (let x = -60; x <= 60; x += 10) v.box(x - 2, 0, -64, x + 2, 32, -60, P.white); v.box(-72, 32, -66, 72, 36, -58, P.white);
    for (let y = 36; y < 48; y++) { const r = 72 - (y - 36) * 6; v.box(-r, y, -66, r, y + 1, -60, P.white); } v.box(-6, 0, -64, 6, 14, -63, P.dbrown);
    for (let i = 0; i < 6; i++) v.box(-36 + i * 12, 0, -10, -24 + i * 12, (i + 1) * 4, 10, i % 2 ? P.silver : P.white);
    v.box(70, 0, -8, 110, 7, 8, P.brown); for (let x = 74; x < 108; x += 7) { v.box(x, 0, -14, x + 4, 5, -10, P.navy); v.box(x, 5, -14, x + 4, 10, -13, P.navy); v.box(x, 0, 10, x + 4, 5, 14, P.navy); v.box(x, 5, 13, x + 4, 10, 14, P.navy); }
    v.box(58, 0, 18, 66, 12, 26, P.cyan); v.box(58, 12, 18, 66, 13, 26, P.slate); s.add(v.build({ jit: .04 }));
    const tr = [0, 1, 2, 3, 4, 5].map(i => { const p2 = pantalla(8, 3, 120, 44); p2.m.position.set(-30 + i * 12, (i + 1) * 4 - 2, 10.1); rotular(p2, ['6 AÑOS'], '#181425', '#feae34', 26); s.add(p2.m); return p2; });
    const tot = pantalla(18, 5, 260, 70); tot.m.position.set(30, 34, 0); s.add(tot.m); rotular(tot, ['36 AÑOS'], '#ffffff', '#a22633', 46);
    const cal = pantalla(20, 20, 280, 280); cal.m.position.set(92, 17, -14); s.add(cal.m); mesCal(cal, 2026, 11, { 3: '#e43b44' }, { titulo: 'DICIEMBRE' });
    const M = new Bloques(200), B = new Bloques(40), S = new Bloques(40, true); s.add(M.im, B.im, S.im); const c = cam(46);
    const sube = (k, t) => { const paso = Math.min(5.999, k * 6), i = Math.floor(paso), f = paso - i, x = -30 + i * 12 + (f < .5 ? 0 : (f - .5) * 2 * 12) * (i < 5 ? 1 : 0), y = (i + 1) * 4 + (f > .5 && i < 5 ? Math.sin((f - .5) * 2 * Math.PI) * 3 + (f - .5) * 2 * 4 : 0);
      B.ini(); persona(B, Math.min(x, 30), y, 0, P.green, { s: 1.6, pelo: P.dbrown }); B.fin(); M.ini(); for (let j = 0; j <= Math.min(5, i); j++) for (let m = 0; m < (j + 1) * 2; m++) monedaB(M, -26 + j * 12, (j + 1) * 4 + .5 + m * .6, -4, P.amber, .9); M.fin();
      tot.m.visible = k > .97; tr.forEach((p2, j) => p2.m.visible = j <= i); };
    const sobres = (t, k) => { S.ini(); for (let i = 0; i < 8 * k; i++) { const u = (t * .7 + i / 8) % 1; S.pon(62, 30 - u * 18, 22, 3, 2, .3, P.white); } S.fin(); };
    return { s, c, upd(t) { sube(1, t); sobres(t, 0); tot.m.visible = false; cal.m.visible = true; mira(c, [0, 30, 110], [0, 16, 0], .1); },
      acc: {
        oferta(lt, dur, t) { sube(clamp(lt / (dur * .9), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 10, q), lerp(22, 30, q), lerp(90, 104, q)], [lerp(-14, 6, q), 14, 0], .06); },
        mesa(lt, dur, t) { sube(1, t); tot.m.visible = false; sobres(t, 1); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(60, 84, q), lerp(36, 30, q), lerp(100, 90, q)], [84, 14, 0], .1); },
      } };
  },
  // —— Huelga 4: Vallecas; se estampan camisetas verdes, se tienden en la calle y la gente sale con ellas (2007) ——
  vallecas_verde: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a78c8, 0x8ac4f0, 0xffe8c0]); s.fog = new THREE.Fog(0xf0e0c8, 170, 380);
    luces(s, { cielo: 0xfff4e0, suelo: 0x6a5a50, amb: 1.25, sol: 0xffe8c8, int: 1.9, dir: [-70, 70, 60], sombra: 120 });
    const v = new Vox(); v.box(-170, -2, -120, 170, 0, 220, (x, y, z) => (z > -22 && z < 40) ? P.slate : P.silver);
    pisos(v, -90, -60, 40, 40, P.brown); pisos(v, -46, -60, 36, 48, P.dbrown); pisos(v, 12, -60, 40, 44, P.brown); pisos(v, 58, -60, 36, 36, P.dbrown);
    for (const x of [-34, 34]) v.box(x, 0, -14, x + 1, 24, -13, P.steel); v.box(-34, 23, -14, 35, 24, -13, P.ink);
    v.box(-56, 0, 4, -40, 8, 14, P.brown); s.add(v.build({ jit: .05 }));
    const cam6 = [0, 1, 2, 3, 4, 5].map(i => { const m = actor('camiseta_verde', .9); s.add(m); return m; });
    const B = new Bloques(260), L = new Bloques(120, true); s.add(B.im, L.im); const c = cam(46);
    const tender = (n, t) => cam6.forEach((m, i) => { const on = i < n, p = clamp(n - i, 0, 1); m.visible = on; m.position.set(-27 + i * 11, 17.5 + Math.sin(t * 2 + i) * .3, -13); m.rotation.set(0, Math.sin(t * 1.5 + i) * .25, Math.sin(t * 2 + i) * .06); m.scale.setScalar(.9 * ss(p)); });
    const mural = () => { L.ini(); cifraB(L, '2007', -24, 31, -51, 1.4, P.green); };
    const prensa = (t, k) => { B.ini(); const y = 9 + Math.max(0, Math.sin(t * 5)) * 4; B.pon(-48, y, 9, 12, 1, 8, P.dslate); B.pon(-48, 8.2, 9, 9, .4, 6, k > .5 ? P.green : P.white); };
    const marcha = (k, t, n = 40) => { for (let i = 0; i < n; i++) { const x = -40 + (i % 8) * 10 + (i / 8 | 0) % 2 * 4, z = 30 - k * 40 + (i / 8 | 0) * 6; persona(B, x, Math.abs(Math.sin(t * 5 + i)) * .4, z, i % 9 === 4 ? P.lime : P.green, { s: 1.6, pelo: PELO[i % 5] }); } };
    return { s, c, upd(t) { tender(6, t); mural(); L.fin(); prensa(t, 1); B.fin(); mira(c, [0, 26, 110], [0, 20, -10], .1); },
      acc: {
        camiseta(lt, dur, t) { const n = clamp(lt / (dur * .75), 0, 1) * 6; tender(n, t); mural(); L.fin(); prensa(t, (n % 1)); B.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, 0, q), lerp(22, 26, q), lerp(80, 104, q)], [lerp(-30, 0, q), lerp(14, 20, q), -10], .1); },
        final(lt, dur, t) { tender(6, t); mural(); L.fin(); prensa(t, 1); marcha(clamp(lt / (dur + 1), 0, 1), t); B.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [0, lerp(26, 34, q), lerp(110, 130, q)], [0, 18, -4], .1); },
      } };
  },
});

// —— Doomsday: proyector con dos rollos, rollo de película y butaca de cine (genéricos, sin marcas ni personajes) ——
function rolloVox(v, cx, cy, z0, r, col) { for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) { const d = Math.hypot(x, y); if (d > r + .3) continue; let hueco = false;
  for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; if (Math.hypot(x - Math.cos(a) * r * .55, y - Math.sin(a) * r * .55) < r * .2) hueco = true; } if (!hueco) v.box(cx + x, cy + y, z0, cx + x + 1, cy + y + 1, z0 + 1, d < r * .18 ? P.ink : col); } }
Object.assign(FAB, {
  proyector: () => { const w = new THREE.Group(), v = new Vox(); v.box(-8, 0, -4, 8, 10, 4, P.dslate); v.box(-7, 10, -1, 7, 12, 1, P.slate); v.cyl(0, 0, 0, 1, 1, P.ink);
    for (let x = 8; x < 13; x++) for (let y = 2; y < 8; y++) for (let z = -3; z < 3; z++) if ((y - 4.5) ** 2 + (z + .5) ** 2 < 7.5) v.set(x, y, z, x === 12 ? 0xfff6c0 : P.ink);
    v.box(-6, 12, 0, -5, 16, 1, P.steel); v.box(5, 12, 0, 6, 16, 1, P.steel); v.luz(0xfff6c0); w.add(v.build({ jit: .04 }));
    for (const [n, x] of [['rollo1', -5.5], ['rollo2', 5.5]]) { const r = new Vox(); rolloVox(r, 0, 0, 0, 6, P.silver); r.box(-4, -4, 1, 4, 4, 2, P.dbrown); const g = r.build({ jit: .03 }); g.position.set(-.5, -.5, -.5); const h = new THREE.Group(); h.add(g); h.position.set(x, 21, 1.5); h.name = n; w.add(h); }
    return centra(w); },
  rollo_pelicula: () => { const v = new Vox(); rolloVox(v, 0, 0, 0, 9, P.silver); rolloVox(v, 0, 0, 3, 9, P.silver); for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) { const d = Math.hypot(x, y); if (d < 7 && d > 2) v.box(x, y, 1, x + 1, y + 1, 3, P.umber); }
    const g = v.build({ jit: .04, centrar: true }); g.rotation.set(.2, -.4, 0); const w = new THREE.Group(); w.add(g); return w; },
  butaca: () => { const v = new Vox(); v.box(-3, 3, -3, 3, 5, 3, P.crimson); v.box(-3, 5, 2, 3, 13, 4, P.red); v.box(-4, 0, -3, -3, 8, 4, P.umber); v.box(3, 0, -3, 4, 8, 4, P.umber); v.box(-3, 0, 0, 3, 3, 1, P.ink);
    const g = v.build({ jit: .04, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
});
// pantalla de cine: cielo abstracto que cambia (sin personajes) o una interrogación
function cineP(P2, t, modo) { const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height; const gr = g.createLinearGradient(0, 0, W2, H2);
  gr.addColorStop(0, `hsl(${(260 + Math.sin(t * .7) * 30) | 0},60%,${25 + Math.sin(t) * 6 | 0}%)`); gr.addColorStop(1, `hsl(${(170 + Math.cos(t * .5) * 30) | 0},60%,35%)`); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
  g.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { const x = (hsh(i, 1, 9) * W2 + t * 12 * (1 + hsh(i, 2, 9))) % W2, y = hsh(i, 3, 9) * H2; g.fillRect(x | 0, y | 0, 2, 2); }
  g.fillStyle = '#feae34'; g.beginPath(); g.arc(W2 * .7 + Math.sin(t * .4) * 20, H2 * .55, H2 * .22, 0, 7); g.fill();
  if (modo === '?') { g.fillStyle = 'rgba(24,20,37,.55)'; g.fillRect(0, 0, W2, H2); g.font = `bold ${H2 * .8 | 0}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fee761'; g.fillText('?', W2 / 2, H2 / 2); }
  tex.needsUpdate = true; }
Object.assign(FABE, {
  // —— Doomsday 1: sala de cine a oscuras; el proyector gira sus rollos y el reloj de la pared corre hasta las 2:30 ——
  cabina_proyeccion: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x120e1c); s.fog = new THREE.Fog(0x120e1c, 160, 300);
    luces(s, { cielo: 0x8a80c0, suelo: 0x262b44, amb: .9, sol: 0xc8c0ff, int: .8, dir: [20, 80, 60], sombra: 110 });
    const v = new Vox(); for (let r = 0; r < 8; r++) v.box(-50, -2, -70 + r * 12, 50, r * 2, -58 + r * 12, P.umber); v.box(-50, -2, 26, 50, 18, 120, P.ink);
    v.box(-52, 0, -104, 52, 64, -102, P.night); v.box(-54, 0, -104, -50, 64, 120, P.night); v.box(50, 0, -104, 54, 64, 120, P.night);
    s.add(v.build({ jit: .04 }));
    const scr = pantalla(50, 24, 304, 146); scr.m.position.set(4, 33, -101); s.add(scr.m);
    for (let r = 0; r < 7; r++) for (let k = 0; k < 8; k++) { const m = actor('butaca', .95); m.position.set(-35 + k * 10, r * 2 + 4, -64 + r * 12); s.add(m); }
    const pro = actor('proyector', .8); pro.position.set(-11, 31, 40); pro.rotation.y = Math.PI * .32; s.add(pro); const r1 = pro.getObjectByName('rollo1'), r2 = pro.getObjectByName('rollo2');
    const haz = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 30, 134, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c0, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide }));
    haz.rotation.x = Math.PI / 2; haz.position.set(-3, 30, -30); s.add(haz);
    const rel = pantalla(13, 13, 160, 160); rel.m.position.set(-34, 36, -101); s.add(rel.m);
    const dig = pantalla(14, 4, 200, 60); dig.m.position.set(-34, 26.5, -101); s.add(dig.m);
    const B = new Bloques(200); s.add(B.im); const c = cam(46);
    const publico = () => { B.ini(); for (let i = 0; i < 36; i++) { const r = i % 6, k = (i * 7) % 8; persona(B, -35 + k * 10, r * 2 + 2, -64 + r * 12 + 1, ROPA[i % ROPA.length], { s: 1.1, ag: .5, pelo: PELO[i % 5] }); } B.fin(); };
    const corre = (h, t) => { relojP(rel, h); const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); rotular(dig, [`${hh}:${String(mm).padStart(2, '0')} H`], '#feae34', '#181425', 40); r1.rotation.z = -t * 3; r2.rotation.z = -t * 3; };
    return { s, c, upd(t) { publico(); cineP(scr, t, ''); corre(2.5, t); mira(c, [-12, 52, 112], [-10, 30, -60], 0); },
      acc: {
        proyecta(lt, dur, t) { cineP(scr, t, ''); corre(2.5 * ss(clamp((lt + .5) / (dur * .9), 0, 1)), t * 4); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-16, -10, q), 52, lerp(118, 110, q)], [lerp(-12, -8, q), 30, -60], 0); },
        pregunta(lt, dur, t) { cineP(scr, t, '?'); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 2, q), lerp(52, 40, q), lerp(110, 30, q)], [lerp(-8, 3, q), lerp(30, 33, q), -100], 0); },
      } };
  },
  // —— Doomsday 2: la carrera de duración; cinco torres de rollos (1 cm = 1 minuto por encima de 120) ——
  carrera_rollos: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0a0814, 0x1a1430, 0x3a2a5a]); s.fog = new THREE.Fog(0x1a1430, 200, 380);
    luces(s, { cielo: 0xc8c0ff, suelo: 0x262b44, amb: 1.1, sol: 0xfff0d8, int: 1.8, dir: [-40, 90, 80], sombra: 110 });
    const v = new Vox(); v.box(-140, -2, -120, 140, 0, 200, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.night : P.dslate); v.box(-40, 0, -8, 40, 1, 10, P.slate); s.add(v.build({ jit: .04 }));
    const PEL = [['ENDGAME', 181], ['WAKANDA F.', 161], ['ETERNALS', 156], ['DOOMSDAY', 150], ['INFINITY W.', 149]];
    const pl = PEL.map(([n, m], i) => { const p2 = pantalla(11, 4.4, 220, 88); p2.m.position.set(-26 + i * 13, 3.4, 7.2); rotular(p2, [n, `${m} MIN`], i === 3 ? '#181425' : '#ffffff', i === 3 ? '#feae34' : '#3a4466', 26); s.add(p2.m); return p2; });
    const vol = [0, 1, 2].map(i => { const m = actor('rollo_pelicula', .5); s.add(m); return m; });
    const B = new Bloques(1400), L = new Bloques(120, true); s.add(B.im, L.im); const c = cam(46);
    const torres = (k, t, brilla) => { B.ini(); PEL.forEach(([n, m], i) => { const h = (m - 120) * ss(clamp(k * 1.3 - i * .08, 0, 1)), x = -26 + i * 13, col = i === 3 ? P.amber : P.silver;
        for (let y = 0; y < h; y += 2) { const top = y + 2 >= h, c2 = (y / 2) % 2 ? P.umber : col, cc = (brilla && i === 3 && top) ? (Math.sin(t * 12) > 0 ? P.red : P.yellow) : c2, w = (y / 2) % 2 ? 7 : 8.6;
          for (const ry of [0, Math.PI / 4, Math.PI / 2, -Math.PI / 4]) B.pon(x, 1 + y + .9, 0, w, 1.8, w * .42, cc, ry); } }); B.fin();
      vol.forEach((m, j) => { const a = t * .5 + j * 2.1; m.position.set(Math.cos(a) * 60, 40 + j * 10 + Math.sin(t + j) * 2, -30 + Math.sin(a) * 20); m.rotation.y = t * .8 + j; }); };
    return { s, c, upd(t) { torres(1, t, false); L.ini(); L.fin(); mira(c, [0, 40, 140], [0, 30, 0], .08); },
      acc: {
        endgame(lt, dur, t) { torres(clamp(lt / (dur * .7), 0, 1), t, false); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, -10, q), lerp(14, 50, q), lerp(110, 120, q)], [lerp(-6, -22, q), lerp(16, 46, q), 0], .08); },
        infinity(lt, dur, t) { torres(1, t, lt > .6); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(30, 22, q), lerp(42, 38, q), lerp(80, 62, q)], [19.5, 26, 0], .1); },
        cuarta(lt, dur, t) { torres(1, t, false); L.ini(); if (lt > .5) cifraB(L, '4', 13, 42 + Math.sin(t * 3) * .6, 0, 2.2, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(22, 4, q), lerp(38, 44, q), lerp(70, 148, q)], [lerp(16, 0, q), 30, 0], .08); },
      } };
  },
  // —— Doomsday 3: la fachada del cine de noche; el 17 de diciembre, cola para entrar; y un 2027 sin estrenos de Marvel hasta diciembre ——
  cartelera_vacia: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0a0814, 0x1a1a3a, 0x3a2a5a]); s.fog = new THREE.Fog(0x1a1a3a, 200, 380);
    luces(s, { cielo: 0xa8a0e0, suelo: 0x262b44, amb: 1.05, sol: 0xffd8a0, int: 1.4, dir: [40, 80, 90], sombra: 120 });
    const v = new Vox(); v.box(-160, -2, -120, 160, 0, 200, (x, y, z) => z > 20 ? P.slate : (((x >> 2) + (z >> 2)) & 1 ? P.steel : P.silver));
    v.box(-50, 0, -40, 50, 46, -26, P.plum); v.box(-52, 26, -26, 52, 36, -18, P.ink); v.box(-12, 0, -26, 12, 16, -25, P.ink); v.box(-10, 1, -25, 10, 15, -24, 0xfff1c0);
    v.box(54, 0, -40, 140, 40, -28, P.dslate); v.luz(0xfff1c0); s.add(v.build({ jit: .04 }));
    const mq = pantalla(96, 8, 960, 80); mq.m.position.set(0, 31, -17.9); s.add(mq.m); rotular(mq, ['ESTRENO · 17 DIC'], '#fee761', '#181425', 56);
    const cal = pantalla(18, 18, 252, 252); cal.m.position.set(-34, 13, -10); s.add(cal.m); mesCal(cal, 2026, 11, { 17: '#f77622' }, { titulo: 'DICIEMBRE 2026' });
    const pos = pantalla(80, 30, 960, 360); pos.m.position.set(97, 20, -27.8); s.add(pos.m);
    const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
    const carteles = (k, t) => { const n = Math.floor(k * 13); const key = 'c' + n + (n >= 12 ? (Math.sin(t * 6) > 0 ? 'a' : 'b') : ''); if (pos._k === key) return; pos._k = key; const { g, cv, tex } = pos;
      g.fillStyle = '#181425'; g.fillRect(0, 0, 960, 360); g.font = 'bold 24px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      MES.forEach((m, i) => { const x = 14 + (i % 6) * 156, y = 14 + (i / 6 | 0) * 172, ult = i === 11, on = i < n; g.fillStyle = !on ? '#262b44' : ult ? (key.endsWith('a') ? '#feae34' : '#f77622') : '#3a4466'; g.fillRect(x, y, 144, 160);
        g.fillStyle = ult && on ? '#181425' : '#8b9bb4'; g.fillText(m + ' 2027', x + 72, y + 22); if (on && !ult) { g.strokeStyle = '#5a6988'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 30, y + 50); g.lineTo(x + 114, y + 140); g.moveTo(x + 114, y + 50); g.lineTo(x + 30, y + 140); g.stroke(); }
        if (on && ult) { g.font = 'bold 26px monospace'; g.fillText('SECRET', x + 72, y + 80); g.fillText('WARS', x + 72, y + 112); g.font = 'bold 24px monospace'; } }); tex.needsUpdate = true; };
    const B = new Bloques(260), L = new Bloques(120, true); s.add(B.im, L.im); const c = cam(46);
    const bombillas = (t) => { L.ini(); for (let i = 0; i < 52; i++) { const x = -50 + i * 2; L.pon(x, 36.6, -17.6, .9, .9, .9, (i + Math.floor(t * 8)) % 3 ? P.yellow : P.orange); L.pon(x, 25.4, -17.6, .9, .9, .9, (i + Math.floor(t * 8)) % 3 ? P.orange : P.yellow); } L.fin(); };
    const cola = (k, t) => { B.ini(); for (let i = 0; i < 22; i++) { const u = clamp(k * 1.4 - i * .03, 0, 1), d = 60 - i * 4.4 - u * 60; if (d < -6) continue; const x = d > 0 ? d : 0, z = d > 0 ? 6 : 6 + d * 4;
        persona(B, x + (i % 2) * 1.5, Math.abs(Math.sin(t * 5 + i)) * .3, z, ROPA[i % ROPA.length], { s: 1.6, pelo: PELO[i % 5] }); } B.fin(); };
    return { s, c, upd(t) { bombillas(t); cola(.2, t); carteles(1, t); mira(c, [0, 26, 110], [0, 20, -20], .1); },
      acc: {
        estreno(lt, dur, t) { bombillas(t); cola(clamp(lt / (dur * 2), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-30, -10, q), lerp(22, 26, q), lerp(70, 100, q)], [lerp(-30, -12, q), 16, -20], .1); },
        vacio(lt, dur, t) { bombillas(t); cola(.5, t); carteles(clamp(lt / (dur * .85), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(66, 112, q), 22, lerp(86, 104, q)], [lerp(80, 124, q), 20, -28], .05); },
        final(lt, dur, t) { bombillas(t); cola(lerp(.5, 1, clamp(lt / dur, 0, 1)), t); carteles(1, t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(40, 10, q), lerp(26, 34, q), lerp(110, 140, q)], [lerp(40, 20, q), 22, -20], .1); },
      } };
  },
});

// ———————————————————— 03/12/2026: el Gigante de Tarapacá (Atacama), el Día de Navarra y el Spotify Wrapped 2026 ————————————————————
// —— Atacama: pluviómetro casi vacío y zapatilla de correr ——
Object.assign(FAB, {
  pluviometro: () => { const v = new Vox(); v.cyl(0, 0, 0, 2, 4, P.dslate); v.cyl(0, 0, 2, 18, 3, (x, y, z) => (y % 4 === 0) ? P.steel : P.silver);
    for (let y = 18; y < 22; y++) v.cyl(0, 0, y, y + 1, 3 + (y - 18) * .8, P.silver); for (let y = 3; y < 18; y += 3) v.box(3, y, -1, 4, y + 1, 1, P.ink); v.box(-1, 2, 3, 2, 3, 4, P.cyan); v.luz(P.cyan);
    const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  zapatilla: () => { const v = new Vox(); v.box(-7, 0, -3, 8, 2, 3, P.white); v.box(-7, 2, -3, 5, 6, 3, P.orange); v.box(-7, 6, -3, -2, 8, 3, P.orange); v.box(5, 2, -2, 8, 4, 2, P.orange);
    v.box(-2, 6, -2, 1, 7, 2, P.ink); for (let x = -1; x < 4; x += 2) v.box(x, 6, -2, x + 1, 7, 2, P.white); v.box(-7, 3, -4, 4, 4, -3, P.navy); v.box(-7, 3, 3, 4, 4, 4, P.navy);
    const g = v.build({ jit: .03, centrar: true }); g.rotation.set(.25, -.6, 0); const w = new THREE.Group(); w.add(g); return w; },
});
// el gigante (silueta clara sobre la ladera oscura): u = -20..20 (ancho), w = 0..56 (alto en la ladera)
function gigMask(u, w) { const a = Math.abs(u);
  if (w >= 38 && w < 48 && a <= 7) return !(w >= 42 && w < 44 && (a >= 2 && a <= 4));           // cabeza cuadrada con ojos
  if (w >= 48 && w < 55 && (a === 1 || a === 5) ) return true;                                 // rayos de arriba
  if (w >= 40 && w < 46 && a >= 7 && a < 11 && w % 3 === 0) return true;                       // rayos de los lados
  if (w >= 16 && w < 38 && a <= 4) return true;                                                // cuerpo
  if (w >= 30 && w < 32 && a > 4 && a <= 13) return true;                                      // brazos
  if (a >= 12 && a <= 13 && w >= 20 && w < 32) return true;                                    // antebrazos hacia abajo
  if (w >= 1 && w < 16 && a >= 2 && a <= 4) return true;                                       // piernas
  if (w >= 1 && w < 3 && a > 4 && a <= 8) return true;                                         // pies
  return false; }
// ladera que sube hacia -z: altura h(z) = (z0 - z) * k
function ladera(v, x0, x1, zA, zB, k, col) { for (let x = x0; x < x1; x++) for (let z = zA; z < zB; z++) { const h = Math.max(0, Math.round((zB - z) * k)); v.box(x, Math.max(0, h - 2), z, x + 1, h + 1, z + 1, (xx, y, zz) => col(xx, y, zz, h)); } }
const GZ0 = -24, GK = .72;   // pie de la ladera y pendiente del cerro
const gigCol = (huellas) => (x, y, z, h) => { const u = Math.round(x / 2), w = h - 4; if (y < h) return P.umber; if (gigMask(u, w)) return hsh(x, y, z) > .85 ? P.tan : P.sand;
  return hsh(x >> 1, z >> 1, 3) > .8 ? P.umber : (hsh(x, z, 7) > .5 ? P.dbrown : 0x8a5040); };
function cerroUnita(v) { v.box(-200, -2, -180, 200, 0, 220, (x, y, z) => hsh(x >> 2, 1, z >> 2) > .7 ? P.tan : (hsh(x, 2, z) > .92 ? P.brown : 0xd8a070));
  ladera(v, -60, 60, -120, GZ0, GK, gigCol()); for (let x = -140; x < 140; x += 1) { const hm = 30 + Math.sin(x * .05) * 12 + Math.sin(x * .13) * 5; v.box(x, 0, -170, x + 1, Math.round(hm), -160, (xx, y) => y > hm - 3 ? P.tan : P.brown); } }
// posición en la ladera (x, w) -> mundo (w = altura sobre el pie + 4)
const enLadera = (x, w) => { const h = w + 4; return [x, h + .6, GZ0 - h / GK]; };
Object.assign(FABE, {
  // —— Atacama 1: el cerro Unita con el gigante; la cámara sube por la ladera; polvo que pasa y el dibujo sigue ahí ——
  cerro_unita: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a78d0, 0x7ab8f0, 0xf0e0c0]); s.fog = new THREE.Fog(0xf0dcc0, 200, 420);
    luces(s, { cielo: 0xfff4e0, suelo: 0x8a5a40, amb: 1.2, sol: 0xfff0d0, int: 2.1, dir: [-70, 90, 80], sombra: 130 });
    const v = new Vox(); cerroUnita(v); s.add(v.build({ jit: .05 }));
    const sol = bola(0xfff6c0, 8); sol.position.set(90, 150, -200); s.add(sol);
    const D = new Bloques(260, true), L = new Bloques(80, true); s.add(D.im, L.im); const c = cam(46);
    const polvo = (t, k) => { D.ini(); for (let i = 0; i < 240 * k; i++) { const x = ((t * 22 * (.7 + hsh(i, 1, 4) * .6) + hsh(i, 2, 4) * 260) % 260) - 130, z = -60 + hsh(i, 3, 4) * 140, y = 2 + hsh(i, 4, 4) * 14 + Math.sin(t * 2 + i) * 1.2;
      D.pon(x, y, z, .7, .7, .7, i % 3 ? 0xf0d8b0 : P.sand); } D.fin(); };
    return { s, c, upd(t) { polvo(t, .4); L.ini(); L.fin(); mira(c, [0, 26, 110], [0, 26, -40], .1); },
      acc: {
        gigante(lt, dur, t) { polvo(t, .3); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-16, 0, q), lerp(24, 34, q), lerp(118, 140, q)], [0, lerp(26, 30, q), -60], .1); },
        pregunta(lt, dur, t) { polvo(t, 1); L.ini(); interrB(L, 36, 34 + Math.sin(t * 3) * .8, -30, 1.5, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 12, q), 34, lerp(140, 146, q)], [6, 30, -60], .1); },
      } };
  },
  // —— Atacama 2: llanura reseca; nubes que pasan sin llover (la lluvia se evapora antes de llegar), pluviómetro vacío y años que pasan ——
  desierto_seco: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x7ab8f0); s.fog = new THREE.Fog(0xe8d8c0, 170, 400);
    const d = luces(s, { cielo: 0xfff4e0, suelo: 0x8a5a40, amb: 1.2, sol: 0xfff0d0, int: 2.1, dir: [-70, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-200, -2, -200, 200, 0, 220, (x, y, z) => ((x * 7 + z * 3) % 11 === 0 || (x * 3 - z * 5) % 13 === 0) ? P.brown : (hsh(x >> 2, 5, z >> 2) > .6 ? P.tan : 0xd8a070));
    for (let x = -200; x < 200; x++) { const hm = 26 + Math.sin(x * .04) * 14 + Math.sin(x * .11) * 6; v.box(x, 0, -190, x + 1, Math.round(hm), -180, (xx, y) => y > hm - 4 ? P.white : P.brown); }
    // una línea de piedras oscuras apartadas a los lados: la marca que no se borra
    for (let z = -40; z < 60; z++) for (const x of [-3, 3]) if (hsh(x, z, 9) > .25) v.box(x, 0, z, x + 1, 1, z + 1, P.umber); for (let z = -40; z < 60; z++) v.box(-2, 0, z, 3, 0 + 1, z + 1, P.sand);
    s.add(v.build({ jit: .05 }));
    const plu = actor('pluviometro', 1); plu.position.set(22, 11, 30); s.add(plu);
    const sol = bola(0xfff6c0, 7); s.add(sol);
    const N = new Bloques(90), R = new Bloques(300, true), A = new Bloques(20, true), L = new Bloques(80, true); s.add(N.im, R.im, A.im, L.im); const c = cam(46);
    const cont = pantalla(24, 7, 260, 76); cont.m.position.set(0, 13, -24); s.add(cont.m);
    const nubes = (t, k, virga) => { N.ini(); R.ini(); for (let i = 0; i < 4; i++) { const x = ((t * 9 + i * 70) % 300) - 150, y = 56 + (i % 2) * 6, z = -90 - i * 14; nubarron(N, x, y, z, 22 * k, 0xf4f4f8, i, 0xc8cede);
        if (virga) for (let j = 0; j < 50; j++) { const u = ((t * 1.4 + hsh(i, j, 3)) % 1), yy = y - 10 - u * 40; R.pon(x - 14 + hsh(i, j, 4) * 28, yy, z + hsh(j, i, 5) * 10, .35, 2.4 * (1 - u), .35, P.cyan); } } N.fin(); R.fin(); };
    const cielo2 = (dia) => { const k = (Math.sin(dia * 6.283 - 1.57) + 1) / 2; s.background.setHex(0x0e1430).lerp(new THREE.Color(0x7ab8f0), k); s.fog.color.setHex(0x1a1e34).lerp(new THREE.Color(0xe8d8c0), k);
      d.intensity = .2 + 1.9 * k; const a = dia * 6.283; sol.position.set(Math.cos(a - 1.57) * 200, Math.sin(a - 1.57) * 140 + 20, -190); };
    const nivel = (k) => { A.ini(); A.pon(22, 3.2 + k * .4, 33.2, 3, .4 + k * .8, .3, P.blue); A.fin(); };
    const anos = (n) => rotular(cont, [`AÑO ${n}`], '#ffffff', '#3e2731', 38);
    return { s, c, upd(t) { cielo2(.25); nubes(t, 1, false); nivel(0); anos(1); cont.m.visible = false; L.ini(); L.fin(); mira(c, [0, 22, 110], [0, 22, 0], .1); },
      acc: {
        sin_lluvia(lt, dur, t) { cielo2(.25); nubes(t * 3, 1, false); nivel(0); cont.m.visible = false; const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-60, 10, q), lerp(16, 26, q), lerp(110, 120, q)], [lerp(-30, 10, q), 24, 0], .1); },
        pluviometro(lt, dur, t) { cielo2(.25); nubes(t, .9, false); nivel(clamp((lt - 1) / dur, 0, 1) * .3); cont.m.visible = false; L.ini(); const u = clamp((lt - .5) / 1.2, 0, 1); if (u < 1) L.pon(22, lerp(40, 22, u * u), 30, .9, 1.6, .9, P.cyan); L.fin();
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(36, 30, q), lerp(24, 22, q), lerp(104, 96, q)], [22, 16, 30], .04); },
        nada_borra(lt, dur, t) { cielo2(.25); nubes(t * 2, 1, true); nivel(.3); cont.m.visible = false; const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 0, q), lerp(20, 30, q), lerp(96, 110, q)], [0, 40, -20], .08); },
        siglos(lt, dur, t) { const u = clamp(lt / (dur * .9), 0, 1); cielo2(.25 + u * 12); nubes(t * 4, 1, false); nivel(.3); cont.m.visible = true; anos(Math.max(1, Math.round(u * u * 600))); const q = ss(clamp(lt / dur, 0, 1));
          mira(c, [lerp(0, -10, q), lerp(44, 40, q), lerp(110, 100, q)], [-6, 6, 10], .04); },
      } };
  },
  // —— Atacama 3: el cerro otra vez; 14 corredores suben por la ladera y dejan huellas claras; después, la regla de casi 100 m ——
  cerro_huellas: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a5aa8, 0xf0a070, 0xffe0b0]); s.fog = new THREE.Fog(0xf0c8a0, 200, 420);
    luces(s, { cielo: 0xffe8d0, suelo: 0x8a5a40, amb: 1.15, sol: 0xffd0a0, int: 2, dir: [80, 60, 80], sombra: 130 });
    const v = new Vox(); cerroUnita(v); s.add(v.build({ jit: .05 }));
    const zap = actor('zapatilla', .9); s.add(zap); const zp = enLadera(34, 3);
    const B = new Bloques(80), H = new Bloques(700, true), L = new Bloques(120, true); s.add(B.im, H.im, L.im); const c = cam(46);
    const reg = pantalla(22, 6, 300, 80); s.add(reg.m); rotular(reg, ['CASI 100 M'], '#181425', '#fee761', 44);
    const ruta = (u) => { const w = u * 60; return enLadera(40 + Math.sin(u * 7) * 4, w); };
    const corren = (k, t) => { B.ini(); H.ini(); for (let i = 0; i < 14; i++) { const u = clamp(k - i * .035, 0, 1); const [x, y, z] = ruta(u); if (k < 1.4) persona(B, x + (i % 3) * 3 - 3, y, z, i % 2 ? P.navy : P.red, { s: 1.6, pelo: PELO[i % 5] });
        for (let j = 0; j < 40 * u; j++) { const [hx, hy, hz] = ruta(j / 40); H.pon(hx + (i % 3) * 3 - 3 + (j % 2 ? .8 : -.8), hy - .4, hz, .9, .3, 1.4, 0xf8e8c8); } } B.fin(); H.fin(); };
    return { s, c, upd(t) { corren(1, t); zap.visible = false; reg.m.visible = false; L.ini(); L.fin(); mira(c, [10, 26, 110], [10, 26, -40], .1); },
      acc: {
        huellas(lt, dur, t) { corren(clamp(lt / (dur * .85), 0, 1.5), t); reg.m.visible = false; zap.visible = lt < dur * .45; zap.position.set(zp[0] - 6, zp[1] + 4, zp[2] + 14); zap.rotation.y = Math.sin(t) * .3; L.ini(); L.fin();
          const [hx, hy, hz] = ruta(clamp(lt / (dur * .85), 0, 1) * .8); mira(c, [hx - 16, hy + 16, hz + 124], [hx - 8, hy + 4, hz], .1); },
        mide(lt, dur, t) { corren(1.5, t); zap.visible = false; reg.m.visible = false; const k = clamp(lt / 1.6, 0, 1); L.ini(); for (let w = 0; w < 56 * k; w += 2) { const [x, y, z] = enLadera(-34, w); L.pon(x, y + .5, z, w % 10 === 0 ? 4 : 2, 1, 1.2, w % 10 === 0 ? P.red : P.white); } L.fin();
          const [rx, ry, rz] = enLadera(-34, 58); reg.m.position.set(rx - 4, ry + 8, rz + 10); reg.m.lookAt(c.position);
          const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 0, q), lerp(28, 34, q), lerp(112, 132, q)], [-6, 24, -46], .08); },
        final(lt, dur, t) { corren(1.5, t); zap.visible = false; reg.m.visible = false; L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 20, q), lerp(34, 50, q), lerp(132, 160, q)], [0, 24, -46], .1); },
      } };
  },
});

// —— Navarra: castillo de Javier, nao y pagoda (genéricos) ——
Object.assign(FAB, {
  castillo_javier: () => { const v = new Vox(); const piedra = (x, y, z) => hsh(x >> 1, y, z >> 1) > .6 ? P.silver : (hsh(x, y, z) > .5 ? P.sand : 0xd8c8a8);
    v.box(-18, 0, -12, 18, 14, 12, piedra); v.box(-16, 1, -10, 16, 14, 10, 0); for (let x = -18; x < 18; x += 2) { v.box(x, 14, -12, x + 1, 16, -11, piedra); v.box(x, 14, 11, x + 1, 16, 12, piedra); }
    for (let z = -12; z < 12; z += 2) { v.box(-18, 14, z, -17, 16, z + 1, piedra); v.box(17, 14, z, 18, 16, z + 1, piedra); }
    v.box(-6, 0, -6, 6, 34, 6, piedra); for (let x = -6; x < 6; x += 2) { v.box(x, 34, -6, x + 1, 36, -5, piedra); v.box(x, 34, 5, x + 1, 36, 6, piedra); } for (let z = -6; z < 6; z += 2) { v.box(-6, 34, z, -5, 36, z + 1, piedra); v.box(5, 34, z, 6, 36, z + 1, piedra); }
    for (const [x, z] of [[-18, -12], [15, -12], [-18, 9], [15, 9]]) v.box(x, 0, z, x + 3, 20, z + 3, piedra);
    v.box(-3, 0, 12, 3, 8, 13, P.dbrown); for (const y of [12, 20, 28]) { v.box(-1, y, 6, 1, y + 3, 7, P.ink); } v.box(0, 36, 0, 1, 44, 1, P.dbrown); v.box(1, 40, 0, 7, 44, 1, P.red);
    for (const k of [...v.m.keys()]) if (v.m.get(k) === 0) v.m.delete(k);
    const g = v.build({ jit: .04, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  nao: () => { const v = new Vox(); for (let x = -14; x <= 14; x++) { const r = 5 - Math.abs(x) / 14 * 3; for (let z = -Math.round(r); z <= r; z++) { const y0 = Math.round(Math.abs(z) * .6 + (Math.abs(x) > 10 ? 1 : 0)); v.box(x, y0, z, x + 1, 6 + (x < -9 ? 3 : 0) + (x > 11 ? 2 : 0), z + 1, (xx, y) => y === 5 ? P.tan : (y < 2 ? P.umber : P.dbrown)); } }
    for (let x = -13; x < 14; x++) for (let z = -3; z <= 3; z++) if (Math.abs(z) < 5 - Math.abs(x) / 14 * 3 - 1) v.box(x, 3, z, x + 1, 6, z + 1, 0);
    for (const [mx, h] of [[-6, 26], [3, 30], [10, 20]]) { v.box(mx, 5, 0, mx + 1, h, 1, P.dbrown); const sw = Math.round(h / 4); for (let y = Math.round(h * .45); y < h - 2; y++) { const bul = Math.round(Math.sin((y - h * .45) / (h * .55 - 2) * Math.PI) * 2); v.box(mx - sw, y, 1 + bul, mx + sw + 1, y + 1, 2 + bul, P.white); } }
    v.box(-15, 9, 0, -14, 12, 1, P.red); v.box(14, 6, 0, 19, 7, 1, P.dbrown);
    for (const k of [...v.m.keys()]) if (v.m.get(k) === 0) v.m.delete(k);
    const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  pagoda: () => { const v = new Vox(); for (let k = 0; k < 4; k++) { const y = k * 9, r = 9 - k * 1.6; v.box(-Math.round(r) + 2, y, -Math.round(r) + 2, Math.round(r) - 1, y + 6, Math.round(r) - 1, P.white);
      v.box(-Math.round(r) - 1, y + 6, -Math.round(r) - 1, Math.round(r) + 2, y + 8, Math.round(r) + 2, P.dslate); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) v.set(x * (Math.round(r) + 2), y + 8, z * (Math.round(r) + 2), P.dslate); v.box(-1, y, Math.round(r) - 1, 2, y + 4, Math.round(r), P.crimson); }
    v.box(0, 36, 0, 1, 42, 1, P.amber); const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
});
function fachadaPamplona(v, x0, w, h, col) { v.box(x0, 0, -40, x0 + w, h, -30, col); for (let y = 10; y < h - 4; y += 9) for (let x = x0 + 3; x < x0 + w - 4; x += 8) { v.box(x, y, -30, x + 4, y + 6, -29, P.navy); v.box(x - 1, y - 1, -30, x + 5, y, -26, P.ink); for (let xx = x - 1; xx < x + 5; xx += 2) v.box(xx, y, -26, xx + 1, y + 3, -25, P.ink); }
  v.box(x0, h, -41, x0 + w, h + 2, -28, P.dbrown); }
Object.assign(FABE, {
  // —— Navarra 1: plaza con soportales; las persianas de las tiendas bajan, banderas rojas en los balcones y la gente pasea; calendario del jueves 3 ——
  plaza_navarra: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a80d0, 0x9ac8f0, 0xf0f4ff]); s.fog = new THREE.Fog(0xe0ecf8, 180, 400);
    luces(s, { cielo: 0xf4f6ff, suelo: 0x6a6060, amb: 1.25, sol: 0xfff2dc, int: 1.9, dir: [-70, 90, 70], sombra: 120 });
    const v = new Vox(); v.box(-170, -2, -120, 170, 0, 220, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.silver : P.steel);
    const cols = [P.sand, P.tan, 0xf0e0c0, P.brown, P.sand, P.tan]; for (let i = 0; i < 6; i++) fachadaPamplona(v, -96 + i * 32, 30, 40 + (i % 3) * 6, cols[i]);
    for (let x = -96; x < 96; x += 8) v.box(x, 0, -26, x + 2, 9, -24, P.slate); v.box(-96, 9, -30, 96, 10, -24, P.slate);
    s.add(v.build({ jit: .04 }));
    const cal = pantalla(20, 20, 280, 280); cal.m.position.set(-38, 26, -24.5); s.add(cal.m); mesCal(cal, 2026, 11, { 3: '#e43b44' }, { titulo: 'DICIEMBRE' });
    const Pe = new Bloques(36), B = new Bloques(300), Ba = new Bloques(40, true), L = new Bloques(80, true); s.add(Pe.im, B.im, Ba.im, L.im); const c = cam(46);
    const persianas = (k) => { Pe.ini(); for (let i = 0; i < 24; i++) { const x = -92 + i * 8, u = clamp(k * 1.4 - i * .02, 0, 1); Pe.pon(x + 3, 9 - u * 4.5, -29, 6, u * 9 + .01, .6, P.steel); } Pe.fin(); };
    const balcones = (t) => { Ba.ini(); for (let i = 0; i < 12; i++) { const x = -88 + i * 16, y = 15 + (i % 3) * 9; Ba.pon(x + 2, y - 2 + Math.sin(t * 2 + i) * .2, -25.4, 4, 3.2, .3, P.red); } Ba.fin(); };
    const gente = (k, t) => { B.ini(); for (let i = 0; i < 40; i++) { const dir = i % 2 ? 1 : -1, x = ((hsh(i, 1, 1) * 200 + dir * t * 5 * (.6 + hsh(i, 2, 1) * .5)) % 200 + 200) % 200 - 100, z = -10 + hsh(i, 3, 1) * 60;
        if (hsh(i, 4, 1) > k) continue; persona(B, x, Math.abs(Math.sin(t * 5 + i)) * .3, z, ROPA[i % ROPA.length], { s: 1.6, pelo: PELO[i % 5] }); } B.fin(); };
    return { s, c, upd(t) { persianas(1); balcones(t); gente(1, t); L.ini(); L.fin(); mira(c, [0, 30, 110], [0, 20, -20], .1); },
      acc: {
        festivo(lt, dur, t) { const k = clamp(lt / (dur * .7), 0, 1); persianas(k); balcones(t); gente(.2 + k * .8, t); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(30, 0, q), lerp(20, 30, q), lerp(80, 112, q)], [lerp(10, -10, q), 20, -20], .08); },
        pregunta(lt, dur, t) { persianas(1); balcones(t); gente(1, t); L.ini(); interrB(L, -38, 44 + Math.sin(t * 3) * .6, -22, 1.2, P.yellow); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, -30, q), 30, lerp(100, 82, q)], [-38, 26, -24], .02); },
      } };
  },
  // —— Navarra 2: el castillo de Javier entre campos verdes; placa de 1506; un joven sale por la puerta y se va por el camino ——
  castillo_javier: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a80d0, 0x9ac8f0, 0xf0f4ff]); s.fog = new THREE.Fog(0xe0ecf8, 180, 420);
    luces(s, { cielo: 0xf4f6ff, suelo: 0x506040, amb: 1.2, sol: 0xfff2dc, int: 2, dir: [-70, 90, 70], sombra: 130 });
    const v = new Vox(); v.box(-200, -2, -200, 200, 0, 220, (x, y, z) => hsh(x >> 3, 1, z >> 3) > .5 ? P.green : (hsh(x >> 3, 2, z >> 3) > .5 ? P.lime : P.dgreen));
    for (let x = -40; x < 40; x++) for (let z = -60; z < 0; z++) { const h = Math.round(8 * (1 - Math.min(1, Math.hypot(x / 40, (z + 30) / 30)))); if (h > 0) v.box(x, 0, z, x + 1, h, z + 1, P.green); }
    for (let z = 0; z < 220; z++) { const x = Math.round(Math.sin(z * .03) * 10); v.box(x - 2, 0, z, x + 3, 1, z + 1, P.tan); }
    for (let x = -180; x < 180; x++) { const hm = 34 + Math.sin(x * .05) * 12; v.box(x, 0, -190, x + 1, Math.round(hm), -180, (xx, y) => y > hm - 3 ? P.lime : P.dgreen); }
    s.add(v.build({ jit: .05 }));
    const cas = actor('castillo_javier', 1.25); cas.position.set(0, 8 + 27, -30); s.add(cas);
    const placa = pantalla(14, 5, 200, 72); placa.m.position.set(18, 10, 8); rotular(placa, ['1506'], '#fee761', '#3e2731', 52); s.add(placa.m);
    const B = new Bloques(30), L = new Bloques(60, true); s.add(B.im, L.im); const c = cam(46);
    const viajero = (k, t) => { B.ini(); if (k > 0) { const z = lerp(-12, 90, k), x = Math.sin(z * .03) * 10; persona(B, x, Math.abs(Math.sin(t * 6)) * .4, z, P.ink, { s: 1.8, pelo: P.ink }); B.pon(x + 1.6, 3, z, .4, 7, .4, P.dbrown); } B.fin(); };
    return { s, c, upd(t) { viajero(0, t); L.ini(); L.fin(); mira(c, [0, 30, 110], [0, 30, -30], .1); },
      acc: {
        castillo(lt, dur, t) { viajero(0, t); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)), a = lerp(-.7, .25, q); mira(c, [Math.sin(a) * 150, lerp(44, 34, q), Math.cos(a) * 150 - 30], [0, 34, -30], .1); },
        sale(lt, dur, t) { const k = clamp(lt / (dur + .6), 0, 1); viajero(k, t); placa.m.visible = false; L.ini(); L.fin(); const z = lerp(-12, 90, k), x = Math.sin(z * .03) * 10; mira(c, [x + 14, 22, z + 80], [x, 14, z - 30], .1); },
      } };
  },
  // —— Navarra 3: el viaje por mar; la nao pasa por la costa de palmeras de la India y llega a Japón (pagoda y montaña nevada); al final, atardecer en una isla con el 3 de diciembre ——
  travesia: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x8ac4f0); s.fog = new THREE.Fog(0xc8e0f0, 200, 460);
    const d = luces(s, { cielo: 0xf4f6ff, suelo: 0x2060a0, amb: 1.2, sol: 0xfff2dc, int: 2, dir: [-70, 90, 70], sombra: 140 });
    const v = new Vox(); v.box(-400, -3, -200, 900, -1, 200, (x, y, z) => P.navy);
    // costa de la India (x 0..120): arena y palmeras
    v.box(20, -1, -110, 130, 2, -60, P.sand); for (let i = 0; i < 9; i++) { const x = 28 + i * 11, z = -80 + (i % 3) * 6; v.box(x, 2, z, x + 1, 14, z + 1, P.dbrown); v.ball(x, 15, z, 4, P.green, .5); }
    // Japón (x 300..460): costa verde, montaña nevada y pagoda
    v.box(300, -1, -130, 470, 3, -60, P.green); for (let y = 0; y < 50; y++) { const r = (1 - y / 50) * 46; v.box(Math.round(400 - r), 3 + y, -150, Math.round(400 + r), 4 + y, -140, y > 36 ? P.white : P.slate); }
    // isla pequeña (x 640)
    v.ball(640, -2, -40, 14, P.sand, .4); v.box(642, 2, -42, 643, 14, -41, P.dbrown); v.ball(642, 15, -42, 4, P.green, .5);
    s.add(v.build({ jit: .05 }));
    const pag = actor('pagoda', 1); pag.position.set(340, 3 + 21, -80); s.add(pag);
    const nao = actor('nao', 1); s.add(nao);
    const cal = pantalla(16, 16, 240, 240); cal.m.position.set(620, 22, -48); s.add(cal.m); mesCal(cal, 1552, 11, { 3: '#e43b44' }, { titulo: 'DICIEMBRE 1552' });
    const O = new Bloques(500, true); s.add(O.im); const c = cam(46);
    const olas = (t, x0) => { O.ini(); for (let i = 0; i < 480; i++) { const x = x0 - 160 + hsh(i, 1, 6) * 320, z = -120 + hsh(i, 2, 6) * 230, ph = (t * .8 + hsh(i, 3, 6)) % 1; if (ph > .5) continue; O.pon(x, -.6, z, 3 * Math.sin(ph * 6.28), .3, .6, ph < .25 ? P.white : P.blue); } O.fin(); };
    const navega = (x, t) => { nao.position.set(x, 9 + Math.sin(t * 2) * .4, -20); nao.rotation.set(Math.sin(t * 1.6) * .05, 0, Math.sin(t * 1.3) * .03); };
    const atard = (k) => { s.background.setHex(0x8ac4f0).lerp(new THREE.Color(0xf09060), k); s.fog.color.setHex(0xc8e0f0).lerp(new THREE.Color(0xf0b080), k); d.color.setHex(0xfff2dc).lerp(new THREE.Color(0xffa060), k); };
    return { s, c, upd(t) { atard(0); navega(0, t); olas(t, 0); mira(c, [0, 30, 100], [20, 16, -40], .1); },
      acc: {
        navega(lt, dur, t) { atard(0); const k = clamp(lt / (dur * .95), 0, 1), x = lerp(-40, 360, ss(k)); navega(x, t); olas(t, x); mira(c, [x - 4, 30, 96], [x + 8, 18, -40], .1); },
        isla(lt, dur, t) { atard(clamp(lt / 1.5, 0, 1)); const x = lerp(560, 600, clamp(lt / dur, 0, 1)); navega(x, t); olas(t, x); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(560, 600, q), 26, 90], [lerp(610, 620, q), 18, -40], .08); },
      } };
  },
  // —— Navarra 4: el camino a Javier; la ley de 1985 en un mojón y la Javierada: peregrinos que caminan hacia el castillo ——
  camino_javier: () => {
    const s = new THREE.Scene(); s.background = cielo([0x4a88d8, 0xa8d0f0, 0xfff0d8]); s.fog = new THREE.Fog(0xf0ecdc, 180, 460);
    luces(s, { cielo: 0xfff4e0, suelo: 0x506040, amb: 1.2, sol: 0xffeed0, int: 2, dir: [-60, 70, 90], sombra: 130 });
    const v = new Vox(); v.box(-220, -2, -320, 220, 0, 220, (x, y, z) => hsh(x >> 3, 4, z >> 3) > .55 ? P.lime : (hsh(x >> 4, 5, z >> 4) > .5 ? P.green : P.tan));
    for (let z = -300; z < 220; z++) v.box(-5, 0, z, 6, 1, z + 1, (x) => Math.abs(x) > 4 ? P.sand : P.tan);
    for (let z = -260; z < 200; z += 26) for (const x of [-16, 16]) { v.box(x, 0, z, x + 1, 9, z + 1, P.dbrown); v.ball(x, 11, z, 4, P.dgreen, .7); }
    s.add(v.build({ jit: .05 }));
    const cas = actor('castillo_javier', 1.3); cas.position.set(0, 28, -300); s.add(cas);
    const ley = pantalla(26, 14, 300, 160); ley.m.position.set(0, 18, 20); rotular(ley, ['LEY FORAL', '18/1985', '3 DE DICIEMBRE'], '#fee761', '#3e2731', 34); s.add(ley.m);
    const B = new Bloques(900), L = new Bloques(60, true); s.add(B.im, L.im); const c = cam(46);
    const pere = (k, t, n = 120) => { B.ini(); for (let i = 0; i < n * k; i++) { const z = 160 - ((t * 6 + hsh(i, 1, 2) * 420) % 420), x = -3.5 + hsh(i, 2, 2) * 7; persona(B, x, Math.abs(Math.sin(t * 5 + i)) * .3, z, ROPA[i % ROPA.length], { s: 1.5, pelo: PELO[i % 5] }); B.pon(x + 1.3, 3, z, .3, 7, .3, P.dbrown); } B.fin(); };
    return { s, c, upd(t) { pere(1, t); L.ini(); L.fin(); mira(c, [0, 26, 110], [0, 18, -40], .08); },
      acc: {
        ley(lt, dur, t) { pere(0, t); ley.m.visible = true; const u = ss(clamp(lt / .8, 0, 1)); ley.m.position.y = lerp(-8, 18, u); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-14, 0, q), 26, lerp(120, 108, q)], [0, 20, 20], .06); },
        javierada(lt, dur, t) { ley.m.visible = false; pere(clamp(lt / 1.2, .1, 1), t); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(20, 12, q), lerp(16, 30, q), lerp(110, 60, q)], [0, lerp(12, 20, q), lerp(0, -120, q)], .08); },
        final(lt, dur, t) { ley.m.visible = false; pere(1, t); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(12, 0, q), lerp(30, 60, q), lerp(60, 40, q)], [0, 20, lerp(-120, -240, q)], .08); },
      } };
  },
});

// —— Spotify Wrapped: altavoz, disco de oro y caja de regalo (genéricos, sin marcas) ——
Object.assign(FAB, {
  altavoz: () => { const w = new THREE.Group(), v = new Vox(); v.box(-7, 0, -5, 7, 24, 5, P.ink); v.box(-6, 1, 5, 6, 23, 6, P.night); w.add(v.build({ jit: .03 }));
    for (const [n, y, r] of [['cono', 8, 5], ['cono2', 18, 3]]) { const cv = new Vox(); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z); if (d <= r + .3) cv.set(x, 0, z, d < 1.5 ? P.amber : (d > r - 1 ? P.slate : P.dslate)); } cv.luz(P.amber);
      const g = cv.build({ jit: .02 }); g.rotation.x = Math.PI / 2; const h = new THREE.Group(); h.add(g); h.position.set(0, y, 6.5); h.name = n; w.add(h); } return centra(w); },
  disco_oro: () => { const v = new Vox(); for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) { const d = Math.hypot(x, y); if (d > 10.3) continue; v.set(x, y, 0, d < 1.2 ? P.ink : (d < 3.5 ? P.red : ((d | 0) % 2 ? P.amber : P.yellow))); }
    v.box(-12, -12, -1, 13, 13, 0, P.ink); v.luz(P.yellow); const g = v.build({ jit: .02, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  regalo: () => { const w = new THREE.Group(), v = new Vox(); v.box(-10, 0, -10, 10, 16, 10, (x, y, z) => (Math.abs(x) < 2 || Math.abs(z) < 2) ? P.yellow : P.lime); w.add(v.build({ jit: .03 }));
    const t = new Vox(); t.box(-11, 0, -11, 11, 4, 11, (x, y, z) => (Math.abs(x) < 2 || Math.abs(z) < 2) ? P.yellow : P.green); for (const s of [-1, 1]) t.ball(s * 3, 6, 0, 3, P.yellow); const gt = t.build({ jit: .03 }); const h = new THREE.Group(); h.add(gt); h.position.y = 16; h.name = 'tapa'; w.add(h); return centra(w); },
});
// pantalla con barras de ecualizador
function ecualiza(P2, t, txt, col = '#63c74d') { const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height; g.fillStyle = '#181425'; g.fillRect(0, 0, W2, H2);
  for (let i = 0; i < 16; i++) { const h = (.25 + .7 * Math.abs(Math.sin(t * (2 + i * .37) + i))) * H2 * .8; g.fillStyle = i % 2 ? col : '#2ce8f5'; g.fillRect(8 + i * (W2 - 16) / 16, H2 - h, (W2 - 16) / 16 - 4, h); }
  if (txt) { g.font = `bold ${H2 * .5 | 0}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.fillText(txt, W2 / 2, H2 * .4); } tex.needsUpdate = true; }
const notaB = (B, x, y, z, s, col) => { B.pon(x, y, z, 1.6 * s, 1.2 * s, 1 * s, col); B.pon(x + .7 * s, y + 2 * s, z, .4 * s, 4 * s, .4 * s, col); B.pon(x + 1.3 * s, y + 3.8 * s, z, 1.2 * s, .5 * s, .4 * s, col); };
Object.assign(FABE, {
  // —— Wrapped 1: escenario de estadio de noche; la Tierra gira encima y de los continentes salen rayos de música hacia el escenario; el público salta ——
  escenario_global: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x0c0a18); s.fog = new THREE.Fog(0x0c0a18, 160, 340);
    luces(s, { cielo: 0x8a80d0, suelo: 0x262b44, amb: .9, sol: 0xd8d0ff, int: 1.1, dir: [0, 90, 80], sombra: 110 });
    const v = new Vox(); v.box(-160, -2, -140, 160, 0, 200, P.night); v.box(-46, 0, -60, 46, 6, -30, P.dslate); v.box(-50, 6, -64, 50, 50, -62, P.ink); for (const x of [-48, 46]) v.box(x, 6, -62, x + 2, 50, -30, P.dslate); v.box(-48, 48, -62, 48, 50, -30, P.dslate);
    v.box(0, 6, -40, 1, 18, -39, P.steel); v.box(-1, 18, -40, 2, 20, -39, P.silver); s.add(v.build({ jit: .04 }));
    const scr = pantalla(60, 22, 360, 132); scr.m.position.set(0, 30, -61); s.add(scr.m);
    const ga = new Vox(); ga.ball(0, 0, 0, 12, (x, y, z) => { const lo = Math.atan2(z, x), la = Math.asin(clamp(y / 12, -1, 1)); const land = Math.sin(lo * 3 + la * 2) + Math.sin(lo * 5 - la * 3) * .6 > .7; return land ? (Math.abs(la) > 1.1 ? P.white : P.green) : P.blue; });
    const globo = ga.build({ jit: .02, centrar: true }); const gw = new THREE.Group(); gw.add(globo); gw.position.set(0, 56, -50); gw.scale.setScalar(.8); s.add(gw);
    const alt = [-38, 38].map(x => { const m = actor('altavoz', 1); m.position.set(x, 18, -36); s.add(m); return m; });
    const conos = [-30, -10, 10, 30].map((x, i) => { const m = conoLuz(i % 2 ? 0x2ce8f5 : 0xb55088, 60, 12); m.position.set(x, 48, -40); s.add(m); return m; });
    const B = new Bloques(500), R = new Bloques(300, true), L = new Bloques(120, true); s.add(B.im, R.im, L.im); const c = cam(46);
    const publico = (t) => { B.ini(); for (let i = 0; i < 160; i++) { const x = -60 + (i % 20) * 6 + (i / 20 | 0) % 2 * 3, z = -14 + (i / 20 | 0) * 7, j = Math.max(0, Math.sin(t * 7 + i * .7)) * 1.4; persona(B, x, j, z, ROPA[i % ROPA.length], { s: 1.5, pelo: PELO[i % 5], movil: i % 4 === 0 ? P.white : undefined }); } B.fin(); };
    const rayos = (t, k) => { R.ini(); for (let i = 0; i < 280 * k; i++) { const a = hsh(i, 1, 3) * 6.28, e = (hsh(i, 2, 3) - .5) * 2.4, u = (t * .6 + hsh(i, 3, 3)) % 1; const sx = Math.cos(a) * Math.cos(e) * 10, sy = 56 + Math.sin(e) * 10, sz = -50 + Math.sin(a) * Math.cos(e) * 10;
        R.pon(lerp(sx, 0, u), lerp(sy, 22, u), lerp(sz, -40, u), .8, .8, .8, i % 3 ? P.lime : P.yellow); } R.fin(); };
    const show = (t) => { alt.forEach((m, i) => { const s2 = 1 + Math.max(0, Math.sin(t * 9 + i)) * .25; m.getObjectByName('cono').scale.set(s2, 1, s2); }); conos.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.3 + i) * .4; m.rotation.x = .3; }); gw.rotation.y = t * .5; };
    return { s, c, upd(t) { show(t); publico(t); rayos(t, .5); ecualiza(scr, t, ''); L.ini(); L.fin(); mira(c, [0, 34, 110], [0, 40, -40], .1); },
      acc: {
        escenario(lt, dur, t) { show(t); publico(t); rayos(t, clamp(lt / 1.5, 0, 1)); ecualiza(scr, t, ''); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-20, 0, q), lerp(30, 36, q), lerp(130, 150, q)], [0, 36, -40], .1); },
        pregunta(lt, dur, t) { show(t); publico(t); rayos(t, .3); ecualiza(scr, t, '?', '#fee761'); L.ini(); L.fin(); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(0, 10, q), 36, lerp(150, 140, q)], [0, 36, -40], .1); },
      } };
  },
  // —— Wrapped 2: isla volcánica canaria; podio en la playa (1 y 2, con la bandera tricolor junto al 2) y un altavoz que lanza notas ——
  isla_canaria: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a78d0, 0x8ac4f0, 0xf8f0e0]); s.fog = new THREE.Fog(0xe8f0f8, 200, 440);
    luces(s, { cielo: 0xfff4e0, suelo: 0x806050, amb: 1.2, sol: 0xfff0d0, int: 2.1, dir: [-70, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-260, -3, -260, 260, -1, 220, P.blue); v.box(-120, -1, -110, 120, 1, 50, (x, y, z) => z > 30 ? P.sand : (hsh(x >> 2, 3, z >> 2) > .6 ? P.tan : 0xd8a070));
    for (const [cx, cz, r, h] of [[-70, -90, 30, 30], [10, -100, 36, 38], [80, -86, 26, 24]]) for (let y = 0; y < h; y++) { const rr = r * (1 - y / h * .8); const hole = y > h - 5 ? rr * .5 : 0; for (let x = -Math.round(rr); x <= rr; x++) for (let z = -Math.round(rr); z <= rr; z++) { const d = Math.hypot(x, z); if (d <= rr && d >= hole) v.set(cx + x, y + 1, cz + z, y > h * .6 ? P.brown : (hsh(x, y, z) > .5 ? P.tan : P.brown)); } }
    for (const [x, h, col] of [[-16, 8, P.silver], [0, 12, P.yellow], [16, 5, P.tan]]) v.box(x - 7, 1, 0, x + 7, 1 + h, 12, col);
    s.add(v.build({ jit: .05 }));
    const d1 = actor('disco_oro', .55), d2 = actor('disco_oro', .5); s.add(d1, d2);
    const alt = actor('altavoz', 1.1); alt.position.set(48, 14, 8); alt.rotation.y = -.5; s.add(alt);
    const tit = pantalla(26, 6, 330, 76); tit.m.position.set(-2, 34, -10); rotular(tit, ['CANCIÓN DEL AÑO'], '#181425', '#fee761', 30); s.add(tit.m);
    const B = new Bloques(200), N = new Bloques(200, true), L = new Bloques(120, true); s.add(B.im, N.im, L.im); const c = cam(46);
    const discos = (k1, k2, t) => { const u1 = ss(clamp(k1, 0, 1)), u2 = ss(clamp(k2, 0, 1)); d1.position.set(0, lerp(70, 22, u1), 6); d2.position.set(-16, lerp(70, 18, u2), 6); d1.rotation.y = t * 1.2; d2.rotation.y = t * 1.2 + 1; d1.visible = k1 > 0; d2.visible = k2 > 0; };
    const podio = (t, band) => { L.ini(); cifraB(L, '1', 0, 4, 12.4, 1.2, P.ink); cifraB(L, '2', -16, 2, 12.4, 1.1, P.ink); if (band) banderaB(L, -28, 1, 8, [P.white, P.blue, P.yellow], t, 1.6, true); L.fin(); };
    const gente = (t) => { B.ini(); for (let i = 0; i < 30; i++) { const x = -40 + (i % 10) * 8, z = 34 + (i / 10 | 0) * 7; persona(B, x, Math.max(0, Math.sin(t * 6 + i)) * 1.2, z, ROPA[i % ROPA.length], { s: 1.6, pelo: PELO[i % 5] }); } B.fin(); };
    const notas = (t, k) => { N.ini(); for (let i = 0; i < 26 * k; i++) { const u = (t * .4 + i / 26) % 1; notaB(N, 46 - u * 70 + Math.sin(i) * 6, 20 + u * 30 + Math.sin(t * 3 + i) * 2, 8 + Math.cos(i) * 10, 1.2, i % 3 ? P.yellow : P.cyan); } N.fin(); alt.getObjectByName('cono').scale.setScalar(1 + Math.max(0, Math.sin(t * 9)) * .25 * k); };
    return { s, c, upd(t) { discos(1, 1, t); podio(t, true); gente(t); notas(t, 1); tit.m.visible = true; mira(c, [0, 26, 110], [0, 18, 0], .1); },
      acc: {
        podio(lt, dur, t) { discos(lt / 1, (lt - dur * .45) / 1, t); podio(t, lt > dur * .45); gente(t); notas(t, 0); tit.m.visible = false; const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(10, -4, q), lerp(30, 26, q), lerp(150, 130, q)], [lerp(-2, -6, q), 18, 0], .1); },
        cancion(lt, dur, t) { discos(1, 1, t); podio(t, true); gente(t); notas(t, clamp(lt / .8, 0, 1)); tit.m.visible = lt > .5; const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(24, 6, q), 30, lerp(140, 150, q)], [lerp(16, 6, q), 22, 0], .1); },
      } };
  },
  // —— Wrapped 3: lluvia de reproducciones (cubos) que llenan una torre; el contador sube a 19.500 millones; después, cinco discos de oro por años (con dos huecos) ——
  torre_reproducciones: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a1030, 0x3a2060, 0x6a3a80]); s.fog = new THREE.Fog(0x2a1a40, 170, 380);
    luces(s, { cielo: 0xd0c0ff, suelo: 0x262b44, amb: 1.1, sol: 0xf0e0ff, int: 1.6, dir: [-50, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-160, -2, -140, 160, 0, 200, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.night : P.ink); v.box(-12, 0, -32, 12, 2, -8, P.dslate); s.add(v.build({ jit: .04 }));
    const cnt = pantalla(40, 9, 420, 96); cnt.m.position.set(0, 60, -36); s.add(cnt.m);
    const yrs = [2020, 2021, 2022, 2023, 2024, 2025, 2026].map((y, i) => { const p2 = pantalla(10, 3.5, 140, 48); p2.m.position.set(-24 + i * 8, 8, 14); rotular(p2, [String(y)], '#ffffff', i === 3 || i === 4 ? '#3a4466' : '#a22633', 32); p2.m.scale.setScalar(.7); s.add(p2.m); return p2; });
    const dis = [0, 1, 2, 5, 6].map(i => { const m = actor('disco_oro', .3); m.position.set(-24 + i * 8, 20, 14); s.add(m); return m; });
    const T = new Bloques(900), C = new Bloques(200, true), c = cam(46); s.add(T.im, C.im);
    const torre = (k, t) => { T.ini(); const n = Math.round(612 * k); for (let i = 0; i < n; i++) { const lay = i / 36 | 0, j = i % 36, x = -10 + (j % 6) * 4, z = -30 + (j / 6 | 0) * 4; T.pon(x + 1.5, 3 + lay * 2.6, z + 1.5, 3.4, 2.2, 3.4, lay % 2 ? P.lime : P.green); } T.fin();
      C.ini(); if (k < 1) for (let i = 0; i < 140; i++) { const u = (t * 1.2 + hsh(i, 1, 8)) % 1; C.pon(-14 + hsh(i, 2, 8) * 28, 120 - u * (120 - 3 - k * 62), -34 + hsh(i, 3, 8) * 28, 1.2, 1.2, 1.2, i % 2 ? P.white : P.lime); } C.fin(); };
    const num = (k) => { const n = Math.round(19500 * ss(k)); rotular(cnt, [`${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, '0')} MILLONES`], '#63c74d', '#181425', 46); };
    const cinco = (k, t) => { dis.forEach((m, i) => { const u = ss(clamp(k * 5 - i, 0, 1)); m.visible = u > 0; m.position.y = lerp(60, 16, u); m.rotation.y = Math.sin(t * 1.5 + i) * .4; }); yrs.forEach((p2, i) => p2.m.visible = k > 0); cnt.m.visible = k <= 0; };
    return { s, c, upd(t) { torre(1, t); num(1); cinco(0, t); mira(c, [0, 40, 175], [0, 36, -20], .1); },
      acc: {
        contador(lt, dur, t) { const k = clamp(lt / (dur * .85), 0, 1); torre(k, t); num(k); cinco(0, t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(30, 0, q), lerp(30, 40, q), lerp(150, 175, q)], [0, lerp(28, 36, q), -20], .1); },
        cinco(lt, dur, t) { torre(1, t); num(1); cinco(clamp(lt / (dur * .8), 0, 1), t); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-10, 0, q), 26, lerp(110, 120, q)], [0, 16, 14], .08); },
      } };
  },
  // —— Wrapped 4: una caja de regalo gigante; se abre la tapa, salen cubos de colores y el cartel pasa de 2015 a 2016 (WRAPPED) ——
  sala_regalo: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x26183a); s.fog = new THREE.Fog(0x26183a, 160, 320);
    luces(s, { cielo: 0xffe0f0, suelo: 0x3a2a4a, amb: 1.15, sol: 0xfff0e0, int: 1.6, dir: [-40, 90, 80], sombra: 100 });
    const v = new Vox(); v.box(-120, -2, -80, 120, 0, 160, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.plum : P.umber); v.box(-120, 0, -82, 120, 80, -80, P.night); s.add(v.build({ jit: .04 }));
    const reg = actor('regalo', 1.4); reg.position.set(0, 15, -10); s.add(reg); const tapa = reg.getObjectByName('tapa'); const t0 = tapa.position.clone();
    const car = pantalla(40, 16, 400, 160); car.m.position.set(0, 52, -79); s.add(car.m);
    const alt = actor('altavoz', 1); alt.position.set(40, 13, -20); s.add(alt);
    const F = new Bloques(400, true), c = cam(46); s.add(F.im);
    const abre = (k, t) => { tapa.position.set(t0.x + k * 6, t0.y + k * 20, t0.z); tapa.rotation.z = -k * .6; F.ini(); if (k > 0) for (let i = 0; i < 380; i++) { const u = ((t * .5 + hsh(i, 1, 5)) % 1), a = hsh(i, 2, 5) * 6.28, r = u * (20 + hsh(i, 3, 5) * 40);
        F.pon(Math.cos(a) * r, 30 + Math.sin(u * 3.14) * 40 * k - u * 10, -10 + Math.sin(a) * r * .6, 1.4, 1.4, 1.4, [P.lime, P.pink, P.yellow, P.cyan, P.orange][i % 5]); } F.fin(); alt.getObjectByName('cono').scale.setScalar(1 + Math.max(0, Math.sin(t * 9)) * .25 * k); };
    const cartel = (n) => rotular(car, n ? ['2016', 'WRAPPED'] : ['2015', 'YEAR IN MUSIC'], n ? '#63c74d' : '#ffffff', '#181425', 44);
    return { s, c, upd(t) { abre(1, t); cartel(1); mira(c, [0, 34, 110], [0, 34, -20], .1); },
      acc: {
        regalo(lt, dur, t) { const k = ss(clamp((lt - dur * .5) / 1, 0, 1)); abre(k, t); cartel(lt > dur * .5 ? 1 : 0); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [lerp(-20, 0, q), lerp(28, 34, q), lerp(90, 112, q)], [0, lerp(40, 34, q), -20], .1); },
        final(lt, dur, t) { abre(1, t); cartel(1); const q = ss(clamp(lt / dur, 0, 1)); mira(c, [Math.sin(t * .3) * 10, lerp(34, 40, q), lerp(112, 130, q)], [0, 34, -20], .1); },
      } };
  },
});

// ———————————————————— 04/12/2026: muros gruesos (Lyon), Palacio del Capricho y los triples de Klay Thompson ————————————————————
const qd = (lt, dur) => ss(clamp(lt / Math.max(.1, dur), 0, 1));
// tinte de un modelo clonado (comparten material: cada escena lo fija en cada fotograma)
function tinte(m, hex) { m.traverse(o => { if (o.isMesh && o.material && o.material.type === 'MeshLambertMaterial') o.material.color.setHex(hex); }); }
// tiro parabólico de p0 a p1 con altura extra h (u de 0 a 1)
const tiroP = (p0, p1, h, u) => [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u) + 4 * h * u * (1 - u), lerp(p0[2], p1[2], u)];
// termómetro de bloques: tubo blanco con columna de color (k de 0 a 1)
function termoB(B, x, y, z, alto, k, col) { B.pon(x, y + alto / 2, z, 2.4, alto + 1, 2.4, P.white); B.pon(x, y - 1, z, 3.4, 3.4, 3.4, col); const h = Math.max(.2, alto * clamp(k, 0, 1)); B.pon(x, y + h / 2, z + .4, 1.5, h, 2, col); }
Object.assign(FAB, {
  // —— muros: ladrillo hueco de terracota, ventana de lamas que se abren y botijo ——
  ladrillo_monomur: () => { const v = new Vox(); v.box(-10, 0, -6, 10, 12, 6, (x, y, z) => (y === 0 || y === 11) ? P.brown : P.tan);
    for (let x = -8; x < 9; x += 3) for (let y = 2; y < 10; y += 3) for (let z = -6; z < 6; z++) { v.del(x, y, z); v.del(x + 1, y, z); v.del(x, y + 1, z); v.del(x + 1, y + 1, z); }
    return centra((() => { const w = new THREE.Group(); w.add(v.build({ jit: .06 })); return w; })()); },
  lamas: () => { const w = new THREE.Group(), v = new Vox(); v.box(-8, 0, -1, 8, 1, 1, P.dbrown); v.box(-8, 19, -1, 8, 20, 1, P.dbrown); v.box(-8, 0, -1, -7, 20, 1, P.dbrown); v.box(7, 0, -1, 8, 20, 1, P.dbrown); w.add(v.build({ jit: .03 }));
    for (let i = 0; i < 6; i++) { const l = new Vox(); l.box(-7, 0, -1, 7, 1, 2, i % 2 ? P.brown : P.tan); const g = l.build({ jit: .03 }); g.position.set(0, -.5, -.5); const h = new THREE.Group(); h.add(g); h.position.set(0, 2 + i * 3, 0); h.name = 'l' + i; w.add(h); }
    return centra(w); },
  botijo: () => { const v = new Vox(); v.ball(0, 7, 0, 6, (x, y) => (y === 1 || y === 2) ? P.white : P.tan); v.cyl(0, 0, 12, 15, 1.6, P.tan); v.box(4, 9, 0, 8, 10, 1, P.tan); v.box(7, 10, 0, 8, 12, 1, P.tan); v.box(-2, 15, 0, 3, 16, 1, P.brown); v.box(-3, 12, 0, -2, 16, 1, P.brown); v.box(2, 12, 0, 3, 16, 1, P.brown);
    const w = new THREE.Group(); w.add(v.build({ jit: .05, centrar: true })); return w; },
  // —— Capricho: palacio neoclásico, marco dorado y llave antigua ——
  palacio_capricho: () => { const v = new Vox();
    v.box(-22, 0, -8, 22, 18, 8, (x, y, z) => (y === 0 || y === 9 || y === 17) ? P.white : (Math.abs(x) % 7 === 0 ? P.white : P.sand));
    for (const sx of [-1, 1]) v.box(sx > 0 ? 16 : -22, 18, -8, sx > 0 ? 22 : -16, 25, 8, (x, y) => y === 24 ? P.white : P.sand);
    for (let x = -19; x <= 19; x += 4) for (const y of [3, 12]) { if (Math.abs(x) < 4 && y === 3) continue; v.box(x, y, 7, x + 2, y + 4, 8, P.navy); v.box(x - 1, y + 4, 8, x + 3, y + 5, 9, P.white); }
    v.box(-3, 1, 7, 3, 9, 8, P.dbrown);
    for (const x of [-9, -5, 4, 8]) v.cyl(x, 12, 1, 17, 1.2, P.white);
    v.box(-11, 0, 8, 11, 1, 15, P.silver); v.box(-11, 17, 8, 11, 19, 15, P.white);
    for (let x = -11; x < 11; x += 2) v.box(x, 19, 13, x + 1, 21, 14, P.white); v.box(-11, 21, 8, 11, 22, 15, P.white);
    v.box(-23, 18, -9, 23, 19, 9, P.slate); for (let y = 19; y < 22; y++) v.box(-22 + (y - 18) * 2, y, -8 + (y - 18) * 2, 22 - (y - 18) * 2, y + 1, 8 - (y - 18) * 2, P.dslate);
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  marco_dorado: () => { const v = new Vox(); v.box(-13, -10, 0, 13, 10, 2, (x, y) => (Math.abs(x) > 11 || Math.abs(y) > 8) ? ((x + y) & 1 ? P.amber : P.yellow) : P.umber);
    for (const [x, y] of [[-13, -10], [12, -10], [-13, 9], [12, 9]]) v.box(x - 1, y - 1, 1, x + 2, y + 2, 3, P.yellow); v.luz(); const w = new THREE.Group(); w.add(v.build({ jit: .05, centrar: true })); return w; },
  llave: () => { const v = new Vox(); for (let a = 0; a < 64; a++) { const th = a / 64 * 6.283; v.set(Math.round(Math.cos(th) * 5) - 12, Math.round(Math.sin(th) * 5), 0, P.amber); v.set(Math.round(Math.cos(th) * 4) - 12, Math.round(Math.sin(th) * 4), 0, P.amber); }
    v.box(-7, -1, -1, 12, 1, 1, P.amber); v.box(8, -6, -1, 10, -1, 1, P.amber); v.box(11, -5, -1, 13, -1, 1, P.amber); v.box(-6, -2, -1, -5, 2, 1, P.yellow);
    const w = new THREE.Group(); w.add(v.build({ jit: .05, centrar: true })); return w; },
  // —— Klay: canasta, balón y jugador genérico (sin equipos ni números) ——
  canasta: () => { const v = new Vox(); v.box(-14, 0, -4, -6, 3, 4, P.dslate); v.box(-12, 3, -1, -10, 36, 1, P.steel); v.box(-12, 34, -1, 0, 36, 1, P.steel);
    v.box(0, 26, -9, 1, 38, 9, (x, y, z) => ((Math.abs(z) === 3 && y >= 29 && y <= 33) || ((y === 29 || y === 33) && Math.abs(z) <= 3) || Math.abs(z) === 8 || y === 26 || y === 37) ? P.red : P.white);
    for (let a = 0; a < 48; a++) { const th = a / 48 * 6.283; v.set(Math.round(4.5 + Math.cos(th) * 3), 30, Math.round(Math.sin(th) * 3), P.orange); }
    for (let y = 25; y < 30; y++) { const r = 3 - (30 - y) * .25; for (let a = 0; a < 16; a++) { const th = a / 16 * 6.283 + y; if ((a + y) % 2) v.set(Math.round(4.5 + Math.cos(th) * r), y, Math.round(Math.sin(th) * r), P.white); } }
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
  balon_basket: () => { const v = new Vox(); v.ball(0, 0, 0, 5, (x, y, z) => (Math.abs(x) < .6 || Math.abs(y) < .6 || Math.abs(Math.hypot(x, z) - 3.6) < .5) ? P.ink : P.orange); const w = new THREE.Group(); w.add(v.build({ jit: .04, centrar: true })); return w; },
  baloncestista_r: () => baloncestistaV(P.red, P.white),
  baloncestista_a: () => baloncestistaV(P.navy, P.white),
  baloncestista_v: () => baloncestistaV(P.green, P.amber),
});
function baloncestistaV(c1, c2) { const g = new THREE.Group(), v = new Vox();
  for (const x of [-2, 1]) { v.box(x, 0, -1, x + 2, 1, 2, P.white); v.box(x, 1, 0, x + 1, 9, 1, P.skin); v.box(x + 1, 1, 0, x + 2, 9, 1, P.brown); }
  v.box(-3, 8, -2, 4, 12, 2, c1); v.box(-3, 8, 1, 4, 9, 2, c2); v.box(-3, 12, -2, 4, 18, 2, (x, y) => (y === 17 || x === -3 || x === 3) ? c2 : c1);
  v.box(-1, 18, -1, 2, 19, 1, P.brown); v.box(-2, 19, -2, 3, 23, 2, P.brown); v.box(-2, 22, -2, 3, 24, 2, P.ink); v.set(-1, 21, 2, P.ink); v.set(1, 21, 2, P.ink);
  v.box(-5, 11, -1, -3, 18, 1, P.brown); g.add(v.build({ jit: .04 }));
  const a = new Vox(); a.box(-1, -8, -1, 1, 0, 1, P.brown); a.box(-1, -9, -1, 1, -8, 1, P.dbrown); const ga = a.build(); const h = new THREE.Group(); h.add(ga); h.position.set(4.5, 17.5, 0); h.name = 'brazo'; g.add(h);
  return g; }

Object.assign(FABE, {
  // —— Muros 1: el edificio de la Confluence de Lyon (7 plantas, ventanas hundidas en un muro gordo), vecinos con aire acondicionado y chimeneas; dos termómetros (fuera/dentro) ——
  lyon_confluence: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(); s.background = fondo; s.fog = new THREE.Fog(0xd8e8f8, 220, 460);
    luces(s, { cielo: 0xe0ecff, suelo: 0x506070, amb: 1.2, sol: 0xfff0d8, int: 2, dir: [-60, 90, 70], sombra: 130 });
    const v = new Vox(); v.box(-220, -2, -220, 220, 0, 240, (x, y, z) => (z > -120 && z < -90) ? P.blue : (z >= -90 && z < -86 ? P.silver : (((x >> 3) + (z >> 3)) & 1 ? P.silver : P.steel)));
    v.box(-18, 0, -12, 18, 37, 12, (x, y, z) => (y % 5 === 0) ? P.sand : P.tan);
    for (let f = 0; f < 7; f++) for (let x = -15; x < 15; x += 6) { const y = 1 + f * 5; for (let xx = x; xx < x + 3; xx++) for (let yy = y + 1; yy < y + 4; yy++) for (let z = 9; z < 12; z++) v.del(xx, yy, z); v.box(x, y + 1, 8, x + 3, y + 4, 9, P.navy); }
    v.box(-19, 37, -13, 19, 38, 13, P.brown);
    for (const [x0, h, col] of [[-74, 30, P.silver], [-48, 44, P.steel], [32, 40, P.silver], [58, 28, P.steel]]) { pisos(v, x0, -14, 20, h, col, 16); for (let y = 6; y < h; y += 8) v.box(x0 + 3, y, 2, x0 + 6, y + 2, 4, P.white); v.box(x0 + 14, h + 1, -4, x0 + 16, h + 6, -2, P.dslate); }
    s.add(v.build({ jit: .04 }));
    const B = new Bloques(260), H = new Bloques(200, true), c = cam(46); s.add(B.im, H.im);
    const lF = pantalla(16, 4, 160, 40), lD = pantalla(16, 4, 160, 40); rotular(lF, ['FUERA'], '#ffffff', '#3a4466', 28); rotular(lD, ['DENTRO'], '#ffffff', '#3e8948', 28); lF.m.position.set(-11, 12, 41.5); lD.m.position.set(11, 12, 41.5); lF.m.scale.setScalar(.6); lD.m.scale.setScalar(.6); s.add(lF.m, lD.m);
    const cielo = (k) => { fondo.copy(colLerp(0x8ac4f0, 0x3a2a5a, k)); s.fog.color.copy(colLerp(0xd8e8f8, 0x5a4a6a, k)); };
    const vecinos = (t) => { H.ini(); for (const [x0, h] of [[-74, 30], [-48, 44], [32, 40], [58, 28]]) { for (let y = 6; y < h; y += 8) for (let i = 0; i < 3; i++) { const u = (t * .8 + i / 3 + y * .1) % 1; H.pon(x0 + 4.5 + u * 6, y + 1 + u * 3, 5 + u * 4, .9 * (1 - u) + .2, .9 * (1 - u) + .2, .9, P.orange); }
      for (let i = 0; i < 4; i++) { const u = (t * .5 + i / 4) % 1; H.pon(x0 + 15 + Math.sin(t + i) * u * 2, h + 7 + u * 12, -3, 1.6 + u * 2, 1.6 + u * 2, 1.6, P.silver); } } H.fin(); };
    const termos = (on, t, kq, kw = 0) => { B.ini(); if (kw > 0) { const grueso = lerp(4, 9, kw); for (let y = 0; y < 8; y++) { for (let x = 0; x < 4; x++) B.pon(-15 + x * 2.5 + ((y & 1) ? 1.2 : 0), 1.2 + y * 2.4, 46, 2.3, 2.2, 4, P.silver); for (let x = 0; x < 4; x++) B.pon(4 + x * 2.5 + ((y & 1) ? 1.2 : 0), 1.2 + y * 2.4, 46 - (grueso - 4) / 2, 2.3, 2.2, grueso, (x + y) & 1 ? P.tan : P.brown); } B.pon(9, 20.5, 46 - (grueso - 4) / 2, 1, 1, grueso, P.yellow); } if (on) { const kf = .5 + .45 * Math.sin(t * 2.4); for (const x of [-11, 11]) B.pon(x, 7, 40, 1, 14, 1, P.dslate); termoB(B, -11, 16, 40, 16, kf, kf > .5 ? P.red : P.blue); termoB(B, 11, 16, 40, 16, .55, P.lime); } if (kq) interrB(B, 0, 41, 0, 1.6 * kq, P.yellow); B.fin(); lF.m.visible = lD.m.visible = on; };
    return { s, c, upd(t) { cielo(.3); vecinos(t); termos(false, t, 0); mira(c, [0, 30, 120], [0, 20, 0], .1); },
      acc: {
        edificio(lt, dur, t) { const q = qd(lt, dur); cielo(q * .6); vecinos(t); termos(false, t, 0); mira(c, [lerp(-50, -10, q), lerp(16, 28, q), lerp(130, 118, q)], [0, 18, 0], .08); },
        pregunta(lt, dur, t) { const q = qd(lt, dur); cielo(.6); vecinos(t); termos(true, t, ss(clamp(lt / .6, 0, 1))); mira(c, [lerp(-10, 6, q), 28, 150], [0, 26, 20], .1); },
        muro(lt, dur, t) { cielo(.6 - qd(lt, dur) * .4); vecinos(t); termos(false, t, 0, ss(clamp((lt - .6) / 1.6, 0, 1))); const q = qd(lt, dur * .7); mira(c, [lerp(0, 22, q), lerp(30, 34, q), lerp(120, 140, q)], [lerp(0, -1, q), lerp(20, 16, q), lerp(0, 44, q)], .08); },
      } };
  },
  // —— Muros 2: corte de un muro gordo de ladrillo (fuera a la izquierda, el salón a la derecha); el calor entra columna a columna; día → noche; invierno con nieve; lamas que se abren ——
  muro_corte: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(); s.background = fondo; s.fog = new THREE.Fog(0x8ac4f0, 240, 480);
    luces(s, { cielo: 0xe8f0ff, suelo: 0x605040, amb: 1.25, sol: 0xfff0d8, int: 1.8, dir: [-50, 80, 90], sombra: 90 });
    const v = new Vox(); v.box(-160, -2, -120, -8, 0, 200, P.sand); v.box(8, -2, -120, 160, 0, 200, (x, y, z) => z % 3 ? P.brown : P.dbrown); v.box(-8, -2, -120, 8, 0, 200, P.dbrown);
    v.box(13, 0, -14, 29, 5, -4, P.crimson); v.box(13, 5, -14, 29, 11, -11, P.crimson); v.box(46, 0, -18, 48, 14, -16, P.dslate); s.add(v.build({ jit: .04 }));
    const tele = pantalla(14, 9, 112, 72); tele.m.position.set(47, 18, -16.9 + 8); tele.m.rotation.y = -Math.PI / 2 + .3; tele.m.position.set(52, 16, 0); s.add(tele.m);
    const lam = actor('lamas', 1); lam.position.set(0, 34, 21.5); s.add(lam);
    const sol = bola(0xfff1a0, 5), luna = bola(0xe8e8ff, 3.5); s.add(sol, luna); const est = estrellas(s, 140, 200, 30);
    const rel = pantalla(9, 9, 72, 72); rel.m.position.set(-9, 49, -10); s.add(rel.m); const tmp = pantalla(16, 5, 160, 48); tmp.m.position.set(8, 49, -10); tmp.m.scale.setScalar(.75); s.add(tmp.m);
    const W = new Bloques(1100), A = new Bloques(400, true), G = new Bloques(80), c = cam(46); s.add(W.im, A.im, G.im);
    const muro = (calor) => { W.ini(); for (let i = 0; i < 8; i++) { const cc = colLerp(0xb86f50, 0xf77622, calor(i)); for (let y = 0; y < 16; y++) for (let z = 0; z < 8; z++) { if (y >= 12 && y < 15 && z >= 6) continue; const sh = (y & 1) ? 0 : 2.5;
      W.pon(-7 + i * 2, 1.25 + y * 2.5, -18 + z * 5 + sh * 0, 1.9, 2.4, 4.9, (z + y + i) % 5 ? cc : colLerp(cc.getHex(), 0x733e39, .3)); } } W.fin(); };
    const cielo = (k, inv) => { const day = inv ? 0xc0cbdc : 0x8ac4f0; fondo.copy(colLerp(day, 0x181a34, k)); s.fog.color.copy(fondo); est.visible = k > .6; };
    const astros = (a) => { sol.visible = a < 1; sol.position.set(lerp(-14, -32, a), lerp(58, 4, a * a), -30); luna.visible = a >= .9; luna.position.set(-22, 52, -40); };
    const gente = (t, n) => { G.ini(); for (let i = 0; i < n; i++) persona(G, 15 + i * 6, i === 1 ? 5 : 0, -8 + (i % 2) * 6, ROPA[i + 2], { s: 2.2, pelo: PELO[i] }); G.fin(); };
    const temp = (txt, col) => rotular(tmp, [txt], '#ffffff', col, 34);
    return { s, c, upd(t) { cielo(.2, false); astros(.2); muro(() => .3); A.ini(); A.fin(); gente(t, 2); relojP(rel, 14); temp('DENTRO 22°', '#3e8948'); ecualiza(tele, t, ''); mira(c, [0, 28, 175], [0, 22, 0], .1); },
      acc: {
        guarda(lt, dur, t) { const k = clamp(lt / dur, 0, 1) * .4; cielo(.05, false); astros(.15); muro(i => clamp(k * 9 - i, 0, 1)); relojP(rel, 12 + lt * .6); temp('DENTRO 22°', '#3e8948');
          A.ini(); for (let n = 0; n < 60; n++) { const u = (t * .9 + n / 60) % 1, sp = sol.position; A.pon(lerp(sp.x, -8.5, u), lerp(sp.y, 6 + (n * 7) % 34, u), lerp(sp.z, -16 + (n * 5) % 34, u), 1.2, 1.2, 1.2, n % 2 ? P.orange : P.yellow); } A.fin();
          gente(t, 2); ecualiza(tele, t, ''); const q = qd(lt, dur); mira(c, [lerp(-30, -6, q), 28, lerp(165, 175, q)], [-4, 22, 0], .1); },
        desfase(lt, dur, t) { const u = clamp(lt / (dur * .9), 0, 1), k = .4 + u * .6; cielo(u, false); astros(u); muro(i => clamp(k * 9 - i, 0, 1) * (1 - u * .3)); relojP(rel, 14 + u * 9); temp(u > .85 ? 'LLEGA EL CALOR' : 'DENTRO 22°', u > .85 ? '#a22633' : '#3e8948');
          A.ini(); if (u > .85) for (let n = 0; n < 40; n++) { const w = (t * .6 + n / 40) % 1; A.pon(9 + w * 30, 4 + (n * 7) % 30, -16 + (n * 5) % 30, 1, 1, 1, P.orange); } A.fin();
          gente(t, 2); ecualiza(tele, t, ''); mira(c, [0, 30, 178], [0, 24, 0], .1); },
        invierno(lt, dur, t) { cielo(.85, true); astros(1); const k = clamp(lt / dur, 0, 1); muro(i => clamp((i - 7 + k * 5) / 2, 0, 1) * .8); relojP(rel, 21 + k); temp('DENTRO 21°', '#3e8948');
          A.ini(); llueve(A, -120, -9, -60, 30, 0, 90, t, 220, P.white, 9, { copo: true }); for (let n = 0; n < 50; n++) { const w = (t * .5 + n / 50) % 1, x0 = 15 + (n % 3) * 6; A.pon(lerp(x0, 9.5, w * w), 8 + w * 26 + Math.sin(t * 3 + n) * 1.5, -6 + (n % 4) * 3, 1, 1, 1, n % 3 ? P.orange : P.amber); } A.fin();
          gente(t, 3); ecualiza(tele, t, ''); const q = qd(lt, dur); mira(c, [lerp(30, 10, q), 28, lerp(160, 175, q)], [6, 22, 0], .1); },
        lamas(lt, dur, t) { cielo(1, false); astros(1); const a = ss(clamp(lt / 1, 0, 1)); for (let i = 0; i < 6; i++) lam.getObjectByName('l' + i).rotation.x = lerp(1.45, .1, a); const k = clamp(lt / dur, 0, 1);
          muro(i => (1 - k) * .7); relojP(rel, 1 + k * 3); temp(k > .6 ? 'DENTRO 22°' : 'DENTRO 26°', k > .6 ? '#3e8948' : '#a22633');
          A.ini(); if (a > .3) for (let n = 0; n < 90; n++) { const w = (t * .7 + n / 90) % 1, x = lerp(-60, 50, w); A.pon(x, x < 8 ? 34 + Math.sin(n) * 4 : 34 - (x - 8) * .5 + Math.sin(n) * 4, -10 + (n * 7) % 36, 1.1, 1.1, 1.1, n % 2 ? P.cyan : P.white); } A.fin();
          gente(t, 2); ecualiza(tele, t, ''); const q = qd(lt, dur); mira(c, [lerp(-16, 0, q), lerp(40, 30, q), lerp(140, 175, q)], [0, lerp(30, 24, q), 0], .1); },
      } };
  },
  // —— Muros 3: un pueblo blanco en verano; la casa de piedra, cortada, muestra muros gordos y dentro fresco (botijo, ventilador) ——
  casa_pueblo: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a78d0, 0x7ab8f0, 0xf0e8d0]); s.fog = new THREE.Fog(0xf0e8d0, 220, 460);
    luces(s, { cielo: 0xfff4e0, suelo: 0x806050, amb: 1.15, sol: 0xfff0c0, int: 2.4, dir: [-60, 100, 70], sombra: 120 });
    const v = new Vox(); v.box(-220, -2, -220, 220, 0, 220, (x, y, z) => hsh(x >> 2, 1, z >> 2) > .7 ? P.tan : P.sand);
    for (const [x, z, w, h] of [[-80, -40, 24, 18], [-50, -70, 20, 22], [40, -60, 26, 16], [70, -30, 20, 20], [-90, 10, 18, 14], [80, 20, 20, 16]]) { v.box(x, 0, z, x + w, h, z + 16, P.white); v.box(x - 1, h, z - 1, x + w + 1, h + 2, z + 17, P.crimson); v.box(x + 4, 4, z + 16, x + 7, 10, z + 17, P.dbrown); }
    for (let x = -220; x < 220; x += 2) { const h = 30 + Math.sin(x * .03) * 14 + Math.sin(x * .11) * 5; v.box(x, 0, -200, x + 2, h, -180, P.brown); }
    v.box(-26, 0, -16, 26, 2, 16, P.silver);                                                            // suelo de baldosa
    v.box(-26, 0, -22, 26, 26, -16, (x, y) => hsh(x, y, 5) > .5 ? P.silver : P.steel); for (const sx of [-1, 1]) v.box(sx > 0 ? 20 : -26, 0, -22, sx > 0 ? 26 : -20, 26, 16, (x, y, z) => (z === 15) ? P.white : (hsh(x, y, z) > .5 ? P.silver : P.steel));
    v.box(-28, 26, -24, 28, 28, 18, P.crimson); v.box(-4, 2, -6, 8, 8, 2, P.dbrown); v.box(-4, 8, -7, 8, 9, 3, P.brown); for (const [x, z] of [[-3, -5], [7, -5], [-3, 1], [7, 1]]) v.box(x, 2, z, x + 1, 8, z + 1, P.dbrown);
    s.add(v.build({ jit: .05 }));
    const bot = actor('botijo', .6); bot.position.set(2, 13.5, -2); s.add(bot);
    const tF = pantalla(16, 5, 160, 48), tD = pantalla(16, 5, 160, 48); rotular(tF, ['FUERA 35°'], '#ffffff', '#a22633', 32); rotular(tD, ['DENTRO 24°'], '#ffffff', '#124e89', 32); tF.m.position.set(-30, 36, 22); tD.m.position.set(0, 20, -15.5); s.add(tF.m, tD.m);
    const B = new Bloques(300, true), G = new Bloques(40), c = cam(46); s.add(B.im, G.im);
    const vida = (t) => { B.ini(); for (let n = 0; n < 120; n++) { const u = (t * .35 + n / 120) % 1; B.pon(-120 + (n * 37) % 240 + Math.sin(t * 2 + n) * 2, u * 40, 24 + (n * 13) % 60, .8, .8, .8, n % 2 ? P.amber : P.orange); }
      for (let n = 0; n < 30; n++) { const u = (t * .5 + n / 30) % 1; B.pon(-18 + u * 34, 10 + Math.sin(u * 6 + n) * 3, -10 + (n % 5) * 4, .7, .7, .7, P.cyan); } B.fin();
      G.ini(); persona(G, -12, 2, 4, P.navy, { s: 2.1, pelo: P.steel }); G.pon(-12 + Math.sin(t * 6) * .8, 14, 6, 2, 2, .3, P.amber); G.fin(); };
    return { s, c, upd(t) { vida(t); mira(c, [0, 34, 130], [0, 16, 0], .1); },
      acc: {
        pueblo(lt, dur, t) { vida(t); const q = qd(lt, dur); mira(c, [lerp(-40, 0, q), lerp(50, 28, q), lerp(170, 115, q)], [0, lerp(18, 14, q), 0], .08); },
        final(lt, dur, t) { vida(t); const q = qd(lt, dur); mira(c, [lerp(0, 30, q), lerp(28, 60, q), lerp(115, 190, q)], [0, 14, -20], .1); },
      } };
  },
  // —— Capricho 1: jardín de la Alameda de Osuna con setos, árboles y estanque; el palacio sobre su terraza; las puertas se abren y entra la gente ——
  alameda_osuna: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x8ac4f0); s.background = fondo; s.fog = new THREE.Fog(0xd8e8f0, 220, 460);
    luces(s, { cielo: 0xf0f4ff, suelo: 0x406040, amb: 1.2, sol: 0xfff0d0, int: 2.1, dir: [-60, 90, 80], sombra: 130 });
    const v = new Vox(); v.box(-220, -2, -220, 220, 0, 240, (x, y, z) => (Math.abs(x) < 6 && z > -20) || (Math.abs(z - 30) < 3) ? P.sand : (hsh(x >> 2, 2, z >> 2) > .6 ? P.lime : P.green));
    v.box(-30, 0, -44, 30, 2, -16, P.silver); v.box(-6, 0, -16, 6, 1, -12, P.silver);
    for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 3) v.box(sx * (16 + i * 6), 0, 8 + j * 8, sx * (16 + i * 6) + 4 * sx, 4, 8 + j * 8 + 5, P.dgreen);
    v.box(40, -1, -40, 80, 0, -10, P.blue);
    for (let i = 0; i < 16; i++) { const x = (i % 2 ? 1 : -1) * (40 + hsh(i, 1, 1) * 120), z = -100 + hsh(i, 2, 1) * 150; if (Math.abs(x) < 34 && z > -50) continue; v.box(x, 0, z, x + 2, 12, z + 2, P.dbrown); v.ball(x + 1, 18, z + 1, 7, hsh(i, 3, 1) > .5 ? P.green : P.dgreen); }
    s.add(v.build({ jit: .05 }));
    const pal = actor('palacio_capricho', 1); pal.position.set(0, 2, -30); s.add(pal);
    const ll = actor('llave', .9); s.add(ll);
    const D = new Bloques(40), G = new Bloques(260), c = cam(46); s.add(D.im, G.im);
    const puertas = (k) => { D.ini(); for (const sx of [-1, 1]) { const a = k * 1.6; D.pon(sx * 3 - sx * 1.5 * Math.cos(a), 6, -21.2 + 1.5 * Math.sin(a), 3, 8, .6, P.brown, sx * a); } D.fin(); };
    const gente = (t, k, n = 36) => { G.ini(); for (let i = 0; i < n; i++) { const d = i * 3 - k * 70; if (d < -14) continue; const z = -14 + d, x = (i % 2 ? 1.4 : -1.4) + (d < 0 ? 0 : 0); if (z > 110) continue; persona(G, x, Math.abs(Math.sin(t * 6 + i)) * .3 * (k > 0 ? 1 : 0), z, ROPA[i % ROPA.length], { s: 1.05, pelo: PELO[i % 5] }); } G.fin(); };
    const base = () => { tinte(pal, 0xffffff); pal.scale.set(1, 1, 1); ll.visible = false; fondo.setHex(0x8ac4f0); };
    return { s, c, upd(t) { base(); puertas(1); gente(t, .3); mira(c, [0, 34, 90], [0, 12, -24], .1); },
      acc: {
        puertas(lt, dur, t) { base(); const k = ss(clamp((lt - .3) / 1.4, 0, 1)); puertas(k); gente(t, Math.max(0, lt - 1.2) / dur * .5); const q = qd(lt, dur); mira(c, [lerp(-30, 0, q), lerp(40, 28, q), lerp(130, 84, q)], [0, 12, -24], .1); },
        pregunta(lt, dur, t) { base(); puertas(0); gente(t, 0, 10); ll.visible = true; ll.position.set(0, 34 + Math.sin(t * 2) * 1.5, -8); ll.rotation.set(0, t * 1.4, .3); const q = qd(lt, dur); mira(c, [lerp(20, -10, q), 32, lerp(96, 92, q)], [0, 18, -20], .1); },
        obra(lt, dur, t) { tinte(pal, 0xffffff); ll.visible = false; fondo.setHex(0xe8c890); const k = ss(clamp(lt / (dur * .85), 0, 1)); pal.scale.set(1, Math.max(.03, k), 1); puertas(0);
          G.ini(); for (let i = 0; i < 10; i++) { const x = -26 + i * 6; persona(G, x, 0, -12 + (i % 2) * 4, [P.tan, P.brown, P.white][i % 3], { s: 1.05, ag: Math.max(0, Math.sin(t * 4 + i)) * .5 }); }
          for (let i = 0; i < 12; i++) { G.pon(-26 + i * 4.6, (2 + k * 26) / 2 + 2, -15.2, .5, 2 + k * 26, .5, P.dbrown); } G.pon(0, 2 + k * 26 + 2, -15.2, 54, .4, .5, P.dbrown); G.fin();
          const q = qd(lt, dur); mira(c, [lerp(30, 10, q), lerp(26, 32, q), lerp(100, 92, q)], [0, 12, -26], .1); },
      } };
  },
  // —— Capricho 2: los siglos; subasta por deudas con dueños que cambian, el Ayuntamiento compra la finca (el palacio sigue tapiado) y las obras lo abren ——
  capricho_siglos: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(); s.background = fondo; s.fog = new THREE.Fog(0xc0b8a8, 200, 420);
    luces(s, { cielo: 0xf0e8d8, suelo: 0x505040, amb: 1.15, sol: 0xfff0d0, int: 1.9, dir: [-60, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-220, -2, -220, 220, 0, 240, P.dgreen); v.box(-6, 0, -16, 6, 1, 120, P.sand); s.add(v.build({ jit: .05 }));
    const pal = actor('palacio_capricho', 1); pal.position.set(0, 0, -30); s.add(pal);
    const car = pantalla(24, 8, 300, 100); car.m.position.set(-13, 24, 22); car.m.scale.setScalar(.55); car.m.rotation.y = .15; s.add(car.m);
    const B = new Bloques(500), G = new Bloques(300), C = new Bloques(300, true), c = cam(46); s.add(B.im, G.im, C.im);
    const tablas = (k) => { for (let x = -19; x <= 19; x += 4) for (const y of [3, 12]) { if (Math.abs(x) < 4 && y === 3) continue; if (hsh(x, y, 3) < k) { B.pon(x + 1, y + 2, -21.3, 3, .8, .5, P.brown); B.pon(x + 1, y + 2, -21.3, .8, 4.4, .5, P.dbrown); } }
      if (k > 0) { B.pon(0, 5, -21.2, 6, 8, .4, P.dbrown); B.pon(0, 5, -20.9, 7, .8, .4, P.ink); } };
    const suelo = (verde) => { fondo.copy(colLerp(0xc8b090, 0x8ac4f0, verde)); s.fog.color.copy(fondo); };
    return { s, c, upd(t) { tinte(pal, 0xffffff); suelo(1); B.ini(); B.fin(); G.ini(); G.fin(); C.ini(); C.fin(); rotular(car, ['ABIERTO'], '#ffffff', '#3e8948', 54); mira(c, [0, 30, 100], [0, 14, -20], .1); },
      acc: {
        subasta(lt, dur, t) { tinte(pal, 0xb8a890); suelo(0); rotular(car, ['SE SUBASTA'], '#ffffff', '#a22633', 46); B.ini(); tablas(0);
          B.pon(14, 3, 10, 10, 6, 5, P.dbrown); const m = Math.max(0, Math.sin(t * 8)); B.pon(16, 7 + m * 2, 10, 1, 3, 1, P.brown); B.pon(16, 8.5 + m * 2, 10, 3, 1.4, 1.4, P.dbrown); B.fin();
          G.ini(); persona(G, 14, 0, 4, P.ink, { s: 1.8, pelo: P.steel }); const turno = Math.floor(lt / 1.2) % 3; for (let i = 0; i < 9; i++) { const x = -10 + (i % 3) * 8, z = 26 + (i / 3 | 0) * 8; const up = (Math.floor(t * 2) + i) % 4 === 0; persona(G, x, 0, z, [ [P.plum, P.navy, P.crimson], [P.brown, P.dslate, P.amber], [P.teal, P.slate, P.rose] ][turno][i % 3], { s: 1.05, pelo: PELO[(i + turno) % 5] }); if (up) G.pon(x + .8, 9, z, .8, .8, .3, P.white); } G.fin();
          C.ini(); for (let i = 0; i < 20; i++) { const u = (t * .6 + i / 20) % 1; monedaB(C, lerp(14, -20 + (i % 5) * 10, u), 10 + Math.sin(u * 3.14) * 14, lerp(10, 40, u), P.amber, .8); } C.fin();
          const q = qd(lt, dur); mira(c, [lerp(-20, 10, q), 30, lerp(110, 100, q)], [0, 12, 0], .1); },
        compra(lt, dur, t) { tinte(pal, 0x9a9490); const k = ss(clamp(lt / 1.2, 0, 1)); suelo(k * .7); rotular(car, lt < 1 ? ['SE VENDE'] : ['MADRID', 'CERRADO'], '#ffffff', lt < 1 ? '#a22633' : '#124e89', 40); B.ini(); tablas(1); B.fin();
          G.ini(); for (let i = 0; i < 6; i++) persona(G, -16 + i * 6, 0, 30, ROPA[i], { s: 1.05, pelo: PELO[i % 5] }); G.fin(); C.ini(); for (let i = 0; i < 40; i++) { const r = 40 + (i % 8) * 8, a = i * .7; C.pon(Math.cos(a) * r, 1, -20 + Math.sin(a) * r * .6, 2.5 * k, 2.5 * k, 2.5 * k, P.lime); } C.fin();
          const q = qd(lt, dur); mira(c, [lerp(10, -10, q), 34, lerp(100, 110, q)], [0, 14, -20], .1); },
        obras(lt, dur, t) { const k = clamp(lt / (dur * .75), 0, 1); tinte(pal, colLerp(0x9a9490, 0xffffff, k).getHex()); suelo(1); rotular(car, k < 1 ? ['OBRAS'] : ['ABIERTO'], '#ffffff', k < 1 ? '#f77622' : '#3e8948', 54);
          B.ini(); tablas(1 - k); if (k < 1) { for (let i = 0; i < 12; i++) B.pon(-24 + i * 4.4, 13, -20, .5, 26, .5, P.steel); for (const y of [9, 18]) B.pon(0, y, -20, 54, .5, .6, P.steel); }
          B.pon(40, 30, -40, 2, 60, 2, P.amber); B.pon(28, 59, -40, 40, 2, 2, P.amber); B.pon(14 + Math.sin(t) * 6, 50, -40, .4, 16, .4, P.ink); B.pon(14 + Math.sin(t) * 6, 41, -40, 4, 2, 4, P.silver); B.fin();
          G.ini(); for (let i = 0; i < 6; i++) persona(G, -20 + i * 8, 0, -12, P.orange, { s: 1.05, pelo: P.yellow, ag: Math.max(0, Math.sin(t * 5 + i)) * .4 }); G.fin();
          C.ini(); const n = Math.round(90 * k); for (let i = 0; i < n; i++) monedaB(C, 16 + (i % 3) * 3, 1 + (i / 3 | 0) * .55, 14 + (i % 2) * 3, P.amber, 1); C.fin();
          const q = qd(lt, dur); mira(c, [lerp(30, 0, q), lerp(26, 30, q), lerp(110, 96, q)], [lerp(10, 0, q), 14, -16], .1); },
      } };
  },
  // —— Capricho 3: el salón de la duquesa: suelo de mosaico, dos marcos dorados con escenas campestres genéricas y el mosaico que se forma tesela a tesela ——
  salon_duquesa: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x3a2a20); s.fog = new THREE.Fog(0x3a2a20, 200, 360);
    luces(s, { cielo: 0xfff0d8, suelo: 0x605040, amb: 1.2, sol: 0xfff0d0, int: 1.4, dir: [20, 90, 90], sombra: 90 });
    const v = new Vox(); v.box(-70, -2, -40, 70, 0, 160, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.sand : P.tan); v.box(-70, 0, -42, 70, 70, -40, (x, y) => (y === 6 || y === 50 || y === 51) ? P.white : (Math.abs(x) % 22 === 0 ? P.white : 0xf4dcc0));
    for (const sx of [-1, 1]) v.box(sx > 0 ? 68 : -70, 0, -40, sx > 0 ? 70 : -68, 70, 160, 0xf4dcc0); s.add(v.build({ jit: .03 }));
    const fr = [-20, 20].map((x, i) => { const m = actor('marco_dorado', 1); s.add(m); const p = pantalla(22, 16, 176, 128); s.add(p.m); return { m, p, x }; });
    const pinta = (P2, tipo, t) => { const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height; const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#7ab0d8'); gr.addColorStop(.6, '#d8e0c0'); gr.addColorStop(1, '#5a7040'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
      g.fillStyle = '#3e6a3a'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(20 + i * 36, H2 * .62, 22, 0, 7); g.fill(); } g.fillStyle = '#4a3020';
      if (tipo === 0) { g.fillRect(40, 30, 6, 70); g.fillRect(130, 30, 6, 70); const a = Math.sin(t * 2) * .5; const px = 88 + Math.sin(a) * 40, py = 30 + Math.cos(a) * 40; g.strokeStyle = '#4a3020'; g.lineWidth = 2; g.beginPath(); g.moveTo(43, 32); g.lineTo(px, py); g.lineTo(133, 32); g.stroke(); g.fillStyle = '#f6f0e0'; g.fillRect(px - 5, py - 12, 10, 14); g.fillStyle = '#e8b796'; g.fillRect(px - 3, py - 18, 6, 6); }
      else { g.fillStyle = '#c8b080'; g.fillRect(0, H2 * .75, W2, 10); for (let i = 0; i < 4; i++) { const x = 40 + i * 30; g.fillStyle = ['#a22633', '#f6f0e0', '#124e89', '#feae34'][i]; g.fillRect(x, H2 * .58, 8, 18); g.fillStyle = '#e8b796'; g.fillRect(x + 1, H2 * .52, 6, 6); } }
      tex.needsUpdate = true; };
    const B = new Bloques(800), L = new Bloques(60, true), c = cam(46); s.add(B.im, L.im);
    const tes = (x, z) => { const bx = Math.abs(x), bz = Math.abs(z); if (bx > 15 || bz > 10) return P.ink; if (bx > 13 || bz > 8) return ((x + z) & 1) ? P.crimson : P.ink; const r = Math.hypot(x * .9, z * 1.3); if (r < 3) return P.amber; if (Math.abs(r - 5) < .8) return P.dbrown; if (Math.abs(r - 8) < .7) return P.crimson;
      const a = Math.atan2(z, x); return (Math.sin(a * 6) > .3 && r < 11) ? P.brown : (hsh(x, z, 3) > .5 ? P.sand : P.tan); };
    const mosaico = (k, t) => { B.ini(); for (let x = -16; x <= 16; x++) for (let z = -11; z <= 11; z++) { const d = (Math.abs(x) + Math.abs(z)) / 27, on = k > d; const col = on ? tes(x, z) : P.silver; B.pon(x * 1.8, .4 + (on && k - d < .08 ? (k - d) * 20 : 0), 40 + z * 1.8, 1.7, .8, 1.7, col); } B.fin(); };
    const cuadros = (k, t) => { fr.forEach(({ m, p, x }, i) => { const u = ss(clamp(k * 2 - i * .5, 0, 1)); m.position.set(x, lerp(90, 30, u), -38); p.m.position.set(x, lerp(90, 30, u), -36.8); pinta(p, i, t); });
      L.ini(); fr.forEach(({ x }, i) => { if (k > .9) for (let n = 0; n < 8; n++) L.pon(x + (n - 4) * 1.2, 52, -34, .8, .8, .8, P.yellow); }); L.fin(); };
    return { s, c, upd(t) { mosaico(2, t); cuadros(1, t); mira(c, [0, 34, 110], [0, 26, 0], .1); },
      acc: {
        goya(lt, dur, t) { mosaico(0, t); cuadros(clamp(lt / (dur * .6), 0, 1), t); const q = qd(lt, dur); mira(c, [lerp(-14, 0, q), lerp(30, 32, q), lerp(120, 96, q)], [0, 28, -30], .1); },
        mosaico(lt, dur, t) { mosaico(clamp(lt / (dur * .75), 0, 1.2) * 1.1, t); cuadros(1, t); const q = qd(lt, dur * .6); mira(c, [0, lerp(40, 96, q), lerp(110, 72, q)], [0, 0, lerp(10, 38, q)], .06); },
        final(lt, dur, t) { mosaico(2, t); cuadros(1, t); const q = qd(lt, dur); mira(c, [Math.sin(t * .3) * 10, lerp(80, 40, q), lerp(80, 120, q)], [0, lerp(4, 24, q), lerp(36, 0, q)], .08); },
      } };
  },
  // —— Klay 1: pabellón de noche; tiro desde la línea de tres (7,24 m) con el público detrás; fallos seguidos y el triple ——
  pabellon_noche: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x0e0c18); s.fog = new THREE.Fog(0x0e0c18, 260, 520);
    luces(s, { cielo: 0xf0e8ff, suelo: 0x403020, amb: 1.25, sol: 0xfff0e0, int: 1.6, dir: [30, 120, 60], sombra: 170, mira: [-80, 0, 0] });
    const HX = -120, HY = 30;
    const v = new Vox(); v.box(-180, -2, -100, 120, 0, 100, (x, y, z) => { const d = Math.hypot(x - HX, z); if (Math.abs(d - 40) < .8 && x > HX - 4) return P.white; if (x > HX - 4 && x < HX + 22 && Math.abs(z) < 12) return (Math.abs(z) > 11 || x > HX + 20) ? P.white : P.crimson; if (Math.abs(z) > 78) return P.white; return (z & 3) === 0 ? P.brown : P.tan; });
    for (let r = 0; r < 8; r++) { v.box(-210 - r * 6, r * 4, -110, -204 - r * 6, r * 4 + 4, 110, P.dslate); v.box(-180, r * 4, -100 - r * 6 - 6, 120, r * 4 + 4, -100 - r * 6, P.dslate); }
    s.add(v.build({ jit: .04 }));
    const can = actor('canasta', 1); can.position.set(HX - 4.5, 0, 0); s.add(can);
    const jug = actor('baloncestista_r', 1), def = actor('baloncestista_a', 1); s.add(jug, def); const bal = actor('balon_basket', .42); s.add(bal);
    const mar = pantalla(36, 12, 360, 120); mar.m.position.set(HX + 21, 50, -40); mar.m.scale.setScalar(.8); s.add(mar.m);
    const G = new Bloques(700), C = new Bloques(300, true), K = new Bloques(40, true), c = cam(46); s.add(G.im, C.im, K.im);
    const PX = HX + 43, P0 = [PX - 2, 26, -2], RIM = [HX, HY + 1, 0]; const CAM = (dx = 0, dz = 0, dy = 0) => mira(c, [HX + 21 + dx, 36 + dy, 172 + dz], [HX + 21 + dx * .5, 26, 0], .1);
    const publico = (t, salto) => { G.ini(); for (let r = 0; r < 8; r++) for (let i = 0; i < 30; i++) { const j = salto * Math.max(0, Math.sin(t * 9 + i + r)) * 2; persona(G, -207 - r * 6, r * 4 + 4 + j, -100 + i * 7, ROPA[(i + r) % ROPA.length], { s: 1.7, pelo: PELO[(i * 3 + r) % 5] }); }
      for (let r = 0; r < 6; r++) for (let i = 0; i < 30; i++) { const j = salto * Math.max(0, Math.sin(t * 9 + i * 1.3 + r)) * 2; persona(G, -170 + i * 9, r * 4 + 4 + j, -103 - r * 6, ROPA[(i * 5 + r) % ROPA.length], { s: 1.7, pelo: PELO[(i + r) % 5] }); } G.fin(); };
    const lanza = (u, mete) => { if (u < 0) { bal.position.set(P0[0] + 1, 14 + Math.abs(Math.sin(-u * 9)) * 0 + 12, P0[2]); return; }
      if (u <= 1) { const p = tiroP(P0, RIM, 14, u); bal.position.set(...p); bal.rotation.z = u * 8; return; }
      const w = u - 1; if (mete) bal.position.set(HX, HY - w * 30, 0); else bal.position.set(HX + 4 + w * 20, Math.max(2.5, HY + 4 + w * 10 - w * w * 40), w * 10); };
    const brazo = (k) => { jug.getObjectByName('brazo').rotation.x = -k * 2.8; };
    const pose0 = (salta) => { jug.position.set(PX, salta, -2); jug.rotation.y = -Math.PI / 2; def.position.set(PX - 14, 0, -18); def.rotation.y = Math.PI / 2 + .6; };
    const marc = (txt, col = '#fee761') => rotular(mar, [txt], col, '#181425', 64);
    const red = (u) => { K.ini(); if (u > 1 && u < 1.6) for (let n = 0; n < 30; n++) { const a = n * .9, r = (u - 1) * 24; K.pon(HX + Math.cos(a) * r, HY + Math.sin(a * 1.3) * r * .5 + 4, Math.sin(a) * r, .9, .9, .9, n % 2 ? P.yellow : P.white); } K.fin(); };
    return { s, c, upd(t) { pose0(0); brazo(0); lanza(-1); publico(t, 0); marc('3'); C.ini(); C.fin(); red(0); CAM(); },
      acc: {
        triple(lt, dur, t) { const per = 2, u = ((lt % per) - .4) / 1.1, n = Math.floor(lt / per); pose0(u > 0 && u < .3 ? Math.sin(u / .3 * Math.PI) * 3 : 0); brazo(u < 0 ? clamp((u + .4) / .4, 0, 1) * .5 : (u < .3 ? 1 : Math.max(0, 1 - (u - .3) * 2))); lanza(u, true); red(u);
          publico(t, u > 1 ? 1 : 0); marc('+3'); C.ini(); C.fin(); const q = qd(lt, dur); CAM(lerp(-14, 6, q), lerp(10, -10, q)); },
        pregunta(lt, dur, t) { pose0(0); brazo(.25); bal.position.set(PX - 3, 2.5 + Math.abs(Math.sin(t * 5)) * 9, 2); publico(t, 0); marc('?'); C.ini(); interrB(C, HX + 2, 42, 0, 1.4, P.yellow); C.fin(); red(0); const q = qd(lt, dur); CAM(lerp(8, -6, q), 0); },
        remonta(lt, dur, t) { const per = .62, n = Math.floor(lt / per), fin = n >= 7, ul = fin ? (lt - 7 * per) / 1 : ((lt % per) / per) * 1.4 - .2; pose0(0);
          brazo(ul > 0 && ul < .4 ? 1 : 0); lanza(ul, fin); red(fin ? ul : 0); publico(t, fin && ul > 1 ? 1 : 0); marc(fin && ul > 1 ? '¡TRIPLE!' : `FALLOS: ${Math.min(7, n + (ul > 1 ? 1 : 0))}`, fin && ul > 1 ? '#63c74d' : '#e43b44'); C.ini(); C.fin();
          const q = qd(lt, dur); CAM(lerp(-8, 8, q), lerp(0, -12, q)); },
      } };
  },
  // —— Klay 2: columnas de balones (cada piso, unos cien triples): la roja adelanta a la gris, el marcador del partido y el podio de la historia ——
  columnas_triples: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x14101e); s.fog = new THREE.Fog(0x14101e, 260, 520);
    luces(s, { cielo: 0xe8e0ff, suelo: 0x403040, amb: 1.25, sol: 0xfff0e0, int: 1.5, dir: [-40, 120, 90], sombra: 160 });
    const v = new Vox(); v.box(-160, -2, -120, 160, 0, 240, (x, y, z) => (z & 3) === 0 ? P.brown : P.tan); v.box(-160, 0, -122, 160, 200, -120, P.night); s.add(v.build({ jit: .04 }));
    const COL = [['CURRY', 42.91, P.blue, -36], ['HARDEN', 34.42, P.crimson, -12], ['THOMPSON', 29.75, P.red, 12], ['ALLEN', 29.73, P.silver, 36]];
    const et = COL.map(([n, , , x]) => { const p = pantalla(20, 5, 240, 60); rotular(p, [n], '#ffffff', '#181425', 34); p.m.scale.setScalar(.55); s.add(p.m); return p; });
    const mar = pantalla(44, 16, 360, 130); mar.m.position.set(0, 46, -60); s.add(mar.m);
    const B = new Bloques(1300), C = new Bloques(400, true), G = new Bloques(200), c = cam(46); s.add(B.im, C.im, G.im);
    const S = 3.2; const col = (x, n, color, glow) => { const f = Math.floor(n), r = n - f; for (let i = 0; i < f; i++) { B.pon(x, 1.6 + i * S, 0, 6, S - .3, 6, i % 2 ? color : colLerp(color, 0x181425, .2)); B.pon(x, 1.6 + i * S, 3.05, 6.1, .35, .2, P.ink); } if (r > .02) B.pon(x, i0(f) + r * S / 2, 0, 6, r * S, 6, glow ? P.yellow : color); };
    const i0 = (f) => .1 + f * S;
    const linea = (y) => { C.pon(24, y, 3.4, 30, .5, .5, P.yellow); };
    const conf = (t) => { for (let n = 0; n < 220; n++) { const u = (t * .4 + hsh(n, 1, 4)) % 1; C.pon(-60 + hsh(n, 2, 4) * 120, 90 - u * 90, -30 + hsh(n, 3, 4) * 70, .9, .9, .9, [P.red, P.yellow, P.white, P.cyan][n % 4]); } };
    const vis = (arr, hs) => et.forEach((p, i) => { p.m.visible = arr.includes(i); p.m.position.set(COL[i][3], (hs ? hs[i] : COL[i][1]) * S + 6, 4); });
    return { s, c, upd(t) { vis([0, 1, 2, 3]); B.ini(); COL.forEach(([, n, cc, x]) => col(x, n, cc)); B.fin(); C.ini(); C.fin(); G.ini(); G.fin(); mar.m.visible = false; mira(c, [0, 70, 220], [0, 66, 0], .1); },
      acc: {
        adelanta(lt, dur, t) { vis([2, 3], [24, 24, 24, 24]); et.forEach(p => p.m.scale.setScalar(.8)); mar.m.visible = false; const k = clamp((lt - .5) / (dur * .6), 0, 1), extra = k < .5 ? 0 : (k < 1 ? 1 : 2); B.ini(); col(36, 29.73, P.silver); col(12, 27.75 + extra + (k >= 1 ? 0 : 0), P.red, k >= 1); B.fin();
          C.ini(); linea(i0(29) + .73 * S); if (k < 1) { const ph = (k * 2) % 1, y = lerp(130, i0(28 + extra) + S, ph * ph); C.pon(12, y, 0, 5, 5, 5, P.orange); } C.fin(); G.ini(); G.fin();
          const q = qd(lt, dur); mira(c, [lerp(40, 28, q), lerp(80, 96, q), lerp(110, 90, q)], [24, lerp(80, 92, q), 0], .1); },
        gana(lt, dur, t) { vis([]); mar.m.visible = true; rotular(mar, ['MIAMI 125', 'WASHINGTON 121'], ['#e43b44', '#c0cbdc'], '#181425', 44); B.ini(); B.fin(); C.ini(); conf(t); C.fin();
          G.ini(); for (let i = 0; i < 10; i++) { const j = Math.max(0, Math.sin(t * 8 + i)) * 4; G.pon(-30 + i * 6.5, 6 + j, 10, 3, 12, 2, P.red); G.pon(-30 + i * 6.5, 14 + j, 10, 2.4, 3, 2, P.brown); G.pon(-30 + i * 6.5 + 1.8, 15 + j + 2, 10, .8, 5, .8, P.brown); } G.fin();
          const q = qd(lt, dur); mira(c, [lerp(-10, 0, q), 12, lerp(110, 120, q)], [0, 34, -20], .1); },
        podio(lt, dur, t) { const k = qd(lt, dur * .5); vis([0, 1, 2, 3], COL.map(([, n], i) => i < 2 ? lerp(29, n, k) : n)); et.forEach(p => p.m.scale.setScalar(.95)); mar.m.visible = false; B.ini(); COL.forEach(([, n, cc, x], i) => col(x, i < 2 ? lerp(29, n, k) : n, cc)); B.fin(); C.ini(); C.fin(); G.ini(); G.fin();
          const q = qd(lt, dur); mira(c, [lerp(10, -10, q), lerp(60, 90, q), lerp(230, 250, q)], [0, lerp(60, 80, q), 0], .1); },
      } };
  },
  // —— Klay 3: una cancha de 1979; un carrito pinta el arco de tres y un jugador lo estrena desde fuera ——
  cancha_1979: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a2a20, 0x6a4a30, 0x8a6a40]); s.fog = new THREE.Fog(0x5a4030, 240, 480);
    luces(s, { cielo: 0xfff0d0, suelo: 0x604030, amb: 1.3, sol: 0xffe8c0, int: 1.5, dir: [30, 120, 70], sombra: 170, mira: [-80, 0, 0] });
    const HX = -120, HY = 30; const v = new Vox(); v.box(-180, -2, -100, 120, 0, 100, (x, y, z) => (x > HX - 4 && x < HX + 22 && Math.abs(z) < 12) ? ((Math.abs(z) > 11 || x > HX + 20) ? P.white : P.navy) : ((z & 3) === 0 ? P.tan : P.sand));
    for (let r = 0; r < 6; r++) v.box(-210 - r * 6, r * 4, -110, -204 - r * 6, r * 4 + 4, 110, P.brown); s.add(v.build({ jit: .05 }));
    const can = actor('canasta', 1); can.position.set(HX - 4.5, 0, 0); s.add(can); const jug = actor('baloncestista_v', 1); s.add(jug); const bal = actor('balon_basket', .42); s.add(bal);
    const mar = pantalla(30, 10, 300, 100); mar.m.position.set(HX + 23, 50, -40); mar.m.scale.setScalar(.8); s.add(mar.m);
    const L = new Bloques(260, true), M = new Bloques(40), G = new Bloques(400), c = cam(46); s.add(L.im, M.im, G.im);
    const arco = (k) => { L.ini(); const n = Math.round(200 * k); for (let i = 0; i < n; i++) { const a = -1.45 + i / 200 * 2.9; L.pon(HX + Math.cos(a) * 40, .1, Math.sin(a) * 40, 1.6, .25, 1.6, P.white); } L.fin();
      const a = -1.45 + k * 2.9; M.ini(); const x = HX + Math.cos(a) * 40, z = Math.sin(a) * 40; M.pon(x, 3, z, 5, 4, 4, P.red, -a); M.pon(x, 6, z, 1, 6, 1, P.dbrown); M.fin(); return [x, z]; };
    const publico = (t, j) => { G.ini(); for (let r = 0; r < 6; r++) for (let i = 0; i < 30; i++) persona(G, -207 - r * 6, r * 4 + 4 + j * Math.max(0, Math.sin(t * 9 + i + r)) * 2, -100 + i * 7, [P.brown, P.amber, P.tan, P.crimson, P.dgreen][(i + r) % 5], { s: 1.7, pelo: PELO[(i * 3 + r) % 5] }); G.fin(); };
    const PX = HX + 46, P0 = [PX - 2, 26, -2]; const CAM = (dx = 0, dz = 0, dy = 0) => mira(c, [HX + 23 + dx, 36 + dy, 172 + dz], [HX + 23 + dx * .5, 26, 0], .1);
    return { s, c, upd(t) { arco(1); publico(t, 0); jug.position.set(PX, 0, -2); jug.rotation.y = -Math.PI / 2; bal.position.set(PX - 3, 26, 0); rotular(mar, ['1979'], '#fee761', '#181425', 64); CAM(); },
      acc: {
        linea(lt, dur, t) { const k = clamp(lt / (dur * .55), 0, 1); const [x, z] = arco(k); jug.position.set(PX + 6, 0, -30); jug.rotation.y = -Math.PI / 2; jug.getObjectByName('brazo').rotation.x = 0;
          const u = (lt - dur * .6) / 1.1; if (u < 0) { bal.position.set(PX + 3, 14, -30); } else { jug.position.set(PX, 0, -2); const p = tiroP(P0, [HX, HY + 1, 0], 14, Math.min(1, u)); bal.position.set(...(u <= 1 ? p : [HX, HY - (u - 1) * 30, 0])); jug.getObjectByName('brazo').rotation.x = u < .4 ? -2.8 : 0; }
          rotular(mar, [u > 1 ? '+3' : '1979'], u > 1 ? '#63c74d' : '#fee761', '#181425', 64); publico(t, u > 1 ? 1 : 0);
          if (k < 1) mira(c, [x + 30, 50, z + 70], [x - 10, 0, z - 6], .05); else CAM(); },
        final(lt, dur, t) { arco(1); publico(t, 1); jug.position.set(PX, Math.abs(Math.sin(t * 5)) * 2, -2); jug.rotation.y = -Math.PI / 2 + Math.sin(t) * .4; bal.position.set(HX, 3, 4); rotular(mar, ['+3'], '#63c74d', '#181425', 64); const q = qd(lt, dur); CAM(0, lerp(0, 30, q), lerp(0, 30, q)); },
      } };
  },
});

// ———————————————————— 05/12/2026: la niebla del puente, el suelo de Mestalla y «La bola negra» en los Critics Choice ————————————————————
// banco de niebla de bloques blancos (Bloques basic): n losas que derivan despacio entre x0 y x1 (k = densidad 0..1)
function nieblaB(B, x0, x1, z0, z1, y0, y1, t, n, k = 1, deriva = 2) { const W2 = x1 - x0, m = Math.round(n * k);
  for (let i = 0; i < m; i++) { const x = x0 + ((hsh(i, 41, 2) * W2 + t * deriva * (.6 + hsh(i, 42, 2) * .8)) % W2), z = z0 + hsh(i, 43, 2) * (z1 - z0), y = y0 + hsh(i, 44, 2) * (y1 - y0) * k;
    B.pon(x, y, z, 10 + hsh(i, 45, 2) * 10, 1.6 + hsh(i, 46, 2) * 2.4, 6 + hsh(i, 47, 2) * 8, hsh(i, 48, 2) > .5 ? 0xf2f4f8 : 0xe2e6ee); } }
// sobre de vóxeles (color del papel, de la solapa y del sello)
function sobreV(papel, solapa, sello) { const w = new THREE.Group(), v = new Vox(); v.box(-8, -5, 0, 8, 5, 1, papel); for (let y = 0; y < 5; y++) v.box(-8 + y * 1.6 | 0, -y + 4, 1, 8 - y * 1.6 | 0, -y + 5, 2, solapa);
  v.box(-1, -1, 2, 2, 2, 3, sello); w.add(v.build({ jit: .03, centrar: true })); return w; }
// estrella de cinco puntas: ¿está (x, y) dentro? (radio r)
const enEstrella = (x, y, r) => { const a = Math.atan2(x, y), d = Math.hypot(x, y), k = (Math.cos(5 * a) + 1) / 2; return d <= r * (.45 + .55 * k ** 3); };
Object.assign(FAB, {
  // —— niebla: campanario de pueblo, farola y gotita de niebla ——
  campanario: () => { const v = new Vox(); v.box(-4, 0, -4, 4, 22, 4, (x, y) => (y % 6 === 0) ? P.tan : P.sand); v.box(-1, 15, 3, 1, 20, 4, P.ink); v.box(3, 15, -1, 4, 20, 1, P.ink); v.box(-4, 15, -1, -3, 20, 1, P.ink);
    v.box(-1, 15, 2, 1, 17, 3, P.amber); for (let i = 0; i < 5; i++) v.box(-5 + i, 22 + i, -5 + i, 5 - i, 23 + i, 5 - i, P.brown); v.box(0, 27, 0, 1, 32, 1, P.ink); v.box(-1, 30, 0, 2, 31, 1, P.ink);
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  farola: () => { const v = new Vox(); v.box(0, 0, 0, 1, 14, 1, P.dslate); v.box(-1, 0, -1, 2, 1, 2, P.dslate); v.box(0, 13, 0, 4, 14, 1, P.dslate); v.box(3, 11, -1, 5, 13, 2, P.yellow); v.luz(P.yellow);
    const w = new THREE.Group(); w.add(v.build({ jit: .02 })); return w; },
  gotita: () => { const v = new Vox(); v.ball(0, 0, 0, 5, (x, y, z) => (x < -1 && y > 1 && z > 0) ? P.white : (hsh(x, y, z) > .7 ? P.cyan : 0xa8e8f8)); const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  gota_lluvia: () => { const v = new Vox(); v.ball(0, 0, 0, 5, (x, y, z) => (x < -1 && y > 1 && z > 0) ? P.cyan : P.blue, 1.25); for (let y = 6; y < 10; y++) v.box(-(9 - y) / 2 | 0, y, 0, ((9 - y) / 2 | 0) + 1, y + 1, 1, P.blue); const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  // —— Mestalla: estadio viejo de gradas empinadas, estadio nuevo de fachada blanca, grúa torre y sobre de oferta ——
  estadio_viejo: () => { const v = new Vox(); v.box(-20, 0, -13, 20, 1, 13, (x, y, z) => (Math.abs(x) === 19 || Math.abs(z) === 12 || x === 0 || Math.abs(Math.hypot(x, z) - 5) < .5) ? P.white : ((x >> 2) & 1 ? P.green : P.lime));
    for (let k = 0; k < 11; k++) { const ax = 22 + k * 1.2, az = 15 + k * 1.2, y = 1 + k * 2.1; for (let x = -ax | 0; x <= ax; x++) for (let z = -az | 0; z <= az; z++) { if (Math.abs(x) < ax - 1.3 && Math.abs(z) < az - 1.3) continue; v.box(x, 0, z, x + 1, y | 0, z + 1, (xx, yy) => yy === (y | 0) - 1 ? ((k + (x >> 3)) % 4 === 0 ? P.orange : (k % 2 ? P.white : P.silver)) : P.steel); } }
    v.box(-36, 24, 26, 36, 25, 30, P.white); v.box(-36, 25, 28, 36, 27, 29, P.ink); for (const x of [-30, -10, 10, 30]) v.box(x, 0, 30, x + 1, 24, 31, P.dslate);
    for (let x = -34; x <= 34; x += 3) v.box(x, 3, 29, x + 2, 9, 30, P.ink); v.box(-35, 9, 29, 35, 11, 31, P.white);
    const w = new THREE.Group(); w.add(v.build({ jit: .05 })); return w; },
  estadio_nuevo: () => { const v = new Vox(), A = 36, Bz = 27, a0 = 22, b0 = 15;
    v.box(-a0, 0, -b0, a0, 1, b0, (x, y, z) => (x === 0 || Math.abs(x) === a0 - 1 || Math.abs(z) === b0 - 1) ? P.white : ((x >> 2) & 1 ? P.green : P.lime));
    for (let x = -A; x <= A; x++) for (let z = -Bz; z <= Bz; z++) { const r = Math.hypot(x / A, z / Bz); if (r > 1) continue; const r0 = Math.hypot(x / a0, z / b0); if (r0 < 1) continue;
      const u = clamp((r - .62) / .38, 0, 1), h = 2 + Math.round(u * 24); if (r > .955) v.box(x, 0, z, x + 1, 30, z + 1, (xx, y) => (y > 2 && y < 28 && ((y + Math.round(Math.atan2(z, x) * 30)) % 4 < 2)) ? P.white : P.silver);
      else v.box(x, h - 2, z, x + 1, h, z + 1, (xx, y) => y === h - 1 ? ((Math.round(u * 20) % 5 === 0) ? P.white : P.orange) : P.steel); }
    for (let x = -A; x <= A; x++) for (let z = -Bz; z <= Bz; z++) { const r = Math.hypot(x / A, z / Bz); if (r <= 1 && r > .8) v.set(x, 30, z, P.white); }
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  grua: () => { const w = new THREE.Group(), v = new Vox(); for (let y = 0; y < 56; y++) { v.box(-1, y, -1, 2, y + 1, 2, (x, yy, z) => (Math.abs(x) === 1 || Math.abs(z) === 1) && ((yy + x + z) % 3 === 0 || Math.abs(x) + Math.abs(z) === 2) ? P.amber : (Math.abs(x) + Math.abs(z) === 2 ? P.amber : P.amber)); }
    v.box(-3, 0, -3, 4, 1, 4, P.dslate); w.add(v.build({ jit: .03 }));
    const p = new Vox(); p.box(-12, 0, -1, 34, 2, 1, P.amber); p.box(-12, -2, -2, -6, 2, 2, P.dslate); p.box(-1, -4, -2, 3, 0, 2, P.white); p.box(-1, 2, 0, 1, 8, 1, P.amber); p.box(30, -18, 0, 31, 0, 1, P.ink); p.box(29, -20, -1, 32, -18, 2, P.silver);
    const g = p.build({ jit: .03 }); const h = new THREE.Group(); h.add(g); h.position.set(0, 56, 0); h.name = 'pluma'; w.add(h); return w; },
  sobre_oferta: () => sobreV(P.white, P.silver, P.red),
  // —— Critics Choice: estrella dorada en peana, la bola negra y avioneta de hélice ——
  estatuilla: () => { const v = new Vox(); v.box(-4, 0, -4, 4, 3, 4, P.ink); v.box(-2, 3, -2, 2, 12, 2, P.amber); for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) if (enEstrella(x, y, 8.5)) v.box(x, y + 20, -1, x + 1, y + 21, 1, (Math.abs(x) + Math.abs(y)) < 4 ? P.amber : P.yellow);
    v.luz(P.yellow); const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  bola_negra: () => { const v = new Vox(); v.ball(0, 0, 0, 8, (x, y, z) => (x < -2 && x > -6 && y > 2 && y < 6 && z > 3) ? P.slate : (hsh(x, y, z) > .85 ? P.night : P.ink)); const w = new THREE.Group(); w.add(v.build({ jit: .02, centrar: true })); return w; },
  avion_helice: () => { const w = new THREE.Group(), v = new Vox(); v.box(-14, 0, -2, 12, 4, 2, (x, y) => y === 3 && x > -2 && x < 6 ? P.cyan : P.silver); v.box(12, 1, -1, 14, 3, 1, P.red); v.box(-4, 1, -18, 4, 2, 18, (x, y, z) => Math.abs(z) > 15 ? P.red : P.silver);
    v.box(-15, 3, -1, -11, 10, 1, P.red); v.box(-15, 3, -6, -11, 4, 6, P.silver); v.box(2, -4, -6, 3, 0, -5, P.ink); v.box(2, -4, 5, 3, 0, 6, P.ink); v.box(1, -5, -7, 4, -3, -4, P.ink); v.box(1, -5, 4, 4, -3, 7, P.ink);
    w.add(v.build({ jit: .03 })); const hv = new Vox(); hv.box(0, -6, 0, 1, 6, 1, P.dslate); hv.box(0, -1, -6, 1, 1, 6, P.dslate); const hg = hv.build(); hg.position.set(0, -.5, -.5); const h = new THREE.Group(); h.add(hg); h.position.set(14.5, 2, 0); h.name = 'helice'; w.add(h);
    return w; },
  sobre_gala: () => sobreV(P.amber, P.yellow, P.crimson),
});

Object.assign(FABE, {
  // —— Niebla 1: la meseta al amanecer dentro de la niebla; carretera con farolas y coches, pueblo con campanario y reloj; la niebla se levanta a mediodía ——
  meseta_niebla: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0xc8ccd4); s.background = fondo; s.fog = new THREE.Fog(0xc8ccd4, 20, 140);
    const sol0 = luces(s, { cielo: 0xe8ecf4, suelo: 0x606050, amb: 1.35, sol: 0xfff0d8, int: 1.1, dir: [-80, 50, 60], sombra: 140 });
    const v = new Vox(); v.box(-220, -2, -220, 220, 0, 240, (x, y, z) => Math.abs(x) < 4 ? (x === 0 && (z & 7) < 4 ? P.white : P.dslate) : ([P.tan, P.sand, P.dgreen, P.brown][(((x + 400) >> 4) + ((z + 400) >> 4) * 3) & 3]));
    for (let i = 0; i < 9; i++) { const x = -44 + (i % 3) * 12, z = -66 + (i / 3 | 0) * 13; if (x === -20 && z === -40) continue; v.box(x, 0, z, x + 8, 6 + (i % 2) * 3, z + 8, P.white); v.box(x - 1, 6 + (i % 2) * 3, z - 1, x + 9, 7 + (i % 2) * 3, z + 9, P.brown); v.box(x + 3, 0, z + 8, x + 5, 4, z + 9, P.dbrown); }
    for (let i = 0; i < 14; i++) { const x = 30 + hsh(i, 1, 9) * 120, z = -150 + hsh(i, 2, 9) * 200; v.box(x, 0, z, x + 1, 5, z + 1, P.dbrown); v.ball(x, 7, z, 3, P.dgreen); }
    s.add(v.build({ jit: .05 }));
    const camp = actor('campanario', 1); camp.position.set(-16, 0, -40); s.add(camp);
    const rel = pantalla(6, 6, 96, 96); rel.m.position.set(-15.5, 11, -35.8); s.add(rel.m);
    for (let z = -140; z <= 120; z += 26) { const f = actor('farola', 1); f.position.set(6, 0, z); f.rotation.y = Math.PI; s.add(f); }
    const sol = bola(0xfff4d0, 9); sol.position.set(-60, 20, -260); s.add(sol);
    const N = new Bloques(220, true), A = new Bloques(40), L = new Bloques(60, true), K = new Bloques(60, true), c = cam(46); s.add(N.im, A.im, L.im, K.im);
    const dens = (k, noche = 0) => { s.fog.near = lerp(300, 10, k); s.fog.far = lerp(700, 165, k); fondo.copy(colLerp(0x8ac4f0, 0xc8ccd4, k)).lerp(new THREE.Color(0x101830), noche); s.fog.color.copy(fondo); sol0.intensity = lerp(2, 1, k) * (1 - noche * .7); };
    const coches = (t, luzK) => { A.ini(); L.ini(); for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, z = ((t * 14 * d + i * 47) % 260 + 260) % 260 - 140, x = d > 0 ? -2 : 2;
        A.pon(x, 1.4, z, 3.4, 2.2, 6.5, [P.red, P.navy, P.silver, P.lime, P.white, P.orange][i]); A.pon(x, 3, z + d * .5, 3, 1.4, 3.4, P.ink); L.pon(x - 1, 1.6, z + d * 3.3, .8, .7, .3, luzK > 0 ? P.yellow : P.silver); L.pon(x + 1, 1.6, z + d * 3.3, .8, .7, .3, luzK > 0 ? P.yellow : P.silver); L.pon(x, 1.6, z - d * 3.3, 2.6, .5, .3, P.red); }
      A.fin(); L.fin(); };
    const niebla = (t, k) => { N.ini(); nieblaB(N, -160, 160, -170, 30, 1, 9, t, 200, k, 3); N.fin(); };
    return { s, c, upd(t) { dens(.8); niebla(t, .8); coches(t, 1); relojP(rel, 8); K.ini(); K.fin(); sol.position.y = 30; mira(c, [10, 14, 100], [0, 8, 0], .1); },
      acc: {
        amanecer(lt, dur, t) { dens(1); niebla(t, 1); coches(t, 1); relojP(rel, 7.5 + lt / 60); K.ini(); K.fin(); sol.position.y = 10 + lt * 2; sol.material.color.setHex(0xfff4d0);
          const q = qd(lt, dur); mira(c, [lerp(-1, -2, q), lerp(16, 13, q), lerp(96, 70, q)], [-8, 7, -30], .06); },
        pregunta(lt, dur, t) { const q = qd(lt, dur), h = lerp(6.5, 21, q); const k = h < 8 ? 1 : h < 12.5 ? 1 - (h - 8) / 4.5 : h < 18.5 ? 0 : clamp((h - 18.5) / 2.5, 0, 1) * .9;
          const noche = h > 18 ? clamp((h - 18) / 3, 0, 1) : (h < 7.5 ? clamp((7.5 - h), 0, 1) : 0); dens(k, noche); niebla(t, k); coches(t, noche > .3 || k > .5 ? 1 : 0); relojP(rel, h);
          const a = (h - 6) / 14 * Math.PI; sol.position.set(lerp(-160, 160, (h - 6) / 14), 10 + Math.sin(a) * 150, -260); sol.material.color.copy(colLerp(0xfff4d0, 0xffd040, 1 - k));
          K.ini(); if (lt > dur * .2) interrB(K, -4, 30, -36, 1.2, P.yellow); K.fin(); mira(c, [lerp(16, 8, q), 22, lerp(52, 46, q)], [-10, 12, -36], .1); },
      } };
  },
  // —— Niebla 2: un campo de noche en corte; el suelo suelta su calor al cielo, se escarcha y el aire pegado al suelo forma gotitas que flotan ——
  campo_helado: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05081a, 0x0b1530, 0x1a2a50]); s.fog = new THREE.Fog(0x0b1530, 260, 520); estrellas(s, 320, 300, 30);
    luces(s, { cielo: 0x8090c0, suelo: 0x202840, amb: 1.1, sol: 0xc8d8ff, int: 1.1, dir: [60, 90, 60], sombra: 120 });
    const v = new Vox(); v.box(-60, -16, -40, 60, 0, 30, (x, y, z) => y === -1 ? (hsh(x, 1, z) > .7 ? P.lime : P.green) : (y > -5 ? P.dbrown : (y > -11 ? P.umber : P.dslate)));
    v.box(-220, -18, -240, 220, -16, -40, P.night); s.add(v.build({ jit: .06 }));
    const luna = bola(0xf4f0e0, 7); luna.position.set(80, 120, -200); s.add(luna);
    for (const [x, z] of [[-44, -26], [46, -30], [-30, 18]]) { const a = new Vox(); a.box(0, 0, 0, 2, 10, 2, P.dbrown); a.ball(1, 14, 1, 5, P.dgreen); const m = a.build({ jit: .05 }); m.position.set(x, 0, z); s.add(m); }
    const gs = [0, 1, 2, 3, 4].map(() => { const m = actor('gotita', .7); s.add(m); return m; }); const gl = actor('gota_lluvia', 2); s.add(gl);
    const H = new Bloques(260, true), F = new Bloques(500, true), V = new Bloques(500, true), T = new Bloques(20), c = cam(46); s.add(H.im, F.im, V.im, T.im);
    const calor = (t, k, n = 140) => { H.ini(); for (let i = 0; i < n * k; i++) { const u = (t * .35 + hsh(i, 1, 7)) % 1, x = -56 + hsh(i, 2, 7) * 112, z = -36 + hsh(i, 3, 7) * 62; H.pon(x + Math.sin(u * 9 + i) * 1.5, 1 + u * 110, z, .9, 1.8, .9, colLerp(P.orange, 0x3040a0, u)); } H.fin(); };
    const escarcha = (k) => { F.ini(); for (let x = -58; x < 58; x += 2.3) for (let z = -38; z < 28; z += 2.7) if (hsh(x * 7 | 0, 5, z * 7 | 0) < k * .75) F.pon(x, .15, z, 1.6, .3, 1.6, hsh(x | 0, 6, z | 0) > .5 ? P.white : 0xd0f0ff); F.fin(); };
    const termo = (k) => { T.ini(); termoB(T, 50, 4, 24, 16, k, colLerp(P.blue, P.red, k).getHex()); T.fin(); };
    const vapor = (t, k, alto = 9) => { V.ini(); for (let i = 0; i < 480; i++) { const x = -58 + hsh(i, 11, 3) * 116, z = -38 + hsh(i, 12, 3) * 66, y = 1 + hsh(i, 13, 3) * alto + Math.sin(t * 1.5 + i) * .6, ki = clamp(k * 1.6 - hsh(i, 14, 3) * .6, 0, 1);
        const dx = Math.sin(t * (1 + hsh(i, 15, 3)) + i) * 2 * (1 - ki); V.pon(x + dx, y, z, lerp(.35, 1.4, ki), lerp(.35, 1.4, ki), lerp(.35, 1.4, ki), ki > .5 ? 0xf4f6fa : P.blue); } V.fin(); };
    const sinG = () => { gs.forEach(g => g.visible = false); gl.visible = false; };
    return { s, c, upd(t) { sinG(); calor(t, .5); escarcha(.6); termo(.3); vapor(t, .6); mira(c, [0, 30, 120], [0, 10, 0], .1); },
      acc: {
        irradia(lt, dur, t) { sinG(); const k = qd(lt, dur); calor(t, 1); escarcha(k); termo(lerp(.75, .25, k)); V.ini(); V.fin(); mira(c, [lerp(-14, 6, k), lerp(24, 30, k), lerp(130, 116, k)], [0, lerp(22, 16, k), -6], .1); },
        condensa(lt, dur, t) { sinG(); const k = qd(lt, dur * .85); calor(t, .35); escarcha(1); termo(.18); vapor(t, k); mira(c, [lerp(10, 22, k), lerp(20, 15, k), lerp(96, 78, k)], [0, 6, -4], .08); },
        flotan(lt, dur, t) { calor(t, 0); escarcha(1); termo(.18); vapor(t, 1, 6); const q = qd(lt, dur * .5);
          gs.forEach((g, i) => { g.visible = true; g.position.set(-9 + i * 4.5, 9 + Math.sin(t * .9 + i * 1.7) * 1.2 - lt * .05, 14 + (i % 2) * 3); g.scale.setScalar(.45); g.rotation.y = t * .3 + i; });
          gl.visible = true; gl.scale.setScalar(.9); const u = (lt * .9) % 1; gl.position.set(11, lerp(26, -4, u), 14); mira(c, [lerp(10, 2, q), lerp(18, 13, q), lerp(90, 66, q)], [2, 10, 12], .1); },
      } };
  },
  // —— Niebla 3: un valle en corte; el aire frío se queda abajo bajo una «tapa» de aire templado; sale el sol, la tapa se rompe y la niebla se va; Lleida, un mes sin sol ——
  valle_tapa: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(); s.background = fondo; s.fog = new THREE.Fog(0xc8d0e0, 300, 600);
    const dl = luces(s, { cielo: 0xe8ecff, suelo: 0x505040, amb: 1.2, sol: 0xfff0d0, int: 1.6, dir: [60, 90, 70], sombra: 160 });
    const hV = (x) => Math.max(0, Math.abs(x) - 10) * 1.6;
    const v = new Vox(); for (let x = -70; x < 70; x++) { const h = Math.min(86, hV(x)) | 0; v.box(x, -6, -40, x + 1, h + 1, 36, (xx, y, z) => y === h ? (h > 70 ? P.white : (h > 2 ? P.green : P.lime)) : (z === 35 ? (y < h - 6 ? P.slate : P.brown) : P.brown)); }
    v.box(-220, -8, -240, 220, -6, -40, P.dgreen); s.add(v.build({ jit: .05 }));
    const camp = actor('campanario', .55); camp.position.set(2, 1, -8); s.add(camp);
    const sol = bola(0xffe060, 8); s.add(sol);
    const cal = pantalla(26, 12, 260, 120); cal.m.position.set(0, 60, 20); s.add(cal.m);
    const N = new Bloques(2600, true), T = new Bloques(220, true), C = new Bloques(160), K = new Bloques(200, true), c = cam(46); s.add(N.im, T.im, C.im, K.im);
    const pueblo = () => { C.ini(); for (let i = 0; i < 8; i++) { const x = -12 + (i % 4) * 7, z = -20 + (i / 4 | 0) * 14; C.pon(x, 3, z, 5, 6, 5, P.white); C.pon(x, 6.5, z, 6, 1, 6, P.brown); } C.fin(); };
    const niebla = (L, t, borde = 0) => { N.ini(); if (L > .5) for (let x = -56; x <= 56; x += 4) for (let z = -36; z <= 32; z += 6) for (let y = 1.5; y < L; y += 3) { if (hV(x) > y - 1) continue; if (borde && hsh(x, y * 3 | 0, z) < borde) continue;
        N.pon(x + Math.sin(t * .5 + z) * .8, y, z, 4.4, 3.2, 6.2, (y + 3 > L) ? 0xf6f8fc : (hsh(x, y | 0, z) > .5 ? 0xe6eaf2 : 0xd8dee8)); } N.fin(); };
    const tapa = (y, rota, t) => { T.ini(); if (y != null) for (let x = -60; x <= 60; x += 4) for (let z = -36; z <= 32; z += 6) { if (hV(x) > y) continue; const r = hsh(x, 3, z), dy = rota * (20 + r * 60), dx = rota * (r - .5) * 60;
        if ((x / 4 + z / 6) & 1) T.pon(x + dx, y + dy, z, 3.6, .9, 5, colLerp(P.orange, P.amber, r).getHex()); } T.fin(); };
    const aire = (t, L, n = 60) => { K.ini(); for (let i = 0; i < n; i++) { const u = (t * .5 + hsh(i, 2, 4)) % 1, x = -12 + hsh(i, 3, 4) * 24, z = -30 + hsh(i, 4, 4) * 60, y = 2 + (u < .5 ? u * 2 : 2 - u * 2) * (L - 2); K.pon(x, y, z, .8, 1.6, .8, P.blue); } K.fin(); };
    const cielo2 = (k) => { fondo.copy(colLerp(0x405080, 0x8ac4f0, k)); s.fog.color.copy(fondo); dl.intensity = lerp(.8, 1.8, k); };
    return { s, c, upd(t) { pueblo(); cielo2(1); niebla(0, t); tapa(null); K.ini(); K.fin(); cal.m.visible = false; sol.position.set(40, 110, -60); mira(c, [0, 44, 170], [0, 24, 0], .1); },
      acc: {
        tapa(lt, dur, t) { pueblo(); cielo2(.35); cal.m.visible = false; const k = qd(lt, dur * .7), L = lerp(2, 24, k); niebla(L, t); tapa(lerp(70, 27, qd(lt - dur * .2, dur * .5)), 0, t); aire(t, Math.min(L, 26), 40);
          sol.position.set(40, 40, -60); mira(c, [lerp(-10, 0, k), lerp(50, 44, k), lerp(180, 166, k)], [0, 24, 0], .1); },
        sol(lt, dur, t) { pueblo(); cal.m.visible = false; const k = qd(lt, dur * .9); cielo2(lerp(.35, 1, k)); sol.position.set(40, lerp(50, 110, k), -60); sol.material.color.copy(colLerp(0xffb040, 0xfff070, k));
          niebla(lerp(24, 0, clamp(k * 1.25 - .15, 0, 1)), t, k * .7); tapa(27, clamp(k * 1.5 - .2, 0, 1), t);
          K.ini(); for (let i = 0; i < 60 * k; i++) { const u = (t * .45 + hsh(i, 7, 4)) % 1; K.pon(-24 + hsh(i, 8, 4) * 48, 1 + u * 50, -30 + hsh(i, 9, 4) * 60, .8, 1.6, .8, colLerp(P.red, P.amber, u).getHex()); } K.fin();
          mira(c, [lerp(0, 14, k), lerp(44, 52, k), lerp(166, 176, k)], [0, 26, 0], .1); },
        lleida(lt, dur, t) { pueblo(); cielo2(.3); niebla(24, t); tapa(27, 0, t); K.ini(); K.fin(); sol.material.color.setHex(0xd8d0b0);
          cal.m.visible = false; const ds = (lt * 1.6) % 1; sol.position.set(lerp(-60, 60, ds), 60 + Math.sin(ds * Math.PI) * 50, -60);
          const q = qd(lt, dur); mira(c, [lerp(-12, 6, q), 50, lerp(176, 168, q)], [0, 30, 0], .1); },
        final(lt, dur, t) { pueblo(); cielo2(1); niebla(0, t); tapa(null); K.ini(); K.fin(); cal.m.visible = false; sol.position.set(40, 110, -60); sol.material.color.setHex(0xfff070); const q = qd(lt, dur); mira(c, [Math.sin(t * .3) * 12, lerp(44, 60, q), lerp(166, 196, q)], [0, 22, 0], .1); },
      } };
  },

  // —— Mestalla 1: el estadio viejo en la ciudad; llegan dos sobres con ofertas; el marcador cuenta los años desde 1923 ——
  mestalla_viejo: () => {
    const s = new THREE.Scene(); s.background = cielo([0x6ab0e8, 0x9ad0f4, 0xd8eef8]); s.fog = new THREE.Fog(0xd8eef8, 260, 520);
    luces(s, { cielo: 0xf0f4ff, suelo: 0x505060, amb: 1.2, sol: 0xfff0d8, int: 2, dir: [-60, 100, 80], sombra: 170 });
    const v = new Vox(); v.box(-220, -2, -220, 220, 0, 240, (x, y, z) => (Math.abs(z - 46) < 6 || Math.abs(x + 56) < 6) ? P.dslate : P.silver);
    for (const [x0, z0, h, col] of [[-110, -80, 34, P.sand], [-84, -84, 44, P.tan], [50, -86, 38, P.sand], [76, -80, 30, P.white], [-110, -20, 28, P.white], [62, -20, 34, P.tan], [-40, 60, 26, P.sand], [20, 62, 30, P.white]]) pisos(v, x0, z0, 22, h, col, 18);
    s.add(v.build({ jit: .04 }));
    const est = actor('estadio_viejo', 1); s.add(est);
    const mar = pantalla(26, 10, 260, 100); mar.m.position.set(0, 30, -30); s.add(mar.m);
    const sb = [actor('sobre_oferta', 2.2), actor('sobre_oferta', 2.2)]; sb.forEach(m => s.add(m));
    const G = new Bloques(300), c = cam(46); s.add(G.im);
    const gente = (t) => { G.ini(); for (let i = 0; i < 30; i++) { const u = ((t * .03 + i / 30) % 1), x = -120 + u * 240; persona(G, x, 0, 42 + (i % 3) * 3, ROPA[i % ROPA.length], { s: 1.5, pelo: PELO[i % 5] }); } G.fin(); };
    const sobres = (k, t) => sb.forEach((m, i) => { const sx = i ? 1 : -1, u = clamp(k * 1.3 - i * .3, 0, 1), p = tiroP([sx * 150, 90, 80], [sx * 20, 18, 14], 24, ss(u)); m.position.set(...p); m.rotation.set(0, sx * (1 - u) * 3 + Math.sin(t * 1.5 + i) * .15, (1 - u) * 2 * sx); m.visible = true; });
    return { s, c, upd(t) { gente(t); sobres(1, t); rotular(mar, ['MESTALLA'], '#ffffff', '#181425', 40); mira(c, [-60, 120, 200], [0, 6, 6], .1); },
      acc: {
        ofertas(lt, dur, t) { gente(t); sobres(qd(lt, 2.2), t); rotular(mar, ['MESTALLA'], '#ffffff', '#181425', 40); const q = qd(lt, dur); mira(c, [lerp(-80, -40, q), lerp(130, 110, q), lerp(210, 190, q)], [0, 4, 8], .1); },
        pregunta(lt, dur, t) { gente(t); sb.forEach(m => m.visible = false); const y = Math.round(lerp(1923, 2026, qd(lt, dur * .8))); rotular(mar, [String(y)], y === 2026 ? '#feae34' : '#ffffff', '#181425', 64);
          const a = lerp(-.6, .5, qd(lt, dur)); mira(c, [Math.sin(a) * 170, 80, Math.cos(a) * 170], [0, 14, -10], .1); },
      } };
  },
  // —— Mestalla 2: el Nuevo Mestalla; la afición se muda y llena las gradas; las obras paradas de 2009 a 2025 y la grúa que vuelve; monedas de la venta ——
  nou_mestalla: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x8ac4f0); s.background = fondo; s.fog = new THREE.Fog(0xd8eef8, 300, 600);
    luces(s, { cielo: 0xf0f4ff, suelo: 0x505060, amb: 1.2, sol: 0xfff0d8, int: 2, dir: [-60, 110, 80], sombra: 190 });
    const v = new Vox(); v.box(-260, -2, -220, 260, 0, 260, (x, y, z) => (Math.abs(z - 40) < 5) ? P.dslate : (hsh(x >> 3, 4, z >> 3) > .7 ? P.lime : P.silver));
    for (const [x0, z0, h, col] of [[-150, -100, 30, P.sand], [-120, -110, 40, P.tan], [100, -100, 36, P.white], [-170, 70, 26, P.white], [110, 80, 28, P.sand]]) pisos(v, x0, z0, 22, h, col, 18);
    s.add(v.build({ jit: .04 }));
    const nuevo = actor('estadio_nuevo', 1); nuevo.position.set(40, 0, -10); s.add(nuevo); const viejo = actor('estadio_viejo', .55); viejo.position.set(-90, 0, 10); s.add(viejo);
    const gr = actor('grua', 1); gr.position.set(86, 0, -40); s.add(gr); const pl = gr.getObjectByName('pluma');
    const cart = pantalla(24, 10, 240, 100); cart.m.position.set(0, 14, 36); s.add(cart.m);
    const G = new Bloques(420), F = new Bloques(900), M = new Bloques(400), W = new Bloques(300), c = cam(46); s.add(G.im, F.im, M.im, W.im);
    const fans = (k) => { F.ini(); const n = Math.round(860 * k); for (let i = 0; i < n; i++) { const a = hsh(i, 1, 6) * 6.283, u = .64 + hsh(i, 2, 6) * .3, x = 40 + Math.cos(a) * 36 * u, z = -10 + Math.sin(a) * 27 * u, y = 2 + clamp((u - .62) / .38, 0, 1) * 24;
        F.pon(x, y + .6, z, 1, 1.2, 1, [P.white, P.ink, P.orange, P.white][i % 4]); } F.fin(); };
    const marcha = (t, k) => { G.ini(); for (let i = 0; i < 80; i++) { const u = ((t * .05 + i / 80) % 1); if (u > k + .1) continue; const x = lerp(-70, 2, u), z = lerp(14, 2, u) + (i % 4) * 2.4; persona(G, x, Math.abs(Math.sin(t * 7 + i)) * .3, z, [P.white, P.ink, P.orange][i % 3], { s: 1.3, pelo: PELO[i % 5] });
        if (i % 9 === 0) { G.pon(x + 1, 7, z, .3, 4, .3, P.dbrown); G.pon(x + 2.2, 8.2, z, 2.4, 1.6, .2, i % 18 ? P.orange : P.white); } } G.fin(); };
    const hierba = (k) => { W.ini(); for (let i = 0; i < 280 * k; i++) { const a = hsh(i, 5, 2) * 6.283, r = 1.02 + hsh(i, 6, 2) * .12; W.pon(40 + Math.cos(a) * 36 * r, .8 + hsh(i, 7, 2) * 2, -10 + Math.sin(a) * 27 * r, 1, 1.6 + hsh(i, 8, 2) * 2, 1, hsh(i, 9, 2) > .5 ? P.green : P.dgreen); } W.fin(); };
    const base = () => { tinte(nuevo, 0xffffff); nuevo.scale.set(1, 1, 1); cart.m.visible = false; M.ini(); M.fin(); W.ini(); W.fin(); };
    return { s, c, upd(t) { base(); fans(1); marcha(t, 1); pl.rotation.y = t * .2; mira(c, [-10, 130, 190], [-10, 0, 0], .1); },
      acc: {
        mudanza(lt, dur, t) { base(); const k = qd(lt, dur * .9); fans(k); marcha(t, k); pl.rotation.y = .5; const q = qd(lt, dur); mira(c, [lerp(-40, -10, q), lerp(120, 140, q), lerp(200, 215, q)], [lerp(-26, -12, q), 0, 0], .1); },
        obras(lt, dur, t) { cart.m.visible = true; const y = Math.round(lerp(2009, 2025, qd(lt, dur * .65))), sigue = y >= 2025, kr = sigue ? qd(lt - dur * .65, dur * .35) : 0;
          rotular(cart, [String(y)], sigue ? '#63c74d' : '#e43b44', '#181425', 64); tinte(nuevo, colLerp(0x8a8680, 0xffffff, kr).getHex()); nuevo.scale.set(1, lerp(.5, .7, kr), 1);
          hierba(sigue ? 1 - kr : clamp((y - 2009) / 10, 0, 1)); F.ini(); F.fin(); G.ini(); G.fin(); pl.rotation.y = sigue ? .5 + (lt - dur * .65) * 1.2 : .5;
          M.ini(); if (sigue) { const a = pl.rotation.y; M.pon(86 + Math.cos(a) * 30, 40, -40 - Math.sin(a) * 30, 5, 4, 5, P.white); } M.fin();
          const q = qd(lt, dur); mira(c, [lerp(10, 0, q), lerp(50, 56, q), lerp(120, 112, q)], [36, 18, -10], .1); },
        monedas(lt, dur, t) { cart.m.visible = false; const k = qd(lt, dur * .9); tinte(nuevo, 0xffffff); nuevo.scale.set(1, lerp(.7, 1, k), 1); W.ini(); W.fin(); F.ini(); F.fin(); G.ini(); G.fin(); pl.rotation.y = .5 + t * .4;
          M.ini(); for (let i = 0; i < 26; i++) { const u = (t * .45 + i / 26) % 1; monedaB(M, lerp(-90, 20, u), 6 + Math.sin(u * 3.14) * 30, lerp(10, 24, u), P.amber, 1.2); } const n = Math.round(60 * k); for (let i = 0; i < n; i++) monedaB(M, 14 + (i % 3) * 3.4, .6 + (i / 3 | 0) * .7, 26, P.amber, 1.2); M.fin();
          const q = qd(lt, dur); mira(c, [lerp(-10, 10, q), lerp(80, 86, q), lerp(190, 180, q)], [20, 12, 0], .1); },
      } };
  },
  // —— Mestalla 3: el solar; dos columnas de dinero (una con bola de derribo), el estadio se derriba y salen las torres, el jardín y el colegio; la acequia que le dio nombre ——
  solar_mestalla: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x8ac4f0); s.background = fondo; s.fog = new THREE.Fog(0xd8eef8, 280, 560);
    const dl = luces(s, { cielo: 0xf0f4ff, suelo: 0x505060, amb: 1.2, sol: 0xfff0d8, int: 2, dir: [-60, 110, 80], sombra: 180 });
    const v = new Vox(); v.box(-220, -2, -220, 220, 0, 240, (x, y, z) => (z >= 40 && z < 46) ? P.slate : (z >= 46 && z < 60 ? P.dslate : P.silver));
    v.box(-220, -1, 40, 220, 0, 46, P.blue); v.box(-220, 0, 39, 220, 1, 40, P.steel); v.box(-220, 0, 46, 220, 1, 47, P.steel);
    for (const [x0, z0, h, col] of [[-120, -90, 34, P.sand], [-90, -94, 44, P.tan], [60, -96, 38, P.sand], [86, -86, 30, P.white]]) pisos(v, x0, z0, 22, h, col, 18);
    s.add(v.build({ jit: .04 }));
    const est = actor('estadio_viejo', 1); s.add(est);
    const B = new Bloques(900), M = new Bloques(700), A = new Bloques(260, true), D = new Bloques(200), c = cam(46); s.add(B.im, M.im, A.im, D.im);
    const TOR = [[-24, -16, 58], [24, -16, 50], [-30, 8, 40], [30, 8, 44], [-12, -30, 34], [12, -30, 30]];
    const torres = (k, t) => { B.ini(); TOR.forEach(([x, z, h], i) => { const hh = h * clamp(k * 1.4 - i * .08, 0, 1); if (hh < .5) return; B.pon(x, hh / 2, z, 10, hh, 10, i % 2 ? P.white : P.sand); for (let y = 3; y < hh - 1; y += 2) B.pon(x, y, z + 5.05, 8.6, .9, .2, P.navy); });
      const kj = clamp(k * 1.6 - .6, 0, 1); if (kj > 0) { B.pon(0, .2, 6, 34 * kj, .4, 22 * kj, P.lime); for (let i = 0; i < 10; i++) { const x = -14 + (i % 5) * 7, z = -2 + (i / 5 | 0) * 14; B.pon(x, 3 * kj, z, .8, 6 * kj, .8, P.dbrown); B.pon(x, 7 * kj, z, 4 * kj, 4 * kj, 4 * kj, P.green); }
        B.pon(46, 4 * kj, 26, 18, 8 * kj, 10, P.orange); B.pon(46, 8 * kj + .3, 26, 19, .6, 11, P.dbrown); } B.fin(); };
    const derribo = (k, t) => { est.scale.set(1, Math.max(.01, 1 - k), 1); est.visible = k < .99; D.ini(); if (k > 0 && k < 1) for (let i = 0; i < 160; i++) { const u = (t * .6 + hsh(i, 1, 3)) % 1; D.pon(-40 + hsh(i, 2, 3) * 80, u * 26 * (1 - k * .5), -30 + hsh(i, 3, 3) * 60, 2.4, 2.4, 2.4, hsh(i, 4, 3) > .5 ? P.silver : P.steel); } D.fin(); };
    const agua = (t, n = 200) => { A.ini(); for (let i = 0; i < n; i++) { const x = ((hsh(i, 1, 8) * 440 + t * 18) % 440) - 220; A.pon(x, .4, 41 + hsh(i, 2, 8) * 4, 3.4, .5, 1.2, hsh(i, 3, 8) > .5 ? P.cyan : P.white); } A.fin(); };
    const cols = (k, t) => { M.ini(); const n1 = Math.round(30 * k), n2 = Math.round(34 * k); for (let i = 0; i < n1; i++) monedaB(M, -16, .6 + i, 30, P.amber, 2.2); for (let i = 0; i < n2; i++) monedaB(M, 16, .6 + i, 30, P.amber, 2.2);
      M.pon(-32, 14, 30, 1.4, 28, 1.4, P.amber); M.pon(-28, 27, 30, 10, 1, 1, P.amber); const a = Math.sin(t * 2.4) * .7; M.pon(-24 + Math.sin(a) * 10, 27 - Math.cos(a) * 10, 30, 3.6, 3.6, 3.6, P.ink); for (let r = 1; r < 10; r += 1.5) M.pon(-24 + Math.sin(a) * r, 27 - Math.cos(a) * r, 30, .3, .3, .3, P.dslate); M.fin(); };
    const dia = (k) => { fondo.copy(colLerp(0x8ac4f0, 0xf0a060, k)); s.fog.color.copy(fondo); };
    return { s, c, upd(t) { dia(0); derribo(0, t); torres(0, t); agua(t); cols(0, t); mira(c, [0, 70, 200], [0, 14, 0], .1); },
      acc: {
        dos_ofertas(lt, dur, t) { dia(0); derribo(0, t); torres(0, t); agua(t); cols(qd(lt, dur * .7), t); const q = qd(lt, dur); mira(c, [lerp(-14, 6, q), lerp(56, 62, q), lerp(200, 184, q)], [-4, 20, 20], .1); },
        torres(lt, dur, t) { dia(0); M.ini(); M.fin(); agua(t); const k1 = qd(lt, dur * .35), k2 = qd(lt - dur * .3, dur * .6); derribo(k1, t); torres(k2, t); const q = qd(lt, dur); mira(c, [lerp(-30, -50, q), lerp(80, 120, q), lerp(190, 230, q)], [0, 18, 0], .1); },
        acequia(lt, dur, t) { dia(.2); M.ini(); M.fin(); derribo(0, t); torres(0, t); agua(t, 320); const q = qd(lt, dur); mira(c, [lerp(-70, -30, q), 16, 96], [lerp(-20, 10, q), 2, 43], .1); },
        final(lt, dur, t) { dia(qd(lt, dur)); M.ini(); M.fin(); derribo(1, t); torres(1, t); agua(t); const q = qd(lt, dur); mira(c, [Math.sin(t * .3) * 20, lerp(100, 120, q), lerp(210, 240, q)], [0, 18, 0], .1); },
      } };
  },

  // —— Critics 1: alfombra roja de noche con focos, fotógrafos y la estrella dorada; la bola negra rueda hasta el centro ——
  alfombra_focos: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0a0814, 0x1a1030, 0x2a1840]); s.fog = new THREE.Fog(0x1a1030, 240, 480); estrellas(s, 120, 300, 60);
    luces(s, { cielo: 0xf0e0ff, suelo: 0x302030, amb: 1.15, sol: 0xfff0e0, int: 1.5, dir: [30, 100, 80], sombra: 140 });
    const v = new Vox(); v.box(-200, -2, -200, 200, 0, 240, (x, y, z) => (Math.abs(x) < 7 && z > -34) ? (Math.abs(x) === 6 ? P.amber : P.crimson) : (((x >> 3) + (z >> 3)) & 1 ? P.night : P.ink));
    v.box(-50, 0, -42, 50, 40, -38, (x, y) => (((x + 60) >> 3) + (y >> 3)) & 1 ? P.navy : P.ink); for (let x = -46; x < 46; x += 8) for (let y = 4; y < 38; y += 8) { const sx = x + 4, sy = y + 4; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (enEstrella(i, j, 2.6)) v.set(sx + i, sy + j, -38, P.yellow); }
    for (let z = -30; z < 120; z += 8) for (const x of [-9, 9]) v.box(x, 0, z, x + 1, 5, z + 1, P.amber);
    v.box(-6, 0, -36, 6, 3, -26, P.ink); s.add(v.build({ jit: .04 }));
    const est = actor('estatuilla', 1.2); est.position.set(0, 3, -31); s.add(est);
    const bn = actor('bola_negra', 1); s.add(bn);
    const conos = [-40, -14, 14, 40].map((x, i) => { const m = conoLuz(i % 2 ? 0xfff0a0 : 0xa0e0ff, 140, 16); m.position.set(x, 130, -60); s.add(m); return m; });
    const G = new Bloques(200), L = new Bloques(80, true), K = new Bloques(60, true), c = cam(46); s.add(G.im, L.im, K.im);
    const fotos = (t) => { G.ini(); L.ini(); for (let i = 0; i < 24; i++) { const sx = i % 2 ? 1 : -1, z = 4 + (i >> 1) * 8, x = sx * (14 + (i % 4 > 1 ? 4 : 0)); persona(G, x, 0, z, i % 3 ? P.ink : P.dslate, { s: 1.4, pelo: PELO[i % 5] });
        G.pon(x - sx * 1.6, 5.2, z, 1.4, 1.2, 1.2, P.ink); if (hsh(i, Math.floor(t * 6), 3) > .8) L.pon(x - sx * 2.6, 5.6, z, 1.6, 1.6, 1.6, P.white); } G.fin(); L.fin(); };
    const barre = (t) => conos.forEach((m, i) => { m.rotation.set(Math.sin(t * .7 + i * 1.3) * .35, 0, Math.sin(t * .9 + i) * .5); });
    return { s, c, upd(t) { fotos(t); barre(t); bn.position.set(0, 8, 12); K.ini(); K.fin(); mira(c, [0, 26, 100], [0, 14, -6], .1); },
      acc: {
        focos(lt, dur, t) { fotos(t); barre(t); const u = qd(lt, dur * .8), z = lerp(110, 12, u); bn.position.set(0, 8, z); bn.rotation.set(-(110 - z) / 8, 0, 0); K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [lerp(16, 0, q), lerp(22, 24, q), lerp(130, 96, q)], [0, 12, lerp(30, -2, q)], .1); },
        pregunta(lt, dur, t) { fotos(t); barre(t); bn.position.set(0, 12 + Math.sin(t * 2) * 1.2, 12); bn.rotation.set(0, t * .8, 0); K.ini(); interrB(K, 0, 22, 12, 1.2, P.yellow); K.fin();
          const a = lerp(-.4, .4, qd(lt, dur)); mira(c, [Math.sin(a) * 96, 26, 12 + Math.cos(a) * 96], [0, 14, 8], .1); },
      } };
  },
  // —— Critics 2: la sala del récord; once estrellas suben una a una, la columna dorada supera el tope de diez y una columna azul sube hasta diecinueve ——
  sala_votos: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x140e20); s.fog = new THREE.Fog(0x140e20, 260, 520);
    luces(s, { cielo: 0xf0e8ff, suelo: 0x403040, amb: 1.25, sol: 0xfff0e0, int: 1.5, dir: [-40, 120, 90], sombra: 170 });
    const v = new Vox(); v.box(-160, -2, -120, 160, 0, 240, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.plum : P.umber); v.box(-160, 0, -122, 160, 200, -120, P.night); s.add(v.build({ jit: .04 }));
    const ests = Array.from({ length: 11 }, (_, i) => { const m = actor('estatuilla', .42); s.add(m); return m; });
    const cnt = pantalla(24, 12, 240, 120); cnt.m.position.set(0, 24, -40); cnt.m.scale.setScalar(.6); s.add(cnt.m);
    const B = new Bloques(260), K = new Bloques(300, true), c = cam(46); s.add(B.im, K.im);
    const S = 3.4; const columna = (x, n, col, brilla) => { const f = Math.floor(n), r = n - f; for (let i = 0; i < f; i++) B.pon(x, 1.7 + i * S, 0, 7, S - .3, 7, i % 2 ? col : colLerp(col, 0x181425, .2).getHex()); if (r > .02) B.pon(x, f * S + r * S / 2, 0, 7, r * S, 7, brilla ? P.yellow : col); };
    const sinE = () => ests.forEach(m => m.visible = false);
    return { s, c, upd(t) { sinE(); cnt.m.visible = false; B.ini(); columna(-12, 10, P.steel); columna(12, 11, P.amber); B.fin(); K.ini(); K.fin(); mira(c, [0, 30, 120], [0, 24, 0], .1); },
      acc: {
        once(lt, dur, t) { cnt.m.visible = true; B.ini(); B.fin(); const n = Math.min(11, Math.floor(lt / (dur * .8) * 11) + 1); rotular(cnt, [String(n)], n === 11 ? '#feae34' : '#ffffff', '#181425', 96);
          ests.forEach((m, i) => { const a = (i - 5) * .085, u = clamp((lt - i * dur * .8 / 11) / .5, 0, 1); m.visible = true; m.position.set(Math.sin(a) * 60, lerp(-24, 0, ss(u)), -8 - Math.cos(a) * 60 + 60); m.rotation.y = -a; });
          K.ini(); for (let i = 0; i < 40; i++) { const u = (t * .5 + hsh(i, 1, 2)) % 1; K.pon(-40 + hsh(i, 2, 2) * 80, 2 + u * 40, -10 + hsh(i, 3, 2) * 30, .7, .7, .7, P.yellow); } K.fin();
          const q = qd(lt, dur); mira(c, [lerp(-10, 0, q), lerp(20, 24, q), lerp(110, 100, q)], [0, 12, 0], .1); },
        columnas(lt, dur, t) { sinE(); cnt.m.visible = false; const k = qd(lt, dur * .7); B.ini(); columna(-38, 6, P.slate); columna(-22, 8, P.steel); columna(-6, 10, P.silver); columna(10, 11 * k, P.amber, k >= 1); B.fin();
          K.ini(); for (let x = -44; x < 18; x += 2) K.pon(x, 10 * S + .2, 4, 1.2, .4, .4, P.red); cifraB(K, '10', -6, 10 * S + 8, 4, 1.3, P.white); if (k > .95) cifraB(K, '11', 10, 11 * S + 8, 4, 1.3, P.yellow); K.fin();
          const q = qd(lt, dur); mira(c, [lerp(-20, -10, q), lerp(36, 40, q), lerp(160, 150, q)], [-12, 24, 0], .1); },
        odisea(lt, dur, t) { sinE(); cnt.m.visible = false; const k = qd(lt - .3, dur * .7); B.ini(); columna(-16, 11, P.amber); columna(6, 11 + 8 * k, P.navy, false); B.fin();
          K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [lerp(-10, -6, q), lerp(36, 52, q), lerp(150, 220, q)], [-6, lerp(26, 36, q), 0], .1); },
      } };
  },
  // —— Critics 3: la gala en un hangar; escenario con pantalla, mesas y una avioneta; el sobre dorado se abre; calendario de enero de 2027; la cámara sale del hangar a la pista ——
  hangar_gala: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, 0x101830, 0x1c2448]); s.fog = new THREE.Fog(0x101830, 300, 600); estrellas(s, 200, 320, 40);
    luces(s, { cielo: 0xfff0e0, suelo: 0x403040, amb: 1.25, sol: 0xfff0e0, int: 1.4, dir: [40, 120, 120], sombra: 200 });
    const v = new Vox(); v.box(-240, -2, -240, 240, 0, 300, (x, y, z) => (Math.abs(x - 110) < 14 && z > -200) ? (x === 110 && (z & 15) < 8 ? P.white : P.dslate) : (Math.abs(x) < 34 && z > -60 && z < 50 ? P.slate : P.dgreen));
    const R = 34; for (let a = 0; a <= 96; a++) { const th = a / 96 * Math.PI, x = Math.round(Math.cos(th) * R), y = Math.round(Math.sin(th) * R * .85); for (let z = -60; z < 50; z++) v.set(x, y, z, (z % 10 === 0) ? P.steel : (a % 12 < 1 ? P.silver : P.slate)); }
    for (let x = -R; x <= R; x++) for (let y = 0; y < R * .85; y++) if ((x / R) ** 2 + (y / (R * .85)) ** 2 <= 1) v.set(x, y, -60, P.night);
    v.box(-30, 0, -58, 30, 4, -42, P.ink); v.box(-30, 4, -43, 30, 5, -42, P.amber);
    for (let i = 0; i < 6; i++) { const x = -18 + (i % 3) * 18, z = -24 + (i / 3 | 0) * 22; v.cyl(x, z, 0, 3, 4, P.white); v.box(x, 3, z, x + 1, 5, z + 1, P.amber); }
    for (let z = -200; z < 280; z += 12) { v.box(95, 0, z, 96, 1, z + 1, P.yellow); v.box(125, 0, z, 126, 1, z + 1, P.yellow); } v.luz(P.yellow);
    s.add(v.build({ jit: .04 }));
    const pan = pantalla(40, 18, 400, 180); pan.m.position.set(0, 18, -58.5); pan.m.scale.setScalar(.6); s.add(pan.m);
    const est = actor('estatuilla', 1); est.position.set(22, 4, -50); s.add(est);
    const sob = actor('sobre_gala', 1.3); s.add(sob);
    const av = actor('avion_helice', 1.1); s.add(av); const he = av.getObjectByName('helice');
    const cono = conoLuz(0xfff0a0, 60, 10); cono.position.set(0, 64, -46); s.add(cono);
    const G = new Bloques(200), K = new Bloques(200, true), c = cam(46); s.add(G.im, K.im);
    const invitados = (t) => { G.ini(); for (let i = 0; i < 24; i++) { const tb = i % 6, x = -18 + (tb % 3) * 18 + Math.cos(i) * 6, z = -24 + (tb / 3 | 0) * 22 + Math.sin(i) * 6; persona(G, x, 0, z, [P.ink, P.crimson, P.navy, P.white][i % 4], { s: 1.5, pelo: PELO[i % 5] }); } G.fin(); };
    const avion = (t, x, z, ry) => { av.position.set(x, 5.5, z); av.rotation.set(0, ry, 0); he.rotation.x = t * 30; };
    return { s, c, upd(t) { invitados(t); avion(t, -24, 30, -.4); sob.visible = false; K.ini(); K.fin(); rotular(pan, ['GALA'], '#fee761', '#181425', 80); mira(c, [0, 24, 60], [0, 18, -40], .1); },
      acc: {
        sobre(lt, dur, t) { cono.visible = true; invitados(t); avion(t, -24, 30, -.4); rotular(pan, ['ACTRIZ', 'DE REPARTO'], '#fee761', '#181425', 56); sob.visible = true; const k = qd(lt - .4, 1.2); sob.position.set(0, lerp(3, 7, k), -40); sob.rotation.set(0, t * (1 - k) * 2, 0);
          K.ini(); if (k > .9) for (let i = 0; i < 60; i++) { const u = (t * .7 + hsh(i, 1, 4)) % 1, a = hsh(i, 2, 4) * 6.283; K.pon(Math.cos(a) * u * 22, 8 + Math.sin(a) * u * 12, -38, 1, 1, 1, i % 2 ? P.yellow : P.white); } K.fin();
          const q = qd(lt, dur); mira(c, [lerp(-10, 0, q), lerp(20, 20, q), lerp(46, 40, q)], [0, 14, -52], .1); },
        calendario(lt, dur, t) { cono.visible = false; invitados(t); avion(t, -24, 30, -.4); sob.visible = false; K.ini(); K.fin(); mesCal(pan, 2027, 0, lt > dur * .3 ? { 3: '#e43b44' } : {}, { titulo: 'ENERO 2027' }); const q = qd(lt, dur); mira(c, [lerp(6, 0, q), lerp(20, 19, q), lerp(28, 20, q)], [0, 17, -58], .06); },
        hangar(lt, dur, t) { cono.visible = true; invitados(t); sob.visible = false; K.ini(); K.fin(); rotular(pan, ['GALA'], '#fee761', '#181425', 80); const q = qd(lt, dur); avion(t, lerp(110, 110, q), lerp(160, 20, q), Math.PI / 2);
          mira(c, [lerp(0, 70, q), lerp(22, 60, q), lerp(40, 180, q)], [lerp(0, 40, q), lerp(18, 14, q), lerp(-40, 0, q)], .1); },
        final(lt, dur, t) { invitados(t); sob.visible = false; K.ini(); K.fin(); rotular(pan, ['GALA'], '#fee761', '#181425', 80); avion(t, 110, 20 - lt * 14, Math.PI / 2); const q = qd(lt, dur); mira(c, [70 + Math.sin(t * .3) * 10, 60, lerp(180, 200, q)], [40, 14, 0], .1); },
      } };
  },
});

// ———————————————————— 06/12/2026: la DANA de diciembre, la jubilación a los 67 y los Game Awards ————————————————————
// rayo en zigzag (Bloques basic) de y0 a y1
function rayo(B, x, y0, y1, z, sem, col = 0xfff8c0) { let cx = x; const n = Math.max(3, Math.round((y0 - y1) / 5));
  for (let i = 0; i < n; i++) { const ya = lerp(y0, y1, i / n), yb = lerp(y0, y1, (i + 1) / n), nx = x + (hsh(i, sem, 5) - .5) * 9;
    B.pon(cx, (ya + yb) / 2, z, 1, Math.abs(ya - yb) + .4, 1, col); B.pon((cx + nx) / 2, yb, z, Math.abs(nx - cx) + 1, 1, 1, col); cx = nx; } }
// ¿hay destello en t? (dos golpes seguidos cada «per» segundos)
const destello = (t, per, sem) => { const u = (t + hsh(sem, 1, 9) * per) % per; return u < .14 || (u > .24 && u < .32); };
// cartucho de videojuego genérico (etiqueta con tres franjas c1-c2-c1)
function cartuchoV(c1, c2) { const v = new Vox(); v.box(-6, 0, -2, 6, 16, 2, (x, y) => y < 2 ? P.dslate : P.slate); v.box(-5, 15, -2, 5, 16, 2, P.slate);
  for (let x = -5; x < 5; x += 2) v.box(x, -1, -1, x + 1, 0, 1, P.amber);
  v.box(-5, 4, 2, 5, 14, 3, (x, y) => (y >= 7 && y < 11) ? c2 : c1); v.box(-4, 12, 3, 4, 13, 4, P.white);
  const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; }
// escalones de la jubilación: 2013-2018 suben 1 mes, 2019-2027 suben 2 meses (1,2 unidades por mes)
const ESC67 = (() => { const a = []; let m = 0; for (let i = 0; i < 15; i++) { m += i < 6 ? 1 : 2; a.push({ ano: 2013 + i, meses: m, x: -45 + i * 6, y: 4 + m * 1.2 }); } return a; })();
const edad67 = m => { const a = 65 + Math.floor(m / 12), r = m % 12; return r ? `${a} A ${r} M` : `${a} AÑOS`; };

Object.assign(FAB, {
  // —— DANA: cumulonimbo con yunque, globo de aire caliente y probeta graduada ——
  cumulonimbo: () => { const v = new Vox(); const col = (x, y, z) => y < -12 ? P.slate : (hsh(x, y, z) > .62 ? P.silver : P.white);
    for (let k = 0; k < 8; k++) v.ball(Math.round((hsh(k, 1, 3) - .5) * 8), -14 + k * 3.4, Math.round((hsh(k, 2, 3) - .5) * 4), 8 - k * .45, col);
    for (let x = -22; x <= 22; x++) { const h = 4 - Math.abs(x) / 8; for (let y = 0; y < h; y++) v.box(x, 13 + y, -7, x + 1, 14 + y, 7, (xx, yy, z) => hsh(xx, yy, z) > .7 ? P.silver : P.white); }
    v.box(-12, -16, -8, 12, -13, 8, (x, y, z) => hsh(x, y, z) > .5 ? P.slate : P.steel);
    const w = new THREE.Group(); w.add(v.build({ jit: .05, centrar: true })); return w; },
  globo_aire: () => { const v = new Vox(); v.ball(0, 10, 0, 7, (x, y) => ((Math.atan2(x, 1) * 3 + 10 | 0) % 2) ? P.orange : P.red, 1.15);
    for (let y = 0; y < 3; y++) v.box(-3 + y, 1 + y, -3 + y, 4 - y, 2 + y, 4 - y, P.red);
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) v.box(x, -3, z, x + 1, 1, z + 1, P.dbrown); v.box(-2, -6, -2, 3, -3, 3, P.brown);
    const w = new THREE.Group(); w.add(v.build({ jit: .04, centrar: true })); return w; },
  probeta: () => { const v = new Vox(), r = 6; v.cyl(0, 0, 0, 2, r + 2, P.dslate);
    for (let y = 2; y < 48; y++) for (let a = 0; a < 64; a++) { const x = Math.round(Math.cos(a / 64 * 6.283) * r), z = Math.round(Math.sin(a / 64 * 6.283) * r);
      if (z > 0 && Math.abs(x) > 1 && Math.abs(x) < r - 1) { if (y % 4 === 2 && x > 0 && x <= (y % 8 === 2 ? 4 : 3)) v.set(x, y, r, P.white); continue; } v.set(x, y, z, z > 0 ? P.silver : 0xb8e8f8); }
    for (let a = 0; a < 64; a++) v.set(Math.round(Math.cos(a / 64 * 6.283) * (r + 1)), 48, Math.round(Math.sin(a / 64 * 6.283) * (r + 1)), P.silver);
    const w = new THREE.Group(); w.add(v.build({ jit: .02 })); return w; },
  // —— jubilación: barrera con brazo, hucha y peseta de 1919 ——
  barrera: () => { const w = new THREE.Group(), v = new Vox(); v.box(-2, 0, -2, 2, 12, 2, (x, y) => y > 9 ? P.yellow : P.dslate); v.box(-3, 0, -3, 3, 1, 3, P.ink); w.add(v.build({ jit: .03 }));
    const b = new Vox(); b.box(0, -1, -1, 30, 1, 1, x => ((x >> 2) & 1) ? P.red : P.white); const g = b.build({ jit: .02 }); const h = new THREE.Group(); h.add(g); h.position.set(0, 10.5, 2.5); h.name = 'brazo'; w.add(h); return w; },
  hucha: () => { const v = new Vox(); v.ball(0, 0, 0, 9, (x, y, z) => (y > 7 && Math.abs(x) < 3 && Math.abs(z) < 1) ? P.ink : P.pink, .85);
    v.box(8, -2, -3, 11, 3, 3, P.rose); v.box(10, -1, -2, 11, 0, -1, P.ink); v.box(10, -1, 1, 11, 0, 2, P.ink); v.box(4, 4, -5, 6, 7, -4, P.ink); v.box(4, 4, 4, 6, 7, 5, P.ink);
    v.box(3, 7, -6, 6, 10, -4, P.rose); v.box(3, 7, 4, 6, 10, 6, P.rose); for (const [x, z] of [[-5, -4], [-5, 3], [4, -4], [4, 3]]) v.box(x, -11, z, x + 2, -6, z + 2, P.rose); v.box(-11, 1, 0, -9, 3, 1, P.rose);
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  moneda_peseta: () => { const v = new Vox(); v.cyl(0, 0, 0, 2, 7, (x, y, z) => Math.hypot(x, z) > 5.8 ? P.steel : (hsh(x, y, z) > .7 ? P.white : P.silver));
    v.box(-2, 2, -3, 3, 3, -2, P.steel); v.box(-1, 2, -2, 2, 3, 3, P.steel); v.box(-2, 2, 2, 3, 3, 3, P.steel);
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  // —— Game Awards: trofeo de mando dorado y cartuchos genéricos ——
  trofeo_mando: () => { const v = new Vox(); v.box(-6, 0, -6, 6, 4, 6, P.ink); v.box(-5, 4, -5, 5, 6, 5, P.night); v.box(-1, 6, -1, 1, 14, 1, P.amber);
    v.box(-10, 14, -2, 10, 21, 2, (x, y) => (y === 20 || Math.abs(x) === 9) ? P.yellow : P.amber); v.box(-12, 9, -2, -6, 18, 2, P.amber); v.box(6, 9, -2, 12, 18, 2, P.amber);
    v.box(-8, 16, 2, -7, 19, 3, P.yellow); v.box(-9, 17, 2, -6, 18, 3, P.yellow); for (const [x, y] of [[6, 18], [8, 16], [4, 16], [6, 15]]) v.box(x, y, 2, x + 1, y + 1, 3, P.yellow);
    v.luz(P.yellow); const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  cartucho: () => cartuchoV(P.red, P.yellow),
  cartucho_a: () => cartuchoV(P.navy, P.cyan),
  cartucho_v: () => cartuchoV(P.dgreen, P.lime),
  cartucho_m: () => cartuchoV(P.plum, P.rose),
  cartucho_n: () => cartuchoV(P.dbrown, P.orange),
});

Object.assign(FABE, {
  // —— DANA 1: la costa de Málaga de noche; llega un cumulonimbo con rayos y lluvia ——
  costa_tormenta: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x101830); s.background = fondo; s.fog = new THREE.Fog(0x101830, 180, 420);
    const dl = luces(s, { cielo: 0x8090c0, suelo: 0x202840, amb: 1.2, sol: 0xc8d0ff, int: 1.0, dir: [40, 90, 80], sombra: 140 }); const est = estrellas(s, 220, 300, 30);
    const v = new Vox(); v.box(-170, -2, 8, 170, 0, 190, (x, y, z) => hsh(x, 1, z) > .86 ? P.blue : P.navy); v.box(-170, -1, 0, 170, 1, 8, P.sand); v.box(-170, 1, -4, 170, 2, 0, P.steel);
    for (let i = 0; i < 22; i++) { const x0 = -66 + i * 6, w = 4 + (hsh(i, 4, 1) * 2 | 0), h = 7 + (hsh(i, 5, 1) * 16 | 0), z0 = -16 - (hsh(i, 6, 1) * 8 | 0), d = 7;
      v.box(x0, 2, z0, x0 + w, h, z0 + d, (x, y, z) => (z === z0 + d - 1 && y % 3 === 1 && (x - x0) % 2 === 1 && y < h - 1) ? (hsh(x, y, i) > .3 ? P.yellow : P.night) : (hsh(x, y, z) > .5 ? P.dslate : P.slate)); }
    for (let i = 0; i < 12; i++) { const x = -60 + i * 11; v.box(x, 2, -3, x + 1, 9, -2, P.dbrown); v.ball(x, 10, -2, 2.4, P.dgreen); }
    for (let x = -170; x < 170; x += 2) { const h = Math.round(26 + Math.sin(x * .045) * 10 + Math.sin(x * .13) * 5); v.box(x, 0, -96, x + 2, h, -88, (xx, y) => y > h - 3 ? P.dgreen : P.teal); }
    v.luz(P.yellow); s.add(v.build({ jit: .05 }));
    const nube = actor('cumulonimbo', 1.5); s.add(nube);
    const L = new Bloques(160, true), R = new Bloques(900, true), O = new Bloques(220, true), K = new Bloques(80, true), c = cam(46); s.add(L.im, R.im, O.im, K.im);
    const olas = (t, k) => { O.ini(); for (let i = 0; i < 200; i++) { const x = -80 + hsh(i, 1, 8) * 160, z = 12 + hsh(i, 2, 8) * 110, y = .1 + Math.max(0, Math.sin(t * (1.4 + k * 2) + x * .2 + z * .1)) * (.4 + k * 1.3); O.pon(x, y, z, 3, .5, 1, hsh(i, 3, 8) > .7 ? P.silver : P.blue); } O.fin(); };
    const cielo2 = (f, k) => { fondo.setHex(f ? 0x6070b0 : 0x101830); s.fog.color.copy(fondo); dl.intensity = f ? 3 : 1; est.visible = k < .5; };
    const tormenta = (t, k, x0) => { let f = false; L.ini(); if (k > 0) for (let j = 0; j < 2; j++) if (destello(t, 3.2 - k * 1.2, j)) { f = true; rayo(L, x0 + (j ? 10 : -9), 34, 1.5, -18 + j * 6, Math.floor(t * 2) * 7 + j); } L.fin();
      R.ini(); if (k > 0) llueve(R, x0 - 26, x0 + 26, -30, 50, 0, 40, t, 860 * k | 0, 0x9ad0ff, 60); R.fin(); cielo2(f, k); };
    const CAM = (k = 0) => mira(c, [lerp(-8, 0, k), lerp(14, 18, k), lerp(130, 112, k)], [lerp(-8, 0, k), 22, -20], .1);
    return { s, c, upd(t) { nube.position.set(0, 46, -26); nube.scale.setScalar(1.5); olas(t, .5); tormenta(t, 0, 0); K.ini(); K.fin(); CAM(1); },
      acc: {
        llega(lt, dur, t) { const k = qd(lt, dur * .9), x = lerp(-34, 0, k); nube.position.set(x, 46, -26); olas(t, k); tormenta(t, clamp((k - .55) * 2.2, 0, 1), x); CAM(k); },
        pregunta(lt, dur, t) { const k = qd(lt, dur); nube.position.set(0, 46, -26); nube.scale.setScalar(lerp(1.5, 1.7, k)); olas(t, 1); tormenta(t, 1, 0);
          K.ini(); if (lt > dur * .25) interrB(K, 18, 30, 10, 1.3, P.yellow); K.fin(); mira(c, [lerp(0, 8, k), lerp(18, 10, k), lerp(112, 96, k)], [2, 24, -20], .1); },
      } };
  },
  // —— DANA 2: el cielo en corte (0 a 11 km); la bolsa fría se suelta del chorro, el mar templado calienta el aire, el globo sube y crece la nube ——
  corte_dana: () => {
    const s = new THREE.Scene(); s.background = cielo([0x08163a, 0x2a5aa0, 0x8ac4f0]); s.fog = new THREE.Fog(0x8ac4f0, 420, 700);
    luces(s, { cielo: 0xe8f0ff, suelo: 0x405070, amb: 1.3, sol: 0xfff0d0, int: 1.4, dir: [40, 120, 90], sombra: 170 });
    const v = new Vox(); v.box(-80, -12, -24, 26, 0, 24, (x, y, z) => y === -1 ? (hsh(x, 1, z) > .7 ? P.blue : P.navy) : (z === 23 ? (y > -5 ? P.blue : P.navy) : P.navy));
    v.box(26, -12, -24, 80, 6, 24, (x, y, z) => y === 5 ? P.green : (y > 1 ? P.brown : P.umber));
    for (let i = 0; i < 6; i++) { const x = 30 + i * 7, z = -14 + (i % 3) * 9; v.box(x, 6, z, x + 5, 10, z + 5, P.white); v.box(x, 10, z, x + 5, 11, z + 5, P.brown); }
    for (let y = 0; y <= 110; y++) v.box(-42, y, 0, -41, y + 1, 1, y % 10 === 0 ? P.white : P.steel); for (let y = 0; y <= 110; y += 10) v.box(-45, y, 0, -41, y + 1, 1, P.white);
    s.add(v.build({ jit: .04 })); const fondoMar = new THREE.Mesh(new THREE.PlaneGeometry(500, 200), new THREE.MeshBasicMaterial({ color: 0x0d2a50 })); fondoMar.position.set(0, -112, 24); s.add(fondoMar);
    const glob = actor('globo_aire', .8); s.add(glob); const nube = actor('cumulonimbo', 1); s.add(nube);
    const J = new Bloques(240, true), D = new Bloques(620), Hh = new Bloques(260, true), R = new Bloques(600, true), L = new Bloques(80, true), T = new Bloques(10), c = cam(46); s.add(J.im, D.im, Hh.im, R.im, L.im, T.im);
    const chorro = (t, hueco = 0) => { J.ini(); for (let i = 0; i < 220; i++) { const u = (t * .22 + hsh(i, 1, 6)) % 1, x = -80 + u * 160, y = 98 + Math.sin(u * 9.4 + 1) * 6 + (hsh(i, 2, 6) - .5) * 4; J.pon(x, y, (hsh(i, 3, 6) - .5) * 24, 3.4, .6, .6, P.white); } J.fin(); };
    const bolsa = (cx, cy, r, t) => { D.ini(); for (let i = 0; i < 600; i++) { const th = hsh(i, 1, 7) * 6.283, ph = Math.acos(2 * hsh(i, 2, 7) - 1), rr = r * Math.cbrt(hsh(i, 3, 7));
        D.pon(cx + rr * Math.sin(ph) * Math.cos(th) + Math.sin(t * 1.3 + i) * .3, cy + rr * Math.cos(ph) * .75, rr * Math.sin(ph) * Math.sin(th) * .5, 2.3, 2.3, 2.3, hsh(i, 4, 7) > .75 ? 0xd8f4ff : (hsh(i, 5, 7) > .5 ? P.blue : 0x4aa8f0)); } D.fin(); };
    const calor = (t, k, alto = 16, v2 = .4) => { Hh.ini(); for (let i = 0; i < 240 * k; i++) { const u = (t * v2 + hsh(i, 1, 4)) % 1, x = -40 + hsh(i, 2, 4) * 62, z = (hsh(i, 3, 4) - .5) * 30; Hh.pon(x + Math.sin(u * 8 + i) * 1.2, 1 + u * alto, z, .8, 1.6, .8, colLerp(P.orange, alto > 30 ? P.white : P.amber, u).getHex()); } Hh.fin(); };
    const lluvia = (t, k) => { R.ini(); if (k > 0) llueve(R, -24, 8, -14, 14, 0, 26, t, 560 * k | 0, 0x9ad0ff, 50); R.fin(); };
    const rayos = (t, k) => { L.ini(); if (k > 0 && destello(t, 2.2, 3)) rayo(L, -6, 24, 1, 6, Math.floor(t * 2) * 5); L.fin(); };
    const termo = (on) => { T.ini(); if (on) termoB(T, 6, 2, 14, 18, .55, P.orange); T.fin(); };
    const nubeK = (k) => { nube.visible = k > .02; nube.scale.setScalar(lerp(.25, 1.55, k)); nube.position.set(-8, 12 + 31 * lerp(.25, 1.55, k) * .66, 0); };
    return { s, c, upd(t) { chorro(t); bolsa(-8, 58, 10, t); calor(t, .3); lluvia(t, 0); rayos(t, 0); termo(false); glob.visible = false; nubeK(0); mira(c, [0, 56, 200], [-8, 56, 0], .1); },
      acc: {
        bolsa(lt, dur, t) { const k = qd(lt, dur * .85); chorro(t); bolsa(lerp(-26, -8, k), lerp(94, 60, k), lerp(7, 10, k), t); calor(t, 0); mira(c, [lerp(-14, -4, k), lerp(84, 66, k), lerp(170, 176, k)], [-12, lerp(82, 64, k), 0], .1); },
        mar(lt, dur, t) { const k = qd(lt, dur); chorro(t); bolsa(-8, 60, 10, t); calor(t, 1); termo(true); mira(c, [lerp(-4, 4, k), lerp(40, 30, k), lerp(150, 100, k)], [0, lerp(30, 4, k), 0], .1); },
        sube(lt, dur, t) { const k = qd(lt, dur * .9); chorro(t); bolsa(-8, 60, 10, t); calor(t, .6, 22); glob.visible = true; glob.position.set(-6 + Math.sin(t) * 1.5, lerp(6, 48, k), 8); glob.rotation.y = t * .4;
          nubeK(clamp((k - .5) * 2, 0, 1)); mira(c, [lerp(4, 0, k), lerp(26, 56, k), lerp(110, 196, k)], [-6, lerp(18, 54, k), 0], .1); },
        descarga(lt, dur, t) { const k = qd(lt, dur); chorro(t); bolsa(-8, 60, 10, t); calor(t, 1, 44, .9); glob.visible = false; nubeK(1); lluvia(t, clamp(lt / 1.5, 0, 1)); rayos(t, 1);
          mira(c, [lerp(0, -6, k), 56, lerp(196, 206, k)], [-6, 54, 0], .1); },
      } };
  },
  // —— DANA 3: la huerta de naranjos de Turís; la probeta se llena hasta 185 litros en una hora ——
  huerta_turis: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x4a5268); s.background = fondo; s.fog = new THREE.Fog(0x4a5268, 120, 320);
    const dl = luces(s, { cielo: 0xc8d0e0, suelo: 0x404030, amb: 1.3, sol: 0xf0f0ff, int: 1.0, dir: [-40, 90, 70], sombra: 120 });
    const v = new Vox(); v.box(-150, -2, -160, 150, 0, 160, (x, y, z) => ((z + 400) % 10 < 2) ? P.brown : (hsh(x, 2, z) > .8 ? P.green : P.dbrown));
    for (let i = 0; i < 70; i++) { const x = -70 + (i % 10) * 14 + (hsh(i, 1, 2) * 3 | 0), z = -100 + (i / 10 | 0) * 16; if (Math.abs(x) < 16 && z > -24) continue; v.box(x, 0, z, x + 1, 4, z + 1, P.dbrown);
      v.ball(x, 6, z, 3.4, (a, b, c2) => hsh(x + a, b, z + c2) > .82 ? P.orange : P.dgreen); }
    for (let i = 0; i < 9; i++) { const x = -40 + i * 10, h = 6 + (i % 3) * 2; v.box(x, 0, -140, x + 8, h, -132, P.white); v.box(x - 1, h, -141, x + 9, h + 1, -131, P.brown); }
    v.box(14, 0, -142, 20, 22, -136, P.sand); v.box(13, 22, -143, 21, 24, -135, P.brown);
    s.add(v.build({ jit: .05 }));
    const pro = actor('probeta', 1); pro.position.set(0, 0, 6); s.add(pro);
    const rel = pantalla(12, 12, 120, 120); rel.m.position.set(16, 34, 2); s.add(rel.m);
    const A = new Bloques(80, true), R = new Bloques(900, true), Sp = new Bloques(120, true), c = cam(46); s.add(A.im, R.im, Sp.im);
    const agua = (h) => { A.ini(); if (h > .1) { A.pon(0, 2 + h / 2, 6, 10, h, 6, P.blue); A.pon(0, 2 + h / 2, 6, 6, h, 10, P.blue); A.pon(0, 2 + h / 2, 6, 8.6, h, 8.6, P.blue); A.pon(0, 2 + h - .2, 6, 9, .4, 9, P.cyan); } A.fin(); };
    const lluvia = (t, k) => { R.ini(); if (k > 0) llueve(R, -45, 45, -60, 50, 0, 60, t, 880 * k | 0, 0xb0d8ff, 70); Sp.ini(); if (k > 0) for (let i = 0; i < 100 * k; i++) { const u = (t * 3 + hsh(i, 1, 3)) % 1; Sp.pon(-40 + hsh(i, 2, 3) * 80, .3 + u * .6, -50 + hsh(i, 3, 3) * 90, 1.2 * (1 - u), .3, 1.2 * (1 - u), 0xd0e8ff); } Sp.fin(); R.fin(); };
    const cielo2 = (k) => { fondo.copy(colLerp(0x4a5268, 0x8ac4f0, k)); s.fog.color.copy(fondo); dl.intensity = lerp(1, 2, k); };
    return { s, c, upd(t) { agua(44); lluvia(t, 0); cielo2(0); relojP(rel, 15); mira(c, [0, 30, 130], [6, 26, 0], .1); },
      acc: {
        turis(lt, dur, t) { const k = clamp(lt / (dur * .88), 0, 1); agua(44 * k); lluvia(t, 1); cielo2(0); relojP(rel, 14 + k); const q = qd(lt, dur); mira(c, [lerp(-14, 0, q), lerp(28, 30, q), lerp(124, 130, q)], [6, 26, 0], .1); },
        final(lt, dur, t) { const k = qd(lt, dur * .6); agua(44); lluvia(t, 1 - k); cielo2(k); relojP(rel, 15); mira(c, [lerp(0, 10, k), lerp(30, 44, k), lerp(130, 150, k)], [6, 26, 0], .1); },
      } };
  },
  // —— Jubilación 1: la escalera de los años 2013-2027; cada peldaño, un poco más alto ——
  escalera_67: () => {
    const s = new THREE.Scene(); s.background = cielo([0x6ab0e8, 0xa8d4f4, 0xf4e8c8]); s.fog = new THREE.Fog(0xd8e8f4, 220, 460);
    luces(s, { cielo: 0xffffff, suelo: 0x806040, amb: 1.3, sol: 0xfff0d8, int: 1.6, dir: [-50, 110, 80], sombra: 120 });
    const v = new Vox(); v.box(-120, -2, -120, 120, 0, 140, (x, y, z) => hsh(x >> 2, 1, z >> 2) > .5 ? P.lime : P.green);
    ESC67.forEach((e, i) => v.box(e.x, 0, -8, e.x + 6, Math.round(e.y), 8, (x, y, z) => y === Math.round(e.y) - 1 ? (i === 14 ? P.yellow : (z === 7 ? P.white : P.sand)) : (i === 14 ? P.amber : (i < 6 ? P.tan : P.brown))));
    const top = Math.round(ESC67[14].y); v.box(45, 0, -8, 62, top, 8, (x, y) => y === top - 1 ? P.lime : P.brown);
    v.box(50, top, -2, 58, top + 1, 2, P.dbrown); v.box(50, top + 1, -2, 58, top + 2, -1, P.dbrown); v.box(50, top + 1, -2, 51, top + 5, -1, P.dbrown); v.box(57, top + 1, -2, 58, top + 5, -1, P.dbrown); v.box(50, top + 4, -2, 58, top + 5, -1, P.dbrown);
    v.box(60, top, -6, 61, top + 10, -5, P.dbrown); v.ball(60, top + 13, -5, 4, P.dgreen);
    s.add(v.build({ jit: .04 }));
    const cart = pantalla(26, 5.6, 440, 96); s.add(cart.m);
    const W = new Bloques(20), Lz = new Bloques(20, true), K = new Bloques(80, true), c = cam(46); s.add(W.im, Lz.im, K.im);
    const pos = (u) => { const i = clamp(Math.floor(u), 0, 14), f = u - i, e = ESC67[i], n = ESC67[Math.min(14, i + 1)]; const x = lerp(e.x + 3, n.x + 3, f), y = f < .5 ? e.y : lerp(e.y, n.y, Math.min(1, (f - .5) * 2)) ; return [x, y]; };
    const andar = (u, t, quieto) => { const [x, y] = pos(u); W.ini(); persona(W, x, y + (quieto ? 0 : Math.abs(Math.sin(t * 9)) * .5), 0, P.navy, { s: 1.6, pelo: P.steel }); W.fin(); return [x, y]; };
    const luzP = (i) => { Lz.ini(); if (i >= 0) { const e = ESC67[i]; Lz.pon(e.x + 3, e.y + .15, 0, 6, .3, 16, P.yellow); } Lz.fin(); };
    const cartel = (i, x, y) => { const e = ESC67[i]; rotular(cart, [`${e.ano}: ${edad67(e.meses)}`], '#181425', '#fee761', 46); cart.m.position.set(x, y, -9); };
    const VE = (x, y, d = 1) => mira(c, [x - 30 * d, y + 26 * d, 64 * d], [x + 6, y + 4, 0], .1);
    return { s, c, upd(t) { andar(14, t, true); luzP(14); cartel(14, 48, ESC67[14].y + 13); K.ini(); K.fin(); VE(42, ESC67[14].y); },
      acc: {
        llega(lt, dur, t) { const k = clamp(lt / (dur * .75), 0, 1), u = lerp(12.6, 14, k); const [x, y] = andar(u, t, k >= 1); const i = Math.round(Math.min(14, u)); luzP(i); cartel(i, 40, ESC67[14].y - 7); cart.m.position.z = 9;
          const q = qd(lt, dur); VE(lerp(36, 42, q), ESC67[14].y - 2, lerp(1.15, 1, q)); },
        pregunta(lt, dur, t) { andar(14, t, true); luzP(-1); cartel(14, 40, ESC67[14].y - 7); cart.m.position.z = 9; K.ini(); persona(K, ESC67[6].x + 3, ESC67[6].y, 0, P.orange, { s: 1.6 }); if (lt > dur * .2) interrB(K, ESC67[6].x + 3, ESC67[6].y + 14, 0, 1.1, P.yellow); K.fin();
          const q = qd(lt, dur); VE(lerp(40, 6, q), lerp(ESC67[14].y, 16, q), lerp(1, 1.5, q)); },
        peldanos(lt, dur, t) { const k = clamp(lt / (dur * .9), 0, 1), u = k * 14, i = Math.round(u); andar(u, t, k >= 1); luzP(i); const [x, y] = pos(u); cartel(i, x + 4, y + 13); K.ini(); K.fin(); VE(x, y); },
      } };
  },
  // —— Jubilación 2: la ventanilla; la columna de años cotizados sube a 38,5 y la barrera se abre a los 65; la hucha se llena con 37 años ——
  ventanilla_cotiza: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0xe8e0d0); s.fog = new THREE.Fog(0xe8e0d0, 200, 400);
    luces(s, { cielo: 0xffffff, suelo: 0x807060, amb: 1.4, sol: 0xfff4e0, int: 1.4, dir: [-40, 100, 90], sombra: 110 });
    const v = new Vox(); v.box(-90, -2, -60, 90, 0, 120, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.silver : P.white); v.box(-90, 0, -62, 90, 70, -60, (x, y) => y < 6 ? P.steel : P.sand);
    v.box(-40, 0, -40, 40, 12, -34, P.navy); v.box(-41, 12, -41, 41, 13, -33, P.white); for (const x of [-30, -10, 10, 30]) v.box(x - 7, 13, -38, x + 7, 30, -37, 0xc8e8f8);
    v.box(-44, 30, -41, 44, 34, -36, P.navy); s.add(v.build({ jit: .03 }));
    const letrero = pantalla(70, 8, 560, 64); letrero.m.position.set(0, 40, -59); rotular(letrero, ['PENSIONES'], '#ffffff', '#124e89', 44); s.add(letrero.m);
    const bar = actor('barrera', 1); bar.position.set(6, 0, 12); s.add(bar); const hu = actor('hucha', 1); hu.position.set(34, 11, 4); s.add(hu); hu.rotation.y = -.5;
    const marca = pantalla(14, 5, 160, 56); s.add(marca.m);
    const C = new Bloques(60), W = new Bloques(20), M = new Bloques(60), c = cam(46); s.add(C.im, W.im, M.im);
    const columna = (x, n, cols, lim) => { for (let i = 0; i < Math.floor(n); i++) C.pon(x, .6 + i * 1.2, 12, 7, 1.1, 7, cols[i % 2]); const r = n - Math.floor(n); if (r > .02) C.pon(x, .6 + Math.floor(n) * 1.2 - (1 - r) * .55, 12, 7, 1.1 * r, 7, cols[0]); if (lim) C.pon(x, lim * 1.2 + .1, 12, 10, .4, 10, P.red); };
    const persona2 = (x, t, anda) => { W.ini(); persona(W, x, anda ? Math.abs(Math.sin(t * 9)) * .4 : 0, 14, P.orange, { s: 1.8, pelo: P.steel }); W.fin(); };
    const monedas = (t, k) => { M.ini(); for (let i = 0; i < 8; i++) { const u = (t * .8 + i / 8) % 1; if (k > 0 && u < .9) monedaB(M, 34 + Math.sin(i) * 3, lerp(46, 22, u), 4, P.amber, 1.4); } M.fin(); };
    return { s, c, upd(t) { C.ini(); columna(-11, 38.5, [P.blue, P.white], 38.5); C.fin(); persona2(20, t, false); bar.getObjectByName('brazo').rotation.z = 1.4; marca.m.visible = false; monedas(t, 0); mira(c, [0, 30, 120], [0, 24, 0], .1); },
      acc: {
        atajo(lt, dur, t) { const k = clamp(lt / (dur * .6), 0, 1), n = 38.5 * ss(k); C.ini(); columna(-11, n, [P.blue, P.white], 38.5); C.fin(); const ab = clamp((lt - dur * .62) / .6, 0, 1); bar.getObjectByName('brazo').rotation.z = ab * 1.4;
          const w = clamp((lt - dur * .75) / (dur * .25), 0, 1); persona2(lerp(-2, 24, w), t, w > 0 && w < 1); marca.m.visible = true; rotular(marca, ['65 AÑOS'], '#ffffff', k >= 1 ? '#3e8948' : '#5a6988', 34); marca.m.position.set(14, 27, 12);
          const q = qd(lt, dur); mira(c, [lerp(-10, 2, q), lerp(28, 30, q), lerp(104, 116, q)], [lerp(-6, 2, q), 26, 0], .1); },
        entera(lt, dur, t) { const k = clamp(lt / (dur * .7), 0, 1); C.ini(); columna(-11, 38.5, [P.blue, P.white], 38.5); columna(16, 37 * ss(k), [P.amber, P.yellow], 37); C.fin(); persona2(-4, t, false); bar.getObjectByName('brazo').rotation.z = 1.4;
          hu.scale.setScalar(lerp(.8, 1.15, k)); hu.rotation.y = -.5 + Math.sin(t * 2) * .1 * k; monedas(t, 1); marca.m.visible = k >= 1; rotular(marca, ['100 %'], '#ffffff', '#3e8948', 40); marca.m.position.set(16, 44, 12);
          const q = qd(lt, dur); mira(c, [lerp(4, 20, q), lerp(30, 34, q), lerp(116, 124, q)], [lerp(4, 22, q), 28, 0], .1); },
      } };
  },
  // —— Jubilación 3: una calle de 1919 en sepia; el primer retiro obrero, una peseta al día ——
  retiro_1919: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0xd8b880); s.background = cielo([0x8a6a40, 0xc8a070, 0xead4aa]); s.fog = new THREE.Fog(0xd0b080, 160, 360);
    luces(s, { cielo: 0xfff0d0, suelo: 0x705030, amb: 1.35, sol: 0xffe0b0, int: 1.4, dir: [50, 100, 80], sombra: 120 });
    const v = new Vox(); v.box(-100, -2, -60, 100, 0, 120, (x, y, z) => ((x >> 1) + (z >> 1)) & 1 ? P.tan : P.sand);
    for (let i = 0; i < 4; i++) { const x0 = -60 + i * 30, h = 34 + (i % 2) * 8; v.box(x0, 0, -44, x0 + 28, h, -30, (x, y, z) => (y % 9 > 2 && y % 9 < 8 && (x - x0) % 7 > 2 && (x - x0) % 7 < 6 && z === -31 && y > 12) ? P.umber : ((y + (x >> 1)) % 2 ? P.brown : P.dbrown)); v.box(x0, h, -45, x0 + 28, h + 2, -29, P.umber); }
    v.box(-8, 0, -31, 8, 22, -29, P.dbrown); v.box(-5, 8, -30, 5, 16, -28, P.umber); v.box(-6, 7, -29, 6, 8, -26, P.dbrown);
    for (const x of [-30, 30]) { v.box(x, 0, -20, x + 1, 18, -19, P.ink); v.box(x - 1, 18, -21, x + 2, 21, -18, P.amber); }
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const letrero = pantalla(30, 5, 360, 60); letrero.m.position.set(0, 25, -28.5); rotular(letrero, ['RETIRO OBRERO'], '#ead4aa', '#3e2731', 40); s.add(letrero.m);
    const cal = pantalla(12, 10, 140, 120); cal.m.position.set(17, 17, -28.5); s.add(cal.m);
    const mon = actor('moneda_peseta', .45); s.add(mon);
    const W = new Bloques(20), M = new Bloques(400), c = cam(46); s.add(W.im, M.im);
    const abuelo = (t) => { W.ini(); persona(W, 0, 0, -16, P.umber, { s: 1.9, pelo: P.silver }); W.fin(); };
    const montón = (n) => { M.ini(); for (let i = 0; i < Math.min(n, 360); i++) { const col = i % 24, fila = Math.floor(i / 24); monedaB(M, 6 + (col % 6) * 2.6, .3 + Math.floor(col / 6) * .5 + Math.floor(fila / 3) * 2.2, -12 + (fila % 3) * 2.6, i % 2 ? P.silver : P.white, .9); } M.fin(); };
    const dia = (d) => rotular(cal, ['1919', `DÍA ${d}`], ['#3e2731', '#a22633'], '#ead4aa', 36);
    return { s, c, upd(t) { abuelo(t); montón(60); dia(60); mon.visible = false; mira(c, [0, 24, 70], [0, 18, -14], .1); },
      acc: {
        peseta(lt, dur, t) { abuelo(t); const k = clamp(lt / (dur * .9), 0, 1), d = Math.max(1, Math.round(365 * k * k)); montón(d); dia(d); const u = (lt * 1.6) % 1; mon.visible = true; mon.position.set(lerp(0, 10, u), 12 + Math.sin(u * 3.14) * 8, lerp(-27, -10, u)); mon.rotation.set(t * 6, t * 2, 0);
          const q = qd(lt, dur); mira(c, [lerp(-6, 4, q), lerp(20, 26, q), lerp(56, 72, q)], [2, 16, -14], .1); },
        final(lt, dur, t) { abuelo(t); montón(365); dia(365); mon.visible = false; const q = qd(lt, dur); mira(c, [lerp(4, 0, q), lerp(26, 36, q), lerp(72, 96, q)], [0, 20, -14], .1); },
      } };
  },
  // —— Game Awards 1: el teatro de la gala; un cartucho hecho en Barcelona llega volando al escenario junto al trofeo ——
  teatro_premios: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x0c0a18); s.fog = new THREE.Fog(0x0c0a18, 200, 420);
    luces(s, { cielo: 0x9080c0, suelo: 0x201830, amb: 1.0, sol: 0xfff0e0, int: 1.4, dir: [20, 100, 90], sombra: 120 });
    const v = new Vox(); v.box(-70, -2, -60, 70, 0, 140, (x, y, z) => z > 4 ? ((x + z) % 4 === 0 ? P.crimson : P.umber) : P.ink); v.box(-44, 0, -40, 44, 5, 4, (x, y, z) => y === 4 ? (z === 3 ? P.amber : P.dbrown) : P.umber);
    for (const sx of [-1, 1]) for (let x = 40; x < 52; x++) v.box(sx > 0 ? x : -x - 1, 5, -40, (sx > 0 ? x : -x - 1) + 1, 70, (x % 3 === 0) ? -34 : -36, (xx, y) => (x % 3 === 0) ? P.red : P.crimson);
    v.box(-52, 62, -40, 52, 70, -34, P.crimson); v.box(-40, 5, -42, 40, 62, -40, P.night);
    for (let r = 0; r < 5; r++) for (let i = -9; i <= 9; i++) v.box(i * 4 - 1, 0, 24 + r * 8, i * 4 + 2, 3 + r, 28 + r * 8, P.red);
    s.add(v.build({ jit: .04 }));
    const scr = pantalla(70, 40, 420, 240); scr.m.position.set(0, 34, -39.5); s.add(scr.m);
    const tro = actor('trofeo_mando', 1.1); tro.position.set(-6, 5, -16); s.add(tro); const car = actor('cartucho', .9); s.add(car);
    const cono = conoLuz(P.yellow, 66, 9); cono.position.set(0, 70, -10); s.add(cono); const cono2 = conoLuz(P.white, 66, 9); cono2.position.set(-6, 70, -16); s.add(cono2);
    const G = new Bloques(200), K = new Bloques(80, true), c = cam(46); s.add(G.im, K.im);
    const publico = (t, j) => { G.ini(); for (let r = 0; r < 5; r++) for (let i = -9; i <= 9; i += 2) { const y = 3 + r + j * Math.max(0, Math.sin(t * 7 + i + r)) * 1.2; G.pon(i * 4 + .5, y + 1.5, 26 + r * 8, 2.4, 3, 2, ROPA[(i + 20 + r) % 12]); G.pon(i * 4 + .5, y + 3.6, 26 + r * 8, 1.7, 1.7, 1.7, P.skin); } G.fin(); };
    const pant = (txt) => rotular(scr, txt, '#fee761', '#262b44', 56);
    return { s, c, upd(t) { publico(t, 0); car.position.set(12, 13.5, -14); car.rotation.set(0, -.3, 0); cono.position.set(12, 70, -14); pant(['']); K.ini(); K.fin(); tro.rotation.y = 0; mira(c, [0, 26, 96], [2, 22, -16], .1); },
      acc: {
        llega(lt, dur, t) { publico(t, lt > dur * .7 ? 1 : 0); const k = qd(lt, dur * .7); car.position.set(lerp(-34, 12, k), lerp(40, 13.5, k) + Math.sin(k * 3.14) * 16, lerp(10, -14, k)); car.rotation.set(0, (1 - k) * 6.28 - .3, (1 - k) * 1.2);
          cono.position.set(car.position.x, 70, car.position.z); pant(['']); tro.rotation.y = Math.sin(t) * .2; const q = qd(lt, dur); mira(c, [lerp(-4, 0, q), lerp(30, 24, q), lerp(104, 90, q)], [lerp(-8, 2, q), lerp(30, 22, q), -16], .1); },
        pregunta(lt, dur, t) { publico(t, 0); tro.rotation.y = t * 1.6; pant(['?']); K.ini(); if (lt > dur * .2) interrB(K, -6, 36, -16, 1.2, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(0, 6, q), lerp(24, 20, q), lerp(90, 74, q)], [-2, 24, -16], .1); },
      } };
  },
  // —— Game Awards 2: la sala del jurado; cien mesas mandan sus votos a la barra (90 %) y luego el público con sus móviles (10 %) ——
  sala_jurado: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x14101e); s.fog = new THREE.Fog(0x14101e, 220, 440);
    luces(s, { cielo: 0xc0c8ff, suelo: 0x302840, amb: 1.2, sol: 0xfff0e0, int: 1.3, dir: [-30, 110, 80], sombra: 140 });
    const v = new Vox(); v.box(-90, -2, -120, 90, 0, 140, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.night : P.dslate); v.box(-90, 0, -122, 90, 110, -120, P.ink);
    v.box(-14, 0, -112, 14, 74, -106, P.slate); v.box(-11, 2, -107, 11, 72, -105, P.night);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const x = -45 + i * 10, z = -90 + j * 9; v.box(x - 3, 0, z, x + 3, 4, z + 3, P.brown); v.box(x - 2, 4, z, x + 2, 7, z + 1, P.ink); v.box(x - 1, 5, z + 1, x + 1, 6, z + 2, P.cyan); }
    v.luz(P.cyan); s.add(v.build({ jit: .04 }));
    const F = new Bloques(4), Vt = new Bloques(260, true), G = new Bloques(300), Ph = new Bloques(60, true), c = cam(46); s.add(F.im, Vt.im, G.im, Ph.im);
    const BASE = 3, ALT = 68, nivel = (azul, amar) => { F.ini(); const ha = ALT * azul, hy = ALT * amar; if (ha > .1) F.pon(0, BASE + ha / 2, -104.5, 20, ha, 1.4, P.blue); if (hy > .1) F.pon(0, BASE + ha + hy / 2, -104.5, 20, hy, 1.4, P.yellow); F.pon(0, BASE + ALT * .9, -103.6, 24, .6, .6, P.white); F.fin(); };
    const jurado = () => { G.ini(); for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) persona(G, -45 + i * 10, 0, -86 + j * 9, ROPA[(i * 3 + j) % 12], { s: 1.2, pelo: PELO[(i + j) % 5] }); };
    const votos = (t, k, ini, col, n, desde) => { Vt.ini(); for (let i = 0; i < n; i++) { const u = (t * .6 + hsh(i, 1, 5)) % 1; if (k <= 0) break; const [x0, y0, z0] = desde(i); const y1 = BASE + ini * ALT; const x = lerp(x0, (hsh(i, 2, 5) - .5) * 16, u), z = lerp(z0, -104, u), y = lerp(y0, y1, u) + Math.sin(u * 3.14) * 30; Vt.pon(x, y, z, 1.4, 1.4, 1.4, col); } Vt.fin(); };
    const movil = (t, on) => { Ph.ini(); if (on) for (let i = 0; i < 24; i++) Ph.pon(-34 + (i % 12) * 6 + .9, 8, 34 + Math.floor(i / 12) * 10 - .9, 1, 1.6, .4, P.yellow); Ph.fin(); };
    return { s, c, upd(t) { nivel(.9, .1); jurado(); G.fin(); votos(t, 0); movil(t, false); mira(c, [0, 70, 120], [0, 30, -50], .1); },
      acc: {
        jurado(lt, dur, t) { const k = clamp(lt / (dur * .85), 0, 1); nivel(.9 * k, 0); jurado(); G.fin(); movil(t, false); votos(t, 1, .9 * k, P.cyan, 200, i => [-45 + (i % 10) * 10, 8, -86 + (Math.floor(i / 10) % 10) * 9]);
          const q = qd(lt, dur); mira(c, [lerp(-10, 0, q), lerp(66, 80, q), lerp(100, 120, q)], [0, lerp(20, 34, q), -60], .1); },
        publico(lt, dur, t) { const k = clamp(lt / (dur * .8), 0, 1); nivel(.9, .1 * k); jurado(); for (let i = 0; i < 24; i++) persona(G, -34 + (i % 12) * 6, 0, 34 + Math.floor(i / 12) * 10, ROPA[i % 12], { s: 1.6, pelo: PELO[i % 5], movil: P.yellow }); G.fin(); movil(t, true);
          votos(t, 1, .9 + .1 * k, P.yellow, 60, i => [-34 + (i % 12) * 6, 9, 34 + (Math.floor(i / 12) % 2) * 10]); const q = qd(lt, dur); mira(c, [lerp(10, 0, q), lerp(30, 56, q), lerp(110, 150, q)], [0, lerp(20, 30, q), lerp(10, -40, q)], .1); },
      } };
  },
  // —— Game Awards 3: cinco cartuchos en sus peanas (el de Barcelona en medio); la madrugada del viernes; el récord de nueve trofeos ——
  carrera_indie: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x1a1430); s.background = fondo; s.fog = new THREE.Fog(0x1a1430, 200, 420);
    const dl = luces(s, { cielo: 0xb0a8e0, suelo: 0x302040, amb: 1.2, sol: 0xfff0e0, int: 1.4, dir: [20, 100, 90], sombra: 110 }); const est = estrellas(s, 200, 300, 40);
    const v = new Vox(); v.box(-80, -2, -80, 80, 0, 140, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.umber : P.ink); v.box(-40, 0, -20, 40, 3, 10, (x, y, z) => y === 2 ? (z === 9 ? P.amber : P.dbrown) : P.umber);
    s.add(v.build({ jit: .04 }));
    const NOM = ['cartucho_a', 'cartucho_v', 'cartucho', 'cartucho_m', 'cartucho_n'], XS = [-20, -10, 0, 10, 20];
    const cs = NOM.map(n => { const m = actor(n, .55); s.add(m); return m; }); const conos = XS.map((x, i) => { const cc = conoLuz(i === 2 ? P.yellow : P.white, 60, 5); cc.position.set(x, 62, -4); s.add(cc); return cc; });
    const tros = [...Array(9)].map(() => { const m = actor('trofeo_mando', .5); s.add(m); return m; });
    const rel = pantalla(16, 16, 128, 128); rel.m.position.set(0, 44, -30); s.add(rel.m); const luna = bola(0xf4f0e0, 5); luna.position.set(40, 70, -120); s.add(luna);
    const Pd = new Bloques(10), K = new Bloques(200, true), c = cam(46); s.add(Pd.im, K.im);
    const peanas = (hs) => { Pd.ini(); XS.forEach((x, i) => Pd.pon(x, 3 + hs[i] / 2, -4, 7, Math.max(.1, hs[i]), 7, i === 2 ? P.amber : P.slate)); Pd.fin(); XS.forEach((x, i) => { cs[i].position.set(x, 3 + hs[i] + 5, -4); }); };
    const noche = (k) => { fondo.copy(colLerp(0x1a1430, 0x05060e, k)); s.fog.color.copy(fondo); est.visible = k > .3; luna.visible = k > .3; rel.m.visible = k > .05; dl.intensity = lerp(1.4, .9, k); };
    const trofeos = (n, t) => tros.forEach((m, i) => { m.visible = i < n; m.position.set(-24 + i * 6, 3 + (i === n - 1 ? Math.abs(Math.sin(t * 6)) * 1.2 : 0), 16); m.rotation.y = Math.sin(t + i) * .3; });
    return { s, c, upd(t) { peanas([6, 6, 10, 6, 6]); cs.forEach((m, i) => { m.rotation.y = Math.sin(t + i) * .3; m.visible = true; }); conos.forEach(cc => cc.visible = true); noche(0); trofeos(0, t); relojP(rel, 1.5); K.ini(); K.fin(); mira(c, [0, 24, 96], [0, 16, -4], .1); },
      acc: {
        cinco(lt, dur, t) { const hs = XS.map((x, i) => { const o = [0, 1, 3, 2, 4].indexOf(i), u = clamp((lt - o * dur * .14) / .6, 0, 1); return lerp(.1, i === 2 ? 10 : 6, ss(u)); }); peanas(hs);
          cs.forEach((m, i) => { m.visible = hs[i] > .5; m.rotation.y = Math.sin(t * 2 + i) * .4; }); conos.forEach((cc, i) => cc.visible = hs[i] > 3); cs[2].position.y += hs[2] >= 9.9 ? Math.abs(Math.sin(t * 5)) * 1.2 : 0;
          const q = qd(lt, dur); mira(c, [lerp(-12, 0, q), lerp(22, 26, q), lerp(90, 100, q)], [0, 16, -4], .1); },
        madrugada(lt, dur, t) { peanas([6, 6, 10, 6, 6]); const k = qd(lt, dur * .5); noche(k); relojP(rel, lerp(21, 25.5, k) % 24); cs.forEach((m, i) => m.rotation.y = Math.sin(t + i) * .3);
          const q = qd(lt, dur); mira(c, [0, lerp(24, 30, q), lerp(100, 92, q)], [0, lerp(18, 26, q), -10], .1); },
        record(lt, dur, t) { peanas([6, 6, 10, 6, 6]); noche(1); rel.m.visible = false; const n = Math.min(9, Math.floor(lt / (dur * .7) * 9) + 1); trofeos(n, t); conos.forEach(cc => cc.visible = false);
          K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [0, lerp(20, 26, q), lerp(76, 86, q)], [0, 12, 6], .1); },
        final(lt, dur, t) { peanas([6, 6, 10, 6, 6]); noche(1); rel.m.visible = false; trofeos(9, t); conos.forEach(cc => cc.visible = true); K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [0, lerp(26, 40, q), lerp(86, 120, q)], [0, lerp(12, 18, q), 0], .1); },
      } };
  },
});

// ═══════════ 07/12/2026: el móvil con frío, los 80 litros por metro cuadrado y el campeón de 20 años ═══════════
// casco genérico (sin diseños reales): c1 carcasa, c2 franja
function cascoV(c1, c2) { const v = new Vox(); v.ball(0, 0, 0, 7, (x, y, z) => (y > -1 && y < 2) ? c2 : c1, 1.05);
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) for (let z = -8; z <= 8; z++) if (y < -4 && z > -2) v.del(x, y, z);
  v.box(-5, -2, 4, 6, 1, 8, (x, y) => y === 0 ? P.ink : P.night); v.box(-6, -5, -6, 7, -4, 4, c1);
  const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; }
// columna de cubos apilados (n cubos, el último parcial)
function pilaB(B, x, y, z, n, s, cols) { for (let i = 0; i < Math.floor(n); i++) B.pon(x, y + s / 2 + i * s, z, s * .92, s * .92, s * .92, cols[i % cols.length]); const r = n - Math.floor(n); if (r > .03) B.pon(x, y + Math.floor(n) * s + r * s / 2, z, s * .92, s * r, s * .92, cols[0]); }

Object.assign(FAB, {
  // —— móvil con frío: móvil escarchado, módulo de baterías y patinete eléctrico genérico ——
  movil_helado: () => { const v = new Vox(); v.box(-6, 0, -1, 7, 26, 2, (x, y) => (x === -6 || x === 6 || y === 0 || y === 25) ? P.dslate : P.ink);
    v.box(-1, 23, 2, 2, 24, 3, P.slate); for (let x = -6; x < 7; x++) if (hsh(x, 3, 1) > .3) v.set(x, 26, hsh(x, 1, 2) > .5 ? 0 : 1, P.white);
    for (let y = 2; y < 24; y++) if (hsh(y, 5, 2) > .55) v.set(-7, y, 0, P.silver); for (let y = 4; y < 22; y++) if (hsh(y, 6, 3) > .6) v.set(7, y, 0, P.white);
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  modulo_bateria: () => { const v = new Vox(); v.box(-14, 0, -8, 14, 10, 8, (x, y, z) => y === 9 ? P.slate : (z === 7 && y > 1 && y < 8 && (x + 14) % 4 < 3 ? P.navy : P.dslate));
    for (let x = -12; x < 13; x += 4) for (let z = -6; z < 7; z += 4) v.box(x, 10, z, x + 2, 11, z + 2, (x + z) % 8 === 0 ? P.red : P.steel);
    v.box(10, 2, 8, 13, 5, 9, P.lime); v.luz(P.lime); const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  patinete: () => { const v = new Vox(); v.box(-9, 2, -2, 9, 3, 2, P.ink); v.box(-9, 3, -2, 9, 4, 2, P.slate); v.cyl(-9, 0, -1, 1, 3, P.ink); v.cyl(9, 0, -1, 1, 3, P.ink);
    for (let y = 3; y < 22; y++) v.box(8 + Math.round((y - 3) * .12), y, -1, 9 + Math.round((y - 3) * .12), y + 1, 1, P.silver); v.box(9, 22, -6, 12, 23, 6, P.ink); v.box(10, 20, -1, 12, 22, 1, P.cyan); v.luz(P.cyan);
    const w = new THREE.Group(); const g = v.build({ jit: .03 }); g.rotation.x = Math.PI / 2; const h = new THREE.Group(); h.add(g); w.add(h); return centra(w); },
  // —— 80 litros: paraguas, señal de aviso amarillo y cubeta de un metro cuadrado ——
  paraguas: () => { const v = new Vox(); for (let r = 0; r <= 8; r++) for (let a = 0; a < 48; a++) { const x = Math.round(Math.cos(a / 48 * 6.283) * r), z = Math.round(Math.sin(a / 48 * 6.283) * r); v.set(x, 10 - Math.round(r * r / 16), z, (Math.floor(a / 6) % 2) ? P.red : P.navy); }
    v.box(0, -4, 0, 1, 10, 1, P.ink); v.box(-1, -5, 0, 1, -4, 1, P.ink); const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  senal_aviso: () => { const v = new Vox(); v.box(0, 0, 0, 1, 18, 1, P.steel);
    for (let y = 0; y < 13; y++) { const hw = Math.round((12 - y) * .62); for (let x = -hw; x <= hw; x++) v.set(x, 17 + y, 1, (Math.abs(x) >= hw - 1 || y < 1) ? P.red : P.yellow); }
    for (let y = 21; y < 26; y++) v.set(0, y, 2, P.ink); v.set(0, 19, 2, P.ink); const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
  cubeta_metro: () => { const v = new Vox(), L = 20; v.box(-L - 1, -1, -L - 1, L + 1, 0, L + 1, P.white);
    for (const s of [-1, 1]) { v.box(s * (L + 1) - (s > 0 ? 1 : 0), 0, -L - 1, s * (L + 1) + (s > 0 ? 0 : 1), 6, L + 1, P.silver); }
    v.box(-L - 1, 0, -L - 1, L + 1, 6, -L, P.silver); v.box(-L - 1, 0, L, L + 1, 1, L + 1, P.silver);
    for (let x = -L; x < L; x += 2) v.set(x, 6, -L - 1, P.yellow); const w = new THREE.Group(); w.add(v.build({ jit: .02 })); return w; },
  // —— campeón de 20 años: cascos genéricos y un monoplaza rojo de 1953 genérico ——
  casco_plata: () => cascoV(P.silver, P.cyan),
  casco_azul: () => cascoV(P.navy, P.white),
  casco_oro: () => cascoV(P.amber, P.blue),
  coche_1953: () => { const v = new Vox(); for (let x = -14; x <= 14; x++) { const r = x > 8 ? Math.max(2, 5 - (x - 8) * .5) : (x < -10 ? 3 : 4); for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) if (y * y + z * z <= r * r + 1) v.set(x, y + 5, z, P.red); }
    v.box(15, 3, -2, 16, 7, 2, P.ink); v.box(-4, 9, -2, 2, 10, 2, P.ink); v.box(-5, 9, -3, -4, 12, 3, P.silver); v.box(2, 9, -2, 3, 11, 2, 0xb8e8f8);
    for (const [x, z] of [[10, -6], [10, 6], [-10, -6], [-10, 6]]) { for (let y = -4; y <= 4; y++) for (let k = -4; k <= 4; k++) if (y * y + k * k <= 17) v.set(x + k, 5 + y, z, y * y + k * k < 4 ? P.silver : P.ink); }
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
});

Object.assign(FABE, {
  // —— Móvil 1: una calle con escarcha al amanecer; el móvil, en un banco, pierde batería ——
  calle_helada: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a3a6a, 0x8aa8d8, 0xf4c8a0]); s.fog = new THREE.Fog(0xc8d4ec, 160, 380);
    luces(s, { cielo: 0xd0e0ff, suelo: 0x8090b0, amb: 1.35, sol: 0xffd8b0, int: 1.3, dir: [-60, 50, 80], sombra: 110 });
    const v = new Vox(); v.box(-110, -2, -80, 110, 0, 200, (x, y, z) => z > 10 && z < 30 ? (hsh(x, 1, z) > .85 ? P.silver : P.steel) : (hsh(x >> 1, 2, z >> 1) > .3 ? P.white : P.silver));
    for (let i = 0; i < 5; i++) { const x0 = -90 + i * 38, h = 26 + (i % 3) * 8, col = [P.tan, P.sand, P.brown, P.sand, P.tan][i];
      v.box(x0, 0, -70, x0 + 34, h, -50, (x, y, z) => (z === -51 && y > 6 && y % 9 > 2 && y % 9 < 7 && (x - x0) % 8 > 2 && (x - x0) % 8 < 6) ? (hsh(x, y, 1) > .6 ? P.yellow : P.dslate) : col);
      v.box(x0 - 1, h, -71, x0 + 35, h + 2, -49, P.white); }
    v.box(-12, 0, -4, 12, 5, 4, P.dbrown); v.box(-12, 5, -4, 12, 6, 4, (x, y, z) => hsh(x, y, z) > .4 ? P.white : P.brown); v.box(-12, 6, -5, 12, 14, -4, P.dbrown); v.box(-12, 14, -5, 12, 15, -3, P.white);
    for (const x of [-40, 40]) { v.box(x, 0, -12, x + 1, 34, -11, P.ink); v.box(x - 2, 34, -14, x + 3, 36, -9, P.dslate); v.box(x - 1, 33, -13, x + 2, 34, -10, P.amber); }
    for (let x = -100; x < 100; x += 6) if (hsh(x, 9, 9) > .4) v.box(x, 0, -40 + (x % 5), x + 2, 2 + (hsh(x, 3, 3) * 3 | 0), -38, P.dgreen);
    v.luz(P.amber); s.add(v.build({ jit: .05 }));
    const mov = actor('movil_helado', 1); mov.position.set(0, 19, 0); mov.rotation.x = -.12; s.add(mov);
    const pan = pantalla(11, 21, 110, 210); pan.m.position.set(.5, 19.2, 1.9); pan.m.rotation.x = -.12; s.add(pan.m);
    const ter = pantalla(14, 6, 168, 72); ter.m.position.set(-18, 34, -11); s.add(ter.m);
    const W = new Bloques(40), N = new Bloques(260, true), K = new Bloques(160, true), c = cam(46); s.add(W.im, N.im, K.im);
    const bat = (p, t) => { const g = pan.g, cv = pan.cv, k = Math.round(p); const key = k + (p < 20 && (t * 2 | 0) % 2 ? 'x' : ''); if (pan._k === key) return; pan._k = key;
      g.fillStyle = '#0b1020'; g.fillRect(0, 0, 110, 210); g.fillStyle = '#c0cbdc'; g.fillRect(30, 40, 50, 110); g.fillRect(45, 30, 20, 12); g.fillStyle = '#0b1020'; g.fillRect(36, 46, 38, 98);
      const h = 98 * k / 100; g.fillStyle = k > 50 ? '#63c74d' : k > 20 ? '#feae34' : '#e43b44'; if (!(p < 20 && (t * 2 | 0) % 2)) g.fillRect(36, 46 + 98 - h, 38, h);
      g.font = 'bold 30px monospace'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText(k + '%', 55, 185); pan.tex.needsUpdate = true; };
    const vecino = (t, x) => { W.ini(); persona(W, x, 0, 18, P.crimson, { s: 1.5, pelo: P.ink }); W.ini; W.fin(); K.ini(); for (let i = 0; i < 5; i++) { const u = (t * .8 + i / 5) % 1; K.pon(x + 1 + u * 3, 9.5 + u * 2, 19 + u, .6 + u, .6 + u, .6 + u, P.white); } K.fin(); };
    const nieve = (t) => { N.ini(); llueve(N, -60, 60, -50, 40, 0, 70, t, 240, P.white, 6, { copo: true }); N.fin(); };
    rotular(ter, ['-2 °C'], '#ffffff', '#124e89', 44);
    return { s, c, upd(t) { bat(80, t); vecino(t, -20); nieve(t); mira(c, [0, 30, 96], [0, 22, 0], .1); },
      acc: {
        helada(lt, dur, t) { bat(lerp(80, 35, qd(lt, dur * .9)), t); vecino(t, lerp(-30, -18, qd(lt, dur))); nieve(t); const q = qd(lt, dur); mira(c, [lerp(-14, 0, q), lerp(30, 26, q), lerp(110, 80, q)], [0, 22, 0], .1); },
        pregunta(lt, dur, t) { bat(lerp(35, 15, qd(lt, dur * .8)), t); vecino(t, -18); nieve(t); K.ini(); if (lt > dur * .15) interrB(K, 10, 27, 2, .7, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(0, 10, q), lerp(26, 24, q), lerp(80, 66, q)], [3, 24, 0], .1); },
      } };
  },
  // —— Móvil 2: la batería abierta; los iones de litio van del ánodo al cátodo, se frenan con el frío y vuelven a correr al calentarse ——
  pila_corte: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x10182c); s.background = fondo; s.fog = new THREE.Fog(0x10182c, 200, 420);
    luces(s, { cielo: 0xc0d0ff, suelo: 0x303850, amb: 1.4, sol: 0xffffff, int: 1.3, dir: [-30, 90, 100], sombra: 120 });
    const v = new Vox(); v.box(-46, -4, -14, 46, 0, 14, P.dslate); v.box(-46, 0, -14, 46, 34, -12, P.slate); v.box(-46, 34, -14, 46, 36, 6, P.steel);
    v.box(-46, 0, -12, -44, 34, 6, P.steel); v.box(44, 0, -12, 46, 34, 6, P.steel); v.box(46, 12, -6, 50, 22, 0, P.silver);
    for (let x = -42; x < -16; x++) if ((x & 3) < 3) v.box(x, 1, -11, x + 1, 33, -7, (x & 3) === 2 ? P.ink : P.dslate);
    for (let x = 17; x < 43; x++) if ((x & 3) < 3) v.box(x, 1, -11, x + 1, 33, -7, (x & 3) === 2 ? P.dbrown : P.brown);
    v.box(0, 1, -11, 1, 33, 4, P.white); s.add(v.build({ jit: .03 }));
    const L1 = pantalla(16, 4, 220, 56), L2 = pantalla(16, 4, 220, 56); L1.m.position.set(-29, 39, -10); L2.m.position.set(30, 39, -10); rotular(L1, ['GRAFITO'], '#ffffff', '#3a4466', 34); rotular(L2, ['ÓXIDO'], '#ffffff', '#733e39', 34); s.add(L1.m, L2.m);
    const pct = pantalla(14, 6, 168, 72); pct.m.position.set(0, 26, 6); s.add(pct.m);
    const E = new Bloques(40, true), I = new Bloques(120, true), F = new Bloques(200), T = new Bloques(10), c = cam(46); s.add(E.im, I.im, F.im, T.im);
    let fase = 0; const iones = (t, vel, frio) => { I.ini(); for (let i = 0; i < 70; i++) { fase = 0; const u = ((t * vel * (.7 + hsh(i, 1, 2) * .6) + hsh(i, 3, 4)) % 1); const x = lerp(-15, 15, u) + (vel < .08 ? 0 : 0), y = 3 + hsh(i, 5, 6) * 28 + Math.sin(t * 2 + i) * (vel > .1 ? .8 : .15), z = -9 + hsh(i, 7, 8) * 12;
      I.pon(x, y, z, 1.8, 1.8, 1.8, frio > .5 ? P.white : P.cyan); } I.fin(); };
    const liquido = (k) => { E.ini(); const col = colLerp(0x2060c0, 0x6a7aa8, k); E.pon(0, 17, -10.5, 30, 32, 1, col); E.pon(0, 1.2, -3.5, 30, .4, 15, col); E.fin(); fondo.copy(colLerp(0x10182c, 0x1a3a6a, k)); s.fog.color.copy(fondo); };
    const escarcha = (k, t) => { F.ini(); const n = 160 * k | 0; for (let i = 0; i < n; i++) { const a = hsh(i, 2, 9); if (a < .5) F.pon(-46 + hsh(i, 4, 1) * 92, 36.4 + hsh(i, 5, 1) * 1.2, -14 + hsh(i, 6, 1) * 20, 1.4, 1, 1.4, P.white); else F.pon(a < .75 ? -46.6 : 46.6, hsh(i, 7, 1) * 34, -12 + hsh(i, 8, 1) * 18, .8, 1.4, 1.4, P.white); } F.fin(); };
    const termo = (k) => { T.ini(); termoB(T, 56, 6, 4, 26, k, k < .35 ? P.blue : P.red); T.fin(); };
    const pc = (p) => rotular(pct, [Math.round(p) + '%'], '#ffffff', p > 50 ? '#3e8948' : p > 20 ? '#be8a14' : '#a22633', 48);
    const cielo2 = (k) => { fondo.copy(colLerp(0x10182c, 0x2a1a10, k)); s.fog.color.copy(fondo); };
    const VE = (x, y, d) => mira(c, [x, y, d], [x * .6, 20, 0], .04);
    return { s, c, upd(t) { iones(t, .6, 0); liquido(0); escarcha(0, t); termo(.6); pc(35); cielo2(0); VE(0, 26, 170); },
      acc: {
        iones(lt, dur, t) { iones(t, .6, 0); liquido(0); escarcha(0, t); termo(.6); pc(35); const q = qd(lt, dur); mira(c, [lerp(-30, 0, q), lerp(22, 26, q), lerp(150, 200, q)], [lerp(-14, 0, q), 20, 0], .04); },
        espeso(lt, dur, t) { const k = qd(lt, dur * .8); iones(t, lerp(.6, .06, k), k); liquido(k); escarcha(k, t); termo(lerp(.6, .08, k)); pc(35); const q = qd(lt, dur); mira(c, [lerp(0, 12, q), lerp(26, 30, q), lerp(200, 170, q)], [lerp(0, 6, q), 20, 0], .04); },
        lentos(lt, dur, t) { iones(t, .05, 1); liquido(1); escarcha(1, t); termo(.08); pc(lerp(35, 12, qd(lt, dur * .85))); const q = qd(lt, dur); mira(c, [lerp(12, -6, q), lerp(30, 34, q), lerp(170, 180, q)], [0, 22, 0], .04); },
        vuelve(lt, dur, t) { const k = qd(lt, dur * .8); iones(t, lerp(.05, .6, k), 1 - k); liquido(1 - k); escarcha(1 - k, t); termo(lerp(.08, .6, k)); pc(lerp(12, 35, k)); cielo2(k * .6); const q = qd(lt, dur); mira(c, [lerp(-6, 0, q), lerp(34, 26, q), lerp(180, 200, q)], [0, 20, 0], .04); },
      } };
  },
  // —— Móvil 3: una base en la nieve; un módulo de baterías nuevo mueve un patinete a −50 °C ——
  polo_baterias: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0a1030, 0x24406a, 0x6a8ab8]); s.fog = new THREE.Fog(0x8aa0c8, 180, 420);
    luces(s, { cielo: 0xc8d8ff, suelo: 0x6070a0, amb: 1.5, sol: 0xe0e8ff, int: 1.2, dir: [40, 80, 90], sombra: 120 }); estrellas(s, 160, 300, 40);
    const v = new Vox(); v.box(-140, -2, -100, 140, 0, 200, (x, y, z) => hsh(x >> 2, 3, z >> 2) > .5 ? P.white : P.silver);
    for (let i = 0; i < 7; i++) { const cx = -120 + i * 40, h = 20 + hsh(i, 1, 1) * 30; for (let y = 0; y < h; y++) { const r = (1 - y / h) * 22; v.box(Math.round(cx - r), y, -95, Math.round(cx + r), y + 1, -85, y > h * .6 ? P.white : P.steel); } }
    v.box(-50, 0, -40, -14, 16, -20, P.red); v.box(-52, 16, -42, -12, 18, -18, P.white); v.box(-38, 0, -20, -30, 10, -19, P.dbrown); v.box(-24, 7, -20, -18, 12, -19, P.yellow); v.luz(P.yellow);
    v.box(15, 0, -36, 16, 30, -35, P.steel); s.add(v.build({ jit: .04 }));
    const ter = pantalla(22, 9, 264, 108); ter.m.position.set(16, 34, -34); s.add(ter.m);
    const mod = actor('modulo_bateria', .9); mod.position.set(12, 5, -16); s.add(mod); const pat = actor('patinete', 1.3); s.add(pat);
    const N = new Bloques(260, true), A = new Bloques(120, true), W = new Bloques(20), c = cam(46); s.add(N.im, A.im, W.im);
    const aurora = (t) => { A.ini(); for (let i = 0; i < 110; i++) { const x = -150 + i * 2.8, y = 95 + Math.sin(i * .15 + t * .6) * 10; A.pon(x, y, -150, 2.8, 18 + Math.sin(i * .3 + t) * 6, 1, i % 3 ? 0x4ad8a0 : 0x8af0c0); } A.fin(); };
    const ruta = (u) => [-6 + Math.cos(u) * 16, Math.sin(u) * 9 + 4];
    const patin = (u, t) => { const [x, z] = ruta(u), [x2, z2] = ruta(u + .05); pat.position.set(x, 4.5, z); pat.rotation.set(0, -Math.atan2(z2 - z, x2 - x), 0); W.ini(); persona(W, x, 4, z, P.orange, { s: 1.4, pelo: P.ink }); W.fin(); };
    const temp = (k) => rotular(ter, [Math.round(k) + ' °C'], '#ffffff', k < -30 ? '#124e89' : '#3a4466', 60);
    return { s, c, upd(t) { N.ini(); llueve(N, -80, 80, -60, 60, 0, 80, t, 240, P.white, 5, { copo: true }); N.fin(); aurora(t); patin(t * .6, t); temp(-50); mira(c, [0, 34, 130], [0, 14, -6], .16); },
      acc: {
        polar(lt, dur, t) { temp(lerp(-10, -50, qd(lt, dur * .6))); patin(lt * .9, t); mod.rotation.y = Math.sin(t) * .2; const q = qd(lt, dur); mira(c, [lerp(-20, 0, q), lerp(28, 34, q), lerp(110, 130, q)], [0, 14, -6], .16); },
        final(lt, dur, t) { patin(t * .6, t); const q = qd(lt, dur); mira(c, [0, lerp(34, 50, q), lerp(130, 170, q)], [0, lerp(16, 26, q), 0], .1); },
      } };
  },
  // —— 80 litros 1: el paseo de una ciudad de la costa con lluvia fuerte y aviso amarillo ——
  costa_valencia: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a4458, 0x6a7488, 0x8a94a8]); s.fog = new THREE.Fog(0x7a8498, 140, 360);
    luces(s, { cielo: 0xb0b8c8, suelo: 0x505868, amb: 1.4, sol: 0xe0e4f0, int: .9, dir: [30, 90, 70], sombra: 120 });
    const v = new Vox(); v.box(-130, -2, -40, 130, 0, 200, (x, y, z) => z < 30 ? (((x >> 2) + (z >> 2)) & 1 ? P.sand : P.tan) : (hsh(x, 1, z) > .9 ? P.slate : P.steel));
    for (let i = 0; i < 5; i++) { const cx = -140 + i * 70, h = 14 + (i % 2) * 10; for (let y = 0; y < h; y++) { const r = (1 - y / h) * 30; v.box(Math.round(cx - r), y - 1, -330, Math.round(cx + r), y, -310, P.slate); } }
    for (const x of [-60, -20, 20, 60]) { v.box(x, 0, 24, x + 1, 22, 25, P.brown); for (let a = 0; a < 6; a++) { const dx = Math.round(Math.cos(a) * 6), dz = Math.round(Math.sin(a) * 6); v.box(x + Math.min(0, dx), 21, 24 + Math.min(0, dz), x + Math.max(1, dx), 22, 25 + Math.max(0, dz), P.dgreen); } }
    s.add(v.build({ jit: .04 }));
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(600, 300), new THREE.MeshLambertMaterial({ color: 0x3a6a88 })); mar.rotation.x = -Math.PI / 2; mar.position.set(0, -.6, -190); s.add(mar);
    const sen = actor('senal_aviso', 1.2); s.add(sen); const pan = pantalla(14, 5, 200, 72); s.add(pan.m); rotular(pan, ['80 L/M²'], '#181425', '#fee761', 44);
    const pars = [0, 1, 2].map(() => { const m = actor('paraguas', 1); s.add(m); return m; });
    const R = new Bloques(900, true), Ch = new Bloques(60, true), W = new Bloques(20), Nb = new Bloques(200), c = cam(46); s.add(R.im, Ch.im, W.im, Nb.im);
    const nubes = (t) => { Nb.ini(); for (let k = 0; k < 4; k++) nubarron(Nb, -90 + k * 60 + Math.sin(t * .2 + k) * 4, 82, -70, 20, P.slate, k); Nb.fin(); };
    const gente = (t, k) => { W.ini(); pars.forEach((m, i) => { const x = -16 + i * 13 + Math.sin(t * .5 + i * 2) * 4, z = 24 + i * 5; persona(W, x, Math.abs(Math.sin(t * 8 + i)) * .3, z, [P.navy, P.crimson, P.dgreen][i], { s: 1.2 }); m.scale.setScalar(.75); m.position.set(x, 10.5, z); m.rotation.set(Math.sin(t * 3 + i) * .1, 0, .15); }); W.fin(); };
    const charcos = (k, t) => { Ch.ini(); for (let i = 0; i < 40; i++) { const r = (t * 1.5 + hsh(i, 1, 1)) % 1; Ch.pon(-70 + hsh(i, 2, 2) * 140, .15, 34 + hsh(i, 3, 3) * 50, 1 + r * 3 * k, .1, 1 + r * 3 * k, 0xb0c8e0); } Ch.fin(); };
    const lluvia = (t, k) => { R.ini(); llueve(R, -80, 80, -40, 90, 0, 80, t, 880 * k | 0, 0xb8d0f0, 70); R.fin(); };
    const senal = (k) => { sen.visible = pan.m.visible = k > 0; sen.position.set(14, lerp(-14, 13, ss(k)), 12); pan.m.position.set(14, lerp(-6, 34, ss(k)), 13.5); };
    return { s, c, upd(t) { nubes(t); gente(t, 1); charcos(1, t); lluvia(t, 1); senal(1); mira(c, [0, 26, 140], [2, 14, 18], .1); },
      acc: {
        aviso(lt, dur, t) { lluvia(t, lerp(.4, 1, qd(lt, dur))); senal(qd(lt - .3, .8)); const q = qd(lt, dur); mira(c, [lerp(-16, 4, q), lerp(28, 24, q), lerp(160, 135, q)], [4, 14, 18], .1); },
        pregunta(lt, dur, t) { senal(1); Ch.ini(); for (let i = 0; i < 40; i++) { const r = (t * 1.5 + hsh(i, 1, 1)) % 1; Ch.pon(-70 + hsh(i, 2, 2) * 140, .15, 34 + hsh(i, 3, 3) * 50, 2 + r * 4, .1, 2 + r * 4, 0xb0c8e0); } Ch.fin(); const q = qd(lt, dur); mira(c, [lerp(4, -6, q), lerp(24, 40, q), lerp(135, 125, q)], [0, 10, 26], .1); },
      } };
  },
  // —— 80 litros 2: un metro cuadrado de suelo; un litro lo cubre con un milímetro y ochenta litros, con ocho centímetros ——
  metro_lluvia: () => {
    const s = new THREE.Scene(); s.background = cielo([0x5a6478, 0x8a94a8, 0xb0b8c8]); s.fog = new THREE.Fog(0xa0a8b8, 160, 360);
    luces(s, { cielo: 0xd0d8e8, suelo: 0x606878, amb: 1.5, sol: 0xffffff, int: 1.1, dir: [-40, 90, 80], sombra: 80 });
    const v = new Vox(); v.box(-90, -2, -90, 90, 0, 140, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.slate : P.steel); s.add(v.build({ jit: .03 }));
    const cub = actor('cubeta_metro', 1); s.add(cub);
    const lado1 = pantalla(10, 4, 140, 56), lado2 = pantalla(10, 4, 140, 56); lado1.m.position.set(0, 1.2, 25); lado1.m.rotation.x = -.9; lado2.m.position.set(-27, 1.2, 0); lado2.m.rotation.set(-Math.PI / 2, 0, Math.PI / 2); s.add(lado1.m, lado2.m);
    rotular(lado1, ['1 M'], '#181425', '#fee761', 40); rotular(lado2, ['1 M'], '#181425', '#fee761', 40);
    const reg = pantalla(5, 24, 60, 288); reg.m.position.set(23.5, 12, 18); s.add(reg.m);
    { const g = reg.g; g.fillStyle = '#fee761'; g.fillRect(0, 0, 60, 288); g.fillStyle = '#181425'; g.font = 'bold 18px monospace'; for (let i = 0; i <= 10; i++) { const y = 288 - i * 26 - 10; g.fillRect(0, y, i % 5 ? 18 : 32, 3); if (i % 2 === 0) g.fillText(i + '', 36, y + 6); } reg.tex.needsUpdate = true; }
    const lab = pantalla(18, 6, 260, 84); s.add(lab.m);
    const Bo = new Bloques(80), A = new Bloques(20, true), R = new Bloques(500, true), Ma = new Bloques(40), Bd = new Bloques(80, true), c = cam(46); s.add(Bo.im, A.im, R.im, Ma.im, Bd.im);
    const CM = 2.4;   // unidades por centímetro (1 m = 40 unidades)
    const agua = (cm) => { A.ini(); if (cm > .02) { const h = cm * CM * .1 * 10 / 10; A.pon(0, h / 2 + .02, 0, 40, Math.max(.12, h), 40, 0x3a90e0); A.pon(0, h + .05, 0, 40, .1, 40, 0x8ad0ff); } A.fin(); };
    const borde = (k) => { Bd.ini(); const n = Math.floor(160 * k); for (let i = 0; i < n; i++) { const lado = i / 40 | 0, u = (i % 40) - 20 + .5; const [x, z] = [[u, 21.5], [21.5, -u], [-u, -21.5], [-21.5, u]][lado]; Bd.pon(x, 6.6, z, 1.1, .5, 1.1, P.yellow); } Bd.fin(); };
    const botella = (k, t) => { Bo.ini(); if (k > 0) { const x = -4, y = lerp(40, 22, ss(clamp(k * 2, 0, 1))), inc = clamp(k * 3 - .5, 0, 1); for (let j = 0; j < 12; j++) Bo.pon(x + j * inc * .6, y + j * (1 - inc * .5), 0, 4, 1, 4, j > 9 ? P.white : 0x9ad0f0);
        if (inc > .5) for (let i = 0; i < 20; i++) { const u = (t * 2 + i / 20) % 1; Bo.pon(x + 7 + Math.sin(i) * .4, lerp(y + 6, 1, u), 0, .6, .8, .6, 0x8ad0ff); } } Bo.fin(); };
    const lluvia = (t, k) => { R.ini(); if (k > 0) llueve(R, -20, 20, -20, 20, 0, 70, t, 480 * k | 0, 0xb8d8ff, 60); R.fin(); };
    const mano = (k) => { Ma.ini(); if (k > 0) { const x = 24, y = 1, z = 26; for (let f = 0; f < 4; f++) Ma.pon(x + 2.2, y + 1.8 + f * 4.6, z + lerp(10, 0, ss(k)), 6, 4.2, 3, P.skin); Ma.pon(x - 2.4, y + 10, z + lerp(10, 0, ss(k)), 5, 18, 3.2, P.skin); } Ma.fin(); };
    const rot = (l, col, x, y, z) => { lab.m.visible = !!l; if (l) { rotular(lab, [l], '#181425', col, 46); lab.m.position.set(x, y, z); } };
    return { s, c, upd(t) { agua(0); borde(1); botella(0, t); lluvia(t, 0); mano(0); rot(null); mira(c, [-40, 70, 110], [0, 8, 0], .1); },
      acc: {
        cuadrado(lt, dur, t) { borde(qd(lt, dur * .8)); lado1.m.visible = lado2.m.visible = lt > dur * .5; const q = qd(lt, dur); mira(c, [lerp(-10, -40, q), lerp(130, 70, q), lerp(60, 110, q)], [0, 6, 0], .1); },
        milimetro(lt, dur, t) { borde(1); botella(clamp(lt / (dur * .8), 0, 1), t); agua(lerp(0, .1, qd(lt - dur * .4, dur * .5))); rot('1 L = 1 MM', '#fee761', 0, 30, -8); const q = qd(lt, dur); mira(c, [lerp(-40, -26, q), lerp(70, 50, q), lerp(110, 100, q)], [0, 12, 0], .1); },
        palmo(lt, dur, t) { borde(1); lluvia(t, 1); const k = qd(lt, dur * .75); agua(8 * k); mano(qd(lt - dur * .5, dur * .4)); rot(null); const q = qd(lt, dur); mira(c, [lerp(-26, 4, q), lerp(50, 30, q), lerp(100, 96, q)], [lerp(0, 14, q), 8, 10], .1); },
      } };
  },
  // —— 80 litros 3: el mapa de la costa con el aviso amarillo; en Oliva, la columna del récord (817 l/m²) junto a la de 80 ——
  columna_oliva: () => {
    const s = new THREE.Scene(); s.background = cielo([0x4a78b8, 0x8ab8e0, 0xd0e4f0]); s.fog = new THREE.Fog(0xb0c8e0, 220, 460);
    luces(s, { cielo: 0xffffff, suelo: 0x607080, amb: 1.4, sol: 0xfff4e0, int: 1.3, dir: [-40, 100, 80], sombra: 140 });
    const costa = (z) => 8 + Math.sin(z * .05) * 6 + (z > 24 && z < 44 ? 14 * Math.sin((z - 24) / 20 * Math.PI) : 0);   // z hacia el sur; la Nao sale al mar
    const v = new Vox(); for (let x = -170; x < 110; x += 2) for (let z = -110; z < 130; z += 2) { const tierra = x < costa(z); if (x < -90 && tierra) { v.box(x, -2, z, x + 2, 1, z + 2, P.tan); continue; } v.box(x, -2, z, x + 2, tierra ? 1 + (x < -30 ? Math.round(hsh(x >> 3, 1, z >> 3) * 3) : 0) : 0, z + 2, tierra ? (x < -30 ? P.tan : P.sand) : P.blue); }
    s.add(v.build({ jit: .04 }));
    const Z = new Bloques(400, true), C = new Bloques(260), W = new Bloques(20), Rr = new Bloques(400, true), c = cam(46); s.add(Z.im, C.im, W.im, Rr.im);
    const tVal = pantalla(26, 6, 320, 74), tAli = pantalla(26, 6, 320, 74), tOli = pantalla(16, 5, 200, 64), tRec = pantalla(18, 6, 240, 76);
    tVal.m.position.set(-18, 8, -30); tAli.m.position.set(-18, 8, 58); [tVal, tAli].forEach(p => { p.m.rotation.x = -.8; s.add(p.m); }); s.add(tOli.m, tRec.m);
    rotular(tVal, ['VALENCIA'], '#ffffff', '#124e89', 50); rotular(tAli, ['ALICANTE'], '#ffffff', '#124e89', 50); rotular(tOli, ['OLIVA'], '#181425', '#ffffff', 44);
    const zonas = (k, t) => { Z.ini(); for (let z = -20; z < 50; z += 2) { const x1 = costa(z); for (let x = x1 - 16; x < x1; x += 2) { const p = (t * 2 + z * .05) % 1; Z.pon(x + 1, 2.4, z + 1, 2, .4, 2, (p < .5 || k < 1) ? P.yellow : P.amber); } } Z.fin(); Z.im.visible = k > 0; };
    const OX = -2, OZ = 14;
    const cols = (k1, k2) => { C.ini(); const s1 = 1.4; const h1 = 1.3 * k1, h2 = 13.3 * k2; if (h1 > .05) C.pon(OX - 4, 1 + h1 / 2, OZ + 10, 5, h1, 5, 0x3a90e0); if (h2 > .05) { C.pon(OX + 4, 1 + h2 / 2, OZ + 10, 5, h2, 5, 0x3a90e0); C.pon(OX + 4, 1 + h2, OZ + 10, 5.2, .3, 5.2, 0x8ad0ff); } C.fin(); tVal.m.visible = tAli.m.visible = k2 <= 0;
      W.ini(); if (k2 > 0) persona(W, OX - 13, 1, OZ + 10, P.crimson, { s: 2.5, pelo: P.ink }); W.fin(); };
    const rec = (txt, x, y, z) => { tRec.m.visible = !!txt; if (txt) { rotular(tRec, [txt], '#ffffff', '#124e89', 48); tRec.m.position.set(x, y, z); } };
    const lluvia = (t, k) => { Rr.ini(); if (k > 0) llueve(Rr, -40, 30, -20, 50, 2, 60, t, 380 * k | 0, 0xd0e4ff, 60); Rr.fin(); };
    return { s, c, upd(t) { zonas(1, t); cols(0, 0); rec(null); tOli.m.position.set(OX - 4, 30, OZ + 2); lluvia(t, 0); mira(c, [-20, 150, 120], [-10, 0, 14], .1); },
      acc: {
        mapa(lt, dur, t) { zonas(qd(lt, .6) > .99 ? 1 : 0, t); lluvia(t, 1); tOli.m.visible = false; const q = qd(lt, dur); mira(c, [lerp(-30, -20, q), lerp(200, 180, q), lerp(170, 140, q)], [-6, 0, 14], .1); },
        oliva(lt, dur, t) { zonas(0, t); tOli.m.visible = true; const k = qd(lt - .4, dur * .7); cols(1, k); rec(null); const q = qd(lt, dur * .7); mira(c, [lerp(-20, OX - 16, q), lerp(150, 24, q), lerp(120, OZ + 90, q)], [OX - 4, lerp(0, 12, q), OZ + 10], .1); },
        final(lt, dur, t) { zonas(0, t); cols(1, 1); rec('817 L', OX + 4, 19, OZ + 11); const q = qd(lt, dur); mira(c, [lerp(OX - 16, OX - 30, q), lerp(24, 50, q), lerp(OZ + 90, OZ + 130, q)], [OX - 4, 12, OZ + 10], .1); },
      } };
  },
  // —— F1 1: una recta con grada en estadio; el monoplaza plateado cruza la meta y llega el título ——
  curva_mexico: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a78d0, 0x70b0e8, 0xf0e0c0]); s.fog = new THREE.Fog(0xc0d8f0, 220, 460);
    luces(s, { cielo: 0xffffff, suelo: 0x506040, amb: 1.3, sol: 0xfff0d0, int: 1.6, dir: [-50, 110, 70], sombra: 150 });
    const v = new Vox(); v.box(-160, -2, -120, 160, 0, 200, (x, y, z) => z > -14 && z < 14 ? (z === -13 || z === 13 ? ((x >> 2) & 1 ? P.red : P.white) : P.dslate) : (hsh(x >> 2, 4, z >> 2) > .5 ? P.green : P.lime));
    for (let z = -12; z < 12; z++) v.set(40, 0, z, ((z >> 1) & 1) ? P.ink : P.white), v.set(41, 0, z, ((z >> 1) & 1) ? P.white : P.ink);
    for (let r = 0; r < 14; r++) v.box(-150, r * 3, -44 - r * 4, 150, r * 3 + 3, -40 - r * 4, (x, y, z) => hsh(x, y, z) > .5 ? [P.red, P.white, P.green, P.navy, P.amber][(x * 7 + r) % 5 & 7 % 5] : P.slate);
    v.box(36, 0, -20, 38, 26, -18, P.steel); v.box(36, 0, 18, 38, 26, 20, P.steel); v.box(36, 26, -20, 38, 30, 20, P.ink); s.add(v.build({ jit: .04 }));
    const cartel = pantalla(30, 4, 360, 48); cartel.m.position.set(37, 28, 21); cartel.m.rotation.y = Math.PI / 2; rotular(cartel, ['META'], '#ffffff', '#181425', 36); s.add(cartel.m);
    const autos = [[P.navy, P.red], [P.orange, P.ink], [P.silver, P.cyan]].map(([a, b]) => { const w = mono26(a, b); s.add(w); return w; });
    const F = new Bloques(300, true), K = new Bloques(120, true), c = cam(46); s.add(F.im, K.im);
    const correr = (x0, t) => autos.forEach((a, i) => { a.position.set(x0 - i * 22, 1, [-5, 5, 0][i]); a.rotation.set(0, 0, 0); a.scale.setScalar(1.15); });
    const fiesta = (t, k) => { F.ini(); if (k > 0) { fuegos(F, t, -60, 60, 50, 80, -60, [P.yellow, P.cyan, P.white, P.red], 6); for (let i = 0; i < 160 * k; i++) { const u = (t * .35 + hsh(i, 1, 1)) % 1; F.pon(-50 + hsh(i, 2, 2) * 100, 60 - u * 60, -20 + hsh(i, 3, 3) * 40, 1, 1, .3, [P.yellow, P.cyan, P.white, P.red][i % 4]); } } F.fin(); };
    return { s, c, upd(t) { correr(-20, t); fiesta(t, 0); K.ini(); K.fin(); mira(c, [-30, 30, 110], [10, 10, 0], .1); },
      acc: {
        campeon(lt, dur, t) { const x = lerp(-10, 90, lt / dur); correr(x, t); fiesta(t, lt > dur * .55 ? 1 : 0); mira(c, [x - 30, 22, 80], [x - 14, 6, 0], .1); },
        pregunta(lt, dur, t) { correr(200, t); fiesta(t, 1); K.ini(); interrB(K, 40, 34, 0, 1.1, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(20, 30, q), lerp(30, 36, q), lerp(120, 110, q)], [40, 26, 0], .1); },
        titulo(lt, dur, t) { const x = lerp(-20, 120, clamp(lt / (dur * .8), 0, 1)); correr(x, t); const k = x - 44 > 36 ? 1 : 0; fiesta(t, k); const cx = Math.min(x - 44, 40); mira(c, [cx - 20, 22, 84], [cx, 8, 0], .1); },
      } };
  },
  // —— F1 2: la sala de récords; tres columnas de años con un casco encima: 20 (2026), 23 (2010) y 24 (2005) ——
  edades_f1: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x14121e); s.fog = new THREE.Fog(0x14121e, 200, 420);
    luces(s, { cielo: 0xa0a0d0, suelo: 0x302840, amb: 1.2, sol: 0xfff0e0, int: 1.5, dir: [20, 110, 90], sombra: 120 });
    const v = new Vox(); v.box(-90, -2, -60, 90, 0, 120, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.ink : P.night); v.box(-90, 0, -62, 90, 80, -60, (x, y) => y % 12 === 0 ? P.dslate : P.night);
    for (let x = -80; x < 90; x += 20) v.box(x, 0, -60, x + 2, 80, -58, P.dslate); s.add(v.build({ jit: .03 }));
    const XS = [-17, 0, 17], ED = [20, 23, 24], AN = ['2026', '2010', '2005'], CH = ['casco_plata', 'casco_azul', 'casco_oro'];
    const cascos = CH.map(n => { const m = actor(n, 1.1); s.add(m); return m; });
    const labs = XS.map((x, i) => { const p = pantalla(14, 5, 170, 60); p.m.position.set(x, 3, 9); s.add(p.m); rotular(p, [AN[i]], '#ffffff', i ? '#3a4466' : '#a22633', 44); return p; });
    const nums = XS.map(() => { const p = pantalla(10, 5, 120, 60); s.add(p.m); return p; });
    const C = new Bloques(120), Cn = new Bloques(6, true), c = cam(46); s.add(C.im, Cn.im);
    const cols = (ks, t) => { C.ini(); ks.forEach((k, i) => { const n = ED[i] * k; for (let j = 1; j <= Math.floor(n); j++) C.pon(XS[i], j * 1.4, 0, 6.5, .3, 6.5, i === 0 ? P.cyan : P.steel); C.pon(XS[i], n * .7, 0, 6, n * 1.4, 6, i === 0 ? P.navy : P.dslate); const y = n * 1.4 + 6; cascos[i].visible = k > .02; cascos[i].position.set(XS[i], y + (i === 0 ? Math.abs(Math.sin(t * 3)) * .8 : 0), 0); cascos[i].rotation.y = .5 + Math.sin(t + i) * .3;
      nums[i].m.visible = k > .02; nums[i].m.position.set(XS[i], y + 10, 2); rotular(nums[i], [Math.round(ED[i] * k) + ''], '#181425', i === 0 ? '#fee761' : '#c0cbdc', 46); }); C.fin(); };
    const foco = (i) => { Cn.ini(); if (i >= 0) Cn.pon(XS[i], .1, 0, 12, .2, 12, P.yellow); Cn.fin(); };
    return { s, c, upd(t) { cols([1, 1, 1], t); foco(-1); mira(c, [0, 34, 160], [0, 22, 0], .06); },
      acc: {
        vettel(lt, dur, t) { cols([1, qd(lt, dur * .7), 0], t); foco(1); const q = qd(lt, dur); mira(c, [lerp(-14, 4, q), lerp(30, 34, q), lerp(150, 160, q)], [lerp(-6, 0, q), 22, 0], .06); },
        alonso(lt, dur, t) { cols([1, 1, qd(lt, dur * .7)], t); foco(2); const q = qd(lt, dur); mira(c, [lerp(4, 10, q), lerp(34, 36, q), lerp(160, 170, q)], [lerp(0, 6, q), 22, 0], .06); },
      } };
  },
  // —— F1 3: el circuito al atardecer junto al puerto; dos barras de puntos (+101) y, en sepia, un monoplaza rojo de 1953 ——
  abudabi_ascari: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x40285a); s.background = fondo; s.fog = new THREE.Fog(0x40285a, 200, 440);
    const dl = luces(s, { cielo: 0xffc0a0, suelo: 0x403050, amb: 1.3, sol: 0xffb080, int: 1.4, dir: [60, 60, 80], sombra: 140 });
    const v = new Vox(); v.box(-160, -2, -140, 160, 0, 200, (x, y, z) => z > -12 && z < 12 ? (z === -11 || z === 11 ? ((x >> 2) & 1 ? P.red : P.white) : P.dslate) : (z < -40 ? 0x2a4a78 : P.sand));
    v.box(-40, 0, -34, 40, 6, -26, P.white); for (let x = -40; x < 40; x += 2) { const h = 26 + Math.round(Math.sin((x + 40) / 80 * Math.PI) * 12); v.box(x, 6, -34, x + 2, h, -26, (xx, y) => y % 4 === 0 ? 0x8ad0ff : P.white); }
    for (let i = 0; i < 6; i++) v.box(-100 + i * 36, 0, -60, -96 + i * 36, 4, -48, P.white), v.box(-99 + i * 36, 4, -55, -98 + i * 36, 24, -54, P.silver);
    s.add(v.build({ jit: .04 }));
    const viejo = actor('coche_1953', .9); s.add(viejo); const nuevo = mono26(P.silver, P.cyan); nuevo.scale.setScalar(1.2); s.add(nuevo);
    const pA = pantalla(14, 5, 170, 60), pB = pantalla(14, 5, 170, 60), pD = pantalla(18, 6, 220, 72), pY = pantalla(20, 7, 240, 84); [pA, pB, pD, pY].forEach(p => s.add(p.m));
    const B = new Bloques(200), c = cam(46); s.add(B.im);
    const sepia = (k) => { fondo.copy(colLerp(0x40285a, 0x8a6a40, k)); s.fog.color.copy(fondo); dl.color.copy(colLerp(0xffb080, 0xffe0b0, k)); };
    const barras = (k, t) => { B.ini(); const ka = clamp(k * 1.3, 0, 1), kb = clamp(k * 1.3, 0, 1) * 341 / 442; B.pon(-12, 44.2 * .8 * ka / 2, 30, 10, Math.max(.1, 44.2 * .8 * ka), 6, P.cyan); B.pon(12, 44.2 * .8 * kb / 2, 30, 10, Math.max(.1, 44.2 * .8 * kb), 6, P.navy);
      const show = k > .02; pA.m.visible = pB.m.visible = show; pA.m.position.set(-12, 44.2 * .8 * ka + 4, 33.5); pB.m.position.set(12, 44.2 * .8 * kb + 4, 33.5); rotular(pA, [Math.round(442 * ka) + ''], '#181425', '#fee761', 44); rotular(pB, [Math.round(442 * kb) + ''], '#ffffff', '#3a4466', 44);
      pD.m.visible = k > .85; if (pD.m.visible) { pD.m.position.set(12, 44.2 * .8 + 6, 33.5); rotular(pD, ['+101'], '#181425', '#63c74d', 56); B.pon(12, (341 / 442 * 44.2 * .8 + 44.2 * .8) / 2, 30, 10.2, 44.2 * .8 * 101 / 442, 6.2, P.lime); pB.m.position.y = 341 / 442 * 44.2 * .8 + 4; } B.fin(); };
    return { s, c, upd(t) { sepia(0); barras(1, t); viejo.visible = false; pY.m.visible = false; nuevo.position.set(-200, 1, 0); mira(c, [0, 30, 150], [0, 20, 20], .08); },
      acc: {
        ventaja(lt, dur, t) { barras(qd(lt, dur * .8), t); nuevo.position.set(lerp(-90, 90, lt / dur), 1, 0); const q = qd(lt, dur); mira(c, [lerp(-20, 0, q), lerp(28, 30, q), lerp(140, 150, q)], [0, 20, 20], .08); },
        ascari(lt, dur, t) { const k = qd(lt, .8); sepia(k); barras(0, t); B.ini(); B.fin(); pA.m.visible = pB.m.visible = pD.m.visible = false; viejo.visible = true; viejo.position.set(lerp(-50, 50, lt / dur), 5, 0); viejo.rotation.y = 0;
          pY.m.visible = lt > dur * .4; pY.m.position.set(0, 26, -20); rotular(pY, ['1953'], '#3e2731', '#ead4aa', 64); const q = qd(lt, dur); mira(c, [lerp(-20, 20, q), lerp(20, 24, q), lerp(110, 116, q)], [lerp(-14, 14, q), 12, 0], .1); },
        final(lt, dur, t) { sepia(1 - qd(lt, dur * .6)); viejo.visible = true; viejo.position.set(16, 5, 4); nuevo.position.set(-14, 1, -4); pY.m.visible = false; barras(0, t); B.ini(); B.fin(); pA.m.visible = pB.m.visible = pD.m.visible = false;
          const q = qd(lt, dur); mira(c, [0, lerp(24, 40, q), lerp(110, 140, q)], [2, 10, 0], .1); },
      } };
  },
});

// ======== 08/12/2026: el festivo del 8 de diciembre, los aviones desviados por la tormenta y la hora de estreno de una serie ========
// celdas del mapa de España por comunidades (gx, gz: lon/lat → mundo); devuelve [x, z, región, borde]
function celdasCCAA(gx, gz) { const CEL = [], reg = {};
  for (let x = -22; x <= 22; x++) for (let z = -13; z <= 16; z++) { const lon = x / 3 - 3, lat = 40.2 - z / 3; if (enPol(lon, lat, ESP) && !enPol(lon, lat, POR)) reg[`${x},${z}`] = ccaaDe(lon, lat); }
  for (const k in reg) { const [x, z] = k.split(',').map(Number), r = reg[k]; const borde = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => reg[`${x + a},${z + b}`] && reg[`${x + a},${z + b}`] !== r); CEL.push([x, z, r, borde]); }
  ISLAS.forEach(([lo, la, rr], i) => { const can = i < 7, cx = can ? (lo + 18.3) * 3 - 21 : gx(lo), cz = can ? (29.4 - la) * 3 + 14 : gz(la), r = Math.max(1, rr * .75);
    for (let x = Math.floor(cx - r); x <= cx + r; x++) for (let z = Math.floor(cz - r); z <= cz + r; z++) if (Math.hypot(x - cx, z - cz) <= r) CEL.push([x, z, can ? 'cnr' : 'bal', false]); });
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) CEL.push([Math.round(gx(-2.94)) + a, Math.round(gz(35.29)) + b, 'mel', false]);
  CEL.push([Math.round(gx(-5.32)), Math.round(gz(35.89)), 'ceu', false]); return CEL; }
// candado de bloques (cuerpo + asa) en un plano vertical
function candadoB(B, x, y, z, s, col, abre = 0) { B.pon(x, y, z, 8 * s, 7 * s, 3 * s, col); B.pon(x, y + .5 * s, z + 1.6 * s, 1.4 * s, 2.4 * s, .3 * s, P.ink);
  const ay = y + 3.5 * s + abre * 3 * s; B.pon(x - 2.8 * s, ay + 2.2 * s, z, 1.3 * s, 4.4 * s, 1.3 * s, P.silver); B.pon(x + 2.8 * s, ay + 2.2 * s - abre * 2 * s, z, 1.3 * s, 4.4 * s, 1.3 * s, P.silver); B.pon(x, ay + 4.4 * s, z, 6.9 * s, 1.3 * s, 1.3 * s, P.silver); }
// hoja de taco: mes arriba, número grande, línea abajo
function hojaTaco(P2, mes, num, pie, colNum = '#a22633') { const k = mes + num + pie + colNum; if (P2._k === k) return; P2._k = k; const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height;
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#a22633'; g.fillRect(0, 0, W2, H2 * .22); g.fillStyle = '#ffffff'; g.font = `bold ${Math.round(H2 * .14)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(mes, W2 / 2, H2 * .11);
  g.fillStyle = colNum; g.font = `bold ${Math.round(H2 * .5)}px monospace`; g.fillText(num, W2 / 2, H2 * .54); g.fillStyle = '#181425'; g.font = `bold ${Math.round(H2 * .12)}px monospace`; g.fillText(pie, W2 / 2, H2 * .88); tex.needsUpdate = true; }

Object.assign(FAB, {
  // —— festivo: tienda con persiana (la persiana la baja la escena) y una bula enrollada con sello de cera ——
  persiana_tienda: () => { const v = new Vox(); v.box(-7, 0, -3, 7, 19, 0, (x, y) => y >= 16 ? P.white : (x === -7 || x === 6 ? P.tan : P.sand));
    v.box(-5, 0, 0, 5, 11, 1, (x, y) => y < 1 ? P.slate : (hsh(x, y, 4) > .7 ? P.yellow : P.dslate)); v.box(-6, 11, 0, 6, 12, 2, P.steel);
    for (let x = -7; x < 7; x++) for (let k = 0; k < 3; k++) v.set(x, 14 - k, 1 + k, ((x + 7) >> 1) & 1 ? P.red : P.white);
    v.box(-7, 19, -3, 7, 20, 1, P.white); v.box(-4, 0, 1, -2, 1, 2, P.dgreen); v.box(2, 0, 1, 4, 1, 2, P.dgreen);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
  bula_sello: () => { const v = new Vox(); v.box(-9, -12, 0, 10, 12, 1, (x, y) => (y % 3 === 0 && y < 10 && y > -7 && x > -7 && x < 8 && hsh(x, y, 1) > .25) ? P.umber : (hsh(x, y, 2) > .85 ? P.tan : P.sand));
    for (const y0 of [12, -13]) for (let x = -10; x < 11; x++) for (let a = 0; a < 10; a++) v.set(x, y0 + Math.round(Math.sin(a / 10 * 6.283) * 1.6), Math.round(Math.cos(a / 10 * 6.283) * 1.6), x === -10 || x === 10 ? P.brown : P.tan);
    v.box(0, -19, 1, 1, -12, 2, P.crimson); v.box(-2, -20, 1, 0, -14, 2, P.crimson);
    for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (x * x + y * y <= 17) { v.set(x, -19 + y, 2, P.red); if (x * x + y * y <= 6) v.set(x, -19 + y, 3, P.crimson); }
    const w = new THREE.Group(); w.add(v.build({ jit: .03, centrar: true })); return w; },
});

Object.assign(FABE, {
  // —— Festivo 1: una plaza el martes 8 por la mañana; las tiendas bajan la persiana y en la fachada, la hoja del 8 en rojo ——
  plaza_festivo: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a78c8, 0x8ab8e8, 0xf0e0c8]); s.fog = new THREE.Fog(0xc8d8ec, 200, 420);
    luces(s, { cielo: 0xffffff, suelo: 0x706050, amb: 1.35, sol: 0xfff0d8, int: 1.4, dir: [-50, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-110, -2, -70, 110, 0, 200, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.tan : P.sand);
    v.box(-44, 0, -46, 44, 62, -34, (x, y, z) => (z === -35 && y > 22 && y % 9 > 2 && y % 9 < 7 && ((x + 44) % 9) > 2 && ((x + 44) % 9) < 7) ? (hsh(x, y, 3) > .5 ? P.navy : P.dslate) : (y > 60 ? P.white : P.brown));
    for (let y = 30; y < 60; y += 9) v.box(-44, y - 1, -34, 44, y, -32, P.white);
    for (const x0 of [-110, 50]) v.box(x0, 0, -60, x0 + 60, 50, -40, (x, y) => y % 8 < 2 ? P.white : P.sand);
    s.add(v.build({ jit: .04 }));
    const XS = [-15, 0, 15]; XS.forEach(x => { const m = actor('persiana_tienda', 1); m.position.set(x, 0, -31); s.add(m); });
    const cal = pantalla(14, 15, 168, 180); cal.m.position.set(0, 47, -31.5); s.add(cal.m); hojaTaco(cal, 'DICIEMBRE', '8', 'MARTES');
    const S = new Bloques(60), W = new Bloques(40), L = new Bloques(80, true), K = new Bloques(40, true), Fe = new Bloques(4), c = cam(46); s.add(S.im, W.im, L.im, K.im, Fe.im);
    const fes = XS.map(() => { const p = pantalla(8, 2.4, 160, 48); s.add(p.m); rotular(p, ['FESTIVO'], '#ffffff', '#a22633', 32); return p; });
    const cierra = (k) => { S.ini(); XS.forEach((x, i) => { const kk = clamp(k * 1.5 - i * .25, 0, 1), h = 11 * kk; for (let y = 0; y < h; y++) S.pon(x, 11 - y - .45, 1.6, 10.4, .85, .5, y % 2 ? P.silver : P.steel); fes[i].m.visible = kk > .97; fes[i].m.position.set(x, 6, 2); }); S.fin(); };
    const luz = (t) => { L.ini(); for (let i = 0; i < 44; i++) { const x = -42 + i * 2, y = 26 - Math.sin(i / 43 * Math.PI) * 4; const on = ((i + Math.floor(t * 3)) % 3) === 0; L.pon(x, y, -22, .9, .9, .9, on ? P.yellow : [P.red, P.lime, P.cyan][i % 3]); } L.fin(); };
    const gente = (t, k) => { W.ini(); for (let i = 0; i < 5; i++) { const x = ((i * 23 + t * (2 + i % 2) * (i % 2 ? 1 : -1)) % 80 + 80) % 80 - 40, z = -8 + i * 5; persona(W, x, 0, z, [P.navy, P.crimson, P.dgreen, P.plum, P.orange][i], { s: 1.3, pelo: [P.ink, P.dbrown, P.brown][i % 3] }); } W.fin(); };
    return { s, c, upd(t) { cierra(1); luz(t); gente(t); K.ini(); K.fin(); mira(c, [0, 22, 120], [0, 24, -31], .12); },
      acc: {
        cerrado(lt, dur, t) { cal.m.visible = false; cierra(qd(lt - .2, dur * .8)); luz(t); gente(t); K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [lerp(-12, 0, q), lerp(20, 22, q), lerp(135, 120, q)], [0, 24, -31], .12); },
        pregunta(lt, dur, t) { cal.m.visible = true; cierra(1); luz(t); gente(t); K.ini(); if (lt > dur * .2) interrB(K, 13, 44, -30, 1.4, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(0, 4, q), lerp(22, 40, q), lerp(120, 70, q)], [lerp(0, 4, q), lerp(24, 44, q), -31], lerp(.12, .06, q)); },
      } };
  },
  // —— Festivo 2: la rueda de los doce meses; una luz sale del 8 de diciembre y cuenta nueve meses hasta el 8 de septiembre ——
  rueda_meses: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b1028, 0x1a2a58, 0x3a4a88]); s.fog = new THREE.Fog(0x1a2a58, 200, 420);
    luces(s, { cielo: 0xd0d8ff, suelo: 0x303050, amb: 1.4, sol: 0xfff0e0, int: 1.2, dir: [-20, 80, 100], sombra: 100 }); estrellas(s, 140, 260, 30);
    const v = new Vox(); v.box(-80, -2, -60, 80, 0, 160, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.night : P.dslate); v.box(-2, 0, -3, 2, 14, 1, P.steel); s.add(v.build({ jit: .03 }));
    const MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'], R = 13, CY = 28;
    const pos = (m) => { const a = (m + 1) / 12 * 6.2832; return [Math.sin(a) * R, CY + Math.cos(a) * R]; };
    const labs = MES.map((n, m) => { const p = pantalla(5.4, 2.6, 96, 46); const [x, y] = pos(m); p.m.position.set(x, y, 1.8); s.add(p.m); return p; });
    const cen = pantalla(8, 8, 128, 128); cen.m.position.set(0, CY, .6); s.add(cen.m);
    const B = new Bloques(40), G = new Bloques(30, true), c = cam(46); s.add(B.im, G.im);
    const pinta = (p, t) => { B.ini(); MES.forEach((n, m) => { const [x, y] = pos(m); const paso = ((m - 11) + 12) % 12; const pasado = paso > 0 && paso <= p + .001, fin = m === 8 && p >= 8.99, ini = m === 11;
        const col = fin ? (Math.sin(t * 8) > 0 ? P.lime : P.yellow) : ini ? P.red : pasado ? P.amber : P.slate; B.pon(x, y, 0, 5.6, 5.6, 3, col);
        rotular(labs[m], [n], fin || ini ? '#ffffff' : '#181425', fin ? '#3e8948' : ini ? '#a22633' : pasado ? '#feae34' : '#c0cbdc', 30); }); B.fin();
      G.ini(); const pp = Math.min(p, 9), m0 = 11 + pp, a = (m0 + 1) / 12 * 6.2832; const gx2 = Math.sin(a) * R, gy = CY + Math.cos(a) * R; G.pon(gx2, gy, 3, 2.4, 2.4, 2.4, P.yellow);
      for (let i = 1; i < 8; i++) { const a2 = (m0 + 1 - i * .06) / 12 * 6.2832; if (pp - i * .06 > 0) G.pon(Math.sin(a2) * R, CY + Math.cos(a2) * R, 3, 1.6 - i * .15, 1.6 - i * .15, 1.6 - i * .15, P.yellow); } G.fin();
      const n = Math.floor(Math.min(p, 9) + .001); rotular(cen, n > 0 ? [String(n), n === 1 ? 'MES' : 'MESES'] : ['8', 'DIC'], '#ffffff', n === 9 ? '#3e8948' : '#262b44', 40); };
    return { s, c, upd(t) { pinta(9, t); mira(c, [0, CY, 100], [0, CY, 0], .085); },
      acc: {
        nueve_meses(lt, dur, t) { pinta(9 * clamp((lt - .3) / (dur * .78), 0, 1), t); const q = qd(lt, dur); mira(c, [lerp(-14, 6, q), lerp(CY + 6, CY, q), lerp(92, 100, q)], [0, CY, 0], .085); },
      } };
  },
  // —— Festivo 3: maqueta de España por comunidades; las del lunes 7 suben en amarillo; el 6 cae en domingo y pasa al lunes; el 8, todo en rojo con candado ——
  mapa_lunes: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a1030, 0x3a2050, 0x6a3a60]); s.fog = new THREE.Fog(0x3a2050, 220, 440);
    luces(s, { cielo: 0xffe8d0, suelo: 0x402840, amb: 1.4, sol: 0xfff0d6, int: 1.6, dir: [-40, 100, 60], sombra: 70 });
    const gx = lon => (lon + 3) * 3, gz = lat => (40.2 - lat) * 3;
    const v = new Vox(); v.box(-34, -6, -22, 34, -1, 28, (x, y, z) => y === -2 ? (hsh(x >> 1, 0, z >> 1) > .8 ? P.blue : P.navy) : P.dbrown);
    for (const [x, z] of [[-32, -20], [31, -20], [-32, 26], [31, 26]]) v.box(x, -30, z, x + 2, -6, z + 2, P.umber); s.add(v.build({ jit: .04 }));
    const suelo = new Vox(); suelo.box(-120, -32, -80, 120, -30, 180, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.umber : P.dbrown); s.add(suelo.build({ jit: .03 }));
    const CEL = celdasCCAA(gx, gz), F7 = ['and', 'ara', 'ast', 'can', 'cyl', 'ext', 'mad', 'mur', 'rio', 'mel'];
    const marco = new Vox(); for (let x = -23; x <= -2; x++) for (let z = 11; z <= 21; z++) if (x === -23 || x === -2 || z === 11 || z === 21) marco.set(x, -1, z, P.white); s.add(marco.build({ jit: 0 }));
    const B = new Bloques(900), K = new Bloques(40), c = cam(46); s.add(B.im, K.im);
    const cal = pantalla(26, 22, 364, 308); cal.m.position.set(0, 20, -26); s.add(cal.m);
    const ord = {}; F7.forEach((r, i) => ord[r] = i);
    const pinta = (k7, k8, t) => { B.ini(); CEL.forEach(([x, z, r, borde]) => { const i = ord[r], a = i === undefined ? 0 : clamp(k7 * 11 - i, 0, 1), w = clamp(k8 * 1.6 - (x + 25) / 50 * .6, 0, 1);
        const h = 1.4 + ss(a) * 3 + w * 2.2; let col = hsh(x >> 1, 3, z >> 1) > .5 ? P.lime : P.green; if (a > .5) col = P.yellow; if (w > .5) col = P.red; if (borde) col = w > .5 ? P.crimson : a > .5 ? P.amber : P.dgreen;
        B.pon(x + .5, h / 2 - 1, z + .5, 1, h, 1, col); }); B.fin(); };
    const vista = (q, alto) => mira(c, [lerp(1, 3, q), lerp(96, 90, q) + alto, lerp(70, 64, q)], [2, alto * .6, 2], .1);
    return { s, c, upd(t) { pinta(1, 0, t); cal.m.visible = false; K.ini(); K.fin(); vista(0, 0); },
      acc: {
        lunes(lt, dur, t) { pinta(qd(lt, dur * .85), 0, t); cal.m.visible = false; K.ini(); K.fin(); vista(qd(lt, dur), 0); },
        domingo(lt, dur, t) { pinta(1, 0, t); const k = qd(lt, .7); cal.m.visible = true; cal.m.position.set(0, lerp(-10, 16, k), -18); cal.m.rotation.x = -.35;
          mesCal(cal, 2026, 11, lt > dur * .45 ? { 6: '#e43b44', 7: '#feae34' } : { 6: '#e43b44' }, { flecha: lt > dur * .45 ? [6, 7] : null }); K.ini(); K.fin();
          const q = qd(lt, dur); mira(c, [lerp(3, 0, q), lerp(90, 52, q), lerp(64, 78, q)], [0, lerp(0, 12, q), -10], .06); },
        fijo(lt, dur, t) { cal.m.visible = false; pinta(1, qd(lt, dur * .6), t); K.ini(); const k = qd(lt - dur * .4, dur * .4); if (k > 0) candadoB(K, 2, lerp(36, 10, ss(k)), 4, 1.6, P.amber, 0); K.fin();
          const q = qd(lt, dur); mira(c, [lerp(0, 2, q), lerp(80, 84, q), lerp(80, 78, q)], [2, 2, 2], .1); },
      } };
  },
  // —— Festivo 4: un salón con cortinas rojas; la bula de 1760 se desenrolla sobre la mesa a la luz de las velas ——
  sala_bula: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1a1018); s.fog = new THREE.Fog(0x1a1018, 160, 380);
    luces(s, { cielo: 0xffd8a8, suelo: 0x402020, amb: 1.25, sol: 0xffd8a0, int: 1.5, dir: [30, 80, 90], sombra: 90 });
    const v = new Vox(); v.box(-90, -2, -50, 90, 0, 150, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.dbrown : P.brown);
    v.box(-90, 0, -52, 90, 70, -50, (x, y) => y % 14 < 1 ? P.amber : P.crimson);
    for (let x = -60; x < 60; x += 20) v.box(x, 0, -50, x + 10, 66, -48, (xx, y) => (xx & 1) ? P.red : P.crimson);
    v.box(-22, 0, -10, 22, 12, 6, (x, y) => y > 10 ? P.dbrown : P.umber); v.box(-24, 12, -12, 24, 13, 8, P.brown);
    for (const x of [-18, 18]) { v.box(x - 1, 13, -6, x + 2, 15, -3, P.amber); v.box(x, 15, -5, x + 1, 21, -4, P.white); }
    s.add(v.build({ jit: .04 }));
    const bula = actor('bula_sello', 1.2); s.add(bula); const Fl = new Bloques(8, true), Sp = new Bloques(60, true), c = cam(46); s.add(Fl.im, Sp.im);
    const llamas = (t) => { Fl.ini(); for (const x of [-18, 18]) { const f = 1 + Math.sin(t * 13 + x) * .15; Fl.pon(x + .5, 22.3, -4.5, 1 * f, 2 * f, 1 * f, P.amber); Fl.pon(x + .5, 22.6, -4.5, .5, 1, .5, P.yellow); } Fl.fin(); };
    const abre = (k, t) => { bula.position.set(0, 13 + 20 * 1.2 * .5 * lerp(.15, 1, k) + 4, -2); bula.scale.set(1.2, 1.2 * lerp(.12, 1, ss(k)), 1.2); bula.rotation.x = -.12;
      Sp.ini(); if (k > .9) for (let i = 0; i < 40; i++) { const u = (t * .5 + hsh(i, 1, 1)) % 1; Sp.pon(-16 + hsh(i, 2, 2) * 32, 20 + u * 30, 2, .5, .5, .5, P.yellow); } Sp.fin(); };
    return { s, c, upd(t) { llamas(t); abre(1, t); mira(c, [0, 30, 92], [0, 26, 0], .02); },
      acc: {
        bula(lt, dur, t) { llamas(t); abre(qd(lt - .3, dur * .6), t); const q = qd(lt, dur); mira(c, [lerp(-10, 0, q), lerp(34, 30, q), lerp(80, 92, q)], [0, 26, 0], .02); },
        final(lt, dur, t) { llamas(t); abre(1, t); const q = qd(lt, dur); mira(c, [0, lerp(30, 44, q), lerp(92, 130, q)], [0, lerp(26, 30, q), 0], .06); },
      } };
  },
});

Object.assign(FAB, {
  // —— aviones y tormenta: avión de pasillo único genérico (morro hacia +x, compatible con pose) y manga de viento con 'tela' ——
  jet_medio: () => { const v = new Vox();
    for (let x = -22; x <= 22; x++) { const r = x > 15 ? Math.max(.8, 3 - (x - 15) * .32) : x < -14 ? Math.max(1.2, 3 - (-14 - x) * .22) : 3, yc = x < -14 ? (-14 - x) * .18 : 0;
      for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (y * y + z * z <= r * r + .6) { const win = Math.abs(z) >= 2 && y === 1 && x > -12 && x < 13 && (x & 1); const cab = x > 15 && x < 19 && y === 1; v.set(x, Math.round(y + yc), z, cab || win ? P.ink : (y < -1 ? P.navy : P.white)); } }
    for (let z = -20; z <= 20; z++) { const az = Math.abs(z), x0 = -2 - Math.round(az * .35), L = Math.max(3, 8 - Math.round(az * .22)); for (let x = x0; x < x0 + L; x++) v.set(x, -1, z, az > 18 ? P.yellow : P.silver); }
    for (const z of [-8, 8]) for (let x = -1; x <= 5; x++) for (let y = -1; y <= 1; y++) for (let k = -1; k <= 1; k++) if (y * y + k * k <= 2) v.set(x, -3 + y, z + k, x === 5 && !y && !k ? P.ink : P.steel);
    for (let y = 2; y <= 11; y++) { const x0 = -22 + Math.round((y - 2) * .3), x1 = -15 - Math.round((y - 2) * .25); for (let x = x0; x <= x1; x++) v.set(x, y, 0, y > 6 && y < 9 ? P.yellow : P.navy); }
    for (let z = -8; z <= 8; z++) for (let x = -22; x <= -18 - Math.round(Math.abs(z) * .2); x++) v.set(x, 3, z, P.silver);
    v.set(4, -1, -20, P.red); v.set(4, -1, 20, P.lime); v.luz(P.red, P.lime);
    const g = v.build({ jit: .03, centrar: true }); const w = new THREE.Group(); w.add(g); return w; },
  manga_viento: () => { const v = new Vox(); v.box(0, 0, 0, 1, 22, 1, P.silver); v.box(-1, 22, -1, 2, 23, 2, P.steel);
    const g = new THREE.Group(); g.add(v.build({ jit: .02 }));
    const t = new Vox(); for (let x = 0; x < 12; x++) { const r = 2.2 - x * .12; for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { const d = y * y + z * z; if (d <= r * r + .5 && d >= (r - 1) * (r - 1)) t.set(x, y, z, (x >> 2) & 1 ? P.white : P.orange); } }
    const tela = t.build({ jit: .02 }); tela.name = 'tela'; tela.position.set(1, 21, .5); g.add(tela); return g; },
  // —— serie en Navidad: tele plana, árbol de Navidad y sofá ——
  tele_plana: () => { const v = new Vox(); v.box(-17, 0, -1, 17, 20, 1, (x, y) => (x === -17 || x === 16 || y === 0 || y === 19) ? P.ink : P.night); v.box(-2, -4, -1, 2, 0, 0, P.ink); v.box(-7, -5, -3, 7, -4, 2, P.ink); v.set(15, 1, 1, P.red); v.luz(P.red);
    const w = new THREE.Group(); w.add(v.build({ jit: .02 })); return w; },
  arbol_navidad: () => { const v = new Vox(); v.box(-1, 0, -1, 2, 4, 2, P.dbrown);
    for (let y = 4; y < 30; y++) { const r = (30 - y) * .42 * (1 - ((y - 4) % 7) * .06); for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) if (x * x + z * z <= r * r) { const b = hsh(x, y, z); v.set(x, y, z, x * x + z * z > (r - 1.4) * (r - 1.4) && b > .9 ? [P.red, P.amber, P.cyan, P.white][(b * 400 | 0) % 4] : (b > .5 ? P.green : P.dgreen)); } }
    v.box(-1, 30, 0, 2, 31, 1, P.yellow); v.box(0, 29, 0, 1, 33, 1, P.yellow); v.luz(P.yellow, P.amber, P.cyan, P.white);
    const w = new THREE.Group(); w.add(v.build({ jit: .04 })); return w; },
  sofa: () => { const v = new Vox(); v.box(-14, 0, -5, 14, 5, 5, P.plum); v.box(-14, 5, -6, 14, 13, -3, P.plum); v.box(-16, 0, -6, -14, 9, 5, P.rose); v.box(14, 0, -6, 16, 9, 5, P.rose);
    for (const x of [-7, 7]) v.box(x - 6, 5, -3, x + 6, 7, 5, P.rose); v.box(-14, -1, -6, 16, 0, 5, P.umber);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
});

// pantalla de la tele del salón (sin personajes): apagada, estreno, hora o dos capítulos
function teleEstreno(P2, modo, t) { const k = modo + (modo === 'estreno' ? (t * 6 | 0) : ''); if (P2._k === k) return; P2._k = k; const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  if (modo === 'off') { g.fillStyle = '#0b0b14'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#262b44'; g.fillRect(W2 * .1, H2 * .1, W2 * .25, 4); tex.needsUpdate = true; return; }
  const gr = g.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, '#124e89'); gr.addColorStop(1, '#262b44'); g.fillStyle = gr; g.fillRect(0, 0, W2, H2);
  for (let i = 0; i < 40; i++) { const x = hsh(i, 1, 7) * W2, y = hsh(i, 2, 7) * H2; g.fillStyle = (i + (t * 6 | 0)) % 5 ? '#c0cbdc' : '#fee761'; g.fillRect(x, y, 3, 3); }
  g.fillStyle = '#ffffff';
  if (modo === 'estreno') { g.font = `bold ${H2 * .16 | 0}px monospace`; g.fillText('NUEVA SERIE', W2 / 2, H2 * .38); g.fillStyle = '#fee761'; g.font = `bold ${H2 * .2 | 0}px monospace`; g.fillText('25 DIC', W2 / 2, H2 * .66); }
  if (modo === 'hora') { g.fillStyle = '#fee761'; g.font = `bold ${H2 * .34 | 0}px monospace`; g.fillText('9:00', W2 / 2, H2 * .45); g.fillStyle = '#ffffff'; g.font = `bold ${H2 * .14 | 0}px monospace`; g.fillText('25 DIC', W2 / 2, H2 * .78); }
  if (modo === 'dos') { [0, 1].forEach(i => { const x0 = W2 * (.07 + i * .48), w = W2 * .38; g.fillStyle = '#181425'; g.fillRect(x0, H2 * .14, w, H2 * .72); g.fillStyle = '#fee761'; g.beginPath(); g.moveTo(x0 + w * .36, H2 * .3); g.lineTo(x0 + w * .36, H2 * .56); g.lineTo(x0 + w * .62, H2 * .43); g.fill();
    g.fillStyle = '#ffffff'; g.font = `bold ${H2 * .13 | 0}px monospace`; g.fillText('CAP. ' + (i + 1), x0 + w / 2, H2 * .74); }); }
  tex.needsUpdate = true; }

Object.assign(FABE, {
  // —— Aviones 1: Málaga de noche con tormenta; un avión intenta aterrizar, aborta y sube; el panel marca el desvío ——
  pista_malaga: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x10142a); s.background = fondo; s.fog = new THREE.Fog(0x10142a, 150, 400);
    luces(s, { cielo: 0x8090c0, suelo: 0x202030, amb: 1.2, sol: 0xc0c8ff, int: .9, dir: [-30, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-200, -2, -90, 200, 0, 200, (x, y, z) => z > -8 && z < 8 ? (z === 0 && (x & 7) < 4 ? P.white : P.ink) : (hsh(x >> 2, 1, z >> 2) > .5 ? P.teal : P.dgreen));
    v.box(-70, 0, -70, 30, 16, -52, (x, y, z) => z === -53 && y > 3 && y < 13 && (x & 3) < 3 ? 0x2a4a68 : P.silver); v.box(-72, 16, -72, 32, 18, -50, P.white);
    v.box(50, 0, -50, 56, 40, -44, P.silver); v.box(46, 40, -54, 60, 47, -40, 0x2a4a68); v.box(45, 47, -55, 61, 49, -39, P.white);
    for (let i = 0; i < 6; i++) v.box(-180 + i * 70, 0, -150, -130 + i * 70, 20 + (i % 3) * 8, -140, P.night);
    s.add(v.build({ jit: .04 }));
    const avion = actor('jet_medio', .9); s.add(avion); const a2 = actor('jet_medio', .6); s.add(a2);
    const manga = actor('manga_viento', 1); manga.position.set(-70, 0, 14); s.add(manga); const tela = manga.getObjectByName('tela');
    const panel = pantalla(30, 13, 330, 143); panel.m.position.set(-20, 10, -51.2); s.add(panel.m);
    const L = new Bloques(160, true), R = new Bloques(700, true), Nb = new Bloques(220), Ry = new Bloques(80, true), c = cam(46); s.add(L.im, R.im, Nb.im, Ry.im);
    const balizas = (t) => { L.ini(); for (let x = -150; x <= 150; x += 10) for (const z of [-8.5, 8.5]) L.pon(x, .5, z, .9, .9, .9, (x + 150) % 40 ? P.white : P.yellow); for (let x = -200; x < -150; x += 6) L.pon(x, .6, 0, 1.2, 1.2, 1.2, ((x / 6 | 0) + (t * 8 | 0)) % 8 ? P.white : P.yellow); L.fin(); };
    const tormenta = (t, k) => { Nb.ini(); for (let i = 0; i < 6; i++) nubarron(Nb, -120 + i * 50 + Math.sin(t * .3 + i) * 5, 92, -40 + (i % 2) * 20, 26, P.dslate, i + 3); Nb.fin();
      R.ini(); llueve(R, -110, 110, -60, 70, 0, 85, t, 680 * k | 0, 0x9ab0e0, 70); R.fin();
      const f = destello(t, 1.9, 2); Ry.ini(); if (f) rayo(Ry, -30 + hsh(Math.floor(t / 1.9), 2, 3) * 80, 80, 0, -30, Math.floor(t / 1.9)); Ry.fin(); fondo.setHex(f ? 0x5a6aa8 : 0x10142a); s.fog.color.copy(fondo); };
    const viento = (t) => { tela.rotation.y = Math.sin(t * 3) * .5; tela.rotation.z = Math.sin(t * 7) * .12; };
    const tablero = (k) => rotular(panel, k > 0 ? ['MÁLAGA', '→ SEVILLA', '→ FARO'] : ['LLEGADAS', 'RETRASADO', 'RETRASADO'], ['#ffffff', '#fee761', '#fee761'][0], '#181425', 36);
    const tray = (u) => { // u 0..1: aproximación, motor y frustrada
      if (u < .55) { const k = u / .55; return [lerp(-150, -25, k), lerp(44, 9, k), 0, 0, -.06]; } const k = (u - .55) / .45; return [lerp(-25, 120, k), lerp(9, 70, ss(k)), 0, 0, lerp(-.06, .32, ss(Math.min(1, k * 2.5)))]; };
    return { s, c, upd(t) { balizas(t); tormenta(t, 1); viento(t); tablero(1); pose(avion, -300, 40, 0, 0, 0, 0); pose(a2, -300, 40, 0, 0, 0, 0); mira(c, [-40, 30, 110], [-20, 12, -30], .06); },
      acc: {
        frustrada(lt, dur, t) { balizas(t); tormenta(t, 1); viento(t); tablero(0); const [x, y, z, , p] = tray(clamp((lt + .4) / (dur + .4), 0, 1)); pose(avion, x, y, z, 0, p, 0); pose(a2, -300, 40, 0, 0, 0, 0);
          mira(c, [x - 40, y + 4, 95], [x + 6, y, 0], .02); },
        desvio(lt, dur, t) { balizas(t); tormenta(t, 1); viento(t); tablero(lt > .3 ? 1 : 0); const k = lt / dur; pose(avion, lerp(40, 160, k), lerp(52, 74, k), lerp(0, -40, k), lerp(0, .5, k), .15, -.35); pose(a2, lerp(-90, 40, k), lerp(60, 70, k), lerp(-60, -90, k), .4, .1, -.3);
          const q = qd(lt, dur); mira(c, [lerp(10, -20, q), lerp(34, 24, q), lerp(110, 80, q)], [-20, lerp(20, 12, q), -50], .04); },
      } };
  },
  // —— Aviones 2: la nube de tormenta en corte con una regla de 0 a 12 km; crece por encima de los 10 km del avión; dentro, el aire sube a 160 km/h ——
  torre_nube: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a3a78, 0x5a88c8, 0xb0c8e0]); s.fog = new THREE.Fog(0xa0b8d8, 260, 520);
    luces(s, { cielo: 0xffffff, suelo: 0x506040, amb: 1.4, sol: 0xfff4e0, int: 1.3, dir: [-60, 120, 90], sombra: 160 });
    const KM = 8, v = new Vox(); v.box(-160, -2, -100, 160, 0, 220, (x, y, z) => hsh(x >> 3, 1, z >> 3) > .5 ? P.green : P.dgreen);
    v.box(-30, 0, 20, -28, 12 * KM + 1, 22, P.white); for (let k = 0; k <= 12; k++) v.box(-32, k * KM, 20, -27, k * KM + 1, 23, k % 2 ? P.silver : P.red); s.add(v.build({ jit: .03 }));
    const etq = [2, 4, 6, 8, 10, 12].map(k => { const p = pantalla(9, 3.6, 120, 48); p.m.position.set(-37, k * KM, 22); s.add(p.m); rotular(p, [k + ' KM'], k === 10 ? '#181425' : '#ffffff', k === 10 ? '#fee761' : '#3a4466', 32); return p; });
    const linea = new Bloques(40, true), N = new Bloques(1400), U = new Bloques(160, true), Ry = new Bloques(60, true), c = cam(46); s.add(linea.im, N.im, U.im, Ry.im);
    const avion = actor('jet_medio', .55); s.add(avion);
    const vel = pantalla(16, 6, 220, 82); s.add(vel.m);
    const nube = (H, t) => { N.ini(); const base = 2 * KM; for (let y = base; y < H; y += 3) { const top = H - y, ancho = top < 10 ? 16 + (10 - top) * 3.4 : 15 + Math.sin(y * .2 + t * .5) * 2; for (let x = -ancho; x <= ancho; x += 3) for (let z = -9; z <= 9; z += 6) { const b = hsh(x | 0, y | 0, z); if (Math.abs(x) > ancho - 3 && b < .4) continue; N.pon(x, y, z, 3.4, 3.4, 6.4, y < base + 10 ? (b > .5 ? P.slate : P.dslate) : (b > .5 ? P.white : P.silver)); } } N.fin(); };
    const sube = (t, k) => { U.ini(); if (k > 0) for (let i = 0; i < 70; i++) { const u = (t * 1.6 + hsh(i, 1, 1)) % 1, x = -8 + hsh(i, 2, 2) * 16; U.pon(x, 2 * KM + u * 8 * KM, 14, 1, 4 + 3 * k, 1, i % 3 ? P.cyan : P.white); } U.fin(); };
    const raya = (on) => { linea.ini(); if (on) for (let x = -50; x <= 80; x += 4) linea.pon(x, 10 * KM, 0, 2, .5, .5, P.yellow); linea.fin(); };
    const vuelo = (k) => { const x = lerp(110, 30, Math.min(k * 1.4, 1)), giro = clamp(k * 1.4 - 1, 0, 1); pose(avion, x + giro * 10, 10 * KM, giro * 30, Math.PI + giro * 1.2, 0, -giro * .5); };
    return { s, c, upd(t) { nube(12 * KM, t); sube(t, 0); raya(true); vuelo(1); vel.m.visible = false; Ry.ini(); Ry.fin(); mira(c, [10, 50, 230], [10, 50, 0], .04); },
      acc: {
        altura(lt, dur, t) { const H = lerp(4 * KM, 12.5 * KM, qd(lt, dur * .7)); nube(H, t); sube(t, 0); raya(lt > dur * .3); vuelo(clamp((lt - .3) / dur, 0, 1)); vel.m.visible = false; Ry.ini(); Ry.fin();
          const q = qd(lt, dur); mira(c, [lerp(0, 10, q), lerp(40, 50, q), lerp(200, 235, q)], [10, lerp(40, 52, q), 0], .02); },
        corriente(lt, dur, t) { nube(12.5 * KM, t); sube(t, qd(lt, .8)); raya(false); pose(avion, -300, 0, 0, 0, 0, 0); vel.m.visible = lt > dur * .35; vel.m.position.set(14, 5 * KM, 16); rotular(vel, ['160 KM/H ↑'], '#181425', '#fee761', 40);
          Ry.ini(); if (destello(t, 1.3, 5)) rayo(Ry, -4 + hsh(Math.floor(t / 1.3), 1, 1) * 8, 9 * KM, 3 * KM, 11, Math.floor(t / 1.3)); Ry.fin();
          const q = qd(lt, dur); mira(c, [lerp(10, 16, q), lerp(50, 52, q), lerp(235, 150, q)], [lerp(10, 12, q), lerp(52, 54, q), 0], .02); },
      } };
  },
  // —— Aviones 3: aproximación con tormenta encima; una ráfaga baja y empuja el avión; sube y se va a otro aeropuerto; un rayo le cae en crucero y sale por la cola ——
  rafaga_pista: () => {
    const s = new THREE.Scene(); const fondo = new THREE.Color(0x4a5470); s.background = fondo; s.fog = new THREE.Fog(0x4a5470, 180, 440);
    luces(s, { cielo: 0xc0c8e0, suelo: 0x404838, amb: 1.35, sol: 0xe0e4f0, int: 1.1, dir: [-40, 100, 80], sombra: 140 });
    const v = new Vox(); v.box(-220, -2, -100, 220, 0, 200, (x, y, z) => z > -8 && z < 8 ? (z === 0 && (x & 7) < 4 ? P.white : P.dslate) : (hsh(x >> 2, 2, z >> 2) > .5 ? P.lime : P.green)); s.add(v.build({ jit: .04 }));
    const avion = actor('jet_medio', .9); s.add(avion);
    const Nb = new Bloques(200), D = new Bloques(260, true), Fl = new Bloques(40, true), Ry = new Bloques(80, true), Cl = new Bloques(160), c = cam(46); s.add(Nb.im, D.im, Fl.im, Ry.im, Cl.im);
    const RX = 10;   // dónde cae la ráfaga
    const nubes = (t, k) => { Nb.ini(); if (k > 0) for (let i = 0; i < 5; i++) nubarron(Nb, RX - 70 + i * 34, 86, -20 + (i % 2) * 14, 24, P.dslate, i + 9); Nb.fin(); };
    const rafaga = (t, k) => { D.ini(); if (k > 0) { for (let i = 0; i < 120; i++) { const u = (t * 1.4 + hsh(i, 1, 4)) % 1, x = RX - 14 + hsh(i, 2, 4) * 28, z = -14 + hsh(i, 3, 4) * 28; D.pon(x, lerp(78, 2, u), z, .7, 5, .7, 0xc0d8ff); }
        for (let i = 0; i < 120; i++) { const u = (t * 1.2 + hsh(i, 4, 4)) % 1, a = hsh(i, 5, 4) * 6.283, r = 10 + u * 46 * k; D.pon(RX + Math.cos(a) * r, 1 + Math.sin(u * 3) * 2, Math.sin(a) * r, 3, .7, .7, 0xe0ecff, -a); } } D.fin(); };
    const flechas = (on, x, y) => { Fl.ini(); if (on) for (let i = 0; i < 3; i++) { const yy = y + 14 - ((Date.now() * 0 + i * 4)); Fl.pon(x - 8 + i * 8, yy, 0, 1.6, 6, 1.6, P.red); Fl.pon(x - 8 + i * 8, yy - 3.6, 0, 3.6, 1.2, 1.6, P.red); Fl.pon(x - 8 + i * 8, yy - 4.6, 0, 1.6, 1.2, 1.6, P.red); } Fl.fin(); };
    const cielo2 = (k) => { fondo.copy(colLerp(0x4a5470, 0x4a90d8, k)); s.fog.color.copy(fondo); };
    const nubesCrucero = (t) => { Cl.ini(); for (let i = 0; i < 40; i++) { const x = ((hsh(i, 1, 2) * 300 - t * 60) % 300 + 300) % 300 - 150; Cl.pon(x, 120 + hsh(i, 2, 2) * 40 - 20, -30 - hsh(i, 3, 2) * 60, 14, 8, 10, i % 2 ? P.slate : P.steel); } Cl.fin(); };
    return { s, c, upd(t) { nubes(t, 1); rafaga(t, 1); flechas(false); cielo2(0); Ry.ini(); Ry.fin(); Cl.ini(); Cl.fin(); pose(avion, -60, 20, 0, 0, -.06, 0); mira(c, [-40, 26, 110], [-10, 18, 0], .04); },
      acc: {
        rafaga(lt, dur, t) { nubes(t, 1); cielo2(0); Cl.ini(); Cl.fin(); Ry.ini(); Ry.fin(); const k = lt / dur; const kr = qd(lt - dur * .2, dur * .3); rafaga(t, kr);
          const x = lerp(-90, 20, k), hund = ss(clamp((k - .35) / .4, 0, 1)) * 9, rec = ss(clamp((k - .8) / .2, 0, 1)); const y = lerp(30, 12, k) - hund + rec * 6; pose(avion, x, y, 0, 0, lerp(-.06, -.2, hund / 9) + rec * .35, Math.sin(t * 9) * .06 * kr);
          flechas(k > .35 && k < .85, x, y); mira(c, [x - 30, y + 10, 100], [x + 4, y + 2, 0], .02); },
        otro(lt, dur, t) { nubes(t, 1); rafaga(t, 1 - qd(lt, dur)); flechas(false); Ry.ini(); Ry.fin(); Cl.ini(); Cl.fin(); cielo2(qd(lt - dur * .4, dur * .6)); const k = lt / dur; const x = lerp(20, 120, k), y = lerp(18, 62, ss(k));
          pose(avion, x, y, lerp(0, -40, k), lerp(0, .35, k), .3, -.25 * Math.sin(k * 3.14)); mira(c, [x - 40, y + 4, 100], [x + 6, y, -10], .02); },
        rayo(lt, dur, t) { nubes(t, 0); rafaga(t, 0); flechas(false); cielo2(.2); nubesCrucero(t); const x = 0, y = 130; pose(avion, x, y, 0, 0, 0, Math.sin(t) * .04);
          Ry.ini(); const k = (lt - dur * .25) / (dur * .5); if (k > 0 && k < .15) rayo(Ry, x + 19, y + 60, y + 2, 0, 7); if (k > 0 && k < 1) { const px = lerp(19, -19, k) * .9; for (let i = 0; i < 5; i++) Ry.pon(x + px + i * 1.4, y + 3.4, 0, 1.4, .9, 6.6, P.yellow); }
          if (k > .9 && k < 1.1) rayo(Ry, x - 20, y - 2, y - 50, 0, 8); Ry.fin(); fondo.copy(colLerp(0x4a5470, 0xb0c0f0, k > 0 && k < .15 ? 1 : 0)); s.fog.color.copy(fondo);
          const q = qd(lt, dur); mira(c, [lerp(-30, -20, q), y + 8, lerp(88, 80, q)], [0, y + 1, 0], .07); },
        final(lt, dur, t) { nubes(t, 0); rafaga(t, 0); flechas(false); Ry.ini(); Ry.fin(); cielo2(1); nubesCrucero(t); pose(avion, lt * 6, 130, 0, 0, 0, 0); const q = qd(lt, dur); mira(c, [lt * 6 - 20, 138 + q * 10, lerp(62, 110, q)], [lt * 6, 130, 0], .04); },
      } };
  },
  // —— Serie 1: un salón en Navidad; la tele se enciende con el estreno; el reloj marca las 9:00 del 25 y salen dos capítulos ——
  salon_estreno: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x14101e); s.fog = new THREE.Fog(0x14101e, 170, 380);
    const dl = luces(s, { cielo: 0xffe0c0, suelo: 0x403030, amb: 1.3, sol: 0xffe0c0, int: 1.2, dir: [40, 90, 90], sombra: 90 });
    const v = new Vox(); v.box(-80, -2, -40, 80, 0, 140, (x, y, z) => (z & 3) === 0 ? P.dbrown : P.brown);
    v.box(-80, 0, -42, 80, 64, -40, (x, y) => y < 2 ? P.white : ((x >> 2) & 1 ? P.sand : P.tan)); v.box(-12, 0, -40, 12, 8, -32, P.dbrown); v.box(-13, 8, -41, 13, 9, -31, P.umber);
    v.box(-80, 0, -40, -78, 64, 140, P.tan); s.add(v.build({ jit: .03 }));
    const tv = actor('tele_plana', 1); tv.position.set(0, 13, -36); s.add(tv); const scr = pantalla(32, 18, 320, 180); scr.m.position.set(0, 23, -34.8); s.add(scr.m);
    const arbol = actor('arbol_navidad', 1); arbol.position.set(-30, 0, -26); s.add(arbol); const sofa = actor('sofa', 1); sofa.position.set(0, 1, 30); sofa.rotation.y = Math.PI; s.add(sofa);
    const reloj = pantalla(10, 10, 120, 120); reloj.m.position.set(0, 50, -39.8); s.add(reloj.m);
    const ven = pantalla(22, 20, 110, 100); ven.m.position.set(36, 34, -39.8); s.add(ven.m);
    const W = new Bloques(20), K = new Bloques(40, true), Lz = new Bloques(40, true), c = cam(46); s.add(W.im, K.im, Lz.im);
    const ventana = (k, t) => { const key = Math.round(k * 10) + '|' + (t * 4 | 0); if (ven._k === key) return; ven._k = key; const { g } = ven; const gr = g.createLinearGradient(0, 0, 0, 100);
      gr.addColorStop(0, '#' + colLerp(0x0b1028, 0x4a90d8, k).getHexString()); gr.addColorStop(1, '#' + colLerp(0x262b44, 0xf0d8b0, k).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 110, 100);
      g.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) g.fillRect(hsh(i, 1, 3) * 110, ((hsh(i, 2, 3) * 100 + t * 20 * (1 + hsh(i, 3, 3))) % 100), 3, 3); g.fillStyle = '#733e39'; g.fillRect(53, 0, 4, 100); g.fillRect(0, 48, 110, 4); g.lineWidth = 6; g.strokeStyle = '#733e39'; g.strokeRect(0, 0, 110, 100); ven.tex.needsUpdate = true; };
    const familia = (t, salta) => { W.ini(); [[-8, P.navy], [0, P.crimson], [8, P.dgreen]].forEach(([x, col], i) => persona(W, x, 6 + (salta ? Math.abs(Math.sin(t * 7 + i)) * 2.5 : 0), 28, col, { s: 1.5, ag: salta ? 0 : .4, pelo: [P.ink, P.brown, P.dbrown][i] })); W.fin(); };
    const lucecitas = (t) => { Lz.ini(); for (let i = 0; i < 30; i++) { const x = -78 + i * 5.3, on = (i + (t * 3 | 0)) % 3 === 0; Lz.pon(x, 60 - Math.sin(i * .9) * 1.5, -39, .9, .9, .9, on ? P.yellow : [P.red, P.lime, P.cyan][i % 3]); } Lz.fin(); };
    const vista = (p, q, sb = .02) => mira(c, p, q, sb);
    return { s, c, upd(t) { teleEstreno(scr, 'estreno', t); relojP(reloj, 9); ventana(1, t); familia(t, false); lucecitas(t); K.ini(); K.fin(); vista([10, 30, 100], [0, 22, -34]); },
      acc: {
        llega(lt, dur, t) { teleEstreno(scr, lt > .15 ? 'estreno' : 'off', t); relojP(reloj, 8.4); ventana(0, t); familia(t, false); lucecitas(t); K.ini(); K.fin(); const q = qd(lt, dur); vista([lerp(24, 10, q), lerp(30, 28, q), lerp(112, 98, q)], [0, 30, -34], .02); },
        pregunta(lt, dur, t) { teleEstreno(scr, 'estreno', t); relojP(reloj, 8.4 + lt * 1.5); ventana(0, t); familia(t, false); lucecitas(t); K.ini(); if (lt > dur * .2) interrB(K, 14, 42, -38, 1.3, P.yellow); K.fin(); const q = qd(lt, dur); vista([lerp(10, 4, q), lerp(28, 34, q), lerp(98, 86, q)], [0, 30, -34], .02); },
        nueve(lt, dur, t) { const k = qd(lt, dur * .6); teleEstreno(scr, lt > dur * .4 ? 'hora' : 'estreno', t); relojP(reloj, lerp(8.4, 9, k)); ventana(k, t); dl.color.copy(colLerp(0xffe0c0, 0xfff4e0, k)); familia(t, false); lucecitas(t); K.ini(); K.fin();
          const q = qd(lt, dur); vista([lerp(4, 0, q), lerp(34, 34, q), lerp(86, 92, q)], [0, 28, -34], .02); },
        dos(lt, dur, t) { teleEstreno(scr, 'dos', t); relojP(reloj, 9); ventana(1, t); familia(t, lt > dur * .3); lucecitas(t); K.ini(); K.fin(); const q = qd(lt, dur); vista([lerp(0, 12, q), lerp(30, 30, q), lerp(84, 110, q)], [0, 18, -30], .02); },
      } };
  },
  // —— Serie 2: un muro de calendario con los seis lunes (del 4 de enero al 8 de febrero) que se encienden con su capítulo; una estantería con siete tomos ——
  lunes_capitulos: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a1030, 0x2a2050, 0x4a3a70]); s.fog = new THREE.Fog(0x2a2050, 200, 420);
    luces(s, { cielo: 0xe0d8ff, suelo: 0x302840, amb: 1.4, sol: 0xfff0e0, int: 1.3, dir: [-30, 90, 90], sombra: 110 });
    const v = new Vox(); v.box(-120, -2, -40, 200, 0, 140, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.night : P.dslate); v.box(-40, 0, -32, 40, 66, -28, P.umber);
    v.box(80, 0, -24, 126, 2, -12, P.brown); v.box(80, 24, -24, 126, 26, -12, P.brown); v.box(80, 0, -26, 126, 26, -24, P.dbrown); v.box(78, 0, -26, 80, 28, -12, P.dbrown); v.box(126, 0, -26, 128, 28, -12, P.dbrown); s.add(v.build({ jit: .03 }));
    const DIAS = [['4', 'ENE'], ['11', 'ENE'], ['18', 'ENE'], ['25', 'ENE'], ['1', 'FEB'], ['8', 'FEB']];
    const tiles = DIAS.map((d, i) => { const p = pantalla(20, 20, 160, 160); p.m.position.set(-28 + (i % 3) * 22, 54 - Math.floor(i / 3) * 24, -27.6); s.add(p.m); return p; });
    const tile = (p, d, cap, on) => { const k = d.join() + cap + on; if (p._k === k) return; p._k = k; const { g, tex } = p; g.fillStyle = on ? '#fee761' : '#ffffff'; g.fillRect(0, 0, 160, 160); g.fillStyle = '#a22633'; g.fillRect(0, 0, 160, 34);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = 'bold 24px monospace'; g.fillText('LUN · ' + d[1], 80, 18); g.fillStyle = '#181425'; g.font = 'bold 64px monospace'; g.fillText(d[0], 80, 80);
      if (on) { g.fillStyle = '#124e89'; g.fillRect(14, 118, 132, 32); g.fillStyle = '#ffffff'; g.font = 'bold 22px monospace'; g.fillText('CAP. ' + cap, 80, 135); } tex.needsUpdate = true; };
    const B = new Bloques(20), Cn = new Bloques(10, true), c = cam(46); s.add(B.im, Cn.im);
    const COL = [P.red, P.amber, P.navy, P.green, P.plum, P.crimson, P.teal];
    const tomos = (n) => { B.ini(); for (let i = 0; i < 7; i++) { const k = clamp(n - i, 0, 1); if (k <= 0) continue; const x = 85 + i * 5.6, h = 16 + (i % 3) * 2; B.pon(x, 2 + h / 2 + (1 - ss(k)) * 30, -18, 4.6, h, 9, COL[i]); B.pon(x, 2 + h * .75 + (1 - ss(k)) * 30, -13.4, 4.7, 1, .4, P.yellow); } B.fin(); };
    const nums = [...Array(7)].map((_, i) => { const p = pantalla(4, 4, 48, 48); p.m.position.set(85 + i * 5.6, 8, -13.2); s.add(p.m); rotular(p, [String(i + 1)], '#181425', '#ffffff', 34); return p; });
    const cuenta = pantalla(18, 7, 220, 84); cuenta.m.position.set(103, 31, -11); s.add(cuenta.m);
    const lunes = (k) => DIAS.forEach((d, i) => tile(tiles[i], d, i + 3, k * 6 > i + .2));
    return { s, c, upd(t) { lunes(1); tomos(7); nums.forEach(p => p.m.visible = true); rotular(cuenta, ['7 LIBROS'], '#181425', '#fee761', 40); mira(c, [0, 40, 140], [0, 40, -28], .04); },
      acc: {
        lunes(lt, dur, t) { lunes(qd(lt, dur * .9)); tomos(0); nums.forEach(p => p.m.visible = false); cuenta.m.visible = false; const q = qd(lt, dur); mira(c, [lerp(-16, -2, q), lerp(44, 40, q), lerp(120, 132, q)], [-6, 40, -28], .06); },
        libros(lt, dur, t) { lunes(1); const n = 7.4 * clamp((lt - .5) / (dur * .7), 0, 1); tomos(n); nums.forEach((p, i) => p.m.visible = n > i + .9); cuenta.m.visible = n >= 7; rotular(cuenta, ['7 LIBROS'], '#181425', '#fee761', 40);
          const q = qd(lt, .9); mira(c, [lerp(-2, 103, q), lerp(40, 28, q), lerp(132, 88, q)], [lerp(-6, 103, q), lerp(40, 12, q), -20], .04); },
      } };
  },
  // —— Serie 3: la cola del casting; cientos de niños en zigzag hacia una puerta con foco; la cámara sube y la cola no se acaba ——
  cola_casting: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a78c8, 0x8ab8e8, 0xf0e8d0]); s.fog = new THREE.Fog(0xc0d4ec, 120, 330);
    luces(s, { cielo: 0xffffff, suelo: 0x607050, amb: 1.4, sol: 0xfff4e0, int: 1.3, dir: [-50, 100, 80], sombra: 160 });
    const v = new Vox(); v.box(-160, -2, -80, 160, 0, 260, (x, y, z) => hsh(x >> 3, 4, z >> 3) > .5 ? P.sand : P.tan);
    v.box(-40, 0, -70, 40, 34, -50, (x, y, z) => (z === -51 && y > 18 && y < 28 && (x & 7) < 5) ? 0x2a4a68 : P.slate); v.box(-8, 0, -51, 8, 16, -49, P.ink); v.box(-42, 34, -72, 42, 36, -48, P.white);
    for (let i = 0; i < 40; i++) { const x = -150 + i * 7.6; v.box(x, 0, -6 + (i & 1), x + 1, 6, -5 + (i & 1), P.steel); } s.add(v.build({ jit: .04 }));
    const cartel = pantalla(30, 7, 300, 70); cartel.m.position.set(0, 30, -48.8); s.add(cartel.m); rotular(cartel, ['CASTING'], '#181425', '#fee761', 52);
    const W = new Bloques(1300), Fc = new Bloques(4, true), c = cam(46); s.add(W.im, Fc.im);
    const RUTA = []; for (let r = 0; r < 16; r++) { const z = -40 + r * 9, d = r & 1 ? -1 : 1; for (let k = 0; k < 24; k++) RUTA.push([d > 0 ? -60 + k * 5 : 60 - k * 5, z]); }
    const ROPA = [P.red, P.navy, P.lime, P.amber, P.plum, P.cyan, P.orange, P.green, P.pink];
    const cola = (t) => { W.ini(); const avance = (t * .6) % 1; for (let i = 0; i < RUTA.length - 1; i++) { const [x0, z0] = RUTA[i], [x1, z1] = RUTA[i + 1]; const x = lerp(x0, x1, avance), z = lerp(z0, z1, avance);
        persona(W, x, Math.abs(Math.sin(t * 6 + i)) * .3, z, ROPA[i % 9], { s: .75 + hsh(i, 1, 1) * .2, pelo: [P.ink, P.dbrown, P.brown, P.amber][i % 4] }); } W.fin(); };
    const foco = (t) => { Fc.ini(); Fc.pon(0, .2, -44, 16, .2, 10, (t * 2 | 0) % 2 ? P.yellow : P.amber); Fc.fin(); };
    return { s, c, upd(t) { cola(t); foco(t); mira(c, [0, 120, 160], [0, 0, 40], .08); },
      acc: {
        cola(lt, dur, t) { cola(t); foco(t); const q = qd(lt, dur); mira(c, [lerp(30, 0, q), lerp(20, 110, q), lerp(20, 150, q)], [lerp(0, 0, q), lerp(10, 0, q), lerp(-46, 30, q)], .08); },
        final(lt, dur, t) { cola(t); foco(t); const q = qd(lt, dur); mira(c, [0, lerp(110, 150, q), lerp(150, 190, q)], [0, 0, lerp(30, 50, q)], .08); },
      } };
  },
});

// ======== 09/12/2026: el telescopio Roman, las hipotecas fijas y Mariah Carey en la Super Bowl ========
// estrellas de un «centro galáctico» (posiciones fijas): [x, y, col, tam]; más densas en el centro
function campoGal(n, w, h, sem = 1) { const out = []; for (let i = 0; i < n; i++) { const r = hsh(i, sem, 3), k = r < .6 ? .28 + hsh(i, sem, 4) * .25 : 1;
    const x = (hsh(i, sem, 1) - .5) * w * k, y = (hsh(i, sem, 2) - .5) * h * k * (r < .6 ? .6 : 1), d = Math.hypot(x / w, y / h);
    const col = d < .07 ? P.white : d < .16 ? (r > .3 ? P.yellow : P.amber) : (hsh(i, sem, 7) > .75 ? P.cyan : hsh(i, sem, 7) > .45 ? P.white : hsh(i, sem, 7) > .2 ? P.amber : P.orange);
    out.push([x, y, col, .45 + hsh(i, sem, 6) * .8]); } return out; }
// marco rectangular de barras (plano x-y)
function marcoB(B, x, y, z, w, h, g, col) { B.pon(x, y + h / 2, z, w + g, g, g, col); B.pon(x, y - h / 2, z, w + g, g, g, col); B.pon(x - w / 2, y, z, g, h, g, col); B.pon(x + w / 2, y, z, g, h, g, col); }
// disco (espejo) en el plano x-y
function discoB(B, x, y, z, r, col, borde) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const d = Math.hypot(a, b); if (d <= r + .3) B.pon(x + a, y + b, z, 1, 1, .6, d > r - 1 ? borde : (hsh(a, b, 5) > .8 ? P.white : col)); } }
// nota musical de bloques (corchea) en el plano x-y
function corcheaB(B, x, y, z, s, col) { B.pon(x, y, z, 2 * s, 1.6 * s, s, col); B.pon(x + .8 * s, y + 2.6 * s, z, .5 * s, 4.4 * s, .5 * s, col); B.pon(x + 1.5 * s, y + 4.5 * s, z, 1.4 * s, .6 * s, .5 * s, col); }
// flecha vertical de bloques (sube)
function flechaB(B, x, y, z, h, s, col) { B.pon(x, y + h / 2, z, 2 * s, h, 2 * s, col); for (let i = 0; i < 4; i++) B.pon(x, y + h + i * s, z, (7 - i * 2) * s, s, 2 * s, col); }

Object.assign(FAB, {
  // —— telescopio de campo ancho: tubo blanco de pie, parasol de paneles solares curvo, módulo dorado y antena (genérico) ——
  telescopio_roman: () => { const v = new Vox();
    v.cyl(0, 0, 0, 28, 6, (x, y) => y % 7 === 0 ? P.steel : P.white); for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (x * x + z * z <= 22) v.set(x, 27, z, P.ink);
    v.box(-7, -8, -7, 8, 0, 8, (x, y, z) => (x + y + z) & 1 ? P.amber : P.orange);
    for (let y = -8; y < 24; y++) for (let a = -7; a <= 7; a++) { const g = a / 7 * 1.2; v.set(Math.round(Math.sin(g) * 9.5), y, Math.round(Math.cos(g) * 9.5), (y % 4 === 0 || a % 3 === 0) ? P.silver : P.navy); }
    v.box(-1, -12, -1, 2, -8, 2, P.steel); v.ball(0, -13, -6, 2, P.white);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  // —— telescopio espacial clásico genérico: tubo plateado tumbado, popa gris, tapa abierta y dos alas de paneles ——
  telescopio_clasico: () => { const v = new Vox();
    for (let x = -16; x < 16; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) { const r = y * y + z * z; if (r <= 38 && r >= 22) v.set(x, y, z, x % 6 === 0 ? P.steel : (x > 8 ? P.white : P.silver)); }
    v.box(-21, -5, -5, -16, 6, 6, P.steel); v.box(16, 6, -6, 22, 7, 7, P.silver);
    for (const s of [1, -1]) v.box(-8, -1, s > 0 ? 8 : -22, 4, 1, s > 0 ? 23 : -7, (x, y, z) => (z % 4 === 0 || x % 4 === 0) ? P.silver : P.navy);
    v.box(-3, -1, -8, -1, 1, 8, P.steel);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  // —— hipotecas: casita de tejado rojo y llave dorada grande ——
  casita_hipoteca: () => { const v = new Vox(); v.box(-6, 0, -5, 7, 9, 6, (x, y, z) => (z === 5 && ((x === -3 || x === 4) && y > 3 && y < 7)) ? P.yellow : P.sand);
    v.box(-1, 0, 6, 2, 6, 7, P.brown); for (let y = 0; y < 7; y++) v.box(-7 + y, 9 + y, -6, 8 - y, 10 + y, 7, P.red); v.box(3, 12, 0, 5, 17, 2, P.dbrown);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  llave_grande: () => { const v = new Vox(); for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const d = Math.hypot(x, y); if (d <= 4.4 && d >= 2.2) v.set(x, y, 0, P.amber); }
    v.box(4, -1, 0, 18, 1, 1, P.amber); v.box(14, -4, 0, 16, -1, 1, P.amber); v.box(11, -3, 0, 13, -1, 1, P.amber);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .05 })); return w; },
  // —— estadio: micrófono de pie, altavoz y balón ovalado ——
  microfono_pie: () => { const v = new Vox(); v.cyl(0, 0, 0, 1, 3, P.ink); v.box(0, 1, 0, 1, 20, 1, P.silver); v.box(-1, 19, 0, 2, 20, 1, P.steel);
    v.ball(.5, 23, .5, 1.6, (x, y) => (x + y) & 1 ? P.steel : P.silver); v.box(0, 20, 0, 1, 22, 1, P.ink);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  bafle_escenario: () => { const v = new Vox(); v.box(-5, 0, -4, 5, 16, 4, P.ink); for (const [cy, r] of [[5, 3.6], [12.5, 2]]) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) { const d = Math.hypot(x, y); if (d <= r) v.set(x, cy + y, 4, d < r * .4 ? P.steel : d > r - 1 ? P.slate : P.dslate); }
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  balon_ovalado: () => { const v = new Vox(); for (let x = -6; x <= 6; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) if ((x / 6.3) ** 2 + (y / 4) ** 2 + (z / 4) ** 2 <= 1) v.set(x, y, z, (Math.abs(x) === 5 && y > 0) ? P.white : P.dbrown);
    for (let x = -2; x <= 2; x++) v.set(x, 4, 0, P.white); for (const x of [-2, -1, 0, 1, 2]) v.set(x, 4, 1, P.white);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .05 })); return w; },
});

Object.assign(FABE, {
  // —— Roman 1: el espacio; una «foto» del centro de la galaxia se llena de estrellas dentro de un marco blanco ——
  cielo_mosaico: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x05060c); estrellas(s, 220, 300, -150);
    const ST = campoGal(2400, 66, 40, 3), B = new Bloques(2700, true), K = new Bloques(60, true), c = cam(46); s.add(B.im, K.im);
    const foto = (k, t) => { B.ini(); const n = Math.floor(ST.length * k); for (let i = 0; i < n; i++) { const [x, y, col, sz] = ST[i]; const tw = 1 + Math.sin(t * 3 + i) * .12; B.pon(x, 32 + y, -2 + hsh(i, 9, 9) * 4, sz * tw, sz * tw, sz, col); }
      marcoB(B, 0, 32, 0, 70, 44, 1.4, P.white); B.fin(); };
    return { s, c, upd(t) { foto(1, t); K.ini(); K.fin(); mira(c, [0, 40, 175], [0, 40, 0], .02); },
      acc: {
        foto(lt, dur, t) { foto(clamp(.25 + lt / (dur * .7), 0, 1), t); K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [lerp(6, 0, q), lerp(30, 38, q), lerp(150, 172, q)], [0, lerp(30, 38, q), 0], .02); },
        pregunta(lt, dur, t) { foto(1, t); K.ini(); if (lt > dur * .15) interrB(K, 0, 60, 4, 2.2, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [0, lerp(38, 42, q), lerp(172, 180, q)], [0, lerp(38, 42, q), 0], .02); },
      } };
  },
  // —— Roman 2: en órbita lejos de la Tierra; llega el telescopio y luego se compara su espejo con el de un telescopio clásico ——
  orbita_roman: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x04050b); estrellas(s, 260, 320, -200);
    luces(s, { cielo: 0xc8d0ff, suelo: 0x202040, amb: 1.1, sol: 0xfff4e0, int: 1.9, dir: [80, 60, 60], sombra: 80 });
    const v = new Vox(); v.ball(0, 0, 0, 26, (x, y, z) => hsh(x >> 2, y >> 2, z >> 2) > .62 ? P.green : (hsh(x >> 1, y >> 1, z >> 1) > .9 ? P.white : P.blue)); const tierra = v.build({ jit: .05 }); tierra.position.set(-70, -50, -160); s.add(tierra);
    const rom = actor('telescopio_roman', .75), cla = actor('telescopio_clasico', .55); s.add(rom, cla);
    const B = new Bloques(500, true), c = cam(46); s.add(B.im);
    const et = [0, 1].map(() => { const p = pantalla(13, 4, 156, 48); s.add(p.m); return p; }); rotular(et[0], ['2,4 M'], '#181425', '#fee761', 30); rotular(et[1], ['2,4 M'], '#181425', '#fee761', 30);
    const coloca = (x, t, comp) => { const sc = lerp(.75, .5, comp); rom.scale.setScalar(sc); rom.position.set(x - 12, lerp(34, 54, comp) + Math.sin(t * .8) * .8, 0); rom.rotation.set(.25, t * .25, -.15); cla.visible = comp > 0; cla.position.set(lerp(80, 18, comp), 54, -4); cla.rotation.set(0, -.5 + Math.sin(t * .5) * .05, .1);
      B.ini(); et.forEach(p => p.m.visible = false); if (comp > .6) { const k = clamp((comp - .6) / .4, 0, 1); discoB(B, -16, 32, 10, 6 * k, P.silver, P.steel); discoB(B, 16, 32, 10, 6 * k, P.silver, P.steel); B.pon(0, 32, 10, 18 * k, 1, 1, P.yellow);
        if (k > .9) { et[0].m.visible = et[1].m.visible = true; et[0].m.position.set(-16, 22.5, 10); et[1].m.position.set(16, 22.5, 10); et.forEach(p => p.m.scale.setScalar(.8)); } } B.fin(); };
    return { s, c, upd(t) { coloca(0, t, 0); mira(c, [0, 34, 160], [0, 34, 0], .02); },
      acc: {
        llega(lt, dur, t) { const k = qd(lt, dur * .85); coloca(lerp(70, 0, k), t, 0); mira(c, [lerp(30, 0, k), lerp(36, 34, k), lerp(140, 165, k)], [lerp(40, 0, k), 34, 0], .02); },
        espejo(lt, dur, t) { const k = qd(lt, dur * .8); coloca(lerp(0, -6, k), t, k); mira(c, [0, lerp(34, 38, k), lerp(165, 150, k)], [0, lerp(34, 38, k), 0], .02); },
      } };
  },
  // —— Roman 3: una pared de cielo; un recuadro pequeño (telescopio clásico) frente a uno cien veces mayor; luego el mosaico se completa ——
  recuadros_cielo: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x04050b);
    const ST = campoGal(3400, 130, 96, 5), B = new Bloques(3500, true), F = new Bloques(60, true), c = cam(46); s.add(B.im, F.im);
    const et = pantalla(10, 3, 160, 48); s.add(et.m); rotular(et, ['CLÁSICO'], '#181425', '#2ce8f5', 26);
    const ORD = []; [...Array(12).keys()].sort((a, b) => Math.hypot(a % 4 - 1.5, Math.floor(a / 4) - 1) - Math.hypot(b % 4 - 1.5, Math.floor(b / 4) - 1)).forEach((id, r) => ORD[id] = r);
    const cielo2 = (mosaico, t) => { B.ini(); ST.forEach(([x, y, col, sz], i) => { let on = true; if (mosaico >= 0) { const tx = Math.floor((x + 65) / 32.5), ty = Math.floor((y + 48) / 32); on = ORD[ty * 4 + tx] < mosaico * 12; }
        B.pon(x, 40 + y, 0, sz, sz, sz, on ? col : P.ink); }); B.fin(); };
    const marcos = (kc, kr, mos) => { F.ini(); if (kc > 0) marcoB(F, 0, 40, 1, 4 * kc, 4 * kc, .3, P.cyan); if (kr > 0) { const w = 4 + 36 * kr; marcoB(F, 0, 40, 1.2, w, w, .4 + kr * .6, P.yellow); }
      if (mos > 0) for (let i = 0; i < 12; i++) { if (ORD[i] >= Math.ceil(mos * 12)) continue; const tx = i % 4, ty = Math.floor(i / 4); marcoB(F, -65 + 16.25 + tx * 32.5, 40 - 48 + 16 + ty * 32, 1.2, 32.5, 32, .9, P.yellow); } F.fin(); };
    return { s, c, upd(t) { cielo2(-1, t); marcos(1, 1, 0); et.m.visible = false; mira(c, [0, 40, 80], [0, 40, 0], .02); },
      acc: {
        cien(lt, dur, t) { cielo2(-1, t); const kr = qd(lt - dur * .3, dur * .55); marcos(1, kr, 0); et.m.visible = lt < dur * .35; et.m.position.set(0, 44, 1.5); et.m.scale.setScalar(.45);
          const d = lerp(42, 115, qd(lt - dur * .2, dur * .65)); mira(c, [0, 40, d], [0, 40, 0], .02); },
        mosaico(lt, dur, t) { const k = clamp(lt / (dur * .8), 0, 1); cielo2(k, t); marcos(0, 0, k); et.m.visible = false; const q = qd(lt, dur); mira(c, [0, 40, lerp(115, 290, q)], [0, 40, 0], .02); },
      } };
  },
  // —— Roman 4: la plaza de los píxeles; una pantalla gigante de cubos se enciende más deprisa de lo que llega la gente ——
  plaza_pixeles: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b1028, 0x1a2050, 0x3a3a78]); s.fog = new THREE.Fog(0x1a2050, 200, 420);
    luces(s, { cielo: 0xd0d8ff, suelo: 0x303050, amb: 1.4, sol: 0xfff0e0, int: 1.2, dir: [-20, 80, 100], sombra: 100 }); estrellas(s, 120, 260, 60);
    const v = new Vox(); v.box(-100, -2, -60, 100, 0, 160, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dslate : P.slate); v.box(-38, 0, -44, 38, 66, -40, P.ink); s.add(v.build({ jit: .03 }));
    const GW = 36, GH = 30, ST = campoGal(900, GW, GH, 7), img = new Map(); ST.forEach(([x, y, col]) => img.set(`${Math.round(x + GW / 2)},${Math.round(y + GH / 2)}`, col));
    const B = new Bloques(GW * GH + 10, true), W = new Bloques(400), c = cam(46); s.add(B.im, W.im);
    const ORDP = [...Array(GW * GH).keys()].sort((a2, b2) => hsh(a2, 3, 3) - hsh(b2, 3, 3));
    const panel = (k, t) => { B.ini(); const n = Math.floor(GW * GH * k); for (let j = 0; j < n; j++) { const i = ORDP[j], gx = i % GW, gy = GH - 1 - Math.floor(i / GW); B.pon(-36 + gx * 2 + 1, 4 + gy * 2 + 1, -39.5, 1.85, 1.85, .6, img.get(`${gx},${gy}`) ?? (hsh(gx, gy, 2) > .93 ? P.dslate : P.night)); } B.fin(); };
    const gente = (k, t) => { W.ini(); const n = Math.floor(60 * k); for (let i = 0; i < n; i++) { const x = -34 + hsh(i, 1, 1) * 68, z = -20 + hsh(i, 2, 2) * 40 + (1 - clamp(k * 2 - i / 60, 0, 1)) * 30; persona(W, x, 0, z, [P.navy, P.crimson, P.dgreen, P.plum, P.orange][i % 5], { s: 1.2, pelo: [P.ink, P.dbrown, P.brown][i % 3] }); } W.fin(); };
    return { s, c, upd(t) { panel(1, t); gente(1, t); mira(c, [0, 36, 150], [0, 36, -20], .06); },
      acc: {
        pixeles(lt, dur, t) { const k = clamp(lt / (dur * .55), 0, 1); panel(k, t); gente(clamp(lt / dur, 0, 1) * .8, t); const q = qd(lt, dur); mira(c, [lerp(-20, 0, q), lerp(30, 36, q), lerp(140, 155, q)], [0, 36, -20], .06); },
        final(lt, dur, t) { panel(1, t); gente(1, t); const q = qd(lt, dur); mira(c, [0, lerp(36, 50, q), lerp(155, 190, q)], [0, lerp(36, 38, q), -20], .06); },
      } };
  },

  // —— Hipotecas 1: la fachada de un banco genérico; carteles de hipoteca fija que bajan, el euríbor que sube y la barra de objetivos del año ——
  escaparate_banco: () => {
    const s = new THREE.Scene(); s.background = cielo([0x3a78c8, 0x8ab8e8, 0xf0e0c8]); s.fog = new THREE.Fog(0xc8d8ec, 200, 420);
    luces(s, { cielo: 0xffffff, suelo: 0x706050, amb: 1.35, sol: 0xfff0d8, int: 1.4, dir: [-50, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-110, -2, -70, 110, 0, 200, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.silver : P.steel);
    v.box(-46, 0, -46, 46, 64, -36, (x, y) => y > 56 ? P.white : (y % 6 === 0 ? P.silver : P.sand));
    v.box(-38, 6, -36, 38, 40, -35, P.night); for (const x of [-40, -14, 12, 38]) v.box(x - 1, 0, -36, x + 2, 44, -33, P.white);
    v.box(-6, 0, -36, 6, 20, -35, P.dbrown); s.add(v.build({ jit: .03 }));
    const rot = pantalla(40, 7, 400, 70); rot.m.position.set(0, 50, -35.4); s.add(rot.m); rotular(rot, ['BANCO'], '#ffffff', '#124e89', 50);
    const XS = [-27, 0, 27], car = XS.map(() => { const p = pantalla(20, 24, 200, 240); s.add(p.m); return p; });
    const pinta = (p, tasa) => { const k = tasa.toFixed(2).replace('.', ','); if (p._k === k) return; p._k = k; const { g, cv, tex } = p; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 200, 240); g.fillStyle = '#3e8948'; g.fillRect(0, 0, 200, 60);
      g.fillStyle = '#ffffff'; g.font = 'bold 40px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FIJA', 100, 32); g.fillStyle = '#181425'; g.font = 'bold 50px monospace'; g.fillText(k + '%', 100, 125);
      g.fillStyle = '#5a6988'; g.font = 'bold 22px monospace'; g.fillText('HIPOTECA', 100, 195); tex.needsUpdate = true; };
    const T0 = [2.95, 2.9, 2.85], T1 = [2.85, 2.8, 2.75];
    const carteles = (k, kr) => XS.forEach((x, i) => { const ki = clamp(k * 1.6 - i * .3, 0, 1); car[i].m.position.set(x, lerp(48, 23, ss(ki)), -34); pinta(car[i], lerp(T0[i], T1[i], kr)); });
    const eur = pantalla(22, 5, 220, 50); s.add(eur.m); rotular(eur, ['EURÍBOR'], '#ffffff', '#e43b44', 34);
    const obj = pantalla(36, 5, 360, 50); s.add(obj.m); rotular(obj, ['OBJETIVO 2026'], '#181425', '#fee761', 34);
    const K = new Bloques(160, true), H = new Bloques(60), c = cam(46); s.add(K.im, H.im); const casas = [0, 1, 2, 3, 4].map(() => { const m = actor('casita_hipoteca', .55); s.add(m); return m; });
    const flecha = (k) => { eur.m.visible = k > 0; if (k > 0) { const h = 10 + 26 * k; flechaB(K, -30, 2, -12, h, 1.4, P.red); eur.m.position.set(-30, h + 12, -11); } };
    const barra = (k, t) => { obj.m.visible = k >= 0; rot.m.visible = true; casas.forEach(m => m.visible = false); if (k < 0) return; rot.m.visible = false; obj.m.position.set(0, 55, -30); H.pon(0, 48, -30, 60, 6, 2, P.ink); H.pon(-29.5 + 29.5 * k, 48, -29, 59 * k, 5, 2, P.lime);
      casas.forEach((m, i) => { const ki = clamp(k * 5 - i, 0, 1); if (ki <= 0) return; m.visible = true; m.position.set(-24 + i * 12, lerp(90, 56, ss(ki)), -28); m.rotation.y = .4; }); };
    return { s, c, upd(t) { carteles(1, 1); K.ini(); K.fin(); H.ini(); barra(-1, t); H.fin(); flecha(0); mira(c, [0, 38, 150], [0, 38, -34], .02); },
      acc: {
        carteles(lt, dur, t) { carteles(qd(lt, dur * .8), 0); K.ini(); flecha(0); K.fin(); H.ini(); barra(-1, t); H.fin(); const q = qd(lt, dur); mira(c, [lerp(-14, 0, q), lerp(40, 38, q), lerp(170, 150, q)], [0, lerp(40, 38, q), -34], .02); },
        pregunta(lt, dur, t) { carteles(1, 0); K.ini(); flecha(qd(lt, dur * .8)); if (lt > dur * .4) interrB(K, -12, 52, -10, 1.5, P.yellow); K.fin(); H.ini(); barra(-1, t); H.fin(); const q = qd(lt, dur); mira(c, [lerp(0, -12, q), lerp(38, 40, q), lerp(150, 140, q)], [lerp(0, -12, q), lerp(38, 40, q), -30], .02); },
        rebajas(lt, dur, t) { const k = qd(lt, dur * .85); carteles(1, k); K.ini(); flecha(0); K.fin(); H.ini(); barra(k, t); H.fin(); const q = qd(lt, dur); mira(c, [0, 36, lerp(150, 140, q)], [0, 36, -30], .02); },
      } };
  },
  // —— Hipotecas 2: una escalera de piedra que sube (el euríbor); una casita la escala y arriba espera el edificio del banco central con su palanca ——
  escalera_euribor: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a2a58, 0x4a6aa8, 0xd8a878]); s.fog = new THREE.Fog(0x8090b0, 220, 440);
    luces(s, { cielo: 0xffe8d0, suelo: 0x504040, amb: 1.35, sol: 0xffe0b8, int: 1.5, dir: [-60, 80, 70], sombra: 140 });
    const v = new Vox(); v.box(-140, -2, -80, 140, 0, 200, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dgreen : P.green);
    const N = 12; for (let i = 0; i < N; i++) v.box(-60 + i * 10, 0, -12, -50 + i * 10, 4 + i * 4.5, 8, (x, y) => y % 4 === 0 ? P.steel : P.silver);
    // banco central: columnas, frontón y anillo de estrellas
    v.box(70, 0, -40, 130, 6, -10, P.silver); for (let x = 74; x < 128; x += 9) v.box(x, 6, -16, x + 3, 46, -13, P.white); v.box(68, 46, -42, 132, 52, -10, P.silver);
    for (let i = 0; i < 9; i++) v.box(70 + i * 3.5, 52 + i * 2, -40, 130 - i * 3.5, 54 + i * 2, -12, P.white); v.box(70, 6, -40, 130, 46, -18, P.sand);
    s.add(v.build({ jit: .03 }));
    const ani = new Bloques(20, true), K = new Bloques(80), c = cam(46); s.add(ani.im, K.im); const casa = actor('casita_hipoteca', .9); s.add(casa);
    const cal = pantalla(14, 12, 168, 144); s.add(cal.m);
    const anillo = (t) => { ani.ini(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * .2; ani.pon(100 + Math.cos(a) * 8, 30 + Math.sin(a) * 8, -12.5, 1.6, 1.6, .8, P.yellow); } ani.pon(100, 30, -13, 20, 20, .4, P.navy); ani.fin(); };
    const sube = (k, t) => { const p = k * (N - 1), i = Math.floor(p), f = p - i, y0 = 4 + i * 4.5, y1 = 4 + Math.min(N - 1, i + 1) * 4.5; const hop = Math.sin(f * Math.PI) * 4;
      casa.position.set(-55 + p * 10, lerp(y0, y1, ss(f)) + 7 + hop, -2); casa.rotation.y = .5; return casa.position; };
    const palanca = (k) => { K.ini(); if (k > 0) flechaB(K, 76, 60, -8, 6 + 24 * k, 1.5, P.red); K.fin(); };
    return { s, c, upd(t) { anillo(t); const p = sube(1, t); palanca(0); cal.m.visible = false; mira(c, [0, 50, 200], [0, 50, -4], .02); },
      acc: {
        sube(lt, dur, t) { anillo(t); const p = sube(qd(lt, dur * .9), t); palanca(0); cal.m.visible = false; mira(c, [p.x + 6, p.y + 2, 165], [p.x, p.y + 2, -4], .02); },
        bce(lt, dur, t) { anillo(t); sube(1, t); palanca(qd(lt - dur * .25, dur * .5)); cal.m.visible = false;
          const q = qd(lt, dur); mira(c, [lerp(40, 100, q), lerp(56, 54, q), lerp(170, 160, q)], [lerp(50, 100, q), lerp(52, 54, q), -10], .02); },
      } };
  },
  // —— Hipotecas 3: dos tuberías con depósitos de cristal; la del euríbor llena la casa variable y la de otro índice, la casa fija ——
  dos_tuberias: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a3a68, 0x5a7ab8, 0xe0c0a0]); s.fog = new THREE.Fog(0x8090b0, 220, 440);
    luces(s, { cielo: 0xffffff, suelo: 0x605050, amb: 1.4, sol: 0xfff0d8, int: 1.4, dir: [-40, 90, 80], sombra: 120 });
    const v = new Vox(); v.box(-120, -2, -80, 120, 0, 200, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.tan : P.sand);
    for (const x0 of [-36, 24]) { for (let y = 0; y < 44; y++) for (let a = 0; a < 24; a++) { const g = a / 24 * 6.283, xx = Math.round(x0 + 6 + Math.cos(g) * 6), zz = Math.round(-20 + Math.sin(g) * 6); if (Math.sin(g) < 0 || y < 2 || y > 41) v.set(xx, y, zz, y < 2 || y > 41 ? P.steel : P.silver); }
      v.box(x0 + 5, 30, -14, x0 + 8, 33, 6, P.steel); v.box(x0 + 5, 8, 4, x0 + 8, 33, 7, P.steel); }
    s.add(v.build({ jit: .03 }));
    const casas = [-30, 30].map(x => { const m = actor('casita_hipoteca', 1.3); m.position.set(x, 9, 14); s.add(m); return m; });
    const et = ['EURÍBOR', 'OTRO ÍNDICE', 'VARIABLE', 'FIJA'].map((n, i) => { const p = pantalla(i < 2 ? 22 : 16, 4.5, i < 2 ? 220 : 160, 45); s.add(p.m); rotular(p, [n], '#ffffff', ['#e43b44', '#124e89', '#e43b44', '#124e89'][i], 30); return p; });
    et[0].m.position.set(-30, 48, -14); et[1].m.position.set(30, 48, -14); et[2].m.position.set(-30, 23, 22); et[3].m.position.set(30, 23, 22);
    const L = new Bloques(200, true), G = new Bloques(40), c = cam(46); s.add(L.im, G.im);
    const nivel = (kl, kr, t, flujo = true) => { L.ini(); [[-30, kl, P.red], [30, kr, P.blue]].forEach(([x, k, col], j) => { const h = 40 * k; L.pon(x, 2 + h / 2, -20, 10, h, 8, col); L.pon(x, 2 + h, -20, 10.2, .6, 8.2, P.white);
      if (flujo) for (let i = 0; i < 6; i++) { const u = (t * .9 + i / 6) % 1; L.pon(x + 0, 31.5, lerp(-14, 5, u), 1.4, 1.4, 1.4, col); L.pon(x, lerp(31.5, 9, u), 5.5, 1.4, 1.4, 1.4, col); } }); L.fin(); };
    const columnas = (k) => { G.ini(); if (k > 0) { [[-14, 2.2, P.amber], [14, 3.3, P.red]].forEach(([x, val, col], i) => { const h = val * 9 * clamp(k * 1.6 - i * .5, 0, 1); G.pon(x, h / 2, 40, 9, h, 9, col); G.pon(x, h + .4, 40, 9.6, .8, 9.6, P.white); }); } G.fin(); };
    const cj = ['HACE UN AÑO', 'AHORA'].map(n => { const p = pantalla(18, 4, 180, 40); s.add(p.m); rotular(p, [n], '#181425', '#ffffff', 24); p.m.visible = false; return p; });
    return { s, c, upd(t) { nivel(.85, .6, t); columnas(0); mira(c, [0, 30, 175], [0, 30, -6], .02); },
      acc: {
        indices(lt, dur, t) { et.forEach(p => p.m.visible = true); const k = qd(lt, dur * .8); nivel(lerp(.2, .85, k), lerp(.2, .55, k), t); columnas(0); cj.forEach(p => p.m.visible = false); const q = qd(lt, dur); mira(c, [lerp(-20, 0, q), lerp(34, 30, q), lerp(165, 178, q)], [0, 30, -6], .02); },
        hace_un_ano(lt, dur, t) { nivel(.85, .55, t, false); const k = qd(lt - .2, dur * .7); columnas(k); cj[0].m.visible = cj[1].m.visible = k > .8; et.forEach(p => p.m.visible = false); cj[0].m.position.set(-14, 34, 45.5); cj[1].m.position.set(14, 34, 45.5);
          const q = qd(lt, dur); mira(c, [0, lerp(30, 14, q), lerp(178, 140, q)], [0, lerp(30, 14, q), lerp(-6, 30, q)], .02); },
        final(lt, dur, t) { nivel(.85, .55, t); columnas(1); cj.forEach(p => p.m.visible = true); et.forEach(p => p.m.visible = false); const q = qd(lt, dur); mira(c, [0, lerp(14, 34, q), lerp(140, 190, q)], [0, lerp(14, 30, q), lerp(30, 0, q)], .02); },
      } };
  },

  // —— Mariah 1: estadio de noche; los focos barren el césped y se juntan sobre un micrófono de pie en el centro ——
  estadio_himno: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, 0x0b1028, 0x1a2050]); s.fog = new THREE.Fog(0x0b1028, 220, 460); estrellas(s, 120, 300, 60);
    luces(s, { cielo: 0xc0c8ff, suelo: 0x203020, amb: 1.2, sol: 0xfff0e0, int: 1.3, dir: [0, 120, 60], sombra: 120 });
    const v = new Vox(); v.box(-80, -2, -120, 80, 0, 80, (x, y, z) => (Math.abs(z) % 20 === 0) ? P.white : (((z + 200) >> 3) & 1 ? P.green : P.lime));
    for (let k = 0; k < 8; k++) { const y = k * 5, z0 = -128 - k * 6; v.box(-110, y, z0 - 6, 110, y + 5, z0, (x, yy, z) => hsh(x, yy, z) > .55 ? [P.red, P.navy, P.white, P.dslate][(x + z) & 3] : P.ink); }
    for (const sx of [-1, 1]) for (let k = 0; k < 8; k++) { const y = k * 5, x0 = sx * (90 + k * 6); v.box(Math.min(x0, x0 + sx * 6), y, -130, Math.max(x0, x0 + sx * 6), y + 5, 80, (x, yy, z) => hsh(x, yy, z) > .55 ? [P.red, P.navy, P.white, P.dslate][(x + z) & 3] : P.ink); }
    v.box(-14, 0, -14, 14, 3, 14, P.dslate); s.add(v.build({ jit: .04 }));
    const mic = actor('microfono_pie', 1.5); mic.position.set(0, 3 + 17, 0); s.add(mic);
    const L = new Bloques(400, true), K = new Bloques(60, true), c = cam(46); s.add(L.im, K.im);
    const focos = (k, t) => { L.ini(); for (let i = 0; i < 6; i++) { const bx = -100 + i * 40, by = 70, bz = -150; const tx = lerp(Math.sin(t * .7 + i) * 60, 0, k), tz = lerp(Math.cos(t * .6 + i * 2) * 50 - 30, 0, k); for (let j = 0; j < 30; j++) { const u = j / 29; if (u > .93) continue; L.pon(lerp(bx, tx, u), lerp(by, 6, u), lerp(bz, tz, u), .6 + u * .7, .6 + u * .7, .6 + u * .7, P.yellow); } }
      for (let a2 = 0; a2 < 18; a2++) { const g = a2 / 18 * 6.283; L.pon(Math.cos(g) * 9 * (1.4 - k * .4), 3.2, Math.sin(g) * 9 * (1.4 - k * .4), 1.6, .3, 1.6, k > .95 ? P.white : P.amber); }
      for (let i = 0; i < 160; i++) if (Math.sin(t * 9 + i * 7.1) > .93) { const a = hsh(i, 2, 2); L.pon(lerp(-100, 100, a), 6 + hsh(i, 3, 3) * 30, -132 - hsh(i, 4, 4) * 40, 1, 1, 1, P.white); } L.fin(); };
    return { s, c, upd(t) { focos(1, t); K.ini(); K.fin(); mira(c, [0, 30, 90], [0, 22, 0], .06); },
      acc: {
        vuelve(lt, dur, t) { const k = qd(lt, dur * .9); focos(k, t); K.ini(); K.fin(); mira(c, [lerp(30, 0, k), lerp(80, 30, k), lerp(170, 90, k)], [0, lerp(4, 22, k), 0], .06); },
        pregunta(lt, dur, t) { focos(1, t); K.ini(); if (lt > dur * .2) interrB(K, 0, 42, 0, 1.4, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [0, lerp(30, 34, q), lerp(90, 96, q)], [0, lerp(22, 30, q), 0], .06); },
      } };
  },
  // —— Mariah 2: un estadio cubierto en sepia (2002) con su marcador; los años corren hasta 2027, vuelve el color, el himno y el descanso con altavoces y fuegos ——
  estadio_2002: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a1008, 0x3a2810, 0x6a4a20]); s.fog = new THREE.Fog(0x3a2810, 200, 440);
    const hemi = luces(s, { cielo: 0xffd8a0, suelo: 0x403020, amb: 1.3, sol: 0xffe0b0, int: 1.4, dir: [20, 120, 80], sombra: 120 });
    const v = new Vox(); v.box(-80, -2, -110, 80, 0, 80, (x, y, z) => (Math.abs(z) % 20 === 0) ? P.white : (((z + 200) >> 3) & 1 ? P.green : P.lime));
    for (let k = 0; k < 7; k++) { const y = k * 5, z0 = -118 - k * 6; v.box(-110, y, z0 - 6, 110, y + 5, z0, (x, yy, z) => hsh(x, yy, z) > .6 ? P.tan : P.umber); }
    for (let a = 0; a < 60; a++) for (let r = 0; r < 3; r++) { const g = a / 60 * Math.PI; v.box(Math.round(Math.cos(g) * 130) - 2, Math.round(Math.sin(g) * 70) + 40 + r, -160, Math.round(Math.cos(g) * 130) + 2, Math.round(Math.sin(g) * 70) + 42 + r, -150, P.silver); }
    v.box(-30, 40, -146, 30, 70, -143, P.ink); s.add(v.build({ jit: .04 }));
    const mar = pantalla(56, 26, 448, 208); mar.m.position.set(0, 55, -142.5); s.add(mar.m);
    const marc = (txt, col) => rotular(mar, txt, col, '#181425', 54);
    const mic = actor('microfono_pie', 1.5); mic.position.set(0, 17, 0); s.add(mic); const alt = [-24, 24].map(x => { const m = actor('bafle_escenario', 1.4); m.position.set(x, 11, -6); s.add(m); return m; });
    const F = new Bloques(800, true), c = cam(46); s.add(F.im);
    const tinte = (k) => { s.background = cielo(k < .5 ? [0x1a1008, 0x3a2810, 0x6a4a20] : [0x05060f, 0x0b1028, 0x1a2050]); s.fog.color.set(k < .5 ? 0x3a2810 : 0x0b1028); };
    let sep = -1; const pon = (k) => { const ks = k < .5 ? 0 : 1; if (ks !== sep) { sep = ks; tinte(k); } };
    return { s, c, upd(t) { pon(1); marc(['2027'], '#fee761'); alt.forEach(m => m.visible = false); F.ini(); F.fin(); mira(c, [0, 30, 110], [0, 30, -60], .1); },
      acc: {
        flashback(lt, dur, t) { const k = clamp((lt - dur * .25) / (dur * .6), 0, 1); const y = Math.round(2002 + 25 * ss(k)); pon(k > .98 ? 1 : 0); marc([String(y)], k > .98 ? '#fee761' : '#e4a672'); alt.forEach(m => m.visible = false); F.ini(); F.fin();
          const q = qd(lt, dur); mira(c, [0, lerp(40, 36, q), lerp(130, 70, q)], [0, lerp(46, 52, q), -142], .06); },
        anuncio(lt, dur, t) { pon(1); marc(['EL', 'HIMNO'], '#ffffff'); alt.forEach(m => m.visible = false); F.ini(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + t; F.pon(Math.cos(a) * 9, 1, Math.sin(a) * 9, 2, .4, 2, P.yellow); } F.fin();
          const q = qd(lt, dur); mira(c, [lerp(30, 8, q), lerp(34, 32, q), lerp(110, 95, q)], [0, lerp(28, 30, q), -30], .04); },
        descanso(lt, dur, t) { pon(1); marc(['DESCANSO'], '#2ce8f5'); alt.forEach(m => m.visible = true); F.ini(); fuegos(F, t, -40, 40, 44, 66, -70, [P.yellow, P.cyan, P.red, P.white], 6, 2.2); for (let i = 0; i < 4; i++) { const u = (t * 1.5 + i / 4) % 1; for (const x of [-24, 24]) corcheaB(F, x + (x > 0 ? 1 : -1) * u * 10, 22 + u * 18, -2, .9, P.cyan); } F.fin();
          const q = qd(lt, dur); mira(c, [0, lerp(32, 36, q), lerp(110, 125, q)], [0, lerp(32, 36, q), -20], .04); },
      } };
  },
  // —— Mariah 3: una tienda en diciembre; altavoces en el techo sueltan notas, árbol de Navidad, gente con bolsas y nueve balones que se encienden ——
  tienda_villancico: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x2a1a28); s.fog = new THREE.Fog(0x2a1a28, 200, 400);
    luces(s, { cielo: 0xfff0e0, suelo: 0x403040, amb: 1.45, sol: 0xfff0d8, int: 1.3, dir: [20, 100, 80], sombra: 110 });
    const v = new Vox(); v.box(-90, -2, -60, 90, 0, 140, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.silver : P.white); v.box(-90, 0, -62, 90, 70, -60, (x, y) => y % 10 < 1 ? P.crimson : P.rose);
    for (const x0 of [-70, 34]) for (let y = 4; y < 40; y += 12) { v.box(x0, y, -58, x0 + 36, y + 1, -48, P.brown); for (let x = x0 + 2; x < x0 + 34; x += 5) v.box(x, y + 1, -56, x + 3, y + 6, -52, [P.red, P.lime, P.cyan, P.amber, P.plum][(x + y) % 5]); }
    abeto(v, 0, -44, 34); v.box(-90, 66, -60, 90, 68, 140, P.night); s.add(v.build({ jit: .04 }));
    const alt = [-40, 40].map(x => { const m = actor('bafle_escenario', .9); m.position.set(x, 58, -30); m.rotation.x = .4; s.add(m); return m; });
    const balones = Array.from({ length: 9 }, () => { const m = actor('balon_ovalado', .8); s.add(m); return m; }); const Pd = new Bloques(20, true); s.add(Pd.im);
    const N = new Bloques(200, true), W = new Bloques(200), L = new Bloques(60, true), c = cam(46); s.add(N.im, W.im, L.im);
    const notas = (k, t) => { N.ini(); if (k > 0) for (let i = 0; i < 14; i++) { const u = (t * .35 + i / 14) % 1, x0 = i % 2 ? 40 : -40; corcheaB(N, x0 + Math.sin(u * 6 + i) * 18 * u - (x0 > 0 ? 1 : -1) * u * 30, 54 - u * 40, -28 + u * 40, .9, [P.yellow, P.cyan, P.white, P.pink][i % 4]); } N.fin(); };
    const gente = (t) => { W.ini(); for (let i = 0; i < 7; i++) { const x = ((i * 31 + t * (3 + i % 3) * (i % 2 ? 1 : -1)) % 120 + 120) % 120 - 60, z = -10 + i * 7; persona(W, x, 0, z, [P.navy, P.crimson, P.dgreen, P.plum, P.orange][i % 5], { s: 1.5, pelo: [P.ink, P.dbrown, P.brown][i % 3] }); W.pon(x + 1.8, 3.5, z, 1.6, 2.2, 1.2, [P.red, P.amber, P.lime][i % 3]); } W.fin(); };
    const luces2 = (t) => { L.ini(); for (let i = 0; i < 30; i++) { const a = i * 1.1, h = i / 30 * 30; const on = ((i + Math.floor(t * 4)) % 3) === 0; L.pon(Math.cos(a) * (12 - h * .38), 3 + h, -44 + Math.sin(a) * (12 - h * .38), 1, 1, 1, on ? P.yellow : [P.red, P.cyan, P.white][i % 3]); } L.fin(); };
    const fila = (k, t) => { Pd.ini(); balones.forEach((m, i) => { const ki = clamp(k * 9 - i, 0, 1); m.visible = k >= 0 && ki > 0; const x = -36 + i * 9; m.position.set(x, lerp(54, 27, ss(ki)), 16); m.rotation.set(0, ki > .99 ? t * 1.5 + i : 0, 0); m.scale.setScalar(ki > .99 && i === 8 ? .8 * (1 + Math.sin(t * 8) * .1) : .8);
      if (k >= 0) Pd.pon(x, 11, 16, 4, 22, 4, ki > .99 ? (i === 8 ? P.yellow : P.amber) : P.slate); }); Pd.fin(); };
    return { s, c, upd(t) { notas(1, t); gente(t); luces2(t); fila(-1, t); mira(c, [0, 30, 120], [0, 30, -30], .1); },
      acc: {
        suena(lt, dur, t) { notas(1, t); gente(t); luces2(t); fila(-1, t); const q = qd(lt, dur); mira(c, [lerp(-30, 0, q), lerp(26, 30, q), lerp(110, 125, q)], [0, lerp(26, 32, q), -30], .1); },
        novena(lt, dur, t) { notas(1, t); gente(t); luces2(t); fila(clamp(lt / (dur * .75), 0, 1), t); const q = qd(lt, dur); mira(c, [0, lerp(32, 30, q), lerp(140, 150, q)], [0, lerp(32, 30, q), 0], .04); },
        final(lt, dur, t) { notas(1, t); gente(t); luces2(t); fila(1, t); const q = qd(lt, dur); mira(c, [0, lerp(30, 44, q), lerp(150, 170, q)], [0, lerp(30, 34, q), lerp(0, -20, q)], .04); },
      } };
  },
});

// ———————————— 10/12/2026: el juego en la nube (GTA 6 sin consola), la alerta de estafas de WhatsApp y la remontada de la Sub-17 ————————————
// pantalla de un juego de mundo abierto genérico: atardecer, carretera con palmeras y un coche rojo, minimapa (sin marcas)
function juegoTV(P2, t, o = {}) { const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height, hz = H2 * .48;
  const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#68386c'); gr.addColorStop(.6, '#f6757a'); gr.addColorStop(1, '#feae34'); g.fillStyle = gr; g.fillRect(0, 0, W2, hz);
  g.fillStyle = '#fee761'; g.beginPath(); g.arc(W2 * .7, hz - H2 * .06, H2 * .1, 0, 7); g.fill(); g.fillStyle = '#0099db'; g.fillRect(0, hz - H2 * .03, W2, H2 * .05);
  g.fillStyle = '#3e2731'; g.fillRect(0, hz + H2 * .02, W2, H2); g.fillStyle = '#5a6988'; g.beginPath(); g.moveTo(W2 * .45, hz + H2 * .02); g.lineTo(W2 * .55, hz + H2 * .02); g.lineTo(W2, H2); g.lineTo(0, H2); g.fill();
  g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const u = ((i / 6 + t * .6) % 1), y = hz + H2 * .02 + u * u * (H2 * .5), w = 2 + u * W2 * .02, h = 2 + u * H2 * .06; g.fillRect(W2 / 2 - w / 2, y, w, h); }
  for (let i = 0; i < 4; i++) { const u = ((i / 4 + t * .35) % 1), y = hz + u * u * (H2 * .5), sx = i % 2 ? 1 : -1, x = W2 / 2 + sx * (W2 * .08 + u * W2 * .5), h = 6 + u * H2 * .5; g.fillStyle = '#262b44'; g.fillRect(x - 1 - u * 2, y - h, 2 + u * 4, h);
    g.fillStyle = '#265c42'; for (let k = -2; k <= 2; k++) g.fillRect(x + k * u * 8 - u * 6, y - h - u * 3 + Math.abs(k) * u * 3, u * 12, u * 4); }
  const cx = W2 / 2 + Math.sin(t * 1.3) * W2 * .05, cy = H2 * .82; g.fillStyle = '#e43b44'; g.fillRect(cx - W2 * .07, cy - H2 * .07, W2 * .14, H2 * .09); g.fillStyle = '#a22633'; g.fillRect(cx - W2 * .05, cy - H2 * .12, W2 * .1, H2 * .06);
  g.fillStyle = '#181425'; g.fillRect(cx - W2 * .07, cy + H2 * .015, W2 * .03, H2 * .03); g.fillRect(cx + W2 * .04, cy + H2 * .015, W2 * .03, H2 * .03);
  if (o.hud !== false) { g.fillStyle = '#181425'; g.fillRect(W2 * .04, H2 * .66, W2 * .16, W2 * .16); g.fillStyle = '#3e8948'; g.fillRect(W2 * .05, H2 * .66 + W2 * .01, W2 * .14, W2 * .14); g.fillStyle = '#fee761'; g.fillRect(W2 * .11, H2 * .66 + W2 * .07, W2 * .02, W2 * .02); g.fillStyle = '#63c74d'; g.fillRect(W2 * .75, H2 * .06, W2 * .2, H2 * .03); }
  tex.needsUpdate = true; }
// burbuja de chat de bloques (con pico); pin de mapa
function burbujaB(B, x, y, z, w, h, col, dch = true) { B.pon(x, y, z, w, h, 1.2, col); B.pon(x + (dch ? 1 : -1) * (w / 2 - 1), y - h / 2 - .6, z, 1.6, 1.2, 1.2, col); B.pon(x - w * .2, y + h * .12, z + .65, w * .5, .5, .2, P.slate); B.pon(x - w * .1, y - h * .15, z + .65, w * .65, .5, .2, P.slate); }
function pinB(B, x, y, z, s, col) { B.pon(x, y + 3 * s, z, 3.4 * s, 3.4 * s, 1.6 * s, col); B.pon(x, y + 3 * s, z + .9 * s, 1.2 * s, 1.2 * s, .2 * s, P.white); B.pon(x, y + 1.1 * s, z, 1.6 * s, 1.4 * s, 1.2 * s, col); B.pon(x, y + .2 * s, z, .7 * s, .6 * s, .7 * s, col); }
// futbolista Sub-17 genérico (rayas opcionales, sin escudos ni caras)
function jugador17V(c1, c2, pan, med) { const g = new THREE.Group(), v = new Vox(), cam = (x) => (c2 && (x & 1)) ? c2 : c1;
  v.box(-2, 7, -1, 2, 13, 1, (x) => cam(x)); v.box(-3, 9, -1, -2, 13, 1, c1); v.box(2, 9, -1, 3, 13, 1, c1); v.box(-3, 7, -1, -2, 9, 1, P.skin); v.box(2, 7, -1, 3, 9, 1, P.skin); v.box(-2, 6, -1, 2, 8, 1, pan);
  v.box(-1, 13, -1, 1, 14, 1, P.skin); v.box(-2, 14, -2, 2, 17, 2, P.skin); v.box(-2, 17, -2, 2, 18, 2, P.ink); v.box(-2, 15, -2, 2, 17, -1, P.ink);
  g.add(v.build({ jit: .03 }));
  for (const sx of [-1, 1]) { const p = new Vox(); p.box(-1, -6, -1, 1, 0, 1, (x, y) => y < -5 ? P.ink : y < -2 ? med : P.skin); const h = new THREE.Group(); h.add(p.build({ jit: .03 })); h.position.set(sx, 6, 0); if (sx > 0) h.name = 'pierna'; g.add(h); }
  return g; }
Object.assign(FAB, {
  // —— nube: mando inalámbrico genérico, armario de servidores con rejilla, router con antenas y caja de juego con etiqueta de precio ——
  mando_nube: () => { const v = new Vox(); v.box(-6, -2, -2, 6, 2, 2, P.ink); v.box(-8, -5, -2, -3, 1, 2, P.ink); v.box(3, -5, -2, 8, 1, 2, P.ink);
    v.box(-6, 0, 2, -4, 1, 3, P.slate); v.box(-5, -1, 2, -4, 2, 3, P.slate); v.set(4, 1, 2, P.lime); v.set(6, 0, 2, P.red); v.set(5, -1, 2, P.blue); v.set(5, 1, 2, P.yellow); v.box(-1, 0, 2, 1, 1, 3, P.white); v.luz(P.white);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  rack_datos: () => { const v = new Vox(); v.box(-5, 0, -5, 5, 30, 5, P.night); v.box(-5, 30, -5, 5, 31, 5, P.steel);
    for (let y = 2; y < 29; y += 3) { v.box(-4, y, 5, 4, y + 2, 6, P.dslate); for (let x = -3; x < 3; x += 2) v.set(x, y + 1, 6, P.ink); }
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
  router_wifi: () => { const v = new Vox(); v.box(-6, 0, -3, 6, 2, 3, P.white); v.box(-6, 2, -3, 6, 3, 3, P.silver); for (const x of [-5, 4]) v.box(x, 3, -2, x + 1, 11, -1, P.ink);
    for (let x = -3; x <= 3; x += 2) v.set(x, 1, 3, P.lime); v.luz(P.lime); const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  caja_juego: () => { const v = new Vox(); v.box(-5, -7, -1, 5, 7, 1, (x, y, z) => z === 0 && y > -6 && y < 6 && x > -4 && x < 4 ? (y > 2 ? P.orange : y > -2 ? P.pink : P.plum) : P.blue);
    v.box(-4, 5, 1, 4, 6, 2, P.white); v.box(3, -8, 1, 8, -4, 2, P.yellow); v.box(4, -7, 2, 7, -5, 3, P.ink);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  // —— estafas: móvil gigante (pantalla aparte), escudo con exclamación, interruptor de pared con 'palanca' y barquito de reparto ——
  movil_alerta: () => { const v = new Vox(); v.box(-11, 0, -2, 11, 44, 2, (x, y) => (y === 0 || y === 43 || Math.abs(x) === 11) ? P.slate : P.ink); v.box(-3, 41, 2, 3, 42, 3, P.dslate);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
  escudo_alerta: () => { const v = new Vox(); for (let y = -8; y <= 8; y++) { const r = y > 0 ? 7 : Math.max(0, 7 + y * .85); for (let x = -7; x <= 7; x++) if (Math.abs(x) <= r) v.box(x, y, -1, x + 1, y + 1, 1, Math.abs(x) >= r - 1 || y === 8 ? P.amber : P.red); }
    v.box(-1, -1, 1, 1, 6, 2, P.white); v.box(-1, -4, 1, 1, -2, 2, P.white); v.luz(P.white);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  interruptor: () => { const v = new Vox(); v.box(-7, -12, -1, 7, 12, 1, P.white); v.box(-4, -9, 1, 4, 9, 2, P.silver);
    const g = new THREE.Group(); g.add(v.build({ jit: .03 })); const p = new Vox(); p.box(-2, 0, -1, 2, 9, 2, P.dslate); p.box(-2, 7, -1, 2, 9, 2, P.steel); const ph = new THREE.Group(); ph.add(p.build({ jit: .03 })); ph.position.set(0, 0, 2); ph.name = 'palanca'; g.add(ph); return g; },
  barco_correo: () => { const v = new Vox(); for (let x = -12; x <= 12; x++) { const h = 4 - Math.floor(Math.abs(x) / 5); for (let z = -4; z <= 4; z++) if (Math.abs(z) <= 4 - Math.max(0, Math.abs(x) - 8)) v.box(x, 4 - h, z, x + 1, 5, z + 1, x > 8 ? P.white : P.navy); }
    v.box(-6, 5, -3, 2, 11, 3, P.white); v.box(-5, 8, 3, 1, 10, 4, P.cyan); v.box(-4, 11, -1, -2, 15, 1, P.red); v.luz(P.cyan);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
  // —— Sub-17: rojo (España, genérico), rayas celestes (Argentina, genérico), portero y medalla de plata ——
  jugador17_r: () => jugador17V(P.red, null, P.navy, P.navy), jugador17_c: () => jugador17V(P.white, 0x75c6ef, P.ink, P.white), portero17: () => jugador17V(P.yellow, null, P.ink, P.yellow),
  medalla_plata: () => { const v = new Vox(); for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) { const d = Math.hypot(x, y); if (d <= 6.3) v.box(x, y, -1, x + 1, y + 1, d < 4 ? 1 : 2, d > 5.2 ? P.steel : (hsh(x, y, 2) > .8 ? P.white : P.silver)); }
    v.box(-4, 6, 0, -2, 18, 1, P.red); v.box(2, 6, 0, 4, 18, 1, P.red); v.box(-2, 6, 0, 2, 18, 1, P.yellow);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .04 })); return w; },
});
Object.assign(FABE, {
  // —— Nube 1: salón de noche; la tele grande juega a un mundo abierto y el mueble de debajo está vacío (no hay consola) ——
  salon_nube: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1a1428); s.fog = new THREE.Fog(0x1a1428, 200, 420);
    luces(s, { cielo: 0xd8c8ff, suelo: 0x403040, amb: 1.35, sol: 0xffe0c0, int: 1.1, dir: [40, 90, 90], sombra: 110 });
    const v = new Vox(); v.box(-90, -2, -60, 90, 0, 200, (x, y, z) => (z >> 2) & 1 ? P.brown : P.tan);
    v.box(-90, 0, -44, 90, 80, -40, (x, y) => (x % 16 === 0) ? P.plum : P.umber);
    v.box(-34, 0, -40, 34, 12, -28, P.dbrown); v.box(-30, 2, -29, -4, 10, -28, P.ink); v.box(4, 2, -29, 30, 10, -28, P.ink);   // mueble con dos huecos vacíos
    v.box(-28, 13, -40, 28, 44, -38, P.ink);   // marco de la tele
    v.box(-30, 0, 40, 30, 7, 54, P.navy); v.box(-30, 7, 50, 30, 13, 54, P.navy); v.box(-32, 0, 40, -28, 12, 54, P.night); v.box(28, 0, 40, 32, 12, 54, P.night);
    v.box(56, 0, -38, 60, 34, -34, P.dslate); v.box(52, 34, -40, 64, 40, -32, P.amber); v.luz(P.amber);
    s.add(v.build({ jit: .03 }));
    const tv = pantalla(54, 29, 216, 116); tv.m.position.set(0, 28.5, -37.8); s.add(tv.m);
    const mando = actor('mando_nube', .55); s.add(mando);
    const K = new Bloques(80, true), W = new Bloques(10), c = cam(46); s.add(K.im, W.im);
    const gente = (t) => { W.ini(); persona(W, -6, 7, 44, P.crimson, { s: 1.9, pelo: P.ink }); persona(W, 10, 7, 44, P.dgreen, { s: 1.8, pelo: P.dbrown }); W.fin(); mando.position.set(-3, 14 + Math.sin(t * 6) * .25, 40); mando.rotation.set(-.6, Math.sin(t * 3) * .15, 0); };
    const fantasma = (k, t) => { K.ini(); if (k > 0) { const on = Math.sin(t * 6) > -.3; for (const x0 of [-17, 17]) { for (let i = 0; i < 6; i++) { K.pon(x0 - 9 + i * 3.6, 9.6, -27.6, 2, .5, .4, on ? P.red : P.crimson); K.pon(x0 - 9 + i * 3.6, 2.4, -27.6, 2, .5, .4, on ? P.red : P.crimson); }
        K.pon(x0 - 11, 6, -27.6, .5, 7, .4, P.red); K.pon(x0 + 11, 6, -27.6, .5, 7, .4, P.red); }
      if (k > .3) interrB(K, 0, 13, -26, 1.1, P.yellow); } K.fin(); };
    return { s, c, upd(t) { juegoTV(tv, t); gente(t); fantasma(0, t); mira(c, [0, 30, 125], [0, 34, -30], .06); },
      acc: {
        sin_consola(lt, dur, t) { juegoTV(tv, t); gente(t); fantasma(0, t); const q = qd(lt, dur); mira(c, [lerp(10, 0, q), lerp(28, 30, q), lerp(140, 120, q)], [0, lerp(36, 34, q), -30], .06); },
        pregunta(lt, dur, t) { juegoTV(tv, t); gente(t); fantasma(qd(lt, dur * .5), t); const q = qd(lt, dur); mira(c, [0, lerp(30, 20, q), lerp(120, 45, q)], [0, lerp(34, 1, q), -30], .06); },
      } };
  },
  // —— Nube 2: centro de datos; pasillo de armarios con luces; uno mueve el juego y manda fotogramas por un cable a una tele ——
  centro_datos: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0e1c); s.fog = new THREE.Fog(0x0b0e1c, 120, 330);
    luces(s, { cielo: 0xa0c8ff, suelo: 0x202840, amb: 1.25, sol: 0xc8e0ff, int: 1.0, dir: [20, 100, 60], sombra: 140 });
    const v = new Vox(); v.box(-70, -2, -240, 70, 0, 160, (x, y, z) => ((x >> 2) + (z >> 2)) & 1 ? P.dslate : P.slate);
    for (let z = -220; z < 140; z += 12) { v.box(-70, 0, z, -64, 60, z + 1, P.night); v.box(64, 0, z, 70, 60, z + 1, P.night); }
    v.box(-2, 58, -230, 2, 60, 140, P.amber);   // bandeja de cables por el techo
    s.add(v.build({ jit: .03 }));
    const RZ = []; for (let z = -200; z <= 100; z += 12) RZ.push(z);
    const racks = []; for (const sx of [-1, 1]) for (const z of RZ) { const m = actor('rack_datos', 1); m.position.set(sx * 20, 0, z); m.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2; s.add(m); racks.push(m); }
    const yo = actor('rack_datos', 1.3); yo.position.set(0, 0, -150); s.add(yo);
    const scr = pantalla(16, 9, 128, 72); scr.m.position.set(0, 46, -143); s.add(scr.m);
    const tv = pantalla(26, 15, 160, 90); tv.m.position.set(-5, 24, 50); tv.m.rotation.y = .55; s.add(tv.m);
    const L = new Bloques(900, true), c = cam(46); s.add(L.im);
    const leds = (t, hot) => { L.ini(); let i = 0; for (const sx of [-1, 1]) for (const z of RZ) for (let y = 3; y < 29; y += 3) { i++; const on = hsh(i, Math.floor(t * 5 + i * .3), 1) > .5; L.pon(sx * 14.3, y + 1, z + (i % 3) * 2 - 2, .3, .6, .9, on ? (i % 7 === 0 ? P.amber : P.lime) : P.dgreen); }
      for (let y = 4; y < 38; y += 4) L.pon(-3 + (y % 8) / 2, y, -143.2, 1, 1, .4, Math.sin(t * 10 + y) > 0 ? P.cyan : P.blue); };
    const fotos = (k, t) => { if (k <= 0) return; const cols = [P.orange, P.pink, P.yellow, P.blue, P.plum]; for (let i = 0; i < 16; i++) { const u = (t * .7 + i / 16) % 1; if (u > k) continue; const z = lerp(-143, 48, u), y = lerp(41, 26, u * u), x = lerp(0, -5, u * u); L.pon(x, y, z, 4, 2.6, .5, cols[i % 5]); } };
    return { s, c, upd(t) { juegoTV(scr, t, { hud: false }); juegoTV(tv, t); leds(t); fotos(1, t); L.fin(); mira(c, [0, 30, 120], [0, 30, -60], .04); },
      acc: {
        servidores(lt, dur, t) { juegoTV(scr, t, { hud: false }); tv.m.visible = false; leds(t); L.fin(); const q = qd(lt, dur); mira(c, [lerp(6, 0, q), lerp(26, 34, q), lerp(110, -60, q)], [0, lerp(26, 38, q), -150], .04); },
        video(lt, dur, t) { juegoTV(scr, t, { hud: false }); tv.m.visible = true; if (lt > dur * .4) juegoTV(tv, t); else rotular(tv, [' '], '#181425', '#181425', 20); leds(t); fotos(clamp(lt / (dur * .45), 0, 1), t); L.fin();
          const q = qd(lt, dur); mira(c, [lerp(10, 9, q), lerp(36, 32, q), lerp(120, 150, q)], [lerp(-1, -3, q), lerp(34, 28, q), lerp(-60, 0, q)], .04); },
      } };
  },
  // —— Nube 3: de noche; el centro de datos al fondo y una casa delante, unidos por un cable en postes; los botones van, los fotogramas vuelven; el cable se ensancha ——
  ruta_datos: () => {
    const s = new THREE.Scene(); s.background = cielo([0x0b1028, 0x1a2050, 0x3a3a78]); s.fog = new THREE.Fog(0x1a2050, 240, 480); estrellas(s, 140, 300, 50);
    luces(s, { cielo: 0xc8d0ff, suelo: 0x203040, amb: 1.35, sol: 0xffe8d0, int: 1.2, dir: [-30, 90, 90], sombra: 160 });
    const v = new Vox(); v.box(-160, -2, -260, 160, 0, 220, (x, y, z) => hsh(x >> 2, 0, z >> 2) > .5 ? P.dgreen : P.teal);
    v.box(-26, 0, -210, 26, 30, -176, (x, y) => (y % 6 === 0) ? P.silver : P.steel); for (let x = -22; x < 22; x += 9) v.box(x, 30, -204, x + 6, 33, -196, P.dslate);
    for (let x = -22; x < 22; x += 4) v.box(x, 6, -176, x + 2, 24, -175, P.cyan); v.luz(P.cyan);
    v.box(-14, 0, -20, 14, 16, 4, P.sand); for (let y = 0; y < 9; y++) v.box(-16 + y, 16 + y, -22, 16 - y, 17 + y, 6, P.red); v.box(-10, 5, 4, -2, 12, 5, P.amber); v.box(3, 0, 4, 8, 10, 5, P.dbrown); v.luz(P.amber);
    for (let z = -160; z < -20; z += 28) v.box(-1, 0, z, 1, 26, z + 2, P.dbrown);
    s.add(v.build({ jit: .03 }));
    const rou = actor('router_wifi', .8); rou.position.set(0, 27, -6); s.add(rou);
    const caja = actor('caja_juego', .8); s.add(caja);
    const L = new Bloques(600, true), c = cam(46); s.add(L.im);
    const yC = (z) => 25 - Math.cos((z + 95) / 75 * 1.5) * 2.5;
    const cable = (gros) => { const r = lerp(.6, 3.4, gros); for (let z = -176; z <= -20; z += 2) L.pon(0, yC(z), z, r, r, 2.1, gros > .05 ? 0x2a3a78 : P.ink); };
    const viaje = (n, t, vel = .45, rad = 0) => { for (let i = 0; i < n; i++) { const u = (t * vel + i / n) % 1, ida = i % 2 === 0, z = ida ? lerp(-20, -176, u) : lerp(-176, -20, u), y = yC(z) + (ida ? 1 : -1) * (1.2 + rad);
        L.pon(0, y, z, ida ? 2.4 : 3.6, ida ? 2.4 : 2.6, ida ? 2.4 : 1.4, ida ? P.cyan : P.yellow); } };
    const cajas = (k, t) => { caja.visible = k > 0; if (k <= 0) return; caja.position.set(6, lerp(70, 26, ss(clamp(k * 1.6, 0, 1))), 18); caja.rotation.set(0, .5 + Math.sin(t) * .3, 0);
      const kc = clamp((k - .45) / .4, 0, 1), cx = -18, cy = lerp(28, 20, ss(kc)), sc = Math.max(.01, 1 - kc); L.pon(cx, cy, 16, 16 * sc, 4 * sc, 10 * sc, P.ink); L.pon(cx, cy + 2.1 * sc, 16, 16 * sc, .4, 10 * sc, P.slate); L.pon(cx + 5 * sc, cy, 21.1 * sc, 2 * sc, .8 * sc, .4, P.lime);
      if (k > .2 && sc > .05) for (let i = -5; i <= 5; i++) { L.pon(cx + i * 1.5 * sc, cy + i * 1.1 * sc, 22, 1.5 * sc, 1.5 * sc, 1, P.red); L.pon(cx + i * 1.5 * sc, cy - i * 1.1 * sc, 22, 1.5 * sc, 1.5 * sc, 1, P.red); } };
    return { s, c, upd(t) { L.ini(); cable(0); viaje(6, t); L.fin(); cajas(0, t); mira(c, [-50, 70, 110], [0, 20, -90], .04); },
      acc: {
        ida_vuelta(lt, dur, t) { L.ini(); cable(0); viaje(4, t, .5); L.fin(); cajas(0, t); const q = qd(lt, dur); mira(c, [lerp(-30, -50, q), lerp(50, 70, q), lerp(80, 110, q)], [0, lerp(24, 20, q), lerp(-70, -90, q)], .04); },
        megas(lt, dur, t) { const k = qd(lt, dur * .6); L.ini(); cable(k); viaje(Math.round(lerp(4, 20, k)), t, .5, k * 1.4); L.fin(); cajas(0, t); rou.rotation.y = Math.sin(t * 2) * .2; const q = qd(lt, dur); mira(c, [lerp(-50, -40, q), lerp(70, 60, q), lerp(110, 100, q)], [0, 22, -90], .04); },
        compra(lt, dur, t) { L.ini(); cable(1); viaje(12, t, .5, 1.4); cajas(clamp(lt / (dur * .8), .01, 1), t); L.fin(); const q = qd(lt, dur); mira(c, [lerp(-40, 0, q), lerp(60, 40, q), lerp(100, 120, q)], [0, lerp(22, 24, q), lerp(-90, 0, q)], .04); },
        final(lt, dur, t) { L.ini(); cable(1); viaje(14, t, .5, 1.4); L.fin(); cajas(0, t); const q = qd(lt, dur); mira(c, [lerp(0, -50, q), lerp(40, 75, q), lerp(120, 115, q)], [0, lerp(24, 18, q), lerp(0, -90, q)], .04); },
      } };
  },
});
// pantalla de chat genérica (sin logotipos): cabecera, burbujas y, si hace falta, el aviso rojo de posible estafa
function chatP(P2, n, aviso, t) { const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height, k = `${n}|${aviso}|${aviso ? Math.floor(t * 4) % 2 : 0}`; if (P2._k === k) return; P2._k = k;
  g.fillStyle = '#c8b898'; g.fillRect(0, 0, W2, H2); g.fillStyle = '#265c42'; g.fillRect(0, 0, W2, H2 * .1); g.fillStyle = '#c0cbdc'; g.beginPath(); g.arc(W2 * .14, H2 * .05, H2 * .03, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; g.font = `bold ${Math.round(H2 * .035)}px monospace`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('+?? ??? ???', W2 * .25, H2 * .05);
  for (let i = 0; i < n; i++) { const y = H2 * (.15 + i * .13); g.fillStyle = '#ffffff'; g.fillRect(W2 * .06, y, W2 * .62, H2 * .09); g.fillStyle = '#8b9bb4'; g.fillRect(W2 * .1, y + H2 * .025, W2 * .5, H2 * .012); g.fillRect(W2 * .1, y + H2 * .05, W2 * .36, H2 * .012); }
  if (aviso) { g.fillStyle = 'rgba(24,20,37,.55)'; g.fillRect(0, H2 * .1, W2, H2 * .9); const on = Math.floor(t * 4) % 2; g.fillStyle = on ? '#e43b44' : '#a22633'; g.fillRect(W2 * .06, H2 * .62, W2 * .88, H2 * .22);
    g.fillStyle = '#ffffff'; g.font = `bold ${Math.round(H2 * .05)}px monospace`; g.textAlign = 'center'; g.fillText('¡CUIDADO!', W2 / 2, H2 * .69); g.font = `bold ${Math.round(H2 * .032)}px monospace`; g.fillText('POSIBLE ESTAFA', W2 / 2, H2 * .77); }
  tex.needsUpdate = true; }
Object.assign(FABE, {
  // —— Estafas 1: plaza al anochecer; un móvil gigante recibe mensajes de un número desconocido; el último se vuelve rojo y salta el escudo ——
  movil_gigante: () => {
    const s = new THREE.Scene(); s.background = cielo([0x1a2050, 0x5a4a88, 0xf0a070]); s.fog = new THREE.Fog(0x8a6a90, 200, 420);
    luces(s, { cielo: 0xffe0d0, suelo: 0x504050, amb: 1.4, sol: 0xffd0a0, int: 1.3, dir: [-60, 70, 90], sombra: 120 });
    const v = new Vox(); v.box(-120, -2, -120, 120, 0, 200, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.silver : P.steel); v.box(-16, 0, -26, 16, 4, -14, P.dslate);
    for (const [x0, w, h] of [[-110, 30, 70], [-72, 24, 54], [50, 26, 62], [84, 30, 80]]) v.box(x0, 0, -110, x0 + w, h, -90, (x, y) => (y % 6 < 2 && x % 4 < 2) ? P.amber : P.night);
    v.box(32, 0, -4, 48, 4, 10, P.dslate); s.add(v.build({ jit: .03 }));
    const mov = actor('movil_alerta', .8); mov.position.set(0, 4, -20); s.add(mov);
    const scr = pantalla(16.8, 32.8, 168, 328); scr.m.position.set(0, 4 + 22 * .8, -20 + 2.05 * .8 + .1); s.add(scr.m);
    const esc = actor('escudo_alerta', .9); s.add(esc);
    const mov2 = actor('movil_alerta', .4); mov2.position.set(40, 4, 4); mov2.rotation.y = -.3; s.add(mov2); const peq = pantalla(8.4, 16.4, 84, 164); peq.m.position.set(40 + .4, 4 + 22 * .4, 4 + 1); peq.m.rotation.y = -.3; s.add(peq.m);
    const B = new Bloques(80, true), W = new Bloques(10), K = new Bloques(60, true), c = cam(46); s.add(B.im, W.im, K.im);
    const burb = (n, t, rojo) => { B.ini(); for (let i = 0; i < n; i++) { const u = clamp(n - i - (t % 1), 0, 1), z = -16 + 10 * Math.min(1, (n - i) * .5); const y = 40 - i * 6.5; burbujaB(B, -9 - i * 1.5, y, z, 10, 4, (rojo && i === n - 1) ? P.red : P.white, false); } B.fin(); };
    const gente = (t) => { W.ini(); W.fin(); };
    return { s, c, upd(t) { chatP(scr, 3, true, t); burb(0, t); esc.visible = false; gente(t); chatP(peq, 1, false, 0); K.ini(); K.fin(); mira(c, [0, 30, 110], [0, 30, -20], .02); },
      acc: {
        alerta(lt, dur, t) { const n = Math.min(3, 1 + Math.floor(lt / (dur * .25))), av = lt > dur * .6; chatP(scr, n, av, t); burb(av ? 3 : n, t, av); esc.visible = av; if (av) { const k = clamp((lt - dur * .6) / .4, 0, 1); esc.position.set(lerp(0, 15, ss(k)), lerp(30, 36, ss(k)), -8); esc.rotation.y = Math.sin(t * 3) * .3; esc.scale.setScalar(.7 * (1 + Math.sin(t * 9) * .05)); }
          gente(t); chatP(peq, 1, false, 0); K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [lerp(-8, 0, q), lerp(28, 30, q), lerp(95, 85, q)], [0, lerp(34, 33, q), -20], .02); },
        pregunta(lt, dur, t) { chatP(scr, 3, true, t); burb(3, t, true); esc.visible = true; esc.position.set(15, 36, -8); esc.scale.setScalar(.7); esc.rotation.y = Math.sin(t * 3) * .3; gente(t); chatP(peq, 1, false, 0);
          K.ini(); if (lt > dur * .3) interrB(K, 40, 30, 6, .8, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(0, 34, q), lerp(30, 24, q), lerp(85, 75, q)], [lerp(0, 40, q), lerp(33, 7, q), lerp(-20, 4, q)], .02); },
      } };
  },
  // —— Estafas 2: el mar con dos islas; un barquito lleva el escudo a la isla de habla inglesa; la del español espera ——
  islas_idiomas: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a68b8, 0x7ab0e0, 0xe8f0f0]); s.fog = new THREE.Fog(0xb8d0e8, 220, 460);
    luces(s, { cielo: 0xffffff, suelo: 0x406080, amb: 1.4, sol: 0xfff0d8, int: 1.4, dir: [-40, 90, 80], sombra: 140 });
    const v = new Vox(); v.box(-200, -4, -200, 200, -2, 220, P.navy);
    const isla = (cx, cz, r, casas) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z * 1.2) + hsh(x, 1, z) * 2; if (d < r) v.box(cx + x, -2, cz + z, cx + x + 1, d < r - 3 ? 3 : 1, cz + z + 1, d < r - 3 ? P.lime : P.sand); }
      casas.forEach(([dx, dz, col], i) => { v.box(cx + dx - 3, 3, cz + dz - 3, cx + dx + 3, 9, cz + dz + 3, P.white); v.box(cx + dx - 4, 9, cz + dz - 4, cx + dx + 4, 11, cz + dz + 4, col); });
      abeto(v, cx + r - 8, cz - 4, 12); };
    isla(-50, -40, 24, [[-8, -6, P.red], [4, -10, P.navy], [-2, 6, P.orange]]); isla(50, -40, 24, [[-6, -8, P.red], [6, -4, P.amber], [0, 8, P.plum]]);
    v.box(30, 0, -18, 34, 2, 6, P.brown); s.add(v.build({ jit: .03 }));
    const barco = actor('barco_correo', 1.1), esc = actor('escudo_alerta', .6); s.add(barco, esc);
    const mini = [0, 1, 2].map(() => { const m = actor('escudo_alerta', .3); s.add(m); return m; });
    const et = ['INGLÉS', 'ESPAÑOL'].map((n, i) => { const p = pantalla(20, 5, 200, 50); s.add(p.m); rotular(p, [n], '#ffffff', i ? '#a22633' : '#124e89', 34); p.m.position.set(i ? 50 : -50, 17, -16); return p; });
    for (const p of et) { const v2 = new Vox(); }
    const O = new Bloques(400, true), W = new Bloques(20), c = cam(46); s.add(O.im, W.im);
    const olas = (t) => { O.ini(); for (let i = 0; i < 160; i++) { const x = -150 + hsh(i, 1, 1) * 300, z = -150 + hsh(i, 2, 2) * 300, on = Math.sin(t * 2 + i) > .3; if (on) O.pon(x + Math.sin(t + i) * 2, -1.6, z, 4, .4, 1, P.blue); } };
    const pos = (k) => { const p0 = [0, 60], p1 = [-38, -14]; return [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)]; };
    const casasE = [[-8, -6], [4, -10], [-2, 6]];
    const pon = (k, t, k2 = 0) => { const [x, z] = k2 > 0 ? [lerp(-38, 4, k2), lerp(-14, 20, k2)] : pos(ss(k)); barco.position.set(x, 3 + Math.sin(t * 2) * .4, z); barco.rotation.y = k2 > 0 ? -.7 : Math.atan2(-(pos(1)[1] - pos(0)[1]), pos(1)[0] - pos(0)[0]) ;
      esc.visible = k < .98 || k2 > 0; esc.position.set(x, 18 + Math.sin(t * 3), z); esc.rotation.y = t;
      mini.forEach((m, i) => { const ki = clamp((k - .9) * 10 - i * .4, 0, 1); m.visible = k2 === 0 && ki > 0; m.position.set(-50 + casasE[i][0], lerp(10, 16, ki) + Math.sin(t * 3 + i) * .4, -40 + casasE[i][1]); m.rotation.y = t + i; }); };
    const gente = (t, k) => { W.ini(); for (let i = 0; i < 5; i++) persona(W, 32 + (i % 2) * 2, 2, -12 + i * 3.5, [P.navy, P.crimson, P.dgreen, P.plum, P.orange][i], { s: 1.3, pelo: [P.ink, P.dbrown][i % 2] }); W.fin(); };
    const reloj = (k, t) => { if (k <= 0) return; const x = 50, y = 30, z = -30; for (let j = -3; j <= 3; j++) { const w = Math.abs(j) * 1.2 + .8; O.pon(x, y + j * 1.2, z, w, 1.2, 1, j > 0 ? (j * .25 < 1 - (t * .3 % 1) ? P.sand : P.white) : (-j * .25 < (t * .3 % 1) ? P.sand : P.white)); } O.pon(x, y + 4.6, z, 7, .8, 1.2, P.brown); O.pon(x, y - 4.6, z, 7, .8, 1.2, P.brown); };
    return { s, c, upd(t) { O.ini(); olas(t); O.fin(); pon(1, t); gente(t); mira(c, [0, 50, 160], [0, 10, -30], .02); },
      acc: {
        llega_ingles(lt, dur, t) { const k = clamp(lt / (dur * .8), 0, 1); O.ini(); olas(t); O.fin(); pon(k, t); gente(t); const q = qd(lt, dur); mira(c, [lerp(-10, -40, q), lerp(46, 40, q), lerp(140, 110, q)], [lerp(-10, -45, q), 10, lerp(10, -30, q)], .02); },
        espera_2027(lt, dur, t) { const k2 = qd(lt, dur * 1.6) * .6; O.ini(); olas(t); reloj(qd(lt - dur * .2, dur * .3), t); O.fin(); pon(1, t, Math.max(.001, k2)); gente(t); const q = qd(lt, dur); mira(c, [lerp(-40, 40, q), lerp(40, 36, q), lerp(110, 105, q)], [lerp(-45, 46, q), 12, -24], .02); },
      } };
  },
  // —— Estafas 3: la cinta de los mensajes; los de contactos pasan directos y los de números desconocidos cruzan el arco que los revisa; el rojo para la cinta ——
  bandeja_chats: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1a1e30); s.fog = new THREE.Fog(0x1a1e30, 220, 420);
    luces(s, { cielo: 0xd8e0ff, suelo: 0x303850, amb: 1.4, sol: 0xfff0e0, int: 1.2, dir: [-30, 100, 90], sombra: 120 });
    const v = new Vox(); v.box(-110, -2, -80, 110, 0, 200, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dslate : P.slate); v.box(-110, 0, -62, 110, 80, -58, P.night);
    v.box(-60, 0, -8, 50, 8, 0, P.ink); v.box(-60, 0, 6, 50, 8, 14, P.ink); for (let x = -60; x < 50; x += 6) { v.box(x, 0, -6, x + 1, 7, -5, P.steel); v.box(x, 0, 8, x + 1, 7, 9, P.steel); }
    v.box(-72, 0, -12, -60, 24, 18, P.navy); v.box(-71, 14, 18, -61, 18, 19, P.ink);
    s.add(v.build({ jit: .03 }));
    const mov = actor('movil_alerta', .45); mov.position.set(60, 0, 2); mov.rotation.y = -.5; s.add(mov);
    const scr = pantalla(9.4, 18.4, 94, 184); scr.m.position.set(60 + .5, 0 + 22 * .45, 2 + 1.2); scr.m.rotation.y = -.5; s.add(scr.m);
    const sw = actor('interruptor', 1.4); sw.position.set(-24, 40, -57); s.add(sw); const pal = sw.getObjectByName('palanca');
    const esc = actor('escudo_alerta', .7); s.add(esc);
    const lbl = pantalla(26, 5, 260, 50); lbl.m.position.set(14, 30, -57.5); s.add(lbl.m);
    const B = new Bloques(260, true), A = new Bloques(120, true), c = cam(46); s.add(B.im, A.im);
    const arco = (col, k) => { A.ini(); for (let y = 0; y < 22; y += 2) { A.pon(-6, y + 1, -4, 2, 2, 2, col); A.pon(6, y + 1, -4, 2, 2, 2, col); } for (let x = -6; x <= 6; x += 2) A.pon(x, 22, -4, 2, 2, 2, col);
      if (k > 0) for (let y = 9; y < 21; y += 1.5) A.pon(0, y, -4, 10, .4, .4, Math.sin(y + k * 20) > 0 ? col : P.white); };
    const cinta = (t, para, rojo, conMarco) => { B.ini(); const vel = para ? 0 : 9; for (let i = 0; i < 8; i++) { const ph = (i * 13.7 + (para ? 40 : t * vel)) % 110, x = -55 + ph, lane = i % 3 === 0;
        const z = lane ? 10 : -4, col = (!lane && rojo && i === 4) ? P.red : P.white; burbujaB(B, x, 12, z, 7, 3.4, col); B.pon(x - 3.6, 14.3, z + .2, 1.6, 1.6, 1.6, lane ? P.lime : P.steel); }
      if (conMarco) { for (let x = -70; x <= 70; x += 2.5) { B.pon(x, 0.6, 26, 2.5, 1.2, 1.2, P.silver); B.pon(x, 0.6, -24, 2.5, 1.2, 1.2, P.silver); } for (let z = -24; z <= 26; z += 2.5) { B.pon(-70, .6, z, 1.2, 1.2, 2.5, P.silver); B.pon(70, .6, z, 1.2, 1.2, 2.5, P.silver); }
        candadoB(B, 0, 34, 0, 1.4, P.amber); }
      B.fin(); };
    let estado = '';
    return { s, c, upd(t) { cinta(t, false, false, false); arco(P.lime, t); chatP(scr, 2, false, 0); esc.visible = false; pal.rotation.x = -.5; rotular(lbl, ['ALERTA DE ESTAFAS'], '#ffffff', '#3e8948', 26); mira(c, [0, 62, 130], [0, -2, 0], .02); },
      acc: {
        desconocidos(lt, dur, t) { cinta(t, false, false, false); arco(P.cyan, t); chatP(scr, 2, false, 0); esc.visible = false; pal.rotation.x = .5; rotular(lbl, ['ALERTA DE ESTAFAS'], '#ffffff', '#3e8948', 26); const q = qd(lt, dur); mira(c, [lerp(-36, -10, q), lerp(58, 62, q), lerp(120, 130, q)], [lerp(-18, 0, q), -2, 0], .02); },
        pausa(lt, dur, t) { const p = lt > dur * .35; cinta(t, p, true, false); arco(p ? P.red : P.cyan, p ? 0 : t); chatP(scr, 2, p, t); esc.visible = p; if (p) { const k = clamp((lt - dur * .35) / .4, 0, 1); esc.position.set(0, lerp(16, 26, ss(k)), 2); esc.rotation.y = Math.sin(t * 3) * .3; }
          pal.rotation.x = .5; rotular(lbl, ['ALERTA DE ESTAFAS'], '#ffffff', '#3e8948', 26); const q = qd(lt, dur); mira(c, [lerp(-10, 0, q), lerp(62, 44, q), lerp(130, 95, q)], [0, lerp(-2, 4, q), -4], .02); },
        interruptor(lt, dur, t) { const k = qd(lt - dur * .3, dur * .3); cinta(t, false, false, false); arco(k > .5 ? P.lime : P.dslate, k > .5 ? t : 0); chatP(scr, 2, false, 0); esc.visible = false; pal.rotation.x = lerp(-.5, .5, k);
          rotular(lbl, [k > .5 ? 'ENCENDIDA' : 'APAGADA'], '#ffffff', k > .5 ? '#3e8948' : '#5a6988', 30); const q = qd(lt, dur); mira(c, [lerp(0, -6, q), lerp(44, 40, q), lerp(95, 70, q)], [lerp(0, -6, q), lerp(4, 26, q), lerp(-4, -57, q)], .02); },
        candado(lt, dur, t) { cinta(t, false, false, lt > dur * .25); arco(P.lime, t); chatP(scr, 2, false, 0); esc.visible = false; pal.rotation.x = .5; rotular(lbl, ['ENCENDIDA'], '#ffffff', '#3e8948', 30); const q = qd(lt, dur); mira(c, [lerp(-6, 0, q), lerp(40, 80, q), lerp(70, 150, q)], [lerp(-6, 0, q), lerp(26, 2, q), lerp(-57, 0, q)], .02); },
        final(lt, dur, t) { cinta(t, false, false, true); arco(P.lime, t); chatP(scr, 2, false, 0); esc.visible = false; pal.rotation.x = .5; const q = qd(lt, dur); mira(c, [0, lerp(80, 70, q), lerp(150, 175, q)], [0, lerp(2, 4, q), 0], .02); },
      } };
  },
});
Object.assign(FABE, {
  // —— Sub-17 1: estadio de noche en Doha (torres al fondo); marcador 0-2; los de rayas celestes celebran y los de rojo se llevan las manos a la cabeza ——
  estadio_doha: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, 0x101838, 0x2a2a58]); s.fog = new THREE.Fog(0x101838, 260, 520); estrellas(s, 100, 320, 80);
    luces(s, { cielo: 0xd0d8ff, suelo: 0x204020, amb: 1.35, sol: 0xfff8e8, int: 1.3, dir: [30, 120, 80], sombra: 120 });
    const v = new Vox(); v.box(-90, -2, -120, 90, 0, 120, (x, y, z) => (z === 0 || Math.abs(x) === 80) ? P.white : (((z + 300) >> 3) & 1 ? P.green : 0x4a9a52));
    for (let k = 0; k < 7; k++) { const y = k * 5, z0 = -128 - k * 6; v.box(-120, y, z0 - 6, 120, y + 5, z0, (x, yy, z) => hsh(x, yy, z) > .5 ? [P.red, P.white, P.yellow, 0x75c6ef][(x + z) & 3] : P.ink); }
    for (const [x0, w, h] of [[-110, 14, 150], [-80, 12, 120], [-40, 18, 175], [10, 12, 130], [40, 16, 160], [80, 14, 135]]) v.box(x0, 30, -230, x0 + w, h, -215, (x, y) => (y % 8 < 3 && x % 4 < 2) ? P.amber : P.night);
    v.box(-40, 0, -64, 40, 3, -60, P.white); s.add(v.build({ jit: .04 }));
    const mar = pantalla(40, 18, 320, 144); mar.m.position.set(-22, 17, -62); mar.m.scale.setScalar(.75); s.add(mar.m);
    const R = [0, 1, 2, 3].map(() => { const m = actor('jugador17_r', 1); s.add(m); return m; }), C = [0, 1, 2, 3].map(() => { const m = actor('jugador17_c', 1); s.add(m); return m; });
    const K = new Bloques(80, true), F = new Bloques(200, true), c = cam(46); s.add(K.im, F.im);
    const marc = (txt) => { const k = txt.join('|'); if (mar._k === k) return; mar._k = k; const { g, cv, tex } = mar; g.fillStyle = '#181425'; g.fillRect(0, 0, 320, 144); g.strokeStyle = '#feae34'; g.lineWidth = 6; g.strokeRect(3, 3, 314, 138);
      g.font = 'bold 34px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e43b44'; g.fillText('ESP', 70, 46); g.fillStyle = '#75c6ef'; g.fillText('ARG', 250, 46); g.fillStyle = '#fee761'; g.font = 'bold 56px monospace'; g.fillText(txt[0], 160, 48);
      g.fillStyle = '#ffffff'; g.font = 'bold 32px monospace'; g.fillText(txt[1], 160, 112); tex.needsUpdate = true; };
    const jugar = (t) => { R.forEach((m, i) => { m.position.set(-24 + i * 12, 0, -10 + (i % 2) * 8); m.rotation.y = .2; const a = m.children; a.forEach(o => o.rotation && 0); m.scale.y = 1 - Math.abs(Math.sin(t * 1.5 + i)) * .03; });
      C.forEach((m, i) => { const j = Math.abs(Math.sin(t * 5 + i * 1.3)); m.position.set(-30 + i * 14, j * 4, -40 - (i % 2) * 6); m.rotation.y = Math.PI + Math.sin(t * 2 + i) * .4; }); };
    const conf = (t) => { F.ini(); for (let i = 0; i < 40; i++) { const u = (t * .25 + hsh(i, 1, 1)) % 1; F.pon(-50 + hsh(i, 2, 2) * 100, 50 - u * 50, -60 + hsh(i, 3, 3) * 30, .9, .9, .3, [0x75c6ef, P.white][i % 2]); } F.fin(); };
    return { s, c, upd(t) { marc(['0-2', "80'"]); jugar(t); conf(t); K.ini(); K.fin(); mira(c, [6, 28, 85], [-8, 14, -40], .02); },
      acc: {
        marcador(lt, dur, t) { marc(['0-2', "75'"]); jugar(t); conf(t); K.ini(); K.fin(); const q = qd(lt, dur); mira(c, [lerp(16, 6, q), lerp(30, 28, q), lerp(100, 85, q)], [lerp(-4, -8, q), lerp(16, 14, q), -40], .02); },
        pregunta(lt, dur, t) { const m = Math.min(80, 75 + Math.floor(lt / dur * 6)); marc(['0-2', m + "'"]); jugar(t); conf(t); K.ini(); if (lt > dur * .25) interrB(K, 10, 36, -30, 1.3, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(6, 4, q), lerp(28, 30, q), lerp(85, 80, q)], [lerp(-8, 0, q), lerp(14, 18, q), -40], .02); },
      } };
  },
  // —— Sub-17 2: el área; dos centros rematados de cabeza (1-2 y 2-2), la tanda de penaltis y la fiesta ——
  area_doha: () => {
    const s = new THREE.Scene(); s.background = cielo([0x05060f, 0x101838, 0x2a2a58]); s.fog = new THREE.Fog(0x101838, 240, 500); estrellas(s, 100, 320, 80);
    luces(s, { cielo: 0xd0d8ff, suelo: 0x204020, amb: 1.4, sol: 0xfff8e8, int: 1.3, dir: [-30, 120, 90], sombra: 120 });
    const v = new Vox(); cesped(v, -90, 90, -60, 140, -40, { punto: true }); porteriaV(v, -40);
    for (let k = 0; k < 7; k++) { const y = k * 5, z0 = -70 - k * 6; v.box(-120, y, z0 - 6, 120, y + 5, z0, (x, yy, z) => hsh(x, yy, z) > .5 ? [P.red, P.white, P.yellow, 0x75c6ef][(x + z) & 3] : P.ink); }
    s.add(v.build({ jit: .04 }));
    const mar = pantalla(30, 13, 300, 130); mar.m.position.set(-22, 15, -58); mar.m.scale.setScalar(.7); s.add(mar.m);
    const marc = (a, b) => rotular(mar, [a, b], ['#fee761', '#ffffff'], '#181425', 44);
    const rem = actor('jugador17_r', 1), def = actor('jugador17_c', 1), por = actor('portero17', 1), lan = actor('jugador17_r', 1), lanC = actor('jugador17_c', 1); s.add(rem, def, por, lan, lanC);
    const eq = [0, 1, 2, 3, 4].map(() => { const m = actor('jugador17_r', 1); s.add(m); return m; });
    const B = new Bloques(300, true), c = cam(46); s.add(B.im);
    const centro = (u, t) => { const p0 = [44, 1, -38], p1 = [-2, 15, -20], p2 = [-1, 4, -41]; let p; if (u < .6) p = tiroP(p0, p1, 14, u / .6); else p = tiroP(p1, p2, 1, clamp((u - .6) / .3, 0, 1)); balonB(B, p[0], p[1], p[2], 1.4);
      const salto = u > .45 && u < .75 ? Math.sin((u - .45) / .3 * Math.PI) * 8 : 0; rem.position.set(-2, salto, -18); rem.rotation.y = Math.PI; def.position.set(5, salto * .6, -22); def.rotation.y = 0; por.position.set(u > .7 ? lerp(0, 6, (u - .7) / .3) : 0, 0, -38); por.rotation.y = 0; };
    const tanda = (lt, dur, t) => { const n = 7, per = dur / n, i = Math.min(n - 1, Math.floor(lt / per)), u = (lt - i * per) / per, esp = i % 2 === 0; const tir = esp ? lan : lanC; lan.visible = esp; lanC.visible = !esp;
      tir.position.set(lerp(-8, -3, clamp(u * 3, 0, 1)), 0, lerp(-14, -20, clamp(u * 3, 0, 1))); tir.rotation.y = Math.PI; const dir = [1, -1, -1, 1, 1, -1, -1][i], para = [false, true, false, true, false, false, false][i];
      const pb = u < .35 ? [0, 1, -22] : (para ? tiroP([0, 1, -22], [dir * 4, 4, -37], 1, clamp((u - .35) / .2, 0, 1)) : tiroP([0, 1, -22], [dir * 6, 3, -41], 1, clamp((u - .35) / .25, 0, 1))); balonB(B, pb[0], pb[1], pb[2], 1.4);
      const kd = clamp((u - .35) / .2, 0, 1); por.position.set(dir * (para ? 4 : -3) * kd, kd * 2, -38); por.rotation.set(0, 0, -dir * kd * (para ? 1.2 : .8)); };
    const fiesta = (t) => { eq.forEach((m, i) => { m.visible = true; const j = Math.abs(Math.sin(t * 5 + i)); m.position.set(-16 + i * 8, j * 5, -14 + (i % 2) * 6); m.rotation.y = Math.sin(t * 3 + i) * .6; });
      for (let i = 0; i < 80; i++) { const u = (t * .3 + hsh(i, 1, 4)) % 1; B.pon(-40 + hsh(i, 2, 4) * 80, 50 - u * 50, -40 + hsh(i, 3, 4) * 40, .9, .9, .3, [P.red, P.yellow, P.white][i % 3]); } fuegos(B, t, -50, 50, 50, 70, -80, [P.red, P.yellow, P.white], 5, 2.2); };
    const base = () => { eq.forEach(m => m.visible = false); lan.visible = lanC.visible = false; rem.visible = def.visible = true; por.rotation.set(0, 0, 0); };
    return { s, c, upd(t) { base(); B.ini(); centro(.3, t); B.fin(); marc('2-2', "88'"); mira(c, [30, 40, 80], [0, 4, -30], .02); },
      acc: {
        cabezazos(lt, dur, t) { base(); const h = dur / 2, i = lt < h ? 0 : 1, u = clamp(((lt - i * h) / h) * 1.15, 0, 1); B.ini(); centro(u, t); B.fin(); marc(u > .9 ? (i ? '2-2' : '1-2') : (i ? '1-2' : '0-2'), i ? "88'" : "81'");
          const q = qd(lt, dur); mira(c, [lerp(36, 28, q), lerp(40, 36, q), lerp(80, 72, q)], [lerp(4, 0, q), 4, -30], .02); },
        empate(lt, dur, t) { base(); rem.position.set(-6, 0, -12); def.position.set(8, 0, -14); por.position.set(0, 0, -38); B.ini(); balonB(B, 0, 1, -22, 1.4); B.fin(); marc(lt < dur * .45 ? '2-2' : 'PENALTIS', lt < dur * .45 ? 'FINAL' : ' ');
          const q = qd(lt, dur); mira(c, [lerp(28, 0, q), lerp(36, 30, q), lerp(72, 40, q)], [0, lerp(4, 2, q), lerp(-30, -38, q)], .02); },
        paradas(lt, dur, t) { base(); rem.visible = def.visible = false; B.ini(); tanda(lt, dur, t); B.fin(); marc('PENALTIS', ' '); mira(c, [12, 34, 40], [0, 2, -38], .02); },
        fiesta(lt, dur, t) { base(); rem.visible = def.visible = false; por.position.set(30, 0, -36); B.ini(); fiesta(t); B.fin(); marc('ESPAÑA', 'SEMIFINAL'); const q = qd(lt, dur); mira(c, [lerp(-24, 24, q), lerp(34, 38, q), lerp(80, 86, q)], [0, 4, -16], .02); },
      } };
  },
  // —— Sub-17 3: sala de trofeos a oscuras; cuatro medallas de plata con sus años y un pedestal vacío para la copa ——
  vitrina_platas: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x120e1c); s.fog = new THREE.Fog(0x120e1c, 200, 400);
    luces(s, { cielo: 0xfff0e0, suelo: 0x302030, amb: 1.25, sol: 0xfff0d8, int: 1.3, dir: [0, 120, 80], sombra: 100 });
    const v = new Vox(); v.box(-100, -2, -80, 100, 0, 160, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.umber : P.plum); v.box(-100, 0, -62, 100, 80, -58, (x, y) => y % 12 < 1 ? P.dbrown : P.crimson);
    const XS = [-36, -12, 12, 36]; XS.forEach(x => v.box(x - 5, 0, -20, x + 5, 14, -10, P.silver)); v.box(-6, 0, -50, 6, 18, -40, P.amber); v.luz(P.amber);
    s.add(v.build({ jit: .03 }));
    const med = XS.map(() => { const m = actor('medalla_plata', .85); s.add(m); return m; });
    const anos = ['1991', '2003', '2007', '2017'].map((y, i) => { const p = pantalla(9, 3.4, 90, 34); s.add(p.m); rotular(p, [y], '#181425', '#fee761', 26); p.m.position.set(XS[i], 8, -9.8); return p; });
    const K = new Bloques(200, true), c = cam(46); s.add(K.im);
    const pon = (k, t) => { med.forEach((m, i) => { const ki = clamp(k * 4 - i, 0, 1); m.visible = ki > 0; m.position.set(XS[i], lerp(50, 24, ss(ki)), -15); m.rotation.y = Math.sin(t + i) * .5; anos[i].m.visible = ki > .9; }); };
    const hueco = (k, t) => { K.ini(); for (let i = 0; i < 6; i++) { const u = i / 6; K.pon(Math.sin(t + i) * 6 * (1 - u), 40 + i * 6, -45, 2 + u * 10, .6, 2 + u * 10, 0x2a2238); }
      if (k > 0) { const on = Math.sin(t * 6) > 0; for (let y = 0; y < 10; y++) { const r = y < 4 ? 1.2 : 3 + (y - 4) * .6; K.pon(0, 19 + y * 1.2, -45, r * 2, 1.1, 1.2, on ? 0x5a4a20 : 0x3a3018); } interrB(K, 0, 38, -44, 1.3 * k, P.yellow); } K.fin(); };
    return { s, c, upd(t) { pon(1, t); hueco(1, t); mira(c, [0, 34, 110], [0, 14, -30], .02); },
      acc: {
        platas(lt, dur, t) { pon(clamp(lt / (dur * .4), 0, 1), t); hueco(qd(lt - dur * .65, dur * .25), t); const q = qd(lt, dur); mira(c, [lerp(-20, 0, q), lerp(30, 34, q), lerp(120, 110, q)], [lerp(-10, 0, q), lerp(12, 15, q), -30], .02); },
        final(lt, dur, t) { pon(1, t); hueco(1, t); const q = qd(lt, dur); mira(c, [0, lerp(34, 50, q), lerp(110, 140, q)], [0, lerp(15, 12, q), -30], .02); },
      } };
  },
});
// ———————————— 11/12/2026: la calima de Canarias, el penúltimo pago del rescate a la banca y Ruud con Ferrer en Manacor ————————————
// tenista genérico (camiseta y pantalón lisos, sin rasgos de nadie): hijo 'brazo' con la raqueta (gira en x para el golpe)
function tenistaW(cam, pan, pelo = P.dbrown) { const v = new Vox(); v.box(-2, 0, -1, -0, 7, 1, pan === P.white ? P.silver : P.ink); v.box(0, 0, -1, 2, 7, 1, pan === P.white ? P.silver : P.ink);
  v.box(-2, 0, -1, 2, 1, 2, P.white); v.box(-2, 7, -1, 2, 11, 1, pan); v.box(-3, 11, -1.5, 3, 17, 1.5, cam); v.box(-4, 13, -1, -3, 17, 1, cam); v.box(-4, 10, -1, -3, 13, 1, P.skin);
  v.box(-2, 17, -1, 2, 21, 2, P.skin); v.box(-2, 20, -1, 2, 22, 2, pelo); v.box(-2, 18, -1, 2, 20, -0, pelo); v.set(-1, 19, 1, P.ink); v.set(1, 19, 1, P.ink);
  const w = new THREE.Group(); w.add(v.build({ jit: .03 }));
  const a = new Vox(); a.box(0, -4, -1, 1, 0, 1, cam); a.box(0, -7, -1, 1, -4, 1, P.skin); a.box(0, -10, -.5, 1, -7, .5, P.ink); for (let y = -16; y <= -10; y++) for (let z = -3; z <= 3; z++) { const d = Math.hypot(z / 3, (y + 13) / 3.2); if (d <= 1.05) a.set(0, y, z, d > .8 ? P.red : (((y + z) & 1) ? P.white : P.silver)); }
  const b = new THREE.Group(); b.name = 'brazo'; b.add(a.build({ jit: .02 })); b.position.set(3.5, 17, 0); w.add(b); return w; }
Object.assign(FAB, {
  // —— calima: veleta con 'flecha' que gira, señal de aviso amarilla con poste y coche blanco ——
  veleta_este: () => { const v = new Vox(); v.box(-.5, 0, -.5, .5, 16, .5, P.ink); v.box(-3, 10, -.5, 3, 11, .5, P.steel); v.box(-.5, 10, -3, .5, 11, 3, P.steel);
    const w = new THREE.Group(); w.add(v.build({ jit: .02 })); const f = new Vox(); f.box(-8, 0, -.5, 6, 1, .5, P.ink); for (let i = 0; i < 3; i++) f.box(-9 + i, -i, -.5, -8 + i, i + 1, .5, P.red); f.box(5, -2, -.5, 8, 3, .5, P.amber);
    const g = new THREE.Group(); g.name = 'flecha'; g.add(f.build({ jit: .02 })); g.position.set(0, 15, 0); w.add(g); return w; },
  senal_calima: () => { const v = new Vox(); v.box(-.6, 0, -.6, .6, 14, .6, P.steel); for (let y = 0; y < 13; y++) { const h = (13 - y) * .55; v.box(Math.round(-h), 14 + y, -1, Math.round(h) + 1, 15 + y, 0, (x) => (Math.abs(x) >= h - 1 || y < 1) ? P.ink : P.amber); }
    v.box(0, 17, 0, 1, 23, 1, P.ink); v.box(0, 15, 0, 1, 16, 1, P.ink); const w = new THREE.Group(); w.add(v.build({ jit: .02 })); return w; },
  coche_barro: () => { const v = new Vox(); v.box(-10, 2, -4, 10, 7, 4, P.white); v.box(-6, 7, -4, 5, 11, 4, (x, y, z) => (Math.abs(z) === 4 || x === -6 || x === 4) && y > 7 && y < 10 ? P.navy : P.white);
    for (const x of [-6, 6]) for (const z of [-4, 3]) v.box(x - 2, 0, z, x + 2, 4, z + 1, P.ink); v.box(9, 4, -3, 10, 6, -1, P.yellow); v.box(9, 4, 1, 10, 6, 3, P.yellow); v.box(-10, 4, -3, -9, 6, -1, P.red); v.box(-10, 4, 1, -9, 6, 3, P.red);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
  // —— rescate: saco con el símbolo del euro, furgón blindado y maletín negro ——
  saco_euros: () => { const v = new Vox(); v.ball(0, 5, 0, 5, P.tan, 1.1); v.box(-1, 10, -1, 2, 13, 2, P.brown); v.box(-2, 12, -2, 3, 13, 3, P.brown);
    for (const [x, y] of [[-1, 7], [0, 7], [1, 7], [-2, 6], [-2, 5], [-2, 4], [-2, 3], [-1, 2], [0, 2], [1, 2], [-3, 5], [-1, 5], [0, 5], [-3, 4], [-1, 4], [0, 4]]) v.set(x, y, 5, P.dgreen);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  furgon_tesoro: () => { const v = new Vox(); v.box(-14, 2, -6, 8, 16, 6, P.steel); v.box(8, 2, -6, 15, 11, 6, P.slate); v.box(9, 6, -6, 14, 10, 6, P.cyan); v.box(9, 6, -5, 14, 10, 5, P.slate);
    for (let x = -12; x < 8; x += 5) v.box(x, 3, 6, x + 1, 15, 7, P.dslate); v.box(-14, 8, -6, 8, 9, 7, P.amber); for (const x of [-9, 0, 10]) for (const z of [-7, 6]) v.box(x - 3, 0, z, x + 3, 5, z + 1, P.ink);
    const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
  maletin_negro: () => { const v = new Vox(); v.box(-5, 0, -1.5, 5, 7, 1.5, P.ink); v.box(-2, 7, -.5, 2, 9, .5, P.night); v.box(-1, 7, -.5, 1, 8, .5, P.ink); v.box(-4, 5, 1.5, -3, 6, 2, P.amber); v.box(3, 5, 1.5, 4, 6, 2, P.amber);
    const w = new THREE.Group(); w.add(v.build({ centrar: true, jit: .03 })); return w; },
  // —— tenis: tres tenistas genéricos (blanco, azul, rojo) y la silla del juez ——
  tenista_blanco: () => tenistaW(P.white, P.white, P.amber),
  tenista_azul: () => tenistaW(P.navy, P.ink, P.ink),
  tenista_rojo: () => tenistaW(P.red, P.ink, P.ink),
  silla_juez: () => { const v = new Vox(); for (const x of [-3, 3]) for (const z of [-3, 3]) v.box(x, 0, z, x + 1, 14, z + 1, P.dgreen); v.box(-3, 14, -3, 4, 15, 4, P.dgreen); v.box(-3, 15, -3, 4, 22, -2, P.dgreen);
    for (let y = 2; y < 14; y += 3) v.box(-3, y, 3, 4, y + 1, 4, P.green); v.box(-3, 15, -2, 4, 16, 4, P.white); const w = new THREE.Group(); w.add(v.build({ jit: .03 })); return w; },
});
function sueloP(s, col, y = -2.05) { const m = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshLambertMaterial({ color: col })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; s.add(m); return m; }
const bolaT = (B, x, y, z, s = 1) => { B.pon(x, y, z, 1.1 * s, 1.1 * s, 1.1 * s, 0xd8f030); };
Object.assign(FABE, {
  // —— Calima 1: isla con volcán y pueblo blanco; el aire se vuelve ocre y sube la señal de aviso ——
  isla_calima: () => {
    const s = new THREE.Scene(); const C0 = new THREE.Color(0x8cc4e8), C1 = new THREE.Color(0xd8a868); s.background = C0.clone(); s.fog = new THREE.Fog(0xc8d8e0, 400, 800);
    luces(s, { cielo: 0xfff0d8, suelo: 0x806040, amb: 1.35, sol: 0xfff0c8, int: 1.4, dir: [60, 90, 70], sombra: 130 });
    const v = new Vox(); v.box(-220, -4, -260, 220, -2, 220, P.navy);
    for (let x = -110; x <= 110; x++) for (let z = -150; z <= 40; z++) { const r = Math.hypot(x / 1.2, (z + 50) * 1.05), cono = Math.max(0, 95 - Math.hypot(x, z + 90) * 1.15); const h = r < 105 ? Math.max(1, Math.round(cono + (105 - r) * .06 + hsh(x, 3, z) * 1.5)) : 0;
      if (h > 0) v.box(x, -2, z, x + 1, h, z + 1, (xx, y) => y > h - 2 ? (y > 80 ? P.brown : y > 18 ? (hsh(xx, y, z) > .7 ? P.dgreen : P.dbrown) : (y > 4 ? P.tan : P.sand)) : P.dbrown); }
    for (let i = 0; i < 26; i++) { const x = -60 + (i % 9) * 13 + hsh(i, 1, 1) * 4, z = 4 + Math.floor(i / 9) * 11; v.box(x, 2, z, x + 7, 8, z + 7, P.white); v.box(x, 8, z, x + 7, 9, z + 7, i % 3 ? P.silver : P.brown); v.box(x + 2, 3, z + 7, x + 4, 6, z + 8, P.navy); }
    s.add(v.build({ jit: .04 })); sueloP(s, P.navy);
    const vel = actor('veleta_este', 1.2); vel.position.set(30, 9, 30); s.add(vel); const fl = vel.getObjectByName('flecha');
    const sen = actor('senal_calima', 1.3); s.add(sen); const cart = pantalla(34, 8, 340, 80); s.add(cart.m); rotular(cart, ['AVISO: CALIMA'], '#181425', '#feae34', 40, { borde: '#181425' });
    const D = new Bloques(500, true), K = new Bloques(80, true), c = cam(46); s.add(D.im, K.im);
    const polvo = (k, t) => { D.ini(); const n = Math.floor(420 * k); for (let i = 0; i < n; i++) { const x = ((hsh(i, 1, 7) * 400 - t * 14 * (.6 + hsh(i, 2, 7))) % 400 + 600) % 400 - 200, y = 4 + hsh(i, 3, 7) * 110, z = -160 + hsh(i, 4, 7) * 260;
        D.pon(x, y + Math.sin(t + i) * 2, z, 1.1, 1.1, 1.1, hsh(i, 5, 7) > .5 ? 0xe8c890 : 0xd0a060); } D.fin(); };
    const aire = (k) => { s.background.copy(C0).lerp(C1, k); s.fog.color.set(0xc8d8e0).lerp(new THREE.Color(0xd8b078), k); s.fog.near = lerp(400, 110, k); s.fog.far = lerp(800, 560, k); };
    const senal = (k) => { sen.visible = cart.m.visible = k > 0; const y = lerp(-40, 4, ss(k)); sen.position.set(-30, y, 62); cart.m.position.set(-30, y + 42, 63); };
    return { s, c, upd(t) { aire(1); polvo(1, t); senal(1); fl.rotation.y = Math.sin(t * 4) * .08; K.ini(); K.fin(); mira(c, [10, 80, 320], [-6, 48, 0], .12); },
      acc: {
        aviso(lt, dur, t) { const k = clamp(lt / (dur * .8), 0, 1); aire(.25 + .75 * k); polvo(.3 + .7 * k, t); senal(qd(lt - dur * .35, dur * .45)); const q = qd(lt, dur); mira(c, [lerp(40, 0, q), lerp(90, 80, q), lerp(380, 320, q)], [lerp(10, -6, q), lerp(52, 48, q), 0], .12); },
        pregunta(lt, dur, t) { aire(1); polvo(1, t); senal(1); K.ini(); if (lt > dur * .25) interrB(K, 0, 150, 60, 3.2, P.amber); K.fin(); const q = qd(lt, dur); mira(c, [0, lerp(80, 70, q), lerp(320, 300, q)], [lerp(-6, 0, q), lerp(48, 130, q), 0], .12); },
      } };
  },
  // —— Calima 2: dunas del desierto a la derecha, el mar en medio y las islas a la izquierda; el viento del este levanta el polvo y lo lleva sobre el mar, en alto ——
  viento_sahara: () => {
    const s = new THREE.Scene(); s.background = cielo([0x6a9ac8, 0xb8c0b0, 0xe8c890]); s.fog = new THREE.Fog(0xe0c898, 420, 900);
    luces(s, { cielo: 0xfff0d0, suelo: 0x806040, amb: 1.35, sol: 0xfff0c0, int: 1.45, dir: [80, 90, 60], sombra: 160 });
    const v = new Vox(); v.box(-260, -4, -260, 260, -2, 220, P.navy);
    for (let x = 60; x <= 250; x++) for (let z = -200; z <= 120; z++) { const h = Math.round(4 + Math.sin(x * .07 + z * .03) * 3 + Math.sin(z * .11 - x * .02) * 2.5 + (x - 60) * .03); v.box(x, -2, z, x + 1, h, z + 1, (xx, y) => y > h - 2 ? (hsh(xx, y, z) > .5 ? P.sand : P.tan) : P.tan); }
    const isla = (cx, cz, r, h) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z); if (d < r) { const hh = Math.max(1, Math.round((r - d) / r * h + hsh(x, 1, z) * 1.5)); v.box(cx + x, -2, cz + z, cx + x + 1, hh, cz + z + 1, hh > h * .7 ? P.brown : hh > 6 ? P.dbrown : P.tan); } } };
    isla(-120, -60, 26, 40); isla(-180, -10, 22, 30); isla(-90, 40, 16, 18); s.add(v.build({ jit: .04 })); sueloP(s, P.navy);
    const vel = actor('veleta_este', 1.6); vel.position.set(90, 6, 50); s.add(vel); const fl = vel.getObjectByName('flecha');
    const cart = pantalla(36, 8, 360, 80); s.add(cart.m); cart.m.position.set(120, 50, 60); rotular(cart, ['← VIENTO DEL ESTE'], '#ffffff', '#a22633', 36);
    const D = new Bloques(700, true), c = cam(46); s.add(D.im);
    // cada grano: sale de la duna, sube hasta 20-45 y viaja hacia el oeste (−x); la capa de abajo queda limpia
    const polvo = (k, t) => { D.ini(); for (let i = 0; i < 620; i++) { const ph = (t * .09 + hsh(i, 1, 8)) % 1; if (hsh(i, 9, 8) > k) continue; const x = lerp(200, -230, ph), sube = clamp((200 - x) / 70, 0, 1), alt = 22 + hsh(i, 3, 8) * 26;
        const y = lerp(6, alt, ss(sube)) + Math.sin(t * 2 + i) * 1.2, z = -150 + hsh(i, 4, 8) * 230; D.pon(x, y, z, 1.3, 1.3, 1.3, hsh(i, 5, 8) > .5 ? 0xe8c890 : 0xc89860); } D.fin(); };
    return { s, c, upd(t) { polvo(1, t); fl.rotation.y = Math.sin(t * 5) * .06; cart.m.visible = true; mira(c, [0, 130, 420], [0, 20, -40], .08); },
      acc: {
        levanta(lt, dur, t) { polvo(clamp(lt / (dur * .5), .1, 1), t); const q = qd(lt, dur); mira(c, [lerp(190, -60, q), lerp(70, 120, q), lerp(300, 400, q)], [lerp(140, -80, q), lerp(16, 24, q), lerp(20, -40, q)], .08); },
        pero(lt, dur, t) { polvo(1, t); cart.m.visible = false; const q = qd(lt, dur); mira(c, [lerp(-60, -50, q), lerp(120, 6, q), lerp(400, 190, q)], [lerp(-80, -120, q), lerp(24, 30, q), -40], .08); },
      } };
  },
  // —— Calima 3: maqueta de la isla en corte con regla de altura; la capa de polvo se posa desde los 300 m y tapa las cumbres; la vista llega a 3 km; la lluvia baja el polvo y mancha el coche ——
  corte_calima: () => {
    const s = new THREE.Scene(); s.background = cielo([0x5a7aa0, 0xa8a898, 0xd8b888]); s.fog = new THREE.Fog(0xc8b090, 300, 600);
    luces(s, { cielo: 0xfff0d8, suelo: 0x605040, amb: 1.4, sol: 0xfff0d0, int: 1.35, dir: [-50, 110, 90], sombra: 140 });
    const v = new Vox(); v.box(-160, -2, -60, 160, 0, 200, (x, y, z) => ((x >> 4) + (z >> 4)) & 1 ? P.dslate : P.slate); v.box(-110, 0, -12, 110, 4, 12, P.navy);
    const perfil = x => Math.max(4, Math.round(100 - Math.abs(x) * 1.5 + Math.sin(x * .3) * 2)); for (let x = -64; x <= 64; x++) { const h = perfil(x); v.box(x, 4, -8, x + 1, h, 8, (xx, y, z) => z === 7 ? (y > h - 3 ? P.dgreen : ((y >> 3) & 1 ? P.brown : P.dbrown)) : (y > h - 2 ? (y > 70 ? P.brown : P.dgreen) : P.dbrown)); }
    for (let i = 0; i < 6; i++) { const x = -60 + i * 5; v.box(x, perfil(x), -4, x + 4, perfil(x) + 4, 2, P.white); v.box(x + 74 + i * 2, perfil(x + 74 + i * 2), -4, x + 78 + i * 2, perfil(x + 74 + i * 2) + 4, 2, P.white); }
    v.box(-72, 4, 14, -70, 105, 16, P.white); for (let y = 4; y <= 104; y += 10) v.box(-76, y, 14, -70, y + 1, 16, (y - 4) % 30 === 0 ? P.yellow : P.white); s.add(v.build({ jit: .03 })); sueloP(s, P.slate, -.05);
    const regla = [0, 300, 600, 900].map((m, i) => { const p = pantalla(14, 4, 140, 40); s.add(p.m); rotular(p, [m + ' M'], '#ffffff', '#262b44', 26); p.m.position.set(-83, 4 + m / 10, 16.5); return p; });
    const coche = actor('coche_barro', .7); coche.position.set(60, 4, 22); coche.rotation.y = -.3; s.add(coche);
    const D = new Bloques(900, true), L = new Bloques(260, true), M = new Bloques(60, true), c = cam(46); s.add(D.im, L.im, M.im);
    // capa de polvo: granos entre 30 y 95 (k = cuánto ha bajado desde arriba); sin capa por debajo de 300 m
    const capa = (k, t, lav = 0) => { D.ini(); for (let i = 0; i < 820; i++) { const y0 = 30 + hsh(i, 2, 9) * 70, y = lerp(160, y0, ss(k)) - lav * hsh(i, 6, 9) * y0; if (lav && hsh(i, 6, 9) < lav) continue;
        D.pon(-80 + hsh(i, 1, 9) * 160 + Math.sin(t * .8 + i) * 2, y, -24 + hsh(i, 3, 9) * 44, 1.4, 1.4, 1.4, hsh(i, 5, 9) > .5 ? 0xe8c890 : 0xc89860); } D.fin(); };
    const linea = (on, t) => { L.ini(); if (on) for (let x = -80; x <= 80; x += 3) L.pon(x, 34, 12, 2, .5, .5, Math.floor(t * 4 + x / 6) % 2 ? P.yellow : P.amber); };
    const vista = (k, t) => { if (k <= 0) return; const n = Math.floor(k * 30); persona(L, 30, perfil(30), 6, P.red, { s: 2 }); for (let i = 0; i < n; i++) L.pon(32 - i * 2, perfil(30) + 10, 6, 2, 1.4, 1.4, i < 24 ? P.yellow : 0xc89860);
      for (const [j, km] of [[8, 1], [16, 2], [24, 3]]) if (n > j) { L.pon(32 - j * 2, perfil(30) + 14, 6, .8, 8, .8, P.white); L.pon(32 - j * 2, perfil(30) + 18, 6, 4, 3, .8, km === 3 ? P.red : P.white); } };
    const lluvia = (k, t) => { if (k <= 0) return; for (let i = 0; i < 200; i++) { const u = (t * .9 + hsh(i, 1, 4)) % 1, y = 140 - u * 136, x = -90 + hsh(i, 2, 4) * 180, z = -20 + hsh(i, 3, 4) * 50; if (hsh(i, 7, 4) > k) continue; L.pon(x, y, z, .4, 2.4, .4, y < 100 ? 0x9a6a40 : 0x9ad0f0); } };
    const manchas = (k) => { M.ini(); const n = Math.floor(k * 40); for (let i = 0; i < n; i++) M.pon(60 + (hsh(i, 1, 5) - .5) * 13, 4 + 5 + hsh(i, 2, 5) * 3.2, 22 + (hsh(i, 3, 5) - .5) * 5.4, .9, .3, .9, 0x8a5a30); M.fin(); };
    return { s, c, upd(t) { capa(1, t); L.ini(); linea(false, t); L.fin(); manchas(0); s.fog.near = 500; s.fog.far = 900; mira(c, [0, 90, 400], [0, 58, 0], .1); },
      acc: {
        cumbres(lt, dur, t) { capa(clamp(lt / (dur * .6), 0, 1), t); L.ini(); linea(lt > dur * .55, t); L.fin(); const q = qd(lt, dur); mira(c, [lerp(-40, 0, q), lerp(100, 90, q), lerp(440, 400, q)], [0, 58, 0], .1); },
        visibilidad(lt, dur, t) { capa(1, t); L.ini(); vista(clamp(lt / (dur * .7), 0, 1), t); L.fin(); const q = qd(lt, dur); mira(c, [lerp(50, 14, q), lerp(96, 90, q), lerp(260, 220, q)], [lerp(30, 8, q), lerp(66, 70, q), 0], .1); },
        barro(lt, dur, t) { const k = clamp(lt / (dur * .3), 0, 1); capa(1, t, clamp((lt - dur * .2) / (dur * .7), 0, 1) * .8); L.ini(); lluvia(k, t); L.fin(); manchas(clamp((lt - dur * .35) / (dur * .5), 0, 1)); const q = qd(lt, dur); mira(c, [lerp(0, 78, q), lerp(90, 34, q), lerp(400, 120, q)], [lerp(0, 72, q), lerp(58, 12, q), lerp(0, 22, q)], .1); },
        final(lt, dur, t) { capa(1, t, .5); L.ini(); L.fin(); manchas(1); const q = qd(lt, dur); mira(c, [lerp(78, 0, q), lerp(34, 90, q), lerp(120, 400, q)], [lerp(72, 0, q), lerp(12, 58, q), lerp(22, 0, q)], .1); },
      } };
  },
});
// marcador de tenis en una pantalla: título y dos filas con nombre y juegos de cada set
function marcadorT(P2, tit, filas, sepia = false) { const k = tit + JSON.stringify(filas) + sepia; if (P2._k === k) return; P2._k = k; const { g, cv, tex } = P2, W2 = cv.width, H2 = cv.height;
  g.fillStyle = sepia ? '#3e2731' : '#193c3e'; g.fillRect(0, 0, W2, H2); g.strokeStyle = sepia ? '#e4a672' : '#feae34'; g.lineWidth = 6; g.strokeRect(3, 3, W2 - 6, H2 - 6);
  g.font = `bold ${Math.round(H2 * .2)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = sepia ? '#ead4aa' : '#fee761'; g.fillText(tit, W2 / 2, H2 * .2);
  filas.forEach(([n, sets], i) => { const y = H2 * (.52 + i * .3); g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = `bold ${Math.round(H2 * .19)}px monospace`; g.fillText(n, W2 * .06, y);
    sets.forEach((x, j) => { g.textAlign = 'center'; g.fillStyle = sepia ? '#e4a672' : '#63c74d'; g.fillText(String(x), W2 * (.66 + j * .12), y); }); }); tex.needsUpdate = true; }
// —— pista de tenis (largo en z): fondo, líneas blancas y red; t0 = color de dentro, t1 = de fuera ——
function pistaT(v, c0, c1, lin = P.white) { v.box(-40, -1, -60, 40, 0, 60, (x, y, z) => { const ax = Math.abs(x), az = Math.abs(z);
    const linea = (az <= 36 && (ax === 16 || ax === 12)) || (ax <= 16 && az === 36) || (ax <= 12 && az === 20) || (ax === 0 && az <= 20 && z !== 0) || (ax <= 16 && az === 36);
    return linea ? lin : (ax <= 16 && az <= 36 ? c0 : c1); });
  for (let x = -18; x <= 18; x++) v.box(x, 0, 0, x + 1, x === -18 || x === 18 ? 4 : 3, 1, (xx, y) => y === 2 || Math.abs(x) === 18 ? P.white : ((x + y) & 1 ? P.ink : P.night)); }
Object.assign(FABE, {
  // —— Rescate 1: la cámara acorazada; la rueda de la puerta gira, los sacos bajan por la rampa al furgón y el contador llega a 3.600 millones ——
  camara_tesoro: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x1a1a28); s.fog = new THREE.Fog(0x1a1a28, 260, 480);
    luces(s, { cielo: 0xfff0d8, suelo: 0x403830, amb: 1.4, sol: 0xfff0d0, int: 1.3, dir: [30, 110, 90], sombra: 120 });
    const v = new Vox(); v.box(-120, -2, -80, 120, 0, 300, (x, y, z) => ((x >> 3) + (z >> 3)) & 1 ? P.dslate : P.slate); v.box(-120, 0, -64, 120, 90, -60, (x, y) => (y % 10 < 1 || x % 16 === 0) ? P.dslate : P.steel);
    for (let x = -26; x <= 26; x++) for (let y = 0; y <= 52; y++) { const d = Math.hypot(x, y - 26); if (d <= 26 && d >= 21) v.set(x - 34, y + 4, -59, P.silver); else if (d < 21) v.set(x - 34, y + 4, -59.5, d < 3 ? P.amber : P.steel); }
    v.box(8, 0, -56, 56, 3, -20, P.dbrown); s.add(v.build({ jit: .03 }));
    const fur = actor('furgon_tesoro', 1.3); fur.rotation.y = Math.PI; s.add(fur);
    const sacos = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => { const m = actor('saco_euros', .9); s.add(m); return m; });
    const cont = pantalla(46, 12, 460, 120); cont.m.position.set(32, 29, -59); s.add(cont.m);
    const R = new Bloques(40, true), K = new Bloques(80, true), c = cam(46); s.add(R.im, K.im);
    const rueda = (a) => { R.ini(); for (let i = 0; i < 6; i++) { const b = a + i * Math.PI / 3; for (let r = 3; r <= 12; r += 1.5) R.pon(-34 + Math.cos(b) * r, 30 + Math.sin(b) * r, -57.5, 1.4, 1.4, 1.4, P.amber); } R.fin(); };
    const pila = [[16, -46], [26, -46], [36, -46], [46, -46], [21, -36], [31, -36], [41, -36], [26, -27], [36, -27], [46, -30]];
    const carga = (k, t) => { sacos.forEach((m, i) => { const ki = clamp(k * 12 - i, 0, 1), [px, pz] = pila[i]; let x, y, z;
      if (ki <= 0) { x = px; y = 3 + 5 + (i > 6 ? 9 : i > 3 ? 4 : 0); z = pz; } else { const p = tiroP([px, 12, pz], [-12, 12, 30], 10, ss(ki)); x = p[0]; y = p[1]; z = p[2]; }
      m.visible = ki < 1; m.position.set(x, y, z); m.rotation.y = i + ki * 3; }); };
    const num = (k) => rotular(cont, [`${Math.round(3600 * k).toLocaleString('es-ES')} M€`], '#fee761', '#181425', 64, { borde: '#feae34' });
    return { s, c, upd(t) { rueda(0); carga(1, t); num(1); fur.position.set(-8, 0, 34); K.ini(); K.fin(); mira(c, [0, 70, 270], [0, 30, -16], .1); },
      acc: {
        pago(lt, dur, t) { const k = clamp(lt / (dur * .85), 0, 1); rueda(lt * 1.6); carga(k, t); num(ss(k)); fur.position.set(-8, 0, 34); const q = qd(lt, dur); mira(c, [lerp(40, 0, q), lerp(74, 70, q), lerp(300, 270, q)], [lerp(6, 0, q), 30, -16], .1); },
        pregunta(lt, dur, t) { rueda(0); carga(1, t); num(1); fur.position.set(lerp(-8, -150, qd(lt - dur * .2, dur * .8)), 0, 34); K.ini(); if (lt > dur * .25) interrB(K, 0, 72, -30, 2.4, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(0, -10, q), lerp(70, 70, q), lerp(270, 270, q)], [lerp(0, -6, q), lerp(30, 44, q), -16], .1); },
      } };
  },
  // —— Rescate 2: 2012 en tonos apagados; del edificio de Europa salen sacos por el puente hasta tres bancos torcidos que se enderezan; luego la montaña de 41.300 millones ——
  puente_2012: () => {
    const s = new THREE.Scene(); s.background = cielo([0x6a6a7a, 0x9a9488, 0xc8b898]); s.fog = new THREE.Fog(0xa89c88, 320, 700);
    luces(s, { cielo: 0xf0e0c8, suelo: 0x504840, amb: 1.4, sol: 0xffe8c8, int: 1.3, dir: [-40, 110, 90], sombra: 160 });
    const v = new Vox(); v.box(-200, -2, -200, 200, 0, 200, (x, y, z) => ((x >> 4) + (z >> 4)) & 1 ? 0x8a8a7a : 0x7a7a6c); v.box(-30, -2, -200, 30, 0, 200, 0x3a5a7a);
    v.box(-110, 0, -60, -50, 6, -10, P.silver); for (let x = -106; x < -52; x += 8) v.box(x, 6, -16, x + 3, 40, -13, P.white); v.box(-112, 40, -62, -48, 46, -10, P.silver); v.box(-104, 46, -55, -56, 52, -18, P.silver); v.box(-110, 6, -60, -50, 40, -20, P.steel);
    v.box(-48, 6, -40, 48, 9, -26, 0x9a8a70); for (let x = -48; x <= 48; x += 8) v.box(x, 9, -40, x + 1, 14, -39, P.dbrown); s.add(v.build({ jit: .03 })); sueloP(s, 0x7a7a6c);
    const eu = pantalla(26, 26, 260, 260); eu.m.position.set(-80, 64, -15); s.add(eu.m); { const { g, tex } = eu; g.fillStyle = '#124e89'; g.fillRect(0, 0, 260, 260); g.fillStyle = '#fee761'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(130 + Math.cos(a) * 88 - 9, 130 + Math.sin(a) * 88 - 9, 18, 18); } tex.needsUpdate = true; }
    const bancos = [0, 1, 2].map(i => { const b = new Vox(); b.box(-10, 0, -10, 10, 30 + i * 6, 10, (x, y, z) => (y % 6 < 3 && (x & 3) < 2 && (Math.abs(z) === 10 || Math.abs(x) === 10)) ? P.amber : 0xb8a888); b.box(-11, 30 + i * 6, -11, 11, 32 + i * 6, 11, P.dbrown);
      const g = new THREE.Group(); g.add(b.build({ jit: .03 })); g.position.set(62 + i * 26, 0, -40 + i * 8); s.add(g); const p = pantalla(18, 4, 180, 40); rotular(p, ['BANCO'], '#ffffff', '#733e39', 30); p.m.position.set(0, 24, 10.2); g.add(p.m); return g; });
    const ano = pantalla(26, 9, 260, 90); ano.m.position.set(0, 46, -40); s.add(ano.m); rotular(ano, ['2012'], '#fee761', '#3e2731', 70);
    const sacos = Array.from({ length: 9 }, () => { const m = actor('saco_euros', .9); s.add(m); return m; });
    const M = new Bloques(900, false), W = new Bloques(10), c = cam(46); s.add(M.im, W.im);
    const viaje = (k, t) => sacos.forEach((m, i) => { const u = clamp(k * 1.6 - i * .07, 0, 1); m.visible = u > 0 && u < 1; const x = lerp(-50, 60 + (i % 3) * 26, u); m.position.set(x, 14 + Math.abs(Math.sin(u * 12)) * 1.5, -33); m.rotation.y = t + i; });
    const tuercen = (k) => bancos.forEach((g, i) => { g.rotation.z = (1 - k) * (i % 2 ? .12 : -.1); g.rotation.x = (1 - k) * .05; });
    const monte = (k) => { M.ini(); const n = Math.floor(k * 820); for (let i = 0; i < n; i++) { const r = Math.sqrt(hsh(i, 1, 6)) * 34, a = hsh(i, 2, 6) * 6.283, x = Math.cos(a) * r, z = 40 + Math.sin(a) * r * .6, h = Math.max(0, (34 - r) * 1.2);
      M.pon(x, Math.min(h, hsh(i, 3, 6) * h) + 1.5, z, 3, 3, 3, hsh(i, 4, 6) > .5 ? P.tan : P.sand); } M.fin(); W.ini(); if (k > .3) persona(W, 40, 0, 52, P.navy, { s: 1.5 }); W.fin(); };
    return { s, c, upd(t) { viaje(0, t); tuercen(1); monte(0); mira(c, [0, 110, 390], [6, 26, -30], .1); },
      acc: {
        prestamo(lt, dur, t) { const k = clamp(lt / dur, 0, 1); viaje(k, t); tuercen(clamp(k * 1.6 - .5, 0, 1)); monte(0); const q = qd(lt, dur); mira(c, [lerp(-50, 10, q), lerp(100, 110, q), lerp(360, 390, q)], [lerp(-30, 10, q), 28, -30], .1); },
        montana(lt, dur, t) { viaje(0, t); tuercen(1); monte(clamp(lt / (dur * .7), 0, 1)); const q = qd(lt, dur); mira(c, [lerp(10, 0, q), lerp(110, 80, q), lerp(390, 230, q)], [lerp(10, 0, q), lerp(28, 22, q), lerp(-30, 30, q)], .1); },
      } };
  },
  // —— Rescate 3: el camino de los plazos (2014 → 2027) hacia el fondo; el furgón devuelve un saco por año, la pila se encoge; queda el pedestal de 2027; los inspectores se van con sus maletines ——
  calendario_plazos: () => {
    const s = new THREE.Scene(); s.background = cielo([0x2a68b8, 0x8ab8e0, 0xf0e8d8]); s.fog = new THREE.Fog(0xc8d8e8, 300, 640);
    luces(s, { cielo: 0xffffff, suelo: 0x506040, amb: 1.4, sol: 0xfff0d8, int: 1.4, dir: [-50, 100, 80], sombra: 200 });
    const AN = Array.from({ length: 14 }, (_, i) => 2014 + i), PO = AN.map((_, i) => [-30 + i * 6, 40 - i * 20]);
    const v = new Vox(); v.box(-200, -2, -320, 200, 0, 200, (x, y, z) => hsh(x >> 2, 1, z >> 2) > .5 ? P.lime : P.green); PO.forEach(([x, z], i) => v.box(x - 6, 0, z - 6, x + 6, 3 + (i === 13 ? 2 : 0), z + 6, i === 13 ? P.amber : P.silver));
    for (let i = 0; i < 13; i++) { const [x0, z0] = PO[i], [x1, z1] = PO[i + 1]; for (let u = 0; u <= 1; u += .05) v.box(Math.round(lerp(x0, x1, u)) - 2, 0, Math.round(lerp(z0, z1, u)) - 2, Math.round(lerp(x0, x1, u)) + 2, 1, Math.round(lerp(z0, z1, u)) + 2, P.sand); }
    v.box(-96, 0, -30, -94, 30, -10, P.dbrown); v.box(-96, 0, 6, -94, 30, 26, P.dbrown); v.box(-96, 30, -30, -94, 34, 26, P.dbrown); s.add(v.build({ jit: .03 })); sueloP(s, P.green);
    const et = AN.map((a, i) => { const p = pantalla(12, 4.4, 120, 44); rotular(p, [String(a)], '#181425', i === 13 ? '#feae34' : '#ffffff', 30); p.m.position.set(PO[i][0], 6.5, PO[i][1] + 6.3); s.add(p.m); return p; });
    const fur = actor('furgon_tesoro', .8); s.add(fur); const mal = [0, 1].map(() => { const m = actor('maletin_negro', .55); s.add(m); return m; });
    const visita = pantalla(30, 16, 300, 160); visita.m.position.set(-84, 30, -16); s.add(visita.m);
    const B = new Bloques(400, false), W = new Bloques(30), c = cam(46); s.add(B.im, W.im);
    const pila = (n) => { for (let i = 0; i < n; i++) { const a = i % 6, b = Math.floor(i / 6); B.pon(-52 + (a % 3) * 4.2, 1.6 + b * 3.4, 34 + Math.floor(a / 3) * 4.2, 3.6, 3.2, 3.6, i % 2 ? P.tan : P.sand); } };
    const pagados = (k, t) => { for (let i = 0; i < 14; i++) { const ki = clamp(k * 13 - i, 0, 1); if (ki <= 0) continue; const [x, z] = PO[i]; const nn = i === 13 ? 0 : 2; for (let j = 0; j < nn; j++) B.pon(x - 2 + j * 4, 3 + 1.6 + ki * 0, z, 3.4, 3.2, 3.4, (Math.floor(t * 3) + j) % 2 && i === Math.floor(k * 13) ? P.yellow : P.tan); } };
    const furPos = (k) => { const f = clamp(k * 13, 0, 13), i = Math.min(12, Math.floor(f)), u = f - i, [x0, z0] = PO[i], [x1, z1] = PO[Math.min(13, i + 1)]; fur.position.set(lerp(x0, x1, ss(u)) + 14, 0, lerp(z0, z1, ss(u)) + 4); fur.rotation.y = Math.atan2(z1 - z0, -(x1 - x0)) + Math.PI; };
    const vis = (tachado) => { const k = 'v' + tachado; if (visita._k === k) return; visita._k = k; const { g, tex } = visita; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 300, 160); g.fillStyle = '#a22633'; g.fillRect(0, 0, 300, 40);
      g.fillStyle = '#ffffff'; g.font = 'bold 28px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VISITAS', 150, 21); g.fillStyle = '#181425'; g.font = 'bold 24px monospace'; g.fillText('ENERO · JULIO', 150, 80); g.fillText('REVISAR CUENTAS', 150, 120);
      if (tachado) { g.strokeStyle = '#e43b44'; g.lineWidth = 12; g.beginPath(); g.moveTo(20, 50); g.lineTo(280, 150); g.moveTo(280, 50); g.lineTo(20, 150); g.stroke(); } tex.needsUpdate = true; };
    const inspect = (k, t) => { W.ini(); [0, 1].forEach(i => { const x = lerp(-70, -112, ss(k)) + i * 6, z = -2 + i * 5; const vis2 = x > -100; if (vis2) persona(W, x, 0, z, P.ink, { s: 1.6, pelo: P.ink }); mal[i].visible = vis2; mal[i].position.set(x + 1.8, 4.5, z + 1.6); }); W.fin(); };
    const base = (t) => { mal.forEach(m => m.visible = false); W.ini(); W.fin(); vis(false); visita.m.visible = false; };
    return { s, c, upd(t) { base(t); B.ini(); pila(12); pagados(0, t); B.fin(); furPos(0); mira(c, [-80, 70, 170], [0, 6, -80], .1); },
      acc: {
        plazos(lt, dur, t) { base(t); const k = clamp(lt / dur, 0, 1) * (11.5 / 13); B.ini(); pila(Math.round(26 - k * 13 * 2)); pagados(k, t); B.fin(); furPos(k); const q = qd(lt, dur); mira(c, [lerp(-80, -40, q), lerp(70, 64, q), lerp(170, 60, q)], [lerp(0, 30, q), 6, lerp(-80, -160, q)], .1); },
        ultimo(lt, dur, t) { base(t); const k = lerp(11.5, 12.6, clamp(lt / (dur * .5), 0, 1)) / 13; B.ini(); pila(2); pagados(k, t); const on = Math.floor(t * 3) % 2; B.pon(PO[13][0] - 2, 5 + 1.6, PO[13][1], 3.4, 3.2, 3.4, on ? P.yellow : P.amber); B.pon(PO[13][0] + 2, 5 + 1.6, PO[13][1], 3.4, 3.2, 3.4, on ? P.amber : P.yellow); B.fin(); furPos(k);
          const q = qd(lt, dur); mira(c, [lerp(-40, -20, q), lerp(64, 44, q), lerp(60, -150, q)], [lerp(30, PO[13][0], q), 6, lerp(-160, PO[13][1], q)], .1); },
        inspectores(lt, dur, t) { B.ini(); pila(2); pagados(12.6 / 13, t); B.fin(); furPos(12.6 / 13); visita.m.visible = true; vis(lt > dur * .6); inspect(clamp((lt - dur * .1) / (dur * .8), 0, 1), t);
          const q = qd(lt, dur); mira(c, [lerp(-30, -50, q), 40, lerp(110, 100, q)], [-84, lerp(16, 22, q), -10], .1); },
        final(lt, dur, t) { base(t); B.ini(); pila(2); pagados(12.6 / 13, t); B.fin(); furPos(12.6 / 13); const q = qd(lt, dur); mira(c, [lerp(-50, -60, q), lerp(40, 90, q), lerp(100, 180, q)], [lerp(-84, 0, q), lerp(22, 6, q), lerp(-10, -90, q)], .1); },
      } };
  },
  // —— Tenis 1: pista cubierta de la academia; el jugador de blanco entrena con la máquina de bolas, llega el entrenador de rojo y luego pelotea con el de azul ——
  pista_cubierta: () => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0x202838); s.fog = new THREE.Fog(0x202838, 200, 420);
    luces(s, { cielo: 0xffffff, suelo: 0x304050, amb: 1.5, sol: 0xffffff, int: 1.2, dir: [-20, 120, 60], sombra: 90 });
    const v = new Vox(); pistaT(v, P.navy, P.dgreen); for (let x = -60; x < 60; x++) for (let z = -80; z < 120; z++) if (!(x >= -40 && x < 40 && z >= -60 && z < 60)) v.set(x, -1, z, P.dslate);
    v.box(-48, 0, -70, 48, 60, -66, P.dgreen); v.box(-48, 0, -70, -44, 60, 90, P.night); v.box(44, 0, -70, 48, 60, 90, P.night);
    for (let z = -60; z <= 80; z += 20) { v.box(-44, 56, z, 44, 58, z + 2, P.steel); for (const x of [-24, 0, 24]) v.box(x - 3, 54, z - 2, x + 3, 55, z + 4, P.white); } v.luz(P.white);
    v.box(-30, 0, -64, 30, 10, -62, P.white); v.box(44, 0, -8, 46, 8, 8, P.dbrown); s.add(v.build({ jit: .03 }));
    const cart = pantalla(40, 6, 400, 60); rotular(cart, ['ACADEMIA · MANACOR'], '#ffffff', '#265c42', 34); cart.m.position.set(0, 16, -65.5); s.add(cart.m);
    const jb = actor('tenista_blanco', .5), ja = actor('tenista_azul', .5), en = actor('tenista_rojo', .5); s.add(jb, ja, en); const bb = jb.getObjectByName('brazo'), ba = ja.getObjectByName('brazo');
    const tag = pantalla(12, 3, 240, 60); rotular(tag, ['ENTRENADOR'], '#ffffff', '#a22633', 34); s.add(tag.m);
    const B = new Bloques(120, true), K = new Bloques(80, true), c = cam(46); s.add(B.im, K.im);
    const maquina = () => { B.pon(0, 3, -30, 6, 6, 6, P.slate); B.pon(0, 7, -30, 4, 2, 4, P.ink); for (let i = 0; i < 6; i++) bolaT(B, -2 + (i % 3) * 2, 8.5, -31 + Math.floor(i / 3) * 2, 1); };
    const golpe = (b, u) => { b.rotation.x = u < .5 ? lerp(0, 1.2, u * 2) : lerp(1.2, -1.6, (u - .5) * 2); };
    const entrena = (t) => { const per = 1.4, u = (t % per) / per; const p = tiroP([0, 8, -30], [3, 6, 26], 6, clamp(u * 1.25, 0, 1)); B.ini(); maquina(); if (u < .8) bolaT(B, ...p, 1.2); else { const p2 = tiroP([3, 6, 26], [-6, 1, -34], 5, (u - .8) * 5); bolaT(B, ...p2, 1.2); } B.fin();
      jb.position.set(5, 0, 30); jb.rotation.y = Math.PI; golpe(bb, clamp((u - .6) / .4, 0, 1)); };
    const peloteo = (t) => { const per = 2.2, f = (t % per) / per, ida = f < .5, u = ida ? f * 2 : (f - .5) * 2; const p = ida ? tiroP([4, 6, 28], [-4, 6, -28], 7, u) : tiroP([-4, 6, -28], [4, 6, 28], 7, u); B.ini(); bolaT(B, ...p, 1.3); B.fin();
      jb.position.set(5 + Math.sin(t) * 2, 0, 30); jb.rotation.y = Math.PI; ja.position.set(-4 + Math.sin(t * 1.3) * 3, 0, -30); ja.rotation.y = 0; golpe(bb, ida ? 1 : clamp((u - .7) / .3, 0, 1)); golpe(ba, ida ? clamp((u - .7) / .3, 0, 1) : 1); };
    const base = () => { ja.visible = false; en.visible = false; tag.m.visible = false; };
    return { s, c, upd(t) { base(); entrena(t); K.ini(); K.fin(); mira(c, [10, 40, 100], [0, 6, 0], .1); },
      acc: {
        entrena(lt, dur, t) { base(); entrena(t); const q = qd(lt, dur); mira(c, [lerp(30, 12, q), lerp(36, 34, q), lerp(100, 86, q)], [lerp(4, 2, q), 8, lerp(6, 2, q)], .1); },
        pregunta(lt, dur, t) { base(); entrena(t); K.ini(); if (lt > dur * .25) interrB(K, 5, 34, 30, 1.2, P.yellow); K.fin(); const q = qd(lt, dur); mira(c, [lerp(12, 20, q), lerp(30, 30, q), lerp(76, 80, q)], [lerp(2, 5, q), lerp(8, 18, q), lerp(4, 20, q)], .1); },
        ferrer(lt, dur, t) { base(); entrena(t); en.visible = true; const k = qd(lt, dur * .7); en.position.set(lerp(36, 14, k), 0, 32); en.rotation.y = k < 1 ? -Math.PI / 2 : Math.PI; tag.m.visible = k > .6; tag.m.position.set(9, 14, 33);
          const q = qd(lt, dur); mira(c, [lerp(20, 16, q), lerp(30, 22, q), lerp(80, 70, q)], [lerp(5, 10, q), lerp(18, 10, q), lerp(20, 30, q)], .1); },
        peloteo(lt, dur, t) { base(); ja.visible = true; peloteo(lt); const q = qd(lt, dur); mira(c, [lerp(16, 10, q), lerp(22, 62, q), lerp(70, 92, q)], [lerp(10, 0, q), lerp(10, 0, q), lerp(30, -6, q)], .1); },
      } };
  },
  // —— Tenis 2: pista de tierra batida al aire libre con grada y marcador; la final de 2022 (blanco contra azul) y el recuerdo de 2013 en sepia (rojo contra azul) ——
  final_tierra: () => {
    const s = new THREE.Scene(); const BG0 = new THREE.Color(0x5aa0e0), BG1 = new THREE.Color(0xb89870); s.background = BG0.clone(); s.fog = new THREE.Fog(0xa8c8e8, 240, 480);
    luces(s, { cielo: 0xffffff, suelo: 0x806040, amb: 1.4, sol: 0xfff0d8, int: 1.4, dir: [-40, 110, 60], sombra: 110 });
    const v = new Vox(); pistaT(v, P.orange, 0xd86a2a); for (let k = 0; k < 8; k++) { const y = k * 4, z0 = -66 - k * 5; v.box(-80, y, z0 - 5, 80, y + 4, z0, (x, yy, z) => hsh(x, yy, z) > .45 ? [P.white, P.navy, P.red, P.yellow, P.lime][(x + z + yy) % 5 & 7] : P.dgreen); }
    for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) { const y = k * 4, x0 = sx * (46 + k * 5); v.box(Math.min(x0, x0 + sx * 5), y, -60, Math.max(x0, x0 + sx * 5), y + 4, 60, (x, yy, z) => hsh(x, yy, z) > .5 ? [P.white, P.navy, P.red, P.amber][(z + yy) & 3] : P.dgreen); }
    v.box(-30, 0, -64, 30, 6, -62, P.dgreen); s.add(v.build({ jit: .04 })); sueloP(s, P.dgreen, -1.05);
    const mar = pantalla(44, 22, 440, 220); mar.m.position.set(0, 19, -61); s.add(mar.m);
    const silla = actor('silla_juez', .9); silla.position.set(-24, 0, 0); silla.rotation.y = Math.PI / 2; s.add(silla);
    const jb = actor('tenista_blanco', .5), ja = actor('tenista_azul', .5), jr = actor('tenista_rojo', .5); s.add(jb, ja, jr); const bb = jb.getObjectByName('brazo'), ba = ja.getObjectByName('brazo'), br = jr.getObjectByName('brazo');
    const B = new Bloques(200, true), c = cam(46); s.add(B.im);
    const golpe = (b, u) => { b.rotation.x = u < .5 ? lerp(0, 1.2, u * 2) : lerp(1.2, -1.6, (u - .5) * 2); };
    const sepia = (k) => { s.background.copy(BG0).lerp(BG1, k); s.fog.color.set(0xa8c8e8).lerp(new THREE.Color(0xc0a078), k); };
    const juego = (t, rival, rb) => { const per = 2.2, f = (t % per) / per, ida = f < .5, u = ida ? f * 2 : (f - .5) * 2; const p = ida ? tiroP([4, 6, 28], [-5, 6, -28], 8, u) : tiroP([-5, 6, -28], [4, 6, 28], 8, u); bolaT(B, ...p, 1.3);
      rival.visible = true; rival.position.set(5 + Math.sin(t) * 3, 0, 31); rival.rotation.y = Math.PI; ja.position.set(-5 + Math.sin(t * 1.2) * 3, 0, -31); ja.rotation.y = 0; golpe(rb, ida ? 1 : clamp((u - .7) / .3, 0, 1)); golpe(ba, ida ? clamp((u - .7) / .3, 0, 1) : 1); };
    const fiesta = (t) => { ja.position.y = Math.abs(Math.sin(t * 5)) * 4; ba.rotation.x = Math.PI; for (let i = 0; i < 90; i++) { const u = (t * .3 + hsh(i, 1, 3)) % 1; B.pon(-40 + hsh(i, 2, 3) * 80, 40 - u * 40, -40 + hsh(i, 3, 3) * 60, .8, .8, .3, [P.yellow, P.white, P.red][i % 3]); } };
    const base = () => { jb.visible = jr.visible = false; ja.position.y = 0; sepia(0); };
    return { s, c, upd(t) { base(); B.ini(); juego(t, jb, bb); B.fin(); marcadorT(mar, 'FINAL 2022', [['NADAL', [6, 6, 6]], ['RUUD', [3, 3, 0]]]); mira(c, [0, 34, 96], [0, 10, -14], .1); },
      acc: {
        pero(lt, dur, t) { base(); B.ini(); juego(t, jb, bb); B.fin(); marcadorT(mar, 'FINAL 2022', [['NADAL', []], ['RUUD', []]]); const q = qd(lt, dur); mira(c, [lerp(-60, 0, q), lerp(110, 34, q), lerp(160, 96, q)], [0, lerp(0, 10, q), lerp(0, -14, q)], .1); },
        final_2022(lt, dur, t) { base(); const n = Math.min(3, Math.floor(lt / (dur * .26)) + 1), fin = lt > dur * .8; B.ini(); if (fin) { jb.visible = true; jb.position.set(5, 0, 31); fiesta(t); } else juego(t, jb, bb); B.fin();
          marcadorT(mar, 'FINAL 2022', [['NADAL', [6, 6, 6].slice(0, n)], ['RUUD', [3, 3, 0].slice(0, n)]]); const q = qd(lt, dur); mira(c, [lerp(0, 16, q), lerp(34, 36, q), lerp(96, 100, q)], [lerp(0, 4, q), lerp(10, 12, q), -14], .1); },
        ferrer2013(lt, dur, t) { base(); sepia(clamp(lt / .6, 0, 1)); const n = Math.min(3, Math.floor(lt / (dur * .25)) + 1); B.ini(); juego(t, jr, br); B.fin(); marcadorT(mar, 'FINAL 2013', [['NADAL', [6, 6, 6].slice(0, n)], ['FERRER', [3, 2, 3].slice(0, n)]], true);
          const q = qd(lt, dur); mira(c, [lerp(-26, -10, q), lerp(34, 36, q), lerp(96, 100, q)], [0, lerp(10, 12, q), -14], .1); },
        final_cierre(lt, dur, t) { base(); B.ini(); juego(t, jb, bb); B.fin(); marcadorT(mar, 'FINAL 2022', [['NADAL', [6, 6, 6]], ['RUUD', [3, 3, 0]]]); mira(c, [0, 44, 120], [0, 10, -14], .1); },
      } };
  },
});
