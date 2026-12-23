// largo.js — vídeos largos en horizontal (23/12/2026). Mismo pixel art 2D que los Shorts, a 854×480, ampliado ×3 (2560×1440).
// Datos: page/data/largo/<id>.json (lo crea herramientas/largo.py). El guion visual está en page/largos/<id>.js: por capítulo, una lista de planos.
import { KIT, PIX, PALETA, lienzo, todoLeo, tr3d, ext } from './pix2d.js';
import { textW, textOutlined, text } from './font.js';
const q = new URLSearchParams(location.search), ID = q.get('d'); const { C, clamp, lerp, ss, paso, back, R, RO } = KIT;
const D = await (await fetch(`data/largo/${ID}.json`)).json();
const W = 854, H = 480, DES = 292, BW = 2560, BH = 1440;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cA = mk(W, H), gA = cA.getContext('2d', { willReadFrequently: true }), out = document.getElementById('c'); out.width = BW; out.height = BH; const go = out.getContext('2d'), cP = mk(BW, BH), gP = cP.getContext('2d');
// —— ajuste a la paleta con tabla ——
const LUT = new Int32Array(1 << 18).fill(-1), P32 = PALETA.map(p => (255 << 24 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0);
function cuantiza() { const im = gA.getImageData(0, 0, W, H), u = new Uint32Array(im.data.buffer); for (let i = 0; i < u.length; i++) { const v = u[i], r = v & 255, g = v >> 8 & 255, b = v >> 16 & 255, k = r >> 2 << 12 | g >> 2 << 6 | b >> 2; let c = LUT[k]; if (c < 0) { let m = 1e9; for (let j = 0; j < PALETA.length; j++) { const p = PALETA[j], e = (p[0] - r) ** 2 * .3 + (p[1] - g) ** 2 * .59 + (p[2] - b) ** 2 * .11; if (e < m) { m = e; c = j; } } LUT[k] = c; } u[i] = P32[c]; } gA.putImageData(im, 0, 0); }
// —— palabras ——
const nor = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ]/g, '');
const { default: GUION } = await import(`./largos/${ID}.js`);
const SH = D.sh, PL = [];   // planos
D.caps.forEach((c, ci) => {
  c.w = c.palabras.map(([s, a, b]) => ({ s, n: nor(s), a: a + c.t0, b: b + c.t0 })); let j = 0; const G = GUION.caps[c.id]; if (!G) throw new Error('sin planos: ' + c.id);
  G.forEach((p, i) => { const f = p.d.split(' ').map(nor); if (i) { while (j < c.w.length && !f.every((x, k) => c.w[j + k] && c.w[j + k].n === x)) j++; if (j >= c.w.length) throw new Error(`no encuentro «${p.d}» en ${c.id}`); } PL.push({ ...p, ci, c, j, i, t0: i ? c.w[j].a - .1 : c.ini }); });
});
PL.forEach((p, i) => { p.t1 = i + 1 < PL.length ? PL[i + 1].t0 : D.dur; p.dur = p.t1 - p.t0; });
const busca = (p, s, n = 0) => { const k = nor(s); let m = 0; for (let j = p.j; j < p.c.w.length; j++) if (p.c.w[j].n.startsWith(k) && (m++ === n)) return p.c.w[j].a - p.t0; throw new Error(`palabra «${s}» no está tras «${p.d}» (${p.c.id})`); };
// mapa de tiempos: «nueva=vieja» (vieja = palabra del Short o segundos)
function mapa(p) { if (p.M) return p.M; const S = SH[p.a]; if (!S && !/=[\d.]/.test(p.m || '')) throw new Error('sin tiempos de ' + p.a); const wn = S ? S.w.map(nor) : []; const M = [[0, 0]]; for (const par of (p.m || '').split(' ').filter(Boolean)) { let [n, v] = par.split('='); let num = 0; if (/\d$/.test(n) && n.includes('#')) { [n, num] = n.split('#'); } const a = /^[\d.]+$/.test(n) ? +n : busca(p, n, +num); let b; if (/^[\d.]+$/.test(v)) b = +v; else { const [v2, nv] = v.split('#'); let m = 0; const i = wn.findIndex(x => x.startsWith(nor(v2)) && m++ === +(nv || 0)); if (i < 0) throw new Error(`«${v}» no está en ${p.a}`); b = S.at[i]; } if (a > M[M.length - 1][0] + .01) M.push([a, Math.max(b, M[M.length - 1][1])]); else M[M.length - 1] = [Math.max(0, a), b]; } p.M = M; return M; }
const tm = (M, t) => { for (let i = 1; i < M.length; i++) if (t < M[i][0]) return lerp(M[i - 1][1], M[i][1], (t - M[i - 1][0]) / (M[i][0] - M[i - 1][0])); const u = M[M.length - 1]; return u[1] + t - u[0]; };
// —— contexto de un plano ——
function ctx(p, t) { const lt = t - p.t0; return { lt, t, dur: p.dur, u: clamp(lt / p.dur, 0, 1), p: (s, n) => busca(p, s, n), on: (s, e = 0, n) => lt > busca(p, s, n) + e, k: (s, d = .35, e = 0, n) => back(paso(lt, busca(p, s, n) + e, d)), s: (s, d = .4, e = 0, n) => ss(paso(lt, busca(p, s, n) + e, d)), acc, lente, tarjeta }; }
let T9 = 0;
function acc(a, lt, dur) { const [l, n] = a.split('.'); if (!PIX[l] || !PIX[l][n]) throw new Error('no existe ' + a); return PIX[l][n](lt, dur, T9); }
const enVentana = (g, x, y, s, cx, cy, f) => { g.translate(x, y); g.scale(s, s); g.translate(-cx, -cy); f(); };
function lente(x, y, r, s, f, cx = 135, cy = 212, k = 1) { if (k <= 0) return; const g = gA; g.save(); g.translate(x, y); g.scale(k, k); KIT.O(4, 7, r + 6, r + 6, 'rgba(24,20,37,.45)'); KIT.O(0, 0, r + 8, r + 8, C.ink); KIT.O(0, 0, r + 6, r + 6, C.white); KIT.O(0, 0, r + 2, r + 2, C.ink); g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.clip(); enVentana(g, 0, 0, s, cx, cy, f); g.restore(); }
function tarjeta(x, y, w, h, s, f, cx = 135, cy = 212, k = 1) { if (k <= 0) return; const g = gA; g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = 'rgba(24,20,37,.45)'; g.fillRect(-w / 2 + 6, -h / 2 + 8, w, h); g.fillStyle = C.ink; g.fillRect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12); g.fillStyle = C.white; g.fillRect(-w / 2 - 4, -h / 2 - 4, w + 8, h + 8); g.fillStyle = C.ink; g.fillRect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip(); enVentana(g, 0, 0, s, cx, cy, f); g.restore(); }
// —— pintar un plano en `ctx2` (2560×1440) ——
function plano(i, t, g2) {
  const p = PL[i]; T9 = t; gA.setTransform(1, 0, 0, 1, 0, 0); gA.globalAlpha = 1; gA.fillStyle = '#262b44'; gA.fillRect(0, 0, W, H); lienzo(gA, DES); ext(true); gA.save(); todoLeo(p.leo !== false); let cam = [1, 135, 240]; const c = ctx(p, t);
  if (p.a) { const r = acc(p.a, tm(mapa(p), c.lt), SH[p.a] ? SH[p.a].dur : p.dur); if (Array.isArray(r)) cam = r; else if (typeof r === 'number') cam = [r, 135, 190]; cam = [cam[0] * (p.z || 1.14), cam[1], cam[2]]; }
  if (p.f) { ext(false); gA.restore(); gA.save(); const r = p.f(c); if (Array.isArray(r)) cam = r; }
  todoLeo(false); gA.restore(); gA.setTransform(1, 0, 0, 1, 0, 0); cuantiza();
  const z = Math.max(1, cam[0]), sw = W / z, sh = H / z, sx = clamp(cam[1] + DES - sw / 2, 0, W - sw), sy = clamp(cam[2] - sh * .45, 0, H - sh);
  g2.imageSmoothingEnabled = false; g2.drawImage(cA, sx, sy, sw, sh, 0, 0, BW, BH);
}
// —— rótulos nítidos (fuente de píxel) ——
const fbDe = (g, s) => ({ rect: (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x * s, y * s, w * s, h * s); } });
const U = 3;   // 1 unidad = 3 px de salida (rejilla de 853×480)
function caja(s, x, y, bg, k, sc = 2, col = C.white, centro = true) { if (k <= 0) return; const e = clamp(k, 0, 1), f = fbDe(go, U), w = textW(s, sc) + 10 * sc, h = 7 * sc + 6 * sc; const x0 = Math.round(centro ? x - w / 2 : x), y0 = Math.round(y - (1 - back(e)) * 40); go.globalAlpha = Math.min(1, e * 3); f.rect(x0 + 3, y0 + 4, w, h, 'rgba(24,20,37,.45)'); f.rect(x0 - 2, y0 - 2, w + 4, h + 4, C.ink); f.rect(x0, y0, w, h, bg); f.rect(x0, y0, w, sc, 'rgba(255,255,255,.35)'); text(f, s, x0 + 5 * sc, y0 + 3.5 * sc, col, C.ink, sc); go.globalAlpha = 1; }
function subt(p, t) { const w = p.c.w, gs = p.c.gs || (p.c.gs = (() => { const G = [[]]; w.forEach((x, i) => { if (/^\[/.test(x.s)) return; let g = G[G.length - 1]; const pr = g.length ? w[g[g.length - 1]].s : ''; if (g.length && (textW([...g.map(j => w[j].s), x.s].join(' '), 3) > 640 || /[.?!]$/.test(pr) && !/\.\.\.$/.test(pr))) G.push(g = []); g.push(i); }); return G.filter(g => g.length); })());
  let g = null; for (const x of gs) if (t >= w[x[0]].a - .06) g = x; if (!g || t > w[g[g.length - 1]].b + .55) return; const f = fbDe(go, U), s = g.map(j => w[j].s).join(' '); const an = textW(s, 3); let x = Math.round(427 - an / 2); const y = 437; go.globalAlpha = .5; f.rect(x - 12, y - 10, an + 24, 40, C.ink); go.globalAlpha = 1; let cur = g[0]; for (const j of g) if (t >= w[j].a - .03) cur = j;
  for (const j of g) { textOutlined(f, w[j].s, x, y, j === cur ? C.yellow : C.white, C.ink, 3); x += textW(w[j].s + ' ', 3) + 3; } }
function hud(p, t) { const c = p.c; if (!c.num) return; const a = t - c.t0, f = fbDe(go, U), k = a < 2.6 ? back(paso(a, .05, .35)) : 1 - ss(paso(a, 2.6, .3)), m = a > 2.75 ? ss(paso(a, 2.75, .3)) : 0;
  if (k > 0 && a < 2.95) { const w = Math.max(textW(c.titulo, 3) + 26, 190), x = Math.round(18 - (1 - k) * (w + 40)); f.rect(x + 4, 22, w, 82, 'rgba(24,20,37,.45)'); f.rect(x - 3, 15, w + 6, 84, C.ink); f.rect(x, 18, w, 78, c.col || C.navy); f.rect(x, 18, w, 3, 'rgba(255,255,255,.35)'); textOutlined(f, c.hora, x + 12, 28, C.yellow, C.ink, 4); text(f, `${c.num}/${D.total}`, x + w - textW(`${c.num}/${D.total}`, 2) - 12, 34, C.white, C.ink, 2); text(f, c.titulo, x + 12, 68, C.white, C.ink, 3); }
  if (m > 0) { const s = `${c.hora}  ${c.num}/${D.total}`, w = textW(s, 2) + 16, x = Math.round(14 - (1 - m) * 150); f.rect(x - 2, 12, w + 4, 26, C.ink); f.rect(x, 14, w, 22, c.col || C.navy); text(f, c.hora, x + 8, 18, C.yellow, C.ink, 2); text(f, `${c.num}/${D.total}`, x + w - 8 - textW(`${c.num}/${D.total}`, 2), 18, C.white, C.ink, 2); } }
const TIP = ['cubo', 'puertas', 'cuboV', 'losas', 'libro', 'panel', 'cuboI'], TD = .62;
const cual = t => { let i = 0; for (let k = 0; k < PL.length; k++) if (PL[k].t0 <= t) i = k; return i; };
function frame(t) {
  const i = cual(t), p = PL[i]; plano(i, t, go); const l = t - p.t0;
  if (i && l < TD && (p.i === 0 || p.tr)) { plano(i - 1, p.t0 - .01, gP); tr3d(go, cP, p.tr || TIP[p.ci % TIP.length], clamp(l / TD, 0, 1), BW, BH); go.setTransform(1, 0, 0, 1, 0, 0); go.globalAlpha = 1; }
  else if (i && l < .13 && !p.tr) { const k = 1 - l / .13; go.globalAlpha = .35 * k; go.fillStyle = '#fff'; go.fillRect(0, 0, BW, BH); go.globalAlpha = 1; }
  for (const r of p.r || []) { const [pal, s, col, x = 427, y = 15, hasta, seg] = r; const a = pal === '' ? .1 : busca(p, pal); if (l > a && !(hasta && l > busca(p, hasta)) && !(seg && l > a + seg)) caja(s, x, y, C[col] || col, (l - a) / .25, x === 427 && textW(s, 3) < 520 ? 3 : 2); }
  if (p.x) p.x(ctx(p, t), go, { caja, f: fbDe(go, U), textW, text, textOutlined });
  hud(p, t); subt(p, t);
}
window.grab = t => { frame(t); return out.toDataURL('image/jpeg', .9).slice(23); };
// comprobar todos los anclajes al cargar
for (const p of PL) { if (p.a) { if (!SH[p.a] && !p.m) p.m = '0=0'; mapa(p); } for (const r of p.r || []) { if (r[0]) busca(p, r[0]); if (r[5]) busca(p, r[5]); } }
const EV = []; for (const p of PL) for (const e of p.s || []) { const [pal, tipo, d = 0] = e; EV.push([+(p.t0 + (pal === '' ? 0 : busca(p, pal)) + d).toFixed(2), tipo]); } PL.forEach((p, i) => { if (i && p.i === 0) EV.push([+p.t0.toFixed(2), 'zoom']); });
window.EV = EV; window.ERAS = PL.map(p => [p.c.id, p.d, +p.t0.toFixed(2), +p.dur.toFixed(2)]); window.DUR = D.dur; window.SIZE = [BW, BH]; window.READY = true;
