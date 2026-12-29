// Office desks: a table of planks on legs of sticks, with drawers, papers and a chair with wool on it. The player sits down at one to go through the
// contracts of all workers, see openDesk in main.js.
import * as THREE from 'three';
import { allNear, groundAt, setAloft, setPlaced } from './world.js';
import { BASE, STOREY } from './houses.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';

export const DESK = { plank: 6, stick: 4, wool: 1 };
const HW = 0.78, HL = 0.82;      // half as wide and long as it is. The chair is where z is more, the player sits looking towards less
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), WOOD = ['#a8743f', '#96683a'].map(paint), LEG = paint('#b98a58'), DARK = paint('#6f4a28'), FLEECE = paint('#f1ead9'), PAPER = paint('#f4ead0'), INK = paint('#2c3a4a'), KNOB = paint('#d3dbe0');
const box = (w, h, l, x, y, z, turn = 0) => { const g = new THREE.BoxGeometry(w, h, l); if (turn) g.rotateY(turn); g.translate(x, y, z); return g; };
const BACK = -0.45, HIGH = 0.74, SEAT = 0.44, CHAIR = 0.42;      // BACK, HIGH: the middle and the height of the tabletop. SEAT, CHAIR: how high the seat is, and where its middle is
// One mesh for each plank and stick: the tabletop, the drawers on both sides, the seat, and the back of the chair.
const PLANKS = [box(1.5, 0.05, 0.34, 0, HIGH - 0.025, BACK - 0.175), box(1.5, 0.05, 0.34, 0, HIGH - 0.025, BACK + 0.175), box(0.36, 0.5, 0.56, -0.5, 0.43, BACK), box(0.36, 0.5, 0.56, 0.5, 0.43, BACK), box(0.46, 0.045, 0.44, 0, SEAT - 0.0225, CHAIR), box(0.44, 0.3, 0.04, 0, 0.83, CHAIR + 0.215)];
const STICKS = [[box(0.06, 0.18, 0.06, -0.64, 0.09, BACK - 0.22), box(0.06, 0.18, 0.06, -0.36, 0.09, BACK - 0.22), box(0.06, 0.18, 0.06, 0.36, 0.09, BACK - 0.22), box(0.06, 0.18, 0.06, 0.64, 0.09, BACK - 0.22)],
  [box(0.06, 0.18, 0.06, -0.64, 0.09, BACK + 0.22), box(0.06, 0.18, 0.06, -0.36, 0.09, BACK + 0.22), box(0.06, 0.18, 0.06, 0.36, 0.09, BACK + 0.22), box(0.06, 0.18, 0.06, 0.64, 0.09, BACK + 0.22)],
  [box(0.05, SEAT - 0.045, 0.05, -0.2, (SEAT - 0.045) / 2, CHAIR - 0.18), box(0.05, SEAT - 0.045, 0.05, 0.2, (SEAT - 0.045) / 2, CHAIR - 0.18)], [box(0.05, 0.95, 0.05, -0.2, 0.475, CHAIR + 0.25), box(0.05, 0.95, 0.05, 0.2, 0.475, CHAIR + 0.25)]];
const WOOLS = [box(0.42, 0.06, 0.38, 0, SEAT + 0.03, CHAIR - 0.02)];
/** What is there once it is finished: the fronts of the drawers, and what lies on the table. */
const EXTRAS = [...[-0.5, 0.5].flatMap(x => [0.56, 0.32].flatMap(y => [[box(0.3, 0.19, 0.02, x, y, BACK + 0.285), DARK], [box(0.07, 0.025, 0.02, x, y, BACK + 0.302), KNOB]])),
  [box(0.21, 0.035, 0.29, -0.5, HIGH + 0.0175, BACK - 0.02, 0.15), PAPER], [box(0.21, 0.006, 0.29, 0.02, HIGH + 0.003, BACK + 0.1, -0.06), PAPER], [box(0.07, 0.08, 0.07, 0.3, HIGH + 0.04, BACK - 0.12), INK], [box(0.012, 0.16, 0.012, 0.3, HIGH + 0.14, BACK - 0.12), FLEECE]];

function arrange(group, d, ghost) {
  group.clear(); const add = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); };
  STICKS.forEach((list, i) => list.forEach(geo => add(geo, LEG, d.stick > i))); PLANKS.forEach((geo, i) => add(geo, WOOD[i & 1], d.plank > i)); WOOLS.forEach((geo, i) => add(geo, FLEECE, d.wool > i));
  if (Object.keys(DESK).every(k => d[k] >= DESK[k])) for (const [geo, mat] of EXTRAS) add(geo, mat, true); fuse(group);
}
export function ghostDesk() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, { plank: 0, stick: 0, wool: 0 }, yes ? GHOST : BLOCKED); } } };
}
const beside = (d, side, ahead) => ({ x: d.x + Math.cos(d.turn) * side + Math.sin(d.turn) * ahead, z: d.z - Math.sin(d.turn) * side + Math.cos(d.turn) * ahead });

