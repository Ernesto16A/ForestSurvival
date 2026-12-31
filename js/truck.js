// The truck: model, driving and collisions. Its nose points along +Z. It is built piece by piece from parts, see trucks.js.
import * as THREE from 'three';
import { clear, groundAt, join, obstaclesNear, solids } from './world.js';
import { contact, semisNear, Vehicle } from './vehicle.js';
import { apart, board, fleet, grab, guide, put, slowed, stopAtBoard, stuck } from './ramps.js';
import { ENGINES, highOf, TANKS, TURBO } from './items.js';
import { fuse } from './fuse.js';
/** How hard it rains, from 0 to 1, set in main.js. WET: how much of the speed and of the brakes is left on wet grass. */
export const weather = { wet: 0 }; const WET = { speed: 0.85, brake: 0.6 };
import { buildForklift } from './forklift.js';
import { buildClaw, buildLoader, buildTractor, BUCKET, HANG } from './tractor.js';
import { buildHarvester, HARVESTER, HEAD, headModel, LIFTED, TAIL } from './harvester.js';

/** What one is made of. */
// What the motor vehicles are made of. All have cables, bigger ones a circuit board too, and those with the most in them a screen.
export const TRUCK = { beam: 4, engine: 1, tank: 1, wheel: 4, panel: 4, hitch: 1, wool: 2, plank: 7, cable: 2, circuit: 1 }, TIPPER = { beam: 4, engine: 1, tank: 1, wheel: 4, panel: 8, hitch: 1, wool: 2, cable: 2, circuit: 1 }, TANKER = { beam: 4, engine: 1, tank: 1, wheel: 4, panel: 8, hitch: 1, wool: 2, cable: 2, circuit: 1 }, LOG_TRUCK = { beam: 6, engine: 1, tank: 1, wheel: 4, panel: 4, hitch: 1, wool: 2, cable: 2, circuit: 1 }, PICKUP = { beam: 2, engine: 1, tank: 1, wheel: 4, panel: 3, hitch: 1, wool: 2, plank: 4, cable: 1 }, SEMI = { beam: 6, engine: 1, tank: 2, wheel: 6, panel: 8, hitch: 2, wool: 2, cable: 3, circuit: 2, screen: 1 }, FORKLIFT = { beam: 2, engine: 1, tank: 1, wheel: 4, panel: 2, wool: 1, iron: 4, cable: 1, circuit: 1 }, TRACTOR = { beam: 2, engine: 1, tank: 1, wheel: 4, panel: 3, hitch: 1, wool: 1, cable: 2, circuit: 1, screen: 1 };
/** The fork of a forklift: how far in front of its middle the back of it is, and how long it is: two metres, for a pallet from its short end or two that stand side by side. */
export const FACE = 0.8, TINES = 2;
/** Whether what is on a fork lies across it, and how far ahead the middle of the first pallet is then. */
export const isAcross = load => Math.abs(Math.sin(load[0]?.turn ?? 0)) > 0.7, seatOf = load => FACE + 0.02 + (isAcross(load) ? 0.5 : 1);
/** The second pallet on a fork, further ahead, if there is one. */
export const secondOf = load => load.find((o, i) => i && o.kind === 'pallet' && Math.abs(o.y) < 0.03 && Math.abs(o.z - 1) < 0.2);

export const DRIVE = { trackSpeed: 14, grassSpeed: 9, reverse: 3.6, lock: 0.87, brake: 13, coast: 1.6, wheelbase: 3.8, bedHeight: 0.98 };
const REAR = -1.75, FRONT = REAR + DRIVE.wheelbase, LONGER = 0.86, BACK = REAR - 0.45;      // LONGER: how much further the bed of the truck goes than the tub of the tipper, so that it is four metres long. BACK: its rear axle
export const STAKE = 1.78, LAYERS = 6;      // STAKE: how high the stakes of what carries logs are, LAYERS: how many logs lie on each other there
/** What a tractor works a field with, in work mode, and how fast it and a harvester go then: 12 km/h. */
export const FARM = ['seeder', 'cultivator', 'sprayer'], WORK_SPEED = 3.33;
export const TYRE = 0.42, HITCH = -2.98;        // wheel radius, and where a trailer hooks on
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));

const paint = (color, more) => new THREE.MeshLambertMaterial({ color, flatShading: true, ...more });
export const C = { body: paint('#2c7486'), guard: paint('#255f6e', { side: THREE.DoubleSide }), dark: paint('#23292c'), trim: paint('#efe0bb'), wood: paint('#a8743f'), iron: paint('#8d989f'), sheet: paint('#7c878f'), ridge: paint('#b3bdc2'), plank: paint('#8c5c30'), tyre: paint('#25211f'),
  ochre: paint('#cf8f32'), sill: paint('#a56d24', { side: THREE.DoubleSide }), hub: paint('#d8c9a4'), wool: paint('#f1ead9'), metal: paint('#8b9296'), lamp: paint('#fff0c0', { emissive: '#ffdf90', emissiveIntensity: 0.5 }),
  lead: paint('#e0662c'), board: paint('#2f8d57'), chip: paint('#26282d'), view: paint('#9fdcea', { emissive: '#4fb6cf', emissiveIntensity: 0.35 }),
  green: paint('#4c7a3d'), leaf: paint('#3e6632', { side: THREE.DoubleSide }), block: paint('#b8432c'), red: paint('#a8402c'), brake: paint('#a81e14', { emissive: '#ff2a12', emissiveIntensity: 0.1 }),
  glass: new THREE.MeshLambertMaterial({ color: '#cfeaf2', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }) };

