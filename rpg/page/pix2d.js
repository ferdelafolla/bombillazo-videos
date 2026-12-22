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
  TXT('20 €', x + w * .34, y + h * .86, '#3e2731', fs + 1, '#ead4aa'); TXT('22 DIC', x + w * .74, y + h * .86, '#3e2731', fs, '#ead4aa');
  for (let i = 0; i < 9; i++) R(x + w * .435 + i * 4, y + h * .84, 3, 3, i % 2 ? '#b86f50' : '#733e39');
  if (verde) for (const [a, b, c2, d] of [[x - 3, y - 3, w + 6, 3], [x - 3, y + h, w + 6, 3], [x - 3, y, 3, h], [x + w, y, 3, h]]) R(a, b, c2, d, Math.sin(t * 5) > 0 ? '#63c74d' : '#3e8948');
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

// ===================== 22/12/2026 (Opus 5.6) · ANIMACIÓN: esqueleto con cinemática inversa, poses clave, muelles y física =====================
const back = (k, s = 1.9) => { k = clamp(k, 0, 1) - 1; return 1 + (s + 1) * k * k * k + s * k * k; };          // entra pasándose un poco
const muelle = k => k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * 17);                           // rebote de muelle
const caeY = (k, n = 2) => { k = clamp(k, 0, 1); if (k < .5) return (k / .5) ** 2; let a = .5, w = .25, h = .22; for (let i = 0; i < n; i++) { if (k < a + w) { const q = (k - a) / w * 2 - 1; return 1 - h * (1 - q * q); } a += w; w *= .55; h *= .3; } return 1; };   // cae y bota (0 = arriba, 1 = suelo)
const sombra = (x, y, w, a = .35) => { g.globalAlpha = a; g.fillStyle = C.ink; g.beginPath(); g.ellipse(x, y, Math.max(1, w), Math.max(1, w * .25), 0, 0, 6.2832); g.fill(); g.globalAlpha = 1; };
// codo o rodilla: devuelve la articulación entre a y b con huesos de largo l1 y l2, doblada hacia el lado dir
function codo(a, b, l1, l2, dir) { let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01; const m = Math.min(d, l1 + l2 - .1); dx *= m / d; dy *= m / d; const p = (l1 * l1 - l2 * l2 + m * m) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - p * p)); return [[a[0] + dx * p / m - dy * h / m * dir, a[1] + dy * p / m + dx * h / m * dir], [a[0] + dx, a[1] + dy]]; }
function hueso(pts, col, luz, w) { LN(pts, C.ink, w + 2); LN(pts, col, w); if (luz && w > 3) LN(pts.map(([x, y]) => [x - w * .2, y - w * .15]), luz, 1); }
// pose = { c: cadera, l: inclinación, h: cabeceo, mi/md: manos, pi/pd: pies } en unidades del cuerpo (suelo = 0, alto ≈ 52)
const mezcla = (a, b, k) => { const o = {}; for (const q in a) o[q] = Array.isArray(a[q]) ? [lerp(a[q][0], b[q][0], k), lerp(a[q][1], b[q][1], k)] : lerp(a[q], b[q], k); return o; };
const espejo = p => ({ c: [-p.c[0], p.c[1]], l: -p.l, h: -p.h, mi: [-p.md[0], p.md[1]], md: [-p.mi[0], p.mi[1]], pi: [-p.pd[0], p.pd[1]], pd: [-p.pi[0], p.pi[1]] });
const P_PIE = { c: [0, 0], l: 0, h: 0, mi: [-10, -18], md: [10, -18], pi: [-5, 0], pd: [5, 0] };
const P_BAJA = { c: [0, 4], l: 0, h: .1, mi: [-13, -22], md: [13, -22], pi: [-7, 0], pd: [7, 0] };
const P_PATADA = { c: [-3, -1], l: -.18, h: .2, mi: [-15, -48], md: [15, -36], pi: [-5, 0], pd: [15, -9] };
const P_SALTO = { c: [0, -9], l: 0, h: -.1, mi: [-13, -53], md: [13, -53], pi: [-10, -8], pd: [10, -8] };
const P_GIRO = { c: [1, -2], l: .1, h: -.25, mi: [-17, -36], md: [16, -40], pi: [3, 0], pd: [-4, -3] };
const P_CANSA = { c: [0, 5], l: .32, h: .5, mi: [-3, -15], md: [13, -14], pi: [-6, 0], pd: [6, 0] };
const DANZA = [P_BAJA, P_PATADA, P_BAJA, espejo(P_PATADA), P_BAJA, P_SALTO, P_BAJA, P_GIRO];
function danza(f, can) { const u = Math.max(0, f) / 2.4, i = Math.floor(u), k = u - i, e = back(Math.min(1, k * 1.5), 1.4); const p = mezcla(DANZA[i % 8], DANZA[(i + 1) % 8], e); return can > 0 ? mezcla(p, P_CANSA, clamp(can, 0, 1) * .8) : p; }
// figura completa: torso, ropa con inercia (falda), brazos y piernas articulados, cabeza y cara
function figura(p0, o) {
  const p = { ...p0, mi: [p0.mi[0], p0.mi[1] - 9], md: [p0.md[0], p0.md[1] - 9] }, c = [p.c[0], -27 + p.c[1]], hb = [c[0] + Math.sin(p.l) * 17, c[1] - Math.cos(p.l) * 17], piel = o.piel || C.skin, w = o.pierna || '#3e2731', v = o.vuelo || 0;
  for (const [q, d] of [[p.pi, -1], [p.pd, 1]]) { const ca = [c[0] + d * 3, c[1]], [r0, e] = codo(ca, q, 13.8, 13.8, -d), r = [lerp((ca[0] + e[0]) / 2, r0[0], .45), r0[1]];   // de frente la rodilla se dobla hacia la cámara: apenas se abre
     hueso([[c[0] + d * 3, c[1]], r, e], w, o.piernaLuz, 4); if (o.media) hueso([[lerp(r[0], e[0], .35), lerp(r[1], e[1], .35)], e], o.media, null, 4); RO(e[0] - 3 + d, e[1] - 2, 6, 3, o.bota || C.ink); }
  const atras = o.atras, brazo = (q, d) => { const s0 = [hb[0] + d * 6, hb[1] + 2], c1 = codo(s0, q, 11, 10.5, 1), c2 = codo(s0, q, 11, 10.5, -1), peso = z => z[0][0] * d + z[0][1] * .7, [r, e] = peso(c1) > peso(c2) ? c1 : c2;   // el codo siempre cae hacia fuera y hacia abajo
     O(s0[0], s0[1], 3, 3, o.ropa, C.ink); hueso([s0, r, e], piel, null, 3); hueso([s0, r, [lerp(r[0], e[0], o.manga ?? .55), lerp(r[1], e[1], o.manga ?? .55)]], o.ropa, null, 4); O(e[0], e[1], 2.9, 2.9, piel, C.ink); R(e[0] - 1, e[1] - 2, 2, 1, '#ead4aa'); };
  if (!atras) brazo(p.mi, -1);
  const n = [Math.cos(p.l), Math.sin(p.l)], pt = (x, y) => [lerp(c[0], hb[0], y) + n[0] * x, lerp(c[1], hb[1], y) + n[1] * x];
  if (o.mujer) { const hem = c[1] + 19, L = [pt(-6, 1), pt(6, 1), pt(5, .25), [c[0] + 12 + v, hem - Math.max(0, v) * .5], [c[0] + 4 + v * 1.2, hem + 2], [c[0] - 4 + v * 1.2, hem + 1], [c[0] - 12 + v, hem + Math.min(0, v) * .5], pt(-5, .25)]; POLY(L, o.ropa, C.ink); LN([pt(0, .1), [c[0] + v, hem]], o.osc || C.umber, 1); LN([pt(-3, .1), [c[0] - 7 + v, hem - 1]], o.osc || C.umber, 1); POLY([pt(-4, .85), pt(4, .85), pt(3, .1), [c[0] + 4 + v * .8, hem - 5], [c[0] - 4 + v * .8, hem - 5], pt(-3, .1)], '#ead4aa'); LN([pt(-5, .22), pt(5, .22)], C.ink, 1); }
  else { POLY([pt(-7, 1.05), pt(7, 1.05), pt(6, -.12), pt(-6, -.12)], o.ropa, C.ink); if (o.rayas) for (const x of [-4.5, 0, 4.5]) LN([pt(x, 1), pt(x, 0)], o.rayas, 2); LN([pt(-5, .98), pt(4, .98)], 'rgba(255,255,255,.4)', 1); if (o.calzon) POLY([pt(-6, .05), pt(6, .05), [c[0] + 8, c[1] + 10], [c[0], c[1] + 7], [c[0] - 8, c[1] + 10]], o.calzon, C.ink); else LN([pt(-6, .1), pt(6, .1)], C.ink, 2); }
  if (o.dorsal) TXT(o.dorsal, pt(0, .55)[0], pt(0, .55)[1], C.yellow, 9);
  if (atras) brazo(p.mi, -1); brazo(p.md, 1);
  // cabeza (con retraso respecto al cuerpo: p.h)
  g.save(); g.translate(hb[0], hb[1] - 1); g.rotate(p.l * .5 + p.h * .6); R(-2, -3, 4, 5, piel); g.scale(.8, .82); O(0, -8, 7, 7.5, piel, C.ink);
  if (atras) { O(0, -9, 6, 6, o.pelo || C.umber); R(-3, -3, 6, 2, piel); }
  else { const mira = o.mira || 0, par = o.guino ? 1 : 3; O(-3, -11, 5, 2, 'rgba(255,255,255,.35)'); R(-4 + mira, -9, 2, par, C.ink); R(2 + mira, -9, 2, par, C.ink); if (o.can > .3) { R(-2, -5, 4, 3, '#a22633'); R(-1, -4, 2, 2, C.pink); } else R(-2 + mira, -4, 4, 1, C.dbrown); R(-6, -6, 2, 1, C.pink); R(4, -6, 2, 1, C.pink);
    if (o.mujer) { O(0, -13, 8, 4, C.white, C.ink); RO(-7, -12, 14, 2, C.white); POLY([[6, -12], [11 - v * .5, -5], [7, -4]], C.white, C.ink); } else { O(0, -13, 7, 3.4, o.pelo || C.dbrown, C.ink); } }
  if (o.chistera) { RO(-9, -16, 18, 5, C.night); R(-9, -16, 18, 1, C.slate); POLY([[-5, -16], [5, -16], [3, -20], [-3, -20]], C.night, C.ink); }
  if (o.gorro) { const m = o.gorro === true ? 0 : o.gorro; POLY([[-8, -12], [8, -12], [12 + m, -24], [2, -22]], C.red, C.ink); O(12 + m, -23, 3, 3, C.white, C.ink); RO(-8, -14, 16, 3, C.white); }
  g.restore();
}
function bailarin(x, y, f, s = 1, ropa = '#a22633', o = {}) {
  const can = o.can || 0, cae = o.cae || 0, sg = o.lado || 1, p = o.pose || danza(f, can), q = o.pose || danza(f - .9, can);
  sombra(x, y + 1, (12 + p.c[1] * .5 + cae * 12) * s, .4);
  g.save(); g.translate(x, y); g.scale(s, s);
  let pp = p; if (cae > 0) { pp = mezcla(p, { c: [0, 9], l: .3, h: .7, mi: [-10, -10], md: [12, -9], pi: [-7, 0], pd: [7, 0] }, clamp(cae * 2.2, 0, 1)); const k = caeY(clamp((cae - .25) / .75, 0, 1), 1); g.scale(sg, 1); g.rotate(k * 1.45); g.translate(-k * 5, 0); }
  figura(pp, { mujer: o.mujer, ropa, piel: o.piel, pelo: o.pelo, can, vuelo: clamp((q.c[0] - p.c[0]) * 1.6 + (q.l - p.l) * 22, -7, 7), guino: (f % 9) < .5 || cae > .5, chistera: o.chistera, codoD: o.codoD });
  if (can > .35 && !cae) for (let i = 0; i < 3; i++) { const k = (f * .25 + i / 3) % 1; O((i - 1) * 9 + (i - 1) * k * 10, -56 - Math.sin(k * 3.14) * 8 + k * 10, 1.4, 2, C.cyan); }
  g.restore();
}
// —— futbolista de espaldas: carrera, disparo y celebración ——
const P_CARR = [{ c: [0, 0], l: .14, h: 0, mi: [-13, -26], md: [9, -34], pi: [-3, -9], pd: [5, 0] }, { c: [0, -4], l: .14, h: 0, mi: [-11, -30], md: [11, -30], pi: [-6, -3], pd: [6, -5] }];
const CARRERA = [P_CARR[0], P_CARR[1], espejo(P_CARR[0]), espejo(P_CARR[1])];
const P_ARMA = { c: [-2, 1], l: -.22, h: .15, mi: [-17, -38], md: [15, -24], pi: [-6, 0], pd: [15, -15] };
const P_CHUTE = { c: [1, -2], l: .22, h: -.1, mi: [-10, -22], md: [17, -40], pi: [-5, 0], pd: [-9, -17] };
const P_FESTEJA = { c: [0, -8], l: 0, h: 0, mi: [-15, -52], md: [15, -52], pi: [-9, -7], pd: [9, -7] };
const corre = (f) => { const i = Math.floor(f), k = f - i, p = mezcla(CARRERA[i & 3], CARRERA[(i + 1) & 3], ss(k)); p.l = .1; return p; };
const festeja = f => { const k = (f % 1 + 1) % 1, a = Math.sin(k * Math.PI); return mezcla({ ...P_BAJA, mi: [-15, -40], md: [15, -40] }, P_FESTEJA, ss(a)); };
function jugadorR(x, y, f, s = 1, dorsal = '', o = {}) {
  const p = o.pose || (o.brazos ? festeja(f * .32) : corre(f)); sombra(x, y + 1, (13 + p.c[1] * .6) * s, .4);
  g.save(); g.translate(x, y); g.scale(s * (o.lado || 1), s); figura(p, { atras: !o.cara, ropa: o.ropa || '#a22633', rayas: o.rayas === undefined ? '#124e89' : o.rayas, calzon: o.calzon || '#124e89', pierna: C.skin, media: o.media || '#a22633', dorsal: o.lado === -1 ? '' : dorsal, manga: .35, gorro: o.gorro, pelo: o.pelo, bota: C.yellow });
  if (o.lado === -1 && dorsal) { g.scale(-1, 1); TXT(dorsal, -p.c[0], -36 + p.c[1], C.yellow, 9); } g.restore();
}
// balón con giro, estela y aplastamiento
function balonP(x, y, r = 5, a = 0, sq = 0) { g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(1 + sq * .35, 1 - sq * .35); O(0, 0, r, r, C.white, C.ink); O(r * .15, r * .35, r * .65, r * .45, '#c0cbdc'); O(-r * .15, -r * .15, r * .7, r * .6, C.white); for (let i = 0; i < 3; i++) { const b = a + i * 2.1, q = r * .52; R(Math.cos(b) * q - r * .18, Math.sin(b) * q - r * .18, Math.max(1, r * .4), Math.max(1, r * .4), C.ink); } g.restore(); }
// portería cuya red se abomba donde entra el balón: hit = [x, y, fuerza]
function porteria(x, y, w, h, hit) { const d = (px, py) => { if (!hit || hit[2] <= 0) return [px, py]; const dx = px - hit[0], dy = py - hit[1], e = Math.exp(-(dx * dx + dy * dy) / 700) * hit[2]; return [px + dx * e * .5, py + dy * e * .5 - e * 7]; };
  for (let i = 0; i <= w; i += 7) { const L = []; for (let j = 0; j <= h; j += 7) L.push(d(x + i, y + j)); LN(L, '#8b9bb4', 1); } for (let j = 0; j <= h; j += 7) { const L = []; for (let i = 0; i <= w; i += 7) L.push(d(x + i, y + j)); LN(L, '#8b9bb4', 1); }
  sombra(x + w / 2, y + h + 2, w * .55, .3); for (const [a, b, c, e] of [[x - 4, y - 4, w + 8, 5], [x - 4, y, 5, h], [x + w - 1, y, 5, h]]) RO(a, b, c, e, C.white); R(x - 4, y, w + 8, 1, '#c0cbdc'); }
