// Tool racks: a board with pegs that tools hang on. One stands on two posts on the ground, hangs on a wall of a house, or sits on
// the side of a cart or a truck, where it only holds one tool. A handcart has room for one on each side, a horse cart for two, a pickup, a tipper, a semi-truck, a tractor, a harvester and a forklift for one, a truck or a trailer for three, a semi-trailer for five, a short one for three and a dolly for none. In a rack x runs along the board, y up and z away from it, to who stands before it.
import * as THREE from 'three';
import { fit } from './grid.js';
import { groundAt, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';
import { baseOf, handItem, isEngine, isTank, isTool, KINDS, nameOf } from './items.js';
import { Trailer } from './trailer.js';
import { Truck } from './truck.js';

export const RACK = { plank: 1, stick: 2 }, FUEL_RACK = { iron: 2 }, HOSE_RACK = { iron: 2 }, PARTS_RACK = { plank: 3, iron: 2 };      // a fuel rack goes in the same places, but only on vehicles with an engine, and holds two canisters. A hose rack goes everywhere and holds two hoses. A parts rack has three shelves for an engine, a turbo, a fuel tank or a hitch each, and doesn't go on vehicles
const costOf = r => r.spare ? PARTS_RACK : r.fuel ? FUEL_RACK : r.hose ? HOSE_RACK : RACK, STUFF = ['plank', 'stick', 'iron'];
export const HANG = { ground: 0.72, wall: 1.05, cart: 0.95 };      // how high the middle of the board is above what it stands or hangs on
const ARM = 2.3;                 // ARM: how far the player reaches
/** Where racks sit on each kind of vehicle. side: how far from its middle, high: above the ground, along: the middle of the row, bays: the places on a side from front to back, each so many times gap from the middle. at: places that are not in that row, as [along, high]. On a tanker they are on the side of the long tank. On other trucks and trailers they hang so low that a pickaxe hardly reaches above the floor, so that they are not in the way of a flatbed. */
const FITS = { small: { side: 0.56, high: HANG.cart, along: -0.02, bays: [0], gap: 0 }, big: { side: 0.88, high: 1.02, along: -0.02, bays: [1, -1], gap: 0.56 }, truck: { side: 1.03, high: 0.63, along: -1.19, bays: [1, 0, -1], gap: 1, at: { 0: [-1.3, 0.63], '-1': [-3.1, 0.63] } }, pickup: { side: 0.875, high: 1.1, along: -1.46, bays: [0], gap: 0 }, trailer: { side: 1.03, high: 0.62, along: 0, bays: [1, -1], gap: 0.52, at: { 0: [0, 0.3] } }, tipper: { side: 1.02, high: 0.62, along: -0.36, bays: [0], gap: 0 }, tractor: { side: 1.02, high: 0.6, along: 0.12, bays: [0], gap: 0 }, farm: { side: 0.57, high: 0.93, along: 0.33, bays: [0], gap: 0 }, harvester: { side: 1.0, high: 1.16, along: -0.45, bays: [0], gap: 0 }, forklift: { side: 0.56, high: 0.74, along: -0.62, bays: [0], gap: 0 }, semi: { side: 1, high: 1, along: 0, bays: [], gap: 1 }, dolly: { side: 1, high: 1, along: 0, bays: [], gap: 1 }, tanker: { side: 0.965, high: 1.5, along: -1.14, bays: [1, 0, -1], gap: 0.95 }, tanktrailer: { side: 0.995, high: 1.56, along: 2.4, bays: [2, 1, 0, -1, -2], gap: 1.6 }, home: { side: 1.02, high: 1.12, along: -0.88, bays: [1, -1], gap: 0.56, at: { rear: [-2.02, 1.32] } }, smalltank: { side: 0.82, high: 1.25, along: 0, bays: [0], gap: 0 }, shorttank: { side: 0.995, high: 1.56, along: 1.55, bays: [1, 0, -1], gap: 1.6 }, shortsemi: { side: 1.05, high: 0.7, along: 1.55, bays: [1, 0, -1], gap: 1.76 }, semitrailer: { side: 1.05, high: 0.7, along: 2.4, bays: [2, 1, 0, -1, -2], gap: 1.76 } };
const fitOf = c => FITS[c.model ? c.model.rack : c.big ? 'big' : 'small'], highOf = (c, bay) => fitOf(c).at?.[bay]?.[1] ?? fitOf(c).high, baysOf = c => fitOf(c).bays, alongOf = (c, bay) => fitOf(c).at?.[bay]?.[0] ?? fitOf(c).along + bay * fitOf(c).gap;
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), WOOD = paint('#cfa066'), POLE = paint('#b98a58'), IRON = paint('#565f66'), RAIL = paint('#3b4247');
const box = new THREE.BoxGeometry(1, 1, 1), pole = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);

