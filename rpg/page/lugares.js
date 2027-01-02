// lugares.js — escenarios en parallax (capas que se mueven a distinta velocidad, siempre en píxeles enteros).
// Cada capítulo del vídeo vive en un lugar; la heroína (Chispa) viaja de uno a otro.
import { W, H, C, bayer, hash } from './px.js';
import { text } from './font.js';

export const VERT = H > W;
export const FLOOR = VERT ? 205 : 128;

const sky = (fb, cols, h = FLOOR) => fb.gradV(0, 0, W, h, cols);
const layer = (cam, f) => Math.round(cam * f);
// recorre "ranuras" del mundo visibles en pantalla para una capa con factor f
function slots(cam, f, slot, fn) {
  const o = layer(cam, f), i0 = Math.floor(o / slot) - 1, i1 = Math.ceil((o + W) / slot) + 1;
  for (let i = i0; i <= i1; i++) fn(i, i * slot - o);
}
function stars(fb, t, n = 40, hmax = FLOOR - 40) {
  for (let i = 0; i < n; i++) {
    const x = Math.floor(hash(i, 3) * W), y = Math.floor(hash(i, 7) * hmax);
    if (hash(i, Math.floor(t * 2 + i)) > .15) fb.px(x, y, hash(i, 9) > .7 ? C.yellow : C.white);
  }
}
function ground(fb, cam, top, bot, line, f = 1, tile = 16) {
  fb.rect(0, top, W, H - top, top === FLOOR ? bot : bot);
  fb.hline(0, W - 1, top, line);
  const o = layer(cam, f);
  for (let x = -((o % tile) + tile) % tile; x < W; x += tile) fb.vline(x, top + 1, Math.min(H - 1, top + 6), line);
}

// —— HOY: ciudad al atardecer, centros de datos en el horizonte ——
function hoy(fb, cam, t) {
  sky(fb, [C.night, C.navy, C.plum, C.rose, C.orange]);
  stars(fb, t, 30, FLOOR * .45);
  // sol bajo
  fb.disc(Math.round(W * .72 - layer(cam, .05)), FLOOR - 26, 13, C.amber); fb.disc(Math.round(W * .72 - layer(cam, .05)), FLOOR - 26, 10, C.yellow);
  slots(cam, .25, 22, (i, x) => {
    const h = 24 + Math.floor(hash(i, 1) * 46), w = 14 + Math.floor(hash(i, 2) * 8);
    fb.rect(x, FLOOR - 8 - h, w, h + 8, C.dslate);
    for (let wy = FLOOR - 4 - h; wy < FLOOR - 10; wy += 5) for (let wx = x + 2; wx < x + w - 2; wx += 4) if (hash(i * 31 + wx, wy) > .55) fb.px(wx, wy, C.amber);
  });
  slots(cam, .55, 70, (i, x) => {
    if (hash(i, 5) > .5) {   // centro de datos
      fb.rect(x, FLOOR - 34, 54, 34, C.slate); fb.rect(x, FLOOR - 36, 54, 2, C.ink);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) fb.px(x + 4 + c * 6, FLOOR - 30 + r * 7, (hash(i * 9 + c, r + Math.floor(t * 3)) > .4) ? C.cyan : C.teal);
      fb.vline(x + 44, FLOOR - 52, FLOOR - 36, C.ink); fb.px(x + 44, FLOOR - 53, Math.floor(t * 2) % 2 ? C.red : C.crimson);
    } else {
      const h = 40 + Math.floor(hash(i, 6) * 30);
      fb.rect(x + 8, FLOOR - h, 26, h, C.dslate); fb.rect(x + 8, FLOOR - h, 26, 2, C.ink);
      for (let wy = FLOOR - h + 5; wy < FLOOR - 4; wy += 6) for (let wx = x + 11; wx < x + 32; wx += 5) fb.rect(wx, wy, 2, 3, hash(wx, wy) > .5 ? C.yellow : C.night);
    }
  });
  ground(fb, cam, FLOOR, C.slate, C.ink, 1);
  fb.rect(0, FLOOR + 6, W, H, C.dslate);
}

// —— MERCADO: plaza del pueblo de día ——
function mercado(fb, cam, t) {
  sky(fb, [C.blue, C.blue, C.cyan]);
  slots(cam, .1, 90, (i, x) => { const y = 14 + Math.floor(hash(i, 2) * 30); for (const [dx, r] of [[0, 7], [9, 9], [19, 6]]) fb.disc(x + dx + Math.round(t * 2) % 90, y, r, C.white); });
  slots(cam, .4, 44, (i, x) => {
    const h = 34 + Math.floor(hash(i, 3) * 20);
    fb.rect(x + 2, FLOOR - h, 38, h, hash(i, 4) > .5 ? C.sand : C.tan); fb.rect(x + 2, FLOOR - h, 38, 1, C.ink);
    for (let k = 0; k < 12; k++) fb.hline(x + 2 + k, x + 39 - k, FLOOR - h - k, k < 1 ? C.ink : C.crimson);
    fb.rect(x + 16, FLOOR - 14, 9, 14, C.dbrown); fb.rect(x + 6, FLOOR - h + 8, 6, 6, C.navy); fb.rect(x + 29, FLOOR - h + 8, 6, 6, C.navy);
  });
  slots(cam, .8, 64, (i, x) => {   // puestos con toldo a rayas
    if (hash(i, 8) < .45) return;
    for (let s = 0; s < 6; s++) fb.rect(x + s * 6, FLOOR - 26, 6, 7, s % 2 ? C.white : (hash(i, 9) > .5 ? C.red : C.green));
    fb.rect(x, FLOOR - 19, 36, 2, C.ink); fb.vline(x + 1, FLOOR - 19, FLOOR, C.dbrown); fb.vline(x + 34, FLOOR - 19, FLOOR, C.dbrown);
    fb.rect(x + 3, FLOOR - 10, 30, 10, C.brown); for (let k = 0; k < 5; k++) fb.disc(x + 7 + k * 6, FLOOR - 12, 2, [C.red, C.orange, C.lime, C.yellow, C.red][k]);
  });
  ground(fb, cam, FLOOR, C.tan, C.brown, 1, 10);
  fb.dither(0, FLOOR + 7, W, H - FLOOR - 7, (x, y) => .35, C.tan, C.clay);
}

// —— LONDRES 1720: puerto con barcos de vela (se ve en 4 tonos) ——
function londres(fb, cam, t) {
  sky(fb, [C.silver, C.white, C.white], FLOOR - 26);
  slots(cam, .2, 40, (i, x) => {   // casas con hastiales
    const h = 26 + Math.floor(hash(i, 3) * 22);
    fb.rect(x + 4, FLOOR - 26 - h, 30, h, C.steel);
    for (let k = 0; k < 15; k++) fb.hline(x + 4 + k, x + 33 - k, FLOOR - 26 - h - k, C.slate);
    for (let wy = FLOOR - 22 - h; wy < FLOOR - 30; wy += 7) { fb.rect(x + 9, wy, 4, 4, C.dslate); fb.rect(x + 24, wy, 4, 4, C.dslate); }
  });
  // la "casa de la compañía": edificio con columnas
  const bx = Math.round(W * .62 - layer(cam, .2));
  fb.rect(bx, FLOOR - 70, 60, 44, C.white); for (let k = 0; k < 14; k++) fb.hline(bx - 2 + k * 2, bx + 61 - k * 2, FLOOR - 70 - k, C.steel);
  for (let c = 0; c < 6; c++) fb.rect(bx + 4 + c * 10, FLOOR - 64, 4, 36, C.silver);
  // mar
  fb.rect(0, FLOOR - 26, W, 26, C.slate);
  for (let y = FLOOR - 26; y < FLOOR; y += 3) for (let x = 0; x < W; x++) if ((x + y * 3 + Math.floor(t * 6)) % 14 < 3) fb.px(x, y, C.silver);
  slots(cam, .6, 110, (i, x) => {   // barcos
    const bob = Math.round(Math.sin(t * 2 + i) * 1);
    fb.rect(x + 10, FLOOR - 16 + bob, 46, 8, C.dbrown); for (let k = 0; k < 6; k++) fb.hline(x + 10 + k, x + 55 - k, FLOOR - 8 + k + bob, C.dbrown);
    fb.vline(x + 33, FLOOR - 60 + bob, FLOOR - 16 + bob, C.ink);
    for (let k = 0; k < 30; k++) fb.hline(x + 34, x + 34 + Math.round(k * .6), FLOOR - 58 + k + bob, C.white);
    for (let k = 0; k < 22; k++) fb.hline(x + 32 - Math.round(k * .7), x + 32, FLOOR - 50 + k + bob, C.white);
    fb.rect(x + 33, FLOOR - 62 + bob, 6, 3, C.red);
  });
  // muelle
  fb.rect(0, FLOOR, W, H - FLOOR, C.brown);
  const o = layer(cam, 1); for (let x = -((o % 12) + 12) % 12; x < W; x += 12) fb.vline(x, FLOOR, H, C.dbrown);
  fb.hline(0, W - 1, FLOOR, C.ink);
}

// —— CENTRO DE DATOS: filas de armarios con luces ——
function datos(fb, cam, t) {
  fb.rect(0, 0, W, H, C.night);
  for (let x = 10; x < W; x += 40) fb.rect(x - layer(cam, .1) % 40, 6, 22, 2, C.silver);
  slots(cam, .35, 30, (i, x) => {
    fb.rect(x + 2, FLOOR - 70, 24, 64, C.ink); fb.rect(x + 4, FLOOR - 68, 20, 60, C.dslate);
    for (let r = 0; r < 12; r++) { fb.hline(x + 5, x + 22, FLOOR - 66 + r * 5, C.night); fb.px(x + 20, FLOOR - 65 + r * 5, hash(i * 13 + r, Math.floor(t * 4 + hash(i, r) * 7)) > .45 ? C.lime : C.green); fb.px(x + 7, FLOOR - 65 + r * 5, hash(i, r) > .7 ? C.cyan : C.teal); }
  });
  slots(cam, .8, 56, (i, x) => {
    fb.rect(x, FLOOR - 92, 30, 92, C.ink); fb.rect(x + 2, FLOOR - 90, 26, 88, C.slate);
    for (let r = 0; r < 16; r++) { fb.hline(x + 3, x + 26, FLOOR - 87 + r * 5, C.dslate); for (let c = 0; c < 3; c++) fb.px(x + 18 + c * 3, FLOOR - 86 + r * 5, hash(i * 7 + c, r + Math.floor(t * 6)) > .5 ? [C.lime, C.cyan, C.amber][c] : C.dslate); }
  });
  fb.rect(0, FLOOR, W, H - FLOOR, C.dslate); fb.hline(0, W - 1, FLOOR, C.ink);
  const o = layer(cam, 1); for (let x = -((o % 20) + 20) % 20; x < W; x += 20) fb.line(x, FLOOR + 1, x - 14, H, C.slate);
}