/** The color of an engine of each size. */
const LEVEL = Object.fromEntries(Object.entries(ENGINES).map(([kind, o]) => [kind, paint(o.paint)]));
/** What closes the engine off. name, z, y: its hinge, side: whether the engine is at the front (1) or the back (-1), far: how far it opens, long: how big it is from the hinge, at, high, wide: where the engine is, to look at. down: it stands on its hinge and folds down, then far is below zero. */
export const HOODS = {
  truck: { name: 'bonnet', z: 1.76, y: 1.44, side: 1, far: 1.1, long: 1, at: [2, 2.35, 2.65], high: 1.25, wide: 0.6 }, pickup: { name: 'bonnet', z: 1.08, y: 1.18, side: 1, far: 1.1, long: 1.1, at: [1.35, 1.7, 2.05], high: 1, wide: 0.55 },
  semi: { name: 'grille', z: 2.92, y: 0.78, side: 1, far: -2.3, long: 0.46, at: [2.86], high: 1, wide: 0.4, down: true }, tractor: { name: 'bonnet', z: 0.63, y: 1.5, side: 1, far: 0.95, long: 1.25, at: [1, 1.35, 1.7], high: 1.25, wide: 0.28 },
  forklift: { name: 'engine cover', z: -1.18, y: 0.477, side: -1, far: -2.3, long: 0.36, at: [-1.15], high: 0.66, wide: 0.2, down: true }, harvester: { name: 'engine cover', z: -1.67, y: 2.32, side: -1, far: 1.2, long: 0.8, at: [-2, -2.42], high: 2.12, wide: 0.4 },
};
HOODS.tipper = HOODS.tanker = HOODS.logtruck = HOODS.truck;
/** What a vehicle is put together with: the pieces that are there are solid, the ones still needed are ghosts. has: how many of each part there are, and mounts(i): whether hitch number i is on. */
export function bench(has, ghost) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); let real = true; const brake = root.userData.brake = C.brake.clone();      // its own, so that only its lights go on
  /** What follows belongs to this one of a kind of part. */
  const piece = (kind, i) => { nth = i; real = kind === 'hitch' && has.mounts ? has.mounts(i) : kind === 'tank' && has.tanksOff ? !has.tanksOff.includes(i) : has[kind] > i; };
  let nth = 0; root.userData.tanks = []; root.userData.tankAt = [];      // tanks: the ghosts of fuel tanks that were taken off, tankAt: where each one is: [x, y, z, how long, whether it lies across, how thick]
  /** Where a fuel tank goes: the vehicle, or a group of its own for one that was taken off. */
  const tankAt = (...at) => { root.userData.tankAt[nth] = at; return has.tanksOff?.includes(nth) ? root.userData.tanks[nth] = new THREE.Group() : body; };
  const add = (geo, mat, x, y, z, parent = body) => {
    const m = new THREE.Mesh(geo, real ? mat === C.brake ? brake : mat : ghost); m.position.set(x, y, z); m.castShadow = real && mat !== C.glass; m.receiveShadow = real; parent.add(m);
    return m;
  };
  const box = (mat, w, h, l, x, y, z, parent) => add(new THREE.BoxGeometry(w, h, l), mat, x, y, z, parent);
  /** Fleeces over the two seats, one for each wool. x: how far the seats are from the middle, y and z: the middle of their backs, w and h: how big. on: the top of the cushion and its middle, high and along. */
  const fleeces = (x, y, z, w, h, on) => { for (const [i, s] of [[0, 1], [1, -1]]) { piece('wool', i); box(C.wool, w, h, 0.16, s * x, y, z); box(C.wool, w * 0.7, 0.1, 0.2, s * x, y + h / 2, z - 0.01); box(C.wool, w, 0.06, 0.48, s * x, on.y - 0.03, on.z); } };
  /** The lower half of a cab that one can sit in: two doors, the wall behind the seats and the one to the engine, a floor and two seats. from, to: along, low, high: the doors, wide: over all, floor: its top, x: of the seats, back: { y, z, h }, on: as for the fleeces. */
  const cabin = (mat, { from, to, low, high, wide, floor, x, w, back, on }) => {
    const long = to - from, tall = high - low, mid = (from + to) / 2;
    for (const s of [-1, 1]) box(mat, 0.08, tall, long, s * (wide / 2 - 0.04), low + tall / 2, mid);
    box(mat, wide - 0.17, tall, 0.06, 0, low + tall / 2, from + 0.035); box(C.dark, wide - 0.17, high - floor, 0.04, 0, (high + floor) / 2, to - 0.03); box(C.dark, wide - 0.17, 0.05, long - 0.1, 0, floor - 0.025, mid);
    for (const s of [-1, 1]) { box(C.dark, w + 0.05, back.h, 0.12, s * x, back.y, back.z); const deep = on.y - 0.06 - floor; box(C.dark, w + 0.05, deep, 0.5, s * x, floor + deep / 2, on.z); }
  };
  /** The electric parts. dash: the first cable, along the edge of the dashboard to the driver: { y, z, wide }. runs: the others, along the frame: [x, y, from, to]. boards: where circuit boards lie on the dashboard: [x, y, z, tilt]. screen: beside the steering wheel: [x, y, z, how far it turns to the driver], on an arm of so much. */
  const electrics = ({ dash, runs = [], boards = [], screen, arm = 0.14 }) => {
    piece('cable', 0); box(C.lead, dash.wide, 0.035, 0.035, 0, dash.y, dash.z); for (const s of [-1, 1]) box(C.lead, 0.035, 0.14, 0.035, s * (dash.wide / 2 - 0.02), dash.y - 0.085, dash.z);
    runs.forEach(([x, y, from, to], i) => { piece('cable', i + 1); box(C.lead, 0.035, 0.035, to - from, x, y, (from + to) / 2); });
    boards.forEach(([x, y, z, tilt = 0], i) => { piece('circuit', i); const at = (mat, w, h, l, dx, dy, dz) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(dx, dy, dz); add(g, mat, x, y, z).rotation.x = tilt; }; at(C.board, 0.24, 0.025, 0.17, 0, 0, 0); at(C.chip, 0.08, 0.025, 0.07, 0.04, 0.022, -0.01); at(C.chip, 0.05, 0.02, 0.04, -0.07, 0.02, 0.03); at(C.hub, 0.03, 0.02, 0.05, -0.07, 0.02, -0.045); });
    if (screen) { const [x, y, z, turn] = screen; piece('screen', 0); box(C.dark, 0.035, arm, 0.035, x, y - 0.11 - arm / 2, z + 0.02); const at = (mat, w, h, l, dz) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(0, 0, dz); g.rotateX(0.18); add(g, mat, x, y, z).rotation.y = turn; }; at(C.dark, 0.36, 0.25, 0.035, 0); at(C.view, 0.31, 0.2, 0.02, -0.018); }
  };
  // A side outline of [z, y] points, given a width.
  const slab = (mat, pts, w, x = 0, parent = body) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(-z, y))), { depth: w - 0.08, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
    g.translate(0, 0, -(w - 0.08) / 2); g.rotateY(Math.PI / 2);
    return add(g, mat, x, 0, 0, parent);
  };
  const boxIn = box;
  /** A turbo: the wheel in the exhaust, the one that blows, and where that breathes in. Its pipe goes to the engine. */
  const snail = ([x, y, z, k = 1, across], front, to) => {
    const at = (geo, mat, a, b, c) => { const m = add(geo, mat, x + (across ? c * k : a * k), y + b * k, z + (across ? a * k : c * k * front), to); m.scale.setScalar(k); return m; }, round = (r, l, mat, c, n = 10) => { const g = new THREE.CylinderGeometry(r, r, l, n); across ? g.rotateZ(Math.PI / 2) : g.rotateX(Math.PI / 2); at(g, mat, 0, 0, c); }, in_ = across ? 1 : -Math.sign(x);
    round(0.1, 0.085, C.dark, -0.085); round(0.045, 0.08, C.metal, -0.01, 8); round(0.11, 0.09, C.iron, 0.07); round(0.055, 0.05, C.ochre, 0.135, 8);
    at(across ? new THREE.BoxGeometry(0.075, 0.09, 0.09) : new THREE.BoxGeometry(0.09, 0.09, 0.075), C.iron, in_ * -0.06, 0.085, 0.07); at(new THREE.BoxGeometry(0.07, 0.07, 0.07), C.dark, in_ * 0.115, -0.02, -0.085);
  };
  /** An engine in the color of its size, with its fan and the radiator in front of it. y: where it starts, z: its middle, w, h, l: its size, front: which way the fan is, grid: { y, z, w, h } of the radiator, x: how far it stands to the side, turbo: [x, y, z, how big, whether it lies across] of the turbo on it. */
  const motor = ({ x: aside = 0, y, z, w, h, l, front = 1, grid, turbo }) => {
    const was = real, mould = has.motorless ? root.userData.mould = new THREE.Group() : body; if (has.motorless) real = false;      // taken out: only its ghost, which stays apart
    const box = (mat, w, h, l, x, y, z) => boxIn(mat, w, h, l, aside + x, y, z, mould);
    box(C.dark, w * 0.8, h * 0.3, l, 0, y + h * 0.15, z); box(C.iron, w, h * 0.38, l, 0, y + h * 0.49, z); const top = LEVEL[has.motorKind ?? 'engine']; box(top, w * 0.5, h * 0.2, l * 0.92, 0, y + h * 0.78, z); if (top !== LEVEL.engine) for (const s of [-1, 1]) box(top, w * 0.1, h * 0.12, l * 0.9, s * w * 0.51, y + h * 0.5, z);
    for (let i = 0; i < 4; i++) { const at = z + l * (i - 1.5) * 0.23; box(C.trim, w * 0.16, h * 0.08, l * 0.1, 0, y + h * 0.92, at); for (const s of [-1, 1]) box(C.dark, w * 0.2, h * 0.09, l * 0.09, s * w * 0.35, y + h * 0.725, at); }
    const face = z + front * (l / 2 + 0.025), r = h * 0.36; for (const a of [0.4, 0.4 + Math.PI / 2]) box(C.metal, r * 2, r * 0.45, 0.02, 0, y + h * 0.5, face).rotation.z = a; add(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.05, 8), C.ochre, aside, y + h * 0.5, face, mould).rotation.x = Math.PI / 2; real = was; if (mould !== body) weld(mould);
    if (!has.motorless) { const on = body, to = has.turbo ? on : root.userData.snail = new THREE.Group(); if (!has.turbo) real = false; snail(turbo, front, to); real = was; if (to !== on) weld(to); }
    if (grid) { boxIn(C.dark, grid.w, grid.h, 0.05, 0, grid.y, grid.z); boxIn(C.metal, grid.w + 0.04, 0.035, 0.07, 0, grid.y + grid.h / 2 + 0.0175, grid.z); add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 8), C.block, grid.w * 0.3, grid.y + grid.h / 2 + 0.05, grid.z); }
  };
  /** The battery: a dark box with two poles. */
  const battery = (x, y, z) => { box(C.chip, 0.16, 0.13, 0.24, x, y + 0.065, z); for (const [s, mat] of [[-1, C.block], [1, C.metal]]) box(mat, 0.035, 0.03, 0.035, x, y + 0.145, z + s * 0.07); };
  /** What closes an engine off, on a hinge across the vehicle. hood: as in the model. What goes in it is given its place on the vehicle, hung() puts it on the hinge. */
  const lidOf = ({ z, y }) => { const lid = new THREE.Group(); lid.position.set(0, y, z); body.add(lid); return lid; };
  const hung = lid => { for (const m of lid.children) { m.position.y -= lid.position.y; m.position.z -= lid.position.z; } weld(lid); return lid; };
  /** The nose of a car: two sides, a front, a floor and a bonnet over it. from: where the cab starts, low, top: how high, bend, tip: [z, y] of its outline, deck: the floor, ledge: how high the insides of the mudguards reach. */
  const snout = (mat, hood, { from, low, top, bend, tip, wide, deck, ledge }) => {
    for (const s of [-1, 1]) { slab(mat, [[from, low], [from, top - 0.13], [bend[0] - 0.07, bend[1] - 0.13], [tip[0] - 0.08, tip[1] - 0.125], [tip[0], tip[1] - 0.125], [tip[0], low]], 0.1, s * (wide / 2 - 0.05)); box(C.dark, 0.12, ledge - deck, tip[0] - from - 0.1, s * (wide / 2 - 0.16), (ledge + deck) / 2, (tip[0] + from) / 2); }
    box(mat, wide - 0.2, tip[1] - low - 0.045, 0.08, 0, (tip[1] - 0.085 + low - 0.04) / 2, tip[0]); box(C.dark, wide - 0.2, 0.04, tip[0] - from - 0.04, 0, deck - 0.02, (tip[0] + from) / 2);
    const lid = lidOf(hood); slab(mat, [[from + 0.04, top - 0.04], [from + 0.04, top], bend, tip, [tip[0] - 0.02, tip[1] - 0.04], [bend[0] - 0.04, bend[1] - 0.05]], wide, 0, lid); return lid;
  };
  /** A steering wheel in front of the driver, its top leaning away from them, on a column that goes down into the dashboard. long: how far. */
  const steering = (x, y, z, long) => {
    const tilt = 0.5, wheel = new THREE.Group(); wheel.position.set(x, y, z); wheel.rotation.x = tilt; body.add(wheel);
    add(new THREE.TorusGeometry(0.17, 0.02, 6, 18), C.dark, 0, 0, 0, wheel); add(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), C.metal, 0, 0, -0.005, wheel).rotation.x = Math.PI / 2;
    for (const a of [0, Math.PI, -Math.PI / 2]) { const spoke = box(C.dark, 0.14, 0.035, 0.018, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0, wheel); spoke.rotation.z = a; }
    const column = add(new THREE.CylinderGeometry(0.028, 0.035, long, 8), C.dark, x, y - Math.sin(tilt) * long / 2, z + Math.cos(tilt) * long / 2); column.rotation.x = Math.PI / 2 + tilt;
    weld(wheel); return wheel;
  };
  /** The tailgate: boards on a hinge at the end of the floor. at: { z, y, long, wide } as in the model, boards: how high each one is above the hinge, tall: how high they are. */
  const tailgate = ({ z, y, long, wide }, boards, tall) => {
    const gate = new THREE.Group(); gate.position.set(0, y, z); body.add(gate);
    for (const h of boards) box(C.plank, wide, tall, 0.05, 0, h, 0, gate); for (const s of [-1, 1]) box(C.dark, 0.07, long, 0.03, s * wide * 0.36, long / 2, -0.035, gate);
    weld(gate); return gate;
  };
  /** The tub of a tipper, on a hinge at its back end: high steel sides, a front and a floor, and a tailgate that hangs from its top. at: { z, y, long, wide, tall } as in the model, first: the number of its first panel, which of its panels are for what follows from how long it is. few: one panel does for the whole floor and the tailgate. */
  const tub = ({ z, y, long, wide, tall, few }, first, mat) => {
    const all = new THREE.Group(), gate = new THREE.Group(), n = long > 5 ? 2 : 1, part = long / n; all.position.set(0, y, z); body.add(all); let i = first;
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
      piece('panel', i++); box(mat, 0.07, tall, part - 0.02, s * (wide - 0.035), tall / 2, part * (k + 0.5), all); box(C.trim, 0.13, 0.08, part - 0.02, s * (wide - 0.02), tall, part * (k + 0.5), all);
      const ribs = Math.round(part / 0.85); for (let r = 0; r < ribs; r++) box(C.dark, 0.05, tall - 0.06, 0.09, s * (wide + 0.02), tall / 2, part * k + part * (r + 0.5) / ribs, all);
    }
    piece('panel', i++); box(mat, wide * 2 - 0.1, tall + 0.12, 0.07, 0, tall / 2 + 0.06, long - 0.035, all); box(C.trim, wide * 2 - 0.02, 0.08, 0.13, 0, tall + 0.12, long - 0.035, all);
    for (let k = 0; k < n; k++) { piece('panel', few ? i : i++); box(C.dark, wide * 2 - 0.08, 0.06, part - 0.02, 0, 0.02, part * (k + 0.5), all); for (const s of [-1, 1]) box(C.metal, 0.12, 0.1, part - 0.02, s * 0.5, -0.05, part * (k + 0.5), all); }
    if (n > 1 && !few) piece('panel', i++); gate.position.set(0, tall, 0); all.add(gate); box(mat, wide * 2 - 0.16, tall - 0.04, 0.06, 0, -tall / 2, 0, gate); for (const s of [-1, 0, 1]) box(C.dark, 0.08, tall - 0.1, 0.04, s * wide * 0.7, -tall / 2, -0.04, gate); box(C.dark, wide * 2 - 0.1, 0.07, 0.07, 0, 0, 0, gate);
    const ram = add(new THREE.CylinderGeometry(0.075, 0.095, 1, 8), C.metal, 0, 0, 0); ram.visible = false; weld(gate); weld(all, gate); all.gate = gate; all.ram = ram; return all;
  };
  /** The long tank of a tanker, on saddles, with a ladder at the back, right of the middle, a walkway and hatches on top and a tap on both sides. at: { z, y, long, wide, tall, tap } as in the model: its back end, its lowest point, its size, where along it the taps are and how far below it. first: the number of its first panel, n: how many of them its hull is. Its two ends and what is on top are the next two. */
  const vessel = ({ z, y, long, wide, tall, tap, drop, saddles }, first, n, band) => {
    const each = long / n, h = tall / 2, mid = y + h, drum = (w, t, l, at, mat) => { const g = new THREE.CylinderGeometry(1, 1, l, 18); g.rotateX(Math.PI / 2); g.scale(w, t, 1); return add(g, mat, 0, mid, at); };
    for (let k = 0; k < n; k++) { piece('panel', first + k); drum(wide, h, each - 0.02, z + each * (k + 0.5), C.trim); drum(wide + 0.018, h + 0.018, 0.09, z + each * (k + 0.5), band); }
    piece('panel', first + n); for (const s of [-1, 1]) { const g = new THREE.SphereGeometry(1, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(s * Math.PI / 2); g.scale(wide - 0.012, h - 0.012, 0.2); add(g, band, 0, mid, s > 0 ? z + long - 0.012 : z + 0.012); }
    for (const s of saddles) box(C.dark, 1.1, 0.2, 0.14, 0, y + 0.02, s);
    for (const s of [-1, 1]) { const t = y - drop; box(C.metal, 0.5, 0.09, 0.09, s * 0.62, t, tap); box(C.metal, 0.12, drop + 0.13, 0.12, s * 0.42, y + 0.06 - drop / 2, tap); add(new THREE.CylinderGeometry(0.075, 0.075, 0.13, 8), C.ochre, s * 0.9, t, tap).rotation.z = Math.PI / 2; const w = add(new THREE.TorusGeometry(0.075, 0.018, 5, 10), C.block, s * 0.72, t + 0.11, tap); w.rotation.x = Math.PI / 2; box(C.dark, 0.03, 0.1, 0.03, s * 0.72, t + 0.07, tap); }
    piece('panel', first + n + 1); box(C.dark, 0.42, 0.05, long - 0.3, 0, y + tall + 0.02, z + long / 2);
    const lids = Math.max(1, Math.round(long / 2.6)); for (let k = 0; k < lids; k++) { add(new THREE.CylinderGeometry(0.19, 0.21, 0.13, 10), C.metal, 0, y + tall + 0.09, z + long * (k + 0.5) / lids); add(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8), C.block, 0, y + tall + 0.175, z + long * (k + 0.5) / lids); }
    const rung = -wide * 0.33; for (const s of [-1, 1]) box(C.metal, 0.035, tall + 0.05, 0.035, rung + s * 0.17, y + h + 0.02, z - 0.235); for (let k = 0; k < 4; k++) box(C.metal, 0.31, 0.03, 0.03, rung, y + 0.14 + k * (tall - 0.12) / 4, z - 0.235);
  };
  /** Where logs lie: steel bunks across the frame, with a stake at both ends of each. at: along, two for every length of logs, y: how high the logs lie, tall: the stakes. first: the number of the first beam, each one makes two bunks. front: where the board before the logs is. */
  const bunks = (at, y, tall, first, mat, front) => {
    at.forEach((z, i) => { piece('beam', first + (i >> 1)); box(C.dark, 2.14, 0.16, 0.14, 0, y - 0.08, z); for (const s of [-1, 1]) { box(mat, 0.07, tall, 0.12, s * 1.036, y + tall / 2, z); box(C.trim, 0.075, 0.12, 0.125, s * 1.036, y + tall - 0.12, z); box(C.dark, 0.1, 0.22, 0.2, s * 1.045, y + 0.02, z); } });
    piece('beam', first); for (const s of [-1, 1]) box(C.dark, 0.09, tall - 0.1, 0.07, s * 0.72, y + tall / 2 - 0.12, front); for (let k = 0; k < 5; k++) box(k % 2 ? C.dark : mat, 1.7, 0.09, 0.05, 0, y + 0.2 + k * (tall - 0.4) / 4, front);
  };
  /** A fuel tank along the frame, with its straps and its cap. */
  const fuel = (x, y, z, thick, length) => {
    const { size, bands } = TANKS[has.fitted?.[nth] ?? 'tank'], r = thick * size[0], long = length * size[1], on = tankAt(x, y, z, long, false, r); add(new THREE.CylinderGeometry(r, r, long, 10), C.metal, x, y, z, on).rotation.x = Math.PI / 2; for (const d of bands) add(new THREE.CylinderGeometry(r + 0.012, r + 0.012, 0.05, 10), C.dark, x, y, z + d * long, on).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 8), C.block, x + Math.sign(x) * r * 0.75, y + r * 0.75, z, on).rotation.z = -Math.sign(x) * Math.PI / 4;
  };
  /** A panel that comes off is a group of its own. */
  return { root, body, piece, add, box, slab, steering, tailgate, tub, vessel, bunks, fuel, fleeces, cabin, electrics, motor, battery, lidOf, hung, snout, tankAt };
}

