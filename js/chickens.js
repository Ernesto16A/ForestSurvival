// Chickens, bought at the market. They walk, follow and stay in pens like sheep, see sheep.js. One that is hungry looks for corn. It
// eats one a day, from the morning on, and lays an egg some hours later. Without corn there is no egg, and nothing worse. An egg that nobody picks up hatches. A sword makes meat of it, and it leaves a feather.
import * as THREE from 'three';
import { groundAt } from './world.js';
import { fuse } from './fuse.js';
import { Sheep } from './sheep.js';
import { thirsty } from './care.js';

export const CHICKEN_PRICE = 15, CHICKEN_WORTH = 10, CHICK_WORTH = 4;      // what one costs at the market, and what the market pays for one
/** How much meat one gives. Any sword is enough for one hit. */
export const DRUMSTICKS = 1;
/** How many game minutes after eating it lays its egg, and how long an egg lies until it hatches. */
export const LAYS = 360, HATCHES = 4320;
const NEST = 8;      // how close a hen has to be for a chick to stay with it, in metres
const PACE = { graze: 0.6, walk: 2, run: 6.4, turn: 5 }, WIDE = 0.2;
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), FEATHERS = [['#f3eee2', '#ddd4c1'], ['#a5602f', '#6d3a1d'], ['#d9a253', '#a56a2b'], ['#4b4a50', '#2f2e34']].map(p => p.map(paint)), DOWN = ['#f2cf4a', '#e0b53a'].map(paint), RED = paint('#c8372c'), BEAK = paint('#e6a437'), EYE = paint('#201b18');
const lump = new THREE.IcosahedronGeometry(1, 1), cone = new THREE.ConeGeometry(1, 1, 5), rod = new THREE.CylinderGeometry(1, 1, 1, 5), box = new THREE.BoxGeometry(1, 1, 1);

/** chick: without a comb and with a short tail. */
function buildChicken([coat, dark], chick) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const part = (parent, geo, mat, x, y, z, w, h, l, tilt = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(w, h, l); m.rotation.x = tilt; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  part(body, lump, coat, 0, 0.29, 0, 0.125, 0.125, 0.175, -0.15); part(body, lump, coat, 0, 0.31, 0.09, 0.1, 0.11, 0.1);
  for (const s of [-1, 1]) part(body, lump, dark, s * 0.112, 0.3, -0.025, 0.035, 0.08, 0.13, -0.2);
  const tail = joint(body, 0, 0.34, -0.14); if (!chick) for (const [x, y, l] of [[0, 0.075, 0.1], [0.028, 0.045, 0.085], [-0.028, 0.045, 0.085]]) part(tail, box, x ? coat : dark, x, y, -0.055, 0.022, 0.17, l, -0.6);
  const neck = joint(body, 0, 0.35, 0.12); part(neck, lump, coat, 0, 0.05, 0.015, 0.058, 0.105, 0.06, 0.2);
  const head = joint(neck, 0, 0.145, 0.035); part(head, lump, coat, 0, 0, 0, 0.055, 0.055, 0.06); part(head, cone, BEAK, 0, -0.004, 0.077, 0.02, 0.055, 0.02, Math.PI / 2); if (!chick) part(head, lump, RED, 0, -0.045, 0.052, 0.014, 0.028, 0.016);
  if (!chick) for (const [z, h] of [[0.035, 0.026], [0.005, 0.034], [-0.027, 0.025]]) part(head, lump, RED, 0, 0.055, z, 0.011, h, 0.019);
  for (const s of [-1, 1]) part(head, lump, EYE, s * 0.05, 0.012, 0.022, 0.009, 0.012, 0.012);
  const legs = [1, -1].map(s => { const g = joint(body, s * 0.055, 0.19, 0); part(g, rod, BEAK, 0, -0.09, 0, 0.011, 0.19, 0.011); for (const a of [-0.55, 0, 0.55]) part(g, box, BEAK, Math.sin(a) * 0.035, -0.181, 0.012 + Math.cos(a) * 0.033, 0.014, 0.014, 0.07).rotation.y = a; return g; });
  for (const g of [body, neck, head, tail, ...legs]) fuse(g, []);
  return { root, body, neck, head, tail, legs };
}

