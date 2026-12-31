// The trailer: a wooden flatbed towed by the truck. Its position is the middle of its axle and its nose points along +Z. It is
// built piece by piece from parts, see trailers.js.
import * as THREE from 'three';
import { allNear, groundAt, obstaclesNear, solids } from './world.js';
import { bench, C, LAYERS, STAKE, TYRE, weld } from './truck.js';
import { buildClaw, buildLoader } from './tractor.js';
import { BOOM, buildBoom, SPRAYER } from './sprayer.js';
import { buildCultivator, buildSeeder, CULTIVATOR, DRILL, SEEDER } from './seeders.js';
import { buildCornHead, buildHeadTrailer, buildRootHead, buildWheatHead, CORN_HEAD, CRADLE, HEAD_RACK, HEAD_TRAILER, POSTS, buildHeadRack, LIFTED, loadHead, loadRack, SHELVES, ROOT_HEAD, WHEAT_HEAD } from './harvester.js';
import { contact, semisNear, Vehicle } from './vehicle.js';
import { apart, board, grab, guide, put, rampOf } from './ramps.js';

/** What one is made of. */
export const TRAILER = { beam: 2, wheel: 2, hitch: 1, plank: 4 }, SEMI_TRAILER = { beam: 8, wheel: 6, hitch: 1, plank: 18 }, TIP_TRAILER = { beam: 8, wheel: 6, hitch: 1, panel: 8 }, DOLLY = { beam: 2, wheel: 2, panel: 1, hitch: 1 },
  RAMP_SEMI = { beam: 8, wheel: 6, hitch: 1, iron: 12, panel: 2 }, SHORT_RAMP = { beam: 7, wheel: 4, hitch: 1, iron: 8, panel: 2 },
  SHORT_SEMI = { beam: 7, wheel: 4, hitch: 1, plank: 12 }, SHORT_TIP = { beam: 7, wheel: 4, hitch: 1, panel: 6 }, TANK_TRAILER = { beam: 8, wheel: 6, hitch: 1, panel: 8 }, SHORT_TANK = { beam: 7, wheel: 4, hitch: 1, panel: 6 }, LOADER = { beam: 2, panel: 2, iron: 2 }, CLAW = { beam: 2, iron: 4 }, LOG_SEMI = { beam: 12, wheel: 6, hitch: 1 }, SHORT_LOG = { beam: 10, wheel: 4, hitch: 1 },
  HOME = { beam: 3, wheel: 2, panel: 6, plank: 6, glass: 2, wool: 2 },
  SMALL_LOG = { beam: 3, wheel: 2, hitch: 1 }, SMALL_TANK = { beam: 2, wheel: 2, hitch: 1, panel: 4 }, SMALL_TIP = { beam: 2, wheel: 2, hitch: 1, panel: 4 };
const TOW = { bar: 3, bedHeight: 0.96 }, LONG = { bar: 6, mid: 2.4, half: 4.4, high: 1.05, axles: [1.1, 0, -1.1], rows: 3, logs: [-3, -1, 1, 3] }, SHORT = { bar: 3.83, mid: 1.55, half: 3, high: 1.05, axles: [0.55, -0.55], rows: 2, logs: [-2, 0, 2] }, CARRIER = { ...SHORT, bar: 4.53, mid: 1.9, half: 3.35 }, DOLLY_BAR = 2.8, REACH = 1.3, BACK = -1.22;      // BACK: where the hitch of the small trailer is. bar: how far the hitch is ahead of the axle. LONG, SHORT, CARRIER: the semi-trailers, the last one the short one with a ramp, which a truck has to fit on, rows: how many planks of the floor lie behind each other. REACH: how far off a truck may stand when it is hitched

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, m) => Math.min(m, Math.max(-m, v));

/** The pieces that are there are solid, the ones still needed are ghosts. has: how many of each part there are. logs: with stakes in place of the floor, holds: with that tank. */
export const buildSmallLog = (has, ghost) => buildTrailer(has, ghost, true), buildSmallTank = (has, ghost) => buildTrailer(has, ghost, false, TRAILERS.smalltank.vessel), buildSmallTip = (has, ghost) => buildTrailer(has, ghost, false, null, TRAILERS.smalltip.tub);
/** logs: with stakes in place of the floor, holds: with a long tank, tips: with the tub of a tipper. */
export const buildSprayer = (has, ghost) => buildTrailer(has, ghost, false, TRAILERS.sprayer.vessel, null, buildBoom);
/** more: builds what is at its back in place of a hitch. */
export function buildTrailer(has, ghost, logs = false, holds = null, tips = null, more = null) {
  const kit = bench(has, ghost), { root, body, piece, add, box, bunks, vessel, tub: tubOf } = kit, tub = tips ? tubOf(tips, 0, C.body) : null;
  // One beam is the frame with the axle, the other the drawbar with the leg it stands on.
  piece('beam', 0); box(C.dark, 1.6, 0.1, 0.1, 0, TYRE, 0); for (const s of [-1, 1]) { box(C.dark, 0.12, 0.16, 1.9, s * 0.56, 0.71, 0); box(C.dark, 0.1, 0.24, 0.2, s * 0.56, 0.54, 0); }
  piece('beam', 1); box(C.dark, 0.14, 0.12, TOW.bar + 0.05, 0, 0.565, (TOW.bar + 0.05) / 2); box(C.dark, 1.26, 0.17, 0.1, 0, 0.7, 0.94);      // a T: one bar in the middle, from the axle to the hitch, and one across the front of the frame
  const stand = [box(C.metal, 0.07, 0.56, 0.07, 0, 0.28, TOW.bar - 0.5), box(C.metal, 0.22, 0.04, 0.22, 0, 0.02, TOW.bar - 0.5)];
  // Four planks are the floor.
  if (logs) bunks([-0.62, 0.62], TOW.bedHeight, STAKE, 2, C.body, 0.94); if (holds) vessel(holds, 0, 2, more ? C.green : C.body);
  if (tips) { piece('beam', 0); for (const z of [-0.7, 0.7]) box(C.dark, 1.3, 0.07, 0.12, 0, 0.822, z); }
  if (!logs && !holds && !tips) for (let i = 0; i < 4; i++) { piece('plank', i); box(i % 2 ? C.plank : C.wood, 0.495, 0.08, 2, -0.75 + i * 0.5, TOW.bedHeight - 0.04, 0); }
  if (logs || holds || tips) { piece('beam', 0); box(C.dark, 1.75, 0.1, 0.08, 0, 0.74, -0.93); } else { piece('plank', 0); box(C.body, 1.97, 0.1, 2.04, 0, TOW.bedHeight - 0.12, 0); } for (const s of [-1, 1]) box(C.brake, 0.2, 0.1, 0.05, s * 0.72, 0.74, -1.0);
  const spins = [-1, 1].map((s, i) => {
    piece('wheel', i);
    const spin = new THREE.Group(); spin.position.set(s * 0.84, TYRE, 0); root.add(spin);
    for (const [r, w, mat, n] of [[TYRE, 0.24, C.tyre, 14], [0.2, 0.26, C.hub, 8]]) add(new THREE.CylinderGeometry(r, r, w, n), mat, 0, 0, 0, spin).rotation.z = Math.PI / 2;
    box(C.dark, 0.27, 0.07, 0.26, 0, 0, 0, spin); return spin;
  });
  const back = more?.(kit); if (!more) { piece('hitch', 0); box(C.dark, 1.3, 0.1, 0.1, 0, 0.6, -0.9); box(C.dark, 0.16, 0.1, 0.36, 0, 0.52, -1.08); add(new THREE.SphereGeometry(0.07, 8, 6), C.metal, 0, 0.6, BACK); }      // tow ball for the next one
  weld(body, ...stand, ...(tub ? [tub, tub.ram] : []), ...(back ? [back.rail, ...back.arms] : []));
  return { root, body, spins, stand, tub, ...back };
}

