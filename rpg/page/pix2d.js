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
// manos CARTOON (22/12, pedido del usuario: «dan miedo, más sencillas»): bola, pulgar regordete, un brillo y puño blanco. Sin uñas, arrugas ni nudillos.
function punoB(x, y, rx, ry) { O(x, y, rx, ry, C.white, C.ink); O(x + 2, y + ry * .35, rx - 5, ry * .4, '#c0cbdc'); }
sujeta = function (x, y, w, h) { for (const d of [-1, 1]) { g.save(); g.translate(d < 0 ? x : x + w, y + h); g.scale(d, 1);
  g.save(); g.beginPath(); g.rect(1, -70, 60, 140); g.clip(); O(3, -12, 14, 13, C.skin, C.ink); g.restore();
  POLY([[8, 34], [34, 26], [66, 230], [22, 230]], '#124e89', C.ink); POLY([[15, 34], [23, 32], [46, 230], [32, 230]], '#0099db');
  masa([[[9, 9], [10, 10], 37], [[5, 3], [-9, -7], 17]], C.skin); O(15, 13, 11, 11, C.skin); LN([[25, 14], [18, 23], [8, 26]], C.skin2, 4); O(-9, -9, 4, 3, '#ead4aa'); O(4, 4, 4, 3, '#ead4aa');
  punoB(20, 31, 20, 9); g.restore(); } };
function manoTira(x, y) { g.save(); g.translate(x, y); POLY([[50, -14], [300, -2], [300, 40], [50, 14]], '#124e89', C.ink); POLY([[50, 1], [300, 18], [300, 32], [50, 9]], '#0099db');
  masa([[[33, 13], [21, 21], 13]], C.skin); masa([[[34, 0], [35, 0], 36]], C.skin); for (const [fx, fy] of [[15, -11], [11, 0], [15, 11]]) masa([[[fx + 14, fy * .8], [fx, fy], 12]], C.skin); O(31, 0, 13, 14, C.skin); LN([[44, 10], [36, 15], [30, 15]], C.skin2, 3); O(32, -9, 5, 3, '#ead4aa'); punoB(54, 1, 9, 19); g.restore(); }
// ===================== 22/12/2026 (tanda del cuerpo) · personaje grande cartoon y escenas de hipo, piel de gallina, tripa y pie dormido =====================
// brazo de goma: una sola curva suave que se afina, manga con puño y mano de tres dedos orientada con el antebrazo (22/12: «qué mal rollo el brazo»)
function manoC(x, y, a, d, k = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k * d); masa([[[2, -5], [6, -14], 8], [[8, -7], [17, -7], 8], [[9, 0], [20, 0], 8.5], [[8, 7], [16, 7], 8], [[2, 0], [6, 0], 21]], C.skin); O(4, 0, 9, 9, C.skin); O(2, -4, 4, 3, '#f0c8a8'); g.restore(); }
function brazoC(s, e, f, d, ropa, luz, o = {}) {
  const m = o.manga ?? .84, q = [e[0] * 1.5 - (s[0] + f[0]) * .25, e[1] * 1.5 - (s[1] + f[1]) * .25], P = Array.from({ length: 19 }, (_, i) => { const u = i / 18, v = 1 - u; return [v * v * s[0] + 2 * v * u * q[0] + u * u * f[0], v * v * s[1] + 2 * v * u * q[1] + u * u * f[1]]; }), w = i => lerp(24, 16, i / 18), n = Math.round(m * 18), an = Math.atan2(P[18][1] - P[15][1], P[18][0] - P[15][0]);
  for (let i = 0; i < 18; i++) LN([P[i], P[i + 1]], C.ink, w(i) + 2.6); for (let i = n; i < 18; i++) LN([P[i], P[i + 1]], C.skin, w(i)); for (let i = 0; i < n - 2; i++) LN([P[i], P[i + 1]], ropa, w(i)); for (let i = Math.max(0, n - 3); i < n; i++) { const b = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]), sx = -Math.sin(b), cy = Math.cos(b), h0 = w(i) / 2, h1 = w(i + 1) / 2; POLY([[P[i][0] + sx * h0, P[i][1] + cy * h0], [P[i + 1][0] + sx * h1, P[i + 1][1] + cy * h1], [P[i + 1][0] - sx * h1, P[i + 1][1] - cy * h1], [P[i][0] - sx * h0, P[i][1] - cy * h0]], ropa); } LN(P.slice(2, Math.max(4, n - 3)).map(([a, b]) => [a - 3, b - 4]), luz, 3);
  const c = P[n], ca = Math.atan2(P[Math.min(18, n + 1)][1] - P[n - 1][1], P[Math.min(18, n + 1)][0] - P[n - 1][0]), nx = -Math.sin(ca), ny = Math.cos(ca), wd = w(n) * .5 + 2; LN([[c[0] - nx * wd, c[1] - ny * wd], [c[0] + nx * wd, c[1] + ny * wd]], C.ink, 9); LN([[c[0] - nx * wd, c[1] - ny * wd], [c[0] + nx * wd, c[1] + ny * wd]], luz, 6);
  if (o.sobre) o.sobre(P, w, n); manoC(f[0], f[1], an, o.palma || d); return P;
}
// tio: busto cartoon. (x, y) = centro de la cabeza. o: ojos 'ab'|'cer'|'gran'|'media', boca 'son'|'o'|'plana'|'gr'|'mueca', mira, sq (aplastado), ropa, luz, pelo, rizo, cejas, hombros (suben), brazos [[mano izq], [mano der]]
function tio(x, y, o = {}) {
  const t = o.t || 0, sq = o.sq || 0, ropa = o.ropa || '#124e89', luz = o.luz || '#0099db', pelo = o.pelo || '#733e39', hs = o.hombros || 0;
  masa([[[x - 25, y + 76 - hs], [x - 27, y + 340], 46], [[x + 25, y + 76 - hs], [x + 27, y + 340], 46], [[x, y + 74 - hs], [x, y + 340], 54]], ropa); LN([[x - 34, y + 68 - hs], [x - 42, y + 96]], luz, 4);
  masa([[[x, y + 30], [x, y + 54 - hs], 20]], C.skin2); O(x, y + 56 - hs, 17, 7, luz, C.ink);
  if (o.antes) o.antes();
  g.save(); g.translate(x, y); g.rotate(o.gira || 0); g.scale(1 + sq * .14, 1 - sq * .14);
  if (o.melena) { masa([[[-29, 0], [-36, 44], 19], [[29, 0], [36, 44], 19], [[0, -6], [0, -4], 76]], pelo); LN([[-33, 14], [-38, 42]], o.brilloP || '#b86f50', 3); LN([[34, 14], [38, 42]], o.brilloP || '#b86f50', 3); }
  for (const d of [-1, 1]) { O(d * 32, 4, 7, 9, C.skin, C.ink); O(d * 32, 5, 3, 5, C.skin2); }
  O(0, 0, 33, 35, C.skin, C.ink); O(-7, -9, 20, 18, '#f0c8a8'); for (const d of [-1, 1]) O(d * 20, 12, 6, 4, C.pink);
  // pelo
  if (o.melena) { POLY([[-33, -4], [-31, -26], [-12, -39], [14, -38], [32, -24], [33, -2], [22, -18], [4, -23], [-14, -16], [-26, -8]], pelo, C.ink); LN([[-20, -28], [-4, -33]], o.brilloP || '#b86f50', 3); }
  else { POLY([[-33, -6], [-32, -26], [-20, -40], [-8, -34], [0, -45], [9, -35], [22, -40], [32, -24], [33, -6], [25, -19], [-25, -19]], pelo, C.ink); LN([[-22, -30], [-8, -29]], o.brilloP || '#b86f50', 3); }
  const m = o.mira || 0, mv = o.miraV || 0, oj = o.ojos || 'ab', pest = (t + (o.sem || 0)) % 3 < .1 && oj === 'ab';
  for (const d of [-1, 1]) { const ex = d * 12.5; if (oj === 'cer' || pest) LN([[ex - 6, 0], [ex, 3], [ex + 6, 0]], C.ink, 2); else { const r = oj === 'gran' ? 10 : 8; O(ex, 0, r, r + 1, C.white, C.ink); const pr = oj === 'gran' ? 3 : 4; O(ex + m * 3, 1 + mv * 3, pr, pr + .5, C.ink); R(ex + m * 3 - 2, -1 + mv * 3, 2, 2, C.white); if (oj === 'media') { R(ex - r, -r - 2, r * 2, r, '#f0c8a8'); LN([[ex - r, -2], [ex + r, -2]], C.ink, 2); } }
    const c = o.cejas || 0; LN([[ex - 6, -14 - (oj === 'gran' ? 5 : 0) + d * c], [ex + 6, -14 - (oj === 'gran' ? 5 : 0) - d * c]], pelo, 3); }
  O(0, 9, 4, 3.4, C.skin2, null); const b = o.boca || 'son';
  if (b === 'son') { LN([[-10, 18], [-5, 23], [5, 23], [10, 18]], C.ink, 2); } else if (b === 'gr') { POLY([[-13, 16], [13, 16], [8, 27], [-8, 27]], '#733e39', C.ink); R(-11, 17, 22, 3, C.white); O(0, 26, 5, 2, C.pink); } else if (b === 'o') { O(0, 21, 7, 8 + (o.abre || 0), '#733e39', C.ink); O(0, 25 + (o.abre || 0) * .6, 4, 2.5, C.pink); } else if (b === 'plana') LN([[-8, 21], [8, 21]], C.ink, 2); else LN([[-11, 22], [-6, 18], [0, 22], [6, 18], [11, 22]], C.ink, 2);
  if (o.cascos) { LN(Array.from({ length: 13 }, (_, i) => [Math.cos(Math.PI + i / 12 * Math.PI) * 37, Math.sin(Math.PI + i / 12 * Math.PI) * 40 + 2]), C.ink, 8); LN(Array.from({ length: 13 }, (_, i) => [Math.cos(Math.PI + i / 12 * Math.PI) * 37, Math.sin(Math.PI + i / 12 * Math.PI) * 40 + 2]), C.red, 5); for (const d of [-1, 1]) { O(d * 36, 6, 9, 14, C.red, C.ink); O(d * 38, 4, 4, 8, C.pink); } }
  if (o.sudor) for (let i = 0; i < 2; i++) O(28 + i * 5, -16 + ((t * 26 + i * 12) % 26), 2.5, 4, C.cyan, C.ink); g.restore();
  if (o.brazos) o.brazos.forEach((h, i) => { if (!h) return; const d = i ? 1 : -1, s = [x + d * 42, y + 80 - hs], c1 = codo(s, h, 38, 36, 1), c2 = codo(s, h, 38, 36, -1), pz = z => z[0][0] * d + z[0][1] * .7, [e, f] = pz(c1) > pz(c2) ? c1 : c2; brazoC(s, e, f, d, ropa, luz); });
}
const GRITO = (s, x, y, k, col = C.yellow, tam = 1) => { if (k <= 0) return; const a = muelle(k) * tam; g.save(); g.translate(x, y); g.rotate(-.08); g.scale(a, a); const P = []; for (let i = 0; i < 22; i++) { const q = i / 22 * 6.283, r = i % 2 ? .74 : 1; P.push([Math.cos(q) * 62 * r, Math.sin(q) * 34 * r]); } POLY(P, C.white, C.ink); POLY(P.map(([a, b]) => [a * .86, b * .84]), C.red); TXT(s, 0, 0, col, 27); g.restore(); };
const ONDAS = (x, y, t, n, r, col, w = 3) => { for (let i = 0; i < n; i++) { const k = (t + i / n) % 1; g.globalAlpha = 1 - k; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(x, y, 8 + k * r, 0, 6.2832); g.stroke(); g.globalAlpha = 1; } };
const NOTAS = (x, y, t, n, alto) => { for (let i = 0; i < n; i++) { const k = (t * .5 + i / n) % 1; g.save(); g.translate(x + Math.sin(k * 6 + i * 2) * 12, y - k * alto); g.scale(1.6, 1.6); g.globalAlpha = Math.min(1, (1 - k) * 2); NOTA(0, 0, [C.yellow, C.cyan, C.pink][i % 3]); g.restore(); g.globalAlpha = 1; } };
// comedor de Navidad
function comedor(t, o = {}) {
  GRAD(0, 300, ['#265c42', '#3e8948', '#3e8948']); for (let x = 0; x < PW; x += 30) for (let y = 0; y < 290; y += 30) { O(x + ((y / 30) % 2) * 15, y + 12, 3, 3, '#63c74d'); }
  R(0, 236, PW, 70, '#733e39'); R(0, 236, PW, 3, '#b86f50'); for (let x = 12; x < PW; x += 44) { RO(x, 248, 32, 50, '#be4a2f'); R(x, 248, 32, 2, '#d77643'); }
  // árbol y guirnalda
  RO(222, 226, 12, 24, '#733e39'); for (const [y, w] of [[232, 40], [204, 33], [178, 25], [156, 16]]) { POLY([[228 - w, y], [228 + w, y], [228, y - 44]], '#265c42', C.ink); LN([[228 - w + 5, y - 3], [228 + w - 8, y - 7]], '#feae34', 2); } for (let i = 0; i < 9; i++) { const y = 150 + i * 9, x = 228 + Math.sin(i * 2.4) * (i * 3.2 + 3), on = Math.sin(t * 4 + i * 2) > 0; O(x, y, 3.5, 3.5, [C.red, C.yellow, C.cyan][i % 3], C.ink); if (on) brillo(x, y, 11, [C.red, C.yellow, C.cyan][i % 3], .6); } { const P = []; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.57, r = i % 2 ? 4 : 10; P.push([228 + Math.cos(a) * r, 108 + Math.sin(a) * r]); } POLY(P, C.yellow, C.ink); brillo(228, 108, 26, C.yellow, .5); }
  if (!o.sin) { const pts = []; for (let x = -5; x <= PW + 5; x += 6) pts.push([x, 24 + Math.abs(Math.sin(x * .035)) * 16]); LN(pts, C.ink, 6); LN(pts, '#63c74d', 4); for (let i = 0; i < 9; i++) O(15 + i * 30, 24 + Math.abs(Math.sin((15 + i * 30) * .035)) * 16 + 5, 4, 4, i % 2 ? C.red : C.yellow, C.ink); } }
