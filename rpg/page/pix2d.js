// pix2d.js — escenas en PIXEL ART 2D (21/12/2026, decisión del usuario: «que ya no sea como vóxeles»).
// Cada escena dibuja con canvas 2D a 270×480; el fotograma se ajusta a la paleta ENDESGA-32 (píxeles limpios)
// y se amplía por vecino más cercano. Se usan desde el guion igual que las de vóxeles: lugar = nombre de PIX.
export const PW = 270, PH = 480;
const PAL = ['#be4a2f', '#d77643', '#ead4aa', '#e4a672', '#b86f50', '#733e39', '#3e2731', '#a22633', '#e43b44', '#f77622', '#feae34', '#fee761', '#63c74d', '#3e8948', '#265c42', '#193c3e', '#124e89', '#0099db', '#2ce8f5', '#ffffff', '#c0cbdc', '#8b9bb4', '#5a6988', '#3a4466', '#262b44', '#181425', '#ff0044', '#68386c', '#b55088', '#f6757a', '#e8b796', '#c28569'];
const PRGB = PAL.map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
export const K2 = { ink: '#181425', night: '#262b44', dslate: '#3a4466', slate: '#5a6988', steel: '#8b9bb4', silver: '#c0cbdc', white: '#ffffff', red: '#e43b44', crimson: '#a22633', orange: '#f77622', amber: '#feae34', yellow: '#fee761', lime: '#63c74d', green: '#3e8948', dgreen: '#265c42', teal: '#193c3e', navy: '#124e89', blue: '#0099db', cyan: '#2ce8f5', sand: '#ead4aa', tan: '#e4a672', brown: '#b86f50', dbrown: '#733e39', umber: '#3e2731', plum: '#68386c', rose: '#b55088', pink: '#f6757a', skin: '#e8b796', skin2: '#c28569', rust: '#be4a2f', clay: '#d77643', hot: '#ff0044' };
const C = K2;
const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; const g0 = cv.getContext('2d', { willReadFrequently: true }); g0.imageSmoothingEnabled = false; let g = g0;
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
let COLA = null;
const CARTEL = (s, bg, k = 1) => { if (!s) return; if (COLA) { COLA.push([s, bg, k]); return; } g.font = 'bold 15px monospace'; const w = Math.min(250, g.measureText(s).width + 20), y = 52 - (1 - ss(clamp(k, 0, 1))) * 30; RO(PW / 2 - w / 2, y - 12, w, 24, bg); R(PW / 2 - w / 2, y - 12, w, 3, 'rgba(255,255,255,.35)'); TXT(s, PW / 2, y + 1, C.white, 15); };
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
// —— la cocina, de lado (v2: más limpia, con luz del horno) ——
function brillo(x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = a; g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }
function cocina(t) {
  R(0, 0, PW, 300, '#1f5653'); for (let y = 0; y < 300; y += 20) R(0, y, PW, 1, '#174442'); for (let y = 0; y < 300; y += 20) for (let x = ((y / 20) & 1) * 10; x < PW; x += 20) R(x, y, 1, 20, '#174442');
  brillo(135, 230, 170, '#f77622', .35 + Math.sin(t * 7) * .04);
  R(0, 300, PW, 180, '#b86f50'); for (let x = -20; x < PW; x += 34) R(x, 300, 2, 180, '#8a4e3c'); R(0, 300, PW, 3, '#e4a672'); R(0, 303, PW, 2, '#733e39');
  // horno: cuerpo, panel con mandos, puerta abierta abajo
  RO(30, 104, 210, 214, '#5a6988'); R(30, 104, 210, 4, '#8b9bb4'); R(30, 314, 210, 4, '#3a4466'); R(236, 108, 4, 206, '#3a4466');
  RO(38, 112, 194, 26, '#3a4466'); for (let i = 0; i < 4; i++) { O(58 + i * 22, 125, 6, 6, '#c0cbdc', C.ink); R(57 + i * 22, 120, 2, 4, C.ink); } RO(170, 118, 52, 14, C.ink); TXT('200°', 196, 126, C.hot, 10, C.ink);
  RO(46, 148, 178, 160, '#3e2731'); const pul = (Math.sin(t * 6) + 1) / 2; R(48, 150, 174, 156, pul > .5 ? '#733e39' : '#5a2430'); R(48, 150, 174, 4, '#3e2731');
  for (const yy of [160, 296]) { LN([[54, yy], [216, yy]], C.ink, 5); LN([[54, yy], [216, yy]], pul > .5 ? C.amber : C.orange, 3); LN([[54, yy - 1], [216, yy - 1]], C.yellow, 1); }
  // rejilla y bandeja
  const by = 214; LN([[48, by + 9], [222, by + 9]], '#8b9bb4', 1);
  RO(36, by, 196, 7, '#c0cbdc'); R(36, by, 196, 2, C.white); R(36, by + 5, 196, 2, '#8b9bb4'); RO(28, by - 3, 10, 12, '#8b9bb4');
  for (let i = 0; i < 6; i++) { const x = 58 + i * 29, y = by - 6; O(x, y, 12, 6, '#d77643', '#733e39'); O(x, y - 1, 10, 4, '#e4a672'); R(x - 6, y - 4, 5, 2, '#ead4aa'); R(x + 3, y - 2, 2, 2, '#733e39'); R(x - 2, y, 2, 2, '#733e39'); }
  for (let i = 0; i < 7; i++) { const x = 50 + i * 28, ph = (t * .9 + i * .41) % 1; const pts = []; for (let q = 0; q < 9; q++) pts.push([x + Math.sin(q * .8 + t * 4 + i) * 3, by - 14 - ph * 44 - q * 5]); g.globalAlpha = (1 - ph) * .9; LN(pts, i % 2 ? '#feae34' : '#f77622', 2); g.globalAlpha = 1; }
}
const COCINA = {
  idle(t) { cocina(t); mano(290, 205, t); },
  toca(lt, dur, t) { const u = lt / dur; cocina(t); let k = u < .62 ? ss(u / .62) : 1 - ss(clamp((u - .7) / .2, 0, 1)) * .6; const x = lerp(290, 214, k), sh = u > .64 && u < .85 ? Math.sin(t * 70) * 2 : 0; mano(x + sh, 205 + sh * .5, t, u > .64 ? 1 : 0); if (u > .62 && u < .92) CHISPA(214, 208, (u - .62) / .3, t, [C.yellow, C.white, C.red]); return 1 + .12 * ss(clamp((u - .45) / .3, 0, 1)); },
  otra(lt, dur, t) { const u = lt / dur; cocina(t); mano(lerp(290, 216, ss(clamp(u * 1.05, 0, 1))), 205, t); return 1 + .1 * ss(u); },
};
// —— la piel en corte (v2): capas onduladas, células con núcleo, vasos con glóbulos que circulan, nervio, pelo, glándulas y grasa en panal ——
const Y0 = 160, ZQ0 = 80, ZQ1 = 190;
const yED = x => Y0 + 24 + Math.sin(x * .11) * 4, yDH = x => Y0 + 128 + Math.sin(x * .05 + 1) * 5;
function tubo(pts, col, luz, osc, w) { LN(pts, C.ink, w + 2); LN(pts, osc, w); LN(pts.map(([x, y]) => [x, y - w * .15]), col, w * .7); LN(pts.map(([x, y]) => [x, y - w * .32]), luz, Math.max(1, w * .18)); }
function piel(t, o = {}) {
  const quema = o.quema || 0, roja = o.roja || 0, hin = o.hin || 0, pela = o.pela || 0, nueva = o.nueva ?? 0, frio = o.frio || 0, flujo = 1 + roja * 2;
  R(0, 0, PW, PH, '#262b44'); brillo(PW / 2, Y0 + 40, 220, '#68386c', .55); R(0, 0, PW, 2, C.ink);
  const bump = x => x > ZQ0 && x < ZQ1 ? hin * 10 * Math.sin((x - ZQ0) / (ZQ1 - ZQ0) * Math.PI) : 0;
  // grasa en panal
  g.save(); g.beginPath(); g.moveTo(0, PH); for (let x = 0; x <= PW; x += 3) g.lineTo(x, yDH(x)); g.lineTo(PW, PH); g.closePath(); g.clip();
  R(0, Y0 + 100, PW, 260, '#b86f50'); for (let r = 0; r < 6; r++) for (let i = -1; i < 11; i++) { const x = i * 28 + (r % 2) * 14, y = Y0 + 136 + r * 22; O(x, y, 13, 10, '#d77643', '#733e39'); O(x - 2, y - 2, 9, 6, '#feae34'); R(x - 6, y - 5, 3, 2, '#fee761'); }
  g.restore();
  // dermis: base, degradado hacia arriba y fibras de colágeno
  g.save(); g.beginPath(); g.moveTo(0, yDH(0)); for (let x = 0; x <= PW; x += 3) g.lineTo(x, yDH(x)); for (let x = PW; x >= 0; x -= 3) g.lineTo(x, yED(x) - bump(x)); g.closePath(); g.clip();
  R(0, Y0, PW, 140, '#f6757a'); R(0, Y0, PW, 50, '#f68a8c'); if (roja > 0) brillo((ZQ0 + ZQ1) / 2, Y0 + 40, 80, '#e43b44', roja * .35);
  for (let i = 0; i < 46; i++) { const x = (i * 37) % PW, y = Y0 + 34 + (i * 13) % 90; LN([[x, y], [x + 7, y + 2], [x + 14, y - 1], [x + 21, y + 1]], '#e8b796', 1); }
  // nervio con terminaciones
  LN([[0, Y0 + 104], [60, Y0 + 98], [130, Y0 + 106], [200, Y0 + 100], [270, Y0 + 104]], C.ink, 4); LN([[0, Y0 + 104], [60, Y0 + 98], [130, Y0 + 106], [200, Y0 + 100], [270, Y0 + 104]], C.yellow, 2);
  for (const x of [100, 150, 175]) { LN([[x, Y0 + 102], [x + 4, Y0 + 70], [x - 2, yED(x) + 6 - bump(x) * .5]], C.yellow, 1); R(x - 3, yED(x) + 4 - bump(x) * .5, 3, 3, quema > .2 && x > ZQ0 && x < ZQ1 && Math.sin(t * 14) > 0 ? C.white : C.amber); }
  // glándula de sudor
  for (let k = 0; k < 5; k++) O(232 + Math.sin(k * 2) * 6, Y0 + 100 + k * 4, 6, 3, '#2ce8f5', '#124e89'); LN([[232, Y0 + 96], [234, Y0 + 60], [230, Y0 + 30]], '#124e89', 2);
  // vasos con glóbulos que circulan
  const art = Array.from({ length: 48 }, (_, i) => { const x = -6 + i * 6; return [x, Y0 + 58 + Math.sin(x * .045) * 5]; }), ven = Array.from({ length: 48 }, (_, i) => { const x = -6 + i * 6; return [x, Y0 + 80 + Math.sin(x * .045 + 1.4) * 5]; });
  const wA = 9 + roja * 5; tubo(art, '#e43b44', '#f6757a', '#a22633', wA); tubo(ven, '#124e89', '#0099db', '#193c3e', 8);
  for (let i = 0; i < 22; i++) { const x = ((t * 26 * flujo + i * 13) % (PW + 20)) - 10, y = Y0 + 58 + Math.sin(x * .045) * 5; O(x, y + (i % 3 - 1) * 2, 3, 2, '#a22633', '#733e39'); }
  for (let i = 0; i < 18; i++) { const x = PW + 10 - ((t * 18 + i * 16) % (PW + 20)), y = Y0 + 80 + Math.sin(x * .045 + 1.4) * 5; O(x, y + (i % 3 - 1) * 2, 3, 2, '#3e2731', C.ink); }
  for (let i = 0; i < 6; i++) { const x = 22 + i * 46, w = 3 + (x > ZQ0 - 15 && x < ZQ1 + 15 ? roja * 2.5 : 0), top = yED(x) + 5 - bump(x) * .6, pts = [[x - 6, Y0 + 58], [x - 4, top + 6], [x, top], [x + 4, top + 6], [x + 6, Y0 + 58]]; LN(pts, C.ink, w + 2); LN(pts, '#e43b44', w); }
  if (hin > 0) for (let i = 0; i < 20; i++) { const x = ZQ0 + 8 + hsh(i, 5, 2) * (ZQ1 - ZQ0 - 16), y = Y0 + 30 + hsh(i, 6, 2) * 24 + Math.sin(t * 2 + i) * 2; O(x, y, 2 * hin + .5, 2 * hin + .5, '#c0f4ff'); }
  g.restore();
  // pelo: folículo, glándula sebácea y tallo
  const hx = 44; POLY([[hx - 8, Y0 + 110], [hx - 4, yED(hx) - 2], [hx + 4, yED(hx) - 2], [hx + 8, Y0 + 110]], '#e4a672', C.ink); O(hx, Y0 + 112, 8, 7, '#d77643', C.ink); O(hx + 12, Y0 + 60, 6, 8, '#fee761', '#b86f50'); LN([[hx, Y0 + 110], [hx, Y0 - 4], [hx + 6, Y0 - 60]], C.ink, 4); LN([[hx, Y0 + 110], [hx, Y0 - 4], [hx + 6, Y0 - 60]], '#733e39', 2);
  // epidermis: 4 filas de células con núcleo; la de arriba, escamas planas
  const fila = (row, i) => { const cw = 11, x = i * cw + (row % 2) * 5.5 - 6, cx = x + cw / 2, y = yED(cx) - 7 - row * 6 - bump(cx) + (row === 3 ? 1 : 0), q = cx > ZQ0 && cx < ZQ1; return { x, cx, y, q, cw }; };
  for (let row = 0; row < 4; row++) for (let i = 0; i < 26; i++) { const { x, cx, y, q, cw } = fila(row, i); let base = ['#f0c0a0', '#e8b796', '#e8b796', '#e4a672'][row], nuc = '#c28569';
    if (q && quema > 0) { const k = clamp(quema * (1.3 - row * .25), 0, 1); base = k > .66 ? ['#e43b44', '#e43b44', '#d77643', '#be4a2f'][row] : k > .33 ? '#d77643' : base; nuc = k > .5 ? '#a22633' : nuc; if (frio > .3 && row >= 2) base = '#d77643'; }
    if (q && row >= 2 && pela > 0) { const w = clamp(pela * 1.7 - hsh(i, row, 3) * .7, 0, 1); if (w > 0) { const fx = cx + (hsh(i, row, 4) - .5) * 70 * w + Math.sin(t * 3 + i) * 3 * w, fy = y - w * 120; g.save(); g.translate(fx, fy); g.rotate(w * (hsh(i, row, 5) - .5) * 4); RO(-cw / 2, -2, cw, 4, '#be4a2f'); R(-cw / 2, -2, cw, 1, '#e4a672'); g.restore(); continue; } }
    if (row === 3) { RO(x + .5, y + 2, cw - 1, 3, base); continue; }
    RO(x + 1, y, cw - 2, 6, base); R(x + 2, y, cw - 5, 1, 'rgba(255,255,255,.55)'); O(cx, y + 3, 1.6, 1.4, nuc); }
  if (nueva > 0) for (let i = 0; i < 11; i++) { const cx = ZQ0 + 6 + i * 10, y = yED(cx) - 19; RO(cx - 5, y + 6 - 6 * nueva, 10, 6 * nueva, '#f6d0c0'); R(cx - 4, y + 6 - 6 * nueva, 6, 1, C.white); }
}
function etiqueta(txt, x, y, tx, ty, k) { if (k <= 0) return; g.globalAlpha = clamp(k, 0, 1); LN([[x, y], [tx, ty]], C.white, 1); O(x, y, 2, 2, C.white); g.font = 'bold 10px monospace'; const w = g.measureText(txt).width + 8; RO(tx - w / 2, ty - 7, w, 13, C.ink, C.white); TXT(txt, tx, ty, C.white, 10); g.globalAlpha = 1; }
const PIEL = {
  idle(t) { piel(t); },
  dentro(lt, dur, t) { const u = lt / dur; piel(t, { quema: u * .6 }); for (let i = 0; i < 26; i++) { const w = (t * 1.1 + hsh(i, 1, 9)) % 1, x = ZQ0 + hsh(i, 2, 9) * (ZQ1 - ZQ0); R(x, 40 + w * (Y0 - 40), 3, 3, w > .7 ? C.red : C.orange); }
    const k = (lt - .5) * 3; etiqueta('EPIDERMIS', 30, Y0 + 12, 60, Y0 - 34, k); etiqueta('DERMIS', 210, Y0 + 66, 222, Y0 - 34, k - .3); 
    g.setTransform(1, 0, 0, 1, 0, 0); const r = lerp(10, 420, ss(clamp(u * 1.6, 0, 1))); g.globalCompositeOperation = 'destination-in'; O(PW / 2, Y0, r, r, '#000'); g.globalCompositeOperation = 'destination-over'; cocina(t); mano(214, 205, t, 1); g.globalCompositeOperation = 'source-over'; LN(Array.from({ length: 41 }, (_, i) => [PW / 2 + Math.cos(i / 40 * 6.283) * r, Y0 + Math.sin(i / 40 * 6.283) * r]), C.white, 3); return 1; },
  capa(lt, dur, t) { const u = lt / dur; piel(t, { quema: 1 }); for (const x of [ZQ0 - 10, ZQ1 + 10]) { const y0 = yED(x) - 26, y1 = yED(x) - 2; LN([[x, y0 + 4], [x, y1 - 4]], C.ink, 4); LN([[x, y0 + 4], [x, y1 - 4]], C.yellow, 2); POLY([[x - 4, y0 + 5], [x + 4, y0 + 5], [x, y0]], C.yellow, C.ink); POLY([[x - 4, y1 - 5], [x + 4, y1 - 5], [x, y1]], C.yellow, C.ink); } CARTEL(u > .55 ? '1.er GRADO' : 'SOLO ARRIBA', C.crimson, u * 5); return 1 + .3 * qd(lt, dur); },
  roja(lt, dur, t) { const k = ss(clamp(lt / dur * 1.5, 0, 1)); piel(t, { quema: 1, roja: k, hin: k }); CARTEL('ROJA E HINCHADA', C.crimson, lt * 4); return 1.2; },
  agua(lt, dur, t) { const u = lt / dur, k = 1 - u * .5; piel(t, { quema: 1 - u * .3, roja: k, hin: k, frio: u });
    RO(150, 66, 74, 11, '#c0cbdc'); R(150, 66, 74, 3, C.white); RO(150, 66, 13, 34, '#c0cbdc'); R(150, 66, 3, 34, C.white); RO(208, 54, 18, 12, '#8b9bb4'); R(212, 50, 10, 4, '#5a6988');
    for (let i = 0; i < 30; i++) { const w = (t * 2.4 + i / 30) % 1, y = 100 + w * (Y0 - 100); O(156 + Math.sin(i * 1.7 + t * 9) * 2, y, 3, 4, i % 3 ? '#2ce8f5' : C.white); }
    for (let i = 0; i < 16; i++) { const w = (t * 2 + i / 16) % 1, d = i % 2 ? 1 : -1; R(156 + d * w * 44, Y0 - 6 - Math.sin(w * Math.PI) * 16, 3, 3, '#2ce8f5'); }
    for (let i = 0; i < 14; i++) { const w = (t * .8 + hsh(i, 3, 9)) % 1; g.globalAlpha = (1 - w) * .8; O(ZQ0 + hsh(i, 4, 9) * 100, Y0 - 12 - w * 70, 4 + w * 6, 3 + w * 4, '#c0cbdc'); g.globalAlpha = 1; }
    if (u < .55) { const a = ss(clamp(u / .12, 0, 1)); g.save(); g.translate(46, 106); g.scale(a, a); RO(-18, -8, 36, 16, '#fee761'); R(-18, -8, 36, 4, C.white); R(-18, 4, 36, 4, '#feae34'); g.restore(); g.save(); g.translate(92, 104); g.scale(a, a); RO(-11, -11, 22, 22, '#c0f4ff'); R(-11, -11, 22, 5, C.white); R(4, -6, 4, 12, '#2ce8f5'); g.restore(); TXT('MANTEQUILLA', 46, 128, '#fee761', 8); TXT('HIELO', 92, 128, '#2ce8f5', 8); if (u > .1) for (const cx of [46, 92]) { LN([[cx - 17, 90], [cx + 17, 120]], C.ink, 6); LN([[cx - 17, 120], [cx + 17, 90]], C.ink, 6); LN([[cx - 17, 90], [cx + 17, 120]], C.red, 3); LN([[cx - 17, 120], [cx + 17, 90]], C.red, 3); } }
    CARTEL(u > .55 ? '20 MINUTOS' : 'AGUA FRESCA', C.navy, lt * 4); return 1.1; },
  pela(lt, dur, t) { const u = lt / dur; piel(t, { quema: .7, roja: .25, pela: ss(clamp(u * 1.3, 0, 1)), nueva: ss(clamp((u - .25) / .5, 0, 1)) }); CARTEL('DÍAS DESPUÉS', C.plum, lt * 4); return 1.14 - .06 * qd(lt, dur); },
  sana(lt, dur, t) { piel(t); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * 1.5; R(PW / 2 + Math.cos(a) * 70, Y0 - 34 + Math.sin(a) * 18, 3, 3, i % 2 ? C.yellow : C.white); } CARTEL('1-2 SEMANAS', C.dgreen, lt * 4); return 1.08 - .08 * qd(lt, dur); },
};

