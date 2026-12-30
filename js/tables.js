// Crafting tables, two metres long and one deep: four stick legs, two stick beams and a top of two flat stones. At both ends there is
// a place for a crate, in the middle the bench is in front, where the finished tools come to lie, and loose materials are behind it.
// They can lie at the ends as well, as long as no crate is there. See tops.js. Tools are made from all of that, see RECIPES. The
// front is the side where z is negative.
import * as THREE from 'three';
import { groundAt, lumpy, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { baseOf, inCrate, isLong, isPart, isTool, unpacked } from './items.js';
import { Tops } from './tops.js';

export const TABLE = { stick: 6, stone: 2 };
/** What can be made: { name, makes: kind of item, from: { kind: how many }, count: how many it makes, 1 if left out }. */
export const RECIPES = [{ name: 'Axe', makes: 'axe', from: { stick: 1, stone: 1 } }, { name: 'Hammer', makes: 'hammer', from: { stick: 1, stone: 2 } }, { name: 'Shovel', makes: 'shovel', from: { stick: 2, stone: 1 } }, { name: 'Pickaxe', makes: 'pickaxe', from: { stick: 2, stone: 2 } },
  { name: 'Hoe', makes: 'hoe', from: { stick: 2, stone: 1 } },
  { name: 'Sword', makes: 'sword', from: { stick: 1, stone: 2 } },
  ...['iron', 'steel'].flatMap(metal => [['axe', 1, 1], ['hammer', 1, 2], ['shovel', 2, 1], ['pickaxe', 2, 2], ['hoe', 2, 1], ['sword', 1, 2]].map(([kind, stick, n]) => ({ name: `${metal === 'iron' ? 'Iron' : 'Steel'} ${kind}`, makes: metal + kind, from: { stick, [metal]: n } }))), { name: 'Shears', makes: 'shears', from: { iron: 2 } }, { name: 'Paint brush', makes: 'brush', from: { stick: 1, wool: 1 } }, { name: 'Copper wire', makes: 'wire', from: { copper: 1 }, count: 2 }, { name: 'Cable', makes: 'cable', from: { wire: 1, rubber: 1 } }, { name: 'Backpack', makes: 'backpack', from: { wool: 4 } }, { name: 'Bow', makes: 'bow', from: { stick: 3, wool: 2 } }, { name: 'Arrow', makes: 'arrow', from: { stick: 1, feather: 1 } }, { name: 'Medicine', makes: 'medicine', from: { mushroom: 3 } }];
const HIGH = 0.8, LONG = 1, DEEP = 0.5, TOP = { name: 'table', wide: LONG, long: DEEP, mid: 0, high: 0.83, base: 0.83, room: 80, miss: 0.3 };
/** Where the two crates stand, where the finished tools lie, and how many loose things and tools there is room for. */
const BERTHS = [{ x: -0.74, z: 0 }, { x: 0.74, z: 0 }], SLOTS = [-0.38, -0.2, -0.05], LOOSE = 40, READY = 12, EDGE = 0.48;
const isCrate = kind => baseOf(kind) === 'crate', small = kind => !isLong(kind) && !isPart(kind);
/** Whether a place is on the bench. */
const onBench = o => o.z < 0 && Math.abs(o.x) < EDGE;
/** Whether a loose thing at a place would be in a crate that stands at another. */
const inside = (o, b) => Math.abs(o.x - b.x) < 0.33 && Math.abs(o.z - b.z) < 0.57;
const slab = lumpy(new THREE.BoxGeometry(0.975, 0.11, 0.95, 4, 1, 4), 0.05, 4), pole = new THREE.CylinderGeometry(0.036, 0.044, 0.8, 6), strip = new THREE.BoxGeometry(1, 1, 1);
const poleMat = new THREE.MeshLambertMaterial({ color: '#b98a58', flatShading: true }), slabMat = new THREE.MeshLambertMaterial({ color: '#a7a298', flatShading: true }), inMat = new THREE.MeshLambertMaterial({ color: '#8b8577', flatShading: true }), lineMat = new THREE.MeshLambertMaterial({ color: '#d9c493' });

/** The pieces that are there are solid, the ones still needed are ghosts. */
function arrange(group, sticks, stones, ghost) {
  group.clear();
  const put = (m, real) => { if (!real) { m.material = ghost; m.castShadow = m.receiveShadow = false; } group.add(m); };
  for (let i = 0; i < TABLE.stick; i++) {
    const m = new THREE.Mesh(pole, poleMat), a = i & 1 ? 1 : -1, b = i & 2 ? 1 : -1; m.castShadow = m.receiveShadow = true;
    if (i < 4) { m.scale.set(1.3, 0.92, 1.3); m.position.set(a * 0.84, 0.36, b * 0.34); m.rotation.set(b * -0.06, i * 2, a * 0.06); }
    else { m.scale.set(1.2, 2.3, 1.2); m.position.set(0, 0.67, a * 0.32); m.rotation.z = Math.PI / 2; }
    put(m, i < sticks);
  }
  for (let i = 0; i < TABLE.stone; i++) {
    const m = new THREE.Mesh(slab, slabMat); m.castShadow = m.receiveShadow = true; m.position.set(i ? 0.4875 : -0.4875, 0.765, 0); m.rotation.y = i * Math.PI; put(m, i < stones);
  }
  if (stones < TABLE.stone) return;      // the parts for materials are darker, with lines around the places for the crates
  const flat = (mat, w, h, l, x, z) => { const m = new THREE.Mesh(strip, mat); m.scale.set(w, h, l); m.position.set(x, 0.815 + h / 2, z); m.receiveShadow = true; group.add(m); };
  flat(inMat, 0.96, 0.014, 0.44, 0, 0.235);
  for (const { x } of BERTHS) { flat(inMat, 0.43, 0.014, 0.9, x, 0); for (const a of [-1, 1]) { flat(lineMat, 0.025, 0.02, 0.92, x + a * 0.2125, 0); flat(lineMat, 0.4, 0.02, 0.025, x, a * 0.4475); } }
}
export function ghostTable() {
  const object = new THREE.Group(), body = new THREE.Group(); body.rotation.y = Math.PI; object.add(body); let ok = null;      // turned, so that the bench is on the side of whoever places it
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(body, 0, 0, yes ? GHOST : BLOCKED); } } };
}

