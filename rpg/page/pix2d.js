// pix2d.js — escenas en PIXEL ART 2D (21/12/2026, decisión del usuario: «que ya no sea como vóxeles»).
// Cada escena dibuja con canvas 2D a 270×480; el fotograma se ajusta a la paleta ENDESGA-32 (píxeles limpios)
// y se amplía por vecino más cercano. Se usan desde el guion igual que las de vóxeles: lugar = nombre de PIX.
export const PW = 270, PH = 480;
const PAL = ['#be4a2f', '#d77643', '#ead4aa', '#e4a672', '#b86f50', '#733e39', '#3e2731', '#a22633', '#e43b44', '#f77622', '#feae34', '#fee761', '#63c74d', '#3e8948', '#265c42', '#193c3e', '#124e89', '#0099db', '#2ce8f5', '#ffffff', '#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466', '#262b44', '#181425', '#ff0044', '#68386c', '#b55088', '#f6757a', '#e8b796', '#c28569'];
const PRGB = PAL.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
export const K2 = { ink: '#181425', night: '#262b44', dslate: '#3a4466', slate: '#5a6988', steel: '#8b9bb4', silver: '#c0cbdc', white: '#ffffff', red: '#e43b44', crimson: '#a22633', orange: '#f77622', amber: '#feae34', yellow: '#fee761', lime: '#63c74d', green: '#3e8948', dgreen: '#265c42', teal: '#193c3e', navy: '#124e89', blue: '#0099db', cyan: '#2ce8f5', sand: '#ead4aa', tan: '#e4a672', brown: '#b86f50', dbrown: '#733e39', umber: '#3e2731', plum: '#68386c', rose: '#b55088', pink: '#f6757a', skin: '#e8b796', skin2: '#c28569', rust: '#be4a2f', clay: '#d77643', hot: '#ff0044' };
const C = K2;
const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
let out = null, go = null; const cache = new Map();
function cuantiza() { const im = g.getImageData(0, 0, PW, PH), d = im.data; for (let i = 0; i < d.length; i += 4) { const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; let c = cache.get(k); if (c === undefined) { let b = 1e9; for (let j = 0; j < PRGB.length; j++) { const p = PRGB[j], e = (p[0] - d[i]) ** 2 * .3 + (p[1] - d[i + 1]) ** 2 * .59 + (p[2] - d[i + 2]) ** 2 * .11; if (e < b) { b = e; c = j; } } cache.set(k, c); } const p = PRGB[c]; d[i] = p[0]; d[i + 1] = p[1]; d[i + 2] = p[2]; d[i + 3] = 255; } g.putImageData(im, 0, 0); }
// —— utilidades de dibujo (todo en píxeles de 270×480) ——
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ss = x => x * x * (3 - 2 * x), qd = (lt, dur) => ss(clamp(lt / Math.max(.1, dur), 0, 1));
const hsh = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const RO = (x, y, w, h, c, o = C.ink) => { R(x - 1, y - 1, w + 2, h + 2, o); R(x, y, w, h, c); };
const O = (x, y, rx, ry, c, o) => { g.beginPath(); g.ellipse(Math.round(x), Math.round(y), Math.max(.5, rx), Math.max(.5, ry), 0, 0, 6.2832); if (o) { g.fillStyle = o; g.fill(); g.beginPath(); g.ellipse(Math.round(x), Math.round(y), Math.max(.5, rx - 1), Math.max(.5, ry - 1), 0, 0, 6.2832); } g.fillStyle = c; g.fill(); };
const POLY = (pts, c, o) => { const f = () => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }; if (o) { f(); g.strokeStyle = o; g.lineWidth = 2; g.stroke(); } f(); g.fillStyle = c; g.fill(); };
const LN = (pts, c, w = 1) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const DITH = (x0, y0, w, h, c0, c1, vert = true) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = vert ? y / h : x / w; R(x0 + x, y0 + y, 1, 1, k * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? c1 : c0); } };
const GRAD = (y0, y1, cols) => { const n = cols.length - 1, h = (y1 - y0) / n; for (let i = 0; i < n; i++) DITH(0, y0 + i * h, PW, Math.ceil(h), cols[i], cols[i + 1]); };
const TXT = (s, x, y, c, px = 12, o = C.ink) => { g.font = `bold ${px}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) g.fillText(s, x + dx, y + dy); g.fillStyle = c; g.fillText(s, x, y); };
// cartel de etapa: caja con borde y texto, entra cayendo
const CARTEL = (s, bg, k = 1) => { if (!s) return; g.font = 'bold 15px monospace'; const w = Math.min(250, g.measureText(s).width + 20), y = 52 - (1 - ss(clamp(k, 0, 1))) * 30; RO(PW / 2 - w / 2, y - 12, w, 24, bg); R(PW / 2 - w / 2, y - 12, w, 3, 'rgba(255,255,255,.35)'); TXT(s, PW / 2, y + 1, C.white, 15); };
const CHISPA = (x, y, k, t, cols = [C.yellow, C.white, C.orange]) => { for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + t * 2, r = 4 + k * 22; R(x + Math.cos(a) * r - 1, y + Math.sin(a) * r - 1, 3 - k * 2 + 1, 3 - k * 2 + 1, cols[i % cols.length]); } };
// zoom suave de cámara: escala alrededor de (cx, cy)
const CAM = (z, cx = PW / 2, cy = PH * .4) => { g.setTransform(z, 0, 0, z, cx - cx * z, cy - cy * z); };

// —— la mano (brazo con manga azul que entra por la derecha), punta de los dedos en (x, y) ——
function mano(x, y, t, rojo = 0) {
  g.save(); g.translate(x, y); g.scale(1.6, 1.6); g.translate(-x, -y); manoB(x, y, t, rojo); g.restore();
}
function manoB(x, y, t, rojo = 0) {
  const sk = C.skin, sh = C.skin2;
  RO(x + 40, y - 12, PW - x, 26, C.blue); R(x + 40, y - 12, PW - x, 6, C.cyan); R(x + 38, y - 13, 6, 28, C.navy);
  RO(x + 12, y - 9, 30, 20, sk); R(x + 12, y + 6, 30, 5, sh);
  for (let i = 0; i < 4; i++) { const fy = y - 8 + i * 5, fl = [20, 24, 23, 18][i]; RO(x + 12 - fl + (i === 0 ? 4 : 0), fy, fl, 4, i === 3 ? sh : sk); }
  RO(x + 18, y - 15, 14, 6, sk);
  if (rojo > 0) { g.globalAlpha = rojo; R(x + 1, y - 7, 12, 14, C.pink); R(x + 3, y - 5, 7, 10, C.red); g.globalAlpha = 1; }
}
// —— la cocina, de lado: azulejos, horno abierto con resistencias y bandeja de galletas ——
function cocina(t, o = {}) {
  GRAD(0, 300, [C.teal, '#1f4a4a', C.dgreen]); for (let y = 6; y < 300; y += 18) for (let x = (y / 18 & 1) * 9; x < PW; x += 18) R(x, y, 17, 17, (x + y) % 36 ? '#2b5f5c' : '#2f6a66');
  R(0, 300, PW, 180, C.brown); for (let x = 0; x < PW; x += 30) R(x, 300, 1, 180, C.dbrown); R(0, 300, PW, 4, C.tan);
  // horno
  RO(30, 110, 210, 210, C.slate); R(30, 110, 210, 8, C.steel); R(30, 140, 210, 3, C.dslate);
  for (let i = 0; i < 4; i++) O(60 + i * 18, 126, 5, 5, C.silver, C.ink);
  RO(48, 152, 174, 150, '#3b1a1a'); const pul = .6 + Math.sin(t * 7) * .2;
  DITH(50, 154, 170, 146, '#7a2a1a', '#3b1a1a'); for (const yy of [166, 288]) { LN([[56, yy], [214, yy]], pul > .7 ? C.amber : C.orange, 3); LN([[56, yy], [214, yy]], C.yellow, 1); }
  // bandeja que sale del horno
  const by = 214; RO(40, by, 190, 6, C.silver); R(40, by, 190, 2, C.white); R(34, by - 4, 8, 10, C.steel); R(228, by - 4, 8, 10, C.steel);
  for (let i = 0; i < 6; i++) { const x = 60 + i * 28; O(x, by - 5, 11, 5, C.tan, C.dbrown); R(x - 5, by - 8, 4, 2, C.sand); R(x + 2, by - 6, 2, 2, C.dbrown); R(x - 1, by - 4, 2, 2, C.dbrown); }
  // ondas de calor
  for (let i = 0; i < 7; i++) { const x = 55 + i * 26, ph = (t * 1.1 + i * .37) % 1; const pts = []; for (let k = 0; k < 8; k++) pts.push([x + Math.sin(k * .9 + t * 5 + i) * 3, by - 12 - ph * 40 - k * 5]); g.globalAlpha = 1 - ph; LN(pts, k(i), 1.5); g.globalAlpha = 1; }
  function k(i) { return i % 2 ? C.orange : C.amber; }
}
const COCINA = {
  idle(t) { cocina(t); mano(290, 205, t); },
  toca(lt, dur, t) { const u = lt / dur; cocina(t); let k = u < .62 ? ss(u / .62) : 1 - ss(clamp((u - .7) / .2, 0, 1)) * .6; const x = lerp(290, 214, k), sh = u > .64 && u < .85 ? Math.sin(t * 70) * 2 : 0; mano(x + sh, 205 + sh * .5, t, u > .64 ? 1 : 0); if (u > .62 && u < .92) CHISPA(214, 208, (u - .62) / .3, t, [C.yellow, C.white, C.red]); return 1 + .12 * ss(clamp((u - .45) / .3, 0, 1)); },
  otra(lt, dur, t) { const u = lt / dur; cocina(t); mano(lerp(290, 216, ss(clamp(u * 1.05, 0, 1))), 205, t); return 1 + .1 * ss(u); },
};
// —— la piel en corte: epidermis de células, dermis con vasos, pelo y glándula, grasa ——
const Y0 = 170, EPI = 22, DER = 100, X0 = 0, X1 = PW, ZQ0 = 80, ZQ1 = 190;
function piel(t, o = {}) {
  const quema = o.quema || 0, roja = o.roja || 0, hin = o.hin || 0, pela = o.pela || 0, nueva = o.nueva ?? 0, frio = o.frio || 0;
  GRAD(0, PH, ['#1a1228', C.plum, '#40214a', C.umber]);
  const bump = x => x > ZQ0 && x < ZQ1 ? hin * 9 * Math.sin((x - ZQ0) / (ZQ1 - ZQ0) * Math.PI) : 0;
  // grasa
  R(0, Y0 + EPI + DER, PW, 90, '#c9a050'); for (let i = 0; i < 26; i++) { const x = (i % 9) * 32 + (i / 9 | 0) * 14 - 6, y = Y0 + EPI + DER + 12 + (i / 9 | 0) * 26; O(x, y, 15, 11, C.amber, C.brown); R(x - 7, y - 6, 5, 3, C.yellow); }
  // dermis con fibras
  const dCol = roja > .4 ? '#e8707a' : C.pink; R(0, Y0 + EPI, PW, DER, dCol); for (let i = 0; i < 40; i++) { const y = Y0 + EPI + 8 + (i % 8) * 12, x = (i / 8 | 0) * 60 + (i % 3) * 13; LN([[x, y], [x + 10, y + 3], [x + 20, y - 1], [x + 30, y + 2]], C.rose, 1); }
  if (roja > 0) { g.globalAlpha = roja * .45; R(ZQ0 - 20, Y0 + EPI, ZQ1 - ZQ0 + 40, DER * .8, C.red); g.globalAlpha = 1; }
  // pelo y glándula
  const hx = 46; LN([[hx, Y0 + 92], [hx, Y0 - 50]], C.umber, 3); O(hx, Y0 + 94, 6, 7, C.dbrown, C.ink); LN([[hx - 7, Y0 + 20], [hx - 7, Y0 + 90]], C.dbrown, 1); LN([[hx + 7, Y0 + 20], [hx + 7, Y0 + 90]], C.dbrown, 1);
  for (let k = 0; k < 4; k++) O(228 + (k % 2) * 8, Y0 + 80 + k * 4, 5, 3, C.cyan, C.navy); LN([[230, Y0 + 76], [230, Y0]], C.navy, 1);
  // vasos: dos tubos que ondulan y asas que suben hacia la epidermis
  for (const [yy, col, col2] of [[Y0 + 58, C.red, C.pink], [Y0 + 78, C.navy, C.blue]]) { const pts = []; for (let x = -4; x <= PW + 4; x += 6) pts.push([x, yy + Math.sin(x * .05 + (yy > Y0 + 70 ? 1 : 0)) * 4]); const w0 = 7, w = w0 + (col === C.red ? roja * 6 : 0) * 1; LN(pts, C.ink, w + 2); LN(pts, col, w); LN(pts.map(([x, y]) => [x, y - w / 4]), col2, 1.5); }
  for (let i = 0; i < 6; i++) { const x = 26 + i * 44, w = 3 + (x > ZQ0 - 10 && x < ZQ1 + 10 ? roja * 3 : 0); LN([[x - 5, Y0 + 58], [x - 4, Y0 + EPI + 4 - bump(x) * .3], [x + 4, Y0 + EPI + 4 - bump(x) * .3], [x + 5, Y0 + 58]], C.ink, w + 2); LN([[x - 5, Y0 + 58], [x - 4, Y0 + EPI + 4 - bump(x) * .3], [x + 4, Y0 + EPI + 4 - bump(x) * .3], [x + 5, Y0 + 58]], C.red, w); }
  // epidermis: 3 filas de células
  for (let row = 0; row < 3; row++) for (let i = 0; i < 28; i++) { const cw = 10, x = i * cw + (row % 2) * 5 - 5, cx = x + cw / 2, y = Y0 + row * 7 - bump(cx), q = cx > ZQ0 && cx < ZQ1; let col = row === 0 ? C.tan : row === 1 ? C.skin : '#f0c0a0';
    if (q && row < 2 && pela > 0) { const w = clamp(pela * 1.7 - hsh(i, row, 3) * .7, 0, 1); if (w > 0) { const fx = cx + (hsh(i, row, 4) - .5) * 60 * w + Math.sin(t * 3 + i) * 3 * w, fy = y - w * 110 - row * 4; g.save(); g.translate(fx, fy); g.rotate(w * (hsh(i, row, 5) - .5) * 3); RO(-cw / 2, -3, cw - 1, 6, w > .5 ? C.clay : C.rust); g.restore(); continue; } }
    if (q && quema > 0 && row < 3) col = row === 2 && quema < .7 ? col : [C.rust, C.red, C.clay][row]; if (q && quema > 0 && frio > 0 && row === 0) col = C.clay;
    RO(x + 1, y + 1, cw - 2, 5, col); R(x + 2, y + 1, 3, 1, 'rgba(255,255,255,.5)'); R(x + cw / 2 - 1, y + 3, 2, 2, row === 0 ? C.brown : C.skin2); }
  if (nueva > 0) for (let i = 0; i < 12; i++) { const x = ZQ0 + 2 + i * 9, h = 6 * nueva; RO(x, Y0 + 15 - h, 8, h, '#f6d0c0'); }
  R(0, Y0 + EPI - 1, PW, 1, C.ink);
}
const PIEL = {
  idle(t) { piel(t); },
  dentro(lt, dur, t) { const u = lt / dur; piel(t, { quema: u }); for (let i = 0; i < 30; i++) { const w = (t * 1.1 + hsh(i, 1, 9)) % 1, x = ZQ0 + hsh(i, 2, 9) * (ZQ1 - ZQ0); R(x, 60 + w * (Y0 - 60), 3, 3, w > .7 ? C.red : C.orange); } g.setTransform(1, 0, 0, 1, 0, 0); const r = lerp(10, 420, ss(clamp(u * 1.6, 0, 1))); g.globalCompositeOperation = 'destination-in'; O(PW / 2, Y0, r, r, '#000'); g.globalCompositeOperation = 'destination-over'; cocina(t); mano(214, 205, t, 1); g.globalCompositeOperation = 'source-over'; LN(Array.from({ length: 41 }, (_, i) => [PW / 2 + Math.cos(i / 40 * 6.283) * r, Y0 + Math.sin(i / 40 * 6.283) * r]), C.white, 3); return 1; },
  capa(lt, dur, t) { const u = lt / dur; piel(t, { quema: 1 }); const a = Math.sin(t * 6) * 3; for (let k = 0; k < 2; k++) { const x = k ? ZQ0 - 16 : ZQ1 + 6; LN([[x + 5, Y0 - 2], [x + 5, Y0 + EPI - 2]], C.yellow, 2); POLY([[x, Y0 - 2 + a * 0], [x + 10, Y0 - 2], [x + 5, Y0 - 9]], C.yellow); POLY([[x, Y0 + EPI - 2], [x + 10, Y0 + EPI - 2], [x + 5, Y0 + EPI + 5]], C.yellow); } CARTEL(u > .55 ? '1.er GRADO' : 'SOLO ARRIBA', C.crimson, u * 5); return 1 + .25 * qd(lt, dur); },
  roja(lt, dur, t) { const k = ss(clamp(lt / dur * 1.5, 0, 1)); piel(t, { quema: 1, roja: k, hin: k }); CARTEL('ROJA E HINCHADA', C.crimson, lt * 4); for (let i = 0; i < 8; i++) { const x = ZQ0 + 10 + i * 13, ph = (t * 2 + i * .3) % 1; R(x, Y0 + 50 - ph * 30, 2, 4, C.hot); } return 1.15; },
  agua(lt, dur, t) { const u = lt / dur, k = 1 - u * .5; piel(t, { quema: 1 - u * .3, roja: k, hin: k, frio: u }); // grifo y chorro
    RO(150, 70, 70, 10, C.silver); RO(150, 70, 12, 30, C.silver); R(152, 72, 66, 3, C.white); RO(204, 58, 16, 12, C.steel);
    for (let i = 0; i < 26; i++) { const w = (t * 2.2 + i / 26) % 1, y = 100 + w * (Y0 - 100); R(153 + Math.sin(i * 1.7 + t * 9) * 2, y, 5, 7, i % 3 ? C.cyan : C.white); }
    for (let i = 0; i < 14; i++) { const w = (t * 2 + i / 14) % 1; R(156 + Math.cos(i * 2.3) * w * 40, Y0 - 3 - Math.sin(w * Math.PI) * 14, 3, 3, C.cyan); }
    for (let i = 0; i < 14; i++) { const w = (t * .8 + hsh(i, 3, 9)) % 1; g.globalAlpha = 1 - w; O(ZQ0 + hsh(i, 4, 9) * 100, Y0 - 10 - w * 70, 4 + w * 6, 3 + w * 4, C.silver); g.globalAlpha = 1; }
    if (u < .55) { const k2 = ss(clamp(u / .12, 0, 1)); RO(22, 96, 34 * k2, 18 * k2, C.yellow); R(24, 98, 30 * k2, 4 * k2, C.white); TXT('MANTEQUILLA', 39, 124, C.yellow, 8); RO(70, 94, 22 * k2, 22 * k2, '#bfeaff'); R(72, 96, 8 * k2, 4 * k2, C.white); TXT('HIELO', 81, 124, C.cyan, 8); if (u > .1) for (const cx of [39, 81]) { LN([[cx - 16, 92], [cx + 16, 120]], C.ink, 5); LN([[cx - 16, 120], [cx + 16, 92]], C.ink, 5); LN([[cx - 16, 92], [cx + 16, 120]], C.red, 3); LN([[cx - 16, 120], [cx + 16, 92]], C.red, 3); } }
    CARTEL(u > .55 ? '20 MINUTOS' : 'AGUA FRESCA', C.navy, lt * 4); return 1.1; },
  pela(lt, dur, t) { const u = lt / dur; piel(t, { quema: .7, roja: .3, pela: ss(clamp(u * 1.3, 0, 1)), nueva: ss(clamp((u - .25) / .5, 0, 1)) }); CARTEL('DÍAS DESPUÉS', C.plum, lt * 4); return 1.12 - .06 * qd(lt, dur); },
  sana(lt, dur, t) { piel(t); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * 1.5; R(PW / 2 + Math.cos(a) * 70, Y0 - 30 + Math.sin(a) * 18, 3, 3, i % 2 ? C.yellow : C.white); } CARTEL('1-2 SEMANAS', C.dgreen, lt * 4); return 1.06 - .06 * qd(lt, dur); },
};
export const PIX = { cocina_px: COCINA, piel_px: PIEL };
export function pixRender(nombre, acc, t, RW, RH) {
  if (!out) { out = document.createElement('canvas'); out.width = RW; out.height = RH; go = out.getContext('2d'); go.imageSmoothingEnabled = false; }
  const S = PIX[nombre]; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, PW, PH);
  let z = 1; if (acc && S[acc.n]) { z = S[acc.n](acc.lt, acc.dur, t) || 1; } else S.idle(t);
  g.setTransform(1, 0, 0, 1, 0, 0); cuantiza();
  // zoom de cámara: se aplica al ampliar (centrado algo por encima del medio)
  go.clearRect(0, 0, RW, RH); const sw = PW / z, sh = PH / z, sx = (PW - sw) / 2, sy = (PH - sh) * .38; go.drawImage(cv, sx, sy, sw, sh, 0, 0, RW, RH); return out;
}
