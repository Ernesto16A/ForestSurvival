// Things to pick up by hand: sticks and stones. The world decides where they lie, this file keeps track of what was moved.
import * as THREE from 'three';
import { SQUARE, clear, groundAt, itemsOf, join, allNear, setClearings, setPlaced } from './world.js';

const REACH = 1.8, THICK = 0.32, THIRD = 1 / 3, LONG = 2, BOARD = 0.05, WIDTH = 0.5;      // Everything that is carried by the piece is a whole or half metre big, as on the grid: planks 0.5 by 2, crates 1 by 0.5, pallets 1 by 2. Logs are 2 long too, and three side by side fill a metre, see THIRD. They are drawn a little smaller, so that they don't touch. THICK and LONG: a log. BOARD: how thick a plank is, WIDTH: how wide
const rod = (r1, r2, long, x, y, turn) => { const g = new THREE.CylinderGeometry(r1, r2, long, 6); g.rotateZ(turn); g.translate(x, y, 0); return g; };
/** Sticks lie along their own y axis, stones are round. low: how high the middle is when lying on the ground. */
export const KINDS = {
  stick: { name: 'stick', color: '#b98a58', low: 0.035, lying: Math.PI / 2, geo: join([rod(0.027, 0.034, 0.42, 0.012, -0.2, 0.06), rod(0.018, 0.027, 0.4, 0.014, 0.19, -0.09), rod(0.009, 0.015, 0.2, 0.085, 0.12, -0.75)]) },
  stone: { name: 'stone', color: '#b3aea2', low: 0.07, lying: 0, geo: (() => { const g = new THREE.IcosahedronGeometry(0.115, 1); g.scale(1.15, 0.78, 0.95); return g; })() },
};
/** [shape, colour] pairs without sides in the same plane. */
function cleared(parts) { const shapes = clear(parts.map(p => p[0]), parts.map(p => p[1])); return parts.map(([, c], i) => [shapes[i], c]); }
/** Joins shapes of different colours into one. */
function joinColored(parts) {
  const g = join(parts.map(p => p[0]), parts.map(p => p[1])), color = [];
  for (const [geo, c] of parts) { const { r, g, b } = new THREE.Color(c); for (let i = 0; i < (geo.index ?? geo.attributes.position).count; i++) color.push(r, g, b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return g;
}
// life: how many blows a tool lasts.
KINDS.axe = { name: 'axe', tool: true, life: 100, color: '#ffffff', low: 0.04, lying: Math.PI / 2, roll: Math.PI / 2, geo: (() => {      // held a little below its middle, the edge along +z
  const head = new THREE.CylinderGeometry(0.035, 0.035, 0.2, 5); head.rotateX(Math.PI / 2); head.scale(0.9, 1, 1); head.translate(0, 0.4, 0.05);
  const edge = new THREE.ConeGeometry(0.1, 0.13, 4); edge.rotateX(Math.PI / 2); edge.scale(0.3, 1, 1); edge.rotateX(Math.PI); edge.translate(0, 0.4, 0.145);
  const tie = new THREE.BoxGeometry(0.066, 0.05, 0.07); tie.translate(0, 0.355, 0); const tie2 = tie.clone(); tie2.translate(0, 0.09, 0);
  return joinColored([[rod(0.02, 0.026, 0.72, 0, 0.12, 0), '#9a6d3f'], [head, '#9b978d'], [edge, '#c3bfb4'], [tie, '#5a3b20'], [tie2, '#5a3b20']]);
})() };
KINDS.hammer = { name: 'hammer', tool: true, life: 60, color: '#ffffff', low: 0.065, lying: Math.PI / 2, roll: Math.PI / 2, geo: (() => {      // a stone tied to a stick, as long as the axe
  const head = new THREE.CylinderGeometry(0.066, 0.074, 0.23, 7); head.rotateX(Math.PI / 2); head.translate(0, 0.4, 0.015);
  const tie = new THREE.BoxGeometry(0.15, 0.155, 0.05); tie.translate(0, 0.4, 0); const tie2 = new THREE.BoxGeometry(0.066, 0.05, 0.07); tie2.translate(0, 0.09, 0);
  return joinColored([[rod(0.021, 0.027, 0.76, 0, 0.12, 0), '#9a6d3f'], [head, '#a7a298'], [tie, '#5a3b20'], [tie2, '#5a3b20']]);
})() };
KINDS.shovel = { name: 'shovel', tool: true, life: 120, color: '#ffffff', low: 0.035, lying: Math.PI / 2, geo: (() => {      // a flat stone tied between two sticks
  const blade = new THREE.CylinderGeometry(0.105, 0.075, 0.2, 6); blade.scale(1, 1, 0.2); blade.translate(0, 0.42, 0);
  const tip = new THREE.ConeGeometry(0.105, 0.09, 6); tip.scale(1, 1, 0.2); tip.translate(0, 0.565, 0);
  const tie = new THREE.BoxGeometry(0.1, 0.05, 0.06); tie.translate(0, 0.33, 0); const tie2 = tie.clone(); tie2.scale(0.8, 1, 1); tie2.translate(0, -0.25, 0);
  return joinColored([[rod(0.02, 0.024, 0.78, 0, 0.02, 0), '#9a6d3f'], [rod(0.02, 0.024, 0.2, 0, -0.38, Math.PI / 2), '#8a5f35'], [blade, '#9b978d'], [tip, '#c3bfb4'], [tie, '#5a3b20'], [tie2, '#5a3b20']]);
})() };
KINDS.pickaxe = { name: 'pickaxe', tool: true, life: 150, color: '#ffffff', low: 0.045, lying: Math.PI / 2, roll: Math.PI / 2, geo: (() => {      // two stone points, one to each side
  const head = new THREE.CylinderGeometry(0.045, 0.045, 0.13, 6); head.rotateX(Math.PI / 2); head.translate(0, 0.42, 0);
  const tip = s => { const g = new THREE.ConeGeometry(0.043, 0.25, 6); g.rotateX(s * (Math.PI / 2 + 0.22)); g.translate(0, 0.395, s * 0.175); return g; };
  const tie = new THREE.BoxGeometry(0.085, 0.13, 0.05); tie.translate(0, 0.42, 0); const tie2 = new THREE.BoxGeometry(0.066, 0.05, 0.07); tie2.translate(0, 0.09, 0);
  return joinColored([[rod(0.02, 0.026, 0.78, 0, 0.12, 0), '#9a6d3f'], [head, '#9b978d'], [tip(1), '#c3bfb4'], [tip(-1), '#c3bfb4'], [tie, '#5a3b20'], [tie2, '#5a3b20']]);
})() };
KINDS.hoe = { name: 'hoe', tool: true, life: 200, color: '#ffffff', low: 0.045, lying: Math.PI / 2, roll: Math.PI / 2, geo: (() => {      // a flat stone tied across the end of a long stick
  const blade = new THREE.CylinderGeometry(0.085, 0.11, 0.2, 4); blade.rotateY(Math.PI / 4); blade.scale(1, 1, 0.22); blade.rotateX(Math.PI / 2 - 0.35); blade.translate(0, 0.42, 0.11);
  const tie = new THREE.BoxGeometry(0.075, 0.08, 0.07); tie.translate(0, 0.44, 0.01); const tie2 = new THREE.BoxGeometry(0.066, 0.05, 0.07); tie2.translate(0, 0.09, 0);
  return joinColored([[rod(0.02, 0.026, 0.84, 0, 0.09, 0), '#9a6d3f'], [blade, '#a7a298'], [tie, '#5a3b20'], [tie2, '#5a3b20']]);
})() };
// Tools of iron and steel: they do the work of the stone one they are like. Iron lasts four times as long and every blow counts for two, steel lasts ten times as long and counts for three.
const IRON = '#76838d', EDGE = '#d3dbe0', GRIP = '#6f4526';
const IN_STEEL = { [IRON]: '#52788f', [EDGE]: '#b4d8ec', [GRIP]: '#46362a' };      // the same shapes, bluer and with a dark grip
/** Makes both the iron and the steel one from the parts of the iron one. */
const metalTool = (like, parts) => { const { life, low, roll } = KINDS[like]; for (const [metal, power, last, paint] of [['iron', 2, 4, c => c], ['steel', 3, 10, c => IN_STEEL[c] ?? c]]) KINDS[metal + like] = { like, name: `${metal} ${like}`, tool: true, power, life: life * last, color: '#ffffff', low, lying: Math.PI / 2, ...(roll && { roll }), geo: joinColored(parts.map(([g, c]) => [g, paint(c)])) }; };
const block = (x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
/** A flat piece with a given outline: [z, y] points, thick across. */
const plate = (outline, thick) => { const s = new THREE.Shape(outline.map(p => new THREE.Vector2(-p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2); g.rotateY(Math.PI / 2); g.deleteAttribute('uv'); return g; };
metalTool('axe', [[rod(0.02, 0.026, 0.74, 0, 0.12, 0), GRIP], [block(0, 0.41, -0.005, 0.062, 0.12, 0.09), IRON], [plate([[0.035, 0.365], [0.035, 0.455], [0.14, 0.5], [0.14, 0.31]], 0.036), IRON], [plate([[0.14, 0.31], [0.14, 0.5], [0.185, 0.525], [0.195, 0.405], [0.185, 0.285]], 0.016), EDGE], [block(0, 0.505, 0, 0.03, 0.025, 0.05), EDGE]]);
metalTool('hammer', [[rod(0.021, 0.027, 0.76, 0, 0.12, 0), GRIP], [block(0, 0.42, 0, 0.086, 0.086, 0.16), IRON], [block(0, 0.42, 0.105, 0.112, 0.112, 0.055), EDGE], [block(0, 0.42, -0.105, 0.112, 0.112, 0.055), EDGE], [block(0, 0.47, 0, 0.03, 0.03, 0.05), EDGE]]);
metalTool('shovel', [[rod(0.02, 0.024, 0.78, 0, 0.02, 0), GRIP], [rod(0.02, 0.024, 0.2, 0, -0.38, Math.PI / 2), GRIP], [rod(0.03, 0.034, 0.14, 0, 0.32, 0), IRON],
  [(() => { const g = plate([[-0.11, 0.37], [-0.115, 0.55], [0.115, 0.55], [0.11, 0.37]], 0.022); g.rotateY(-Math.PI / 2); return g; })(), IRON], [(() => { const g = plate([[-0.115, 0.55], [-0.07, 0.63], [0, 0.67], [0.07, 0.63], [0.115, 0.55]], 0.014); g.rotateY(-Math.PI / 2); return g; })(), EDGE]]);
metalTool('hoe', (() => {      // a wide blade on a socket, sharp along the far edge
  const slab = (near, far, long, from, thick) => { const g = new THREE.CylinderGeometry(far, near, long, 4); g.rotateY(Math.PI / 4); g.scale(1, 1, thick); g.translate(0, from + long / 2, 0); g.rotateX(Math.PI / 2 - 0.35); g.translate(0, 0.41, 0.02); return g; };
  return [[rod(0.02, 0.026, 0.84, 0, 0.09, 0), GRIP], [block(0, 0.43, 0, 0.07, 0.12, 0.07), IRON], [slab(0.075, 0.115, 0.15, 0, 0.16), IRON], [slab(0.117, 0.127, 0.045, 0.15, 0.08), EDGE]];
})());
// Swords, held at the grip with the edge along +z. The stone one is chipped flat stones tied to a stick.
KINDS.sword = { name: 'sword', tool: true, life: 100, color: '#ffffff', low: 0.04, lying: Math.PI / 2, roll: Math.PI / 2, geo: joinColored([[rod(0.02, 0.023, 0.3, 0, 0.02, 0), '#9a6d3f'], [block(0, 0.12, 0, 0.048, 0.03, 0.2), '#8a5f35'],
  [plate([[-0.028, 0.14], [-0.033, 0.3], [-0.026, 0.4], [-0.032, 0.5], [0, 0.64], [0.032, 0.52], [0.025, 0.42], [0.033, 0.28], [0.028, 0.14]], 0.03), '#9b978d'], [plate([[0.018, 0.17], [0.033, 0.28], [0.025, 0.42], [0.032, 0.52], [0, 0.64], [0.012, 0.5], [0.01, 0.3]], 0.036), '#c3bfb4'], [block(0, 0.165, 0, 0.05, 0.045, 0.064), '#5a3b20'], [block(0, 0.02, 0, 0.05, 0.06, 0.05), '#5a3b20']]) };
metalTool('sword', [[rod(0.019, 0.021, 0.2, 0, 0, 0), GRIP], [block(0, -0.115, 0, 0.05, 0.045, 0.05), EDGE], [block(0, 0.11, 0, 0.045, 0.032, 0.2), IRON],
  [plate([[-0.031, 0.12], [-0.027, 0.58], [0, 0.72], [0.027, 0.58], [0.031, 0.12]], 0.012), EDGE], [plate([[-0.014, 0.12], [-0.011, 0.56], [0, 0.63], [0.011, 0.56], [0.014, 0.12]], 0.022), IRON]]);
// A watering can, held by its handle. It holds 10 L. water: for how many squares a full one is enough. What a thing has as wear is the water in it here, so a new one is empty.
/** How many litres one square, or one sapling, takes. */
export const DRINK = 5;
KINDS.can = { name: 'watering can', water: 10 / DRINK, color: '#ffffff', low: 0.34, lying: 0, high: 0.36, geo: (() => {
  const at = (g, x, y, z) => { g.translate(x, y, z); return g; }, tube = (r, long, a, y, z) => { const g = new THREE.CylinderGeometry(r, r, long, 6); g.rotateX(a); return at(g, 0, y, z); };
  const rose = new THREE.CylinderGeometry(0.05, 0.022, 0.05, 8); rose.rotateX(0.95);
  return joinColored([[at(new THREE.CylinderGeometry(0.105, 0.118, 0.2, 10), 0, -0.24, -0.06), IRON], [at(new THREE.CylinderGeometry(0.112, 0.112, 0.022, 10), 0, -0.145, -0.06), EDGE], [at(new THREE.CylinderGeometry(0.122, 0.122, 0.022, 10), 0, -0.329, -0.06), EDGE],
    [tube(0.017, 0.27, 0.95, -0.2, 0.13), IRON], [at(rose, 0, -0.115, 0.25), EDGE], [tube(0.013, 0.15, 0, -0.075, 0.03), IRON], [tube(0.013, 0.15, 0, -0.075, -0.15), IRON], [tube(0.02, 0.2, Math.PI / 2, 0, -0.06), GRIP]]);
})() };
// A bucket, held by its handle. With water in it it is a kind of its own, so that the water can be seen wherever it stands.
const bucket = full => {
  const wall = new THREE.LatheGeometry([[0, -0.338], [0.098, -0.338], [0.13, -0.135], [0.118, -0.135], [0.089, -0.322], [0, -0.322]].map(([r, y]) => new THREE.Vector2(r, y)), 12), ring = (r, y) => { const g = new THREE.TorusGeometry(r, 0.009, 4, 12); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; };
  const bail = new THREE.TorusGeometry(0.128, 0.007, 4, 12, Math.PI); bail.rotateY(Math.PI / 2); bail.translate(0, -0.135, 0); const grip = new THREE.CylinderGeometry(0.018, 0.018, 0.09, 6); grip.rotateX(Math.PI / 2); grip.translate(0, -0.008, 0); const water = new THREE.CylinderGeometry(0.115, 0.108, 0.012, 12); water.translate(0, -0.172, 0);
  return joinColored([[wall, IRON], [ring(0.129, -0.135), EDGE], [ring(0.109, -0.285), EDGE], [bail, EDGE], [grip, GRIP], ...[1, -1].map(s => [block(0, -0.145, s * 0.13, 0.03, 0.04, 0.014), EDGE]), ...(full ? [[water, '#4f9fc9']] : [])]);
};
KINDS.bucket = { name: 'bucket', color: '#ffffff', low: 0.34, lying: 0, high: 0.36, geo: bucket(false) };
KINDS.waterbucket = { name: 'bucket of water', names: 'buckets of water', color: '#ffffff', low: 0.34, lying: 0, high: 0.36, geo: bucket(true) };
// A drinking bottle of clear plastic with a blue cap, empty and with water in it. Like the buckets they are two kinds.
const flask = full => {
  const clear = '#dcebf0', wet = '#4f9fc9', round = points => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 10), ring = (r, h, y) => { const g = new THREE.CylinderGeometry(r, r, h, 10); g.translate(0, y, 0); return g; };
  return joinColored([[round([[0, -0.13], [0.042, -0.13], [0.044, -0.12], [0.044, 0.03]]), full ? wet : clear], [round([[0.044, 0.03], [0.04, 0.05], [0.018, 0.088], [0.018, 0.1]]), clear], [ring(0.0475, 0.05, -0.045), full ? '#f4f1e6' : '#c3d6dd'], [ring(0.023, 0.034, 0.113), '#2f6fa8']]);
};
KINDS.bottle = { name: 'empty bottle', color: '#ffffff', low: 0.13, lying: 0, high: 0.26, geo: flask(false) };
KINDS.waterbottle = { name: 'bottle of water', names: 'bottles of water', color: '#ffffff', low: 0.13, lying: 0, high: 0.26, geo: flask(true) };
// A canister for fuel, held by its handle like the can: a flat red box with a cross pressed into its sides. Its wear is the fuel in it, in litres.
KINDS.canister = { name: 'canister', water: 20, color: '#ffffff', low: 0.35, lying: 0, high: 0.38, geo: (() => {
  const RED = '#b03c28', DEEP = '#83291b', lean = (s, a) => { const g = new THREE.BoxGeometry(0.012, 0.3, 0.026); g.rotateX(a); g.translate(s * 0.061, -0.2, 0); return g; }, neck = new THREE.CylinderGeometry(0.026, 0.026, 0.06, 8); neck.rotateX(0.5); neck.translate(0, -0.035, 0.115); const cap = new THREE.CylinderGeometry(0.034, 0.034, 0.028, 8); cap.rotateX(0.5); cap.translate(0, -0.006, 0.131);
  return joinColored([[block(0, -0.2, 0, 0.12, 0.29, 0.25), RED], [block(0, -0.2, 0, 0.022, 0.3, 0.266), DEEP], ...[1, -1].flatMap(s => [[lean(s, 0.62), DEEP], [lean(s, -0.62), DEEP]]), [neck, DEEP], [cap, EDGE], ...[-0.095, 0.045].map(z => [block(0, -0.028, z, 0.022, 0.062, 0.022), IRON]), [block(0, 0.008, -0.025, 0.03, 0.026, 0.17), GRIP]]);
})() };
metalTool('pickaxe', [[rod(0.02, 0.026, 0.8, 0, 0.12, 0), GRIP], [block(0, 0.42, 0, 0.066, 0.1, 0.1), IRON], ...[1, -1].flatMap(s => [[plate([[s * 0.045, 0.375], [s * 0.045, 0.465], [s * 0.18, 0.435], [s * 0.18, 0.375]], 0.045), IRON], [plate([[s * 0.18, 0.375], [s * 0.18, 0.435], [s * 0.31, 0.33]], 0.03), EDGE]])]);
KINDS.sapling = { name: 'sapling', color: '#ffffff', low: 0.05, lying: Math.PI / 2, geo: (() => {      // a small tree with a lump of earth around its roots
  const roots = new THREE.IcosahedronGeometry(0.075, 0); roots.translate(0, -0.2, 0);
  const tier = (r, h, y) => { const g = new THREE.ConeGeometry(r, h, 6); g.translate(0, y, 0); return g; };
  return joinColored([[roots, '#5d4028'], [rod(0.01, 0.014, 0.34, 0, -0.02, 0), '#6b4c33'], [tier(0.105, 0.17, 0.06), '#5c8a3a'], [tier(0.08, 0.16, 0.16), '#6a9a42'], [tier(0.05, 0.14, 0.26), '#79ab4c']]);
})() };
KINDS.berry = { name: 'bush sapling', color: '#ffffff', low: 0.09, lying: Math.PI / 2, geo: (() => {      // a small round bush with a lump of earth and a few berries
  const roots = new THREE.IcosahedronGeometry(0.075, 0); roots.translate(0, -0.14, 0);
  const ball = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(x, y, z); return g; };
  return joinColored([[roots, '#5d4028'], [rod(0.012, 0.014, 0.16, 0, -0.05, 0), '#6b4c33'], [ball(0.12, 0, 0.1, 0), '#4a7a42'], [ball(0.085, 0.07, 0.04, 0.03), '#3f6b3a'], [ball(0.085, -0.06, 0.05, -0.04), '#3f6b3a'],
    ...[[0.09, 0.15, 0.05], [-0.05, 0.17, 0.09], [0.02, 0.2, -0.07], [-0.11, 0.1, 0.03], [0.12, 0.06, -0.05]].map(p => [ball(0.022, ...p), '#d3222f'])]);
})() };
KINDS.ore = { name: 'iron ore', color: '#ffffff', low: 0.08, lying: 0, geo: (() => {      // a dark stone with rusty lumps in it
  const base = new THREE.IcosahedronGeometry(0.115, 1); base.scale(1.1, 0.85, 1);
  const lump = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(x, y, z); return g; };
  return joinColored([[base, '#7d7168'], ...[[0.05, 0.07, 0.06, 0.03], [0.045, -0.06, 0.05, 0.06], [0.05, -0.02, 0.055, -0.075], [0.04, 0.09, -0.02, -0.05], [0.045, -0.1, -0.01, -0.02], [0.04, 0.03, 0, 0.1]].map(p => [lump(...p), '#c4622d'])]);
})() };
KINDS.coal = { name: 'coal', color: '#ffffff', low: 0.075, lying: 0, geo: (() => {      // a few black lumps in one, with edges that shine a little
  const lump = (r, x, y, z, turn) => { const g = new THREE.DodecahedronGeometry(r, 0); g.rotateY(turn); g.scale(1.15, 0.85, 1); g.translate(x, y, z); return g; };
  return joinColored([[lump(0.095, 0, 0, 0, 0.3), '#4a4b54'], [lump(0.065, 0.075, -0.015, 0.045, 1.1), '#646672'], [lump(0.06, -0.075, -0.02, 0.03, 2), '#393a42'], [lump(0.055, 0.01, 0.045, -0.055, 0.7), '#868996']]);
})() };
KINDS.copperore = { name: 'copper ore', color: '#ffffff', low: 0.08, lying: 0, geo: (() => {      // a pale stone with green crusts and a few bright lumps in it
  const base = new THREE.IcosahedronGeometry(0.115, 1); base.scale(1.05, 0.88, 1.05);
  const lump = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(x, y, z); return g; };
  return joinColored([[base, '#8a8578'], ...[[0.055, 0.06, 0.055, 0.04], [0.05, -0.055, 0.05, 0.065], [0.05, 0.01, 0.06, -0.075], [0.04, -0.1, -0.01, -0.03]].map(p => [lump(...p), '#3f9a83']), ...[[0.04, 0.095, -0.015, -0.045], [0.04, 0.03, 0.005, 0.105]].map(p => [lump(...p), '#d9824a'])]);
})() };
KINDS.zincore = { name: 'zinc ore', color: '#ffffff', low: 0.08, lying: 0, geo: (() => {      // a dark grey stone with pale blue lumps and a few yellow ones in it
  const base = new THREE.IcosahedronGeometry(0.115, 1); base.scale(1.05, 0.88, 1.05);
  const lump = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 0); g.translate(x, y, z); return g; };
  return joinColored([[base, '#77747d'], ...[[0.055, -0.06, 0.055, 0.04], [0.05, 0.055, 0.05, 0.065], [0.05, -0.01, 0.06, -0.075], [0.04, 0.1, -0.01, -0.03]].map(p => [lump(...p), '#9dbbe0']), ...[[0.04, -0.095, -0.015, -0.045], [0.04, -0.03, 0.005, 0.105]].map(p => [lump(...p), '#d8c56a'])]);
})() };
KINDS.sand = { name: 'sand', color: '#ffffff', low: 0.05, lying: 0, geo: (() => {      // a small heap, paler on top
  const g = new THREE.CylinderGeometry(0.035, 0.15, 0.1, 9, 2), top = new THREE.CylinderGeometry(0.01, 0.062, 0.05, 7); top.translate(0.012, 0.062, 0.008); const side = new THREE.CylinderGeometry(0.02, 0.075, 0.055, 7); side.translate(-0.075, -0.022, 0.06);
  return joinColored([[g, '#d9c083'], [top, '#ecd9a6'], [side, '#e2cc93']]);
})() };
// One is enough for one square of a field.
KINDS.seeds = { name: 'wheat seed', color: '#ffffff', low: 0.084, lying: 0, geo: (() => {      // a pouch, tied at the top
  const sack = new THREE.IcosahedronGeometry(0.12, 1); sack.scale(1, 0.95, 0.85); const neck = new THREE.CylinderGeometry(0.07, 0.04, 0.08, 7); neck.translate(0, 0.14, 0); const tie = new THREE.CylinderGeometry(0.046, 0.046, 0.025, 7); tie.translate(0, 0.105, 0);
  return joinColored([[sack, '#c7a877'], [neck, '#d6ba8c'], [tie, '#6b4526'], [block(0, 0, 0.1, 0.09, 0.09, 0.012), '#e8c95a']]).scale(0.7, 0.7, 0.7);
})() };
KINDS.wheat = { name: 'wheat', names: 'wheat', color: '#ffffff', low: 0.06, lying: Math.PI / 2, geo: (() => {      // a sheaf, tied in the middle
  const parts = [[rod(0.034, 0.055, 0.3, 0, -0.13, 0), '#c9a24b'], [rod(0.075, 0.034, 0.2, 0, 0.12, 0), '#dcb95f'], [rod(0.046, 0.046, 0.04, 0, 0.0, 0), '#8a5a2c']];
  for (let i = 0; i < 6; i++) { const g = new THREE.CylinderGeometry(0.008, 0.022, 0.14, 4); g.rotateZ(-0.3); g.translate(0.055, 0.27, 0); g.rotateY(i * 1.047); parts.push([g, i & 1 ? '#efd27a' : '#e3bf5e']); } return joinColored(parts);
})() };
KINDS.cornseed = { name: 'corn seed', color: '#ffffff', low: 0.084, lying: 0, geo: (() => {      // the same pouch in green, with a yellow corn on it
  const sack = new THREE.IcosahedronGeometry(0.12, 1); sack.scale(1, 0.95, 0.85); const neck = new THREE.CylinderGeometry(0.07, 0.04, 0.08, 7); neck.translate(0, 0.14, 0); const tie = new THREE.CylinderGeometry(0.046, 0.046, 0.025, 7); tie.translate(0, 0.105, 0);
  return joinColored([[sack, '#8aa35c'], [neck, '#a5ba76'], [tie, '#6b4526'], [block(0, 0, 0.1, 0.07, 0.11, 0.012), '#f2c230']]).scale(0.7, 0.7, 0.7);
})() };
KINDS.corn = { name: 'corn', names: 'corn', color: '#ffffff', low: 0.05, lying: Math.PI / 2, geo: (() => {      // a yellow cob in its green leaves
  const cob = new THREE.CylinderGeometry(0.03, 0.05, 0.2, 7), tip = new THREE.ConeGeometry(0.03, 0.05, 7), husk = new THREE.CylinderGeometry(0.06, 0.036, 0.12, 6), stub = new THREE.CylinderGeometry(0.014, 0.018, 0.07, 5); cob.translate(0, 0.05, 0); tip.translate(0, 0.175, 0); husk.translate(0, -0.06, 0); stub.translate(0, -0.15, 0);
  const parts = [[cob, '#f2c230'], [tip, '#f8dc78'], [husk, '#7da046'], [stub, '#a9b56a']];
  for (let i = 0; i < 3; i++) { const g = new THREE.ConeGeometry(0.032, 0.17, 3); g.scale(1, 1, 0.35); g.rotateX(0.32); g.translate(0, 0.05, 0.068); g.rotateY(i * 2.094); parts.push([g, i & 1 ? '#94b558' : '#86a94d']); } return joinColored(parts);
})() };
KINDS.carrot = { name: 'carrot', color: '#ffffff', low: 0.04, lying: Math.PI / 2, geo: (() => {      // with its leaves on
  const root = new THREE.CylinderGeometry(0.044, 0.008, 0.25, 7, 3), p = root.attributes.position; root.translate(0, -0.03, 0); for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.09) { p.setX(i, p.getX(i) * 0.75); p.setZ(i, p.getZ(i) * 0.75); } root.computeVertexNormals(); const parts = [[root, '#e8762b']];
  for (let i = 0; i < 4; i++) { const g = new THREE.ConeGeometry(0.024, 0.15, 3); g.scale(1, 1, 0.45); g.translate(0, 0.075, 0); g.rotateZ(i ? -0.42 : 0); g.rotateY(i * 2.1); g.translate(0, 0.085, 0); parts.push([g, i & 1 ? '#86b84c' : '#6a9e3e']); } return joinColored(parts);
})() };
KINDS.berries = { name: 'berries', names: 'berries', color: '#ffffff', low: 0.045, lying: 0, geo: (() => {      // a handful, on a short twig with two leaves
  const ball = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y, z); return g; }, leaf = turn => { const g = new THREE.OctahedronGeometry(0.045, 0); g.scale(0.5, 0.18, 1.2); g.translate(0, 0.045, 0.06); g.rotateY(turn); return g; };
  return joinColored([[ball(0.04, 0, -0.005, 0.05), '#d3222f'], [ball(0.037, 0.055, -0.008, -0.005), '#bf1c2b'], [ball(0.039, -0.052, -0.006, 0.004), '#de3340'], [ball(0.035, 0.008, -0.01, -0.052), '#c92030'], [ball(0.036, 0.002, 0.036, 0.002), '#e23b47'], [leaf(0.9), '#5c8a3a'], [leaf(3.6), '#6a9a42']]);
})() };
KINDS.potato = { name: 'potato', names: 'potatoes', color: '#ffffff', low: 0.052, lying: 0, geo: (() => {      // lumpy, with a few eyes
  const g = new THREE.IcosahedronGeometry(0.068, 1); g.scale(1, 0.78, 1.35); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getZ(i) ** 2 * 1.6 - 0.006); g.computeVertexNormals();
  return joinColored([[g, '#c69a5b'], ...[[0.012, 0.045, 0.035], [-0.03, 0.036, -0.02], [0.03, 0.032, -0.052]].map(([x, y, z]) => { const e = new THREE.IcosahedronGeometry(0.012, 0); e.scale(1, 0.5, 1); e.translate(x, y, z); return [e, '#8f6a3a']; })]);
})() };
KINDS.baked = { name: 'baked potato', names: 'baked potatoes', color: '#ffffff', low: 0.05, lying: 0, geo: (() => {      // brown, cut open along the top
  const g = new THREE.IcosahedronGeometry(0.068, 1); g.scale(1.08, 0.74, 1.38); const inside = new THREE.IcosahedronGeometry(0.05, 1); inside.scale(0.62, 0.5, 1.35); inside.translate(0, 0.034, 0); const butter = block(0.004, 0.06, 0.004, 0.034, 0.016, 0.034);
  return joinColored([[g, '#8a5a2e'], [inside, '#f3dc8e'], [butter, '#ffd84a']]);
})() };
KINDS.wool = { name: 'wool', names: 'wool', color: '#ffffff', low: 0.09, lying: 0, geo: (() => {      // a soft ball of fleece
  const lump = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1.1, 0.85, 1); g.translate(x, y, z); return g; };
  return joinColored([[lump(0.1, 0, 0, 0), '#f1ead9'], [lump(0.066, 0.08, 0.01, 0.04), '#e9e0cc'], [lump(0.066, -0.075, 0, 0.045), '#f6f1e6'], [lump(0.066, 0.01, 0.015, -0.08), '#e6dcc6'], [lump(0.058, -0.01, 0.055, 0.03), '#faf6ec']]);
})() };
/** Meat with a bone in it, raw or cooked. A sheep gives it, see sheep.js. */
const meat = (flesh, rim, bone) => {
  const slab = (w, h, l, x, y) => { const g = new THREE.IcosahedronGeometry(0.1, 1); g.scale(w, h, l); g.translate(x, y, 0); return g; }, shank = new THREE.CylinderGeometry(0.018, 0.022, 0.15, 6); shank.rotateZ(Math.PI / 2 - 0.12); shank.translate(0.155, 0.006, 0); const knob = new THREE.IcosahedronGeometry(0.03, 0); knob.translate(0.23, 0.014, 0);
  return joinColored([slab(1.3, 0.42, 1, -0.02, 0.004), slab(1.36, 0.3, 1.06, 0, 0), shank, knob].map((g, i) => [g, [flesh, rim, bone, bone][i]]));
};
KINDS.meat = { name: 'raw meat', color: '#ffffff', low: 0.045, lying: 0, geo: meat('#c2473f', '#eed3c0', '#f1e8d6') };
KINDS.cooked = { name: 'cooked meat', color: '#ffffff', low: 0.045, lying: 0, geo: meat('#8a4a24', '#6b3517', '#e8d9bb') };
// An egg, and one that is cooked and cut open, with the yolk on top.
KINDS.egg = { name: 'egg', color: '#ffffff', low: 0.055, lying: 0, geo: (() => { const g = new THREE.IcosahedronGeometry(0.055, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setXYZ(i, p.getX(i) * (z > 0 ? 1 - z * 3 : 1), p.getY(i) * (z > 0 ? 1 - z * 3 : 1), z * (z > 0 ? 1.55 : 1.15)); } g.computeVertexNormals(); return joinColored([[g, '#f2e2c8']]); })() };
/** What is left of a chicken: a quill with a bent vane on each side. */
KINDS.mushroom = { name: 'mushroom', color: '#ffffff', low: 0.07, lying: 0, geo: (() => {      // an orange cap on a pale stem, see mushrooms.js
  const turned = points => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 9), dot = (a, r, y) => { const g = new THREE.IcosahedronGeometry(0.0125, 0); g.translate(Math.sin(a) * r, y, Math.cos(a) * r); return g; };
  return joinColored([[turned([[0, -0.07], [0.026, -0.07], [0.019, -0.03], [0.019, 0.02]]), '#efe3c8'], [turned([[0.019, 0.012], [0.074, 0.006]]), '#d9c29a'], [turned([[0.074, 0.006], [0.07, 0.03], [0.045, 0.06], [0, 0.072]]), '#d2691f'], ...[[0.3, 0.05, 0.053], [1.7, 0.062, 0.041], [3, 0.036, 0.063], [4.2, 0.063, 0.04], [5.4, 0.048, 0.055]].map(([a, r, y]) => [dot(a, r, y), '#f6ecd6'])]);
})() };
KINDS.medicine = { name: 'medicine', names: 'medicine', color: '#ffffff', low: 0.09, lying: 0, geo: (() => {      // a small brown bottle with a cork and a green cross on its label
  const turned = points => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 10), tag = new THREE.CylinderGeometry(0.0525, 0.0525, 0.07, 10), cork = new THREE.CylinderGeometry(0.02, 0.018, 0.04, 8); tag.translate(0, -0.03, 0); cork.translate(0, 0.088, 0);
  return joinColored([[turned([[0, -0.09], [0.047, -0.09], [0.05, -0.08], [0.05, 0.02], [0.023, 0.05], [0.023, 0.075], [0, 0.075]]), '#8a4f22'], [tag, '#f4ead2'], [cork, '#c99a5f'], ...[1, -1].flatMap(s => [[block(0, -0.03, s * 0.0515, 0.013, 0.044, 0.008), '#3f8a4a'], [block(0, -0.03, s * 0.0515, 0.044, 0.013, 0.007), '#3f8a4a'], [block(s * 0.0515, -0.03, 0, 0.008, 0.044, 0.013), '#3f8a4a'], [block(s * 0.0515, -0.03, 0, 0.007, 0.013, 0.044), '#3f8a4a']])]);
})() };
KINDS.feather = { name: 'feather', color: '#ffffff', low: 0.02, lying: 0, geo: (() => {
  const quill = new THREE.CylinderGeometry(0.004, 0.008, 0.36, 5); quill.rotateX(Math.PI / 2); quill.translate(0, 0.008, 0);
  const vane = s => { const p = [], at = [[-0.09, 0], [-0.07, 0.04], [0.02, 0.055], [0.11, 0.04], [0.19, 0]], up = w => 0.006 + w * 0.32; for (let i = 0; i < 4; i++) { const [a, v] = at[i], [b, w] = at[i + 1], A = [0, 0.006, a], B = [0, 0.006, b], C = [s * w, up(w), b - w * 0.4], D = [s * v, up(v), a - v * 0.4]; for (const t of [[A, B, C], [A, C, D]]) { p.push(...t.flat(), ...[...t].reverse().map(([x, y, z]) => [x, y - 0.003, z]).flat()); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g; };
  return joinColored([[quill, '#e9dcc0'], [vane(1), '#fbf8f0'], [vane(-1), '#ddd6c8']]);
})() };
KINDS.bone = { name: 'bone', color: '#ffffff', low: 0.03, lying: 0, geo: (() => {
  const shaft = new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6); shaft.rotateX(Math.PI / 2); const end = (x, z) => { const g = new THREE.IcosahedronGeometry(0.031, 1); g.translate(x, 0, z); return g; };
  return joinColored([[shaft, '#ece2c8'], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z]) => [end(x * 0.024, z * 0.128), x > 0 ? '#f4ecd6' : '#e6dabb'])]);
})() };
KINDS.friedegg = { name: 'cooked egg', color: '#ffffff', low: 0.02, lying: 0, geo: (() => {
  const white = new THREE.CylinderGeometry(0.095, 0.11, 0.022, 9), more = new THREE.CylinderGeometry(0.05, 0.062, 0.02, 7), yolk = new THREE.SphereGeometry(0.045, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2); white.scale(1.12, 1, 0.95); more.translate(0.085, -0.002, 0.05); yolk.scale(1, 0.75, 1); yolk.translate(-0.01, 0.009, 0);
  return joinColored([[white, '#fbf6ea'], [more, '#f5edda'], [yolk, '#f4ae26']]);
})() };
/** A bow: two limbs that bend towards who shoots, a grip of wool and a string of wool. It is held in the middle. */
KINDS.bow = { name: 'bow', tool: true, life: 100, color: '#ffffff', low: 0.03, lying: Math.PI / 2, roll: Math.PI / 2, geo: bent(0) };
/** Where the string is held while the bow is drawn, along it. pull: from 0 to 1. */
export function nock(pull) { return -0.1 - pull * 0.42; }
/** Its shape while it is drawn, with an arrow on the string. */
function bent(pull) {
  const at = [[0, 0.03], [0.17, 0.035], [0.32, -0.015], [0.44, -0.09], [0.5, -0.105]].map(([y, z]) => [y - pull * 0.09 * (y / 0.5) ** 2, z - pull * 0.15 * (y / 0.5) ** 2]), [, , , [ty, tz]] = at, bar = (a, b, r1, r2, sides = 6) => { const v = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r2, r1, v.length(), sides); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g; }, p = ([y, z], s) => new THREE.Vector3(0, y * s, z);
  const limbs = [1, -1].flatMap(s => at.slice(1).map((b, i) => [bar(p(at[i], s), p(b, s), 0.021 - i * 0.003, 0.018 - i * 0.003), '#9a6a3a'])), grip = bar(p([0.06, 0.031], 1), p([0.06, 0.031], -1), 0.027, 0.027, 8), tip = [ty + 0.035, tz - 0.01], strings = pull ? [1, -1].map(s => bar(p(tip, s), p([0, nock(pull)], s), 0.0045, 0.0045, 4)) : [bar(p(tip, 1), p(tip, -1), 0.0045, 0.0045, 4)], shaft = pull ? KINDS.arrow.parts().map(([g, c]) => { g.rotateX(Math.PI / 2); g.translate(0.03, 0.02, nock(pull) + 0.28); return [g, c]; }) : [];
  return joinColored([...limbs, [grip, '#efe8d8'], ...strings.map(g => [g, '#f6f1e6']), ...shaft]);
}
const drawn = [];
export const drawnBow = pull => { const i = Math.round(pull * 12); return i ? drawn[i] ??= bent(i / 12) : KINDS.bow.geo; };
/** An arrow: a sharpened stick with a feather in three parts at its end. Several are held in one hand, see BUNDLE. */
KINDS.arrow = { name: 'arrow', color: '#ffffff', low: 0.02, lying: Math.PI / 2, parts() {
  const shaft = new THREE.CylinderGeometry(0.009, 0.009, 0.56, 5), tip = new THREE.CylinderGeometry(0, 0.013, 0.07, 5); tip.translate(0, 0.31, 0);
  const vane = i => { const g = new THREE.BoxGeometry(0.004, 0.13, 0.034); g.translate(0, -0.2, 0.024); g.rotateY(i * Math.PI * 2 / 3); return g; };
  return [[shaft, '#b98a58'], [tip, '#7d5631'], ...[0, 1, 2].map(i => [vane(i), i ? '#f6f2e8' : '#c8372c'])];
} };
KINDS.arrow.geo = joinColored(KINDS.arrow.parts());
// Guns: the barrel runs along y, like the handle of a tool, and the grip is where the hand is. Their wear is how many bullets are in them. gun: the magazine that fits and how many bullets that has, how far it shoots in metres, how much it hurts, and the seconds between two shots.
const chunk = (x, y, z, w, h, d, lean = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(lean); g.translate(x, y, z); return g; }, barrelOfGun = (r, long, y, z) => { const g = new THREE.CylinderGeometry(r, r, long, 8); g.translate(0, y, z); return g; }, BLUED = '#3a4046', GUNMETAL = '#6d767e', WALNUT = '#8a5a32';
KINDS.pistol = { name: 'pistol', tool: true, water: 10, gun: { mag: 'pistolmag', holds: 10, far: 40, power: 2, wait: 0.28 }, color: '#ffffff', low: 0.03, lying: Math.PI / 2, roll: Math.PI / 2, geo: joinColored([[chunk(0, 0.075, -0.052, 0.038, 0.25, 0.042), GUNMETAL], [chunk(0, 0.06, -0.02, 0.032, 0.2, 0.026), BLUED], [chunk(0, -0.022, 0.04, 0.036, 0.055, 0.12, -0.18), WALNUT], [chunk(0, -0.035, 0.102, 0.04, 0.062, 0.014, -0.18), BLUED],
  [chunk(0, 0.092, 0.012, 0.012, 0.01, 0.042), BLUED], [chunk(0, 0.06, 0.03, 0.012, 0.074, 0.009), BLUED], [chunk(0, 0.045, 0.006, 0.01, 0.01, 0.028), GUNMETAL], [barrelOfGun(0.011, 0.02, 0.208, -0.052), BLUED], [chunk(0, 0.185, -0.077, 0.008, 0.016, 0.01), BLUED], [chunk(0, -0.036, -0.077, 0.024, 0.014, 0.01), BLUED]]) };
