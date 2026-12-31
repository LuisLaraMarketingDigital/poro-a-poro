'use strict';
/* Dibujo: personajes, cara, imperfecciones y utensilios. Todo es canvas 2D, sin imágenes.
   Unidades de mundo: la cara está centrada en x=210 y va de y=110 a y=520. */
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const rgb = (c, a = 1) => `rgba(${c},${a})`;
const mix = (a, b, t) => { a = a.split(','); b = b.split(','); return a.map((v, i) => Math.round(lerp(+v, +b[i], t))).join(','); };

const SKINS = [
  { skin: '247,204,176', shade: '205,132,104', light: '255,236,220', blush: '242,122,112', lip: '208,92,96' },
  { skin: '232,180,140', shade: '178,108,74', light: '252,218,186', blush: '224,104,84', lip: '186,84,78' },
  { skin: '196,134,94', shade: '134,78,48', light: '232,178,138', blush: '196,82,62', lip: '156,68,62' },
  { skin: '138,88,62', shade: '84,46,30', light: '184,128,96', blush: '156,62,50', lip: '128,54,56' },
  { skin: '250,214,196', shade: '214,144,128', light: '255,242,234', blush: '246,128,126', lip: '214,98,108' },
];
/* n: suciedad, espinillas, espinillas grandes, puntos negros, pelillos
   x: racimos de puntos blancos (wh), poros gigantes, quistes, pelos enquistados (ing) y nariz para la tira (sb) */
const PEOPLE = [
  { name: 'Lola', line: 'Vengo de un festival con barro. No preguntes.', ...SKINS[0], eye: '74,130,96', hair: '122,62,34', style: 'long', band: '255,107,94', top: 'bow', lash: 1, freckles: 1, mask: '92,190,160', n: [5, 4, 0, 0, 0], x: { wh: 1, sb: 1 } },
  { name: 'Bruno', line: 'Soy mecánico. La grasa del motor también cuenta, ¿no?', ...SKINS[1], eye: '92,58,34', hair: '44,30,26', style: 'short', band: '255,211,92', top: 'plain', stubble: 1, mask: '70,84,92', n: [7, 3, 0, 6, 3], x: { giant: 1, cyst: 1, ing: 1 } },
  { name: 'Aisha', line: 'Mañana me caso y ha salido un volcán en mi frente.', ...SKINS[3], eye: '66,38,24', hair: '30,20,22', style: 'curly', band: '255,255,255', top: 'ears', lash: 1, mask: '236,178,74', n: [4, 5, 1, 6, 0], x: { wh: 1, sb: 1, giant: 1, cyst: 1 } },
  { name: 'Mateo', line: 'Mi entrecejo tiene vida propia. Ayuda.', ...SKINS[2], eye: '60,40,28', hair: '34,24,22', style: 'short', band: '255,107,94', top: 'plain', stubble: 1, bushy: 1, mask: '92,190,160', n: [5, 5, 1, 6, 6], x: { sb: 1, giant: 1, ing: 2, cyst: 1 } },
  { name: 'Carmen', line: 'Sesenta años y aún me salen granos. ¡Qué juventud!', ...SKINS[4], eye: '84,120,150', hair: '214,214,220', style: 'bun', band: '52,150,146', top: 'bow', lash: 1, wrinkle: 1, mask: '240,130,150', n: [6, 5, 1, 7, 5], x: { wh: 2, sb: 1, giant: 2, ing: 1, cyst: 1 } },
  { name: 'Kenji', line: 'Llevo tres semanas jugando sin ver la luz del sol.', ...SKINS[0], eye: '52,34,28', hair: '32,28,36', style: 'long', band: '255,211,92', top: 'ears', mask: '70,84,92', n: [8, 6, 2, 9, 5], x: { wh: 2, sb: 1, giant: 2, ing: 2, cyst: 2 } },
];
function randomPerson(round) {
  const p = a => a[Math.floor(Math.random() * a.length)], style = p(['long', 'short', 'curly', 'bun']);
  const k = Math.min(round, 8);
  return { name: 'Cliente sorpresa', line: 'Cada visita es distinta y un poco más difícil. ¿Quién vendrá hoy?', ...p(SKINS), eye: p(['74,130,96', '92,58,34', '84,120,150', '52,34,28']), hair: p(['122,62,34', '44,30,26', '206,150,84', '178,70,40', '210,210,216']), style, band: p(['255,107,94', '255,211,92', '52,150,146', '255,255,255']), top: p(['bow', 'ears', 'plain']), lash: style !== 'short', stubble: style === 'short', freckles: Math.random() < .4, bushy: Math.random() < .3, mask: p(['92,190,160', '70,84,92', '236,178,74', '240,130,150']), n: [5 + (k >> 1), 4 + (k >> 2), 1 + (k >> 2), 6 + (k >> 1), 3 + (k >> 2)], x: { wh: 1 + (k >> 2), sb: 1, giant: 1 + (k >> 2), ing: 1 + (k >> 2), cyst: 1 + (k >> 3) } };
}

const FACE = new Path2D();
FACE.moveTo(210, 108); FACE.bezierCurveTo(300, 108, 353, 168, 350, 265); FACE.bezierCurveTo(350, 372, 322, 438, 278, 484); FACE.bezierCurveTo(252, 512, 232, 521, 210, 521);
FACE.bezierCurveTo(188, 521, 168, 512, 142, 484); FACE.bezierCurveTo(98, 438, 70, 372, 70, 265); FACE.bezierCurveTo(67, 168, 120, 108, 210, 108); FACE.closePath();
/* Zona que admite espuma y mascarilla: la cara menos ojos y boca */
const ZONE = new Path2D(FACE);
for (const [x, y, a, b] of [[148, 276, 41, 40], [272, 276, 41, 40], [210, 434, 51, 24]]) { ZONE.moveTo(x + a, y); ZONE.ellipse(x, y, a, b, 0, 0, TAU); }