/** Where things are in a trailer home, in its own measure: x to its left side, z ahead. floor: how high it is inside, door: the middle of it on the right side, bed: across the back, shelf: the middle of the place for a crate on the drawbar, seat: where someone sits, stand: free floor beside it, out: how far in front of the door the ground is free. */
export const ROOM = { bar: 3.96, half: 2, floor: 0.62, door: 0.97, bed: [0, -1.52], seat: [0.58, 0.3], stand: [-0.05, 0.45], out: -2.05, board: 1.66, shelf: 2.36 };
/** The trailer home: a small room with a bed, a bench and a cupboard, windows on three sides and a door on its right side. Someone can live in it, see workers.js. */
export function buildHome(has, ghost) {
  const { root, body, piece, add, box } = bench(has, ghost), { bar, half, floor, door: at } = ROOM, spins = [], w = 0.06, x = 1 - w / 2, sill = 1.3, head = 2.1, top = 2.55, low = 0.55, band = 1.0;
  piece('beam', 0); box(C.dark, 1.4, 0.1, 0.1, 0, TYRE, 0); for (const s of [-1, 1]) { box(C.dark, 0.12, 0.13, half * 2 - 0.1, s * 0.5, 0.485, 0); }
  piece('beam', 1); box(C.dark, 0.14, 0.12, bar + 0.05 - half + 0.06, 0, 0.55, (bar + 0.05 + half - 0.06) / 2); box(C.dark, 1.16, 0.16, 0.1, 0, 0.5, half - 0.03);
  for (const s of [-1, 1]) box(C.plank, 1.04, 0.05, 0.255, 0, 0.655, ROOM.shelf + s * 0.13); for (const z of [-0.19, 0.19]) box(C.dark, 0.9, 0.05, 0.07, 0, 0.612, ROOM.shelf + z);      // the place for a crate, across the drawbar
  const stand = [box(C.metal, 0.07, 0.56, 0.07, 0, 0.28, bar - 0.5), box(C.metal, 0.22, 0.04, 0.22, 0, 0.02, bar - 0.5)];
  piece('beam', 2); for (const z of [-1.2, 0, 1.2]) box(C.wood, 1.86, 0.07, 0.07, 0, top - 0.035, z); box(C.lamp, 0.2, 0.04, 0.2, 0, top - 0.09, 0.6);
  // A wall in one piece, blue below and pale above. side: 1 or -1 for the long ones, 0 for the ones across, at: where it stands. window, way: [from, to], the openings for a window and the door.
  const wall = (side, at, window, way) => {
    const long = side ? half : 1 - w / 2, cut = (y0, y1, down) => {
      const s = new THREE.Shape([[-long, y0], ...(way && down ? [] : way ? [[way[0], y0], [way[0], 2.42], [way[1], 2.42], [way[1], y0]] : []), [long, y0], [long, y1], ...(way && down ? [[way[1], y1], [way[1], floor], [way[0], floor], [way[0], y1]] : []), [-long, y1]].map(p => new THREE.Vector2(...p)));
      if (window && !down) s.holes.push(new THREE.Path([[window[0], sill], [window[0], head], [window[1], head], [window[1], sill]].map(p => new THREE.Vector2(...p))));
      const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.translate(0, 0, -w / 2); if (side) g.rotateY(-Math.PI / 2); add(g, down ? C.body : C.trim, side ? at : 0, 0, side ? 0 : at);
    }; cut(low, band, true); cut(band, top, false);
  };
  const right = [-0.95, 0.42], left = [-0.35, 1.15], front = 0.62;
  piece('panel', 0); wall(1, x, left); piece('panel', 1); wall(-1, -x, right, [at - 0.37, at + 0.37]);
  const posts = z => { for (const s of [-1, 1]) box(C.body, 0.09, top - low + 0.004, 0.09, s * 0.97, (top + low) / 2, z * 1.97); };      // along the corners, over the seams
  piece('panel', 2); posts(-1); wall(0, -half + w / 2); for (const s of [-1, 1]) box(C.brake, 0.2, 0.12, 0.04, s * 0.72, 0.8, -half - 0.01);
  piece('panel', 3); posts(1); wall(0, half - w / 2, [-front, front]);
  piece('panel', 4); box(C.trim, 2.08, 0.07, half * 2 + 0.08, 0, top + 0.035, 0); box(C.body, 0.5, 0.07, 0.5, 0, top + 0.1, -0.9);
  piece('panel', 5); const door = new THREE.Group(); door.position.set(-x, floor, at + 0.365); body.add(door); box(C.body, 0.05, 1.79, 0.725, 0, 0.9, -0.365, door); box(C.trim, 0.06, 0.5, 0.42, 0, 1.2, -0.365, door); for (const s of [-1, 1]) box(C.metal, 0.03, 0.04, 0.13, s * 0.04, 0.8, -0.62, door);
  piece('glass', 0); box(C.glass, 0.02, head - sill + 0.03, right[1] - right[0] + 0.03, -x, (head + sill) / 2, (right[0] + right[1]) / 2);
  piece('glass', 1); box(C.glass, 0.02, head - sill + 0.03, left[1] - left[0] + 0.03, x, (head + sill) / 2, (left[0] + left[1]) / 2); box(C.glass, front * 2 + 0.03, head - sill + 0.03, 0.02, 0, (head + sill) / 2, half - w / 2);
  // The floor, the bed across the back, the bench over one wheel, the cupboard over the other one and one at the front, and the step.
  for (const i of [0, 1]) { piece('plank', i); box(i ? C.plank : C.wood, 0.93, 0.05, half * 2 - 0.14, i ? 0.47 : -0.47, floor - 0.025, 0); }
  const [bx, bz] = ROOM.bed; piece('plank', 2); box(C.wood, 1.84, 0.3, 0.78, bx, floor + 0.15, bz);
  piece('plank', 3); box(C.wood, 0.56, 0.4, 1.4, 0.65, floor + 0.2, 0.25); piece('plank', 4); box(C.plank, 0.28, 0.42, 0.95, -0.79, floor + 0.21, -0.05);
  piece('plank', 5); box(C.plank, 0.95, 0.62, 0.4, 0.44, floor + 0.31, 1.72); box(C.metal, 0.97, 0.03, 0.42, 0.44, floor + 0.635, 1.72); stand.push(box(C.wood, 0.34, 0.05, 0.66, -1.2, 0.3, at)); for (const s of [-1, 1]) stand.push(box(C.metal, 0.05, 0.28, 0.05, -1.3, 0.14, at + s * 0.28));
  piece('wool', 0); box(C.wool, 1.8, 0.13, 0.74, bx, floor + 0.365, bz); box(C.wool, 0.28, 0.09, 0.5, bx - 0.72, floor + 0.47, bz);
  piece('wool', 1); box(C.ochre, 1.15, 0.05, 0.77, bx + 0.3, floor + 0.455, bz); box(C.ochre, 0.5, 0.07, 1.34, 0.66, floor + 0.435, 0.25);
  const tyre = new THREE.CylinderGeometry(TYRE, TYRE, 0.22, 14).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.24, 8).rotateZ(Math.PI / 2);
  for (const [i, s] of [[0, -1], [1, 1]]) { const spin = new THREE.Group(); spin.position.set(s * 0.79, TYRE, 0); root.add(spin); piece('wheel', i); add(tyre, C.tyre, 0, 0, 0, spin); add(hub, C.hub, 0, 0, 0, spin); box(C.dark, 0.25, 0.07, 0.26, 0, 0, 0, spin); spins.push(spin); }
  weld(body, ...stand, door); weld(door);
  return { root, body, spins, stand, door };
}