KINDS.rifle = { name: 'rifle', tool: true, two: true, water: 20, gun: { mag: 'riflemag', holds: 20, far: 90, power: 4, wait: 0.13 }, color: '#ffffff', low: 0.03, lying: Math.PI / 2, roll: Math.PI / 2, geo: joinColored([[chunk(0, 0.09, -0.046, 0.046, 0.32, 0.072), BLUED], [chunk(0, 0.1, -0.087, 0.02, 0.24, 0.014), GUNMETAL],
  [plate([[-0.074, -0.06], [-0.014, -0.06], [0.05, -0.33], [-0.066, -0.33]], 0.042), WALNUT], [plate([[-0.07, -0.33], [0.054, -0.33], [0.056, -0.352], [-0.072, -0.352]], 0.046), BLUED], [chunk(0, -0.018, 0.034, 0.034, 0.045, 0.1, -0.25), WALNUT], [chunk(0, 0.09, 0.02, 0.012, 0.01, 0.05), BLUED], [chunk(0, 0.055, 0.042, 0.012, 0.078, 0.009), BLUED],
  [chunk(0, 0.145, 0.055, 0.03, 0.064, 0.15, 0.16), GUNMETAL], [chunk(0, 0.35, -0.044, 0.05, 0.2, 0.056), WALNUT], [barrelOfGun(0.013, 0.24, 0.55, -0.05), GUNMETAL], [barrelOfGun(0.02, 0.05, 0.66, -0.05), BLUED], [chunk(0, 0.6, -0.074, 0.01, 0.02, 0.034), BLUED], [chunk(0, -0.02, -0.092, 0.03, 0.02, 0.022), BLUED]]) };
