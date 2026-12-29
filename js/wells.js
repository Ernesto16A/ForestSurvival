// Wells: a round wall of stones with a small roof on two posts. The player drinks there. It never runs dry.
import * as THREE from 'three';
import { TALL, groundAt, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { block } from './furnaces.js';

export const WELL = { stone: 8, log: 2, plank: 4 };
const R = 0.82, HIGH = 0.34, POST = 2.05, SLANT = 0.62;      // SLANT: how steep the roof is, as an angle
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true });
const STONES = ['#a39e93', '#b3aea2', '#948f85', '#aaa498'].map(paint), WOOD = paint('#7a5232'), BOARDS = ['#a8743f', '#96683a'].map(paint), ROPE = paint('#cdb588'), IRON = paint('#4b4f55'), WATER = new THREE.MeshLambertMaterial({ color: '#2f6f7d' }), DARK = new THREE.MeshLambertMaterial({ color: '#3b3831', side: THREE.BackSide });
const pole = (r, long, x, y, z, way) => { const g = new THREE.CylinderGeometry(r, r, long, 8); if (way) g.rotateZ(Math.PI / 2); g.translate(x, y, z); return g; };
/** Two rings of four blocks. */
const WALL = Array.from({ length: 8 }, (_, i) => { const k = i >> 2, from = i % 4 * Math.PI / 2 + k * 0.7; return block(from, from + Math.PI / 2 - 0.03, R - k * 0.03 + i % 2 * 0.02, 0.24, k * HIGH, HIGH); });
/** Each log is a post, and half of the beam that the rope hangs from. */
const POSTS = [-1, 1].map(s => [pole(0.075, POST, s * (R - 0.1), POST / 2, 0), pole(0.07, R - 0.1, s * (R - 0.1) / 2, 1.42, 0, true)]);
/** The roof: two boards on each side. */
const ROOF = [0, 1, 2, 3].map(i => { const s = i & 1 ? 1 : -1, g = new THREE.BoxGeometry(2.05 - (i >> 1) * 0.006, 0.05, 0.42); g.translate(0, 0, s * (0.2 + (i >> 1) * 0.4)); g.rotateX(s * SLANT); g.translate(0, POST + 0.16 - (i >> 1) * 0.015, 0); return g; });
const pool = new THREE.CircleGeometry(R - 0.2, 14), shaft = new THREE.CylinderGeometry(R - 0.23, R - 0.23, HIGH * 2, 14, 1, true); pool.rotateX(-Math.PI / 2); pool.translate(0, 0.3, 0); shaft.translate(0, HIGH, 0);
/** The rope, the bucket and the crank, which are there once the rest is. */
const GEAR = [[pole(0.095, 0.3, 0, 1.42, 0, true), ROPE], [pole(0.014, 0.42, 0.06, 1.16, 0.08), ROPE], [(() => { const g = new THREE.CylinderGeometry(0.15, 0.115, 0.24, 9); g.translate(0.06, 0.86, 0.08); return g; })(), BOARDS[0]], [pole(0.125, 0.01, 0.06, 0.978, 0.08), WATER], [pole(0.02, 0.22, R + 0.05, 1.42, 0, true), IRON], [pole(0.02, 0.26, R + 0.15, 1.31, 0), IRON], [pole(0.028, 0.18, R + 0.23, 1.18, 0, true), WOOD]];

/** The tap for hoses: a pipe through the wall with a valve and a coupling. It can go on two sides, 1 or -1 along z. IRON_TAP: how many iron bars one takes. */
export const TAP_AT = { high: 0.44, out: 1.12 }; const IRON_TAP = 1, SIDES = [1, -1], NEAR = 6;
const TAP = (() => {
  const y = TAP_AT.high, tube = (r, long, z) => { const g = new THREE.CylinderGeometry(r, r, long, 10); g.rotateX(Math.PI / 2); g.translate(0, y, z); return g; }, plate = new THREE.BoxGeometry(0.24, 0.24, 0.05); plate.translate(0, y, 0.85);
  const stem = new THREE.CylinderGeometry(0.018, 0.018, 0.12, 6); stem.translate(0, y + 0.1, 0.97); const wheel = new THREE.TorusGeometry(0.075, 0.018, 5, 10); wheel.rotateX(Math.PI / 2); wheel.translate(0, y + 0.16, 0.97);
  return [[tube(0.045, 0.32, 0.95), paint('#8b9296')], [plate, IRON], [stem, IRON], [tube(0.07, 0.1, 1.07), paint('#c98a2e')], [wheel, paint('#b8432c')]];
})();
const see = opacity => new THREE.MeshBasicMaterial({ color: opacity > 0.6 ? '#a9deff' : '#7cc8ff', transparent: true, opacity, depthWrite: false }); export const FAINT = see(0.45), CLEAR = see(0.8);
export function tapModel(side, mat) { const g = new THREE.Group(); for (const [geo, own] of TAP) { const m = new THREE.Mesh(geo, mat ?? own); m.castShadow = m.receiveShadow = !mat; g.add(m); } if (side < 0) g.rotation.y = Math.PI; return g; }

