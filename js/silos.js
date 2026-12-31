// Silos on legs. Conveyors fill them, see belts.js: what is broken off the rock of a mine rides up into the silo.
// Trucks and trailers stop between the legs, and what is in the silo pours onto their bed. That was the first kind, and older games still have it.
// The one that is built now is long: a grate to tip loads on, the silo next to it with a belt that leads in, and a pipe on the other side that loads vehicles.
import * as THREE from 'three';
import { groundAt, join, lumpy, obstaclesNear, setPlaced, setStrips } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { fuse } from './fuse.js';
import { handItem, isLong, isSnap } from './items.js';
import { HEAPS, isBulk, massOf } from './bulk.js';
import { TALL, draw, dropPicture, ghostDisplay, makeDisplay, makePicture } from './displays.js';

/** What a silo is made of, how much fits in it, and how many pieces a second pour out. */
export const SILO = { beam: 4, plank: 8 }, LONG = { beam: 8, plank: 12 }, needsOfSilo = s => s.long ? LONG : SILO, FULL = 1500, FLOW = 75;      // as much as the tipper trailer carries, in 20 seconds
const paint = color => new THREE.MeshLambertMaterial({ color, flatShading: true });
export const STEEL = paint('#4d5a66'), BELT = paint('#2f2d30');
const WALL = paint('#1c6a82'), RIM = paint('#d8cfba'), RED = paint('#c8392b'), DARK = paint('#1d2a30');
const FOOT = [1.75, 1.6], MOUTH = 2.87, TOP = 6.15, LOW = 4.3;      // FOOT: where the legs are, across and along the way through. MOUTH: how high the opening is that it pours from. LOW and TOP: the walls
export const UP = 1.45, LANE = -0.5, REACH = 8.5;                   // a belt climbs to UP metres beside the middle, in LANE on one side, from REACH metres, clear of the foundations, so that others can join from the sides. Both are in the middle of a square of the grid, where other conveyors are too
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

