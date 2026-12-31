// Troughs for the animals: a long one of wood for food, and one of stone for water. Animals walk up to them by themselves, see stray() in
// sheep.js and roam() in horses.js. Water comes from a bucket, or through a hose: a tap for that is made from an iron bar, as on a well.
import * as THREE from 'three';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { LITRES } from './care.js';
import { BLOCKED, GHOST } from './fires.js';
import { CLEAR, FAINT, tapModel } from './wells.js';
import { handItem, isMass, layDown, nameOf, namesOf } from './items.js';

/** What each is made of. name: what it is called. */
export const TROUGHS = { food: { name: 'Feeding trough', cost: { plank: 4, stick: 2 } }, water: { name: 'Water trough', cost: { stone: 6 } } };
/** What goes in the one for food, how many of that, and how many litres go in the other one. PAIL: how much a bucket holds. */
export const FEED = ['wheat', 'corn', 'potato', 'carrot'], HOLDS = 30, LITRES_IN = 100, PAIL = 10;
const HALF = 0.95, R = 0.42, IRON_TAP = 1, ENDS = [1, -1], NEAR = 6, TAP_Y = 0.28, TAP_OUT = HALF + 0.29;      // HALF: half of its length, which is along x before turning
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), BOARDS = ['#a8743f', '#96683a', '#b17d47'].map(paint), POLE = paint('#6b4c33'), STONES = ['#a39e93', '#b3aea2', '#948f85', '#aaa498'].map(paint), WATER = new THREE.MeshLambertMaterial({ color: '#4f9fc9' });
const box = (w, h, l, x, y, z, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, l); if (tilt) g.rotateX(tilt); g.translate(x, y, z); return g; };
/** The parts that come with each piece: [geometry, material]. */
const PARTS = {
  food: { plank: [
    [[box(1.84, 0.05, 0.36, 0, 0.14, 0), BOARDS[1]]],
    ...[1, -1].map((s, i) => [[box(1.9, 0.3, 0.05, 0, 0.29, s * 0.245, s * 0.3), BOARDS[i * 2]]]),
    ENDS.map(s => [box(0.05, 0.3, 0.44, s * 0.9, 0.275, 0), BOARDS[1]]),
  ], stick: ENDS.map(s => [[box(0.07, 0.12, 0.62, s * 0.6, 0.06, 0), POLE], ...[1, -1].map(k => [box(0.06, 0.34, 0.06, s * 0.6, 0.2, k * 0.3, k * 0.3), POLE])]) },
  water: { stone: [
    ...[1, -1].flatMap(s => ENDS.map((e, i) => [[box(0.94, 0.46 - i * 0.012, 0.13, e * 0.47, 0.23 - i * 0.006, s * 0.31), STONES[(i * 2 + (s > 0 ? 0 : 1)) % 4]], ...(s > 0 ? [[box(0.9, 0.1, 0.48, e * 0.45, 0.055, 0), STONES[2]]] : [])])),
    ...ENDS.map((e, i) => [[box(0.13, 0.48, 0.5, e * 0.885, 0.24, 0), STONES[i + 1]]]),
  ] },
};
const pool = box(1.66, 0.02, 0.5, 0, 0, 0);
function arrange(t, ghost) {
  const { group, plan, has, taps } = t; group.clear();
  for (const kind in plan.cost) PARTS[t.kind][kind].forEach((list, i) => { const real = has[kind] > i; for (const [geo, mat] of list) { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); } });
  for (const s of taps) group.add(tapOn(s)); t.inside = null;
}
/** A tap as on a well, but at the end of a trough and lower. */
function tapOn(side, mat) { const g = tapModel(1, mat), o = new THREE.Group(); g.position.set(0, TAP_Y - 0.44, TAP_OUT - 1.12); o.add(g); o.rotation.y = side * Math.PI / 2; return o; }
export function ghostTrough(kind) {
  const object = new THREE.Group(), plan = TROUGHS[kind]; let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange({ group: object, plan, kind, has: {}, taps: [] }, yes ? GHOST : BLOCKED); } } };
}
/** Where the pieces of food lie: two rows of eight, and two more on top. */
const SPOTS = Array.from({ length: HOLDS }, (_, i) => { const u = i * 5 % 8, row = i >> 3; return { x: (u - 3.5) * 0.21 + (row > 1 ? 0.04 : 0), y: row > 1 ? 0.25 : 0.166, z: row > 1 ? (u % 2 === row - 2 ? 0.07 : -0.07) : row ? 0.09 : -0.09, turn: i * 2.4 }; });

