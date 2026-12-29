// Carts. The small one is a handcart, built piece by piece from a log, planks and sticks, and pulled by the player walking between the shafts. Things are placed
// by hand on the platform, see tops.js. z runs towards the shafts there.
// The big one is pulled by a horse, see wagon.js: those have big set, and horse is the one between the shafts.
// A handcart's place is the middle of its axle, and its shafts point along +Z before turning.
import * as THREE from 'three';
import { TALL, groundAt, obstaclesNear, setPlaced, solids } from './world.js';
import { ROOM, Tops } from './tops.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';
import { arrangeWagon, driveWagon, frontPoints, HORSE_CART, standWagon, WAGON, wagonCircles } from './wagon.js';

export const CART = { log: 1, plank: 4, stick: 6 };
export const GRIP = 1.7;                                  // how far ahead of the axle the player walks, in metres
const PULL = { walk: 2.8, run: 5.2, back: 1.5, turnBack: 0.9, loaded: 0.32 };      // loaded: the part of the speed a full cart takes away
const WHEEL = 0.4, FLOOR = 0.62, HULL = [[0, 0.68], [-0.65, 0.55], [0.5, 0.55], [1.1, 0.35], [GRIP, 0.32]];      // HULL: circles [along, radius] that hit things
const turnOf = a => Math.atan2(Math.sin(a), Math.cos(a));
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), C = { bark: paint('#6b4c33'), cut: paint('#c79a62'), wood: paint('#a8743f'), plank: paint('#8c5c30'), pole: paint('#b98a58') };
const box = new THREE.BoxGeometry(1, 1, 1), disc = new THREE.CylinderGeometry(WHEEL, WHEEL, 0.1, 14), face = new THREE.CylinderGeometry(WHEEL - 0.05, WHEEL - 0.05, 0.12, 14), pole = new THREE.CylinderGeometry(0.03, 0.036, 1, 6);
for (const g of [disc, face]) g.rotateZ(Math.PI / 2);
const PLATFORM = { name: 'handcart', wide: 0.51, long: 1, mid: -0.1, high: FLOOR, base: FLOOR - WHEEL, room: ROOM, logs: 3, planks: 2, miss: 0.4 };

/** Builds what a cart looks like. The pieces that are there are solid, the ones still needed are ghosts. */
function arrange(group, logs, planks, sticks, ghost) {
  group.clear();
  const body = new THREE.Group(), wheels = []; body.position.y = WHEEL; group.add(body);
  const put = (geo, mat, real, x, y, z, parent = body) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.position.set(x, y - (parent === body ? WHEEL : 0), z); m.castShadow = m.receiveShadow = real; parent.add(m); return m; };
  const rod = (real, long, x, y, z, across) => { const m = put(pole, C.pole, real, x, y, z); m.scale.y = long; if (across) m.rotation.z = Math.PI / 2; else m.rotation.x = Math.PI / 2; return m; };
  for (const s of [-1, 1]) {      // the log: an axle and two wheels sawn off it
    const spin = new THREE.Group(); spin.position.set(s * 0.63, 0, 0); body.add(spin); wheels.push(spin);
    put(disc, C.bark, logs > 0, 0, 0, 0, spin); put(face, C.cut, logs > 0, 0, 0, 0, spin); put(box, C.plank, logs > 0, 0, 0, 0, spin).scale.set(0.15, 0.1, 0.62);
  }
  const axle = put(box, C.bark, logs > 0, 0, WHEEL, 0); axle.scale.set(1.2, 0.12, 0.12);
  for (let i = 0; i < 4; i++) put(box, i & 1 ? C.wood : C.plank, planks > i, (i - 1.5) * 0.262, FLOOR - 0.035, -0.1).scale.set(0.25, 0.07, 2);
  for (const s of [-1, 1]) {
    const i = s > 0 ? 1 : 0, shaft = rod(sticks > i, 2.1, s * 0.34, 0.66, 0.93); shaft.rotation.x = Math.PI / 2 - 0.13; shaft.scale.x = shaft.scale.z = 1.15;      // the shafts, up to the hands
    rod(sticks > 2 + i, 1.94, s * 0.515, 0.82, -0.1);                                     // a rail on each side
    for (const z of [-0.98, 0.78]) { const post = put(pole, C.pole, sticks > 2 + i, s * 0.515, 0.7, z); post.scale.y = 0.26; }
    const leg = put(pole, C.pole, sticks > 4 + i, s * 0.4, 0.29, 0.78); leg.scale.y = 0.58;      // legs to stand on when nobody holds it
  }
  for (const g of [body, ...wheels]) fuse(g); return { body, wheels };
}
export function ghostCart() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrange(object, 0, 0, 0, yes ? GHOST : BLOCKED); } } };
}
export function ghostWagon() {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; arrangeWagon(object, 0, 0, 0, yes ? GHOST : BLOCKED); } } };
}
/** What one is made of, and what it is called. */
const needsOf = c => c.big ? HORSE_CART : CART;
/** A point of a cart in the world. side: to its left and right, along: towards the shafts. */
const point = (c, side, along) => ({ x: c.x + Math.cos(c.turn) * side + Math.sin(c.turn) * along, z: c.z - Math.sin(c.turn) * side + Math.cos(c.turn) * along });