/** Where tools hang, measured from the middle of the board: { x, y, z, turn }. */
const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
const UPRIGHT = basis([0, 0, -1], [0, 1, 0], [1, 0, 0]), FLAT = basis([0, 0, -1], [1, 0, 0], [0, -1, 0]);
const THREE_SLOTS = [-0.32, 0, 0.32].map(x => ({ x: x - 0.03, y: 0, z: x ? 0.1 : 0.18, turn: UPRIGHT })), ONE_SLOT = [{ x: -0.12, y: 0.046, z: 0.1, turn: FLAT }];
const CANS = [-0.15, 0.15].map(x => ({ x, y: 0.2, z: 0.115, turn: basis([0, 0, 1], [0, 1, 0], [-1, 0, 0]) }));      // canisters stand side by side, with their flat sides to the board
const COILS = [-0.175, 0.175].map(x => ({ x, y: -0.03, z: 0.085, turn: basis([1, 0, 0], [0, 0, 1], [0, -1, 0]) }));      // hoses hang on two hooks
/** A trailer home comes with a rack for three tools on its back, which looks like the ones on walls. It is its bay 'rear'. Every other rack on a vehicle is a small one for one tool. */
export const isRear = r => r.bay === 'rear'; const isSmall = r => r.mount === 'cart' && !isRear(r);
/** The shelves of a parts rack, above what it stands on. A thing lies on one along the wall. */
const SHELVES = [0.12, 0.76, 1.4], DEEP = 0.5, ALONG = basis([0, 0, -1], [0, 1, 0], [1, 0, 0]), LEVELS = SHELVES.map(y => ({ x: 0, y, z: 0.04 + DEEP / 2, turn: ALONG })), isSpare = kind => isEngine(kind) || isTank(kind) || kind === 'turbo' || kind === 'hitch';
const slotsOf = r => r.spare ? LEVELS : r.fuel ? CANS : r.hose ? COILS : isSmall(r) ? ONE_SLOT : THREE_SLOTS;
/** How each kind of tool hangs: heads that are flat lie along the board, shears hang with their bow over a peg, and a brush with its head on the pegs, a sword with its guard on them and its point down. */
const isFlat = like => like === 'shovel' || like === 'brush', BROAD = { up: basis([1, 0, 0], [0, 1, 0], [0, 0, 1]), flat: basis([0, 1, 0], [1, 0, 0], [0, 0, -1]) }, DOWN = basis([0, 0, 1], [0, -1, 0], [1, 0, 0]), BACK = { up: basis([0, 0, 1], [-1, 0, 0], [0, -1, 0]), flat: basis([0, 1, 0], [-1, 0, 0], [0, 0, 1]) };
/** Whether a rack hangs below another one. Its pegs are longer, so that the tools on the two pass each other. */
const below = r => !!r.cart && highOf(r.cart, r.bay) < fitOf(r.cart).high;
const slotOf = (r, kind, i) => {
  if (r.spare) return { ...LEVELS[i], y: SHELVES[i] + 0.02 + KINDS[kind].low - HANG[r.mount] };
  if (r.fuel) return CANS[i]; if (r.hose) return COILS[i]; const at = slotsOf(r)[i], s = below(r) ? { ...at, z: at.z + 0.15 } : at, like = baseOf(kind);
  if (isSmall(r)) {
    const back = r.cart.big && r.bay * r.side < 0, at = like === 'brush' ? { ...s, x: 0.05 } : like === 'shears' ? { ...s, x: -0.08, y: 0.085 } : like === 'sword' ? { ...s, x: -0.29, y: 0.055 } : like === 'pickaxe' && !r.cart.model && !r.cart.big ? { ...s, x: 0 } : s;      // back: the other way round, as the head would be in a wheel of the horse cart
    return { ...at, x: back ? -at.x : at.x, way: back ? -1 : 1, turn: back ? isFlat(like) ? BACK.flat : BACK.up : isFlat(like) ? BROAD.flat : s.turn };
  }
  return like === 'shovel' ? { ...s, y: 0.03, turn: BROAD.up } : like === 'brush' ? { ...s, y: 0.17, turn: BROAD.up } : like === 'shears' ? { ...s, x: s.x + 0.05, y: 0.07, way: -1, turn: DOWN } : like === 'sword' ? { ...s, y: 0.458, way: -1, turn: DOWN } : s;
};