// ===================== NANO BANANA (Gemini): ilustraciones como capas base, animadas encima =====================
// Las imágenes (img/nb_*.jpg, 9:16) se dibujan a resolución completa (RW×RH) sin cuantizar; encima van partículas, agua, letreros y la mano.
const QS = new URLSearchParams(location.search), USANB = QS.get('nb') === '1';   // 21/12: el usuario quiere todo por código (nada de imágenes); ?nb=1 recupera las ilustraciones
async function cargaImg(src, llave) { try { const im = new Image(); im.src = src; await im.decode(); if (!llave) return im; const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) { const m = Math.min(d.data[i], d.data[i + 1], d.data[i + 2]); if (m > 232) d.data[i + 3] = 0; else if (m > 214) d.data[i + 3] = (232 - m) / 18 * 255; } x.putImageData(d, 0, 0); return c; } catch (e) { return null; } }
const NB = {};
if (USANB) { const L = { cocina: 'nb_cocina.jpg', sana: 'nb_piel_sana.jpg', quemada: 'nb_piel_quemada.jpg', pela: 'nb_piel_pela.jpg', mano: 'nb_mano.png' }; await Promise.all(Object.entries(L).map(async ([k, f]) => { NB[k] = await cargaImg('img/' + f, f.endsWith('.jpg') && k === 'mano'); })); }
const HAYNB = USANB && NB.cocina && NB.sana && NB.quemada && NB.pela && NB.mano;
let hd = null, gh = null, SCX = 1;
const BASE = () => g.setTransform(SCX, 0, 0, SCX, 0, 0);
function IMG(im, a = 1) { if (!im || a <= 0) return; g.save(); g.globalAlpha = clamp(a, 0, 1); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, PW, PH); g.restore(); }
// mano NB: punta del índice en (x, y); el brazo sale por la derecha
function manoNB(x, y, rojo = 0, W = 200, rot = .75) { const im = NB.mano, h = W * im.height / im.width; g.save(); g.imageSmoothingEnabled = true; g.translate(x, y); g.rotate(rot); g.drawImage(im, -.185 * W, -.47 * h, W, h); g.restore(); if (rojo > 0) brillo(x + 6, y + 2, 14, '#e43b44', rojo * .8); }
// la bandeja: borde derecho donde toca el dedo
const TX = 212, TY = 272;
function cocinaNB(t) { IMG(NB.cocina); brillo(140, 300, 120, '#f77622', .18 + Math.sin(t * 7) * .05);
  for (let i = 0; i < 6; i++) { const x = 95 + i * 22, ph = (t * .7 + i * .37) % 1; const pts = []; for (let q = 0; q < 8; q++) pts.push([x + Math.sin(q * .8 + t * 4 + i) * 3, 262 - ph * 50 - q * 5]); g.globalAlpha = (1 - ph) * .5; LN(pts, '#ffffff', 2); g.globalAlpha = 1; } }