// —— NASDAQ 2000: ciudad de noche con pantallas de bolsa (se ve en 8-bit) ——
function nasdaq(fb, cam, t) {
  sky(fb, [C.ink, C.night, C.navy]);
  stars(fb, t, 24, FLOOR * .4);
  slots(cam, .2, 26, (i, x) => { const h = 40 + Math.floor(hash(i, 2) * 50); fb.rect(x, FLOOR - h, 22, h, C.night); for (let wy = FLOOR - h + 4; wy < FLOOR - 4; wy += 5) for (let wx = x + 3; wx < x + 20; wx += 4) if (hash(wx * 3, wy) > .6) fb.px(wx, wy, C.yellow); });
  // torre con pantalla curva y tira de cotizaciones
  const tx = Math.round(W * .55 - layer(cam, .5));
  fb.rect(tx, FLOOR - 100, 70, 100, C.dslate); fb.rect(tx + 4, FLOOR - 92, 62, 46, C.ink);
  for (let y = 0; y < 44; y++) for (let x = 0; x < 60; x++) if (bayer(x, y) < .35) fb.px(tx + 5 + x, FLOOR - 91 + y, C.navy);
  const tick = ' NDX +3.1%  TECH +0.8%  WEB +12%  DOT +6.4% ';
  fb.clip = [tx + 4, 0, tx + 66, H];
  text(fb, tick + tick, tx + 4 - Math.floor(t * 20) % 260, FLOOR - 40, C.lime);
  text(fb, '5048', tx + 20, FLOOR - 80, C.amber, null, 2);
  fb.clip = [0, 0, W, H];
  slots(cam, .9, 48, (i, x) => { if (hash(i, 4) > .5) { fb.rect(x, FLOOR - 30, 34, 30, C.ink); fb.rect(x + 3, FLOOR - 26, 28, 6, hash(i, Math.floor(t * 2)) > .5 ? C.hot : C.rose); } });
  ground(fb, cam, FLOOR, C.night, C.dslate, 1, 24);
}

// —— CRUCE: camino con tres señales (escenarios) ——
function cruce(fb, cam, t) {
  sky(fb, [C.blue, C.cyan, C.white]);
  slots(cam, .2, 120, (i, x) => { for (let k = 0; k < 40; k++) fb.hline(x + k, x + 120 - k, FLOOR - 10 - k, C.green); });
  slots(cam, .5, 90, (i, x) => { for (let k = 0; k < 24; k++) fb.hline(x + k, x + 80 - k, FLOOR - k, C.lime); fb.rect(x + 60, FLOOR - 40, 3, 20, C.dbrown); fb.disc(x + 61, FLOOR - 44, 8, C.dgreen); });
  fb.rect(0, FLOOR, W, H - FLOOR, C.tan); fb.hline(0, W - 1, FLOOR, C.brown);
  fb.dither(0, FLOOR + 1, W, H - FLOOR, () => .2, C.tan, C.sand);
}

// —— MIRADOR: colina de noche con telescopio (señales) ——
function mirador(fb, cam, t) {
  sky(fb, [C.ink, C.night, C.navy, C.dslate]);
  stars(fb, t, 60, FLOOR - 20);
  slots(cam, .3, 160, (i, x) => { for (let k = 0; k < 30; k++) fb.hline(x + k * 2, x + 160 - k * 2, FLOOR - k, C.dgreen); });
  const ox = Math.round(W * .7 - layer(cam, .6));
  fb.rect(ox, FLOOR - 30, 30, 30, C.slate); fb.disc(ox + 15, FLOOR - 30, 15, C.steel); fb.rect(ox - 2, FLOOR - 31, 34, 1, C.ink);
  fb.line(ox + 15, FLOOR - 40, ox + 34, FLOOR - 58, C.ink); fb.line(ox + 16, FLOOR - 40, ox + 35, FLOOR - 58, C.silver);
  fb.rect(0, FLOOR, W, H - FLOOR, C.dgreen); fb.hline(0, W - 1, FLOOR, C.ink);
}

// —— LA PUERTA: sala final con la gran puerta del jefe y el cristal de guardado ——
function puerta(fb, cam, t) {
  fb.rect(0, 0, W, H, C.ink);
  for (let y = 0; y < FLOOR; y += 10) for (let x = (y / 10) % 2 ? 0 : 10; x < W; x += 20) fb.rect(x - layer(cam, .3) % 20, y, 19, 9, C.night);
  const dx = Math.round(W / 2 - 46 - layer(cam, .7) + 30), dw = 92, dh = Math.min(118, FLOOR - 6);
  fb.rect(dx - 6, FLOOR - dh - 6, dw + 12, dh + 6, C.dslate);
  fb.rect(dx, FLOOR - dh, dw, dh, C.dbrown);
  fb.rect(dx + dw / 2 - 1, FLOOR - dh, 2, dh, C.ink);
  for (const px of [dx + 6, dx + dw / 2 + 5]) for (const py of [FLOOR - dh + 8, FLOOR - dh / 2 + 4]) { fb.rect(px, py, dw / 2 - 11, dh / 2 - 14, C.brown); fb.hline(px, px + dw / 2 - 12, py, C.tan); }
  text(fb, '?', dx + dw / 2 - 5, FLOOR - dh + 14, C.red, C.ink, 2);
  for (const tx of [dx - 22, dx + dw + 18]) { fb.rect(tx, FLOOR - 70, 4, 10, C.dbrown); const f = Math.floor(t * 12) % 3; fb.disc(tx + 2, FLOOR - 74 - f, 3, C.orange); fb.px(tx + 2, FLOOR - 76 - f, C.yellow); }
  fb.rect(0, FLOOR, W, H - FLOOR, C.dslate); fb.hline(0, W - 1, FLOOR, C.slate);
}

// —— LA PLAYA: mar abierto de día, olas que rompen, sombrilla y gaviotas ——
function playa(fb, cam, t) {
  sky(fb, [C.blue, C.blue, C.cyan, C.white], FLOOR - 40);
  slots(cam, .08, 110, (i, x) => { const y = 12 + Math.floor(hash(i, 2) * 26); for (const [dx, r] of [[0, 6], [8, 8], [17, 5]]) fb.disc(x + dx + Math.round(t * 2) % 110, y, r, C.white); });
  fb.disc(Math.round(W * .82 - layer(cam, .03)), 26, 11, C.yellow);
  const hz = FLOOR - 40;   // horizonte: el mar ocupa la franja de abajo
  fb.rect(0, hz, W, 40, C.blue);
  fb.dither(0, hz, W, 12, (x, y) => .5, C.blue, C.navy);
  for (let y = hz + 4; y < FLOOR - 4; y += 5) { const o = Math.round(Math.sin(t * 2 + y) * 6 + layer(cam, .3 + (y - hz) / 60)); for (let x = -((o % 22) + 22) % 22; x < W; x += 22) fb.hline(x, x + 6, y, y > FLOOR - 16 ? C.white : C.cyan); }
  const sh = Math.round(Math.sin(t * 1.6) * 3);   // la orilla avanza y se retira
  fb.rect(0, FLOOR - 4 + sh, W, 4 - sh + 1, C.white);
  fb.rect(0, FLOOR, W, H - FLOOR, C.sand); fb.hline(0, W - 1, FLOOR, C.tan);
  fb.dither(0, FLOOR + 1, W, H - FLOOR, () => .18, C.sand, C.tan);
  slots(cam, 1, 150, (i, x) => {   // sombrillas y conchas
    if (hash(i, 4) > .55) { fb.vline(x + 20, FLOOR - 30, FLOOR, C.ink); for (let k = 0; k < 14; k++) fb.hline(x + 6 + k, x + 34 - k, FLOOR - 30 - (13 - k), Math.floor((k) / 3) % 2 ? C.white : C.red); }
    if (hash(i, 7) > .4) { fb.disc(x + 70, FLOOR + 8, 2, C.pink); fb.px(x + 70, FLOOR + 6, C.white); }
  });
}

// —— LA MONTAÑA: picos nevados, lluvia y un río que baja ——
function montana(fb, cam, t) {
  sky(fb, [C.steel, C.silver, C.cyan]);
  slots(cam, .1, 100, (i, x) => { const y = 10 + Math.floor(hash(i, 2) * 14); for (const [dx, r] of [[0, 9], [12, 12], [25, 8]]) fb.disc(x + dx + Math.round(t * 3) % 100, y, r, C.silver); });
  slots(cam, .2, 120, (i, x) => { const h = 70 + Math.floor(hash(i, 1) * 30); for (let k = 0; k < h; k++) fb.hline(x + 60 - Math.round(k * .9), x + 60 + Math.round(k * .9), FLOOR - 20 - h + k, k < 14 ? C.white : C.slate); });
  slots(cam, .5, 90, (i, x) => { for (let k = 0; k < 46; k++) fb.hline(x + 45 - k, x + 45 + k, FLOOR - 46 + k, k < 6 ? C.white : C.dgreen); });
  // lluvia en diagonal
  for (let i = 0; i < 70; i++) { const x0 = Math.floor(hash(i, 3) * (W + 40)), y = Math.floor(((hash(i, 5) * FLOOR + t * 160) % FLOOR)); const x = (x0 - Math.floor(y * .3)) % W; fb.px(x, y, C.cyan); fb.px(x - 1, y - 2, C.cyan); }
  fb.rect(0, FLOOR, W, H - FLOOR, C.green); fb.hline(0, W - 1, FLOOR, C.dgreen);
  // río serpenteante que corre hacia la derecha
  for (let y = FLOOR + 2; y < H; y++) { const cx = Math.round(W * .62 + Math.sin(y * .12) * 12 - layer(cam, .9) % 40); fb.hline(cx - 6 - (y - FLOOR) / 8, cx + 6 + (y - FLOOR) / 8, y, C.blue); if ((y + Math.floor(t * 12)) % 5 === 0) fb.px(cx, y, C.white); }
}