/** The pieces that are there are solid, the ones still needed are ghosts. */
function arrange(group, mount, planks, sticks, ghost, out = 0) {
  group.clear(); const high = HANG[mount];
  const put = (geo, mat, real, w, h, l, x, y, z, tilt = 0) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.scale.set(w, h, l); m.position.set(x, y, z); m.rotation.x = tilt; m.castShadow = m.receiveShadow = real; group.add(m); };
  if (mount === 'cart') {
    put(box, WOOD, planks > 0, 0.74, 0.15, 0.035, 0, 0, 0);
    [-0.2, 0.2].forEach((x, i) => put(pole, POLE, sticks > i, 0.035, 0.15 + out, 0.035, x, 0, 0.08 + out / 2, Math.PI / 2 - 0.25));
    return;
  }
  put(box, WOOD, planks > 0, 0.98, 0.15, 0.04, 0, 0.3, 0); put(box, WOOD, planks > 0, 0.98, 0.09, 0.04, 0, -0.12, 0);
  THREE_SLOTS.forEach((s, i) => { for (const d of [-0.05, 0.05]) put(pole, POLE, sticks > (i > 1 ? 1 : 0), 0.026, s.z + 0.04, 0.026, s.x + d, 0.3, s.z / 2 + 0.03, Math.PI / 2 - 0.25); });
  if (mount === 'ground') [-0.44, 0.44].forEach((x, i) => { put(pole, POLE, sticks > i, 0.065, high + 0.44, 0.065, x, (0.44 - high) / 2, -0.045); put(pole, POLE, sticks > i, 0.055, 0.5, 0.055, x, 0.03 - high, 0, Math.PI / 2); });
}

/** The same for a fuel rack: an iron plate with a shelf, and rails that keep the canisters in. */
function shelve(group, iron, ghost) {
  group.clear(); const put = (part, mat, w, h, l, x, y, z) => { const real = iron > part, m = new THREE.Mesh(box, real ? mat : ghost); m.scale.set(w, h, l); m.position.set(x, y, z); m.castShadow = m.receiveShadow = real; group.add(m); };
  put(0, IRON, 0.66, 0.22, 0.025, 0, 0, 0); put(0, IRON, 0.66, 0.025, 0.2, 0, -0.165, 0.1); put(0, IRON, 0.66, 0.08, 0.025, 0, -0.14, 0);
  for (const y of [-0.09, 0.05]) { put(1, RAIL, 0.66, 0.025, 0.018, 0, y, 0.195); for (const x of [-0.32, 0.32]) put(1, RAIL, 0.018, 0.025, 0.2, x, y, 0.1); }
  for (const x of [-0.32, 0.32]) put(1, RAIL, 0.018, 0.23, 0.018, x, -0.045, 0.195);
}