// Magazines lie flat, with the first bullet at the open end.
KINDS.pistolmag = { name: 'pistol magazine', color: '#ffffff', low: 0.02, lying: 0, geo: joinColored([[chunk(0, 0, 0, 0.05, 0.036, 0.15), GUNMETAL], [chunk(0, 0, -0.08, 0.06, 0.04, 0.016), BLUED], [chunk(0, 0.002, 0.082, 0.026, 0.024, 0.03), '#d9a93f']]) };
KINDS.riflemag = { name: 'rifle magazine', color: '#ffffff', low: 0.024, lying: 0, geo: joinColored([[chunk(0, 0, -0.03, 0.078, 0.042, 0.13), BLUED], [chunk(0.008, 0, 0.055, 0.07, 0.038, 0.1, 0), GUNMETAL], [chunk(0, 0, -0.1, 0.088, 0.048, 0.018), GUNMETAL], [chunk(0.008, 0.002, 0.115, 0.03, 0.026, 0.05), '#d9a93f']]) };
/** Like the crates, a magazine that isn't full is a kind of its own: 'riflemag:7' has seven bullets left. One without any is gone. */
const magKind = (base, n) => n <= 0 ? null : n >= MAGS[base] ? base : `${base}:${n}`, MAGS = { pistolmag: KINDS.pistol.gun.holds, riflemag: KINDS.rifle.gun.holds };
for (const base in MAGS) for (let n = 1; n < MAGS[base]; n++) { const some = `with ${n} bullet${n > 1 ? 's' : ''}`; KINDS[magKind(base, n)] = { ...KINDS[base], name: `${KINDS[base].name} ${some}`, names: `${KINDS[base].name}s ${some}`, like: base }; }
/** What a magazine is, { base, n, most }, or null for anything else. */
export const magOf = kind => { const [base, n] = (kind ?? '').split(':'); return base in MAGS ? { base, n: n ? +n : MAGS[base], most: MAGS[base] } : null; };
KINDS.shears = { name: 'shears', names: 'shears', tool: true, life: 60, color: '#ffffff', low: 0.03, lying: Math.PI / 2, roll: Math.PI / 2, geo: joinColored([      // two iron blades on one springy bow, for sheep
  ...[1, -1].flatMap(s => [[(() => { const g = plate([[s * 0.012, 0.02], [s * 0.062, 0.02], [s * 0.05, 0.2], [s * 0.004, 0.34]], 0.014); g.translate(s * 0.007, 0, 0); return g; })(), EDGE], [block(0, -0.1, s * 0.05, 0.03, 0.26, 0.022), IRON], [block(0, -0.09, s * 0.052, 0.042, 0.15, 0.034), GRIP]]),
  [(() => { const g = new THREE.TorusGeometry(0.05, 0.014, 5, 10, Math.PI); g.rotateY(Math.PI / 2); g.rotateX(Math.PI); g.translate(0, -0.22, 0); return g; })(), IRON]]) };