// —— EL FONDO DEL MAR: oscuro, burbujas, chimeneas humeantes ——
function fondo(fb, cam, t) {
  fb.gradV(0, 0, W, FLOOR, [C.teal, C.navy, C.night, C.ink]);
  for (let k = 0; k < 5; k++) { const x = Math.round(((k * 70 + t * 6) % (W + 40)) - 20); for (let y = 0; y < FLOOR * .6; y++) if (bayer(x + y, y) < .12) fb.px(x + Math.round(y * .3), y, C.cyan); }   // rayos de luz
  slots(cam, .5, 110, (i, x) => {   // chimeneas: columnas de roca con humo negro
    const h = 30 + Math.floor(hash(i, 2) * 30);
    fb.rect(x + 20, FLOOR - h, 12, h, C.umber); fb.rect(x + 18, FLOOR - h, 16, 3, C.rust);
    fb.px(x + 26, FLOOR - h - 1, C.orange);
    for (let j = 0; j < 14; j++) { const ph = ((t * .8 + j / 14) % 1), r = 2 + Math.round(ph * 6); fb.disc(x + 26 + Math.round(Math.sin(t * 2 + j) * ph * 8), FLOOR - h - Math.round(ph * 60), r, ph < .3 ? C.dslate : C.night); }
  });
  for (let i = 0; i < 16; i++) { const x = Math.round(hash(i, 4) * W + Math.sin(t * 3 + i) * 2), y = Math.round(FLOOR - ((t * 30 + hash(i, 8) * FLOOR) % FLOOR)); fb.px(x, y, C.cyan); if (i % 3 === 0) { fb.px(x + 1, y, C.cyan); fb.px(x, y - 1, C.white); } }
  fb.rect(0, FLOOR, W, H - FLOOR, C.dslate); fb.hline(0, W - 1, FLOOR, C.ink);
  fb.dither(0, FLOOR + 1, W, H - FLOOR, () => .3, C.dslate, C.night);
}

// —— EL DESIERTO: el mar Muerto entre montañas ocres, orillas de sal blanca ——
function desierto(fb, cam, t) {
  sky(fb, [C.cyan, C.white, C.sand], FLOOR - 34);
  fb.disc(Math.round(W * .2 - layer(cam, .03)), 24, 12, C.yellow);
  slots(cam, .2, 140, (i, x) => { for (let k = 0; k < 36; k++) fb.hline(x + k * 2, x + 140 - k * 2, FLOOR - 34 - k, k < 2 ? C.clay : C.tan); });
  const hz = FLOOR - 34;
  fb.rect(0, hz, W, 34, C.teal); fb.dither(0, hz, W, 34, (x, y) => (y - hz) / 50, C.cyan, C.teal);
  for (let y = hz + 5; y < FLOOR - 6; y += 7) { const o = Math.round(t * 4 + y * 3 + layer(cam, .5)); for (let x = -(o % 30); x < W; x += 30) fb.hline(x, x + 4, y, C.white); }
  // islotes de sal
  slots(cam, .7, 80, (i, x) => { if (hash(i, 3) > .4) for (let k = 0; k < 5; k++) fb.hline(x + k, x + 22 - k, FLOOR - 6 - k, C.white); });
  fb.rect(0, FLOOR - 2, W, 3, C.white);
  fb.rect(0, FLOOR, W, H - FLOOR, C.sand); fb.hline(0, W - 1, FLOOR, C.white);
  fb.dither(0, FLOOR + 1, W, H - FLOOR, () => .25, C.sand, C.white);
}

// —— LANZAMIENTO: rampa de Cabo Cañaveral al amanecer, cohete en la torre ——
function lanzamiento(fb, cam, t) {
  sky(fb, [C.navy, C.plum, C.rose, C.orange, C.amber]);
  stars(fb, t, 18, FLOOR * .3);
  slots(cam, .15, 130, (i, x) => { for (let k = 0; k < 10; k++) fb.hline(x + k * 3, x + 130 - k * 3, FLOOR - 8 - k, C.dslate); });
  const rx = Math.round(W * .66 - layer(cam, .5)), top = FLOOR - 92;
  // torre
  fb.rect(rx + 14, top - 6, 6, 98, C.slate); for (let y = top; y < FLOOR; y += 6) fb.line(rx + 14, y, rx + 19, y + 6, C.steel);
  // cohete: cuerpo blanco con banda negra y punta
  fb.rect(rx, top + 4, 10, 84, C.white); fb.vline(rx, top + 4, FLOOR - 4, C.silver); fb.rect(rx, top + 20, 10, 3, C.ink);
  for (let k = 0; k < 8; k++) fb.hline(rx + Math.round(k * .6), rx + 9 - Math.round(k * .6), top - 4 + k, C.white);
  fb.rect(rx - 2, FLOOR - 8, 14, 4, C.ink);
  // vapor en la base
  for (let i = 0; i < 8; i++) { const ph = (t * .25 + i / 8) % 1; fb.disc(rx + 5 + Math.round((i - 4) * 5 * ph), FLOOR - 4 - Math.round(ph * 8), 3 + Math.round(ph * 5), C.silver); }
  fb.rect(0, FLOOR, W, H - FLOOR, C.dslate); fb.hline(0, W - 1, FLOOR, C.ink);
  fb.dither(0, FLOOR + 1, W, H - FLOOR, () => .2, C.dslate, C.slate);
}

// —— EL ESPACIO: negro, estrellas, la Tierra curva abajo con su capa de aire azul ——
function espacio(fb, cam, t) {
  fb.rect(0, 0, W, H, C.ink); stars(fb, t, 70, H);
  const R = W * 1.6, cx = W / 2 - layer(cam, .05) % 40, cy = FLOOR + R - 40;
  for (let y = Math.max(0, Math.floor(cy - R - 8)); y < H; y++) {
    const dy = y - cy, w = Math.sqrt(Math.max(0, (R + 6) * (R + 6) - dy * dy)), w2 = Math.sqrt(Math.max(0, R * R - dy * dy));
    if (w > 0) fb.hline(Math.round(cx - w), Math.round(cx + w), y, C.cyan);
    if (w2 > 0) { fb.hline(Math.round(cx - w2), Math.round(cx + w2), y, C.blue); for (let x = Math.round(cx - w2); x < cx + w2; x += 1) { const hv = hash(Math.floor((x + t * 3) / 7), Math.floor(y / 3)); if (hv > .9) fb.px(x, y, C.white); else if (hv < .12) fb.px(x, y, C.green); } }
  }
  // cápsula flotando en órbita
  const kx = Math.round(W * .7 + Math.sin(t * .4) * 6 - layer(cam, .3) % 30), ky = Math.round(FLOOR * .35 + Math.cos(t * .5) * 3);
  for (let k = 0; k < 6; k++) fb.hline(kx - 10 + k, kx + 10 - k, ky - k, C.silver); fb.hline(kx - 11, kx + 11, ky + 1, C.dslate); fb.hline(kx - 10, kx + 10, ky + 2, C.ink);
  if (Math.floor(t * 2) % 4 === 0) { fb.px(kx + 12, ky - 2, C.white); fb.px(kx + 14, ky - 2, C.silver); }
  fb.rect(0, FLOOR + 8, W, H, C.ink);
}

// —— EL CIELO: la cápsula entra como una bola de fuego y deja una estela ——
function cielo(fb, cam, t) {
  sky(fb, [C.ink, C.night, C.navy, C.blue, C.cyan], FLOOR + 10);
  stars(fb, t, 30, FLOOR * .35);
  slots(cam, .1, 120, (i, x) => { const y = FLOOR - 20 - Math.floor(hash(i, 2) * 26); for (const [dx, r] of [[0, 8], [10, 11], [22, 7]]) fb.disc(x + dx, y, r, C.white); });
  // bola de fuego: cruza en diagonal cada 6 s
  const ph = (t / 6) % 1, fx = Math.round(W * (1.1 - ph * 1.3)), fy = Math.round(H * (.08 + ph * .45));
  for (let k = 0; k < 40; k++) { const x = fx + k * 3, y = fy - k; fb.px(x, y, k < 6 ? C.white : k < 16 ? C.yellow : k < 28 ? C.orange : C.rose); if (k < 20) fb.px(x, y + 1, k < 10 ? C.yellow : C.orange); }
  fb.disc(fx, fy, 4, C.orange); fb.disc(fx, fy, 2, C.white);
  fb.rect(0, FLOOR + 10, W, H, C.dslate);
}

