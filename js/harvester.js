// The harvester: a vehicle of its own that cuts ripe plots, four beside each other, while it drives over them. What it cuts goes into the tank on top, the seeds go into a
// smaller one, and each has a pipe on its own side of the harvester that fills a tipper there, or a seeder. What it can cut depends on the header it carries: these are built and
// stand around like the front loader of a tractor, and go on and off the same way, see loaders.js.
import * as THREE from 'three';
import { bench, C, HOODS, TYRE, weld } from './truck.js';
import { Heap, HEAPS } from './bulk.js';
import { handItem } from './items.js';
import { CROPS, isRoot, YIELD } from './fields.js';

const BIG = 0.72, quarter = Math.PI / 2;      // BIG: how high the middle of the front wheels is
/** What they are made of. */
export const HARVESTER = { beam: 4, engine: 1, tank: 1, wheel: 4, panel: 8, hitch: 1, wool: 1, cable: 3, circuit: 2, screen: 1 }, WHEAT_HEAD = { beam: 1, panel: 2, iron: 4 }, CORN_HEAD = { beam: 1, panel: 3, iron: 2 }, ROOT_HEAD = { beam: 2, panel: 1, iron: 6 }, HEAD_TRAILER = { beam: 2, wheel: 2, iron: 2 }, HEAD_RACK = { beam: 4, iron: 6 };
/** The headers, by the kind they have in TRAILERS: what each one cuts, what it is called, and how far ahead of its middle it cuts. */
export const HEADERS = { wheathead: { cuts: ['wheat'], name: 'wheat header', at: 0.5 }, cornhead: { cuts: ['corn'], name: 'corn header', at: 0.4 }, roothead: { cuts: ['carrot', 'potato'], name: 'root header', at: 0.35 } };
const headerFor = crop => Object.values(HEADERS).find(h => h.cuts.includes(crop)).name;
/** What is on the front of a tractor or a harvester, in words. */
export const wornName = tool => tool?.header ? HEADERS[tool.header].name : tool?.claw ? 'log claw' : 'front loader';
/** from: where the middle of a header is, seen from the harvester. sides, r: circles that stand in for it, beside each other. half: how far to each side it cuts. */
export const HEAD = { from: 2.55, sides: [-1.5, -0.5, 0.5, 1.5], r: 0.5, along: 0.2, half: 1.98 };
/** How many pieces of the crop and how many seeds it holds. */
export const ROOM = { grain: 300, grist: 150 };
/** The tow ball of the harvester, and the header trailer: bar: how far its hitch is ahead of its axle, high: how high a header lies on it, off: how far that is moved so that it lies in the middle, side: where the wheels are. */
export const TAIL = -2.8, CRADLE = { bar: 3.96, high: 0.45, off: 0.4, side: 0.92 };
const UP = 0.35, OVER = 2, PACE = 1.2;      // UP: how high the header is without work mode, OVER: how many times as high when it goes onto a header trailer, PACE: how much of the way in a second
const SPOUT = { y: 2.86, drop: 0.3, arm: 1.75, short: 1.35, long: 3.45, idle: 2.4, out: 1.55, rate: 75, turn: 2.6, slide: 2.2 }, PIPES = { grain: { side: 1, x: 0.7, z: -0.6 }, grist: { side: -1, x: -0.7, z: -1.3 } };      // the pipes: how high, how far their end hangs down, how long the thick part is, how short and how long they can be, how long they are with nothing under them, how far beside the harvester they must reach, pieces a second, and how fast they move. PIPES: where each one turns
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), toward = (a, b, step) => a + Math.max(-step, Math.min(step, b - a)), clamp = (v, m) => Math.max(-m, Math.min(m, v));