/** And for a hose rack: a plate with two broad hooks, one from each bar. */
function hook(group, mount, iron, ghost) {
  group.clear(); const put = (part, mat, w, h, l, x, y, z) => { const real = iron > part, m = new THREE.Mesh(box, real ? mat : ghost); m.scale.set(w, h, l); m.position.set(x, y, z); m.castShadow = m.receiveShadow = real; group.add(m); };
  put(0, IRON, 0.72, 0.16, 0.025, 0, 0.06, 0);
  COILS.forEach(({ x }, i) => { put(i, RAIL, 0.12, 0.022, 0.16, x, 0.052, 0.09); put(i, RAIL, 0.12, 0.07, 0.02, x, 0.077, 0.18); });
  if (mount === 'ground') [-0.3, 0.3].forEach((x, i) => { put(i, RAIL, 0.05, HANG.ground + 0.13, 0.04, x, (0.13 - HANG.ground) / 2, -0.034); put(i, RAIL, 0.05, 0.04, 0.44, x, 0.02 - HANG.ground, 0); });
}

/** And for a parts rack: four posts of iron and three shelves of planks. */
function stack(group, mount, planks, iron, ghost) {
  group.clear(); const put = (real, mat, w, h, l, x, y, z) => { const m = new THREE.Mesh(box, real ? mat : ghost); m.scale.set(w, h, l); m.position.set(x, y - HANG[mount], z); m.castShadow = m.receiveShadow = real; group.add(m); };
  SHELVES.forEach((y, i) => { put(planks > i, WOOD, 1.1, 0.04, DEEP, 0, y, 0.04 + DEEP / 2); put(planks > i, WOOD, 1.1, 0.05, 0.03, 0, y + 0.03, DEEP + 0.03); });
  [-0.55, 0.55].forEach((x, i) => { for (const z of [0.06, DEEP + 0.02]) put(iron > i, RAIL, 0.05, 2, 0.05, x, 1, z); put(iron > i, RAIL, 0.04, 0.04, DEEP, x, 1.96, 0.04 + DEEP / 2); });
}