// —— LA TORMENTA: pueblo blanco andaluz bajo nubarrones, lluvia, granizo que rebota y relámpagos ——
function tormenta(fb, cam, t) {
  const rayo = (t % 5.3) < .12 || ((t + 1.7) % 7.1) < .08;
  sky(fb, rayo ? [C.white, C.silver, C.steel] : [C.ink, C.night, C.dslate, C.slate]);
  slots(cam, .1, 90, (i, x) => { const y = 6 + Math.floor(hash(i, 2) * 26); for (const [dx, r] of [[0, 14], [16, 18], [34, 13], [48, 10]]) fb.disc(x + dx + Math.round(t * 4) % 90, y, r, hash(i, dx) > .5 ? C.dslate : C.slate); });
  if (rayo) { let x = Math.round(W * (.3 + .4 * hash(Math.floor(t / 5.3), 1))), y = 20; while (y < FLOOR - 50) { const nx = x + Math.round((hash(x, y) - .5) * 10); fb.line(x, y, nx, y + 8, C.white); x = nx; y += 8; } }
  slots(cam, .45, 46, (i, x) => {   // casas blancas con tejado de teja
    const h = 26 + Math.floor(hash(i, 3) * 18);
    fb.rect(x + 2, FLOOR - h, 40, h, C.white); fb.rect(x + 2, FLOOR - h, 40, 1, C.silver);
    for (let k = 0; k < 6; k++) fb.hline(x + k, x + 43 - k, FLOOR - h - k, k < 1 ? C.ink : C.clay);
    fb.rect(x + 8, FLOOR - h + 8, 6, 7, C.dbrown); fb.rect(x + 28, FLOOR - h + 8, 6, 7, C.dbrown); fb.rect(x + 18, FLOOR - 13, 8, 13, C.brown);
    if (hash(i, 9) > .5) for (let k = 0; k < 3; k++) fb.disc(x + 10 + k * 9, FLOOR - h + 18, 2, [C.red, C.pink, C.lime][k]);   // macetas
  });
  for (let i = 0; i < 90; i++) { const x0 = Math.floor(hash(i, 3) * (W + 40)), y = Math.floor(((hash(i, 5) * FLOOR + t * 210) % FLOOR)); const x = (x0 - Math.floor(y * .15)) % W; fb.vline(x, y, y + 3, C.steel); }
  for (let i = 0; i < 24; i++) {   // granizo: cae y rebota en el suelo
    const ph = (t * .9 + hash(i, 7)) % 1, x = Math.round(hash(i, 8) * W);
    const y = ph < .8 ? Math.round(ph / .8 * FLOOR) : Math.round(FLOOR - Math.sin((ph - .8) / .2 * Math.PI) * 6);
    fb.rect(x, y, 2, 2, C.white); fb.px(x, y, C.cyan);
  }
  fb.rect(0, FLOOR, W, H - FLOOR, C.slate); fb.hline(0, W - 1, FLOOR, C.ink);
  for (let i = 0; i < 40; i++) fb.rect(Math.floor(hash(i, 11) * W), FLOOR + 2 + Math.floor(hash(i, 12) * (H - FLOOR - 4)), 2, 1, C.white);   // bolitas en el suelo
}

// —— DENTRO DE LA NUBE: algodón gris y blanco, flechas de viento hacia arriba, gotas y granizos subiendo ——
function nube(fb, cam, t) {
  fb.gradV(0, 0, W, H, [C.steel, C.silver, C.slate, C.dslate]);
  slots(cam, .2, 70, (i, x) => { for (let k = 0; k < 5; k++) fb.disc(x + k * 14 + Math.round(Math.sin(t * .5 + i + k) * 3), Math.round(H * (.15 + .7 * hash(i, k))), 10 + Math.floor(hash(i, k + 3) * 10), k % 2 ? C.white : C.silver); });
  for (let i = 0; i < 6; i++) {   // corrientes de viento hacia arriba
    const x = Math.round(W * (.1 + .16 * i) - layer(cam, .3) % 40), off = (t * 70 + i * 37) % (H + 40);
    for (let k = 0; k < 4; k++) { const y = Math.round(H + 20 - ((off + k * 45) % (H + 40))); fb.vline(x, y, y + 10, C.cyan); fb.px(x - 1, y + 1, C.cyan); fb.px(x + 1, y + 1, C.cyan); fb.px(x - 2, y + 2, C.cyan); fb.px(x + 2, y + 2, C.cyan); }
  }
  for (let i = 0; i < 30; i++) { const x = Math.round(hash(i, 4) * W + Math.sin(t * 2 + i) * 4), y = Math.round(H - ((t * (30 + 40 * hash(i, 6)) + hash(i, 5) * H) % H)); if (i % 4) fb.px(x, y, C.blue); else { fb.rect(x, y, 2, 2, C.white); } }
}

// —— vida ambiente: cada sitio tiene algo que se mueve ——
const fr = (t, k) => ((t * k) % 1 + 1) % 1;
function pajaro(fb, x, y, t, col) { const a = Math.floor(t * 6) % 2; fb.px(x, y, col); fb.px(x - 1, y - a, col); fb.px(x - 2, y - 1 + a, col); fb.px(x + 1, y - a, col); fb.px(x + 2, y - 1 + a, col); }