export const buildTipper = (has, ghost) => buildTruck(has, ghost, true), buildTanker = (has, ghost) => buildTruck(has, ghost, true, true), buildLogTruck = (has, ghost) => buildTruck(has, ghost, false, false, true);
/** tips: with the short back of the tipper, holds: with a long tank there in place of the tub, logs: with stakes in place of the floor. */
export function buildTruck(has, ghost, tips = false, holds = false, logs = false) {
  const { root, body, piece, add, box, slab, steering, tub: tubOf, vessel, bunks, fuel, fleeces, cabin, electrics, motor, battery, hung, snout } = bench(has, ghost);
  const more = tips ? 0 : LONGER, back = tips ? REAR : BACK;
  // The frame, out of four beams
  for (let i = 0; i < 4; i++) { piece('beam', i); box(C.dark, 0.14, 0.18, i < 2 ? 2.6 + more : 2.6, (i & 1 ? 1 : -1) * 0.42, 0.62, i < 2 ? -1.35 - more / 2 : 1.25); }
  piece('hitch', 0); box(C.dark, 0.16, 0.1, 0.5, 0, 0.52, -2.78 - more); add(new THREE.SphereGeometry(0.07, 8, 6), C.metal, 0, 0.6, HITCH - more);   // tow ball
  piece('beam', 3); box(C.dark, 0.72, 0.1, 0.12, 0, 0.62, 2.45);
  piece('tank', 0); fuel(-0.69, 0.55, -0.45, 0.18, 0.78);

  // The engine, with the grille and the exhaust stack
  piece('engine', 0);
  motor({ y: 0.76, z: 2.14, w: 0.56, h: 0.43, l: 0.64, grid: { y: 0.93, z: 2.6, w: 0.9, h: 0.3 }, turbo: [0.47, 0.95, 2.28] }); battery(-0.5, 0.755, 1.95); add(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 10), C.trim, 0.5, 0.855, 1.95);
  for (let i = 0; i < 4; i++) box(C.dark, 0.78, 0.05, 0.04, 0, 0.76 + i * 0.082, 2.79);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.62, 6), C.metal, -0.76, 1.95, 0.42);

  // Four panels: the bonnet, the lower half of the cab, its sides with the windows, and the roof
  const guard = new THREE.CylinderGeometry(0.53, 0.53, 0.36, 10, 1, true, 0, Math.PI); guard.rotateZ(Math.PI / 2);
  piece('panel', 0);
  const lid = hung(snout(C.body, HOODS.truck, { from: 1.74, low: 0.66, top: 1.42, bend: [2.62, 1.3], tip: [2.74, 1.14], wide: 1.76, deck: 0.755, ledge: 1.03 }));
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12), C.trim, s * 0.62, 0.92, 2.79).rotation.x = Math.PI / 2;
    add(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 12), C.lamp, s * 0.62, 0.92, 2.8).rotation.x = Math.PI / 2;
    add(guard, C.guard, s * 0.86, 0.46, FRONT);
  }
  box(C.metal, 1.96, 0.18, 0.14, 0, 0.58, 2.86); box(C.trim, 0.46, 0.13, 0.02, 0, 0.59, 2.94);
  piece('panel', 1);
  cabin(C.body, { from: 0.48, to: 1.74, low: 0.6, high: 1.45, wide: 1.77, floor: 0.75, x: 0.42, w: 0.5, back: { y: 1.46, z: 0.68, h: 1 }, on: { y: 1, z: 1 } });
  for (const s of [-1, 1]) {
    box(C.trim, 0.03, 0.05, 0.16, s * 0.9, 1.26, 0.78);                       // door handle
    box(C.dark, 0.015, 0.7, 0.02, s * 0.885, 1.06, 0.66); box(C.dark, 0.015, 0.7, 0.02, s * 0.885, 1.06, 1.6);
    box(C.dark, 0.24, 0.06, 0.95, s * 0.93, 0.6, 1.02);                        // step
  }
  box(C.dark, 1.6, 0.2, 0.3, 0, 1.46, 1.55); const wheel = steering(0.42, 1.6, 1.34, 0.32);      // the dashboard, with the steering wheel
  fleeces(0.42, 1.51, 0.74, 0.5, 0.86, { y: 1, z: 1 });
  electrics({ dash: { y: 1.43, z: 1.385, wide: 1.5 }, runs: [[0.507, 0.66, back - 0.2, 1.7]], boards: [[-0.4, 1.575, 1.54]] });
  piece('panel', 2);
  for (const s of [-1, 1]) {
    box(C.body, 0.08, 0.8, 0.1, s * 0.82, 1.84, 0.55);
    box(C.body, 0.07, 0.82, 0.07, s * 0.82, 1.83, 1.66).rotation.x = -0.27;
    add(new THREE.PlaneGeometry(1.0, 0.72), C.glass, s * 0.82, 1.83, 1.08).rotation.y = Math.PI / 2;
    box(C.dark, 0.22, 0.03, 0.03, s * 0.96, 1.62, 1.74); box(C.dark, 0.05, 0.3, 0.17, s * 1.08, 1.68, 1.74);  // mirror
  }
  piece('panel', 3);
  add(new THREE.PlaneGeometry(1.56, 0.8), C.glass, 0, 1.83, 1.67).rotation.x = -0.27;
  slab(C.trim, [[0.44, 2.2], [0.5, 2.32], [1.5, 2.32], [1.68, 2.2]], 1.84);

  // Cargo bed: a flatbed. Six planks are the floor, the last one the boards behind the cab.
  let tub = null; if (tips) { if (holds) vessel(MODELS.tanker.vessel, 4, 2, C.body); else tub = tubOf(MODELS.tipper.tub, 4, C.ochre); piece('beam', 0); for (const s of [-1, 1]) box(C.brake, 0.2, 0.11, 0.05, s * 0.72, 0.7, -2.66); } else if (logs) {
    bunks([-3.24, -2, -1.24, 0], DRIVE.bedHeight, STAKE, 4, C.body, 0.44); for (const [i, z] of [-3.24, -2, -1.24, 0].entries()) { piece('beam', 4 + (i >> 1)); for (const s of [-1, 1]) box(C.dark, 0.12, 0.14, 0.12, s * 0.42, 0.765, z); }
    piece('beam', 0); box(C.dark, 1.7, 0.1, 0.06, 0, 0.72, -3.63); for (const s of [-1, 1]) box(C.brake, 0.2, 0.11, 0.05, s * 0.72, 0.72, -3.67); } else {
  for (let i = 0; i < 6; i++) { piece('plank', i); box(i % 2 ? C.wood : C.plank, 0.33, 0.09, 4, -0.8333 + i * 0.3333, DRIVE.bedHeight - 0.045, -1.62); }
  piece('plank', 0); box(C.dark, 1.96, 0.1, 3.96, 0, 0.85, -1.62); for (const s of [-1, 1]) box(C.brake, 0.2, 0.11, 0.05, s * 0.72, 0.76, -3.66);
  piece('plank', 6);
  for (const y of [1.14, 1.36]) box(C.plank, 1.9, 0.15, 0.05, 0, y, 0.41); }

  const wheels = [], tyre = new THREE.CylinderGeometry(TYRE, TYRE, 0.28, 14), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8);
  tyre.rotateZ(Math.PI / 2); hub.rotateZ(Math.PI / 2);
  [[1, FRONT], [-1, FRONT], [1, back], [-1, back]].forEach(([s, z], i) => {
    const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(s * 0.86, TYRE, z); steer.add(spin); root.add(steer); piece('wheel', i);
    add(tyre, C.tyre, 0, 0, 0, spin); add(hub, C.hub, 0, 0, 0, spin); box(C.dark, 0.31, 0.07, 0.26, 0, 0, 0, spin);
    wheels.push({ steer, spin, front: z === FRONT });
  });
  weld(body, wheel, lid, ...(tub ? [tub, tub.ram] : []));
  return { root, body, wheels, wheel, tub, lid };
}
/** The pickup: smaller and lower than the truck, with a short bed between steel sides, which stay on. */
export function buildPickup(has, ghost) {
  const { root, body, piece, add, box, slab, steering, tailgate, fuel, fleeces, cabin, electrics, motor, battery, hung, snout } = bench(has, ghost), { rear, base, hitches, gate: at, top } = MODELS.pickup, front = rear + base, floor = top.high;
  // Two beams are the frame, with the tow ball and the bumpers
  for (const [i, s] of [[0, 1], [1, -1]]) { piece('beam', i); box(C.dark, 0.12, 0.16, 4.4, s * 0.4, 0.52, -0.15); }
  piece('beam', 0); box(C.metal, 1.6, 0.14, 0.12, 0, 0.55, -2.54); piece('hitch', 0); box(C.dark, 0.14, 0.09, 0.3, 0, 0.51, -2.56); add(new THREE.SphereGeometry(0.07, 8, 6), C.metal, 0, 0.6, hitches.trailer.at);
  piece('beam', 1); box(C.metal, 1.7, 0.16, 0.12, 0, 0.54, 2.28); box(C.trim, 0.42, 0.12, 0.02, 0, 0.55, 2.35);
  piece('tank', 0); fuel(-0.68, 0.56, -0.7, 0.19, 0.56);      // it shows on the outside, under the bed

  piece('engine', 0); motor({ y: 0.65, z: 1.47, w: 0.5, h: 0.34, l: 0.6, grid: { y: 0.77, z: 2, w: 0.76, h: 0.2 }, turbo: [0.4, 0.83, 1.6] }); battery(-0.42, 0.645, 1.3); for (let i = 0; i < 3; i++) box(C.dark, 0.72, 0.045, 0.04, 0, 0.67 + i * 0.075, 2.225);
  const pipe = add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), C.metal, 0.56, 0.44, -2.35); pipe.rotation.x = Math.PI / 2;

  // Three panels: the bonnet with the front mudguards, the cab, and the sides of the bed with the rear mudguards
  const guard = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 10, 1, true, 0, Math.PI); guard.rotateZ(Math.PI / 2);
  piece('panel', 0);
  const lid = snout(C.ochre, HOODS.pickup, { from: 1.06, low: 0.5, top: 1.16, bend: [2.08, 1.06], tip: [2.19, 0.94], wide: 1.56, deck: 0.645, ledge: 0.965 }); hung(lid);
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 12), C.trim, s * 0.56, 0.75, 2.22).rotation.x = Math.PI / 2; add(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 12), C.lamp, s * 0.56, 0.75, 2.23).rotation.x = Math.PI / 2;
    add(guard, C.sill, s * 0.77, 0.45, front);
  }
  piece('panel', 1);
  cabin(C.ochre, { from: -0.38, to: 1.06, low: 0.42, high: 1.19, wide: 1.57, floor: 0.62, x: 0.36, w: 0.45, back: { y: 1.2, z: -0.08, h: 0.95 }, on: { y: 0.75, z: 0.24 } });
  for (const s of [-1, 1]) {
    box(C.trim, 0.03, 0.045, 0.15, s * 0.8, 1.03, 0.08);      // door handle
    for (const z of [-0.06, 0.94]) box(C.dark, 0.015, 0.6, 0.02, s * 0.785, 0.84, z);
    box(C.dark, 0.16, 0.05, 1.1, s * 0.82, 0.45, 0.42);
    box(C.ochre, 0.08, 0.76, 0.12, s * 0.73, 1.54, -0.27); box(C.ochre, 0.06, 0.8, 0.07, s * 0.73, 1.52, 0.94).rotation.x = -0.32;
    add(new THREE.PlaneGeometry(1.1, 0.7), C.glass, s * 0.73, 1.52, 0.33).rotation.y = Math.PI / 2;
    box(C.dark, 0.16, 0.03, 0.03, s * 0.84, 1.3, 1.0); box(C.dark, 0.05, 0.18, 0.2, s * 0.94, 1.34, 1.0);      // mirror
  }
  box(C.dark, 1.4, 0.18, 0.28, 0, 1.2, 0.88); const wheel = steering(0.36, 1.36, 0.63, 0.32);
  add(new THREE.PlaneGeometry(1.4, 0.76), C.glass, 0, 1.54, 0.96).rotation.x = -0.32; add(new THREE.PlaneGeometry(1.36, 0.62), C.glass, 0, 1.54, -0.31);
  slab(C.trim, [[-0.38, 1.9], [-0.32, 2.02], [0.68, 2.02], [0.86, 1.9]], 1.58);
  fleeces(0.36, 1.23, -0.01, 0.45, 0.86, { y: 0.75, z: 0.24 }); electrics({ dash: { y: 1.2, z: 0.725, wide: 1.3 } });
  piece('panel', 2);
  for (const s of [-1, 1]) {
    if (s > 0) box(C.ochre, 0.07, 0.78, 0.38, s * 0.82, 0.87, -0.6); else { box(C.ochre, 0.07, 0.46, 0.38, s * 0.82, 1.03, -0.6); box(C.dark, 0.04, 0.34, 0.56, s * 0.47, 0.6, -0.7); } box(C.ochre, 0.07, 0.78, 0.36, s * 0.82, 0.87, -2.31); box(C.ochre, 0.07, 0.42, 1.35, s * 0.82, 1.05, -1.46);
    box(C.trim, 0.1, 0.04, 2.1, s * 0.82, 1.275, -1.46); add(guard, C.sill, s * 0.77, 0.45, rear); box(C.brake, 0.12, 0.22, 0.05, s * 0.8, 0.98, -2.5);
  }
  box(C.ochre, 1.58, 0.42, 0.06, 0, 1.05, -0.42);

  // Four planks are the floor of the bed. The last one is also the tailgate.
  for (let i = 0; i < 4; i++) { piece('plank', i); box(i % 2 ? C.wood : C.plank, 0.38, 0.07, 2.06, (i - 1.5) * 0.392, floor - 0.035, -1.46); }
  piece('plank', 0); box(C.dark, 1.5, 0.08, 2, 0, floor - 0.12, -1.46); piece('plank', 3); const gate = tailgate(at, [0.11, 0.29], 0.16);

  const wheels = [], tyre = new THREE.CylinderGeometry(TYRE, TYRE, 0.24, 14), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 8); tyre.rotateZ(Math.PI / 2); hub.rotateZ(Math.PI / 2);
  [[1, front], [-1, front], [1, rear], [-1, rear]].forEach(([s, z], i) => {
    const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(s * 0.77, TYRE, z); steer.add(spin); root.add(steer); piece('wheel', i);
    add(tyre, C.tyre, 0, 0, 0, spin); add(hub, C.hub, 0, 0, 0, spin); box(C.dark, 0.27, 0.07, 0.26, 0, 0, 0, spin); wheels.push({ steer, spin, front: z === front });
  });
  weld(body, wheel, gate, lid);
  return { root, body, wheels, wheel, gate, lid };
}
/** The semi-truck: the cab stands over the front wheels, and behind it is the plate that a semi-trailer rests on. At the very back is a tow ball. */
export function buildSemi(has, ghost) {
  const { root, body, piece, add, box, slab, steering, fuel, fleeces, electrics, motor, battery, lidOf, hung } = bench(has, ghost), { rear, base, hitches } = MODELS.semi, hitch = hitches.semi.at, front = rear + base;
  // The frame out of six beams, with the plate and the bumper
  for (let i = 0; i < 4; i++) { piece('beam', i); box(C.dark, 0.14, 0.18, 2.5, (i & 1 ? 1 : -1) * 0.38, 0.62, i < 2 ? -0.95 : 1.5); }
  piece('beam', 4); box(C.dark, 0.7, 0.1, 0.3, 0, 0.75, hitch); box(C.dark, 0.9, 0.1, 0.1, 0, 0.62, -2.14);
  piece('hitch', 0); box(C.metal, 0.85, 0.05, 0.42, 0, 0.82, hitch + 0.2); for (const s of [-1, 1]) box(C.metal, 0.3, 0.05, 0.5, s * 0.27, 0.82, hitch - 0.22);
  piece('hitch', 1);
  box(C.dark, 0.16, 0.1, 0.4, 0, 0.52, -2.26); add(new THREE.SphereGeometry(0.07, 8, 6), C.metal, 0, 0.6, hitches.trailer.at);      // tow ball for the smaller trailer
  piece('beam', 5); box(C.dark, 0.72, 0.12, 0.12, 0, 0.58, 0.4); box(C.metal, 1.94, 0.2, 0.16, 0, 0.54, 2.84); box(C.trim, 0.46, 0.13, 0.02, 0, 0.54, 2.93);

  // The engine under the cab, with two exhaust stacks behind it. Its front shows behind the grille.
  piece('engine', 0); motor({ y: 0.77, z: 2.6, w: 0.62, h: 0.42, l: 0.24, turbo: [0.455, 1.07, 2.6, 0.85] }); battery(-0.44, 0.775, 2.6); add(new THREE.CylinderGeometry(0.075, 0.075, 0.16, 10), C.trim, 0.44, 0.855, 2.62); box(C.iron, 0.6, 0.32, 1.1, 0, 0.7, 1.5); box(C.metal, 0.46, 0.1, 1, 0, 0.64, 0.75);
  for (const s of [-1, 1]) { add(new THREE.CylinderGeometry(0.045, 0.045, 1.6, 8), C.metal, s * 0.84, 1.62, 0.82); box(C.dark, 0.14, 0.5, 0.14, s * 0.84, 1.2, 0.82); }

  // Eight panels: the front, the two doors, the back with the floor and the seats, the windows, the windscreen, the roof, and the mudguards
  piece('panel', 0); for (const s of [-1, 1]) { box(C.red, 0.39, 0.84, 0.1, s * 0.765, 1.03, 2.82); box(C.dark, 0.03, 0.48, 0.4, s * 0.585, 1.01, 2.57); } box(C.red, 1.14, 0.2, 0.1, 0, 1.35, 2.82); box(C.red, 1.14, 0.16, 0.1, 0, 0.69, 2.82); box(C.dark, 1.2, 0.5, 0.03, 0, 1.01, 2.42); box(C.dark, 1.14, 0.03, 0.4, 0, 0.755, 2.57);
  const lid = lidOf(HOODS.semi); box(C.red, 1.12, 0.46, 0.05, 0, 1.01, 2.835, lid); box(C.dark, 1.1, 0.44, 0.03, 0, 1.0, 2.88, lid); for (let i = 0; i < 4; i++) box(C.trim, 1.04, 0.035, 0.03, 0, 0.84 + i * 0.11, 2.9, lid); hung(lid);
  for (const s of [-1, 1]) { box(C.trim, 0.28, 0.2, 0.04, s * 0.76, 0.79, 2.88); box(C.lamp, 0.21, 0.13, 0.04, s * 0.76, 0.79, 2.9); box(C.red, 0.08, 0.26, 0.32, s * 0.92, 0.74, 2.62); }
  box(C.dark, 1.76, 0.2, 0.34, 0, 1.3, 2.6);
  for (const [i, s] of [[1, 1], [2, -1]]) {
    piece('panel', i); box(C.red, 0.08, 0.6, 1.86, s * 0.92, 1.15, 1.86); box(C.trim, 0.03, 0.05, 0.16, s * 0.97, 1.3, 1.35);
    box(C.dark, 0.015, 0.56, 0.02, s * 0.965, 1.16, 1.22); box(C.dark, 0.015, 0.56, 0.02, s * 0.965, 1.16, 2.42); box(C.dark, 0.18, 0.06, 0.5, s * 0.9, 0.58, 1.12);
  }
  piece('panel', 3); box(C.red, 1.92, 1.5, 0.08, 0, 1.47, 0.96); box(C.dark, 1.78, 0.05, 1.42, 0, 0.89, 1.69); for (const s of [-1, 1]) box(C.dark, 0.28, 0.05, 0.43, s * 0.75, 0.89, 2.555);
  for (const s of [-1, 1]) { box(C.dark, 0.56, 0.98, 0.12, s * 0.42, 1.48, 1.37); box(C.dark, 0.56, 0.1, 0.5, s * 0.42, 0.965, 1.66); }
  const wheel = steering(0.42, 1.58, 2.04, 0.5);
  fleeces(0.42, 1.51, 1.43, 0.47, 0.86, { y: 1.06, z: 1.66 });
  electrics({ dash: { y: 1.31, z: 2.415, wide: 1.6 }, runs: [[0.467, 0.66, -2.1, 0.9], [-0.467, 0.66, -2.1, 0.9]], boards: [[-0.36, 1.415, 2.58], [-0.66, 1.415, 2.58]], screen: [0, 1.6, 2.44, -0.35], arm: 0.1 });
  piece('panel', 4);
  for (const s of [-1, 1]) {
    box(C.red, 0.08, 0.78, 0.36, s * 0.92, 1.82, 1.1); box(C.red, 0.08, 0.78, 0.09, s * 0.92, 1.82, 2.8);
    add(new THREE.PlaneGeometry(1.5, 0.76), C.glass, s * 0.92, 1.82, 2.02).rotation.y = Math.PI / 2;
    box(C.dark, 0.2, 0.03, 0.03, s * 1.04, 1.98, 2.84); box(C.dark, 0.05, 0.38, 0.17, s * 1.13, 1.78, 2.84);      // mirror
  }
  piece('panel', 5); add(new THREE.PlaneGeometry(1.78, 0.76), C.glass, 0, 1.82, 2.84); box(C.dark, 1.84, 0.09, 0.2, 0, 2.22, 2.91);
  piece('panel', 6); slab(C.trim, [[0.94, 2.2], [0.94, 2.48], [1.15, 2.53], [2.3, 2.35], [2.84, 2.28], [2.84, 2.2]], 1.9);
  for (const [i, s] of [[0, -1], [1, 1]]) { piece('tank', i); fuel(s * 0.7, 0.54, 0.12, 0.22, 0.85); }
  piece('panel', 7);
  for (const s of [-1, 1]) {
    box(C.dark, 0.44, 0.05, 0.36, s * 0.75, 0.82, rear + 0.54).rotation.x = 0.9; box(C.dark, 0.44, 0.34, 0.03, s * 0.75, 0.54, -2.12); box(C.brake, 0.2, 0.1, 0.05, s * 0.64, 0.68, -2.16);
  }

  const wheels = [], hub = new THREE.CylinderGeometry(0.2, 0.2, 0.02, 8), thin = new THREE.CylinderGeometry(TYRE, TYRE, 0.2, 14), wide = new THREE.CylinderGeometry(TYRE, TYRE, 0.28, 14); for (const g of [hub, thin, wide]) g.rotateZ(Math.PI / 2);
  [[1, 0.82, front], [-1, 0.82, front], [1, 0.86, rear], [-1, 0.86, rear], [1, 0.63, rear], [-1, 0.63, rear]].forEach(([s, x, z], i) => {
    const steer = new THREE.Group(), spin = new THREE.Group(); steer.position.set(s * x, TYRE, z); steer.add(spin); root.add(steer); piece('wheel', i);
    add(i < 2 ? wide : thin, C.tyre, 0, 0, 0, spin); if (i < 4) { add(hub, C.hub, s * (i < 2 ? 0.15 : 0.11), 0, 0, spin); box(C.dark, 0.03, 0.07, 0.26, s * (i < 2 ? 0.16 : 0.12), 0, 0, spin); }
    wheels.push({ steer, spin, front: z === front });
  });
  weld(body, wheel, lid);
  return { root, body, wheels, wheel, lid };
}
/** Joins what has the same colour and does not move by itself, which is a lot quicker to draw. */
export function weld(body, ...but) {
  const sets = new Map(); for (const m of body.children) if (!but.includes(m)) sets.set(m.material, [...(sets.get(m.material) ?? []), m]);
  const all = [...sets.values()].flat().filter(m => !m.material.transparent), shapes = new Map(clear(all.map(m => { m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); }), all.map(m => m.material.uuid)).map((g, i) => [all[i], g]));
  for (const [mat, list] of sets) {
    const g = join(list.map(m => { if (shapes.has(m)) return shapes.get(m); m.updateMatrix(); return m.geometry.clone().applyMatrix4(m.matrix); })), one = new THREE.Mesh(g, mat); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; body.remove(...list); body.add(one);
  }
  fuse(body, but, true);
}

