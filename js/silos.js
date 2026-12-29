// Silos on legs. Conveyors fill them, see belts.js: what is broken off the rock of a mine rides up into the silo.
// Trucks and trailers stop between the legs, and what is in the silo pours onto their bed.
import * as THREE from 'three';
import { groundAt, join, lumpy, obstaclesNear, setPlaced, setStrips } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';
import { handItem, isLong, isSnap } from './items.js';
import { HEAPS } from './bulk.js';
import { TALL, draw, dropPicture, ghostDisplay, makeDisplay, makePicture } from './displays.js';

/** What a silo is made of, how much fits in it, and how many pieces a second pour out. */
export const SILO = { beam: 4, plank: 8 }, FULL = 1500, FLOW = 75;      // as much as the tipper trailer carries, in 20 seconds
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true });
export const STEEL = paint('#4d5a66'), BELT = paint('#2f2d30');
const WALL = paint('#1c6a82'), RIM = paint('#d8cfba'), RED = paint('#c8392b'), DARK = paint('#1d2a30');
const FOOT = [1.75, 1.6], MOUTH = 2.87, TOP = 6.15, LOW = 4.3;      // FOOT: where the legs are, across and along the way through. MOUTH: how high the opening is that it pours from. LOW and TOP: the walls
export const UP = 1.45, START = 8.3, LANE = -0.5, REACH = 8.5;                   // a belt climbs from START metres beside the middle to UP, in LANE on one side, from REACH metres, clear of the foundations, so that others can join from the sides. Both are in the middle of a square of the grid, where other conveyors are too
export const DECK = 0.3, PEAK = 6.4;               // DECK: how high a belt lies. PEAK: how high it ends
export const bar = (a, b, w) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.BoxGeometry(w, v.length(), w); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); return g; };
export const box = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return g; };

// ---------- the silo ----------
const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
/** Four legs, each with a brace to the next one, and the funnel in four parts. */
const LEGS = corners.map(([a, b], i) => { const x = a * FOOT[0], z = b * FOOT[1], s = i & 1 ? -1 : 1; return join([box(0.2, LOW, 0.2, x, LOW / 2, z), bar([x, LOW - 1.15, z], [x - a * FOOT[0] * 0.7, LOW, z], 0.09), bar([x, LOW - 1.15, z], [x, LOW, z - b * FOOT[1] * 0.7], 0.09)]); });
const FUNNEL = [0, 1, 2, 3].map(i => { const g = new THREE.CylinderGeometry(2.6, 0.55, LOW - MOUTH - 0.25, 1, 1, true, i * Math.PI / 2 + Math.PI / 4, Math.PI / 2); g.translate(0, (LOW + MOUTH + 0.25) / 2, 0); const a = i * Math.PI / 2 + Math.PI / 2; return join([g, box(Math.abs(Math.cos(a)) > 0.5 ? 0.84 : 0.08, 0.26, Math.abs(Math.cos(a)) > 0.5 ? 0.08 : 0.84, Math.sin(a) * 0.4, MOUTH + 0.13, Math.cos(a) * 0.4)]); });
/** Two boards on each side, one above the other. */
const HALF = (TOP - LOW) / 2, WALLS = Array.from({ length: 8 }, (_, i) => { const k = i % 4, y = LOW + HALF * ((i >> 2) + 0.5), s = k & 1 ? 1 : -1; return k < 2 ? box(0.1, HALF - 0.02, 3.8, s * 1.85, y, 0) : box(3.8, HALF - 0.02, 0.1, 0, y, s * 1.85); });
const RIMS = join([LOW + 0.05, TOP].flatMap(y => [-1.93, 1.93].flatMap(s => [box(3.96, 0.12, 0.1, 0, y, s), box(0.1, 0.12, 3.96, s, y, 0)])));
/** A slot with a pale frame on both ends, where the bar that shows how full it is rises. It is pale inside. SHOWN: what would be too pale in front of that is darker there than in a heap. */
const FRAME = join([-1, 1].flatMap(s => [-1, 1].flatMap(k => [box(0.06, 1.52, 0.08, k * 0.28, LOW + 0.93, s * 1.93), box(0.5, 0.06, 0.08, 0, LOW + 0.93 + k * 0.73, s * 1.93)]))), PALE = paint('#e6dfcd'), SHOWN = { stone: paint('#8e8c86'), sand: paint('#c4963f') };
const SLOT = join([-1, 1].map(s => box(0.5, 1.4, 0.04, 0, LOW + 0.93, s * 1.92))), LEVEL = join([-1, 1].map(s => box(0.38, 1, 0.05, 0, 0.5, s * 1.94)));
const HEAP = (() => { const g = lumpy(new THREE.IcosahedronGeometry(1, 1), 0.25, 33); g.scale(1.75, 0.7, 1.75); return g; })(), BED = box(3.6, 0.1, 3.6, 0, 0, 0);
/** The lever that opens it, on the outside of the leg at +x and +z: a bracket, and an arm that swings along the leg from up to down. */
const PIVOT = [FOOT[0] + 0.2, 1.2, FOOT[1]], ARM = 0.6, SHUT = 0.35, OPEN = -1.75, BRACKET = box(0.12, 0.34, 0.26, FOOT[0] + 0.14, PIVOT[1], PIVOT[2]), ROD = join([box(0.05, ARM, 0.06, 0.04, ARM / 2 - 0.04, 0), box(0.09, 0.12, 0.12, 0.03, 0, 0)]), GRIP = box(0.1, 0.2, 0.1, 0.04, ARM - 0.04, 0);
FUNNEL.forEach(g => g.computeVertexNormals()); WALL.side = STEEL.side = THREE.DoubleSide;