function soft(c, x, y, rx, ry, col, a = 1) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, rgb(col, a)); g.addColorStop(.5, rgb(col, a * .45)); g.addColorStop(1, rgb(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill(); c.restore();
}
const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

/* ---------- figura fija (se pinta una vez y se guarda) ---------- */
const FIG = { x: -200, y: -40, w: 820, h: 840, k: 2.4 };
function figureLayer(fn, P) {
  const cv = document.createElement('canvas'); cv.width = FIG.w * FIG.k; cv.height = FIG.h * FIG.k;
  const c = cv.getContext('2d'); c.scale(FIG.k, FIG.k); c.translate(-FIG.x, -FIG.y); c.lineCap = c.lineJoin = 'round'; fn(c, P); return cv;
}
function hairFill(c, P, y0, y1) {
  const g = c.createLinearGradient(0, y0, 0, y1), l = mix(P.hair, '255,220,190', .28), d = mix(P.hair, '10,0,10', .45);
  g.addColorStop(0, rgb(l)); g.addColorStop(.45, rgb(P.hair)); g.addColorStop(1, rgb(d)); return g;
}
function drawBody(c, P) {
  const m = f => { f(); c.save(); c.translate(420, 0); c.scale(-1, 1); f(); c.restore(); };
  // pelo de detrás
  c.fillStyle = hairFill(c, P, 0, 640);
  if (P.style === 'long') {
    c.beginPath(); c.moveTo(210, 8); c.bezierCurveTo(350, 6, 402, 120, 392, 290); c.bezierCurveTo(386, 430, 430, 520, 400, 640); c.bezierCurveTo(330, 690, 90, 690, 20, 640); c.bezierCurveTo(-10, 520, 34, 430, 28, 290); c.bezierCurveTo(18, 120, 70, 6, 210, 8); c.fill();
    c.strokeStyle = rgb(mix(P.hair, '255,225,200', .35), .4); c.lineWidth = 3;
    m(() => { for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(372 + i * 4, 190 + i * 24); c.bezierCurveTo(388, 330, 372 + i * 9, 470, 366 + i * 9, 640); c.stroke(); } });
  } else if (P.style === 'curly') {
    for (let i = 0; i < 46; i++) { const a = Math.PI * (.86 + 1.28 * i / 45), q = i % 3; const x = 210 + Math.cos(a) * (158 + q * 24), y = 218 + Math.sin(a) * (168 + q * 22); const r = 38; c.fillStyle = hairFill(c, P, y - 50, y + 60); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.strokeStyle = rgb(mix(P.hair, '255,210,180', .3), .5); c.lineWidth = 3;
    for (let i = 0; i < 40; i++) { const a = Math.PI * (.86 + 1.28 * i / 39), x = 210 + Math.cos(a) * (164 + i % 4 * 14), y = 218 + Math.sin(a) * (170 + i % 4 * 14); c.beginPath(); c.arc(x, y, 14, i, i + 3.4); c.stroke(); }
  } else {
    if (P.style === 'bun') { c.beginPath(); c.ellipse(210, 6, 66, 50, 0, 0, TAU); c.fill(); c.strokeStyle = rgb(mix(P.hair, '40,30,50', .35), .6); c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(210, 10, 14 + i * 12, 3.4 + i * .3, 5.6 + i * .2); c.stroke(); } }
    c.beginPath(); c.moveTo(62, 270); c.bezierCurveTo(44, 90, 120, 22, 210, 22); c.bezierCurveTo(300, 22, 376, 90, 358, 270); c.closePath(); c.fill();
  }
  // cuello
  let g = c.createLinearGradient(0, 470, 0, 640); g.addColorStop(0, rgb(mix(P.shade, '60,20,20', .25))); g.addColorStop(.55, rgb(mix(P.skin, P.shade, .45))); g.addColorStop(1, rgb(P.skin));
  c.fillStyle = g; c.beginPath(); c.moveTo(142, 440); c.bezierCurveTo(150, 560, 140, 590, 70, 622); c.lineTo(210, 760); c.lineTo(350, 622); c.bezierCurveTo(280, 590, 270, 560, 278, 440); c.fill();
  c.strokeStyle = rgb(P.shade, .5); c.lineWidth = 4; m(() => { c.beginPath(); c.moveTo(196, 650); c.quadraticCurveTo(150, 634, 104, 640); c.stroke(); });
  // albornoz
  const robe = P.top === 'ears' ? '255,196,186' : '255,255,255', rs = mix(robe, '80,130,150', .28);
  m(() => {
    g = c.createLinearGradient(-60, 0, 210, 0); g.addColorStop(0, rgb(rs)); g.addColorStop(.6, rgb(robe)); g.addColorStop(1, rgb(rs));
    c.fillStyle = g; c.beginPath(); c.moveTo(112, 596); c.bezierCurveTo(20, 622, -70, 640, -110, 800); c.lineTo(214, 800); c.lineTo(214, 730); c.closePath(); c.fill();
    c.fillStyle = rgb(mix(robe, '255,255,255', .5)); c.strokeStyle = rgb(rs); c.lineWidth = 2.5; c.beginPath(); c.moveTo(122, 584); c.bezierCurveTo(104, 590, 86, 604, 78, 622); c.lineTo(196, 800); c.lineTo(236, 770); c.closePath(); c.fill(); c.stroke();
  });
  // orejas
  m(() => {
    g = c.createRadialGradient(356, 296, 4, 356, 300, 40); g.addColorStop(0, rgb(mix(P.skin, P.blush, .4))); g.addColorStop(1, rgb(P.skin));
    c.fillStyle = g; c.beginPath(); c.moveTo(340, 262); c.bezierCurveTo(372, 238, 388, 270, 376, 306); c.bezierCurveTo(370, 334, 356, 350, 336, 336); c.fill();
    c.strokeStyle = rgb(P.shade, .7); c.lineWidth = 3; c.beginPath(); c.moveTo(352, 270); c.bezierCurveTo(372, 262, 372, 296, 358, 312); c.stroke();
    if (P.lash) { disc(c, 362, 344, 6, '#ffd35c'); disc(c, 360, 342, 2, '#fff'); }
  });
  // cara
  c.save(); c.shadowColor = 'rgba(60,15,20,.35)'; c.shadowBlur = 40; c.shadowOffsetY = 20;
  g = c.createRadialGradient(180, 240, 30, 210, 310, 250); g.addColorStop(0, rgb(P.light)); g.addColorStop(.42, rgb(P.skin)); g.addColorStop(.8, rgb(mix(P.skin, P.shade, .38))); g.addColorStop(1, rgb(P.shade));
  c.fillStyle = g; c.fill(FACE); c.restore();
  c.save(); c.clip(FACE);
  soft(c, 360, 330, 90, 200, P.shade, .5); soft(c, 62, 360, 60, 190, P.shade, .35); soft(c, 210, 540, 150, 60, P.shade, .55);
  soft(c, 210, 128, 190, 62, P.shade, .6);
  soft(c, 124, 362, 56, 42, P.blush, .42); soft(c, 296, 362, 56, 42, P.blush, .42);
  soft(c, 118, 332, 40, 22, P.light, .7); soft(c, 292, 332, 34, 20, P.light, .5);
  soft(c, 196, 192, 84, 34, P.light, .6); soft(c, 206, 492, 30, 16, P.light, .6);
  soft(c, 148, 278, 50, 30, P.shade, .38); soft(c, 272, 278, 50, 30, P.shade, .38);
  // textura de la piel
  for (let i = 0; i < 900; i++) { const x = rnd(350, 70), y = rnd(515, 140); c.fillStyle = i % 2 ? rgb(P.shade, .13) : rgb(P.light, .17); c.beginPath(); c.arc(x, y, rnd(1.3, .5), 0, TAU); c.fill(); }
  if (P.freckles) for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1; disc(c, 210 + s * rnd(100, 8), 338 + rnd(26, -22), rnd(2, .8), rgb(mix(P.shade, '150,70,30', .5), .42)); }
  if (P.stubble) { soft(c, 210, 480, 130, 66, P.hair, .2); for (let i = 0; i < 900; i++) { const a = rnd(Math.PI * .95, .05 * Math.PI), d = rnd(1, .62), x = 210 + Math.cos(a) * 138 * d, y = 392 + Math.sin(a) * 128 * d; if (y > 398 && !(Math.abs(x - 210) < 46 && y < 456)) { c.fillStyle = rgb(P.hair, .34); c.fillRect(x, y, 1.1, 2.4); } } }
  if (P.wrinkle) { c.strokeStyle = rgb(P.shade, .5); c.lineWidth = 2; m(() => { c.beginPath(); c.moveTo(262, 388); c.quadraticCurveTo(284, 408, 278, 440); c.moveTo(314, 284); c.lineTo(330, 278); c.moveTo(314, 292); c.lineTo(332, 294); c.moveTo(250, 318); c.quadraticCurveTo(272, 328, 294, 316); c.stroke(); }); c.beginPath(); c.moveTo(150, 196); c.quadraticCurveTo(210, 188, 270, 196); c.moveTo(162, 214); c.quadraticCurveTo(210, 207, 258, 214); c.stroke(); }
  // nariz
  soft(c, 232, 320, 18, 58, P.shade, .4); soft(c, 186, 318, 14, 50, P.shade, .24); soft(c, 206, 316, 9, 60, P.light, .85);
  soft(c, 210, 392, 36, 13, P.shade, .65); soft(c, 236, 368, 16, 18, P.shade, .45); soft(c, 184, 368, 14, 18, P.shade, .32);
  soft(c, 209, 364, 24, 21, P.light, .75);
  c.strokeStyle = rgb(P.shade, .75); c.lineWidth = 3.2; m(() => { c.beginPath(); c.moveTo(236, 356); c.bezierCurveTo(248, 366, 244, 384, 230, 383); c.stroke(); c.fillStyle = rgb(mix(P.shade, '50,10,10', .55), .85); c.beginPath(); c.ellipse(222, 383, 8, 4, -.2, 0, TAU); c.fill(); });
  c.beginPath(); c.moveTo(203, 387); c.quadraticCurveTo(210, 391, 217, 387); c.stroke();
  soft(c, 210, 406, 8, 12, P.shade, .35); soft(c, 210, 464, 40, 12, P.shade, .5);
  c.restore();
}
function drawBand(c, P) {
  const b = P.band, d = mix(b, '70,40,70', .28), l = mix(b, '255,255,255', .5);
  if (P.style === 'short' || P.style === 'bun') { /* pelo por encima de la cinta ya está detrás */ }
  if (P.top === 'ears') for (const s of [-1, 1]) { c.save(); c.translate(210 + s * 84, 74); c.scale(s, 1); c.rotate(.24); c.fillStyle = rgb(b); c.strokeStyle = rgb(d); c.lineWidth = 3; c.beginPath(); c.moveTo(-36, 18); c.quadraticCurveTo(-14, -56, 6, -62); c.quadraticCurveTo(30, -44, 40, 22); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ff9d94'; c.beginPath(); c.moveTo(-16, 10); c.quadraticCurveTo(-4, -34, 6, -40); c.quadraticCurveTo(18, -28, 24, 12); c.fill(); c.restore(); }
  c.save(); c.shadowColor = 'rgba(60,15,20,.4)'; c.shadowBlur = 24; c.shadowOffsetY = 10;
  const g = c.createLinearGradient(0, 60, 0, 170); g.addColorStop(0, rgb(l)); g.addColorStop(.5, rgb(b)); g.addColorStop(1, rgb(d)); c.fillStyle = g;
  c.beginPath(); c.moveTo(50, 232); c.bezierCurveTo(48, 104, 130, 54, 210, 54); c.bezierCurveTo(290, 54, 372, 104, 370, 232); c.bezierCurveTo(352, 190, 300, 148, 210, 148); c.bezierCurveTo(120, 148, 68, 190, 50, 232); c.fill(); c.restore();
  // rizo de toalla
  c.save(); c.beginPath(); c.moveTo(50, 232); c.bezierCurveTo(48, 104, 130, 54, 210, 54); c.bezierCurveTo(290, 54, 372, 104, 370, 232); c.bezierCurveTo(352, 190, 300, 148, 210, 148); c.bezierCurveTo(120, 148, 68, 190, 50, 232); c.clip();
  for (let i = 0; i < 1500; i++) { c.strokeStyle = i % 2 ? rgb(l, .5) : rgb(d, .32); c.lineWidth = 1.4; const x = rnd(372, 48), y = rnd(232, 54); c.beginPath(); c.arc(x, y, 2.4, 0, 3.4); c.stroke(); }
  c.strokeStyle = rgb(l, .7); c.lineWidth = 7; c.beginPath(); c.moveTo(76, 168); c.bezierCurveTo(104, 104, 160, 78, 226, 78); c.stroke(); c.restore();
  if (P.top === 'bow') {
    c.save(); c.translate(210, 84); c.strokeStyle = rgb(d); c.lineWidth = 3;
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); const h = c.createLinearGradient(0, -40, 0, 40); h.addColorStop(0, rgb(l)); h.addColorStop(1, rgb(b)); c.fillStyle = h; c.beginPath(); c.moveTo(4, 0); c.bezierCurveTo(20, -52, 74, -56, 78, -22); c.bezierCurveTo(82, 14, 76, 40, 54, 36); c.bezierCurveTo(30, 32, 16, 16, 4, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(14, -4); c.quadraticCurveTo(36, -16, 54, -14); c.moveTo(16, 6); c.quadraticCurveTo(34, 10, 48, 16); c.stroke(); c.restore(); }
    c.fillStyle = rgb(b); c.beginPath(); c.ellipse(0, 0, 15, 19, 0, 0, TAU); c.fill(); c.stroke(); c.restore();
  }
}