/** The semi-trailer: a long flatbed on three axles, whose front rests on the truck, or on its legs while it is loose. */
export const buildTipTrailer = (has, ghost) => buildSemiTrailer(has, ghost, TRAILERS.tiptrailer.tub), buildShortSemi = (has, ghost) => buildSemiTrailer(has, ghost, null, SHORT), buildShortTip = (has, ghost) => buildSemiTrailer(has, ghost, TRAILERS.shorttip.tub, SHORT);
export const buildTankTrailer = (has, ghost) => buildSemiTrailer(has, ghost, null, LONG, null, TRAILERS.tanktrailer.vessel), buildShortTank = (has, ghost) => buildSemiTrailer(has, ghost, null, SHORT, null, TRAILERS.shorttank.vessel);
export const buildLogSemi = (has, ghost) => buildSemiTrailer(has, ghost, null, LONG, null, null, true), buildShortLog = (has, ghost) => buildSemiTrailer(has, ghost, null, SHORT, null, null, true);
export const buildRampSemi = (has, ghost) => buildSemiTrailer(has, ghost, null, LONG, TRAILERS.rampsemi.gate), buildShortRamp = (has, ghost) => buildSemiTrailer(has, ghost, null, CARRIER, TRAILERS.shortramp.gate);
/** tips: its tub, for a tipper. holds: its long tank, for a tanker. size: LONG or SHORT. ramp: its gate in TRAILERS, for one that carries vehicles, which has a wider floor. logs: with stakes in place of the floor. */
export function buildSemiTrailer(has, ghost, tips = null, size = LONG, ramp = null, holds = null, logs = false) {
  const tools = bench(has, ghost), { root, body, piece, add, box, tub: tubOf } = tools, broad = ramp ? ramp.wide / 2 : 1, { mid, half, high, bar, axles, rows } = size, spins = [], stand = [], end = mid - half, knee = bar - 2.1, leg = bar - 2.25;      // knee: how far the low part of the frame goes, legs just behind it
  for (const [i, s] of [[0, -1], [1, 1]]) { piece('beam', i); box(C.dark, 0.12, 0.3, knee - end, s * 0.42, high - 0.31, (knee + end) / 2); box(C.red, 0.06, 0.16, half * 2, s * (broad - 0.02), high - 0.13, mid); }
  for (const [i, s] of [[2, -1], [3, 1]]) { piece('beam', i); box(C.dark, 0.12, 0.09, 2.9, s * 0.42, high - 0.13, bar - 0.7); }
  axles.forEach((z, i) => { piece('beam', 4 + i); box(C.dark, 1.6, 0.12, 0.12, 0, TYRE, z); for (const s of [-1, 1]) box(C.dark, 0.1, 0.28, 0.24, s * 0.42, 0.53, z); });
  piece('beam', 4 + axles.length); box(C.dark, 1.4, 0.1, 0.12, 0, high - 0.17, leg); add(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 8), C.metal, 0, high - 0.2, bar);
  for (const s of [-1, 1]) stand.push(box(C.metal, 0.13, 0.83, 0.13, s * 0.64, 0.455, leg), box(C.metal, 0.3, 0.05, 0.3, s * 0.64, 0.025, leg));
  // Six planks beside each other are the floor, in a few rows.
  const width = broad * 2 / 6, long = half * 2 / rows, tub = tips ? tubOf(tips, 0, C.red) : null;
  if (holds) tools.vessel(holds, 0, rows * 2, C.red); if (logs) tools.bunks(size.logs.flatMap(z => [mid + z - 0.62, mid + z + 0.62]), high, STAKE, 5 + axles.length, C.red, mid + half - 0.06); if (!tips && !holds && !logs && !ramp) for (let i = 0; i < rows * 6; i++) { piece('plank', i); box((i + Math.floor(i / 6)) % 2 ? C.plank : C.wood, width - 0.01, 0.08, long - 0.01, -broad + width * (i % 6 + 0.5), high - 0.04, mid - half + long * (Math.floor(i / 6) + 0.5)); }
  // One that carries vehicles has a floor of iron: four sheets beside each other in every row. The outer ones, which the wheels run on, have ridges.
  if (ramp) for (let i = 0; i < rows * 4; i++) {
    const k = i % 4, w = broad / 2, x = -broad + w * (k + 0.5), z = mid - half + long * (Math.floor(i / 4) + 0.5), track = k === 0 || k === 3, n = Math.round(long / 0.29);
    piece('iron', i); box(track ? C.sheet : C.iron, w - 0.012, 0.06, long - 0.012, x, high - 0.042, z); if (track) for (let j = 0; j < n; j++) box(C.ridge, w - 0.16, 0.02, 0.05, x, high - 0.01, z + long * ((j + 0.5) / n - 0.5));
  }
  let gate = null; if (ramp) {      // a low edge that keeps wheels on the floor, a board at the front and the ramp
    for (const [i, s] of [[0, -1], [1, 1]]) { piece('beam', i); box(C.dark, 0.05, 0.07, half * 2 - 0.02, s * (broad - 0.045), high + 0.035, mid); }
    piece('beam', 2); box(C.red, broad * 2 - 0.16, 0.26, 0.06, 0, high + 0.15, mid + half - 0.05); gate = rampOf(tools, C, ramp, 0); weld(gate, gate.leaf); weld(gate.leaf);
  }
  piece('beam', 0); box(C.dark, 1.9, 0.1, 0.08, 0, 0.6, mid - half + 0.04); for (const s of [-1, 1]) { box(C.brake, 0.3, 0.1, 0.05, s * 0.75, 0.62, mid - half - 0.01); box(C.dark, 0.08, 0.3, 0.06, s * 0.6, 0.73, mid - half + 0.05); }
  const tyre = new THREE.CylinderGeometry(TYRE, TYRE, 0.3, 14).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.32, 8).rotateZ(Math.PI / 2);
  for (let i = 0; i < axles.length * 2; i++) {
    const spin = new THREE.Group(); spin.position.set((i & 1 ? 1 : -1) * 0.82, TYRE, axles[i >> 1]); root.add(spin); piece('wheel', i);
    add(tyre, C.tyre, 0, 0, 0, spin); add(hub, C.hub, 0, 0, 0, spin); box(C.dark, 0.33, 0.08, 0.28, 0, 0, 0, spin); spins.push(spin);
  }
  piece('hitch', 0); box(C.dark, 0.16, 0.12, 0.32, 0, 0.55, mid - half - 0.06); add(new THREE.SphereGeometry(0.07, 8, 6), C.metal, 0, 0.62, end - 0.24);      // tow ball for a dolly
  weld(body, ...stand, ...(tub ? [tub, tub.ram] : []), ...(gate ? [gate] : []));
  return { root, body, spins, stand, tub, gate };
}

/** The dolly: one axle with a turntable on it that carries the front of a semi-trailer, and a drawbar that goes on a tow ball. */
export function buildDolly(has, ghost) {
  const { root, body, piece, add, box } = bench(has, ghost), spins = [];
  piece('beam', 0); for (const s of [-1, 1]) box(C.red, 0.1, 0.14, 1.3, s * 0.42, 0.63, 0); box(C.dark, 1.5, 0.12, 0.12, 0, TYRE, 0); for (const s of [-1, 1]) box(C.dark, 0.1, 0.16, 0.24, s * 0.42, 0.51, 0);
  piece('beam', 1); box(C.dark, 0.12, 0.09, 1.5, 0, 0.52, DOLLY_BAR - 0.75); box(C.red, 0.94, 0.12, 0.1, 0, 0.63, 0.6); for (const s of [-1, 1]) box(C.dark, 0.09, 0.09, 1.0, s * 0.2, 0.52, 1.02).rotation.y = -s * 0.4;
  add(new THREE.TorusGeometry(0.09, 0.03, 6, 12), C.metal, 0, 0.6, DOLLY_BAR).rotation.x = Math.PI / 2;
  const stand = [box(C.metal, 0.07, 0.5, 0.07, 0, 0.25, DOLLY_BAR - 0.55), box(C.metal, 0.22, 0.04, 0.22, 0, 0.02, DOLLY_BAR - 0.55)];
  piece('hitch', 0); box(C.metal, 0.85, 0.05, 0.42, 0, 0.81, 0.2); for (const s of [-1, 1]) box(C.metal, 0.3, 0.05, 0.5, s * 0.27, 0.81, -0.22);
  piece('panel', 0); box(C.dark, 0.8, 0.08, 0.34, 0, 0.74, 0);
  box(C.dark, 1.7, 0.1, 0.06, 0, 0.6, -0.64); for (const s of [-1, 1]) box(C.brake, 0.24, 0.09, 0.04, s * 0.7, 0.6, -0.68);
  const tyre = new THREE.CylinderGeometry(TYRE, TYRE, 0.3, 14).rotateZ(Math.PI / 2), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.32, 8).rotateZ(Math.PI / 2);
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const spin = new THREE.Group(); spin.position.set(s * 0.82, TYRE, 0); root.add(spin); piece('wheel', i);
    add(tyre, C.tyre, 0, 0, 0, spin); add(hub, C.hub, 0, 0, 0, spin); box(C.dark, 0.33, 0.08, 0.28, 0, 0, 0, spin); spins.push(spin);
  }
  weld(body, ...stand);
  return { root, body, spins, stand };
}