const COCINA_NB = {
  idle(t) { cocinaNB(t); manoNB(320, TY + 60, 0); },
  toca(lt, dur, t) { const u = lt / dur; cocinaNB(t); const k = u < .62 ? ss(u / .62) : 1 - ss(clamp((u - .7) / .2, 0, 1)) * .5; const x = lerp(330, TX, k), yy = lerp(TY + 80, TY, k), sh = u > .64 && u < .85 ? Math.sin(t * 70) * 2 : 0; manoNB(x + sh, yy + sh * .5, u > .64 ? 1 : 0); if (u > .62 && u < .92) { CHISPA(TX, TY, (u - .62) / .3, t, [C.yellow, C.white, C.red]); brillo(TX, TY, 40, '#ff0044', .5 * (1 - (u - .62) / .3)); } return [1 + .3 * ss(clamp((u - .45) / .3, 0, 1)), TX, TY + 10]; },
  otra(lt, dur, t) { const u = lt / dur; cocinaNB(t); { const k = ss(clamp(u * 1.05, 0, 1)); manoNB(lerp(330, TX + 2, k), lerp(TY + 80, TY, k), 0); }; return [1 + .25 * ss(u), TX, TY + 10]; },
};
// piel: la quemadura está en x≈167, la superficie en y≈145; epidermis 140–192, dermis 192–315
const BX = 167, BY = 150;
function pielNB(t, o = {}) { const { q = 0, p = 0, s = 0 } = o; IMG(NB.sana); IMG(NB.quemada, q); IMG(NB.pela, p); IMG(NB.sana, s);
  // glóbulos que circulan por la arteria (y≈303) y la vena (y≈318) del dibujo
  for (let i = 0; i < 14; i++) { const x = ((t * 30 + i * 21) % (PW + 20)) - 10; O(x, 300 + Math.sin(x * .05) * 1.5, 2, 1.5, '#e43b44'); }
  // pulso suave en el nervio
  const nx = (t * 60) % 120; g.globalAlpha = .7; O(138 + nx * .4, 300 - nx * .9, 3, 3, '#fee761'); g.globalAlpha = 1; }
const PIEL_NB = {
  idle(t) { pielNB(t); },
  dentro(lt, dur, t) { const u = lt / dur; pielNB(t, { q: ss(clamp(u * 1.4, 0, 1)) });
    for (let i = 0; i < 26; i++) { const w = (t * 1.1 + hsh(i, 1, 9)) % 1, x = BX - 40 + hsh(i, 2, 9) * 80; R(x, 30 + w * (BY - 30), 3, 3, w > .7 ? C.red : C.orange); }
    const k = (lt - .5) * 3; etiqueta('EPIDERMIS', 40, 168, 62, 100, k); etiqueta('DERMIS', 230, 250, 222, 100, k - .3);
    BASE(); const r = lerp(10, 420, ss(clamp(u * 1.6, 0, 1))); g.globalCompositeOperation = 'destination-in'; O(BX, BY, r, r, '#000'); g.globalCompositeOperation = 'destination-over'; cocinaNB(t); manoNB(TX, TY, 1); g.globalCompositeOperation = 'source-over'; LN(Array.from({ length: 41 }, (_, i) => [BX + Math.cos(i / 40 * 6.283) * r, BY + Math.sin(i / 40 * 6.283) * r]), C.white, 3); return [1, BX, BY]; },
  capa(lt, dur, t) { const u = lt / dur; pielNB(t, { q: 1 }); const a = ss(clamp(u * 3, 0, 1)); g.globalAlpha = a; for (const x of [BX - 42, BX + 42]) { const y0 = 140, y1 = 190; LN([[x, y0 + 4], [x, y1 - 4]], C.ink, 4); LN([[x, y0 + 4], [x, y1 - 4]], C.yellow, 2); POLY([[x - 4, y0 + 5], [x + 4, y0 + 5], [x, y0]], C.yellow, C.ink); POLY([[x - 4, y1 - 5], [x + 4, y1 - 5], [x, y1]], C.yellow, C.ink); }
    g.setLineDash([4, 3]); LN([[BX - 42, 192], [BX + 42, 192]], C.yellow, 1.5); g.setLineDash([]); g.globalAlpha = 1; CARTEL(u > .55 ? '1.er GRADO' : 'SOLO ARRIBA', C.crimson, u * 5); return [1 + .5 * qd(lt, dur), BX, 175]; },
  roja(lt, dur, t) { const k = ss(clamp(lt / dur * 1.5, 0, 1)); pielNB(t, { q: 1 }); brillo(BX, 160, 60, '#ff0044', k * (.35 + Math.sin(t * 6) * .12));
    // hinchazón: se abomba la zona con un trozo de la propia imagen
    if (k > 0) { g.save(); g.beginPath(); g.ellipse(BX, 165, 48, 30, 0, 0, 6.283); g.clip(); const sc = 1 + k * .08; g.translate(BX, 175); g.scale(sc, sc); g.translate(-BX, -175 - k * 6); IMG(NB.quemada); g.restore(); }
    for (let i = 0; i < 8; i++) { const w = (t * .7 + i / 8) % 1, x = BX - 35 + i * 10; g.globalAlpha = (1 - w) * .6 * k; LN([[x, 135 - w * 50], [x + 3, 128 - w * 50], [x, 121 - w * 50]], '#feae34', 2); } g.globalAlpha = 1;
    CARTEL('ROJA E HINCHADA', C.crimson, lt * 4); return [1.4, BX, 170]; },
  agua(lt, dur, t) { const u = lt / dur; pielNB(t, { q: 1 - u * .55 });
    const gx = BX + 8; RO(gx - 6, 58, 74, 11, '#c0cbdc'); R(gx - 6, 58, 74, 3, C.white); RO(gx - 6, 58, 13, 34, '#c0cbdc'); R(gx - 6, 58, 3, 34, C.white); RO(gx + 52, 46, 18, 12, '#8b9bb4'); R(gx + 56, 42, 10, 4, '#5a6988');
    for (let i = 0; i < 30; i++) { const w = (t * 2.4 + i / 30) % 1, y = 92 + w * (142 - 92); O(gx + Math.sin(i * 1.7 + t * 9) * 2, y, 3, 4, i % 3 ? '#2ce8f5' : C.white); }
    for (let i = 0; i < 16; i++) { const w = (t * 2 + i / 16) % 1, d = i % 2 ? 1 : -1; R(gx + d * w * 48, 140 - Math.sin(w * Math.PI) * 16, 3, 3, '#2ce8f5'); }
    g.globalAlpha = .25; R(BX - 60, 138, 120, 8, '#2ce8f5'); g.globalAlpha = 1;
    for (let i = 0; i < 14; i++) { const w = (t * .8 + hsh(i, 3, 9)) % 1; g.globalAlpha = (1 - w) * .7; O(BX - 50 + hsh(i, 4, 9) * 100, 132 - w * 70, 4 + w * 6, 3 + w * 4, '#c0cbdc'); g.globalAlpha = 1; }
    if (u < .55) { const a = ss(clamp(u / .12, 0, 1)); g.save(); g.translate(50, 100); g.scale(a, a); RO(-18, -8, 36, 16, '#fee761'); R(-18, -8, 36, 4, C.white); R(-18, 4, 36, 4, '#feae34'); g.restore(); g.save(); g.translate(96, 98); g.scale(a, a); RO(-11, -11, 22, 22, '#c0f4ff'); R(-11, -11, 22, 5, C.white); R(4, -6, 4, 12, '#2ce8f5'); g.restore(); TXT('MANTEQUILLA', 50, 122, '#fee761', 8); TXT('HIELO', 96, 122, '#2ce8f5', 8); if (u > .1) for (const cx of [50, 96]) { LN([[cx - 17, 84], [cx + 17, 114]], C.ink, 6); LN([[cx - 17, 114], [cx + 17, 84]], C.ink, 6); LN([[cx - 17, 84], [cx + 17, 114]], C.red, 3); LN([[cx - 17, 114], [cx + 17, 84]], C.red, 3); } }
    CARTEL(u > .55 ? '20 MINUTOS' : 'AGUA FRESCA', C.navy, lt * 4); return [1.15, BX - 30, 140]; },
  pela(lt, dur, t) { const u = lt / dur, k = ss(clamp(u * 1.3, 0, 1)); pielNB(t, { q: 1 - k, p: k });
    for (let i = 0; i < 18; i++) { const w = clamp(k * 1.6 - hsh(i, 7, 3) * .6, 0, 1); if (w <= 0) continue; const fx = BX - 35 + hsh(i, 8, 3) * 70 + (hsh(i, 9, 3) - .5) * 60 * w + Math.sin(t * 3 + i) * 3 * w, fy = 142 - w * 55; g.save(); g.globalAlpha = 1 - w * .85; g.translate(fx, fy); g.rotate(w * (hsh(i, 10, 3) - .5) * 5); O(0, 0, 5, 2, '#f0c0a0', '#b86f50'); g.restore(); }
    CARTEL('DÍAS DESPUÉS', C.plum, lt * 4); return [1.3 - .1 * qd(lt, dur), BX, 160]; },
  sana(lt, dur, t) { const u = lt / dur; pielNB(t, { p: 1 - ss(clamp(u * 2, 0, 1)), s: ss(clamp(u * 2, 0, 1)) }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * 1.5; R(BX + Math.cos(a) * 60 - 1, 140 + Math.sin(a) * 14, 3, 3, i % 2 ? C.yellow : C.white); } CARTEL('1-2 SEMANAS', C.dgreen, lt * 4); return [1.15 - .15 * qd(lt, dur), BX, 180]; },
};