function mesaN(t, y) { RO(-4, y, PW + 8, PH - y, '#e43b44'); R(0, y, PW, 5, C.white); for (let x = 0; x < PW; x += 18) POLY([[x, y + 5], [x + 18, y + 5], [x + 9, y + 14]], C.white); for (let k = 0; k < 7; k++) for (let i = 0; i < 9; i++) if ((k + i) % 2) R(i * 34 + (k % 2) * 6, y + 34 + k * 26, 5, 5, '#f6757a'); }
function vaso(x, y, t, s = 1, k = .7) { g.save(); g.translate(x, y); g.scale(s, s); POLY([[-13, -40], [13, -40], [10, 0], [-10, 0]], '#c0cbdc', C.ink); POLY([[-13 + (1 - k) * 3, -40 * k], [13 - (1 - k) * 3, -40 * k], [9, -2], [-9, -2]], '#be4a2f'); R(-11, -40 * k, 22, 3, '#ead4aa'); for (let i = 0; i < 6; i++) O(-6 + (i * 5) % 13, -4 - ((t * 24 + i * 11) % (36 * k)), 1.6, 1.6, '#ead4aa'); R(-9, -36, 3, 28, C.white); LN([[4, -34], [10, -58]], C.ink, 5); LN([[4, -34], [10, -58]], C.white, 3); g.restore(); }
// —— torso en corte: tráquea, glotis, pulmones, diafragma y estómago. resp 0-1 (aire), tir 0-1 (tirón), glo 0-1 (cierre), lleno 0-1 ——
function torso(t, o = {}) {
  const r = o.resp || 0, tir = o.tir || 0, glo = o.glo || 0, X = 135, ab = r * .8 + tir * 1.2, yd = 226 + ab * 13;
  R(0, 0, PW, PH, '#124e89'); GRAD(0, PH, ['#124e89', '#193c3e', '#262b44']); brillo(X, 200, 190, '#0099db', .35); for (let i = 0; i < 26; i++) { const k = (t * .05 + hsh(i, 1, 9)) % 1; g.globalAlpha = .4; O(hsh(i, 2, 9) * PW, PH - k * PH, 2 + hsh(i, 3, 9) * 3, 2 + hsh(i, 3, 9) * 3, '#0099db'); g.globalAlpha = 1; }
  // silueta
  const S = [[X - 20, 60], [X - 22, 98], [X - 72, 116], [X - 96, 146], [X - 92, 250], [X - 84, 480], [X + 84, 480], [X + 92, 250], [X + 96, 146], [X + 72, 116], [X + 22, 98], [X + 20, 60]]; g.lineJoin = 'round'; for (const d of [-1, 1]) masa([[[X + d * 84, 152], [X + d * 108, 236], 38], [[X + d * 108, 236], [X + d * 112, 470], 34]], C.skin2); O(X, 14, 46, 54, C.skin, C.ink); LN([[X - 12, 46], [X, 51], [X + 12, 46]], C.ink, 2); POLY(S, C.skin2, C.ink); POLY(S.map(([a, b]) => [X + (a - X) * .94, b + (b < 130 ? 3 : 0)]), C.skin); POLY(S.map(([a, b]) => [X + (a - X) * .86, b + (b < 130 ? 7 : 0)]), '#a22633'); POLY(S.map(([a, b]) => [X + (a - X) * .83, b + (b < 130 ? 9 : 0)]), '#733e39');
  // pulmones que se llenan
  for (const d of [-1, 1]) { const w = 1 + ab * .1, P = [[8, 132], [22, 118], [44, 126], [62, 160], [66, 208], [58, yd + 2 - 8], [34, yd - 14], [12, yd - 17], [9, 176]]; POLY(P.map(([a, b]) => [X + d * a * w, b]), '#b55088', C.ink); POLY(P.map(([a, b]) => [X + d * (a * .84 + 4) * w, 122 + (b - 122) * .88 + 4]), '#f6757a'); for (const [a, b, c, e] of [[8, 148, 26, 160], [26, 160, 44, 154], [26, 160, 42, 184], [18, 154, 24, 196], [24, 196, 40, 206]]) LN([[X + d * a * w, b], [X + d * c * w, e]], '#e43b44', 2); for (const [a, b] of [[46, 152], [44, 186], [26, 198], [42, 206], [52, 170]]) O(X + d * a * w, b, 4, 4, '#e8b796'); O(X + d * 24 * w, 134, 7, 4, '#e8b796'); }
  // costillas
  for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { const y = 136 + i * 23; LN([[X + d * 80, y + 14], [X + d * 74, y - 2], [X + d * 60, y - 6]], C.ink, 7); LN([[X + d * 80, y + 14], [X + d * 74, y - 2], [X + d * 60, y - 6]], '#ead4aa', 5); }
  // tráquea y glotis
  RO(X - 8, 58, 16, 72, '#c0cbdc'); R(X - 5, 58, 10, 72, '#5a6988'); for (let y = 62; y < 128; y += 8) R(X - 8, y, 16, 3, C.white); masa([[[X, 128], [X - 18, 146], 8], [[X, 128], [X + 18, 146], 8]], '#c0cbdc'); if (o.cuerdas !== 0) { RO(X - 12, 84, 24, 16, '#e43b44'); const a = (1 - glo) * 7; R(X - a, 85, a * 2, 14, '#3e2731'); R(X - 11, 85, 22, 2, '#f6757a'); }
  // diafragma: cúpula de músculo
  const D = k => Array.from({ length: 17 }, (_, i) => { const u = i / 16, x = lerp(X - 76, X + 76, u); return [x, yd + 20 - Math.sin(u * Math.PI) * (40 - ab * 20) + k + (tir > .1 ? Math.sin(t * 60 + i) * tir * 1.5 : 0)]; });
  // estómago
  { const y = 292 + ab * 6, L = o.lleno || 0; POLY([[X + 8, y - 34], [X + 20, y - 36], [X + 26, y - 26], [X + 50, y - 22], [X + 56, y + 10], [X + 34, y + 36], [X - 6, y + 38], [X - 30, y + 26], [X - 26, y + 16], [X - 2, y + 18], [X + 12, y + 2]], '#f6757a', C.ink); if (L > 0) { for (let i = 0; i < 9 * L; i++) O(X + 14 + (i * 13) % 34, y + 22 - (i * 7) % (30 * L + 4), 6, 5, ['#d77643', '#63c74d', '#ead4aa'][i % 3], C.ink); for (let i = 0; i < 9; i++) { const k = (t * .8 + i / 9) % 1; O(X + 14 + (i * 11) % 32, y + 20 - k * 40, 2 + i % 3, 2 + i % 3, '#c0cbdc', C.white); } } LN([[X + 44, y - 16], [X + 49, y + 6]], '#ead4aa', 3); }
  LN(D(0), C.ink, 17); LN(D(0), tir > .3 ? '#ff0044' : '#be4a2f', 14); LN(D(-3), tir > .3 ? '#f6757a' : '#d77643', 5); for (let i = 1; i < 16; i += 2) { const p = D(0)[i]; R(p[0], p[1] - 4, 1, 9, '#a22633'); }
  if (o.brilla) { g.globalAlpha = .35 + Math.sin(t * 7) * .2; LN(D(0), C.yellow, 22); g.globalAlpha = 1; LN(D(0), '#e43b44', 13); LN(D(-3), '#f6757a', 5); }
  return { yd, X, D };
}
const FLECHA = (x, y, d, col = C.yellow, s = 1) => POLY([[x - 5 * s, y], [x + 5 * s, y], [x + 5 * s, y + d * 14 * s], [x + 12 * s, y + d * 14 * s], [x, y + d * 28 * s], [x - 12 * s, y + d * 14 * s], [x - 5 * s, y + d * 14 * s]], col, C.ink);
const AIRE = (t, v, n = 12, x = 135) => { for (let i = 0; i < n; i++) { const k = (t * v + i / n) % 1; O(x + Math.sin(i * 2 + t * 5) * 3, 40 + k * 90, 2.5, 2.5, i % 2 ? C.cyan : C.white, C.navy); } };
const HIPO = {
  idle(t) { comedor(t); tio(120, 200, { t }); mesaN(t, 300); },
  hip(lt, dur, t) { const q = Math.max(0, lt - .06), s = Math.exp(-q * 5) * Math.cos(q * 16), salta = Math.max(0, Math.sin(Math.min(1, q / .34) * 3.14)) * 17; comedor(t); const ot = lt > .75; tio(120, 214 - salta, { t, ojos: lt < .75 ? 'gran' : 'media', boca: lt < .5 ? 'o' : 'mueca', sq: -s * 1.6, hombros: salta * .7, ropa: '#a22633', luz: '#e43b44', cejas: ot ? 3 : 0, mira: ot ? .8 : 0, sem: 1, brazos: [[66, 316 - salta * .6], [190, 312 - salta]] }); mesaN(t, 312); vaso(196, 326 - salta * .9, t, 1.05); if (salta > 3) for (let i = 0; i < 6; i++) O(192 + (i - 3) * 6, 272 - salta - i % 3 * 6, 3, 3, '#be4a2f', C.ink); O(70, 338, 34, 9, C.white, C.ink); O(70, 336, 26, 6, '#c0cbdc'); for (let i = 0; i < 4; i++) O(56 + i * 9, 331 - (i % 2) * 3, 7, 5, ['#d77643', '#ead4aa'][i % 2], C.ink); GRITO('¡HIP!', 204, 88, lt < 1.4 ? q / .7 + .05 : 0, C.yellow, lt > 1.1 ? 1 - (lt - 1.1) / .3 : 1); return [1.03 + .05 * qd(lt, dur), 135, 210]; },
  pecho(lt, dur, t) { const r = .5 - Math.cos(t * 2.6) * .5; torso(t, { resp: r }); etiqueta('PULMONES', 88, 176, 54, 216, (lt - .5) * 4); return [1.25 - .2 * qd(lt, dur), 135, 170]; },
  dia(lt, dur, t) { const r = .5 - Math.cos((lt - .2) * 3.2) * .5; const { yd } = torso(t, { resp: r, brilla: lt > 1.1 }); AIRE(t, r > .5 ? .3 : 1.1, 9); const b = Math.sin((lt - .2) * 3.2) > 0; FLECHA(34, b ? yd - 12 : yd + 20, b ? 1 : -1); FLECHA(236, b ? yd - 12 : yd + 20, b ? 1 : -1); CARTEL(lt > 2.5 ? (b ? 'COGES AIRE' : 'SUELTAS AIRE') : 'EL DIAFRAGMA', C.crimson, (lt - 1.1) * 5); return [1.05 + .08 * qd(lt, dur), 135, 206]; },
  tiron(lt, dur, t) { const L = clamp(lt / 1.6, 0, 1), T0 = 3.02, q = lt - T0, tir = q > 0 ? Math.exp(-q * 3) * (.7 + .3 * Math.cos(q * 22)) : 0, r = .3 - Math.cos(t * 3) * .2; torso(t, { resp: r, tir, lleno: L }); for (let i = 0; i < 7; i++) { const k = (lt - .3 - i * .22) / .7; if (k > 0 && k < 1) { const f = i % 2; g.save(); g.translate(lerp(20 + i * 6, 154, k), lerp(60, 262, k * k)); g.rotate(k * 5); if (f) { O(0, 0, 9, 7, '#d77643', C.ink); O(-2, -2, 5, 3, '#e4a672'); } else { O(0, 0, 8, 8, '#ead4aa', C.ink); O(0, 0, 3, 3, '#feae34'); } g.restore(); } } if (lt > 1.4 && lt < 3) vaso(224, 122, t, 1.1, clamp(1 - (lt - 1.5) / 1.3, .12, .9)); if (q > 0) { FLECHA(135, 238, 1, C.yellow, 1.3); GRITO('¡TIRÓN!', 135, 122, q / .7, C.yellow, 1.05); } CARTEL(q > 0 ? '' : lt > 1.4 ? 'O BURBUJAS' : 'COMER DEPRISA', lt > 1.4 ? C.navy : C.rust, lt > 1.4 ? (lt - 1.4) * 5 : lt * 4); const sh = q > 0 ? Math.exp(-q * 5) * 6 : 0; return [1.06 + .06 * qd(lt, dur), 135 + Math.sin(t * 90) * sh, 210 + Math.cos(t * 80) * sh]; },
  porta(lt, dur, t) { // garganta por dentro: dos cuerdas vocales que se cierran como puertas
    const T0 = 3.3, cie = lt < 2.4 ? 0 : lt < T0 ? ss((lt - 2.4) / .9) * .35 : 1, q = lt - T0, reb = q > 0 ? Math.exp(-q * 6) * Math.sin(q * 34) * 5 : 0; GRAD(0, PH, ['#a22633', '#733e39', '#3e2731']);
    for (let i = 7; i >= 0; i--) { const z = ((i / 8 + (lt < T0 ? t * .5 : .4)) % 1), r = 26 + (1 - z) ** 1.6 * 210; O(135, 200, r, r * 1.06, i % 2 ? '#a22633' : '#be4a2f', '#733e39'); } O(135, 200, 82, 92, '#e43b44', C.ink); O(135, 200, 74, 84, '#3e2731');
    if (lt < T0) for (let i = 0; i < 24; i++) { const k = (t * 1.5 + hsh(i, 1, 4)) % 1, a = hsh(i, 2, 4) * 6.283, r = (1 - k) * 200, w = 2 + (1 - k) * 5; O(135 + Math.cos(a) * r * .55, 200 + Math.sin(a) * r * .8 - (1 - k) * 60, w, w, i % 2 ? C.cyan : C.white, C.navy); }
    g.save(); g.beginPath(); g.ellipse(135, 200, 74, 84, 0, 0, 6.2832); g.clip(); for (const d of [-1, 1]) { const x = 135 + d * ((1 - cie) * 52 + Math.abs(reb)); POLY([[x, 112], [x + d * 10, 160], [x + d * 4, 200], [x + d * 10, 240], [x, 288], [x + d * 90, 288], [x + d * 90, 112]], '#ead4aa', C.ink); POLY([[x + d * 9, 118], [x + d * 18, 160], [x + d * 13, 200], [x + d * 18, 240], [x + d * 9, 282], [x + d * 90, 282], [x + d * 90, 118]], C.white); for (let i = 0; i < 5; i++) LN([[x + d * 24, 134 + i * 32], [x + d * 40, 138 + i * 32]], '#e8b796', 2); } g.restore();
    if (q > 0) { GRITO('¡HIP!', 135, 200, q / .6 + .1, C.yellow, 1.35); ONDAS(135, 200, q * 1.6, 3, 150, C.yellow, 4); } CARTEL(lt > 1.3 ? 'CUERDAS VOCALES' : 'AIRE DE GOLPE', lt > 1.3 ? C.crimson : C.navy, lt > 1.3 ? (lt - 1.3) * 5 : lt * 4); const sh = q > 0 ? Math.exp(-q * 6) * 8 : 0; return [1 + .1 * qd(lt, dur), 135 + Math.sin(t * 95) * sh, 200 + Math.cos(t * 85) * sh]; },
  ruido(lt, dur, t) { const c = (lt - 1.05) % .85, on = lt > 1.05; comedor(t); const s = on ? Math.exp(-c * 6) : 0; tio(135, 204 - s * 13, { t, ojos: on && c < .3 ? 'gran' : 'media', boca: on && c < .35 ? 'o' : 'mueca', sq: -s, hombros: s * 9, ropa: '#a22633', luz: '#e43b44', cejas: 3, brazos: [[100, 306], [170, 306]] }); mesaN(t, 316); if (on) { ONDAS(135, 226, c * 1.1, 3, 130, C.yellow, 4); GRITO('¡HIP!', 58 + (Math.floor((lt - 1.05) / .85) % 2) * 154, 116, c / .4 + .1, C.yellow, .72); } return [1.1 - .06 * qd(lt, dur), 135, 206]; },
  solo(lt, dur, t) { comedor(t); const al = lt > 2; const r = .5 - Math.cos(t * 2.4) * .5; tio(135, 206 - r * 2, { t, ojos: al ? 'gran' : 'cer', boca: al ? 'o' : 'son', abre: al ? -4 : 0, mira: al ? Math.sin(t * 9) * .8 : 0, hombros: r * 2 + (al ? 3 : 0), ropa: '#a22633', luz: '#e43b44', brazos: [[94, 312], [176, 312]], sudor: al }); mesaN(t, 316); if (!al) { for (let i = 0; i < 6; i++) { const a = t * 1.2 + i * 1.05; R(135 + Math.cos(a) * 62, 160 + Math.sin(a) * 20, 3, 3, i % 2 ? C.yellow : C.white); } } else for (let i = 0; i < 3; i++) TXT('.', 116 + i * 18, 122, lt > 2 + i * .25 ? C.yellow : 'rgba(0,0,0,0)', 34); return [1.02 + (al ? .14 * ss(clamp((lt - 2) / .9, 0, 1)) : 0), 135, 206]; },
};
// —— piel de gallina ——
function habitacion(t, osc = 0) { GRAD(0, 320, ['#262b44', '#68386c', '#b55088']); brillo(60, 150, 120, '#feae34', .3); RO(20, 60, 60, 76, '#124e89'); for (let i = 0; i < 9; i++) R(24 + hsh(i, 1, 2) * 52, 64 + hsh(i, 2, 2) * 66, 1, 1, C.white); R(48, 60, 3, 76, C.ink); R(20, 96, 60, 3, C.ink); RO(188, 88, 62, 7, '#733e39'); for (let i = 0; i < 7; i++) RO(192 + i * 8, 64 + (i % 3) * 3, 6, 24 - (i % 3) * 3, [C.red, C.blue, C.amber, C.lime][i % 4]); R(0, 318, PW, 162, '#68386c'); }
// k = escalofrío: brazo LIMPIO (sin pelos ni bultos: daban miedo) con rayitas de temblor a los lados
const pelillos = (t, k) => (P, w, n) => { if (k < .25) return; for (const d of [-1, 1]) for (let q = 0; q < 2; q++) { const L = []; for (let i = n + 2; i < 16; i++) { const a = Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0]), h = w(i) * .5 + 8 + q * 7 + (i % 2 ? 2.5 : -2.5) + Math.sin(t * 26 + q) * 1.5; if (q && (i < n + 4 || i > 13)) continue; L.push([P[i][0] - Math.sin(a) * h * d, P[i][1] + Math.cos(a) * h * d]); } g.globalAlpha = clamp((k - .25) * 3, 0, 1) * (q ? .7 : 1); LN(L, q ? C.cyan : C.white, 2.5); g.globalAlpha = 1; } };
function gallinaP(x, y, t, o = {}) { g.save(); g.translate(x, y); g.scale(o.s || 1, o.s || 1); const c = Math.max(0, Math.sin(t * 9)); masa([[[0, 26], [0, 60], 46], [[4, -4], [2, 24], 28]], C.white); O(-14, 34, 12, 16, '#c0cbdc'); for (const [a, b] of [[-6, -23], [3, -27], [12, -23]]) O(a, b, 6, 7, C.red, C.ink); O(4, -8, 17, 16, C.white, C.ink); O(0, -13, 8, 6, C.white); POLY([[18, -10 - c * 2], [34, -5 - c * 3], [18, -3]], C.amber, C.ink); POLY([[18, -3 + c * 3], [30, -1 + c * 5], [18, 3 + c * 3]], '#f77622', C.ink); O(20, 8, 4, 6, C.red, C.ink); O(9, -10, 5, 6, C.white, C.ink); O(11 + (o.mira || 0), -10, 2.4, 3.2, C.ink); g.restore(); }
// corte de piel con pelos, folículo y músculo erector. k 0-1 = contracción
function pielG(t, k, o = {}) {
  R(0, 0, PW, PH, '#262b44'); GRAD(0, 190, ['#262b44', '#3a4466', '#68386c']); const XS = [48, 135, 222], sup = x => { let y = 184; for (const h of XS) y -= Math.exp(-((x - h) ** 2) / 170) * 20 * k; return y + Math.sin(x * .06) * 2; }, L = Array.from({ length: 55 }, (_, i) => [i * 5, sup(i * 5)]);
  POLY([[0, 480], ...L, [270, 480]], '#f6757a', C.ink); POLY([[0, 480], ...L.map(([x, y]) => [x, y + 26]), [270, 480]], '#e8b796'); POLY([[0, 480], ...L.map(([x, y]) => [x, 214 + Math.sin(x * .05) * 4 + (y - 184) * .3]), [270, 480]], '#f6757a'); LN(L.map(([x, y]) => [x, y + 3]), '#ead4aa', 5); for (let r = 0; r < 2; r++) for (let i = 0; i < 24; i++) { const x = i * 12 + r * 6, y = sup(x) + 11 + r * 10; O(x, y, 5, 4, '#f0c8a8', '#c28569'); O(x, y, 1.5, 1.5, '#c28569'); }
  for (let i = 0; i < 40; i++) { const x = (i * 47) % 270, y = 236 + (i * 29) % 90; LN([[x, y], [x + 9, y + 2], [x + 18, y - 1]], '#e8b796', 1); } POLY([[0, 480], ...Array.from({ length: 28 }, (_, i) => [i * 10, 336 + Math.sin(i * .8) * 6]), [270, 480]], '#be4a2f'); for (let r = 0; r < 5; r++) for (let i = 0; i < 11; i++) { O(i * 27 + (r % 2) * 13, 354 + r * 24, 13, 11, '#feae34', '#be4a2f'); O(i * 27 + (r % 2) * 13 - 3, 351 + r * 24, 5, 4, '#fee761'); }
  LN([[0, 326], [90, 318], [180, 328], [270, 318]], C.ink, 6); LN([[0, 326], [90, 318], [180, 328], [270, 318]], C.yellow, 4); if (o.nervio) for (let i = 0; i < 5; i++) { const x = (t * 160 + i * 60) % 290 - 10; O(x, 322, 5, 5, C.white, C.amber); }
  for (const h of XS) { const a = lerp(.62, .04, k), bx = h - 34 * (1 - k) - 2, by = 296, px = h, py = sup(h) + 2, tip = [px + Math.sin(a) * 118, py - Math.cos(a) * 118], w = k > .3 ? Math.sin(t * 40 + h) * k * .8 : 0;
    // músculo: del folículo a la superficie, más corto y gordo al contraerse
    const m0 = [lerp(bx, px, .32) + 4, lerp(by, py, .32)], m1 = [h + 44, sup(h + 44) + 24], gr = lerp(8, 17, k), md = [(m0[0] + m1[0]) / 2 + w, (m0[1] + m1[1]) / 2 + (1 - k) * 9]; LN([m0, md, m1], C.ink, gr + 3); LN([m0, md, m1], o.brilla ? '#ff0044' : '#a22633', gr); LN([m0, md, m1].map(([x, y]) => [x - 2, y - 3]), '#f6757a', gr * .3);
    LN([[bx, by], [px, py]], C.ink, 17); LN([[bx, by], [px, py]], '#d77643', 14); O(bx, by + 2, 13, 12, '#d77643', C.ink); O(bx, by + 5, 6, 5, '#a22633'); LN([[bx, by], [px, py], [lerp(px, tip[0], .5) + (1 - k) * 4, lerp(py, tip[1], .5)], tip], C.ink, 8); LN([[bx, by], [px, py], [lerp(px, tip[0], .5) + (1 - k) * 4, lerp(py, tip[1], .5)], tip], '#733e39', 5); LN([[px - 1, py - 4], [lerp(px, tip[0], .5) + (1 - k) * 4 - 1, lerp(py, tip[1], .5)]], '#b86f50', 2); }
}
// gato cartoon de lado; k = bufado
function gatoG(x, y, t, k) { g.save(); g.translate(x, y); const s = lerp(1, 1.42, k); g.scale(s, s); sombra(0, 42, 48, .4); const P = (cx, cy, rx, ry, n, col) => { const L = []; for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * 6.283, r = i % 2 ? 1 : 1 + .2 * k + Math.sin(t * 30 + i) * .02 * k; L.push([cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]); } POLY(L, col, C.ink); };
  const cola = Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [40 + Math.sin(u * 2.4) * 17, 6 - u * lerp(46, 62, k) + Math.sin(t * (4 + k * 14) + u * 3) * (4 - k * 2)]; }); LN(cola, C.ink, lerp(10, 23, k)); LN(cola, '#f77622', lerp(8, 20, k)); if (k > .4) for (const [cx, cy] of cola) for (const d of [-1, 1]) LN([[cx, cy], [cx + d * 14 * k, cy - 5]], '#f77622', 4);
  for (const [lx, d] of [[-24, 0], [-10, 1], [18, 1], [32, 0]]) { masa([[[lx, 18], [lx + (k > .3 ? (lx < 0 ? -5 : 5) : 0), 40], 10]], d ? '#f77622' : '#be4a2f'); O(lx + (k > .3 ? (lx < 0 ? -5 : 5) : 0) - 1, 41, 7, 4, C.white, C.ink); }
  P(5, 6 - k * 9, 42, 21 + k * 8, 15, '#f77622'); for (let i = 0; i < 3; i++) LN([[-4 + i * 14, -14 - k * 17], [-2 + i * 14, -2 - k * 14]], '#be4a2f', 4); if (k > .3) for (let i = 0; i < 9; i++) LN([[-28 + i * 8, -10 - k * 12 - Math.sin(i / 8 * 3.14) * 6], [-29 + i * 8, -22 - k * 16 - Math.sin(i / 8 * 3.14) * 6]], '#feae34', 3);
  const hx = -38, hy = -14; P(hx, hy, 25, 22, 12, '#f77622'); for (const d of [-1, 1]) { POLY([[hx + d * 8, hy - 17], [hx + d * 23, hy - 12 + k * 6], [hx + d * (20 + k * 8), hy - 34 + k * 10]], '#f77622', C.ink); POLY([[hx + d * 12, hy - 17], [hx + d * 20, hy - 14 + k * 6], [hx + d * (19 + k * 7), hy - 27 + k * 10]], C.pink); const r = k > .4 ? 7 : 5; O(hx + d * 9, hy - 2, r, r + 1, '#fee761', C.ink); R(hx + d * 9 - 1, hy - 2 - r * .7, k > .4 ? 2 : 3, r * 1.4, C.ink); LN([[hx + d * 14, hy + 8], [hx + d * 32, hy + 5]], C.white, 1); LN([[hx + d * 14, hy + 11], [hx + d * 31, hy + 13]], C.white, 1); if (k > .4) LN([[hx + d * 3, hy - 9], [hx + d * 16, hy - 15]], C.ink, 3); }
  O(hx, hy + 9, 11, 8, '#ead4aa', C.ink); POLY([[hx - 3, hy + 4], [hx + 3, hy + 4], [hx, hy + 7]], C.pink); if (k > .4) { O(hx, hy + 12, 6, 5, '#733e39', C.ink); POLY([[hx - 5, hy + 8], [hx - 2, hy + 8], [hx - 3.5, hy + 13]], C.white); POLY([[hx + 5, hy + 8], [hx + 2, hy + 8], [hx + 3.5, hy + 13]], C.white); } else LN([[hx - 4, hy + 11], [hx, hy + 8], [hx + 4, hy + 11]], C.ink, 1); g.restore(); }