export class Racks {
  /** houses, carts, trucks, trailers: where racks can hang. */
  constructor(scene, saved, houses, carts, trucks, trailers) { Object.assign(this, { scene, houses, carts, trucks, trailers, list: [], preview: 'ground' }); this.reset(saved); }
  reset(saved) {
    for (const r of this.list) r.group.removeFromParent();
    const under = s => s.trailer >= 0 ? this.trailers.list[s.trailer] : s.truck >= 0 ? this.trucks.list[s.truck] : this.carts.list[s.cart];      // the vehicle that a saved one is on
    this.list = (saved ?? []).filter(s => HANG[s.mount] && (s.mount !== 'cart' || under(s))).flatMap(s => s.mount === 'cart' ? this.divide({ ...s, cart: under(s) }) : [s]).map(s => this.make(s)); this.settle();
  }
  /** In older games a cart had one rack without a place of its own, for a while with more than one tool on it. Every tool gets a rack then. */
  divide(s) {
    if (s.bay !== undefined) return [s];
    const { cart, side = 1, load = [] } = s, places = [side, -side].flatMap(side => baysOf(cart).map(bay => ({ side, bay })));
    return places.slice(0, Math.max(1, load.length)).map((at, i) => ({ ...s, ...at, load: load[i] ? [{ ...load[i], slot: 0 }] : [] }));
  }
  /** x, z: the middle, y: what it stands on. cart: the cart or truck it is on. There, side is -1 or 1, and bay which place it has there, see baysOf. On a wall, wall is the key of that wall. set: which home it was placed with. load: the tools, as { kind, slot, wear }. */
  make({ mount, x = 0, y = 0, z = 0, turn = 0, cart = null, side = 1, bay = 0, wall = null, plank = 0, stick = 0, iron = 0, fuel = false, hose = false, spare = false, load = [], set }) {
    const r = { mount, x, y, z, turn, cart, side, bay, wall, plank, stick, iron, fuel, hose, spare, set, load: load.map(it => ({ ...it })), group: new THREE.Group() };
    this.dress(r); this.attach(r); return r;
  }
  dress(r) {
    if (r.spare) stack(r.group, r.mount, r.plank, r.iron, GHOST); else if (r.fuel) shelve(r.group, r.iron, GHOST); else if (r.hose) hook(r.group, r.mount, r.iron, GHOST); else arrange(r.group, isRear(r) ? 'wall' : r.mount, r.plank, r.stick, GHOST, below(r) ? 0.15 : 0); const some = r.fuel || r.hose ? r.iron : r.plank;
    if (r.cart?.model?.vessel) for (const x of [-0.26, 0.26]) { const m = new THREE.Mesh(box, some ? RAIL : GHOST); m.scale.set(0.05, 0.1, 0.13); m.position.set(x, 0.05, -0.08); m.castShadow = m.receiveShadow = !!some; r.group.add(m); }      // two brackets on the long tank
    else if (r.cart?.model && !isRear(r) && !['pickup', 'tractor', 'forklift', 'farm'].includes(r.cart.model.rack)) for (const x of [-0.3, 0.3]) { const m = new THREE.Mesh(box, some ? r.fuel || r.hose ? IRON : WOOD : GHOST); m.scale.set(0.06, 0.3, 0.025); m.position.set(x, 0.15, -0.025); m.castShadow = m.receiveShadow = !!some; r.group.add(m); }      // it hangs below the floor, on two straps
    fuse(r.group);
    r.meshes = r.load.map(it => { const m = handItem(it.kind), s = slotOf(r, it.kind, it.slot); m.material = m.material.clone(); m.position.set(s.x, s.y, s.z); m.quaternion.copy(s.turn); r.group.add(m); return m; });
    this.marked = null;
  }
  /** A rack on a cart or a truck moves and leans with it. */
  attach(r) {
    if (!r.cart) { r.group.position.set(r.x, r.y + HANG[r.mount], r.z); r.group.rotation.y = r.turn; this.scene.add(r.group); return; }
    if (r.group.parent === r.cart.body) return;
    r.group.position.set(r.side * fitOf(r.cart).side, highOf(r.cart, r.bay) - (r.cart instanceof Truck || r.cart instanceof Trailer ? 0 : r.cart.body.position.y), alongOf(r.cart, r.bay)); r.group.rotation.y = isRear(r) ? Math.PI : r.side * Math.PI / 2; r.cart.body.add(r.group);
  }
  update() {
    for (const t of this.trailers.list) if (t.berth && t.done && !this.list.some(r => r.cart === t && isRear(r))) this.list.push(this.make({ mount: 'cart', cart: t, side: 0, bay: 'rear', ...RACK }));
    if (this.list.some(r => isRear(r) && !this.trailers.list.includes(r.cart))) this.list = this.list.filter(r => !isRear(r) || this.trailers.list.includes(r.cart));      // it goes with its trailer
    for (const r of this.list) if (r.cart) this.attach(r);
  }
  settle() { setPlaced('racks', this.list.filter(r => (r.mount === 'ground' || r.spare) && r.plank + r.stick + r.iron).flatMap(r => r.spare ? [-0.36, 0, 0.36].map(d => { const p = this.place({ x: r.x, y: 0, z: r.z, turn: r.turn }, d, 0, 0.04 + DEEP / 2); return { x: p.x, z: p.z, r: 0.24, low: r.y, top: r.y + 2 }; }) : [-0.33, 0, 0.33].map(d => ({ x: r.x + Math.cos(r.turn) * d, z: r.z - Math.sin(r.turn) * d, r: 0.17, top: 1.2 })))); }
  /** The middle of the board and the way it faces, in the world. */
  frame(r) {
    if (!r.cart) return { x: r.x, y: r.y + HANG[r.mount], z: r.z, turn: r.turn };
    const { cart: c } = r, at = this.beside(c, r.side, r.bay); return { ...at, y: c.group.position.y + highOf(c, r.bay) };
  }
  beside(c, side, bay) { const s = Math.sin(c.turn), k = Math.cos(c.turn), a = side * fitOf(c).side, b = alongOf(c, bay); return { x: c.x + k * a + s * b, z: c.z - s * a + k * b, turn: c.turn + (bay === 'rear' ? Math.PI : side * Math.PI / 2) }; }
  /** A point of a rack in the world. */
  place(f, x, y, z) { const s = Math.sin(f.turn), k = Math.cos(f.turn); return { x: f.x + k * x + s * z, y: f.y + y, z: f.z - s * x + k * z }; }
  nameOf(r) { return r.spare ? 'parts rack' : r.fuel ? 'fuel rack' : r.hose ? 'hose rack' : 'tool rack'; }
  /** Whether a kind of thing goes on it. */
  suits(r, kind) { return !!kind && (r.spare ? isSpare(kind) : r.fuel ? kind === 'canister' : r.hose ? kind === 'hose' : isTool(kind)); }
  done(r) { return Object.entries(costOf(r)).every(([k, n]) => r[k] >= n); }
  takes(r, kind) { return kind in costOf(r) && r[kind] < costOf(r)[kind]; }
  add(r, kind) { r[kind]++; this.dress(r); this.settle(); }
  left(r) { return r.spare ? `Parts rack: ${r.plank} of ${PARTS_RACK.plank} planks, ${r.iron} of ${PARTS_RACK.iron} iron bars` : r.fuel ? `Fuel rack: ${r.iron} of ${FUEL_RACK.iron} iron bars` : r.hose ? `Hose rack: ${r.iron} of ${HOSE_RACK.iron} iron bars` : `Tool rack: ${r.plank} of ${RACK.plank} plank, ${r.stick} of ${RACK.stick} sticks`; }
  remove(r) { r.group.removeFromParent(); this.list.splice(this.list.indexOf(r), 1); this.settle(); return Object.fromEntries(Object.keys(costOf(r)).map(k => [k, r[k]])); }
  /** A rack that hangs on a cart, a truck or on a part of a house. */
  on(thing) { return this.list.find(r => r.cart ? r.cart === thing && !isRear(r) : !!r.wall && r.wall === keyOf(thing)); }
  /** Those within reach. On a cart only those on the side where the player stands. */
  reach(pos) { return this.list.filter(r => { const f = this.frame(r); return (!r.cart || (pos.x - f.x) * Math.sin(f.turn) + (pos.z - f.z) * Math.cos(f.turn) > -0.15) && Math.hypot(f.x - pos.x, f.z - pos.z) < ARM && Math.abs(f.y - pos.y - 0.9) < 1.3; }); }
  points(r) { const f = this.frame(r); if (r.spare) return SHELVES.flatMap(y => [-0.4, 0, 0.4].map(x => this.place(f, x, y - HANG[r.mount], DEEP))); const wide = isSmall(r) ? 0.25 : 0.35; return [-wide, 0, wide].flatMap(x => (isSmall(r) ? [0] : [0.3, -0.1]).map(y => this.place(f, x, y, 0))); }
  /** Points of a tool that hangs there. */
  pointsOf(r, it) { const f = this.frame(r), s = slotOf(r, it.kind, it.slot); if (r.spare) return [0, 0.2].flatMap(z => [-0.2, 0, 0.2].map(x => this.place(f, x, s.y, s.z + z))); if (r.fuel) return [-0.27, -0.12, 0].map(y => this.place(f, s.x, s.y + y, s.z)); if (r.hose) return [-0.13, 0, 0.13].map(y => this.place(f, s.x, s.y + y, s.z)); return [-0.15, 0.12, 0.4].map(d => d * (s.way ?? 1)).map(d => isSmall(r) ? this.place(f, s.x + d, s.y, s.z) : this.place(f, s.x, s.y + d, s.z)); }
  free(r) { return slotsOf(r).map((_, i) => i).filter(i => !r.load.some(it => it.slot === i)); }