export function buildHarvester(has, ghost) {
  const { root, body, piece, add, box, slab, steering, fuel, electrics, motor, battery, lidOf, hung } = bench(has, ghost), front = 0.9, back = -1.7, feeder = new THREE.Group(), pipes = {}, bins = {};
  // Four beams: two along the frame, and the axles
  for (const [i, s] of [[0, 1], [1, -1]]) { piece('beam', i); box(C.dark, 0.14, 0.2, 3.7, s * 0.42, 0.72, -0.5); }
  piece('beam', 2); box(C.dark, 1.5, 0.26, 0.28, 0, BIG, front); box(C.dark, 0.1, 0.1, 0.9, 0.6, 1.02, 1.7); piece('beam', 3); box(C.dark, 1.3, 0.14, 0.16, 0, TYRE + 0.04, back); box(C.dark, 0.3, 0.3, 0.2, 0, 0.62, back);
  piece('hitch', 0); box(C.dark, 0.16, 0.1, 0.66, 0, 0.52, -2.5); add(new THREE.SphereGeometry(0.07, 8, 6), C.metal, 0, 0.6, TAIL);      // tow ball
  piece('tank', 0); fuel(0.78, 0.62, -0.72, 0.17, 0.75);
  piece('engine', 0); motor({ y: 1.78, z: -2.04, w: 0.6, h: 0.44, l: 0.6, front: -1, turbo: [0.46, 2, -2.1] }); battery(-0.42, 1.76, -2.05); box(C.dark, 1.78, 0.05, 0.7, 0, 1.735, -2.04); add(new THREE.CylinderGeometry(0.05, 0.05, 0.85, 8), C.metal, 0.76, 2.18, -2.05);

  // Eight panels: the two sides, the belly with the feeder, the cab in two, the tank for the crop, the one for the seeds, and the tail
  for (const [i, s] of [[0, 1], [1, -1]]) {
    piece('panel', i); const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0.62, 1.5], [0.62, 2.1], [-1.75, 2.1], [-2.35, 1.85], [-2.45, 1.0], [-2.2, 0.86], [-2.12, 1.0], [-1.7, 1.12], [-1.28, 1.0], [-1.1, 0.82], [0.1, 0.82], [0.1, 1.3], [0.24, 1.5]].map(([z, y]) => new THREE.Vector2(-z, y))), { depth: 0.07, bevelEnabled: false });
    g.translate(0, 0, -0.035); g.rotateY(quarter); add(g, C.green, s * 0.95, 0, 0); box(C.ochre, 0.02, 0.1, 2.2, s * 0.995, 1.62, -0.6); box(C.dark, 0.02, 0.32, 0.6, s * 0.99, 1.28, -1.85); box(C.brake, 0.14, 0.2, 0.05, s * 0.8, 1.35, -2.46);
  }
  piece('panel', 2); box(C.dark, 1.16, 0.62, 3.3, 0, 1.14, -0.7); box(C.leaf, 1.84, 0.05, 2.36, 0, 2.08, -0.57); feeder.position.set(0, 1.0, 1.3); body.add(feeder); box(C.leaf, 0.72, 0.4, 1.08, 0, 0, 0.5, feeder); for (const s of [-1, 1]) box(C.dark, 0.05, 0.1, 1.06, s * 0.37, 0.1, 0.5, feeder); box(C.dark, 0.8, 0.46, 0.06, 0, 0, 1.04, feeder);
  piece('panel', 3); box(C.dark, 1.36, 0.06, 1.3, 0, 1.02, 1.3); for (const s of [-1, 1]) { box(C.green, 0.06, 0.5, 1.26, s * 0.67, 1.28, 1.31); box(C.trim, 0.03, 0.05, 0.15, s * 0.71, 1.44, 0.95); } box(C.green, 1.28, 0.5, 0.05, 0, 1.28, 1.92); box(C.green, 1.28, 1.05, 0.05, 0, 1.56, 0.7);
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 10), C.lamp, s * 0.5, 1.4, 1.95).rotation.x = quarter; for (let i = 0; i < 3; i++) box(C.metal, 0.3, 0.03, 0.12, s * 0.84, 0.42 + i * 0.24, 1.82); }
  box(C.dark, 0.5, 0.36, 0.46, 0, 1.24, 1.16); box(C.dark, 0.5, 0.62, 0.1, 0, 1.75, 0.88); box(C.dark, 0.9, 0.16, 0.22, 0, 1.6, 1.78); const wheel = steering(0, 1.76, 1.52, 0.3);
  electrics({ dash: { y: 1.57, z: 1.655, wide: 0.86 }, runs: [[0.5, 0.86, -2.2, 0.6], [-0.5, 0.86, -2.2, 0.6]], boards: [[-0.28, 1.7, 1.78], [0.28, 1.7, 1.78]], screen: [-0.42, 1.92, 1.56, -0.4], arm: 0.18 });
  piece('wool', 0); box(C.wool, 0.42, 0.44, 0.15, 0, 1.8, 0.92); box(C.wool, 0.44, 0.06, 0.4, 0, 1.47, 1.18);
  piece('panel', 4); for (const s of [-1, 1]) {
    for (const z of [0.72, 1.9]) box(C.dark, 0.06, 1.1, 0.06, s * 0.66, 2.06, z); add(new THREE.PlaneGeometry(1.12, 1.05), C.glass, s * 0.67, 2.06, 1.31).rotation.y = quarter; box(C.dark, 0.24, 0.03, 0.03, s * 0.8, 2.2, 1.92); box(C.dark, 0.14, 0.26, 0.04, s * 0.94, 2.12, 1.93);
  }
  add(new THREE.PlaneGeometry(1.26, 1.05), C.glass, 0, 2.06, 1.92); slab(C.trim, [[0.62, 2.6], [0.68, 2.74], [1.95, 2.74], [2.08, 2.6]], 1.46);
  /** An open box for what was cut, with the pipe that empties it. */
  const bin = (key, i, { z, w, l, high }, mat) => {
    piece('panel', i); const y = 2.1; box(mat, w, 0.04, l, 0, y + 0.02, z); for (const s of [-1, 1]) { box(mat, 0.05, high, l, s * (w - 0.05) / 2, y + high / 2, z); box(mat, w - 0.1, high, 0.05, 0, y + high / 2, z + s * (l - 0.05) / 2); box(C.trim, 0.07, 0.05, l + 0.02, s * (w - 0.05) / 2, y + high, z); }
    const { side, x, z: at } = PIPES[key], r = key === 'grain' ? 0.115 : 0.085, pipe = new THREE.Group(), slide = new THREE.Group(); add(new THREE.CylinderGeometry(r + 0.02, r + 0.03, SPOUT.y - y - 0.1, 10), C.metal, side * Math.abs(x), (SPOUT.y + y - 0.1) / 2, at);
    pipe.position.set(x, SPOUT.y, at); body.add(pipe); pipe.add(slide); add(new THREE.SphereGeometry(r + 0.04, 10, 7), C.metal, 0, 0, 0, pipe); add(new THREE.CylinderGeometry(r, r, SPOUT.arm, 10), C.ochre, 0, 0, SPOUT.arm / 2, pipe).rotation.x = quarter;
    add(new THREE.CylinderGeometry(r * 0.8, r * 0.8, SPOUT.arm, 10), C.metal, 0, 0, -SPOUT.arm / 2, slide).rotation.x = quarter; add(new THREE.SphereGeometry(r * 0.95, 10, 7), C.metal, 0, 0, 0, slide); add(new THREE.CylinderGeometry(r * 0.85, r * 1.1, SPOUT.drop, 10), C.dark, 0, -SPOUT.drop / 2, 0, slide);
    weld(slide); weld(pipe, slide); pipes[key] = { pipe, slide }; bins[key] = { z, y: y + 0.04, w: w - 0.12, l: l - 0.12, high: high - 0.12, heap: null };
  };
  bin('grain', 5, { z: -0.2, w: 1.5, l: 1.2, high: 0.56 }, C.ochre); bin('grist', 6, { z: -1.24, w: 1.1, l: 0.7, high: 0.4 }, C.leaf);
  piece('panel', 7); const lid = lidOf(HOODS.harvester); box(C.green, 1.1, 0.05, 0.78, 0, 2.3, -2.06, lid); for (const s of [-1, 1]) box(C.green, 0.04, 0.505, 0.74, s * 0.53, 2.0225, -2.06, lid); box(C.green, 1.1, 0.505, 0.04, 0, 2.0225, -2.45, lid); for (let i = 0; i < 4; i++) box(C.dark, 0.9, 0.05, 0.03, 0, 1.87 + i * 0.09, -2.475, lid); hung(lid);
  box(C.green, 1.84, 0.62, 0.06, 0, 1.42, -2.4); box(C.dark, 1.3, 0.34, 0.3, 0, 0.92, -2.36); slab(C.leaf, [[-2.42, 0.8], [-2.62, 0.52], [-2.56, 0.5], [-2.3, 0.8]], 1.3);

  const wheels = [];
  for (const [i, s, z, x, r, wide] of [[0, 1, front, 0.92, BIG, 0.38], [1, -1, front, 0.92, BIG, 0.38], [2, 1, back, 0.8, TYRE, 0.26], [3, -1, back, 0.8, TYRE, 0.26]]) {
    const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(s * x, r, z); steer.add(spin); root.add(steer); piece('wheel', i);
    add(new THREE.CylinderGeometry(r - 0.03, r - 0.03, wide, 16), C.tyre, 0, 0, 0, spin).rotation.z = quarter; add(new THREE.CylinderGeometry(r * 0.52, r * 0.52, wide + 0.02, 10), C.ochre, 0, 0, 0, spin).rotation.z = quarter; box(C.dark, wide + 0.04, 0.08, r * 0.6, 0, 0, 0, spin);
    const n = r > 0.5 ? 14 : 10; for (let k = 0; k < n; k++) for (const e of [-1, 1]) { const a = (k + (e > 0 ? 0.5 : 0)) / n * Math.PI * 2; box(C.tyre, wide * 0.52, 0.07, 0.07, e * wide * 0.24, Math.cos(a) * (r - 0.035), Math.sin(a) * (r - 0.035), spin).rotation.x = a; }
    weld(spin); wheels.push({ steer, spin, front: z === back, r });      // front: whether it steers
  }
  weld(feeder); weld(body, wheel, lid, feeder, ...Object.values(pipes).map(p => p.pipe));
  /** up: how far the header is up, from 0 to 1. */
  const bow = up => { feeder.rotation.x = 0.46 - 0.34 * up; }; bow(1); for (const k in pipes) { pipes[k].pipe.rotation.y = Math.PI; pipes[k].slide.position.z = SPOUT.arm + 0.02; }
  return { root, body, lid, wheels, wheel, pipes, bins, bow,
    /** Shows how much is in one of the two tanks. */
    store(key, kind, n) { const b = bins[key]; if (!b.heap) { if (!n) return; b.heap = new Heap(b.w, b.l, b.high); b.heap.group.position.set(0, b.y, b.z); body.add(b.heap.group); } b.heap.set(kind, n / ROOM[key]); } };
}