const GALLINA = {
  idle(t) { habitacion(t); tio(135, 190, { t }); },
  cancion(lt, dur, t) { habitacion(t); const k = clamp((lt - 1.75) / .3, 0, 1), v = Math.sin(t * 3) * (1 - k), sube = back(clamp((lt - 1.3) / .4, 0, 1), 1.3), tr = k > 0 ? Math.sin(t * 70) * 1.8 : 0, X = 112 + v * 3; NOTAS(36, 200, lt, 3, 110); NOTAS(236, 150, lt + .4, 2, 80);
    tio(X, 222, { t, gira: v * .07 + k * .07, ojos: lt < 1.4 ? 'cer' : 'gran', boca: lt < 1.4 ? 'son' : 'o', mira: k > 0 || lt > 1.4 ? 1.7 : 0, cascos: 1, melena: 1, pelo: '#68386c', brilloP: '#b55088', ropa: '#3e8948', luz: '#63c74d', cejas: k > 0 ? 2 : 0 });
    brazoC([X + 40, 300], [lerp(X + 84, 212, sube) + tr, lerp(352, 326, sube)], [lerp(X + 62, 214, sube) + tr, lerp(380, 236, sube)], 1, '#3e8948', '#63c74d', { manga: .5, palma: -1, sobre: pelillos(t, k) }); if (k > .3) { const q = (lt - 1.95); for (let i = 0; i < 6; i++) { const a = -2.5 + i * .42; LN([[214 + Math.cos(a) * (32 + q * 8), 230 + Math.sin(a) * (28 + q * 8)], [214 + Math.cos(a) * (41 + q * 9), 230 + Math.sin(a) * (37 + q * 9)]], C.yellow, 3); } } { const e = back(clamp((lt - 2.15) / .35, 0, 1), 1.8); if (e > 0) gallinaP(lerp(-40, 40, e), 262 + Math.sin(t * 9) * 1.5, t, { s: .95, mira: 1 }); }
    const z = ss(clamp((lt - 1.5) / .6, 0, 1)); return [1.02 + .06 * z, 135, 226]; },
  poros(lt, dur, t) { pielG(t, 0); const r = lerp(.2, 1, ss(clamp(lt / .8, 0, 1))); CARTEL('BAJO TU PIEL', C.crimson, (lt - .5) * 4); return [1.5 - .42 * r, 135, 230]; },
  tiran(lt, dur, t) { const k = back(clamp((lt - 2.75) / .4, 0, 1), 1.6); pielG(t, clamp(k, 0, 1.08), { nervio: lt > 2, brilla: lt > .9 && lt < 2.2 && Math.sin(t * 14) > 0 }); if (lt > .8 && lt < 2.6) etiqueta('MÚSCULO', 168, 246, 206, 286, (lt - .8) * 5); if (lt > 2.75) for (const h of [48, 135, 222]) { const q = lt - 2.75; for (let i = 0; i < 4; i++) { const a = -2.4 + i * .55; LN([[h + Math.cos(a) * (18 + q * 20), 170 + Math.sin(a) * (18 + q * 20)], [h + Math.cos(a) * (27 + q * 24), 170 + Math.sin(a) * (27 + q * 24)]], C.yellow, 3); } } CARTEL(lt > 2.75 ? '¡TODOS A LA VEZ!' : 'UN MÚSCULO POR PELO', C.crimson, lt > 2.75 ? (lt - 2.75) * 6 : (lt - .3) * 4); const sh = lt > 2.75 ? Math.exp(-(lt - 2.75) * 6) * 5 : 0; return [1.06 + .06 * qd(lt, dur), 135 + Math.sin(t * 90) * sh, 226]; },
  bulto(lt, dur, t) { const k = lt < .4 ? .15 : .15 + .85 * muelle((lt - .4) / .9); pielG(t, clamp(k, 0, 1.1)); const a = clamp((lt - .5) * 4, 0, 1); if (a > 0) FLECHA(92, 150, -1, C.yellow, a); if (lt > 1.45) { const q = muelle((lt - 1.45) / .8); for (const h of [135]) { g.save(); g.translate(h, 172); g.scale(q, q); aro(0, 0, 32, 1, t); g.restore(); } } CARTEL(lt > 1.45 ? '¡BULTITO!' : 'PELO DE PUNTA', lt > 1.45 ? C.dgreen : C.plum, lt > 1.45 ? (lt - 1.45) * 6 : lt * 5); return [1.03 + .1 * qd(lt, dur), 135, 196]; },
  poco(lt, dur, t) { habitacion(t); const s = ss(clamp(lt / .4, 0, 1)), v = Math.sin(t * 5) * 2; tio(135, 198, { t, ojos: 'media', boca: 'plana', mira: Math.sin(t * 2.5), cejas: -3, gira: .08, hombros: s * 11, melena: 1, pelo: '#68386c', brilloP: '#b55088', ropa: '#3e8948', luz: '#63c74d', brazos: [[42, 246 - s * 14 + v], [228, 246 - s * 14 - v]] }); TXT('?', 60, 128, C.yellow, 34); TXT('?', 212, 116, C.white, 28); return [1.05, 135, 210]; },
  gato(lt, dur, t) { GRAD(0, 270, ['#124e89', '#0099db', '#2ce8f5']); O(222, 74, 20, 20, C.yellow, C.amber); for (let i = 0; i < 3; i++) { const x = (i * 110 + t * 8) % 340 - 40; for (const [a, b, r] of [[0, 0, 13], [14, -5, 15], [30, 0, 12]]) O(x + a, 96 + i * 20 + b, r, r * .7, C.white); } R(0, 268, PW, 212, '#3e8948'); for (let i = 0; i < 60; i++) { const x = hsh(i, 1, 7) * PW, y = 274 + hsh(i, 2, 7) * 190; LN([[x, y], [x + 2, y - 6]], '#63c74d', 2); } R(0, 266, PW, 4, '#63c74d'); const k = clamp(muelle((lt - 1.2) / .8), 0, 1.15), sus = clamp((lt - 1.45) * 3, 0, 1);
    // perro que se acerca y sale corriendo
    const dx = lt < 1.4 ? lerp(-40, 38, ss(clamp(lt / .7, 0, 1))) : 38 - ss(clamp((lt - 1.75) / .9, 0, 1)) * 130; g.save(); g.translate(dx, 262 - sus * Math.abs(Math.sin(t * 16)) * 6); sombra(0, 40, 30, .4); if (lt > 1.8) g.scale(-1, 1); for (const lx of [-20, -8, 10, 20]) masa([[[lx, 14], [lx + Math.sin(t * 16 + lx) * 5, 37], 8]], '#8b9bb4'); masa([[[-18, 6], [14, 4], 30]], '#8b9bb4'); LN([[-30, -2], [-40, -14 + Math.sin(t * 18) * 6]], C.ink, 9); LN([[-30, -2], [-40, -14 + Math.sin(t * 18) * 6]], '#8b9bb4', 6); O(24, -16, 19, 17, '#8b9bb4', C.ink); O(37, -9, 11, 8, '#c0cbdc', C.ink); O(45, -12, 4, 3, C.ink); O(12, -14, 7, 14, '#5a6988', C.ink); O(29, -20, sus > 0 ? 7 : 5, sus > 0 ? 8 : 5, C.white, C.ink); O(31, -20, 2, 2, C.ink); if (sus > 0) O(38, -1, 5, 5, '#733e39', C.ink); g.restore();
    gatoG(158, 262 - Math.max(0, k) * 10, t, Math.max(0, k)); if (lt > 1.25) { const q = lt - 1.25; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; LN([[158 + Math.cos(a) * (76 + q * 26), 240 + Math.sin(a) * (62 + q * 20)], [158 + Math.cos(a) * (90 + q * 28), 240 + Math.sin(a) * (74 + q * 22)]], C.white, 3); } } CARTEL(lt > 2.3 ? '¡QUÉ GRANDE!' : 'UN GATO, SÍ', lt > 2.3 ? C.crimson : C.navy, lt > 2.3 ? (lt - 2.3) * 6 : lt * 4); return [1.02 + .05 * qd(lt, dur), 145, 226]; },
  motivos(lt, dur, t) { R(0, 0, PW, PH, '#262b44'); GRAD(0, PH, ['#262b44', '#68386c', '#262b44']); const M = [[1.15, 74, 134, '#0099db', 'FRÍO'], [2.1, 198, 152, '#68386c', 'MIEDO'], [2.95, 112, 252, '#feae34', '...']]; for (const [t0, x, y, col, s] of M) { const a = muelle((lt - t0) / .8); if (a <= 0) continue; g.save(); g.translate(x, y + Math.sin(t * 2 + x) * 3); g.scale(a, a); O(3, 4, 54, 54, 'rgba(24,20,37,.5)'); O(0, 0, 53, 53, col, C.ink); O(-10, -14, 30, 22, 'rgba(255,255,255,.25)');
      if (s === 'FRÍO') { for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283 + t * .5, c = Math.cos(q), e = Math.sin(q); LN([[0, 0], [c * 30, e * 30]], C.white, 4); for (const d of [-1, 1]) LN([[c * 19, e * 19], [c * 27 - e * 8 * d, e * 27 + c * 8 * d]], C.white, 3); } } else if (s === 'MIEDO') { const v = Math.sin(t * 5) * 3; POLY([[-24, 28 + v], [-24, -8], [-14, -30], [14, -30], [24, -8], [24, 28 - v], [14, 20], [5, 29 + v], [-5, 20], [-15, 29]], C.white, C.ink); O(-9, -9, 5, 7, C.ink); O(9, -9, 5, 7, C.ink); O(0, 7, 6, 8, C.ink); } else { g.scale(4.4, 4.4); NOTA(-4, 6, C.red); }
      g.restore(); if (s !== '...') TXT(s, x, y + 66, C.white, 14); } NOTAS(40, 330, lt, lt > 2.9 ? 3 : 0, 120); NOTAS(228, 330, lt + .3, lt > 2.9 ? 3 : 0, 110); return [1.02 + .04 * qd(lt, dur), 135, 206]; },
};
// —— la tripa que ruge ——
function biblio(t) { R(0, 0, PW, 320, '#733e39'); for (let r = 0; r < 5; r++) { const y = 28 + r * 58; R(0, y, PW, 50, '#3e2731'); for (let i = 0, x = -4; x < PW; i++) { const w = 8 + (hsh(i, r, 2) * 7 | 0), h = 32 + hsh(i, r, 3) * 14; RO(x, y + 50 - h, w, h, ['#a22633', '#124e89', '#3e8948', '#b86f50', '#68386c', '#feae34'][(hsh(i, r, 4) * 6) | 0]); R(x + 2, y + 56 - h, w - 4, 2, '#ead4aa'); x += w + 2; } R(0, y + 50, PW, 6, '#b86f50'); R(0, y + 50, PW, 2, '#e4a672'); } g.globalAlpha = .28; R(0, 0, PW, 320, '#181425'); g.globalAlpha = 1; for (const x of [50, 220]) { R(x - 1, 0, 2, 26, C.ink); POLY([[x - 18, 40], [x + 18, 40], [x + 8, 24], [x - 8, 24]], '#3e8948', C.ink); brillo(x, 50, 64, '#fee761', .35); } }
const mesaB = (y) => { RO(-4, y, PW + 8, 20, '#b86f50'); R(0, y, PW, 4, '#e4a672'); R(0, y + 20, PW, PH - y, '#733e39'); for (let x = 20; x < PW; x += 46) R(x, y + 20, 2, 200, '#3e2731'); for (const [x, c] of [[46, '#a22633'], [224, '#124e89']]) { POLY([[x - 24, y - 3], [x, y + 3], [x, y - 7], [x - 22, y - 12]], C.white, C.ink); POLY([[x + 24, y - 3], [x, y + 3], [x, y - 7], [x + 22, y - 12]], C.white, C.ink); for (let i = 0; i < 2; i++) { LN([[x - 18, y - 8 + i * 3], [x - 4, y - 4 + i * 3]], '#8b9bb4', 1); LN([[x + 18, y - 8 + i * 3], [x + 4, y - 4 + i * 3]], '#8b9bb4', 1); } } };
const PANZA = Array.from({ length: 40 }, (_, i) => i / 40 * 6.283);
// estómago grande en corte: v = contracción que viaja, L = nivel, com = comida
function buche(t, o = {}) {
  GRAD(0, PH, ['#a22633', '#733e39', '#3e2731']); for (let i = 0; i < 30; i++) O(hsh(i, 1, 5) * PW, hsh(i, 2, 5) * PH, 10 + hsh(i, 3, 5) * 14, 8 + hsh(i, 3, 5) * 10, i % 2 ? '#a22633' : '#733e39'); const am = o.am ?? 1, X = 138, Y = 196, vib = o.vib || 0;
  const F = e => PANZA.map((a, i) => { let r = 1 + .05 * Math.sin(a * 3 + 1), rx = 84, ry = 74; const on = Math.max(0, Math.sin(a * 2 - t * 4.2)) ** 3 * .2 * am; r -= on; r += vib * Math.sin(t * 50 + i * 2) * .025; return [X + Math.cos(a) * (rx * r - e) + Math.sin(a) * 12, Y + Math.sin(a) * (ry * r - e) + -8 * Math.cos(a)]; });
  masa([[[168, 60], [166, 134], 30], [[62, 236], [34, 262], 28], [[34, 262], [18, 316], 28]], '#f6757a'); LN([[168, 60], [166, 140]], '#733e39', 13); LN([[66, 232], [34, 262], [18, 316]], '#733e39', 12); POLY(F(0), '#f6757a', C.ink); LN([...F(5), F(5)[0]], '#ead4aa', 3); POLY(F(12), '#733e39', C.ink); g.save(); g.beginPath(); F(13).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip(); const L = o.L ?? .5, yl = Y + 62 - L * 116, giro = o.giro || 0;
  if (L > .02) { const P = [[0, 480]]; for (let x = 40; x <= 240; x += 8) P.push([x, yl + Math.sin(x * .07 + t * 7) * (3 + am * 4) + (x - X) * giro * .12 * Math.sin(t * 5)]); P.push([270, 480]); POLY(P, '#63c74d'); LN(P.slice(1, -1), '#fee761', 3); for (let i = 0; i < 16; i++) { const a = t * (1.5 + giro * 3) + i * .8, r = 14 + (i * 13) % 50, x = X + Math.cos(a) * r, y = yl + 34 + Math.sin(a) * r * .55; O(x, y, 3 + i % 4, 3 + i % 4, '#a5e66b', C.white); } }
  if (o.com) for (let i = 0; i < 26; i++) { const x = X - 58 + (i * 29) % 118, y = Y + 54 - Math.floor(i / 7) * 21 + Math.sin(t * 2 + i) * 2; i % 3 === 0 ? (O(x, y, 13, 9, '#d77643', C.ink), O(x - 3, y - 3, 6, 3, '#e4a672')) : i % 3 === 1 ? (O(x, y, 9, 9, '#63c74d', C.ink), O(x - 2, y - 3, 3, 3, '#ead4aa')) : (RO(x - 9, y - 6, 18, 12, '#ead4aa'), R(x - 9, y - 6, 18, 4, '#b86f50')); }
  if (o.dentro) o.dentro(X, Y); g.restore(); const E = F(0); LN([E[25], E[27], E[29]].map(([x, y]) => [x + 7, y + 7]), '#ead4aa', 5); return { X, Y };
}
const RUGE = (x, y, lt, s = 1, col = C.yellow) => { const L = '¡GRRR!'; for (let i = 0; i < 6; i++) { const a = back(clamp((lt - i * .05) / .3, 0, 1), 2.4) * s; if (a <= 0) continue; g.save(); g.translate(x + (i - 2.5) * 21 * s, y + Math.sin(lt * 26 + i * 1.3) * 3); g.rotate(Math.sin(lt * 20 + i) * .12); g.scale(a, a); TXT(L[i], 0, 0, col, 27 + i % 2 * 5); g.restore(); } };
const vol = (n, x, y) => { RO(x - 34, y - 13, 68, 26, C.ink); for (let i = 0; i < 6; i++) RO(x - 28 + i * 10, y + 8 - (4 + i * 2), 7, 4 + i * 2, i < n ? (i > 3 ? C.red : C.lime) : '#3a4466'); };
const TRIPA = {
  idle(t) { biblio(t); tio(135, 190, { t }); mesaB(308); },
  ruge(lt, dur, t) { biblio(t); const q = lt - .18, on = q > 0 ? Math.exp(-q * .9) : 0, v = Math.sin(t * 55) * on * 2.2, cot = clamp((lt - .7) * 4, 0, 1); g.save(); g.globalAlpha = 1; for (const [x, m, p, r, l] of [[22, 1, '#feae34', '#68386c', '#b55088'], [250, -1, '#3e2731', '#b86f50', '#e4a672']]) tio(x, 208, { t, ojos: cot ? 'gran' : 'ab', boca: cot ? 'plana' : 'son', mira: cot ? m * 1.4 : 0, pelo: p, melena: x < 100, ropa: r, luz: l, sem: x }); g.restore(); tio(136 + v, 196, { t, ojos: 'gran', boca: 'mueca', mira: Math.sin(t * 7) * .9, ropa: '#feae34', luz: '#fee761', sudor: 1, hombros: 8 * cot, brazos: [[116 + v, 288], [158 + v, 290]] }); mesaB(312); ONDAS(136, 288, lt * 1.5, 3, 90, C.yellow, 4); RUGE(136, 252, q, .95); return [1.03 + .06 * qd(lt, dur) , 135 + v * .5, 214]; },
  hambre(lt, dur, t) { biblio(t); tio(120, 204, { t, ojos: 'ab', mira: 1, miraV: -1, boca: 'son', ropa: '#feae34', luz: '#fee761', brazos: [null, [160, 246]] }); mesaB(312); const a = back(lt / .4); g.save(); g.translate(196, 118); g.scale(a, a); O(-34, 52, 5, 5, C.white, C.ink); O(-24, 40, 8, 7, C.white, C.ink); for (const [x, y, r] of [[-26, 0, 25], [0, -13, 29], [27, 0, 25], [0, 13, 29]]) O(x, y, r + 1, r + 1, C.ink); for (const [x, y, r] of [[-26, 0, 25], [0, -13, 29], [27, 0, 25], [0, 13, 29]]) O(x, y, r, r, C.white); g.rotate(Math.sin(t * 6) * .1); O(-3, -3, 23, 16, '#b86f50', C.ink); O(-9, -8, 11, 6, '#e4a672'); masa([[[17, 7], [32, 16], 6]], '#ead4aa'); O(34, 14, 5, 5, C.white, C.ink); O(33, 20, 5, 5, C.white, C.ink); g.restore(); return [1.06, 140, 206]; },
  lava(lt, dur, t) { const w = clamp((lt - 2.7) * 3, 0, 1); buche(t, { L: .55, am: 1 + w * .4, giro: .4 + w }); for (const [x, y, d] of [[38, 180, 1], [238, 180, -1]]) { const p = Math.sin(t * 8.4) * 5; g.save(); g.translate(x + p * d, y); g.rotate(-d * Math.PI / 2); FLECHA(0, -14, 1, C.yellow, 1.1); g.restore(); } if (w > 0) { g.globalAlpha = w; const Xx = 138, Yy = 196; g.lineWidth = 15; g.strokeStyle = C.ink; g.beginPath(); g.ellipse(Xx, Yy, 88, 78, 0, 0, 6.2832); g.stroke(); g.lineWidth = 11; g.strokeStyle = '#c0cbdc'; g.stroke(); g.lineWidth = 3; g.strokeStyle = C.white; g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; O(Xx + Math.cos(a) * 88, Yy + Math.sin(a) * 78, 2.5, 2.5, C.ink); } g.globalAlpha = 1; } CARTEL(w > .5 ? '¡COMO UNA LAVADORA!' : 'APRIETA Y MUEVE', w > .5 ? C.navy : C.crimson, w > .5 ? (lt - 2.8) * 5 : lt * 4); return [1.02 + .07 * qd(lt, dur), 138, 206]; },
  lleno(lt, dur, t) { buche(t, { L: .1, am: .7, com: 1 }); ONDAS(138, 196, t * .8, 2, 26, '#c0cbdc', 2); vol(1, 218, 100); TXT('grr', 60, 104, '#c0cbdc', 11); CARTEL('LLENO', C.dgreen, lt * 5); return [1.03 + .03 * qd(lt, dur), 138, 206]; },
  tambor(lt, dur, t) { const on = lt > .95, q = lt - .95, b = on ? Math.max(0, Math.sin(q * 15)) ** 2 : 0; buche(t, { L: .06, am: 1, vib: on ? 1 + b * 2 : 0 }); if (on) { ONDAS(138, 196, q * 1.7, 4, 170, C.yellow, 5); RUGE(138, 196, q, 1.25); for (const d of [-1, 1]) { const y = 100 + (d > 0 ? b : 1 - b) * 24; LN([[138 + d * 92, y - 34], [138 + d * 52, y + 14]], C.ink, 9); LN([[138 + d * 92, y - 34], [138 + d * 52, y + 14]], '#e4a672', 6); O(138 + d * 52, y + 14, 9, 9, C.red, C.ink); } } vol(on ? 6 : 2, 218, 306 - 210); CARTEL('VACÍO', C.crimson, (lt - .3) * 5); const sh = on ? 2.5 + b * 3 : 0; return [1.02 + .06 * qd(lt, dur), 138 + Math.sin(t * 80) * sh, 206 + Math.cos(t * 70) * sh]; },
  limpia(lt, dur, t) { const B = lt > 2.2, br = clamp((lt - 3.2) / 1.7, 0, 1); buche(t, { L: 0, am: B ? 1.1 : .2, dentro: (X, Y) => { for (let i = 0; i < 16; i++) { const x0 = X - 46 + (i * 23) % 104, y0 = Y + 46 - (i * 11) % 22, lim = X + 78 - br * 160, x = Math.min(x0, lim - 12 - (i % 5) * 5); O(x, y0 + (x < x0 ? Math.sin(t * 20 + i) * 4 : 0), 5, 4, ['#d77643', '#63c74d', '#ead4aa'][i % 3], C.ink); } if (B) { const s = Math.sin(t * 13) * 7, x = X + 84 - br * 160 + s; LN([[x + 34, Y - 72], [x + 2, Y + 22]], C.ink, 9); LN([[x + 34, Y - 72], [x + 2, Y + 22]], '#e4a672', 6); POLY([[x - 6, Y + 18], [x + 12, Y + 24], [x + 6 - s * .6, Y + 58], [x - 26 - s, Y + 48]], C.yellow, C.ink); for (let i = 0; i < 4; i++) LN([[x - 2 + i * 3, Y + 24 + i], [x - 18 + i * 8 - s, Y + 48 + i * 2]], '#f77622', 1); R(x - 5, Y + 17, 17, 6, C.red); } } });
    if (B) for (let i = 0; i < 5; i++) { const k = (t * .7 + i / 5) % 1; O(lerp(62, 18, k), lerp(236, 316, k), 4, 4, ['#d77643', '#63c74d'][i % 2], C.ink); } { const a = back(lt / .4), x = 216, y = 118; g.save(); g.translate(x, y); g.scale(a * (B ? .8 : 1.15), a * (B ? .8 : 1.15)); O(0, 0, 33, 33, C.red, C.ink); O(0, 0, 27, 27, C.white, C.ink); for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; R(Math.cos(q) * 22 - 1, Math.sin(q) * 22 - 1, 3, 3, C.ink); } const h = ss(clamp(lt / 1.9, 0, 1)) * 2, q = h * 6.283 - 1.57, e = h / 12 * 6.283 - 1.57; LN([[0, 0], [Math.cos(e) * 12, Math.sin(e) * 12]], C.ink, 4); LN([[0, 0], [Math.cos(q) * 20, Math.sin(q) * 20]], C.red, 2); O(0, 0, 3, 3, C.ink); g.restore(); } CARTEL(B ? '¡A LIMPIAR!' : '2 HORAS DESPUÉS', B ? C.dgreen : C.plum, B ? (lt - 2.2) * 5 : lt * 4); return [1.02 + .05 * qd(lt, dur), 138, 206]; },
  peor(lt, dur, t) { biblio(t); const al = lt > 1.2; for (const [x, p, r, l] of [[22, '#feae34', '#68386c', '#b55088'], [250, '#3e2731', '#b86f50', '#e4a672']]) tio(x, 208, { t, ojos: 'ab', boca: 'son', miraV: .8, pelo: p, melena: x < 100, ropa: r, luz: l, sem: x }); tio(136, 196, { t, ojos: al ? 'gran' : 'ab', boca: al ? 'mueca' : 'son', miraV: al ? 1.3 : 0, ropa: '#feae34', luz: '#fee761', sudor: al, brazos: al ? [[116, 286], [158, 288]] : [null, null] }); mesaB(312); RO(82, 88, 108, 30, C.white); R(82, 88, 108, 6, '#0099db'); LN([[96, 88], [120, 62], [150, 62], [176, 88]], C.ink, 2); TXT('SILENCIO', 136, 106, C.ink, 16, C.white); return [1.03 + .1 * qd(lt, dur), 136, 214]; },
};
// —— el pie dormido: el pie es un personaje (planta de frente con cara) ——
function pieC(x, y, o = {}) { const t = o.t || 0; g.save(); g.translate(x, y); g.rotate(o.ang || 0); const s = o.s || 1, q = o.sq || 0; g.scale(s * (1 + q * .25), s * (1 - q * .3)); const c = o.col || C.skin, l = o.luz || '#f0c8a8', os = o.osc || C.skin2;
  masa([[[0, 34], [0, 36], 58], [[2, -24], [-2, -22], 74], [[0, 34], [0, -22], 54]], c); const D = [[-27, -66, 12], [-6, -72, 10], [11, -69, 9], [25, -61, 8], [36, -50, 7]]; D.forEach(([dx, dy, r], i) => { const m = (o.dedos || 0) * Math.sin(t * 13 + i * .9) * 5; O(dx + m * .5, dy + m, r, r + 3, c, C.ink); O(dx + m * .5 - 2, dy + m - 3, r * .4, r * .4, l); }); masa([[[0, 34], [0, -22], 50]], c); masa([[[2, -24], [-2, -22], 70]], c); LN([[0, 34], [0, -22]], c, 52); O(-12, -34, 13, 8, l); LN([[24, 44], [30, 20], [28, -4]], os, 4);
  for (const d of [-1, 1]) { O(d * 24, 4, 6, 4, C.pink); if (o.ojos === 'cer') LN([[d * 13 - 7, -10], [d * 13, -6], [d * 13 + 7, -10]], C.ink, 2.5); else { const r = o.ojos === 'gran' ? 11 : 9; O(d * 13, -10, r, r + 1, C.white, C.ink); O(d * 13 + (o.mira || 0) * 3, -9 + (o.miraV || 0) * 4, 4, 5, C.ink); R(d * 13 + (o.mira || 0) * 3 - 2, -11 + (o.miraV || 0) * 4, 2, 2, C.white); if (o.ojos === 'media') { R(d * 13 - r, -21, r * 2, r + 1, l); LN([[d * 13 - r, -11], [d * 13 + r, -11]], C.ink, 2); } } }
  const b = o.boca || 'son'; if (b === 'son') { POLY([[-9, 9], [9, 9], [5, 18], [-5, 18]], '#733e39', C.ink); O(0, 17, 3, 2, C.pink); } else if (b === 'o') { O(0, 14, 6, 7, '#733e39', C.ink); O(0, 17, 3, 2, C.pink); } else if (b === 'plana') LN([[-7, 13], [7, 13]], C.ink, 2.5); else LN([[-10, 14], [-5, 10], [0, 14], [5, 10], [10, 14]], C.ink, 2.5);
  if (o.gorro) { POLY([[-40, -44], [38, -40], [30, -66], [58, -86 + Math.sin(t * 3) * 3], [6, -92], [-28, -76]], '#124e89', C.ink); for (const [a, b2] of [[-12, -64], [14, -72], [30, -80]]) O(a, b2, 3, 3, C.yellow); O(60, -84 + Math.sin(t * 3) * 3, 8, 8, C.white, C.ink); masa([[[-38, -44], [38, -41], 11]], C.white); } g.restore(); }