// ===================== 22/12/2026 · PARTICIPATIVO: el reintegro (mira la última cifra de tu décimo) =====================
// Décimo genérico (no es el oficial): papel crema, franja verde, número en casillas. (x, y) = esquina superior izquierda.
function decimo(x, y, w, num, o = {}) {
  const h = Math.round(w * .5), lit = o.lit || [], verde = o.verde || 0, dim = o.dim || 0, t = o.t || 0;
  g.save(); if (o.rot) { g.translate(x + w / 2, y + h / 2); g.rotate(o.rot); g.translate(-x - w / 2, -y - h / 2); }
  R(x + 3, y + 4, w, h, 'rgba(24,20,37,.45)');
  RO(x, y, w, h, '#ead4aa'); R(x, y, w, 3, C.white); R(x, y + h - 3, w, 3, '#e4a672');
  // franja izquierda con trama
  R(x, y, Math.round(w * .2), h, '#3e8948'); for (let yy = 0; yy < h; yy += 4) for (let xx = (yy / 4 & 1) * 2; xx < w * .2; xx += 4) R(x + xx, y + yy, 2, 2, '#63c74d');
  R(x + w * .2, y, 2, h, C.ink); O(x + w * .1, y + h * .5, w * .065, w * .065, '#feae34', C.ink); O(x + w * .1, y + h * .5, w * .035, w * .035, '#fee761');
  // cabecera
  const fs = Math.max(6, Math.round(w / 26)); TXT('SORTEO DE NAVIDAD', x + w * .6, y + h * .15, '#a22633', fs, '#ead4aa');
  for (let i = 0; i < 6; i++) R(x + w * .24 + i * w * .125, y + h * .27, w * .1, 1, '#b86f50');
  // casillas del número
  const n = num.length, cw = w * .13, x0 = x + w * .6 - n * cw / 2 - (n - 1) * 1, cy = y + h * .36;
  for (let i = 0; i < n; i++) { const cx = x0 + i * (cw + 2), on = lit.includes(i);
    RO(cx, cy, cw, h * .34, on ? (verde ? '#63c74d' : '#fee761') : '#ffffff'); R(cx, cy, cw, 2, on ? C.white : '#ead4aa');
    TXT(num[i], cx + cw / 2, cy + h * .18, dim && !on ? '#8b9bb4' : C.ink, Math.round(h * .27), on ? '#feae34' : '#ffffff'); }
  TXT('20 €', x + w * .32, y + h * .86, '#3e2731', fs + 1, '#ead4aa'); TXT('22 DIC', x + w * .86, y + h * .86, '#3e2731', fs, '#ead4aa');
  for (let i = 0; i < 9; i++) R(x + w * .46 + i * 5, y + h * .84, 3, 3, i % 2 ? '#b86f50' : '#733e39');
  if (verde) { g.globalAlpha = verde * (.5 + .2 * Math.sin(t * 8)); RO(x - 3, y - 3, w + 6, h + 6, 'rgba(0,0,0,0)', '#63c74d'); g.globalAlpha = 1; }
  if (dim) { g.globalAlpha = dim * .6; R(x, y, w, h, '#262b44'); g.globalAlpha = 1; }
  g.restore();
  return { x0, cw, cy, ch: h * .34 };
}
// pulgares y mangas sujetando el papel por abajo
function sujeta(x, y, w, h) {
  for (const [sx, d] of [[x + 14, -1], [x + w - 14, 1]]) {
    POLY([[sx + d * 6, y + h + 2], [sx + d * 40, PH + 10], [sx + d * 90, PH + 10], [sx + d * 30, y + h - 4]], '#124e89', C.ink);
    POLY([[sx + d * 14, y + h + 10], [sx + d * 46, PH + 10], [sx + d * 56, PH + 10], [sx + d * 22, y + h + 6]], '#0099db');
    O(sx + d * 6, y + h - 4, 13, 15, C.skin, C.ink); O(sx + d * 4, y + h - 8, 8, 8, '#f0c8a8');
    O(sx, y + h - 14, 7, 9, C.skin, C.ink); R(sx - 3, y + h - 20, 6, 4, '#f6d0c0'); }
}
// salón de noche: pared con trama, guirnalda de luces, ventana con nieve, mesa
function salon(t) {
  GRAD(0, 300, ['#262b44', '#3a4466', '#68386c']); brillo(205, 150, 150, '#feae34', .22);
  RO(150, 58, 96, 120, '#124e89'); DITH(152, 60, 92, 116, '#193c3e', '#124e89'); R(197, 58, 3, 120, C.ink); R(150, 117, 96, 3, C.ink);
  for (let i = 0; i < 26; i++) { const yy = (t * 14 + hsh(i, 1, 4) * 120) % 116, xx = 152 + hsh(i, 2, 4) * 90 + Math.sin(t + i) * 3; R(xx, 60 + yy, 2, 2, C.white); }
  R(146, 176, 104, 5, '#733e39'); R(146, 176, 104, 1, '#b86f50');
  const cols = [C.red, C.yellow, C.lime, C.cyan, C.pink]; const pts = []; for (let x = -10; x <= PW + 10; x += 6) pts.push([x, 26 + Math.sin(x * .045) * 9 + 9]); LN(pts, C.ink, 2);
  for (let i = 0; i < 16; i++) { const x = 6 + i * 17, y = 35 + Math.sin(x * .045) * 9 + 9, on = Math.sin(t * 3 + i * 1.7) > -.2, c = cols[i % 5]; if (on) brillo(x, y + 4, 12, c, .5); O(x, y + 4, 3, 4, on ? c : '#3a4466', C.ink); R(x - 1, y + 1, 2, 2, '#c0cbdc'); }
  // planta y lámpara
  RO(20, 210, 30, 24, '#be4a2f'); for (let i = 0; i < 7; i++) { const a = -2.6 + i * .35; LN([[35, 210], [35 + Math.cos(a) * 34, 210 + Math.sin(a) * 40 + Math.sin(t * 1.5 + i) * 2]], '#3e8948', 4); }
  R(0, 290, PW, 190, '#733e39'); for (let x = -30; x < PW; x += 46) R(x, 290, 2, 190, '#5a2e2a'); R(0, 290, PW, 4, '#b86f50'); R(0, 294, PW, 2, '#3e2731');
  // taza humeante
  RO(214, 262, 26, 28, '#e43b44'); R(214, 262, 26, 4, '#f6757a'); O(244, 276, 6, 7, '#e43b44', C.ink); O(244, 276, 3, 4, '#733e39');
  for (let i = 0; i < 3; i++) { const ph = (t * .6 + i / 3) % 1; g.globalAlpha = (1 - ph) * .7; LN([[220 + i * 7, 258 - ph * 26], [223 + i * 7 + Math.sin(t * 3 + i) * 2, 250 - ph * 26]], C.white, 2); g.globalAlpha = 1; }
  TXT('+18 · JUEGA CON RESPONSABILIDAD', PW / 2, 470, '#8b9bb4', 7);
}
const NUM = '47328';
function aro(x, y, r, k, t, col = C.yellow) { if (k <= 0) return; const n = 28; for (let i = 0; i < n * k; i++) { const a = i / n * 6.283 - 1.57; R(x + Math.cos(a) * r - 1, y + Math.sin(a) * r * .8 - 1, 3, 3, i % 2 ? col : C.white); } }
const DECIMO = {
  idle(t) { salon(t); const y = 168 + Math.sin(t * 2) * 2; decimo(35, y, 200, NUM, { t }); sujeta(35, y, 200, 100); },
  mira(lt, dur, t) { const u = lt / dur; salon(t); const y = 176 + Math.sin(t * 2) * 2, b = decimo(35, y, 200, NUM, { lit: u > .35 ? [4] : [], t }); sujeta(35, y, 200, 100);
    const cx = b.x0 + 4 * (b.cw + 2) + b.cw / 2, cy = b.cy + b.ch / 2; aro(cx, cy, 22, clamp((u - .3) * 3, 0, 1), t);
    if (u > .5) { const k = ss(clamp((u - .5) * 3, 0, 1)); POLY([[cx + 30, cy - 30 - k * 4], [cx + 22, cy - 20 - k * 4], [cx + 34, cy - 22 - k * 4]], C.yellow, C.ink); }
    return [1 + .12 * ss(clamp(u * 1.4, 0, 1)), lerp(PW / 2, cx, ss(clamp(u * 1.4, 0, 1)) * .4), 200]; },
  duda(lt, dur, t) { const u = lt / dur; salon(t); const sh = Math.sin(t * 18) * (u < .3 ? 2 : 0), y = 196 + Math.sin(t * 2) * 2; decimo(35 + sh, y, 200, NUM, { t }); sujeta(35 + sh, y, 200, 100);
    // tele con la lista: el número no sale
    RO(40, 64, 150, 100, '#3a4466'); RO(48, 72, 134, 76, '#193c3e'); R(48, 72, 134, 3, '#265c42'); TXT('LISTA DE PREMIOS', 115, 82, C.cyan, 8, '#193c3e');
    for (let i = 0; i < 5; i++) { const yy = 94 + ((i * 12 - lt * 24) % 60 + 60) % 60; if (yy > 142) continue; const s = String(10000 + ((i * 7919 + Math.floor((lt * 24 + i * 12) / 60) * 3331) % 89999)).padStart(5, '0'); TXT(s, 95, yy, C.white, 9, '#193c3e'); TXT('…', 150, yy, C.white, 9, '#193c3e'); }
    R(108, 164, 14, 8, '#262b44'); R(96, 172, 38, 3, '#262b44');
    for (let i = 0; i < 3; i++) { const ph = (t * .5 + i / 3) % 1; g.globalAlpha = 1 - ph; TXT('?', 210 + i * 18, 120 - ph * 40, i === 1 ? C.yellow : C.white, 20); g.globalAlpha = 1; }
    return 1.04 + .04 * qd(lt, dur); },
  cajon(lt, dur, t) { const u = lt / dur; salon(t);
    // cómoda con cajón que se abre; el décimo sube y la mano lo coge
    RO(30, 222, 210, 70, '#b86f50'); R(30, 222, 210, 4, '#e4a672'); const o = ss(clamp(u * 2, 0, 1)) * 26;
    RO(42 - o * .2, 236 + o * .3, 186 + o * .4, 44 + o * .2, '#d77643'); R(42, 236 + o * .3, 186, 3, '#e4a672'); RO(124, 252 + o * .3, 22, 6, '#feae34');
    const k = ss(clamp((u - .35) / .5, 0, 1)), y = lerp(240, 176, k); g.save(); g.beginPath(); g.rect(0, 0, PW, 236 + o * .3 + (k > .3 ? 200 : 0)); g.clip(); decimo(35, y, 200, NUM, { t, rot: (1 - k) * -.08 }); g.restore();
    if (k > .6) sujeta(35, y, 200, 100); if (k > .2 && k < .9) CHISPA(135, y + 50, (k - .2) / .7, t);
    return 1.02 + .06 * qd(lt, dur); },
};
// —— el sorteo: bombo dorado, bola que sale y comparación con el décimo ——
function salaSorteo(t, gira = 1) {
  GRAD(0, 480, ['#3e2731', '#a22633', '#3e2731']); for (let x = 0; x < PW; x += 18) { R(x, 0, 6, 480, 'rgba(24,20,37,.25)'); R(x + 6, 0, 2, 480, 'rgba(246,117,122,.25)'); }
  brillo(PW / 2, 200, 190, '#feae34', .28);
  for (let i = 0; i < 18; i++) { const ph = (t * .08 + hsh(i, 3, 7)) % 1; g.globalAlpha = .6; R(hsh(i, 4, 7) * PW, 480 - ph * 480, 2, 2, C.yellow); g.globalAlpha = 1; }
  TXT('+18 · JUEGA CON RESPONSABILIDAD', PW / 2, 470, '#e4a672', 7);
}
function bombo(cx, cy, r, t, gira) {
  R(cx - 4, cy, 8, r + 40, '#b86f50'); RO(cx - 40, cy + r + 34, 80, 10, '#733e39');
  for (let i = 0; i < 40; i++) { const a = hsh(i, 1, 2) * 6.283 + t * gira * (1 + hsh(i, 2, 2)), rr = hsh(i, 3, 2) * r * .8; O(cx + Math.cos(a) * rr, cy + r * .35 + Math.sin(a) * rr * .45, 4, 4, '#ead4aa', '#b86f50'); }
  g.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI + t * gira * .8; const w = Math.abs(Math.cos(a)) * r; g.strokeStyle = C.ink; g.beginPath(); g.ellipse(cx, cy, Math.max(1, w), r, 0, 0, 6.283); g.stroke(); g.strokeStyle = Math.cos(a) > 0 ? '#feae34' : '#be4a2f'; g.lineWidth = 2; g.stroke(); g.lineWidth = 3; }
  g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); g.ellipse(cx, cy, r, r, 0, 0, 6.283); g.stroke(); g.strokeStyle = '#fee761'; g.lineWidth = 2; g.stroke(); g.lineWidth = 1;
}
// bola grande con cifras: las desconocidas salen como «?»
function bola(cx, cy, r, s, lit = [], t = 0, et = '') {
  O(cx + 3, cy + 4, r, r, 'rgba(24,20,37,.5)'); O(cx, cy, r, r, '#ead4aa', C.ink); O(cx - r * .15, cy - r * .2, r * .75, r * .7, '#fff4e0'); R(cx - r * .55, cy - r * .55, r * .25, r * .15, C.white);
  const n = s.length, cw = r * 1.6 / n; for (let i = 0; i < n; i++) { const on = lit.includes(i), x = cx - r * .8 + cw * (i + .5); if (on) { RO(x - cw / 2 + 1, cy - r * .32, cw - 2, r * .64, '#fee761'); } TXT(s[i], x, cy + 1, s[i] === '?' ? '#8b9bb4' : C.ink, Math.round(r * .5), on ? '#feae34' : '#fff4e0'); }
  if (et) TXT(et, cx, cy + r + 10, C.white, 9);
}
function rayo(x0, y0, x1, y1, t, k) { if (k <= 0) return; const pts = []; for (let i = 0; i <= 8; i++) { const q = i / 8 * k; pts.push([lerp(x0, x1, q) + (i % 2 ? 5 : -5) * (i < 8 ? 1 : 0), lerp(y0, y1, q)]); } LN(pts, C.ink, 5); LN(pts, C.yellow, 3); LN(pts, C.white, 1); }
function moneda(x, y, s, t) { O(x, y, 8 * s, 8 * s, '#feae34', C.ink); O(x, y, 6 * s, 6 * s, '#fee761'); TXT('€', x, y + 1, '#be4a2f', Math.round(9 * s), '#fee761'); }
const SORTEO = {
  idle(t) { salaSorteo(t); bombo(PW / 2, 170, 80, t, 1); },
  gordo(lt, dur, t) { const u = lt / dur; salaSorteo(t);
    const k1 = ss(clamp(u / .35, 0, 1)); g.globalAlpha = 1 - k1 * .85; bombo(PW / 2, 170, 80, t, 1.5); g.globalAlpha = 1;
    const by = lerp(240, 110, k1), br = lerp(10, 44, k1); bola(PW / 2, by, br, '????8', u > .45 ? [4] : [], t, k1 > .9 ? '1.er PREMIO · EL GORDO' : '');
    if (k1 > .9) { const d = decimo(35, 196, 200, NUM, { lit: u > .55 ? [4] : [], t }); const cx = d.x0 + 4 * (d.cw + 2) + d.cw / 2; rayo(PW / 2 + 28, 134, cx, d.cy, t, clamp((u - .55) * 4, 0, 1)); }
    CARTEL('ÚLTIMA CIFRA', C.navy, (lt - .3) * 4); return 1 + .05 * qd(lt, dur); },
  reintegro(lt, dur, t) { const u = lt / dur; salaSorteo(t); bola(PW / 2, 110, 44, '????8', [4], t, '1.er PREMIO · EL GORDO');
    const d = decimo(35, 196, 200, NUM, { lit: [4], verde: 1, t }); const cx = d.x0 + 4 * (d.cw + 2) + d.cw / 2; rayo(PW / 2 + 28, 134, cx, d.cy, t, 1);
    // monedas que caen en la cartera
    for (let i = 0; i < 10; i++) { const w = clamp(u * 1.6 - i * .07, 0, 1); if (w <= 0 || w >= 1) continue; moneda(lerp(30 + i * 22, 135, w), lerp(150, 250, w * w), 1, t); }
    const k = ss(clamp((u - .3) * 3, 0, 1)); if (k > 0) { g.save(); g.translate(212, 176); g.scale(k, k); RO(-30, -14, 60, 28, '#63c74d'); R(-30, -14, 60, 4, '#a8e890'); TXT('+20 €', 0, 1, C.white, 15, '#265c42'); g.restore(); }
    CARTEL('REINTEGRO', C.dgreen, lt * 4); return 1.03 + .05 * qd(lt, dur); },
  unodiez(lt, dur, t) { const u = lt / dur; salaSorteo(t); bola(PW / 2, 96, 32, '????8', [4], t);
    const sc = Math.floor(lt * 9) % 10; for (let i = 0; i < 10; i++) { const col = i % 5, row = i / 5 | 0, x = 22 + col * 47, y = 146 + row * 72, es = i === 8, on = es && u > .3, scan = sc === i && u <= .3;
      R(x + 3, y + 4, 40, 60, 'rgba(24,20,37,.45)'); RO(x, y, 40, 60, on ? '#63c74d' : '#ead4aa'); R(x, y, 40, 3, on ? '#a8e890' : C.white); R(x, y, 9, 60, on ? '#265c42' : '#3e8948');
      TXT('…', x + 24, y + 14, '#733e39', 10, on ? '#63c74d' : '#ead4aa'); TXT(String(i), x + 24, y + 36, on ? C.white : C.ink, 22, on ? '#265c42' : (scan ? C.yellow : '#ead4aa'));
      if (!es && u > .3) { g.globalAlpha = .55; R(x, y, 40, 60, '#262b44'); g.globalAlpha = 1; } if (on) aro(x + 20, y + 30, 34, 1, t); }
    if (u > .3) { const k = ss(clamp((u - .3) * 3, 0, 1)); g.save(); g.translate(214, 96); g.scale(k, k); RO(-46, -12, 92, 24, C.ink); TXT('1 DE CADA 10', 0, 1, C.yellow, 12); g.restore(); }
    CARTEL('ACABADOS EN 8', C.plum, lt * 4); return 1; },
  dosultimas(lt, dur, t) { const u = lt / dur; salaSorteo(t);
    const B = [['???28', '1.º'], ['???51', '2.º'], ['???06', '3.º']]; B.forEach(([s, e], i) => { const k = ss(clamp(u * 3 - i * .4, 0, 1)); if (k > 0) bola(48 + i * 87, 116, 34 * k, s, u > .5 && i === 0 ? [3, 4] : [], t, k > .9 ? e : ''); });
    TXT('EJEMPLO', 40, 172, '#e4a672', 8);
    const d = decimo(35, 196, 200, NUM, { lit: u > .5 ? [3, 4] : [], verde: u > .62 ? 1 : 0, t });
    if (u > .5) rayo(60, 140, d.x0 + 3.5 * (d.cw + 2) + d.cw / 2, d.cy, t, clamp((u - .5) * 5, 0, 1));
    const k = ss(clamp((u - .62) * 3, 0, 1)); if (k > 0) { g.save(); g.translate(205, 176); g.scale(k, k); RO(-40, -14, 80, 28, '#63c74d'); R(-40, -14, 80, 4, '#a8e890'); TXT('+100 €', 0, 1, C.white, 15, '#265c42'); g.restore(); for (let i = 0; i < 6; i++) moneda(PW / 2 - 70 + i * 28, 290 - Math.abs(Math.sin(t * 5 + i)) * 10, .8, t); }
    CARTEL('DOS ÚLTIMAS', C.navy, lt * 4); return 1 + .04 * qd(lt, dur); },
};