// A broad brush of wool on a stick. It has no use yet: it is meant for the lines on roads.
KINDS.brush = { name: 'paint brush', names: 'paint brushes', tool: true, life: 100, color: '#ffffff', low: 0.031, lying: Math.PI / 2, geo: (() => {
  const handle = new THREE.CylinderGeometry(0.021, 0.026, 0.36, 7), end = new THREE.SphereGeometry(0.029, 7, 5), neck = new THREE.CylinderGeometry(0.05, 0.022, 0.07, 7), tip = new THREE.CylinderGeometry(0.5, 0.5, 1, 4, 1); handle.translate(0, -0.06, 0); end.translate(0, -0.245, 0); neck.scale(1, 1, 0.62); neck.translate(0, 0.15, 0);
  tip.rotateY(Math.PI / 4); tip.scale(Math.SQRT2, 1, Math.SQRT2); const p = tip.attributes.position; for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (up ? 0.168 : 0.145), up ? 0.335 : 0.225, p.getZ(i) * (up ? 0.026 : 0.05)); } tip.computeVertexNormals();
  return joinColored([[handle, '#b98a58'], [end, '#8a5a32'], [neck, '#b98a58'], [block(0, 0.205, 0, 0.16, 0.05, 0.062), '#8a5a32'], [tip, '#efe8d8']]);
})() };
KINDS.iron = { name: 'iron bar', color: '#ffffff', low: 0.045, lying: 0, geo: (() => {
  const g = new THREE.CylinderGeometry(0.075, 0.1, 0.09, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 2.1); return joinColored([[g, '#8b959c']]);
})() };
KINDS.copper = { name: 'copper ingot', color: '#ffffff', low: 0.045, lying: 0, geo: (() => {
  const g = new THREE.CylinderGeometry(0.075, 0.1, 0.09, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 2.1); return joinColored([[g, '#c46a3c']]);
})() };
KINDS.zinc = { name: 'zinc ingot', color: '#ffffff', low: 0.045, lying: 0, geo: (() => {
  const g = new THREE.CylinderGeometry(0.075, 0.1, 0.09, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 2.1); return joinColored([[g, '#a3bfe0']]);
})() };
KINDS.brass = { name: 'brass ingot', color: '#ffffff', low: 0.045, lying: 0, geo: (() => {
  const g = new THREE.CylinderGeometry(0.075, 0.1, 0.09, 4, 1); g.rotateY(Math.PI / 4); g.scale(1, 1, 2.1); return joinColored([[g, '#e0b640']]);
})() };
// A coil of hose with a coupling at both ends, and one of wire, bound twice.
// The same shape as on the back, see player.js. It lies on its back.
KINDS.backpack = { name: 'backpack', color: '#ffffff', low: 0.1, lying: -Math.PI / 2, geo: (() => {
  const c = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return g; }, roll = new THREE.CylinderGeometry(0.07, 0.07, 0.44, 10); roll.rotateZ(Math.PI / 2); roll.translate(0, 0.27, 0);
  return joinColored([[c(0.33, 0.42, 0.19, 0, 0, 0), '#c9932e'], [c(0.345, 0.13, 0.205, 0, 0.16, 0.005), '#5a3b20'], [c(0.22, 0.17, 0.05, 0, -0.08, 0.11), '#d6a548'], [roll, '#5d7a68'], ...[-1, 1].flatMap(s => [[c(0.03, 0.165, 0.165, s * 0.11, 0.27, 0), '#5a3b20'], [c(0.04, 0.34, 0.03, s * 0.105, -0.01, -0.105), '#5a3b20']])]);
})() };
/** The backpack when it lies open: a tool on each side and four pockets, its flap folded back. PLACES: where those are, [across, along]. */
export const PLACES = [[-0.315, 0], [0.315, 0], [-0.113, 0.128], [0.113, 0.128], [-0.113, -0.128], [0.113, -0.128]];
export const OPEN_PACK = (() => {
  const c = (w, h, l, x, y, z) => { const g = new THREE.BoxGeometry(w, h, l); g.translate(x, y, z); return g; }, roll = new THREE.CylinderGeometry(0.06, 0.06, 0.44, 10), CLOTH = '#c9932e', LEATHER = '#5a3b20'; roll.rotateZ(Math.PI / 2); roll.translate(0, 0.09, -0.35);
  return joinColored([[c(0.48, 0.05, 0.54, 0, 0.025, 0), '#8f6620'], ...[-1, 1].flatMap(s => [[c(0.025, 0.16, 0.54, s * 0.2275, 0.08, 0), CLOTH], [c(0.43, 0.16, 0.025, 0, 0.08, s * 0.2575), CLOTH], [c(0.1, 0.03, 0.04, s * 0.285, 0.015, 0.13), LEATHER], [c(0.1, 0.03, 0.04, s * 0.285, 0.015, -0.13), LEATHER], [c(0.03, 0.1, 0.04, s * 0.255, 0.08, 0.13), LEATHER], [c(0.03, 0.1, 0.04, s * 0.255, 0.08, -0.13), LEATHER]]),
    [c(0.02, 0.09, 0.49, 0, 0.09, 0), LEATHER], [c(0.43, 0.088, 0.02, 0, 0.089, 0), LEATHER], [roll, '#5d7a68'], [c(0.4, 0.025, 0.2, 0, 0.0125, -0.5), CLOTH], [c(0.06, 0.035, 0.24, -0.11, 0.0175, -0.49), LEATHER], [c(0.06, 0.035, 0.24, 0.11, 0.0175, -0.49), LEATHER]]);
})();
/** A place of an open one in the world, or one more point for a tool, which is long. it: { x, y, z, turn }. */
export const packPoint = (it, p) => { const [x, z] = PLACES[p], s = Math.sin(it.turn), k = Math.cos(it.turn); return { x: it.x + k * x + s * z, y: it.y + 0.1, z: it.z - s * x + k * z }; };
KINDS.hose = { name: 'hose', color: '#ffffff', low: 0.06, lying: 0, high: 0.13, geo: (() => {
  const parts = [[0.13, -0.036], [0.145, -0.012], [0.13, 0.012], [0.145, 0.036]].map(([r, y], i) => { const g = new THREE.TorusGeometry(r, 0.019, 6, 18); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return [g, i & 1 ? '#38363d' : '#2b2a2f']; }), end = s => { const g = new THREE.CylinderGeometry(0.026, 0.026, 0.085, 8); g.rotateX(Math.PI / 2); g.translate(s * 0.145, s * 0.036, s * 0.05); return g; };
  return joinColored([...parts, [end(1), '#c46a3c'], [end(-1), '#c46a3c']]);
})() };
KINDS.wire = { name: 'copper wire', color: '#ffffff', low: 0.045, lying: 0, geo: (() => {
  const parts = [[0.115, -0.022], [0.128, 0], [0.115, 0.022]].map(([r, y], i) => { const g = new THREE.TorusGeometry(r, 0.021, 5, 14); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return [g, i & 1 ? '#d47a49' : '#b5602f']; });
  return joinColored([...parts, ...[-1, 1].map(s => [block(s * 0.12, 0, 0, 0.075, 0.09, 0.035), '#efe0bb'])]);
})() };
// The same coil in black rubber, tied in red, with the bare copper at both ends.
KINDS.cable = { name: 'cable', color: '#ffffff', low: 0.05, lying: 0, geo: (() => {
  const parts = [[0.113, -0.026], [0.13, 0], [0.113, 0.026]].map(([r, y], i) => { const g = new THREE.TorusGeometry(r, 0.025, 5, 14); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return [g, i & 1 ? '#4a4b54' : '#33343b']; }), tip = s => { const g = new THREE.CylinderGeometry(0.013, 0.013, 0.06, 6); g.rotateX(Math.PI / 2); g.translate(s * 0.163, 0, s * 0.02); return g; }, end = s => { const g = new THREE.CylinderGeometry(0.023, 0.023, 0.06, 6); g.rotateX(Math.PI / 2); g.translate(s * 0.163, 0, s * -0.03); return g; };
  return joinColored([...parts, ...[-1, 1].flatMap(s => [[block(0, 0, s * 0.12, 0.035, 0.105, 0.085), '#c8452f'], [tip(s), '#d47a49'], [end(s), '#4a4b54']])]);
})() };
KINDS.steel = { name: 'steel bar', color: '#ffffff', low: 0.045, lying: 0, geo: joinColored([[block(0, 0, 0, 0.13, 0.09, 0.3), '#5b7688'], [block(0, 0.008, 0, 0.08, 0.09, 0.316), '#7c98a9']]) };      // squarer than iron, and bluer
// Rubber in thick black sheets, tied together, and plastic in pale blue blocks. Both come from the refinery.
KINDS.rubber = { name: 'rubber', names: 'rubber', color: '#ffffff', low: 0.05, lying: 0, geo: joinColored([[block(0, -0.029, 0, 0.21, 0.042, 0.28), '#2a2a2d'], [block(0.006, 0.027, -0.004, 0.2, 0.046, 0.27), '#3a3a3f'], [block(0, 0, 0.07, 0.226, 0.108, 0.03), '#c9824a']]) };
KINDS.plastic = { name: 'plastic', names: 'plastic', color: '#ffffff', low: 0.05, lying: 0, geo: joinColored([[block(0, -0.012, 0, 0.21, 0.076, 0.27), '#8fc3d6'], [block(0, 0.036, 0, 0.16, 0.028, 0.21), '#c4e4ee'], [block(0, -0.012, 0, 0.222, 0.034, 0.282), '#6fa9bf']]) };
// A small keg with hoops around it, open at the top, with black powder in it.
KINDS.gunpowder = { name: 'gunpowder', names: 'gunpowder', color: '#ffffff', low: 0.09, lying: 0, geo: (() => { const c = (r, h, y, n = 10) => { const g = new THREE.CylinderGeometry(r, r, h, n); g.translate(0, y, 0); return g; }; return joinColored([[c(0.09, 0.18, 0), '#a8743f'], [c(0.097, 0.026, -0.055), '#565f66'], [c(0.097, 0.026, 0.05), '#565f66'], [c(0.074, 0.012, 0.088), '#33333a'], [c(0.095, 0.03, -0.004), '#b8432c']]); })() };
// Glass: three greenish panes with cork between them, on their way in a wooden strap.
// A green board with chips and a row of contacts, and a dark frame with a pale pane, which lies on its back.
KINDS.circuit = { name: 'circuit board', color: '#ffffff', low: 0.025, lying: 0, geo: joinColored([[block(0, -0.012, 0, 0.27, 0.022, 0.2), '#2f7d4f'], [block(0.04, 0.008, -0.02, 0.09, 0.022, 0.08), '#26282d'], [block(-0.08, 0.006, 0.04, 0.06, 0.018, 0.04), '#26282d'], [block(-0.08, 0.005, -0.05, 0.035, 0.016, 0.05), '#c46a3c'], [block(0.105, 0.006, 0.05, 0.03, 0.018, 0.045), '#d9dcd6'], [block(0, 0.001, 0.09, 0.2, 0.012, 0.028), '#e0b64a']]) };
KINDS.screen = { name: 'screen', color: '#ffffff', low: 0.03, lying: 0, geo: joinColored([[block(0, -0.006, 0, 0.36, 0.04, 0.25), '#2b2f36'], [block(0, 0.016, -0.012, 0.31, 0.012, 0.185), '#9fdcea'], [block(-0.07, 0.0175, -0.04, 0.09, 0.012, 0.05), '#d3f1f6'], [block(0.13, 0.016, 0.104, 0.03, 0.012, 0.012), '#7ddf8a']]) };
// A laptop, closed. OPEN_LAPTOP: the same one open, in both hands, its screen towards +z. And a smartphone on its back.
KINDS.laptop = { name: 'laptop', color: '#ffffff', low: 0.018, lying: 0, geo: joinColored([[block(0, -0.008, 0, 0.32, 0.02, 0.22), '#a9b2ba'], [block(0, 0.0095, 0, 0.314, 0.017, 0.214), '#8f99a3'], [block(0, 0.0125, 0, 0.05, 0.017, 0.05), '#e6f5f8']]) };
export const OPEN_LAPTOP = (() => {
  const lid = [[block(0, 0.1, 0, 0.32, 0.2, 0.014), '#8f99a3'], [block(0, 0.104, -0.0065, 0.29, 0.165, 0.008), '#1f2a35'], [block(0, 0.113, -0.0085, 0.262, 0.128, 0.008), '#7fcbe0'], [block(-0.05, 0.128, -0.0105, 0.11, 0.05, 0.008), '#e6f5f8'], [block(0.072, 0.108, -0.0105, 0.06, 0.09, 0.008), '#7ddf8a']];
  for (const [g] of lid) { g.rotateX(0.22); g.translate(0, 0.006, 0.108); }
  return joinColored([[block(0, 0, 0, 0.32, 0.022, 0.22), '#a9b2ba'], [block(0, 0.0085, 0.028, 0.28, 0.012, 0.1), '#2b2f36'], [block(0, 0.0085, -0.066, 0.1, 0.01, 0.056), '#7c868f'], ...lid]).rotateY(Math.PI);
})();
const phone = shell => joinColored([[block(0, 0, 0, 0.1, 0.016, 0.19), shell], [block(0, 0.0055, 0.002, 0.086, 0.012, 0.158), '#7fcbe0'], [block(0, 0.0075, 0.05, 0.066, 0.012, 0.034), '#e6f5f8'], ...[-0.022, 0.022].flatMap((x, i) => [[block(x, 0.0075, 0.004, 0.026, 0.012, 0.026), i ? '#7ddf8a' : '#f0b54a'], [block(x, 0.0075, -0.038, 0.026, 0.012, 0.026), i ? '#e8745a' : '#5b8fd6']])]);
KINDS.smartphone = { name: 'smartphone', color: '#ffffff', low: 0.008, lying: 0, geo: phone('#2b2f36') };
KINDS.myphone = { name: 'personal phone', color: '#ffffff', low: 0.008, lying: 0, geo: phone('#c0452c') };      // one the player is logged in on. Its red shell tells it from the others
KINDS.glass = { name: 'glass', names: 'glass', color: '#ffffff', low: 0.05, lying: 0, geo: joinColored([...[-0.034, 0.002, 0.038].flatMap((y, i) => [[block(0, y, 0, 0.23, 0.018, 0.29), i === 1 ? '#a9d9c8' : '#cdeee0']]), [block(0, 0.002, 0.075, 0.244, 0.098, 0.028), '#b98d5a'], [block(0, 0.002, -0.075, 0.244, 0.098, 0.028), '#b98d5a']]) };
KINDS.log = { name: 'log', color: '#ffffff', low: 0.15, lying: Math.PI / 2, heavy: true, geo: (() => {
  const end = y => { const g = new THREE.CylinderGeometry(0.135, 0.135, 0.012, 8); g.translate(0, y, 0); return g; };
  return joinColored([[new THREE.CylinderGeometry(0.155, 0.165, 1.97, 8), '#6b4c33'], [end(0.985), '#d8b27c'], [end(-0.985), '#d8b27c']]);
})() };
// A plank is as long as a log, with two seams along it.
KINDS.plank = { name: 'plank', color: '#ffffff', low: 0.025, lying: Math.PI / 2, flat: true, geo: joinColored([[new THREE.BoxGeometry(0.485, 1.98, 0.05), '#c99a5f'], ...[-0.13, 0.1].map(x => { const g = new THREE.BoxGeometry(0.014, 1.96, 0.053); g.translate(x, 0, 0); return [g, '#a97a44']; })]) };
// Parts of a truck, made in a factory. They take both hands. foot: half their size across and along, high: how thick they are.
const STEEL = '#565f66', PAINT = '#2c7486';
KINDS.beam = { name: 'frame beam', color: '#ffffff', low: 0.08, lying: 0, foot: [0.08, 0.5], high: 0.16, geo: joinColored([[block(0, 0.07, 0, 0.15, 0.022, 1), STEEL], [block(0, -0.07, 0, 0.15, 0.022, 1), STEEL], [block(0, 0, 0, 0.05, 0.12, 1), '#454d53'], ...[-0.38, 0, 0.38].map(z => [block(0, 0, z, 0.13, 0.12, 0.03), STEEL])]) };
KINDS.wheel = { name: 'wheel', color: '#ffffff', low: 0.15, lying: 0, foot: [0.42, 0.42], high: 0.29, geo: (() => {
  const round = (r, h, n) => new THREE.CylinderGeometry(r, r, h, n); return joinColored([[round(0.42, 0.28, 14), '#25211f'], [round(0.2, 0.3, 8), '#d8c9a4'], [block(0, 0, 0, 0.26, 0.31, 0.07), '#23292c']]);
})() };
/** The sizes of engines. from: what one is made of. fast, strong: its top speed and how quickly it gets there, next to the small one. tow: how much of that is left for each trailer it pulls. paint: the color of its top. */
/** metres: how far one gets with a litre of fuel. */
export const ENGINES = {
  engine: { word: 'small', from: { iron: 4 }, fast: 1, strong: 1, tow: 0.75, metres: 50, paint: '#3f9b4b' },
  engine2: { word: 'medium', from: { steel: 4, copper: 2 }, fast: 1.2, strong: 1.4, tow: 0.85, metres: 40, paint: '#e07b22' },
  engine3: { word: 'large', from: { steel: 4, brass: 3, circuit: 1 }, fast: 1.4, strong: 1.8, tow: 0.95, metres: 30, paint: '#c0342b' },
};
export const isEngine = kind => kind in ENGINES;
/** What a turbo does to the engine it is on: from: what one is made of, fast, strong: times what the engine has. A trailer takes only half as much of its speed then. */
export const TURBO = { from: { steel: 2, brass: 2 }, fast: 1.1, strong: 1.4 };
KINDS.turbo = { name: 'turbo', color: '#ffffff', low: 0.11, lying: 0, geo: (() => {
  const round = (r, l, x, color, n = 10) => { const g = new THREE.CylinderGeometry(r, r, l, n); g.rotateZ(Math.PI / 2); g.translate(x, 0, 0); return [g, color]; };
  return joinColored([round(0.1, 0.085, -0.085, '#3b4247'), round(0.045, 0.08, -0.01, '#8b9296', 8), round(0.11, 0.09, 0.07, '#8d989f'), round(0.055, 0.05, 0.135, '#cf8f32', 8), [block(0.07, 0.05, 0.11, 0.075, 0.09, 0.09), '#8d989f'], [block(-0.085, -0.04, -0.1, 0.07, 0.07, 0.06), '#3b4247']]);
})() };
for (const [kind, { word, paint }] of Object.entries(ENGINES)) KINDS[kind] = { name: `${word} engine`, ...(kind !== 'engine' && { like: 'engine' }), color: '#ffffff', low: 0.2, lying: 0, foot: [0.24, 0.34], high: 0.46, geo: (() => {
  const fan = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 8); fan.rotateX(Math.PI / 2); fan.translate(0, 0.04, 0.33); const pipe = new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6); pipe.rotateX(Math.PI / 2); pipe.translate(0.22, 0.1, -0.02);
  return joinColored([[block(0, -0.12, 0, 0.3, 0.16, 0.52), '#3b4247'], [block(0, 0.03, 0, 0.36, 0.2, 0.6), STEEL], [block(0, 0.18, 0, 0.2, 0.12, 0.54), paint], [fan, '#d8c9a4'], [pipe, kind !== 'engine' ? paint : '#8b9296'], ...(kind === 'engine3' ? [[block(0, 0.25, -0.06, 0.1, 0.04, 0.3), '#3b4247']] : []), ...[-0.18, 0, 0.18].map(z => [block(-0.2, 0.06, z, 0.06, 0.1, 0.09), '#8b9296'])]);
})() };
KINDS.panel = { name: 'body panel', color: '#ffffff', low: 0.035, lying: 0, foot: [0.38, 0.5], high: 0.07, geo: joinColored([[block(0, 0, 0, 0.76, 0.04, 1), PAINT], [block(0.36, 0, 0, 0.04, 0.07, 1), '#255f6e'], [block(-0.36, 0, 0, 0.04, 0.07, 1), '#255f6e'], [block(0, 0.012, 0, 0.06, 0.04, 0.92), '#efe0bb']]) };
/** The sizes of fuel tanks. litres: how much fits, iron: what one is made of, size: how thick and long it is next to the one in the middle, bands: where its straps are. */
export const TANKS = { minitank: { word: 'small', litres: 50, iron: 1, size: [0.8, 0.72], bands: [0] }, tank: { word: 'medium', litres: 100, iron: 2, size: [1, 1], bands: [-0.28, 0.28] }, bigtank: { word: 'large', litres: 200, iron: 4, size: [1.15, 1.22], bands: [-0.36, 0, 0.36] } };
export const isTank = kind => kind in TANKS;
for (const [kind, { word, litres, size: [wide, long], bands }] of Object.entries(TANKS)) KINDS[kind] = { name: `${word} fuel tank`, ...(kind !== 'tank' && { like: 'tank' }), water: litres, color: '#ffffff', low: 0.21 * wide, lying: 0, foot: [0.22 * wide, 0.4 * long], high: 0.42 * wide + 0.02, geo: (() => {
  const round = (r, l, z) => { const g = new THREE.CylinderGeometry(r, r, l, 10); g.rotateX(Math.PI / 2); g.translate(0, 0, z); return g; }, cap = new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8); cap.translate(0.06 * wide, 0.205 * wide, 0.14 * long);
  return joinColored([[round(0.2 * wide, 0.74 * long, 0), '#8b9296'], [round(0.17 * wide, 0.8 * long, 0), '#747c81'], ...bands.map(z => [round(0.2 * wide + 0.01, 0.05, z * 0.74 * long), '#3b4247']), [cap, '#b8432c']]);
})() };
KINDS.pallet = { name: 'pallet', color: '#ffffff', low: 0.07, lying: 0, foot: [0.49, 0.99], high: 0.14, geo: joinColored([      // as long as a plank: boards on nine blocks, and boards below. A fork fits in between from all sides
  ...[-0.44, 0, 0.44].flatMap(x => [[block(x, 0.032, 0, 0.1, 0.024, 1.975), '#a97a44'], ...[-0.9, 0, 0.9].map(z => [block(x, -0.012, z, 0.1, 0.064, 0.16), '#a97a44'])]), ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(i => [block(0, 0.057, i * 0.2275, 0.985, 0.026, 0.165), i & 1 ? '#c99a5f' : '#d2a76c']), ...[-0.9, 0, 0.9].map(z => [block(0, -0.057, z, 0.985, 0.026, 0.15), '#b98a58']),
]) };
KINDS.hitch = { name: 'hitch', color: '#ffffff', low: 0.09, lying: 0, foot: [0.17, 0.21], high: 0.24, geo: (() => {
  const ball = new THREE.SphereGeometry(0.065, 8, 6); ball.translate(0, 0.09, 0.1); const neck = new THREE.CylinderGeometry(0.03, 0.045, 0.08, 8); neck.translate(0, 0, 0.1);
  return joinColored([[block(0, -0.05, 0.02, 0.12, 0.08, 0.34), '#3b4247'], [block(0, -0.01, -0.17, 0.32, 0.16, 0.05), STEEL], [neck, '#8b9296'], [ball, '#b9c1c5'], ...[-0.11, 0.11].flatMap(x => [-0.05, 0.03].map(y => [block(x, y, -0.2, 0.04, 0.04, 0.02), '#b9c1c5']))]);
})() };
const material = k => new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: !!KINDS[k].geo.attributes.color });
/** Logs and planks are long: they lie in line with each other and pile up. */
const long = kind => !!(KINDS[kind]?.heavy || KINDS[kind]?.flat);
/** Parts are broad: they lie beside and on top of each other too. */
const broad = kind => !!KINDS[kind]?.foot;
/** Half the size of a thing seen from above, across it and along it. */
export const footOf = kind => KINDS[kind]?.foot ?? (KINDS[kind]?.heavy ? [0.16, 0.985] : KINDS[kind]?.flat ? [0.2425, 0.99] : [0.07, 0.07]);
/** How thick a part is, and logs and planks below one. */
export const highOf = kind => KINDS[kind].high ?? (KINDS[kind].heavy ? THICK - 0.01 : KINDS[kind].flat ? BOARD : 0.1);
/** Whether two things that lie flat cover each other, seen from above. Each is { kind, x, z, turn }. */
function covers(a, b) {
  const side = o => { const t = long(o.kind) ? -o.turn : o.turn; return [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]]; }, A = side(a), B = side(b), fa = footOf(a.kind), fb = footOf(b.kind), dx = b.x - a.x, dz = b.z - a.z;
  if (a.kind === 'wheel' && b.kind === 'wheel') return Math.hypot(dx, dz) < 0.82;
  const reach = (axes, foot, [x, z]) => axes.reduce((r, v, i) => r + Math.abs(v[0] * x + v[1] * z) * foot[i], 0);
  return [...A, ...B].every(v => Math.abs(dx * v[0] + dz * v[1]) < reach(A, fa, v) + reach(B, fb, v) - 0.02);
}
// ---------- pallets and crates snap ----------
// Four crates beside each other take the room of one pallet, which is two metres of ground.
const HALF = 0.25;      // how far the middle of a crate is from the middle of its metre of ground
/** Whether a kind of thing snaps into place. */
export const isSnap = kind => baseOf(kind) === 'pallet' || isPiled(kind);
/** How many crates and barrels stand on each other at most, everywhere. A pallet starts a new count: how many of those go on each other depends on the floor, see TOWERS. */
export const STACKS = { crate: 3, barrel: 2 }, FULL_PILE = `Crates stack ${STACKS.crate} high at most, barrels ${STACKS.barrel}`, ONE_LAYER = 'On a pallet barrels stand in one layer';
/** Whether a kind of thing is a crate or a barrel: several of them stand on a pallet. */
export const isPiled = kind => baseOf(kind) in STACKS;
/** How many crates, or barrels, there are from a thing down to the ground, itself included. others: all that lies there. */
function pileDown(it, others, base) {
  let n = 0; for (const o of others) if (o !== it && o.kind !== 'pallet' && o.y < it.y && (broad(o.kind) || long(o.kind)) && Math.abs(o.y + highOf(o.kind) - it.y) < 0.06 && covers(it, o)) n = Math.max(n, pileDown(o, others, base)); return n + (baseOf(it.kind) === base ? 1 : 0);
}
/** The pallet that a pile stands on, or undefined. */
function palletUnder(it, others) {
  for (const o of others) if (o !== it && o.y < it.y && broad(o.kind) && Math.abs(o.y + highOf(o.kind) - it.y) < 0.06 && covers(it, o)) { const p = o.kind === 'pallet' ? o : palletUnder(o, others); if (p) return p; }
}
/** Why a crate or barrel, or one in a load, would be higher up than those may stand, or null. A pallet that is moved with two layers of barrels, from before there was only one, keeps them. */
export function fullPile(list, others) {
  const all = [...others, ...list], loaded = list.some(it => it.kind === 'pallet');
  for (const it of list) if (isPiled(it.kind)) { const base = baseOf(it.kind), n = pileDown(it, all, base); if (n > STACKS[base]) return FULL_PILE; if (n > 1 && base === 'barrel' && !loaded && palletUnder(it, all)) return ONE_LAYER; }
  return null;
}
export const tooHigh = (list, others) => !!fullPile(list, others);
/** How many loaded pallets stand on each other at most on each kind of floor. */
export const TOWERS = { ground: 1, wood: 2, stone: 4, asphalt: 6 };
const FULL_TOWER = { wheels: 'On vehicles loaded pallets can’t stand on each other', ground: `On the ground loaded pallets can’t stand on each other. ${TOWERS.stone} high goes on stone foundations`, wood: `Wood foundations hold loaded pallets ${TOWERS.wood} high at most`, stone: `Stone foundations hold loaded pallets ${TOWERS.stone} high at most, asphalt ${TOWERS.asphalt}`, asphalt: `Asphalt holds loaded pallets ${TOWERS.asphalt} high at most` };
/** How many loads there are under a thing. Empty pallets on each other are none, whatever lies on a pallet or carries one is one. */
export function tiers(it, all, known = new Map()) {
  if (known.has(it)) return known.get(it); let n = 0;
  for (const o of all) if (o !== it && o.y < it.y && (broad(o.kind) || long(o.kind)) && Math.abs(o.y + highOf(o.kind) - it.y) < 0.06 && Math.hypot(o.x - it.x, o.z - it.z) < 2.3 && covers(it, o)) n = Math.max(n, tiers(o, all, known) + (it.kind === 'pallet' && o.kind !== 'pallet' ? 1 : 0));
  known.set(it, n); return n;
}
/** Why some pallets, with what is on them, would stand too high, or null. floor: gives the kind of floor under a pallet, as in TOWERS, or 'wheels'. */
export function towering(list, others, floor) {
  const all = [...others, ...list], known = new Map();
  for (const p of list) if (p.kind === 'pallet') { const n = tiers(p, all, known); if (!n) continue; const on = floor(p); if (n >= (TOWERS[on] ?? 1)) return FULL_TOWER[on]; } return null;
}
const axes = o => { const t = long(o.kind) ? -o.turn : o.turn; return [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]]; };
/** How much of a thing has something right under it, from 0 to 1. Each is { kind, x, z, y, turn }. */
export function borne(it, others) {
  const [w, l] = footOf(it.kind), [u, v] = axes(it), under = others.filter(o => (broad(o.kind) || long(o.kind)) && Math.abs(o.y + highOf(o.kind) - it.y) < 0.04).map(o => [o, axes(o), footOf(o.kind)]); let n = 0;
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { const a = ((i + 0.5) / 3 - 1) * w, b = ((k + 0.5) / 3 - 1) * l, x = it.x + u[0] * a + v[0] * b, z = it.z + u[1] * a + v[1] * b; if (under.some(([o, ax, f]) => ax.every((d, j) => Math.abs((x - o.x) * d[0] + (z - o.z) * d[1]) < f[j]))) n++; }
  return n / 36;
}
/** Which of some things that lie flat the middle of the view meets first, and where: { it, x, z }, or null. */
export function struck(camera, list) {
  const eye = camera.position, look = camera.getWorldDirection(new THREE.Vector3()); let best = null, first = Infinity;
  for (const it of list) {
    const [u, v] = axes(it), [w, l] = footOf(it.kind), dx = eye.x - it.x, dz = eye.z - it.z; let near = 0, far = Infinity;
    for (const [from, way, low, high] of [[dx * u[0] + dz * u[1], look.x * u[0] + look.z * u[1], -w, w], [eye.y, look.y, it.y, it.y + highOf(it.kind)], [dx * v[0] + dz * v[1], look.x * v[0] + look.z * v[1], -l, l]]) { const d = Math.abs(way) < 1e-6 ? 1e-6 : way, a = (low - from) / d, b = (high - from) / d; near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b)); }
    if (near <= far && near < first) { first = near; best = { it, x: eye.x + look.x * near, z: eye.z + look.z * near }; }
  }
  return best;
}
// Planks and logs lie on a pallet in rows, and so do frame beams: those are a metre long, so there are two behind each other.
const isBeam = kind => kind === 'beam', BEAM = 0.25;
/** Whether a kind of thing lies in rows on pallets and vehicles. */
export const isRowed = kind => long(kind) || isBeam(kind);
/** The place for a beam on the grid closest to a point on the ground: half a metre has two of them side by side. */
export function beamCell(x, z, turn) {
  const quarter = Math.round(turn / (Math.PI / 2)) * Math.PI / 2, along = Math.abs(Math.cos(quarter)) > 0.7, side = v => (Math.floor(v / BEAM) + 0.5) * BEAM, mid = v => Math.floor(v) + 0.5;
  return along ? { x: side(x), z: mid(z), turn: quarter } : { x: mid(x), z: side(z), turn: quarter };
}
/** How far apart logs and planks lie side by side. */
export const pitchOf = kind => isBeam(kind) ? BEAM : KINDS[kind].heavy ? THIRD : WIDTH;
/** The places on a pallet, across it and along it. */
const lanesOf = kind => isBeam(kind) ? [-0.5, 0.5].flatMap(e => [-1.5, -0.5, 0.5, 1.5].map(d => [d * BEAM, e])) : (KINDS[kind].heavy ? [-THIRD, 0, THIRD] : [-WIDTH / 2, WIDTH / 2]).map(d => [d, 0]), isPallet = o => o.kind === 'pallet';
/** How many planks, logs or beams lie on each other at most, on a pallet or on wheels. */
export const layersOf = kind => isBeam(kind) ? 4 : KINDS[kind].heavy ? 3 : 10;
/** Whether something lies on a pallet or above it, seen from above by its middle. */
const above = (p, o) => { const [u, v] = axes(p), dx = o.x - p.x, dz = o.z - p.z; return o !== p && o.y > p.y + 0.1 && Math.abs(dx * u[0] + dz * u[1]) < 0.52 && Math.abs(dx * v[0] + dz * v[1]) < 1.02; };
/** Whether a plank, log or beam would touch a pallet, or what lies on one. */
export const onPallets = (it, others) => { const all = others.filter(isPallet); return others.some(o => (isPallet(o) || all.some(p => above(p, o))) && covers(it, o)); };
/** Whether any of some things lies on a pallet. */
export const bears = (p, others) => others.some(o => above(p, o));
/** Where the next plank, log or beam goes on a pallet, closest to a point, with the problem if it can't. others: all that lies there. */
export function stacked(kind, p, others, near) {
  const [u, v] = axes(p), own = others.filter(o => above(p, o)), rest = others.filter(o => o !== p && !own.includes(o) && (broad(o.kind) || long(o.kind))), top = p.y + highOf('pallet'), thick = isBeam(kind) ? highOf(kind) : KINDS[kind].heavy ? THICK : BOARD, many = layersOf(kind);
  const lanes = lanesOf(kind), all = lanes.map(([d, e]) => { const it = { kind, x: p.x + u[0] * d + v[0] * e, z: p.z + u[1] * d + v[1] * e, turn: long(kind) ? -p.turn : p.turn }; it.y = own.reduce((y, o) => covers(it, o) ? Math.max(y, o.y + (o.kind === kind ? thick : highOf(o.kind))) : y, top); return it; });
  const { ...it } = all.sort((a, b) => Math.abs(a.y - b.y) > 0.01 ? a.y - b.y : Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z))[0];
  const problem = own.some(o => o.kind !== kind) ? 'Something else lies on this pallet' : it.y > top + (many - 0.5) * thick ? `The pallet is full, it holds ${many * lanes.length} ${KINDS[kind].name}s` : rest.some(o => o.y < it.y + thick - 0.01 && o.y + highOf(o.kind) > it.y + 0.01 && covers(it, o)) ? 'Something is in the way' : null;
  return { it, problem };
}
// ---------- whole loads, for the forklift ----------
// A frame is { x, z, y, turn }: a place in the world, or on a bed, that other things are measured from. x goes across it and z along it, like a vehicle's own axes.
/** Which way a kind of thing counts its turn: the ones that lie on their side count the other way round. */
const sign = kind => long(kind) || !broad(kind) && KINDS[kind].lying ? -1 : 1;
/** A thing as seen from a frame, and one seen from a frame in the world. */
export const into = (f, it) => { const s = Math.sin(f.turn), c = Math.cos(f.turn), dx = it.x - f.x, dz = it.z - f.z; return { ...it, x: dx * c - dz * s, z: dx * s + dz * c, y: it.y - f.y, turn: it.turn - sign(it.kind) * f.turn }; };
export const outOf = (f, it) => { const s = Math.sin(f.turn), c = Math.cos(f.turn); return { ...it, x: f.x + it.x * c + it.z * s, z: f.z - it.x * s + it.z * c, y: f.y + it.y, turn: it.turn + sign(it.kind) * f.turn }; };
/** A thing and everything that lies on it, and on that. */
export function stackOn(p, all) {
  const out = [p]; for (const o of [...all].sort((a, b) => a.y - b.y)) if (o !== p && out.some(s => { const high = highOf(s.kind); return o.y > s.y + Math.min(high, 0.24) - 0.06 && o.y < s.y + high + 0.06 && o.y > s.y + 0.02 && covers(s, o); })) out.push(o); return out;
}
/** Whether something lies on a pallet, so that it can't be pulled out by hand. */
export const isLoaded = (p, all) => p.kind === 'pallet' && stackOn(p, all.filter(o => Math.hypot(o.x - p.x, o.z - p.z) < 2)).length > 1;
/** Whether any of some things would be inside any of the others. */
export const clash = (list, others) => list.some(a => others.some(b => (broad(b.kind) || long(b.kind)) && a.y < b.y + highOf(b.kind) - 0.02 && b.y < a.y + highOf(a.kind) - 0.02 && covers(a, b)));
/** The highest of some pallets that a thing lies on or above, or undefined. */
export const bearing = (it, pallets) => pallets.filter(p => above(p, it)).sort((a, b) => b.y - a.y)[0];
/** The places for a crate on a pallet, and on a metre of ground. */
export const quarters = o => row(o, [-0.75, -0.25, 0.25, 0.75]);
const row = (o, all) => all.map(d => ({ x: o.x + Math.sin(o.turn) * d, z: o.z + Math.cos(o.turn) * d, turn: o.turn }));
const pairs = (o, all) => [-HALF, HALF].flatMap(s => row({ ...o, x: o.x + Math.cos(o.turn) * s, z: o.z - Math.sin(o.turn) * s }, all));
/** The places for a crate or a barrel on a pallet, and on a metre of ground: barrels take half as much, so two of them stand side by side. */
export const placesOn = (kind, o) => baseOf(kind) === 'barrel' ? pairs(o, [-0.75, -0.25, 0.25, 0.75]) : quarters(o);
const placesIn = (kind, o) => baseOf(kind) === 'barrel' ? pairs(o, [-HALF, HALF]) : row(o, [-HALF, HALF]);
/** The places on the grid for a pallet that is turned by some quarters, closest to a point first: one metre by two. Each has the ground it covers as its middle and half its size. */
export function berths(x, z, turn, most = 1) {
  const along = Math.abs(Math.cos(turn)) > 0.7, mid = v => Math.floor(v) + 0.5, out = [];
  for (let d = -most; d <= most; d++) out.push(along ? { x: mid(x), z: Math.round(z) + d, hw: 0.5, hl: 1 } : { x: Math.round(x) + d, z: mid(z), hw: 1, hl: 0.5 });
  return out.map(o => ({ ...o, off: along ? Math.abs(o.z - z) : Math.abs(o.x - x) })).sort((a, b) => a.off - b.off);
}
/** How a thing lies on the ground. roll: turned about its own length first. */
const lie = (k, turn, e) => { if (!k.lying) return e.set(0, turn, 0, 'XYZ'); const { tilt } = k; e.set(k.lying, tilt ? 0 : k.roll ?? 0, turn, 'XZY'); return tilt ? e.setFromQuaternion(new THREE.Quaternion().setFromEuler(e).multiply(tilt), 'XZY') : e; };
/** A tool lies on its side, with its head and the end of its handle on the ground: works out how far it leans for that, and how high its middle is then. */
for (const k of Object.values(KINDS)) if (k.tool) {
  const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), k.roll ?? 0), at = k.geo.attributes.position, p = new THREE.Vector3(), all = [], half = 0.12;      // half: about where it balances
  for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyQuaternion(roll); all.push([p.y, -p.z]); }      // along the handle, and up
  let least = -Infinity, slope = 0;      // the line below all of it, at the place where it balances
  for (const a of all) if (a[0] <= half) for (const b of all) if (b[0] > half) { const up = (b[1] - a[1]) / (b[0] - a[0]), y = a[1] + up * (half - a[0]); if (Math.abs(up) < 0.6 && y > least && all.every(c => c[1] >= y + up * (c[0] - half) - 1e-5)) { least = y; slope = up; } }
  const lean = Math.atan(slope); k.tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), lean).multiply(roll); k.low = -(least - slope * half) * Math.cos(lean);
}
const mats = {}; for (const k in KINDS) { mats[k] = material(k); mats[k].color.set(KINDS[k].color); }

