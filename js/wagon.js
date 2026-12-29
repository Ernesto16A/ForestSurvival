// The horse cart: a long platform on four wheels. The front wheels sit on an axle that turns with the shafts, and a horse walks
// between those. It is one of the carts, see carts.js: this file has what it looks like and how it drives.
// Its place is the middle of the platform, its shafts point along +Z. bend: how far the shafts are turned from that.
import * as THREE from 'three';
import { groundAt, obstaclesNear } from './world.js';
import { fuse } from './fuse.js';

export const HORSE_CART = { log: 3, plank: 14, stick: 8 };
const FLOOR = 0.84, BASE = 2.8, REAR = 0.48, FORE = 0.34;      // BASE: from the back axle to the front one. REAR, FORE: how big the wheels are
/** How far in front of the front axle the middle of the horse is. */
const HORSE = 2.25;
export const WAGON = { name: 'horse cart', wide: 0.81, long: 2, mid: 0, high: FLOOR, base: FLOOR, room: 72, logs: 4, planks: 3, miss: 0.4, ends: [-1, 1] };
/** Where the player's feet are when they sit on it, measured from its middle. */
export const SEAT = { y: 0.52, z: 2.1 };
export const DRIVE = { walk: 4.4, trot: 8.4, back: 1.6, loaded: 0.3, start: 3.2, stop: 6.5, bend: 0.95, swing: 1.7, aside: 0.8, lean: 1.4 };      // loaded: the part of the speed a full cart takes away. bend: how far the shafts turn. swing: how fast at most. aside: how fast the horse steps sideways then, for every metre it goes. lean: how fast the cart may turn, which makes bends wider at speed
const HULL = [[-1.55, 0.88], [-0.55, 0.9], [0.55, 0.9], [1.55, 0.88]], BODY = [[HORSE - 0.4, 0.4], [HORSE + 0.4, 0.4], [HORSE + 1.05, 0.25]];      // circles [along, radius] that hit things: the cart, and the horse from the front axle
const turnOf = a => Math.atan2(Math.sin(a), Math.cos(a)), limit = (v, most) => Math.max(-most, Math.min(most, v));
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), C = { bark: paint('#6b4c33'), cut: paint('#c79a62'), wood: paint('#a8743f'), plank: paint('#8c5c30'), pole: paint('#b98a58') };
const box = new THREE.BoxGeometry(1, 1, 1), pole = new THREE.CylinderGeometry(0.034, 0.04, 1, 6), disc = new THREE.CylinderGeometry(1, 1, 0.1, 16), face = new THREE.CylinderGeometry(0.86, 0.86, 0.12, 16);
for (const g of [disc, face]) g.rotateZ(Math.PI / 2);