// ---------- the long one: x from -6 to 6 and z from -2 to 2 ----------
export const PIT = -4, PIPE = 4, INLET = [-0.5, -1.5];      // the middles of the grate and of the lane under the pipe, and the square with the belt that leads in
const MID = 0.45, WIDE = 1.45, FLAT = WIDE * Math.cos(Math.PI / 12), TALLER = 6.4, POST = 5.75, BEAM = 4.95, WINDOW = [3.2, 2.7], AT = [POST + 0.2, 1.2, 0];      // the round part: its middle, how far its corners and its sides are out, and its height. WINDOW: where the slots begin that show how full it is, and how high they are
const round = (r, h, y, more = {}) => { const g = new THREE.CylinderGeometry(more.top ?? r, r, h, 12, 1, more.open ?? false, -Math.PI / 12); return g.translate(0, y + h / 2, MID); };
const tube = (a, b, r) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), g = new THREE.CylinderGeometry(r, r, v.length(), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); return g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
/** What each frame beam becomes, as [shape, material]: the frame of the grate and its bars, what lifts loads from the grate and from the belt to the top, the portal, and the pipe. */
const FRAMES = [
  [[join([-1.88, 1.88].flatMap(s => [box(4, 0.07, 0.24, PIT, 0.035, s), box(0.24, 0.07, 3.52, PIT + s, 0.035, 0)])), RIM]],
  [[box(3.52, 0.02, 3.52, PIT, 0.012, 0), DARK], [join([...Array.from({ length: 11 }, (_, i) => box(0.1, 0.05, 3.52, PIT - 1.6 + i * 0.32, 0.035, 0)), box(3.52, 0.052, 0.1, PIT, 0.036, -0.6), box(3.52, 0.052, 0.1, PIT, 0.036, 0.6)]), STEEL]],
  [[join([box(0.5, TALLER + 0.35, 0.5, -1.6, (TALLER + 0.35) / 2, 1.6), bar([-1.6, TALLER + 0.2, 1.6], [-0.35, TALLER + 0.62, 0.7], 0.42)]), STEEL], [box(0.62, 0.6, 0.62, -1.6, 0.3, 1.6), RIM]],
  [[join([box(0.8, TALLER + 0.35, 0.42, INLET[0], (TALLER + 0.35) / 2, -0.77), bar([INLET[0], TALLER + 0.2, -0.77], [-0.2, TALLER + 0.62, 0.1], 0.42)]), STEEL], [join([box(0.96, 0.12, 0.12, INLET[0], 0.95, -1), box(0.12, 0.95, 0.12, INLET[0] - 0.42, 0.475, -1), box(0.12, 0.95, 0.12, INLET[0] + 0.42, 0.475, -1)]), RIM], [box(0.72, 0.62, 0.03, INLET[0], 0.58, -0.985), DARK]],
  [[join([box(0.2, BEAM, 0.2, POST, BEAM / 2, 0), box(0.5, 0.06, 0.5, POST, 0.03, 0)]), STEEL]],
  [[join([bar([1.2, BEAM, 0.15], [POST + 0.1, BEAM, 0], 0.18), bar([POST, BEAM - 1.1, 0], [POST - 1, BEAM, 0], 0.1)]), STEEL]],
  [[tube([1, 5, 0.25], [PIPE, 3.75, 0], 0.27), WALL]],
  [[join([tube([PIPE, 3.95, 0], [PIPE, MOUTH + 0.2, 0], 0.32), bar([PIPE - 0.3, 3.8, 0], [PIPE - 0.3, BEAM, 0], 0.06), bar([PIPE + 0.3, 3.8, 0], [PIPE + 0.3, BEAM, 0], 0.06)]), WALL], [tube([PIPE, MOUTH + 0.22, 0], [PIPE, MOUTH, 0], 0.4), DARK]],
];
const STAVES = Array.from({ length: 12 }, (_, i) => { const g = new THREE.CylinderGeometry(WIDE, WIDE, TALLER, 1, 1, true, (i - 0.5) * Math.PI / 6, Math.PI / 6); return g.translate(0, TALLER / 2, MID); });
const CAP = round(WIDE + 0.16, 0.85, TALLER, { top: 0.22 }), BANDS = join([round(WIDE + 0.05, 0.16, 0), round(WIDE + 0.05, 0.12, WINDOW[0] - 0.22), round(WIDE + 0.05, 0.12, TALLER - 0.2)]);
/** Three slots around it, so that one can be seen from the grate, from the belt and from the pipe. */
const SLOTS = [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6], onFace = (a, g) => g.rotateY(a).translate(0, 0, MID), DEEP = FLAT + 0.02;
const FRAME2 = join(SLOTS.flatMap(a => [...[-1, 1].map(k => onFace(a, box(0.06, WINDOW[1] + 0.1, 0.08, k * 0.25, WINDOW[0] + WINDOW[1] / 2, DEEP))), ...[0, 1].map(k => onFace(a, box(0.56, 0.06, 0.08, 0, WINDOW[0] + k * WINDOW[1], DEEP)))]));
const SLOT2 = join(SLOTS.map(a => onFace(a, box(0.46, WINDOW[1], 0.04, 0, WINDOW[0] + WINDOW[1] / 2, DEEP)))), LEVEL2 = join(SLOTS.map(a => onFace(a, box(0.36, 1, 0.05, 0, 0.5, DEEP + 0.015))));
/** Draws one on the map, turned with it, around its middle. */
export function drawSilo(g) {
  g.fillStyle = '#d8cfba'; g.fillRect(-6, -2, 12, 4); g.fillStyle = '#1d2a30'; g.fillRect(-5.8, -1.8, 3.6, 3.6); g.strokeStyle = '#8b98a3'; g.lineWidth = 0.18; g.beginPath(); for (let x = -5.2; x < -2.4; x += 0.6) { g.moveTo(x, -1.8); g.lineTo(x, 1.8); } g.stroke();
  g.fillStyle = '#4d5a66'; g.fillRect(INLET[0] - 0.4, -2, 0.8, 1.2); g.fillStyle = '#1c6a82'; g.beginPath(); g.arc(0, MID, WIDE, 0, 7); g.fill(); g.fillRect(1, -0.25, PIPE - 1, 0.5); g.beginPath(); g.arc(PIPE, 0, 0.55, 0, 7); g.fill();
}