// ---------- crates ----------
// A crate holds small things of one kind. Every way it can be filled is a kind of its own, 'crate:stone:5', so that a full one goes wherever an empty one can: into the hands, on the ground, on a cart, in storage and in a save.
/** How many of a kind a crate holds: always full layers, so 16 of what lies eight to a layer, and 12 of the rest. */
export const crateRoom = kind => FILL[kind][0] * FILL[kind][1] === 8 ? 16 : 12;
const FILL = { stone: [3, 2, 0.3, 0.21, 0.145, 0.95], ore: [3, 2, 0.3, 0.21, 0.15, 0.95], copperore: [3, 2, 0.3, 0.21, 0.15, 0.95], zincore: [3, 2, 0.3, 0.21, 0.15, 0.95], sand: [3, 2, 0.3, 0.21, 0.1, 1], zinc: [4, 1, 0.23, 0, 0.092, 1], brass: [4, 1, 0.23, 0, 0.092, 1], coal: [3, 2, 0.3, 0.21, 0.14, 0.95], iron: [4, 1, 0.23, 0, 0.092, 1], copper: [4, 1, 0.23, 0, 0.092, 1], steel: [4, 1, 0.23, 0, 0.092, 1], rubber: [4, 1, 0.225, 0, 0.11, 0.95], glass: [4, 1, 0.235, 0, 0.105, 0.9], plastic: [4, 1, 0.225, 0, 0.105, 0.95], gunpowder: [4, 2, 0.215, 0.2, 0.18, 1, 0], pistolmag: [6, 2, 0.145, 0.2, 0.05, 1, 0], riflemag: [6, 1, 0.145, 0, 0.06, 1, 0], bottle: [6, 2, 0.145, 0.2, 0.26, 1, 0], waterbottle: [6, 2, 0.145, 0.2, 0.26, 1, 0], wire: [3, 1, 0.3, 0, 0.09, 1], cable: [3, 1, 0.3, 0, 0.1, 0.95], circuit: [3, 2, 0.3, 0.21, 0.09, 0.95, 0], screen: [2, 1, 0.42, 0, 0.055, 1, 0], laptop: [2, 1, 0.42, 0, 0.044, 1, 0], smartphone: [6, 2, 0.145, 0.21, 0.024, 1, 0], turbo: [3, 2, 0.3, 0.21, 0.17, 0.8, 0], wool: [3, 2, 0.3, 0.21, 0.14, 1], meat: [2, 2, 0.42, 0.21, 0.09, 0.9, Math.PI * 1.01], cooked: [2, 2, 0.42, 0.21, 0.09, 0.9, Math.PI * 1.01], wheat: [2, 3, 0.45, 0.14, 0.105, 0.85], corn: [2, 3, 0.42, 0.135, 0.1, 0.95], cornseed: [3, 2, 0.3, 0.21, 0.15, 1], carrot: [2, 3, 0.42, 0.135, 0.09, 0.95], potato: [4, 2, 0.215, 0.2, 0.11, 1], berries: [4, 2, 0.215, 0.2, 0.1, 1], baked: [4, 2, 0.215, 0.2, 0.115, 1, 0], egg: [4, 2, 0.21, 0.19, 0.12, 1, 0], friedegg: [3, 1, 0.29, 0, 0.055, 1, 0], arrow: [1, 6, 0, 0.07, 0.05, 1], feather: [4, 1, 0.21, 0, 0.045, 0.95, 0], bone: [4, 2, 0.21, 0.19, 0.065, 0.75, 0], mushroom: [4, 2, 0.215, 0.2, 0.15, 1, 0], medicine: [4, 2, 0.215, 0.2, 0.175, 0.95, 0], seeds: [3, 2, 0.3, 0.21, 0.15, 1], stick: [1, 4, 0, 0.105, 0.075, 1] };      // how many lie beside each other across and along, how far apart, how thick a layer is, how much smaller they are drawn, and how far each is turned from the one before
const slats = cleared([...[-0.455, 0.455].flatMap(x => [-0.21, 0.21].map(z => [block(x, 0, z, 0.05, 0.4, 0.05), '#8c5c30'])), [block(0, -0.185, 0, 0.93, 0.03, 0.44), '#b98a58'],
  ...[-0.125, 0.005, 0.135].flatMap((y, i) => [...[-0.234, 0.234].map(z => [block(0, y, z, 0.98, 0.1, 0.02), i & 1 ? '#c99a5f' : '#d2a76c']), ...[-0.48, 0.48].map(x => [block(x, y, 0, 0.02, 0.1, 0.448), i & 1 ? '#d2a76c' : '#c99a5f'])])]);