/** The pieces that are there are solid, the ones still needed are ghosts. Gives the parts that move. */
export function arrangeWagon(group, logs, planks, sticks, ghost) {
  group.clear();
  const body = new THREE.Group(), bogie = new THREE.Group(), shafts = new THREE.Group(), wheels = [], front = [];
  group.add(body); bogie.position.set(0, FORE, BASE / 2); body.add(bogie); shafts.position.set(0, 0.2, 0.25); bogie.add(shafts);
  const put = (parent, geo, mat, real, x, y, z, w = 1, h = 1, l = 1) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.position.set(x, y, z); m.scale.set(w, h, l); m.castShadow = m.receiveShadow = real; parent.add(m); return m; };
  const wheel = (parent, real, r, x, y, z, list) => { const spin = new THREE.Group(); spin.position.set(x, y, z); parent.add(spin); list.push(spin); put(spin, disc, C.bark, real, 0, 0, 0, 1, r, r); put(spin, face, C.cut, real, 0, 0, 0, 1, r, r); put(spin, box, C.plank, real, 0, 0, 0, 0.15, 0.1, r * 1.55); };
  // The first log is the back axle with its wheels, the second one the front axle, the third one the two beams under the floor.
  for (const s of [-1, 1]) { wheel(body, logs > 0, REAR, s * 0.95, REAR, -BASE / 2, wheels); wheel(bogie, logs > 1, FORE, s * 0.6, 0, 0, front); }
  put(body, box, C.bark, logs > 0, 0, REAR, -BASE / 2, 1.8, 0.13, 0.13); put(bogie, box, C.bark, logs > 1, 0, 0, 0, 1.1, 0.13, 0.13); put(bogie, box, C.bark, logs > 1, 0, 0.18, 0, 0.34, 0.24, 0.34);
  for (const s of [-1, 1]) put(body, box, C.bark, logs > 2, s * 0.42, FLOOR - 0.13, 0, 0.12, 0.12, 3.96);
  for (let i = 0; i < 12; i++) put(body, box, i % 6 & 1 ? C.wood : C.plank, planks > i, (i % 6 - 2.5) * 0.268, FLOOR - 0.035, i < 6 ? -1 : 1, 0.256, 0.07, 1.98);
  put(body, box, C.wood, planks > 12, 0, 1.28, 2.04, 1.5, 0.06, 0.32); put(body, box, C.plank, planks > 13, 0, 0.76, 2.28, 1.5, 0.05, 0.42).rotation.x = -0.3;      // the seat, and a board for the feet
  for (const s of [-1, 1]) {
    const i = s > 0 ? 1 : 0, shaft = put(shafts, pole, C.pole, sticks > i, s * 0.4, 0, 1.4, 1.15, 2.9, 1.15); shaft.rotation.x = Math.PI / 2;
    for (const e of [0, 1]) {      // a rail along each side, out of two sticks
      const real = sticks > 2 + i + e * 2, z = e ? 1 : -1; put(body, pole, C.pole, real, s * 0.83, FLOOR + 0.24, z, 1, 1.98, 1).rotation.x = Math.PI / 2;
      for (const d of [-0.9, 0.75]) put(body, pole, C.pole, real, s * 0.83, FLOOR + 0.1, z + d, 1, 0.32, 1);
    }
    put(body, pole, C.pole, sticks > 6 + i, s * 0.6, 1.03, 2.04, 1.2, 0.5, 1.2);      // what the seat stands on
  }
  for (const g of [body, bogie, shafts, ...wheels, ...front]) fuse(g); return { body, wheels, bogie, front, shafts };
}

const ahead = (p, turn, far) => ({ x: p.x + Math.sin(turn) * far, z: p.z + Math.cos(turn) * far });
/** Where the horse stands, and the way it faces. more: that much further ahead. */
export const harnessAt = (c, more = 0) => { const f = ahead(c, c.turn, BASE / 2), turn = c.turn + (c.bend ?? 0); return { ...ahead(f, turn, HORSE + more), turn }; };
/** Points of the horse, or of the shafts without one, to aim at. */
export const frontPoints = c => { const y = c.horse ? [0.8, 1.2] : [0.35, 0.35]; return [-1.4, -0.7, 0, 0.6].flatMap(d => { const p = harnessAt(c, d); return (d < -1 ? [0.6] : y).map(h => ({ ...p, y: c.group.position.y + h })); }).concat([-0.5, 0, 0.5].map(s => ({ x: c.x + Math.cos(c.turn) * s + Math.sin(c.turn) * 2.04, z: c.z - Math.sin(c.turn) * s + Math.cos(c.turn) * 2.04, y: c.group.position.y + 1.25 }))); };
/** Circles that others run into. */
export const wagonCircles = c => HULL.map(([a, r]) => ({ ...ahead(c, c.turn, a), r })).concat(c.horse ? BODY.slice(0, 2).map(([a, r]) => ({ ...harnessAt(c, a - HORSE), r })) : []);

/** One step of driving. m: the keys, x to the right and y ahead. The horse goes where it is steered and the cart rolls after it: no wheel ever slides.
 *  The horse and the front wheels turn to the side of the key that is held, also backwards, as the front wheels of the truck do. */