/** How many beams one has. Silos were made of eight iron bars once: two of those count as a beam. legs: how many legs stand. */
const beams = s => s.beam + s.iron / 2, legs = s => Math.min(4, s.beam + s.iron);
function arrange(group, s, ghost) {
  const { plank } = s, whole = beams(s);
  group.clear(); const add = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); return m; };
  LEGS.forEach((g, i) => add(g, STEEL, legs(s) > i)); FUNNEL.forEach((g, i) => add(g, DARK, whole >= i + 1)); WALLS.forEach((g, i) => add(g, WALL, plank > i));
  const done = whole >= SILO.beam && plank >= SILO.plank; if (done) { add(RIMS, RIM, true); add(FRAME, RIM, true); add(SLOT, PALE, true); }
  add(BRACKET, DARK, done); s.arm = new THREE.Group(); s.arm.position.set(...PIVOT); s.arm.rotation.x = SHUT; s.arm.add(add(ROD, RIM, done), add(GRIP, RED, done)); fuse(s.arm); group.add(s.arm); fuse(group);
}
/** The conveyor that climbs into a new silo, on the map, with its foundations: g stands at the silo and is turned with it. */
export function drawRamp(g) { g.globalAlpha = 0.5; g.fillRect(-8, -2, 6, 2); g.globalAlpha = 1; g.fillStyle = '#4d5a66'; g.fillRect(-REACH, LANE - 0.35, REACH - UP, 0.7); }
export const point = (o, x, z) => ({ x: o.x + Math.cos(o.turn) * x + Math.sin(o.turn) * z, z: o.z - Math.sin(o.turn) * x + Math.cos(o.turn) * z });
/** Silos and the climbing part of the belts stand on stone foundations, in tiles of 2 by 2 metres. Those of older games have none, base says so. */
const tilesOf = s => corners.map(([a, b]) => [s.x + a, s.z + b]);
export const tilesUnder = ([x, z], [a, b]) => { const out = [], long = Math.hypot(a - x, b - z), mid = v => Math.floor(v / 2) * 2 + 1; for (let d = 0.6; d < long - 0.7; d += 0.5) { const t = [mid(x + (a - x) * d / long), mid(z + (b - z) * d / long)]; if (!out.some(o => o[0] === t[0] && o[1] === t[1])) out.push(t); } return out; };
/** Whether all foundations under something are finished. */
export const founded = (houses, tiles) => tiles.every(([x, z]) => { const p = houses.has('base', x, z, 0); return p && houses.done(p); });
/** Why foundations can't be where they are missing, or null. mat: 'stone', or null when those that are there can be of wood too. */
export function noBase(houses, tiles, things, mat = 'stone') {
  for (const [x, z] of tiles) { const p = houses.has('base', x, z, 0); if (p && mat && p.mat !== mat) return 'It needs stone foundations, there are wooden ones here'; if (houses.raised(x, z)) return 'Stairs or a raised floor are in the way'; const no = !p && houses.check('base', x, z, 0, things); if (no) return no; }
  return null;
}
/** Lays the blueprints of the ones that are missing, and gives how many. set: a number that they share with what stands on them. */
export function layBases(houses, tiles, set, mat = 'stone') { const gone = tiles.filter(([x, z]) => !houses.has('base', x, z, 0)); for (const [x, z] of gone) houses.join({ type: 'base', mat: mat ?? undefined, x, z, level: 0, set }); if (gone.length) houses.settle(); return gone.length; }
export const FIRST = 'Finish the stone foundations under it first';
export const same = (a, b) => !!a && !!b && Math.abs(a.x - b.x) < 0.1 && Math.abs(a.z - b.z) < 0.1;