/** What a crate with n things of a kind in it looks like. */
function crateShape(kind, n) {
  const parts = slats.map(([g, c]) => [g.index ? g.toNonIndexed() : g, new THREE.Color(c)]);
  if (n) {
    const k = KINDS[kind], [a, b, dx, dz, up, size, twist = 1.7] = FILL[kind], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const g = k.geo.index ? k.geo.toNonIndexed() : k.geo.clone(), at = new THREE.Vector3((i % a - (a - 1) / 2) * dx, -0.17 + k.low * size + Math.floor(i / (a * b)) * up, (Math.floor(i / a) % b - (b - 1) / 2) * dz);
      g.applyMatrix4(m.compose(at, q.setFromEuler(k.lying ? e.set(Math.PI / 2, 0, Math.PI / 2, 'XZY') : e.set(0, dx && dz ? i * twist : 0, 0, 'XYZ')), new THREE.Vector3(size, size, size))); parts.push([g, k.geo.attributes.color ? null : new THREE.Color(k.color)]);
    }
  }
  const color = []; for (const [g, c] of parts) for (let i = 0; i < g.attributes.position.count; i++) c ? color.push(c.r, c.g, c.b) : color.push(g.attributes.color.getX(i), g.attributes.color.getY(i), g.attributes.color.getZ(i));
  const g = join(parts.map(p => p[0])); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g;
}
/** Whether a kind is not counted in words: ore, coal, wool, wheat, meat. */
export function isMass(kind) { return kind === 'ore' || kind === 'copperore' || kind === 'zincore' || kind === 'sand' || kind === 'coal' || kind === 'wool' || kind === 'wheat' || kind === 'corn' || kind === 'berries' || kind === 'medicine' || kind === 'meat' || kind === 'cooked' || kind === 'rubber' || kind === 'plastic' || kind === 'glass' || kind === 'gunpowder'; }
const word = kind => KINDS[kind].names ?? KINDS[kind].name + (isMass(kind) ? '' : 's');
for (const kind of [null, ...Object.keys(FILL)]) for (let n = kind ? 1 : 0; n <= (kind ? crateRoom(kind) : 0); n++) {
  let geo = null; const full = kind && `with ${n} ${n === 1 ? KINDS[kind].name : word(kind)}`;
  KINDS[crateOf(kind, n)] = { name: kind ? `crate ${full}` : 'crate', ...(kind && { names: `crates ${full}`, like: 'crate' }), color: '#ffffff', low: 0.2, lying: 0, foot: [0.49, 0.245], high: 0.4, crate: { kind, n }, get geo() { return geo ??= crateShape(kind, n); } };      // the shape is made when it is first seen
}
mats.crate = new THREE.MeshLambertMaterial({ flatShading: true, vertexColors: true });
/** Whether it is a crate or a barrel, whose shapes are made when they are first seen. */
const filled = kind => !!(KINDS[kind].crate || KINDS[kind].drum);
/** The kind of a crate with n things of a kind in it. */
export function crateOf(kind, n) { return n ? `crate:${kind}:${n}` : 'crate'; }
/** What is in a crate, { kind, n }, or null for everything that isn't one. */
export const inCrate = kind => KINDS[kind]?.crate ?? null;
/** What a crate becomes when one more thing is put in, or null when it can't be. */
export function packed(crate, kind) { const c = inCrate(crate); return c && kind in FILL && (!c.n || c.kind === kind && c.n < crateRoom(kind)) ? crateOf(kind, c.n + 1) : null; }
/** What a crate becomes when a thing is taken out. */
export function unpacked(crate) { const { kind, n } = inCrate(crate); return crateOf(kind, n - 1); }

// ---------- barrels ----------
// A steel barrel holds ten times ten litres. Like the crates every way it can be filled is a kind of its own: 'barrel:oil:4'. Its lid is off until it is full.
export const BARREL = 10, LITRES = 10, LIQUIDS = { oil: { name: 'crude oil', color: '#17130f' }, fuel: { name: 'fuel', color: '#e2a72e' }, bitumen: { name: 'bitumen', color: '#2c2a33', mark: '#b9bec4' }, sulfur: { name: 'sulfur', color: '#f0e04a' }, water: { name: 'water', color: '#4f9fc4' } };      // mark: the band around a full barrel, when it isn't the colour of what is in it
function barrelShape(kind, n) {
  const R = 0.238, IN = 0.218, H = 0.78, RED = '#a8402b', DEEP = '#7d2f20', tube = (r, h, y, open = false) => { const g = new THREE.CylinderGeometry(r, r, h, 14, 1, open); g.translate(0, y, 0); return g; }, disc = (r, y) => { const g = new THREE.CircleGeometry(r, 14); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); g.translate(0, y, 0); return g; };
  const parts = [[tube(R, H, 0, true), RED], ...[-0.375, -0.13, 0.13, 0.375].map(y => [tube(R + 0.008, 0.03, y, true), DEEP])], full = n === BARREL;
  if (full) parts.push([disc(R, H / 2 - 0.025), DEEP], [tube(0.035, 0.03, H / 2 - 0.012).translate(0.12, 0, 0), '#efe0bb'], [tube(R + 0.004, 0.1, 0.25, true), LIQUIDS[kind].mark ?? LIQUIDS[kind].color]);
  else {
    const wall = tube(IN, H - 0.03, 0.015, true); wall.scale(-1, 1, 1);      // seen from the inside
    const rim = new THREE.RingGeometry(IN, R, 14); rim.rotateX(-Math.PI / 2); rim.translate(0, H / 2, 0);
    parts.push([wall, '#5e2a20'], [rim, DEEP], [disc(IN, n ? -0.34 + 0.66 * n / BARREL : -0.36), n ? LIQUIDS[kind].color : '#4a231b']);
  }
  return joinColored(parts);
}
/** The kind of a barrel with n times ten litres of something in it. */
export function barrelOf(kind, n) { return n ? `barrel:${kind}:${n}` : 'barrel'; }
/** What is in a barrel, { kind, n }, or null for everything that isn't one. */
export const inBarrel = kind => KINDS[kind]?.drum ?? null;
for (const kind of [null, ...Object.keys(LIQUIDS)]) for (let n = kind ? 1 : 0; n <= (kind ? BARREL : 0); n++) {
  let geo = null; const full = kind && (n === BARREL ? `of ${LIQUIDS[kind].name}` : `with ${n * LITRES} L of ${LIQUIDS[kind].name}`);
  KINDS[barrelOf(kind, n)] = { name: kind ? `barrel ${full}` : 'barrel', ...(kind && { names: `barrels ${full}`, like: 'barrel' }), color: '#ffffff', low: 0.39, lying: 0, foot: [0.24, 0.24], high: 0.78, drum: { kind, n }, get geo() { return geo ??= barrelShape(kind, n); } };
}

const SPREAD = [-0.85, -0.43, 0, 0.43, 0.85];      // points along a log or plank, to see whether something is in its way
/** Shortest distance seen from above between the middle line of a log at a place and that of another one. */
function apart(x, z, turn, o) {
  const h = (LONG - THICK) / 2, ends = (x, z, t) => [[x + Math.sin(t) * h, z - Math.cos(t) * h], [x - Math.sin(t) * h, z + Math.cos(t) * h]], [a, b] = ends(x, z, turn), [c, d] = ends(o.x, o.z, o.turn);
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return 0;      // they cross
  const to = (p, q, r) => { const dx = r[0] - q[0], dz = r[1] - q[1], t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - q[0] - dx * t, p[1] - q[1] - dz * t); };
  return Math.min(to(a, c, d), to(b, c, d), to(c, a, b), to(d, a, b));
}