/** The trucks there are. parts: what one is made of. rear, base: where the rear axle is, and how far the front one is ahead of it. hitches: for each kind of trailer it can pull, at: where that hooks on, touch: the bend at which its corner meets the truck, and nth: which of its hitches that is, the first one if left out.
 *  hull, r: circles that stand in for the truck when it hits things. mid, hw, hl: its outline. boxes: what the player bumps into or stands on, besides the bed. seat: where the driver is. cab, door: points to get in at.
 *  aim: where along it can be looked at, the bed and the whole truck, and how high each. fast: its top speed, when not the usual one.
 *  out: where the driver can get out. zoom, high: how much further back and how high the camera is. top: what its bed is like for tops.js, rim: how high its rails are. rack: how tool racks hang on it.
 *  litres: how much fuel is in a new one, with tanks of the middle size. lock: how far its wheels turn, steady: how much less when it is fast. fork: it is a forklift. Its base is below 0, because the wheels at the back steer.
 *  vessel: the long tank of a tanker, see bench. most: how much it holds, in tens of litres.
 *  tub: the tub of a tipper: z, y: its hinge, long, wide: its size, wide only half of it, tall: its sides, steep: how far it goes up.
 *  gate: the tailgate, for one with sides around its bed. Without it the bed is a flatbed. board: it has boards at the front of that, which hold the player. */