const SHELL = (high, size = SHORT) => { const end = size.mid - size.half - 0.02, knee = size.bar - 2.1; return [{ mid: size.mid, hw: 1.02, hl: size.half + 0.02, low: 0.85, high }, { mid: (end + knee) / 2, hw: 0.98, hl: (knee - end) / 2, low: 0, high: 0.96 }]; };      // the real shape of the short ones
const rowOf = (from, to, n) => Array.from({ length: n }, (_, i) => from + (to - from) * i / (n - 1));
/** The trailers there are, much like MODELS in truck.js. most: how far it can bend. hull, r: circles that stand in for it. bars: small ones along the drawbar. long: it is a semi-trailer, which others go under. shell: its
 *  real shape, see contact in vehicle.js. touch: the bend it stops at, when that is less than what its hitch allows. gate: a ramp, see ramps.js. hitches: what can be hitched on behind it, as in MODELS. mid, hw, hl: its outline. aim: where along it can be looked at, and how high. spots: the ground it needs. from: what the player can do when no truck is there. */
export const TRAILERS = {
  trailer: { name: 'trailer', parts: TRAILER, build: buildTrailer, bar: TOW.bar, most: 1.22, tyre: TYRE, hull: [-0.2, 0.2], r: 1.0, bars: [1.5, 2, 2.5], shell: [{ mid: 0, hw: 1.02, hl: 1.04, low: 0.3, high: 1.4 }], mid: 0, hw: 1.02, hl: 1.04, boxes: [{ z: 2.02, hl: 0.98, hw: 0.07, top: 0.62 }],
    aim: [rowOf(-0.8, 0.8, 3), 1.05], spots: [rowOf(-0.7, 0.7, 2), [1.6, 2.3, TOW.bar]], from: 'Back a truck up to the drawbar to hitch it', rack: 'trailer', hitches: { trailer: { at: BACK, touch: 1.21 }, dolly: { at: BACK, touch: 2 } },
    top: { name: 'trailer', wide: 1, long: 1, mid: 0, high: TOW.bedHeight, base: TOW.bedHeight, room: 60, logs: 6, planks: 4, miss: 0.4, flat: true }, bed: { hw: 1, hl: 1, rim: 1.37 } },
  smalllog: { name: 'small log trailer', like: 'trailer', parts: SMALL_LOG, build: buildSmallLog, bar: TOW.bar, most: 1.22, tyre: TYRE, hull: [-0.2, 0.2], r: 1.0, bars: [1.5, 2, 2.5], shell: [{ mid: 0, hw: 1.05, hl: 1.04, low: 0.3, high: 2.75 }], mid: 0, hw: 1.05, hl: 1.04, boxes: [{ z: 2.02, hl: 0.98, hw: 0.07, top: 0.62 }, { z: 0, hl: 1.02, hw: 1.05, top: 2.7 }],
    aim: [rowOf(-0.8, 0.8, 3), 1.5], spots: [rowOf(-0.7, 0.7, 2), [1.6, 2.3, TOW.bar]], from: 'Back a truck up to the drawbar to hitch it', rack: 'trailer', hitches: { trailer: { at: BACK, touch: 1.21 }, dolly: { at: BACK, touch: 2 } }, rim: 2.7,
    top: { name: 'small log trailer', wide: 1, long: 1, mid: 0, high: TOW.bedHeight, base: TOW.bedHeight, room: 94, logs: 6, planks: 4, miss: 0.4, only: 'log', layers: LAYERS, posts: STAKE }, bed: null },
  smalltank: { name: 'small tanker trailer', like: 'trailer', parts: SMALL_TANK, build: buildSmallTank, bar: TOW.bar, most: 1.22, tyre: TYRE, hull: [-0.2, 0.2], r: 1.0, bars: [1.5, 2, 2.5], shell: [{ mid: 0, hw: 0.98, hl: 1.04, low: 0.3, high: 2.1 }], mid: 0, hw: 0.98, hl: 1.04, boxes: [{ z: 2.02, hl: 0.98, hw: 0.07, top: 0.62 }, { z: 0, hl: 1, hw: 0.9, top: 2.05 }],
    aim: [rowOf(-0.7, 0.7, 3), 1.3], spots: [rowOf(-0.7, 0.7, 2), [1.6, 2.3, TOW.bar]], from: 'Back a truck up to the drawbar to hitch it', rack: 'smalltank', hitches: { trailer: { at: BACK, touch: 1.21 }, dolly: { at: BACK, touch: 2 } }, rim: 2.05,
    top: null, bed: null, vessel: { most: 150, z: -0.73, y: 0.92, long: 1.5, wide: 0.8, tall: 1.05, tap: -0.68, drop: 0.36, saddles: [-0.45, 0.45] } },
  // Only the tractor has a hitch for this one. vessel.takes: the only liquids that go in.
  sprayer: { name: 'sprayer', parts: SPRAYER, build: buildSprayer, bar: TOW.bar, most: 1.22, tyre: TYRE, hull: [-0.4, 0.2], r: 1.0, bars: [1.5, 2, 2.5], shell: [{ mid: -0.15, hw: 0.98, hl: 1.19, low: 0.3, high: 2.1 }], mid: -0.15, hw: 0.98, hl: 1.19, boxes: [{ z: 2.02, hl: 0.98, hw: 0.07, top: 0.62 }, { z: -0.15, hl: 1.15, hw: 0.9, top: 2.05 }],
    aim: [rowOf(-1.1, 0.7, 4), 1.3], spots: [rowOf(-1, 0.7, 2), [1.6, 2.3, TOW.bar]], from: 'Back a tractor up to the drawbar to hitch it', rack: 'smalltank', hitches: {}, rim: 2.05,
    top: null, bed: null, vessel: { takes: BOOM.takes, most: 150, z: -0.73, y: 0.92, long: 1.5, wide: 0.8, tall: 1.05, tap: -0.68, drop: 0.36, saddles: [-0.45, 0.45] } },
  smalltip: { name: 'small tipper trailer', like: 'trailer', parts: SMALL_TIP, build: buildSmallTip, bar: TOW.bar, most: 1.22, tyre: TYRE, hull: [-0.2, 0.2], r: 1.0, bars: [1.5, 2, 2.5], shell: [{ mid: 0, hw: 1.02, hl: 1.05, low: 0.3, high: 1.95 }], mid: 0, hw: 1.03, hl: 1.05, boxes: [{ z: 2.02, hl: 0.98, hw: 0.07, top: 0.62 }, { z: 0, hl: 1.05, hw: 1.02, top: 1.85 }],
    aim: [rowOf(-0.8, 0.8, 3), 1.3], spots: [rowOf(-0.7, 0.7, 2), [1.6, 2.3, TOW.bar]], from: 'Back a truck up to the drawbar to hitch it', rack: 'trailer', hitches: { trailer: { at: BACK, touch: 1.21 }, dolly: { at: BACK, touch: 2 } }, rim: 1.85,
    top: { name: 'small tipper trailer', wide: 0.89, long: 0.95, mid: 0, high: 0.96, base: 0.96, room: 250, bulk: 0.75 }, bed: null, tub: { z: -1.03, y: 0.96, long: 2.06, wide: 1, tall: 0.85, steep: 0.85, few: true } },
  home: { name: 'trailer home', like: 'trailer', parts: HOME, build: buildHome, bar: ROOM.bar, most: 1.22, tyre: TYRE, hull: [-1, 0, 1], r: 1.0, bars: [2.46, 2.96, 3.46], shell: [{ mid: 0, hw: 1.03, hl: 2.03, low: 0.3, high: 2.7 }], mid: 0, hw: 1.03, hl: 2.03, boxes: [{ z: 2.98, hl: 0.98, hw: 0.07, top: 0.62 }, { z: 0, hl: 2.0, hw: 1.0, top: 2.65 }],
    aim: [rowOf(-1.7, 1.7, 5), 1.3], spots: [rowOf(-1.7, 1.7, 3), [2.5, 3.2, ROOM.bar]], from: 'Back a truck up to the drawbar to hitch it', rack: 'home', hitches: {}, rim: 2.65, top: { name: 'crate place', wide: 0.5, long: 0.25, mid: ROOM.shelf, high: 0.68, base: 0.68, room: 6, miss: 0.2, only: 'crate', one: true }, bed: null, room: ROOM },
  semi: { name: 'semi-trailer', parts: SEMI_TRAILER, build: buildSemiTrailer, bar: LONG.bar, most: 2.2, tyre: TYRE, hull: [-1, 0.3, 1.6, 3, 4.4, 5.8], r: 1.0, bars: [], long: true, shell: [{ mid: LONG.mid, hw: 1.02, hl: 4.42, low: 0.85, high: 1.4 }, { mid: 0.95, hw: 0.98, hl: 2.95, low: 0, high: 0.96 }], mid: LONG.mid, hw: 1.03, hl: 4.42, boxes: [],
    aim: [rowOf(-1.6, 6.4, 9), 1.15], spots: [rowOf(-1.7, 6.5, 9), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'semitrailer', hitches: { dolly: { at: LONG.mid - LONG.half - 0.24, touch: 2 } },
    top: { name: 'semi-trailer', wide: 1, long: 4.4, mid: LONG.mid, high: LONG.high, base: LONG.high, room: 360, logs: 6, planks: 4, miss: 0.4, ends: [-3, -1, 1, 3], flat: true }, bed: { hw: 1.0, hl: 4.4, rim: 1.35 } },
  tiptrailer: { name: 'tipper trailer', like: 'semi', parts: TIP_TRAILER, build: buildTipTrailer, bar: LONG.bar, most: 2.2, tyre: TYRE, hull: [-1, 0.3, 1.6, 3, 4.4, 5.8], r: 1.0, bars: [], long: true, shell: [{ mid: LONG.mid, hw: 1.02, hl: 4.42, low: 0.85, high: 2.4 }, { mid: 0.95, hw: 0.98, hl: 2.95, low: 0, high: 0.96 }], mid: LONG.mid, hw: 1.03, hl: 4.42, boxes: [{ z: LONG.mid, hl: 4.42, hw: 1.03, top: 2.3 }],
    aim: [rowOf(-1.6, 6.4, 9), 1.6], spots: [rowOf(-1.7, 6.5, 9), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'semi', hitches: { dolly: { at: LONG.mid - LONG.half - 0.24, touch: 2 } }, rim: 2.3,
    top: { name: 'tipper trailer', wide: 0.91, long: 4.32, mid: LONG.mid, high: 1.04, base: 1.04, room: 1500, bulk: 0.95 }, bed: null, tub: { z: LONG.mid - LONG.half, y: 1.04, long: LONG.half * 2, wide: 1.02, tall: 1.1, steep: 0.72 } },
  shortsemi: { name: 'short semi-trailer', like: 'semi', parts: SHORT_SEMI, build: buildShortSemi, bar: SHORT.bar, most: 2.2, tyre: TYRE, hull: [-0.45, 0.8, 2.1, 3.4], r: 1.0, bars: [], long: true, shell: SHELL(1.4), mid: SHORT.mid, hw: 1.03, hl: 3.02, boxes: [],
    aim: [rowOf(-1.05, 4.15, 6), 1.15], spots: [rowOf(-1.15, 4.25, 6), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'shortsemi', hitches: { dolly: { at: SHORT.mid - SHORT.half - 0.24, touch: 2 } },
    top: { name: 'short semi-trailer', wide: 1, long: 3, mid: SHORT.mid, high: SHORT.high, base: SHORT.high, room: 216, logs: 6, planks: 4, miss: 0.4, ends: [-2, 0, 2], flat: true }, bed: { hw: 1.0, hl: 3, rim: 1.35 } },
  shorttip: { name: 'short tipper trailer', like: 'semi', parts: SHORT_TIP, build: buildShortTip, bar: SHORT.bar, most: 2.2, tyre: TYRE, hull: [-0.45, 0.8, 2.1, 3.4], r: 1.0, bars: [], long: true, shell: SHELL(2.4), mid: SHORT.mid, hw: 1.03, hl: 3.02, boxes: [{ z: SHORT.mid, hl: 3.02, hw: 1.03, top: 2.3 }],
    aim: [rowOf(-1.05, 4.0, 6), 1.6], spots: [rowOf(-1.15, 4.1, 6), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'semi', hitches: { dolly: { at: SHORT.mid - SHORT.half - 0.24, touch: 2 } }, rim: 2.3,
    top: { name: 'short tipper trailer', wide: 0.91, long: 2.92, mid: SHORT.mid, high: 1.04, base: 1.04, room: 1000, bulk: 0.95 }, bed: null, tub: { z: SHORT.mid - SHORT.half, y: 1.04, long: SHORT.half * 2, wide: 1.02, tall: 1.1, steep: 0.78, few: true } },
  tanktrailer: { name: 'tanker trailer', like: 'semi', parts: TANK_TRAILER, build: buildTankTrailer, bar: LONG.bar, most: 2.2, tyre: TYRE, hull: [-1, 0.3, 1.6, 3, 4.4, 5.8], r: 1.0, bars: [], long: true, shell: [{ mid: LONG.mid, hw: 1.02, hl: 4.42, low: 0.85, high: 2.5 }, { mid: 0.95, hw: 0.98, hl: 2.95, low: 0, high: 0.96 }], mid: LONG.mid, hw: 1.03, hl: 4.42, boxes: [{ z: LONG.mid, hl: 4.42, hw: 1.0, top: 2.45 }],
    aim: [rowOf(-1.6, 6.4, 9), 1.6], spots: [rowOf(-1.7, 6.5, 9), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'tanktrailer', hitches: { dolly: { at: LONG.mid - LONG.half - 0.24, touch: 2 } }, rim: 2.45,
    top: null, bed: null, vessel: { most: 900, z: LONG.mid - LONG.half + 0.27, y: 1.07, long: LONG.half * 2 - 0.5, wide: 0.95, tall: 1.34, tap: -1.78, drop: 0.38, saddles: [-1.3, 0.2, 1.8, 3.4, 5, 6.3] } },
  shorttank: { name: 'short tanker trailer', like: 'semi', parts: SHORT_TANK, build: buildShortTank, bar: SHORT.bar, most: 2.2, tyre: TYRE, hull: [-0.45, 0.8, 2.1, 3.4], r: 1.0, bars: [], long: true, shell: SHELL(2.5), mid: SHORT.mid, hw: 1.03, hl: 3.02, boxes: [{ z: SHORT.mid, hl: 3.02, hw: 1.0, top: 2.45 }],
    aim: [rowOf(-1.05, 4.0, 6), 1.6], spots: [rowOf(-1.15, 4.1, 6), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'shorttank', hitches: { dolly: { at: SHORT.mid - SHORT.half - 0.24, touch: 2 } }, rim: 2.45,
    top: null, bed: null, vessel: { most: 600, z: SHORT.mid - SHORT.half + 0.27, y: 1.07, long: SHORT.half * 2 - 0.5, wide: 0.95, tall: 1.34, tap: -1.22, drop: 0.38, saddles: [-0.8, 0.5, 2, 3.5] } },
  rampsemi: { name: 'ramp semi-trailer', like: 'semi', parts: RAMP_SEMI, build: buildRampSemi, bar: LONG.bar, most: 2.2, touch: 2.02, tyre: TYRE, hull: [-1, 0.3, 1.6, 3, 4.4, 5.8], r: 1.0, bars: [], long: true, shell: [{ mid: LONG.mid, hw: 1.2, hl: 4.42, low: 0.85, high: 1.4 }, { mid: 0.95, hw: 0.98, hl: 2.95, low: 0, high: 0.96 }], mid: LONG.mid, hw: 1.21, hl: 4.42, boxes: [],
    aim: [rowOf(-1.6, 6.2, 8), 1.05], spots: [rowOf(-1.6, 6.4, 8), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'semi', hitches: { dolly: { at: LONG.mid - LONG.half - 0.24, touch: 2 } }, rim: 1.35, gate: { z: LONG.mid - LONG.half, y: LONG.high, long: 2.8, wide: 2.4, ramp: true }, top: null, bed: { along: LONG.mid, high: LONG.high, hw: 1.2, hl: 4.4, rim: 1.35 } },
  shortramp: { name: 'short ramp semi-trailer', like: 'semi', parts: SHORT_RAMP, build: buildShortRamp, bar: CARRIER.bar, most: 2.2, touch: 2.02, tyre: TYRE, hull: [-0.45, 0.9, 2.3, 3.6, 4.2], r: 1.0, bars: [], long: true, shell: SHELL(1.4, CARRIER).map((s, i) => i ? s : { ...s, hw: 1.2 }), mid: CARRIER.mid, hw: 1.21, hl: 3.37, boxes: [],
    aim: [rowOf(-1.05, 4.8, 7), 1.05], spots: [rowOf(-1.15, 4.95, 7), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'semi', hitches: { dolly: { at: CARRIER.mid - CARRIER.half - 0.24, touch: 2 } }, rim: 1.35, gate: { z: CARRIER.mid - CARRIER.half, y: CARRIER.high, long: 2.8, wide: 2.4, ramp: true }, top: null, bed: { along: CARRIER.mid, high: CARRIER.high, hw: 1.2, hl: 3.35, rim: 1.35 } },
  logsemi: { name: 'log semi-trailer', like: 'semi', parts: LOG_SEMI, build: buildLogSemi, bar: LONG.bar, most: 2.2, tyre: TYRE, hull: [-1, 0.3, 1.6, 3, 4.4, 5.8], r: 1.0, bars: [], long: true, shell: [{ mid: LONG.mid, hw: 1.05, hl: 4.42, low: 0.85, high: 2.8 }, { mid: 0.95, hw: 0.98, hl: 2.95, low: 0, high: 0.96 }], mid: LONG.mid, hw: 1.05, hl: 4.42, boxes: [{ z: LONG.mid, hl: 4.42, hw: 1.05, top: 2.8 }],
    aim: [rowOf(-1.6, 6.4, 9), 1.5], spots: [rowOf(-1.7, 6.5, 9), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'semitrailer', hitches: { dolly: { at: LONG.mid - LONG.half - 0.24, touch: 2 } }, rim: 2.8,
    top: { name: 'log semi-trailer', wide: 1, long: 4.4, mid: LONG.mid, high: LONG.high, base: LONG.high, room: 375, logs: 6, planks: 4, miss: 0.4, ends: [-3, -1, 1, 3], only: 'log', layers: LAYERS, posts: STAKE }, bed: null },
  shortlog: { name: 'short log semi-trailer', like: 'semi', parts: SHORT_LOG, build: buildShortLog, bar: SHORT.bar, most: 2.2, tyre: TYRE, hull: [-0.45, 0.8, 2.1, 3.4], r: 1.0, bars: [], long: true, shell: SHELL(2.8).map((s, i) => i ? s : { ...s, hw: 1.05 }), mid: SHORT.mid, hw: 1.05, hl: 3.02, boxes: [{ z: SHORT.mid, hl: 3.02, hw: 1.05, top: 2.8 }],
    aim: [rowOf(-1.05, 4.15, 6), 1.5], spots: [rowOf(-1.15, 4.25, 6), []], from: 'Back a semi-truck or a dolly under its front to hitch it', rack: 'shortsemi', hitches: { dolly: { at: SHORT.mid - SHORT.half - 0.24, touch: 2 } }, rim: 2.8,
    top: { name: 'short log semi-trailer', wide: 1, long: 3, mid: SHORT.mid, high: SHORT.high, base: SHORT.high, room: 281, logs: 6, planks: 4, miss: 0.4, ends: [-2, 0, 2], only: 'log', layers: LAYERS, posts: STAKE }, bed: null },
  dolly: { name: 'dolly', parts: DOLLY, build: buildDolly, bar: DOLLY_BAR, most: 1.35, tyre: TYRE, hull: [0], r: 0.98, bars: [1.2, 1.9, 2.6], shell: [{ mid: 0, hw: 0.98, hl: 0.68, low: 0, high: 0.84 }], mid: 0, hw: 0.98, hl: 0.68, boxes: [{ z: 0, hl: 0.68, hw: 0.96, top: 0.84 }, { z: 1.72, hl: 1.08, hw: 0.12, top: 0.62 }],
    aim: [rowOf(-0.5, 0.5, 3), 0.7], spots: [rowOf(-0.7, 0.7, 3), [1.6, 2.3, DOLLY_BAR]], from: 'Back a truck up to the drawbar to hitch it', rack: 'dolly', hitches: { semi: { at: 0, touch: 2.6 } }, top: null, bed: null },
  // fixed: it hangs on the back of what takes it, and can't turn there.
  seeder: { name: 'seeder', fixed: true, parts: SEEDER, build: buildSeeder, bar: DRILL.bar.seeder, most: 0.5, tyre: TYRE, hull: [0], r: 0.75, bars: [], shell: [{ mid: -0.1, hw: 0.98, hl: 0.42, low: 0.3, high: 1.45 }], mid: -0.1, hw: 0.98, hl: 0.42, boxes: [{ z: -0.1, hl: 0.4, hw: 0.96, top: 1.4 }],
    aim: [rowOf(-0.35, 0.2, 3), 1.05], spots: [rowOf(-0.4, 0.4, 2), [0.8]], from: 'Back a tractor up to it to put it on', rack: 'dolly', hitches: {}, rim: 1.4, top: null, bed: null },
  cultivator: { name: 'cultivator', parts: CULTIVATOR, build: buildCultivator, bar: DRILL.bar.cultivator, most: 1.22, tyre: TYRE, hull: [-0.3], r: 1.0, bars: [1, 1.6, 2.1], shell: [{ mid: -0.4, hw: 0.98, hl: 0.65, low: 0.3, high: 0.95 }], mid: -0.4, hw: 0.98, hl: 0.66, boxes: [{ z: 1.35, hl: 0.95, hw: 0.12, top: 0.62 }, { z: -0.4, hl: 0.63, hw: 0.96, top: 0.86 }],
    aim: [rowOf(-0.9, 0.1, 4), 0.75], spots: [rowOf(-0.9, 0.2, 2), [1.1, 1.7, DRILL.bar.cultivator]], from: 'Back a tractor up to the drawbar to hitch it', rack: 'dolly', hitches: {}, rim: 0.9, top: null, bed: null },
  // Not a trailer, but it is built, sold and stands around like one: a tractor takes it on its front, see loaders.js.
  // gentle: how far the wheels of a harvester turn with it behind, so that it doesn't fold in a long turn.
  // cradle: it carries one header, bears: { kind, has, way: 1 or -1, the side it points to }.
  headtrailer: { name: 'header trailer', like: 'trailer', cradle: true, gentle: 0.5, parts: HEAD_TRAILER, build: buildHeadTrailer, bar: CRADLE.bar, most: 1.22, tyre: TYRE, hull: [-1.4, -0.5, 0.5, 1.4], r: 0.75, bars: [2.46, 2.96, 3.46], shell: [{ mid: 0, hw: 1.04, hl: 2.05, low: 0.2, high: 1.75 }], mid: 0, hw: 1.04, hl: 2.07, boxes: [{ z: 2.98, hl: 0.98, hw: 0.07, top: 0.62 }, { z: 0, hl: 2.0, hw: 0.7, top: 0.55 }],
    aim: [rowOf(-1.7, 1.7, 5), 0.6], spots: [rowOf(-1.7, 1.7, 3), [2.5, 3.2, CRADLE.bar]], from: 'Back a vehicle up to the drawbar to hitch it', rack: 'dolly', hitches: {}, rim: 0.62, top: null, bed: null },
  // sides: circles stand in for it beside each other.
  // Neither is the rack for headers. shelves: how high they are, stack: what lies on each one: { kind, has, way: 1 when it points to the front, or -1 }, or null.
  headrack: { name: 'header rack', shelves: SHELVES, parts: HEAD_RACK, build: buildHeadRack, bar: 1, most: 0, tyre: TYRE, hull: [POSTS], sides: [-1.5, -0.5, 0.5, 1.5], r: 0.18, bars: [], shell: [{ mid: POSTS, hw: 1.3, hl: 0.1, low: 0, high: 3.7 }], mid: 0, hw: 2, hl: 0.9, boxes: [{ z: POSTS, hl: 0.08, hw: 1.3, top: 3.7 }], rim: 3.7,
    aim: [[POSTS, 0], 1.1], spots: [[POSTS, 0, 0.5], []], from: 'A forklift puts headers on it', rack: 'dolly', hitches: {}, top: null, bed: null },
  wheathead: { name: 'wheat header', parts: WHEAT_HEAD, build: buildWheatHead, bar: 1, most: 0, tyre: TYRE, hull: [0.2], sides: [-1.5, -0.5, 0.5, 1.5], r: 0.5, bars: [], shell: [{ mid: 0.25, hw: 2, hl: 0.55, low: 0, high: 1.2 }], mid: 0.25, hw: 2, hl: 0.55, boxes: [{ z: 0.2, hl: 0.5, hw: 1.98, top: 1.2 }], rim: 1.2,
    aim: [[0, 0.4], 0.5], spots: [[0, 0.4], []], from: 'Drive a harvester up to it from behind to put it on', rack: 'dolly', hitches: {}, top: null, bed: null },
  cornhead: { name: 'corn header', parts: CORN_HEAD, build: buildCornHead, bar: 1, most: 0, tyre: TYRE, hull: [0.2], sides: [-1.5, -0.5, 0.5, 1.5], r: 0.5, bars: [], shell: [{ mid: 0.25, hw: 2, hl: 0.55, low: 0, high: 1.0 }], mid: 0.25, hw: 2, hl: 0.55, boxes: [{ z: 0.2, hl: 0.5, hw: 1.98, top: 1.0 }], rim: 1.0,
    aim: [[0, 0.4], 0.5], spots: [[0, 0.4], []], from: 'Drive a harvester up to it from behind to put it on', rack: 'dolly', hitches: {}, top: null, bed: null },
  roothead: { name: 'root header', parts: ROOT_HEAD, build: buildRootHead, bar: 1, most: 0, tyre: TYRE, hull: [0.2], sides: [-1.5, -0.5, 0.5, 1.5], r: 0.5, bars: [], shell: [{ mid: 0.25, hw: 2, hl: 0.55, low: 0, high: 0.8 }], mid: 0.25, hw: 2, hl: 0.55, boxes: [{ z: 0.2, hl: 0.5, hw: 1.98, top: 0.8 }], rim: 0.8,
    aim: [[0, 0.4], 0.5], spots: [[0, 0.4], []], from: 'Drive a harvester up to it from behind to put it on', rack: 'dolly', hitches: {}, top: null, bed: null },
  loader: { name: 'front loader', parts: LOADER, build: buildLoader, bar: 1, most: 0, tyre: TYRE, hull: [0.75], r: 0.75, bars: [], shell: [{ mid: 1, hw: 0.95, hl: 0.48, low: 0, high: 0.8 }], mid: -0.12, hw: 0.95, hl: 1.58, boxes: [{ z: 1, hl: 0.46, hw: 0.95, top: 0.75 }], rim: 0.75,
    aim: [rowOf(-1.4, 1.2, 5), 0.75], spots: [rowOf(-1.4, 1.2, 4), []], from: 'Drive a tractor up to it from behind to put it on', rack: 'dolly', hitches: {}, top: null, bed: null },
  claw: { name: 'log claw', parts: CLAW, build: buildClaw, bar: 1, most: 0, tyre: TYRE, hull: [0.75], r: 0.75, bars: [], shell: [{ mid: 0.85, hw: 0.7, hl: 0.55, low: 0, high: 1.5 }], mid: -0.25, hw: 0.7, hl: 1.6, boxes: [{ z: 0.85, hl: 0.5, hw: 0.62, top: 1.45 }], rim: 1.45,
    aim: [rowOf(-1.4, 1.2, 5), 0.85], spots: [rowOf(-1.4, 1.2, 4), []], from: 'Drive a tractor up to it from behind to put it on', rack: 'dolly', hitches: {}, top: null, bed: null },
};

export class Trailer extends Vehicle {
  /** kind: which one of TRAILERS. has: how many of each part are in it. ghost: how the ones that are missing look. front: the truck or trailer it is hitched to, or null. trailer: the one that is hitched on behind it, or null. */
  constructor(kind, x, z, heading, has, ghost) {
    super();
    this.kind = kind; this.model = TRAILERS[kind]; this.has = has; this.ghost = ghost; this.load = []; this.seeds = { kind: null, n: 0 }; this.group = new THREE.Group(); this.front = null; this.trailer = null;
    this.pos = new THREE.Vector3(x, groundAt(x, z), z); this.heading = heading; this.time = 0;
    this.parts = this.model.boxes;      // What the player bumps into: the drawbar. The bed, bed, is set by trailers.js.
    this.dress();
  }
  /** Shows the parts that are there. */
  dress() { this.root?.removeFromParent(); this.build(); this.pools = null; if (this.model.cradle) loadHead(this); if (this.model.shelves) loadRack(this); this.swing(0); this.place(0); }
  bears = null; stack = [null, null, null];
  get begun() { return Object.keys(this.model.parts).some(k => this.has[k] > 0); }
  /** The truck that pulls it, also when others are in between, or null. */
  get truck() { return this.front instanceof Trailer ? this.front.truck : this.front; }
  get speed() { return this.truck?.speed ?? 0; }
  // How trucks.js and tops.js, which also know carts, call its place.
  get x() { return this.pos.x; }
  get z() { return this.pos.z; }
  get turn() { return this.heading; }
  /** Whether the player bumps into it. Nobody does into a blueprint. */
  solid(on) { const i = solids.indexOf(this); if (on && i < 0) solids.push(this); else if (!on && i >= 0) solids.splice(i, 1); }
  get sin() { return Math.sin(this.heading); }
  get cos() { return Math.cos(this.heading); }
  point(side, along) { return { x: this.pos.x + side * this.cos + along * this.sin, z: this.pos.z - side * this.sin + along * this.cos }; }
  /** Points to aim at: the bed and the drawbar. */
  points() { const { aim, bars, sides = [-0.85, 0, 0.85] } = this.model; return aim[0].flatMap(z => sides.map(x => ({ ...this.point(x, z), y: this.heightAt(z) + aim[1] }))).concat(bars.map(z => ({ ...this.point(0, z), y: this.heightAt(z) + 0.56 }))); }
  /** How far a point is from the trailer's outline, the bed or the drawbar. */
  distance(p) {
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, side = Math.abs(dx * this.cos - dz * this.sin), along = dx * this.sin + dz * this.cos, { mid, hw, hl, bar, bars } = this.model;
    return Math.min(Math.hypot(Math.max(0, side - hw), Math.max(0, Math.abs(along - mid) - hl)), bars.length ? Math.hypot(Math.max(0, side - 0.07), Math.max(0, hl - along, along - bar)) : Infinity, this.offGate(side, along));
  }
  get tongue() { return this.point(0, this.model.bar); }
  /** Circles that others run into while it stands still. */
  circles() {
    if (this.model.shelves) return [-1.2, -0.6, 0, 0.6, 1.2].map(s => ({ ...this.point(s, POSTS), r: 0.18, top: this.pos.y + 3.7, truck: this })).concat(this.stack.flatMap((s, i) => s ? [-1.5, -0.5, 0.5, 1.5].map(x => ({ ...this.point(x, 0), r: 0.5, low: this.pos.y + SHELVES[i], top: this.pos.y + SHELVES[i] + LIFTED.high, truck: this })) : []));
    const { hull, bed } = this, { r, bars } = this.model; return this.lifted(hull.flatMap(l => (this.model.sides ?? [0]).map(s => [s, l])).map(at => ({ ...this.point(...at), r, top: this.bears ? 1.6 : bed?.rim ?? this.model.rim ?? 0.9, truck: this })).concat(bars.map(l => ({ ...this.point(0, l), r: 0.13, top: 0.63, truck: this })))); }
  /** The hitch of a truck or trailer that this kind goes on, see MODELS in truck.js, or undefined. */
  hook(truck) { return truck.model.hitches?.[this.model.like ?? this.kind]; }
  /** Whether a truck, or a trailer, has the hitch on that this kind needs. */
  heldBy(truck) { const h = this.hook(truck); return !!h && (!!this.model.fixed || truck.mounts(h.nth ?? 0)); }
  /** Whether a truck, or a trailer, stands right for hitching it. bare: asks for one that only lacks the hitch. */
  fits(truck, bare = false) {
    if (this.front || !this.hook(truck) || this.heldBy(truck) === bare || !this.done || !truck.done || truck.trailer || Math.abs(truck.speed) > 6) return false;
    const h = truck.point(0, this.hook(truck).at), t = this.tongue;
    return Math.hypot(h.x - t.x, h.z - t.z) < (this.model.fixed ? 0.75 : REACH) && Math.abs(truck.pos.y - this.pos.y) < 0.7 && Math.abs(wrap(truck.heading - this.heading)) < this.model.most;
  }
  hitch(front) { this.front = front; front.trailer = this; this.showStand(); for (const t of [this, ...this.train]) { const held = grab(t); t.align(); t.place(0); put(t, held); } }
  unhitch() { for (const t of [this, ...this.train]) t.lights(false); const held = grab(this); if (this.front) { this.front.trailer = null; this.front.working = false; } this.front = null; this.showStand(); this.place(0); put(this, held); }
  showStand() { this.stand.forEach(m => { m.visible = !this.front; }); }
  align() { if (this.model.fixed) this.heading = this.front.heading; this.alignTo(this.front.point(0, this.hook(this.front).at)); }
  alignTo(h) { const { bar } = this.model; this.pos.x = h.x - this.sin * bar; this.pos.z = h.z - this.cos * bar; }

  /** Called by the truck after it has moved, from the front to the back. The axle can only roll along its own line, so it never slides:
   *  it cuts corners going forwards and swings out the opposite way to the truck going backwards. */
  follow(dt) {
    const t = this.front, v = this.speed, h = t.point(0, this.hook(t).at), ox = this.pos.x, oz = this.pos.z;
    this.heading = Math.atan2(h.x - ox, h.z - oz);
    this.heading = t.heading - clamp(wrap(t.heading - this.heading), this.limit);
    this.alignTo(h); if (v) board(this);
    if (v) for (let pass = 0; pass < 6 && this.collide(); pass++);
    if (v) guide(this, v * dt);
    this.time += dt;
    this.place((this.pos.x - ox) * this.sin + (this.pos.z - oz) * this.cos, dt);
  }
  /** Angle between it and what is in front of it: 0 in line, + when that points further left. */
  get bend() { return wrap(this.front.heading - this.heading); }
  /** The bend it never gets past. It touches just before that. */
  get limit() { return this.model.fixed ? 0 : this.touch + 0.1; }
  get touch() { return Math.min(this.hook(this.front).touch, this.model.touch ?? Infinity); }
  /** How far it is folded against something in front of it, 0 if it isn't: against what it hangs on, or, behind a dolly, against what pulls that. */
  folds() {
    const bend = Math.abs(this.bend); if (bend > this.touch) return bend;
    let deep = 0; for (let t = this.front.front; t; t = t.front) deep = Math.max(deep, contact(this, t)?.deep ?? 0);
    return deep;
  }
  /** Gives whether there was anything. */
  collide() {
    let any = false; const path = this.onto || this.model.fixed && !this.front ? null : this.path(), around = this.raisedUp ? allNear : obstaclesNear, { hull } = this, { r } = this.model, t = this.truck, spots = hull.map(l => this.point(0, l));
    for (const along of hull) for (const o of around(...Object.values(this.point(0, along)))) {
      if (o.truck && (o.truck === this || o.truck === t || o.truck.truck === t || o.truck.model.long || apart(this, o.truck))) continue;
      const c = this.point(0, along), dx = c.x - o.x, dz = c.z - o.z, d = Math.hypot(dx, dz) || 0.001;
      if (d < o.r + r && !(path && this.clears(o, path))) { any = true; this.bump(dx / d, dz / d, o.r + r - d, along); }
    }
    for (const o of semisNear(spots)) { const hit = o.truck !== t && !apart(this, o) && contact(this, o); if (hit) { any = true; this.bump(hit.nx, hit.nz, hit.deep, (hit.x - this.pos.x) * this.sin + (hit.z - this.pos.z) * this.cos); } }      // a dolly goes under their front
    return any;
  }
  /** Knocked by something, along: where on its length. Sideways it swings on the hitch, lengthways it stops the truck. */
  bump(nx, nz, deep, along) {
    const t = this.truck, { front } = this, side = (nx * this.cos - nz * this.sin) * deep, length = nx * this.sin + nz * this.cos;
    const want = this.heading - side / Math.max(1.5, this.model.bar - along), turned = front.heading - clamp(wrap(front.heading - want), this.limit);
    const left = side * (Math.abs(wrap(turned - want)) > 1e-6 ? 1 : 0);
    t.shove(Math.sign(length) * this.sin, Math.sign(length) * this.cos, Math.abs(length) * deep, Math.abs(length));
    if (left) { t.pos.x += left * this.cos; t.pos.z -= left * this.sin; } else this.heading = turned;
    for (const link of t.train) { link.align(); if (link === this) break; }
  }
  /** Hangs on the back of the tractor: it leans the way that does. */
  carry() { const { front } = this; this.pos.y = front.heightAt(this.hook(front).at - this.model.bar); this.slope = front.slope; this.lean = front.lean; this.group.position.copy(this.pos); this.group.rotation.set(-Math.atan(this.slope), this.heading, Math.atan(this.lean), 'YXZ'); }
  /** Holds its drawbar at the hitch again, after what is in front of it went up or down. */
  hang() { if (this.model.fixed) return this.carry(); this.slope = (this.front.heightAt(this.hook(this.front).at) - this.pos.y) / this.model.bar; this.group.rotation.x = -Math.atan(this.slope); }
  place(rolled, dt) {
    const { bar } = this.model, p = this.tongue; if (this.model.fixed && this.front) this.carry(); else this.restOn(0, { at: bar, y: this.front ? this.front.heightAt(this.hook(this.front).at) : this.floorAt(p.x, p.z) }, rolled, dt);
    const v = this.truck ? Math.min(1, Math.abs(this.truck.speed) / 8) : 0;
    this.body.position.y = Math.sin(this.time * 15 + 1) * Math.sin(this.time * 6.1) * 0.012 * v;
    this.body.rotation.z = this.truck ? this.truck.roll * 0.8 : 0;
    for (const s of this.spins) s.rotation.x += rolled / this.model.tyre;
  }
}
