// Sawmills: a bench of logs with a round stone saw between its two rails, turned by hand with a crank on either side. Its menu sets what
// it makes, see SAWN. A log that is placed on it slides past the saw while the player turns it, and what was made drops to the ground at the other end.
import * as THREE from 'three';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { handItem } from './items.js';
import { BLOCKED, GHOST } from './fires.js';
import { Tops } from './tops.js';

export const SAWMILL = { log: 4, stick: 4, stone: 2 };
/** What can be made from a log. The first is what a new sawmill is set to. */
export const SAWN = [{ name: 'planks', makes: 'plank', count: 2 }, { name: 'sticks', makes: 'stick', count: 4 }];
/** How long the crank has to be turned for a log, in seconds. */
export const TIME = 8;
const TURN = 8, CRANK = 0.2, STAND = 1.18;      // TURN: how fast the crank goes round, in radians a second. CRANK: how long it is. STAND: how far from the middle the player stands to turn it
const HIGH = 0.65, AXLE = 0.92, START = -0.5, END = 0.5;      // START and END: where the middle of the log is, along the bench
const BENCH = { name: 'sawmill', wide: 0.35, long: 1.2, mid: 0, high: 0.5, base: 0.5, room: 4, logs: 1, planks: 1, miss: 0.35, turn: Math.PI / 2 };
const SPOTS = [-0.95, -0.48, 0, 0.48, 0.95];
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), poleMat = paint('#b98a58'), stoneMat = paint('#c9c5ba'), pole = new THREE.CylinderGeometry(0.034, 0.042, 1, 6);
/** Half of the saw, with its teeth. */
const half = (() => {
  const s = new THREE.Shape(), teeth = 9; s.moveTo(0.4, 0);
  for (let i = 0; i < teeth; i++) { const a = i / teeth * Math.PI, b = (i + 1) / teeth * Math.PI; s.lineTo(0.47 * Math.cos(a + 0.05), 0.47 * Math.sin(a + 0.05)); s.lineTo(0.4 * Math.cos(b), 0.4 * Math.sin(b)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }); g.translate(0, 0, -0.025); return g;
})();

/** The pieces that are there are solid, the ones still needed are ghosts. Gives the part that turns. */
function arrange(group, { log, stick, stone }, ghost) {
  group.clear(); const wheel = new THREE.Group(); wheel.position.y = AXLE; group.add(wheel);
  const put = (m, real, parent = group) => { if (!real) m.material = ghost; m.castShadow = m.receiveShadow = real; parent.add(m); return m; };
  for (let i = 0; i < SAWMILL.log; i++) {      // two logs across the ground, and two long ones on them
    const m = put(handItem('log'), log > i), s = i & 1 ? 1 : -1;
    if (i < 2) { m.rotation.set(Math.PI / 2, 0, 0); m.scale.set(1, 0.51, 1); m.position.set(s * 0.82, 0.15, 0); } else { m.rotation.set(0, 0, Math.PI / 2); m.scale.set(1, 1.22, 1); m.position.set(0, 0.46, s * 0.24); }
  }
  const rod = (i, long, x, y, z, across, parent) => { const m = put(new THREE.Mesh(pole, poleMat), stick > i, parent); m.scale.y = long; m.position.set(x, y, z); if (across) m.rotation.x = Math.PI / 2; };
  rod(0, 1, 0, 0.5, -0.45); rod(1, 1, 0, 0.5, 0.45); rod(2, 1.32, 0, 0, 0, true, wheel);      // two posts, the axle and the cranks
  for (const side of [1, -1]) { rod(3, CRANK + 0.04, 0, -CRANK / 2, side * 0.62, false, wheel); rod(3, 0.22, 0, -CRANK, side * 0.72, true, wheel); }
  for (let i = 0; i < SAWMILL.stone; i++) put(new THREE.Mesh(half, stoneMat), stone > i, wheel).rotation.z = i * Math.PI;
  return wheel;
}
export function ghostSawmill() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, { log: 0, stick: 0, stone: 0 }, yes ? GHOST : BLOCKED); } } };
}
const point = (s, d) => ({ x: s.x + Math.cos(s.turn) * d, z: s.z - Math.sin(s.turn) * d });

const DUST = 16, speck = new THREE.BoxGeometry(0.03, 0.03, 0.03), dustMat = paint('#e2bd86');