export const MODELS = {
  truck: { name: 'truck', litres: 100, parts: TRUCK, build: buildTruck, rear: BACK, base: FRONT - BACK, tyre: TYRE, hitches: { trailer: { at: HITCH - LONGER, touch: 1.21 }, dolly: { at: HITCH - LONGER, touch: 2 } }, shell: [{ mid: -LONGER / 2, hw: 0.97, hl: 2.8 + LONGER / 2, low: 0.57, high: 2.4 }], accel: 5.5, hull: [-2.7, -1.55, -0.4, 0.75, 1.9], r: 1.0, mid: -LONGER / 2, hw: 0.95, hl: 2.8 + LONGER / 2,
    boxes: [{ z: 1.04, hl: 0.66, hw: 0.9, top: 2.32 }, { z: 2.27, hl: 0.6, hw: 0.9, top: 1.36 }], seat: [0.42, 0.24, 0.98], legs: [-1.6, 0.9], cab: [0.7, 1.4, 2.2], door: 0.9, out: [[1.45, 1.05], [-1.45, 1.05], [1.45, -1.2], [-1.45, -1.2], [0, -4.15], [0, 3.4]], zoom: 0, high: 1.9, rack: 'truck',
    top: { name: 'truck', wide: 1, long: 2, mid: -1.62, high: DRIVE.bedHeight, base: DRIVE.bedHeight, room: 126, logs: 6, planks: 4, miss: 0.4, ends: [-1, 1], flat: true }, bed: { hw: 1, hl: 2, rim: 1.43 }, board: true },
  tipper: { name: 'tipper', litres: 100, parts: TIPPER, build: buildTipper, rear: REAR, base: DRIVE.wheelbase, tyre: TYRE, hitches: { trailer: { at: HITCH, touch: 1.21 }, dolly: { at: HITCH, touch: 2 } }, shell: [{ mid: 0, hw: 0.97, hl: 2.8, low: 0.57, high: 2.4 }], accel: 5, hull: [-1.85, -0.6, 0.65, 1.9], r: 1.0, mid: 0, hw: 0.97, hl: 2.8,
    boxes: [{ z: 1.04, hl: 0.66, hw: 0.9, top: 2.32 }, { z: 2.27, hl: 0.6, hw: 0.9, top: 1.36 }, { z: -1.2, hl: 1.56, hw: 0.97, top: 2.05 }], seat: [0.42, 0.24, 0.98], legs: [-1.6, 0.9], cab: [0.7, 1.4, 2.2], door: 0.9, out: [[1.45, 1.05], [-1.45, 1.05], [1.45, -1.2], [-1.45, -1.2], [0, -3.3], [0, 3.4]], zoom: 0, high: 1.9, rack: 'tipper', aim: [[-2.5, -1.7, -0.9, -0.1], 1.5, [-2.3, -1.2, 0, 1, 2], 1.3],
    top: { name: 'tipper', wide: 0.86, long: 1.48, mid: -1.2, high: 0.96, base: 0.96, room: 500, bulk: 0.95 }, bed: null, tub: { z: -2.76, y: 0.96, long: 3.1, wide: 0.97, tall: 1.05, steep: 0.85 } },
  tanker: { name: 'tanker truck', litres: 100, parts: TANKER, build: buildTanker, rear: REAR, base: DRIVE.wheelbase, tyre: TYRE, hitches: { trailer: { at: HITCH, touch: 1.21 }, dolly: { at: HITCH, touch: 2 } }, shell: [{ mid: 0, hw: 0.97, hl: 2.8, low: 0.57, high: 2.4 }], accel: 5, hull: [-1.85, -0.6, 0.65, 1.9], r: 1.0, mid: 0, hw: 0.97, hl: 2.8,
    boxes: [{ z: 1.04, hl: 0.66, hw: 0.9, top: 2.32 }, { z: 2.27, hl: 0.6, hw: 0.9, top: 1.36 }, { z: -1.2, hl: 1.56, hw: 0.94, top: 2.4 }], seat: [0.42, 0.24, 0.98], legs: [-1.6, 0.9], cab: [0.7, 1.4, 2.2], door: 0.9, out: [[1.45, 1.05], [-1.45, 1.05], [1.45, -1.2], [-1.45, -1.2], [0, -3.3], [0, 3.4]], zoom: 0, high: 1.9, rack: 'tanker', aim: [[-2.5, -1.7, -0.9, -0.1], 1.5, [-2.3, -1.2, 0, 1, 2], 1.3],
    top: null, bed: null, vessel: { most: 300, z: -2.5, y: 1, long: 2.72, wide: 0.92, tall: 1.34, tap: -2.4, drop: 0.17, saddles: [-2.1, -1.2, -0.2] } },
  logtruck: { name: 'log truck', litres: 100, parts: LOG_TRUCK, build: buildLogTruck, rear: BACK, base: FRONT - BACK, tyre: TYRE, hitches: { trailer: { at: HITCH - LONGER, touch: 1.21 }, dolly: { at: HITCH - LONGER, touch: 2 } }, shell: [{ mid: -LONGER / 2, hw: 1, hl: 2.8 + LONGER / 2, low: 0.57, high: 2.4 }], accel: 5, hull: [-2.7, -1.55, -0.4, 0.75, 1.9], r: 1.0, mid: -LONGER / 2, hw: 1, hl: 2.8 + LONGER / 2,
    boxes: [{ z: 1.04, hl: 0.66, hw: 0.9, top: 2.32 }, { z: 2.27, hl: 0.6, hw: 0.9, top: 1.36 }, { z: -1.62, hl: 2.02, hw: 1.04, top: 2.7 }], seat: [0.42, 0.24, 0.98], legs: [-1.6, 0.9], cab: [0.7, 1.4, 2.2], door: 0.9, out: [[1.45, 1.05], [-1.45, 1.05], [1.5, -1.2], [-1.5, -1.2], [0, -4.15], [0, 3.4]], zoom: 0, high: 1.9, rack: 'truck', aim: [[-3.2, -2.2, -1.2, -0.2], 1.4, [-3, -1.6, 0, 1, 2], 1.3], rim: 2.7,
    top: { name: 'log truck', wide: 1, long: 2, mid: -1.62, high: DRIVE.bedHeight, base: DRIVE.bedHeight, room: 188, logs: 6, planks: 4, miss: 0.4, ends: [-1, 1], only: 'log', layers: LAYERS, posts: STAKE }, bed: null },
  pickup: { name: 'pickup', litres: 100, parts: PICKUP, build: buildPickup, rear: -1.5, base: 3, tyre: TYRE, hitches: { trailer: { at: -2.7, touch: 1.21 } }, shell: [{ mid: -0.13, hw: 0.88, hl: 2.45, low: 0.4, high: 2 }], accel: 7, fast: 11, hull: [-1.7, -0.66, 0.38, 1.42], r: 0.9, mid: -0.13, hw: 0.86, hl: 2.47,
    boxes: [{ z: 0.33, hl: 0.71, hw: 0.8, top: 2.02 }, { z: 1.66, hl: 0.64, hw: 0.8, top: 1.12 }], seat: [0.36, 0, 0.21], legs: [-1.72, 0.85], cab: [0, 0.7, 1.5], door: 0.8, out: [[1.35, 0.4], [-1.35, 0.4], [1.35, -1.4], [-1.35, -1.4], [0, -3.1], [0, 2.9]], zoom: -1, high: 1.65, rack: 'pickup', aim: [[-2.3, -1.7, -1.1, -0.5], 1.05, [-1.9, -0.95, 0, 0.95, 1.9], 1],
    top: { name: 'pickup', wide: 0.75, long: 1, mid: -1.46, high: 0.88, base: 0.88, room: 48, logs: 4, planks: 3, miss: 0.4 }, bed: { hw: 0.8, hl: 1.04, rim: 1.3 }, gate: { z: -2.49, y: 0.88, long: 0.39, wide: 1.5 } },
  semi: { name: 'semi-truck', litres: 200, parts: SEMI, build: buildSemi, rear: -1.3, base: 3.2, tyre: TYRE, hitches: { semi: { at: -1.1, touch: 2.14 }, trailer: { at: -2.42, touch: 1.21, nth: 1 }, dolly: { at: -2.42, touch: 1.71, nth: 1 } }, shell: [{ mid: 1.915, hw: 0.96, hl: 0.985, low: 0.3, high: 2.5 }, { mid: -0.64, hw: 0.97, hl: 1.57, low: 0.2, high: 0.84 }], accel: 5, hull: [-1.2, -0.1, 1, 1.9], r: 1.0, mid: 0.35, hw: 0.96, hl: 2.55,
    boxes: [{ z: 1.9, hl: 0.98, hw: 0.94, top: 2.35 }, { z: -0.65, hl: 1.55, hw: 0.92, top: 0.82 }], seat: [0.42, 0.28, 1.66], cab: [1.2, 1.9, 2.6], door: 0.9, out: [[1.45, 1.8], [-1.45, 1.8], [1.45, 0.2], [-1.45, 0.2], [0, 3.6], [0, -3]], zoom: 0, high: 1.9, rack: 'tractor', top: null, bed: null },
  forklift: { name: 'forklift', litres: 100, parts: FORKLIFT, build: buildForklift, fork: true, rear: 0.36, base: -1.1, tyre: 0.3, lock: 1, steady: 9, hitches: {}, shell: [{ mid: -0.17, hw: 0.56, hl: 0.97, low: 0.1, high: 2.15 }], accel: 4.5, fast: 5.5, hull: [-0.62, -0.2, 0.24], r: 0.56, mid: -0.17, hw: 0.54, hl: 0.96,
    boxes: [{ z: -0.17, hl: 0.93, hw: 0.52, top: 2.15 }], seat: [0, 0.12, -0.3], cab: [-0.7, -0.2, 0.3], door: 0.5, out: [[1.05, -0.1], [-1.05, -0.1], [0, -1.7], [1.05, -0.9], [-1.05, -0.9]], zoom: -1, high: 1.6, rack: 'forklift', aim: [[0], 1, [-0.9, -0.2, 0.5], 0.9], top: null, bed: null },
  tractor: { name: 'tractor', litres: 100, parts: TRACTOR, build: buildTractor, tools: true, rear: -0.85, base: 2, tyre: TYRE, lock: 0.95, hitches: { trailer: { at: -1.72, touch: 1.21 }, dolly: { at: -1.72, touch: 2 }, cultivator: { at: -1.72, touch: 1.18 }, sprayer: { at: -1.72, touch: 1.18 }, seeder: { at: -1.72, touch: 1 } }, shell: [{ mid: 0.12, hw: 0.93, hl: 1.78, low: 0.3, high: 2.45 }], accel: 5, fast: 8, hull: [-0.75, 0.1, 1], r: 0.9, mid: 0.12, hw: 0.93, hl: 1.78,
    boxes: [{ z: -0.55, hl: 1.02, hw: 0.92, top: 2.45 }, { z: 1.18, hl: 0.72, hw: 0.76, top: 1.42 }], seat: [0, 0.4, -0.6], cab: [-0.9, -0.3, 0.3], door: 0.7, out: [[1.4, 0.2], [-1.4, 0.2], [1.4, -1], [-1.4, -1], [0, -2.4], [1.4, 1.4]], zoom: 0, high: 2, rack: 'farm', aim: [[-1, 0], 1.2, [-1.2, -0.4, 0.5, 1.4], 1.15], top: null, bed: null },
  // reaps: it takes a header on its front and has two tanks, see harvester.js. Like the forklift it steers with the wheels at the back.
  harvester: { name: 'harvester', litres: 100, parts: HARVESTER, build: buildHarvester, reaps: true, rear: 0.9, base: -2.6, tyre: TYRE, lock: 0.8, hitches: { trailer: { at: TAIL, touch: 1.21 } }, shell: [{ mid: -0.3, hw: 1.08, hl: 2.25, low: 0.3, high: 2.7 }], accel: 4, fast: 6, hull: [-1.6, -0.6, 0.4, 1.1], r: 1.0, mid: -0.3, hw: 1.08, hl: 2.28,
    boxes: [{ z: -0.3, hl: 2.25, hw: 1.05, top: 2.7 }], seat: [0, 0.5, 1.18], cab: [0.7, 1.3, 1.9], door: 0.9, out: [[1.6, 1.2], [-1.6, 1.2], [1.6, -0.6], [-1.6, -0.6], [0, -3.2]], zoom: 2, high: 2.4, rack: 'harvester', aim: [[-2, -1, 0], 1.4, [-2.2, -1.2, -0.2, 0.8, 1.7], 1.35], top: null, bed: null },
};

