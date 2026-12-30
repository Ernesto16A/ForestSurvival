// Market stalls: two plank tables between four log posts, under a striped roof, with a marked parking area in front. One is for
// selling and one for buying, and it says so on them. What lies on the first one, what is on the ground or on a handcart on the parking area, and what the player holds can be sold there, see PRICES.
import * as THREE from 'three';
import { groundAt, inYard, obstaclesNear, setPlaced, setYards, YARD } from './world.js';
import { GHOST } from './fires.js';
import { BASE } from './houses.js';
import { founded, layBases, noBase } from './silos.js';
import { isLong } from './items.js';
import { Tops } from './tops.js';
import { RECIPES } from './tables.js';

export const MARKET = { log: 4, plank: 10, stick: 4 };
/** What a market pays for one, in euros. A sawn log brings more than a whole one. */
export const PRICES = { log: 5, plank: 4, stone: 2, stick: 1, ore: 3, iron: 12, copperore: 4, copper: 16, zincore: 4, zinc: 16, brass: 20, sand: 3, wire: 8, cable: 18, hose: 55, circuit: 28, screen: 58, laptop: 165, smartphone: 85, turbo: 125, coal: 4, wool: 6, wheat: 2, corn: 3, carrot: 3, potato: 3, berries: 2, baked: 5, egg: 4, friedegg: 6, feather: 2, bone: 10, mushroom: 3, medicine: 10, arrow: 4, steel: 36, meat: 5, cooked: 8, rubber: 8, plastic: 8, glass: 10, gunpowder: 10, bottle: 5, waterbottle: 5, pistolmag: 24, riflemag: 75, beam: 36, wheel: 52, engine: 48, engine2: 176, engine3: 232, panel: 12, hitch: 12 };
/** What it pays for things that are used instead of traded: tools when they are new, guns, containers, seeds. They are never sold along with the goods. All are worth what they are made of, so nothing can be gained by making them to sell. */
export const ODDS = { ...Object.fromEntries(RECIPES.filter(r => !(r.makes in PRICES)).map(r => [r.makes, Object.entries(r.from).reduce((n, [k, m]) => n + m * PRICES[k], 0)])), pistol: 48, rifle: 88, can: 48, bucket: 48, waterbucket: 48, canister: 24, minitank: 12, tank: 24, bigtank: 48, crate: 12, pallet: 16, barrel: 18, sapling: 2, berry: 4, seeds: 1, cornseed: 1 };
/** What ten litres bring. Water is free at a well, so nobody pays for it. Fuel brings less than the rubber that the same oil becomes. */
export const TEN_LITRES = { oil: 2, fuel: 3, bitumen: 3, sulfur: 3 };
/** What it pays for a cart or a truck. For everything with wheels, an engine or a place on a tractor that is about a quarter more than its materials and the coal for its parts are worth. */
export const CART_PRICE = { small: 35, big: 100, truck: 810, pickup: 620, tipper: 855, 'tanker truck': 855, 'tanker trailer': 1000, 'short tanker trailer': 770, 'tipper trailer': 1000, 'short semi-trailer': 710, 'ramp semi-trailer': 1060, 'short ramp semi-trailer': 810, 'short tipper trailer': 770, trailer: 280, 'small log trailer': 310, 'trailer home': 480, 'small tanker trailer': 340, 'small tipper trailer': 340, 'semi-truck': 1280, 'semi-trailer': 930, dolly: 280, forklift: 645, tractor: 720, 'front loader': 170, 'log claw': 160, harvester: 980, 'header trailer': 270, 'wheat header': 150, 'corn header': 145, 'root header': 210, seeder: 200, sprayer: 350, cultivator: 300, 'log truck': 875, 'log semi-trailer': 1040, 'short log semi-trailer': 800 };
/** What can be bought there, in whole euros. */
export const WARES = { sapling: 5, berry: 8, seeds: 1, cornseed: 2, carrot: 4, potato: 4 };
const HIGH = 0.93, FRONT = 1, BACK = -0.95, EAVE = 2.5, REAR = 2.12, AHEAD = 2 + YARD.deep / 2;      // the roof goes from EAVE at the FRONT, along +z before turning, down to REAR at the BACK. AHEAD: how far the middle of the parking area is from the counter, which leaves a path between them
// The table for selling is longer, since logs and planks lie on it too. most: how many of a kind there can be on both. Everything on them is in one list, measured from the middle of the first. SHIFT: how much further the other one is, HALF: what is beyond that lies on the other one.
const SELL = { name: 'sell table', wide: 0.36, long: 1.02, mid: -0.72, high: HIGH, base: HIGH, room: 24, most: 40, logs: 2, planks: 1, miss: 0.35, turn: Math.PI / 2 }, BUY = { ...SELL, name: 'buy table', long: 0.57, mid: 1.17, room: 12, miss: 0.08 }, SHIFT = BUY.mid - SELL.mid, HALF = 1.2, WIDE = 1.86;
const SELLS = [-1.55, -1.13, -0.72, -0.3, 0.1], BUYS = [0.82, 1.17, 1.52], SPOTS = [...SELLS, ...BUYS], TILT = Math.atan2(EAVE - REAR, FRONT - BACK);
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true }), LOG = paint('#7a573a'), WOOD = paint('#c99a5f'), POLE = paint('#b98a58'), RED = paint('#b8432c'), TEAL = paint('#2c7486'), PALE = paint('#f0e2bf');
const SHEER = new THREE.MeshLambertMaterial({ color: '#d9a78a', transparent: true, opacity: 0.22, depthWrite: false });      // the roof when it is in front of the camera
const box = new THREE.BoxGeometry(1, 1, 1), post = new THREE.CylinderGeometry(0.085, 0.1, 1, 7), pole = new THREE.CylinderGeometry(0.035, 0.035, 1, 6);
/** How high the roof is at a place between its front and its back. */
const roofAt = z => REAR + (z - BACK) / (FRONT - BACK) * (EAVE - REAR);