const ZETAS = (x, y, t, n = 3) => { for (let i = 0; i < n; i++) { const k = (t * .45 + i / n) % 1; g.globalAlpha = Math.min(1, (1 - k) * 2.5); TXT('Z', x + k * 34 + Math.sin(k * 7) * 6, y - k * 70, i % 2 ? C.cyan : C.white, 13 + k * 17); g.globalAlpha = 1; } };
// pantalón que se sienta (el peso)
function trasero(x, y, sq = 0) { g.save(); g.translate(x, y); g.scale(1 + sq * .12, 1 - sq * .14); masa([[[-36, -190], [-36, -40], 84], [[36, -190], [36, -40], 84]], '#124e89'); R(-40, -190, 80, 140, '#124e89'); O(-34, -42, 38, 38, '#124e89'); O(34, -42, 38, 38, '#124e89'); LN([[0, -150], [0, -22]], '#193c3e', 4); for (const d of [-1, 1]) { POLY([[d * 18, -92], [d * 56, -92], [d * 54, -58], [d * 36, -48], [d * 20, -58]], '#0099db', C.ink); LN([[d * 22, -86], [d * 52, -86]], C.yellow, 1.5); LN([[d * 26, -20], [d * 54, -26]], '#0099db', 4); } RO(-80, -130, 160, 12, '#733e39'); RO(-9, -133, 18, 18, C.yellow); g.restore(); }
function cerebro(x, y, s, t, o = {}) { g.save(); g.translate(x, y); g.scale(s, s); const v = Math.sin(t * 3) * .02; g.scale(1 + v, 1 - v); for (const [a, b, r] of [[-20, -4, 20], [-4, -16, 20], [16, -9, 20], [22, 8, 16], [-12, 12, 18], [6, 13, 18]]) O(a, b, r + 1.5, r + 1.5, C.ink); for (const [a, b, r] of [[-20, -4, 20], [-4, -16, 20], [16, -9, 20], [22, 8, 16], [-12, 12, 18], [6, 13, 18]]) O(a, b, r, r, C.pink); for (const L of [[[-30, -8], [-20, -14], [-14, -6], [-4, -12]], [[0, -28], [6, -20], [16, -24], [22, -14]], [[-24, 12], [-14, 8], [-8, 18]], [[14, 20], [20, 12], [30, 12]]]) LN(L, '#b55088', 3); O(-14, -20, 7, 4, '#ead4aa'); for (const d of [-1, 1]) { O(d * 9, 1, 7, 8, C.white, C.ink); O(d * 9 + (o.mira || 0) * 3, 2, 3, 4, C.ink); } if (o.boca === 'o') O(0, 15, 4, 5, '#733e39', C.ink); else LN([[-5, 14], [0, 17], [5, 14]], C.ink, 2); g.restore(); }
const salonS = t => { GRAD(0, 300, ['#193c3e', '#124e89', '#0099db']); for (let x = 0; x < PW; x += 26) R(x, 0, 11, 300, 'rgba(24,20,37,.16)'); RO(24, 60, 62, 46, '#733e39'); RO(29, 65, 52, 36, '#feae34'); POLY([[29, 101], [48, 78], [60, 92], [68, 84], [81, 101]], '#be4a2f'); O(68, 76, 5, 5, C.yellow); R(0, 300, PW, 180, '#b86f50'); PISO(300, PH, 8, (i, a) => R(0, a, PW, 1, '#733e39')); O(135, 372, 150, 44, '#a22633', '#733e39'); O(135, 370, 128, 34, '#e43b44'); };
// pierna en corte: el nervio es un cable. ap = aplastado 0-1, sig = señal pasa
function piernaC(t, o = {}) { const ap = o.ap || 0; GRAD(0, PH, ['#193c3e', '#124e89', '#262b44']); const Y = 262; masa([[[-20, Y], [214, Y], 118]], C.skin); masa([[[-20, Y], [212, Y], 104]], '#a22633'); for (let i = 0; i < 7; i++) LN(Array.from({ length: 12 }, (_, k) => [k * 21 - 8, Y - 44 + i * 15 + Math.sin(k * .8 + i) * 3]), i % 2 ? '#e43b44' : '#be4a2f', 5); masa([[[-20, Y + 26], [206, Y + 26], 24]], '#ead4aa'); LN([[-10, Y + 20], [200, Y + 20]], C.white, 4);
  const N = x => Y - 18 + Math.sin(x * .05) * 3 + ap * 13 * Math.exp(-((x - 128) ** 2) / 900), P = Array.from({ length: 33 }, (_, i) => [i * 7 - 6, N(i * 7 - 6)]); LN(P, C.ink, 17); LN(P, C.amber, 14); LN(P.map(([x, y]) => [x, y - 3]), C.yellow, 5); if (ap > .3) { const p = P.filter(([x]) => x > 100 && x < 157); LN(p, C.ink, 17); LN(p, '#a22633', 17); LN(p, C.ink, lerp(17, 7, ap)); LN(p, C.red, lerp(14, 4, ap)); }
  for (let i = 0; i < 6; i++) { let k = (t * (o.vel || .7) + i / 6) % 1, x = 214 - k * 224; if (ap > .5 && x < 148) x = 150 + (i % 3) * 13; O(x, N(x), 7, 7, C.white, ap > .5 && x < 200 && x >= 150 ? C.red : '#0099db'); O(x, N(x), 3, 3, C.cyan); } return { N, Y }; }