/* ---------- rasgos animados ---------- */
function drawEye(c, P, s, o, lx, ly, pain) {
  c.save(); c.translate(210 + s * 61, 288); c.scale(s, 1);
  const w = 28, U = 17 * o, L = 10 * (.35 + .65 * o), dark = mix(P.hair, '30,12,16', .7);
  const upper = () => { c.moveTo(-w, 4); c.bezierCurveTo(-w * .55, -U * 1.35, w * .45, -U * 1.55, w, -3); };
  if (o < .16) {
    c.strokeStyle = rgb(dark); c.lineWidth = P.lash ? 4.5 : 3.4; c.beginPath(); c.moveTo(-w, pain ? 0 : -2); c.quadraticCurveTo(0, pain ? 3 : 14, w, pain ? 1 : -4); c.stroke();
    if (P.lash) { c.lineWidth = 2.6; c.beginPath(); for (const [x, y] of [[8, 6], [17, 3], [25, -2]]) { c.moveTo(x, y); c.lineTo(x + 6, y + 8); } c.stroke(); }
    if (pain) { c.strokeStyle = rgb(P.shade, .8); c.lineWidth = 2.4; c.beginPath(); c.moveTo(w + 6, -6); c.lineTo(w + 14, -11); c.moveTo(w + 6, 2); c.lineTo(w + 15, 3); c.stroke(); }
    c.restore(); return;
  }
  c.save(); c.beginPath(); upper(); c.bezierCurveTo(w * .6, L * 1.2, -w * .5, L * 1.4, -w, 4); c.fillStyle = '#fffaf6'; c.fill(); c.clip();
  const ix = lx * s * 7, iy = -2 + ly * 4, g = c.createRadialGradient(ix, iy + 4, 2, ix, iy, 13.5);
  g.addColorStop(0, rgb(mix(P.eye, '255,235,180', .5))); g.addColorStop(.6, rgb(P.eye)); g.addColorStop(1, rgb(mix(P.eye, '10,5,10', .65)));
  disc(c, ix, iy, 13.5, g); disc(c, ix, iy, 6.2, '#140c10'); disc(c, ix - s * 4.5, iy - 5, 3.8, '#fff'); disc(c, ix + s * 4, iy + 5, 1.8, 'rgba(255,255,255,.75)');
  c.strokeStyle = 'rgba(70,30,40,.28)'; c.lineWidth = 9; c.beginPath(); upper(); c.stroke(); c.restore();
  c.strokeStyle = rgb(dark); c.lineWidth = P.lash ? 4.8 : 3.4; c.beginPath(); upper(); c.stroke();
  if (P.lash) { c.lineWidth = 2.8; c.beginPath(); c.moveTo(w, -3); c.quadraticCurveTo(w + 7, -5, w + 10, -12); c.moveTo(w - 6, -8 * o - 2); c.quadraticCurveTo(w, -12, w + 3, -18); c.stroke(); }
  c.strokeStyle = rgb(P.shade, .75); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-w + 4, -U - 1); c.bezierCurveTo(-8, -U - 11, 12, -U - 11, w + 2, -U + 3); c.stroke();
  c.restore();
}
function drawBrow(c, P, s, up, pain) {
  c.save(); c.translate(210 + s * 61, 248 - up * 6); c.scale(s, 1); c.rotate(pain * .24 - up * .03); const k = P.bushy ? 1.45 : P.stubble ? 1.2 : 1;
  c.fillStyle = rgb(mix(P.hair, '40,24,24', P.wrinkle ? .35 : .25)); c.beginPath(); c.moveTo(-32, 6 + pain * 5); c.bezierCurveTo(-12, -9 * k, 12, -13 * k, 37, 2); c.bezierCurveTo(14, -3, -8, 2, -31, 13 * k + pain * 4); c.closePath(); c.fill(); c.restore();
}
function drawMouth(c, P, sm, op) {
  c.save(); c.translate(210, 432); const w = 35 + sm * 8, cy = -sm * 8, m = sm * 8, g = op * 15;
  if (g > 1) {
    c.save(); c.beginPath(); c.moveTo(-w, cy); c.quadraticCurveTo(0, m, w, cy); c.quadraticCurveTo(0, m + g * 2.4, -w, cy); c.fillStyle = '#6b1f28'; c.fill(); c.clip();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, m * .5 - 4, w * .8, 9 + g * .35, 0, 0, TAU); c.fill(); soft(c, 0, m + g * 1.5, 22, 11, '240,110,110', 1); c.restore();
  }
  let q = c.createLinearGradient(0, -12, 0, 8); q.addColorStop(0, rgb(mix(P.lip, P.skin, .2))); q.addColorStop(1, rgb(mix(P.lip, '80,10,30', .25))); c.fillStyle = q;
  c.beginPath(); c.moveTo(-w, cy); c.bezierCurveTo(-w * .5, -8, -11, -14, 0, -8); c.bezierCurveTo(11, -14, w * .5, -8, w, cy); c.quadraticCurveTo(0, m + .5, -w, cy); c.fill();
  q = c.createLinearGradient(0, m + g, 0, m + g * 1.2 + 16); q.addColorStop(0, rgb(P.lip)); q.addColorStop(1, rgb(mix(P.lip, P.skin, .35))); c.fillStyle = q;
  c.beginPath(); c.moveTo(-w, cy); c.quadraticCurveTo(0, m + g * 2.4, w, cy); c.bezierCurveTo(w * .5, m + g * 1.6 + 15, -w * .5, m + g * 1.6 + 15, -w, cy); c.fill();
  soft(c, -3, m * .6 + g * 1.25 + 7, 14, 4, '255,240,240', .65);
  c.strokeStyle = rgb(mix(P.lip, '70,10,20', .55), .8); c.lineWidth = 2; c.beginPath(); c.moveTo(-w - 2, cy); c.quadraticCurveTo(0, m + .5, w + 2, cy); c.stroke();
  c.restore();
}

