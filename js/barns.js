// The barn for sheep, pigs and horses, and the coop for chickens. The buildings themselves are made of house parts, see BARNS in houses.js, with troughs in them. This knows where they stand, puts nests and pipes in them,
// (or the pipes and the sprinklers of a greenhouse, whose beds are fields: it loosens the ground in them once, and water from a hose goes to the squares that need it),
// opens the hatch of a coop in the morning and shuts it in the evening once the chickens are in, and shares the water that comes through a hose to a tap outside between all of the water troughs inside.
import * as THREE from 'three';
import { BARNS, BASE, placeHome } from './houses.js';
import { LITRES_IN } from './troughs.js';
import { DRINK } from './items.js';
import { tapModel } from './wells.js';
import { groundAt, setPlaced } from './world.js';
import { fuse } from './fuse.js';

const FAR = 70, AWAY = 45, DAY = 1440, OPENS = 7 * 60, CALLS = 18.5 * 60, SHUTS = 19.5 * 60, LATE = 20 * 60, TAP = 0.62;      // CALLS: from then on the chickens go in. SHUTS: when the hatch closes, if they are all in, and at LATE whoever is still out is put in
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), WOOD = ['#a8743f', '#96683a', '#b17d47'].map(paint), POST = paint('#6b4c33'), STRAW = ['#e3bd55', '#d1a63f'].map(paint), IRON = paint('#7d868c');
const box = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return g; };
/** The nests of a coop, seen from its middle: where an egg lies in each, and the boxes and the straw they are made of. */
const NEST_Z = -5.56, ROWS = [0.04, 0.6], ACROSS = [-2.4, -1.44, -0.48, 0.48, 1.44, 2.4], NESTS = ROWS.flatMap(y => ACROSS.map(x => [x, y + 0.11, NEST_Z + 0.05]));
const straw = (() => { const g = new THREE.CylinderGeometry(0.34, 0.4, 0.1, 9); g.scale(1, 1, 0.72); return g; })();
/** The hatch: in which tile it is, and where a chicken stands before it on both sides. */
const HATCH = -2, STEP = 0.62;
// Boards behind the low walls below the roof, which have gaps between their boards.
const panel = (g, x, z, high) => { const m = new THREE.Mesh(box(1.98, high, 0.04, x, 2.61 + high / 2, z), WOOD[1]); m.castShadow = m.receiveShadow = true; g.add(m); };
const NOZZLES = [-4, -2, 0, 2, 4], SPRAYS = 1.6, WATER = new THREE.MeshBasicMaterial({ color: '#a9dcf0', transparent: true, opacity: 0.6, depthWrite: false }), DROP = new THREE.BoxGeometry(0.014, 0.16, 0.014), DROPS = 260;      // SPRAYS: how long one sees the water after some went through
const furnish = {
  coop(g) {
    const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); };
    for (const y of [...ROWS, 1.16]) add(box(5.78, 0.05, 0.68, 0, y, NEST_Z), WOOD[y > 1 ? 2 : 0]); for (const y of ROWS) add(box(5.78, 0.13, 0.04, 0, y + 0.07, NEST_Z + 0.34), WOOD[1]);
    for (const z of [-6, 0]) panel(g, 0, z, 0.86); for (let i = 0; i < 7; i++) add(box(0.06, 1.18, 0.7, (i - 3) * 0.96, 0.59, NEST_Z), POST); NESTS.forEach(([x, y, z], i) => add(straw, STRAW[i & 1], x, y - 0.05, z));
  },
  greenhouse(g) { for (const x of [-3, 3]) for (const z of NOZZLES) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.1, 6), IRON); m.position.set(x, 2.39, z); g.add(m); } },
  barn(g) { for (const z of [-6, 6]) for (const [x, high] of [[1, 1.72], [3, 0.86]]) for (const s of [-1, 1]) panel(g, s * x, z, high); },
};
/** The pipes inside, as [from, to] each: from the taps to over the water troughs. */
const PIPES = { barn: [...[-1, 1].flatMap(s => [[[s * 5.86, TAP, 0.6], [s * 5.86, 1, 0.6]], [[s * 5.86, 1, -1.5], [s * 5.86, 1, 1.5]], [[s * 5.86, 1, 0.6], [s * 5.86, 2.45, 0.6]], ...[-1.5, 1.5].flatMap(z => [[[s * 5.86, 1, z], [s * 5.55, 1, z]], [[s * 5.55, 1, z], [s * 5.55, 0.72, z]]])]), [[-5.86, 2.45, 0.6], [5.86, 2.45, 0.6]]],
  greenhouse: [[[-4.86, 2.45, 0], [4.86, 2.45, 0]], ...[-1, 1].flatMap(s => [[[s * 4.86, TAP, 0], [s * 4.86, 2.45, 0]], [[s * 3, 2.45, -4.4], [s * 3, 2.45, 4.4]]])],
  coop: [[[2.86, TAP, -1.2], [2.86, 1, -1.2]], [[2.86, 1, -1.2], [2.86, 1, -2.5]], [[2.86, 1, -2.5], [2.55, 1, -2.5]], [[2.55, 1, -2.5], [2.55, 0.72, -2.5]]] };
