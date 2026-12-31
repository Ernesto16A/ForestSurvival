// Restaurants: a hall of house parts, see DINER in houses.js, with a stove at the back wall, a counter in front of it and tables that the player adds. A worker who has a seat goes there for their meals instead of eating at home.
// Food lies on the marked place by the back door or anywhere else in the hall. A cook turns raw food into plates, two from every piece, which stand ready on the counter. What the workers do is in workers.js and jobs.js.
import * as THREE from 'three';
import { allNear, groundAt, setPlaced } from './world.js';
import { DINER } from './houses.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';
import { inCrate, unpacked } from './items.js';

/** What is built in a restaurant, and what it takes. */
export const FITTINGS = { kitchen: { name: 'Kitchen', cost: { stone: 10, plank: 6, iron: 4 } }, table: { name: 'Restaurant table', cost: { plank: 4, stick: 4 } } };
/** What the cook makes of raw food, OF: how many plates one piece gives, SEATS: how many sit at a table, FAR: how far a home may be, in metres, PLATES: how many stand on the counter at most. */
export const RAW = { meat: 'cooked', egg: 'friedegg', potato: 'baked' }, OF = 2, SEATS = 4, FAR = 150, PLATES = 24;
const MEAL = { berries: 4, carrot: 2, baked: 1, friedegg: 1, cooked: 1 };      // the same as in workers.js
const KINDS = ['stone', 'plank', 'stick', 'iron'], paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), STONE = ['#a39e93', '#948f85'].map(paint), WOOD = ['#a8743f', '#96683a'].map(paint), LEG = paint('#b98a58'), IRON = paint('#4a4f55'), PLATE = paint('#f1ede2'), FOOD = paint('#8a4a24'), HOT = new THREE.MeshBasicMaterial({ color: '#d9541e', toneMapped: false }), YELLOW = paint('#e0b93a');
const box = (w, h, l, x, y, z) => new THREE.BoxGeometry(w, h, l).translate(x, y, z), BACK = -4.5, HIGH = 0.92, FRONT = -1.5, COUNTER = [-2.9, 0.9];      // BACK: the middle of the stove, seen from the middle of the hall. FRONT: that of the counter, COUNTER: from where to where it goes, HIGH: its top
/** Where the plates stand, the closest to the front first. */
const PLACES = [0, 1, 2].flatMap(j => Array.from({ length: 8 }, (_, i) => [0.7 - i * 0.26, HIGH, FRONT + 0.2 - j * 0.22]));
/** One shape for every piece: the stones are the stove, the planks the counter, the iron the plate on top, the pipe and the pan. */
const PARTS = {
  kitchen: {
    stone: [0, 1].flatMap(j => [0, 1, 2, 3, 4].map(i => [box(0.31, 0.4, 0.76, -2.68 + i * 0.32, 0.2 + j * 0.41, BACK), STONE[(i + j) % 2]])),
    plank: [...[0, 1, 2, 3].map(i => [box(0.91, 0.8, 0.62, -2.42 + i * 0.93, 0.42, FRONT), WOOD[i % 2]]), [box(3.8, 0.06, 0.38, -1, HIGH - 0.03, FRONT - 0.19), WOOD[0]], [box(3.8, 0.06, 0.38, -1, HIGH - 0.03, FRONT + 0.19), WOOD[1]]],
    iron: [[box(1.6, 0.05, 0.8, -2.04, 0.85, BACK), IRON], [box(0.16, 1.55, 0.16, -2.7, 1.62, BACK - 0.26), IRON], [new THREE.CylinderGeometry(0.2, 0.17, 0.07, 10).translate(-2.2, 0.91, BACK + 0.12), IRON], [new THREE.CylinderGeometry(0.17, 0.17, 0.16, 10).translate(-1.62, 0.95, BACK + 0.1), IRON]], stick: [],
  },
  table: {
    plank: [[box(1.7, 0.05, 0.36, 0, 0.75, -0.18), WOOD[0]], [box(1.7, 0.05, 0.36, 0, 0.75, 0.18), WOOD[1]], [box(1.7, 0.05, 0.28, 0, 0.42, -0.68), WOOD[1]], [box(1.7, 0.05, 0.28, 0, 0.42, 0.68), WOOD[0]]],
    stick: [-0.7, 0.7].flatMap(x => [[box(0.07, 0.73, 0.07, x, 0.365, -0.22), LEG], [box(0.07, 0.73, 0.07, x, 0.365, 0.22), LEG]]).map((leg, i) => leg.concat([box(0.07, 0.4, 0.22, (i < 2 ? -0.7 : 0.7), 0.2, (i % 2 ? 0.68 : -0.68))])), stone: [], iron: [],
  },
};
const plateGeo = new THREE.CylinderGeometry(0.095, 0.07, 0.02, 10).translate(0, 0.01, 0), foodGeo = new THREE.BoxGeometry(0.09, 0.05, 0.07).translate(0, 0.045, 0);
function arrange(group, d, ghost) {
  group.clear(); const add = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); };
  for (const k of KINDS) PARTS[d.kind][k].forEach(([geo, mat, more], i) => { add(geo, mat, d[k] > i); if (more) add(more, mat, d[k] > i); });
  if (d.kind === 'kitchen' && ghost === GHOST) for (const [w, l, x, z] of [[1.8, 0.06, 1.98, -4.86], [1.8, 0.06, 1.98, -3.06], [0.06, 1.8, 1.08, -3.96], [0.06, 1.8, 2.86, -3.96]]) add(box(w, 0.012, l, x, 0.008, z), YELLOW, KINDS.every(k => d[k] >= (FITTINGS.kitchen.cost[k] ?? 0)));      // where the food goes
  fuse(group);
}
let signs = null;
/** What is written over the entrance and on the marked place. */
function words() {
  if (signs) return signs; const make = (text, w, h, wide, back, front) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = front; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = front; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${h * 0.62}px "Barlow Condensed", Impact, sans-serif`; g.fillText(text, w / 2, h * 0.54); const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; return [new THREE.PlaneGeometry(wide, wide * h / w), new THREE.MeshLambertMaterial({ map, polygonOffset: true, polygonOffsetFactor: -1 })]; };
  return signs = { over: make('RESTAURANT', 640, 128, 2.6, '#7d2f22', '#f4ead0'), food: make('FOOD', 256, 112, 0.9, '#5d646d', '#e0b93a') };
}
export function ghostTable() { const object = new THREE.Group(); let ok = null; return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, { kind: 'table' }, yes ? GHOST : BLOCKED); } } }; }
const at = (o, a, b) => { const s = Math.sin(o.turn), c = Math.cos(o.turn); return { x: o.x + c * a + s * b, z: o.z - s * a + c * b }; }, into = (o, p) => { const s = Math.sin(o.turn), c = Math.cos(o.turn), dx = p.x - o.x, dz = p.z - o.z; return [dx * c - dz * s, dx * s + dz * c]; }, apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The seats of a table: x and z from its middle, and which way they look. */
const CHAIRS = [[-0.42, -0.68, 0], [0.42, -0.68, 0], [-0.42, 0.68, Math.PI], [0.42, 0.68, Math.PI]];

export class Diners {
  /** list: kitchens and tables, by `kind`. A kitchen stands for its whole restaurant, so its place is the middle of the hall. */
  constructor(scene, { houses, items, bunkers }, saved) { Object.assign(this, { scene, houses, items, bunkers }); this.list = []; this.wait = 0; this.reset(saved); }
  reset(saved) { for (const d of this.list) this.scene.remove(d.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); this.wait = 0; }
  make({ kind, x, z, turn = 0, set, stone = 0, plank = 0, stick = 0, iron = 0, plates = 0, v }) {
    const d = { v, kind, x, z, turn, set, stone, plank, stick, iron, plates, heat: 0, open: false, taken: new Set(), group: new THREE.Group() }; d.group.position.set(x, groundAt(x, z), z); d.group.rotation.y = turn; this.draw(d); this.scene.add(d.group); return d;
  }
  draw(d) {
    arrange(d.group, d, GHOST); d.pool = null; if (!this.done(d)) return;
    if (d.kind === 'kitchen') { const { over, food } = words(), a = new THREE.Mesh(...over), b = new THREE.Mesh(...food); a.position.set(0, 2.94, 5.14); b.position.set(2, 0.016, -2.75); b.rotation.x = -Math.PI / 2; d.glow = new THREE.Mesh(box(0.5, 0.2, 0.02, -2.04, 0.42, BACK + 0.385), HOT); d.glow.visible = false; d.group.add(a, b, d.glow); }
    const spots = d.kind === 'kitchen' ? PLACES : CHAIRS.map(([x, z]) => [x, 0.775, z * 0.34]); d.pool = [[plateGeo, PLATE], [foodGeo, FOOD]].map(([g, m]) => { const p = new THREE.InstancedMesh(g, m, spots.length); p.count = 0; p.frustumCulled = false; d.group.add(p); return p; }); d.spots = spots; this.serve(d);
  }
  /** Shows the plates on the counter, or in front of those who sit at a table. */
  serve(d) {
    if (!d.pool) return; const all = d.kind === 'kitchen' ? d.spots.slice(0, d.plates) : d.spots.filter((_, i) => d.taken.has(i)), m = new THREE.Matrix4(); for (const p of d.pool) { all.forEach(([x, y, z], i) => p.setMatrixAt(i, m.makeTranslation(x, y, z))); p.count = all.length; p.instanceMatrix.needsUpdate = true; }
  }
  cost(d) { return FITTINGS[d.kind].cost; }
  done(d) { const c = this.cost(d); return Object.keys(c).every(k => d[k] >= c[k]); }
  takes(d, kind) { const c = this.cost(d); return kind in c && d[kind] < c[kind]; }
  add(d, kind) { d[kind]++; this.draw(d); this.settle(); this.wait = 0; }
  left(d) { return `${FITTINGS[d.kind].name}: ` + Object.entries(this.cost(d)).map(([k, n]) => `${d[k]} of ${n} ${k === 'iron' ? 'iron bars' : k + 's'}`).join(', '); }
  remove(d) { this.scene.remove(d.group); this.list.splice(this.list.indexOf(d), 1); this.settle(); this.wait = 0; return Object.fromEntries(Object.keys(this.cost(d)).map(k => [k, d[k]])); }
  lay(kind, x, z, turn, set) { this.list.push(this.make({ kind, x, z, turn, set, v: 2 })); this.settle(); }
  settle() {
    this.houses.guests = p => this.kitchens.some(r => { const [a, b] = into(r, p); return Math.abs(a) < DINER.size[0] / 2 + 0.1 && Math.abs(b) < DINER.size[1] / 2 + 0.1; }); const key = JSON.stringify(this.kitchens.map(r => [r.x, r.z])); if (key !== this.known) { this.known = key; this.houses.settle(); }      // their doors are for everyone
    setPlaced('diners', this.list.filter(d => KINDS.some(k => d[k])).flatMap(d => (d.kind === 'kitchen' ? [...[-2.6, -2, -1.5].map(a => [a, BACK, 0.38, 1]), ...[-2.6, -2, -1.4, -0.8, -0.2, 0.3, 0.57].map(a => [a, FRONT, 0.35, 1])] : [...[-0.55, 0, 0.55].map(a => [a, 0, 0.36, 0.8]), ...[-0.68, 0.68].flatMap(b => [-0.6, 0, 0.6].map(a => [a, b, 0.2, 0.5]))]).map(([a, b, r, top]) => ({ ...at(d, a, b), r, top }))));
  }
  // ---------- the hall ----------
  get kitchens() { return this.list.filter(d => d.kind === 'kitchen'); }
  /** The restaurant whose hall a place is in, or undefined. */
  over(p) { return this.list.find(d => { if (d.kind !== 'kitchen') return false; const [a, b] = into(d, p); return Math.abs(a) < DINER.size[0] / 2 && Math.abs(b) < DINER.size[1] / 2; }); }
  /** Whether something on a foundation would lose its floor. */
  on(p) { return p.type === 'base' && this.list.some(d => { const [a, b] = into(d, p); return d.kind === 'table' ? Math.abs(d.x - p.x) < 1.9 && Math.abs(d.z - p.z) < 1.9 : a < 0.9 && b < -1; }); }
  floored(r) { const p = at(r, -2, -4), base = this.houses.has('base', Math.round(p.x), Math.round(p.z), 0); return !!base && this.houses.done(base); }
  tablesOf(r) { return this.list.filter(d => d.kind === 'table' && this.over(d) === r); }
  /** Why a table can't stand there, or null. */
  check(x, z, turn, things) {
    const r = this.over({ x, z }); if (!r) return 'It goes in a restaurant'; const [a, b] = into(r, { x, z }).map(v => Math.round(v * 100) / 100);
    if (Math.abs(a) > 2 || b > 4) return 'It has to be inside'; if (b < 0) return 'Keep the kitchen free'; if (a > 0 && b < 2) return 'Keep the way to the kitchen free'; if (Math.abs(a) < 2) return 'Keep the way in the middle free'; if (this.list.some(d => d.kind === 'table' && Math.abs(d.x - x) < 1.9 && Math.abs(d.z - z) < 1.9)) return 'There is a table already';
    const off = o => Math.hypot(Math.max(0, Math.abs(o.x - x) - 0.9), Math.max(0, Math.abs(o.z - z) - 0.9)); return allNear(x, z).some(o => (o.low ?? 0) < 1 && off(o) < o.r - 0.03) || things.some(o => (o.y ?? 0) < 1.3 && off(o) < 0.12) ? 'Something is in the way' : null;
  }
  /** The food in a hall, loose, in crates and in heaps: [{ kind, n, x, z, raw, take() }]. */
  store(r) {
    const out = [], { items, bunkers } = this, add = (o, kind, n, take) => { if (kind in MEAL || kind in RAW) out.push({ kind, n, x: o.x, z: o.z, raw: kind in RAW, take }); };
    for (const o of items.loose) { if (Math.abs(o.x - r.x) > 6 || Math.abs(o.z - r.z) > 6 || this.over(o) !== r) continue; const c = inCrate(o.kind); if (c?.n) add(o, c.kind, c.n, () => { if (!items.loose.includes(o) || inCrate(o.kind)?.kind !== c.kind || !inCrate(o.kind).n) return false; o.kind = unpacked(o.kind); items.stale = true; return true; }); else if (!c) add(o, o.kind, 1, () => { if (!items.loose.includes(o)) return false; items.forget(o); return true; }); }
    for (const b of bunkers.list) if (b.pile && b.n && this.over(b) === r) add(b, b.kind, b.n, () => bunkers.list.includes(b) && !!bunkers.take(b)); return out;
  }
  /** Whether food lies in a restaurant, where it stays. */
  stores(o, kind = o.kind) { return (kind in MEAL || kind in RAW) && !!this.over(o); }
  /** How many meals there are, and how many more the cook could make. */
  meals(r) { let n = r.plates, raw = 0; for (const s of this.store(r)) if (s.raw) raw += s.n * OF; else n += s.n / MEAL[s.kind]; return { n: Math.floor(n + 1e-6), raw }; }
  /** One meal: a plate from the counter, or the simplest food that is enough. A list of what to take, or null. */
  portion(r) {
    if (r.plates > 0) return [{ kind: 'cooked', ...at(r, 0.2, FRONT), plate: true, take: () => { if (r.plates > 0) { r.plates--; this.serve(r); } } }];
    const all = this.store(r).filter(s => !s.raw).sort((a, b) => into(r, b)[1] - into(r, a)[1]), order = Object.keys(MEAL), out = []; let need = 1; for (const kind of order) if (all.reduce((n, s) => n + (s.kind === kind ? s.n : 0), 0) >= MEAL[kind]) { order.unshift(kind); break; }
    for (const kind of new Set(order)) for (const s of all) if (s.kind === kind) for (let i = 0; i < s.n && need > 1e-6; i++) { out.push(s); need -= 1 / MEAL[kind]; } return need > 1e-6 ? null : out;
  }
  /** Where the cook stands, and what they look at. */
  stove(r) { return { spot: at(r, -2, BACK + 0.85), at: at(r, -2, BACK) }; }
  /** Where the cook puts the plates on the counter. */
  hatch(r) { return { spot: at(r, 0, FRONT - 0.8), at: at(r, 0, FRONT) }; }
  cooked(r, n) { r.plates = Math.min(PLATES, r.plates + n * OF); this.serve(r); }
  /** Where loose food goes: on the marked place. */
  corner(r) { return at(r, 2, -3.97); }
  chair(t, i) { const [a, b, face] = CHAIRS[i]; return { ...at(t, a, b), facing: t.turn + face }; }
  sit(t, i, on) { if (on) t.taken.add(i); else t.taken.delete(i); this.serve(t); }
  /** Gives everyone a seat in the closest restaurant that has one free, in the order of their names: `seat` of a worker, { r, t, i }, or null and why in `far`: how far the closest one is, or -1 when it is full. */
  assign(crew) {
    const open = this.kitchens.filter(r => r.open), free = new Map(open.map(r => [r, this.tablesOf(r).filter(t => this.done(t)).flatMap(t => CHAIRS.map((_, i) => ({ r, t, i })))]));
    for (const w of crew) {
      const near = w.coming ? [] : open.map(r => [r, apart(r, w.bed)]).sort((a, b) => a[1] - b[1]), [first] = near, to = near.find(([r, d]) => d <= FAR && free.get(r).length), had = to && w.seat?.r === to[0] ? free.get(to[0]).findIndex(s => s.t === w.seat.t && s.i === w.seat.i) : 0;
      w.seat = to ? free.get(to[0]).splice(Math.max(0, had), 1)[0] : null; w.far = !first ? null : first[1] > FAR ? first[1] : -1;
    }
  }
  seats(r) { return this.tablesOf(r).filter(t => this.done(t)).length * SEATS; }
  points(d) { const { y } = d.group.position; return d.kind === 'kitchen' ? [...[-2.5, -2, -1.5].map(a => [a, BACK + 0.2]), ...[-2.5, -2, -1.5, -1, -0.5, 0, 0.5].flatMap(a => [[a, FRONT - 0.2], [a, FRONT + 0.2]])].flatMap(([a, b]) => [0.55, 0.92].map(h => ({ ...at(d, a, b), y: y + h }))) : [[-0.6, 0], [0, 0], [0.6, 0], [-0.5, -0.68], [0.5, -0.68], [-0.5, 0.68], [0.5, 0.68]].map(([a, b]) => ({ ...at(d, a, b), y: y + (b ? 0.42 : 0.75) })); }
  reach(pos) { return this.list.filter(d => { const [a, b] = into(d, pos), k = d.kind === 'kitchen'; const off = (m, w, n, l) => Math.hypot(Math.max(0, Math.abs(a - m) - w), Math.max(0, Math.abs(b - n) - l)); return (k ? Math.min(off(-2.04, 0.8, BACK, 0.4), off(-1, 1.9, FRONT, 0.38)) : off(0, 0.85, 0, 0.82)) < 1.4 && Math.abs(pos.y - d.group.position.y) < 1.5; }); }
  update(dt, pos, far, crew) {
    for (const d of this.list) { d.group.visible = Math.hypot(d.x - pos.x, d.z - pos.z) < far; if (d.kind === 'kitchen' && d.glow) { d.heat = Math.max(0, d.heat - dt); d.glow.visible = d.heat > 0; } }
    if ((this.wait -= dt) > 0) return; this.wait = 1; for (const r of this.kitchens) if (r.v !== 2) this.adapt(r); for (const r of this.kitchens) r.open = this.done(r) && this.floored(r) && this.houses.list.every(p => p.set !== r.set || !r.set || this.houses.done(p)); this.assign(crew);
  }
  /** The first restaurants were a row wider, with two openings at the front and everything at the back wall. They lose the row on the left, and what stood there moves to the next one. */
  adapt(r) {
    r.v = 2; const old = { x: r.x, z: r.z, turn: r.turn }, { items, houses } = this, inner = p => { const [a, b] = into(old, p); return a < -2 && a > -4 && Math.abs(b) < 5; }, by = at({ x: 0, z: 0, turn: r.turn }, 2, 0), move = p => { p.x += Math.round(by.x); p.z += Math.round(by.z); }, tables = this.list.filter(d => d.kind === 'table' && Math.abs(into(old, d)[0]) < 4 && Math.abs(into(old, d)[1]) < 5);
    for (const t of tables) if (into(old, t)[0] < 0) move(t); for (const o of items.loose) if (!o.id && o.y < 2 && inner(o)) move(o); const mid = at(old, 1, 0); r.x = Math.round(mid.x); r.z = Math.round(mid.z);
    const all = houses.list.filter(p => p.set === r.set), mat = all.find(p => p.type === 'window' || p.type === 'gable')?.mat; if (r.set) { houses.relay(DINER, r.x, r.z, r.turn, r.set, [], mat); houses.shrink(all.filter(p => p.type === 'base' && inner(p))); }
    for (const t of tables) {
      const [a, b] = into(r, t); if (a > 0 && b < 1.9) {      // there the way to the kitchen is now
        const free = [[-2, 4], [2, 4], [-2, 2], [2, 2], [-2, 0]].map(([u, v]) => at(r, u, v)).find(p => !tables.some(o => apart(o, p) < 1)); if (free) { t.x = Math.round(free.x); t.z = Math.round(free.z); }
        else { this.scene.remove(t.group); this.list.splice(this.list.indexOf(t), 1); items.put(...KINDS.flatMap(kind => Array.from({ length: t[kind] }, (_, i) => ({ kind, ...at(r, -0.5 + i * 0.3, 1), y: groundAt(r.x, r.z, 1), turn: r.turn })))); }
      }
    }
    for (const d of [r, ...tables]) d.group.position.set(d.x, groundAt(d.x, d.z), d.z); items.settle(); items.stale = true; this.settle();
  }
  save() { return this.list.map(({ v, kind, x, z, turn, set, stone, plank, stick, iron, plates }) => ({ ...(v && { v }), kind, x, z, turn, ...(set && { set }), ...(stone && { stone }), ...(plank && { plank }), ...(stick && { stick }), ...(iron && { iron }), ...(plates && { plates }) })); }
}
/** How it is drawn on the map while it is placed. */
export function drawDiner(g) {
  g.fillStyle = '#d8cfba'; g.fillRect(-3, -5, 6, 10); g.fillStyle = '#97402c'; g.fillRect(-3, -5, 6, 0.3); g.fillRect(-3, -5, 0.3, 10); g.fillRect(2.7, -5, 0.3, 10); g.fillRect(-3, 4.7, 2.5, 0.3); g.fillRect(0.5, 4.7, 2.5, 0.3); g.fillStyle = '#d8cfba'; g.fillRect(1, -5, 1.7, 0.3); g.fillStyle = '#8b98a3'; g.fillRect(-2.7, -4.7, 1.6, 0.9); g.fillStyle = '#e0b93a'; g.fillRect(1.1, -4.6, 1.5, 1.5); g.fillStyle = '#a8743f'; g.fillRect(-2.7, -1.9, 3.6, 0.8);
}