export function driveWagon(c, dt, m, share) {
  const full = 1 - DRIVE.loaded * share, y = limit(m.y * 1.42, 1), x = limit(m.x * 1.42, 1), top = c.stopping ? 0 : y > 0.1 ? (m.run ? DRIVE.trot : DRIVE.walk) * y * full : y < -0.1 ? DRIVE.back * y * full : 0;
  const more = top - c.v, soft = Math.abs(top) > Math.abs(c.v) && top * c.v >= 0 ? DRIVE.start : DRIVE.stop; c.v += limit(more, soft * dt);
  const back = c.v < -0.05, most = Math.min(back ? 0.6 : DRIVE.bend, Math.asin(Math.min(1, DRIVE.lean * BASE / Math.max(0.1, Math.abs(c.v))))), want = -x * most;
  c.bend += limit(want - c.bend, Math.min(DRIVE.swing, Math.abs(c.v) * DRIVE.aside / HORSE) * dt);      // the horse only turns while it walks, and steps aside more slowly than it goes ahead
  const was = { x: c.x, z: c.z, turn: c.turn }, b = ahead(c, c.turn, -BASE / 2), f = ahead(ahead(c, c.turn, BASE / 2), c.turn + c.bend, c.v * dt), way = c.turn + c.bend;
  c.turn += turnOf(Math.atan2(f.x - b.x, f.z - b.z) - c.turn); c.bend = limit(turnOf(way - c.turn), DRIVE.bend); const mid = ahead(f, c.turn, -BASE / 2); c.x = mid.x; c.z = mid.z;
  for (let i = 0; i < 3; i++) if (!knock(c)) break;
  const moved = (c.x - was.x) * Math.sin(c.turn) + (c.z - was.z) * Math.cos(c.turn);
  if (dt > 0 && Math.abs(moved) < Math.abs(c.v * dt * Math.cos(c.bend)) * 0.6) c.v = moved / dt;      // held back by something
  c.rolled += moved; c.walked = moved / Math.max(0.5, Math.cos(c.bend));
}
/** Pushes it out of what it runs into. Knocked from the side the cart turns, and the horse swings on its shafts. Knocked from the front or the back it stops. */
function knock(c) {
  let hit = false;
  for (const o of obstaclesNear(c.x, c.z)) {
    if (Math.abs(o.x - c.x) > 7 || Math.abs(o.z - c.z) > 7) continue;
    for (const [list, horse] of [[HULL, false], [BODY, true]]) for (const [a, r] of list) {
      const p = horse ? harnessAt(c, a - HORSE) : ahead(c, c.turn, a), dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || 1e-3, deep = o.r + r - d; if (deep <= 0) continue;
      const turn = horse ? c.turn + c.bend : c.turn, sin = Math.sin(turn), cos = Math.cos(turn), side = (dx * cos - dz * sin) / d * deep, length = (dx * sin + dz * cos) / d * deep; hit = true;
      let left = side;
      if (horse) { const old = c.bend; c.bend = limit(c.bend + side / a, DRIVE.bend); left = side - (c.bend - old) * a; const k = length / Math.max(0.5, Math.cos(c.bend)); c.x += Math.sin(c.turn) * k; c.z += Math.cos(c.turn) * k; if (Math.abs(left) > 1e-4) c.turn += left / (a + BASE / 2); }
      else { const arm = a * a / (a * a + 0.5); c.x += sin * length + cos * side * (1 - arm); c.z += cos * length - sin * side * (1 - arm); if (a) c.turn += side * arm / a; }
    }
  }
  return hit;
}
/** Puts it where it is, leaning with the ground, and its horse between the shafts. dt: 0 for at once. */
export function standWagon(c, dt) {
  const f = ahead(c, c.turn, BASE / 2), b = ahead(c, c.turn, -BASE / 2), hf = groundAt(f.x, f.z), hb = groundAt(b.x, b.z), k = dt ? 1 - Math.exp(-14 * dt) : 1;
  c.group.position.set(c.x, c.group.position.y + ((hf + hb) / 2 - c.group.position.y) * k, c.z); c.group.rotation.y = c.turn; c.tilt += (Math.atan2(hf - hb, BASE) - c.tilt) * k; c.body.rotation.x = -c.tilt;
  c.bogie.rotation.y = c.bend; const up = c.horse ? 0.155 : -0.17; c.lift += (up - c.lift) * (dt ? 1 - Math.exp(-6 * dt) : 1); c.shafts.rotation.x = -c.lift;
  for (const w of c.wheels) w.rotation.x = c.rolled / REAR; for (const w of c.front) w.rotation.x = c.rolled / FORE;
  if (c.horse) { const h = c.horse, p = harnessAt(c); Object.assign(h, { x: p.x, z: p.z, turn: p.turn }); }
}