export class Desks {
  constructor(scene, saved) { this.scene = scene; this.list = []; this.reset(saved); }
  reset(saved) { for (const d of this.list) this.scene.remove(d.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** y: how high the floor is that it stands on, for the ones upstairs. */
  make({ x, z, y = 0, turn = 0, plank = 0, stick = 0, wool = 0 }) {
    const d = { x, z, y, turn, plank, stick, wool, group: new THREE.Group() };
    d.group.position.set(x, y || groundAt(x, z), z); d.group.rotation.y = turn; arrange(d.group, d, GHOST); this.scene.add(d.group); return d;
  }
  settle() {
    const solid = this.list.filter(d => d.plank + d.stick + d.wool).flatMap(d => [...[-0.45, 0, 0.45].map(s => ({ ...beside(d, s, BACK), r: 0.34, top: d.y + 0.8 })), { ...beside(d, 0, CHAIR), r: 0.26, top: d.y + 0.95 }].map(o => d.y ? { ...o, up: true, low: d.y } : o));
    setPlaced('desks', solid.filter(o => !o.up)); setAloft(solid.filter(o => o.up));
  }
  done(d) { return Object.keys(DESK).every(k => d[k] >= DESK[k]); }
  takes(d, kind) { return kind in DESK && d[kind] < DESK[kind]; }
  add(d, kind) { d[kind]++; arrange(d.group, d, GHOST); this.settle(); }
  left(d) { return `Office desk: ${d.plank} of ${DESK.plank} planks, ${d.stick} of ${DESK.stick} sticks, ${d.wool} of ${DESK.wool} wool`; }
  remove(d) { this.scene.remove(d.group); this.list.splice(this.list.indexOf(d), 1); this.settle(); return { plank: d.plank, stick: d.stick, wool: d.wool }; }
  lay(x, z, turn, y = 0) { this.list.push(this.make({ x, z, turn, y: y > 0.5 ? y : 0 })); }
  /** Whether one stands on a floor of a house. */
  on(p) { return p.type === 'floor' && this.list.some(d => d.y && Math.abs(d.y - BASE - p.level * STOREY) < 0.5 && this.over(d, p.x, p.z)); }
  /** Whether it reaches over the tile around a point. */
  over(d, x, z) { const side = Math.abs(Math.sin(d.turn)) > 0.5, hw = side ? HL : HW, hl = side ? HW : HL; return Math.abs(d.x - x) < 1 + hw && Math.abs(d.z - z) < 1 + hl; }
  /** doors: { x, z, q, level } of the door walls of houses, which have to stay free. y: the floor it would stand on. */
  check(x, z, turn, things, doors, y = 0) {
    const up = y > 0.5; doors = doors.filter(d => up ? Math.abs(BASE + d.level * STOREY - y) < 1 : !d.level); things = things.filter(o => Math.abs((o.y ?? 0) - y) < 1.3);
    const off = o => { const dx = o.x - x, dz = o.z - z, a = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)), b = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)); return Math.hypot(Math.max(0, a - HW), Math.max(0, b - HL)); };      // it can stand right against a wall
    if (doors.some(d => [-0.3, 0, 0.3].some(a => [-0.45, 0.45].some(b => { const s = Math.round(Math.sin(d.q * Math.PI / 2)), c = Math.round(Math.cos(d.q * Math.PI / 2)); return off({ x: d.x + c * a + s * b, z: d.z - s * a + c * b }) < 0.1; })))) return 'Keep the doorway free';
    return allNear(x, z).some(o => (up ? (o.low ?? 0) < y + 1 && (o.top ?? 9) > y + 0.05 : (o.low ?? 0) < 1) && off(o) < o.r - 0.005) || things.some(o => off(o) < 0.12) ? 'Something is in the way' : null;
  }
  /** Where someone sits: a place, and which way they look. */
  chair(d) { return { ...beside(d, 0, CHAIR - 0.04), y: d.group.position.y, facing: d.turn + Math.PI }; }
  points(d) { const y = d.group.position.y; return [...[-0.5, 0, 0.5].map(s => ({ ...beside(d, s, BACK), y: y + 0.65 })), { ...beside(d, 0, CHAIR), y: y + 0.55 }]; }
  reach(pos) { return this.list.filter(d => { const dx = pos.x - d.x, dz = pos.z - d.z, c = Math.cos(d.turn), s = Math.sin(d.turn); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - HW), Math.max(0, Math.abs(dx * s + dz * c) - HL)) < 1.4 && Math.abs(pos.y - d.group.position.y) < 1.5; }); }
  clearings() { return this.list.map(d => ({ x: d.x, z: d.z, wide: 1.6 })); }
  update(pos, far) { for (const d of this.list) d.group.visible = Math.hypot(d.x - pos.x, d.z - pos.z) < far; }
  save() { return this.list.map(({ x, z, y, turn, plank, stick, wool }) => ({ x, z, ...(y && { y }), turn, plank, stick, wool })); }
}