function casillas(t, k, y0 = 190) { for (let i = 0; i < 18; i++) { const c = i % 9, r = i / 9 | 0, x = 22 + c * 26, y = y0 + r * 28, u = clamp((k * 24 - i) / 3, 0, 1); if (u <= 0) continue; const a = back(u, 2.6), pierde = i === 6, ola = k >= 1 ? Math.max(0, Math.sin(t * 4 - c * .5)) * 2 : 0;
  g.save(); g.translate(x + 11, y + 11 - ola); g.scale(a, a); if (u < 1) g.rotate((1 - u) * .5); RO(-11, -11, 22, 22, pierde ? '#a22633' : '#3e8948'); R(-11, -11, 22, 3, pierde ? '#e43b44' : '#63c74d'); R(-11, 8, 22, 3, pierde ? '#733e39' : '#265c42');
  if (pierde) { LN([[-5, -5], [5, 5]], C.white, 3); LN([[-5, 5], [5, -5]], C.white, 3); } else LN([[-6, 0], [-2, 5], [6, -6]], C.white, 3); g.restore(); } }
const confeti = (t0, n, x, y, sem = 1) => { if (t0 < 0) return; for (let i = 0; i < n; i++) { const vx = (hsh(i, sem, 1) - .5) * 190, vy = -60 - hsh(i, sem, 2) * 130, X = x + vx * t0 * (1 - t0 * .2), Y = y + vy * t0 + 170 * t0 * t0; if (Y > 470) continue; const w = Math.abs(Math.cos(t0 * 9 + i)) * 4 + 1; R(X, Y, w, 3, [C.yellow, C.red, C.blue, C.white, C.lime][i % 5]); } };
Object.assign(BARCA, {
  racha(lt, dur, t) { const u = lt / dur; estadioN(t); casillas(t, u * 1.35); jugadorR(135, 314, lt * 5, 1.15, '', { brazos: 1 }); confeti(lt - dur * .74, 34, 135, 235); return 1.02 + .05 * qd(lt, dur); },
  cuantos(lt, dur, t) { estadioN(t); let hit = null; const B = []; for (let i = 0; i < 4; i++) { const k = (lt - .1 - i * .52) / .5; if (k < 0 || k > 2.4) continue; const tx = [95, 178, 128, 160][i], ty = [182, 176, 200, 186][i]; if (k < 1) B.push([lerp([60, 215, 100, 190][i], tx, k), lerp(330, ty, k) - Math.sin(k * 3.14) * 34, lerp(11, 5.5, k), k * 9]); else { const q = k - 1; hit = [tx, ty, Math.exp(-q * 4) * Math.cos(q * 9)]; B.push([tx, lerp(ty, 228, caeY(Math.min(1, q * 1.1), 1)), 5.5, 9 + q]); } }
    porteria(38, 168, 194, 68, hit); for (const b of B) balonP(...b); const a = back(lt * 4); g.save(); g.translate(135, 107); g.scale(a, a); RO(-48, -17, 96, 34, C.ink); TXT('¿ GOLES ?', 0, 1, C.yellow, 15); g.restore(); return 1.03 + .04 * qd(lt, dur); },
  setenta(lt, dur, t) { estadioN(t); porteria(24, 156, 222, 82); const T = dur * .62; let n = 0;
    for (let i = 0; i < 71; i++) { const t0 = .15 + i / 71 * T, k = (lt - t0) / .5; if (k < 0) continue; if (k > .5) n++; const r = Math.floor(i / 19), ofs = r % 2 ? 5 : 0, j = (i * 7) % 19, x = Math.min(228, 43 + j * 10 + ofs), y = 233 - r * 9; const yy = lerp(-10, y, caeY(k, 1)); balonP(x, yy, 5, k < 1 ? k * 6 + i : i, k > .48 && k < .56 ? 1 : 0); }
    const z = 1 + .16 * Math.max(0, 1 - Math.abs(lt - T - .6) * 4); g.save(); g.translate(135, 104); g.scale(z, z); RO(-60, -20, 120, 40, C.ink); TXT(n + ' GOLES', 0, 1, n === 71 ? C.yellow : C.white, 19); g.restore(); confeti(lt - T - .6, 40, 135, 170, 4); CARTEL('EN 18 PARTIDOS', C.navy, lt * 4); return [1.03 + .05 * qd(lt, dur), 135 + (n > 0 && n < 71 ? Math.sin(t * 60) * .8 : 0), 200]; },
  cuatro(lt, dur, t) { estadioN(t); RO(35, 118, 200, 104, '#181425'); R(35, 118, 200, 4, '#5a6988'); for (let y = 126; y < 220; y += 4) R(37, y, 196, 1, '#262b44');
    const pop = (s, x, y, t0, px, c) => { const a = muelle((lt - t0) / .7); if (a > 0) { g.save(); g.translate(x, y); g.scale(a, a); TXT(s, 0, 0, c, px, '#181425'); g.restore(); } }; pop('71', 90, 148, .05, 24, C.white); pop('÷', 135, 148, .25, 20, C.cyan); pop('18', 180, 148, .4, 24, C.white); pop('= 3,9', 135, 192, .75, 34, C.yellow);
    for (let i = 0; i < 4; i++) { const k = (lt - .35 - i * .16) / .8, y = lerp(60, 272, caeY(k)); if (k > 0) { sombra(78 + i * 38, 283, 12 * clamp(k * 2, .2, 1)); balonP(78 + i * 38, y, 11, i + Math.min(1, k) * 4, Math.abs(k - .5) < .05 ? 1 : 0); } } CARTEL('CASI 4 POR PARTIDO', C.plum, lt * 4); return 1.02 + .05 * qd(lt, dur); },
  raphinha(lt, dur, t) { estadioN(t); const H = dur / 2, n = lt < H ? 0 : 1, q = lt - n * H, L = n ? -1 : 1, bx = 135 - L * 4, by = 300, tx = 135 + L * 62, ty = 182 + n * 5, T1 = .5, T2 = .78, T3 = T2 + .42;   // carrera, armado, impacto y gol
    const en = clamp((q - T2) / (T3 - T2), 0, 1), gol = q > T3, dq = q - T3, hit = gol ? [tx, ty, Math.exp(-dq * 4) * Math.cos(dq * 10) * 1.3] : null; porteria(34, 166, 202, 70, hit);
    // portero: espera, y se tira tarde
    const dv = back(clamp((q - T2 - .12) / .4, 0, 1), 1); { const px = 135 + L * dv * 44, py = 238 - Math.sin(Math.min(1, dv) * 2.2) * 26; g.save(); g.translate(px, py); g.scale(.92, .92); g.rotate(L * dv * 1.05); figura(q < T2 ? { ...P_BAJA, c: [Math.sin(t * 7) * 2, 4], mi: [-15, -26], md: [15, -26] } : mezcla(P_BAJA, { c: [0, -2], l: 0, h: 0, mi: [-8, -57], md: [8, -57], pi: [-6, 3], pd: [7, -2] }, clamp(dv, 0, 1)), { ropa: '#63c74d', pierna: C.dgreen, pelo: C.umber, manga: .8, can: gol ? 1 : 0 }); g.restore(); }
    const bola = () => { if (q < T2) balonP(bx, by, 9, 0); else if (!gol) { for (let i = 4; i > 0; i--) { const e = clamp(en - i * .07, 0, 1); g.globalAlpha = .16 * (5 - i); O(lerp(bx, tx, e), lerp(by, ty, e) - Math.sin(e * 3.14) * 22, lerp(9, 5, e), lerp(9, 5, e), C.white); g.globalAlpha = 1; } balonP(lerp(bx, tx, en), lerp(by, ty, en) - Math.sin(en * 3.14) * 22, lerp(9, 5, en), en * 14, en < .12 ? -1 : 0); } else balonP(tx, lerp(ty, 230, caeY(Math.min(1, dq * 1.5), 1)), 5, 14 + dq * 2); };
    let pose, x = bx - L * 14; if (q < T1) { pose = corre(q * 11); x = lerp(bx - L * 62, bx - L * 14, ss(q / T1)); } else if (q < T2) pose = mezcla(corre(T1 * 11), P_ARMA, back((q - T1) / (T2 - T1 - .06), 1)); else if (!gol) pose = mezcla(P_ARMA, P_CHUTE, back((q - T2 + .06) / .16, 1.2)); else pose = mezcla(P_CHUTE, festeja(dq * 2.4 + .1), clamp(dq * 6, 0, 1));
    if (q >= T2) bola(); jugadorR(x, 308, 0, 1.45, '11', { pose, lado: L }); if (q < T2) bola(); if (q > T2 && q < T2 + .12) CHISPA(bx, by, (q - T2) / .12, t, [C.white, C.lime]);
    if (gol) { confeti(dq, 30, tx, ty, 7 + n); const a = muelle(dq * 1.6); g.save(); g.translate(135, 136); g.rotate(-.06); g.scale(a, a); TXT('¡GOL!', 0, 0, C.yellow, 32); g.restore(); }
    const m = n + (gol ? 1 : 0); RO(16, 80, 66, 26, C.ink); TXT(m + (m === 1 ? ' GOL' : ' GOLES'), 49, 94, C.white, 11); RO(202, 80, 50, 26, C.ink); TXT(n ? "MIN 5" : "MIN 1", 227, 94, C.yellow, 11);
    CARTEL('EN 5 MINUTOS', C.crimson, lt * 4); const sh = gol ? Math.exp(-dq * 7) * 4 : 0; return [1.04 + .06 * ss(en), 135 + Math.sin(t * 80) * sh, 205 + Math.cos(t * 70) * sh]; },
  ocho(lt, dur, t) { estadioN(t); const bar = (x, pts, col, col2, lab, t0) => { const e = muelle((lt - t0) / 1.1), h = Math.max(1, pts * 2.4 * e); sombra(x + 28, 282, 34); RO(x, 262 - h, 56, h, col); for (let i = 0; i < 3; i++) R(x + 8 + i * 18, 262 - h, 6, h, col2); R(x, 262 - h, 56, 3, 'rgba(255,255,255,.5)'); R(x + 53, 262 - h, 3, h, 'rgba(24,20,37,.3)'); TXT(String(Math.round(pts * clamp((lt - t0) / .55, 0, 1))), x + 28, 250 - h, C.white, 18); RO(x, 266, 56, 14, C.ink); TXT(lab, x + 28, 273, C.white, 9); };
    bar(55, 51, '#a22633', '#124e89', 'BARÇA', .05); bar(160, 43, '#c0cbdc', '#ffffff', 'MADRID', .2);
    const a = muelle((lt - .75) / .8); if (a > 0) { for (let x = 114; x < 170; x += 6) R(x, 139, 3, 2, C.yellow); g.save(); g.translate(188, 112); g.scale(a, a); RO(-30, -15, 60, 30, '#fee761'); R(-30, -15, 60, 3, C.white); TXT('+8', 0, 1, '#a22633', 22, '#fee761'); g.restore(); } CARTEL('PUNTOS', C.navy, lt * 4); return 1.02 + .04 * qd(lt, dur); },
  navidad(lt, dur, t) { estadioN(t, 1); casillas(t, 1); jugadorR(135, 314, lt * 5, 1.15, '', { brazos: 1, gorro: Math.sin(t * 10) * 3 }); return 1.05 - .03 * qd(lt, dur); },
});
// —— el baile de 1518, con vecinos en las ventanas, luna que cruza el cielo y músicos que tocan de verdad ——
function curioso(x, y, k, t, sem) { RO(x - 11, y - 13, 22, 24, '#feae34'); brillo(x, y, 24, '#feae34', .35); if (k > 0) { g.save(); g.beginPath(); g.rect(x - 11, y - 13, 22, 24); g.clip(); const yy = y + 16 - back(k) * 14; O(x + Math.sin(t * 2 + sem) * 2, yy, 7, 7, C.skin, C.ink); O(x + Math.sin(t * 2 + sem) * 2, yy - 5, 7, 3, C.dbrown); const m = x < 135 ? 1 : -1; R(x - 3 + m, yy - 1, 2, 3, C.ink); R(x + 2 + m, yy - 1, 2, 3, C.ink); O(x + m, yy + 4, 1.6, 2, C.dbrown); g.restore(); } R(x - 13, y + 11, 26, 3, C.dbrown); }
const ROPAS = ['#a22633', '#124e89', '#3e8948', '#68386c', '#b86f50', '#feae34', '#5a6988'];
function musica(x, y, lt, n = 5) { for (let i = 0; i < n; i++) { const ph = (lt * .55 + i / n) % 1; g.globalAlpha = Math.min(1, (1 - ph) * 2); NOTA(x + Math.sin(ph * 7 + i * 2) * 12 + (i - n / 2) * 6, y - ph * 70, i % 2 ? C.yellow : C.cyan); g.globalAlpha = 1; } }
Object.assign(BAILE, {
  idle(t) { estrasburgo(t); bailarin(135, 306, t * 7, 1.9, '#a22633', { mujer: 1 }); },
  empieza(lt, dur, t) { const u = lt / dur; estrasburgo(t); curioso(26, 236, clamp((lt - 1.1) * 3, 0, 1), t, 1); curioso(247, 232, clamp((lt - 1.7) * 3, 0, 1), t, 2);
    const T0 = .55; bailarin(135, 308, (lt - T0) * 7.4, 1.75, '#a22633', { mujer: 1, pose: lt < T0 ? mezcla(P_PIE, P_BAJA, ss(lt / T0)) : null }); if (lt > T0) { musica(92, 262, lt, 3); musica(182, 262, lt + .3, 3); } CARTEL('JULIO DE 1518', C.crimson, (lt - .2) * 4); return [1.02 + .08 * qd(lt, dur), 135, 232]; },
  noparaba(lt, dur, t) { const u = lt / dur; estrasburgo(t); curioso(26, 236, 1, t, 1); curioso(247, 232, 1, t, 2); bailarin(135, 308, (lt + 4.4) * 9, 1.95, '#a22633', { mujer: 1, can: .15 + u * .5 }); const d = 1 + Math.floor(lt / dur * 4), k = (lt / dur * 4) % 1, a = back(k * 3); g.save(); g.translate(135, 100); g.scale(a, a); RO(-40, -16, 80, 32, '#ead4aa'); R(-40, -16, 80, 7, '#a22633'); TXT('DÍA ' + d, 0, 4, '#3e2731', 15, '#ead4aa'); g.restore(); return [1.1 + .06 * u, 135, 210]; },
  contagio(lt, dur, t) { const u = lt / dur; estrasburgo(t, .6); const N = 40, P = []; for (let i = 0; i < N; i++) { const r = i % 4, j = i / 4 | 0; P.push([252 + r * 18, 14 + j * 27 + (r % 2) * 13 + (hsh(i, 1, 6) - .5) * 8, i]); } P.sort((a, b) => a[0] - b[0]);
    for (const [y, x, i] of P) { const d = Math.abs(x - 135) / 135, k = clamp((u - .02 - d * .5 - hsh(i, 4, 6) * .12) * 7, 0, 1); if (k <= 0) continue; const s = .78 + (y - 252) / 54 * .42; bailarin(x, y + (1 - back(k)) * -14, t * (6.5 + hsh(i, 3, 6) * 2) + i * 1.7, s * Math.max(.1, back(k)), ROPAS[i * 3 % 7], { mujer: i % 2, pelo: [C.dbrown, C.umber, C.tan][i % 3] }); }
    const c = Math.round(lerp(1, 400, ss(clamp(u * 1.2, 0, 1)))), z = 1 + (c === 400 ? .18 * Math.max(0, 1 - (u - .83) * 9) : 0); g.save(); g.translate(135, 104); g.scale(z, z); RO(-46, -17, 92, 34, C.ink); TXT(String(c), 0, 1, C.yellow, 25); g.restore(); CARTEL('UN MES DESPUÉS', C.plum, lt * 4); return [1.12 - .09 * qd(lt, dur), 135, 206]; },
  miedo(lt, dur, t) { const u = lt / dur; GRAD(0, 250, ['#181425', '#262b44', '#68386c']);
    // trigo seco que cabecea (el hambre)
    R(0, 250, PW, 230, '#733e39'); for (let y = 262; y < 480; y += 14) R(0, y, PW, 2, '#5a2e2a'); for (let i = 0; i < 40; i++) { const x = i * 7 + 2, h = 22 + hsh(i, 1, 3) * 20, w = Math.sin(t * 1.6 + i * .35) * 5, y = 262 + (i % 3) * 10; LN([[x, y], [x + w * .3, y - h * .6], [x + w, y - h]], '#b86f50', 2); O(x + w, y - h, 2.5, 5, '#e4a672', '#733e39'); }
    // el miedo salta de una cara a otra: cada una lo ve venir, se encoge y abre la boca
    const cab = [[46, 172], [135, 156], [224, 172]], T = [2.75, 3.35, 3.95]; cab.forEach(([x, y], i) => { const a = clamp((lt - T[i]) / .35, 0, 1), m = muelle((lt - T[i]) / .9), sh = a > 0 ? Math.sin(t * 42 + i) * 1.4 : 0, sq = a > 0 && a < 1 ? Math.sin(a * 3.14) * .16 : 0;
      g.save(); g.translate(x + sh, y); g.scale(1 + sq, 1 - sq); POLY([[-41, 74], [-36, 46], [-24, 37], [24, 37], [36, 46], [41, 74]], ['#3e8948', '#a22633', '#124e89'][i], C.ink); RO(-8, 24, 16, 16, C.skin2); O(0, 4, 21, 28, a > .5 ? '#ead4aa' : C.skin, C.ink); O(-4, -4, 13, 15, a > .5 ? '#fff0d8' : '#f0c8a8');
      if (i === 1) { O(0, -20, 24, 13, C.white, C.ink); RO(-21, -17, 42, 6, C.white); } else { O(0, -21, 21, 10, C.dbrown, C.ink); if (a > .3) for (let q = -2; q <= 2; q++) LN([[q * 8, -28], [q * 10, -28 - 11 * m]], C.dbrown, 3); }
      const o = lerp(4, 8, m), mi = a > 0 ? 0 : clamp(lt - T[i] + 1, 0, 1) * (i ? -3 : 0), gu = (t + i * .7) % 2.6 < .1 && !a; for (const d of [-8, 8]) { if (gu) R(d - 4, 1, 8, 2, C.ink); else { O(d, 1, o, o + 1, C.white, C.ink); O(d + mi, 1, a > .5 ? 2 : 3, a > .5 ? 2 : 3, C.ink); } LN([[d - 6, -8 - 4 * m + (d < 0 ? 3 : 0)], [d + 6, -8 - 4 * m + (d < 0 ? 0 : 3)]], C.umber, 2); }
      O(0, 18, lerp(5, 7, m), lerp(1.5, 8, m), a > 0 ? '#733e39' : C.dbrown, C.ink); if (a > .5) { O(0, 22, 4, 3, C.pink); O(20, -4 + ((t * 20) % 16), 2, 3, C.cyan); O(-21, -8 + ((t * 20 + 8) % 16), 2, 3, C.cyan); } g.restore();
      const pr = i ? cab[i - 1] : [-20, 120], k = (lt - T[i] + .38) / .38; if (k > 0 && k < 1) for (let q = 0; q < 6; q++) { const e = clamp(k - q * .05, 0, 1); O(lerp(pr[0], x, e), lerp(pr[1] - 20, y - 20, e) - Math.sin(e * 3.14) * 46, 9 - q * 1.3, 9 - q * 1.3, q ? '#68386c' : '#b55088', C.ink); } });
    CARTEL(lt > 4.35 ? 'AÑOS DE HAMBRE' : lt > 2.75 ? 'MIEDO CONTAGIOSO' : 'NO ERA MAGIA', lt > 4.35 ? '#b86f50' : C.crimson, lt > 4.35 ? (lt - 4.35) * 5 : lt > 2.75 ? (lt - 2.75) * 5 : lt * 4); return [1.02 + .08 * qd(lt, dur), 135, 185]; },
  escenario(lt, dur, t) { estrasburgo(t, 1); const kb = clamp((lt - .1) / .7, 0, 1), ty = lerp(130, 270, caeY(kb, 1)) + 0, T1 = .75, bote = Math.exp(-Math.max(0, lt - .45) * 5) * (lt > .45 ? 1 : 0);
    // el médico llega y ordena con el brazo
    const or = lt > 1.2 ? Math.sin((lt - 1.2) * 11) * 5 : 0; bailarin(lerp(-20, 40, back(lt * 2, 1)), 306, 1, 1.4, '#3a4466', { chistera: 1, pose: { ...P_PIE, l: .08, mi: [-10, -18], md: lt > 1 ? [20, -40 + or] : [11, -20], c: [0, Math.abs(or) * .2] } });
    for (let x = 82; x < 262; x += 34) RO(x, ty + 14, 6, Math.max(2, 296 - ty), '#733e39'); RO(66, ty, 198, 14, '#b86f50'); R(66, ty, 198, 3, '#e4a672'); for (let x = 84; x < 262; x += 26) R(x, ty + 3, 1, 11, '#733e39'); if (bote > .05 && lt < 1.2) for (let i = 0; i < 12; i++) { const d = i % 2 ? 1 : -1; O(160 + d * (60 + (1 - bote) * 60 + i * 3), 300 - (1 - bote) * 12, 5 * bote, 4 * bote, '#c0cbdc'); }
    const f = lt - T1; if (f > 0) for (let i = 0; i < 3; i++) { const k = clamp((f - i * .12) * 4, 0, 1); if (k > 0) bailarin(88 + i * 36, ty - (1 - caeY(k, 1)) * 60, t * 8 + i * 2.6, 1.4, ['#a22633', '#68386c', '#feae34'][i], { mujer: (i + 1) % 2, can: .25 }); }
    // tambor: cada baqueta golpea a contratiempo y el parche se hunde
    const kt = clamp((f - .5) * 4, 0, 1); if (kt > 0) { const b1 = Math.max(0, Math.sin(t * 13)), b2 = Math.max(0, -Math.sin(t * 13)), yy = ty - (1 - caeY(kt, 1)) * 60; bailarin(196, yy, 1, 1.35, '#124e89', { pose: { ...P_PIE, c: [0, b1 + b2], h: Math.sin(t * 13) * .25, mi: [-7, -31 + b1 * 9], md: [8, -31 + b2 * 9] } }); RO(184, yy - 44, 25, 17, '#e43b44'); R(184, yy - 44, 25, 3, '#ead4aa'); R(184, yy - 30, 25, 3, '#feae34'); for (const [d, b] of [[-1, b1], [1, b2]]) { LN([[196 + d * 10, yy - 54 + b * 11], [196 + d * 4, yy - 53 + b * 8]], C.ink, 3); if (b > .92) CHISPA(196 + d * 5, yy - 45, .1, t); }
      // flauta
      bailarin(238, yy, 1, 1.35, '#3e8948', { pose: { ...P_PIE, l: Math.sin(t * 4) * .14, h: Math.sin(t * 4 - .6) * .3, c: [Math.sin(t * 4) * 2, 1], mi: [-15, -35 + Math.sin(t * 15)], md: [-7, -34 - Math.sin(t * 15)] }, codoD: -1 }); LN([[212 + Math.sin(t * 4) * 5, yy - 58], [237 + Math.sin(t * 4) * 5, yy - 62]], C.ink, 5); LN([[212 + Math.sin(t * 4) * 5, yy - 58], [237 + Math.sin(t * 4) * 5, yy - 62]], '#e4a672', 3); musica(212, ty - 88, lt, 5); }
    CARTEL('¡A BAILAR MÁS!', C.navy, lt * 4); return [1.02 + .07 * qd(lt, dur), 135, 222]; },
  caen(lt, dur, t) { const u = lt / dur; estrasburgo(t, .3); const X = [34, 236, 96, 176, 62, 208, 135]; X.forEach((x, i) => { const c = clamp((lt - .1 - i * .2) / .75, 0, 1), y = 284 + (i % 3) * 12; bailarin(x, y, t * 3.4 + i * 2, 1.35, ROPAS[i], { mujer: i % 2 === 0, can: .85, cae: c, lado: x < 135 ? 1 : -1 }); const p = lt - .1 - i * .2 - .5; if (p > 0 && p < .5) for (let q = 0; q < 6; q++) O(x + (q - 2.5) * (8 + p * 50), y - 2 - p * 14, 5 * (1 - p * 2), 4 * (1 - p * 2), '#c0cbdc'); });
    g.globalAlpha = .45 * ss(clamp(u * 1.4, 0, 1)); R(0, 0, PW, PH, '#181425'); g.globalAlpha = 1; CARTEL('AGOTADOS', '#3a4466', lt * 4); return [1.1 - .06 * qd(lt, dur), 135, 236]; },
  vuelve(lt, dur, t) { const T0 = .75; estrasburgo(t); curioso(26, 236, clamp((lt - 1) * 3, 0, 1), t, 1); curioso(247, 232, clamp((lt - 1.4) * 3, 0, 1), t, 2); bailarin(135, 308, (lt - T0) * 7.4, 1.75, '#a22633', { mujer: 1, pose: lt < T0 ? mezcla(P_PIE, P_BAJA, ss(lt / T0)) : null }); if (lt > T0) { musica(92, 262, lt, 3); musica(182, 262, lt + .3, 3); } return [1.12 - .1 * qd(lt, dur), 135, 232]; },
});
// —— el reintegro: papel con peso, bola que bota y monedas con gravedad ——
function monedaG(x, y, a, s = 1) { const w = Math.abs(Math.cos(a)); O(x, y, 8 * s * Math.max(.22, w), 8 * s, '#feae34', C.ink); if (w > .35) { O(x, y, 5.5 * s * w, 5.5 * s, '#fee761'); R(x - 1.5 * w, y - 3 * s, 3 * w, 6 * s, '#be4a2f'); } else R(x - 1, y - 5 * s, 1, 10 * s, C.yellow); }
const fuente = (lt, n, x, y, sem) => { for (let i = 0; i < n; i++) { const q = lt - i * .07; if (q < 0) continue; const vx = (hsh(i, sem, 1) - .5) * 170, vy = -150 - hsh(i, sem, 2) * 90, Y = y + vy * q + 210 * q * q; if (Y < 470) monedaG(x + vx * q, Y, q * 9 + i, .8 + hsh(i, sem, 3) * .35); } };
const placa = (s, x, y, k) => { const a = muelle(k); if (a <= 0) return; g.save(); g.translate(x, y); g.rotate(-.05); g.scale(a, a); RO(-40, -16, 80, 32, '#63c74d'); R(-40, -16, 80, 4, '#ead4aa'); R(-40, 12, 80, 4, '#3e8948'); TXT(s, 0, 0, C.white, 19, '#265c42'); g.restore(); };
const gordoB = (t, lit = 1) => { bola(PW / 2, 112, 42, '????8', lit ? [4] : [], t); TXT('EL', 46, 104, C.yellow, 12); TXT('GORDO', 46, 118, C.yellow, 12); };
const caja5 = (d, i) => [d.x0 + i * (d.cw + 2) + d.cw / 2, d.cy + d.ch / 2];
Object.assign(DECIMO, {
  mira(lt, dur, t) { salon(t); const e = muelle(lt / 1.1), y = lerp(204, 184, e) + Math.sin(t * 2.2) * 1.5, r = Math.sin(t * 1.7) * .012 + (1 - e) * .05, on = lt > .4, d = decimo(35, y, 200, NUM, { lit: on ? [4] : [], t, rot: r }); sujeta(35, y, 200, 100); const [cx, cy] = caja5(d, 4);
    if (on) { const a = muelle((lt - .4) / .8); g.save(); g.translate(cx, cy); g.scale(.5 + a * .65, .5 + a * .65); RO(-13, -17, 26, 34, '#fee761'); R(-13, -17, 26, 3, C.white); TXT('8', 0, 1, C.ink, 27, '#feae34'); g.restore(); aro(cx, cy, 30 + Math.sin(t * 6) * 1.5, clamp((lt - .5) * 3, 0, 1), t); } const k = ss(clamp(lt / dur, 0, 1)); return [1 + .13 * k, lerp(135, cx, k * .4), 206]; },
  cajon(lt, dur, t) { salon(t); const o = back(clamp((lt - .1) / .45, 0, 1), 1.5), dy = o * 20, k = clamp((lt - .5) / .75, 0, 1), y = 246 - back(k, 1.5) * 62;
    RO(24, 226, 222, 72, '#b86f50'); R(24, 226, 222, 4, '#e4a672'); RO(36, 236, 198, 48, '#3e2731');
    if (k > 0) { g.save(); g.beginPath(); g.rect(0, 0, PW, k > .55 ? PH : 240 + dy); g.clip(); decimo(35, y, 200, NUM, { t, rot: Math.sin(k * 9) * (1 - k) * .16 }); g.restore(); }
    if (k < .55) { RO(34, 240 + dy, 202, 42, '#d77643'); R(34, 240 + dy, 202, 3, '#e4a672'); R(34, 278 + dy, 202, 4, '#be4a2f'); RO(118, 256 + dy, 34, 7, '#feae34'); R(118, 256 + dy, 34, 2, '#fee761'); const h = clamp(lt / .3, 0, 1); manoTira(lerp(290, 132, ss(h)) + ss(clamp((lt - .55) / .25, 0, 1)) * 170, 259 + dy); }
    if (k > .55) sujeta(35, y + (1 - clamp((k - .55) * 5, 0, 1)) * 120, 200, 100); if (k > .3 && k < .8) for (let i = 0; i < 10; i++) { const q = (k - .3) * 2; R(135 + (i - 4.5) * (12 + q * 14), 238 - Math.sin(q * 3) * 26 - i % 3 * 8, 3, 3, i % 2 ? C.yellow : C.white); } return [1.02 + .06 * qd(lt, dur), 135, 206]; },
});
Object.assign(SORTEO, {
  gordo(lt, dur, t) { salaSorteo(t); const kb = clamp((lt - .55) / .5, 0, 1), sale = ss(kb); if (kb < 1) { g.globalAlpha = 1 - sale; bombo(135, 162, 78, t, 2.6 - lt * 2); g.globalAlpha = 1; }
    // la bola cae del bombo, bota en el suelo y salta hacia la cámara
    const f = clamp((lt - .35) / .35, 0, 1), s = clamp((lt - .7) / .55, 0, 1); if (lt > .35) { const y = s > 0 ? lerp(286, 112, back(s, 1.6)) : lerp(236, 286, f * f), r = s > 0 ? lerp(12, 42, back(s, 1.6)) : 12, q = lt > .66 && lt < .78 ? .3 : 0; if (s < 1) sombra(135, 298, 16 * (1 - s) + 3); g.save(); g.translate(135, y); g.scale(1 + q, 1 - q); g.rotate((1 - Math.min(1, s)) * 6); bola(0, 0, r, '????8', lt > 1.5 ? [4] : [], t); g.restore(); if (s >= 1) { TXT('EL', 46, 104, C.yellow, 12); TXT('GORDO', 46, 118, C.yellow, 12); } }
    const e = muelle((lt - 1) / .9); if (e > 0) { const y = lerp(330, 196, e), d = decimo(35, y, 200, NUM, { lit: lt > 1.9 ? [4] : [], t }), [cx] = caja5(d, 4); rayo(135 + 28, 136, cx, d.cy, t, clamp((lt - 1.75) * 6, 0, 1)); if (lt > 1.9 && lt < 2.3) CHISPA(cx, d.cy + 14, (lt - 1.9) / .4, t); }
    CARTEL('ÚLTIMA CIFRA', C.navy, (lt - .3) * 4); const sh = lt > 1.9 ? Math.exp(-(lt - 1.9) * 9) * 3 : 0; return [1 + .05 * qd(lt, dur), 135 + Math.sin(t * 80) * sh, 200]; },
  reintegro(lt, dur, t) { salaSorteo(t); gordoB(t); const gz = 1 + .07 * Math.exp(-Math.max(0, lt - .9) * 5) * Math.sin(Math.max(0, lt - .9) * 24), y = 196 + Math.sin(t * 2) * 1.5; g.save(); g.translate(135, y + 50); g.scale(gz, gz); g.translate(-135, -y - 50); const d = decimo(35, y, 200, NUM, { lit: [4], verde: 1, t }); g.restore(); const [cx, cy] = caja5(d, 4); if (lt < .9) rayo(163, 136, cx, d.cy, t, 1); if (lt > .9) { if (lt < 1.3) CHISPA(cx, cy, (lt - .9) / .4, t); fuente(lt - .9, 26, cx, cy, 5); } placa('+20 €', 212, 178, (lt - 1.7) / .9); CARTEL('REINTEGRO', C.dgreen, (lt - (lt > 2.8 ? 2.8 : 0)) * 4); return [1.02 + .06 * qd(lt, dur), 140, 208]; },
  unodiez(lt, dur, t) { salaSorteo(t); bola(135, 98, 30, '????8', [4], t); const T = 1.15; for (let i = 0; i < 10; i++) { const x = 42 + (i % 5) * 47, y = 178 + (i / 5 | 0) * 74, a = back((lt - i * .035) / .3, 2.2); if (lt < i * .035) continue; const es = i === 8, fin = lt > T, p = Math.floor((lt - .3) * 13), scan = !fin && lt > .35 && (p * 3) % 10 === i, q = es && fin ? muelle((lt - T) / .7) : 0, cae = !es && fin ? ss(clamp((lt - T - i * .02) * 4, 0, 1)) : 0;
      g.save(); g.translate(x, y - q * 5 - (scan ? 4 : 0) + cae * 5); g.rotate(cae * (hsh(i, 1, 1) - .5) * .22); const z = a * (1 + q * .2 - cae * .08); g.scale(z, z); R(-17, -26, 40, 60, 'rgba(24,20,37,.45)'); const b = es && fin ? '#63c74d' : cae > .5 ? '#5a6988' : scan ? '#fee761' : '#ead4aa'; RO(-20, -30, 40, 60, b); R(-20, -30, 40, 3, cae > .5 ? '#8b9bb4' : C.white); R(-20, -30, 9, 60, es && fin ? '#265c42' : cae > .5 ? '#3a4466' : '#3e8948'); TXT(String(i), 5, 2, es && fin ? C.white : cae > .5 ? '#262b44' : C.ink, 27, es && fin ? '#265c42' : b); g.restore(); }
    if (lt > T) { aro(42 + 3 * 47, 247, 40, 1, t); confeti(lt - T, 26, 183, 240, 3); } CARTEL(lt > T ? '1 DE CADA 10' : '¿CUÁL SALE?', C.plum, lt > T ? (lt - T) * 5 : lt * 4); return [1.01 + .03 * qd(lt, dur), 135, 200]; },
  dosultimas(lt, dur, t) { salaSorteo(t); const T0 = [1.75, 2.45, 3.1]; [['???28', '1.º'], ['???51', '2.º'], ['???06', '3.º']].forEach(([s, e], i) => { const k = (lt - T0[i]) / .6; if (k <= 0) return; const y = lerp(-40, 116, caeY(k)), q = Math.abs(k - .5) < .06 ? .22 : 0; g.save(); g.translate(48 + i * 87, y); g.scale(1 + q, 1 - q); g.rotate((1 - Math.min(1, k)) * (i - 1.2)); bola(0, 0, 34, s, lt > 3.7 && i === 0 ? [3, 4] : [], t); g.restore(); if (k > .8) TXT(e, 48 + i * 87, 162, C.yellow, 12); });
    const e = lt > .1, y = 200, d = decimo(35, y, 200, NUM, { lit: e ? [3, 4] : [], verde: lt > 4 ? 1 : 0, t }); const [a0, cy] = caja5(d, 3), [a1] = caja5(d, 4); if (lt < 1.7) aro((a0 + a1) / 2, cy, 34, clamp(lt * 1.6, 0, 1), t); if (lt > 3.7) rayo(60, 142, (a0 + a1) / 2, d.cy, t, clamp((lt - 3.7) * 7, 0, 1)); if (lt > 4) fuente(lt - 4, 26, (a0 + a1) / 2, cy, 9); placa('+100 €', 205, 182, (lt - 4.3) / .8); TXT('EJEMPLO', 40, 178, '#e4a672', 8); CARTEL('DOS ÚLTIMAS', C.navy, lt * 4); return [1 + .05 * qd(lt, dur), 135, 205]; },
});

