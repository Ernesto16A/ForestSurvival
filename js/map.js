// The mini-map in a corner of the screen and the big map. Both are flat drawings of the same things: the ground is worked out from the
// same formula that the trees come from, and what the player has built comes from the lists of the game. Nothing here is saved.
import { groveAt, hasGrove, SQUARE, watchGroves, woods, YARD } from './world.js';
import { CROPS } from './fields.js';
import { fit as toGrid } from './grid.js';
import { LITRES } from './items.js';
import { drawPump } from './oil.js';
import { drawStation } from './station.js';
import { drawSilo } from './silos.js';
import { massOf } from './bulk.js';
import { starving, thirsty } from './care.js';

const CREAM = '#f6e7c4', INK = '#2b2114', RED = '#b23a22', BUILT = '#2b2114', HOME = '#2c7391', WHEELS = '#96530f', PEOPLE = '#7a3f8c';
/** The ground of a mine, by its kind. */
const ROCKS = { stone: '#a5a097', iron: '#a9694a', coal: '#5d5a5c', copper: '#5f927c', zinc: '#87a5cf', sand: '#dcc486' }, SQUARES = 6.5;      // SQUARES: from this zoom on, in dots a metre, the squares of the grid can be seen
const GRASS = [196, 190, 120], THIN = [148, 164, 92], THICK = [104, 133, 74];
const saw = Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, r = i % 2 ? 6.8 : 10; return `${i ? 'L' : 'M'}${12 + Math.sin(a) * r} ${12 - Math.cos(a) * r}`; }).join('') + 'zM12 9.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 1 0 0-5z';
const wheel = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
/** The pictures on the marks, drawn in a square of 24. */
const ICONS = Object.fromEntries(Object.entries({
  house: 'M12 3L2.500 11.500H6V20.500H18V11.500H21.500z',
  factory: 'M3 20.500V10l6 4v-4l6 4V3.500h5v17z',
  tower: 'M12 1l3.500 5h-1v3h1v9h2.500v4H6v-4h2.500V9h1V6h-1zM11 10.500v3h2v-3z',
  market: 'M4 4h16l2 6.500H2zM4 12h2.200v8.500H4zM17.800 12H20v8.500h-2.200zM7.500 14h9v3.500h-9z',
  mine: 'M3 10C7 3 17 3 21 10C18 8 15.500 7.400 13.500 7.200V21h-3V7.200C8.500 7.400 6 8 3 10z',
  furnace: 'M5 21V9.500L8.500 3h7L19 9.500V21zM12 11c-4 3.500-3.500 7.500 0 7.500s4-4 0-7.500z',
  pumps: 'M4 3h9v8h1.500a2 2 0 0 1 2 2v4.500a1 1 0 0 0 2 0V9l-2.500-2.500 1.200-1.200L20.500 8.600V17.500a3 3 0 0 1-6 0V13H13v8H4zM6 5v4.500h5V5z',
  power: 'M13.500 2L5 13.500h5.500L9 22l9.500-12.500H13L15.500 2z',
  bunker: 'M3 8h3v9h12V8h3v12H3zM8 15l4-6 4 6z',
  silo: 'M4 3h16v9l-5 4v2H9v-2l-5-4zM5 17h2v4H5zM17 17h2v4h-2z',
  fire: 'M12 2.500c1 4 6.500 6 6.500 12a6.500 6.500 0 0 1-13 0c0-3 2-4 2.500-7c2 1 2.800 2 3 3.200c1.300-2 1.500-5 1-8.200z',
  person: 'M12 2.500a4.200 4.200 0 1 0 0 8.400a4.200 4.200 0 1 0 0-8.400zM4 21.500c0-6 3-9 8-9s8 3 8 9z',
  saw,
  well: 'M12 2.500S5 10.500 5 15a7 7 0 0 0 14 0c0-4.500-7-12.500-7-12.500z',
  trough: 'M1.500 7h4l2 7.500h9l2-7.500h4L19 18.500H5zM5.500 20h3v1.500h-3zM15.500 20h3v1.500h-3z',
  shelter: 'M12 4L1.500 20.500h21zM12 11.500l4.500 9h-9z',
  table: 'M2.500 7h19v3.500h-19zM4.500 12h3v8.500h-3zM16.500 12h3v8.500h-3z',
  cart: `M2.500 7h13L22 4.500V7.500L15.500 11v3h-13z${wheel(9, 17.300, 3)}`,
  truck: `M1.500 6h12.500v9.500H1.500zM15 8.500h4L22.500 12v3.500H15z${wheel(6, 17.800, 2.600)}${wheel(18, 17.800, 2.600)}`,
  trailer: `M2 7h16.500v7H2zM18.500 11.500H23V14h-4.500z${wheel(7, 17.300, 2.600)}${wheel(13.500, 17.300, 2.600)}`,
  pig: 'M3 8.500l1.800 1A6.500 5 0 0 1 10 7.500h4.500l3-2 .3 2.600a4 4 0 0 1 1.700 2.400H22v4h-2.700a6 6 0 0 1-2.300 2.300V20h-2.600v-2.300H9.800V20H7.200v-3.200A5.500 5 0 0 1 4 11.500L2.200 10z',
  chicken: 'M4 7l3.500-1.200A3 3 0 0 1 13 6.500c0 2.500 1.500 3.500 4 3.500 1.500 0 2.500-1 3.500-3 1.500 6-1 10.500-6 11.300V21h-1.700v-2.600h-1.600V21H9.500v-3C6.500 16.500 6 13 6.500 9z',
  sheep: 'M6 6a4 4 0 0 1 6-2a4 4 0 0 1 6 2a3.600 3.600 0 0 1 1 6.500a3.600 3.600 0 0 1-4 4V21h-2.300v-4h-3.400v4H7v-4.500a3.600 3.600 0 0 1-2-4A3.600 3.600 0 0 1 6 6z',
  wolf: 'M3 2.500l5.500 4h7l5.500-4 .8 9L18 16.500 14 21.500h-4L6 16.500 2.200 11.500z',
  horse: 'M6.500 3C1.500 10 3 21 12 21S22.500 10 17.500 3l-4 1.500C17.500 10.500 16 17 12 17S6.500 10.500 10.500 4.500z',
}).map(([k, d]) => [k, new Path2D(d)]));