  // ---------- hanging tools ----------
  /** Where the held tool would hang on the rack that the player looks at, like spot() in tops.js, or null. */
  spot(kind, camera, pos, open = () => true) {
    if (!isTool(kind) && kind !== 'canister' && kind !== 'hose' && !isSpare(kind)) return null;
    let best = null, least = 0.5;
    for (const r of this.reach(pos)) {
      if (!this.suits(r, kind) || !this.done(r) || !open(r)) continue;
      const f = this.frame(r), free = this.free(r), all = slotsOf(r);
      for (const i of free.length ? free : all.keys()) {
        const s = slotOf(r, kind, i), off = r.spare ? passes(camera, this.place(f, 0, SHELVES[i] + 0.2 - HANG[r.mount], DEEP / 2)) : passes(camera, this.place(f, isSmall(r) && !r.fuel && !r.hose ? 0 : s.x, isSmall(r) ? 0 : 0.15, 0)); if (off >= least) continue;
        const at = this.place(f, s.x, s.y, s.z); least = off;
        best = { on: this, holder: r, it: { kind, slot: i }, at: { kind, ...at, pose: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), f.turn).multiply(s.turn) }, problem: free.length ? null : `No room on the ${this.nameOf(r)}` };
      }
    }
    return best;
  }
  put(r, it) { r.load.push(it); this.dress(r); }
  /** Hangs a tool on the first free peg. slot: or on this one, such as the shelf that is looked at. */
  hang(r, it, slot = this.free(r)[0]) { this.put(r, { ...it, slot }); }
  off(r, it) { r.load.splice(r.load.indexOf(it), 1); this.dress(r); return it.kind; }
  mark(r, it) {
    const m = r ? r.meshes[r.load.indexOf(it)] : null; if (m === this.marked) return;
    this.marked?.material.color.setScalar(1); this.marked = m ?? null; m?.material.color.setScalar(1.9);
  }

  // ---------- building ----------
  /** Finds the place for a new rack: the side of a cart or a truck, or the wall that the player looks at, or else the ground. */
  find(camera, pos, yaw, quarters, spot, things, sort = 'tool') {
    const fuel = sort === 'fuel', spare = sort === 'part', eye = camera.position, look = camera.getWorldDirection(new THREE.Vector3()), past = Math.max(0.2, eye.distanceTo(pos) - 1.2);
    const give = (mount, at, y, problem, more) => { this.preview = mount; return { mount, ...at, base: y, y: y + (more?.cart ? highOf(more.cart, more.bay) : HANG[mount]), problem, cells: { x: at.x, z: at.z, hw: 0.5, hl: 0.5 }, ...more }; };
    // The side of a finished one, the one where the player stands, at the place that they look at.
    if (!spare) for (const [kit, c] of [this.carts, this.trucks, this.trailers].flatMap(kit => kit.reach(pos).map(c => [kit, c]))) {
      if (!kit.done(c) || c === kit.pulled || !baysOf(c).length) continue;
      const side = (pos.x - c.x) * Math.cos(c.turn) - (pos.z - c.z) * Math.sin(c.turn) < 0 ? -1 : 1, y = c.group.position.y;
      const best = baysOf(c).map(bay => { const at = this.beside(c, side, bay); return { bay, at, off: Math.min(...[-0.4, 0, 0.4].map(x => passes(camera, this.place({ ...at, y }, x, highOf(c, bay) - (c.model ? 0 : 0.15), 0)))) }; }).sort((a, b) => a.off - b.off)[0];
      if (best.off < 0.4) return give('cart', best.at, y, this.list.some(r => r.cart === c && r.side === side && r.bay === best.bay) ? 'There is one already' : fuel && kit !== this.trucks ? 'It only goes on vehicles with an engine' : null, { cart: c, side, bay: best.bay });
    }
    if (fuel) return give('cart', { x: spot.x, z: spot.z, turn: yaw }, groundAt(spot.x, spot.z), 'It goes on the side of a vehicle with an engine');
    // A whole wall that the look runs into.
    let wall = null, least = 9;
    for (const w of this.houses.wallsNear(pos)) {
      if (w.y < pos.y - 1 || w.y > pos.y + 1.2) continue;      // another storey
      const along = Math.abs(w.x % 2) === 1, to = along ? 'z' : 'x', t = (w[to] - eye[to]) / look[to]; if (!(t > past && t < least)) continue;
      const x = eye.x + look.x * t, y = eye.y + look.y * t, z = eye.z + look.z * t; if (Math.abs(x - w.x) > (along ? 1 : 0.1) || Math.abs(z - w.z) > (along ? 0.1 : 1) || y < w.y || y > w.y + 2.6) continue;
      const s = pos[to] < w[to] ? -1 : 1; least = t;
      wall = { w, at: { x: w.x + (along ? 0 : s * 0.095), z: w.z + (along ? s * 0.095 : 0), turn: along ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2 } };
    }
    if (wall) {
      const { w, at } = wall, far = Math.hypot(at.x - pos.x, at.z - pos.z) > ARM + 0.6, there = this.list.some(r => r.wall && Math.hypot(r.x - at.x, r.z - at.z) < 0.05 && Math.abs(r.y - w.y) < 0.1) || spare && this.list.some(r => !r.cart && Math.hypot(r.x - at.x, r.z - at.z) < 0.6 && Math.abs(r.y - w.y) < 0.1);
      return give('wall', at, w.y, there ? 'There is one already' : w.plain ? far ? 'Come closer to the wall' : null : 'It only fits on a whole wall', { wall: w.key });
    }
    const { x, z, turn, cells } = fit(spot.x, spot.z, yaw + quarters * Math.PI / 2, [1, 1]), corners = [-0.4, 0.4].flatMap(a => [-0.4, 0.4].map(b => groundAt(x + a, z + b)));
    const hit = o => { const dx = o.x - x, dz = o.z - z, a = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn)), b = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn)); return Math.hypot(Math.max(0, a - 0.48), Math.max(0, b - 0.2)); };
    const problem = pos.y > 1.5 ? 'Up here it only goes on a wall' : Math.max(...corners) - Math.min(...corners) > 0.1 ? 'The ground is not level here'
      : obstaclesNear(x, z).some(o => (o.low ?? 0) < 1 && hit(o) < o.r) || things.some(o => hit(o) < 0.12) ? 'Something is in the way' : null;
    return give('ground', { x, z, turn }, Math.max(0, corners[0]), problem, { cells });
  }
  lay({ mount, x, z, turn, base, cart, side, bay, wall, set, fuel, hose, spare }) { this.list.push(this.make({ fuel, hose, spare, mount, x, y: base, z, turn, cart, side, bay, wall, set })); this.settle(); }
  /** Shows where a rack will go. It looks as it will there. */
  ghost(sort) {
    const object = new THREE.Group(); let was = '';
    return { object, allowed: yes => { const now = this.preview + yes; if (now !== was) { was = now; if (sort === 'part') stack(object, this.preview, 0, 0, yes ? GHOST : BLOCKED); else if (sort === 'fuel') shelve(object, 0, yes ? GHOST : BLOCKED); else if (sort === 'hose') hook(object, this.preview, 0, yes ? GHOST : BLOCKED); else arrange(object, this.preview, 0, 0, yes ? GHOST : BLOCKED); } } };
  }
  tools(r) { if (r.fuel) return r.load.map(it => it.wear ? `canister with ${it.wear} L` : 'empty canister').join(', '); const n = {}; for (const it of r.load) n[it.kind] = (n[it.kind] ?? 0) + 1; return Object.entries(n).map(([k, i]) => `${i} ${nameOf(k)}${i > 1 ? 's' : ''}`).join(', '); }
  save() { return this.list.map(({ mount, x, y, z, turn, cart, side, bay, wall, plank, stick, iron, fuel, hose, spare, load, set }) => ({ ...(spare && { spare, iron }), ...(fuel && { fuel, iron }), ...(hose && { hose, iron }), mount, x, y, z, turn, side, bay, wall, plank, stick, load, ...(set && { set }), ...(cart && (cart instanceof Trailer ? { trailer: this.trailers.list.indexOf(cart) } : cart instanceof Truck ? { truck: this.trucks.list.indexOf(cart) } : { cart: this.carts.list.indexOf(cart) })) })); }
}
const keyOf = p => p.level === undefined ? null : [p.x, p.z, p.level].join();
/** A blueprint of a rack that hangs on a wall. */
export function ghostWallRack(spare) {
  const object = new THREE.Group(); let ok = null;
  return { object, allowed(yes) { if (yes !== ok) { ok = yes; if (spare) stack(object, 'wall', 0, 0, yes ? GHOST : BLOCKED); else arrange(object, 'wall', 0, 0, yes ? GHOST : BLOCKED); } } };
}
/** How far beside a point the player looks. */
function passes(camera, p) {
  const o = camera.position, d = camera.getWorldDirection(new THREE.Vector3()), x = p.x - o.x, y = p.y - o.y, z = p.z - o.z, t = Math.max(0, x * d.x + y * d.y + z * d.z);
  return Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t);
}