/* ---------- imperfecciones ---------- */
function heart(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.7, y - s * .2, x - s * .8, y - s * 1.3, x, y - s * .4); c.bezierCurveTo(x + s * .8, y - s * 1.3, x + s * 1.7, y - s * .2, x, y + s); c.fill(); }
/* pelo enroscado bajo la piel; k = parte que queda por desenroscar */
function coil(c, x, y, R, k) { c.beginPath(); for (let i = 0; i <= 44; i++) { const q = i / 44 * k, a = q * TAU * 2.6; c.lineTo(x + Math.cos(a) * R * (.14 + q * .86), y + Math.sin(a) * R * (.14 + q * .86)); } c.stroke(); }
const plugCol = it => it.gold ? ['#b9790c', '#ffd54a', '#fff0a8'] : ['#c99b58', '#f7e6b4', '#2a1c16'];
function drawItem(c, P, it, t) {
  const g = it.born ? clamp((t - it.born) / .45) : 1; if (g >= 1) return drawItemFull(c, P, it, t);
  c.save(); c.translate(it.x, it.y); c.scale(g, g); c.translate(-it.x, -it.y); drawItemFull(c, P, it, t); c.restore();
}
function drawItemFull(c, P, it, t) {
  const { x, y, r } = it;
  if (it.t === 'sb') { for (const [a, b, s] of it.dots) { disc(c, a, b, s + .9, rgb(P.shade, .45)); disc(c, a, b, s, rgb(mix(P.shade, '40,26,20', .62), .9)); disc(c, a - s * .3, b - s * .3, s * .3, 'rgba(255,240,220,.4)'); } return; }
  if (it.t === 'wh') {
    soft(c, x, y + 1, r * 2, r * 1.8, P.shade, .55); const g = c.createRadialGradient(x - r * .35, y - r * .4, 0, x, y, r);
    if (it.pearl) { g.addColorStop(0, '#fff'); g.addColorStop(.45, '#ffd9ee'); g.addColorStop(.75, '#c9e6ff'); g.addColorStop(1, '#a99ad6'); soft(c, x, y, r * 3, r * 3, '255,240,255', .3 + .3 * Math.sin(t * 4)); } else { g.addColorStop(0, '#fff'); g.addColorStop(.6, '#fdf3d8'); g.addColorStop(1, rgb(mix(P.skin, '236,206,150', .55))); }
    disc(c, x, y, r, g); return;
  }
  if (it.t === 'ing') {
    soft(c, x, y, r * 2.3, r * 2.2, '222,64,58', .6); const g = c.createRadialGradient(x - r * .3, y - r * .4, 1, x, y, r * 1.25); g.addColorStop(0, rgb(mix(P.light, '255,176,156', .35))); g.addColorStop(1, rgb(mix(P.skin, '214,84,76', .5))); disc(c, x, y, r * 1.25, g);
    c.strokeStyle = rgb(mix(P.hair, '30,18,18', .5), .85); c.lineWidth = 2.1; coil(c, x, y, r * .86, 1 - (it.prog || 0)); soft(c, x - r * .45, y - r * .6, r * .5, r * .3, '255,255,255', .8); return;
  }
  if (it.t === 'cyst') {
    const v = .45 + it.v * .55, p = it.p || 0, sh = p > .86 ? 1.3 : 0, X = x + Math.sin(t * 60) * sh, Y = y + Math.cos(t * 53) * sh, R = r * v * (1 + p * .16);
    soft(c, X, Y, R * 2.2, R * 2.1, '206,54,60', .55); soft(c, X + R * .3, Y + R * .75, R * 1.3, R * .9, '110,20,34', .45);
    let g = c.createRadialGradient(X - R * .35, Y - R * .45, R * .1, X, Y, R * 1.08); g.addColorStop(0, rgb(mix(P.light, '255,190,176', .4))); g.addColorStop(.6, rgb(mix(P.skin, '222,92,86', .55))); g.addColorStop(1, rgb(mix(P.skin, '168,44,58', .66))); disc(c, X, Y, R * 1.05, g);
    soft(c, X, Y, R * .75, R * .7, '255,236,176', .55 * it.v); disc(c, X, Y - R * .06, 3.2 + p * 3.4, rgb(mix(P.shade, '70,16,24', .5))); disc(c, X, Y - R * .06, 2.2 + p * 2.8, it.v < 1 ? '#f7e6a8' : '#e9cf94');
    c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(X - R * .42, Y - R * .55, R * .24, R * .12, -.7, 0, TAU); c.fill(); return;
  }
  if (it.t === 'red') { soft(c, x, y, r * 2.1, r * 2, '220,50,50', .62 * it.v); soft(c, x, y, r * .8, r * .8, '170,25,35', .6 * it.v); return; }
  if (it.t === 'hair') {
    if (it.held) return; c.strokeStyle = rgb(mix(P.hair, '30,18,18', .5)); c.lineWidth = 2.3; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + it.dx * .5 + 3, y + it.dy * .6, x + it.dx, y + it.dy); c.stroke(); disc(c, x, y, 2, rgb(P.shade, .8)); return;
  }
  if (it.t === 'bh') {
    const o = it.open, R = r * (1 + o * .5);
    soft(c, x, y, R * 2.4, R * 2.3, P.shade, .5 + o * .2);
    disc(c, x, y, R, rgb(mix(P.shade, '40,20,16', .55))); disc(c, x, y + .6, R * .8, it.gold ? '#c98a12' : '#231814'); if (it.gold) disc(c, x, y, R * .55, '#ffd54a');
    if (it.e > 5) { const [a, b, d] = plugCol(it); disc(c, x, y - 1, R * .95, a); disc(c, x, y - 2, R * .8, b); disc(c, x, y - 3, R * .5, d); } disc(c, x - R * .3, y - R * .3, R * .24, `rgba(255,240,220,${.35 + o * .5})`);
    if (o >= 1) { c.strokeStyle = rgb(P.light, .9); c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, R + 1.4, .4, 2.6); c.stroke(); } return;
  }
  // espinilla
  const p = it.p || 0, R = r * (1 + p * .38), j = p > .8 ? 1.2 : 0, X = x + Math.sin(t * 60) * j, Y = y + Math.cos(t * 53) * j;
  soft(c, X, Y, R * 2.7, R * 2.6, '222,48,46', .62); soft(c, X + R * .3, Y + R * .7, R * 1.3, R, '120,16,26', .4);
  let g = c.createRadialGradient(X - R * .35, Y - R * .4, R * .1, X, Y, R); g.addColorStop(0, rgb(mix(P.light, '255,170,150', .45))); g.addColorStop(.55, rgb(mix(P.skin, '226,58,56', .7))); g.addColorStop(1, rgb(mix(P.skin, '190,40,44', .72)));
  disc(c, X, Y, R, g);
  const h = R * (.46 + p * .16); g = c.createRadialGradient(X - h * .3, Y - h * .4 - R * .08, 0, X, Y - R * .08, h); g.addColorStop(0, '#fffdf0'); g.addColorStop(.7, '#fbeeb8'); g.addColorStop(1, '#e8bd72');
  if (it.heart) { c.fillStyle = '#c43a58'; heart(c, X, Y, h * 1.05); c.fillStyle = '#ffe3ea'; heart(c, X, Y - .5, h * .82); } else disc(c, X, Y - R * .08, h, g);
  c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(X - R * .4, Y - R * .52, R * .2, R * .12, -.7, 0, TAU); c.fill();
}