export class Chickens extends Sheep {
  /** lay: called with the chicken that lays an egg. The rest is as for sheep, and so are its fields: shorn is when it has eaten, until its egg is there. */
  constructor(scene, saved, lost, food, lay) { super(scene, saved, lost, food); this.lay = lay; }
  get layer() { return 'chickens'; }
  get pace() { return PACE; }
  get wide() { return WIDE; }
  get tough() { return 1; }
  get cub() { return 'chick'; }
  get tall() { return 0.75; }
  get broad() { return 0.5; }
  build(coat, young) { return buildChicken(young ? DOWN : FEATHERS[coat % FEATHERS.length], young); }
  thirsts(s) { return thirsty(this, s); }
  /** No berries for them: their chicks come out of eggs. */
  get hatches() { return true; }
  make(o) { return super.make({ ...o, keen: false }); }
  daily() { return true; }
  mature(s) { super.mature(s); s.shorn = null; }
  feed(s) { if (!this.young(s)) { if (s.shorn !== null) this.lay?.(s); s.shorn = this.minutes; } super.feed(s); }
  /** Game hours until its egg is there. */
  hours(s) { return Math.max(1, Math.ceil((s.shorn + LAYS - this.minutes) / 60)); }
  /** What there is to know about one that isn't hungry. */
  story(s) { return s.shorn !== null ? `An egg in ${this.hours(s)} h` : 'It has laid its egg. It eats again at 8:00'; }
  /** A chick comes out of an egg that lies here. It stays with a hen close by, if there is one. */
  hatch({ x, z }) {
    const ma = this.list.filter(o => !this.young(o) && Math.hypot(o.x - x, o.z - z) < NEST && !this.pens?.crosses({ x, z }, o)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null;
    const s = this.make({ x, z, turn: Math.random() * 6.283, coat: ma?.coat ?? this.list.length % 4, ma, comes: !!ma?.comes, ...this.newborn() }); this.list.push(s); this.settle(); return s;
  }
  buy(x, z, turn) { const s = this.make({ x, z, turn, coat: this.list.length % 4, hungry: true }); this.list.push(s); this.settle(); return s; }
  points(s) { const k = this.size(s); return [0.2, 0.36].map(y => ({ x: s.x + Math.sin(s.turn) * 0.06, y: s.group.position.y + y * k, z: s.z + Math.cos(s.turn) * 0.06 })); }
  update(dt, minutes, pos, far) {
    super.update(dt, minutes, pos, far);
    for (const s of this.list) if (!this.young(s) && s.shorn !== null && this.minutes - s.shorn >= LAYS) { s.shorn = null; s.look2 = 3; s.start = 1; this.lay?.(s); }
  }
  show(s, dt) {
    const L = s.look, y = groundAt(s.x, s.z), k = dt ? 1 - Math.exp(-7 * dt) : 1, speed = Math.abs(s.v), go = Math.min(1, speed / 0.4), size = this.size(s); s.time += dt; s.group.scale.setScalar(size);
    s.group.position.set(s.x, dt ? s.group.position.y + (y - s.group.position.y) * (1 - Math.exp(-12 * dt)) : y, s.z); s.group.rotation.y = s.turn;
    s.phase += s.v / ((0.3 + speed * 0.11) * size) * dt; const wave = Math.sin(s.phase * Math.PI * 2), swing = Math.min(0.85, 0.45 + speed * 0.08) * go;
    L.legs[0].rotation.x = wave * swing; L.legs[1].rotation.x = -wave * swing; L.body.position.y = go * Math.abs(wave) * 0.012 + Math.sin(s.start * Math.PI) * 0.12; s.start = Math.max(0, s.start - dt * 3.5); L.body.rotation.z = wave * 0.05 * go;
    s.graze += ((!speed && !s.comes && s.time % 7 < 3.4 ? 1 : 0) - s.graze) * k;      // it pecks for a while, and looks around in between
    L.neck.rotation.x = s.graze * (1.75 + Math.sin(s.time * 9) * 0.28); L.neck.position.z = 0.12 + go * Math.sin(s.phase * Math.PI * 4) * 0.014; L.head.rotation.x = -s.graze * 0.5; L.head.rotation.y = speed || s.graze > 0.3 ? 0 : Math.round(Math.sin(s.time * 1.3) * 1.4) * 0.45; L.tail.rotation.x = Math.sin(s.time * 1.7) * 0.05;
  }
}
/** For readying the shaders at the start. */
export const chickenModel = () => buildChicken(FEATHERS[0]).root;
