// The tractor and the front loader that goes on it: what they look like. The tractor is driven like the trucks, see truck.js, and its nose
// points along +Z too. What the loader does is in loaders.js.
import * as THREE from 'three';
import { bench, C, HOODS, MODELS, TYRE, weld } from './truck.js';
import { Heap } from './bulk.js';
import { handItem, highOf, layDown, pitchOf } from './items.js';

const BIG = 0.72, quarter = Math.PI / 2;      // BIG: how high the middle of the rear wheels is
/** The front loader. most: how many pieces its bucket holds. from: where the middle of a loose one is, seen from the tractor it goes on. at, r: a circle that stands in for the bucket while it is down, seen from the tractor. */
export const BUCKET = { most: 100, from: 2, at: 2.75, r: 0.75 };
const PIVOT = { y: 1.45, z: -1.7 }, PIN = { y: -1.15, z: 2.35 }, UP = 1.067;      // PIVOT: where the arms turn, PIN: where the bucket hangs on them, seen from there, UP: how far they turn

/** The log claw. side, y, z: where the lowest log in it is, seen from the tractor, turn: which way the logs point, open: how far it is. HANG: how it hangs while it drives. */
export const HANG = { side: 0, y: 0.35, z: 2.85, turn: quarter, open: 0 }, HOLD = 9;
const BOOM = { y: 1.55, z: 0.25, part: 1.72 }, HEAD = 1.34;      // BOOM: where the arms turn and how long each of their three parts is, HEAD: how far the claw hangs below their end