const PIEZZ = {
  idle(t) { salonS(t); pieC(135, 220, { t }); },
  ay(lt, dur, t) { salonS(t); const s = Math.max(0, Math.sin(Math.min(1, Math.max(0, lt - .25) / .35) * 3.14)) * 12; RO(30, 128, 210, 170, '#3e8948'); masa([[[36, 200], [36, 290], 34], [[234, 200], [234, 290], 34]], '#63c74d'); RO(52, 226, 166, 40, '#63c74d'); g.save(); g.beginPath(); g.rect(0, 0, PW, 262); g.clip(); tio(135, 96 - s, { t, ojos: 'gran', boca: 'o', miraV: 1.3, cejas: 3, hombros: s * .5, pelo: '#feae34', brilloP: '#fee761', ropa: '#68386c', luz: '#b55088', brazos: [[70, 216 - s], [200, 216 - s]] }); g.restore(); const r = Math.sin(t * 2.2); pieC(135, 288 + r * 2, { t, s: .98 + r * .015, ojos: 'cer', boca: r > 0 ? 'o' : 'plana', gorro: 1, col: '#c0cbdc', luz: C.white, osc: '#8b9bb4' }); ZETAS(190, 236, t); return [1.02 + .07 * qd(lt, dur), 135, 224]; },
  linea(lt, dur, t) { GRAD(0, 300, ['#262b44', '#3a4466', '#5a6988']); R(0, 300, PW, 180, '#3a4466'); R(0, 300, PW, 3, '#8b9bb4'); const ro = lt > 2.5, q = lt - 2.5, des = lt > 1.7 ? back((lt - 1.7) / .4) : 0; RO(216, 150, 40, 52, '#c0cbdc'); RO(222, 158, 28, 36, C.white); O(230, 176, 3, 4, C.ink); O(242, 176, 3, 4, C.ink); const px = 206 - des * 34, py = 176 + des * 42, cab = Array.from({ length: 14 }, (_, i) => { const u = i / 13; return [lerp(142, px, u), lerp(268, py, u) + Math.sin(u * 3.14) * (30 + des * 16)]; }); LN(cab, C.ink, 9); LN(cab, C.amber, 6); g.save(); g.translate(px, py); g.rotate(des * .9); RO(-8, -9, 17, 18, '#5a6988'); R(9, -5, 7, 3, C.yellow); R(9, 3, 7, 3, C.yellow); g.restore(); if (lt > 1.7 && lt < 2.2) CHISPA(210, 176, (lt - 1.7) / .5, t); pieC(104, 236, { t, s: 1.12, ojos: lt < 1.1 ? 'cer' : 'gran', boca: ro ? 'mueca' : lt < 1.1 ? 'plana' : 'o', mira: lt > 1.6 ? 1.5 : 0, col: ro ? '#c0cbdc' : C.skin, luz: ro ? C.white : '#f0c8a8', osc: ro ? '#8b9bb4' : C.skin2, gorro: lt < 1.1 }); if (lt < 1) ZETAS(150, 170, t); if (ro) { const a = muelle(q / .7); g.save(); g.translate(135, 124); g.scale(a, a); RO(-46, -24, 92, 48, C.ink); for (let i = 0; i < 4; i++) RO(-34 + i * 15, 12 - (8 + i * 7), 10, 8 + i * 7, '#5a6988'); LN([[-38, -14], [30, 18]], C.ink, 8); LN([[-38, -14], [30, 18]], C.red, 5); g.restore(); CARTEL('SIN LÍNEA', C.crimson, q * 5); } return [1.02 + .06 * qd(lt, dur), 135, 212]; },
  nervio(lt, dur, t) { const b = back(clamp((lt - .5) / .75, 0, 1), 1.2), ap = clamp((lt - 1.05) / .35, 0, 1); piernaC(t, { ap }); pieC(234, 244, { t, s: .7, ang: .2, ojos: ap > .5 ? 'media' : 'ab', boca: ap > .5 ? 'plana' : 'son', mira: -1, col: ap > .8 ? '#c0cbdc' : C.skin, luz: ap > .8 ? C.white : '#f0c8a8', osc: ap > .8 ? '#8b9bb4' : C.skin2 }); trasero(128, lerp(30, 218, b), ap * (1 + Math.exp(-(lt - 1.2) * 5) * Math.sin(lt * 22) * .6)); if (lt > 1.9) etiqueta('NERVIO', 62, 246, 48, 206, (lt - 1.9) * 5); if (lt > 3.2) { const a = back((lt - 3.2) / .4); cerebro(42, 128, .82 * a, t, { mira: 1 }); LN([[42, 150], [30, 190], [8, 238]], C.ink, 7); LN([[42, 150], [30, 190], [8, 238]], C.amber, 4); } CARTEL(lt > 2.4 ? 'EL CABLE AL CEREBRO' : 'TE SIENTAS ENCIMA', lt > 2.4 ? C.rust : C.navy, lt > 2.4 ? (lt - 2.4) * 5 : lt * 4); const sh = lt > 1.05 ? Math.exp(-(lt - 1.05) * 7) * 5 : 0; return [1.02 + .06 * qd(lt, dur), 135 + Math.sin(t * 90) * sh, 212]; },
  nada(lt, dur, t) { GRAD(0, PH, ['#262b44', '#3a4466', '#262b44']); cerebro(70, 146, 1.25, t, { mira: Math.sin(t * 3) * 1.2, boca: 'o' }); for (let i = 0; i < 3; i++) TXT('?', 40 + i * 32, 90 - Math.abs(Math.sin(t * 3 + i)) * 10, i % 2 ? C.yellow : C.white, 20); LN([[84, 172], [96, 200], [108, 208]], C.ink, 9); LN([[84, 172], [96, 200], [108, 208]], C.amber, 6); LN([[140, 226], [146, 230], [152, 236]], C.ink, 9); LN([[140, 226], [146, 230], [152, 236]], C.amber, 6); for (const [x, y] of [[110, 209], [138, 225]]) for (let i = 0; i < 3; i++) LN([[x, y], [x + (x < 120 ? 6 : -6), y - 4 + i * 4]], C.yellow, 2); LN([[115, 206], [133, 228]], C.red, 4); LN([[133, 206], [115, 228]], C.red, 4); pieC(186, 246, { t, s: .98, ojos: 'media', boca: 'plana', col: '#c0cbdc', luz: C.white, osc: '#8b9bb4' }); const v = Math.sin(t * 12) * 13; g.save(); g.translate(224 + v, 172); g.rotate(-.7 + v * .02); LN([[0, 44], [0, -40]], C.ink, 5); LN([[0, 44], [0, -40]], '#ead4aa', 3); POLY([[0, 10], [15, -10], [12, -36], [0, -52], [-12, -36], [-15, -10]], C.pink, C.ink); for (let i = 0; i < 4; i++) { LN([[0, 2 - i * 11], [10, -8 - i * 11]], '#b55088', 2); LN([[0, 2 - i * 11], [-10, -8 - i * 11]], '#b55088', 2); } LN([[0, 8], [0, -46]], C.white, 2); g.restore(); CARTEL('CERO COSQUILLAS', C.plum, (lt - .6) * 5); return [1.03 + .05 * qd(lt, dur), 135, 206]; },
  senal(lt, dur, t) { const lev = ss(clamp((lt - .3) / .7, 0, 1)), ap = 1 - clamp((lt - .5) / .5, 0, 1), ll = clamp((lt - 1.7) / .5, 0, 1), h = clamp((lt - 2.9) * 4, 0, 1); piernaC(t, { ap, vel: lt > 1.5 ? 2.4 : .7 }); if (lt > 1.5) for (let i = 0; i < 9; i++) { const k = (t * 2.6 + i / 9) % 1; R(k * 214, 226 + hsh(i, 1, 2) * 40, 18, 3, C.yellow); } trasero(128, lerp(218, -40, lev), ap * .8); const vv = h ? Math.sin(t * 62) * 3 : 0; pieC(234 - h * 72 + vv, 244 - h * 12, { t, s: .72 + h * .52, ang: .2 * (1 - h) + (h ? Math.sin(t * 30) * .06 : 0), ojos: ll > .5 ? 'gran' : 'media', boca: h ? 'mueca' : ll > .5 ? 'o' : 'plana', col: ll > .5 ? (h ? C.pink : C.skin) : '#c0cbdc', luz: ll > .5 ? '#f0c8a8' : C.white, osc: ll > .5 ? C.red : '#8b9bb4', dedos: h }); if (h) for (let i = 0; i < 22; i++) { const a = hsh(i, 1, 6) * 6.283, k = (t * 1.8 + hsh(i, 2, 6)) % 1, r = 50 + k * 50, x = 162 + Math.cos(a) * r, y = 230 + Math.sin(a) * r * 1.05, s = (1 - k) * 6 + 1; LN([[x - s, y], [x + s, y]], i % 2 ? C.yellow : C.white, 2.5); LN([[x, y - s], [x, y + s]], i % 2 ? C.yellow : C.white, 2.5); } CARTEL(h ? '¡HORMIGUEO!' : lt > 1.5 ? 'VUELVE LA SEÑAL' : 'TE LEVANTAS', h ? C.crimson : lt > 1.5 ? C.dgreen : C.navy, h ? (lt - 2.9) * 6 : lt > 1.5 ? (lt - 1.5) * 5 : lt * 4); return [1.02 + .07 * qd(lt, dur), 135 + (h ? Math.sin(t * 70) * 2 : 0), 214]; },
  mueve(lt, dur, t) { salonS(t); const m = Math.max(0, 1 - lt / 1.9), a = Math.sin(t * 9) * .24 * (.35 + m); pieC(118, 246, { t, s: 1.15, ang: a, ojos: lt > 1.5 ? 'cer' : 'ab', boca: 'son', dedos: .4 + m }); for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const x = 118 + d * (72 + i * 13); LN([[x, 206 - i * 4], [x + d * 8, 226], [x, 246 + i * 4]], C.white, 3); } { const k = clamp(lt / 1.9, 0, 1), e = back(lt / .4); g.save(); g.translate(222, 128); g.scale(e, e); RO(-8, -44, 16, 10, '#8b9bb4'); O(0, 0, 34, 34, C.red, C.ink); O(0, 0, 27, 27, C.white, C.ink); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 25, -1.57, -1.57 + 6.283 * k); g.closePath(); g.fillStyle = '#63c74d'; g.fill(); const q = k * 6.283 - 1.57; LN([[0, 0], [Math.cos(q) * 21, Math.sin(q) * 21]], C.ink, 3); O(0, 0, 4, 4, C.ink); g.restore(); } CARTEL('2 MINUTOS', C.dgreen, (lt - .8) * 5); return [1.03 + .04 * qd(lt, dur), 135, 212]; },
  encima(lt, dur, t) { salonS(t); const b = clamp((lt - .55) / .45, 0, 1), y = lerp(-20, 236, b * b), pum = lt > 1, q = lt - 1; O(135, 318, 40 + b * 46, 12 + b * 6, 'rgba(24,20,37,.5)'); pieC(135, 262 + (pum ? 34 : 0), { t, s: 1.02, sq: pum ? 1.15 : 0, ojos: 'gran', boca: pum ? 'mueca' : 'o', miraV: -1.6 }); trasero(135, y, pum ? .5 + Math.exp(-q * 5) * Math.cos(q * 20) : 0); if (pum) for (let i = 0; i < 10; i++) { const d = i % 2 ? 1 : -1; O(135 + d * (60 + q * 60 + i * 4), 320 - i % 3 * 5, 9 * Math.max(0, 1 - q * 1.2), 7 * Math.max(0, 1 - q * 1.2), '#c0cbdc'); } const sh = pum ? Math.exp(-q * 6) * 7 : 0; return [1.03 + .05 * qd(lt, dur), 135 + Math.sin(t * 90) * sh, 220 + Math.cos(t * 80) * sh]; },
};
Object.assign(PIX, { decimo_px: DECIMO, sorteo_px: SORTEO, baile_px: BAILE, barca_px: BARCA, hipo_px: HIPO, gallina_px: GALLINA, tripa_px: TRIPA, pie_px: PIEZZ });
// ===================== 23/12/2026 · CUERPO: el vaho (¿por qué echas «humo» al respirar con frío?) =====================
const NIEVE = (t, n = 60, v = 22, ymax = PH) => { for (let i = 0; i < n; i++) { const z = .5 + hsh(i, 5, 3), y = (t * v * z + hsh(i, 1, 3) * ymax) % ymax; R(hsh(i, 2, 3) * PW + Math.sin(t * z * 1.3 + i) * 7, y, 1 + z * 1.4, 1 + z * 1.4, z > 1.2 ? C.white : '#c0cbdc'); } };
// calle de invierno de noche: edificios con ventanas, guirnalda, farola, acera en fuga y nieve
function calleFria(t) {
  GRAD(0, 300, ['#181425', '#262b44', '#3a4466']); for (let i = 0; i < 26; i++) R(hsh(i, 7, 1) * PW, hsh(i, 8, 1) * 90, 1, 1, Math.sin(t * 2 + i) > .3 ? C.white : '#8b9bb4');
  O(214, 44, 13, 13, '#ead4aa'); O(209, 40, 4, 3, '#c0cbdc'); O(219, 49, 3, 3, '#c0cbdc'); brillo(214, 44, 48, '#ead4aa', .18);
  // edificios del fondo (más oscuros) y del medio (con balcones)
  for (const [x, w, h, c] of [[-10, 70, 190, '#262b44'], [58, 56, 160, '#2a2f4a'], [112, 64, 205, '#262b44'], [174, 50, 150, '#2a2f4a'], [222, 60, 185, '#262b44']]) { const y = 300 - h; RO(x, y, w, h, c, C.ink); R(x, y, w, 3, '#3a4466'); for (let r = 0; r < 7; r++) for (let k = 0; k < 3; k++) { const wx = x + 7 + k * (w - 14) / 3, wy = y + 14 + r * 24; if (wy > 280) continue; const on = hsh(x, r, k) > .45; RO(wx, wy, 9, 12, on ? '#feae34' : '#193c3e'); if (on) { R(wx, wy, 9, 3, '#fee761'); brillo(wx + 4, wy + 6, 14, '#feae34', .22); } } }
  // guirnalda de luces de calle a calle
  for (const [y0, amp, ph] of [[70, 18, 0], [112, 14, 1]]) { const pts = []; for (let x = -5; x <= PW + 5; x += 6) pts.push([x, y0 + Math.sin(x / PW * Math.PI) * amp]); LN(pts, C.ink, 2); for (let i = 0; i < 12; i++) { const x = 8 + i * 23, y = y0 + Math.sin(x / PW * Math.PI) * amp + 3, on = Math.sin(t * 3 + i * 1.7 + ph) > -.2, col = [C.yellow, C.red, C.cyan, C.lime][(i + ph) % 4]; O(x, y, 2.5, 3, on ? col : '#5a6988', C.ink); if (on) brillo(x, y, 9, col, .45); } }
  // farola
  R(238, 150, 5, 150, C.ink); R(239, 150, 3, 150, '#3a4466'); RO(230, 136, 21, 18, '#5a6988'); R(233, 139, 15, 12, '#fee761'); POLY([[228, 136], [253, 136], [240, 126]], '#3a4466', C.ink); brillo(240, 146, 60, '#fee761', .35);
  // acera en fuga con bordillo nevado
  R(0, 296, PW, 184, '#5a6988'); PISO(300, PH, 9, (i, a, b) => { R(0, a, PW, 1, '#3a4466'); for (let k = -6; k < 7; k++) { const x = FUGA(135 + k * 30 + (i % 2) * 15, a, 300, PH, 2.6); R(x, a, 1, b - a, '#3a4466'); } }); R(0, 294, PW, 6, C.white); R(0, 299, PW, 2, '#c0cbdc'); for (let i = 0; i < 14; i++) O(i * 21 + 6, 295, 9, 3, C.white);
  brillo(240, 330, 90, '#fee761', .14);
}
// bufanda (va entre el cuello y la cabeza) y gorro de lana
const bufanda = (x, y) => () => { masa([[[x - 26, y + 50], [x + 26, y + 50], 15]], '#e43b44'); LN([[x - 24, y + 46], [x + 22, y + 46]], '#f6757a', 2); for (let i = -2; i <= 2; i++) R(x + i * 10 - 1, y + 44, 3, 12, C.white); masa([[[x + 14, y + 54], [x + 20, y + 96], 12]], '#e43b44'); for (const yy of [64, 76, 88]) R(x + 10, y + yy, 16, 3, C.white); for (let i = 0; i < 4; i++) R(x + 12 + i * 3, y + 98, 2, 6, '#e43b44'); };
function gorroLana(x, y, t) { g.beginPath(); g.arc(x, y - 12, 36, Math.PI, 0); g.closePath(); g.fillStyle = C.ink; g.fill(); g.beginPath(); g.arc(x, y - 12, 34, Math.PI, 0); g.closePath(); g.fillStyle = '#124e89'; g.fill(); for (let i = -2; i <= 2; i++) LN([[x + i * 12, y - 14], [x + i * 9, y - 40]], '#0099db', 2); RO(x - 37, y - 18, 74, 10, '#c0cbdc'); for (let i = 0; i < 9; i++) R(x - 34 + i * 8, y - 16, 3, 6, C.white); const b = Math.sin(t * 4) * 2; O(x + b, y - 50, 9, 9, C.white, C.ink); O(x - 3 + b, y - 53, 3, 3, '#ead4aa'); }
// nube de vaho: soplos que salen de (x0, y0) hacia dir, crecen, suben y se desvanecen. on(edad) = cuánto sale en cada instante
function vaho(x0, y0, lt, t, o = {}) {
  const dir = o.dir || 1, s = o.s || 1, n = o.n || 18, ini = o.ini ?? .2, fin = o.fin ?? 99, cols = o.cols || ['#8b9bb4', '#c0cbdc', C.white], vida = o.vida || 1.7;
  for (let i = n - 1; i >= 0; i--) { const nace = ini + i * (o.paso || .09); if (nace > lt || nace > fin) continue; const a = lt - nace; if (a > vida) continue; const k = a / vida, r = (4 + k * 22) * s * (.8 + hsh(i, 9, 1) * .4), x = x0 + dir * (a * 70 * s + Math.sin(a * 3 + i) * 4) * (1 - k * .3), y = y0 - a * 16 * s + Math.sin(i * 2.1 + t) * 3 * k;
    g.globalAlpha = clamp((1 - k) * 1.6, 0, 1) * (o.alfa ?? 1); O(x, y + r * .15, r, r * .8, cols[0]); O(x - r * .1, y, r * .86, r * .7, cols[1]); O(x - r * .3, y - r * .2, r * .45, r * .35, cols[2]); g.globalAlpha = 1; }
}
// molécula de agua (vapor): O azul con dos H blancas
const H2O = (x, y, a, s = 1) => { for (const d of [-1, 1]) O(x + Math.cos(a + d * .9) * 4.5 * s, y + Math.sin(a + d * .9) * 4.5 * s, 2.4 * s, 2.4 * s, C.white, C.ink); O(x, y, 3.6 * s, 3.6 * s, '#0099db', C.ink); R(x - 1.5 * s, y - 2 * s, 1.5, 1.5, '#2ce8f5'); };
// gotita con brillo
const GOTA = (x, y, r) => { O(x, y, r, r, '#0099db', C.ink); O(x - r * .1, y - r * .1, r * .7, r * .7, '#2ce8f5'); O(x - r * .35, y - r * .35, Math.max(1, r * .28), Math.max(1, r * .28), C.white); };
// nube cartoon con cara
function nubeCara(x, y, s, t, o = {}) { g.save(); g.translate(x, y); g.scale(s, s); const P = [[-30, 6, 18], [-12, -8, 22], [12, -10, 20], [30, 4, 17], [0, 10, 22]]; for (const [a, b, r] of P) O(a, b, r + 1.5, r + 1.5, C.ink); for (const [a, b, r] of P) O(a, b, r, r, '#c0cbdc'); for (const [a, b, r] of P) O(a - 2, b - 3, r - 3, r - 4, C.white); for (const d of [-1, 1]) { O(d * 10, 0, 4, 5, C.ink); R(d * 10 - 2, -3, 2, 2, C.white); O(d * 20, 8, 4, 2.5, C.pink); } if (o.boca === 'o') O(0, 10, 4, 5, '#733e39', C.ink); else LN([[-6, 8], [0, 13], [6, 8]], C.ink, 2); g.restore(); }
// termómetro: k 0-1
function termo(x, y, k, h = 60) { RO(x - 5, y - h, 10, h, C.white); O(x, y + 4, 9, 9, C.white, C.ink); const c = k > .5 ? C.red : '#0099db'; O(x, y + 4, 6, 6, c); R(x - 2, y - h * k + 2, 4, h * k, c); for (let i = 1; i < 5; i++) R(x + 5, y - h * i / 5, 4, 1, C.ink); }
const VX = 108, VY = 240;   // cabeza del protagonista en la calle (la boca queda en VY + 21)
const tioFrio = (t, o = {}) => { tio(VX, VY + (o.dy || 0), { t, ropa: '#3e8948', luz: '#63c74d', pelo: '#3e2731', antes: bufanda(VX, VY + (o.dy || 0)), brazos: o.brazos || [[62, 372], [154, 372]], ...o }); gorroLana(VX, VY + (o.dy || 0), t); };
const VAHO = {
  idle(t) { calleFria(t); tioFrio(t); NIEVE(t); },
  sopla(lt, dur, t) { calleFria(t); const ins = lt < .35, sq = lt > .35 ? Math.exp(-(lt - .35) * 4) * .5 : 0; tioFrio(t, { ojos: lt > .5 && lt < 2.2 ? 'gran' : 'ab', boca: ins ? 'son' : 'o', abre: ins ? 0 : 2, sq: -sq, mira: lt > .9 ? 1.4 : 0, cejas: lt > .9 ? 2 : 0, hombros: ins ? 4 : 0 }); vaho(VX + 6, VY + 22, lt, t, { ini: .35, n: 30, paso: .08, s: 1.15 }); NIEVE(t); return [1.02 + .06 * qd(lt, dur), 135, 230]; },
  dragon(lt, dur, t) { calleFria(t); const a = back(clamp(lt / .3, 0, 1), 2); // alas detrás
    if (a > 0) for (const d of [-1, 1]) { g.save(); g.translate(VX + d * 44, VY + 92); g.scale(d * a, a); g.rotate(-.2 + Math.sin(t * 9) * .12); POLY([[0, 0], [70, -70], [62, -40], [84, -36], [66, -14], [80, 0], [52, 10]], '#265c42', C.ink); POLY([[6, -2], [62, -58], [56, -36], [74, -32], [58, -14]], '#3e8948'); LN([[0, 0], [70, -70]], '#63c74d', 2); g.restore(); }
    tioFrio(t, { ojos: 'ab', boca: 'o', abre: 3, mira: 1.2, cejas: -2 });
    if (a > 0) for (const d of [-1, 1]) { g.save(); g.translate(VX + d * 20, VY - 44); g.scale(a, a); POLY([[-6, 4], [6, 4], [d * 9, -20]], '#feae34', C.ink); POLY([[-2, 3], [4, 3], [d * 6, -14]], '#fee761'); g.restore(); }
    const f = lt < 1.05; vaho(VX + 6, VY + 22, lt, t, { ini: .15, n: 16, paso: .05, s: 1.1, fin: 1.0, cols: f ? ['#be4a2f', '#f77622', '#fee761'] : ['#8b9bb4', '#c0cbdc', C.white] });
    if (lt > .95) TXT('?', 214, 150 + Math.sin(t * 6) * 3, C.yellow, 40); CARTEL('¿DRAGÓN?', C.dgreen, (lt - .2) * 5); NIEVE(t); return [1.06, 135, 226]; },
  pulmon(lt, dur, t) { const r = .5 - Math.cos(t * 2.2) * .5, cal = ss(clamp((lt - .7) / 1.2, 0, 1)), agua = clamp((lt - 2.3) / 1.2, 0, 1); torso(t, { resp: r });
    // aire que entra frío (azul) y se calienta dentro (naranja)
    for (let i = 0; i < 14; i++) { const k = (t * .5 + i / 14) % 1; const y = 40 + k * 90; O(135 + Math.sin(i * 2 + t * 5) * 3, y, 2.5, 2.5, k > .6 && cal > .3 ? '#f77622' : C.cyan, C.navy); }
    for (const d of [-1, 1]) for (let i = 0; i < 9; i++) { const a = t * .9 + i * .7, x = 135 + d * (34 + Math.cos(a) * 16 + (i % 3) * 6), y = 172 + Math.sin(a * 1.3) * 22 + (i % 2) * 10; O(x, y, 3, 3, cal > .5 ? (i % 2 ? '#f77622' : '#feae34') : C.cyan, C.ink); }
    if (agua > 0) for (const d of [-1, 1]) for (let i = 0; i < 6 * agua; i++) { const a = t * 1.4 + i * 1.1, x = 135 + d * (30 + Math.cos(a) * 20), y = 180 + Math.sin(a) * 26; H2O(x, y, t * 3 + i, .9); }
    if (cal > 0) brillo(135, 180, 90, '#f77622', cal * .3); termo(222, 150, lerp(.15, .85, cal), 64); TXT(cal > .5 ? 'CALOR' : 'FRÍO', 222, 172, cal > .5 ? C.amber : C.cyan, 10);
    etiqueta('PULMONES', 92, 190, 50, 236, (lt - .4) * 4); if (agua > 0) etiqueta('VAPOR DE AGUA', 158, 186, 196, 256, (lt - 2.6) * 4);
    CARTEL(lt > 2.3 ? '+ AGUA INVISIBLE' : 'AIRE CALENTITO', lt > 2.3 ? C.navy : C.rust, lt > 2.3 ? (lt - 2.3) * 5 : (lt - .3) * 4); return [1.18 - .12 * qd(lt, dur), 135, 186]; },
  choque(lt, dur, t) { // corte de lado: boca a la izquierda, frío a la derecha
    GRAD(0, PH, ['#124e89', '#0099db', '#124e89']); g.save(); g.beginPath(); g.rect(0, 0, 118, PH); g.clip(); GRAD(0, PH, ['#a22633', '#be4a2f', '#a22633']); brillo(40, 240, 120, '#f77622', .5); g.restore(); for (let i = 0; i < 26; i++) { const y = i * 19; POLY([[112 + Math.sin(t * 3 + i) * 3, y], [126 + Math.sin(t * 3 + i + 1) * 3, y + 10], [112 + Math.sin(t * 3 + i + 2) * 3, y + 19]], '#f6757a'); }
    NIEVE(t, 40, 16); // cara de perfil a la izquierda
    O(-26, 236, 84, 96, C.skin, C.ink); O(-36, 216, 60, 64, '#f0c8a8'); POLY([[52, 196], [72, 220], [54, 226]], C.skin, C.ink); O(24, 196, 7, 8, C.white, C.ink); O(28, 197, 3.4, 4, C.ink); LN([[14, 182], [32, 184]], '#3e2731', 3); O(40, 240, 12, 13, '#733e39', C.ink); O(41, 246, 6, 4, C.pink); for (let i = 0; i < 3; i++) R(-30 + i * 20, 296 - i * 4, 22, 14, '#e43b44'); O(10, 214, 9, 5, C.pink);
    // moléculas: rápidas en lo caliente, frenan en lo frío
    for (let i = 0; i < 22; i++) { const ph = (lt * .55 + hsh(i, 1, 4)) % 1, xs = 54 + ph * 260, cold = xs > 120, x = cold ? 120 + (xs - 120) * .55 : xs, j = cold ? 1.5 : 7, y = 240 + (hsh(i, 2, 4) - .5) * 70 * (1 + ph) + Math.sin(t * (cold ? 5 : 22) + i) * j; if (x > PW) continue; H2O(x, y, t * (cold ? 2 : 14) + i, 1.15); if (!cold) LN([[x - 12, y], [x - 6, y]], C.yellow, 1); }
    etiqueta('CALOR', 70, 170, 60, 132, (lt - .2) * 4); etiqueta('FRÍO', 200, 170, 210, 132, (lt - .6) * 4);
    CARTEL('¡CHOCA CON EL FRÍO!', C.navy, lt * 4); return [1.02 + .05 * qd(lt, dur), 150, 226]; },
  nube(lt, dur, t) { GRAD(0, PH, ['#124e89', '#0099db', '#124e89']); NIEVE(t, 40, 16); const j = ss(clamp((lt - .2) / 1.2, 0, 1)), cn = clamp((lt - 1.6) / .8, 0, 1), cara = lt > 2.45;
    const G = [[70, 200], [150, 180], [210, 236], [100, 274], [176, 296]]; if (cn < 1) G.forEach(([gx, gy], gi) => { g.globalAlpha = 1 - cn; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + t * .8 + gi, r = lerp(52, 6, j), x = gx + Math.cos(a) * r, y = gy + Math.sin(a) * r; H2O(x, y, t * 4 + i, 1); } if (j > .6) GOTA(gx, gy, lerp(3, 9, (j - .6) / .4)); g.globalAlpha = 1; });
    if (j > .7 && lt < 1.9) etiqueta('GOTITA', 150, 170, 150, 120, (lt - 1) * 4);
    if (cn > 0) { const s = cara ? .92 + muelle((lt - 2.45) / .6) * .28 : lerp(.3, .92, ss(cn)); nubeCara(140, 236 + Math.sin(t * 2) * 3, s * 1.7, t, { boca: cara ? 'o' : '' }); if (!cara) G.forEach(([gx, gy]) => GOTA(lerp(gx, 140, cn), lerp(gy, 236, cn), 9 * (1 - cn))); }
    if (cara) aro(140, 236, 98, 1, t); CARTEL(cara ? '¡UNA NUBE!' : 'SE JUNTAN EN GOTITAS', cara ? C.dgreen : C.navy, cara ? (lt - 2.45) * 6 : lt * 4); return [1.02 + .05 * qd(lt, dur), 140, 226]; },
  seco(lt, dur, t) { R(0, 0, PW, PH, C.ink); R(0, 296, PW, 184, '#5a6988'); R(0, 296, PW, 4, C.white); const sec = clamp((lt - .9) / .3, 0, 1);
    for (const [x0, hum] of [[0, 1], [136, 0]]) { g.save(); g.beginPath(); g.rect(x0, 66, 134, 234); g.clip(); if (hum) { GRAD(66, 356, ['#3a4466', '#5a6988', '#8b9bb4']); for (let i = 0; i < 18; i++) { const k = (t * .3 + hsh(i, 4, 1)) % 1; g.globalAlpha = .35; O(x0 + hsh(i, 5, 1) * 134, 90 + k * 260, 10 + hsh(i, 6, 1) * 12, 5, C.white); g.globalAlpha = 1; } } else { GRAD(66, 356, ['#181425', '#262b44', '#3a4466']); for (let i = 0; i < 14; i++) R(x0 + hsh(i, 7, 2) * 134, 80 + hsh(i, 8, 2) * 80, 1, 1, C.white); }
      R(x0, 262, 134, 40, '#5a6988'); R(x0, 260, 134, 4, C.white); g.translate(x0 + 60, 0); g.scale(.55, .55); g.translate(-VX, 96); tioFrio(t, { boca: 'o', abre: 1, ojos: hum ? 'ab' : 'media', mira: hum ? 1 : 0, brazos: [[60, 400], [156, 400]] }); g.restore(); g.save(); g.beginPath(); g.rect(x0, 66, 134, 234); g.clip();
      vaho(x0 + 66, 197, (lt * 1.3) % 2.2 + .25, t, { ini: .2, n: 22, paso: .07, s: .75, alfa: hum ? 1 : lerp(1, .12, sec) }); g.restore(); RO(x0 + 4, 70, 126, 22, hum ? '#124e89' : '#b86f50'); TXT(hum ? 'AIRE HÚMEDO' : 'AIRE SECO', x0 + 67, 82, C.white, 12);
      for (let i = 0; i < 5; i++) { const lleno = hum ? 1 : i < 1; O(x0 + 31 + i * 18, 112, 5, 6, lleno ? '#0099db' : '#3a4466', C.ink); POLY([[x0 + 27 + i * 18, 109], [x0 + 35 + i * 18, 109], [x0 + 31 + i * 18, 100]], lleno ? '#0099db' : '#3a4466'); } }
    R(134, 66, 2, 234, C.white); if (lt > 1.4) { const a = muelle((lt - 1.4) / .6); g.save(); g.translate(236, 150); g.scale(a, a); TXT('¿?', 0, 0, C.yellow, 26); g.restore(); }
    CARTEL(lt > 1.3 ? 'SECO: CASI NO SE VE' : 'MISMO FRÍO', lt > 1.3 ? C.rust : C.navy, lt > 1.3 ? (lt - 1.3) * 5 : lt * 4); return [1.02 + .04 * qd(lt, dur), 135, 210]; },
  fabrica(lt, dur, t) { calleFria(t); const P = .62, c = lt % P, fase = Math.floor(lt / P);
    // nubecitas con cara que suben y se quedan en el cielo
    for (let i = 0; i <= fase; i++) { const a = lt - i * P - .25; if (a < 0) continue; const e = ss(clamp(a / 1.4, 0, 1)), x = lerp(VX + 40, 40 + (i * 53) % 200, e), y = lerp(VY + 18, 120 + (i % 2) * 34, e); nubeCara(x, y + Math.sin(t * 2 + i) * 2, lerp(.2, .52, e), t, { boca: i % 2 ? 'o' : '' }); }
    const s = Math.exp(-c * 6); tioFrio(t, { boca: c < .3 ? 'o' : 'son', abre: c < .3 ? 2 : 0, ojos: 'ab', mira: -.6, miraV: -.8, sq: -s * .3, cejas: 1 });
    vaho(VX + 6, VY + 22, c + .2, t, { ini: .2, n: 5, paso: .05, s: .8, vida: .5 }); TXT('PUF', VX + 70, VY - 6 - c * 20, c < .35 ? C.white : 'rgba(0,0,0,0)', 13);
    CARTEL('FÁBRICA DE NUBES', C.dgreen, (lt - .9) * 5); NIEVE(t); return [1.06 - .04 * qd(lt, dur), 135, 226]; },
};
Object.assign(PIX, { vaho_px: VAHO });
// ===================== 23/12/2026 · HISTORIA: la ola de melaza de Boston (15/01/1919). Sin sangre: se sugiere, no se muestra =====================
const MZ = ['#3e2731', '#733e39', '#b86f50', '#feae34'];   // melaza: sombra, cuerpo, brillo, reflejo
// Boston 1919: cielo de invierno, puerto con mástiles, tren elevado, casas de ladrillo, adoquines en fuga
function boston(t, o = {}) {
  const gris = o.gris || 0; GRAD(0, 250, gris ? ['#3a4466', '#5a6988', '#8b9bb4'] : ['#5a6988', '#8b9bb4', '#c0cbdc']); O(60, 60, 16, 16, '#ead4aa'); brillo(60, 60, 50, '#ead4aa', .25);
  for (let i = 0; i < 3; i++) { const x = (t * 4 + i * 110) % 380 - 60; for (const [a, w] of [[0, 26], [16, 18], [-14, 16]]) O(x + a, 40 + i * 16, w, 6, '#c0cbdc'); }
  // puerto: agua y mástiles
  R(0, 196, PW, 20, '#124e89'); for (let i = 0; i < 8; i++) R(((i * 41 + t * 6) % 290) - 10, 202 + (i % 3) * 4, 12, 1, '#0099db'); for (const x of [176, 214, 246]) { R(x, 120, 2, 80, '#3e2731'); LN([[x, 124], [x + 22, 196]], '#3e2731', 1); RO(x - 18, 190, 36, 8, '#733e39'); }
  // casas de ladrillo
  for (const [x, w, h, c] of [[-6, 62, 120, '#a22633'], [54, 50, 96, '#be4a2f'], [102, 60, 110, '#a22633']]) { const y = 222 - h; RO(x, y, w, h, c); R(x, y, w, 5, '#733e39'); for (let r = 0; r < 12; r++) for (let k = 0; k < 6; k++) if ((r + k) % 3 === 0) R(x + k * 10 + (r % 2) * 5, y + 8 + r * 9, 6, 1, '#733e39'); for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { RO(x + 10 + k * (w - 28), y + 16 + r * 30, 10, 16, '#262b44'); R(x + 10 + k * (w - 28), y + 16 + r * 30, 10, 3, '#5a6988'); } }
  // tren elevado: vigas de hierro de lado a lado
  RO(-4, 150, PW + 8, 12, '#3a4466'); R(0, 150, PW, 3, '#5a6988'); for (let x = 6; x < PW; x += 44) { RO(x, 162, 6, 64, '#3a4466'); LN([[x + 3, 164], [x + 25, 190]], '#3a4466', 2); LN([[x + 41, 164], [x + 19, 190]], '#3a4466', 2); } for (let x = 0; x < PW; x += 8) R(x, 156, 4, 2, '#262b44');
  if (!o.sinTren) { const tx = ((t * 40) % 520) - 200; RO(tx, 128, 96, 22, '#3e8948'); R(tx, 128, 96, 4, '#63c74d'); for (let i = 0; i < 6; i++) RO(tx + 6 + i * 15, 133, 9, 8, '#feae34'); }
  // adoquines en fuga
  R(0, 222, PW, 258, '#5a6988'); PISO(224, PH, 14, (i, a, b) => { for (let k = -9; k < 10; k++) { const x0 = 135 + (k + (i % 2) * .5) * 16, P = [[FUGA(x0, a, 224, PH), a], [FUGA(x0 + 15, a, 224, PH), a], [FUGA(x0 + 15, b, 224, PH), b - 1], [FUGA(x0, b, 224, PH), b - 1]]; POLY(P, hsh(k, i, 6) > .6 ? '#8b9bb4' : '#7484a0'); LN([P[0], P[1]], '#c0cbdc', 1); } });
  if (gris) { g.globalAlpha = .35 * gris; R(0, 0, PW, PH, '#262b44'); g.globalAlpha = 1; }
}
// ola de melaza: frente en x = xf (avanza hacia la derecha), altura h, cresta que se riza
function olaMelaza(xf, h, t, o = {}) { const base = o.base || 340, cr = base - h, P = [[-10, PH]]; for (let x = -10; x <= xf - 10; x += 6) { const u = (x + 10) / (xf + 10), y = base - h * (.45 + .55 * u * u) + Math.sin(x * .08 + t * 5) * 5 * (1 - u); P.push([x, y]); }
  P.push([xf - 4, cr - 4], [xf + 14, cr - 8], [xf + 30, cr + 2], [xf + 36, cr + 20], [xf + 26, cr + 34], [xf + 18, cr + 30], [xf + 22, cr + 50], [xf + 34, base - h * .3], [xf + 44, base - 10], [xf + 60, base + 6], [xf + 70, PH]); POLY(P, MZ[1], C.ink);
  O(xf + 20, cr + 20, 9, 8, MZ[0]); LN([[xf - 2, cr + 2], [xf + 14, cr - 2], [xf + 27, cr + 8]], MZ[3], 3);
  LN(P.slice(1, -10).map(([x, y]) => [x, y + 8]), MZ[2], 5); LN(P.slice(1, -10).map(([x, y]) => [x, y + 3]), MZ[3], 2); for (let i = 0; i < 12; i++) { const k = (t * .5 + i / 12) % 1, x = lerp(0, xf - 10, (i * 37 % 100) / 100); LN([[x, base - h * .3 + k * 120], [x + 6, base - h * .3 + k * 120 + 14]], i % 2 ? MZ[0] : MZ[2], 3); }
  for (let i = 0; i < 14; i++) { const k = (t * 1.6 + i / 14) % 1, x = xf + 30 + Math.cos(i * 1.3) * 14 + k * 40, y = cr + 10 - Math.sin(k * 3.14) * 46 + k * 50; O(x, y, 4.5 - k * 2.5, 4.5 - k * 2.5, MZ[1], C.ink); } }
