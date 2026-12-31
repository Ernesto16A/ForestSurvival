// Loose ore, coal, stones, crops and seeds as one heap: in a tipper, in a bunker and on the ground.
import * as THREE from 'three';
import { handItem, isMass, layDown, nameOf, namesOf } from './items.js';

const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true });
export const HEAPS = { stone: paint('#b3aea2'), ore: paint('#9a5232'), copperore: paint('#5f8f7e'), zincore: paint('#8398b8'), sand: paint('#dcc48a'), coal: paint('#4a4b54'),
  wheat: paint('#d9b04e'), corn: paint('#eebf35'), carrot: paint('#d9702c'), potato: paint('#a97c45'), berries: paint('#b32631'), seeds: paint('#c2a068'), cornseed: paint('#7f9a4a') };
/** Many of one of those, in words. */
export const massOf = kind => isMass(kind) ? nameOf(kind) : namesOf(kind);
/** Whether something is carried loose, not on a flatbed. */
export const isBulk = kind => kind in HEAPS;
const PIECES = 60, X = 8, Z = 10;
/** How far a piece that lies there reaches from its middle, whichever way it is turned. */
function reachOf(kind, geometry) {
  const at = geometry.attributes.position, v = new THREE.Vector3(), e = new THREE.Euler(); layDown(kind, 0, e); let r = 0; for (let i = 0; i < at.count; i++) r = Math.max(r, Math.hypot(v.fromBufferAttribute(at, i).applyEuler(e).x, v.z)); return r + 0.02;
}

/** A heap that grows. wide, long: how much ground it covers, high: how high its top is when it is full. open: it runs out to nothing at +z. round: it stands free, runs out on all sides, and gets wider as it grows. */
export class Heap {
  constructor(wide, long, high, open = false, round = false) {
    this.high = high; this.round = round; this.half = [wide / 2, long / 2]; this.open = open; this.group = new THREE.Group(); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const g = new THREE.PlaneGeometry(wide, long, X, Z).rotateX(-Math.PI / 2), at = g.attributes.position;
    for (let i = 0; i < at.count; i++) {
      if (round) { const u = at.getX(i), v = at.getZ(i), k = Math.max(Math.abs(u), Math.abs(v)) / (Math.hypot(u, v) || 1); at.setX(i, u * k); at.setZ(i, v * k); }      // the square becomes a circle
      const x = at.getX(i) / wide * 2, z = at.getZ(i) / long * 2, dome = round ? Math.max(0, 1 - Math.hypot(x, z)) ** 0.85 : (1 - 0.32 * x * x) * (open ? Math.min(1, Math.max(0, (1 - z) / 1.25)) ** 0.8 : 1 - 0.32 * z * z);
      at.setY(i, dome * (0.88 + rnd() * 0.12)); if (round ? Math.hypot(x, z) < 0.99 : Math.abs(x) < 0.99 && Math.abs(z) < 0.99) { at.setX(i, at.getX(i) + (rnd() - 0.5) * wide / X * 0.6); at.setZ(i, at.getZ(i) + (rnd() - 0.5) * long / Z * 0.6); }
    }
    this.mound = new THREE.Mesh(g, HEAPS.stone); this.mound.castShadow = this.mound.receiveShadow = true; this.group.add(this.mound);
    this.spots = Array.from({ length: PIECES }, () => { const i = 1 + Math.floor(rnd() * (X - 1)) + (1 + Math.floor(rnd() * (Z - 1))) * (X + 1); return { x: at.getX(i), y: at.getY(i), z: at.getZ(i), turn: rnd() * 6 }; });
    this.pieces = {}; this.set(null, 0);
  }
  /** full: how full it is, from 0 to 1. n: how many pieces it really is, so that a tiny one shows each of them. */
  set(kind, full, n = 0) {
    this.group.visible = full > 0; for (const k in this.pieces) this.pieces[k].visible = false; if (!full) return;
    const grown = this.round ? Math.cbrt(full) : 1, high = 0.06 + (this.round ? grown : full) * this.high; this.mound.material = HEAPS[kind]; this.mound.scale.set(grown, high, grown); this.mound.visible = full > (this.round ? 0.008 : 0.04);
    if (!this.pieces[kind]) { const o = handItem(kind), p = this.pieces[kind] = new THREE.InstancedMesh(o.geometry, o.material, PIECES); p.frustumCulled = false; p.castShadow = true; this.group.add(p); }
    const p = this.pieces[kind], m = new THREE.Matrix4(), e = new THREE.Euler(); p.visible = true; p.count = Math.min(PIECES, Math.max(Math.ceil(full * 400), Math.min(n, 12)));
    // Long pieces, like ears of wheat, keep away from the sides that they would stick out through.
    const [w, l] = this.half, r = p.reach ??= reachOf(kind, p.geometry), inside = (v, half) => Math.max(Math.min(0, r - half), Math.min(Math.max(0, half - r), v)), top = (x, z) => (1 - 0.32 * (x / w) ** 2) * (this.open ? Math.min(1, Math.max(0, (1 - z / l) / 1.25)) ** 0.8 : 1 - 0.32 * (z / l) ** 2);
    for (let i = 0; i < p.count; i++) { const s = this.spots[i], x = this.round ? s.x : inside(s.x, w), z = this.round ? s.z : this.open ? Math.max(Math.min(0, r - l), s.z) : inside(s.z, l), y = x === s.x && z === s.z ? s.y : s.y * top(x, z) / Math.max(0.1, top(s.x, s.z)); p.setMatrixAt(i, (layDown(kind, s.turn, e), m.makeRotationFromEuler(e)).setPosition(x * grown, (this.mound.visible ? y * high : 0) + 0.04, z * grown)); } p.instanceMatrix.needsUpdate = true;
  }
}