export function buildTractor(has, ghost) {
  const { root, body, piece, add, box, slab, steering, fuel, electrics, motor, lidOf, hung } = bench(has, ghost), { rear, base, hitches } = MODELS.tractor, front = rear + base;
  // Two beams: the frame, and the axles
  piece('beam', 0); box(C.dark, 0.4, 0.26, 3.0, 0, 0.64, 0.32);
  piece('beam', 1); box(C.dark, 1.1, 0.24, 0.26, 0, BIG, rear); box(C.dark, 1.0, 0.12, 0.14, 0, TYRE + 0.02, front); box(C.dark, 0.5, 0.36, 0.1, 0, 0.72, 1.86);
  piece('hitch', 0); box(C.dark, 0.14, 0.1, 0.62, 0, 0.52, -1.42); add(new THREE.SphereGeometry(0.07, 8, 6), C.metal, 0, 0.6, hitches.trailer.at);
  piece('tank', 0); fuel(-0.37, 0.52, 0.3, 0.15, 0.6);
  piece('engine', 0); motor({ y: 0.78, z: 1.01, w: 0.46, h: 0.5, l: 0.68, grid: { y: 1, z: 1.74, w: 0.48, h: 0.34 }, turbo: [0, 1.1, 1.55, 0.95, true] }); add(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), C.metal, -0.27, 1.8, 0.46); add(new THREE.CylinderGeometry(0.06, 0.06, 0.34, 8), C.dark, -0.27, 1.72, 0.46);      // the exhaust stands behind the bonnet

  // Three panels: the bonnet, the platform with the mudguards, and the cab
  piece('panel', 0); slab(C.green, [[0.3, 1.04], [0.3, 1.5], [0.56, 1.483], [0.56, 1.04]], 0.72);
  const lid = lidOf(HOODS.tractor); slab(C.green, [[0.66, 1.43], [0.66, 1.476], [1.5, 1.42], [1.82, 1.32], [1.84, 1.28], [1.8, 1.27], [1.48, 1.37]], 0.72, 0, lid); for (const s of [-1, 1]) slab(C.green, [[0.66, 1.04], [0.66, 1.4], [1.48, 1.34], [1.78, 1.25], [1.83, 1.04]], 0.09, s * 0.305, lid); box(C.green, 0.52, 0.29, 0.06, 0, 1.145, 1.85, lid);
  box(C.dark, 0.5, 0.26, 0.03, 0, 1.15, 1.89, lid); for (let i = 0; i < 3; i++) box(C.trim, 0.46, 0.03, 0.03, 0, 1.08 + i * 0.07, 1.905, lid); for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 10), C.lamp, s * 0.3, 1.18, 1.89, lid).rotation.x = quarter; for (let i = 0; i < 3; i++) box(C.dark, 0.02, 0.18, 0.05, s * 0.35, 1.2, 0.95 + i * 0.12, lid); } hung(lid);
  piece('panel', 1); box(C.green, 0.94, 0.5, 1.3, 0, 1.0, -0.5); box(C.dark, 1.0, 0.05, 0.42, 0, 0.77, 0.02);
  for (const s of [-1, 1]) {
    const guard = new THREE.CylinderGeometry(0.82, 0.82, 0.46, 12, 1, true, -0.2, Math.PI * 0.86); guard.rotateZ(quarter); add(guard, C.leaf, s * 0.71, BIG, rear); box(C.dark, 0.2, 0.04, 0.3, s * 0.56, 0.52, 0.32); box(C.brake, 0.12, 0.1, 0.05, s * 0.4, 1.0, -1.17);
  }
  box(C.dark, 0.5, 0.12, 0.46, 0, 1.3, -0.62); box(C.dark, 0.5, 0.56, 0.1, 0, 1.6, -0.9); box(C.dark, 0.6, 0.18, 0.2, 0, 1.44, 0.22);
  const wheel = steering(0, 1.66, -0.1, 0.4); electrics({ dash: { y: 1.45, z: 0.105, wide: 0.56 }, runs: [[0.217, 0.6, -1.1, 1.75]], boards: [[0.16, 1.545, 0.21]], screen: [-0.33, 1.76, 0.1, -0.3], arm: 0.22 });
  piece('wool', 0); box(C.wool, 0.42, 0.42, 0.15, 0, 1.64, -0.88); box(C.wool, 0.44, 0.06, 0.4, 0, 1.37, -0.6);
  piece('panel', 2); for (const s of [-1, 1]) {
    box(C.dark, 0.06, 1.12, 0.06, s * 0.5, 1.8, -1.12); box(C.dark, 0.06, 1.12, 0.06, s * 0.5, 1.8, 0.27); box(C.dark, 0.05, 0.05, 1.36, s * 0.5, 2.33, -0.42);
    add(new THREE.PlaneGeometry(1.3, 1.05), C.glass, s * 0.5, 1.8, -0.42).rotation.y = quarter; box(C.dark, 0.16, 0.03, 0.03, s * 0.6, 2.0, 0.29); box(C.dark, 0.13, 0.22, 0.04, s * 0.74, 1.94, 0.3);
  }
  add(new THREE.PlaneGeometry(0.96, 1.05), C.glass, 0, 1.8, 0.28); add(new THREE.PlaneGeometry(0.96, 1.05), C.glass, 0, 1.8, -1.13); slab(C.trim, [[-1.24, 2.36], [-1.16, 2.48], [0.32, 2.48], [0.42, 2.36]], 1.18);

  const wheels = [];
  for (const [i, s, z, x, r, wide] of [[0, 1, front, 0.66, TYRE, 0.25], [1, -1, front, 0.66, TYRE, 0.25], [2, 1, rear, 0.74, BIG, 0.38], [3, -1, rear, 0.74, BIG, 0.38]]) {
    const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(s * x, r, z); steer.add(spin); root.add(steer); piece('wheel', i);
    add(new THREE.CylinderGeometry(r - 0.03, r - 0.03, wide, 16), C.tyre, 0, 0, 0, spin).rotation.z = quarter; add(new THREE.CylinderGeometry(r * 0.52, r * 0.52, wide + 0.02, 10), C.ochre, 0, 0, 0, spin).rotation.z = quarter; box(C.dark, wide + 0.04, 0.08, r * 0.6, 0, 0, 0, spin);
    const n = r > 0.5 ? 14 : 10; for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const a = (k + (e > 0 ? 0.5 : 0)) / n * Math.PI * 2, lug = box(C.tyre, wide * 0.52, 0.07, 0.07, e * wide * 0.24, Math.cos(a) * (r - 0.035), Math.sin(a) * (r - 0.035), spin); lug.rotation.x = a; }
    weld(spin); wheels.push({ steer, spin, front: z === front, r });
  }
  weld(body, wheel, lid);
  return { root, body, wheels, wheel, lid };
}

