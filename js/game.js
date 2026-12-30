'use strict';
const $ = id => document.getElementById(id);
const stage = $('stage'), X = stage.getContext('2d');
const calmMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- progreso guardado ---------- */
const KEY = 'poro-a-poro';
let save = { stars: {}, rounds: 0, mute: false };
try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };

const TOOLS = {
  foam: { name: 'Espuma', tip: 'Frota la espuma por toda la suciedad' },
  water: { name: 'Agua', tip: 'Pasa el agua para aclarar la espuma' },
  steam: { name: 'Vapor', tip: 'Acerca el vapor a los puntos negros para abrir los poros' },
  loop: { name: 'Extractor', tip: 'Mantén sobre un punto negro y tira despacio' },
  swab: { name: 'Bastones', tip: 'Mantén sobre una espinilla y suelta en la zona verde' },
  tweez: { name: 'Pinzas', tip: 'Toca un pelillo y tira de él' },
  roll: { name: 'Rodillo', tip: 'Pasa el rodillo frío por las rojeces' },
  mask: { name: 'Mascarilla', tip: 'Extiende la mascarilla por toda la cara' },
};
const SURPRISE = PEOPLE.length;
const GUIDED = 2; // los primeros clientes llevan ayuda; el resto, no
const guided = () => G.idx < GUIDED;

/* ---------- estado ---------- */
const LK = 2, layer = () => { const c = document.createElement('canvas'); c.width = 420 * LK; c.height = 560 * LK; const x = c.getContext('2d'); x.scale(LK, LK); return x; };
const L = { dirt: layer(), foam: layer(), mask: layer() };
const CELLS = []; const HALF = {};
{
  const t = document.createElement('canvas').getContext('2d');
  for (let y = 158; y < 518; y += 13) for (let x = 74; x < 350; x += 13) if (t.isPointInPath(ZONE, x, y, 'evenodd')) CELLS.push({ x, y, dirt: 0, foam: 0, mask: 0 });
  for (let y = 108; y <= 521; y++) { let h = 0; while (h < 150 && t.isPointInPath(FACE, 210 + h, y)) h++; HALF[y] = h; }
}
const G = { screen: 'menu', idx: 0, P: null, items: [], parts: [], tool: null, tools: [], score: 0, combo: 0, comboT: 0, calm: 100, act: null, t: 0, phase: 'treat', peel: 525, dry: 0, fade: 1, glow: 0, spin: 0, total: 1 };
const F = { open: 1, blink: 2, pain: 0, smile: .3, mouth: 0, lx: 0, ly: 0, mood: 0, moodT: 0 };
let ptr = { x: 0, y: 0, down: false, hover: false }, body, band, before = null, after = null;

/* ---------- vista y cámara ---------- */
let vw = 0, vh = 0, dpr = 1; const V = { s: 1, ox: 0, oy: 0 }, cam = { x: 0, y: 0, z: 1, hold: 0, it: null, qx: 0, qy: 0 };
function resize() { vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2.25); stage.width = Math.round(vw * dpr); stage.height = Math.round(vh * dpr); }
addEventListener('resize', resize); resize();
let insets = { menu: [70, 230], play: [120, 170] };
function measure() {
  insets = { menu: [$('menu').firstElementChild.getBoundingClientRect().bottom, vh - $('menu').lastElementChild.getBoundingClientRect().top], play: [$('hint').getBoundingClientRect().bottom || 120, $('tray').offsetHeight] };
}
function updateView(dt) {
  const [top, bot] = insets[G.screen === 'menu' ? 'menu' : 'play'], menu = G.screen === 'menu';
  const y0 = menu ? -10 : 26, y1 = menu ? 575 : 540, av = Math.max(200, vh - top - bot), s = Math.min(vw / 356, av / (y1 - y0));
  const ox = vw / 2 - 210 * s, oy = top + (av - (y1 - y0) * s) / 2 - y0 * s, k = V.set ? 1 - Math.exp(-dt * 7) : 1; V.set = 1;
  V.s = lerp(V.s, s, k); V.ox = lerp(V.ox, ox, k); V.oy = lerp(V.oy, oy, k);
  let z = 1, x = 0, y = 0; if (cam.it) { z = 1.75; x = cam.qx - (cam.it.x * V.s + V.ox) * z; y = cam.qy - (cam.it.y * V.s + V.oy) * z; }
  const q = 1 - Math.exp(-dt * 9); cam.z = lerp(cam.z, z, q); cam.x = lerp(cam.x, x, q); cam.y = lerp(cam.y, y, q);
  if (cam.it && !G.act && (cam.hold -= dt) < 0) cam.it = null;
}
const toWorld = (sx, sy) => ({ x: ((sx - cam.x) / cam.z - V.ox) / V.s, y: ((sy - cam.y) / cam.z - V.oy) / V.s });
function focus(it) { cam.it = it; cam.hold = .45; cam.qx = clamp(ptr.x, 110, vw - 110); cam.qy = Math.max(insets.play[0] + 95, ptr.y - 92); }