// The ground, in squares of 64 by 64 dots that are kept. One dot is a quarter of a metre to 4 metres, as the zoom needs.
const DOTS = 64, KEEP = 500, tiles = new Map();
function growTile(m, i, j) {
  const c = document.createElement('canvas'); c.width = c.height = DOTS;
  const g = c.getContext('2d'), img = g.createImageData(DOTS, DOTS), size = DOTS * m;
  for (let y = 0, n = 0; y < DOTS; y++) for (let x = 0; x < DOTS; x++, n += 4) {
    const f = woods((i * size) + (x + 0.5) * m, (j * size) + (y + 0.5) * m), col = f < 0.15 ? GRASS : f < 0.6 ? THIN : THICK;
    img.data[n] = col[0]; img.data[n + 1] = col[1]; img.data[n + 2] = col[2]; img.data[n + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
/** Draws the ground within `reach` metres of a place, new squares for at most `ms` milliseconds. Gives false when some are still missing. */
function ground(g, cx, cz, hw, hh, scale, ms, m = [0.25, 0.5, 1, 2, 4].find(m => m * scale >= 0.75) ?? 4) {
  const size = DOTS * m, end = performance.now() + ms; let all = true;
  for (let i = Math.floor((cx - hw) / size); i <= Math.floor((cx + hw) / size); i++) for (let j = Math.floor((cz - hh) / size); j <= Math.floor((cz + hh) / size); j++) {
    const key = m + ',' + i + ',' + j; let t = tiles.get(key);
    if (!t) { if (performance.now() > end) { all = false; continue; } t = growTile(m, i, j); } else tiles.delete(key);
    tiles.set(key, t);      // the last used are at the end
    g.drawImage(t, i * size, j * size, size + 0.6 / scale, size + 0.6 / scale);
  }
  if (tiles.size > KEEP) for (const key of tiles.keys()) { if (tiles.size <= KEEP) break; tiles.delete(key); }
  return all;
}
// Every standing tree, from above. Close by they are drawn as circles; further out, and on the mini-map, from pictures that are kept.
const PINE = '#4f7447', LEAFY = '#7f9a45', EDGE = 'rgba(43, 33, 20, 0.38)', CLOSE = 1.3, shapes = new Map(), pictures = new Map();
watchGroves(s => { if (!s) { shapes.clear(); pictures.clear(); return; } const key = s.join(); shapes.delete(key); for (const [k, p] of pictures) if (s[0] >= p.i * p.n && s[0] < (p.i + 1) * p.n && s[1] >= p.j * p.n && s[1] < (p.j + 1) * p.n) pictures.delete(k); });
function shapeOf(i, j) {
  const key = i + ',' + j; let s = shapes.get(key); if (s) return s;
  const { pines, leafy } = groveAt(i, j), path = list => { const p = new Path2D(); for (let n = 0; n < list.length; n += 3) { const r = list[n + 2] * 0.92; p.moveTo(list[n] + r, list[n + 1]); p.arc(list[n], list[n + 1], r, 0, 7); } return p; };
  shapes.set(key, s = { pines: path(pines), leafy: path(leafy) }); if (shapes.size > 1200) shapes.delete(shapes.keys().next().value); return s;
}
function plant(g, i, j, line) { const { pines, leafy } = shapeOf(i, j); g.fillStyle = LEAFY; g.fill(leafy); g.fillStyle = PINE; g.fill(pines); if (line) { g.strokeStyle = EDGE; g.lineWidth = line; g.stroke(leafy); g.stroke(pines); } }
/** A picture of n by n squares with so many dots a metre, or null when working it out would take longer than there is time. */
function pictureOf(i, j, n, dots, end) {
  const key = [n, dots, i, j].join(); let p = pictures.get(key); if (p) { pictures.delete(key); pictures.set(key, p); return p; }
  for (let a = -1; a <= n; a++) for (let b = -1; b <= n; b++) if (!hasGrove(i * n + a, j * n + b)) { if (performance.now() > end) return null; groveAt(i * n + a, j * n + b); }
  const c = document.createElement('canvas'); c.width = c.height = n * SQUARE * dots; const g = c.getContext('2d'); g.fillStyle = `rgb(${GRASS})`; g.fillRect(0, 0, c.width, c.height); g.scale(dots, dots);
  for (let a = -1; a <= n; a++) for (let b = -1; b <= n; b++) { g.save(); g.translate(a * SQUARE, b * SQUARE); plant(g, i * n + a, j * n + b, dots >= 2 ? 0.35 : 0); g.restore(); }
  pictures.set(key, p = { c, n, i, j }); if (pictures.size > 260) pictures.delete(pictures.keys().next().value); return p;
}
/** Draws the ground with all trees on it. Where they aren't worked out yet the forest is only a colour. Gives false when some are still missing. */
function trees(g, cx, cz, hw, hh, scale, ms, kept) {
  const end = performance.now() + ms, drawn = kept || scale < CLOSE, n = !drawn || scale >= CLOSE || kept ? 1 : scale >= 0.6 ? 2 : 4, dots = kept ? 3 : scale >= 0.6 ? 2 : 1, size = n * SQUARE, list = []; let all = true;
  for (let i = Math.floor((cx - hw) / size); i <= Math.floor((cx + hw) / size); i++) for (let j = Math.floor((cz - hh) / size); j <= Math.floor((cz + hh) / size); j++) {
    if (drawn) { const p = pictureOf(i, j, n, dots, end); if (p) list.push([i, j, p]); else all = false; } else if (hasGrove(i, j) || performance.now() < end) { groveAt(i, j); list.push([i, j]); } else all = false;
  }
  if (!all) ground(g, cx, cz, hw, hh, scale, 4, 4);
  for (const [i, j, p] of list) if (p) g.drawImage(p.c, i * size, j * size, size + 0.4 / scale, size + 0.4 / scale); else { g.fillStyle = `rgb(${GRASS})`; g.fillRect(i * size, j * size, size + 0.4 / scale, size + 0.4 / scale); }
  if (!drawn) for (const [i, j] of list) { g.save(); g.translate(i * SQUARE, j * SQUARE); plant(g, i, j, scale > 2 ? 0.3 : 0); g.restore(); }
  return all;
}
/** The way into a mine and its rock, seen from above with the front towards +z. */
export function drawMine(g) { g.fillStyle = INK; g.fillRect(-1, 1, 1, 1); g.fillStyle = CREAM; g.beginPath(); g.arc(1.05, 1.05, 0.5, 0, 7); g.fill(); }
const box = (g, x, z, turn, x0, z0, wide, long, fill) => { g.save(); g.translate(x, z); g.rotate(-turn); g.fillStyle = fill; g.fillRect(x0, z0, wide, long); g.restore(); };
function arrow(g, x, y, turn, r) {
  g.save(); g.translate(x, y); g.rotate(turn); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.85); g.lineTo(0, r * 0.42); g.lineTo(-r * 0.72, r * 0.85); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = r * 0.5; g.strokeStyle = CREAM; g.stroke(); g.fillStyle = RED; g.fill(); g.restore();
}
function badge(g, x, y, r, mark) {
  g.globalAlpha = mark.ready ? 1 : 0.55; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = mark.color; g.fill(); g.lineWidth = Math.max(1.5, r * 0.16); g.strokeStyle = CREAM; g.stroke();
  const s = r * 1.3 / 24; g.save(); g.translate(x - 12 * s, y - 12 * s); g.scale(s, s); g.fillStyle = CREAM; g.fill(ICONS[mark.icon], 'evenodd'); g.restore(); g.globalAlpha = 1;
}
const fit = (c, w, h) => { const d = Math.min(2, devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } return d; };

/** Joins marks that are closer together than a distance: [{ x, y, names }]. */
function huddles(list, near) {
  const out = []; for (const p of list) { const q = out.find(q => Math.hypot(q.x - p.x, q.y - p.y) < near); if (q) q.names.push(...p.names); else out.push(p); } return out;
}

/** Rooms that share a side count as one house, once they have a wall or a roof. Foundations alone are drawn, but get no mark. */
function homes(list) {
  const bases = new Map(list.filter(p => p.type === 'base').map(p => [p.x + ',' + p.z, p])), walled = new Set(list.filter(p => !['base', 'low', 'fence', 'wicket'].includes(p.type)).flatMap(p => [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => (p.x + a) + ',' + (p.z + b))))), found = [];
  while (bases.size) {
    const [key, first] = bases.entries().next().value, group = [], next = [first]; bases.delete(key);
    while (next.length) { const p = next.pop(); group.push(p); for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) { const k = (p.x + a) + ',' + (p.z + b), q = bases.get(k); if (q) { bases.delete(k); next.push(q); } } }
    if (group.some(p => walled.has(p.x + ',' + p.z))) found.push({ tiles: group, x: group.reduce((s, p) => s + p.x, 0) / group.length, z: group.reduce((s, p) => s + p.z, 0) / group.length });
  }
  return found;
}