const TAPS = { barn: { 1: [6, 0.6], '-1': [-6, 0.6] }, coop: { 1: [3, -1.2] }, greenhouse: { 1: [5, 0], '-1': [-5, 0] } }, OUT = 0.36;
const pipe = ([a, b]) => { const u = new THREE.Vector3(...a), v = new THREE.Vector3(...b), d = v.clone().sub(u), g = new THREE.CylinderGeometry(0.03, 0.03, d.length() + 0.05, 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...u.add(v).divideScalar(2).toArray()); return g; };

export class Barns {
  constructor(scene, houses, troughs, chickens, items, saved) {
    Object.assign(this, { scene, houses, troughs, chickens, items }); this.list = []; this.wait = 0; this.minutes = 0;
    // Nobody lives in one, so that workers go in and out as in a restaurant, and its gates and doors are for all of them.
    houses.penned = (x, z) => this.list.some(b => this.over(b, { x, z }));
    houses.stable = p => this.list.some(b => this.over(b, p, 0.1));
    chickens.lead = s => this.lead(s); chickens.housed = (s, p) => this.list.some(b => b.kind === 'coop' && this.yard(b, s) && this.yard(b, p));
    houses.planted = (x, z) => this.list.some(b => { if (b.kind !== 'greenhouse') return false; const [u, v] = this.into(b, { x, z }).map(Math.abs); return Math.max(u, v) < 5.1 && Math.max(u, v) > 4.9; });
    const others = houses.spans; houses.spans = (x, z, level) => others?.(x, z, level) || Math.abs(level - 5 / 3) < 0.01 && this.list.some(b => b.kind === 'greenhouse' && this.over(b, { x, z }));
    this.reset(saved);
  }
  /** The fields come later than the barns. */
  farm(fields) { this.fields = fields; fields.bed = (x, z) => this.list.some(b => b.kind === 'greenhouse' && b.view && this.over(b, { x, z }) && Math.abs(this.into(b, { x, z })[0]) > 1); }
  reset(saved) { for (const b of this.list) this.hide(b); this.list = (saved ?? []).filter(b => BARNS[b.kind]).map(b => this.make(b)); this.known = null; this.houses.found = null; }
  make({ kind, x, z, turn = 0, set, dug, warm }) {
    const kit = this; return { kind, x, z, turn, set, dug, warm, known: !!warm, open: false, flap: 0, taps: Object.keys(TAPS[kind]).map(Number), pipe: true, get inside() { return kit.troughs.list.filter(t => t.kind === 'water' && kit.over(this, t) && kit.troughs.done(t)); },
      /** What a hose finds: the litres in the emptiest of its water troughs. */
      get water() { return kind === 'greenhouse' ? kit.thirsty(this).length ? 0 : LITRES_IN : this.inside.reduce((n, t) => Math.min(n, t.water), LITRES_IN); } };
  }
  save() { return this.list.map(({ kind, x, z, turn, set, dug, warm }) => ({ kind, x, z, turn, set, ...(dug && { dug }), ...(warm && { warm }) })); }
  lay(kind, x, z, turn, set) {
    const b = this.make({ kind, x, z, turn, set }); this.list.push(b); this.houses.found = null;
    for (const [what, a, c, q] of BARNS[kind].troughs) { const p = this.at(b, a, c); this.troughs.lay(p.x, p.z, turn + q, what, set); }
  }
  hide(b) { if (!b.view) return; b.view.removeFromParent(); b.view.traverse(m => { if (m.isMesh && m.geometry !== straw && m.geometry !== DROP) m.geometry.dispose(); }); b.view = null; }
  into(b, { x, z }) { const s = Math.sin(b.turn), c = Math.cos(b.turn), dx = x - b.x, dz = z - b.z; return [dx * c - dz * s, dx * s + dz * c]; }
  at(b, u, v) { const s = Math.sin(b.turn), c = Math.cos(b.turn); return { x: b.x + c * u + s * v, z: b.z - s * u + c * v }; }
  nameOf(b) { return BARNS[b.kind].name; }
  /** Whether all of its parts are finished. */
  ready(b) {
    if (b.kind === 'greenhouse') return placeHome(BARNS[b.kind], b.x, b.z, b.turn).parts.every(p => { const o = this.houses.has(p.type === 'base' || p.type === 'floor' || p.type === 'roof' ? p.type : 'wall', p.x, p.z, p.level); return o && this.houses.done(o); });      // with a hole in it, it isn't one
    return this.houses.list.every(p => p.set !== b.set || this.houses.done(p));
  }
  /** Whether a place is under its roof. */
  over(b, p, more = 0) { const { walls: [x, back, front] } = BARNS[b.kind], [u, v] = this.into(b, p); return Math.abs(u) < x + more && v > back - more && v < front + more; }
  /** Whether a place is in it or in its run. */
  yard(b, p) { const { size: [w, l] } = BARNS[b.kind], [u, v] = this.into(b, p); return Math.abs(u) < w / 2 && Math.abs(v) < l / 2; }
  leave(parts, set) {
    const at = p => [p.x, p.z, p.level].join(), wall = p => ['wall', 'window', 'fence'].includes(p.type), shared = new Map(this.list.filter(b => b.set !== set).flatMap(b => placeHome(BARNS[b.kind], b.x, b.z, b.turn).parts.filter(wall).map(p => [at(p), b.set])));
    return parts.filter(p => { const to = wall(p) && shared.get(at(p)); if (to) p.set = to; return !to; });
  }