export const PIX = HAYNB ? { cocina_px: COCINA_NB, piel_px: PIEL_NB } : { cocina_px: COCINA, piel_px: PIEL };

// ===================== 22/12/2026 · HISTORIA: la epidemia de baile de Estrasburgo (1518) =====================
function NOTA(x, y, c) { R(x + 3, y - 10, 2, 10, C.ink); R(x + 3, y - 10, 6, 2, C.ink); O(x + 1, y, 4, 3, c, C.ink); R(x + 4, y - 9, 1, 8, c); }
// bailarín genérico de 1518: cuerpo con vestido o jubón, brazos y piernas que se mueven con la fase f; s = escala; can = cansancio (0-1)
function bailarin(x, y, f, s = 1, ropa = '#a22633', o = {}) {
  const can = o.can || 0, cae = o.cae || 0, mujer = o.mujer, piel = o.piel || C.skin, pelo = o.pelo || '#733e39';
  g.save(); g.translate(x, y); g.scale(s, s); if (cae) { g.rotate(cae * 1.45); g.translate(0, cae * 6); }
  const b = Math.sin(f) * (1 - can * .6), up = Math.abs(Math.sin(f)) * 4 * (1 - can);
  g.translate(0, -up);
  // piernas
  LN([[-3, -14], [-4 - b * 5, -6], [-3 - b * 8, 0]], C.ink, 5); LN([[-3, -14], [-4 - b * 5, -6], [-3 - b * 8, 0]], '#3e2731', 3);
  LN([[3, -14], [4 + b * 5, -6], [3 + b * 8, 0]], C.ink, 5); LN([[3, -14], [4 + b * 5, -6], [3 + b * 8, 0]], '#3e2731', 3);
  R(-6 - b * 8, -1, 6, 3, C.ink); R(1 + b * 8, -1, 6, 3, C.ink);
  // cuerpo
  if (mujer) POLY([[-5, -32], [5, -32], [10, -10], [-10, -10]], ropa, C.ink); else { RO(-5, -32, 10, 18, ropa); }
  R(-4, -31, 8, 2, 'rgba(255,255,255,.35)'); if (mujer) { R(-4, -24, 8, 2, '#ead4aa'); }
  // brazos arriba
  const a1 = -2.4 + Math.sin(f + 1) * .7 * (1 - can) + can * 1.6, a2 = -.7 - Math.sin(f + 1) * .7 * (1 - can) - can * 1.6;
  for (const a of [a1, a2]) { const ex = Math.cos(a) * 8, ey = -30 + Math.sin(a) * 8, hx = ex + Math.cos(a - .5) * 7, hy = ey + Math.sin(a - .5) * 7; LN([[0, -30], [ex, ey], [hx, hy]], C.ink, 4); LN([[0, -30], [ex, ey], [hx, hy]], ropa, 2); O(hx, hy, 2, 2, piel, C.ink); }
  // cabeza
  O(0, -38, 6, 6, piel, C.ink); if (mujer) { O(0, -42, 7, 4, '#ead4aa', C.ink); R(-6, -42, 12, 3, C.white); } else { O(0, -42, 6, 3, pelo); }
  R(-3, -38, 1, 2, C.ink); R(2, -38, 1, 2, C.ink); if (can > .3) R(-2, -34, 4, 1, C.ink); else R(-1, -35, 2, 1, C.ink);
  if (can > .4) { R(7, -42 + (f % 1) * 3, 2, 3, C.cyan); }
  g.restore();
}
// la plaza de Estrasburgo de noche: casas con entramado, catedral al fondo, luna, empedrado
function estrasburgo(t, luz = 0) {
  GRAD(0, 270, ['#181425', '#262b44', '#3a4466']); O(206, 66, 16, 16, '#fee761'); O(201, 62, 14, 14, '#ead4aa'); brillo(206, 66, 60, '#fee761', .18);
  for (let i = 0; i < 26; i++) if (hsh(i, 1, 1) > .3) R(hsh(i, 2, 1) * PW, hsh(i, 3, 1) * 110, 1, 1, Math.sin(t * 2 + i) > 0 ? C.white : '#8b9bb4');
  // catedral (silueta con una sola torre)
  R(100, 60, 22, 140, '#262b44'); POLY([[98, 62], [124, 62], [111, 14]], '#262b44'); R(110, 8, 2, 8, '#262b44'); R(60, 120, 110, 80, '#262b44'); for (let i = 0; i < 4; i++) { R(108, 80 + i * 22, 6, 12, '#3a4466'); }
  O(111, 140, 10, 10, '#3a4466'); O(111, 140, 6, 6, luz ? '#feae34' : '#5a6988');
  // casas con entramado
  const casa = (x, w, h, col) => { const y = 270 - h; RO(x, y, w, h, col); POLY([[x - 4, y], [x + w + 4, y], [x + w / 2, y - w * .55]], '#733e39', C.ink); for (let k = 0; k < 3; k++) R(x, y + h * k / 3, w, 2, '#3e2731'); R(x, y, 2, h, '#3e2731'); R(x + w - 2, y, 2, h, '#3e2731'); LN([[x, y + h / 3], [x + w / 2, y]], '#3e2731', 2); LN([[x + w, y + h / 3], [x + w / 2, y]], '#3e2731', 2);
    for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const on = hsh(x, k * 2 + j, Math.floor(t * .5)) > .4; RO(x + w * .2 + j * w * .4, y + 8 + k * h / 3, w * .2, 10, on ? '#feae34' : '#193c3e'); if (on) brillo(x + w * .3 + j * w * .4, y + 13 + k * h / 3, 14, '#feae34', .3); } };
  casa(-6, 46, 110, '#ead4aa'); casa(44, 40, 90, '#e4a672'); casa(174, 44, 96, '#e8b796'); casa(222, 54, 120, '#ead4aa');
  // empedrado
  R(0, 268, PW, 212, '#5a6988'); for (let y = 270; y < 480; y += 8) for (let x = ((y / 8) & 1) * 7; x < PW; x += 14) { R(x, y, 12, 6, '#8b9bb4'); R(x, y, 12, 1, '#c0cbdc'); }
  brillo(PW / 2, 300, 150, '#feae34', .12 + luz * .2);
}
const BAILE = {
  idle(t) { estrasburgo(t); bailarin(135, 312, t * 7, 1.9, '#a22633', { mujer: 1 }); },
  empieza(lt, dur, t) { const u = lt / dur; estrasburgo(t);
    // vecinos que miran desde las ventanas y la puerta
    for (const [x, y] of [[30, 232], [238, 228]]) { O(x, y, 6, 6, C.skin, C.ink); O(x, y - 4, 6, 3, '#3e2731'); }
    const f = u < .15 ? 0 : (lt - dur * .15) * 9; bailarin(135, 312, f, 1.9, '#a22633', { mujer: 1 });
    if (u > .2) for (let i = 0; i < 4; i++) { const ph = (t * .8 + i / 4) % 1; g.globalAlpha = 1 - ph; NOTA(100 + i * 22, 210 - ph * 60, i % 2 ? C.yellow : C.white); g.globalAlpha = 1; }
    CARTEL('JULIO DE 1518', C.crimson, (lt - .2) * 4); return [1.03 + .06 * qd(lt, dur), 135, 240]; },
  noparaba(lt, dur, t) { const u = lt / dur; estrasburgo(t);
    // el sol y la luna dan vueltas: pasan días
    const dia = Math.floor(lt * 2.2); g.globalAlpha = .9; RO(20, 80, 52, 24, C.ink); TXT('DÍA ' + (1 + dia), 46, 92, C.yellow, 12); g.globalAlpha = 1;
    bailarin(135, 312, t * 9, 2.1, '#a22633', { mujer: 1, can: clamp(u, 0, .8) });
    for (let i = 0; i < 6; i++) { const ph = (t * 1.3 + i / 6) % 1; R(120 + Math.sin(i * 2) * 30, 230 + ph * 60, 2, 3, C.cyan); }
    return 1.15; },
  contagio(lt, dur, t) { const u = lt / dur; estrasburgo(t, .6);
    const n = Math.floor(lerp(3, 46, ss(clamp(u * 1.2, 0, 1)))), ropas = ['#a22633', '#124e89', '#3e8948', '#68386c', '#b86f50', '#feae34', '#5a6988'];
    const P = []; for (let i = 0; i < n; i++) { const x = 16 + hsh(i, 1, 6) * 238, y = 248 + hsh(i, 2, 6) * 62; P.push([y, x, i]); } P.sort((a, b) => a[0] - b[0]);
    for (const [y, x, i] of P) { const s = .8 + (y - 248) / 62 * .5, born = i / 46 / 1.2; const k = clamp((u - born) * 6, 0, 1); if (k <= 0) continue; bailarin(x, y, t * (7 + hsh(i, 3, 6) * 4) + i, s * k, ropas[i % 7], { mujer: i % 2 }); }
    const cuenta = Math.round(lerp(1, 400, ss(clamp(u * 1.15, 0, 1)))); RO(PW / 2 - 50, 92, 100, 30, C.ink); TXT(String(cuenta), PW / 2, 108, C.yellow, 22);
    CARTEL('UN MES DESPUÉS', C.plum, lt * 4); return [1.1 - .08 * qd(lt, dur), PW / 2, 230]; },
  miedo(lt, dur, t) { const u = lt / dur;
    // corte: cabeza de perfil con el miedo que se contagia como ondas; espigas secas de la hambruna
    R(0, 0, PW, PH, '#262b44'); brillo(PW / 2, 200, 200, '#68386c', .5);
    // campo seco abajo (hambre)
    R(0, 280, PW, 200, '#733e39'); for (let i = 0; i < 30; i++) { const x = 6 + i * 9, h = 20 + hsh(i, 1, 3) * 16; LN([[x, 300], [x + Math.sin(t + i) * 2, 300 - h]], '#b86f50', 2); R(x - 1 + Math.sin(t + i) * 2, 296 - h, 3, 5, '#e4a672'); }
    TXT('AÑOS DE HAMBRE', PW / 2, 318, '#ead4aa', 9);
    // cabezas que se pasan el miedo
    const cab = [[60, 210], [135, 175], [210, 210]]; cab.forEach(([x, y], i) => { const k = clamp(u * 3 - i * .6, 0, 1);
      O(x, y, 26, 28, C.skin, C.ink); O(x - 4, y - 6, 18, 18, '#f0c8a8'); O(x, y - 22, 24, 10, '#733e39', C.ink); R(x - 9, y - 3, 4, 4, C.ink); R(x + 5, y - 3, 4, 4, C.ink); R(x - 4, y + 12, 8, 3, C.ink);
      if (k > 0) { g.globalAlpha = k; O(x, y - 4, 12, 9, '#a22633', C.ink); TXT('!', x, y - 4, C.yellow, 12, '#a22633'); g.globalAlpha = 1; }
      if (i < 2 && k > .5) { const ph = (t * 1.5) % 1, nx = cab[i + 1][0], ny = cab[i + 1][1]; for (let j = 0; j < 3; j++) { const q = (ph + j / 3) % 1; O(lerp(x, nx, q), lerp(y, ny, q) - Math.sin(q * Math.PI) * 30, 4, 4, j % 2 ? C.red : C.pink, C.ink); } } });
    CARTEL(u > .5 ? 'MIEDO CONTAGIOSO' : 'NO ERA MAGIA', C.crimson, lt * 4); return 1.04 + .06 * qd(lt, dur); },
  escenario(lt, dur, t) { const u = lt / dur; estrasburgo(t, 1);
    // tarima de madera con músicos (tambor y flauta) y bailarines encima
    const k = ss(clamp(u * 2.5, 0, 1)), ty = lerp(420, 268, k); RO(20, ty, 230, 16, '#b86f50'); R(20, ty, 230, 3, '#e4a672'); for (let x = 30; x < 250; x += 40) RO(x, ty + 16, 6, 60, '#733e39');
    // médico con sombrero señalando
    const mx = 30, my = 250; bailarin(mx, my, 0, 1.6, '#181425', { can: .9 }); RO(mx - 8, my - 78, 16, 4, C.ink); RO(mx - 5, my - 88, 10, 10, C.ink);
    // músicos
    bailarin(214, ty, t * 2, 1.5, '#124e89'); O(226, ty - 22, 8, 8, '#e43b44', C.ink); R(220, ty - 24, 12, 2, '#feae34'); if (Math.sin(t * 12) > .7) CHISPA(226, ty - 30, .3, t);
    bailarin(186, ty, t * 2 + 1, 1.5, '#3e8948'); LN([[180, ty - 44], [200, ty - 52]], '#e4a672', 3);
    for (let i = 0; i < 4; i++) bailarin(70 + i * 28, ty, t * (9 + i) + i, 1.6, ['#a22633', '#68386c', '#feae34', '#5a6988'][i], { mujer: i % 2, can: .35 });
    for (let i = 0; i < 6; i++) { const ph = (t * .9 + i / 6) % 1; g.globalAlpha = 1 - ph; NOTA(180 + i * 10, ty - 60 - ph * 70, i % 2 ? C.yellow : C.cyan); g.globalAlpha = 1; }
    CARTEL('¡A BAILAR MÁS!', C.navy, lt * 4); return 1.02 + .06 * qd(lt, dur); },
  caen(lt, dur, t) { const u = lt / dur; estrasburgo(t, .3);
    // la plaza se vacía: los bailarines se desploman de agotamiento (sin sangre); quedan zapatos y una vela
    for (let i = 0; i < 7; i++) { const x = 30 + i * 34, y = 282 + (i % 2) * 18, c = clamp(u * 2 - i * .12, 0, 1); bailarin(x, y, t * 5 + i, 1.5, ['#a22633', '#124e89', '#3e8948', '#68386c', '#b86f50', '#feae34', '#5a6988'][i], { mujer: i % 2, can: .9, cae: ss(c) }); }
    g.globalAlpha = .5 * ss(clamp(u * 2, 0, 1)); R(0, 0, PW, PH, '#181425'); g.globalAlpha = 1;
    RO(128, 236, 14, 22, '#ead4aa'); O(135, 230, 3, 5 + Math.sin(t * 9), '#feae34'); brillo(135, 230, 40, '#feae34', .35);
    CARTEL('AGOTADOS', '#3a4466', lt * 4); return 1.08 - .04 * qd(lt, dur); },
  vuelve(lt, dur, t) { const u = lt / dur; estrasburgo(t); bailarin(135, 312, u < .4 ? 0 : (lt - dur * .4) * 9, 1.9, '#a22633', { mujer: 1 }); return [1.1 - .07 * qd(lt, dur), 135, 240]; },
};