// —— 18/11/2026 (aviones): aeropuerto de noche, sala de radar y aerovías ——
function aeropuerto(fb, cam, t) {
  sky(fb, [C.ink, C.night, C.navy, C.plum]);
  stars(fb, t, 26, FLOOR * .5);
  slots(cam, .2, 40, (i, x) => { const h = 10 + Math.floor(hash(i, 5) * 14); fb.rect(x, FLOOR - 22 - h, 36, h, C.night); });
  // terminal con cristaleras
  slots(cam, .45, 130, (i, x) => { fb.rect(x, FLOOR - 34, 100, 26, C.dslate); fb.rect(x, FLOOR - 36, 100, 3, C.slate);
    for (let wx = x + 4; wx < x + 96; wx += 8) fb.rect(wx, FLOOR - 30, 5, 10, hash(i * 9 + wx, 2) > .3 ? C.amber : C.navy);
    // torre de control
    if (i % 2 === 0) { fb.rect(x + 108, FLOOR - 70, 6, 62, C.silver); fb.rect(x + 100, FLOOR - 82, 22, 12, C.dslate); fb.rect(x + 102, FLOOR - 80, 18, 5, C.cyan); if (Math.floor(t * 2) % 2) fb.px(x + 111, FLOOR - 85, C.red); } });
  // aviones aparcados (silueta)
  slots(cam, .75, 90, (i, x) => { if (hash(i, 8) > .45) { fb.rect(x, FLOOR - 14, 34, 6, C.silver); fb.rect(x + 30, FLOOR - 13, 6, 4, C.white); fb.rect(x + 2, FLOOR - 24, 5, 10, C.red); fb.rect(x + 12, FLOOR - 10, 14, 2, C.slate); } });
  // pista con luces
  fb.rect(0, FLOOR, W, H - FLOOR, C.dslate); fb.hline(0, W - 1, FLOOR, C.slate);
  const o = layer(cam, 1);
  for (let x = -((o % 20) + 20) % 20; x < W; x += 20) { fb.rect(x, FLOOR + 10, 10, 2, C.white); fb.px(x + 4, FLOOR + 2, Math.floor(t * 3 + x) % 3 ? C.cyan : C.white); fb.px(x + 4, FLOOR + 20, C.amber); }
}
function radar(fb, cam, t) {
  fb.rect(0, 0, W, H, C.ink);
  const cx = Math.round(W / 2 - layer(cam, .1)), cy = Math.round(FLOOR * .48), R = Math.round(Math.min(W, FLOOR) * .42);
  for (let k = 1; k <= 4; k++) fb.circle ? fb.circle(cx, cy, Math.round(R * k / 4), C.dgreen) : null;
  for (let a = 0; a < 360; a += 2) for (let k = 1; k <= 4; k++) { const rr = R * k / 4; fb.px(Math.round(cx + Math.cos(a * Math.PI / 180) * rr), Math.round(cy + Math.sin(a * Math.PI / 180) * rr), C.dgreen); }
  fb.hline(cx - R, cx + R, cy, C.dgreen); fb.vline(cx, cy - R, cy + R, C.dgreen);
  const ang = t * 1.6;
  for (let d = 0; d < 26; d++) { const aa = ang - d * .02; for (let rr = 2; rr < R; rr += 1) { const x = Math.round(cx + Math.cos(aa) * rr), y = Math.round(cy + Math.sin(aa) * rr); if (bayer(x, y) < 1 - d / 26) fb.px(x, y, d < 3 ? C.lime : C.green); } }
  for (let i = 0; i < 9; i++) { const a0 = hash(i, 4) * Math.PI * 2 + t * (hash(i, 6) - .5) * .2, rr = R * (.2 + .75 * hash(i, 5)); const x = Math.round(cx + Math.cos(a0) * rr), y = Math.round(cy + Math.sin(a0) * rr);
    let da = ((ang - a0) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); const brillo = da < 1.2; fb.rect(x - 1, y - 1, 3, 3, brillo ? C.lime : C.dgreen); if (brillo) text(fb, 'FL' + (300 + i * 10), x + 3, y - 3, C.green); }
  // consola
  fb.rect(0, FLOOR, W, H - FLOOR, C.dslate); fb.hline(0, W - 1, FLOOR, C.slate);
  for (let x = 6; x < W; x += 14) fb.rect(x, FLOOR + 6, 6, 3, Math.floor(t * 2 + x) % 4 ? C.amber : C.red);
}
function aerovias(fb, cam, t) {
  sky(fb, [C.navy, C.blue, C.cyan, C.white]);
  slots(cam, .15, 60, (i, x) => { if (hash(i, 3) > .4) { const y = Math.round(FLOOR * (.55 + .3 * hash(i, 7))); for (let k = 0; k < 4; k++) fb.disc(x + k * 8, y - (k % 2) * 3, 6, C.white); } });
  // carriles de altura: este (impar, naranja) y oeste (par, cian)
  const nivel = n => Math.round(FLOOR * (.12 + n * .16));
  for (let n = 0; n < 5; n++) { const y = nivel(n), c = n % 2 ? C.cyan : C.orange;
    for (let x = 0; x < W; x += 6) if (bayer(x, y) < .6) fb.px(x, y, c);
    const dir = n % 2 ? -1 : 1, px = Math.round(((t * 22 * dir + n * 70) % (W + 40) + W + 40) % (W + 40)) - 20;
    fb.rect(px - 8, y - 2, 16, 3, C.white); fb.rect(px + (dir > 0 ? 6 : -9), y - 1, 3, 2, C.white); fb.rect(px - 2, y - 4, 4, 7, C.silver); fb.rect(px + (dir > 0 ? -8 : 6), y - 5, 2, 4, C.red); }
  ground(fb, cam, FLOOR, C.green, C.dgreen, 1, 18);
}
const AMB = {
  mirador(fb, t) { for (let j = 0; j < 2; j++) { const p = ((t + j * 2.7) / 4) % 1; if (p < .3) { const u = p / .3, x = Math.round(W * (.85 - .55 * u) + j * 30), y = Math.round(FLOOR * (.06 + .25 * u) + j * 10); for (let i = 0; i < 10; i++) fb.px(x + i, y - Math.round(i * .45), i < 2 ? C.white : i < 5 ? C.yellow : C.cyan); } } },
  playa(fb, t) { for (let i = 0; i < 3; i++) pajaro(fb, Math.round(fr(t + i * 2.3, 1 / 10) * (W + 20)) - 10, Math.round(FLOOR * (.12 + .07 * i) + Math.sin(t * 1.5 + i) * 4), t + i * .4, C.ink);
    const bx = Math.round(fr(t, 1 / 18) * (W + 60)) - 30, by = FLOOR - 30 + Math.round(Math.sin(t * 2) * 1.5);   // barquito
    fb.rect(bx, by, 16, 4, C.red); fb.vline(bx + 7, by - 12, by, C.ink); for (let k = 0; k < 10; k++) fb.hline(bx + 8, bx + 8 + Math.round(k * .7), by - 12 + k, C.white); },
  montana(fb, t) { if (Math.floor(t * 2.3) % 9 === 0 && fr(t * 2.3, 1) < .25) { fb.rect(0, 0, W, 2, C.white); } },
  fondo(fb, t) { for (let i = 0; i < 3; i++) { const x = Math.round(fr(t + i * 4.1, i % 2 ? .06 : -.05) * (W + 40)) - 20, y = Math.round(FLOOR * (.3 + .15 * i) + Math.sin(t * 2 + i) * 4), c = [C.orange, C.yellow, C.pink][i], d = i % 2 ? 1 : -1;
    fb.rect(x - 4, y - 2, 9, 5, c); fb.px(x - 5 * d, y, c); fb.px(x - 6 * d, y - 1, c); fb.px(x - 6 * d, y + 1, c); fb.px(x + 3 * d, y - 1, C.ink); } },
  desierto(fb, t) { const x = Math.round(W * .55 + Math.sin(t * .8) * 4), y = FLOOR - 20 + Math.round(Math.sin(t * 2) * 1.5);   // alguien flotando
    fb.rect(x, y, 14, 3, C.skin); fb.disc(x + 16, y, 3, C.skin); fb.rect(x + 2, y - 1, 6, 2, C.red); fb.hline(x - 4, x + 22, y + 3, C.white); },

  hoy(fb, t) {   // avión con luz parpadeante y coches por la calle
    const x = Math.round(fr(t, 1 / 14) * (W + 40)) - 20, y = Math.round(FLOOR * .2);
    fb.hline(x - 4, x + 4, y, C.silver); fb.px(x - 4, y - 1, C.silver); if (Math.floor(t * 3) % 2) fb.px(x + 4, y, C.red);
    for (let i = 0; i < 3; i++) { const cx = Math.round(fr(t + i * 3.1, i % 2 ? .09 : -.12) * (W + 30)) - 15, cy = FLOOR + 6 + (i % 2) * 6;
      fb.rect(cx, cy, 12, 4, [C.red, C.cyan, C.yellow][i]); fb.rect(cx + 3, cy - 2, 6, 2, C.ink); fb.px(i % 2 ? cx + 11 : cx, cy + 1, C.yellow); }
  },
  mercado(fb, t) { for (let i = 0; i < 4; i++) pajaro(fb, Math.round(fr(t + i * 1.7, 1 / 11) * (W + 20)) - 10, Math.round(FLOOR * (.15 + .07 * i) + Math.sin(t * 2 + i) * 3), t + i * .3, C.ink); },
  londres(fb, t) { for (let i = 0; i < 3; i++) pajaro(fb, W + 10 - Math.round(fr(t + i * 2.3, 1 / 9) * (W + 20)), Math.round(FLOOR * (.12 + .08 * i) + Math.sin(t * 1.5 + i) * 4), t + i * .4, C.ink); },
  datos(fb, t) { for (let i = 0; i < 18; i++) { const x = Math.round(hashA(i) * W), y = Math.round(FLOOR - fr(t + i * .7, .08 + hashA(i + 9) * .06) * FLOOR); if (Math.floor(t * 4 + i) % 3) fb.px(x + Math.round(Math.sin(t + i) * 3), y, C.cyan); } },
  nasdaq(fb, t) {   // focos que barren el cielo
    for (let k = 0; k < 2; k++) { const bx = Math.round(W * (.2 + .6 * k)), a = -Math.PI / 2 + Math.sin(t * .7 + k * 2) * .5;
      for (let r = 0; r < FLOOR; r += 2) for (let w = -1; w <= 1; w++) { const x = Math.round(bx + Math.cos(a) * r + w * r * .05), y = Math.round(FLOOR - Math.sin(-a) * r); if ((x + y) % 3 === 0) fb.px(x, y, C.silver); } }
  },
  cruce(fb, t) { for (let i = 0; i < 5; i++) { const x = Math.round(fr(t + i * 2.1, .05) * W + Math.sin(t * 2 + i) * 8), y = Math.round(FLOOR - 8 - Math.abs(Math.sin(t * 1.3 + i)) * 30), a = Math.floor(t * 10 + i) % 2, c = [C.pink, C.yellow, C.orange, C.white, C.lime][i]; fb.px(x, y, c); fb.px(x - 1, y - a, c); fb.px(x + 1, y - a, c); } },
  puerta(fb, t) { for (let i = 0; i < 14; i++) { const x = Math.round(W * hashA(i) + Math.sin(t * 2 + i) * 4), y = Math.round(FLOOR - fr(t + i * .9, .12 + hashA(i + 3) * .1) * FLOOR * .8); if (Math.floor(t * 6 + i) % 4) fb.px(x, y, i % 3 ? C.orange : C.yellow); } },
};
function hashA(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const BASE = { aeropuerto, radar, aerovias, hoy, mercado, londres, datos, nasdaq, cruce, mirador, puerta, playa, montana, fondo, desierto, lanzamiento, espacio, cielo, tormenta, nube };
// 19/11/2026: los lugares nuevos solo existen en vóxeles; el 2D 'hoy' queda solo para miniaturas de partidas
Object.assign(BASE, { salon: hoy, pixeles: hoy, mosaico: hoy, hemiciclo: hoy, provincias: hoy, recuento: hoy, tienda: hoy, leonida: hoy, vicecity: hoy, falla: hoy, ondas: hoy, aviso: hoy, escaparate: hoy, cuentas: hoy, filadelfia: hoy, arena: hoy, distritos: hoy, mentor: hoy });
// 21/11/2026: lluvia en Galicia, Solo en casa y F1 en Las Vegas
Object.assign(BASE, { costa: hoy, atlantico: hoy, ladera: hoy, nevada: hoy, plato: hoy, winnetka: hoy, strip: hoy, garaje: hoy, casinos: hoy });
export const LUGARES = Object.fromEntries(Object.entries(BASE).map(([k, f]) => [k, (fb, cam, t) => { f(fb, cam, t); AMB[k] && AMB[k](fb, t); }]));
export const NOMBRE = { costa: 'LA COSTA', atlantico: 'EL ATLÁNTICO', ladera: 'LA MONTAÑA', nevada: 'LA CASA', plato: 'EL RODAJE', winnetka: 'WINNETKA', strip: 'LA RECTA', garaje: 'EL GARAJE', casinos: 'LOS CASINOS',  falla: 'LA FALLA', ondas: 'BAJO TIERRA', aviso: 'EL AVISO', escaparate: 'LA TIENDA', cuentas: 'LAS CUENTAS', filadelfia: 'FILADELFIA', arena: 'LA ARENA', distritos: 'LOS DISTRITOS', mentor: 'EL MENTOR', salon: 'EL SALÓN', pixeles: 'DENTRO DE LA IMAGEN', mosaico: 'EL MOSAICO', hemiciclo: 'EL HEMICICLO', provincias: 'LAS PROVINCIAS', recuento: 'EL RECUENTO', tienda: 'LA TIENDA', leonida: 'LEONIDA', vicecity: 'VICE CITY', aeropuerto: 'EL AEROPUERTO', radar: 'EL RADAR', aerovias: 'LAS AEROVÍAS', hoy: 'HOY', mercado: 'EL MERCADO', londres: 'LONDRES · 1720', datos: 'CENTRO DE DATOS', nasdaq: 'NUEVA YORK · 2000', cruce: 'EL CRUCE', mirador: 'EL MIRADOR', puerta: 'LA ÚLTIMA PUERTA', playa: 'LA PLAYA', montana: 'LA MONTAÑA', fondo: 'EL FONDO DEL MAR', desierto: 'EL MAR MUERTO', lanzamiento: 'CABO CAÑAVERAL', espacio: 'EN ÓRBITA', cielo: 'LA REENTRADA', tormenta: 'MÁLAGA', nube: 'DENTRO DE LA NUBE' };
// 22/11/2026: la luz de noche, las medallas y el penalti
Object.assign(BASE, { anochecer: hoy, parque_solar: hoy, eolico: hoy, vitrina: hoy, archivo: hoy, imprenta: hoy, estadio: hoy, medida: hoy, milford: hoy });
Object.assign(NOMBRE, { anochecer: 'LA CIUDAD', parque_solar: 'LA RED', eolico: 'LOS MOLINOS', vitrina: 'LA VITRINA', archivo: 'EL ARCHIVO', imprenta: 'LA IMPRENTA', estadio: 'EL ESTADIO', medida: 'EL ÁREA', milford: 'MILFORD · 1891' });
// 23/11/2026: el viento sur en Bilbao, la veda de encuestas y el Reino de León
Object.assign(BASE, { ria: hoy, cordillera: hoy, caserio: hoy, redaccion: hoy, colegio: hoy, andorra: hoy, reino: hoy, corte: hoy, cortes: hoy });
Object.assign(NOMBRE, { ria: 'LA RÍA', cordillera: 'LA MONTAÑA', caserio: 'EL CASERÍO', redaccion: 'LA REDACCIÓN', colegio: 'EL COLEGIO', andorra: 'ANDORRA', reino: 'EL REINO', corte: 'LA CORTE · 910', cortes: 'LAS CORTES · 1188' });
// 24/11/2026: A350 de fibra de carbono, Mundiales femeninos 2031-2035 y los tres 1-0 de España
Object.assign(BASE, { barajas: hoy, taller: hoy, crucero: hoy, oceano: hoy, cuadro: hoy, mexico: hoy, salon_trofeos: hoy, finales: hoy, podio: hoy });
Object.assign(NOMBRE, { barajas: 'BARAJAS', taller: 'EL TALLER', crucero: 'EN VUELO', oceano: 'EL ATLÁNTICO', cuadro: 'EL CUADRO', mexico: 'MÉXICO', salon_trofeos: 'LOS TROFEOS', finales: 'LAS FINALES', podio: 'EL PODIO' });
// 25/11/2026: la caída mundial de Microsoft, el permiso por nacimiento de 20 semanas y Mario Kart World 1.9.0
Object.assign(BASE, { oficinas: hoy, pasarelas: hoy, sala_roja: hoy, cuarto_bebe: hoy, semanario: hoy, diputacion: hoy, pista_arena: hoy, remezcla: hoy, sala_replay: hoy });
Object.assign(NOMBRE, { oficinas: 'LA OFICINA', pasarelas: 'LAS PASARELAS', sala_roja: 'CÓDIGO ROJO', cuarto_bebe: 'EL CUARTO', semanario: 'LAS SEMANAS', diputacion: 'LA DIPUTACIÓN', pista_arena: 'LA PISTA', remezcla: 'LA REMEZCLA', sala_replay: 'LA REPETICIÓN' });
// 26/11/2026: Dimorphos (Hera), jornada de reflexión del 29-N y el gol 987 de Cristiano
Object.assign(BASE, { didymos: hoy, defensa: hoy, hera_sonda: hoy, plaza_mitin: hoy, calle_carteles: hoy, salon_voto: hoy, estadio_noche: hoy, taller_goles: hoy, madrid_blanco: hoy });
Object.assign(NOMBRE, { didymos: 'EL CHOQUE', defensa: 'LA DEFENSA', hera_sonda: 'LA VISITA', plaza_mitin: 'EL MITIN', calle_carteles: 'LA CALLE', salon_voto: 'EL VOTO', estadio_noche: 'EL PENALTI', taller_goles: 'LA CUENTA', madrid_blanco: 'EL MADRID' });
Object.assign(BASE, { teatro_gordo: hoy, taller_boj: hoy, bombo_giro: hoy, ayto_sorteo: hoy, aula_voto: hoy, lunes_libre: hoy, escenario_rock: hoy, productora: hoy, polo_sur: hoy });
Object.assign(NOMBRE, { teatro_gordo: 'EL BOMBO', taller_boj: 'LAS BOLAS', bombo_giro: 'EL AZAR', ayto_sorteo: 'EL SORTEO', aula_voto: 'LA MESA', lunes_libre: 'EL LUNES', escenario_rock: 'EL GUION', productora: 'LA PRODUCTORA', polo_sur: 'EL POLO SUR' });
// 28/11/2026: el megavatio-hora, los resultados del 29-N y la Copa Davis
Object.assign(BASE, { contador: hoy, cocina_vatios: hoy, nave_microondas: hoy, taller_watt: hoy });
Object.assign(NOMBRE, { contador: 'EL CONTADOR', cocina_vatios: 'LA COCINA', nave_microondas: 'LA NAVE', taller_watt: 'EL TALLER' });
Object.assign(BASE, { colegio_noche: hoy, mapa_horas: hoy, mesa_recuento: hoy });
Object.assign(NOMBRE, { colegio_noche: 'EL COLEGIO', mapa_horas: 'LOS RELOJES', mesa_recuento: 'EL RECUENTO' });
Object.assign(BASE, { pista_bolonia: hoy, boston_1900: hoy, trofeo_davis: hoy });
Object.assign(NOMBRE, { pista_bolonia: 'BOLONIA', boston_1900: 'BOSTON, 1900', trofeo_davis: 'EL TROFEO' });
Object.assign(BASE, { tullamarine: hoy, pacifico: hoy, hangar_peso: hoy, pacifico_noche: hoy });
Object.assign(NOMBRE, { tullamarine: 'MELBOURNE', pacifico: 'EL PACÍFICO', hangar_peso: 'LA BÁSCULA', pacifico_noche: 'DE NOCHE' });
Object.assign(BASE, { autovia: hoy, carretera_anos: hoy, comision: hoy, deposito: hoy, oficios: hoy });
Object.assign(NOMBRE, { autovia: 'LA AUTOVÍA', carretera_anos: 'LOS AÑOS', comision: 'LA COMISIÓN', deposito: 'EL DEPÓSITO', oficios: 'OTROS OFICIOS' });
Object.assign(BASE, { lusail: hoy, parrilla_lusail: hoy, podio_lusail: hoy });
Object.assign(NOMBRE, { lusail: 'LUSAIL', parrilla_lusail: 'LA PARRILLA', podio_lusail: 'EL PODIO' });
// 30/11/2026: eclipse de 2027, participación del 29-N y cajas Día y Noche
Object.assign(BASE, { playa_eclipse: hoy, orbitas: hoy, franja_sombra: hoy, mirador_eclipse: hoy, colas_voto: hoy, junta_recuento: hoy, pleno_176: hoy, pulsadores: hoy, tienda_cartas: hoy, mesa_cartas: hoy, consola_reloj: hoy, ocho_caminos: hoy });
Object.assign(NOMBRE, { playa_eclipse: 'CÁDIZ', orbitas: 'EL ESPACIO', franja_sombra: 'LA SOMBRA', mirador_eclipse: 'MADRID', colas_voto: 'EL 29-N', junta_recuento: 'LA JUNTA', pleno_176: 'EL CONGRESO', pulsadores: 'LA VOTACIÓN', tienda_cartas: 'LA TIENDA', mesa_cartas: 'LAS CARTAS', consola_reloj: 'EL RELOJ', ocho_caminos: 'OCHO CAMINOS' });
// 01/12/2026: festivos que cambian de día, puente de diciembre y Copa en Almendralejo
Object.assign(BASE, { plaza_calendario: hoy, anillo_dias: hoy, tira_anos: hoy, calendarios_gemelos: hoy, mapa_festivos: hoy, despacho_festivo: hoy, estacion_puente: hoy, almendralejo: hoy, pizarra_copa: hoy, estadio_almendralejo: hoy, vestuario_copa: hoy });
Object.assign(NOMBRE, { plaza_calendario: 'LA PLAZA', anillo_dias: '365 DÍAS', tira_anos: 'LOS AÑOS', calendarios_gemelos: 'GEMELOS', mapa_festivos: 'EL MAPA', despacho_festivo: 'EL DESPACHO', estacion_puente: 'LA ESTACIÓN', almendralejo: 'ALMENDRALEJO', pizarra_copa: 'LA REGLA', estadio_almendralejo: 'LA NOCHE', vestuario_copa: 'LA COPA' });
// 02/12/2026: granizo en verano, huelga de profesores en Madrid y la duración de «Vengadores: Doomsday»
Object.assign(BASE, { vinedo_granizo: hoy, torre_tormenta: hoy, pista_antigranizo: hoy, patio_huelga: hoy, aula_horas: hoy, consejeria: hoy, vallecas_verde: hoy, cabina_proyeccion: hoy, carrera_rollos: hoy, cartelera_vacia: hoy });
Object.assign(NOMBRE, { vinedo_granizo: 'MENDOZA', torre_tormenta: 'LA NUBE', pista_antigranizo: 'LOS AVIONES', patio_huelga: 'LA HUELGA', aula_horas: 'EL AULA', consejeria: 'LA CONSEJERÍA', vallecas_verde: 'VALLECAS', cabina_proyeccion: 'LA CABINA', carrera_rollos: 'LA CARRERA', cartelera_vacia: 'LA CARTELERA' });
// 03/12/2026: el Gigante de Tarapacá, el Día de Navarra y el Spotify Wrapped 2026
Object.assign(BASE, { cerro_unita: hoy, desierto_seco: hoy, cerro_huellas: hoy, plaza_navarra: hoy, castillo_javier: hoy, travesia: hoy, camino_javier: hoy, escenario_global: hoy, isla_canaria: hoy, torre_reproducciones: hoy, sala_regalo: hoy });
Object.assign(NOMBRE, { cerro_unita: 'CERRO UNITA', desierto_seco: 'ATACAMA', cerro_huellas: 'LAS HUELLAS', plaza_navarra: 'NAVARRA', castillo_javier: 'JAVIER', travesia: 'LA TRAVESÍA', camino_javier: 'EL CAMINO', escenario_global: 'EL MUNDO', isla_canaria: 'CANARIAS', torre_reproducciones: 'LA TORRE', sala_regalo: 'WRAPPED' });
Object.assign(BASE, { lyon_confluence: hoy, muro_corte: hoy, casa_pueblo: hoy, alameda_osuna: hoy, capricho_siglos: hoy, salon_duquesa: hoy, pabellon_noche: hoy, columnas_triples: hoy, cancha_1979: hoy });
Object.assign(NOMBRE, { lyon_confluence: 'LYON', muro_corte: 'EL MURO', casa_pueblo: 'EL PUEBLO', alameda_osuna: 'EL CAPRICHO', capricho_siglos: 'LOS SIGLOS', salon_duquesa: 'EL SALÓN', pabellon_noche: 'MIAMI', columnas_triples: 'EL RANKING', cancha_1979: '1979' });
// 05/12/2026: la niebla del puente, el suelo de Mestalla y «La bola negra» en los Critics Choice
Object.assign(BASE, { meseta_niebla: hoy, campo_helado: hoy, valle_tapa: hoy, mestalla_viejo: hoy, nou_mestalla: hoy, solar_mestalla: hoy, alfombra_focos: hoy, sala_votos: hoy, hangar_gala: hoy });
Object.assign(NOMBRE, { meseta_niebla: 'LA MESETA', campo_helado: 'LA NOCHE', valle_tapa: 'EL VALLE', mestalla_viejo: 'MESTALLA', nou_mestalla: 'EL NUEVO', solar_mestalla: 'EL SOLAR', alfombra_focos: 'LOS FOCOS', sala_votos: 'EL RÉCORD', hangar_gala: 'LA GALA' });
Object.assign(BASE, { costa_tormenta: hoy, corte_dana: hoy, huerta_turis: hoy, escalera_67: hoy, ventanilla_cotiza: hoy, retiro_1919: hoy, teatro_premios: hoy, sala_jurado: hoy, carrera_indie: hoy });
Object.assign(NOMBRE, { costa_tormenta: 'LA COSTA', corte_dana: 'EL CIELO', huerta_turis: 'TURÍS', escalera_67: 'LA ESCALERA', ventanilla_cotiza: 'LA CARTILLA', retiro_1919: '1919', teatro_premios: 'LA GALA', sala_jurado: 'EL JURADO', carrera_indie: 'LOS INDIES' });
// 07/12/2026: el móvil con frío, los 80 litros por metro cuadrado y el campeón de 20 años
Object.assign(BASE, { calle_helada: hoy, pila_corte: hoy, polo_baterias: hoy, costa_valencia: hoy, metro_lluvia: hoy, columna_oliva: hoy, curva_mexico: hoy, edades_f1: hoy, abudabi_ascari: hoy });
Object.assign(NOMBRE, { calle_helada: 'LA CALLE', pila_corte: 'LA BATERÍA', polo_baterias: 'EL HIELO', costa_valencia: 'LA COSTA', metro_lluvia: 'EL METRO', columna_oliva: 'OLIVA', curva_mexico: 'LA META', edades_f1: 'LAS EDADES', abudabi_ascari: 'EL CIERRE' });
// 08/12/2026: el festivo del 8 de diciembre, los aviones desviados por la tormenta y la hora de estreno de la serie
Object.assign(BASE, { plaza_festivo: hoy, rueda_meses: hoy, mapa_lunes: hoy, sala_bula: hoy, pista_malaga: hoy, torre_nube: hoy, rafaga_pista: hoy, salon_estreno: hoy, lunes_capitulos: hoy, cola_casting: hoy });
Object.assign(NOMBRE, { plaza_festivo: 'LA PLAZA', rueda_meses: 'LOS MESES', mapa_lunes: 'EL MAPA', sala_bula: 'LA BULA', pista_malaga: 'MÁLAGA', torre_nube: 'LA NUBE', rafaga_pista: 'LA RÁFAGA', salon_estreno: 'EL SALÓN', lunes_capitulos: 'LOS LUNES', cola_casting: 'EL CASTING' });
// 09/12/2026: el telescopio Roman, las hipotecas fijas y Mariah Carey en la Super Bowl
Object.assign(BASE, { cielo_mosaico: hoy, orbita_roman: hoy, recuadros_cielo: hoy, plaza_pixeles: hoy, escaparate_banco: hoy, escalera_euribor: hoy, dos_tuberias: hoy, estadio_himno: hoy, estadio_2002: hoy, tienda_villancico: hoy });
Object.assign(NOMBRE, { cielo_mosaico: 'EL CIELO', orbita_roman: 'LA ÓRBITA', recuadros_cielo: 'EL CAMPO', plaza_pixeles: 'LOS PÍXELES', escaparate_banco: 'EL BANCO', escalera_euribor: 'EL EURÍBOR', dos_tuberias: 'EL ÍNDICE', estadio_himno: 'EL ESTADIO', estadio_2002: 'EL MARCADOR', tienda_villancico: 'LA TIENDA' });
Object.assign(BASE, { salon_nube: hoy, centro_datos: hoy, ruta_datos: hoy, movil_gigante: hoy, islas_idiomas: hoy, bandeja_chats: hoy, estadio_doha: hoy, area_doha: hoy, vitrina_platas: hoy });
Object.assign(NOMBRE, { salon_nube: 'EL SALÓN', centro_datos: 'LOS SERVIDORES', ruta_datos: 'EL VIAJE', movil_gigante: 'EL AVISO', islas_idiomas: 'LOS IDIOMAS', bandeja_chats: 'EL FILTRO', estadio_doha: 'EL ESTADIO', area_doha: 'EL ÁREA', vitrina_platas: 'LAS FINALES' });
// 11/12/2026: la calima de Canarias, el rescate a la banca y Ruud con Ferrer en Manacor
Object.assign(BASE, { isla_calima: hoy, viento_sahara: hoy, corte_calima: hoy, camara_tesoro: hoy, puente_2012: hoy, calendario_plazos: hoy, pista_cubierta: hoy, final_tierra: hoy });
Object.assign(NOMBRE, { isla_calima: 'LA ISLA', viento_sahara: 'EL VIENTO', corte_calima: 'LAS CUMBRES', camara_tesoro: 'EL PAGO', puente_2012: 'EL PRÉSTAMO', calendario_plazos: 'LOS PLAZOS', pista_cubierta: 'LA ACADEMIA', final_tierra: 'LA FINAL' });
// 12/12/2026: el grano de Cine de barrio, la pensión de 2027 y el Arsenal 2-4 Real Madrid
Object.assign(BASE, { sala_barrio: hoy, emulsion: hoy, tira_fotogramas: hoy, oficina_jubilacion: hoy, muro_meses: hoy, dos_cuentas: hoy, estadio_londres: hoy, area_emirates: hoy, sala_prensa: hoy });
Object.assign(BASE, { campo_geminidas: hoy, orbita_faeton: hoy, cielo_corte: hoy });
Object.assign(NOMBRE, { campo_geminidas: 'EL CAMPO', orbita_faeton: 'EL POLVO', cielo_corte: 'EL CIELO' });
Object.assign(BASE, { concesionario: hoy, cadena_piezas: hoy, sala_ley: hoy });
Object.assign(NOMBRE, { concesionario: 'EL CONCESIONARIO', cadena_piezas: 'LAS PIEZAS', sala_ley: 'LA LEY' });
Object.assign(BASE, { salida_palmera: hoy, calendario_carrera: hoy, meta_glorieta: hoy });
Object.assign(NOMBRE, { salida_palmera: 'LA SALIDA', calendario_carrera: 'LA FECHA', meta_glorieta: 'LA META' });
Object.assign(NOMBRE, { sala_barrio: 'EL CINE', emulsion: 'LA PLATA', tira_fotogramas: 'LOS FOTOGRAMAS', oficina_jubilacion: 'LA OFICINA', muro_meses: 'LOS MESES', dos_cuentas: 'LAS CUENTAS', estadio_londres: 'EL ESTADIO', area_emirates: 'LOS GOLES', sala_prensa: 'LA RUEDA' });
// 14/12/2026: ya anochece más tarde, la pensión con deudas prescritas y el Europeo de balonmano en cinco países
Object.assign(BASE, { ocaso_madrid: hoy, arco_sol: hoy, orbita_elipse: hoy, ventanilla_pension: hoy, reloj_deuda: hoy, sala_tribunal: hoy, pista_antalya: hoy, mapa_estrecho: hoy, cinco_sedes: hoy });
Object.assign(NOMBRE, { ocaso_madrid: 'LA CIUDAD', arco_sol: 'EL CIELO', orbita_elipse: 'LA ÓRBITA', ventanilla_pension: 'LA OFICINA', reloj_deuda: 'LA DEUDA', sala_tribunal: 'EL TRIBUNAL', pista_antalya: 'LA PISTA', mapa_estrecho: 'EL MAPA', cinco_sedes: 'LAS SEDES' });
// 15/12/2026: la cencellada, las luces de Ciudad Rodrigo y la final de la Copa NBA que no cuenta
Object.assign(BASE, { chopera_blanca: hoy, rama_helada: hoy, cumbre_nube: hoy, plaza_luces: hoy, tablero_pueblos: hoy, ciudad_amurallada: hoy, cancha_final: hoy, tabla_bolas: hoy, peana_copa: hoy });
Object.assign(NOMBRE, { chopera_blanca: 'LA CHOPERA', rama_helada: 'LA RAMA', cumbre_nube: 'LA CUMBRE', plaza_luces: 'LA PLAZA', tablero_pueblos: 'EL DUELO', ciudad_amurallada: 'LA MURALLA', cancha_final: 'LA FINAL', tabla_bolas: 'LA LIGA', peana_copa: 'LA COPA' });
// 16/12/2026: la lluvia que era nieve, las tarjetas de Redsys y Marvel en Almería
Object.assign(BASE, { calle_aguacero: hoy, nube_copos: hoy, ladera_cota: hoy, mar_tarjetas: hoy, escritorio_compra: hoy, oficina_banco: hoy, caja_tienda: hoy, desierto_tabernas: hoy, plato_mundos: hoy, poblado_oeste: hoy });
Object.assign(NOMBRE, { calle_aguacero: 'LA CALLE', nube_copos: 'LA NUBE', ladera_cota: 'EL MONTE', mar_tarjetas: 'TARJETAS', escritorio_compra: 'LA COMPRA', oficina_banco: 'EL BANCO', caja_tienda: 'LA TIENDA', desierto_tabernas: 'EL DESIERTO', plato_mundos: 'EL PLATÓ', poblado_oeste: 'EL POBLADO' });
// 17/12/2026: el olor a lluvia, los interinos y la Nochevieja de Salamanca
Object.assign(BASE, { calle_petricor: hoy, suelo_corte: hoy, nariz_cubos: hoy, oficina_publica: hoy, via_luxemburgo: hoy, plaza_cuatro: hoy, plaza_mayor_noche: hoy, residencia_maletas: hoy, mesa_gominolas: hoy });
Object.assign(NOMBRE, { calle_petricor: 'EL CAMINO', suelo_corte: 'EL SUELO', nariz_cubos: 'LA NARIZ', oficina_publica: 'LA OFICINA', via_luxemburgo: 'EL TRIBUNAL', plaza_cuatro: 'LA PLAZA', plaza_mayor_noche: 'LA PLAZA', residencia_maletas: 'EL PISO', mesa_gominolas: 'LA MESA' });
// 18/12/2026 (modo reel): el Gordo, la nevera y la hora
Object.assign(BASE, { coliseo_gordo: hoy, mesa_decimo: hoy, cocina_nevera: hoy, mapa_husos: hoy, plaza_mediodia: hoy });
Object.assign(NOMBRE, { coliseo_gordo: 'EL ESTADIO', mesa_decimo: 'EL DÉCIMO', cocina_nevera: 'LA NEVERA', mapa_husos: 'EL MAPA', plaza_mediodia: 'LA PLAZA' });
// 18/12/2026 tarde (modo reel): el punto ciego
Object.assign(BASE, { pared_punto: hoy, ojo_corte: hoy, pared_cerebro: hoy, fondo_pulpo: hoy });
Object.assign(NOMBRE, { pared_punto: 'LA PRUEBA', ojo_corte: 'EL OJO', pared_cerebro: 'EL CEREBRO', fondo_pulpo: 'EL MAR' });
// 19/12/2026: olas de 10 metros y contraseña de Renfe
Object.assign(BASE, { faro_temporal: hoy, pista_viento: hoy, corte_ola: hoy, ola_gigante: hoy, anden_datos: hoy, taller_claves: hoy, muelle_anzuelo: hoy, teclado_gigante: hoy });
Object.assign(NOMBRE, { faro_temporal: 'LA COSTA', pista_viento: 'EL VIENTO', corte_ola: 'LA OLA', ola_gigante: 'LA BOYA', anden_datos: 'LA ESTACIÓN', taller_claves: 'LAS LLAVES', muelle_anzuelo: 'EL ANZUELO', teclado_gigante: 'EL TECLADO' });
// 20/12/2026: el día más corto, las tiendas del domingo y los impuestos del Gordo y del bote
Object.assign(BASE, { pueblo_corto: hoy, cocina_sopa: hoy, tierra_calor: hoy, cala_fria: hoy, galeria_compras: hoy, mapa_compras: hoy, puerta_barrio: hoy, muro_domingos: hoy, plato_premios: hoy, mesa_cien: hoy, dos_caminos: hoy, escalera_premios: hoy });
Object.assign(NOMBRE, { pueblo_corto: 'EL PUEBLO', cocina_sopa: 'LA COCINA', tierra_calor: 'EL CALOR', cala_fria: 'LA CALA', galeria_compras: 'LAS TIENDAS', mapa_compras: 'EL MAPA', puerta_barrio: 'EL BARRIO', muro_domingos: 'CEUTA', plato_premios: 'EL PLATÓ', mesa_cien: 'LAS CUENTAS', dos_caminos: 'LAS REGLAS', escalera_premios: 'LOS PREMIOS' });
Object.assign(BASE, { terraza_luna: hoy, orbita_huevo: hoy, balcon_una: hoy, calle_loteria: hoy, escritorio_decimo: hoy, almacen_decimos: hoy, riazor_mar: hoy, muralla_rayas: hoy, area_tacon: hoy });
Object.assign(NOMBRE, { terraza_luna: 'LA AZOTEA', orbita_huevo: 'EL CAMINO', balcon_una: 'LA PRUEBA', calle_loteria: 'LA CALLE', escritorio_decimo: 'INTERNET', almacen_decimos: 'EL ALMACÉN', riazor_mar: 'RIAZOR', muralla_rayas: 'EL MURO', area_tacon: 'EL TACONAZO' });
// 21/12/2026 (modo reel, proceso por dentro): la quemadura del horno
Object.assign(BASE, { cocina_horno: hoy, piel_corte: hoy });
Object.assign(NOMBRE, { cocina_horno: 'LA COCINA', piel_corte: 'LA PIEL' });
// 21/12/2026: escenas de pixel art 2D (pix2d.js)
Object.assign(BASE, { cocina_px: hoy, piel_px: hoy });
Object.assign(NOMBRE, { cocina_px: 'LA COCINA', piel_px: 'LA PIEL' });
// 22/12/2026: el reintegro (pixel art 2D)
Object.assign(BASE, { decimo_px: hoy, sorteo_px: hoy });
Object.assign(NOMBRE, { decimo_px: 'EL DÉCIMO', sorteo_px: 'EL SORTEO' });
// 22/12/2026: la epidemia de baile de 1518 (pixel art 2D)
Object.assign(BASE, { baile_px: hoy });
Object.assign(NOMBRE, { baile_px: 'ESTRASBURGO' });
// 22/12/2026: el Barça, 17 de 18 (pixel art 2D)
Object.assign(BASE, { barca_px: hoy });
Object.assign(NOMBRE, { barca_px: 'EL ESTADIO' });
// 22/12/2026: tanda del cuerpo (pixel art 2D)
Object.assign(BASE, { hipo_px: hoy, gallina_px: hoy, tripa_px: hoy, pie_px: hoy });
Object.assign(NOMBRE, { hipo_px: 'EL HIPO', gallina_px: 'LA PIEL', tripa_px: 'LA TRIPA', pie_px: 'EL PIE' });
// 23/12/2026: el vaho y la ola de melaza (pixel art 2D)
Object.assign(BASE, { vaho_px: hoy, melaza_px: hoy });
Object.assign(NOMBRE, { vaho_px: 'LA CALLE', melaza_px: 'BOSTON · 1919' });
Object.assign(BASE, { boxing_px: hoy }); Object.assign(NOMBRE, { boxing_px: 'BOXING DAY' });
// 22/12/2026: tanda de Navidad (pixel art 2D)
Object.assign(BASE, { bostezo_px: hoy, helado_px: hoy, cosqui_px: hoy, oido_px: hoy, palom_px: hoy, cancion_px: hoy, calambre_px: hoy, mareo_px: hoy, voz_px: hoy, aguj_px: hoy, crujir_px: hoy, achis_px: hoy, caida_px: hoy, cebolla_px: hoy, pasa_px: hoy, uvas_px: hoy });
Object.assign(NOMBRE, { bostezo_px: 'EL BOSTEZO', helado_px: 'EL HELADO', cosqui_px: 'LAS COSQUILLAS', oido_px: 'EL OÍDO', palom_px: 'LAS PALOMITAS', cancion_px: 'LA CANCIÓN', calambre_px: 'EL CALAMBRE', mareo_px: 'EL MAREO', voz_px: 'LA VOZ', aguj_px: 'LAS AGUJETAS', crujir_px: 'LOS DEDOS', achis_px: 'EL ESTORNUDO', caida_px: 'EL SUEÑO', cebolla_px: 'LA CEBOLLA', pasa_px: 'EL AGUA', uvas_px: 'LAS UVAS' });
// 24/12/2026: la nariz por turnos, la tregua de Navidad de 1914 y el Papá Noel rojo
Object.assign(BASE, { nariz_px: hoy, tregua_px: hoy, noel_px: hoy });
Object.assign(NOMBRE, { nariz_px: 'LA NARIZ', tregua_px: 'EL FRENTE · 1914', noel_px: 'PAPÁ NOEL' });
// 25/12/2026: el sueño de la comida de Navidad, la Navidad prohibida (Boston, 1659) y el clásico que fue un fracaso
Object.assign(BASE, { siesta_px: hoy, navpro_px: hoy, clasico_px: hoy });
Object.assign(NOMBRE, { siesta_px: 'LA SIESTA', navpro_px: 'BOSTON · 1659', clasico_px: 'EL CLÁSICO' });
// 26/12/2026: la nariz que no ves y el Gran Hedor de Londres (1858)
Object.assign(BASE, { narizv_px: hoy, hedor_px: hoy });
Object.assign(NOMBRE, { narizv_px: 'TU NARIZ', hedor_px: 'LONDRES · 1858' });
Object.assign(BASE, { tenis_px: hoy }); Object.assign(NOMBRE, { tenis_px: 'LA PISTA' });
// 27/12/2026: piloto en alta definición
Object.assign(BASE, { mentira_hd: hoy }); Object.assign(NOMBRE, { mentira_hd: 'TU CEREBRO' });
Object.assign(BASE, { pie_hd: hoy, cerda_hd: hoy, goles_hd: hoy }); Object.assign(NOMBRE, { pie_hd: 'TU PIE', cerda_hd: 'FALAISE', goles_hd: '149-0' });
Object.assign(BASE, { brazo_hd: hoy, ojo_hd: hoy, boca_hd: hoy }); Object.assign(NOMBRE, { brazo_hd: 'TU BRAZO', ojo_hd: 'TU OJO', boca_hd: 'TU BOCA' });
Object.assign(BASE, { dedo_hd: hoy, espagueti_hd: hoy, cine_hd: hoy }); Object.assign(NOMBRE, { dedo_hd: 'TU DEDO', espagueti_hd: 'SUIZA · 1957', cine_hd: 'PARÍS · 1895' });
Object.assign(BASE, { campanadas_hd: hoy, emus_hd: hoy, sansil_hd: hoy }); Object.assign(NOMBRE, { campanadas_hd: 'LAS UVAS', emus_hd: 'AUSTRALIA · 1932', sansil_hd: 'SAN SILVESTRE' });

Object.assign(BASE, { bostezo_hd: hoy, reloj_hd: hoy, fecha_hd: hoy }); Object.assign(NOMBRE, { bostezo_hd: 'BOSTEZO', reloj_hd: 'EL RELOJ DE SOL', fecha_hd: 'SIN NOCHEVIEJA' });

Object.assign(BASE, { oso_hd: hoy, anyo_hd: hoy, maraton_hd: hoy }); Object.assign(NOMBRE, { oso_hd: 'OSO BLANCO', anyo_hd: 'AÑO NUEVO', maraton_hd: 'MARATÓN 1904' });

Object.assign(BASE, { moraton_hd: hoy, peste_hd: hoy, beamon_hd: hoy }); Object.assign(NOMBRE, { moraton_hd: 'MORATÓN', peste_hd: 'PESTE 1665', beamon_hd: 'BEAMON 1968' });