function arrange(group, { stone, log, plank, taps = [] }, ghost) {
  group.clear(); const add = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); };
  WALL.forEach((geo, i) => add(geo, STONES[i * 7 % 4], stone > i)); POSTS.forEach((list, i) => list.forEach(geo => add(geo, WOOD, log > i))); ROOF.forEach((geo, i) => add(geo, BOARDS[(i >> 1) % 2], plank > i));
  if (stone >= WELL.stone) { add(pool, WATER, true); add(shaft, DARK, true); }
  if (Object.entries(WELL).every(([k, n]) => ({ stone, log, plank })[k] >= n)) { for (const [geo, mat] of GEAR) add(geo, mat, true); for (const s of taps) group.add(tapModel(s)); }
}
export function ghostWell() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, { stone: 0, log: 0, plank: 0 }, yes ? GHOST : BLOCKED); } } };
}

export class Wells {
  constructor(scene, saved) { this.scene = scene; this.list = []; this.ghosts = SIDES.map(s => { const g = new THREE.Group(); g.add(tapModel(s, FAINT)); g.visible = false; scene.add(g); return g; }); this.reset(saved); }
  reset(saved) { for (const w of this.list) this.scene.remove(w.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  make({ x, z, turn = 0, stone = 0, log = 0, plank = 0, taps = [] }) {
    const w = { x, z, turn, stone, log, plank, taps: SIDES.filter(s => taps.includes(s)), group: new THREE.Group() };
    w.group.position.set(x, groundAt(x, z), z); w.group.rotation.y = turn; arrange(w.group, w, GHOST); this.scene.add(w.group); return w;
  }
  save() { return this.list.map(({ x, z, turn, stone, log, plank, taps }) => ({ x, z, turn, stone, log, plank, ...(taps.length && { taps: [...taps] }) })); }
  /** The end of the tap on a side, or where that would be, and which way it points. */
  tapAt(w, side) { const s = Math.sin(w.turn) * side, c = Math.cos(w.turn) * side; return { x: w.x + s * TAP_AT.out, y: w.group.position.y + TAP_AT.high, z: w.z + c * TAP_AT.out, dx: s, dz: c }; }
  tapPoints({ w, side }) { const p = this.tapAt(w, side); return [0, 0.16].map(y => ({ x: p.x - p.dx * 0.1, y: p.y + y, z: p.z - p.dz * 0.1 })); }
  /** The places for a tap that the player is close to, as { w, side }, taken or not. Only the ones on the player's side of the well. */
  tapsNear(pos, taken) { return this.list.flatMap(w => this.done(w) ? SIDES.filter(s => w.taps.includes(s) === taken).map(side => ({ w, side })).filter(o => { const p = this.tapAt(w, o.side); return Math.hypot(p.x - pos.x, p.z - pos.z) < 2.3 && (pos.x - w.x) * p.dx + (pos.z - w.z) * p.dz > 0.3; }) : []); }
  mount({ w, side }) { w.taps.push(side); arrange(w.group, w, GHOST); }
  unmount({ w, side }) { w.taps = w.taps.filter(s => s !== side); arrange(w.group, w, GHOST); }
  /** Shows where a tap could go at the closest well. pos: null when the player has no iron in the hands. at: the place that is aimed at. */
  tease(pos, at) {
    if (at?.kit) at = null;      // the tap of a trough, which shows its own
    let near = at?.w ?? null, least = NEAR; if (pos && !near) for (const w of this.list) { const d = Math.hypot(w.x - pos.x, w.z - pos.z); if (d < least && this.done(w) && w.taps.length < 2) { least = d; near = w; } }
    this.ghosts.forEach((g, i) => { g.visible = !!pos && !!near && !near.taps.includes(SIDES[i]); if (!g.visible) return; g.position.copy(near.group.position); g.rotation.y = near.turn; const mat = at?.side === SIDES[i] ? CLEAR : FAINT; for (const m of g.children[0].children) m.material = mat; });
  }
  settle() { setPlaced('wells', this.list.filter(w => w.stone + w.log + w.plank).map(w => ({ x: w.x, z: w.z, r: R + 0.03, top: TALL }))); }
  done(w) { return Object.keys(WELL).every(k => w[k] >= WELL[k]); }
  takes(w, kind) { return kind in WELL && w[kind] < WELL[kind]; }
  add(w, kind) { w[kind]++; arrange(w.group, w, GHOST); this.settle(); }
  left(w) { return `Well: ${w.stone} of ${WELL.stone} stones, ${w.log} of ${WELL.log} logs, ${w.plank} of ${WELL.plank} planks`; }
  remove(w) { this.scene.remove(w.group); this.list.splice(this.list.indexOf(w), 1); this.settle(); return { stone: w.stone, log: w.log, plank: w.plank, ...(w.taps.length && { iron: w.taps.length * IRON_TAP }) }; }
  lay(x, z, turn) { this.list.push(this.make({ x, z, turn })); }
  check(x, z, turn, things) {
    return obstaclesNear(x, z).some(o => Math.hypot(o.x - x, o.z - z) < o.r + R + 0.1) || things.some(o => Math.hypot(o.x - x, o.z - z) < R + 0.15) ? 'Something is in the way' : null;
  }
  points(w) { return [0.3, 0.75, 1.3, 1.9].map(y => ({ x: w.x, z: w.z, y: w.group.position.y + y })); }
  reach(pos) { return this.list.filter(w => Math.hypot(w.x - pos.x, w.z - pos.z) < R + 1.55); }
  clearings() { return this.list.map(w => ({ x: w.x, z: w.z, wide: 1.9 })); }
  update(pos, far) { for (const w of this.list) w.group.visible = Math.hypot(w.x - pos.x, w.z - pos.z) < far; }
}