export class Truck extends Vehicle {
  /** kind: which one of MODELS. has: how many of each part are in it. ghost: how the ones that are missing look. */
  constructor(kind, x, z, heading, has, ghost) {
    super();
    this.kind = kind; this.model = MODELS[kind]; this.has = has; this.ghost = ghost; this.load = []; this.group = this.object = new THREE.Group();
    this.pos = new THREE.Vector3(x, groundAt(x, z), z); this.heading = heading;
    this.speed = 0; this.steer = 0; this.roll = 0; this.pitch = 0; this.time = 0; this.driver = null; this.stopping = false; this.trailer = null; this.folded = false; this.fuel = this.model.litres; this.tanksOff = [];
    if (this.model.fork) { this.lift = 0; const t = this; this.deck = { name: 'fork', closed: true, wide: 0.5, long: 1, mid: FACE + 1, get high() { return t.lift; }, base: 0, room: 200, logs: 3, planks: 2 }; }
    this.parts = this.model.boxes;      // The bed, bed, is set by trucks.js.
    this.dress(); this.place(0);
  }
  /** Shows the parts that are there. */
  dress() { this.root?.removeFromParent(); this.build(); this.raiseHood(0); this.wear(); this.pools = null; this.swing(0); this.place(0); }
  // tool: the front loader on a tractor, or null: { has: its parts, kind, n: what is in its bucket }. arm: how far its arms are up, from 0 to 1, tip: how far the bucket leans forward. See loaders.js.
  // With a claw: { has, claw: true, kind: 'log', n: how many it holds }. claw: where that hangs, seen from the tractor, see claws.js.
  // With a header: { has, header: which one of HEADERS }.
  // working: work mode was turned on. It only counts with something for the fields behind it, or a header on a harvester.
  working = false; get farm() { return this.train.find(t => FARM.includes(t.kind)) ?? null; } get able() { return this.model.reaps ? !!this.tool?.header : !!this.farm; } get works() { return this.working && this.able; }
  tool = null; arm = 0; tip = 0; claw = { ...HANG };
  // Of a harvester. grain, grist: what is in its tank and in that for the seeds. high: how far its header is up, spouts: how its pipes stand, open: whether they are swung out, then they empty the tanks into what stands under them.
  grain = { kind: null, n: 0 }; grist = { kind: null, n: 0 }; high = 1; spouts = { grain: { turn: Math.PI, long: 1.75, open: false }, grist: { turn: -Math.PI, long: 1.75, open: false } };
  // hatch: what is over its engine, see HOODS. open: whether it is or goes up, ajar: how far it is, from 0 to 1.
  hatch = { owner: this, open: false, ajar: 0 };
  /** Moves that. It closes when someone gets in. */
  raiseHood(dt) {
    const { hatch } = this; if (this.driver) hatch.open = false; const goal = hatch.open ? 1 : 0; if (dt && hatch.ajar === goal) return;
    hatch.ajar += Math.max(-dt * 2.2, Math.min(dt * 2.2, goal - hatch.ajar)); const k = hatch.ajar, { side, far } = HOODS[this.kind]; if (this.lid) this.lid.rotation.x = -side * far * k * k * (3 - 2 * k);
  }
  /** Where to look at it: the engine, and what is over that when it is open. */
  hoodPoints() {
    const { z, y, side, far, long, at, high, wide, down } = HOODS[this.kind], out = at.flatMap(a => [-wide, 0, wide].map(s => ({ ...this.point(s, a), y: this.heightAt(a) + high }))); if (!this.hatch.open) return out;
    const a = down ? far + Math.PI / 2 : far; return [...out, ...[-wide, 0, wide].map(s => ({ ...this.point(s, z + side * Math.cos(a) * long * 0.6), y: this.heightAt(z) + y + Math.sin(a) * long * 0.6 }))];
  }
  /** Where to look at the engine itself, or at where it goes. */
  motorPoints() { const { at, high, down } = HOODS[this.kind], a = at.length > 2 ? at[1] - 0.15 : at.at(-1); return [-0.15, 0, 0.15].map(s => ({ ...this.point(s, a), y: this.heightAt(a) + high - (down ? 0 : 0.1) })); }
  /** How fast it goes with its engine, in metres a second. */
  get fastest() { return (this.model.fast ?? DRIVE.grassSpeed) * ENGINES[this.motorKind].fast * (this.turbo ? TURBO.fast : 1); }
  /** Puts an engine in, or takes it out. */
  setMotor(on, kind = 'engine') { this.motorless = !on; this.motorKind = kind; this.has.engine = on ? this.model.parts.engine : 0; }
  /** Where to look at fuel tank number i, or at where it goes. */
  fuelPoints(i) { const [x, y, z, long, across] = this.root.userData.tankAt[i]; return [-0.3, 0, 0.3].map(k => ({ ...this.point(x + (across ? k * long : 0), z + (across ? 0 : k * long)), y: this.heightAt(z) + y })); }
  /** Whether a place is on the side where that one is. */
  atTank(i, pos) { const [x, , z, , across] = this.root.userData.tankAt[i], dx = pos.x - this.pos.x, dz = pos.z - this.pos.z; return pos.y < this.pos.y + 0.6 && (across ? dx * this.sin + dz * this.cos < z + 0.2 : (dx * this.cos - dz * this.sin) * Math.sign(x) > 0.3); }
  /** Whether a place is where it can be reached: around that end of the vehicle. */
  atHood(pos) { const { at, side } = HOODS[this.kind]; return pos.y < this.pos.y + 0.6 && (this.along(pos) - at[0]) * side > -0.7; }
  /** Opens or closes it: gives why it can't. */
  turnHood() { const { hatch } = this; if (!hatch.open && this.tool?.claw) return 'The arm of the log claw is over the bonnet. Take the claw off first'; hatch.open = !hatch.open; return null; }
  /** Shows what is mounted at the front. */
  wear() { this.gear?.root.removeFromParent(); this.gear = null; if (this.bears) { const { kind, has, way } = this.bears; this.gear = headModel(kind)(has, this.ghost); this.gear.root.position.z = -way * LIFTED.mid; this.gear.root.rotation.y = way > 0 ? 0 : Math.PI; this.cargo.add(this.gear.root); } else if (this.tool?.header) { this.gear = headModel(this.tool.header)(this.tool.has, this.ghost); for (const m of this.gear.stand) m.visible = false; this.gear.root.position.set(0, 0.35 * this.high, HEAD.from); this.body.add(this.gear.root); } else if (this.tool) { const { claw } = this.tool; this.gear = (claw ? buildClaw : buildLoader)(this.tool.has, this.ghost); for (const m of this.gear.stand) m.visible = false; this.gear.root.position.z = BUCKET.from; this.body.add(this.gear.root); claw ? this.gear.pose(this.claw) : this.gear.pose(this.arm, this.tip); this.gear.fill(this.tool.kind, this.tool.n); } this.bulk(); }
  /** Whether the bucket is high enough to go over the side of a tipper. */
  get raised() { return this.arm > 0.6; }
  get shell() { return this.tool?.header ? [...super.shell, { mid: HEAD.from + 0.25, hw: 2, hl: 0.55, low: 0, high: 1.3 }] : this.bears ? [...super.shell, { mid: LIFTED.seat, hw: 2, hl: 0.66, low: this.lift, high: this.lift + LIFTED.high }] : this.tool && !this.tool.claw ? [...super.shell, { mid: 3, hw: 0.95, hl: 0.48, low: this.raised ? 2.45 : 0, high: this.raised ? 3.5 : 0.8 }] : super.shell; }
  /** How high the load on the fork is, and that the player bumps into it. */
  get tall() { return this.model.fork ? this.load.reduce((high, o) => Math.max(high, o.y + highOf(o.kind)), 0) : 0; }
  bulk() { if (this.bears) { this.parts = this.lift > 1.9 ? this.model.boxes : [...this.model.boxes, { z: LIFTED.seat, hl: 0.66, hw: 2, top: this.lift + LIFTED.high }]; return; } if (this.model.reaps) { this.parts = this.tool ? [...this.model.boxes, { z: HEAD.from + 0.2, hl: 0.55, hw: 2, top: 1.2 }] : this.model.boxes; return; } if (this.tool?.claw) { const { y, z } = this.claw; this.parts = y < 1.7 ? [...this.model.boxes, { z, hl: 0.5, hw: this.tool.n ? 1 : 0.4, top: y + 1.35 }] : this.model.boxes; return; } if (this.model.tools) { this.parts = this.tool && !this.raised ? [...this.model.boxes, { z: 3, hl: 0.46, hw: 0.95, top: 0.75 }] : this.model.boxes; return; } const across = isAcross(this.load), long = across && !secondOf(this.load) ? 1 : 2; this.parts = this.load.length ? [...this.model.boxes, { z: FACE + 0.02 + long / 2, hl: long / 2, hw: across ? 1 : 0.5, top: this.lift + this.tall }] : this.model.boxes; }
  get begun() { return Object.keys(this.model.parts).some(k => this.has[k] > 0); }
  // How trucks.js and tops.js, which also know carts, call its place.
  get x() { return this.pos.x; }
  get z() { return this.pos.z; }
  get turn() { return this.heading; }
  /** Whether the player bumps into it. Nobody does into a blueprint. */
  solid(on) { const i = solids.indexOf(this); if (on && i < 0) solids.push(this); else if (!on && i >= 0) solids.splice(i, 1); }
  /** Circles that others run into while it stands still. */
  /** Where along it circles stand in for what is on its fork. */
  get carries() { return !this.tall ? [] : isAcross(this.load) && !secondOf(this.load) ? [FACE + 0.5] : [FACE + 0.5, FACE + 1.5]; }
  circles() { return this.lifted([...this.hull.map(z => ({ ...this.point(0, z), r: this.model.r - 0.05, top: 1.4, truck: this })), ...this.carries.map(z => ({ ...this.point(0, z), r: 0.45, low: this.lift, top: this.lift + this.tall, truck: this })), ...(this.tool?.header ? HEAD.sides.map(s => ({ ...this.point(s, HEAD.from + HEAD.along), r: HEAD.r, top: 1.2, truck: this })) : this.tool?.claw ? [{ ...this.point(0, this.claw.z), r: 0.55, low: this.claw.y, top: this.claw.y + 1.35, truck: this }] : this.tool ? [{ ...this.point(0, BUCKET.at), r: BUCKET.r, ...(this.raised && { low: 2.2 }), top: this.raised ? 3.4 : 0.75, truck: this }] : [])]); }
  /** Points to aim at: the bed, or the whole truck. */
  points(bed) { const { aim } = this.model; return (aim ? aim[bed ? 0 : 2] : bed ? this.model.bed ? [-2.5, -1.7, -0.9, -0.1] : [-1.8, -0.9, 0] : [-2.3, -1.2, 0, 1, 2]).flatMap(z => [-0.9, 0, 0.9].map(x => ({ ...this.point(x, z), y: this.heightAt(z) + (aim ? aim[bed ? 1 : 3] : bed ? 1.1 : 1.2) }))); }
  /** How far a point is ahead of the truck's middle. */
  along(p) { return (p.x - this.pos.x) * this.sin + (p.z - this.pos.z) * this.cos; }
  get sin() { return Math.sin(this.heading); }
  get cos() { return Math.cos(this.heading); }
  /** World position of a point given in the truck's own axes (side: + is the driver's side). */
  point(side, along) { return { x: this.pos.x + side * this.cos + along * this.sin, z: this.pos.z - side * this.sin + along * this.cos }; }
  /** Distance from a point on the ground to the truck's outline. */
  distance(p) {
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, side = dx * this.cos - dz * this.sin, along = dx * this.sin + dz * this.cos, { mid, hw, hl } = this.model;
    return Math.min(Math.hypot(Math.max(0, Math.abs(side) - hw), Math.max(0, Math.abs(along - mid) - hl)), this.offGate(side, along));
  }