// ===================== 22/12/2026 · DEPORTES: el Barça, 17 de 18 y 71 goles (jugadores genéricos, sin escudos) =====================
function estadioN(t, nieve = 0) {
  GRAD(0, 200, ['#181425', '#262b44', '#3a4466']);
  for (const x of [30, 240]) { R(x - 2, 30, 4, 120, '#3a4466'); RO(x - 14, 22, 28, 12, '#c0cbdc'); for (let i = 0; i < 4; i++) O(x - 9 + i * 6, 28, 2, 2, C.white); brillo(x, 28, 70, '#fee761', .25); }
  // gradas con público y flashes
  for (let r = 0; r < 9; r++) { const y = 120 + r * 14; R(0, y, PW, 14, r % 2 ? '#3a4466' : '#262b44'); for (let x = (r % 2) * 4; x < PW; x += 8) { const c = hsh(x, r, 3); O(x + 2, y + 6, 3, 3, c > .66 ? '#124e89' : c > .33 ? '#a22633' : '#5a6988'); O(x + 2, y + 3, 2, 2, C.skin2); if (hsh(x, r, Math.floor(t * 6)) > .985) brillo(x + 2, y + 4, 8, C.white, .9); } }
  R(0, 246, PW, 4, '#c0cbdc');
  // césped a franjas
  for (let i = 0; i < 12; i++) R(0, 250 + i * 20, PW, 20, i % 2 ? '#3e8948' : '#4a9a50'); R(0, 250, PW, 2, C.white); LN([[PW / 2, 250], [PW / 2, 480]], 'rgba(255,255,255,.6)', 2);
  if (nieve) for (let i = 0; i < 50; i++) { const y = (t * 22 + hsh(i, 1, 8) * 480) % 480, x = (hsh(i, 2, 8) * PW + Math.sin(t + i) * 6); R(x, y, 2, 2, C.white); }
}
function jugadorR(x, y, f, s = 1, dorsal = '', o = {}) {
  g.save(); g.translate(x, y); g.scale(s, s); const b = Math.sin(f) * (o.quieto ? 0 : 1);
  LN([[-3, -14], [-3 - b * 6, -6], [-4 - b * 9, 0]], C.ink, 5); LN([[-3, -14], [-3 - b * 6, -6], [-4 - b * 9, 0]], C.skin, 3);
  LN([[3, -14], [3 + b * 6, -6], [4 + b * 9, 0]], C.ink, 5); LN([[3, -14], [3 + b * 6, -6], [4 + b * 9, 0]], C.skin, 3);
  R(-7 - b * 9, -2, 7, 3, C.ink); R(1 + b * 9, -2, 7, 3, C.ink); RO(-6, -17, 12, 5, '#124e89');
  RO(-7, -34, 14, 18, '#a22633'); for (let i = 0; i < 3; i++) R(-6 + i * 5, -34, 2, 18, '#124e89'); R(-6, -33, 12, 2, 'rgba(255,255,255,.3)');
  if (dorsal) TXT(dorsal, 0, -25, C.yellow, 7, '#a22633');
  const br = o.brazos ? -2.2 : .4; for (const d of [-1, 1]) LN([[d * 6, -32], [d * (9 + Math.cos(br) * 3), -32 + Math.sin(br) * 10 * (o.brazos ? 1 : 1)]], C.ink, 4), LN([[d * 6, -32], [d * (9 + Math.cos(br) * 3), -32 + Math.sin(br) * 10]], C.skin, 2);
  O(0, -40, 6, 6, C.skin, C.ink); O(0, -44, 6, 3, '#3e2731');
  g.restore();
}
function balonP(x, y, r = 5) { O(x, y, r, r, C.white, C.ink); R(x - 1, y - 1, 3, 3, C.ink); R(x - r + 1, y, 2, 2, '#5a6988'); R(x + r - 3, y - 2, 2, 2, '#5a6988'); }
function porteria(x, y, w, h) { for (let i = 0; i <= w; i += 6) LN([[x + i, y], [x + i, y + h]], 'rgba(192,203,220,.5)', 1); for (let j = 0; j <= h; j += 6) LN([[x, y + j], [x + w, y + j]], 'rgba(192,203,220,.5)', 1); RO(x - 3, y - 3, w + 6, 4, C.white); RO(x - 3, y, 4, h, C.white); RO(x + w - 1, y, 4, h, C.white); }
function casillas(t, k, y0 = 190) { for (let i = 0; i < 18; i++) { const c = i % 9, r = i / 9 | 0, x = 22 + c * 26, y = y0 + r * 28, a = clamp(k * 20 - i, 0, 1); if (a <= 0) continue; const pierde = i === 6;
  g.save(); g.translate(x + 11, y + 11); g.scale(a, a); RO(-11, -11, 22, 22, pierde ? '#a22633' : '#3e8948'); R(-11, -11, 22, 3, pierde ? '#e43b44' : '#63c74d');
  if (pierde) { LN([[-5, -5], [5, 5]], C.white, 3); LN([[-5, 5], [5, -5]], C.white, 3); } else LN([[-6, 0], [-2, 5], [6, -6]], C.white, 3); g.restore(); } }