/* ---------- utensilios: la punta está en (0,0) y el mango baja hacia la derecha ---------- */
function rod(c, a, b, w, col) {
  const g = c.createLinearGradient(0, -w / 2, 0, w / 2); g.addColorStop(0, rgb(mix(col, '255,255,255', .35))); g.addColorStop(.3, rgb(mix(col, '255,255,255', .7))); g.addColorStop(.5, rgb(col)); g.addColorStop(1, rgb(mix(col, '20,20,50', .38)));
  c.fillStyle = g; c.beginPath(); c.roundRect(a, -w / 2, b - a, w, w / 2); c.fill();
}
const STEEL = '172,190,202', ROSE = '230,150,130';
function drawTool(c, id, P, o = {}) {
  c.save(); c.lineCap = c.lineJoin = 'round'; if (!o.flat) { c.shadowColor = 'rgba(40,10,20,.35)'; c.shadowBlur = 12; c.shadowOffsetY = 8; }
  c.rotate(o.rot ?? .88);
  if (id === 'foam') {
    rod(c, 20, 150, 19, '255,107,94'); rod(c, 14, 34, 30, '255,211,92'); c.save(); c.scale(.8, 1);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; disc(c, Math.cos(a) * 24, Math.sin(a) * 24, 7, '#fff3ec'); } disc(c, 0, 0, 25, '#fff8f3'); c.restore();
    for (const [x, y, r] of [[-12, -8, 12], [2, 6, 14], [-10, 12, 10], [6, -12, 10], [-20, 3, 8]]) { disc(c, x, y, r, '#fff'); c.strokeStyle = '#a9dcea'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, r - 2, 0, TAU); c.stroke(); }
  } else if (id === 'water' || id === 'steam') {
    const st = id === 'steam', col = st ? '255,255,255' : STEEL; rod(c, 58, 170, st ? 30 : 17, st ? '255,190,180' : col);
    c.fillStyle = rgb(mix(col, '90,120,140', .25)); c.beginPath(); c.moveTo(64, -10); c.lineTo(40, st ? -17 : -30); c.lineTo(40, st ? 17 : 30); c.lineTo(64, 10); c.fill(); c.save(); c.translate(38, 0); c.scale(.32, 1); disc(c, 0, 0, st ? 18 : 31, rgb(mix(col, '255,255,255', .5))); if (st) disc(c, 0, 0, 11, '#4b6a75'); else for (let i = -2; i < 3; i++) disc(c, 0, i * 10, 3.4, '#2d6f86'); c.restore();
    c.shadowColor = 'transparent';
    if (st) for (const [x, y, r] of [[16, 0, 13], [0, -9, 15], [-3, 11, 13], [-16, 0, 14]]) disc(c, x, y, r, 'rgba(190,226,232,.85)');
    else { c.strokeStyle = '#37a9d6'; c.lineWidth = 4; for (let i = -2; i < 3; i++) { c.beginPath(); c.moveTo(26, i * 9); c.lineTo(8, i * 11); c.moveTo(0, i * 12); c.lineTo(-12, i * 13); c.stroke(); } }
  } else if (id === 'loop') {
    rod(c, 11, 62, 5, STEEL); rod(c, 52, 150, 11, STEEL); c.fillStyle = '#7c93a1'; for (let i = 0; i < 9; i++) c.fillRect(66 + i * 5, -5, 2, 10);
    c.lineWidth = 4.4; c.strokeStyle = '#8399a7'; c.beginPath(); c.ellipse(0, 0, 12, 9.5, 0, 0, TAU); c.stroke(); c.lineWidth = 1.7; c.strokeStyle = '#fff'; c.beginPath(); c.ellipse(0, -.8, 12, 9.5, 0, 3.2, 5.4); c.stroke();
  } else if (id === 'swab') {
    rod(c, 12, 140, 6, '120,205,214'); const g = c.createRadialGradient(6, -4, 1, 9, 0, 17); g.addColorStop(0, '#fff'); g.addColorStop(1, '#d9e2ea'); c.fillStyle = g; c.beginPath(); c.ellipse(11, 0, 17, 9.5, 0, 0, TAU); c.fill();
  } else if (id === 'tweez') {
    const k = o.closed ? 0 : 1;
    for (const s of [1, -1]) { c.save(); c.rotate(s * .05 * k); const g = c.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, '#ffc1b6'); g.addColorStop(.5, '#f0705f'); g.addColorStop(1, '#b63e33'); c.fillStyle = g; c.beginPath(); c.moveTo(0, s * k * 2); c.lineTo(3, s * 4); c.quadraticCurveTo(70, s * 18, 142, s * 9); c.lineTo(142, 0); c.quadraticCurveTo(70, s * 9, 0, 0); c.fill(); c.restore(); }
    rod(c, 132, 154, 16, '255,107,94');
  } else if (id === 'roll') {
    c.strokeStyle = '#d3a24c'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -36); c.lineTo(24, -36); c.lineTo(34, 0); c.lineTo(24, 36); c.lineTo(0, 36); c.stroke(); rod(c, 34, 140, 15, '92,190,150'); rod(c, 30, 46, 19, '222,178,92');
    c.rotate(Math.PI / 2); rod(c, -32, 32, 32, '104,196,156'); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; const k = ((o.spin || 0) % 24 + 24) % 24; c.beginPath(); c.moveTo(-22, -12 + k); c.quadraticCurveTo(0, -16 + k, 20, -9 + k); c.stroke();
  } else if (id === 'strip') {
    c.rotate(-(o.rot ?? .88) - .2); if (o.flat) { c.translate(16, 24); c.scale(.72, .9); } stripShape(c); c.fillStyle = '#fff'; c.fill(); c.shadowColor = 'transparent'; stripFace(c);
  } else if (id === 'mask') {
    rod(c, 44, 156, 13, '150,96,60'); rod(c, 30, 56, 26, '222,178,92'); c.fillStyle = '#f2e2cb'; c.beginPath(); c.moveTo(36, -14); c.lineTo(6, -25); c.lineTo(6, 25); c.lineTo(36, 14); c.fill(); c.fillStyle = rgb(P.mask); c.beginPath(); c.moveTo(16, -23); c.bezierCurveTo(-22, -30, -22, 30, 16, 23); c.quadraticCurveTo(6, 0, 16, -23); c.fill(); c.shadowColor = 'transparent'; soft(c, -4, -10, 8, 8, '255,255,255', .8);
  }
  c.restore();
}