/* ---------- preparar cliente ---------- */
function seat(i) {
  G.idx = i; G.P = i === SURPRISE ? randomPerson(save.rounds) : PEOPLE[i]; const P = G.P;
  body = figureLayer(drawBody, P); band = figureLayer(drawBand, P);
  Object.assign(G, { items: [], parts: [], score: 0, combo: 0, calm: 100, act: null, phase: 'treat', peel: 525, dry: 0, fade: 1, glow: 0 }); cam.it = null;
  for (const k in L) L[k].clearRect(0, 0, 420, 560);
  const [dirt, pim, big, bh, hair] = P.n, d = L.dirt; for (const c of CELLS) c.dirt = c.foam = c.mask = 0;
  d.save(); d.clip(ZONE, 'evenodd');
  for (let n = 0; n < dirt; n++) {
    const o = CELLS[Math.floor(Math.random() * CELLS.length)], R = rnd(52, 34), col = Math.random() < .5 ? '92,66,44' : '70,72,62';
    for (let k = 0; k < 14; k++) soft(d, o.x + rnd(R, -R) * .6, o.y + rnd(R, -R) * .45, rnd(R * .7, 12), rnd(R * .45, 8), col, .5);
    d.strokeStyle = rgb(col, .32); d.lineCap = 'round'; for (let k = 0; k < 7; k++) { d.lineWidth = rnd(5, 1.5); const x = o.x + rnd(R, -R), y = o.y + rnd(R * .6, -R * .6); d.beginPath(); d.moveTo(x, y); d.quadraticCurveTo(x + 14, y - 8, x + rnd(46, 14), y + rnd(8, -12)); d.stroke(); }
    for (let k = 0; k < 12; k++) disc(d, o.x + rnd(R, -R), o.y + rnd(R, -R) * .8, rnd(3, 1), rgb('48,34,26', .7));
    for (const c of CELLS) if (Math.hypot(c.x - o.x, (c.y - o.y) * 1.2) < R * 1.15) c.dirt = 1;
  }
  d.restore(); G.dirt0 = CELLS.filter(c => c.dirt).length || 1; G.dirty = dirt > 0;
  const place = (n, spots, gap, make) => { for (let i = 0; i < n; i++) for (let t = 0; t < 300; t++) { const s = spots[Math.floor(Math.random() * spots.length)], x = s[0] + rnd(s[2], -s[2]), y = s[1] + rnd(s[3], -s[3]); if (!X.isPointInPath || !okSpot(x, y) || G.items.some(o => Math.hypot(o.x - x, o.y - y) < gap + (o.r || 4))) continue; G.items.push(make(x, y)); break; } };
  place(big, [[210, 195, 80, 14], [122, 382, 24, 26], [298, 382, 24, 26]], 34, (x, y) => ({ t: 'pim', x, y, r: 17, hits: 3, p: 0, sp: .62, a: .6, b: .8 }));
  place(pim, [[210, 196, 100, 24], [120, 375, 34, 40], [300, 375, 34, 40], [210, 488, 36, 14]], 26, (x, y) => ({ t: 'pim', x, y, r: rnd(12, 9), hits: 1, p: 0, sp: rnd(.95, .7), a: .55, b: .82 }));
  place(hair, [[210, 250, 17, 17], [210, 490, 34, 14]], 7, (x, y) => ({ t: 'hair', x, y, r: 2, dx: rnd(7, -7), dy: rnd(-9, -15) * (y > 400 ? -1 : 1) }));
  place(bh, [[210, 345, 24, 30], [210, 345, 24, 30], [168, 352, 14, 20], [252, 352, 14, 20], [210, 482, 34, 18], [210, 208, 70, 16]], 9, (x, y) => ({ t: 'bh', x, y, r: rnd(4.4, 3.2), open: 0, e: 0 }));
  const has = t => G.items.some(i => i.t === t);
  G.tools = Object.keys(TOOLS).filter(k => ({ foam: G.dirty, water: G.dirty, steam: has('bh'), loop: has('bh'), swab: has('pim'), tweez: has('hair') })[k] ?? true);
  G.total = G.items.reduce((s, i) => s + (i.t === 'pim' ? i.hits + 1 : i.t === 'bh' ? 2 : 1), 0) + 12;
}
function okSpot(x, y) {
  for (const [a, b, r, q] of [[148, 286, 46, 36], [272, 286, 46, 36], [148, 246, 44, 14], [272, 246, 44, 14], [210, 434, 54, 26], [210, 386, 30, 11]]) if (((x - a) / r) ** 2 + ((y - b) / q) ** 2 < 1) return false;
  const h = HALF[Math.round(y)] || 0; return y > 166 && y < 508 && Math.abs(x - 210) < h - 16;
}

/* ---------- objetivos ---------- */
const left = t => G.items.filter(i => i.t === t).length;
const dirtyCells = () => CELLS.filter(c => c.dirt).length;
function counts() {
  const foamed = CELLS.filter(c => c.foam > 0).length, need = CELLS.filter(c => c.dirt && c.foam <= 0).length;
  return { foam: G.dirty ? Math.ceil(need / G.dirt0 * 100) : 0, water: G.dirty && foamed ? Math.ceil(foamed / CELLS.length * 100) : 0, steam: G.items.filter(i => i.t === 'bh' && i.open < 1).length, loop: left('bh'), swab: left('pim'), tweez: left('hair'), roll: left('red') };
}
function nextTool(n = counts()) {
  if (G.dirty) return n.foam > 4 ? 'foam' : 'water';
  for (const k of ['steam', 'loop', 'swab', 'tweez', 'roll']) if (n[k]) return k; return 'mask';
}
function cleanliness() {
  const rest = G.items.reduce((s, i) => s + (i.t === 'pim' ? i.hits + 1 : i.t === 'bh' ? 2 - i.open : i.t === 'red' ? i.v : 1), 0), mk = G.phase === 'treat' ? 4 : (525 - G.peel) / 375 * 0 + (G.phase === 'done' ? 0 : 2);
  return clamp(1 - (rest + (G.dirty ? dirtyCells() / G.dirt0 * 8 : 0) + mk) / G.total);
}