export class Sawmills extends Tops {
  constructor(scene, saved) { super(BENCH); this.scene = scene; this.list = []; this.reset(saved); }
  reset(saved) { for (const s of this.list) this.scene.remove(s.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  make({ x, z, turn = 0, log = 0, stick = 0, stone = 0, load = [], job = null, makes = SAWN[0].makes }) {
    const s = { x, z, turn, log, stick, stone, load: load.map(it => ({ ...it })), job: job ? { ...job } : load.length ? { makes, t: 0 } : null, makes, speed: 0, group: new THREE.Group() };      // speed: how fast the saw turns, 0 to 1. makes: what it is set to. job: what is being made and for how long already, { makes, t }
    s.group.position.set(x, groundAt(x, z), z); s.group.rotation.y = turn; this.dress(s); this.scene.add(s.group);
    return s;
  }
  dress(s) {
    s.wheel = arrange(s.group, s, GHOST); s.body = new THREE.Group(); s.body.rotation.y = BENCH.turn; s.group.add(s.body); s.pools = null; this.heap(s);
    s.dust = new THREE.InstancedMesh(speck, dustMat, DUST); s.dust.visible = s.dust.frustumCulled = false; s.group.add(s.dust);
  }
  settle() { setPlaced('sawmills', this.list.filter(s => s.log + s.stick + s.stone).flatMap(s => SPOTS.map(d => ({ ...point(s, d), r: 0.42, top: d ? HIGH : AXLE + 0.4 })))); }
  done(s) { return ['log', 'stick', 'stone'].every(k => s[k] >= SAWMILL[k]); }
  points(s) { return SPOTS.map(d => ({ ...point(s, d), y: 0.6 })); }
  reach(pos) { return this.list.filter(s => SPOTS.some(d => { const p = point(s, d); return Math.hypot(p.x - pos.x, p.z - pos.z) < 1.6; })); }
  check(x, z, turn, things) {
    const spots = SPOTS.map(d => point({ x, z, turn }, d));
    return spots.some(p => obstaclesNear(p.x, p.z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.5) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.55)) ? 'Something is in the way' : null;
  }
  lay(x, z, turn) { this.list.push(this.make({ x, z, turn })); }
  takes(s, kind) { return kind in SAWMILL && s[kind] < SAWMILL[kind]; }
  add(s, kind) { s[kind]++; this.dress(s); this.settle(); }
  remove(s) { this.scene.remove(s.group); this.list.splice(this.list.indexOf(s), 1); this.settle(); return { log: s.log, stick: s.stick, stone: s.stone }; }
  // ---------- sawing ----------
  /** The one place for a log: at the start of the bench. */
  settleAt(kind) { return { kind, x: 0, z: START, y: 0, turn: 0 }; }
  spot(kind, camera, pos, turn) {
    const s = super.spot(kind, camera, pos, turn); if (!s) return null;
    return { ...s, problem: kind !== 'log' ? 'Only logs go on the sawmill' : s.holder.load.length ? 'Saw the log that is on it first' : null };
  }
  /** A log on the bench can be sawn right away. */
  put(s, it) { s.job = { makes: s.makes, t: 0 }; super.put(s, it); }
  /** What it is set to. */
  chosen(s) { return SAWN.find(r => r.makes === s.makes); }
  /** Seconds left. */
  left(s) { return Math.ceil(TIME - s.job.t); }
  /** Where the player stands to turn the crank on one side, 1 or -1, and where its handle is now. */
  stand(s, side) { return { x: s.x + Math.sin(s.turn) * side * STAND, z: s.z + Math.cos(s.turn) * side * STAND }; }
  handle(s, side) {
    const a = s.wheel.rotation.z, x = Math.sin(a) * CRANK, z = side * 0.74;
    return { x: s.x + Math.cos(s.turn) * x + Math.sin(s.turn) * z, y: s.group.position.y + AXLE - Math.cos(a) * CRANK, z: s.z - Math.sin(s.turn) * x + Math.cos(s.turn) * z };
  }
  /** The side whose crank is close enough to a place, or 0. */
  sideAt(s, pos) { const far = side => { const p = this.stand(s, side); return Math.hypot(p.x - pos.x, p.z - pos.z); }, side = far(1) < far(-1) ? 1 : -1; return far(side) < 1.9 ? side : 0; }
  /** turned: the sawmills whose crank is being turned. made: called with the sawmill and the recipe when a log is done. */
  update(dt, made, turned = []) {
    for (const s of this.list) {
      s.speed += ((turned.includes(s) ? 1 : 0) - s.speed) * (1 - Math.exp(-7 * dt)); if (s.speed < 0.02) { s.speed = 0; s.dust.visible = false; continue; }
      s.wheel.rotation.z -= Math.min(dt, 0.1) * TURN * s.speed; if (!s.job) continue;
      const { job } = s, u = Math.min(1, (job.t += dt * s.speed) / TIME); s.load[0].z = START + (END - START) * u; this.heap(s); this.spray(s, u);
      if (u < 1) continue;
      s.load.length = 0; s.job = null; s.dust.visible = false; this.heap(s); made(s, SAWN.find(r => r.makes === job.makes));
    }
  }
  /** Sawdust that flies off where the saw is in the log. */
  spray(s, u) {
    const m = new THREE.Matrix4(); s.dust.visible = u > 0.03 && u < 0.97;
    for (let i = 0; i < DUST; i++) { const t = (s.job.t * 1.9 + i / DUST) % 1, a = i * 2.4; s.dust.setMatrixAt(i, m.makeTranslation(-0.2 - t * (0.45 + 0.2 * Math.sin(a)), 0.82 + t * 0.7 - t * t * 1.5, Math.cos(a) * t * 0.4)); }
    s.dust.instanceMatrix.needsUpdate = true;
  }
  /** Where things can drop, best first: past the end of the bench, then beside it. */
  drops(s) { const p = (d, side) => ({ x: s.x + Math.cos(s.turn) * d + Math.sin(s.turn) * side, z: s.z - Math.sin(s.turn) * d + Math.cos(s.turn) * side, turn: Math.PI / 2 - s.turn }); return [p(2.15, 0), p(0.6, 1.2), p(0.6, -1.2), p(-0.6, 1.2), p(-0.6, -1.2), p(-2.15, 0)]; }
  clearings() { return this.list.map(s => ({ x: s.x, z: s.z, wide: 2 })); }
  save() { return this.list.map(({ x, z, turn, log, stick, stone, load, job, makes }) => ({ x, z, turn, log, stick, stone, load, job, makes })); }
}