/** The front loader: two beams are the arms with the posts they turn on, two panels the bucket, two iron bars its edge and the rams. It stands on two legs while it is loose. */
export function buildLoader(has, ghost) {
  const { root, body, piece, add, box } = bench(has, ghost), arms = new THREE.Group(), bucket = new THREE.Group(), stand = []; arms.position.set(0, PIVOT.y, PIVOT.z); bucket.position.set(0, PIN.y, PIN.z); arms.add(bucket); body.add(arms);
  /** A bar between two points [z, y], beside the middle. */
  const bar = (mat, w, h, x, [z, y], [z2, y2], parent) => { box(mat, w, h, Math.hypot(z2 - z, y2 - y) + h * 0.6, x, (y + y2) / 2, (z + z2) / 2, parent).rotation.x = -Math.atan2(y2 - y, z2 - z); };
  const elbow = [1.4, -0.3];
  for (const [i, s] of [[0, 1], [1, -1]]) {
    piece('beam', i); box(C.dark, 0.1, 0.86, 0.2, s * 0.46, 1.08, PIVOT.z); bar(C.ochre, 0.09, 0.15, s * 0.46, [0, 0], elbow, arms); bar(C.ochre, 0.088, 0.148, s * 0.46, elbow, [PIN.z - 0.02, PIN.y], arms); add(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8), C.metal, s * 0.46, 0, 0, arms).rotation.z = quarter;
    stand.push(box(C.metal, 0.05, 1.32, 0.05, s * 0.46, 0.66, -1.35), box(C.metal, 0.12, 0.03, 0.16, s * 0.46, 0.015, -1.35));
    piece('iron', i); bar(C.metal, 0.05, 0.05, s * 0.46, [1.25, -0.08], [PIN.z + 0.02, PIN.y + 0.32], arms);
  }
  piece('beam', 1); box(C.ochre, 0.84, 0.1, 0.1, 0, -0.62, 1.8, arms);
  piece('panel', 0); box(C.dark, 1.86, 0.62, 0.05, 0, 0.1, 0.06, bucket); box(C.dark, 1.86, 0.05, 0.76, 0, -0.2, 0.42, bucket);
  piece('panel', 1); for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0.035, -0.225], [0.8, -0.225], [0.72, -0.05], [0.2, 0.41], [0.035, 0.41]].map(([z, y]) => new THREE.Vector2(-z, y))), { depth: 0.04, bevelEnabled: false }); g.translate(0, 0, -0.02); g.rotateY(quarter); add(g, C.ochre, s * 0.93, 0, 0, bucket); } box(C.ochre, 1.9, 0.07, 0.09, 0, 0.43, 0.07, bucket);
  piece('iron', 0); box(C.metal, 1.86, 0.03, 0.12, 0, -0.205, 0.85, bucket); piece('iron', 1); for (let i = 0; i < 6; i++) box(C.metal, 0.07, 0.04, 0.12, -0.8 + i * 0.32, -0.2, 0.94, bucket);
  weld(bucket); weld(arms, bucket); weld(body, arms, ...stand); let heap = null;
  return { root, body, stand, spins: [], arms, bucket,
    /** up: how far the arms are up, from 0 to 1. lean: how far the bucket leans forward, in radians. */
    pose(up, lean) { arms.rotation.x = -up * UP; bucket.rotation.x = up * UP + lean; },
    fill(kind, n) { if (!heap) { if (!n) return; heap = new Heap(1.72, 0.74, 0.42); heap.group.position.set(0, -0.16, 0.42); bucket.add(heap.group); } heap.set(kind, n / BUCKET.most); } };
}