export class Carts extends Tops {
  get snaps() { return true; }
  constructor(scene, saved) { super(PLATFORM); this.scene = scene; this.list = []; this.pulled = null; this.reset(saved); }
  reset(saved) { for (const c of this.list) { this.box(c, false); this.scene.remove(c.group); } this.pulled = null; this.list = (saved ?? []).map(c => this.make(c)); this.settle(); }
  topOf(c) { return c.big ? WAGON : PLATFORM; }
  nameOf(c) { return this.topOf(c).name; }
  left(c) { const n = needsOf(c); return `${c.big ? 'Horse cart' : 'Handcart'}: ${c.log} of ${n.log} log${n.log > 1 ? 's' : ''}, ${c.plank} of ${n.plank} planks, ${c.stick} of ${n.stick} sticks`; }
  make({ x, z, turn = 0, log = 0, plank, stick = 0, load = [], big = false, bend = 0 }) {
    if (plank === undefined) { plank = log > 1 ? (log - 1) * 2 : 0; log = Math.min(1, log); }      // from when the platform was made of two logs
    const c = { x, z, turn, log, plank, stick, big, bend, horse: null, load: [], group: new THREE.Group(), v: 0, w: 0, lift: 0, tilt: 0, rolled: 0 };
    for (const it of load) c.load.push(typeof it === 'string' ? this.stow(c, it) : { ...it });      // carts saved earlier only had a list of kinds
    this.scene.add(c.group); this.dress(c); this.stand(c, 0);
    return c;
  }
  dress(c) { Object.assign(c, (c.big ? arrangeWagon : arrange)(c.group, c.log, c.plank, c.stick, GHOST)); c.pools = null; this.heap(c); }
  settle() {
    // The player can stand on a finished horse cart that is not moving. What they bump into there are boxes, not the circles that others run into.
    for (const c of this.list) this.box(c, c.big && this.done(c) && c !== this.pulled);
    setPlaced('carts', this.list.filter(c => c !== this.pulled && c.log + c.plank + c.stick).flatMap(c => c.big ? wagonCircles(c).map((o, i) => ({ ...o, top: TALL, cart: true, bed: c.solid && i < 4 })) : HULL.slice(0, 3).map(([a, r]) => ({ ...point(c, 0, a), r, top: TALL, cart: true }))));
  }
  box(c, on) {
    if (on === !!c.solid) return;
    if (!on) { solids.splice(solids.indexOf(c.solid), 1); c.solid = null; return; }
    solids.push(c.solid = { cart: c, get pos() { return c.group.position; }, get sin() { return Math.sin(c.turn); }, get cos() { return Math.cos(c.turn); }, parts: [{ z: 2.23, hl: 0.3, hw: 0.78, top: 1.31 }], bed: { along: 0, hw: 0.86, hl: 2, high: WAGON.high, rim: 1.12, back: true, top: (side, along) => this.hill(c, side, along) } });
  }
  done(c) { const n = needsOf(c); return Object.keys(n).every(k => c[k] >= n[k]); }
  points(c) { return c.big ? [-1.8, -0.9, 0, 0.9, 1.8].flatMap(a => [-0.7, 0, 0.7].map(s => ({ ...point(c, s, a), y: c.group.position.y + 0.85 }))) : [-0.9, -0.1, 0.7].flatMap(a => [-0.4, 0, 0.4].map(s => ({ ...point(c, s, a), y: c.group.position.y + 0.7 }))); }
  shafts(c) { return c.big ? frontPoints(c) : [1.05, 1.45, 1.8].flatMap(a => [-0.34, 0.34].map(s => ({ ...point(c, s, a), y: c.group.position.y + 0.75 }))); }
  /** Carts whose platform or shafts are within an arm's length, from whichever side. */
  reach(pos) {
    return this.list.filter(c => {
      const dx = pos.x - c.x, dz = pos.z - c.z, side = Math.abs(dx * Math.cos(c.turn) - dz * Math.sin(c.turn)), along = dx * Math.sin(c.turn) + dz * Math.cos(c.turn);
      if (c.big) return Math.hypot(Math.max(0, side - WAGON.wide), Math.max(0, Math.abs(along) - WAGON.long)) < 2 || wagonCircles(c).some(o => Math.hypot(o.x - pos.x, o.z - pos.z) < o.r + 1.3);
      return Math.hypot(Math.max(0, side - PLATFORM.wide), Math.max(0, Math.abs(along) - PLATFORM.long)) < 2 || Math.hypot(side, along - 1.3) < 1.3;
    });
  }
  /** Whether somebody stands at the front, where the shafts are. */
  front(c, p) { return (p.x - c.x) * Math.sin(c.turn) + (p.z - c.z) * Math.cos(c.turn) > (c.big ? 1.75 : 1); }
  check(x, z, turn, things, big = false) {
    const s = { x, z, turn }, spots = big ? [-1.7, -0.6, 0.6, 1.7].flatMap(a => [-0.6, 0, 0.6].map(b => point(s, b, a))).concat([2.6, 3.4, 4.2].map(a => point(s, 0, a))) : [-0.8, -0.1, 0.6, 1.5].map(a => point(s, 0, a));
    return spots.some(p => obstaclesNear(x, z).some(o => Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.6) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.55)) ? 'Something is in the way' : null;
  }
  lay(x, z, turn, big = false) { this.list.push(this.make({ x, z, turn, big })); }
  takes(c, kind) { return c[kind] < (needsOf(c)[kind] ?? 0); }
  add(c, kind) { c[kind]++; this.dress(c); this.stand(c, 0); this.settle(); }
  remove(c) { this.box(c, false); if (c.horse) { c.horse.cart = null; c.horse = null; } this.scene.remove(c.group); this.list.splice(this.list.indexOf(c), 1); this.settle(); return { log: c.log, plank: c.plank, stick: c.stick }; }

  // ---------- pulling ----------
  grab(c) { this.pulled = c; c.v = c.w = c.walked = 0; c.backing = c.stopping = false; this.settle(); }
  letGo() { const c = this.pulled; this.pulled = null; if (c) { c.v = c.w = c.walked = 0; c.stopping = false; this.settle(); } }
  /** One step of driving the horse cart that the player sits on. */
  drive(dt, m) { const c = this.pulled; driveWagon(c, dt, m, this.used(c) / WAGON.room); }
  /** Where the hands are. */
  hands(c) { return point(c, 0, GRIP); }
  /** One step of pulling. wish: the way the player wants to go, on the ground, length 0 to 1. m: the keys, x to the right and y ahead.
   *  Walking on, the shafts swing to where the player goes and the wheels follow. Backwards the cart is pushed straight back, and left and right turn it. */
  pull(dt, wish, m, run) {
    const c = this.pulled, sin = Math.sin(c.turn), cos = Math.cos(c.turn), full = 1 - PULL.loaded * this.used(c) / ROOM, along = wish.x * sin + wish.z * cos, len = Math.min(1, Math.hypot(wish.x, wish.z));
    c.backing = m.y < -0.3 && (c.backing || along < -0.5 * len);
    let v = 0, w = 0;
    if (c.backing) { v = PULL.back * m.y * full; w = -m.x * PULL.turnBack; }
    else if (len > 0.05) {
      const top = (run ? PULL.run : PULL.walk) * full * len, off = turnOf(Math.atan2(wish.x, wish.z) - c.turn);
      v = top * Math.max(0, Math.cos(off)); w = Math.min(top, 3.2) / GRIP * (Math.abs(off) > Math.PI / 2 ? Math.sign(off) : Math.sin(off));
      if (run) w *= 1.25;
    }
    const k = 1 - Math.exp(-6 * dt); c.v += (v - c.v) * k; c.w += (w - c.w) * (1 - Math.exp(-10 * dt));
    const was = this.hands(c), x = c.x, z = c.z, turn = c.turn;
    c.x += sin * c.v * dt; c.z += cos * c.v * dt; c.turn += c.w * dt;
    for (let i = 0; i < 2; i++) this.collide(c);
    const now = this.hands(c), moved = (c.x - x) * sin + (c.z - z) * cos;
    if (dt > 0 && Math.abs(moved) < Math.abs(c.v * dt) * 0.6) c.v = moved / dt;      // held back by something
    if (dt > 0) c.w = Math.sign(c.w) * Math.min(Math.abs(c.w), Math.abs(turnOf(c.turn - turn)) / dt + 0.4);
    c.rolled += moved;
    return { x: now.x, z: now.z, vx: dt > 0 ? (now.x - was.x) / dt : 0, vz: dt > 0 ? (now.z - was.z) / dt : 0 };
  }
  /** Pushes a cart and the player out of what they run into. A knock at one end also turns the cart, so that it slides past. */
  collide(c) {
    for (const [a, r] of HULL) for (const o of obstaclesNear(c.x, c.z)) {
      const p = point(c, 0, a), dx = p.x - o.x, dz = p.z - o.z, min = o.r + r; if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
      const d = Math.hypot(dx, dz) || 1e-3; if (d >= min) continue;
      const nx = dx / d, nz = dz / d, arm = a * (nx * Math.cos(c.turn) - nz * Math.sin(c.turn)), share = (min - d) / (1 + arm * arm / 0.6);
      c.x += nx * share; c.z += nz * share; c.turn += arm / 0.6 * share;
    }
  }
  /** Puts a cart where it is: level on its legs, or lifted by the shafts, and leaning with the ground. */
  stand(c, dt) {
    if (c.big) return standWagon(c, dt);
    const y = groundAt(c.x, c.z), hands = this.hands(c), held = c === this.pulled, k = dt ? 1 - Math.exp(-9 * dt) : 1;
    c.lift += ((held ? 0.05 : 0) - c.lift) * k; c.tilt += (Math.atan2(groundAt(hands.x, hands.z) - y, GRIP) - c.tilt) * k;
    c.group.position.set(c.x, dt ? c.group.position.y + (y - c.group.position.y) * (1 - Math.exp(-14 * dt)) : y, c.z); c.group.rotation.y = c.turn;
    c.body.rotation.x = -c.lift - c.tilt; for (const w of c.wheels) w.rotation.x = c.rolled / WHEEL;
  }
  update(dt, pos, far) {
    for (const c of this.list) {
      const near = Math.hypot(c.x - pos.x, c.z - pos.z); c.group.visible = near < far;
      if (c === this.pulled || (c.big ? c.horse ? c.lift < 0.154 : c.lift > -0.169 : c.lift > 1e-3)) this.stand(c, dt);
    }
  }
  /** The closest finished cart, with how far it is. */
  nearest(pos) { let best = null; for (const c of this.list) if (this.done(c)) { const far = Math.hypot(c.x - pos.x, c.z - pos.z); if (!best || far < best.far) best = { cart: c, far }; } return best; }
  clearings() { return this.list.map(c => ({ x: c.x, z: c.z, wide: c.big ? 2 : 1.5 })); }
  save() { return this.list.map(({ x, z, turn, log, plank, stick, load, big, bend }) => ({ x, z, turn, log, plank, stick, load, ...(big && { big, bend }) })); }
}
