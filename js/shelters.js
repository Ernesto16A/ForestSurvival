// Log shelters: two posts, a beam and a sloping roof of logs with sticks across. Open at the front. The player can sleep
// in one until morning.
import * as THREE from 'three';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { handItem } from './items.js';
import { BLOCKED, GHOST } from './fires.js';

export const SHELTER = { log: 8, stick: 4 };
const FRONT = 1.2, BACK = -1.55, HIGH = 2.75, WIDE = 1.22;      // in metres, from the middle. The front is along +z before turning
const slope = Math.atan2(HIGH, FRONT + 0.35 - BACK), long = Math.hypot(HIGH, FRONT + 0.35 - BACK) + 0.1;
const bed = new THREE.BoxGeometry(2, 0.07, 1.5), bedMat = new THREE.MeshLambertMaterial({ color: '#6f7a3a', flatShading: true });
const SHEER = new THREE.MeshLambertMaterial({ color: '#8a5a34', transparent: true, opacity: 0.22, depthWrite: false });      // the roof when it is in front of the camera

function arrange(group, logs, sticks, ghost) {
  group.clear();
  const put = (m, real) => { if (!real) { m.material = ghost; m.castShadow = m.receiveShadow = false; } group.add(m); };
  for (let i = 0; i < SHELTER.log; i++) {
    const m = handItem('log'); m.rotation.set(0, 0, 0); m.scale.set(1, 0.71, 1);
    if (i < 2) { m.scale.set(0.85, HIGH / 1.4, 0.85); m.position.set(i ? WIDE : -WIDE, HIGH / 2 - 0.1, FRONT); }
    else if (i === 2) { m.scale.set(0.85, 2.05, 0.85); m.rotation.z = Math.PI / 2; m.position.set(0, HIGH - 0.03, FRONT); }
    else { m.scale.set(1.55, long / 1.4, 1.2); m.rotation.set(Math.PI / 2 - slope, (i % 2) * Math.PI, 0); m.position.set((i - 5) * 0.5, HIGH / 2 + 0.24, (FRONT + 0.35 + BACK) / 2); }
    put(m, i < logs);
  }
  for (let i = 0; i < SHELTER.stick; i++) {      // across the roof, two by two
    const m = handItem('stick'), up = i < 2 ? 0.3 : 0.72; m.scale.set(2, 1.65, 2); m.rotation.set(0, 0, Math.PI / 2);
    m.position.set(i % 2 ? 0.62 : -0.62, HIGH * up + 0.57, BACK + (FRONT + 0.35 - BACK) * up); put(m, i < sticks);
  }
  if (logs >= SHELTER.log && sticks >= SHELTER.stick) { const m = new THREE.Mesh(bed, bedMat); m.position.set(0, 0.03, 0.05); m.receiveShadow = true; group.add(m); }
}
export function ghostShelter() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, 0, 0, yes ? GHOST : BLOCKED); } } };
}
/** A point of a shelter in the world. side: to its left and right, ahead: towards its open front. */
const point = (s, side, ahead) => ({ x: s.x + Math.cos(s.turn) * side + Math.sin(s.turn) * ahead, z: s.z - Math.sin(s.turn) * side + Math.cos(s.turn) * ahead });

export class Shelters {
  constructor(scene, saved) { this.scene = scene; this.list = []; this.reset(saved); }
  reset(saved) { for (const s of this.list) this.scene.remove(s.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  make({ x, z, turn = 0, log = 0, stick = 0 }) {
    const s = { x, z, turn, log, stick, group: new THREE.Group() };
    s.group.position.set(x, groundAt(x, z), z); s.group.rotation.y = turn; arrange(s.group, log, stick, GHOST); this.scene.add(s.group);
    return s;
  }
  settle() {
    setPlaced('shelters', this.list.flatMap(s => {
      const out = [];
      for (let i = 0; i < Math.min(2, s.log); i++) out.push({ ...point(s, i ? WIDE : -WIDE, FRONT), r: 0.17, top: Infinity });
      // The player stops where the roof gets too low to stand.
      for (let i = 3; i < s.log; i++) for (const ahead of [0.35, -0.1, -0.55, -1, -1.4]) out.push({ ...point(s, (i - 5) * 0.5, ahead), r: 0.28, top: Infinity });
      return out;
    }));
  }
  done(s) { return s.log >= SHELTER.log && s.stick >= SHELTER.stick; }
  /** Where the player stands in front of it. */
  door(s) { return point(s, 0, 1.9); }
  /** Points to aim at. */
  points(s) { return this.done(s) ? [-0.6, 0, 0.6].flatMap(d => [0.2, 1.1].map(y => ({ ...point(s, d, 0.4), y }))) : [-0.9, 0, 0.9].flatMap(d => [[1.2, 0.9], [1.2, 2.1], [-0.4, 0.9]].map(([a, y]) => ({ ...point(s, d, a), y }))); }
  reach(pos) { return this.list.filter(s => { const c = point(s, 0, this.done(s) ? 0.9 : 0), max = this.done(s) ? 1.7 : 3; return Math.hypot(c.x - pos.x, c.z - pos.z) < max; }); }
  /** Makes a roof see-through while it is between the camera and the player. */
  clear(eye, to) {
    for (const s of this.list) {
      const own = p => { const dx = p.x - s.x, dz = p.z - s.z, ahead = dx * Math.sin(s.turn) + dz * Math.cos(s.turn); return { side: dx * Math.cos(s.turn) - dz * Math.sin(s.turn), ahead, over: p.y - s.group.position.y - 0.24 - (ahead - BACK) * Math.tan(slope) }; };
      const a = own(eye), b = own(to), t = a.over / (a.over - b.over), side = a.side + (b.side - a.side) * t, ahead = a.ahead + (b.ahead - a.ahead) * t;
      const sheer = a.over > -0.35 && b.over < 0 && (a.over < 0 || Math.abs(side) < 1.6 && ahead > BACK - 0.3 && ahead < FRONT + 0.7) && Math.hypot(a.side, a.ahead) < 12;
      if (sheer === !!s.sheer) continue;
      s.sheer = sheer; s.group.children.forEach((m, i) => { if (i > 2 && i < SHELTER.log + SHELTER.stick && m.material !== GHOST) { m.userData.own ??= m.material; m.material = sheer ? SHEER : m.userData.own; } });
    }
  }
  check(x, z, turn) {
    const s = { x, z, turn }, spots = [-1.2, 0, 1.2].flatMap(a => [-1.4, -0.5, 0.4, 1.2, 1.9].map(b => point(s, a, b)));
    return this.list.some(o => Math.hypot(o.x - x, o.z - z) < 3.4) || spots.some(p => obstaclesNear(x, z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.5)) ? 'Something is in the way' : null;
  }
  lay(x, z, turn) { this.list.push(this.make({ x, z, turn })); }
  takes(s, kind) { return kind in SHELTER && s[kind] < SHELTER[kind]; }
  add(s, kind) { s[kind]++; s.sheer = false; arrange(s.group, s.log, s.stick, GHOST); this.settle(); }
  remove(s) { this.scene.remove(s.group); this.list.splice(this.list.indexOf(s), 1); this.settle(); return { log: s.log, stick: s.stick }; }
  clearings() { return this.list.flatMap(s => [0.6, -0.7].map(a => ({ ...point(s, 0, a), wide: 1.9 }))); }
  save() { return this.list.map(({ x, z, turn, log, stick }) => ({ x, z, turn, log, stick })); }
}