/* ---------- tira de nariz (centrada en 0,0) ---------- */
function stripShape(c, lift = 0) { const u = lift * 30; c.beginPath(); c.moveTo(-62, 6 - u * .3); c.bezierCurveTo(-56, -20 - u, -26, -25 - u, 0, -27 - u * 1.3); c.bezierCurveTo(26, -25 - u, 56, -20 - u, 62, 6 - u * .3); c.bezierCurveTo(60, 22, 40, 25, 24, 21); c.quadraticCurveTo(0, 14 - u * .4, -24, 21); c.bezierCurveTo(-40, 25, -60, 22, -62, 6 - u * .3); c.closePath(); }
function stripFace(c, lift = 0) { c.save(); c.clip(); for (let i = -6; i < 7; i++) for (let j = -3; j < 4; j++) disc(c, i * 10 + (j & 1) * 5, j * 8, 1.6, '#c3e2e8'); soft(c, -18, -14, 34, 9, '255,255,255', 1); c.restore(); stripShape(c, lift); c.strokeStyle = '#9ccbd4'; c.lineWidth = 2; c.stroke(); }
function drawStrip(c, x, y, lift = 0) { c.save(); c.translate(x, y); c.shadowColor = 'rgba(50,14,20,.4)'; c.shadowBlur = 8 + lift * 22; c.shadowOffsetY = 3 + lift * 16; stripShape(c, lift); c.fillStyle = '#f4fcfd'; c.fill(); c.shadowColor = 'transparent'; stripFace(c, lift); c.restore(); }
/* reverso de la tira, con todo lo que ha arrancado */
function drawStripBack(c, spikes) {
  c.save(); c.shadowColor = 'rgba(40,10,20,.45)'; c.shadowBlur = 20; c.shadowOffsetY = 10; stripShape(c); c.fillStyle = '#e3f1f3'; c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = '#9ccbd4'; c.lineWidth = 2; c.stroke(); c.lineCap = 'round';
  for (const [x, y, h, w] of spikes) { c.strokeStyle = '#c99b58'; c.lineWidth = w + 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + x * .06, y - h); c.stroke(); c.strokeStyle = '#f7e6b4'; c.lineWidth = w; c.stroke(); disc(c, x + x * .06, y - h, w * .62, '#2a1c16'); } c.restore();
}