/** The header trailer: a beam on two wheels with two arms that a header lies on, lengthwise. */
export function buildHeadTrailer(has, ghost) {
  const { root, body, piece, add, box } = bench(has, ghost), { bar, high, side } = CRADLE;
  piece('beam', 0); box(C.green, 0.16, 0.14, 4.1, 0, 0.36, 0); box(C.dark, side * 2 - 0.2, 0.1, 0.1, 0, TYRE - 0.04, 0); box(C.dark, 1.5, 0.1, 0.08, 0, 0.36, -2.0); for (const s of [-1, 1]) box(C.brake, 0.2, 0.1, 0.05, s * 0.64, 0.36, -2.06);
  piece('beam', 1); box(C.dark, 0.12, 0.1, 2.04, 0, 0.47, bar - 0.98).rotation.x = -0.05; add(new THREE.TorusGeometry(0.09, 0.03, 6, 12), C.metal, 0, 0.56, bar).rotation.x = quarter; const stand = [box(C.metal, 0.07, 0.48, 0.07, 0, 0.24, bar - 0.5), box(C.metal, 0.22, 0.04, 0.22, 0, 0.02, bar - 0.5)];
  for (const [i, z] of [1.28, -1.28].entries()) { piece('iron', i); box(C.metal, 1.4, 0.06, 0.07, 0, 0.45, z); for (const s of [-1, 1]) for (const x of [0.14, 0.62]) box(C.ochre, 0.1, 0.11, 0.09, s * x, 0.525, z); }
  const spins = [-1, 1].map((s, i) => { const spin = new THREE.Group(); spin.position.set(s * side, TYRE, 0); root.add(spin); piece('wheel', i); for (const [r, w, mat, n] of [[TYRE, 0.24, C.tyre, 14], [0.2, 0.26, C.hub, 8]]) add(new THREE.CylinderGeometry(r, r, w, n), mat, 0, 0, 0, spin).rotation.z = quarter; box(C.dark, 0.27, 0.07, 0.26, 0, 0, 0, spin); return spin; });
  weld(body, ...stand); return { root, body, spins, stand };
}
/** Shows the header that lies on a header trailer. */
export function loadHead(t) {
  t.borne?.removeFromParent(); t.borne = null; const { bears } = t; t.parts = bears ? [...t.model.boxes, { z: 0, hl: 2, hw: 1, top: 1.6 }] : t.model.boxes; if (!bears) return;
  const { root, stand } = headModel(bears.kind)(bears.has, t.ghost); for (const m of stand) m.visible = false; root.position.set(-bears.way * CRADLE.off, CRADLE.high, 0); root.rotation.y = bears.way * quarter; t.body.add(root); t.borne = root;
}
/** A header on the fork of a forklift: seat: how far ahead of it the middle of the header is, mid: how far that is from where the header is measured, high: how high one is. SHELVES: how high the shelves of the rack are, POSTS: where its posts are. */
export const LIFTED = { seat: 1.49, mid: 0.34, high: 1.33 }, SHELVES = [0.12, 1.72, 3.32], POSTS = -0.85;
/** The rack for headers: two posts at the back with arms to the front, so that a forklift can get in between. Each arm is an iron bar. */
export function buildHeadRack(has, ghost) {
  const { root, body, piece, box } = bench(has, ghost);
  for (const [i, s] of [[0, 1], [1, -1]]) { piece('beam', i); box(C.green, 0.14, 3.72, 0.14, s * 1.2, 1.86, POSTS); box(C.dark, 0.3, 0.02, 0.3, s * 1.2, 0.01, POSTS); }
  for (const [i, ys] of [[2, [0.9, 2.5]], [3, [3.6]]]) { piece('beam', i); for (const y of ys) box(C.dark, 2.26, 0.1, 0.08, 0, y, POSTS); }
  SHELVES.forEach((y, n) => { for (const [i, s] of [[0, 1], [1, -1]]) { piece('iron', n * 2 + i); box(C.ochre, 0.1, 0.1, 1.56, s * 1.2, y - 0.05, 0.01); box(C.ochre, 0.1, 0.15, 0.05, s * 1.2, y - 0.025, 0.815); } });
  weld(body); return { root, body, spins: [], stand: [] };
}
/** Shows the headers that lie in a rack. */
export function loadRack(t) {
  for (const m of t.lying ?? []) m.removeFromParent(); t.lying = []; const [post] = t.model.boxes; t.parts = t.stack[0] ? [post, { z: 0, hl: 0.66, hw: 2, top: SHELVES[0] + LIFTED.high }] : [post];
  t.stack.forEach((s, i) => { if (!s) return; const { root } = headModel(s.kind)(s.has, t.ghost); root.position.set(0, SHELVES[i], -s.way * LIFTED.mid); root.rotation.y = s.way > 0 ? 0 : Math.PI; t.body.add(root); t.lying.push(root); });
}
/** What builds a kind of header. */
export const headModel = kind => ({ wheathead: buildWheatHead, cornhead: buildCornHead, roothead: buildRootHead })[kind];
/** The empty header trailer right before the header of a harvester that stands across it, or before one without a header the one that carries one: { c, way: to which side of it the header points }, or null. room: how far off it may be. */
export function cradleBefore(t, list, room = 0.95) {
  if (t.onto) return null; const { header } = t.tool ?? {}, p = t.point(0, HEAD.from + CRADLE.off);
  for (const c of list) {
    if (!c.model.cradle || !c.done || c.onto || c.truck === t || !!c.bears === !!header || Math.hypot(c.x - p.x, c.z - p.z) > room) continue;
    for (const way of c.bears ? [c.bears.way] : [1, -1]) if (Math.abs(wrap(c.heading + way * quarter - t.heading)) < 0.45) return { c, way };
  }
  return null;
}