/** Lets the mouse and the fingers move and zoom a map, which gets `held`: the fingers on it. moved(): called when it was dragged. */
export function listen(map) {
  let travel = 0; const { canvas } = map, held = new Map(), at = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  canvas.addEventListener('wheel', e => { e.preventDefault(); map.zoom(Math.exp(-Math.sign(e.deltaY) * 0.18), ...at(e)); }, { passive: false });
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); held.set(e.pointerId, at(e)); travel = 0; if (!map.plan) map.tell(); });
  canvas.addEventListener('pointermove', e => {
    const before = held.get(e.pointerId), now = at(e); if (e.pointerType === 'mouse') { map.over = now; if (map.plan) map.changed = true; } if (!before) return;
    travel += Math.hypot(now[0] - before[0], now[1] - before[1]); const other = [...held].find(([id]) => id !== e.pointerId)?.[1];
    if (other) {      // two fingers: what is between them stays between them
      const mid = p => [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2], gap = p => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1])), a = mid(before), b = mid(now);
      map.x -= (b[0] - a[0]) / map.scale; map.z -= (b[1] - a[1]) / map.scale; map.zoom(gap(now) / gap(before), ...b);
    } else { map.x -= (now[0] - before[0]) / map.scale; map.z -= (now[1] - before[1]) / map.scale; }
    held.set(e.pointerId, now); map.changed = true; map.moved?.();
  });
  canvas.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && !e.button && held.has(e.pointerId) && travel < 6 && map.plan) { map.over = at(e); map.place(); } });
  for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(end, e => held.delete(e.pointerId));
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (e.button === 2) map.back(); });
  map.held = held;
}