const BARCA = {
  idle(t) { estadioN(t); casillas(t, 1); },
  racha(lt, dur, t) { const u = lt / dur; estadioN(t); casillas(t, u * 1.3); jugadorR(135, 318, t * 2, 1.5, '', { brazos: 1, quieto: 1 }); if (u > .8) CHISPA(135, 240, (u - .8) * 5, t); return 1.03 + .04 * qd(lt, dur); },
  cuantos(lt, dur, t) { const u = lt / dur; estadioN(t); porteria(60, 170, 150, 70);
    for (let i = 0; i < 3; i++) { const ph = (t * .9 + i / 3) % 1; balonP(lerp(135 + (i - 1) * 50, 135 + (i - 1) * 30, ph), lerp(330, 205, ph) - Math.sin(ph * Math.PI) * 40, 6); }
    RO(95, 90, 80, 34, C.ink); TXT('? GOLES', 135, 107, C.yellow, 14); return 1.05; },
  setenta(lt, dur, t) { const u = lt / dur; estadioN(t); porteria(40, 150, 190, 92);
    const n = Math.round(lerp(0, 71, ss(clamp(u * 1.3, 0, 1)))); for (let i = 0; i < n; i++) { const x = 50 + (i % 18) * 10 + (Math.floor(i / 18) % 2) * 5, y = 234 - Math.floor(i / 18) * 9; balonP(x, y, 4.5); }
    if (u < .8) { const ph = (t * 3) % 1; balonP(lerp(135, 100 + (t * 37 % 80), ph), lerp(330, 190, ph), 6); }
    RO(80, 86, 110, 40, C.ink); TXT(n + ' GOLES', 135, 106, n === 71 ? C.yellow : C.white, 18); CARTEL('EN 18 PARTIDOS', C.navy, lt * 4); return 1.04; },
  cuatro(lt, dur, t) { const u = lt / dur; estadioN(t);
    RO(35, 120, 200, 110, '#181425'); R(35, 120, 200, 4, '#3a4466'); for (let i = 0; i < 40; i++) if (hsh(i, 2, 2) > .5) R(40 + (i * 13) % 190, 126 + (i * 7) % 100, 1, 1, '#262b44');
    TXT('71 ÷ 18', 135, 150, C.white, 18, '#181425'); const k = ss(clamp((u - .25) * 3, 0, 1)); if (k > 0) { g.globalAlpha = k; TXT('= 3,9', 135, 190, C.yellow, 26, '#181425'); g.globalAlpha = 1; }
    for (let i = 0; i < 4; i++) { const a = clamp(u * 6 - i - 1, 0, 1); if (a > 0) balonP(78 + i * 38, 270 - Math.abs(Math.sin(t * 6 + i)) * 12, 9 * a); }
    CARTEL('CASI 4 POR PARTIDO', C.plum, lt * 4); return 1.03; },
  raphinha(lt, dur, t) { const u = lt / dur; estadioN(t); porteria(70, 160, 130, 60);
    const gol = u < .5 ? 0 : 1, ph = (u % .5) / .5, min = gol ? "5'" : "1'"; RO(196, 84, 56, 30, C.ink); TXT(min, 224, 100, C.yellow, 18);
    const px = lerp(110, 150, ph), py = 300; jugadorR(px, py, t * 10, 1.9, '11'); if (ph < .55) balonP(px + 14, py - 2, 6); else { const q = (ph - .55) / .45; balonP(lerp(px + 14, 120 + gol * 40, q), lerp(py - 2, 196, q) - Math.sin(q * Math.PI) * 30, 6); if (q > .9) CHISPA(120 + gol * 40, 196, (q - .9) * 10, t); }
    RO(20, 84, 60, 30, C.ink); TXT((ph > .95 ? gol + 1 : gol) + ' GOL' + ((ph > .95 ? gol + 1 : gol) === 1 ? '' : 'ES'), 50, 100, C.white, 10);
    CARTEL('EN 5 MINUTOS', C.crimson, lt * 4); return 1.04 + .04 * qd(lt, dur); },
  ocho(lt, dur, t) { const u = lt / dur; estadioN(t); const k = ss(clamp(u * 1.6, 0, 1));
    const bar = (x, pts, col, col2, lab) => { const h = pts * 2.4 * k; RO(x, 262 - h, 56, h, col); for (let i = 0; i < 3; i++) R(x + 8 + i * 18, 262 - h, 6, h, col2); R(x, 262 - h, 56, 3, 'rgba(255,255,255,.4)'); TXT(String(Math.round(pts * k)), x + 28, 262 - h - 12, C.white, 14); RO(x, 266, 56, 14, C.ink); TXT(lab, x + 28, 273, C.white, 9); };
    bar(55, 51, '#a22633', '#124e89', 'BARÇA'); bar(160, 43, '#c0cbdc', '#ffffff', 'MADRID');
    if (u > .6) { const a = ss(clamp((u - .6) * 4, 0, 1)); g.save(); g.translate(188, 112); g.scale(a, a); RO(-26, -13, 52, 26, '#fee761'); TXT('+8', 0, 1, '#a22633', 18, '#fee761'); g.restore(); LN([[111, 140], [216, 140]], C.yellow, 1); }
    CARTEL('PUNTOS', C.navy, lt * 4); return 1.03; },
  navidad(lt, dur, t) { const u = lt / dur; estadioN(t, 1); casillas(t, 1);
    // gorro de Navidad en el jugador
    jugadorR(135, 318, t * 2, 1.5, '', { brazos: 1, quieto: 1 }); POLY([[126, 253], [144, 253], [152, 237]], '#e43b44', C.ink); O(152, 237, 3, 3, C.white, C.ink); RO(124, 252, 22, 4, C.white);
    return 1.05 - .02 * qd(lt, dur); },
};