  /** gas and turn run from -1 to 1. With no driver, pass zeros and the truck rolls to a stop. */
  update(dt, gas, turn, handbrake) {
    if (this.tool?.claw && this.task) { gas = 0; handbrake = true; }      // it stands while the claw is at work
    this.alight(); const before = this.speed, onTrack = false;      // there are no roads yet, the player is to build them
    const slick = weather.wet > 0.1 && groundAt(this.pos.x, this.pos.z, Math.max(0, this.pos.y)) < 0.05, brake = DRIVE.brake * (slick ? WET.brake : 1), dry = this.fuel <= 0, works = this.works, top = works ? WORK_SPEED : onTrack ? DRIVE.trackSpeed : this.fastest * (slick ? WET.speed : 1), train = this.train, motor = ENGINES[this.motorKind], accel = this.model.accel * motor.strong * (this.turbo ? TURBO.strong : 1), haul = train.filter(t => t.model.gate?.ramp), pull = (this.turbo ? (1 + motor.tow) / 2 : motor.tow) ** train.filter(t => t.kind !== 'dolly').length;
    this.stuck = !this.driver ? null : (haul.length ? stuck(haul) : null) ?? fleet.waits(train); if (this.stuck) { gas = 0; handbrake = true; } else if (Math.abs(gas) > 0.1) for (const t of haul) t.open = false;      // the ramp goes up by itself when it is pulled away
    let v = this.speed, braking = false; const held = haul.map(grab);
    const slow = rate => { v = Math.sign(v) * Math.max(0, Math.abs(v) - rate * dt); };
    if (Math.abs(gas) > 0.1) this.stopping = false;
    if (handbrake || this.stopping || !this.driver) { slow(brake); braking = true; }
    else if (dry) { if (gas * v < -0.005) { slow(brake); braking = true; } else slow(DRIVE.coast); }      // without fuel it rolls out, only the brakes still work
    else if (gas > 0.05) { if (v < -0.1) { slow(brake); braking = true; } else if (v < top * gas) v = Math.min(top * gas, v + accel * pull * (1.15 - v / top) * dt); else v = Math.max(top * gas, v - 3.5 * dt); }
    else if (gas < -0.05) { if (v > 0.1) { slow(brake); braking = true; } else if (works && v < WORK_SPEED * 0.75 * gas) v = Math.min(WORK_SPEED * 0.75 * gas, v + 3.5 * dt); else v = Math.max(works ? WORK_SPEED * 0.75 * gas : DRIVE.reverse * gas * (1 - 0.4 * Math.abs(this.steer) / DRIVE.lock), v - accel * 0.7 * dt); }
    else slow(DRIVE.coast);
    this.speed = v = slowed([this, ...train], v); if (this.driver) this.fuel = Math.max(0, this.fuel - Math.abs(v) * dt / ENGINES[this.motorKind].metres);

    // The rear axle rolls straight ahead and the front wheels pull the nose round.
    this.turnWheels(dt, this.model.base < 0 ? -turn : turn);
    const was = [this, ...train].map(t => [t.pos.x, t.pos.z, t.heading]), stood = v ? [this, ...train].map(t => t.footing()) : null, bent = train.map(t => t.folds());
    const { rear, base } = this.model; let ax = this.pos.x + this.sin * rear, az = this.pos.z + this.cos * rear;
    ax += this.sin * v * dt; az += this.cos * v * dt;
    const yawRate = -v * Math.tan(this.steer) / base;
    this.heading += yawRate * dt;
    this.pos.x = ax - this.sin * rear; this.pos.z = az - this.cos * rear;
    if (v) { board(this); this.collide(); this.meet(); guide(this, v * dt); }
    for (const t of train) t.follow(dt);
    if (v) stopAtBoard(this, train);
    // Bent until a trailer touches what is in front of it: that last bit of movement is undone and the truck stops.
    this.folded = !!v && train.some((t, i) => { const now = t.folds(); return now > 0 && now > bent[i]; });
    const edge = !!v && [this, ...train].some((t, i) => t.footing().some((y, k) => y < stood[i][k] - 0.36));      // an axle would go over the edge of a ramp or a raised floor
    if (this.folded || edge) {
      [this, ...train].forEach((t, i) => { [t.pos.x, t.pos.z, t.heading] = was[i]; });
      this.speed = 0; for (const t of train) t.place(0);
    }

    this.time += dt;
    this.pitch = ease(this.pitch, clamp((before - this.speed) / Math.max(dt, 1e-4) * 0.0045, -0.05, 0.05), 6, dt);
    this.roll = ease(this.roll, clamp(-yawRate * this.speed * 0.011, -0.07, 0.07), 5, dt);
    for (const t of [this, ...train]) t.lights(braking && !!this.driver);
    this.place(v * dt, onTrack, dt); for (const t of train) t.hang(); haul.forEach((t, i) => put(t, held[i]));
  }