// depósito: cilindro de 15 m con remaches; k = presión (se hincha), roto 0-1
function deposito(x, y, w, h, t, k = 0, roto = 0) { const hw = w / 2 * (1 + k * .06 + (k > .5 ? Math.sin(t * 40) * .01 : 0));
  if (roto > 0) { // dos mitades que se abren
    for (const d of [-1, 1]) { g.save(); g.translate(x + d * hw * .5, y + h); g.rotate(d * roto * .7); RO(-hw * .5 - (d < 0 ? 0 : 0), -h, hw, h, '#8b9bb4'); R(-hw * .5, -h, hw * .3, h, '#c0cbdc'); for (let r = 0; r < 8; r++) for (let c = 0; c < 3; c++) O(-hw * .4 + c * hw * .38, -h + 10 + r * h / 8, 1.6, 1.6, C.ink); g.restore(); } return; }
  O(x, y + h, hw, 12, '#3a4466', C.ink); RO(x - hw, y, hw * 2, h, '#8b9bb4'); R(x - hw, y, hw * .5, h, '#c0cbdc'); R(x + hw * .6, y, hw * .4, h, '#5a6988'); O(x, y, hw, 12, '#c0cbdc', C.ink); O(x, y, hw - 6, 8, '#8b9bb4');
  for (let r = 0; r < 9; r++) { LN([[x - hw, y + 14 + r * h / 9], [x + hw, y + 14 + r * h / 9]], '#5a6988', 1); for (let c = 0; c < 9; c++) { const px = x - hw + 6 + c * (hw * 2 - 12) / 8, pop = k > .6 && hsh(r, c, 3) > 1.15 - k * .4; if (!pop) O(px, y + 12 + r * h / 9, 1.6, 1.6, C.ink); } }
  if (k > .3) for (let i = 0; i < 3; i++) { const yy = y + h * (.4 + i * .2), L = [[x - hw * .2, yy]]; for (let j = 1; j < 6; j++) L.push([x - hw * .2 + j * 6 * (i % 2 ? 1 : -1) * k, yy + (j % 2 ? 4 : -4)]); LN(L, C.ink, 2); if (k > .6) for (let j = 0; j < 2; j++) { const q = (t * 2 + j * .5 + i * .3) % 1; O(x - hw * .2 + (i % 2 ? 1 : -1) * 10, yy + q * 30, 2, 4, MZ[1], C.ink); } }
  RO(x - 18, y + h * .42, 36, 14, '#ead4aa'); TXT('MELAZA', x, y + h * .42 + 7, MZ[1], 9, '#ead4aa'); }