/** The log claw: two beams are the arms, which slide out of themselves, four iron bars the fingers. The claw turns on its own, and slides a bit to both sides. */
export function buildClaw(has, ghost) {
  const { root, body, piece, add, box } = bench(has, ghost), arms = new THREE.Group(), slides = [new THREE.Group(), new THREE.Group()], head = new THREE.Group(), slider = new THREE.Group(), grip = new THREE.Group(), stand = [], fingers = [], { part } = BOOM; arms.position.set(0, BOOM.y, BOOM.z - BUCKET.from); arms.add(...slides); slider.add(grip); head.add(slider); body.add(arms, head);
  for (const [i, s] of [[0, 1], [1, -1]]) {
    piece('beam', i); box(C.dark, 0.1, 0.96, 0.2, s * 0.46, 1.1, BOOM.z - BUCKET.from); add(new THREE.CylinderGeometry(0.06, 0.06, 0.15, 8), C.metal, s * 0.46, 0, 0, arms).rotation.z = quarter;
    box(C.ochre, 0.1, 0.17, part, s * 0.46, 0, part / 2, arms); box(C.metal, 0.075, 0.13, part, s * 0.46, 0, -part / 2, slides[0]); box(C.ochre, 0.055, 0.095, part, s * 0.46, 0, -part / 2, slides[1]);
    stand.push(box(C.metal, 0.05, 1.32, 0.05, s * 0.46, 0.66, -1.35), box(C.metal, 0.12, 0.03, 0.16, s * 0.46, 0.015, -1.35));
  }
  piece('beam', 0); box(C.dark, 1.72, 0.1, 0.1, 0, 0, 0, head); piece('beam', 1); box(C.ochre, 0.22, 0.2, 0.2, 0, -0.03, 0, slider); add(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 10), C.metal, 0, -0.16, 0, slider);
  piece('beam', 0); box(C.dark, 0.44, 0.1, 0.96, 0, -0.26, 0, grip);
  // A finger from its hinge out, down beside the logs, and in under them. Two on each side of the logs.
  const line = [[0, 0], [0.34, -0.03], [0.4, -0.16], [0.4, -0.86], [0.27, -1.03]];
  for (const [i, [s, z]] of [[1, 0.36], [-1, 0.36], [1, -0.36], [-1, -0.36]].entries()) {
    const f = new THREE.Group(); f.position.set(s * 0.18, -0.26, z); grip.add(f); fingers.push([f, s]); piece('iron', i);
    line.slice(1).forEach(([x, y], k) => { const [u, v] = line[k]; box(k === 3 ? C.metal : C.ochre, 0.055, Math.hypot(x - u, y - v) + 0.04, 0.09, s * (x + u) / 2, (y + v) / 2, 0, f).rotation.z = Math.atan2(s * (x - u), v - y); }); weld(f);
  }
  weld(grip, ...fingers.map(f => f[0])); weld(slider, grip); weld(head, slider); for (const s of slides) weld(s); weld(arms, ...slides); weld(body, arms, head, ...stand); let logs = null;
  const pose = ({ side, y, z, turn, open }) => {
    const up = y + HEAD - BOOM.y, out = z - BOOM.z, long = Math.hypot(up, out); arms.rotation.x = -Math.atan2(up, out); slides[0].position.z = Math.max(part, part + (long - part) / 2); slides[1].position.z = Math.max(part, long);
    head.position.set(0, y + HEAD, z - BUCKET.from); slider.position.x = side; grip.rotation.y = turn; for (const [f, s] of fingers) f.rotation.z = s * open * 0.5;
  };
  pose({ ...HANG, y: 0.02 });
  return { root, body, stand, spins: [], pose,
    /** Shows how many logs are in it. */
    fill(kind, n) {
      if (!logs) { if (!n) return; const o = handItem('log'); logs = new THREE.InstancedMesh(o.geometry, o.material, HOLD); logs.castShadow = logs.receiveShadow = true; logs.frustumCulled = false; const e = new THREE.Euler(), m = new THREE.Matrix4(), low = layDown('log', 0, e); for (let i = 0; i < HOLD; i++) { const { x, y } = bundle(i); logs.setMatrixAt(i, m.makeRotationFromEuler(e).setPosition(x, y + low - HEAD, 0)); } grip.add(logs); }
      logs.count = n; logs.visible = n > 0;
    } };
}
/** Where log number i lies in the claw: three beside each other, three high. */
export const bundle = i => ({ kind: 'log', x: [0, -1, 1][i % 3] * pitchOf('log'), z: 0, y: Math.floor(i / 3) * highOf('log'), turn: 0 });
