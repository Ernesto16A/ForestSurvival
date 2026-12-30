// Pigs, bought small at the market. They walk, follow and stay in pens like sheep, see sheep.js. A pig eats a potato every
// day and has three sizes. The more days in a row it has eaten, the bigger it is. A day without food starts the count again, but it doesn't shrink. A sword makes meat of it: the bigger it is, the more.
import * as THREE from 'three';
import { groundAt } from './world.js';
import { fuse } from './fuse.js';
import { days, EATS } from './care.js';
import { Sheep } from './sheep.js';

/** What one costs at the market, how many days in a row it has to eat to get to its full size, which is also how many sizes there are, and what it eats. */
export const PIG_PRICE = 20, SIZES = 3, SWILL = ['potato'];
/** What the market pays for one, and how much meat it gives. */
export const PIGLET_WORTH = 10, pigWorth = p => p.born === null ? p.stage * 15 : PIGLET_WORTH, pigMeat = p => p.born === null ? p.stage : 0;
const PACE = { graze: 0.6, walk: 2.1, run: 6.8, turn: 3.6 }, WIDE = 0.34, LOOKS = [0.56, 0.78, 1];      // LOOKS: how big each size is beside the last one
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), SKINS = [['#e9a69a', '#d98b80'], ['#f0bdb0', '#dd9a8d'], ['#b98270', '#96604f'], ['#e3b49c', '#c98f78']].map(p => p.map(paint)), EYE = paint('#241c1a'), HOOF = paint('#5a4038'), NOSE = paint('#8a4a43');
const lump = new THREE.IcosahedronGeometry(1, 1), trunk = new THREE.CapsuleGeometry(0.25, 0.42, 3, 9, 4), leg = new THREE.CylinderGeometry(0.068, 0.05, 0.24, 6), hoof = new THREE.CylinderGeometry(0.052, 0.058, 0.055, 6), snout = new THREE.CylinderGeometry(0.075, 0.098, 0.15, 8), ear = new THREE.ConeGeometry(0.062, 0.15, 4), curl = new THREE.TorusGeometry(0.042, 0.014, 5, 9, 5), hole = new THREE.CylinderGeometry(0.013, 0.013, 0.012, 5);
trunk.rotateX(Math.PI / 2);
/** The trunk in two parts, plain and spot: the faces on one side of its back have the darker color, so that the spot lies flat in the skin. */
const [plain, spot] = [false, true].map(dark => {
  const all = trunk.toNonIndexed(), at = all.attributes.position, keep = []; for (let i = 0; i < at.count; i += 3) { const mid = axis => (at.getComponent(i, axis) + at.getComponent(i + 1, axis) + at.getComponent(i + 2, axis)) / 3; if ((Math.hypot(mid(0) - 0.13, mid(1) - 0.18, mid(2) - 0.03) < 0.17) === dark) keep.push(i, i + 1, i + 2); }
  const geo = new THREE.BufferGeometry(); for (const name in all.attributes) { const from = all.attributes[name], n = from.itemSize; geo.setAttribute(name, new THREE.Float32BufferAttribute(keep.flatMap(i => Array.from({ length: n }, (_, k) => from.getComponent(i, k))), n)); } return geo;
});

function buildPig([skin, dark]) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const joint = (parent, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const part = (parent, geo, mat, x, y, z, w = 1, h = 1, l = 1, tilt = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(w, h, l); m.rotation.x = tilt; m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  part(body, plain, skin, 0, 0.46, 0, 1.02, 1, 1.04); part(body, spot, dark, 0, 0.46, 0, 1.02, 1, 1.04); part(body, lump, skin, 0, 0.45, -0.24, 0.265, 0.255, 0.26);
  const neck = joint(body, 0, 0.52, 0.38), head = joint(neck, 0, 0.02, 0.12); part(neck, lump, skin, 0, -0.01, 0.02, 0.2, 0.2, 0.18); part(head, lump, skin, 0, 0, 0.02, 0.168, 0.168, 0.175);
  part(head, snout, dark, 0, -0.035, 0.205, 1, 1, 0.88, Math.PI / 2); for (const s of [-1, 1]) { part(head, hole, NOSE, s * 0.028, -0.032, 0.279, 1, 1, 1, Math.PI / 2); part(head, lump, EYE, s * 0.108, 0.055, 0.135, 0.017, 0.022, 0.017); const e = part(head, ear, dark, s * 0.105, 0.155, 0.02, 1, 1, 0.45, 0.45); e.rotation.z = -s * 0.45; }
  const tail = joint(body, 0, 0.55, -0.5); part(tail, curl, dark, 0, 0.01, -0.02).rotation.y = 0.5;
  const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([s, f]) => { const g = joint(body, s * 0.135, 0.29, f * 0.25); part(g, leg, skin, 0, -0.12, 0); part(g, hoof, HOOF, 0, -0.2625, 0.004); return g; });
  for (const g of [body, neck, head, tail, ...legs]) fuse(g, []);
  return { root, body, neck, head, tail, legs };
}