/** builds: what can be placed on the map, plans like those of the build menu, with blockers(): what is in the way after a check. why(cells): why ground can't be built on, or null.
 *  lists: the game's own lists. me(): { x, z, facing, yaw, riding, own }, own: the vehicle or horse that the player is on. */
export class GameMap {
  constructor({ lists, me, small, big, onClose, builds, why, coarse }) {
    Object.assign(this, { builds, why, coarse, plan: null, quarters: 0, over: null, spot: null, said: null,
      lists, me, small, big, canvas: big.querySelector('canvas'), open: false, scale: 2.4, x: 0, z: 0, last: 0, was: '', near: 1, marksAt: -1 });
    listen(this);
    big.querySelector('.in').addEventListener('click', () => this.zoom(1.5)); big.querySelector('.out').addEventListener('click', () => this.zoom(1 / 1.5));
    big.querySelector('.me').addEventListener('click', () => this.centre()); big.querySelector('.close').addEventListener('click', onClose);
    big.querySelector('.build').addEventListener('click', () => this.toggle());
    big.querySelector('.turn').addEventListener('click', () => this.turn()); big.querySelector('.place').addEventListener('click', () => this.place()); big.querySelector('.cancel').addEventListener('click', () => this.back());
    this.page(builds);
    for (const b of big.querySelectorAll('button')) b.addEventListener('mousedown', e => e.preventDefault());      // the keys stay with the map
  }
  /** Fills the build menu. A plan with plans of its own opens those. */
  page(plans, title = 'Build on the map') {
    this.shown = plans; const list = this.big.querySelector('.plans'); list.querySelector('h3').textContent = title; list.classList.toggle('few', plans.length < 6); for (const b of list.querySelectorAll('button')) b.remove();
    list.append(...plans.map((b, i) => {
      const row = document.createElement('button'), key = document.createElement('b'), text = document.createElement('span'), needs = document.createElement('small'); row.type = 'button';
      key.textContent = (i + 1) % 10; key.className = 'keys'; text.textContent = b.name; needs.textContent = b.needs; text.append(needs); row.append(key, text); row.addEventListener('mousedown', e => e.preventDefault()); row.addEventListener('click', () => this.pick(b)); return row;
    }));
  }
  centre() { const { x, z } = this.me(); this.x = x; this.z = z; this.changed = true; }
  zoom(by, x = 0, y = 0) {
    const to = Math.min(24, Math.max(0.3, this.scale * by));
    this.x += x / this.scale - x / to; this.z += y / this.scale - y / to; this.scale = to; this.changed = true;
  }
  show() { this.open = true; this.big.classList.remove('off'); this.marksAt = -1; this.tell(); this.centre(); this.draw(0, { x: 0, y: 0 }); }
  hide() { this.asking = false; this.page(this.builds); this.menu(false); this.start(null); this.open = false; this.held.clear(); this.big.classList.add('off'); }

  // ---------- building from the map ----------
  /** One of the rows: something to place, or a list of them. */
  pick(b) { if (this.asking) this.answer(b); else if (b.plans) this.page(b.plans, b.name); else this.start(b); }
  toggle() { if (this.asking) return this.answer(null); if (!this.plan) this.page(this.builds); this.menu(!this.listed); }
  menu(on) { if (on && !this.asking) this.start(null); this.listed = on; this.big.querySelector('.plans').hidden = !on; this.big.querySelector('.build').classList.toggle('on', on); }
  /** plan: what will be placed, or null to stop. With a mouse it hangs on the cursor, on a phone it stays in the middle and the map moves below it. */
  start(plan) {
    if (plan) { this.menu(false); const least = plan.zoom ?? 7; if (this.scale < least) this.zoom(least / this.scale); }
    this.plan = plan; this.spot = null; this.checked = ''; this.changed = true; this.tell(); this.big.classList.toggle('placing', !!plan);
  }
  turn() { if (this.asking) return; this.quarters = (this.quarters + 1) % 4; this.changed = true; }
  /** One step back: from placing to the menu, from the menu to the map. Gives whether there was one. */
  back() { if (this.asking) { this.answer(null); return true; } if (this.plan) { this.menu(true); return true; } if (this.listed) { if (this.shown !== this.builds) this.page(this.builds); else this.menu(false); return true; } return false; }
  key(code) {
    if (code === 'KeyB') this.toggle();
    else if (code === 'KeyR' && this.plan) this.turn();
    else if (this.listed && /^Digit\d$/.test(code) && this.shown[(+code[5] + 9) % 10]) this.pick(this.shown[(+code[5] + 9) % 10]);
  }
  /** Works out where it would stand. The same place isn't asked about twice. */
  aim() {
    if (this.asking) return this.spot; const { plan } = this, [ox, oy] = this.coarse || !this.over ? [0, 0] : this.over, f = toGrid(this.x + ox / this.scale, this.z + oy / this.scale, this.quarters * Math.PI / 2, plan.size, plan.ahead, plan.cell), key = [f.x, f.z, f.turn].join();
    if (key !== this.checked) { this.checked = key; const problem = plan.check(f.x, f.z, f.turn), block = problem ? [...plan.blockers()] : []; this.spot = { ...f, problem: problem ?? this.why(f.cells, plan), block }; this.tell(); }
    return this.spot;
  }
  place() {
    if (!this.plan || this.asking) return; const { x, z, turn, problem } = this.aim(); if (problem) return;
    const ask = this.plan.ask?.(x, z, turn); if (!ask) return this.lay(); this.asking = true; this.page(ask.options, ask.title); this.menu(true); this.tell();
  }
  /** What was picked of the options that a plan asks about before it is placed, or null to go on placing. */
  answer(option) { this.asking = false; this.menu(false); this.page(this.builds); if (option) this.lay(option); else { this.checked = ''; this.changed = true; this.tell(); } }
  lay(option) {
    const { x, z, turn } = this.spot, { name, needs } = this.plan; const said = this.plan.place(x, z, turn, option); this.start(null); this.page(this.builds); this.marksAt = -1; this.tell(typeof said === 'string' ? said : `${name} placed. Bring ${needs} there`);
  }
  /** The line at the bottom. note: said once, instead of the keys. */
  tell(note) {
    const p = this.plan, no = p && this.spot?.problem, hint = this.big.querySelector('.hint'), html = note ? `<span>${note}</span>` : this.asking ? (this.coarse ? '' : '<b>1</b> <b>2</b> Choose <b>Right click</b> Back') : p ? (no ? `<span>${no}</span>` : this.coarse ? `<span>${p.name}: move the map below it</span>` : '<b>Click</b> Place it here') + (this.coarse ? '' : ' <b>R</b> Turn <b>Right click</b> Cancel') : this.coarse ? '' : '<b>Drag</b> Move <b>Scroll</b> Zoom <b>B</b> Build <b>M</b> Close';
    if (html !== this.said) { this.said = html; hint.innerHTML = html; hint.hidden = !html; }
    this.big.querySelector('.place').disabled = !!no; this.big.classList.toggle('placing', !!p && !this.asking);
  }
  /** What is being placed: the yard, the building in it, the sides where goods come in and go out, and what is in the way. */
  drawPlan(g, k) {
    const { x, z, turn, problem, block } = this.aim(), [wide, deep] = this.plan.size; g.save(); g.translate(x, z); g.rotate(-turn);
    g.globalAlpha = 0.5; g.fillStyle = problem ? '#ff5a48' : '#7cc8ff'; g.fillRect(-wide / 2, -deep / 2, wide, deep); g.globalAlpha = 0.75; if (this.plan.sides) for (const x of [-3, -1, 1]) g.fillRect(x, -1, 2, 2); g.globalAlpha = 1;
    g.lineWidth = 2.5 / k; g.strokeStyle = CREAM; g.strokeRect(-wide / 2, -deep / 2, wide, deep); this.plan.draw?.(g); if (this.plan.door) { const [a, b] = this.plan.door; g.fillStyle = RED; g.fillRect(a - 0.5, b - 0.15, 1, 0.3); } g.restore();
    for (const o of block) { g.beginPath(); g.arc(o.x, o.z, Math.max(0.9, 3 / k), 0, 7); g.fillStyle = RED; g.fill(); g.lineWidth = 1.5 / k; g.strokeStyle = CREAM; g.stroke(); }
  }