/* ---------- interfaz ---------- */
const STAR = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 2.2l3 6.3 6.8.9-5 4.8 1.3 6.9L12 17.7l-6.1 3.4 1.3-6.9-5-4.8 6.8-.9z"/></svg>`;
const starRow = (el, n) => { el.innerHTML = [1, 2, 3].map(i => STAR(i <= n)).join(''); [...el.children].forEach((s, i) => s.style.animationDelay = .25 + i * .22 + 's'); el.setAttribute('role', 'img'); el.setAttribute('aria-label', n + ' de 3 estrellas'); };
function show(s) { G.screen = s; document.body.dataset.screen = s; for (const id of ['menu', 'hud', 'tray', 'result']) $(id).inert = !{ menu: ['menu'], play: ['hud', 'tray'], result: ['result'] }[s].includes(id); requestAnimationFrame(measure); }
const unlocked = i => i === 0 || i === SURPRISE || !!save.stars[i - 1];
function menu(i = G.idx) {
  seat((i + SURPRISE + 1) % (SURPRISE + 1)); const P = G.P, ok = unlocked(G.idx);
  $('cname').textContent = P.name; $('cline').textContent = ok ? P.line : `Atiende antes a ${PEOPLE[G.idx - 1].name} para abrir esta cita.`;
  if (G.idx === SURPRISE) $('cstars').textContent = save.rounds ? `${save.rounds} ${save.rounds === 1 ? 'visita hecha' : 'visitas hechas'}` : 'Sin fin'; else starRow($('cstars'), save.stars[G.idx] || 0);
  $('play').disabled = !ok; $('play').textContent = ok ? 'Empezar' : 'Cerrado'; F.mood = .3; F.moodT = 0; show('menu');
}
let hintT = 0, hintBase = '';
function hint(txt, warn, force) { const h = $('hint'), off = !guided() && !warn && !force; h.classList.toggle('off', off); if (off) { hintBase = ''; hintT = 0; h.classList.remove('warn'); return; } h.textContent = txt; h.classList.remove('warn'); if (warn) { void h.offsetWidth; h.classList.add('warn'); hintT = 2.2; } else { hintBase = txt; hintT = 0; } }
function warn(txt) { if (hintT > 1.4) return; hint(guided() || !G.tool ? txt : 'Eso no funciona ahora', true); Snd.tone(300, .12, 'sine', .12, 220); buzz(30); }
function buildTray() {
  const T = $('tray'), n = G.tools.length; T.style.setProperty('--n', n <= 5 ? n : Math.ceil(n / 2)); T.innerHTML = '';
  for (const k of G.tools) {
    const b = document.createElement('button'); b.className = 'tool'; b.dataset.k = k; b.innerHTML = '<canvas width="132" height="132"></canvas><span></span><em></em>'; b.children[1].textContent = TOOLS[k].name;
    const c = b.firstChild.getContext('2d'); c.translate(44, 42); c.scale(1.12, 1.12);
    if (k === 'swab') { drawTool(c, k, G.P, { flat: 1, rot: 1.05 }); c.translate(40, 0); drawTool(c, k, G.P, { flat: 1, rot: 2.05 }); } else drawTool(c, k, G.P, { flat: 1, rot: .8 });
    b.onclick = () => pick(k); T.append(b);
  }
}
function pick(k) { Snd.init(); G.tool = k; Snd.tick(); hint(G.phase === 'treat' || k !== 'mask' ? TOOLS[k].tip : hintBase); refresh(); }
let lastUI = 0;
function refresh() {
  if (G.screen !== 'play') return; const n = counts(), nx = nextTool(n);
  for (const b of $('tray').children) {
    const k = b.dataset.k, v = n[k], pct = k === 'foam' || k === 'water';
    let done = k === 'mask' ? G.phase === 'done' : k === 'roll' ? !v && nx === 'mask' : pct ? !G.dirty : !v;
    b.classList.toggle('sel', k === G.tool); b.classList.toggle('done', done && guided()); b.classList.toggle('next', guided() && k === nx && G.phase === 'treat');
    b.lastChild.textContent = !guided() ? '' : done ? '✓' : v ? pct ? '' : v : ''; b.setAttribute('aria-pressed', k === G.tool);
  }
  $('mclean').style.width = cleanliness() * 100 + '%'; $('mcalm').style.width = G.calm + '%'; $('score').textContent = G.score; $('combo').textContent = G.combo > 1 ? 'x' + G.combo : '';
}
function start() {
  Snd.init(); buildTray(); G.tool = null; before = portrait(); show('play'); F.mood = 0; if (guided()) hint('Elige la espuma para empezar'); else { hint('Ahora sin ayuda. ¡Tú puedes!', false, true); hintBase = ''; hintT = 3; } refresh(); requestAnimationFrame(() => { measure(); });
}
function portrait() { const c = document.createElement('canvas'); c.width = 840; c.height = 1120; const x = c.getContext('2d'); x.scale(2, 2); x.translate(0, 0); const o = { ...F }; Object.assign(F, { open: 1, pain: 0, lx: 0, ly: 0 }); backdrop(x, 0, 0, 420, 560); person(x, false); Object.assign(F, o); return c; }

/* ---------- efectos ---------- */
function part(o) { if (G.parts.length < 240) G.parts.push({ vx: 0, vy: 0, g: 0, life: 1, max: o.life || 1, r: 4, ...o }); }
function float(txt, x, y, col = '#fff') { part({ k: 'txt', txt, x, y: y - 14, vy: -42, life: 1.1, col }); }
function sparkle(x, y, n = 8, R = 60) { for (let i = 0; i < n; i++) { const a = rnd(TAU); part({ k: 'star', x, y, vx: Math.cos(a) * rnd(R * 2, R), vy: Math.sin(a) * rnd(R * 2, R), life: rnd(.8, .4), r: rnd(7, 3) }); } }
function gain(p, x, y, txt) { G.combo = G.comboT > 0 ? Math.min(G.combo + 1, 5) : 1; G.comboT = 4.5; const v = p * G.combo; G.score += v; float((txt ? txt + ' ' : '') + '+' + v, x, y, '#fff'); refresh(); }
function hurt(n, x, y, txt) { G.calm = Math.max(0, G.calm - n); G.combo = 0; F.pain = 1; F.mood = -.9; F.moodT = 1.1; float(txt, x, y, '#ffd35c'); Snd.bad(); buzz([60, 40, 60]); refresh(); }
const happy = (t = 1) => { F.mood = .8; F.moodT = t; };

/* ---------- acciones ---------- */
function gate() { if (G.dirty) { warn('Primero limpia la piel con espuma y agua'); return false; } return true; }
function near(w, f, R = 32) { let b = null, m = R; for (const i of G.items) if (f(i)) { const d = Math.hypot(i.x - w.x, i.y - w.y) - (i.r || 0) * .4; if (d < m) { m = d; b = i; } } return b; }
function press() {
  const w = toWorld(ptr.x, ptr.y), k = G.tool; if (G.phase === 'done') return;
  if (!k) return warn('Elige un utensilio de abajo');
  if (G.phase === 'peel') { G.act = { k: 'peel', y: ptr.y, p: G.peel }; return; } if (G.phase === 'dry') return;
  if (k === 'swab') { if (!gate()) return; const it = near(w, i => i.t === 'pim'); if (!it) return left('pim') ? warn('Pon los bastoncillos sobre una espinilla') : warn('Ya no quedan espinillas'); G.act = { k, it }; it.p = 0; focus(it); return; }
  if (k === 'loop') { if (!gate()) return; const it = near(w, i => i.t === 'bh' && i.open >= 1, 24); if (!it) { const c = near(w, i => i.t === 'bh', 24); return c ? warn('Ese poro está cerrado: dale vapor') : warn(left('bh') ? 'Colócalo sobre un punto negro' : 'Ya no quedan puntos negros'); } G.act = { k, it, x0: ptr.x, y0: ptr.y, d: 0, ang: -Math.PI / 2 }; focus(it); return; }
  if (k === 'tweez') { if (!gate()) return; const it = near(w, i => i.t === 'hair', 26); if (!it) return warn(left('hair') ? 'Toca justo encima de un pelillo' : 'Ya no quedan pelillos'); it.held = 1; G.act = { k, it, x0: ptr.x, y0: ptr.y, d: 0, ang: -Math.PI / 2 }; focus(it); Snd.tick(); return; }
  if (k === 'foam' && !G.dirty) return warn('La piel ya está limpia');
  if (k === 'water' && !G.dirty) return warn('La piel ya está aclarada');
  if (k === 'water' && !CELLS.some(c => c.foam > 0)) return warn('Primero echa espuma: el agua sola no basta');
  if (k !== 'foam' && k !== 'water' && !gate()) return;
  if (k === 'steam' && !counts().steam) return warn('Los poros ya están abiertos');
  if (k === 'roll' && !left('red')) return warn('No hay rojeces que calmar');
  if (k === 'mask' && nextTool() !== 'mask') return warn('Antes termina: usa ' + TOOLS[nextTool()].name.toLowerCase());
  G.act = { k, lx: w.x, ly: w.y }; Snd.loop(k, { foam: .16, water: .14, steam: .1, roll: .3, mask: .2 }[k]);
}
function release() {
  const a = G.act; G.act = null; if (Snd.ctx) Snd.loop('', 0); if (!a) return; const it = a.it;
  if (a.k === 'swab') {
    if (it.p >= it.a && it.p <= it.b) popPimple(it, it.p > (it.a + it.b) / 2 - .05 ? '¡Perfecto!' : '¡Bien!'); else if (it.p > it.b) { it.hits = 1; popPimple(it, 'Uf…'); hurt(5, it.x, it.y - 46, 'Te has pasado'); } else if (it.p > .12) { float('Casi…', it.x, it.y - 20); Snd.tick(); } it.p = 0;
  } else if (a.k === 'tweez') it.held = 0;
  refresh();
}
function popPimple(it, txt) {
  it.hits--; Snd.pop(); buzz(25); const n = it.r > 14 ? 26 : 15;
  for (let i = 0; i < n; i++) { const a = rnd(-.3, -Math.PI + .3), v = rnd(230, 50); part({ k: 'goo', x: it.x, y: it.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, r: rnd(it.r * .38, 1.6), life: rnd(.9, .45) }); }
  gain(txt === '¡Perfecto!' ? 150 : 100, it.x, it.y - 20, txt); cam.hold = .55;
  if (it.hits > 0) { it.r *= .8; it.sp += .12; hint(`¡Es enorme! Quedan ${it.hits}`); hintBase = TOOLS.swab.tip; } else { swapRed(it, it.r); happy(.8); }
}
function swapRed(it, r) { G.items.splice(G.items.indexOf(it), 1); G.items.push({ t: 'red', x: it.x, y: it.y, r: Math.max(7, r), v: 1 }); refresh(); advance(it.t); }
function drop(it) { G.items.splice(G.items.indexOf(it), 1); refresh(); advance(it.t); }
function advance(t) { if (!left(t)) { Snd.good(); const nx = nextTool(); hint(`¡Hecho! Ahora usa ${TOOLS[nx].name.toLowerCase()}`); if (nx === 'mask' && t === 'red') { happy(2); } } }