/** The frame all headers have, 4 metres wide: a back with the hole for the feeder, the floor, the two ends and two legs for when it stands alone. */
function frame({ body, piece, add, box }, high, mat) {
  piece('beam', 0); box(C.dark, 3.96, 0.12, 0.12, 0, 0.2, -0.24); box(C.dark, 3.96, 0.1, 0.1, 0, high, -0.24); for (const x of [-1.9, -0.5, 0.5, 1.9]) box(C.dark, 0.1, high - 0.2, 0.1, x, (high + 0.2) / 2, -0.24);
  piece('panel', 0); box(mat, 3.9, high - 0.26, 0.04, 0, (high + 0.2) / 2, -0.18); box(mat, 3.9, 0.04, 0.5, 0, 0.13, 0.05);
  return [-1.2, 1.2].flatMap(x => [box(C.metal, 0.06, 0.16, 0.06, x, 0.08, -0.24), box(C.metal, 0.18, 0.03, 0.3, x, 0.015, -0.24)]);
}
const headOf = (build, high, mat) => (has, ghost) => {
  const parts = bench(has, ghost), stand = frame(parts, high, C[mat]), spins = build(parts); for (const s of spins) weld(s.o); weld(parts.body, ...spins.map(s => s.o), ...stand);
  /** Turns what turns while it cuts. */
  return { root: parts.root, body: parts.body, stand, spins: [], whirl(a) { for (const { o, fast } of spins) o.rotation.x += a * fast; } };
};
const roll = (parts, y, z) => { const o = new THREE.Group(); o.position.set(0, y, z); parts.body.add(o); return o; };
/** Pushes the stalks to the middle: a long screw. */
const auger = (parts, y, z) => { const o = roll(parts, y, z), { add, box } = parts; add(new THREE.CylinderGeometry(0.075, 0.075, 3.8, 8), C.metal, 0, 0, 0, o).rotation.z = quarter; for (let i = 0; i < 26; i++) { const x = (i - 12.5) * 0.147; box(C.metal, 0.03, 0.31, 0.1, x, 0, 0, o).rotation.x = i * 0.8 * Math.sign(x); } return o; };
export const buildWheatHead = headOf(parts => {
  const { piece, add, box, body } = parts; piece('panel', 1); for (const s of [-1, 1]) { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[-0.28, 0.1], [0.5, 0.08], [0.98, 0.06], [0.52, 0.34], [0.2, 0.74], [-0.28, 0.76]].map(([z, y]) => new THREE.Vector2(-z, y))), { depth: 0.05, bevelEnabled: false }); g.translate(0, 0, -0.025); g.rotateY(quarter); add(g, C.ochre, s * 1.97, 0, 0); }
  const screw = (piece('iron', 0), auger(parts, 0.32, 0.03)), reel = roll(parts, 0.86, 0.42);
  piece('iron', 1); box(C.metal, 3.88, 0.03, 0.08, 0, 0.12, 0.36); for (let i = 0; i < 32; i++) box(C.metal, 0.035, 0.025, 0.16, (i - 15.5) * 0.122, 0.12, 0.45);
  piece('iron', 2); for (const s of [-1, 1]) box(C.dark, 0.05, 0.06, 0.74, s * 1.92, 0.86, 0.09); add(new THREE.CylinderGeometry(0.035, 0.035, 3.8, 6), C.metal, 0, 0, 0, reel).rotation.z = quarter;
  piece('iron', 3); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, y = Math.cos(a), z = Math.sin(a); box(C.red, 3.74, 0.05, 0.05, 0, y * 0.4, z * 0.4, reel); for (const x of [-1.84, -0.62, 0.62, 1.84]) box(C.red, 0.03, 0.4, 0.04, x, y * 0.2, z * 0.2, reel).rotation.x = a; for (let i = 0; i < 12; i++) box(C.metal, 0.018, 0.14, 0.018, (i - 5.5) * 0.31, y * 0.4 - y * 0.0 + y * 0.07, z * 0.47, reel).rotation.x = a; }
  return [{ o: screw, fast: 1.4 }, { o: reel, fast: 0.6 }];
}, 0.78, 'green');
export const buildCornHead = headOf(parts => {
  const { piece, add, box } = parts, screw = (piece('iron', 0), auger(parts, 0.42, 0));
  // Five long cones that part the rows, with a chain between them that pulls the cobs in.
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.94; piece('panel', 1 + (i & 1)); const g = new THREE.ConeGeometry(0.21, 0.86, 8); g.scale(1, 1, 0.8); g.rotateX(quarter); add(g, C.ochre, x, 0.2, 0.7).rotation.x = 0.16; const hood = new THREE.CylinderGeometry(0.17, 0.21, 0.44, 8); hood.scale(1, 1, 0.8); hood.rotateX(quarter); add(hood, C.green, x, 0.33, 0.12).rotation.x = 0.3; }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.94; piece('iron', i >> 1); for (const s of [-1, 1]) { box(C.dark, 0.08, 0.05, 0.62, x + s * 0.13, 0.2, 0.42); for (let k = 0; k < 4; k++) box(C.metal, 0.1, 0.05, 0.03, x + s * 0.11, 0.24, 0.2 + k * 0.15); } }
  return [{ o: screw, fast: 1.4 }];
}, 1.0, 'green');
export const buildRootHead = headOf(parts => {
  const { piece, add, box } = parts, rolls = [];
  // Broad blades that go under the roots, and three rollers with ribs that shake the soil off.
  piece('beam', 1); box(C.ochre, 3.9, 0.12, 0.12, 0, 0.62, 0.42); for (const s of [-1, 1]) box(C.ochre, 0.08, 0.1, 0.72, s * 1.9, 0.62, 0.1);
  for (let i = 0; i < 12; i++) { const x = (i - 5.5) * 0.32; piece('iron', i >> 2); box(C.metal, 0.06, 0.56, 0.08, x, 0.34, 0.44).rotation.x = -0.12; box(C.metal, 0.25, 0.03, 0.3, x, 0.07, 0.5).rotation.x = 0.3; }
  for (const [i, [y, z]] of [[0.2, 0.26], [0.3, 0.07], [0.42, -0.08]].entries()) { piece('iron', 3 + i); const o = roll(parts, y, z); add(new THREE.CylinderGeometry(0.05, 0.05, 3.76, 6), C.dark, 0, 0, 0, o).rotation.z = quarter; for (let k = 0; k < 4; k++) box(C.metal, 3.7, 0.025, 0.025, 0, Math.cos(k * quarter) * 0.085, Math.sin(k * quarter) * 0.085, o); rolls.push({ o, fast: 1.2 }); }
  return rolls;
}, 0.72, 'red');