  /** Everything that gets a mark, the most important first. */
  marks() {
    if (performance.now() - this.marksAt < 400 && this.marksAt >= 0) return this.found;
    this.marksAt = performance.now();
    const { markets, halls, factories, houses, mines, furnaces, sawmills, wells, troughs, fires, shelters, tables, trucks, trailers, carts, horses, foals, sheep, chickens, pigs, mineNames, silos, bunkers, power, tower, wolves, warehouses, garages, barns } = this.lists, out = [];
    const add = (kit, icon, name, color = BUILT, far = false) => { for (const it of kit.list) out.push({ it, x: it.x, z: it.z, icon, color, far, name: typeof name === 'string' ? name : name(it), ready: kit.done?.(it) ?? true }); };
    add(tower, 'tower', t => tower.done(t) ? 'Monument' : `Monument, stage ${t.stage + 1} of 3`, RED, true); add(markets, 'market', 'Market', BUILT, true); for (const h of halls.list) out.push({ it: h, x: h.x, z: h.z, icon: 'factory', color: BUILT, far: !h.plan.unit, name: h.plan.name, ready: halls.done(h) }); add(factories, 'factory', 'Factory', BUILT, true);
    for (const w of warehouses.list) out.push({ it: w, x: w.x, z: w.z, icon: 'factory', color: BUILT, far: true, name: 'Warehouse', ready: warehouses.ready(w) });
    for (const g of garages.list) out.push({ it: g, x: g.x, z: g.z, icon: 'factory', color: BUILT, far: true, name: garages.nameOf(g), ready: garages.ready(g) });
    for (const b of barns.list) out.push({ it: b, x: b.x, z: b.z, icon: b.kind === 'greenhouse' ? 'house' : b.kind === 'coop' ? 'chicken' : 'sheep', color: b.kind === 'greenhouse' ? '#4f9a6a' : BUILT, far: true, name: barns.nameOf(b), ready: barns.ready(b) });
    for (const h of homes(warehouses.list.length + garages.list.length + barns.list.length ? houses.list.filter(p => !barns.list.some(b => barns.over(b, p, 0.1)) && !warehouses.over(p) && !garages.list.some(g => garages.over(g, p, 0.1))) : houses.list)) out.push({ ...h, icon: 'house', color: HOME, far: true, name: h.tiles.map(p => houses.homeAt(p.x, p.z)).filter(o => o?.hires).sort((a, b) => b.hires - a.hires)[0]?.name ?? 'House', ready: true });
    add(mines, 'mine', m => mineNames[m.kind].name); add(bunkers, 'bunker', b => b.n ? `${b.pile ? 'Heap' : 'Bunker'}, ${b.n} ${massOf(b.kind)}` : 'Bunker'); add(silos, 'silo', s => s.n ? `Silo, ${s.n} ${massOf(s.kind)}` : 'Silo');
    for (const [kit, icon] of [[trucks, 'truck'], [trailers, 'trailer'], [carts, 'cart']]) add(kit, icon, c => kit.nameOf(c).replace(/^./, s => s.toUpperCase()), WHEELS, icon !== 'trailer');
    const dry = (kit, name) => s => { const n = typeof name === 'string' ? name : name(s); return thirsty(kit, s) ? `${n.split(',')[0]}, thirsty` : starving(kit, s) ? `${n}, hungry` : n; };
    add({ list: wolves.friends }, 'wolf', s => s.comes ? 'Your wolf' : 'Your wolf, on guard', WHEELS, true); add(horses, 'horse', dry(horses, 'Horse'), WHEELS, true); add(foals, 'horse', dry(foals, 'Foal'), WHEELS); add(sheep, 'sheep', dry(sheep, s => sheep.young(s) ? 'Lamb' : sheep.ready(s) ? 'Sheep, wool ready' : s.hungry ? 'Sheep, hungry' : 'Sheep'), WHEELS); add(chickens, 'chicken', dry(chickens, c => chickens.young(c) ? 'Chick' : c.hungry ? 'Chicken, hungry' : 'Chicken'), WHEELS); add(pigs, 'pig', dry(pigs, p => pigs.young(p) ? 'Piglet' : pigs.grownUp(p) ? 'Pig, full size' : p.hungry ? 'Pig, hungry' : 'Pig'), WHEELS);
    add(furnaces, 'furnace', 'Furnace'); add({ list: power.list.filter(o => o.plan.burns), done: o => power.done(o) }, 'power', o => power.done(o) ? `${o.plan.name}, ${o.fuel} ${o.plan.liquid ? 'L' : o.plan.burns}` : o.plan.name); add({ list: power.list.filter(o => o.plan.pumps), done: o => power.done(o) }, 'factory', o => power.done(o) ? `Oil pump, ${o.oil * LITRES} L` : 'Oil pump'); add({ list: power.list.filter(o => o.plan.serves), done: o => power.done(o) }, 'pumps', o => power.done(o) ? `Gas station, ${Math.round(o.fuel).toLocaleString('en-US')} L` : 'Gas station', undefined, true); add(sawmills, 'saw', 'Sawmill'); add(wells, 'well', 'Well'); add(troughs, 'trough', t => troughs.done(t) ? troughs.text(t) : t.plan.name); add(shelters, 'shelter', 'Shelter'); add(fires, 'fire', 'Campfire'); add(tables, 'table', 'Crafting table');
    return this.found = out;
  }
  /** What has a real size on the ground, in metres. */
  plans(g, x, z, reach) {
    const { houses, halls, markets, mines, trucks, trailers, carts, belts, silos, bunkers, fields, power, tower } = this.lists, close = (it, more) => Math.abs(it.x - x) < reach + more && Math.abs(it.z - z) < reach + more;
    for (const t of tower.list) if (close(t, 20)) { box(g, t.x, t.z, t.turn, -8, 6, 16, 12, '#cdb98a'); box(g, t.x, t.z, t.turn, -4, -4, 8, 8, RED); }
    for (const f of fields.list) if (close(f, 1)) { g.fillStyle = fields.sown(f) ? fields.ripe(f) ? CROPS[f.crop].map : '#9aa84a' : '#8a6040'; g.fillRect(f.x - 0.52, f.z - 0.52, 1.04, 1.04); }
    for (const h of halls.list) if (!h.plan.unit && close(h, 20)) { const { site, L, R, B, F } = h.plan; box(g, h.x, h.z, h.turn, -site.wide / 2, -site.deep / 2, site.wide, site.deep, '#b5a98d'); box(g, h.x, h.z, h.turn, L, B, R - L, F - B, h.plan.name === 'Wood factory' ? '#5a6b3a' : '#97402c'); }
    for (const [type, fill] of [['base', '#a98d62'], ['roof', '#7d4a33']]) { g.fillStyle = fill; for (const p of houses.list) if (p.type === type && close(p, 2)) g.fillRect(p.x - 1.02, p.z - 1.02, 2.04, 2.04); }
    g.strokeStyle = '#6b4c33'; g.lineWidth = 0.3; for (const p of houses.list) if (['fence', 'wicket', 'low'].includes(p.type) && !p.level && !(p.type === 'wicket' && p.open) && close(p, 2)) { const [a, b] = p.x % 2 ? [1, 0] : [0, 1]; g.beginPath(); g.moveTo(p.x - a, p.z - b); g.lineTo(p.x + a, p.z + b); g.stroke(); }
    for (const m of markets.list) if (close(m, 20)) { const y = markets.yard(m); box(g, y.x, y.z, y.turn, -YARD.wide / 2, -YARD.deep / 2, YARD.wide, YARD.deep, '#cdb98a'); box(g, m.x, m.z, m.turn, -2, -1, 4, 2, RED); }
    for (const h of halls.list) if (h.plan.unit && close(h, 5)) { for (const x of [-3, 1]) box(g, h.x, h.z, h.turn, x, h.plan.pad.z - h.plan.pad.hl, 2, h.plan.pad.hl * 2, '#cdb98a'); box(g, h.x, h.z, h.turn, -0.9, -0.9, 1.8, 1.8, '#97402c'); if (h.crude !== undefined) box(g, h.x, h.z, h.turn, -0.7, -2.7, 1.5, 1.5, '#2c7486'); if (h.goods) { for (const [x, z, color] of [[-1.5, 1.4, '#e2a72e'], [-0.44, 1.4, '#3a3742'], [0.64, 1.4, '#f0e04a']]) box(g, h.x, h.z, h.turn, x, z, 1, 1, color); } }
    for (const o of power.list) if (o.plan.pumps && close(o, 6)) { g.save(); g.translate(o.x, o.z); g.rotate(-o.turn); drawPump(g); g.restore(); }
    for (const o of power.list) if (o.plan.serves && close(o, 10)) { g.save(); g.translate(o.x, o.z); g.rotate(-o.turn); drawStation(g); g.restore(); }
    for (const o of power.list) if (o.plan.burns && close(o, 2)) box(g, o.x, o.z, o.turn, -0.9, -0.55, 1.8, 1.1, o.plan.liquid ? '#c98f2c' : '#2c7486');
    g.lineWidth = 0.22; for (const { a, b, kind } of power.wires) if (close(a, 10)) { g.strokeStyle = kind === 'cable' ? '#2f3036' : '#c46a3c'; g.beginPath(); g.moveTo(a.x, a.z); g.lineTo(b.x, b.z); g.stroke(); }
    g.fillStyle = '#5b3f2a'; for (const o of power.list) if (!o.plan.base && close(o, 1)) { g.beginPath(); g.arc(o.x, o.z, 0.35, 0, 7); g.fill(); }
    for (const m of mines.list) if (close(m, 3)) this.mine(g, m, mines.done(m));
    g.lineWidth = 0.9; g.strokeStyle = '#4d5a66'; for (const b of belts.list) if (close(b, b.long)) { g.beginPath(); for (const [px, pz] of belts.line(b)) g.lineTo(px, pz); g.stroke(); } for (const b of bunkers.list) if (b.pile && close(b, 4)) { const w = bunkers.wide(b) * 0.8; box(g, b.x, b.z, b.turn, -w, -w, w * 2, w * 2, '#8a7f70'); } else if (close(b, 4)) box(g, b.x, b.z, b.turn, -1.95, -1.95, 3.9, 3.9, '#a39c8a'); for (const s of silos.list) if (s.long) { if (close(s, 8)) { g.save(); g.translate(s.x, s.z); g.rotate(-s.turn); drawSilo(g); g.restore(); } } else if (close(s, 4)) box(g, s.x, s.z, s.turn, -1.9, -1.9, 3.8, 3.8, '#1c6a82');
    for (const kit of [trucks, trailers]) for (const t of kit.list) if (close(t, 8)) { const { mid = 0, hw = 1, hl = 1.6 } = t.model; box(g, t.x, t.z, t.turn, -hw, mid - hl, 2 * hw, 2 * hl, WHEELS); }
    for (const c of carts.list) if (close(c, 3)) box(g, c.x, c.z, c.turn, -0.6, -0.8, 1.2, 1.6, WHEELS);
  }