function strokeAlong(a, w, step, fn) { const d = Math.hypot(w.x - a.lx, w.y - a.ly), n = Math.max(1, Math.ceil(d / step)); for (let i = 1; i <= n; i++) fn(lerp(a.lx, w.x, i / n), lerp(a.ly, w.y, i / n), d); a.lx = w.x; a.ly = w.y; return d; }
function act(dt) {
  const a = G.act; if (!a) return; const w = toWorld(ptr.x, ptr.y), it = a.it;
  if (a.k === 'swab') {
    it.p += dt * it.sp * (.55 + it.p * .75); F.pain = Math.max(F.pain, it.p > .5 ? (it.p - .5) * 1.6 : 0);
    if (it.p > it.a && !a.in) { a.in = 1; buzz(12); Snd.tone(880, .07, 'sine', .14); }
    if (it.p >= 1) { it.hits = 1; it.p = 0; G.act = null; Snd.pop(); for (let i = 0; i < 20; i++) part({ k: 'goo', x: it.x, y: it.y, vx: rnd(260, -260), vy: rnd(40, -280), g: 520, r: rnd(5, 2), life: .7 }); hurt(14, it.x, it.y - 20, '¡Ay! Demasiado'); swapRed(it, it.r * 1.6); G.score += 20; }
  } else if (a.k === 'loop') {
    const dx = ptr.x - a.x0, dy = ptr.y - a.y0, d = Math.hypot(dx, dy); if (d > 6) a.ang = Math.atan2(dy, dx); a.d = d;
    const tens = d - it.e; it.e += clamp(tens / 26) * dt * 85; a.tens = clamp(tens / 88); F.pain = Math.max(F.pain, a.tens * .6);
    if (tens > 88) { it.e = 0; G.act = null; hurt(7, it.x, it.y - 18, '¡Más despacio!'); }
    else if (it.e >= 78) { G.act = null; cam.hold = .4; Snd.squish(); buzz(18); part({ k: 'plug', x: it.x + Math.cos(a.ang) * 12, y: it.y + Math.sin(a.ang) * 12, vx: Math.cos(a.ang) * 70, vy: Math.sin(a.ang) * 70 - 50, g: 420, life: .8, rot: a.ang }); gain(120, it.x, it.y - 14, '¡Fuera!'); happy(.5); if (Math.random() < .35) swapRed(it, 6); else drop(it); }
  } else if (a.k === 'tweez') {
    const dx = ptr.x - a.x0, dy = ptr.y - a.y0; a.d = Math.hypot(dx, dy); if (a.d > 5) a.ang = Math.atan2(dy, dx); F.pain = Math.max(F.pain, clamp(a.d / 60) * .7);
    if (a.d > 58) { G.act = null; cam.hold = .25; Snd.pluck(); buzz(15); part({ k: 'hair', x: it.x + Math.cos(a.ang) * 20, y: it.y + Math.sin(a.ang) * 20, vx: Math.cos(a.ang) * 80, vy: -60, g: 260, life: .9, rot: 0 }); gain(80, it.x, it.y - 14, '¡Zas!'); F.pain = 1; if (Math.random() < .25) swapRed(it, 6); else drop(it); }
  } else if (a.k === 'foam') {
    const f = L.foam; f.save(); f.clip(ZONE, 'evenodd');
    strokeAlong(a, w, 12, (x, y, d) => {
      if (d < .6 && a.on) return; a.on = 1; for (let i = 0; i < 6; i++) { const q = rnd(TAU), r = Math.sqrt(rnd()) * 33, bx = x + Math.cos(q) * r, by = y + Math.sin(q) * r, R = rnd(13, 5); const g = f.createRadialGradient(bx - R * .3, by - R * .4, R * .1, bx, by, R); g.addColorStop(0, '#fff'); g.addColorStop(.75, 'rgba(244,252,255,.96)'); g.addColorStop(1, 'rgba(160,214,232,.95)'); disc(f, bx, by, R, g); }
      for (const c of CELLS) if (Math.hypot(c.x - x, c.y - y) < 36) c.foam = 1; if (Math.random() < .25) part({ k: 'bub', x: x + rnd(20, -20), y, vy: rnd(-20, -60), vx: rnd(16, -16), r: rnd(8, 3), life: 1.2 });
    }); f.restore();
  } else if (a.k === 'water') {
    strokeAlong(a, w, 16, (x, y) => { const f = L.foam; f.globalCompositeOperation = 'destination-out'; soft(f, x, y, 50, 50, '0,0,0', .55); f.globalCompositeOperation = 'source-over'; for (const c of CELLS) if (c.foam > 0 && Math.hypot(c.x - x, c.y - y) < 36) { c.foam -= dt * 6; if (c.foam <= 0) { c.foam = 0; const f = L.foam; f.globalCompositeOperation = 'destination-out'; disc(f, c.x, c.y, 14, '#000'); f.globalCompositeOperation = 'source-over'; if (c.dirt) { c.dirt = 0; const d = L.dirt; d.globalCompositeOperation = 'destination-out'; soft(d, c.x, c.y, 26, 26, '0,0,0', 1); disc(d, c.x, c.y, 10, '#000'); d.globalCompositeOperation = 'source-over'; G.score += 2; } } } });
    for (let i = 0; i < 3; i++) part({ k: 'drop', x: w.x + rnd(30, -30), y: w.y + rnd(26, -26), vy: rnd(160, 40), vx: rnd(50, -50), g: 500, r: rnd(4.5, 2), life: .55 });
    const foam = CELLS.filter(c => c.foam > 0).length;
    if (dirtyCells() <= G.dirt0 * .06 && foam < CELLS.length * .06) { G.dirty = false; G.act = null; Snd.loop('', 0); L.foam.clearRect(0, 0, 420, 560); L.dirt.clearRect(0, 0, 420, 560); for (const c of CELLS) c.foam = c.dirt = 0; sparkle(210, 330, 24, 130); gain(200, 210, 300, '¡Piel limpia!'); happy(1.6); Snd.good(); hint(`¡Hecho! Ahora usa ${TOOLS[nextTool()].name.toLowerCase()}`); refresh(); }
  } else if (a.k === 'steam') {
    a.lx = w.x; a.ly = w.y; let n = 0; for (const i of G.items) if (i.t === 'bh' && i.open < 1 && Math.hypot(i.x - w.x, i.y - w.y) < 62) { i.open = Math.min(1, i.open + dt * 1.1); n++; if (i.open >= 1) { sparkle(i.x, i.y, 4, 24); Snd.tone(rnd(900, 700), .08, 'sine', .08); G.score += 10; } }
    if (Math.random() < .7) part({ k: 'steam', x: w.x + rnd(24, -24), y: w.y + rnd(20, -10), vy: rnd(-24, -70), vx: rnd(24, -24), r: rnd(26, 12), life: 1.1 }); F.steam = 1;
    if (left('bh') && !counts().steam) { G.act = null; Snd.loop('', 0); Snd.good(); hint('¡Poros abiertos! Ahora usa extractor'); happy(1); refresh(); }
  } else if (a.k === 'roll') {
    const d = strokeAlong(a, w, 20, () => {}); G.spin += d; if (d > .5) for (const i of [...G.items]) if (i.t === 'red' && Math.hypot(i.x - w.x, i.y - w.y) < 38 + i.r) { i.v -= d * .0075; if (i.v <= 0) { sparkle(i.x, i.y, 7, 36); Snd.tone(1046, .12, 'sine', .1); gain(40, i.x, i.y, 'Calma'); G.calm = Math.min(100, G.calm + 2); happy(.6); drop(i); } } if (!left('red')) { G.act = null; Snd.loop('', 0); }
  } else if (a.k === 'mask') {
    const m = L.mask; m.save(); m.clip(ZONE, 'evenodd');
    strokeAlong(a, w, 10, (x, y) => { disc(m, x, y, 31, rgb(G.P.mask)); for (const c of CELLS) if (!c.mask && Math.hypot(c.x - x, c.y - y) < 32) c.mask = 1; m.strokeStyle = rgb(mix(G.P.mask, '255,255,255', .55), .3); m.lineWidth = 2; for (let i = -1; i < 2; i++) { m.beginPath(); m.arc(x + i * 14, y + rnd(4, -4), 7, 3.5, 5.6); m.stroke(); } }); m.restore();
    if (CELLS.filter(c => c.mask).length > CELLS.length * .93) { m.save(); m.globalCompositeOperation = 'destination-over'; m.beginPath(); m.rect(0, 150, 420, 400); m.clip(); m.clip(ZONE, 'evenodd'); m.fillStyle = rgb(G.P.mask); m.fillRect(0, 0, 420, 560); m.restore(); shadeMask(m); G.act = null; Snd.loop('', 0); G.phase = 'dry'; G.dry = 2.2; hint('Dejamos secar la mascarilla…'); refresh(); }
  } else if (a.k === 'peel') {
    const goal = a.p - Math.max(0, a.y - ptr.y) / V.s * 1.25, o = G.peel; G.peel = clamp(Math.min(G.peel, goal), G.peel - dt * 420, 525); if (o - G.peel > .4 && Math.random() < .5) Snd.burst(2600, .05, .08);
    if (G.peel < 168) finish();
  }
}
function shadeMask(m) { // volumen y brillo al terminar de extender
  const l = '255,255,255', d = mix(G.P.mask, '10,20,40', .6); m.save(); m.globalCompositeOperation = 'source-atop';
  soft(m, 350, 330, 80, 190, d, .5); soft(m, 70, 350, 50, 180, d, .35); soft(m, 210, 530, 140, 60, d, .5); soft(m, 210, 150, 170, 40, d, .4); soft(m, 234, 330, 16, 60, d, .4); soft(m, 210, 394, 34, 12, d, .6);
  soft(m, 205, 322, 9, 62, l, .6); soft(m, 209, 364, 20, 18, l, .5); soft(m, 116, 345, 42, 24, l, .4); soft(m, 298, 345, 36, 22, l, .3); soft(m, 195, 196, 84, 22, l, .4);
  m.lineCap = 'round'; for (let i = 0; i < 70; i++) { const c = CELLS[Math.floor(Math.random() * CELLS.length)]; m.strokeStyle = rgb(i % 2 ? l : d, .13); m.lineWidth = rnd(4, 1.5); m.beginPath(); m.moveTo(c.x - 16, c.y); m.quadraticCurveTo(c.x, c.y + rnd(8, -8), c.x + 18, c.y + rnd(5, -5)); m.stroke(); }
  m.restore();
}
function finish() {
  G.phase = 'done'; G.act = null; G.peel = 0; L.mask.clearRect(0, 0, 420, 560); G.items = []; F.mood = 1; F.moodT = 99; Snd.win(); buzz([30, 40, 30, 40, 80]); hint('¡Piel perfecta!'); sparkle(210, 320, 50, 200); G.score += Math.round(G.calm) * 10; refresh();
  const st = G.calm >= 80 ? 3 : G.calm >= 50 ? 2 : 1, idx = G.idx, run = G.run = {};
  setTimeout(() => {
    if (G.run !== run || G.screen !== 'play') return; after = portrait(); if (idx === SURPRISE) save.rounds++; else save.stars[idx] = Math.max(save.stars[idx] || 0, st); persist();
    $('rtitle').textContent = ['', 'Piel limpia', '¡Muy buen trabajo!', '¡Piel de seda!'][st]; starRow($('rstars'), st);
    $('rline').textContent = `${G.score} puntos. ` + (st === 3 ? `${idx === SURPRISE ? 'Se va' : G.P.name + ' se va'} en una nube.` : 'Con más calma ganarás otra estrella.');
    $('cont').textContent = idx === SURPRISE ? 'Otra visita' : 'Siguiente'; cmp.x = .5; cmp.auto = 1; show('result');
  }, 2300);
}