export class Harvesters {
  /** seeders: fills the box of a seeder. spray: throws something up at a place, in a colour. */
  constructor(scene, trucks, trailers, fields, seeders, many, spray) { Object.assign(this, { scene, trucks, trailers, fields, seeders, many, spray }); this.falls = {}; this.mute = 0; }
  get list() { return this.trucks.list.filter(t => t.model.reaps); }
  /** What is in both tanks, in words. */
  text(t) {
    const { grain, grist } = t, name = l => l.replace(/^./, c => c.toUpperCase());
    return (grain.n ? `${name(this.many(grain.kind))}: ${grain.n} of ${ROOM.grain}` : 'The tank is empty') + (grist.n ? `. Seeds: ${grist.n} of ${ROOM.grist}` : '');
  }
  /** Why it can't cut a crop now, or null. */
  refusal(t, crop) {
    const { grain, grist } = t, { seed, gives = YIELD } = CROPS[crop];
    if (!HEADERS[t.tool.header].cuts.includes(crop)) return `${crop === 'corn' || crop === 'wheat' ? crop.replace(/^./, c => c.toUpperCase()) + ' needs' : this.many(crop).replace(/^./, c => c.toUpperCase()) + ' need'} the ${headerFor(crop)}`;
    if (grain.n && grain.kind !== crop) return `Empty the tank first, there ${grain.kind === 'wheat' || grain.kind === 'corn' ? 'is' : 'are'} ${this.many(grain.kind)} in it`; if (grain.n + gives > ROOM.grain) return 'The tank is full. Open the crop pipe over a tipper';
    if (!isRoot(crop)) { if (grist.n && grist.kind !== seed) return `Empty the seed tank first, there are ${this.many(grist.kind)} in it`; if (grist.n >= ROOM.grist) return 'The seed tank is full. Open the seed pipe over a tipper or a seeder'; }
    return null;
  }
  reap(t, f) {
    const { crop } = f, n = this.fields.cut(f); t.grain = { kind: crop, n: t.grain.n + n }; if (!isRoot(crop)) t.grist = { kind: CROPS[crop].seed, n: t.grist.n + 1 }; this.spray(f, HEAPS[crop]);
  }
  /** What a pipe reaches: { kit, c, x, z: where it lets go, no: why it doesn't go in there }, or null. */
  under(t, key) {
    if (t.onto || Math.abs(t.speed) > 0.4) return null; const { side, x, z } = PIPES[key], p = t.point(x, z), { kind } = t[key]; let best = null;
    const offer = (kit, c, sx, sz, no) => { const q = c.point(sx, sz), dx = q.x - p.x, dz = q.z - p.z, far = Math.hypot(dx, dz); if (far > SPOUT.long || far < SPOUT.short || (dx * t.cos - dz * t.sin) * side < SPOUT.out - Math.abs(x)) return; if (!best || !!no < !!best.no || !no === !best.no && far < best.far) best = { kit, c, x: q.x, z: q.z, far, no }; };
    for (const kit of [this.trucks, this.trailers]) for (const c of kit.list) {
      if (c === t || !c.done || c.onto || Math.abs(c.speed) > 0.4) continue; const top = c.model.top;
      if (c.kind === 'seeder') { if (kind ? kind in SOWN : key === 'grist') offer(null, c, 0, 0, kind && this.seeders.refusal(c, kind, this.many)); continue; }
      if (!top?.bulk || c.tipping) continue; const dx = p.x - c.pos.x, dz = p.z - c.pos.z;
      offer(kit, c, clamp(dx * c.cos - dz * c.sin, 0.15), top.mid + clamp(dx * c.sin + dz * c.cos - top.mid, top.long - 0.35), kind && !kit.fits(c, kind) ? c.load.length >= top.room ? `The ${kit.nameOf(c)} is full` : kit.refusal(c, kind) : null);
    }
    return best;
  }
  /** Why nothing comes out of the pipes that are open, in words, or ''. */
  waits(t) {
    if (Math.abs(t.speed) > 0.4) return ''; const why = Object.keys(PIPES).filter(key => t.spouts[key].open && t[key].n).map(key => { const at = this.under(t, key); return at ? at.no : key === 'grain' ? 'No tipper under the crop pipe' : 'Nothing under the seed pipe'; }).filter(Boolean);
    return why[0] ?? '';
  }
  update(dt, say) {
    this.mute = Math.max(0, this.mute - dt); const falls = {};
    for (const t of this.list) {
      if (!t.done) continue; const { tool, works } = t, v = t.driver ? t.speed : 0; let why = null;
      if (works && t.high < 0.25 && v > 0.1 && !t.onto && t.pos.y < 0.1) {
        const at = HEAD.from + HEADERS[tool.header].at;
        for (const f of this.fields.list) {
          const dx = f.x - t.x, dz = f.z - t.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7 || Math.abs(dx * t.cos - dz * t.sin) > HEAD.half || !this.fields.ripe(f)) continue;
          const along = dx * t.sin + dz * t.cos - at; if (along < -v * dt - 0.3 || along > 0.5) continue; const no = this.refusal(t, f.crop); if (no) { why = no; continue; }
          if (along <= 0.15) this.reap(t, f);
        }
      }
      if (why && (why !== this.told || !this.mute)) { say(why); this.told = why; this.mute = 8; }
      const lifts = tool?.header && cradleBefore(t, this.trailers.list, 3.4), goal = lifts ? OVER : works || !tool ? 0 : 1, was = t.high; t.high = toward(t.high, tool ? goal : 1, (t.high > 1 || lifts ? 3.3 : PACE) * dt); if (t.high !== was || t.leant !== t.root) { t.leant = t.root; t.bow(t.high); } if (tool?.header) { t.gear.root.position.y = t.high * UP; if (t.high < 0.6 && v) t.gear.whirl(dt * 7); }
      for (const key in PIPES) {
        const { side, x, z } = PIPES[key], p = t.pipes[key], s = t.spouts[key], at = (s.open &&= t[key].n > 0) ? this.under(t, key) : null; let turn = side * Math.PI / (s.open ? 2 : 1), long = s.open ? SPOUT.idle : SPOUT.arm;
        if (at) { const q = t.point(x, z), dx = at.x - q.x, dz = at.z - q.z; turn = Math.atan2(dx * t.cos - dz * t.sin, dx * t.sin + dz * t.cos); long = at.far; }
        const slid = long < SPOUT.arm ? SPOUT.arm : long; s.turn = toward(s.turn, turn, SPOUT.turn * dt); s.long = toward(s.long, slid, SPOUT.slide * dt); p.pipe.rotation.y = s.turn; p.slide.position.z = s.long + 0.02;
        const ready = at && Math.abs(s.turn - turn) < 0.03 && Math.abs(s.long - slid) < 0.05; s.at = at; if (ready && !at.no && t[key].n) {
          s.due = Math.min(12, (s.due ?? 0) + dt * SPOUT.rate); const bin = t[key], { kit, c } = at;
          while (s.due >= 1 && bin.n && (kit ? kit.fits(c, bin.kind) : !this.seeders.refusal(c, bin.kind, this.many))) { s.due--; bin.n--; if (kit) kit.put(c, kit.stow(c, bin.kind)); else this.seeders.add(c, bin.kind); }
          const end = t.point(x + Math.sin(s.turn) * s.long, z + Math.cos(s.turn) * s.long); falls[key] = { ...end, kind: bin.kind, y: t.pos.y + SPOUT.y - SPOUT.drop, floor: c.pos.y + (kit ? c.model.top.high + 0.35 : 1.05) }; if (!bin.n) bin.kind = null;
        }
        const n = t[key].n + ':' + t[key].kind; if (s.shown !== n || s.root !== t.root) { s.shown = n; s.root = t.root; t.store(key, t[key].kind, t[key].n); }
      }
    }
    for (const key in PIPES) this.rain(dt, key, falls[key]);
  }
  /** What falls out of a pipe. */
  rain(dt, key, f) {
    let m = this.falls[key]; if (!f) { if (m) m.visible = false; return; }
    if (m?.kind !== f.kind) { if (m) this.scene.remove(m); const o = handItem(f.kind); m = this.falls[key] = new THREE.InstancedMesh(o.geometry, o.material, 14); m.kind = f.kind; m.frustumCulled = false; this.scene.add(m); }
    const at = new THREE.Matrix4(); m.age = ((m.age ?? 0) + dt * 2) % 1; m.visible = true;
    for (let i = 0; i < 14; i++) { const k = (i / 14 + m.age) % 1; m.setMatrixAt(i, at.makeRotationY(i * 2 + k * 4).setPosition(f.x + Math.sin(i * 4.1) * 0.06 * (1 + k * 2), f.y - k * k * (f.y - f.floor), f.z + Math.cos(i * 2.7) * 0.06 * (1 + k * 2))); } m.instanceMatrix.needsUpdate = true;
  }
}
/** What a seeder takes. */
const SOWN = Object.fromEntries(Object.values(CROPS).map(c => [c.seed, true]));