  // ---------- greenhouses ----------
  /** The squares in a greenhouse that something was planted in and that weren't watered since. */
  thirsty(b) { return this.fields?.list.filter(f => this.fields.dry(f) && this.over(b, f)) ?? []; }
  /** Loosens the ground of a new one, and tells the fields what is in a finished one. */
  warm() {
    const { fields } = this, all = this.list.filter(b => b.kind === 'greenhouse' && b.view); if (!fields || !all.length && !this.warmed) return; this.warmed = all.length;
    for (const b of all) { b.warm = 1; if (b.dug) continue; b.dug = 1; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let k = 0; k < 10; k++) { const p = this.at(b, s * (1.5 + i), k - 4.5); fields.till(Math.floor(p.x) + 0.5, Math.floor(p.z) + 0.5); } }
    for (const f of fields.list) { const b = all.find(b => this.over(b, f)); if (b || f.warm) fields.shelter(f, !!b, b?.known); } for (const b of this.list) { b.known = false; if (b.kind === 'greenhouse' && !b.view) b.warm = 0; }
  }
  /** The drops under the sprinklers, for a moment after water came. */
  shower(b, dt) {
    const m = b.view.rain; b.spray = Math.max(0, (b.spray ?? 0) - dt); m.visible = b.spray > 0 && b.view.visible; if (!m.visible) return; b.fall = ((b.fall ?? 0) + dt * 1.5) % 1; const o = this.dummy ??= new THREE.Object3D();
    for (let i = 0; i < DROPS; i++) { const u = (i * 0.618 + b.fall) % 1, a = i * 2.4, r = (i * 0.377 % 1) * 1.25 * Math.sqrt(u) + 0.05, n = i % (NOZZLES.length * 2); o.position.set((n & 1 ? 3 : -3) + Math.cos(a) * r * 1.4, 2.3 - u * u * 2.5, NOZZLES[n >> 1] + Math.sin(a) * r); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true;
  }

  // ---------- chickens ----------
  /** The coop a chicken lives in: the one it is in, or in whose run. */
  homeOf(s) { return s.comes ? null : this.list.find(b => b.kind === 'coop' && b.view && this.yard(b, s)) ?? null; }
  /** Whether a chicken should be inside now: from the evening on, or to eat and drink, when there is something. */
  wants(b, s) {
    const m = this.minutes % DAY; if (m >= CALLS || m < OPENS) return true; const all = this.troughs.list.filter(t => this.over(b, t) && this.troughs.done(t));
    return !!s.hungry && all.some(t => t.food.corn) || this.chickens.thirsts(s) && all.some(t => t.water >= 10);
  }
  /** Where a chicken goes next to get in or out through the hatch, or null when it is where it should be. */
  lead(s) {
    const b = this.homeOf(s); if (!b) return null; const [u, v] = this.into(b, s), inside = v < 0, want = this.wants(b, s), side = want ? 1 : -1;      // side: where it comes from, 1 is outside
    if (inside === want && Math.abs(v) > STEP - 0.12 || !b.open) { const home = this.at(b, 0, inside ? -2.7 : 3); if (Math.hypot(s.home.x - home.x, s.home.z - home.z) > 0.1 && inside === want) s.home = home; return null; }
    if (inside === want) return this.at(b, HATCH, -side * STEP); return Math.abs(u - HATCH) < 0.1 && Math.abs(v) < STEP + 0.1 ? this.at(b, HATCH, -side * STEP) : this.at(b, HATCH, side * STEP);
  }
  /** Puts a chicken into its coop, or out of it. */
  carry(b, s, inside) { const p = this.at(b, (Math.random() - 0.5) * 3.4, inside ? -3 - Math.random() * 1.4 : 1.5 + Math.random() * 3); Object.assign(s, { x: p.x, z: p.z, home: p, goal: null, near: null, v: 0, stuck: 0 }); }
  /** A free nest for an egg of a chicken: { x, y, z }, or null. */
  nest(s) {
    const b = this.homeOf(s); if (!b) return null; const free = NESTS.map(([u, y, v]) => ({ ...this.at(b, u, v), y: BASE + y, b })).filter(p => !this.items.loose.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.25 && Math.abs(o.y - p.y) < 0.25)); return free[Math.floor(Math.random() * free.length)] ?? null;
  }
  /** Where a chick gets out of a nest, or null when an egg doesn't lie in one. */
  front(p) { const b = this.list.find(b => b.kind === 'coop' && this.over(b, p)); if (!b) return null; const [u, v] = this.into(b, p); return v < -4.9 ? this.at(b, u * 0.85, -4.75) : null; }

  /** Before foxes and wolves, so that it is shut when a night went by at once. */
  update(dt, minutes, pos) {
    this.minutes = minutes; const m = minutes % DAY, night = m >= SHUTS || m < OPENS; if (!this.list.length && !this.known) return;
    if ((this.wait -= dt) <= 0) {
      this.wait = 0.5; this.list = this.list.filter(b => { const left = this.houses.list.some(p => p.set === b.set && this.over(b, p, 0.1)); if (!left) this.hide(b); return left; });
      for (const b of this.list) { const ready = this.ready(b); if (ready && !b.view) this.furnish(b); else if (!ready && b.view) this.hide(b); }
      const key = this.list.map(b => [b.kind, b.x, b.z, !!b.view]).join(';'); if (key !== this.known) { this.known = key; this.houses.settle(); this.settle(); }
      this.warm();
    }
    let turned = false;
    for (const b of this.list) {
      if (b.view) b.view.visible = Math.hypot(b.x - pos.x, b.z - pos.z) < FAR; if (b.view?.rain) this.shower(b, dt); if (b.kind !== 'coop') continue; const hatch = this.hatch(b); if (!hatch || !b.view) continue;
      const birds = this.chickens.list.filter(s => !s.comes && this.yard(b, s)), out = birds.filter(s => this.into(b, s)[1] > -0.3), far = Math.hypot(b.x - pos.x, b.z - pos.z) > AWAY;
      if (night && out.length && (far || m >= LATE || m < OPENS)) { for (const s of out) this.carry(b, s, true); out.length = 0; this.chickens.settle(); }
      else if (far && !night) { let moved = false; for (const s of birds) { const want = this.wants(b, s); if (want !== this.into(b, s)[1] < 0) { this.carry(b, s, want); moved = true; } } if (moved) this.chickens.settle(); }
      const open = !night || out.length > 0; if (!hatch.open !== !open) { hatch.open = open ? 1 : 0; turned = true; } b.open = open;
      if (b.flap !== +open) { b.flap = Math.abs(b.flap - open) < dt * 1.5 ? +open : b.flap + Math.sign(open - b.flap) * dt * 1.5; b.view.flap.position.y = b.flap * 0.8; }
    }
    if (turned) this.houses.settle();
  }
  hatch(b) { const p = this.at(b, HATCH, 0), h = this.houses.has('wall', Math.round(p.x), Math.round(p.z), 0); return h?.type === 'hatch' && this.houses.done(h) ? h : null; }
  furnish(b) {
    const g = b.view = new THREE.Group(), body = new THREE.Group(), pipes = new THREE.Group(); furnish[b.kind](body); for (const p of PIPES[b.kind]) { const m = new THREE.Mesh(pipe(p), IRON); m.castShadow = true; pipes.add(m); } fuse(body, []); fuse(pipes, []); g.add(body, pipes);
    for (const s of b.taps) { const [x, z] = TAPS[b.kind][s], o = new THREE.Group(), t = tapModel(1); t.position.set(0, TAP - 0.44, OUT - 1.12); o.add(t, new THREE.Mesh(box(0.24, 0.24, 0.04, 0, TAP, 0.09), IRON)); o.position.set(x, 0, z); o.rotation.y = s * Math.PI / 2; g.add(o); }
    if (b.kind === 'coop') { const f = g.flap = new THREE.Mesh(box(0.92, 0.8, 0.04, HATCH, 0.41, 0.11), WOOD[2]); f.castShadow = f.receiveShadow = true; f.position.y = b.flap * 0.8; g.add(f); }
    if (b.kind === 'greenhouse') { const m = g.rain = new THREE.InstancedMesh(DROP, WATER, DROPS); m.frustumCulled = m.visible = false; g.add(m); }
    g.position.set(b.x, BASE, b.z); g.rotation.y = b.turn; this.scene.add(g);
  }
  settle() { setPlaced('nests', this.list.filter(b => b.view && b.kind === 'coop').flatMap(b => Array.from({ length: 11 }, (_, i) => ({ ...this.at(b, (i - 5) * 0.52, NEST_Z), r: 0.36, top: BASE + 1.2 })))); }

  // ---------- water ----------
  tapAt(b, s) { const [x, z] = TAPS[b.kind][s], p = this.at(b, x + s * OUT, z); return { ...p, y: BASE + TAP, dx: Math.cos(b.turn) * s, dz: -Math.sin(b.turn) * s }; }
  tapPoints({ w, side }) { const p = this.tapAt(w, side); return [0, 0.16].map(y => ({ x: p.x - p.dx * 0.1, y: p.y + y, z: p.z - p.dz * 0.1 })); }
  tapsNear(pos) { return this.list.filter(b => b.view).flatMap(b => b.taps.map(side => ({ w: b, side, kit: this }))).filter(o => { const p = this.tapAt(o.w, o.side); return Math.hypot(p.x - pos.x, p.z - pos.z) < 2.5; }); }
  text(b) { if (b.kind === 'greenhouse') { const n = this.thirsty(b).length, all = this.fields.list.filter(f => this.fields.sown(f) && this.over(b, f)).length; return `Greenhouse: ${n ? `${n} of ${all} planted plots need water` : all ? 'all planted plots are watered' : 'nothing is planted'}`; } const all = b.inside; return all.length ? `Water troughs of the ${this.nameOf(b).toLowerCase()}: ${Math.floor(all.reduce((n, t) => n + t.water, 0))} of ${all.length * LITRES_IN} L` : `The ${this.nameOf(b).toLowerCase()} has no water trough`; }
  /** Into the one with the least in it. */
  pour(b, n) { if (b.kind === 'greenhouse') { b.spray = SPRAYS; for (const f of this.thirsty(b).slice(0, Math.round(n / DRINK))) this.fields.pour(f); return; } const t = b.inside.sort((p, q) => p.water - q.water)[0]; if (t) this.troughs.pour(t, n); }
  /** The troughs with a tap and the buildings with one, as hoses need them. */
  get outlets() {
    const kit = this, { troughs } = this, of = o => o.pipe ? kit : troughs;
    return { get list() { return [...troughs.list, ...kit.list.filter(b => b.view || kit.ready(b))]; }, tapAt: (o, s) => of(o).tapAt(o, s), tapPoints: o => of(o.w).tapPoints(o), tapsNear: (pos, taken) => [...troughs.tapsNear(pos, taken), ...kit.tapsNear(pos)], text: o => of(o).text(o), pour: (o, n) => of(o).pour(o, n) };
  }
}
/** How one is drawn on the map while it is placed. */
export const drawBarn = kind => g => {
  if (kind === 'greenhouse') { g.fillStyle = '#8f6a48'; g.fillRect(-5, -5, 10, 10); g.fillStyle = '#d8cfba'; g.fillRect(-1, -5, 2, 10); g.fillStyle = '#7a5a3c'; for (const s of [-1, 1]) for (let i = 1; i < 10; i++) g.fillRect(s < 0 ? -5 : 1, i - 5.04, 4, 0.08); g.fillStyle = '#9fd0de'; for (const s of [-1, 1]) { g.fillRect(s * 5 - 0.15, -5, 0.3, 10); for (const z of [-5, 5]) g.fillRect(s < 0 ? -5 : 1, z - 0.15, 4, 0.3); } return; }
  const { walls: [x, back, front], size: [, l], troughs } = BARNS[kind], coop = kind === 'coop'; g.fillStyle = '#d8cfba'; g.fillRect(-x, back, 2 * x, front - back); if (coop) { g.fillStyle = '#a9b46e'; g.fillRect(-x, front, 2 * x, l / 2 - front); }
  for (const [what, a, b] of troughs) { g.fillStyle = what === 'food' ? '#a8743f' : '#4f8fb3'; g.fillRect(a - 0.45, b - 0.95, 0.9, 1.9); }
  g.fillStyle = '#7a5a3c'; const bar = (a, b, w, h) => g.fillRect(a, b, w, h);
  if (coop) { for (const s of [-1, 1]) bar(s * x - 0.1, front, 0.2, l / 2 - front); bar(-x, l / 2 - 0.1, 2, 0.2); bar(1, l / 2 - 0.1, 2, 0.2); g.fillStyle = '#e3bd55'; g.fillRect(-2.8, back + 0.2, 5.6, 0.7); } else for (const s of [-1, 1]) { bar(s < 0 ? -x : 2, -0.1, x - 2, 0.2); for (const [a, b] of [[-6, -4], [-2, 2], [4, 6]]) bar(s * 2 - 0.1, a, 0.2, b - a); }
  g.fillStyle = '#97402c'; for (const s of [-1, 1]) { g.fillRect(s * x - 0.15, back, 0.3, front - back); if (!coop) for (const z of [back, front]) g.fillRect(s < 0 ? -x : 2, z - 0.15, x - 2, 0.3); } if (coop) { g.fillRect(-x, back, 2 * x, 0.3); g.fillRect(-x, front - 0.15, 0.55, 0.3); g.fillRect(-1.5, front - 0.15, 1, 0.3); g.fillRect(0.5, front - 0.15, 2.5, 0.3); }
};