  /** The 4 by 4 squares that a mine takes, with the rock in front and, dark, the square where it is entered and where a conveyor starts. */
  mine(g, m, done) {
    g.save(); g.translate(m.x, m.z); g.rotate(-m.turn); g.globalAlpha = done ? 1 : 0.55; g.fillStyle = ROCKS[m.kind]; g.fillRect(-2, -2, 4, 4);
    g.globalAlpha = 1; drawMine(g);
    g.strokeStyle = 'rgba(43, 33, 20, 0.45)'; g.lineWidth = 0.05; g.beginPath(); for (const a of [-1, 0, 1]) { g.moveTo(a, -2); g.lineTo(a, 2); g.moveTo(-2, a); g.lineTo(2, a); } g.stroke();
    g.strokeStyle = INK; g.lineWidth = 0.12; g.strokeRect(-1.94, -1.94, 3.88, 3.88); g.restore();
  }
  /** The squares of the grid on the ground, 1 by 1 metre. */
  squares(g, W, H, k) {
    const l = this.x - W / 2 / k, r = l + W / k, t = this.z - H / 2 / k, b = t + H / k; g.beginPath(); for (let x = Math.ceil(l); x <= r; x++) { g.moveTo(x, t); g.lineTo(x, b); } for (let z = Math.ceil(t); z <= b; z++) { g.moveTo(l, z); g.lineTo(r, z); }
    g.strokeStyle = 'rgba(43, 33, 20, 0.16)'; g.lineWidth = 1 / k; g.stroke();
  }