/* ---------- colección ---------- */
const ALBUM = [
  ['pim', 'Espinilla'], ['big', 'Espinilla gigante'], ['cyst', 'Quiste'], ['bh', 'Punto negro'], ['giant', 'Tapón gigante'], ['wh', 'Punto blanco'],
  ['hair', 'Pelillo'], ['ing', 'Pelo enquistado'], ['strip', 'Tira de nariz'], ['heart', 'Espinilla corazón', 1], ['gold', 'Tapón dorado', 1], ['pearl', 'Perla', 1],
];
function specimen(c, id, S) {
  const P = PEOPLE[0], k = S / 80; c.save(); c.scale(k, k); c.translate(40, 40); c.lineCap = c.lineJoin = 'round';
  const it = { x: 0, y: 2, p: .35 };
  if (id === 'pim') drawItem(c, P, { ...it, t: 'pim', r: 14 }, 0); else if (id === 'big') drawItem(c, P, { ...it, t: 'pim', r: 20 }, 0); else if (id === 'heart') drawItem(c, P, { ...it, t: 'pim', r: 18, heart: 1 }, 0);
  else if (id === 'cyst') drawItem(c, P, { ...it, t: 'cyst', r: 24, v: 1 }, 0); else if (id === 'ing') drawItem(c, P, { ...it, t: 'ing', r: 17 }, 0);
  else if (id === 'wh') for (const [x, y] of [[-12, -6], [2, -12], [13, -1], [-3, 4], [9, 13], [-13, 12]]) drawItem(c, P, { t: 'wh', x, y, r: 6 }, 0); else if (id === 'pearl') drawItem(c, P, { t: 'wh', x: 0, y: 0, r: 15, pearl: 1 }, .4);
  else if (id === 'hair') { c.scale(1.7, 1.7); for (const [x, y, d] of [[-9, 6, 5], [0, 9, -4], [9, 5, 6]]) drawItem(c, P, { t: 'hair', x, y, dx: d, dy: -15 }, 0); }
  else if (id === 'strip') { c.scale(.56, .56); const s = []; for (let i = 0; i < 16; i++) s.push([-44 + i * 6, 6 + (i * 5 % 9), 10 + (i * 7 % 13), 3]); drawStripBack(c, s); }
  else { const [a, b, d] = plugCol({ gold: id === 'gold' }), n = id === 'bh' ? 10 : 24, w = id === 'bh' ? 8 : 11; c.rotate(-.7); for (const [q, col] of [[w + 3, a], [w, b]]) { c.strokeStyle = col; c.lineWidth = q; c.beginPath(); c.moveTo(-n, 3); c.quadraticCurveTo(0, -9, n, 2); c.stroke(); } disc(c, n, 2, w * .62, d); }
  c.restore();
}