/* ---------- dibujo ---------- */
function backdrop(c, x0, y0, x1, y1) {
  c.fillStyle = '#7fcfca'; c.fillRect(x0, y0, x1 - x0, y1 - y0); const T = 70;
  c.strokeStyle = '#a5e0dc'; c.lineWidth = 3; c.beginPath(); for (let x = Math.floor(x0 / T) * T; x < x1; x += T) { c.moveTo(x, y0); c.lineTo(x, y1); } for (let y = Math.floor(y0 / T) * T; y < y1; y += T) { c.moveTo(x0, y); c.lineTo(x1, y); } c.stroke();
  c.fillStyle = '#6bc0bb'; for (let i = Math.floor(x0 / T); i * T < x1; i++) for (let j = Math.floor(y0 / T); j * T < y1; j++) if (((i * 7 + j * 13) % 11 + 11) % 11 === 0) c.fillRect(i * T + 1.5, j * T + 1.5, T - 3, T - 3);
  disc(c, 210, 268, 262, '#0f4a5033'); disc(c, 210, 260, 258, '#ff6b5e'); disc(c, 210, 260, 236, '#d6f3f0'); c.fillStyle = '#ecfbf9'; c.save(); c.beginPath(); c.arc(210, 260, 236, 0, TAU); c.clip(); c.beginPath(); c.moveTo(-40, 180); c.lineTo(180, -40); c.lineTo(260, -40); c.lineTo(-40, 260); c.fill(); c.restore();
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, x = 210 + Math.cos(a) * 247, y = 260 + Math.sin(a) * 247; soft(c, x, y, 30, 30, '255,240,170', .8); disc(c, x, y, 8, '#fff8dc'); }
  // plantas a los lados en pantallas anchas
  for (const s of [-1, 1]) { c.save(); c.translate(210 + s * 480, 640); c.scale(s, 1); for (let i = 0; i < 7; i++) { c.save(); c.rotate(-1 + i * .34); c.fillStyle = i % 2 ? '#1f8a6d' : '#2fa57f'; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-46, -90, -30, -200, 0, -250); c.bezierCurveTo(30, -200, 46, -90, 0, 0); c.fill(); c.restore(); } c.fillStyle = '#ffd35c'; c.beginPath(); c.roundRect(-60, -20, 120, 220, 16); c.fill(); c.restore(); }
}
function person(c, live) {
  const P = G.P, put = cv => c.drawImage(cv, FIG.x, FIG.y, FIG.w, FIG.h); c.lineCap = c.lineJoin = 'round'; put(body);
  const lk = i => c.drawImage(L[i].canvas, 0, 0, 420, 560), pain = clamp(F.pain);
  const sm = lerp(F.smile, -.8, pain), op = live ? Math.max(F.mouth, pain * .8) : F.smile > .7 ? .7 : 0;
  drawMouth(c, P, sm, op); const o = F.open * (1 - pain); for (const s of [-1, 1]) { drawEye(c, P, s, o, F.lx, F.ly, pain > .5); drawBrow(c, P, s, F.smile > .6 ? 1 : 0, pain); }
  if (F.smile > .3) { soft(c, 122, 370, 46, 32, P.blush, (F.smile - .3) * .5); soft(c, 298, 370, 46, 32, P.blush, (F.smile - .3) * .5); }
  if (G.glow > 0) { const a = G.glow; soft(c, 116, 336, 40, 20, '255,255,255', .7 * a); soft(c, 200, 190, 80, 24, '255,255,255', .55 * a); soft(c, 208, 340, 9, 46, '255,255,255', .6 * a); soft(c, 304, 336, 32, 18, '255,255,255', .5 * a); soft(c, 208, 492, 26, 12, '255,255,255', .5 * a); }
  for (const t of ['red', 'bh', 'pim', 'hair']) for (const i of G.items) if (i.t === t && !(G.act?.it === i)) drawItem(c, P, i, G.t);
  lk('dirt'); lk('foam');
  if (G.phase !== 'done') {
    if (G.phase === 'peel' && G.peel < 524) {
      const y = G.peel, h = Math.min(70, (525 - y) * .6), hw = HALF[Math.round(clamp(y, 109, 521))] || 0; c.save(); c.beginPath(); c.rect(0, 0, 420, y); c.clip(); lk('mask'); c.restore();
      const fx = clamp(toWorld(ptr.x, ptr.y).x, 150, 270), m = P.mask; c.save(); c.shadowColor = 'rgba(40,10,20,.45)'; c.shadowBlur = 16; const g = c.createLinearGradient(0, y - h, 0, y + 8); g.addColorStop(0, rgb(mix(m, '255,255,255', .2))); g.addColorStop(.6, rgb(mix(m, '255,255,255', .62))); g.addColorStop(1, rgb(mix(m, '30,20,40', .15))); c.fillStyle = g;
      c.beginPath(); c.moveTo(210 - hw, y); c.quadraticCurveTo(210 - hw * .8, y - h, fx, y - h); c.quadraticCurveTo(210 + hw * .8, y - h, 210 + hw, y); c.quadraticCurveTo(210, y + 12, 210 - hw, y); c.fill(); c.restore();
      for (let i = 0; i < 9; i++) disc(c, 210 + (i - 4) * hw * .17, y - h * (.3 + .2 * (i % 3)), 1.8, 'rgba(50,30,24,.55)');
    } else lk('mask');
    if (G.phase === 'dry' || G.phase === 'peel') { c.save(); c.globalAlpha = .55 * (1 - clamp(G.dry / 2.2)); c.beginPath(); c.rect(0, 0, 420, G.peel - 60); c.clip(); soft(c, 116, 336, 34, 16, '255,255,255', 1); soft(c, 196, 186, 80, 14, '255,255,255', 1); soft(c, 206, 340, 7, 40, '255,255,255', 1); c.restore(); }
  }
  put(band);
}
function targets(c) { // anillos que señalan dónde usar el utensilio elegido
  if (!guided() || G.act || G.dirty || G.phase !== 'treat') return; const t = { swab: 'pim', loop: 'bh', tweez: 'hair', steam: 'bh', roll: 'red' }[G.tool]; if (!t) return;
  const a = .35 + .35 * Math.sin(G.t * 5); c.lineWidth = 2.4; c.strokeStyle = `rgba(255,255,255,${a + .2})`; for (const i of G.items) if (i.t === t && !(G.tool === 'steam' && i.open >= 1) && !(G.tool === 'loop' && i.open < 1)) { c.beginPath(); c.arc(i.x, i.y, (i.r || 4) + 8 + Math.sin(G.t * 5) * 1.5, 0, TAU); c.stroke(); }
}
function drawAct(c) {
  const a = G.act, it = a?.it, P = G.P;
  if (it) {
    if (a.k === 'swab') {
      drawItem(c, P, it, G.t); const e = it.r * 1.05 + 3 - it.p * 5; c.save(); c.translate(it.x + e, it.y + 2); drawTool(c, 'swab', P, { rot: .5 }); c.restore(); c.save(); c.translate(it.x - e, it.y + 2); drawTool(c, 'swab', P, { rot: Math.PI - .5 }); c.restore();
      const R = it.r + 26, A = -Math.PI * 1.15, W = Math.PI * 1.3, ring = (p, q, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(it.x, it.y, R, A + W * p, A + W * q); c.stroke(); };
      ring(0, 1, '#0f4a50', 13); ring(0, 1, '#ffffff', 9); c.lineCap = 'butt'; ring(it.b, 1, '#f0483c', 9); ring(it.a, it.b, '#2fc27a', 9); c.lineCap = 'round'; const q = A + W * it.p; c.strokeStyle = '#0f4a50'; c.lineWidth = 5; c.beginPath(); c.moveTo(it.x + Math.cos(q) * (R - 9), it.y + Math.sin(q) * (R - 9)); c.lineTo(it.x + Math.cos(q) * (R + 9), it.y + Math.sin(q) * (R + 9)); c.stroke();
      if (guided() && it.p >= it.a && it.p <= it.b) label(c, '¡Suelta!', it.x, it.y - R - 17, 17, '#fff');
    } else if (a.k === 'loop') {
      drawItem(c, P, it, G.t); const n = it.e * .5, ux = Math.cos(a.ang), uy = Math.sin(a.ang), wob = Math.sin(G.t * 12) * 2; const ex = it.x + ux * n - uy * wob, ey = it.y + uy * n + ux * wob;
      c.lineWidth = it.r * 1.7; c.strokeStyle = '#c99b58'; c.beginPath(); c.moveTo(it.x, it.y); c.quadraticCurveTo(it.x + ux * n * .5 + uy * 4, it.y + uy * n * .5 - ux * 4, ex, ey); c.stroke(); c.lineWidth = it.r * 1.1; c.strokeStyle = '#f7e6b4'; c.stroke(); disc(c, ex, ey, it.r * 1.1, '#2a1c16');
      c.save(); c.translate(ex, ey); drawTool(c, 'loop', P); c.restore(); bar(c, it.x, it.y - 60, it.e / 78, a.tens);
    } else { const n = Math.min(26, a.d * .42), ex = it.x + Math.cos(a.ang) * (12 + n), ey = it.y + Math.sin(a.ang) * (12 + n); soft(c, it.x + Math.cos(a.ang) * 4, it.y + Math.sin(a.ang) * 4, 9, 8, P.light, .9); c.strokeStyle = rgb(mix(P.hair, '30,18,18', .5)); c.lineWidth = 2; c.beginPath(); c.moveTo(it.x, it.y); c.lineTo(ex, ey); c.stroke(); c.save(); c.translate(ex, ey); drawTool(c, 'tweez', P, { closed: 1 }); c.restore(); }
  } else if (G.tool && G.phase === 'treat' && (a || ptr.hover) && G.screen === 'play') { const w = toWorld(ptr.x, ptr.y); c.save(); c.translate(w.x, w.y); if (a && !calmMotion) c.rotate(Math.sin(G.t * 18) * .03); drawTool(c, G.tool, P, { spin: G.spin }); c.restore(); }
}
function bar(c, x, y, v, tens) { c.lineCap = 'round'; const s = (q, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x - 34, y); c.lineTo(x - 34 + 68 * q, y); c.stroke(); }; s(1, '#0f4a50', 15); s(1, '#fff', 10); if (v > .02) s(clamp(v), tens > .6 ? '#f0483c' : '#2fc27a', 10); if (guided() && tens > .6) label(c, 'Despacio…', x, y - 19, 15, '#ffd35c'); }
function label(c, t, x, y, s, col) { c.font = `600 ${s}px Fredoka, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = s * .32; c.strokeStyle = '#0f4a50'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); }
function drawParts(c, dt) {
  for (let i = G.parts.length; i--;) {
    const p = G.parts[i]; p.life -= dt; if (p.life <= 0) { G.parts.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const a = clamp(p.life / p.max * 1.6);
    c.globalAlpha = a;
    if (p.k === 'goo') { disc(c, p.x, p.y, p.r, '#e9c878'); disc(c, p.x - p.r * .15, p.y - p.r * .2, p.r * .72, '#fff6cf'); }
    else if (p.k === 'drop') { disc(c, p.x, p.y, p.r, '#6fc6e6'); disc(c, p.x - p.r * .3, p.y - p.r * .3, p.r * .4, '#fff'); }
    else if (p.k === 'bub') { c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.fillStyle = 'rgba(210,242,250,.45)'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); c.stroke(); }
    else if (p.k === 'steam') { c.globalAlpha = 1; soft(c, p.x, p.y, p.r * (2.2 - a), p.r * (2.2 - a), '255,255,255', .6 * a); }
    else if (p.k === 'star') { c.save(); c.translate(p.x, p.y); c.rotate(p.life * 3); c.fillStyle = '#fff6c2'; c.beginPath(); for (let q = 0; q < 8; q++) { const r = q % 2 ? p.r * .35 : p.r * 1.5, t = q * TAU / 8; c.lineTo(Math.cos(t) * r, Math.sin(t) * r); } c.fill(); c.restore(); }
    else if (p.k === 'plug') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + p.life * 5); c.strokeStyle = '#f7e6b4'; c.lineWidth = 6; c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(0, 5, 12, 0); c.stroke(); disc(c, 12, 0, 4, '#2a1c16'); c.restore(); }
    else if (p.k === 'hair') { c.strokeStyle = '#2b1d1d'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, p.y); c.quadraticCurveTo(p.x + 6, p.y - 8, p.x + 2, p.y - 16); c.stroke(); }
    else if (p.k === 'txt') { const l = toWorld(0, 0).x, r = toWorld(vw, 0).x, z = 19 / Math.sqrt(cam.z), m = p.txt.length * z * .31 + 6; label(c, p.txt, clamp(p.x, l + m, r - m), p.y, z, p.col); }
    c.globalAlpha = 1;
  }
}
function faceAnim(dt) {
  F.blink -= dt; if (F.blink < -.14) F.blink = rnd(5, 2); const w = toWorld(ptr.x, ptr.y), live = ptr.down || ptr.hover, a = G.act, rub = a && !a.it && a.k !== 'peel', shut = F.blink < 0 || (rub && (Math.abs(w.y - 285) < 74 || a.k === 'water' || a.k === 'steam')) || G.phase === 'dry';
  const e = (k, v, s) => F[k] = lerp(F[k], v, 1 - Math.exp(-dt * s)); e('open', shut ? 0 : 1, 26); e('lx', live ? clamp((w.x - 210) / 130, -1, 1) : Math.sin(G.t * .6) * .4, 8); e('ly', live ? clamp((w.y - 290) / 180, -1, 1) : 0, 8);
  if (F.moodT > 0 && (F.moodT -= dt) <= 0) F.mood = rub ? .55 : .3; const base = F.moodT > 0 ? F.mood : rub || G.phase === 'dry' ? .55 : G.screen === 'menu' ? (G.idx % 2 ? -.15 : .25) : .2; e('smile', base, 8); e('mouth', F.moodT > 0 && F.mood > .75 ? .75 : 0, 9); if (!(a?.it)) F.pain = Math.max(0, F.pain - dt * 1.8); else F.pain = Math.max(0, F.pain - dt * .4);
  G.glow = lerp(G.glow, G.phase === 'done' ? 1 : G.dirty ? 0 : .25, 1 - Math.exp(-dt * 2));
}
let last = 0;
function frame(now) {
  const dt = Math.min(.04, (now - last) / 1000 || .016); last = now; requestAnimationFrame(frame); if (G.screen === 'result') return drawCompare(dt);
  G.t += dt; if (G.comboT > 0 && (G.comboT -= dt) <= 0) { G.combo = 0; refresh(); } if (hintT > 0 && (hintT -= dt) <= 0) hint(hintBase);
  if (G.phase === 'dry' && (G.dry -= dt) <= 0) { G.dry = 0; G.phase = 'peel'; hint('Tira de la mascarilla hacia arriba, desde la barbilla'); Snd.good(); }
  updateView(dt); act(dt); faceAnim(dt); if (now - lastUI > 200) { lastUI = now; refresh(); }
  X.setTransform(dpr, 0, 0, dpr, 0, 0); X.translate(cam.x, cam.y); X.scale(cam.z, cam.z); X.translate(V.ox, V.oy); X.scale(V.s, V.s);
  const p0 = { x: -V.ox / V.s - 5, y: -V.oy / V.s - 5 }; backdrop(X, p0.x - 60, p0.y - 60, p0.x + vw / V.s + 70, p0.y + vh / V.s + 70);
  const br = calmMotion ? 0 : Math.sin(G.t * 1.6) * 1.2; X.save(); if (!G.act) X.translate(0, br); person(X, true); targets(X); X.restore(); drawAct(X); drawParts(X, dt);
  if (guided() && G.phase === 'peel' && !G.act) { const y = G.peel - 14 - (G.t * 60 % 60); X.strokeStyle = '#fff'; X.lineWidth = 7; X.beginPath(); X.moveTo(190, y + 16); X.lineTo(210, y); X.lineTo(230, y + 16); X.stroke(); }
}

/* ---------- antes / después ---------- */
const cmp = { x: .5, auto: 1, t: 0 };
function drawCompare(dt) {
  const c = $('compare'), w = c.clientWidth, h = c.clientHeight; if (!w || !before || !after) return; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  if (cmp.auto) { cmp.t += dt; cmp.x = calmMotion ? .5 : .5 + Math.sin(cmp.t * 1.3) * .32; } const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const s = Math.max(w / 420, h / 480), iw = 420 * s, ih = 560 * s, ix = (w - iw) / 2, iy = -Math.max(0, Math.min(ih - h, 70 * s + (460 * s - h) / 2)); x.drawImage(after, ix, iy, iw, ih); const q = cmp.x * w; x.save(); x.beginPath(); x.rect(0, 0, q, h); x.clip(); x.drawImage(before, ix, iy, iw, ih); x.restore();
  x.fillStyle = '#fff'; x.fillRect(q - 2, 0, 4, h); disc(x, q, h / 2, 17, '#fff'); x.strokeStyle = '#0f4a50'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(q - 4, h / 2 - 5); x.lineTo(q - 9, h / 2); x.lineTo(q - 4, h / 2 + 5); x.moveTo(q + 4, h / 2 - 5); x.lineTo(q + 9, h / 2); x.lineTo(q + 4, h / 2 + 5); x.stroke(); label(x, 'Antes', 40, h - 14, 17, '#fff'); label(x, 'Después', w - 48, h - 14, 17, '#fff');
}
{
  const c = $('compare'), mv = e => { const r = c.getBoundingClientRect(); cmp.auto = 0; cmp.x = clamp((e.clientX - r.left) / r.width, .02, .98); }; c.onpointerdown = e => { c.setPointerCapture(e.pointerId); mv(e); }; c.onpointermove = e => { if (e.buttons) mv(e); };
}

/* ---------- entrada ---------- */
let pid = null;
stage.addEventListener('pointerdown', e => { if (pid !== null) return; Snd.init(); if (G.screen !== 'play') return; pid = e.pointerId; try { stage.setPointerCapture(pid); } catch (x) {} ptr = { x: e.clientX, y: e.clientY, down: true, hover: e.pointerType === 'mouse' }; press(); });
stage.addEventListener('pointermove', e => { if (pid !== null && e.pointerId !== pid) return; ptr.x = e.clientX; ptr.y = e.clientY; ptr.hover = e.pointerType === 'mouse'; });
const up = e => { if (e.pointerId !== pid) return; pid = null; ptr.down = false; if (e.type === 'pointercancel' && G.act?.it?.t === 'pim') G.act.it.p = 0; release(); };
stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', () => { if (pid === null) ptr.hover = false; });
stage.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());

const ICON = { on: '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>' };
const muteUI = () => { $('mute').innerHTML = save.mute ? ICON.off : ICON.on; $('mute').setAttribute('aria-label', save.mute ? 'Activar sonido' : 'Silenciar'); Snd.setMute(save.mute); };
$('mute').onclick = () => { save.mute = !save.mute; persist(); muteUI(); Snd.init(); };
$('prev').onclick = () => { Snd.init(); Snd.tick(); menu(G.idx - 1); }; $('next').onclick = () => { Snd.init(); Snd.tick(); menu(G.idx + 1); };
$('play').onclick = start; $('home').onclick = () => { G.run = null; if (Snd.ctx) Snd.loop('', 0); menu(G.idx); };
$('again').onclick = () => { seat(G.idx); start(); }; $('cont').onclick = () => { if (G.idx === SURPRISE) { seat(SURPRISE); start(); } else menu(G.idx + 1); };
addEventListener('resize', () => setTimeout(measure, 50)); document.fonts?.ready.then(measure);

muteUI(); { let i = 0; while (i < SURPRISE && save.stars[i]) i++; menu(i); }
requestAnimationFrame(frame);
if (location.hostname.endsWith('.github.io')) navigator.serviceWorker?.register('sw.js').catch(() => {});