  /** The round map in the corner: ahead is up. Drawn again only when something moved, at most 30 times a second. */
  mini(dt) {
    const el = this.small, now = performance.now(), me = this.me(); if (el.hidden) return;
    this.near += ((me.riding ? 1 : 0) - this.near) * Math.min(1, dt * 3); if (now - this.last < 30) return;
    const key = [me.x.toFixed(1), me.z.toFixed(1), me.yaw.toFixed(2), me.facing.toFixed(1), this.near.toFixed(2)].join(); if (key === this.was && now - this.last < 500) return;
    this.was = key; this.last = now;
    const size = el.clientWidth, d = fit(el, size, size), g = el.getContext('2d'), R = size / 2, far = 45 + 55 * this.near, k = R / far;
    g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, size, size); g.save(); g.beginPath(); g.arc(R, R, R - 1, 0, 7); g.clip(); g.fillStyle = `rgb(${GRASS})`; g.fillRect(0, 0, size, size);
    g.translate(R, R); g.rotate(me.yaw); g.scale(k, k); g.translate(-me.x, -me.z);
    if (!trees(g, me.x, me.z, far, far, k, 1.5, true)) this.was = '';
    this.plans(g, me.x, me.z, far); g.restore();
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw), r = size > 130 ? 10 : 8, rim = R - r - 5, seen = [];
    for (const m of this.marks()) {
      if (m.it && m.it === me.own) continue;
      const dx = m.it?.x ?? m.x, dz = m.it?.z ?? m.z; let x = ((dx - me.x) * c - (dz - me.z) * s) * k, y = ((dx - me.x) * s + (dz - me.z) * c) * k; const l = Math.hypot(x, y), off = l > rim;
      if (off && (!m.far || l > 800 * k)) continue; if (off) { x *= rim / l; y *= rim / l; }
      if (seen.some(q => Math.hypot(q[0] - x, q[1] - y) < r * 1.7)) continue; seen.push([x, y]);
      badge(g, R + x, R + y, off ? r * 0.8 : r, m);
    }
    arrow(g, R, R, Math.PI - me.facing + me.yaw, r);
    g.beginPath(); g.arc(R, R, R - 2, 0, 7); g.lineWidth = 4; g.strokeStyle = CREAM; g.stroke();
    // north, on the rim
    const x = R + s * (R - 9), y = R - c * (R - 9); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = CREAM; g.fill(); g.fillStyle = RED; g.font = '700 14px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', x, y + 1);
  }

  /** The big map, north up. move: the walking keys, which shift it. */
  draw(dt, move) {
    if (move.x || move.y) { const v = 700 * dt / this.scale; this.x += move.x * v; this.z -= move.y * v; this.changed = true; }
    const el = this.canvas, W = el.clientWidth, H = el.clientHeight; if (!W || !this.changed && el.width === Math.round(W * Math.min(2, devicePixelRatio || 1))) return;
    const d = fit(el, W, H), g = el.getContext('2d'), k = this.scale, me = this.me(); this.changed = false;
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = `rgb(${GRASS})`; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(k, k); g.translate(-this.x, -this.z);
    if (!trees(g, this.x, this.z, W / 2 / k, H / 2 / k, k, 10)) this.changed = true;
    if (k >= SQUARES) this.squares(g, W, H, k); this.plans(g, this.x, this.z, Math.max(W, H) / 2 / k); if (this.plan) this.drawPlan(g, k); g.restore();
    const px = x => W / 2 + (x - this.x) * k, py = z => H / 2 + (z - this.z) * k, R = 14, taken = [], free = b => !taken.some(t => t[0] < b[2] && b[0] < t[2] && t[1] < b[3] && b[1] < t[3]);
    const ax = px(me.x), ay = py(me.z), shown = []; taken.push([ax - 11, ay - 11, ax + 11, ay + 11]); if (k >= SQUARES) for (const m of this.lists.mines.list) taken.push([px(m.x - 2), py(m.z - 2), px(m.x + 2), py(m.z + 2)]);      // names stay off its squares
    // The people on it come first. Those who are close together share a mark.
    for (const { x, y, names } of this.people ? huddles(this.people.map(p => ({ x: px(p.x), y: py(p.z), names: [p.name] })), 2 * R) : []) {
      if (x < -R || y < -R || x > W + R || y > H + R) continue; taken.push([x - R, y - R, x + R, y + R]);
      shown.push([{ name: names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} more` : names.join(', '), ready: true, icon: 'person', color: PEOPLE }, x, y]);
    }
    const crowd = shown.length;
    for (const m of this.marks()) {
      if (m.it && m.it === me.own) continue; const x = px(m.x), y = py(m.z) - (m.icon === 'mine' && k >= SQUARES ? 2 * k + R + 3 : 0), b = [x - R + 2, y - R + 2, x + R - 2, y + R - 2]; if (x < -R || y < -R || x > W + R || y > H + R) continue;
      if (free(b)) { taken.push(b); shown.push([m, x, y]); badge(g, x, y, R, m); } else { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fillStyle = m.color; g.fill(); g.lineWidth = 1.5; g.strokeStyle = CREAM; g.stroke(); }
    }
    for (const [m, x, y] of shown.slice(0, crowd)) badge(g, x, y, R, m);
    g.font = '700 18px "Barlow Condensed",sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; this.names = [];
    for (const [m, x, y] of shown) {
      const name = m.ready ? m.name : m.name + ' (not finished)', w = g.measureText(name).width, spot = [[x + R + 5, y], [x - R - 5 - w, y], [x - w / 2, y + R + 12], [x - w / 2, y - R - 12]].find(([a, b]) => free([a - 2, b - 10, a + w + 2, b + 10]) && (m.icon !== 'person' || a > 2 && a + w < W - 2)); if (!spot) continue;
      taken.push([spot[0] - 2, spot[1] - 10, spot[0] + w + 2, spot[1] + 10]); g.lineWidth = 4; g.strokeStyle = CREAM; g.strokeText(name, ...spot); g.fillStyle = INK; g.fillText(name, ...spot); this.names.push(name);
    }
    if (this.plan) {      // which side is which: where goods go in and out, or where the door is
      const { x, z, turn } = this.spot, { size, door, sides, labels } = this.plan, d = size[0] / 2 - 1, c = Math.cos(turn), s = Math.sin(turn); g.textAlign = 'center';
      for (const [a, b, text] of labels ?? (sides ? [[-d, 0, 'In'], [d, 0, 'Out']] : door ? [[door[0], door[1] + Math.sign(door[1]) * (14 + 12 * Math.abs(s)) / k, 'Door']] : [])) { const at = [px(x + c * a + s * b), py(z - s * a + c * b)]; g.lineWidth = 4; g.strokeStyle = CREAM; g.strokeText(text, ...at); g.fillStyle = INK; g.fillText(text, ...at); }
    }
    arrow(g, ax, ay, Math.PI - me.facing, 13);
    // how long a distance is
    const long = [10, 20, 50, 100, 200, 500, 1000, 2000].find(n => n * k > 70) ?? 5000, bar = this.big.querySelector('.scale'); bar.firstElementChild.style.width = long * k + 'px'; bar.lastElementChild.textContent = long < 1000 ? long + ' m' : long / 1000 + ' km';
  }
}