Object.assign(PIX, { decimo_px: DECIMO, sorteo_px: SORTEO, baile_px: BAILE, barca_px: BARCA });
const ESHD = HAYNB ? new Set(['cocina_px', 'piel_px']) : new Set();
export function pixRender(nombre, acc, t, RW, RH) {
  if (!out) { out = document.createElement('canvas'); out.width = RW; out.height = RH; go = out.getContext('2d'); }
  const S = PIX[nombre], HD = ESHD.has(nombre);
  COLA = HD ? [] : null; if (HD) { if (!hd) { hd = document.createElement('canvas'); hd.width = RW; hd.height = RH; gh = hd.getContext('2d'); } g = gh; SCX = RW / PW; } else { g = g0; SCX = 1; }
  BASE(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, PW, PH); g.imageSmoothingEnabled = false;
  let z = 1; if (acc && S[acc.n]) { z = S[acc.n](acc.lt, acc.dur, t) || 1; } else S.idle(t);
  let fx = PW / 2, fy = null; if (Array.isArray(z)) [z, fx, fy] = z;
  BASE(); if (!HD) cuantiza();
  const src = HD ? hd : cv, k = HD ? SCX : 1, sw = PW / z, sh = PH / z;
  const sx = clamp(fx - sw / 2, 0, PW - sw), sy = fy == null ? (PH - sh) * .38 : clamp(fy - sh * .45, 0, PH - sh);
  go.imageSmoothingEnabled = HD; go.imageSmoothingQuality = 'high'; go.clearRect(0, 0, RW, RH); go.drawImage(src, sx * k, sy * k, sw * k, sh * k, 0, 0, RW, RH);
  if (COLA && COLA.length) { const q = COLA; COLA = null; g = go; g.setTransform(RW / PW, 0, 0, RW / PW, 0, 0); g.imageSmoothingEnabled = false; for (const a of q) CARTEL(...a); g.setTransform(1, 0, 0, 1, 0, 0); }
  COLA = null; g = g0;
  // —— transiciones entre acciones y escenas: disolución en píxeles (o iris al volver a la cocina) ——
  const clave = nombre + ':' + (acc ? acc.n : 'idle'), lt = acc ? acc.lt : 99;
  if (clave !== ultClave) { if (ultClave !== null && lt < TD && !(acc && SIN_TR.has(acc.n))) { if (!prev) { prev = document.createElement('canvas'); prev.width = RW; prev.height = RH; gp = prev.getContext('2d'); } gp.globalCompositeOperation = 'copy'; gp.drawImage(last, 0, 0); gp.globalCompositeOperation = 'source-over'; trOK = true; } else trOK = false; ultClave = clave; }
  if (trOK && lt < TD) transicion(acc && IRIS.has(acc.n) ? 'iris' : acc && BARRIDO.has(acc.n) ? 'barrido' : acc && PERSIANA.has(acc.n) ? 'persiana' : 'pix', ss(clamp(lt / TD, 0, 1)), RW, RH, t);
  if (!last) { last = document.createElement('canvas'); last.width = RW; last.height = RH; gl = last.getContext('2d'); }
  gl.globalCompositeOperation = 'copy'; gl.drawImage(out, 0, 0); gl.globalCompositeOperation = 'source-over';
  return out;
}
const TD = .42, SIN_TR = new Set(['dentro']), IRIS = new Set(['otra', 'cajon', 'vuelve', 'navidad']), BARRIDO = new Set(['gordo', 'escenario', 'setenta', 'ocho']), PERSIANA = new Set(['unodiez', 'miedo', 'cuatro']);   // 22/12: barrido diagonal y persiana de píxeles
let ultClave = null, prev = null, gp = null, last = null, gl = null, trOK = false, msk = null, gm = null, tmp = null, gt = null;
function transicion(tipo, k, RW, RH, t) {
  if (!tmp) { tmp = document.createElement('canvas'); tmp.width = RW; tmp.height = RH; gt = tmp.getContext('2d'); msk = document.createElement('canvas'); msk.width = PW / 6; msk.height = PH / 6; gm = msk.getContext('2d'); }
  gt.globalCompositeOperation = 'copy'; gt.drawImage(prev, 0, 0); gt.globalCompositeOperation = 'destination-in';
  if (tipo === 'iris') { const r = k * Math.hypot(RW, RH) * .6; gt.fillStyle = '#000'; gt.beginPath(); gt.rect(0, 0, RW, RH); gt.arc(RW * .7, RH * .56, r, 0, 6.2832, true); gt.fill('evenodd'); }
  else if (tipo === 'barrido') { const x = k * (RW + RH * .4) - RH * .2; gt.fillStyle = '#000'; gt.beginPath(); gt.moveTo(x + RH * .2, 0); gt.lineTo(RW + 10, 0); gt.lineTo(RW + 10, RH); gt.lineTo(x - RH * .2, RH); gt.closePath(); gt.fill(); }
  else if (tipo === 'persiana') { const n = 12, hb = RH / n; gt.fillStyle = '#000'; for (let i = 0; i < n; i++) { const kk = clamp(k * 1.6 - i / n * .6, 0, 1); gt.fillRect(0, i * hb + hb * kk, RW, hb * (1 - kk) + 1); } }
  else { gm.clearRect(0, 0, msk.width, msk.height); gm.fillStyle = '#000'; for (let y = 0; y < msk.height; y++) for (let x = 0; x < msk.width; x++) { const umbral = hsh(x, y, 77) * .7 + (y / msk.height) * .3; if (umbral > k) gm.fillRect(x, y, 1, 1); } gt.imageSmoothingEnabled = false; gt.drawImage(msk, 0, 0, RW, RH); }
  gt.globalCompositeOperation = 'source-over'; go.drawImage(tmp, 0, 0);
  if (tipo === 'barrido') { const x = k * (RW + RH * .4) - RH * .2; go.strokeStyle = '#fee761'; go.lineWidth = RW / 60; go.beginPath(); go.moveTo(x + RH * .2, 0); go.lineTo(x - RH * .2, RH); go.stroke(); go.strokeStyle = '#ffffff'; go.lineWidth = RW / 200; go.stroke(); }
  else if (tipo === 'persiana') { }
  else if (tipo === 'iris') { const r = k * Math.hypot(RW, RH) * .6; go.strokeStyle = '#ffffff'; go.lineWidth = RW / 90; go.beginPath(); go.arc(RW * .7, RH * .56, r, 0, 6.2832); go.stroke(); }
  else { // destello de píxeles en el borde de la disolución
    go.fillStyle = '#fee761'; const b = RW / msk.width; for (let i = 0; i < 40; i++) { const x = hsh(i, 3, Math.floor(t * 24)) * msk.width | 0, y = hsh(i, 4, Math.floor(t * 24)) * msk.height | 0, u = hsh(x, y, 77) * .7 + (y / msk.height) * .3; if (Math.abs(u - k) < .06) go.fillRect(x * b, y * b, b, b); } }
}
