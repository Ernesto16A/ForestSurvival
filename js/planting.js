// Holes dug with the shovel and the saplings planted in them. A sapling grows for a day of game time and is then a tree like
// any other, which the world draws from there on, see setPlanted in world.js. A berry bush sapling becomes a berry bush, see bushes.js.
import * as THREE from 'three';
import { addPlanted, groundAt, lumpy, obstaclesNear, plantedId, setPlaced, setPlanted, treeModel } from './world.js';
import { bushModel } from './bushes.js';
import { CELL, fit } from './grid.js';
import { BLOCKED, GHOST } from './fires.js';
import { grownFor } from './fields.js';

export const DEPTH = 3;                      // how many digs make a hole that is deep enough
/** What can be planted: the kinds of items, and what they are called once they are in the ground. */
export const SEEDS = { sapling: 'Sapling', berry: 'Berry bush' };
const DAY = 1440, SMALL = 0.08, BUSH = 0.35, STEP = 0.02;      // DAY: game minutes until a tree is grown. SMALL, BUSH: how big a sapling of a tree and of a bush is, compared to the grown one. STEP: how much it grows before it is drawn again
const ROOM = 2, LIFT = 0.3;                  // ROOM: metres to the next tree or hole. LIFT: how much of its growth a sapling may have when it is dug up again
const earth = new THREE.MeshLambertMaterial({ color: '#6b4a2e', flatShading: true }), dark = [0, 1, 2, 3].map(k => new THREE.MeshLambertMaterial({ color: ['#6b4a2e', '#57391f', '#3d2715', '#24160b'][k] })), leaf = new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true });
const pit = new THREE.CircleGeometry(0.33, 9); pit.rotateX(-Math.PI / 2);
const rim = (() => { const g = new THREE.TorusGeometry(0.37, 0.09, 5, 11); g.rotateX(Math.PI / 2); g.scale(1, 0.7, 1); return lumpy(g, 0.35, 3); })();
const heap = (() => { const g = new THREE.IcosahedronGeometry(0.3, 1); g.scale(1, 0.45, 1); return lumpy(g, 0.4, 8); })();
const frame = (() => { const g = new THREE.RingGeometry(0.42, 0.47, 28); g.rotateX(-Math.PI / 2); return g; })();
export const dirt = earth, damp = new THREE.MeshLambertMaterial({ color: '#3f2a1a', flatShading: true });