/** The parking area, big enough for the truck with its trailer: trodden earth in uneven shades, with a pale line around it. */
const EARTH = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), LINE = new THREE.MeshLambertMaterial({ color: '#f0e2bf', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const earth = (() => {
  const g = new THREE.PlaneGeometry(YARD.wide, YARD.deep, YARD.wide, YARD.deep).toNonIndexed(); g.rotateX(-Math.PI / 2); const n = g.attributes.position.count, colors = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const k = Math.floor(i / 3); c.set('#8a6a45').multiplyScalar(0.86 + ((k * 37 + Math.floor(k / 7) * 53) % 23) / 23 * 0.2).toArray(colors, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); return g;
})();
/** The line around it and its thick corners, as [middle, middle, width, length], from the middle of the area. */
const STRIPS = [[0, -1, YARD.wide, 0.12], [0, 1, YARD.wide, 0.12], [-1, 0, 0.12, YARD.deep], [1, 0, 0.12, YARD.deep], ...[-1, 1].flatMap(x => [-1, 1].flatMap(z => [[x, z, 1.1, 0.26], [x, z, 0.26, 1.1]]))].map(([x, z, w, l]) => [x * (YARD.wide - w) / 2, z * (YARD.deep - l) / 2, w, l]);
/** Cuts a stretch wherever a foundation can end, which is at every even number after adding `from`. Gives [middle, length]. */
function cuts(mid, long, from) {
  const out = [], end = mid + long / 2; let a = mid - long / 2;
  while (a < end - 1e-4) { const b = Math.min(end, (Math.floor((a + from + 1e-4) / 2) + 1) * 2 - from); out.push([(a + b) / 2, b - a]); a = b; } return out;
}
const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
/** The painted boards on the tables, front and back. */
const SIGN = { wide: 0.86, high: 0.34 }, painted = (text, color) => {
  const canvas = document.createElement('canvas'); canvas.width = 344; canvas.height = 136; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const draw = () => { const g = canvas.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 344, 136); g.strokeStyle = '#f0e2bf'; g.lineWidth = 6; g.strokeRect(9, 9, 326, 118); g.fillStyle = '#f7ecd0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 112px "Barlow Condensed", Impact, sans-serif'; g.fillText(text, 172, 74); map.needsUpdate = true; };
  draw(); document.fonts?.load('700 112px "Barlow Condensed"').then(draw, () => {}); return new THREE.MeshLambertMaterial({ map });
}, SIGNS = [painted('SELL', '#b8432c'), painted('BUY', '#2c7486')], face = new THREE.PlaneGeometry(1, 1);
/** The pieces that are there are solid, the ones still needed are ghosts. Gives the pieces of the roof. */
function arrange(group, { log, plank, stick }, ghost) {
  group.clear(); const roof = [];
  const put = (geo, mat, real, w, h, l, x, y, z, axis, tilt = 0) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.scale.set(w, h, l); m.position.set(x, y, z); if (axis) m.rotation[axis] = tilt; m.castShadow = m.receiveShadow = real; group.add(m); return m; };
  for (let i = 0; i < MARKET.log; i++) { const z = i < 2 ? 0.8 : -0.78, high = roofAt(z) - 0.03; put(post, LOG, log > i, 1, high, 1, i & 1 ? WIDE : -WIDE, high / 2, z); }
  // The tables come first: one plank for the top of each and one for its front, with its legs and its sign. Then the roof, two stripes from each plank.
  [SELL, BUY].forEach(({ long, mid }, i) => {
    for (const z of [-0.2, 0.2]) put(box, WOOD, plank > i, long * 2 + 0.08, 0.06, 0.385, mid, HIGH - 0.03, z);
    const real = plank > i + 2; for (const y of [0.26, 0.65]) put(box, WOOD, real, long * 2, 0.36, 0.045, mid, y, 0.33);
    for (const s of [-1, 1]) put(box, POLE, real, 0.07, HIGH - 0.06, 0.07, mid + s * (long - 0.05), (HIGH - 0.06) / 2, -0.32);
    if (real) for (const s of [1, -1]) { put(box, i ? TEAL : RED, true, SIGN.wide + 0.04, SIGN.high + 0.04, 0.03, mid, 0.64, s * 0.37); const m = put(face, SIGNS[i], true, SIGN.wide, SIGN.high, 1, mid, 0.64, s * 0.389); if (s < 0) m.rotation.y = Math.PI; m.castShadow = false; }
  });
  for (let i = 0; i < 12; i++) { const real = plank > (i >> 1) + 4, m = put(box, i & 1 ? PALE : RED, real, 0.323, 0.05, 2.12, (i - 5.5) * 0.329, (EAVE + REAR) / 2 + 0.06, (FRONT + BACK) / 2 + 0.03, 'x', -TILT); if (real) roof.push(m); }
  for (let i = 0; i < 2; i++) { const z = i ? -0.78 : 0.8; put(pole, POLE, stick > i, 1, 3.9, 1, 0, roofAt(z) - 0.02, z, 'z', Math.PI / 2); }
  for (let i = 0; i < 2; i++) put(pole, POLE, stick > i + 2, 1, 1.6, 1, i ? 1.79 : -1.79, HIGH - 0.1, 0, 'x', Math.PI / 2);
  return roof;
}