// —— escenarios a escala y con suelo en perspectiva ——
const PISO = (y0, y1, filas, dib) => { for (let i = 0; i < filas; i++) { const a = (i / filas) ** 1.9, b = ((i + 1) / filas) ** 1.9; dib(i, y0 + a * (y1 - y0), y0 + b * (y1 - y0)); } };
const FUGA = (x, y, y0, y1, ab = 3.2) => 135 + (x - 135) * lerp(1, ab, (y - y0) / (y1 - y0));   // x en el horizonte → x a la altura y
estrasburgo = function (t, luz = 0) {
  GRAD(0, 250, ['#181425', '#262b44', '#3a4466']); brillo(214, 60, 60, '#fee761', .2); O(214, 60, 15, 15, '#fee761'); O(209, 56, 4, 4, '#ead4aa'); O(218, 65, 3, 3, '#ead4aa');
  for (let i = 0; i < 30; i++) R(hsh(i, 2, 1) * PW, hsh(i, 3, 1) * 110, 1, 1, Math.sin(t * 2 + i) > 0 ? C.white : '#8b9bb4');
  for (let i = 0; i < 3; i++) { const x = (t * 3 + i * 120) % 360 - 60; for (const [a, w] of [[0, 30], [14, 22], [-14, 18]]) O(x + a, 92 + i * 11, w, 4, '#3a4466'); }
  // catedral: una sola torre calada
  RO(108, 96, 54, 160, '#3a4466', '#262b44'); RO(112, 58, 24, 60, '#3a4466', '#262b44'); POLY([[111, 58], [137, 58], [124, 2]], '#3a4466', '#262b44'); for (let y = 66; y < 220; y += 24) RO(120, y, 7, 14, luz ? '#feae34' : '#262b44', '#262b44'); O(148, 128, 9, 9, luz ? '#feae34' : '#5a6988', '#262b44'); LN([[139, 128], [157, 128]], '#262b44', 1); LN([[148, 119], [148, 137]], '#262b44', 1);
  // calle en fuga: fachadas laterales con entramado, más altas cuanto más cerca
  const casa = (xa, xb, ya, yb, sa, sb, col, osc, sem) => { const P = (u, v) => [lerp(xa, xb, u), lerp(lerp(ya, sa, v), lerp(yb, sb, v), u)], q = (u0, v0, u1, v1, c, o) => POLY([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], c, o);
    q(0, 0, 1, 1, col, C.ink); q(.7, 0, 1, 1, osc); const [ax, ay] = P(0, 0), [bx, by] = P(1, 0), m = P(.5, 0), al = Math.abs(xb - xa) * .62; POLY([[ax - 3, ay + 2], [bx + 3, by + 2], [m[0], m[1] - al]], '#733e39', C.ink); POLY([[ax - 3, ay + 2], [m[0], m[1] - al], [lerp(ax, m[0], .75), ay + 2]], '#b86f50'); { const [vx, vy] = [m[0], m[1] - al * .36]; RO(vx - 3, vy - 4, 7, 8, '#feae34'); }
    for (const v of [.02, .34, .66]) LN([P(0, v), P(1, v)], '#3e2731', 2); for (const u of [.02, .5, .98]) LN([P(u, 0), P(u, .66)], '#3e2731', 2); LN([P(0, .34), P(.5, .02)], '#3e2731', 1); LN([P(1, .34), P(.5, .02)], '#3e2731', 1);
    for (const v of [.1, .42]) for (const u of [.14, .62]) { const on = hsh(sem, v * 100 | 0, u * 100 | 0) > .35; q(u, v, u + .24, v + .17, on ? '#feae34' : '#193c3e', C.ink); LN([P(u + .12, v), P(u + .12, v + .17)], C.ink, 1); if (on) { const [cx, cy] = P(u + .12, v + .08); brillo(cx, cy, 16, '#feae34', .3); } } q(.34, .72, .68, 1, '#733e39', C.ink); q(.38, .75, .5, 1, '#b86f50'); };
  casa(76, 108, 150, 162, 252, 250, '#e4a672', '#b86f50', 3); casa(196, 164, 146, 162, 252, 250, '#e8b796', '#c28569', 5); casa(26, 78, 124, 142, 260, 253, '#ead4aa', '#e4a672', 7); casa(246, 194, 122, 142, 260, 253, '#e4a672', '#b86f50', 9); casa(-46, 28, 92, 120, 276, 261, '#e8b796', '#c28569', 11); casa(316, 242, 90, 120, 276, 261, '#ead4aa', '#e4a672', 13);
  // empedrado en perspectiva
  POLY([[0, 270], [28, 260], [108, 250], [162, 250], [242, 260], [PW, 270], [PW, PH], [0, PH]], '#5a6988'); g.save(); g.beginPath(); [[0, 270], [28, 260], [108, 250], [162, 250], [242, 260], [PW, 270], [PW, PH], [0, PH]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.clip();
  PISO(250, PH, 17, (i, a, b) => { for (let k = -9; k < 10; k++) { const x0 = 135 + (k + (i % 2) * .5) * 14, x1 = x0 + 13, P = [[FUGA(x0, a, 250, PH), a], [FUGA(x1, a, 250, PH), a], [FUGA(x1, b, 250, PH), b - 1], [FUGA(x0, b, 250, PH), b - 1]]; POLY(P, hsh(k, i, 5) > .6 ? '#8b9bb4' : '#7484a0'); LN([P[0], P[1]], '#c0cbdc', 1); } }); g.restore();
  brillo(135, 296, 150, '#feae34', .12 + luz * .18); for (let y = 330; y < PH; y += 6) { g.globalAlpha = (y - 330) / 150 * .5; R(0, y, PW, 6, '#262b44'); } g.globalAlpha = 1;
};
curioso = function (x, y, k, t, sem) { const m = x < 135 ? 1 : -1, y0 = 190; x = x < 135 ? 11 : 259; RO(x - 10, y0 - 14, 20, 26, '#feae34'); brillo(x, y0, 26, '#feae34', .4); if (k > 0) { g.save(); g.beginPath(); g.rect(x - 10, y0 - 14, 20, 26); g.clip(); const yy = y0 + 22 - back(k) * 21; RO(x - 7, yy + 6, 14, 14, sem % 2 ? '#3e8948' : '#124e89'); O(x + m, yy, 5, 6, C.skin, C.ink); O(x + m, yy - 4, 5, 3, C.dbrown); R(x + m * 2 - 1, yy - 1, 1, 2, C.ink); R(x + m * 2 + 2, yy - 1, 1, 2, C.ink); g.restore(); } RO(x - 12, y0 + 12, 24, 3, C.dbrown); };
estadioN = function (t, nieve = 0) {
  GRAD(0, 130, ['#181425', '#262b44', '#3a4466']); for (const x of [30, 240]) { R(x - 2, 30, 4, 100, '#3a4466'); R(x - 2, 30, 1, 100, '#5a6988'); RO(x - 14, 20, 28, 14, '#c0cbdc'); for (let i = 0; i < 8; i++) O(x - 9 + (i % 4) * 6, 24 + (i >> 2) * 6, 2, 2, C.white); brillo(x, 28, 74, '#fee761', .28); POLY([[x - 10, 36], [x + 10, 36], [x + (x < 135 ? 90 : -40), 250], [x + (x < 135 ? 40 : -90), 250]], 'rgba(254,231,97,.05)'); }
  // gradas en cuña: filas que crecen hacia el campo
  for (let r = 0; r < 11; r++) { const a = (r / 11) ** 1.25, b = ((r + 1) / 11) ** 1.25, y = 116 + a * 118, h = (b - a) * 118, w = lerp(5.6, 9, a); R(0, y, PW, h + 1, r % 2 ? '#3a4466' : '#262b44'); for (let k = -1, x; (x = k * w + (r % 2) * w / 2) < PW + w; k++) { const c = hsh(k, r, 3), sal = Math.max(0, Math.sin(t * 5 + k * .22)) > .86 ? 1.5 : 0; O(x, y + h * .75 - sal, w * .38, h * .42, c > .66 ? '#124e89' : c > .33 ? '#a22633' : '#5a6988'); O(x, y + h * .28 - sal, w * .2, w * .22, C.skin2); if (hsh(k, r, Math.floor(t * 6)) > .988) brillo(x, y + 3, 8, C.white, .9); } }
  RO(0, 233, PW, 13, '#124e89'); R(0, 233, PW, 2, '#0099db'); for (let i = 0; i < 9; i++) R(((i * 34 - t * 12) % 306 + 306) % 306 - 20, 238, 20, 4, i % 2 ? C.yellow : C.white);
  // césped en fuga con área
  R(0, 247, PW, 233, '#3e8948'); for (let y = 249; y < PH; y++) for (let k = -7; k < 8; k++) if (k % 2) { const a = FUGA(135 + k * 26 - 13, y, 247, PH, 3), b = FUGA(135 + k * 26 + 13, y, 247, PH, 3); if (b < 0 || a > PW) continue; for (let x = Math.floor(a / 4) * 4 + (y & 1) * 2; x < b; x += 4) if (x >= a) R(x, y, 1, 1, '#63c74d'); } R(0, 247, PW, 2, C.white); const L = (x, y) => [FUGA(x, y, 247, PH, 3), y]; LN([L(56, 248), L(56, 282), L(214, 282), L(214, 248)], '#c0cbdc', 1); LN([L(14, 248), L(14, 352), L(256, 352), L(256, 248)], '#c0cbdc', 2); O(135, 318, 3, 1.5, C.white);
  
  if (nieve) for (let i = 0; i < 70; i++) { const z = .5 + hsh(i, 5, 8), y = (t * 26 * z + hsh(i, 1, 8) * 480) % 480; R(hsh(i, 2, 8) * PW + Math.sin(t * z + i) * 8, y, 1 + z * 1.6, 1 + z * 1.6, C.white); }
};
salaSorteo = function (t) {
  R(0, 0, PW, 300, '#a22633'); for (let k = 0; k < 14; k++) { const x = k * 20 + Math.sin(t * .8 + k) * 1.2; R(x, 0, 5, 300, '#68386c'); R(x + 5, 0, 3, 300, '#733e39'); R(x + 13, 0, 4, 300, '#be4a2f'); } brillo(135, 170, 190, '#feae34', .3); POLY([[95, 0], [175, 0], [268, 306], [2, 306]], 'rgba(254,231,97,.10)');
  for (let k = 0; k < 7; k++) { const x = k * 45; POLY([[x - 2, 0], [x + 47, 0], [x + 40, 22], [x + 22, 31], [x + 5, 22]], '#a22633', C.ink); LN([[x + 3, 21], [x + 22, 29], [x + 42, 21]], C.yellow, 2); }
  R(0, 300, PW, 180, '#b86f50'); R(0, 300, PW, 3, '#ead4aa'); for (let k = -8; k < 9; k++) LN([[135 + k * 20, 303], [FUGA(135 + k * 20, PH, 300, PH, 3.4), PH]], '#733e39', 1); PISO(303, PH, 7, (i, a) => R(0, a, PW, 1, '#8a4e3c')); brillo(135, 330, 130, '#fee761', .3); 
  for (let i = 0; i < 18; i++) { const ph = (t * .08 + hsh(i, 3, 7)) % 1; g.globalAlpha = .6; R(hsh(i, 4, 7) * PW, 300 - ph * 300, 2, 2, C.yellow); g.globalAlpha = 1; } TXT('+18 · JUEGA CON RESPONSABILIDAD', PW / 2, 462, '#ead4aa', 8);
};
// —— manos con volumen: se dibujan como unión de tramos gruesos (muñeca, palma, falanges) con un solo contorno ——
const masa = (T, col) => { for (const [a, b, w] of T) LN([a, b], C.ink, w + 2.4); for (const [a, b, w] of T) LN([a, b], col, w); };
function manga(a, b, w0, w1) { const an = Math.atan2(b[1] - a[1], b[0] - a[0]), n = [-Math.sin(an), Math.cos(an)], q = (p, w, k) => [p[0] + n[0] * w * k, p[1] + n[1] * w * k]; POLY([q(a, w0, -.5), q(b, w1, -.5), q(b, w1, .5), q(a, w0, .5)], '#124e89', C.ink); POLY([q(a, w0, .12), q(b, w1, .12), q(b, w1, .4), q(a, w0, .4)], '#0099db'); const c = [a[0] + Math.cos(an) * 9, a[1] + Math.sin(an) * 9]; POLY([q(a, w0 + 5, -.5), q(c, w0 + 6, -.5), q(c, w0 + 6, .5), q(a, w0 + 5, .5)], '#c0cbdc', C.ink); LN([q(a, w0, .1), q(a, w0, .42)], C.white, 2); }
// agarra el papel por las esquinas de abajo: dedos por detrás (asoman los nudillos), base del pulgar y pulgar por delante
sujeta = function (x, y, w, h) { for (const d of [-1, 1]) { g.save(); g.translate(d < 0 ? x : x + w, y + h); g.scale(d, 1);
  g.save(); g.beginPath(); g.rect(1, -70, 60, 140); g.clip(); masa([[[17, 14], [15, -6], 23], [[15, -6], [6, -25], 18], [[6, -25], [-14, -36], 15]], C.skin); LN([[25, 10], [23, -7], [14, -26]], C.skin2, 3); LN([[13, -8], [6, -22]], '#ead4aa', 3); LN([[17, -17], [10, -14]], C.skin2, 1); g.restore();
  manga([25, 43], [74, 230], 29, 46);
  const T = [[[23, 42], [17, 22], 27], [[16, 20], [7, 9], 29], [[5, 8], [-9, -4], 21], [[-9, -4], [-17, -17], 17]];
  g.globalAlpha = .28; for (const [a, b, t] of T.slice(2)) LN([[a[0] - 3, a[1] + 4], [b[0] - 3, b[1] + 4]], C.ink, t); g.globalAlpha = 1;
  masa(T, C.skin); // sombra por fuera y luz por dentro
  LN([[33, 40], [28, 22], [19, 6]], C.skin2, 4); LN([[14, 44], [6, 24], [-5, 11]], C.skin2, 2); LN([[-13, 1], [0, 13]], '#ead4aa', 0.1); LN([[0, -3], [9, 5]], '#ead4aa', 3); LN([[-10, -13], [-6, -6]], '#ead4aa', 2);
  LN([[-14, 1], [-9, 4]], C.skin2, 1); LN([[-12, -3], [-8, 0]], C.skin2, 1); LN([[14, 19], [6, 21]], C.skin2, 1);
  g.save(); g.translate(-18.5, -19); g.rotate(-.55); O(0, 0, 5.2, 6.8, C.skin2); O(0, 0, 4.2, 5.8, '#f6d0c0'); R(-2, -5, 3, 2, C.white); g.restore(); g.restore(); } };
// mano que tira del cajón: dorso, cuatro dedos doblados sobre el tirador y pulgar encima. (x, y) = tirador
function manoTira(x, y) { g.save(); g.translate(x, y); manga([68, -5], [300, 30], 28, 40); g.scale(1, -1);
  masa([[[66, 7], [48, 2], 24], [[46, 1], [33, 0], 31]], C.skin); LN([[62, 14], [48, 11], [36, 10]], '#ead4aa', 3); LN([[60, -4], [46, -11]], C.skin2, 3);
  for (let i = 3; i >= 0; i--) { const yy = -11 + i * 7.6, l = [2, 0, 0, 4][i]; masa([[[31, yy], [15 + l, yy - 2], 7.5], [[15 + l, yy - 2], [8 + l, yy + 4], 7]], i < 1 ? C.skin2 : C.skin); LN([[29, yy + 2], [16 + l, yy]], '#ead4aa', 1); O(32, yy, 2, 2.5, C.skin2); }
  masa([[[44, -11], [31, -20], 11], [[31, -20], [19, -17], 9]], C.skin); LN([[42, -9], [31, -17]], '#ead4aa', 2); O(19, -17, 3, 2.4, '#f6d0c0'); g.restore(); }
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
  if (trOK && lt < TD) transicion(TRANS[acc && acc.n] || TIPOS[(clave.length * 7 + clave.charCodeAt(clave.length - 1)) % TIPOS.length], clamp(lt / TD, 0, 1), RW, RH);
  if (!last) { last = document.createElement('canvas'); last.width = RW; last.height = RH; gl = last.getContext('2d'); }
  gl.globalCompositeOperation = 'copy'; gl.drawImage(out, 0, 0); gl.globalCompositeOperation = 'source-over';
  return out;
}
// TRANS3D —— transiciones 3D con perspectiva real (22/12, pedido del usuario): dos imágenes, la que se va (prev) y la que llega (out) ——
const TD = .62, SIN_TR = new Set(['dentro']), TIPOS = ['cubo', 'puertas', 'libro', 'losas', 'cuboV', 'panel'];
const TRANS = { duda: 'libro', gordo: 'puertas', reintegro: 'cuboV', unodiez: 'losas', dosultimas: 'cubo', cajon: 'panel', noparaba: 'cubo', contagio: 'puertas', miedo: 'losas', escenario: 'libro', caen: 'panel', vuelve: 'cuboI', cuantos: 'cubo', setenta: 'cuboV', cuatro: 'losas', raphinha: 'puertas', ocho: 'libro', navidad: 'panel', otra: 'cuboI' };
let ultClave = null, prev = null, gp = null, last = null, gl = null, trOK = false, tmp = null, gt = null;
// Dibuja la franja [u0, u1] de una imagen sobre un segmento 3D que va de a a b (a, b = [eje, z]); el otro eje queda recto. vert = gira sobre el eje horizontal.
// Coordenadas centradas en la pantalla; la cámara está a F de distancia; z > 0 se aleja. luz(u) = oscurecimiento 0-1.
function cara3d(img, a, b, u0, u1, RW, RH, luz, vert = false, o0 = 0, o1 = 1) {
  const F = RH * 1.05, W = vert ? RH : RW, H = vert ? RW : RH, N = Math.max(8, Math.ceil((u1 - u0) * W / 5)); let ant = null;
  for (let i = 0; i <= N; i++) { const k = i / N, e = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k), p = F / Math.max(F * .12, F + z), pt = [W / 2 + e * p, p];
    if (ant) { const x0 = Math.min(ant[0], pt[0]), x1 = Math.max(ant[0], pt[0]), q = (ant[1] + pt[1]) / 2, w = x1 - x0; if (w > .05 && x1 > 0 && x0 < W) { const su = lerp(u0, u1, (i - 1) / N) * W, sw = Math.max(1, (u1 - u0) * W / N), h0 = H / 2 + (o0 - .5) * H * q, hh = (o1 - o0) * H * q, d = luz ? clamp(luz(k), 0, 1) : 0;
        if (vert) { go.drawImage(img, o0 * H, Math.min(su, W - sw), (o1 - o0) * H, sw, h0, x0 - .6, hh, w + 1.2); if (d > .01) { go.fillStyle = `rgba(16,12,28,${d})`; go.fillRect(h0, x0, hh, w + .3); } }
        else { go.drawImage(img, Math.min(su, W - sw), o0 * H, sw, (o1 - o0) * H, x0 - .6, h0, w + 1.2, hh); if (d > .01) { go.fillStyle = `rgba(16,12,28,${d})`; go.fillRect(x0, h0, w + .3, hh); } } } }
    ant = pt; }
}
const suave = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
function transicion(tipo, k0, RW, RH) {
  if (!tmp) { tmp = document.createElement('canvas'); tmp.width = RW; tmp.height = RH; gt = tmp.getContext('2d'); }
  gt.globalCompositeOperation = 'copy'; gt.drawImage(out, 0, 0); const A = prev, B = tmp, k = suave(k0); go.imageSmoothingEnabled = true; go.imageSmoothingQuality = 'high';
  const fondo = () => { const gr = go.createRadialGradient(RW / 2, RH / 2, 0, RW / 2, RH / 2, RH * .65); gr.addColorStop(0, '#3a4466'); gr.addColorStop(1, '#0e0b18'); go.fillStyle = gr; go.fillRect(0, 0, RW, RH); };
  if (tipo === 'cubo' || tipo === 'cuboI' || tipo === 'cuboV') { // el mundo es un cubo que gira 90°, se aleja a mitad de giro y vuelve
    fondo(); const v = tipo === 'cuboV', L = v ? RH : RW, s = tipo === 'cuboI' ? -1 : 1, th = k * Math.PI / 2, lejos = Math.sin(k0 * Math.PI) * L * .3, P = (x, z) => [s * (x * Math.cos(th) + z * Math.sin(th)), L / 2 + lejos - (-x * Math.sin(th) + z * Math.cos(th))], h = L / 2;
    const f = (img, p, q, luz) => s > 0 ? cara3d(img, p, q, 0, 1, RW, RH, luz, v) : cara3d(img, q, p, 0, 1, RW, RH, luz, v); // cara delantera: z = h; la que llega: x = -h (entra por la izquierda) 
    const c1 = () => f(A, P(-h, h), P(h, h), () => k * .5), c2 = () => f(B, P(-h, -h), P(-h, h), () => (1 - k) * .5); if (k < .5) { c2(); c1(); } else { c1(); c2(); }
  } else if (tipo === 'puertas') { // la imagen se parte y se abre hacia la cámara como dos hojas; detrás espera la nueva
    const z = lerp(RH * .5, 0, k); fondo(); cara3d(B, [-RW / 2, z], [RW / 2, z], 0, 1, RW, RH, () => (1 - k) * .55); const th = k * 1.75, c = Math.cos(th) * RW / 2, s = Math.sin(th) * RW / 2; if (k < .985) for (const d of [-1, 1]) { const bi = [d * RW / 2, 0], bo = [d * (RW / 2 - c), -s * .85]; if (d < 0) cara3d(A, bi, bo, 0, .5, RW, RH, u => k * .7 * u); else cara3d(A, bo, bi, .5, 1, RW, RH, u => k * .7 * (1 - u)); }
  } else if (tipo === 'libro') { // página que se pasa: se curva desde el borde derecho y proyecta sombra
    go.drawImage(B, 0, 0); const n = 14, w = RW / n; let e = -RW / 2, z = 0; const giro = k * 2.9, pts = [[e, z]]; for (let i = 0; i < n; i++) { const a = clamp(giro * (.72 + .5 * i / n) , 0, 3.1); e += Math.cos(a) * w; z -= Math.sin(a) * w * .8; pts.push([e, z]); }
    const bx = RW / 2 + Math.max(...pts.map(p => p[0])), gr = go.createLinearGradient(bx, 0, bx + RW * .4, 0); gr.addColorStop(0, `rgba(16,12,28,${.6 * (1 - k)})`); gr.addColorStop(1, 'rgba(16,12,28,0)'); go.fillStyle = gr; go.fillRect(Math.max(0, bx - 2), 0, RW, RH);
    if (k < .97) for (let i = 0; i < n; i++) { const vuelta = pts[i + 1][0] < pts[i][0]; cara3d(A, pts[i], pts[i + 1], i / n, (i + 1) / n, RW, RH, () => vuelta ? .62 : clamp(Math.abs(pts[i + 1][1] - pts[i][1]) / w * .5, 0, .5)); }
  } else if (tipo === 'losas') { // mosaico de losas que se voltean en diagonal: por detrás llevan la escena nueva
    fondo(); const nx = 4, ny = 7, w = RW / nx, T = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = suave(clamp(k0 * 1.9 - (i / nx + j / ny) * .45, 0, 1)); T.push([i, j, q]); } T.sort((a, b) => Math.abs(b[2] - .5) - Math.abs(a[2] - .5));
    for (const [i, j, q] of T) { const th = q * Math.PI, cx = (i + .5) * w - RW / 2, z = -Math.sin(th) * w * .55, c = Math.cos(th) * w / 2, s = Math.sin(th) * w / 2 * .9, u0 = i / nx, u1 = (i + 1) / nx; if (q < .5) cara3d(A, [cx - c, z + s], [cx + c, z - s], u0, u1, RW, RH, () => q * 1.1, false, j / ny, (j + 1) / ny); else cara3d(B, [cx + c, z - s], [cx - c, z + s], u0, u1, RW, RH, () => (1 - q) * 1.1, false, j / ny, (j + 1) / ny); }
  } else { // panel: la escena vieja cae de espaldas sobre su base y la nueva baja desde el techo
    fondo(); const th = k * 1.5, y0 = RH / 2; cara3d(A, [y0 - Math.cos(th) * RH, Math.sin(th) * RH], [y0, 0], 0, 1, RW, RH, u => k * (.95 - u * .4), true); const q = 1 - k, a = q * 1.45; if (k > .02) cara3d(B, [-y0 - 1, -q * RH * .1], [-y0 + Math.cos(a) * RH, -Math.sin(a) * RH * .62], 0, 1, RW, RH, u => q * u * .7, true);
  }
}