/** How many beams one has. Silos were made of eight iron bars once: two of those count as a beam. legs: how many legs stand. */
const beams = s => s.beam + s.iron / 2, legs = s => Math.min(4, s.beam + s.iron), solid = s => s.beam + s.plank > 0;
/** Where its lever turns, and where its pipe ends. */
const pivot = s => s.long ? AT : PIVOT, mouth = s => s.long ? point(s, PIPE, 0) : s;
function arrangeLong(group, s, ghost) {
  group.clear(); const add = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); return m; };
  FRAMES.forEach((parts, i) => { for (const [g, mat] of parts) add(g, mat, s.beam > i); }); STAVES.forEach((g, i) => add(g, WALL, s.plank > i));
  const done = s.beam >= LONG.beam && s.plank >= LONG.plank; add(CAP, STEEL, done); if (done) { add(BANDS, RIM, true); add(FRAME2, RIM, true); add(SLOT2, PALE, true); }
  add(BRACKET.clone().translate(AT[0] - PIVOT[0], 0, AT[2] - PIVOT[2]), DARK, done); s.arm = new THREE.Group(); s.arm.position.set(...AT); s.arm.rotation.x = SHUT; s.arm.add(add(ROD, RIM, done), add(GRIP, RED, done)); fuse(s.arm); group.add(s.arm); fuse(group);
}
function arrange(group, s, ghost) {
  const { plank } = s, whole = beams(s);
  group.clear(); const add = (geo, mat, real) => { const m = new THREE.Mesh(geo, real ? mat : ghost); m.castShadow = m.receiveShadow = real; group.add(m); return m; };
  LEGS.forEach((g, i) => add(g, STEEL, legs(s) > i)); FUNNEL.forEach((g, i) => add(g, DARK, whole >= i + 1)); WALLS.forEach((g, i) => add(g, WALL, plank > i));
  const done = whole >= SILO.beam && plank >= SILO.plank; if (done) { add(RIMS, RIM, true); add(FRAME, RIM, true); add(SLOT, PALE, true); }
  add(BRACKET, DARK, done); s.arm = new THREE.Group(); s.arm.position.set(...PIVOT); s.arm.rotation.x = SHUT; s.arm.add(add(ROD, RIM, done), add(GRIP, RED, done)); fuse(s.arm); group.add(s.arm); fuse(group);
}
export const point = (o, x, z) => ({ x: o.x + Math.cos(o.turn) * x + Math.sin(o.turn) * z, z: o.z - Math.sin(o.turn) * x + Math.cos(o.turn) * z });
/** Silos and the climbing part of the belts stand on stone foundations, in tiles of 2 by 2 metres. Those of older games have none, base says so. */
export const tilesOf = s => s.long ? [-5, -3, -1, 1, 3, 5].flatMap(a => [-1, 1].map(b => { const p = point(s, a, b); return [Math.round(p.x), Math.round(p.z)]; })) : corners.map(([a, b]) => [s.x + a, s.z + b]);
/** Where a place is, seen from the middle of a silo and turned with it. */
const own = (s, p) => { const dx = p.x - s.x, dz = p.z - s.z, c = Math.cos(s.turn), n = Math.sin(s.turn); return { x: dx * c - dz * n, z: dx * n + dz * c }; };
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
/** The same for any silo: on a long one they hang on the round part, one towards the pipe and one towards the grate. */
const hung = (s, side) => s.long ? { x: side * (FLAT + 0.05), y: 2.3, z: MID, turn: side * Math.PI / 2 } : { x: 0, y: HANG[0], z: side * HANG[1], turn: side < 0 ? Math.PI : 0 };
/** The grate of a long silo, for whatever tips a load on it. It is used like a bunker, see bunkers.js: what goes in ends up in the silo. */
class Pit {
  constructor(s, kits) { const p = point(s, PIT, 0); Object.assign(this, { s, kits, x: p.x, z: p.z, turn: s.turn, pit: true, from: null, due: 0, group: new THREE.Group() }); this.group.position.set(PIT, 0, 0); }
  get n() { return this.s.n; }
  get kind() { return this.s.kind; }
}