  /**
   * Turns the front wheels. Only the keys and the speed matter: never the trailer, and never the direction of travel.
   * The wheels turn at a steady rate and roll back to the middle more slowly, as in CoalHaul.
   */
  turnWheels(dt, turn) {
    const v = Math.abs(this.speed), fast = Math.min(1, v / DRIVE.trackSpeed), lock = Math.min(this.model.lock ?? DRIVE.lock, this.model.reaps && this.trailer?.model.gentle || 9) / (1 + v * v / (this.model.steady ?? 45));
    const goal = turn * lock, off = goal - this.steer;
    const rate = Math.abs(turn) > 0.05 ? (1 + 0.4 * fast) * (turn * this.steer < 0 ? 1.8 : 1) : 0.9 + 1.3 * fast;
    this.steer = clamp(this.steer + Math.sign(off) * Math.min(Math.abs(off), rate * dt), -lock, lock);
  }

  collide() {
    const { hull } = this, { r: own } = this.model, claw = !!this.tool?.claw, load = claw ? [this.claw.z] : this.carries, lift = claw ? this.claw.y : this.lift, { bears } = this, head = this.tool?.header || bears ? HEAD.sides.map(side => ({ side })) : [], scoop = this.tool && !claw && !head.length && !this.raised ? [BUCKET.at] : [];      // load: a pallet on the fork, which goes over beds and piles. scoop: a bucket that is down, which goes into heaps
    const path = this.onto ? null : this.path(), all = this.near;
    for (const along of [...hull, ...load, ...scoop, ...head]) {
      const wide = head.includes(along), c = wide ? this.point(along.side, bears ? LIFTED.seat : HEAD.from + HEAD.along) : this.point(0, along);
      const over = load.includes(along), digs = scoop.includes(along), r = over ? 0.42 : digs ? BUCKET.r : wide ? HEAD.r : own;
      for (const o of all) {
        if (over && (o.truck || o.cart || o.log || o.pile || o.hall && o.top < 3 || o.top < this.pos.y + lift)) continue;
        if (wide && bears && ((o.low ?? 0) > this.pos.y + lift + LIFTED.high || o.top < this.pos.y + lift + 0.05)) continue;      // it goes over or under that on the fork
        if (wide && !bears && o.truck?.model.cradle && !o.truck.bears) continue;      // it goes over a header trailer
        if ((digs || wide) && (o.heap || o.log || o.top < 0.15)) continue;
        if (o.truck && (o.truck === this || o.truck === this.trailer || o.truck.model.long || apart(this, o.truck) || this.reaches(o.truck, o))) continue;
        const dx = c.x - o.x, dz = c.z - o.z, min = o.r + r;
        if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
        const d = Math.hypot(dx, dz) || 0.001;
        if (d < min && path && this.clears(o, path)) continue;
        if (d < min) { this.shove(dx / d, dz / d, min - d); c.x += dx / d * (min - d); c.z += dz / d * (min - d); }
      }
    }
  }
  /** Runs into the semi-trailers that stand near. A semi-truck gets its back under their front, not its cab. */
  meet() { for (const t of semisNear(this.hull.map(l => this.point(0, l)))) { const hit = t.truck !== this && !apart(this, t) && !this.reaches(t) && contact(this, t); if (hit) this.shove(hit.nx, hit.nz, hit.deep); } }
  /** weight: how much of the knock counts against the speed, from 0 to 1. */
  shove(nx, nz, depth, weight = 1) {
    this.pos.x += nx * depth; this.pos.z += nz * depth;
    const into = -(this.sin * nx + this.cos * nz) * Math.sign(this.speed) * weight;
    if (into > 0) this.speed *= into > 0.6 ? -0.18 : 1 - into * 0.5;       // head-on bounces, a glance scrapes
  }

  place(rolled, onTrack, dt) {
    if (!this.root) return;
    this.restOn(this.model.rear, this.model.rear + this.model.base, rolled, dt);
    const v = Math.abs(this.speed), idle = this.driver ? Math.sin(this.time * 46) * 0.0025 : 0;
    this.body.position.y = idle + Math.sin(this.time * 17) * Math.sin(this.time * 7.3) * Math.min(1, v / 8) * 0.012;      // gentle: a big shake looks like flicker when only 20 or 30 frames a second are drawn
    this.body.rotation.set(this.pitch, 0, this.roll);
    for (const w of this.wheels) { w.spin.rotation.x += rolled / (w.r ?? this.model.tyre); if (w.front) w.steer.rotation.y = -this.steer; }
    this.wheel.rotation.z = this.steer * 3.2 * Math.sign(this.model.base);
  }
}