const POSE = { q: new THREE.Quaternion(), e: new THREE.Euler(), at: new THREE.Vector3(), size: new THREE.Vector3() };
export class Items {
  constructor(scene, saved) {
    this.group = new THREE.Group(); scene.add(this.group); this.pools = {};
    for (const k in KINDS) if (!filled(k)) this.pool(k, 600);
    this.reset(saved);
  }
  /** What draws all of a kind that lie around. Those for crates and barrels are made when they are needed. */
  pool(k, most = 100) {
    if (this.pools[k]) return this.pools[k];
    const m = this.pools[k] = new THREE.InstancedMesh(KINDS[k].geo, filled(k) ? mats.crate : material(k), filled(k) ? Math.max(most, 300) : most);
    m.setColorAt(0, new THREE.Color()); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m); return m;
  }
  /** taken: ids of things no longer where the world put them. loose: things the player put down. held: left and right hand. */
  reset(saved) {
    this.thick = !!saved?.tiles && !saved.thin;      // from the hour when logs were half a metre thick
    this.crooked = !!saved && !saved.beams;      // from when beams were a bit longer and lay anyhow
    this.small = !!saved && !saved.tiles;      // from before everything was as big as the grid, see pallets.js
    this.taken = new Set(saved?.taken); this.loose = []; this.sinking = new Map(); this.flying = new Map(); this.lost = [];
    // Logs saved inside one another, from before they were solid, are laid out as a pile.
    for (const it of [...(saved?.loose ?? [])].sort((a, b) => a.y - b.y)) this.loose.push(!this.small && KINDS[it.kind].heavy && this.rest(it.kind, it.x, it.z, it.turn, this.long) > it.y + 0.02 ? { ...it, ...this.pile(it.kind, it.x, it.z, it.turn, this.long) } : it);
    // What was taken off a vehicle or table without a free hand used to land at 0, 0, far from everything. It is brought back, see loadVehicles.
    this.lost = this.loose.filter(it => it.x === 0 && it.z === 0 && it.turn === 1); this.loose = this.loose.filter(it => !this.lost.includes(it));
    this.settle(); this.held = saved?.held ?? { R: null, L: null }; this.more = this.held.R === 'plank' || this.held.L === 'plank' ? saved?.more ?? 0 : 0;      // more: planks on top of the one that is held
    this.belt = saved?.belt ?? null;      // belt: the axe in games saved while it was still put away for a log. It comes back once the log is out of the hands
    this.wear = { R: 0, L: 0, ...saved?.wear };      // how many blows the tool in each hand has given. A tool that lies or hangs somewhere has its own wear
    this.order = Object.keys(this.held).filter(h => this.held[h]); this.falling = null; this.near = []; this.target = null; this.stale = true;
  }
  /** Logs, planks and parts take both hands. */
  get heavy() { return this.order.some(h => isBoth(this.held[h])); }
  /** What is seen in the hands, and how many of it. */
  get inHands() { const { lent } = this; return { R: this.held.R, L: this.held.L, n: 1 + this.more, ...(lent && { [lent]: 'arrow' }) }; }
  /** The free hand beside a bow, which shows an arrow from the backpack on the back, or null. That one still counts as in the backpack until it is shot, so the hand is free for anything else. quiver: set from outside, how many arrows are in there. */
  get lent() { const [h] = this.order; return this.order.length === 1 && this.held[h] === 'bow' && this.quiver?.() > 0 ? h === 'R' ? 'L' : 'R' : null; }
  /** Everything in the hands, as kinds. */
  get all() { return Object.values(this.held).concat(Array(this.more).fill('plank')); }
  /** Whether there is room in the hands for a kind of thing. For a log, a plank or a part both have to be empty, but up to PLANKS planks go together. */
  /** The hand with arrows in it that has room for one more. wear counts how many more than one there are. */
  sheaf() { return this.order.find(h => this.held[h] === 'arrow' && this.wear[h] < BUNDLE - 1); }
  /** How many arrows are held. */
  get arrows() { return this.order.reduce((n, h) => n + (this.held[h] === 'arrow' ? 1 + this.wear[h] : 0), 0); }
  room(kind) {
    if (kind === 'arrow' && this.sheaf() || this.needs(kind)) return true;
    if (isBoth(kind)) return !this.order.length || kind === 'plank' && this.next === 'plank' && this.more < PLANKS - 1;
    return !this.heavy && !(this.held.L && this.held.R);
  }
  /** The hand that takes the bullets out of a magazine: with a gun that it fits and that isn't full, or with a magazine of the same kind that isn't. */
  needs(kind) {
    const m = magOf(kind); if (!m) return null;
    return this.order.find(h => KINDS[this.held[h]].gun?.mag === m.base && this.wear[h] < m.most) ?? this.order.find(h => { const o = magOf(this.held[h]); return o?.base === m.base && o.n < m.most; }) ?? null;
  }
  /** Moves the bullets over. Gives what is left of the magazine, or null when it is empty. */
  drain(kind) {
    const hand = this.needs(kind), m = magOf(kind), own = magOf(this.held[hand]), has = own ? own.n : this.wear[hand], n = Math.min(m.most - has, m.n);
    if (own) this.held[hand] = magKind(m.base, has + n); else this.wear[hand] = has + n; return magKind(m.base, m.n - n);
  }
  holds(kind) { return this.order.some(h => baseOf(this.held[h]) === kind); }
  /** The hand with a tool of a kind, the strongest one first. */
  handWith(kind) { const strength = h => KINDS[this.held[h]].power ?? 1; return ['R', 'L'].filter(h => this.held[h] && baseOf(this.held[h]) === kind).sort((a, b) => strength(b) - strength(a))[0] ?? null; }
  toolFor(kind) { return this.held[this.handWith(kind)] ?? null; }
  /** For how many blows one with a tool counts. */
  power(kind) { return KINDS[this.toolFor(kind)]?.power ?? 1; }
  /** Puts a new thing in a free hand, or on the ground at a point. Without a point that is where the player stands. */
  give(kind, x = this.atX, z = this.atZ, wear = 0) {
    if (this.needs(kind)) { const left = this.drain(kind); if (left) this.put({ kind: left, x, z, turn: 1 }); return; }
    if (!this.room(kind)) return this.put({ kind, x, z, turn: 1, ...(wear && { wear }), ...(long(kind) && this.pile(kind, x, z, 1, this.long)) });
    if (this.next === 'plank') { this.more++; return; }
    if (kind === 'arrow') { const h = this.sheaf(); if (h) { this.wear[h]++; return; } }
    const hand = this.held.R ? 'L' : 'R'; this.held[hand] = kind; this.wear[hand] = wear; this.order.push(hand);
  }
  /** Planks used to take one hand. What was held besides one in an older game comes out of the hands, as { kind: how many }. */
  spare() { const n = {}; while (this.heavy && this.order.length > 1) { const kind = this.release(); n[kind] = (n[kind] ?? 0) + 1; } return n; }
  /** An axe that was put away goes back in the hand. */
  unbelt() { if (this.belt && !this.heavy) { const kind = this.belt; this.belt = null; this.give(kind); } }
  forget(it) { if (it.id) this.taken.add(it.id); else { this.loose.splice(this.loose.indexOf(it), 1); this.sinking.delete(it); this.settle(); } if (this.target === it) this.target = null; this.stale = true; }
  /** The hand that puts something down next: the one that was filled last. */
  get last() { return this.order.at(-1); }
  /** What is put down next. */
  get next() { return this.held[this.last] ?? null; }

  /** Points of a thing to aim at: one, or several along a log. */
  points(it) { if (isPiled(it.kind) && highOf(it.kind) > 0.6) return [0.15, 0.4, 0.65].map(y => ({ x: it.x, y: it.y + y, z: it.z })); return long(it.kind) ? [-0.85, -0.42, 0, 0.42, 0.85].map(d => ({ x: it.x - Math.sin(it.turn) * d, y: it.y + (KINDS[it.kind].flat ? 0.05 : 0.16), z: it.z + Math.cos(it.turn) * d })) : broad(it.kind) ? (footOf(it.kind)[1] > 0.8 ? [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9] : [-0.6, 0, 0.6]).map(d => ({ x: it.x + Math.sin(it.turn) * footOf(it.kind)[1] * d, y: it.y + highOf(it.kind) * 0.6, z: it.z + Math.cos(it.turn) * footOf(it.kind)[1] * d })) : it.kind === 'backpack' ? PLACES.map((_, p) => packPoint(it, p)) : [{ x: it.x, y: it.y + 0.05, z: it.z }]; }
  /** Everything the player could reach from here, as [thing, points]. */
  reach(pos) {
    const out = [];
    for (const it of this.near) {
      if (Math.hypot(it.x - pos.x, it.z - pos.z) > REACH + 0.9 + (broad(it.kind) ? footOf(it.kind)[1] : 0) || Math.abs(it.y - pos.y) > 1.6) continue;
      const pts = this.points(it); if (pts.some(p => Math.hypot(p.x - pos.x, p.z - pos.z) < REACH)) out.push([it, pts]);
    }
    return out;
  }
  /** Marks what the crosshair is on, or nothing. */
  mark(it) { if (it !== this.target) { this.target = it; this.stale = true; } }

  // ---------- logs are solid: they lie next to each other and pile up ----------
  /** How high a log or plank comes to lie at a place, on top of the others there. */
  rest(kind, x, z, turn, others, from = 0, pallets = this.loose.filter(isPallet)) {
    const flat = KINDS[kind].flat;
    let high = Math.max(-0.05, groundAt(x, z, from)); const ground = high, here = this.under(x, z, ground, 2.3);
    for (const o of others) {
      if (o.y < ground - 0.2 || !here(o)) continue;      // on another floor
      if (Math.hypot(o.x - x, o.z - z) > LONG + THICK) continue;
      const gap = apart(x, z, turn, o), under = KINDS[o.kind].flat;
      if (flat || under) { if (covers({ kind, x, z, turn }, o)) high = Math.max(high, o.y + (under ? BOARD : THICK - 0.01)); }
      else if (gap < THICK - 0.005) high = Math.max(high, o.y + Math.sqrt(THICK * THICK - gap * gap));
    }
    for (const o of pallets) if (o.y > ground - 0.2 && here(o) && covers({ kind, x, z, turn }, o)) high = Math.max(high, o.y + highOf('pallet'));
    return high;
  }
  /** Where a new log or plank ends up when it is put down here: in line with the ones that are there, beside them, or on top. */
  pile(kind, x, z, turn, others, from = 0) {
    const floor = groundAt(x, z, from), here = this.under(x, z, floor, 2.3), flat = !!KINDS[kind].flat, close = others.filter(o => !!KINDS[o.kind].flat === flat && Math.abs(o.y - from) < 2 && o.y > floor - 0.2 && here(o) && Math.hypot(o.x - x, o.z - z) < 1.5).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (close) {
      let off = turn - close.turn; off -= Math.round(off / Math.PI) * Math.PI;
      if (Math.abs(off) < 0.7) { turn = close.turn; const s = -Math.sin(turn) * (close.x - x) + Math.cos(turn) * (close.z - z); x -= Math.sin(turn) * s; z += Math.cos(turn) * s; }
      if (flat && Math.abs(off) < 0.7) { const d = Math.cos(turn) * (x - close.x) + Math.sin(turn) * (z - close.z), k = (Math.round(d / WIDTH) * WIDTH) - d; x += Math.cos(turn) * k; z += Math.sin(turn) * k; }      // on top of it or right beside it
    }
    if (flat) return { x, z, y: this.rest(kind, x, z, turn, others, from), turn };
    const free = (px, pz) => { const list = allNear(px, pz); return SPREAD.every(d => { const qx = px - Math.sin(turn) * d, qz = pz + Math.cos(turn) * d; return !list.some(o => !o.log && !(o.low > from + 1.5 || o.top < from + 0.05) && Math.hypot(o.x - qx, o.z - qz) < o.r + 0.12); }); };
    let best = null, least = Infinity;
    for (let i = 0; i <= 44; i++) {
      const d = (i & 1 ? 1 : -1) * Math.ceil(i / 2) * 0.055, px = x + Math.cos(turn) * d, pz = z + Math.sin(turn) * d, y = this.rest(kind, px, pz, turn, others, from);
      const cost = y + Math.abs(d) * 0.25 + (Math.abs(d) > 0.6 ? 0.4 : 0) + (y > from + 1.5 ? 2 : 0) + (free(px, pz) ? 0 : 5) + (Math.abs(groundAt(px, pz, from) - floor) > 0.3 ? 5 : 0);      // it does not slide over the edge of a floor
      if (cost < least - 1e-6) { least = cost; best = { x: px, z: pz, y, turn }; }
    }
    return best;
  }
  get long() { return this.loose.filter(it => long(it.kind)); }
  /** Tells which things are not on another floor: those below a height, or below the next floor. ceiling: set from outside, how high that is. It is only looked up for things that are high. */
  under(x, z, ground, most) { let top; return o => o.y < ground + most || o.y < (top ??= this.ceiling?.(x, z, ground) ?? 0); }
  /** How high a part comes to lie at a place, on top of what is there. */
  level(it, from = 0, others = this.loose) {
    const ground = Math.max(-0.05, groundAt(it.x, it.z, from)), under = this.under(it.x, it.z, ground, 2); let high = ground;
    for (const o of others) if ((broad(o.kind) || long(o.kind)) && o.y > ground - 0.2 && under(o) && Math.hypot(o.x - it.x, o.z - it.z) < 1.4 + footOf(it.kind)[1] + footOf(o.kind)[1] && covers(it, o)) high = Math.max(high, o.y + highOf(o.kind));
    return high;
  }
  /** Once all floors are there, or a new one: what is below the floor comes up onto it, with everything that lies on top. Nothing sinks that has a floor under it by now. */
  raise() {
    const up = [];
    for (const it of [...this.loose].sort((a, b) => a.y - b.y)) {
      const floor = groundAt(it.x, it.z, it.y), on = long(it.kind) ? this.rest(it.kind, it.x, it.z, it.turn, up.filter(o => long(o.kind)), it.y, up.filter(isPallet)) : broad(it.kind) ? this.level(it, it.y, up) : floor;
      if (!long(it.kind) && !broad(it.kind) && it.y > floor + 0.02) it.y = Math.max(-0.05, floor);      // small things only lie on floors
      const y = Math.max(floor, up.length ? on : floor); if (y > it.y + 0.02 && y > 0) { it.y = y; up.push(it); }
    }
    this.sinking.clear(); this.settle(); this.stale = true;
  }
  /** After a change in a pile: what lost its support sinks, and the player bumps into the logs that lie there. */
  settle() {
    const done = [], parts = [];      // logs and planks, and parts, from the ground up
    for (const it of this.loose.filter(it => long(it.kind) || broad(it.kind)).sort((a, b) => a.y - b.y || long(b.kind) - long(a.kind))) {
      const y = long(it.kind) ? this.rest(it.kind, it.x, it.z, it.turn, done, it.y, parts.filter(o => isPallet(o) && o.y < it.y)) : this.level(it, it.y, [...done, ...parts]); if (y < it.y - 0.01) this.sinking.set(it, y); else this.sinking.delete(it);
      (long(it.kind) ? done : parts).push({ ...it, y: Math.min(y, it.y) });
    }
    setPlaced('parts', parts.filter(it => highOf(it.kind) > 0.2).flatMap(it => (isEngine(it.kind) ? [-0.15, 0.15] : [0]).map(d => ({ x: it.x + Math.sin(it.turn) * d, z: it.z + Math.cos(it.turn) * d, r: isEngine(it.kind) ? 0.24 : 0.38, top: it.y + highOf(it.kind), pile: true }))));
    // A plank or two on the ground can be walked over. Of a stack only the top one counts.
    const solid = done.filter(it => !KINDS[it.kind].flat || it.y > 0.08 && !done.some(o => o.y > it.y && KINDS[o.kind].flat && Math.hypot(o.x - it.x, o.z - it.z) < 0.02));
    setPlaced('logs', solid.flatMap(it => [-0.76, -0.38, 0, 0.38, 0.76].map(d => ({ x: it.x - Math.sin(it.turn) * d, z: it.z + Math.cos(it.turn) * d, r: KINDS[it.kind].flat ? 0.23 : 0.15, top: it.y + (KINDS[it.kind].flat ? BOARD : THICK), log: true }))));
  }
  /** Takes some things away together, and puts some down where they are to lie. */
  lift(list) { for (const it of list) { if (it.id) this.taken.add(it.id); else this.loose.splice(this.loose.indexOf(it), 1); this.sinking.delete(it); if (this.target === it) this.target = null; } this.settle(); this.stale = true; }
  land(list) { this.loose.push(...list); this.settle(); this.stale = true; }
  /** Puts loose things into the world. */
  put(...things) { for (const t of things) { const it = { turn: 0, ...t }; it.y ??= Math.max(0, groundAt(it.x, it.z)); if (long(it.kind)) it.y = this.rest(it.kind, it.x, it.z, it.turn, this.long, it.y); else if (broad(it.kind)) it.y = this.level(it, it.y); this.loose.push(it); } this.stale = true; this.settle(); }

  /** Lets a small thing jump from a place, { x, y, z }, to where it is to lie. */
  toss(thing, from) {
    this.put(thing); const it = this.loose.at(-1), to = { x: it.x, y: it.y, z: it.z }; Object.assign(it, { x: from.x, y: from.y, z: from.z }); this.flying.set(it, { from, to, t: 0 }); this.sinking.set(it, to.y);
  }

  take() {
    const it = this.target; if (!it || !this.room(it.kind)) return null;
    this.forget(it); this.give(it.kind, it.x, it.z, it.wear); this.falling = null;
    return it.kind;
  }
  /** Puts things on the ground around a point, for something that is taken apart. */
  scatter(x, z, counts, from = 0) {
    let i = 0;
    for (const kind in counts) for (let n = 0; n < counts[kind]; n++, i++) broad(kind) ? this.put({ kind, x: x + Math.sin(i * 2.4) * (0.5 + i * 0.13), z: z + Math.cos(i * 2.4) * (0.5 + i * 0.13), turn: i * 1.7, y: Math.max(0, from) }) : long(kind) ? this.put({ kind, ...this.pile(kind, x, z, 0.3, this.long, from) }) : this.loose.push({ kind, x: x + Math.sin(i * 2.4) * (0.2 + i * 0.07), z: z + Math.cos(i * 2.4) * (0.2 + i * 0.07), y: Math.max(0, groundAt(x + Math.sin(i * 2.4) * (0.2 + i * 0.07), z + Math.cos(i * 2.4) * (0.2 + i * 0.07), from)), turn: i * 1.7 });
    this.stale = true;
  }
  /** Lets things fall from some height at the first of some places, { x, z, turn }, that has room. */
  tumble(kind, count, places, high) {
    const free = p => (long(kind) ? SPREAD : [0]).every(d => { const x = p.x - Math.sin(p.turn) * d, z = p.z + Math.cos(p.turn) * d; return groundAt(x, z) > -0.05 && !allNear(x, z).some(o => !((long(kind) || broad(kind)) && o.log) && !(broad(kind) && o.pile) && Math.hypot(o.x - x, o.z - z) < o.r + 0.14); }) && !this.refuse?.({ kind, x: p.x, z: p.z, turn: p.turn ?? 0 });
    const p = places.find(p => free(p) && !(broad(kind) && tooHigh([{ kind, ...p, y: this.level({ kind, ...p }) }], this.loose)) && !(broad(kind) && this.level({ kind, ...p }) > 0.6) && !(long(kind) && this.pile(kind, p.x, p.z, p.turn, this.long).y > 1.4)) ?? places[0], before = this.loose.filter(it => it.kind === kind && Math.hypot(it.x - p.x, it.z - p.z) < 1).length;
    for (let n = 0; n < count; n++) {
      const i = before + n, far = 0.12 + (i % 12) * 0.045, it = long(kind) ? { kind, ...this.pile(kind, p.x, p.z, p.turn, this.long) } : broad(kind) ? { kind, x: p.x, z: p.z, turn: p.turn } : { kind, x: p.x + Math.sin(i * 2.4) * far, z: p.z + Math.cos(i * 2.4) * far, turn: i * 1.7 };
      const low = long(kind) ? it.y : broad(kind) ? this.level(it) : Math.max(-0.05, groundAt(it.x, it.z)); it.y = Math.max(high, low + 0.3) + n * 0.06; this.loose.push(it); if (!long(kind)) this.sinking.set(it, low);
    }
    this.settle(); this.stale = true;
  }
  /** What is in the crate that is carried, { kind, n }, or null without one. */
  get box() { return this.next && inCrate(this.next); }
  /** Changes how full the carried crate is. */
  refill(kind) { this.held[this.last] = kind; }
  /** The thing in the hands that suits, if any, or what is in the crate that is carried. */
  has(suits) { const h = this.order.findLast(h => suits(this.held[h])), { box } = this; return h ? this.held[h] : box?.n && suits(box.kind) ? box.kind : null; }
  /** Takes a thing that suits out of the hands, the last one picked up first. */
  use(suits) {
    const hand = this.order.findLast(h => suits(this.held[h]));
    const { box } = this; if (!hand) { if (!box?.n || !suits(box.kind)) return null; this.refill(unpacked(this.next)); return box.kind; }
    const kind = this.held[hand]; if (this.more) { this.more--; return kind; } if (kind === 'arrow' && this.wear[hand]) { this.wear[hand]--; return kind; } this.held[hand] = null; this.order.splice(this.order.indexOf(hand), 1); this.unbelt();
    return kind;
  }
  /** Why pallets would stand too high there, or null. from: the height of who puts them down. */
  towers(list, others, from) { return towering(list, others, p => this.floorAt?.(p, from) ?? 'ground'); }      // floorAt: set from outside
  /** Puts down what was picked up last, a step ahead if there is room. */
  drop(pos, facing) {
    if (!this.next) return null; const from = Math.max(0, pos.y);
    const hand = this.last, kind = this.next, heavy = long(kind), list = this.loose;
    const blocked = (x, z) => allNear(x, z).some(o => !(heavy && o.log) && !(broad(kind) && (o.log || o.pile)) && !(o.low > from + 1.5 || o.top < from) && Math.hypot(o.x - x, o.z - z) < o.r + 0.15) || !heavy && list.some(o => !long(o.kind) && Math.hypot(o.x - x, o.z - z) < 0.24) || !!this.refuse?.({ kind, x, z, turn: facing }) || broad(kind) && [{ kind, x, z, turn: facing, y: this.level({ kind, x, z, turn: facing }, from) }].some(o => tooHigh([o], list) || this.towers([o], list, from));
    let x = pos.x, z = pos.z, y = Math.max(-0.05, pos.y);
    for (const turn of heavy ? [0, 0.7, -0.7, 1.4, -1.4] : [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) {
      const a = facing + turn + (heavy ? 0 : hand === 'L' ? 0.25 : -0.25), far = heavy ? 1.05 : 0.75, nx = pos.x + Math.sin(a) * far, nz = pos.z + Math.cos(a) * far;
      if (!blocked(nx, nz)) { x = nx; z = nz; y = Math.max(-0.05, groundAt(x, z, from)); break; }
    }
    const it = { kind, x, z, y, turn: facing + this.loose.length * 1.3, ...(heavy && this.pile(kind, x, z, Math.PI / 2 - facing, this.long, from)) }; if (broad(kind)) { it.turn = facing; it.y = Math.max(y, this.level(it, from)); }
    this.letGo(it, Math.max(0.15, pos.y + 1 - it.y));
    return kind;
  }
  /** Takes the next thing out of the hands. */
  release() { if (this.more) { this.more--; return 'plank'; } const hand = this.last, kind = this.held[hand]; if (kind === 'arrow' && this.wear[hand]) { this.wear[hand]--; return kind; } this.order.pop(); this.held[hand] = null; this.wear[hand] = 0; this.unbelt(); return kind; }
  /** Takes the next thing out of the hands and gives it as { kind, wear }, with where it goes from there. */
  pass(at) { const wear = this.next === 'arrow' ? 0 : this.wear[this.last]; return { ...at, kind: this.release(), ...(wear && { wear }) }; }
  /** The hand with a canister whose litres suit, or undefined. */
  jug(suits) { return this.order.findLast(h => this.held[h] === 'canister' && suits(this.wear[h])); }
  /** How much water is in the watering can that is held, or null without one. */
  get water() { const hand = this.handWith('can'); return hand ? Math.min(KINDS.can.water, this.wear[hand]) : null; }      // it held more in older saves
  set water(n) { const hand = this.handWith('can'); if (hand) this.wear[hand] = n; }
  /** One blow with a tool that is held. Gives how many are left in it. At 0 it is broken and gone. */
  blow(kind) {
    const hand = this.handWith(kind); if (!hand) return null;
    const left = KINDS[this.held[hand]].life - ++this.wear[hand]; if (left > 0) return left;
    this.held[hand] = null; this.wear[hand] = 0; this.order.splice(this.order.indexOf(hand), 1); return 0;
  }
  /** Takes the next thing out of the hands and lays it down. from: how high it falls. */
  letGo(it, from) {
    this.loose.push(it = this.pass(it)); this.settle(); this.falling = { it, from, t: 0 }; this.stale = true;
  }
  /** Where the next thing would come to lie when it is placed here, with the problem if it can't. */
  spot(x, z, turn, from = 0) {
    const kind = this.next, heavy = long(kind), it = { kind, x, z, y: Math.max(-0.05, groundAt(x, z, from)), turn, ...(heavy && this.pile(kind, x, z, turn, this.long, from)) }; if (broad(kind)) it.y = this.level(it, from);
    if ((KINDS[kind].flat || broad(kind)) && it.y > Math.max(0, groundAt(it.x, it.z, from)) + 1.3) return { it, problem: 'The stack is too high' }; const full = fullPile([it], this.near); if (full) return { it, problem: full }; const high = this.towers([it], this.near, from); if (high) return { it, problem: high, tower: true };
    const wide = broad(kind) && footOf(kind)[1] > 0.6, touching = o => { const dx = o.x - it.x, dz = o.z - it.z, s = Math.sin(it.turn), c = Math.cos(it.turn), [a, b] = footOf(kind); return Math.hypot(Math.max(0, Math.abs(dx * c - dz * s) - a * 0.8), Math.max(0, Math.abs(dx * s + dz * c) - b + 0.1)) < o.r - 0.01; };      // so that its end can be right at a wall
    const hit = (heavy ? SPREAD : wide ? [-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map(d => -d * footOf(kind)[1]) : [0]).some(d => { const px = it.x - Math.sin(it.turn) * d * (wide ? -1 : 1), pz = it.z + Math.cos(it.turn) * d; return allNear(px, pz).some(o => !(heavy && o.log) && !(broad(kind) && (o.log || o.pile)) && !(isSnap(kind) && o.goods) && !(o.low > it.y + 1.5 || o.top < it.y + 0.05) && (!(wide && isSnap(kind)) || touching(o)) && Math.hypot(o.x - px, o.z - pz) < o.r + (KINDS[kind].heavy ? 0.12 : heavy ? 0.17 : broad(kind) ? footOf(kind)[0] * 0.8 : 0.06)); });
    return { it, problem: hit ? 'Something is in the way' : this.refuse?.(it) ?? null };      // refuse: set from outside, why a place is kept free
  }

  /** The pallet or crate on the ground that the middle of the view is on, and where, or null. planks: those, logs and beams count too. */
  facing(camera, pos, planks = false) { return struck(camera, this.near.filter(it => (isSnap(it.kind) || planks && isRowed(it.kind)) && Math.hypot(it.x - pos.x, it.z - pos.z) < 2.9 && Math.abs(it.y - pos.y) < 1.7)); }
  /** Where the held plank, log or beam goes on the pallet that is looked at, or on what lies on it, with the problem if it can't. Null when it is none. */
  load(camera, pos) {
    const close = this.near.filter(o => (broad(o.kind) || long(o.kind)) && Math.hypot(o.x - pos.x, o.z - pos.z) < 4 && Math.abs(o.y - pos.y) < 2), all = close.filter(isPallet), on = all.length ? struck(camera, close.filter(o => isPallet(o) || isRowed(o.kind))) : null; if (!on) return null;
    const p = isPallet(on.it) ? on.it : all.filter(p => above(p, on.it)).sort((a, b) => b.y - a.y)[0]; if (!p || Math.hypot(on.x - pos.x, on.z - pos.z) > 2.9) return null;
    const { it, problem } = stacked(this.next, p, close, on), way = long(it.kind) ? 1 : -1, hit = (way > 0 ? SPREAD : [-0.4, 0, 0.4]).some(d => { const x = it.x - Math.sin(it.turn) * d * way, z = it.z + Math.cos(it.turn) * d; return allNear(x, z).some(o => !o.log && !o.pile && !o.goods && !(o.low > it.y + 1 || o.top < it.y + 0.05) && Math.hypot(o.x - x, o.z - z) < o.r + 0.1); });
    return { it, problem: problem ?? (hit ? 'Something is in the way' : null) };
  }
  /** Where a barrel goes when another one is looked at: on top of it, or when that one is on a pallet the closest free place there. */
  beside(kind, on) {
    const p = palletUnder(on.it, this.near), y = p && p.y + highOf('pallet'), free = p ? placesOn(kind, p).filter(s => !clash([{ kind, ...s, y }], this.near)) : [];
    return free.length ? free.reduce((a, b) => Math.hypot(b.x - on.x, b.z - on.z) < Math.hypot(a.x - on.x, a.z - on.z) ? b : a) : on.it;
  }
  /** Where the held pallet or crate would lie, with the problem if it can't: on the one that is looked at, or on the grid at a point on the ground. cell: the ground that it takes, when it goes there. */
  snap(x, z, turn, from, camera, pos) {
    const kind = this.next, piled = isPiled(kind), on = this.facing(camera, pos), closest = (all, p) => all.reduce((a, b) => Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a), same = (o, base) => baseOf(o.kind) === base;
    let at = null, cell = null;
    if (on && piled) at = same(on.it, 'barrel') && same({ kind }, 'barrel') ? this.beside(kind, on) : same(on.it, baseOf(kind)) ? on.it : same(on.it, 'pallet') ? closest(placesOn(kind, on.it), on) : null;
    else if (on) at = same(on.it, 'pallet') ? on.it : this.near.find(o => same(o, 'pallet') && o.y < on.it.y && Math.hypot(o.x - on.it.x, o.z - on.it.z) < 0.3) ?? null;
    if (!at) {
      const p = on?.it ?? { x, z }, mid = v => Math.floor(v) + 0.5, there = this.near.find(o => isSnap(o.kind) && Math.abs(o.x - mid(p.x)) < 0.5 && Math.abs(o.z - mid(p.z)) < 0.5 && Math.abs(o.y - from) < 1.5), quarter = Math.round((there ? there.turn : turn) / (Math.PI / 2)) * Math.PI / 2;
      // The closest place where it lies flat. A pallet goes on the crates that are looked at, not beside them.
      const held = o => { const y = this.level({ kind, x: o.x, z: o.z, turn: quarter }, from), on = y > Math.max(0, groundAt(o.x, o.z, from)) + 0.02; return on ? (borne({ kind, x: o.x, z: o.z, y, turn: quarter }, this.near) < 0.6 ? 1.2 : 0) : null; };
      if (piled) { cell = { x: mid(p.x), z: mid(p.z), hw: 0.5, hl: 0.5 }; at = placesIn(kind, { x: cell.x, z: cell.z, turn: quarter }).map(o => ({ o, off: Math.hypot(o.x - x, o.z - z) + (held(o) ?? 0) })).reduce((a, b) => b.off < a.off ? b : a).o; }
      else { cell = berths(p.x, p.z, quarter).map(o => { const h = held(o), no = this.spot(o.x, o.z, quarter, from).problem === 'Something is in the way' ? 1 : 0; return { ...o, off: o.off + no + (on ? h ?? 3 : h === null ? 0 : 1 + h) }; }).reduce((a, b) => b.off < a.off - 1e-6 ? b : a); at = { x: cell.x, z: cell.z, turn: quarter }; }
    }
    const spot = this.spot(at.x, at.z, at.turn, from), { it } = spot; if (cell) spot.cell = cell;
    if ((!spot.problem || spot.tower) && this.near.some(o => isSnap(o.kind) && Math.abs(o.y + highOf(o.kind) - it.y) < 0.04 && covers(it, o)) && borne(it, this.near) < 0.6) spot.problem = piled || this.near.some(o => o.kind === 'plank' && covers(it, o)) ? 'It would tip over here' : 'A pallet needs three crates side by side under it';
    return spot;
  }

  /** wide: other places where the grass should stay low, { x, z, wide }. */
  update(dt, pos, wide = []) {
    const cx = Math.floor(pos.x / SQUARE), cz = Math.floor(pos.z / SQUARE);
    if (cx !== this.cx || cz !== this.cz) { this.cx = cx; this.cz = cz; this.stale = true; }
    if (this.falling) { this.falling.t += dt / 0.28; if (this.falling.t >= 1) this.falling = null; this.stale = true; }
    for (const [it, f] of this.flying) {
      if (!this.sinking.has(it)) { this.flying.delete(it); continue; }      // picked up on the way
      const k = f.t = Math.min(1, f.t + dt / 0.55), { from, to } = f; it.x = from.x + (to.x - from.x) * k; it.z = from.z + (to.z - from.z) * k; it.y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 0.6;
      if (k >= 1) { Object.assign(it, to); this.flying.delete(it); } this.stale = true;
    }
    for (const [it, y] of this.sinking) { if (this.flying.has(it)) continue; it.y = Math.max(y, it.y - dt * 2.4); if (it.y <= y) this.sinking.delete(it); this.stale = true; }
    const moved = this.stale; if (moved) this.refresh();
    // The grass is lower around the closest ones, so that they can be seen.
    if (moved || Math.hypot(pos.x - this.atX, pos.z - this.atZ) > 0.5) { this.atX = pos.x; this.atZ = pos.z; this.close = this.near.map(it => [Math.hypot(it.x - pos.x, it.z - pos.z), it]).filter(c => c[0] < 30).sort((a, b) => a[0] - b[0]).slice(0, 16).map(c => c[1]); }
    setClearings([...wide, ...this.close.map(it => broad(it.kind) && footOf(it.kind)[1] > 0.6 ? { x: it.x, z: it.z, wide: footOf(it.kind)[1] + 0.4 } : it)]);      // a long panel needs more room
  }
  /** Sets a matrix to how a thing lies on the ground, measured from ox, oz. */
  poseOf(it, m4, ox = 0, oz = 0, up = 0, scale = 1) {
    const k = KINDS[it.kind];
    if (it.lean === undefined) POSE.q.setFromEuler(lie(k, it.turn, POSE.e)); else POSE.q.setFromUnitVectors(POSE.size.set(0, 1, 0), POSE.at.set(-Math.sin(it.turn) * Math.cos(it.lean), Math.sin(it.lean), Math.cos(it.turn) * Math.cos(it.lean)));      // lean: an arrow that sticks in the ground
    return m4.compose(POSE.at.set(it.x - ox, it.y + (it.lean === undefined ? k.low : -Math.sin(it.lean) * 0.25) + up, it.z - oz), POSE.q, POSE.size.setScalar(scale));
  }
  refresh() {
    const { cx, cz, near } = this, m4 = new THREE.Matrix4(), color = new THREE.Color();
    this.stale = false; near.length = 0; this.group.position.set(cx * SQUARE, 0, cz * SQUARE);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const it of itemsOf(cx + i, cz + j)) if (!this.taken.has(it.id)) { it.y = Math.max(0, groundAt(it.x, it.z)); near.push(it); }      // on a foundation or a raised yard, when there is one now
    for (const it of this.loose) if (Math.hypot(it.x - (cx + 0.5) * SQUARE, it.z - (cz + 0.5) * SQUARE) < SQUARE * 2) near.push(it);
    const n = {};
    for (const it of near) {
      const k = KINDS[it.kind], pool = this.pool(it.kind), on = it === this.target, up = this.falling?.it === it ? this.falling.from * (1 - this.falling.t ** 2) : 0;
      n[it.kind] ??= 0; if (n[it.kind] === pool.instanceMatrix.count) continue;
      this.poseOf(it, m4, cx * SQUARE, cz * SQUARE, up, it.kind === 'backpack' ? 0.001 : on ? 1.12 : 1);      // backpacks are drawn open, see bag.js
      pool.setMatrixAt(n[it.kind], m4); color.set(k.color); if (on) color.multiplyScalar(1.9);
      pool.setColorAt(n[it.kind]++, color);
    }
    for (const k in this.pools) { const p = this.pools[k]; p.count = n[k] ?? 0; p.visible = !!p.count; p.instanceMatrix.needsUpdate = p.instanceColor.needsUpdate = true; }
  }
  save() { return { tiles: true, thin: true, beams: true, taken: [...this.taken], loose: this.loose.map(it => this.flying.has(it) ? { ...it, ...this.flying.get(it).to } : this.sinking.has(it) ? { ...it, y: this.sinking.get(it) } : it), held: this.held, ...(this.more && { more: this.more }), wear: this.wear, belt: this.belt }; }
}