/** The whole tree as one shape, so that a wood full of saplings is quick to draw. */
function shapeOf(pieces) {
  const at = [], color = [], v = new THREE.Vector3(), m = new THREE.Matrix4();
  for (const p of pieces) { m.fromArray(p.m); const g = p.geo.index ? p.geo.toNonIndexed() : p.geo, from = g.attributes.position; for (let i = 0; i < from.count; i++) { v.fromBufferAttribute(from, i).applyMatrix4(m); at.push(v.x, v.y, v.z); color.push(p.color.r, p.color.g, p.color.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.computeVertexNormals(); return g;
}

export class Planting {
  constructor(scene, saved) {
    this.scene = scene; this.list = []; this.now = 0; this.onBush = null;      // onBush({ id, x, z, seed }): a bush is fully grown
    this.marker = new THREE.Mesh(frame, GHOST); this.marker.position.y = 0.06; this.marker.renderOrder = 2; this.marker.visible = false; scene.add(this.marker);
    this.reset(saved);
  }
  /** Before the trees are reset, since those need to know the planted ones. */
  reset(saved) {
    for (const p of this.list) this.discard(p);
    this.grown = [...(saved?.grown ?? [])]; this.next = saved?.next ?? 0; setPlanted(this.grown);
    this.list = (saved?.list ?? []).map(p => this.make({ ...p })); this.changed(); this.show(null);
  }
  /** list: { x, z, deep } for a hole, { x, z, seed, at } for a sapling, with berry: true for one of a berry bush. at: when it was planted, in game minutes. wet: when it was watered. */
  save() { return { list: this.list.map(({ x, z, deep, seed, at, wet, berry }) => seed === undefined ? { x, z, deep } : { x, z, seed, at, ...(wet !== undefined && { wet }), ...(berry && { berry }) }), grown: this.grown, next: this.next }; }

  make(p) {
    p.group = new THREE.Group(); p.group.position.set(p.x, 0, p.z); p.group.rotation.y = (p.x * 7 + p.z * 13) % 6; this.scene.add(p.group);
    p.pit = new THREE.Mesh(pit, dark[0]); p.pit.position.y = 0.03; p.rim = new THREE.Mesh(rim, earth); p.heap = new THREE.Mesh(heap, earth); p.group.add(p.pit, p.rim, p.heap); for (const m of [p.rim, p.heap]) m.castShadow = m.receiveShadow = true;
    if (this.isYoung(p)) this.sprout(p);
    this.pose(p); return p;
  }
  sprout(p) { const { pieces, solid } = (p.berry ? bushModel : treeModel)(p.seed); p.solid = solid; p.tree = new THREE.Mesh(shapeOf(pieces), leaf); p.tree.castShadow = p.tree.receiveShadow = true; p.tree.rotation.y = -p.group.rotation.y; p.group.add(p.tree); p.drawn = 0; }
  discard(p) { this.scene.remove(p.group); p.tree?.geometry.dispose(); }
  pose(p) {
    const young = this.isYoung(p), s = p.deep / DEPTH;
    p.pit.visible = p.rim.visible = !young;
    p.heap.material = young && p.wet !== undefined ? damp : earth;
    if (young) { p.heap.position.set(0, 0, 0); p.heap.scale.setScalar(1); p.drawn = this.size(p); p.tree.scale.setScalar(p.drawn); }
    else { p.pit.material = dark[p.deep]; p.pit.scale.setScalar(0.7 + s * 0.3); p.rim.scale.set(0.7 + s * 0.3, 0.4 + s * 0.6, 0.7 + s * 0.3); p.heap.position.set(0.52, 0, 0.1); p.heap.scale.setScalar(0.35 + s * 0.5); }
  }
  /** After something was dug, planted or has grown: what is solid. */
  changed() {
    setPlaced('young', this.list.filter(p => this.isYoung(p) && p.solid).map(p => { const k = p.drawn, big = k > 0.3; return { x: p.x, z: p.z, r: Math.max(0.07, p.solid.r * k), top: big ? Infinity : 0.35, young: true, ...(big && { crown: p.solid.crown * k, wide: p.solid.wide * k }) }; }));
  }

  isYoung(p) { return p.seed !== undefined; }
  isReady(p) { return !this.isYoung(p) && p.deep >= DEPTH; }
  /** How far a sapling is, from 0 to 1. */
  growth(p) { return Math.max(0, Math.min(1, grownFor(p, this.now) / DAY)); }
  /** Water makes it grow twice as fast from then on. Once is enough. */
  dry(p) { return this.isYoung(p) && p.wet === undefined; }
  pour(p) { p.wet = this.now; this.pose(p); }
  size(p) { const small = p.berry ? BUSH : SMALL; return small + (1 - small) * this.growth(p); }
  /** The kind of item that was planted. */
  kindOf(p) { return p.berry ? 'berry' : 'sapling'; }
  canLift(p) { return this.isYoung(p) && this.growth(p) < LIFT; }

  reach(pos) { return this.list.filter(p => Math.hypot(p.x - pos.x, p.z - pos.z) < 2.3); }
  points(p) { return (p.berry ? [0.15, 0.4] : this.isYoung(p) ? [0.1, 0.4, ...[0.9, 1.5].filter(y => y < p.drawn * 6)] : [0.05]).map(y => ({ x: p.x, y, z: p.z })); }
  /** Whether something of these lies within so many metres. */
  close(x, z, far) { return this.list.some(p => Math.hypot(p.x - x, p.z - z) < far); }

  /** The cell of the grid a new hole would be in, for a place the player looks at, with the reason why it can't be there or null. things: what lies on the ground. */
  find(at, y, things) {
    const { x, z } = fit(at.x, at.z, 0, [1, 1]), far = o => Math.hypot(o.x - x, o.z - z);
    const problem = y > 0.15 || groundAt(x, z) > 0.05 ? 'You can only dig in the ground'
      : obstaclesNear(x, z).some(o => (o.tree || o.young) && far(o) < ROOM + (o.r > 0.6 ? 0.5 : 0)) ? 'Too close to a tree' : this.list.some(p => far(p) < ROOM) ? 'Too close to another hole'
      : obstaclesNear(x, z).some(o => far(o) < o.r + CELL * 0.75) || things.some(o => far(o) < 0.5) ? 'Something is in the way' : null;
    return { x, z, problem };
  }
  /** Shows where the next hole would be, or nothing. */
  show(spot) { this.marker.visible = !!spot; if (spot) { this.marker.position.x = spot.x; this.marker.position.z = spot.z; this.marker.material = spot.problem ? BLOCKED : GHOST; } }

  /** One dig with the shovel: in a new place, deeper in a hole, or to fill one that is done. A sapling comes out again: that gives its kind. Gives 'filled' when the ground is level again. */
  dig(p, power = 1) {
    if (!this.list.includes(p)) { this.list.push(p = this.make({ x: p.x, z: p.z, deep: Math.min(DEPTH, power) })); this.changed(); return p.deep; }
    if (this.isYoung(p)) { if (!this.canLift(p)) return null; const kind = this.kindOf(p); delete p.berry; p.tree.geometry.dispose(); p.group.remove(p.tree); delete p.tree; delete p.seed; delete p.at; delete p.wet; p.deep = DEPTH; this.pose(p); this.changed(); return kind; }
    if (p.deep < DEPTH) { p.deep = Math.min(DEPTH, p.deep + power); this.pose(p); return p.deep; }
    this.discard(p); this.list.splice(this.list.indexOf(p), 1); this.changed(); return 'filled';
  }
  /** Takes it away, with nothing left. */
  clear(p) { this.discard(p); this.list.splice(this.list.indexOf(p), 1); this.changed(); }
  plant(p, kind = 'sapling') { delete p.deep; if (kind === 'berry') p.berry = true; p.seed = Math.floor(Math.random() * 2 ** 31); p.at = this.now; this.sprout(p); this.pose(p); this.changed(); }

  /** For placing a held sapling with the right mouse button: the hole that is looked at, like spot() in tops.js, or null. */
  spot(kind, at) {
    if (!(kind in SEEDS)) return null;
    const p = this.list.filter(p => this.isReady(p) && Math.hypot(p.x - at.x, p.z - at.z) < 0.75).sort((a, b) => Math.hypot(a.x - at.x, a.z - at.z) - Math.hypot(b.x - at.x, b.z - at.z))[0];
    return p ? { on: this, holder: p, at: { kind, x: p.x, z: p.z, y: 0.25, pose: new THREE.Quaternion() }, problem: null } : null;
  }
  put(p, it) { this.plant(p, it.kind); }

  /** Where the grass stays low: the closest ones. A tree that has come up some way doesn't need it. */
  clearings(pos) { return [...this.list.filter(p => !this.isYoung(p) || p.drawn < 0.3 || p.berry), ...(this.marker.visible ? [this.marker.position] : [])].map(p => ({ x: p.x, z: p.z, wide: 1.25 })).sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z)).slice(0, 5); }
  /** Lets everything grow until now, in game minutes. */
  update(now, pos, far) {
    this.now = now; let moved = false;
    for (const p of [...this.list]) {
      p.group.visible = Math.hypot(p.x - pos.x, p.z - pos.z) < far; if (!this.isYoung(p)) continue;
      if (grownFor(p, now) >= DAY) {
        const t = { id: plantedId(p.x, p.z, this.next++), x: p.x, z: p.z, seed: p.seed }; this.discard(p); this.list.splice(this.list.indexOf(p), 1); if (p.berry) this.onBush?.(t); else { this.grown.push(t); addPlanted(t); } moved = true;
      } else if (Math.abs(this.size(p) - p.drawn) > STEP) { this.pose(p); moved = true; }
    }
    if (moved) this.changed();
  }
}