/** Where a screen hangs: in the middle above the way through, right below the rim. Its side is 1 or -1. */
const HANG = [LOW - 0.12 - TALL / 2, 1.88], SIDES = [1, -1];

export class Silos {
  constructor(scene, saved, houses) { this.scene = scene; this.houses = houses; this.list = []; this.ghosts = SIDES.map(() => { const g = ghostDisplay(); g.object.visible = false; scene.add(g.object); return g; }); this.reset(saved); }
  reset(saved) { for (const s of this.list) { this.scene.remove(s.group); this.blank(s); } this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** kind: what is in it, or was put in last. n: how much. */
  make({ x, z, turn = 0, iron = 0, beam = 0, plank = 0, kind = null, n = 0, base = false, set, screens = [] }) {
    const s = { x, z, base, set, turn, iron, beam, plank, kind, n, screens: SIDES.filter(i => screens.includes(i)), picture: null, late: 0, flow: null, due: 0, pull: 0, group: new THREE.Group() }; s.group.position.set(x, groundAt(x, z), z); s.group.rotation.y = turn; this.dress(s); this.scene.add(s.group); return s;
  }
  save() { return this.list.map(({ x, z, turn, iron, beam, plank, kind, n, base, set, screens }) => ({ x, z, turn, beam, plank, kind, n, ...(iron && { iron }), ...(base && { base }), ...(set && { set }), ...(screens.length && { screens: [...screens] }) })); }
  dress(s) {
    arrange(s.group, s, GHOST); s.level = s.heap = s.fall = null; if (!this.done(s)) return;
    s.level = new THREE.Mesh(LEVEL, HEAPS.ore); s.heap = new THREE.Group(); s.heap.add(new THREE.Mesh(BED, HEAPS.ore), new THREE.Mesh(HEAP, HEAPS.ore)); s.group.add(s.level, s.heap); this.show(s);
    s.shown = []; this.hang(s);
  }
  /** Hangs up the screens it has, and takes down what is over. */
  hang(s) {
    s.group.remove(...s.shown); s.shown = []; if (!s.screens.length) return this.blank(s); s.picture ??= makePicture(); draw(s.picture, s.kind, s.n, FULL);
    for (const i of s.screens) { const g = makeDisplay(s.picture); g.position.set(0, HANG[0], i * HANG[1]); if (i < 0) g.rotation.y = Math.PI; s.group.add(g); s.shown.push(g); }
  }
  blank(s) { if (s.picture) dropPicture(s.picture); s.picture = null; }
  /** The places for a screen that the player is close to, as { s, side }, taken or not. They are reached from outside and from below. */
  slots(pos, taken) { return this.list.flatMap(s => this.done(s) ? SIDES.filter(i => s.screens.includes(i) === taken).map(side => ({ s, side })).filter(o => { const p = point(s, 0, o.side * HANG[1]); return Math.hypot(p.x - pos.x, p.z - pos.z) < 4.5 && ((pos.x - s.x) * Math.sin(s.turn) + (pos.z - s.z) * Math.cos(s.turn)) * o.side > 0.6; }) : []); }
  /** Where such a place can be looked at. gap: anywhere in the opening below it does too. */
  slotPoints({ s, side }, gap) { return (gap ? [1.2, 1.8, 2.4, 3, HANG[0]] : [HANG[0] - 0.25, HANG[0], HANG[0] + 0.25]).flatMap(y => [-0.55, 0, 0.55].map(x => ({ ...point(s, x, side * HANG[1]), y: s.group.position.y + y }))); }
  mount({ s, side }) { s.screens.push(side); this.hang(s); }
  unmount({ s, side }) { s.screens = s.screens.filter(i => i !== side); this.hang(s); }
  /** Shows where a screen could go at the closest silo. pos: null when the player has none in the hands. at: the place that is aimed at. */
  tease(pos, at) {
    let near = null, least = 12; if (pos) for (const s of this.list) { const d = Math.hypot(s.x - pos.x, s.z - pos.z); if (d < least && this.done(s) && s.screens.length < 2) { least = d; near = s; } } if (pos && at) near = at.s;
    this.ghosts.forEach((g, i) => { const side = SIDES[i], on = g.object.visible = !!near && !near.screens.includes(side); if (!on) return; const p = point(near, 0, side * HANG[1]); g.object.position.set(p.x, near.group.position.y + HANG[0], p.z); g.object.rotation.y = near.turn + (side < 0 ? Math.PI : 0); g.bright(at?.side === side); });
  }
  /** Shows how full it is. */
  show(s) {
    if (!s.level) return; const f = s.n / FULL, y = LOW + 0.25; s.level.visible = s.heap.visible = s.n > 0; if (!s.n) return;
    const mat = HEAPS[s.kind]; s.level.material = SHOWN[s.kind] ?? mat; for (const m of s.heap.children) m.material = mat; s.level.position.y = y; s.level.scale.y = 1.36 * f; s.heap.position.y = LOW + (TOP - LOW - 0.45) * f;
  }
  settle() { setPlaced('silos', this.list.flatMap(s => corners.slice(0, legs(s)).map(([a, b]) => ({ ...point(s, a * FOOT[0], b * FOOT[1]), r: 0.15, top: Infinity })))); }
  has(s, kind) { return kind === 'beam' ? beams(s) : s[kind]; }
  done(s) { return Object.keys(SILO).every(k => this.has(s, k) >= SILO[k]); }
  /** Whether what it stands on is finished. */
  founded(s) { return !s.base || founded(this.houses, tilesOf(s)); }
  /** Whether it stands on a foundation. */
  on(p) { return this.list.some(s => s.base && Math.abs(s.x - p.x) < 2 && Math.abs(s.z - p.z) < 2); }
  takes(s, kind) { return this.founded(s) && kind in SILO && this.has(s, kind) < SILO[kind]; }
  add(s, kind) { s[kind]++; this.dress(s); this.settle(); }
  left(s) { return !this.founded(s) ? `Silo: ${FIRST.toLowerCase()}` : `Silo: ${Math.floor(beams(s))} of ${SILO.beam} frame beams, ${s.plank} of ${SILO.plank} planks`; }
  remove(s) { this.scene.remove(s.group); this.blank(s); this.list.splice(this.list.indexOf(s), 1); this.settle(); const more = this.idle?.(s) ?? {}; return { ...more, iron: s.iron + (more.iron ?? 0), beam: s.beam + (more.beam ?? 0), plank: s.plank + (more.plank ?? 0), ...(s.screens.length && { screen: s.screens.length }) }; }
  /** set: a number for it and the foundations that come with it. */
  lay(x, z, turn, set) { const n = layBases(this.houses, tilesOf({ x, z }), set); this.list.push(this.make({ x, z, turn, base: true, set: n ? set : undefined })); this.settle(); return n; }
  check(x, z, turn, things) {
    const s = { x, z, turn }, spots = [-1.75, -0.9, 0, 0.9, 1.75].flatMap(a => [-1.75, -0.9, 0, 0.9, 1.75].map(b => point(s, a, b)));
    if (this.houses.list.some(p => !p.level && !['base', 'stairs'].includes(p.type) && Math.abs(p.x - x) < 2 && Math.abs(p.z - z) < 2)) return 'A wall is in the way';
    return noBase(this.houses, tilesOf({ x, z }), things) ?? (spots.some(p => obstaclesNear(p.x, p.z).some(o => !o.house && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.4) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.5)) ? 'Something is in the way' : null);
  }
  /** Why the way through a silo has to stay free, or null. */
  keep(c) { return this.list.some(s => Math.abs(s.x - c.x) < 1.95 + c.hw && Math.abs(s.z - c.z) < 1.95 + c.hl) ? 'Keep the way through the silo free' : null; }
  points(s) { const y = s.group.position.y; return [...corners.flatMap(([a, b]) => [0.6, 1.2, 1.8, 2.6].map(h => ({ ...point(s, a * FOOT[0], b * FOOT[1]), y: y + h }))), { x: s.x, z: s.z, y: y + MOUTH }]; }
  /** Where the grip of the lever is now. */
  grip(s) { const a = s.arm.rotation.x, p = point(s, PIVOT[0] + 0.04, PIVOT[2] + Math.sin(a) * ARM); return { ...p, y: s.group.position.y + PIVOT[1] + Math.cos(a) * ARM }; }
  /** Where the lever can be looked at. It stays the same while the arm swings, so that pulling it doesn't take it out of sight. */
  lever(s) { return [[1.2, 0], [1.5, 0.05], [1.8, 0.15], [1.2, -0.3], [1.1, -0.55]].map(([y, z]) => ({ ...point(s, PIVOT[0] + 0.04, PIVOT[2] + z), y: s.group.position.y + y })); }
  /** Whether a place is close enough to the lever, and on its side of the silo. */
  atLever(s, pos) { const p = point(s, PIVOT[0], PIVOT[2] - 0.2), dx = pos.x - s.x, dz = pos.z - s.z; return this.done(s) && Math.hypot(p.x - pos.x, p.z - pos.z) < 1.9 && Math.cos(s.turn) * dx - Math.sin(s.turn) * dz > FOOT[0]; }
  /** Holds the one whose lever is pulled open above a vehicle, and shuts the others. */
  open(s, c) { for (const o of this.list) { const to = o === s ? c : null; if (o.flow !== to) { o.flow = to; o.due = 0; } } }
  reach(pos) { return this.list.filter(s => Math.hypot(s.x - pos.x, s.z - pos.z) < 3.9 && corners.some(([a, b]) => { const p = point(s, a * FOOT[0], b * FOOT[1]); return Math.hypot(p.x - pos.x, p.z - pos.z) < 1.9; })); }
  clearings() { return this.list.map(s => ({ x: s.x, z: s.z, wide: 2.8 })); }
  /** Whether the opening is above the bed of a vehicle. kit: the vehicles it is one of. */
  over(s, kit, c) {
    const top = kit.topOf(c); if (!top || top.closed || !this.done(s)) return false; const m = kit.place(c, 0, top.mid), a = kit.along(c), dx = s.x - m.x, dz = s.z - m.z;
    return Math.abs(dx * Math.cos(a) - dz * Math.sin(a)) < top.wide + 0.1 && Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < top.long + 0.1;
  }
  take(s) { if (!s.n) return null; s.n--; this.show(s); return s.kind; }
  put(s, kind) { s.kind = kind; s.n++; this.show(s); }
  /** Pours onto the vehicles that open() told it to. under(s): the one below it, as [kit, vehicle], or null. */
  update(dt, pos, far, under) {
    for (const s of this.list) {
      s.group.visible = Math.hypot(s.x - pos.x, s.z - pos.z) < far; if (s.picture && s.group.visible && (s.late -= dt) <= 0) { s.late = 0.2; draw(s.picture, s.kind, s.n, FULL); } if (s.pull !== (s.flow ? 1 : 0)) { s.pull = s.flow ? Math.min(1, s.pull + dt * 5) : Math.max(0, s.pull - dt * 5); s.arm.rotation.x = SHUT + (OPEN - SHUT) * s.pull * s.pull * (3 - 2 * s.pull); } if (!s.flow) { if (s.fall) s.fall.visible = false; continue; }
      const at = under(s), [kit, c] = at ?? []; let stop = !at || c !== s.flow ? 'gone' : !s.n ? 'empty' : null; s.due += dt * FLOW;
      while (!stop && s.due >= 1) { s.due--; if (!s.n) stop = 'empty'; else if (!kit.fits(c, s.kind)) stop = 'full'; else { const { kind } = s, it = settled(kit, c, kind); this.take(s); kit.put(c, it); } }
      if (stop) { s.flow = null; s.due = 0; if (s.fall) s.fall.visible = false; continue; }
      if (!s.fall || s.fall.kind !== s.kind) { if (s.fall) s.group.remove(s.fall); const o = handItem(s.kind); s.fall = new THREE.InstancedMesh(o.geometry, o.material, 12); s.fall.kind = s.kind; s.fall.frustumCulled = false; s.group.add(s.fall); }
      s.fall.visible = true; const m = new THREE.Matrix4(), low = kit.topOf(c).high + 0.2; s.age = ((s.age ?? 0) + dt * 2.4) % 1;
      for (let i = 0; i < 12; i++) { const f = ((i / 12 + s.age) % 1) ** 1.6; s.fall.setMatrixAt(i, m.makeRotationY(i * 2 + f * 3).setPosition(Math.sin(i * 4.1) * 0.22, MOUTH - f * (MOUTH - low), Math.cos(i * 2.7) * 0.22)); } s.fall.instanceMatrix.needsUpdate = true;
    }
  }
}
/** Where a piece that pours down comes to lie on a bed: the lowest place, all over it, so that the load stays flat. */
function settled(kit, c, kind) {
  if (kit.topOf(c).bulk) return kit.stow(c, kind);
  const { wide, long } = kit.topOf(c), step = 0.24, nx = Math.max(1, Math.floor((wide * 2 - 0.2) / step)), nz = Math.max(1, Math.floor((long * 2 - 0.2) / step)), high = new Float32Array((nx + 1) * (nz + 1));
  const X = i => -wide + 0.1 + i * (wide * 2 - 0.2) / nx, Z = j => -long + 0.1 + j * (long * 2 - 0.2) / nz;
  for (const o of c.load) {
    const big = isLong(o.kind) || isSnap(o.kind); if (big) { for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (Math.abs(X(i) - o.x) < 0.5 && Math.abs(Z(j) - o.z) < 0.9) high[i * (nz + 1) + j] = Math.max(high[i * (nz + 1) + j], kit.rest(kind, X(i), Z(j), [o])); continue; }
    const i = Math.round((o.x + wide - 0.1) / (wide * 2 - 0.2) * nx), j = Math.round((o.z + long - 0.1) / (long * 2 - 0.2) * nz); if (i >= 0 && j >= 0 && i <= nx && j <= nz) high[i * (nz + 1) + j] = Math.max(high[i * (nz + 1) + j], o.y + 0.13);
  }
  let best = 0, least = Infinity; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const cost = high[i * (nz + 1) + j] + Math.hypot(X(i), Z(j)) * 0.004; if (cost < least) { least = cost; best = i * (nz + 1) + j; } }
  const i = Math.floor(best / (nz + 1)), j = best % (nz + 1); return { kind, x: X(i), z: Z(j), y: high[best], turn: (c.load.length * 2.4) % 6.28 };
}