/** A single one, to put in a hand. */
export function handItem(kind) {
  const m = new THREE.Mesh(KINDS[kind].geo, filled(kind) ? mats.crate : mats[kind]); m.castShadow = m.receiveShadow = true;
  if (kind === 'stick' || isTool(kind)) m.rotation.x = 1.15; else if (kind === 'sapling' || kind === 'berry') m.rotation.x = 0.5;      // held at the middle, pointing up and ahead
  return m;
}
/** Puts a mesh or a matrix's angles the way a kind of thing lies on the ground, turned round. Gives how high its middle is then. */
export function layDown(kind, turn, rotation) { lie(KINDS[kind], turn, rotation); return KINDS[kind].low; }
/** Whether a kind of thing is a tool, which can hang on a rack. */
/** How many arrows go in one hand. */
export const BUNDLE = 12;
export const isTool = kind => !!KINDS[kind]?.tool;
/** How much is left of a tool, from 1 for a new one down to 0. */
export const leftOf = (kind, wear = 0) => KINDS[kind].water ? Math.min(1, wear / KINDS[kind].water) : 1 - wear / KINDS[kind].life;
/** Whether a kind of thing lies and piles up like a log. */
export const isHeavy = kind => !!KINDS[kind].heavy;
/** Whether a kind of thing is as long as a log. */
export const isLong = long;
/** Whether a kind of thing is a part, which is broad and lies flat. */
export const isPart = broad;
/** Whether a kind of thing takes both hands. */
/** How many planks are carried at once, by the player and by workers. */
export const PLANKS = 3;
export const isBoth = kind => long(kind) || broad(kind) || !!KINDS[kind]?.two;
/** A see-through one that shows where a thing will lie. */
export function ghostItem(kind) {
  const object = new THREE.Mesh(KINDS[kind].geo);
  return { kind, object, show(it, material) { object.material = material; object.position.set(it.x, it.y + KINDS[kind].low, it.z); if (it.pose) { object.position.y = it.y; object.quaternion.copy(it.pose); } else lie(KINDS[kind], it.turn, object.rotation); } };      // pose: how it hangs on a rack
}
/** What a tool works like: an iron or steel axe is an axe. */
export const baseOf = kind => KINDS[kind]?.like ?? kind;
export const nameOf = kind => KINDS[kind].name;
/** Its name for more than one. */
export const namesOf = kind => KINDS[kind].names ?? nameOf(kind) + (nameOf(kind).endsWith('ch') ? 'es' : 's');