export class Tables extends Tops {
  constructor(scene, saved) { super(TOP); this.scene = scene; this.list = []; this.reset(saved); }
  reset(saved) { for (const t of this.list) this.scene.remove(t.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** ends: it has the shape that they have now. In older games they were smaller, and for a while larger, see reshape. */
  make({ x, z, turn = 0, stick = 0, stone = 0, load = [], ends = false }) {
    const t = { x, z, turn, stick, stone, load: load.map(it => ({ ...it })), ends, wide: 1.9, group: new THREE.Group() };
    t.group.position.set(x, groundAt(x, z), z); t.group.rotation.y = turn; this.dress(t); this.scene.add(t.group);
    return t;
  }
  dress(t) { arrange(t.group, t.stick, t.stone, GHOST); t.body = new THREE.Group(); t.group.add(t.body); t.pools = null; this.heap(t); }
  settle() {
    setPlaced('tables', this.list.filter(t => t.stick + t.stone).flatMap(t => [-0.55, -0.18, 0.18, 0.55].map(a => ({ ...this.place(t, a, 0), r: 0.44, top: HIGH + 0.02 }))));
  }
  done(t) { return t.stick >= TABLE.stick && t.stone >= TABLE.stone; }
  /** A place in the world, measured from the middle of a table. */
  own(t, p) { const dx = p.x - t.x, dz = p.z - t.z, s = Math.sin(t.turn), c = Math.cos(t.turn); return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  /** How far something is from the edge of a table. */
  apart(t, p, less = 0) { const { x, z } = this.own(t, p); return Math.hypot(Math.max(0, Math.abs(x) - LONG + less), Math.max(0, Math.abs(z) - DEEP + less)); }
  reach(pos) { return this.list.filter(t => this.apart(t, pos) < 1.25); }
  /** Points of it to aim at. */
  points(t) { const y = t.group.position.y + 0.75; return [-0.2, 0.2].flatMap(b => [-0.7, 0, 0.7].map(a => ({ ...this.place(t, a, b), y }))); }
  /** Whether someone stands in front of it. */
  atBench(t, pos) { return this.own(t, pos).z < 0; }
  /** Whether a look can be meant for a thing on it: from the front the materials only when it doesn't end on the bench, and from behind the tools only when it does. */
  meant(t, it, pos, eye, look) {
    const front = this.atBench(t, pos), tool = onBench(it); if (tool === front || look.y > -0.02) return tool === front;
    const far = (t.group.position.y + TOP.high - eye.y) / look.y, at = this.own(t, { x: eye.x + look.x * far, z: eye.z + look.z * far }); return front ? at.z > 0.05 || Math.abs(at.x) > EDGE : at.z < -0.05 && Math.abs(at.x) < EDGE;
  }
  /** doors: { x, z, q } of the door walls of houses, which have to stay free. */
  check(x, z, things, turn = 0, doors = []) {
    const at = { x, z, turn }, off = o => this.apart(at, o, o.house ? 0.14 : 0);      // walls are on the edges of the grid, so its edge may go into one that far
    if (doors.some(d => [-0.3, 0, 0.3].some(a => [-0.45, 0.45].some(b => { const s = Math.round(Math.sin(d.q * Math.PI / 2)), c = Math.round(Math.cos(d.q * Math.PI / 2)); return off({ x: d.x + c * a + s * b, z: d.z - s * a + c * b }) < 0.1; })))) return 'Keep the doorway free';
    const floor = groundAt(x, z); if ([[-0.9, -0.4], [-0.9, 0.4], [0.9, -0.4], [0.9, 0.4]].some(([a, b]) => { const p = this.place(at, a, b); return Math.abs(groundAt(p.x, p.z) - floor) > 0.06; })) return 'The ground has to be level';
    return this.list.some(t => Math.min(off(t), this.apart(t, at)) < 0.45) || obstaclesNear(x, z).some(o => (o.low ?? 0) < 1 && off(o) < o.r - 0.005) || things.some(o => off(o) < 0.12) ? 'Something is in the way' : null;
  }
  /** Tables of older games get the shape that they have now, and move to the closest place with room for that. things: what lies around. Gives what doesn't go on a table any more, as { kind, x, z }. */
  reshape(things, doors) {
    const left = [];
    for (const t of this.list.filter(t => !t.ends)) {
      this.list.splice(this.list.indexOf(t), 1); this.settle(); const cells = [], side = Math.abs(Math.sin(t.turn)) > 0.5, [dx, dz] = side ? [0.5, 0] : [0, 0.5];      // an odd number of squares deep
      for (let i = -8; i <= 8; i++) for (let k = -8; k <= 8; k++) { const x = Math.round(t.x - dx) + dx + i, z = Math.round(t.z - dz) + dz + k; cells.push({ x, z, off: Math.hypot(x - t.x, z - t.z) }); }
      const at = cells.sort((a, b) => a.off - b.off).find(c => !this.check(c.x, c.z, things, t.turn, doors)) ?? cells[0];
      t.ends = true; t.x = at.x; t.z = at.z; t.group.position.set(t.x, groundAt(t.x, t.z), t.z); this.list.push(t);
      const old = t.load; t.load = []; for (const { kind, wear } of old.sort((a, b) => isCrate(b.kind) - isCrate(a.kind))) { const at = isTool(kind) && !this.full(t) ? this.ready(t, kind) : this.fits(t, kind) ? this.stow(t, kind) : null; if (at) t.load.push({ ...at, ...(wear && { wear }) }); else left.push({ kind, ...this.place(t, 0, 1.6) }); }
      this.heap(t); this.settle();
    }
    return left;
  }
  // ---------- what lies on it ----------
  fits(t, kind) { return isCrate(kind) ? t.load.filter(it => isCrate(it.kind)).length < BERTHS.length : small(kind) && t.load.filter(it => !onBench(it) && small(it.kind)).length < LOOSE; }
  refusal(t, kind) { return isCrate(kind) ? 'There is only room for two crates' : small(kind) ? 'No room on the table' : 'The crafting table is for crates and small things'; }
  /** Crates stand crosswise at the ends, where nothing else gets in their way. */
  rest(kind, x, z, others) { return super.rest(kind, x, z, others.filter(o => !isCrate(o.kind))); }
  /** The place for a thing that is put on by hand, never on the bench. */
  settleAt(kind, x, z, turn, others) {
    const crates = others.filter(it => isCrate(it.kind));
    if (isCrate(kind)) { const free = BERTHS.filter(b => !crates.some(o => Math.abs(o.x - b.x) < 0.3)).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; return { kind, ...(free ?? BERTHS[0]), y: 0, turn: Math.PI / 2, ...(!free && { problem: this.refusal(null, kind) }) }; }
    if (!small(kind)) return { kind, x: 0, z: 0.2, y: 0, turn: 0, problem: this.refusal(null, kind) };
    const at = { x: Math.max(-0.9, Math.min(0.9, x)), z: Math.max(-0.4, Math.min(0.4, z)) }; if (Math.abs(at.x) > EDGE && crates.some(b => b.x * at.x > 0)) at.x = Math.sign(at.x) * 0.38;      // beside a crate
    if (Math.abs(at.x) < 0.56) { if (Math.abs(at.x) > 0.4) at.x = Math.sign(at.x) * 0.4; at.z = Math.max(0.1, at.z); }
    return { kind, ...at, y: this.rest(kind, at.x, at.z, others), turn };
  }
  spot(...look) { const s = super.spot(...look); if (s && isCrate(s.it.kind)) s.at.turn += s.it.turn; return s; }
  /** Finds a place by itself among the materials, behind the bench first. */
  stow(t, kind) {
    if (!small(kind) || isCrate(kind)) { const { problem, ...it } = this.settleAt(kind, -1, 0.2, 0, t.load); return it; }
    let best = null; for (const [x, z] of [...[0.14, 0.34].flatMap(z => [-0.36, -0.18, 0, 0.18, 0.36].map(x => [x, z])), ...[-0.78, 0.78].flatMap(x => [-0.3, 0, 0.3].map(z => [x, z]))]) { const it = this.settleAt(kind, x, z, Math.abs(x) < EDGE ? Math.PI / 2 + x * 0.4 : x * 0.3, t.load); if (!best || it.y < best.y - 0.01) best = it; }
    return best;
  }
  /** The place for the next finished tool: along the bench, on top of the others when that is full. */
  ready(t, kind) { const [best] = SLOTS.map(z => ({ z, y: this.rest(kind, 0.12, z, t.load.filter(onBench)) })).sort((a, b) => a.y - b.y || a.z - b.z); return { kind, x: 0.12, ...best, turn: Math.PI / 2 }; }
  /** Loose things make room for a crate. */
  put(t, it) {
    const moves = isCrate(it.kind) ? t.load.filter(o => small(o.kind) && inside(o, it)) : []; if (moves.length) t.load = t.load.filter(o => !moves.includes(o));
    super.put(t, it); for (const o of moves) Object.assign(o, this.stow(t, o.kind)) && t.load.push(o); if (moves.length) this.heap(t);
  }
  /** How many of a kind there are, loose and in the crates. */
  stock(t, kind) { return t.load.reduce((n, it) => n + (it.kind === kind ? 1 : inCrate(it.kind)?.kind === kind ? inCrate(it.kind).n : 0), 0); }
  /** All materials on it, as [kind, how many]. */
  materials(t) { const kinds = new Set(t.load.filter(it => !onBench(it)).map(it => inCrate(it.kind)?.kind ?? it.kind).filter(k => !isCrate(k))); return [...kinds].map(k => [k, this.stock(t, k)]).filter(([, n]) => n); }
  lacks(t, r) { return Object.entries(r.from).filter(([kind, n]) => this.stock(t, kind) < n); }
  /** Whether no more finished tools fit on the bench. */
  full(t) { return t.load.filter(onBench).length >= READY; }
  lay(x, z, turn) { this.list.push(this.make({ x, z, turn: turn + Math.PI, ends: true })); }
  takes(t, kind) { return kind in TABLE && t[kind] < TABLE[kind]; }
  add(t, kind) { t[kind]++; this.dress(t); this.settle(); }
  /** Makes something from the materials, the loose ones first. It comes to lie on the bench. */
  craft(t, r) {
    for (const kind in r.from) for (let n = 0; n < r.from[kind]; n++) { const it = t.load.findLast(it => it.kind === kind); if (it) this.off(t, it); else { const crate = t.load.find(it => inCrate(it.kind)?.kind === kind && inCrate(it.kind).n); this.turnInto(t, crate, unpacked(crate.kind)); } }
    for (let n = 0; n < (r.count ?? 1); n++) this.put(t, this.ready(t, r.makes));
  }
  remove(t) { this.scene.remove(t.group); this.list.splice(this.list.indexOf(t), 1); this.settle(); return { stick: t.stick, stone: t.stone }; }
  save() { return this.list.map(({ x, z, turn, stick, stone, load, ends }) => ({ x, z, turn, stick, stone, load, ends })); }
}