// vecino de 1919 que corre (gorra, abrigo)
const vecino = (x, y, f, s, ropa, o = {}) => { sombra(x, y + 1, 13 * s, .35); g.save(); g.translate(x, y); g.scale(s * (o.lado || 1), s); figura(o.pose || corre(f), { ropa, pierna: '#3e2731', piel: C.skin, pelo: '#3e2731', manga: .9, mujer: o.mujer, chistera: o.sombrero }); g.restore(); };
// medidor de velocidad
function velocimetro(x, y, k, txt) { O(x, y, 34, 34, C.ink); O(x, y, 31, 31, '#ead4aa'); for (let i = 0; i <= 8; i++) { const a = Math.PI * (.8 + i / 8 * 1.4); LN([[x + Math.cos(a) * 22, y + Math.sin(a) * 22], [x + Math.cos(a) * 28, y + Math.sin(a) * 28]], i > 5 ? C.red : C.ink, 2); } const a = Math.PI * (.8 + k * 1.4); LN([[x, y], [x + Math.cos(a) * 24, y + Math.sin(a) * 24]], C.red, 3); O(x, y, 4, 4, C.ink); RO(x - 30, y + 14, 60, 16, C.ink); TXT(txt, x, y + 22, C.yellow, 12); }
// tarro con cuchara y gota que cae; v = velocidad de la gota (1 normal, 0.1 lentísima)
function tarro(x, y, s, t, v = 1, frio = 0) { g.save(); g.translate(x, y); g.scale(s, s); const ph = (t * v) % 1.6, L = 40 + ph * 40;
  LN([[-40, -94], [6, -62]], C.ink, 8); LN([[-40, -94], [6, -62]], '#c0cbdc', 5); O(14, -58, 16, 9, '#c0cbdc', C.ink); O(14, -60, 12, 5, MZ[1]); LN([[14, -52], [14, -52 + L * .6]], C.ink, 8 - ph * 2); LN([[14, -52], [14, -52 + L * .6]], MZ[1], 6 - ph * 2); O(14, -52 + L * .6, 6, 7, MZ[1], C.ink); O(12, -54 + L * .6, 2, 2, MZ[3]);
  POLY([[-30, -20], [30, -20], [26, 40], [-26, 40]], 'rgba(192,203,220,.5)', C.ink); POLY([[-27, 0], [27, 0], [24, 37], [-24, 37]], MZ[1]); R(-26, 0, 52, 3, MZ[2]); R(-22, -16, 5, 50, C.white); RO(-34, -28, 68, 10, '#be4a2f'); RO(-20, 12, 40, 18, '#ead4aa'); TXT('MELAZA', 0, 21, MZ[1], 8, '#ead4aa'); if (frio) for (let i = 0; i < 5; i++) R(-24 + i * 11, -2, 6, 2, C.white); g.restore(); }