export class Silos {
  constructor(scene, saved, houses) { this.scene = scene; this.houses = houses; this.list = []; this.ghosts = SIDES.map(() => { const g = ghostDisplay(); g.object.visible = false; scene.add(g.object); return g; }); this.reset(saved); }
  reset(saved) { for (const s of this.list) { this.scene.remove(s.group); this.blank(s); } this.list = (saved ?? []).map(s => this.make(s)); this.settle(); }
  /** kind: what is in it, or was put in last. n: how much. */
  make({ x, z, turn = 0, iron = 0, beam = 0, plank = 0, kind = null, n = 0, base = false, set, screens = [], long = false }) {
    const s = { long, x, z, base, set, turn, iron, beam, plank, kind, n, screens: SIDES.filter(i => screens.includes(i)), picture: null, late: 0, flow: null, due: 0, pull: 0, group: new THREE.Group() }; s.group.position.set(x, groundAt(x, z), z); s.group.rotation.y = turn; if (long) s.pit = new Pit(s, this); this.dress(s); this.scene.add(s.group); return s;
  }
  save() { return this.list.map(({ long, x, z, turn, iron, beam, plank, kind, n, base, set, screens }) => ({ ...(long && { long }), x, z, turn, beam, plank, kind, n, ...(iron && { iron }), ...(base && { base }), ...(set && { set }), ...(screens.length && { screens: [...screens] }) })); }
  dress(s) {
    (s.long ? arrangeLong : arrange)(s.group, s, GHOST); s.level = s.heap = s.fall = null; if (s.pit) s.group.add(s.pit.group); if (!this.done(s)) return;
    if (s.long) { s.level = new THREE.Mesh(LEVEL2, HEAPS.ore); s.group.add(s.level); this.show(s); s.shown = []; return this.hang(s); }
    s.level = new THREE.Mesh(LEVEL, HEAPS.ore); s.heap = new THREE.Group(); s.heap.add(new THREE.Mesh(BED, HEAPS.ore), new THREE.Mesh(HEAP, HEAPS.ore)); s.group.add(s.level, s.heap); this.show(s);
    s.shown = []; this.hang(s);
  }
  /** Hangs up the screens it has, and takes down what is over. */
  hang(s) {
    s.group.remove(...s.shown); s.shown = []; if (!s.screens.length) return this.blank(s); s.picture ??= makePicture(); draw(s.picture, s.kind, s.n, FULL);
    for (const i of s.screens) { const g = makeDisplay(s.picture, !s.long), h = hung(s, i); g.position.set(h.x, h.y, h.z); g.rotation.y = h.turn; s.group.add(g); s.shown.push(g); }
  }
  blank(s) { if (s.picture) dropPicture(s.picture); s.picture = null; }
  /** The places for a screen that the player is close to, as { s, side }, taken or not. They are reached from outside and from below. */
  slots(pos, taken) { return this.list.flatMap(s => this.done(s) ? SIDES.filter(i => s.screens.includes(i) === taken).map(side => ({ s, side })).filter(o => { const h = hung(s, o.side), p = point(s, h.x, h.z); return Math.hypot(p.x - pos.x, p.z - pos.z) < 4.5 && (s.long ? own(s, pos).x * o.side > 1.6 : ((pos.x - s.x) * Math.sin(s.turn) + (pos.z - s.z) * Math.cos(s.turn)) * o.side > 0.6); }) : []); }
  /** Where such a place can be looked at. gap: anywhere in the opening below it does too. */
  slotPoints({ s, side }, gap) { const h = hung(s, side); return (gap && !s.long ? [1.2, 1.8, 2.4, 3, h.y] : [h.y - 0.25, h.y, h.y + 0.25]).flatMap(y => [-0.55, 0, 0.55].map(d => ({ ...(s.long ? point(s, h.x, h.z + d) : point(s, d, h.z)), y: s.group.position.y + y }))); }
  mount({ s, side }) { s.screens.push(side); this.hang(s); }
  unmount({ s, side }) { s.screens = s.screens.filter(i => i !== side); this.hang(s); }
  /** Shows where a screen could go at the closest silo. pos: null when the player has none in the hands. at: the place that is aimed at. */
  tease(pos, at) {
    let near = null, least = 12; if (pos) for (const s of this.list) { const d = Math.hypot(s.x - pos.x, s.z - pos.z); if (d < least && this.done(s) && s.screens.length < 2) { least = d; near = s; } } if (pos && at) near = at.s;
    this.ghosts.forEach((g, i) => { const side = SIDES[i], on = g.object.visible = !!near && !near.screens.includes(side); if (!on) return; const h = hung(near, side), p = point(near, h.x, h.z); g.object.position.set(p.x, near.group.position.y + h.y, p.z); g.object.rotation.y = near.turn + h.turn; g.object.children.forEach((m, i) => { m.visible = !i || !near.long; }); g.bright(at?.side === side); });
  }
  /** Shows how full it is. */
  show(s) {
    if (!s.level) return; const f = s.n / FULL, y = LOW + 0.25; s.level.visible = s.n > 0; if (s.heap) s.heap.visible = s.n > 0; if (!s.n) return;
    if (s.long) { s.level.material = SHOWN[s.kind] ?? HEAPS[s.kind]; s.level.position.y = WINDOW[0] + 0.05; s.level.scale.y = (WINDOW[1] - 0.1) * Math.max(0.01, f); return; }
    const mat = HEAPS[s.kind]; s.level.material = SHOWN[s.kind] ?? mat; for (const m of s.heap.children) m.material = mat; s.level.position.y = y; s.level.scale.y = 1.36 * f; s.heap.position.y = LOW + (TOP - LOW - 0.45) * f;
  }
  settle() { setPlaced('silos', this.list.flatMap(s => s.long ? solid(s) ? [[0, MID, WIDE], [-1.6, 1.6, 0.3], [INLET[0], -0.75, 0.3], [POST, 0, 0.14]].map(([a, b, r]) => ({ ...point(s, a, b), r, top: Infinity })) : [] : corners.slice(0, legs(s)).map(([a, b]) => ({ ...point(s, a * FOOT[0], b * FOOT[1]), r: 0.15, top: Infinity })))); }
  has(s, kind) { return kind === 'beam' ? beams(s) : s[kind]; }
  done(s) { const all = needsOfSilo(s); return Object.keys(all).every(k => this.has(s, k) >= all[k]); }
  /** Whether what it stands on is finished. */
  founded(s) { return !s.base || founded(this.houses, tilesOf(s)); }
  /** Whether it stands on a foundation. */
  on(p) { return this.list.some(s => s.long ? tilesOf(s).some(([x, z]) => Math.abs(x - p.x) < 0.1 && Math.abs(z - p.z) < 0.1) : s.base && Math.abs(s.x - p.x) < 2 && Math.abs(s.z - p.z) < 2); }
  takes(s, kind) { return this.founded(s) && kind in SILO && this.has(s, kind) < needsOfSilo(s)[kind]; }
  /** ready(s) is set from outside, for when one is finished. */
  add(s, kind) { s[kind]++; this.dress(s); this.settle(); if (this.done(s)) this.ready?.(s); }
  left(s) { return !this.founded(s) ? `Silo: ${FIRST.toLowerCase()}` : `Silo: ${Math.floor(beams(s))} of ${needsOfSilo(s).beam} frame beams, ${s.plank} of ${needsOfSilo(s).plank} planks`; }
  remove(s) { this.scene.remove(s.group); this.blank(s); this.list.splice(this.list.indexOf(s), 1); this.settle(); const more = this.idle?.(s) ?? {}; return { ...more, iron: s.iron + (more.iron ?? 0), beam: s.beam + (more.beam ?? 0), plank: s.plank + (more.plank ?? 0), ...(s.screens.length && { screen: s.screens.length }) }; }
  /** set: a number for it and the foundations that come with it. */
  lay(x, z, turn, set, long = false) { const n = layBases(this.houses, tilesOf({ x, z, turn, long }), set); this.list.push(this.make({ long, x, z, turn, base: true, set: n ? set : undefined })); this.settle(); return n; }
  check(x, z, turn, things, long = false) {
    const s = { x, z, turn, long }, spots = (long ? Array.from({ length: 14 }, (_, i) => -5.85 + i * 0.9) : [-1.75, -0.9, 0, 0.9, 1.75]).flatMap(a => [-1.75, -0.9, 0, 0.9, 1.75].map(b => point(s, a, b)));
    if (this.houses.list.some(p => !p.level && !['base', 'stairs'].includes(p.type) && (long ? Math.abs(own(s, p).x) < 6 && Math.abs(own(s, p).z) < 2 : Math.abs(p.x - x) < 2 && Math.abs(p.z - z) < 2))) return 'A wall is in the way';
    return noBase(this.houses, tilesOf(s), things) ?? (spots.some(p => obstaclesNear(p.x, p.z).some(o => !o.house && Math.hypot(o.x - p.x, o.z - p.z) < o.r + 0.4) || things.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 0.5)) ? 'Something is in the way' : null);
  }
  /** Why the way through a silo has to stay free, or null. */
  keep(c) {
    for (const s of this.list) if (s.long) { const p = own(s, c), q = Math.abs(Math.sin(s.turn)) > 0.5, [w, l] = q ? [c.hl, c.hw] : [c.hw, c.hl]; if (Math.abs(p.z) < 1.95 + l) { if (Math.abs(p.x - PIT) < 1.95 + w) return 'Keep the grate of the silo free'; if (Math.abs(p.x - PIPE) < 1.95 + w) return 'Keep the way under the pipe of the silo free'; } }
    return this.list.some(s => !s.long && Math.abs(s.x - c.x) < 1.95 + c.hw && Math.abs(s.z - c.z) < 1.95 + c.hl) ? 'Keep the way through the silo free' : null;
  }
  points(s) {
    const y = s.group.position.y; if (s.long) return [...Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).flatMap(a => [0.4, 1, 1.6, 2.2, 2.9].map(h => ({ ...point(s, Math.sin(a) * WIDE, MID + Math.cos(a) * WIDE), y: y + h }))), ...[0.5, 1.7, 2.3].map(h => ({ ...point(s, POST, 0), y: y + h })), ...(this.done(s) ? [] : [-5.4, -4.5, -3.5, -2.6].flatMap(a => [-1.4, -0.5, 0.5, 1.4].map(b => ({ ...point(s, a, b), y: y + 0.05 }))))];
    return [...corners.flatMap(([a, b]) => [0.6, 1.2, 1.8, 2.6].map(h => ({ ...point(s, a * FOOT[0], b * FOOT[1]), y: y + h }))), { x: s.x, z: s.z, y: y + MOUTH }];
  }
  /** Where the grip of the lever is now. */
  grip(s) { const a = s.arm.rotation.x, at = pivot(s), p = point(s, at[0] + 0.04, at[2] + Math.sin(a) * ARM); return { ...p, y: s.group.position.y + at[1] + Math.cos(a) * ARM }; }
  /** Where the lever can be looked at. It stays the same while the arm swings, so that pulling it doesn't take it out of sight. */
  lever(s) { return [[1.2, 0], [1.5, 0.05], [1.8, 0.15], [1.2, -0.3], [1.1, -0.55]].map(([y, z]) => ({ ...point(s, pivot(s)[0] + 0.04, pivot(s)[2] + z), y: s.group.position.y + y })); }
  /** Whether a place is close enough to the lever, and on its side of the silo. */
  atLever(s, pos) { const at = pivot(s), p = point(s, at[0], at[2] - 0.2), dx = pos.x - s.x, dz = pos.z - s.z; return this.done(s) && Math.hypot(p.x - pos.x, p.z - pos.z) < 1.9 && Math.cos(s.turn) * dx - Math.sin(s.turn) * dz > (s.long ? POST - 0.15 : FOOT[0]); }
  /** Holds the one whose lever is pulled open above a vehicle, and shuts the others. */
  open(s, c) { for (const o of this.list) { const to = o === s ? c : null; if (o.flow !== to) { o.flow = to; o.due = 0; } } }
  reach(pos) { return this.list.filter(s => s.long ? this.beside(s, pos) : Math.hypot(s.x - pos.x, s.z - pos.z) < 3.9 && corners.some(([a, b]) => { const p = point(s, a * FOOT[0], b * FOOT[1]); return Math.hypot(p.x - pos.x, p.z - pos.z) < 1.9; })); }
  beside(s, pos) { const p = own(s, pos); return Math.hypot(p.x, p.z - MID) < WIDE + 1.9 || Math.hypot(p.x - POST, p.z) < 1.9 || !this.done(s) && Math.hypot(Math.max(0, Math.abs(p.x) - 6), Math.max(0, Math.abs(p.z) - 2)) < 1.5; }
  clearings() { return this.list.flatMap(s => (s.long ? [PIT, 0, PIPE] : [0]).map(a => ({ ...point(s, a, 0), wide: 2.8 }))); }
  // ---------- the grate ----------
  /** Whether a place is on the grate of one. */
  onPit(s, p, more = 0) { const at = own(s, p); return Math.abs(at.x - PIT) < 1.8 + more && Math.abs(at.z) < 1.8 + more; }
  /** The grate at a place, or null. */
  pitAt(p, more = 0) { return this.list.find(s => s.long && this.done(s) && this.onPit(s, p, more))?.pit ?? null; }
  pits() { return this.list.filter(s => s.long && this.done(s)).map(s => s.pit); }
  /** Whether a kind of thing goes into one. holds(s) is set from outside: what the conveyors bring when it is empty, or null. */
  fits(s, kind) { return this.done(s) && isBulk(kind) && s.n < FULL && (s.n ? s.kind : this.holds?.(s) ?? kind) === kind; }
  refusal(s) { return s.n >= FULL ? 'The silo is full' : `This silo is for ${massOf(s.n ? s.kind : this.holds?.(s) ?? s.kind)}`; }
  /** The grates that the player is close to, and where they can be looked at. */
  pitsNear(pos) { return this.pits().filter(t => Math.hypot(...Object.values(own(t, pos)).map(v => Math.max(0, Math.abs(v) - 1.8))) < 1.7); }
  pitPoints(t) { return [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].flatMap(a => [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map(b => ({ ...point(t, a, b), y: t.s.group.position.y + 0.05 }))); }
  /** What lies loose on a grate falls through it. */
  sweep(dt, items) {
    if ((this.wait = (this.wait ?? 0) - dt) > 0) return; this.wait = 0.4; const gone = [];
    for (const { s } of this.pits()) for (const it of items.loose) if (it.y < 0.7 && isBulk(it.kind) && !items.sinking.has(it) && this.onPit(s, it, 0.15) && this.fits(s, it.kind)) { gone.push(it); this.put(s, it.kind); }
    if (gone.length) items.lift(gone);
  }
  /** Whether the opening is above the bed of a vehicle. kit: the vehicles it is one of. */
  over(s, kit, c) {
    const top = kit.topOf(c); if (!top || top.closed || !this.done(s)) return false; const m = kit.place(c, 0, top.mid), a = kit.along(c), out = mouth(s), dx = out.x - m.x, dz = out.z - m.z;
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
      for (let i = 0; i < 12; i++) { const f = ((i / 12 + s.age) % 1) ** 1.6; s.fall.setMatrixAt(i, m.makeRotationY(i * 2 + f * 3).setPosition((s.long ? PIPE : 0) + Math.sin(i * 4.1) * 0.22, MOUTH - f * (MOUTH - low), Math.cos(i * 2.7) * 0.22)); } s.fall.instanceMatrix.needsUpdate = true;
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