export class Troughs {
  constructor(scene, saved) { this.scene = scene; this.list = []; this.ghosts = ENDS.map(s => { const g = new THREE.Group(); g.add(tapOn(s, FAINT)); g.visible = false; scene.add(g); return g; }); this.reset(saved); }
  reset(saved) { for (const t of this.list) this.scene.remove(t.group); this.list = (saved ?? []).filter(s => s.kind in TROUGHS).map(s => this.make(s)); this.settle(); }
  /** has: how much of what it is made of is there. food: how many of each kind lie in it. water: the litres in it. mine: workers leave it alone. taps: the ends with a tap, 1 or -1. */
  make({ x, z, turn = 0, kind, set, has = {}, food = {}, water = 0, taps = [], mine = false }) {
    const t = { x, z, turn, kind, set, plan: TROUGHS[kind], has: { ...has }, food: { ...food }, water, mine, taps: ENDS.filter(s => taps.includes(s)), group: new THREE.Group(), inside: null }; for (const k in t.plan.cost) t.has[k] ??= 0;
    t.group.position.set(x, groundAt(x, z), z); t.group.rotation.y = turn; arrange(t, GHOST); this.scene.add(t.group); this.show(t); return t;
  }
  save() { return this.list.map(({ x, z, turn, kind, set, has, food, water, taps, mine }) => ({ x, z, turn, kind, ...(set && { set }), has: { ...has }, ...(this.count({ food }) && { food: { ...food } }), ...(water && { water }), ...(mine && { mine }), ...(taps.length && { taps: [...taps] }) })); }
  /** What is in it, drawn. */
  show(t) {
    if (t.inside) t.group.remove(t.inside); t.inside = new THREE.Group(); t.group.add(t.inside);
    if (t.water) { const m = new THREE.Mesh(pool, WATER); m.position.y = 0.12 + 0.28 * t.water / LITRES_IN; m.receiveShadow = true; t.inside.add(m); }
    let i = 0; const m4 = new THREE.Matrix4(), e = new THREE.Euler();
    for (const kind of FEED) {
      const n = t.food[kind] ?? 0; if (!n) continue; const o = handItem(kind), mesh = new THREE.InstancedMesh(o.geometry, o.material, n); mesh.castShadow = mesh.receiveShadow = true;
      o.geometry.computeBoundingBox(); const size = turn => { layDown(kind, turn, e); return o.geometry.boundingBox.clone().applyMatrix4(m4.makeRotationFromEuler(e)); }, wide = b => b.max.x - b.min.x, flat = wide(size(0)) > wide(size(Math.PI / 2)) ? 0 : Math.PI / 2;      // flat: how a long piece lies along the trough
      for (let k = 0; k < n; k++) { const s = SPOTS[i++ % HOLDS], b = size(kind === 'potato' ? s.turn : flat + Math.sin(s.turn) * 0.2 + (k % 2) * Math.PI), end = Math.max(0, 0.86 - wide(b) / 2); mesh.setMatrixAt(k, m4.setPosition(Math.max(-end, Math.min(end, s.x)) - (b.max.x + b.min.x) / 2, s.y - b.min.y, s.z - (b.max.z + b.min.z) / 2)); } t.inside.add(mesh);
    }
  }
  /** A place on it, along its length. */
  along(t, u) { return { x: t.x + Math.cos(t.turn) * u, z: t.z - Math.sin(t.turn) * u }; }
  settle() { setPlaced('troughs', this.list.filter(t => Object.values(t.has).some(Boolean)).flatMap(t => [-0.55, 0, 0.55].map(u => ({ ...this.along(t, u), r: R - 0.05, top: 0.5 })))); }
  nameOf(t) { return t.plan.name.toLowerCase(); }
  done(t) { return Object.entries(t.plan.cost).every(([k, n]) => t.has[k] >= n); }
  takes(t, kind) { return kind in t.plan.cost && t.has[kind] < t.plan.cost[kind]; }
  add(t, kind) { t.has[kind]++; arrange(t, GHOST); this.show(t); this.settle(); }
  lay(x, z, turn, kind, set) { this.list.push(this.make({ x, z, turn, kind, set })); }
  /** Gives back what it was made of, with the taps and the food. */
  remove(t) { this.scene.remove(t.group); this.list.splice(this.list.indexOf(t), 1); this.settle(); const back = { ...t.has, ...t.food }; if (t.taps.length) back.iron = t.taps.length * IRON_TAP; return back; }
  /** gates: { x, z, q } of the doors and gates on the ground, which have to stay free. */
  check(x, z, turn, things, gates = []) {
    const off = o => { const dx = o.x - x, dz = o.z - z, a = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)), b = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)); return Math.hypot(Math.max(0, a - 0.9), Math.max(0, b - 0.4)); };      // it can stand right against a fence or a wall
    if (gates.some(d => [-0.6, -0.3, 0, 0.3, 0.6].some(a => [-0.45, 0.45].some(b => { const s = Math.round(Math.sin(d.q * Math.PI / 2)), c = Math.round(Math.cos(d.q * Math.PI / 2)); return off({ x: d.x + c * a + s * b, z: d.z - s * a + c * b }) < 0.1; })))) return 'Keep the gate free';
    return [-0.6, 0.6].flatMap(u => obstaclesNear(this.along({ x, z, turn }, u).x, this.along({ x, z, turn }, u).z)).some(o => !((o.low ?? 0) > 1) && off(o) < o.r - 0.005) || things.some(o => off(o) < 0.1) || this.list.some(t => [-0.85, 0, 0.85].some(u => off(this.along(t, u)) < 0.3)) ? 'Something is in the way' : null;
  }
  points(t) { return [-0.7, 0, 0.7].map(u => ({ ...this.along(t, u), y: t.group.position.y + 0.3 })); }
  /** How far a place is from it, and the point on it that is closest. */
  closest(t, p) { const u = Math.max(-0.7, Math.min(0.7, (p.x - t.x) * Math.cos(t.turn) - (p.z - t.z) * Math.sin(t.turn))), at = this.along(t, u); return { ...at, far: Math.hypot(at.x - p.x, at.z - p.z) }; }
  reach(pos) { return this.list.filter(t => this.closest(t, pos).far < 1.95 && Math.abs(t.group.position.y - pos.y) < 1.5); }

  // ---------- what is in it ----------
  count(t) { return Object.values(t.food).reduce((a, b) => a + b, 0); }
  /** Whether one more of a kind fits in. */
  fits(t, kind) { return t.kind === 'food' && this.done(t) && FEED.includes(kind) && this.count(t) < HOLDS; }
  put(t, kind) { t.food[kind] = (t.food[kind] ?? 0) + 1; this.show(t); }
  /** Takes one of these kinds out and gives which, or null. */
  take(t, kinds = FEED) { const kind = [...FEED].reverse().find(k => kinds.includes(k) && t.food[k] > 0); if (!kind) return null; if (!--t.food[kind]) delete t.food[kind]; this.show(t); return kind; }
  /** Pours litres in, as many as fit. */
  pour(t, n) { t.water = Math.min(LITRES_IN, t.water + n); this.show(t); }
  /** What is in it, in words. */
  text(t) {
    if (t.kind === 'water') return `${t.plan.name}: ${t.water ? `${t.water} of ${LITRES_IN} L` : 'empty'}`;
    const all = FEED.filter(k => t.food[k]).map(k => `${t.food[k]} ${t.food[k] === 1 || isMass(k) ? nameOf(k) : namesOf(k)}`); return `${t.plan.name}: ${all.join(', ') || 'empty'}${this.count(t) >= HOLDS ? ', full' : ''}. ${t.mine ? 'Workers leave it alone' : 'Workers may fill it'}`;
  }
  left(t) { const word = { plank: 'planks', stick: 'sticks', stone: 'stones' }; return `${t.plan.name}: ${Object.entries(t.plan.cost).map(([k, n]) => `${t.has[k]} of ${n} ${word[k]}`).join(', ')}`; }
  /** The closest one for an animal, as a place to go to: { x, z, r, it }, or null. good(t): whether it has what is looked for. free(place): whether it can get there. */
  near(s, far, free, good) {
    let best = null; for (const t of this.list) { if (Math.abs(t.x - s.x) > far + 1 || Math.abs(t.z - s.z) > far + 1 || !this.done(t) || !good(t) || Math.abs(t.group.position.y - s.group.position.y) > 0.6) continue; const p = this.closest(t, s); if (p.far < far && free(p)) { far = p.far; best = { x: p.x, z: p.z, r: R, it: t, far }; } } return best;
  }
  /** Where an animal can drink. */
  spring(s, far, free) { const w = this.near(s, far, free, t => t.water >= LITRES); return w && { ...w, wet: true }; }
  sip(t, n) { if (!this.list.includes(t) || t.water < n) return false; t.water = Math.max(0, t.water - n); this.show(t); return true; }

  // ---------- taps, with the same names as in wells.js ----------
  tapAt(t, side) { const p = this.along(t, side * TAP_OUT); return { ...p, y: t.group.position.y + TAP_Y, dx: Math.cos(t.turn) * side, dz: -Math.sin(t.turn) * side }; }
  tapPoints({ w, side }) { const p = this.tapAt(w, side); return [0, 0.16].map(y => ({ x: p.x - p.dx * 0.1, y: p.y + y, z: p.z - p.dz * 0.1 })); }
  tapsNear(pos, taken) { return this.list.flatMap(w => w.kind === 'water' && this.done(w) ? ENDS.filter(s => w.taps.includes(s) === taken).map(side => ({ w, side, kit: this })).filter(o => { const p = this.tapAt(w, o.side); return Math.hypot(p.x - pos.x, p.z - pos.z) < 2.3; }) : []); }
  mount({ w, side }) { w.taps.push(side); arrange(w, GHOST); this.show(w); }
  unmount({ w, side }) { w.taps = w.taps.filter(s => s !== side); arrange(w, GHOST); this.show(w); }
  /** Shows where a tap could go, see tease in wells.js. */
  tease(pos, at) {
    let near = at?.kit === this ? at.w : null, least = NEAR; if (pos && !near) for (const w of this.list) { const d = Math.hypot(w.x - pos.x, w.z - pos.z); if (w.kind === 'water' && d < least && this.done(w) && w.taps.length < 2) { least = d; near = w; } }
    this.ghosts.forEach((g, i) => { g.visible = !!pos && !!near && !near.taps.includes(ENDS[i]); if (!g.visible) return; g.position.copy(near.group.position); g.rotation.y = near.turn; const mat = at?.w === near && at.side === ENDS[i] ? CLEAR : FAINT; g.traverse(m => { if (m.isMesh) m.material = mat; }); });
  }
  clearings() { return this.list.flatMap(t => [-0.6, 0.6].map(u => ({ ...this.along(t, u), wide: 1.1 }))); }
  update(pos, far) { for (const t of this.list) t.group.visible = Math.hypot(t.x - pos.x, t.z - pos.z) < far; }
}