/** A point of a market in the world. side: along the counter, ahead: towards its front. */
const point = (m, side, ahead = 0) => ({ x: m.x + Math.cos(m.turn) * side + Math.sin(m.turn) * ahead, z: m.z - Math.sin(m.turn) * side + Math.cos(m.turn) * ahead });

/** Paints the parking area and the counter of one on the map, from its middle. */
export function drawMarket(g) { g.globalAlpha = 0.6; g.fillStyle = '#a98d62'; g.fillRect(-8, 1, 16, 6); g.fillStyle = '#cdb98a'; g.fillRect(-YARD.wide / 2, AHEAD - YARD.deep / 2, YARD.wide, YARD.deep); g.globalAlpha = 1; g.lineWidth = 0.2; g.strokeStyle = '#f0e2bf'; g.strokeRect(-YARD.wide / 2, AHEAD - YARD.deep / 2, YARD.wide, YARD.deep); g.fillStyle = '#b8432c'; g.fillRect(-1.8, 0.6, 2.1, 0.4); g.fillStyle = '#2c7486'; g.fillRect(0.6, 0.6, 1.2, 0.4); }

export class Markets extends Tops {
  constructor(scene, saved, houses) { super(SELL); this.scene = scene; this.houses = houses; this.beat = 0; this.list = []; this.reset(saved); }
  reset(saved) { for (const m of this.list) this.scene.remove(m.group); this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** base: it came with its foundations, set: a number that they share. Markets of older games have neither. */
  make({ x, z, turn = 0, log = 0, plank = 0, stick = 0, load = [], side, base = false, set, two }) {
    const m = { x, z, turn, log, plank, stick, base, set, side: side ?? 1, old: side === undefined, load: load.map(it => ({ ...it, z: two || isLong(it.kind) ? it.z : Math.max(-0.9, Math.min(0.9, it.z)) })), group: new THREE.Group() };
    m.group.position.set(x, groundAt(x, z), z); m.group.rotation.y = turn; this.dress(m); this.scene.add(m.group);
    return m;
  }
  dress(m) { m.roof = arrange(m.group, m, GHOST); m.area = new THREE.Group(); m.area.position.z = m.side * AHEAD; m.group.add(m.area); this.pave(m); this.lower(m); m.sheer = false; m.body = new THREE.Group(); m.body.rotation.y = SELL.turn; m.group.add(m.body); m.pools = null; this.heap(m); }
  /** The parking area lies on the ground, also when the stall stands on a foundation. */
  lower(m) { m.area.position.y = -m.group.position.y; }
  /** The pieces of the line around the parking area. Each lies on the foundation that is there or planned, or on the ground. */
  pieces(m) {
    const c = Math.cos(m.turn), s = Math.sin(m.turn), u = m.x * c - m.z * s, v = m.x * s + m.z * c + m.side * AHEAD, tile = a => Math.floor(a / 2) * 2 + 1;
    m.strips ??= STRIPS.flatMap(([x, z, w, l]) => cuts(x, w, u).flatMap(([x, w]) => cuts(z, l, v).map(([z, l]) => { const p = point(m, x, z + m.side * AHEAD); return { x, z, w, l, at: [tile(p.x), tile(p.z)] }; })));
    return m.strips.map(p => ({ ...p, y: this.houses.has('base', ...p.at, 0) ? BASE : 0 }));
  }
  /** Lays the earth and the line anew. */
  pave(m) {
    const ghost = this.done(m) ? null : GHOST, list = this.pieces(m), lines = new THREE.InstancedMesh(flat, ghost ?? LINE, list.length), o = new THREE.Object3D(); m.area.children.forEach(k => k.isInstancedMesh && k.dispose()); m.area.clear();
    if (!ghost) { const e = new THREE.Mesh(earth, EARTH); e.position.y = 0.02; e.receiveShadow = true; m.area.add(e); }
    list.forEach((p, i) => { o.position.set(p.x, p.y + (ghost ? 0.06 : 0.03), p.z); o.scale.set(p.w, 1, p.l); o.updateMatrix(); lines.setMatrixAt(i, o.matrix); }); lines.receiveShadow = !ghost; lines.frustumCulled = false; m.area.add(lines); m.floor = list.map(p => p.y ? 1 : 0).join('');
  }
  /** Every frame: the stalls stand on what is under them now. */
  seat() {
    let moved = false; if (++this.beat % 15 === 0) for (const m of this.list) if (this.pieces(m).map(p => p.y ? 1 : 0).join('') !== m.floor) this.pave(m);
    for (const m of this.list) { const y = groundAt(m.x, m.z); if (m.group.position.y !== y) { m.group.position.y = y; this.lower(m); moved = true; } } if (moved) this.settle();
  }
  settle() {
    setPlaced('markets', this.list.flatMap(m => [
      ...[[-WIDE, 0.8], [WIDE, 0.8], [-WIDE, -0.78], [WIDE, -0.78]].slice(0, m.log).map(([a, b]) => ({ ...point(m, a, b), r: 0.12, top: Infinity })),
      ...(m.plank ? [-1.4, -0.95, -0.5, -0.05, 0.95, 1.4].map(d => ({ ...point(m, d), r: 0.38, top: m.group.position.y + HIGH })) : []),
    ]));
  }
  /** Where its parking area is, as { x, z, turn }. */
  yard(m) { return { ...point(m, 0, m.side * AHEAD), turn: m.turn }; }
  /** How much stands in the way of a parking area. Carts and logs don't count, they belong there. */
  blocked(m) {
    const y = this.yard(m), at = (a, b) => point(m, a, m.side * AHEAD + b), spots = [-7.5, -5, -2.5, 0, 2.5, 5, 7.5].flatMap(a => [-2.5, 0, 2.5].map(b => at(a, b)));
    return { steep: spots.some(p => Math.abs(groundAt(p.x, p.z) - groundAt(y.x, y.z)) > 0.1), full: obstaclesNear(y.x, y.z).filter(o => !o.log && !o.pile && !o.cart && !o.truck && !(o.house && o.top < 0.5) && inYard(y, o.x, o.z, o.house ? -0.05 : o.r)).length };      // a wall may stand right at its edge
  }
  /** Markets from before there were parking areas get theirs behind the stall if there is less in the way there. */
  pickSides() {
    for (const m of this.list) if (m.old) { const cost = side => { const b = this.blocked({ ...m, side }); return b.full + (b.steep ? 50 : 0); }; m.old = false; if (cost(-1) < cost(1)) { m.side = -1; this.dress(m); } }
    this.settle();
  }
  /** Whether a place is on a parking area, or no more than so far from one. */
  covers(x, z, more = 0) { return this.list.some(m => inYard(this.yard(m), x, z, more)); }
  /** Why a piece of ground on the grid can't be built on, or null. */
  keep({ x, z, hw, hl }) { return [-1, 0, 1].some(a => [-1, 0, 1].some(b => this.covers(x + a * (hw - 0.1), z + b * (hl - 0.1)))) || this.list.some(m => { const y = this.yard(m); return Math.abs(y.x - x) < hw && Math.abs(y.z - z) < hl; }) ? 'Keep the parking area free' : null; }
  /** Every frame. */
  update(pos) { setYards(this.list.map(m => this.yard(m)).sort((a, b) => Math.hypot(a.x - pos.x, a.z - pos.z) - Math.hypot(b.x - pos.x, b.z - pos.z))); }
  done(m) { return Object.keys(MARKET).every(k => m[k] >= MARKET[k]); }
  /** buys: only the points of that table, true for the one for buying. */
  points(m, buys) { return (buys === undefined ? SPOTS : buys ? BUYS : SELLS).map(d => ({ ...point(m, d), y: m.group.position.y + 0.85 })); }
  reach(pos) { return this.list.filter(m => SPOTS.some(d => { const p = point(m, d); return Math.hypot(p.x - pos.x, p.z - pos.z) < 1.7; })); }
  /** Whether a part of a house is in the way of the stall itself. Walls can stand right behind it and at its sides, but not in front of the counter. */
  inStall(m, o, more = 0) { const s = Math.sin(m.turn), c = Math.cos(m.turn), dx = o.x - m.x, dz = o.z - m.z, b = dx * s + dz * c; return Math.abs(dx * c - dz * s) < 1.95 + more && b > -0.95 - more && b < 1.15 + more; }
  topOf(m) { return this.other ? BUY : SELL; }
  /** What lies on the table for selling, and whether a thing there lies on the other one. */
  selling(m) { return m.load.filter(it => !this.bought(it)); }
  bought(it) { return it.z > HALF; }
  fits(m, kind) { return super.fits(this.other ? m : { ...m, load: this.selling(m) }, kind); }
  /** Puts something that was bought on the table for buying, if there is room. */
  shelve(m, kind) {
    this.other = true; const c = { ...m, load: m.load.filter(it => this.bought(it)).map(it => ({ ...it, z: it.z - SHIFT })) }, it = this.fits(c, kind) ? this.stow(c, kind) : null; this.other = false;
    if (it) this.put(m, { ...it, z: it.z + SHIFT, kind }); return !!it;
  }
  /** Nothing is placed by hand on the table for buying. */
  spot(...at) { this.other = true; const no = super.spot(...at); this.other = false; return no ? { ...no, problem: 'This table is for buying. Put it on the one for selling' } : super.spot(...at); }
  check(x, z, turn, things) {
    const m = { x, z, turn }, no = noBase(this.houses, this.floor(m), things, null), y = this.yard({ ...m, side: 1 });
    return no ?? (this.houses.list.some(p => p.type !== 'base' && (!p.level && inYard(y, p.x, p.z, -0.05) || this.inStall(m, p))) ? 'A building is in the way' : null) ?? (obstaclesNear(x, z).some(o => o.house && !(o.top < 0.5) && this.inStall(m, o)) || obstaclesNear(x, z).some(o => !o.house && this.inStall(m, o, o.r)) || things.some(o => this.inStall(m, o, 0.1)) ? 'Something is in the way' : null) ?? this.noYard({ ...m, side: 1 }, things);
  }
  /** The middles of the two foundations it stands on. */
  tiles(m) { return [-1, 1].map(d => point(m, d)).map(p => ({ x: Math.round(p.x), z: Math.round(p.z) })); }
  /** The middles of all foundations of a new one: under the stall and under the whole parking area. */
  floor(m) { return [...[-1, 1].map(a => [a, 0]), ...[2, 4, 6].flatMap(b => [-7, -5, -3, -1, 1, 3, 5, 7].map(a => [a, b]))].map(([a, b]) => { const p = point(m, a, b); return [Math.round(p.x), Math.round(p.z)]; }); }
  /** How many of those are not there yet. */
  bare(m) { return this.floor(m).filter(([x, z]) => !this.houses.has('base', x, z, 0)).length; }
  /** Whether the stall of one stands on this foundation. */
  on(p) { return this.list.some(m => SPOTS.some(d => { const q = point(m, d); return Math.abs(q.x - p.x) < 1 && Math.abs(q.z - p.z) < 1; })); }
  /** Why there is no room for the parking area. Things that only lie there are no problem, holes and saplings are. */
  noYard(m, things) {
    const b = this.blocked(m), y = this.yard(m);
    return b.full || things.some(o => (o.deep || o.seed !== undefined) && inYard(y, o.x, o.z, 0.5)) ? 'Something is in the way on the parking area' : null;
  }
  /** What stands or grows where the stall or its parking area would be. things: what lies around. */
  blockers(m, things) {
    const tiles = this.floor(m), on = o => tiles.some(([x, z]) => Math.abs(o.x - x) < 1 + o.r && Math.abs(o.z - z) < 1 + o.r), y = this.yard({ ...m, side: 1 });
    return [...new Set([...obstaclesNear(m.x, m.z), ...obstaclesNear(y.x, y.z)]), ...things.map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => !o.house && on(o));
  }
  /** Lays the blueprint, with foundations where there are none yet. set: a number for it and those, mat: 'stone', or null for wood. */
  lay(x, z, turn, set, mat = null) { const n = layBases(this.houses, this.floor({ x, z, turn }), set, mat); this.list.push(this.make({ x, z, turn, side: 1, base: true, set: n ? set : undefined })); this.settle(); }
  /** Whether this foundation belongs to the parking area of a stall that isn't finished. */
  waits(p) { return this.list.some(m => !this.done(m) && inYard(this.yard(m), p.x, p.z, 0.6)); }
  /** Whether the stall can be built. The foundations of the parking area can be finished later. */
  founded(m) { return !m.base || founded(this.houses, this.tiles(m).map(t => [t.x, t.z])); }
  takes(m, kind) { return this.founded(m) && kind in MARKET && m[kind] < MARKET[kind]; }
  add(m, kind) { m[kind]++; this.dress(m); this.settle(); }
  left(m) { return !this.founded(m) ? 'Market: finish the foundations under the stall first' : `Market: ${m.log} of ${MARKET.log} logs, ${m.plank} of ${MARKET.plank} planks, ${m.stick} of ${MARKET.stick} sticks`; }
  remove(m) { this.scene.remove(m.group); this.list.splice(this.list.indexOf(m), 1); this.settle(); return { log: m.log, plank: m.plank, stick: m.stick }; }
  /** Makes the roof see-through while it is between the camera and the player, or the counter the player stands at. around: how close to it the player has to be. */
  clear(eye, to, around = 3) {
    for (const m of this.list) {
      const own = p => { const dx = p.x - m.x, dz = p.z - m.z; return { side: dx * Math.cos(m.turn) - dz * Math.sin(m.turn), ahead: dx * Math.sin(m.turn) + dz * Math.cos(m.turn), y: p.y - m.group.position.y }; };
      const a = own(eye), over = p => p.y - roofAt(p.ahead) - 0.06;
      const covers = b => { const u = over(a), v = over(b); if (u < -0.1 || v > 0) return false; const t = u > 0 ? u / (u - v) : 0, side = a.side + (b.side - a.side) * t, ahead = a.ahead + (b.ahead - a.ahead) * t; return Math.abs(side) < 2.1 && ahead > BACK - 0.2 && ahead < FRONT + 0.25; };
      const b = own(to), near = Math.hypot(b.side, b.ahead) < around, sheer = near && Math.hypot(a.side, a.ahead) < 14 && (covers(b) || covers({ side: Math.max(-1.6, Math.min(1.6, b.side)), ahead: 0, y: HIGH }));
      if (sheer !== m.sheer) { m.sheer = sheer; m.roof.forEach(r => { r.userData.own ??= r.material; r.material = sheer ? SHEER : r.userData.own; }); }
    }
  }
  /** The finished one closest to a place, as { market, far }. */
  nearest(pos) { let best = null; for (const m of this.list) if (this.done(m)) { const y = this.yard(m), far = Math.hypot(y.x - pos.x, y.z - pos.z); if (!best || far < best.far) best = { market: m, far, yard: this.yard(m) }; } return best; }
  /** The carts, or the trucks, on the parking area of one. */
  parked(m, carts) { return carts.list.filter(c => c !== carts.pulled && carts.done(c) && inYard(this.yard(m), c.x, c.z, 0.3)); }
  /** Which of these things on the ground lie on it. */
  lying(m, things) { const y = this.yard(m); return things.filter(o => o.y < 2.5 && inYard(y, o.x, o.z, 0.1)); }
  clearings() { return this.list.map(m => ({ x: m.x, z: m.z, wide: 2 })); }
  save() { return this.list.map(({ x, z, turn, log, plank, stick, load, side, base, set }) => ({ x, z, turn, log, plank, stick, load, side, two: true, ...(base && { base }), ...(set && { set }) })); }
}
