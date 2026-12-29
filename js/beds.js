// Beds: a frame of planks on four legs of sticks, with wool to lie on. The player can sleep in one, and a worker who is hired gets one, see workers.js.
import * as THREE from 'three';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';

export const BED = { plank: 4, stick: 4, wool: 2 };
const HW = 0.39, HL = 0.9, HIGH = 0.28;      // half as wide and long as it is, and how high the boards lie. The head is at the back, where z is less
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), WOOD = ['#a8743f', '#96683a'].map(paint), LEG = paint('#b98a58'), SHEET = paint('#e9e0cb'), PILLOW = paint('#f6f0e2');
const BLANKETS = ['#5d7a68', '#8a4b3a', '#4f6a85', '#a3813f'].map(paint), box = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return g; };
const LEGS = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.07, b < 0 ? 0.78 : 0.5, 0.07, a * (HW - 0.035), b < 0 ? 0.39 : 0.25, b * (HL - 0.035)));
const BOARDS = [box(HW - 0.01, 0.05, HL * 2 - 0.08, -HW / 2, HIGH, 0), box(HW - 0.01, 0.05, HL * 2 - 0.08, HW / 2, HIGH, 0), box(HW * 2 - 0.12, 0.4, 0.045, 0, 0.54, 0.035 - HL), box(HW * 2 - 0.12, 0.22, 0.045, 0, 0.36, HL - 0.035)];
const SOFT = [[box(HW * 2 - 0.05, 0.12, HL * 2 - 0.14, 0, 0.365, 0), SHEET], [box(0.5, 0.09, 0.28, 0, 0.465, -0.66), PILLOW]], COVER = box(HW * 2 + 0.006, 0.05, 1.2, 0, 0.44, 0.24);
const FLEECE = paint('#f1ead9'), FLEECES = [0.02, 0.5].map(z => [box(HW * 2 + 0.05, 0.1, 0.46, 0, 0.475, z), box(HW * 1.5, 0.05, 0.36, 0, 0.545, z)]);
/** How high someone lies on it. */
export const LYING = 0.43;

function arrange(group, { plank, stick, wool = 0, x = 0, z = 0 }, ghost) {
  group.clear(); const add = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); return m; };
  LEGS.forEach((geo, i) => add(geo, LEG, stick > i)); BOARDS.forEach((geo, i) => add(geo, WOOD[i & 1], plank > i));
  // The first wool is the mattress and the pillow, the second one the blanket, each with a fleece on top.
  if (wool > 0) for (const [geo, mat] of SOFT) add(geo, mat, true); if (wool > 1) add(COVER, BLANKETS[Math.abs(Math.floor(x) * 3 + Math.floor(z)) % 4], true);
  FLEECES.forEach((list, i) => list.forEach(geo => add(geo, FLEECE, wool > i))); fuse(group);
}
export function ghostBed() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, { plank: 0, stick: 0 }, yes ? GHOST : BLOCKED); } } };
}
/** A place in the world, measured from the middle of a bed: side to its right or left, ahead towards its foot. */
export const besideBed = (b, side, ahead) => ({ x: b.x + Math.cos(b.turn) * side + Math.sin(b.turn) * ahead, z: b.z - Math.sin(b.turn) * side + Math.cos(b.turn) * ahead });

export class Beds {
  constructor(scene, saved) { this.scene = scene; this.list = []; this.reset(saved); }
  reset(saved) { for (const b of this.list) this.scene.remove(b.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** hired: who sleeps in it, as it is saved, see workers.js. kept: the player wants it for themselves. set: it came with a home from the build menu, and only those are for workers. offered: the player gave it back to workers. */
  make({ x, z, turn = 0, plank = 0, stick = 0, wool = 0, woolly, hired = null, set, kept = false, offered = false }) {
    if (!woolly && plank >= BED.plank && stick >= BED.stick) wool = BED.wool;      // finished before wool was a part of it
    const b = { x, z, turn, plank, stick, wool, hired, set, kept, offered, group: new THREE.Group() };
    b.group.position.set(x, groundAt(x, z), z); b.group.rotation.y = turn; arrange(b.group, b, GHOST); this.scene.add(b.group); return b;
  }
  settle() { setPlaced('beds', this.list.filter(b => b.plank + b.stick + b.wool).flatMap(b => [-0.54, 0, 0.54].map(d => ({ ...besideBed(b, 0, d), r: 0.36, top: 0.75 })))); }
  done(b) { return Object.keys(BED).every(k => b[k] >= BED[k]); }
  takes(b, kind) { return kind in BED && b[kind] < BED[kind]; }
  add(b, kind) { b[kind]++; arrange(b.group, b, GHOST); this.settle(); }
  left(b) { return `Bed: ${b.plank} of ${BED.plank} planks, ${b.stick} of ${BED.stick} sticks, ${b.wool} of ${BED.wool} wool`; }
  remove(b) { this.scene.remove(b.group); this.list.splice(this.list.indexOf(b), 1); this.settle(); return { plank: b.plank, stick: b.stick, ...(b.wool && { wool: b.wool }) }; }
  /** set: which home it was placed with, see layHome in houses.js. */
  lay(x, z, turn, set) { this.list.push(this.make({ x, z, turn, set, woolly: true })); }
  /** doors: { x, z, q } of the doors of houses, which have to stay free. */
  check(x, z, turn, things, doors) {
    const off = o => { const dx = o.x - x, dz = o.z - z, a = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)), b = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)); return Math.hypot(Math.max(0, a - HW), Math.max(0, b - HL)); };      // it can stand right against a wall
    if (doors.some(d => [-0.3, 0, 0.3].some(a => [-0.45, 0.45].some(b => { const s = Math.round(Math.sin(d.q * Math.PI / 2)), c = Math.round(Math.cos(d.q * Math.PI / 2)); return off({ x: d.x + c * a + s * b, z: d.z - s * a + c * b }) < 0.1; })))) return 'Keep the doorway free';
    return obstaclesNear(x, z).some(o => (!o.house || (o.low ?? 0) < 1) && off(o) < o.r - 0.005) || things.some(o => off(o) < 0.12) ? 'Something is in the way' : null;
  }
  points(b) { return [-0.55, 0, 0.55].map(d => ({ ...besideBed(b, 0, d), y: b.group.position.y + 0.42 })); }
  reach(pos) { return this.list.filter(b => { const dx = pos.x - b.x, dz = pos.z - b.z, c = Math.cos(b.turn), s = Math.sin(b.turn); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - HW), Math.max(0, Math.abs(dx * s + dz * c) - HL)) < 1.4 && Math.abs(pos.y - b.group.position.y) < 1.5; }); }
  clearings() { return this.list.map(b => ({ x: b.x, z: b.z, wide: 1.5 })); }
  update(pos, far) { for (const b of this.list) b.group.visible = Math.hypot(b.x - pos.x, b.z - pos.z) < far; }
  save() { return this.list.map(({ x, z, turn, plank, stick, wool, hired, set, kept, offered }) => ({ x, z, turn, plank, stick, wool, woolly: true, ...(set && { set }), ...(kept && { kept }), ...(offered && { offered }), ...(hired && { hired }) })); }
}
