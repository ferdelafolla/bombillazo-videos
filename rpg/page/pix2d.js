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
export const PIX = { cocina_px: COCINA, piel_px: PIEL };
export function pixRender(nombre, acc, t, RW, RH) {
  if (!out) { out = document.createElement('canvas'); out.width = RW; out.height = RH; go = out.getContext('2d'); go.imageSmoothingEnabled = false; }
  const S = PIX[nombre]; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, PW, PH);
  let z = 1; if (acc && S[acc.n]) { z = S[acc.n](acc.lt, acc.dur, t) || 1; } else S.idle(t);
  g.setTransform(1, 0, 0, 1, 0, 0); cuantiza();
  // zoom de cámara: se aplica al ampliar (centrado algo por encima del medio)
  go.clearRect(0, 0, RW, RH); const sw = PW / z, sh = PH / z, sx = (PW - sw) / 2, sy = (PH - sh) * .38; go.drawImage(cv, sx, sy, sw, sh, 0, 0, RW, RH); return out;
}