export class Pigs extends Sheep {
  // stage: its size, from 1 to 3. run: how many days in a row it has eaten.
  get layer() { return 'pigs'; }
  get pace() { return PACE; }
  get wide() { return WIDE; }
  get cub() { return 'piglet'; }
  get tall() { return 1.15; }
  daily() { return true; }
  build(coat) { return buildPig(SKINS[coat % SKINS.length]); }
  make(from) { const s = super.make(from); s.stage = from.stage ?? Math.max(1, Math.min(SIZES, from.grown ?? 1)); s.run = from.run ?? 0; this.show(s, 0); return s; }
  buy(x, z, turn) { const s = this.make({ x, z, turn, coat: this.list.length % 4 }); this.list.push(s); this.settle(); return s; }
  save() { const all = super.save(); return all.map((o, i) => ({ ...o, stage: this.list[i].stage, run: this.list[i].run })); }
  grownUp(s) { return s.stage >= SIZES; }
  /** How big it is beside a grown one. */
  size(s) { return this.young(s) ? 0.3 + 0.2 * this.age(s) : LOOKS[(s.stage ?? 1) - 1]; }
  /** Whether it ate yesterday or today, so that the days in a row still count. */
  kept(s) { return s.fed !== null && days(this.minutes, EATS) - days(s.fed, EATS) <= 1; }
  feed(s) { if (!this.young(s)) { s.run = this.kept(s) ? s.run + 1 : 1; s.stage = Math.max(s.stage, Math.min(SIZES, s.run)); } super.feed(s); }
  /** How it is doing, in words. */
  story(s) { const n = SIZES - (this.kept(s) ? s.run : 0); return `${['Small', 'Medium', 'Full size'][s.stage - 1]}, ${s.stage} meat${this.grownUp(s) ? '' : `. Full size after ${n}${n < SIZES ? ' more' : ''} ${n === 1 ? 'day' : 'days'} of eating in a row`}`; }
  points(s) { const k = this.size(s); return [-0.25, 0.1, 0.45].map(d => ({ x: s.x + Math.sin(s.turn) * d * k, y: s.group.position.y + 0.46 * k, z: s.z + Math.cos(s.turn) * d * k })); }
  show(s, dt) {
    const L = s.look, y = groundAt(s.x, s.z), k = dt ? 1 - Math.exp(-5 * dt) : 1, speed = Math.abs(s.v), go = Math.min(1, speed / 0.5), size = this.size(s); s.time += dt; s.group.scale.setScalar(size); L.head.scale.setScalar(1 + 0.4 * (1 - size));
    s.group.position.set(s.x, dt ? s.group.position.y + (y - s.group.position.y) * (1 - Math.exp(-12 * dt)) : y, s.z); s.group.rotation.y = s.turn;
    s.phase += s.v / ((0.5 + speed * 0.17) * size) * dt; const swing = Math.min(0.75, 0.32 + speed * 0.08) * go, runs = speed > 3.2;
    L.legs.forEach((g, i) => { g.rotation.x = -Math.sin((s.phase + (runs ? [0, 0.12, 0.5, 0.62] : [0, 0.5, 0.5, 0])[i]) * Math.PI * 2) * swing; });
    L.body.position.y = go * Math.abs(Math.sin(s.phase * Math.PI * 2)) * (runs ? 0.06 : 0.012) + Math.sin(s.start * Math.PI) * 0.12; s.start = Math.max(0, s.start - dt * 3.5); L.body.rotation.x = runs ? Math.sin(s.phase * Math.PI * 2) * 0.06 : 0;
    s.graze += ((!speed && !s.comes && s.time % 13 < 7 ? 1 : 0) - s.graze) * k;      // it roots around in the ground with its snout
    L.neck.rotation.x = s.graze * (0.75 + Math.sin(s.time * 5) * 0.06); L.neck.rotation.y = speed ? 0 : Math.sin(s.time * 0.5) * (0.22 + s.graze * 0.12); L.tail.rotation.y = Math.sin(s.time * 3.1) * 0.35;
  }
}
/** For readying the shaders at the start. */
export const pigModel = () => buildPig(SKINS[0]).root;