// bota atascada con hilos de melaza
function botaPega(x, y, k, t) { const tir = Math.sin(t * 5) * .5 + .5, up = tir * 14 * (1 - k * .8); for (let i = 0; i < 5; i++) LN([[x - 16 + i * 8, y - up + 22], [x - 18 + i * 9, y + 30]], MZ[1], 3 + k * 3); masa([[[x, y - 120 - up], [x, y - 10 - up], 24]], '#3a4466'); RO(x - 18, y - 16 - up, 40, 30, '#3e2731'); R(x - 18, y - 16 - up, 40, 5, '#5a6988'); O(x + 22, y + 2 - up, 10, 12, '#3e2731', C.ink); }
const MELAZA = {
  idle(t) { boston(t); },
  ola(lt, dur, t) { boston(t); const xf = lerp(-40, 150, ss(clamp(lt / 3.6, 0, 1))), h = 140 + Math.sin(t * 3) * 5;
    // vecinos que huyen delante de la ola (siempre por delante)
    for (const [d, r, sx, m] of [[0, '#124e89', 1, 0], [.4, '#3e8948', .9, 1], [.8, '#68386c', .85, 0]]) { const x = Math.min(250 - d * 40, Math.max(xf + 80 + d * 45, 110 + d * 50)); vecino(x, 296 + d * 14, lt * 9 + d * 3, 1.6 * sx, r, { mujer: m }); }
    olaMelaza(xf, h, t); CARTEL('BOSTON · 1919', C.dbrown, lt * 4); const sh = Math.max(0, 1 - Math.abs(lt - 2) / 2) * 2.5; return [1.02 + .05 * qd(lt, dur), 135 + Math.sin(t * 60) * sh, 240]; },
  jarabe(lt, dur, t) { GRAD(0, PH, ['#ead4aa', '#e4a672', '#b86f50']); for (let x = 0; x < PW; x += 30) R(x, 0, 14, 300, 'rgba(184,111,80,.25)'); R(0, 300, PW, 180, '#733e39'); R(0, 300, PW, 4, '#b86f50'); brillo(135, 220, 140, '#fee761', .3); tarro(140, 268, 1.7, t, .7); if (lt > .6) TXT('?', 214, 130 + Math.sin(t * 6) * 3, C.dbrown, 40, C.white); CARTEL('¿UN JARABE?', C.dbrown, lt * 4); return [1.02 + .06 * qd(lt, dur), 135, 230]; },
  revienta(lt, dur, t) { boston(t, { sinTren: 1 }); const T0 = 1.5, q = lt - T0, k = clamp(lt / T0, 0, 1);
    if (q < 0) deposito(150, 94, 104, 150, t, k); else { deposito(150, 94, 104, 150, t, 1, ss(clamp(q / .5, 0, 1))); const xf = lerp(150, 260, clamp(q / 1.4, 0, 1)); olaMelaza(xf, 120 + Math.sin(t * 4) * 4, t); GRITO('¡CRAC!', 135, 116, q / .5 + .1, C.yellow, q < 1 ? 1 : Math.max(0, 1 - (q - 1) * 3)); }
    if (q < 0) { etiqueta('15 METROS', 98, 140, 52, 116, (lt - .2) * 4); } else if (q > 1) { const a = back(clamp((q - 1) / .4, 0, 1)); g.save(); g.translate(60, 200); g.scale(a, a); velocimetro(0, 0, .2 + .8 * ss(clamp((q - 1) / 1.2, 0, 1)), '56 KM/H'); g.restore(); }
    CARTEL(q > 1 ? '¡56 KM/H!' : 'DEPÓSITO GIGANTE', q > 1 ? C.crimson : C.dbrown, q > 1 ? (q - 1) * 5 : lt * 4); const sh = q > 0 ? Math.exp(-q * 4) * 7 : (k > .7 ? 1 : 0); return [1.02 + .05 * qd(lt, dur), 135 + Math.sin(t * 90) * sh, 230 + Math.cos(t * 80) * sh]; },
  atrapa(lt, dur, t) { boston(t, { gris: 1, sinTren: 1 }); // la calle cubierta: nada explícito
    POLY([[0, PH], [0, 262], ...Array.from({ length: 28 }, (_, i) => [i * 10, 258 + Math.sin(i * .9 + t) * 3]), [PW, 262], [PW, PH]], MZ[1], C.ink); LN(Array.from({ length: 28 }, (_, i) => [i * 10, 262 + Math.sin(i * .9 + t) * 3]), MZ[2], 3);
    // carro volcado, rueda y sombreros flotando
    g.save(); g.translate(56, 268); g.rotate(-.3); RO(-30, -20, 60, 22, '#733e39'); g.restore(); O(204, 262, 20, 20, '#3e2731', C.ink); O(204, 262, 15, 15, MZ[1]); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; LN([[204, 262], [204 + Math.cos(a) * 15, 262 + Math.sin(a) * 15]], '#3e2731', 2); } for (const [x, s] of [[130, 1], [168, .8], [92, .7]]) { const y = 270 + Math.sin(t * 1.5 + x) * 2; g.save(); g.translate(x, y); g.scale(s, s); O(0, 0, 14, 4, '#262b44', C.ink); O(0, -5, 8, 6, '#262b44', C.ink); g.restore(); }
    const a = muelle(clamp((lt - 1.2) / .8, 0, 1)); if (a > 0) { g.save(); g.translate(135, 218); g.scale(a, a); RO(-60, -28, 120, 56, '#3a4466', C.ink); R(-60, -28, 120, 4, '#8b9bb4'); TXT('21', 0, -6, C.white, 26, C.ink); TXT('VÍCTIMAS', 0, 16, '#c0cbdc', 11, C.ink); g.restore(); }
    for (let i = 0; i < 20; i++) { const y = (t * 10 + hsh(i, 3, 9) * 480) % 480; R(hsh(i, 4, 9) * PW, y, 1, 1, '#c0cbdc'); } return [1.06 - .04 * qd(lt, dur), 135, 260]; },
  espesa(lt, dur, t) { const f = ss(clamp((lt - .3) / 1.6, 0, 1)); boston(t, { gris: .6, sinTren: 1 }); R(0, 250, PW, 230, MZ[1]); for (let i = 0; i < 14; i++) { const y = 260 + i * 16; LN(Array.from({ length: 19 }, (_, k) => [k * 15, y + Math.sin(k * .7 + t * (3 - f * 2.8) + i) * (4 - f * 3)]), i % 2 ? MZ[2] : MZ[0], 2); } R(0, 250, PW, 3, MZ[3]);
    for (let i = 0; i < 30 * f; i++) { const x = hsh(i, 1, 2) * PW, y = 262 + hsh(i, 2, 2) * 200; R(x, y, 3, 1, '#c0cbdc'); }
    { const lu = Math.sin(t * (6 - f * 4)) * (1 - f * .7); vecino(104, 300, 0, 2.3, '#124e89', { pose: mezcla(P_PIE, { c: [0, 2], l: lu * .25, h: .2, mi: [-17, -46 + lu * 6], md: [17, -46 - lu * 6], pi: [-5, 0], pd: [5, 0] }, .9) }); O(104, 302, 34, 9, MZ[1], C.ink); O(100, 299, 22, 4, MZ[2]); for (let i = 0; i < 4; i++) LN([[86 + i * 11, 296], [84 + i * 12, 280 + lu * 4]], MZ[1], 2 + f * 2); TXT('¡UF!', 160, 200 + Math.sin(t * 5) * 3, C.yellow, 16); } termo(220, 220, lerp(.6, .12, f), 70); NIEVE(t, 30, 14, 250);
    CARTEL(f > .6 ? '¡ESPESA COMO CEMENTO!' : 'FRÍO DE ENERO', f > .6 ? C.dbrown : C.navy, f > .6 ? (lt - 1.3) * 5 : lt * 4); return [1.02 + .06 * qd(lt, dur), 135, 236]; },
  diez(lt, dur, t) { GRAD(0, PH, ['#262b44', '#3a4466', '#262b44']); R(0, 290, PW, 190, '#733e39'); const c = ss(clamp((lt - .3) / 1, 0, 1));
    R(0, 290, PW, 4, '#b86f50'); tarro(72, 262, 1.05, t, 1.3); tarro(200, 262, 1.05, t, lerp(1.3, .13, c), c > .5); RO(30, 96, 84, 22, '#be4a2f'); TXT('+ CALOR', 72, 107, C.white, 12); RO(158, 96, 84, 22, '#124e89'); TXT('−10 °C', 200, 107, C.white, 12);
    if (lt > 1.4) { const a = muelle((lt - 1.4) / .7); g.save(); g.translate(135, 150); g.scale(a, a); g.rotate(-.08); RO(-46, -20, 92, 40, C.yellow); TXT('×10', 0, 1, C.dbrown, 28, C.yellow); g.restore(); TXT('MÁS ESPESA', 135, 180, C.yellow, 11); }
    CARTEL('DIEZ GRADOS MENOS', C.navy, lt * 4); return [1.02 + .05 * qd(lt, dur), 135, 232]; },
  salir(lt, dur, t) { boston(t); const xf = lerp(-90, 40, ss(clamp(lt / 3.2, 0, 1))); // vuelve el principio: la ola asoma de nuevo
    { const lu = Math.sin(t * 7); vecino(196, 300, 0, 2, '#68386c', { pose: mezcla(P_PIE, { c: [0, 2], l: lu * .2, h: -.2, mi: [-16, -50 + lu * 5], md: [16, -50 - lu * 5], pi: [-5, 0], pd: [5, 0] }, .9), mujer: 1 }); O(196, 302, 30, 8, MZ[1], C.ink); } olaMelaza(xf, 130, t);
    CARTEL('¡NO HAY QUIEN SALGA!', C.dbrown, (lt - .3) * 4); return [1.04 + .04 * qd(lt, dur), 135, 236]; },
};
Object.assign(PIX, { melaza_px: MELAZA });
// ===================== 23/12/2026 · DEPORTES: el Boxing Day (fútbol el 26 de diciembre en Inglaterra; 26/12/1963: 66 goles en 10 partidos) =====================
// marcador antiguo de casillas: equipos y goles
function marcador(x, y, w, a, b, na, nb, o = {}) { RO(x - w / 2, y - 26, w, 52, '#262b44'); R(x - w / 2, y - 26, w, 4, '#5a6988'); for (const [lx, nm, n, c] of [[-1, a, na, o.ca || C.red], [1, b, nb, o.cb || C.blue]]) { RO(x + lx * w * .25 - 24, y - 18, 48, 12, c); TXT(nm, x + lx * w * .25, y - 12, C.white, 9); RO(x + lx * w * .25 - 15, y - 3, 30, 24, C.ink); TXT(String(n), x + lx * w * .25, y + 9, C.yellow, 20); } TXT('-', x, y + 8, C.white, 16); }
// caja de Navidad con lazo que se abre (k 0-1)
function cajaN(x, y, s, k, t) { g.save(); g.translate(x, y); g.scale(s, s); RO(-30, -20, 60, 44, '#a22633'); R(-30, -20, 60, 6, '#e43b44'); R(-5, -20, 10, 44, C.yellow); const a = k * 1.2; g.save(); g.translate(-34, -20); g.rotate(-a); RO(0, -12, 68, 12, '#e43b44'); R(29, -12, 10, 12, C.yellow); if (k < .3) { O(34, -18, 9, 6, C.yellow, C.ink); O(26, -16, 6, 5, C.yellow, C.ink); O(42, -16, 6, 5, C.yellow, C.ink); } g.restore(); if (k > .3) for (let i = 0; i < 6; i++) { const q = (t * .8 + i / 6) % 1; R(-20 + i * 8, -24 - q * 40, 3, 3, [C.yellow, C.white, C.cyan][i % 3]); } g.restore(); }
// turrón: barra con almendras
function turron(x, y, s, mord = 0) { g.save(); g.translate(x, y); g.scale(s, s); RO(-30, -10, 60, 20, '#ead4aa'); R(-30, -10, 60, 4, C.white); for (let i = 0; i < 7; i++) O(-24 + i * 8, 2 + (i % 2) * 3, 3, 2, '#b86f50', '#733e39'); if (mord) for (let i = 0; i < 3; i++) O(30, -6 + i * 7, 5, 4, '#3e8948'); RO(-32, -12, 6, 24, '#feae34'); g.restore(); }
// pueblo pequeño con su estadio
function pueblo(x, y, s, col, t) { g.save(); g.translate(x, y); g.scale(s, s); for (const [dx, h, c] of [[-30, 22, '#be4a2f'], [-14, 30, '#a22633'], [18, 24, '#be4a2f'], [32, 18, '#733e39']]) { RO(dx - 7, -h, 14, h, c); POLY([[dx - 9, -h], [dx + 9, -h], [dx, -h - 9]], '#3e2731', C.ink); R(dx - 2, -h + 6, 4, 4, Math.sin(t * 3 + dx) > 0 ? '#feae34' : '#262b44'); } O(0, 8, 26, 12, col, C.ink); O(0, 7, 18, 7, '#3e8948'); R(-1, 1, 2, 12, C.white); for (const d of [-1, 1]) { R(d * 26, -20, 2, 24, '#3a4466'); brillo(d * 26, -20, 14, '#fee761', .5); } g.restore(); }
const P_SANTA = { gorro: true };
const BOXING = {
  idle(t) { estadioN(t, 1); },
  toca(lt, dur, t) { estadioN(t, 1); const f = lt * 3.1, bx = lerp(60, 200, (lt * .35) % 1), by = 292 - Math.abs(Math.sin(lt * 5)) * 26;
    jugadorR(lerp(40, 150, (lt * .35) % 1), 318, f, 1.9, '7', { ropa: '#a22633', rayas: '', calzon: C.white, gorro: true, cara: 1 }); jugadorR(lerp(230, 170, (lt * .35) % 1), 304, f + 1.3, 1.7, '4', { ropa: '#124e89', rayas: '', calzon: C.white, gorro: true, lado: -1, cara: 1 }); balonP(bx, by, 6, lt * 9);
    CARTEL('26 DE DICIEMBRE', C.crimson, lt * 4); return [1.02 + .05 * qd(lt, dur), 135, 262]; },
  turron(lt, dur, t) { comedor(t); const m = Math.sin(t * 9) > 0; tio(126, 210, { t, ojos: lt > .8 ? 'media' : 'ab', boca: m && lt < .9 ? 'o' : 'son', sudor: lt > .9, ropa: '#a22633', luz: '#e43b44', hombros: 2, brazos: [[96, 306], [176, 250]], antes: () => {} }); turron(190, 240, 1.2, 1); mesaN(t, 312); { const p = Math.sin(t * 3) * .03 + 1.12; g.save(); g.translate(126, 320); g.scale(p, p); O(0, 0, 60, 26, '#a22633', C.ink); O(-14, -8, 24, 10, '#e43b44'); g.restore(); } for (let i = 0; i < 3; i++) TXT('?', 60 + i * 30, 120 - Math.abs(Math.sin(t * 3 + i)) * 8, i % 2 ? C.white : C.yellow, 22); return [1.04, 135, 226]; },
  criados(lt, dur, t) { // casa victoriana: la criada recibe su caja y se va al fútbol
    R(0, 0, PW, PH, '#3e2731'); GRAD(0, 300, ['#3e2731', '#733e39', '#733e39']); for (let x = 10; x < PW; x += 52) { RO(x, 40, 34, 70, '#5a6988'); R(x + 3, 43, 28, 64, '#124e89'); for (let i = 0; i < 9; i++) R(x + 4 + hsh(i, x, 1) * 26, 44 + hsh(i, x, 2) * 60, 1, 1, C.white); R(x + 16, 40, 2, 70, '#5a6988'); } R(0, 290, PW, 190, '#b86f50'); PISO(290, PH, 8, (i, a) => R(0, a, PW, 1, '#733e39'));
    const k = clamp((lt - .5) / .6, 0, 1), sale = clamp((lt - 2.2) / 1.2, 0, 1); cajaN(150, 262, 1.6, k, t);
    const x = lerp(96, -40, ss(sale)); bailarin(x, 300, lt * 3, 2.2, '#262b44', { mujer: 1, pose: sale > 0 ? corre(lt * 3) : P_PIE }); if (sale > 0) balonP(x + 30, 290 - Math.abs(Math.sin(lt * 7)) * 14, 5, lt * 8);
    if (lt > .8) { const a = back(clamp((lt - .8) / .4, 0, 1)); g.save(); g.translate(150, 170); g.scale(a, a); RO(-70, -16, 140, 32, C.white); TXT('BOX = CAJA', 0, 0, C.crimson, 16, C.white); g.restore(); }
    CARTEL('DÍA LIBRE DE LOS CRIADOS', C.dbrown, lt * 4); return [1.02 + .05 * qd(lt, dur), 135, 236]; },
  vecino(lt, dur, t) { GRAD(0, PH, ['#265c42', '#3e8948', '#265c42']); for (let i = 0; i < 50; i++) LN([[hsh(i, 1, 4) * PW, hsh(i, 2, 4) * PH], [hsh(i, 1, 4) * PW + 2, hsh(i, 2, 4) * PH - 5]], '#63c74d', 2);
    pueblo(70, 250, 1.3, '#a22633', t); pueblo(180, 226, 1.3, '#124e89', t); const k = ss(clamp((lt - .4) / 1.2, 0, 1)); { const P = Array.from({ length: 12 }, (_, i) => { const u = i / 11 * k; return [lerp(100, 156, u), lerp(240, 222, u) - Math.sin(u * 3.14) * 22]; }); LN(P, C.ink, 6); LN(P, C.yellow, 3); if (k > .9) FLECHA(P[11][0] - 4, P[11][1] - 14, 1, C.yellow, .55); }
    pueblo(226, 118, .8, '#68386c', t); if (lt > 1.6) { const a = muelle((lt - 1.6) / .6); g.save(); g.translate(150, 150); g.scale(a, a); LN([[-50, 30], [60, -40]], C.ink, 7); LN([[-50, 30], [60, -40]], '#8b9bb4', 4); g.restore(); LN([[208, 100], [244, 136]], C.red, 5); LN([[244, 100], [208, 136]], C.red, 5); TXT('LEJOS', 226, 152, C.white, 11); }
    TXT('CERCA', 128, 288, C.yellow, 14); CARTEL('CONTRA EL VECINO', C.dgreen, lt * 4); return [1.02 + .04 * qd(lt, dur), 135, 220]; },
  goles(lt, dur, t) { GRAD(0, PH, ['#262b44', '#3a4466', '#262b44']); for (let i = 0; i < 50; i++) { const z = .5 + hsh(i, 5, 8), y = (t * 20 * z + hsh(i, 1, 8) * 480) % 480; R(hsh(i, 2, 8) * PW, y, 1 + z, 1 + z, C.white); }
    const R10 = [['FUL', 'IPS', 10, 1], ['WHU', 'BLA', 2, 8], ['BUR', 'MUN', 6, 1], ['LIV', 'STK', 6, 1], ['BPL', 'CHE', 1, 5], ['WBA', 'TOT', 4, 4], ['NFO', 'SHU', 3, 3], ['WOL', 'AVL', 3, 3], ['SHW', 'BOL', 3, 0], ['LEI', 'EVE', 2, 0]];
    const k = clamp((lt - .3) / 2.6, 0, 1); let tot = 0; R10.forEach(([a, b, na, nb], i) => { const q = clamp(k * 1.3 - i * .03, 0, 1), x = i % 2 ? 196 : 74, y = 104 + (i >> 1) * 34, ga = Math.round(na * q), gb = Math.round(nb * q); tot += ga + gb; const e = back(clamp((lt - i * .08) / .3, 0, 1)); g.save(); g.translate(x, y); g.scale(e, e); RO(-56, -13, 112, 26, '#193c3e'); TXT(a, -36, 0, C.white, 10); TXT(b, 36, 0, C.white, 10); RO(-17, -9, 34, 18, C.ink); TXT(ga + '-' + gb, 0, 1, C.yellow, 12); g.restore(); });
    { const a = muelle(clamp((lt - .5) / .5, 0, 1)); g.save(); g.translate(135, 282); g.scale(a, a); RO(-62, -18, 124, 36, C.yellow); TXT(tot + ' GOLES', 0, 1, C.crimson, 20, C.yellow); g.restore(); }
    CARTEL('26/12/1963', C.navy, lt * 4); return [1.02 + .03 * qd(lt, dur), 135, 200]; },
  diezuno(lt, dur, t) { estadioN(t, 1); const n = Math.min(10, Math.floor(lt * 6) + 1), c = (lt * 6) % 1; porteria(82, 196, 106, 40, [135, 220, Math.exp(-c * 4)]); balonP(lerp(135, 130, c), lerp(320, 222, Math.min(1, c * 3)), 6 - Math.min(1, c * 3) * 2, lt * 20);
    marcador(135, 118, 190, 'FULHAM', 'IPSWICH', n, 1, { ca: C.white, cb: C.blue }); if (n >= 10) GRITO('¡10-1!', 135, 300, (lt - 1.5) / .5, C.yellow, .9); return [1.03 + .05 * qd(lt, dur), 135, 230 + (c < .2 ? Math.sin(t * 90) * 2 : 0)]; },
  vuelta(lt, dur, t) { estadioN(t, 1); jugadorR(110, 312, lt * 2, 1.9, '7', { ropa: '#a22633', rayas: '', calzon: C.white, gorro: true, cara: 1, brazos: lt > 1.8 }); jugadorR(200, 300, lt * 3.1, 1.7, '4', { ropa: '#124e89', rayas: '', calzon: C.white, gorro: true, lado: -1, cara: 1 }); balonP(150 + Math.sin(lt * 3) * 30, 300 - Math.abs(Math.sin(lt * 5)) * 24, 6, lt * 9); if (lt > 1.8) confeti(lt - 1.8, 40, 135, 200); turron(52, 268, .9);
    CARTEL('¡TOCA FÚTBOL!', C.crimson, (lt - .4) * 4); return [1.05 - .03 * qd(lt, dur), 135, 262]; },
};
Object.assign(PIX, { boxing_px: BOXING });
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
const TRANS = { duda: 'libro', gordo: 'puertas', reintegro: 'cuboV', unodiez: 'losas', dosultimas: 'cubo', cajon: 'panel', noparaba: 'cubo', contagio: 'puertas', miedo: 'losas', escenario: 'libro', caen: 'panel', vuelve: 'cuboI', cuantos: 'cubo', setenta: 'cuboV', cuatro: 'losas', raphinha: 'puertas', ocho: 'libro', navidad: 'panel', otra: 'cuboI', pecho: 'puertas', dia: 'cuboV', tiron: 'losas', porta: 'puertas', ruido: 'cubo', solo: 'libro', poros: 'puertas', tiran: 'cuboV', bulto: 'cubo', poco: 'panel', gato: 'libro', motivos: 'losas', hambre: 'libro', lava: 'puertas', lleno: 'cubo', tambor: 'losas', limpia: 'cuboV', peor: 'panel', linea: 'cubo', nervio: 'puertas', nada: 'libro', senal: 'losas', mueve: 'cuboV', encima: 'panel' };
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

Object.assign(TRANS, { dragon: 'cubo', pulmon: 'puertas', choque: 'losas', nube: 'cuboV', seco: 'libro', fabrica: 'panel', jarabe: 'libro', revienta: 'cubo', atrapa: 'panel', espesa: 'cuboV', diez: 'losas', salir: 'puertas' });
Object.assign(TRANS, { turron: 'libro', criados: 'puertas', vecino: 'panel', goles: 'losas', diezuno: 'cubo', vuelta: 'cuboV' });
