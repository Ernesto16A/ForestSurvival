// Factory halls: a big building to walk into, on a yard. Both long sides are open, with a lane beside each where a truck stops. From
// left to right: room for a forklift to unload, storage for iron bars and planks, a walkway, three machines, a walkway, storage for
// finished parts, and room for the forklift again. Every spot of the storage is 1 by 1 metre. Pallets, logs and planks are longer and reach over the edge of the bay.
// The halls of older games had their bays along the walls and two doorways to a lane in front. They stay like that until the player rebuilds them.
// There are two kinds: the iron factory makes parts for vehicles, the wood factory saws logs and makes pallets.
// Now the player builds machines one by one, on stone foundations, and puts up their own factory around them. Those are in the same list, see unit.
// A machine has a table on its left, where the player lays what it needs, and a tray on its right for what it made.
import * as THREE from 'three';
import { groundAt, join, obstaclesNear, setPads, setPlaced, setSites, solids } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { BARREL, barrelOf, baseOf, borne, clash, crateRoom, ENGINES, footOf, handItem, highOf, inBarrel, inCrate, isLong, isPart, isRowed, isSnap, layDown, packed, placesOn, STACKS, stacked, TANKS, TURBO, tooHigh, unpacked } from './items.js';
import { PARTS, RAW, TIME } from './factories.js';
import { BASE } from './houses.js';
import { fit } from './grid.js';
import { MELTS } from './furnaces.js';

export const HALL = { log: 10, plank: 30, stone: 12, iron: 6 }, WOOD_HALL = { ...HALL, iron: 4 };
const LIFT = BASE - 0.025;      // the floor and the lanes are level with foundations. Its paving is drawn 2.5 cm above the rest
const WALL = 3.4, TOOTH = 1.1, T = 0.12, DOOR = 2.9;      // how high the walls and a tooth of the roof are, how thick a wall is, and how high a truck can be to get in
/** What is longer than a spot. Logs, planks and pallets are two metres long, so they lie over two of them. */
const reaches = kind => isLong(kind) || baseOf(kind) === 'pallet';
/** Whether a kind of thing lies across a store: along its lane. */
const meet = (a, b) => Math.abs(a.x - b.x) < a.hw + b.hw - 0.03 && Math.abs(a.z - b.z) < a.hl + b.hl - 0.03 && a.y < b.y + b.high - 0.02 && b.y < a.y + a.high - 0.02;      // whether two of the boxes below are in each other
const flips = (s, kind) => !!s.flip && (reaches(kind) || !!s.lane && baseOf(kind) === 'crate');
const MACHINES = [{ name: 'press', makes: ['beam', 'panel', 'tank'] }, { name: 'lathe', makes: ['wheel', 'hitch'] }, { name: 'engine bench', makes: ['engine'] }].map(m => ({ ...m, recipes: PARTS.filter(r => m.makes.includes(r.makes)) }));
/** The machines of the wood factory. from, makes: what one job takes and gives, count: how many, when more than one. time: how many seconds a job takes, when not as long as usual. feeds: how many fit on the table, see HOLDS. */
const SAWS = [{ name: 'saw', recipes: [{ makes: 'plank', count: 2, from: { log: 1 } }], time: 4, feeds: { log: [3, 1, 2] }, trays: { plank: [2, 1, 20] } }, { name: 'packing bench', recipes: [{ makes: 'pallet', from: { plank: 4 } }, { makes: 'crate', from: { plank: 3 } }], feeds: { plank: [2, 1, 16] }, trays: { pallet: [1, 1, 8], crate: [1, 2, 3] } }].map(m => ({ ...m, makes: m.recipes.map(r => r.makes) }));
/** The one machine that stands by itself for everything made of iron. In a hall there are three for that, and so there were by themselves once, see RETIRED. Its wheels are made of rubber, only the old halls and workshops still make wooden ones. */
const MORE = [...PARTS.map(r => r.makes === 'wheel' ? { makes: 'wheel', from: { rubber: 2, steel: 1 } } : r), { makes: 'circuit', from: { plastic: 1, wire: 2 } }, { makes: 'pistol', from: { steel: 1, iron: 1 } }, { makes: 'rifle', from: { steel: 2, plank: 1, iron: 1 } }, ...['minitank', 'bigtank'].map(makes => ({ makes, from: { iron: TANKS[makes].iron } })), ...['engine2', 'engine3'].map(makes => ({ makes, from: ENGINES[makes].from })), { makes: 'turbo', from: TURBO.from }], WHOLE = { name: 'parts machine', makes: MORE.map(r => r.makes), recipes: MORE }, RETIRED = ['press', 'lathe', 'engine bench'];
/** Makes what belongs to electricity and liquids. The parts machine made four of these before. asks: its menu asks what to make, not which part. */
const CRAFTER = { name: 'electric crafter', asks: true, recipes: [{ makes: 'cable', from: { wire: 1, rubber: 1 } }, { makes: 'can', from: { iron: 4 } }, { makes: 'canister', from: { iron: 2 } }, { makes: 'barrel', count: 2, from: { steel: 1 } }, { makes: 'hose', from: { rubber: 4, copper: 1 } }, { makes: 'screen', from: { plastic: 1, glass: 1, circuit: 1 } }, { makes: 'laptop', from: { plastic: 2, screen: 1, circuit: 2, cable: 1 } }, { makes: 'smartphone', from: { plastic: 1, glass: 1, circuit: 2 } }, { makes: 'bucket', from: { iron: 4 } }, { makes: 'pistolmag', count: 2, from: { brass: 1, gunpowder: 1, iron: 1 } }, { makes: 'riflemag', from: { brass: 1, gunpowder: 1, steel: 1 } }, { makes: 'bottle', count: 2, from: { plastic: 1 } }] }; CRAFTER.makes = CRAFTER.recipes.map(r => r.makes);
/** Iron bars and coal become steel in it, copper and zinc brass. */
const STEELWORKS = { name: 'steelworks', asks: true, makes: ['steel', 'brass'], recipes: [{ makes: 'steel', from: { iron: 2, coal: 1 } }, { makes: 'brass', count: 3, from: { copper: 2, zinc: 1 } }], time: 12 };
/** The furnace that runs on power instead of wood or coal. auto: like the stone one it melts whatever lies in front of it, without being told. */
const ELECTRIC = { name: 'electric furnace', auto: true, batch: 10, makes: Object.values(MELTS), recipes: Object.entries(MELTS).map(([kind, makes]) => ({ makes, from: { [kind]: 1 } })), time: 10 };
/** How much crude oil fits in the tank of a refinery, in tens of litres, and where that tank and its taps are, before turning. */
export const VAT = { most: 10 * BARREL, x: 0.06, z: -1.95, r: 0.8, high: 1.75, tap: 0.72 };
/** The tanks for what comes out of it, on the other side of the machine: one for each liquid, in a row, with all taps on the side away from the machine. side: tells them apart, for a hose. PLACED: goes up when they move, so that what stands there in older games gets out of the way. */
const PLACED = 4;
export const OUTS = [{ kind: 'fuel', side: -1, color: '#e2a72e' }, { kind: 'bitumen', side: 1, color: '#3a3742' }, { kind: 'sulfur', side: 0, color: '#f0e04a' }].map((o, i) => ({ ...o, most: 10 * BARREL, x: 0.06 + (i - 1) * 1.08, z: 1.9, r: 0.5, high: 1.75, tap: 0.72 }));
/** Crude oil becomes one of five things in it, a full barrel at a time, or as much from its tank, which a hose fills. into: what the player brings for that when it comes from the tank. tank: which of its other tanks it runs into without that. back: what comes out besides that: the empty barrel, when nothing goes into it again. picks: its menu asks for a product, not for a part. */
const CRUDE = barrelOf('oil', BARREL), REFINERY = { name: 'refinery', picks: true, vat: 'oil', tanks: true, recipes: [{ makes: barrelOf('fuel', BARREL), from: { [CRUDE]: 1 }, into: 'barrel', tank: 0 }, { makes: barrelOf('bitumen', BARREL), from: { [CRUDE]: 1 }, into: 'barrel', tank: 1 }, ...['rubber', 'plastic'].map(makes => ({ makes, count: 10, from: { [CRUDE]: 1 }, back: 'barrel' })), { makes: barrelOf('sulfur', BARREL), from: { [CRUDE]: 1 }, into: 'barrel', tank: 2 }], time: 15 }; REFINERY.makes = REFINERY.recipes.map(r => r.makes);
/** Sulfur and coal become gunpowder in it. vat: what is in its tank, which is as big as that of a refinery. sip: how much of that one job takes, in tens of litres. */
const MILL = { name: 'powder mill', makes: ['gunpowder'], vat: 'sulfur', recipes: [{ makes: 'gunpowder', count: 2, from: { coal: 1 }, sip: 1 }], time: 10 };
const MADE = PARTS.map(r => r.makes), TABLE = 0.8, TRAY = 0.42, FULL = 1.2;      // FULL: how high parts pile up on a tray
const HOLDS = { iron: [5, 3, 4], copper: [5, 3, 4], zinc: [5, 3, 4], brass: [5, 3, 4], cooked: [3, 3, 4], friedegg: [3, 3, 6], baked: [4, 3, 4], steel: [5, 3, 4], rubber: [4, 3, 4], plastic: [4, 3, 4], glass: [4, 3, 4], gunpowder: [4, 4, 4], pistolmag: [4, 3, 5], riflemag: [4, 3, 5], pistol: [2, 2, 3], rifle: [1, 3, 3], coal: [4, 4, 4], plank: [2, 1, 10], beam: [5, 1, 4], engine: [2, 1, 2], wheel: [1, 1, 4], panel: [1, 1, 12], tank: [2, 1, 2], hitch: [2, 2, 4], can: [2, 2, 2], bucket: [2, 2, 2], bottle: [4, 3, 2], canister: [3, 3, 2], hose: [2, 2, 4], cable: [3, 3, 5], circuit: [3, 4, 5], screen: [2, 3, 6], laptop: [2, 3, 5], smartphone: [4, 3, 6], turbo: [3, 3, 2], log: [3, 1, 3], pallet: [1, 1, 8], crate: [1, 2, 3], barrel: [2, 2, 2] }, STEP = { iron: [0.185, 0.325], copper: [0.185, 0.325], ore: [0.21, 0.23], copperore: [0.21, 0.23], zincore: [0.21, 0.23], zinc: [0.185, 0.325], brass: [0.185, 0.325], meat: [0.3, 0.3], cooked: [0.3, 0.3], egg: [0.21, 0.23], potato: [0.21, 0.23], baked: [0.23, 0.3], friedegg: [0.3, 0.3], steel: [0.185, 0.325], rubber: [0.235, 0.315], plastic: [0.235, 0.315], glass: [0.245, 0.315], sand: [0.21, 0.23], coal: [0.21, 0.23], gunpowder: [0.23, 0.23], pistolmag: [0.22, 0.3], riflemag: [0.22, 0.32], pistol: [0.46, 0.46], rifle: [0, 0.31], plank: [0.5, 0], beam: [0.19, 0], engine: [0.49, 0], wheel: [0, 0], panel: [0, 0], tank: [0.49, 0], hitch: [0.46, 0.46], can: [0.46, 0.46], bucket: [0.46, 0.46], bottle: [0.22, 0.3], canister: [0.3, 0.31], hose: [0.46, 0.46], wire: [0.33, 0.325], cable: [0.32, 0.325], circuit: [0.32, 0.24], screen: [0.42, 0.32], laptop: [0.42, 0.32], smartphone: [0.22, 0.3], turbo: [0.32, 0.31], log: [1 / 3, 0], pallet: [0, 0], crate: [0, 0.5], barrel: [0.5, 0.5] };

// ---------- what it looks like ----------
const LOG = '#7a573a', WOOD = '#c99a5f', DARKER = '#b98a58', RED = '#b8432c', DEEP = '#a53b27', STEEL = '#565f66', DARK = '#3b4247', TEAL = '#2c7486', CREAM = '#efe0bb', GREEN = '#54784a', MOSS = '#4a6b41', STONES = ['#a39e93', '#b3aea2', '#948f85', '#aaa498'];
const SOLID = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), SHEER = new THREE.MeshLambertMaterial({ color: '#c9a98a', transparent: true, opacity: 0.14, depthWrite: false }), PANE = new THREE.MeshLambertMaterial({ color: '#cfeaf2', emissive: '#5f7f88', emissiveIntensity: 0.35 });
const layer = n => new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
const box = (w, h, l, x, y, z, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, l); if (tilt) g.rotateZ(tilt); g.translate(x, y, z); return g; };
const drum = (r, h, x, y, z, n = 10, way = 'y') => { const g = new THREE.CylinderGeometry(r, r, h, n); if (way === 'x') g.rotateZ(Math.PI / 2); if (way === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); return g; };
const sheet = (x0, x1, z0, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g; };
/** Joins [shape, colour] pairs into one. */
function merge(parts) {
  const g = join(parts.map(p => p[0]), parts.map(p => p[1])), color = []; for (const [geo, c] of parts) { const { r, g, b } = new THREE.Color(c); for (let i = 0; i < (geo.index ?? geo.attributes.position).count; i++) color.push(r, g, b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); return g;
}
/** A wall of upright boards between two corners. */
const boards = (x0, x1, z0, z1, y0, y1) => { const wide = Math.max(x1 - x0, z1 - z0), n = Math.max(1, Math.round(wide / 0.5)), along = x1 - x0 > z1 - z0; return Array.from({ length: n }, (_, i) => { const w = wide / n - 0.004, d = (i + 0.5) * wide / n; return [along ? box(w, y1 - y0, T, x0 + d, (y0 + y1) / 2, z0) : box(T, y1 - y0, w, x0, (y0 + y1) / 2, z0 + d), i & 1 ? WOOD : DARKER]; }); };
/** The parts of the machines that move, and where each is when it rests. */
const MAKE = {
  press: m => ({ geo: merge([[box(0.6, 0.3, 0.6, 0, 0, 0), STEEL], [box(0.16, 0.75, 0.16, 0, 0.4, 0), '#8b9296']]), x: m.x + 0.06, y: 1.75, z: m.z, go(o, u) { o.position.y = 1.75 - u * 0.6; } }),
  'parts machine': m => ({ geo: merge([[box(0.5, 0.26, 0.5, 0, 0, 0), STEEL], [box(0.14, 0.75, 0.14, 0, 0.4, 0), '#8b9296']]), x: m.x + 0.06, y: 1.72, z: m.z + 0.38, go(o, u) { o.position.y = 1.72 - u * 0.58; } }),
  lathe: m => ({ geo: merge([[drum(0.36, 0.1, 0, 0, 0, 12, 'x'), STEEL], [drum(0.14, 0.2, 0.04, 0, 0, 8, 'x'), CREAM], ...[0, 1, 2].map(i => { const g = new THREE.BoxGeometry(0.14, 0.12, 0.09); g.translate(0.03, 0.24, 0); g.rotateX(i * Math.PI * 2 / 3); return [g, DARK]; })]), x: m.x - 0.16, y: 1.12, z: m.z, go(o, u, spin) { o.rotation.x = spin; } }),
  'engine bench': m => ({ geo: merge([[box(0.03, 0.8, 0.03, 0, 0.45, 0), DARK], [box(0.2, 0.07, 0.2, 0, 0.06, 0), CREAM], [box(0.12, 0.1, 0.12, 0, 0, 0), STEEL]]), x: m.x + 0.06, y: 1.62, z: m.z + 0.1, go(o, u) { o.position.y = 1.62 - u * 0.35; } }),
  // A head with a glowing tip that runs along a rail over the bench.
  'electric crafter': m => ({ geo: merge([[box(0.2, 0.22, 0.24, 0, 0, 0), RED], [box(0.21, 0.05, 0.25, 0, 0.04, 0), CREAM], [drum(0.045, 0.22, 0, -0.2, 0, 8), STEEL], [drum(0.022, 0.1, 0, -0.35, 0, 6), '#7fe3ff']]), x: m.x + 0.06, y: 1.52, z: m.z + 0.1, go(o, u, spin) { o.position.x = m.x + 0.06 + Math.sin(spin * 0.7) * 0.36; o.position.y = 1.52 - u * 0.14; } }),
  saw: m => ({ geo: merge([[drum(0.4, 0.03, 0, 0, 0, 16, 'x'), '#8b9296'], [drum(0.1, 0.07, 0, 0, 0, 8, 'x'), DARK], ...Array.from({ length: 8 }, (_, i) => { const g = new THREE.BoxGeometry(0.035, 0.07, 0.07); g.translate(0, 0.4, 0); g.rotateX(i * Math.PI / 4); return [g, STEEL]; })]), x: m.x + 0.06, y: 0.98, z: m.z, go(o, u, spin) { o.rotation.x = -spin * 1.6; } }),
  // A round vessel between two posts, which tips over to pour. The mouth and what is in it glow.
  steelworks: m => ({ geo: merge([[drum(0.38, 0.5, 0, -0.06, 0, 12), DARK], [(() => { const g = new THREE.CylinderGeometry(0.21, 0.38, 0.32, 12); g.translate(0, 0.35, 0); return g; })(), DARK], [(() => { const g = new THREE.CylinderGeometry(0.38, 0.24, 0.16, 12); g.translate(0, -0.39, 0); return g; })(), STEEL], [drum(0.4, 0.09, 0, -0.02, 0, 12), STEEL], [drum(0.235, 0.05, 0, 0.53, 0, 12), STEEL], [drum(0.17, 0.02, 0, 0.553, 0, 12), '#ff9a3a'], [drum(0.07, 0.96, 0, -0.02, 0, 8, 'x'), '#8b9296']]), x: m.x + 0.06, y: 1.62, z: m.z - 0.12, go(o, u) { o.rotation.x = u * 1.15; } }),
  // Three rods that hang from an arm and go down into the kettle, one after the other in height.
  'electric furnace': m => ({ geo: merge([...[[-0.2, 0.12], [0.2, 0.12], [0, -0.2]].flatMap(([x, z]) => [[drum(0.065, 0.8, x, 0, z, 8), DARK], [drum(0.09, 0.1, x, 0.32, z, 8), CREAM]]), [box(0.56, 0.07, 0.09, 0, 0.32, 0.12), '#8b9296'], [box(0.09, 0.075, 0.72, 0, 0.322, -0.26), '#8b9296']]), x: m.x + 0.06, y: 2.02, z: m.z + 0.08, go(o, u) { o.position.y = 2.02 - u * 0.2; } }),
  // Two stone wheels that roll around in a pan.
  'powder mill': m => ({ geo: merge([[drum(0.05, 0.95, 0, 0.28, 0, 8), STEEL], [drum(0.09, 0.14, 0, 0, 0, 8), DARK], [drum(0.035, 0.84, 0, 0, 0, 6, 'x'), DARK], ...[-1, 1].flatMap(s => [[drum(0.25, 0.13, s * 0.29, 0, 0, 14, 'x'), STONES[1]], [drum(0.09, 0.16, s * 0.29, 0, 0, 8, 'x'), STEEL], [box(0.1, 0.05, 0.05, s * 0.29, -0.2, 0.24), DARK]])]), x: m.x + 0.06, y: 1.125, z: m.z + 0.12, go(o, u, spin) { o.rotation.y = spin * 0.35; } }),
  // The wheel of a pump, seen from the front.
  refinery: m => ({ geo: merge([[drum(0.2, 0.05, 0, 0, 0, 14, 'z'), RED], [drum(0.06, 0.09, 0, 0, 0.005, 8, 'z'), CREAM], ...[0, 1, 2].map(i => { const g = new THREE.BoxGeometry(0.32, 0.05, 0.07); g.rotateZ(i * Math.PI / 3); return [g, CREAM]; })]), x: m.x + 0.48, y: 1.12, z: m.z + 0.6, go(o, u, spin) { o.rotation.z = -spin; } }),
  'packing bench': m => ({ geo: merge([[box(0.95, 0.12, 0.2, 0, 0, 0), STEEL], ...[-0.36, 0, 0.36].flatMap(x => [[box(0.09, 0.3, 0.09, x, -0.18, 0), DARK], [box(0.035, 0.12, 0.035, x, -0.38, 0), CREAM]]), [box(0.12, 0.49, 0.12, 0, 0.295, 0), '#8b9296']]), x: m.x + 0.06, y: 1.75, z: m.z, go(o, u) { o.position.y = 1.75 - u * 0.33; } }),
};
/** The block a machine works on, and the part above it that does the work. p(width, height, length, x, y, z, colour): a box seen from the machine. */
const standOf = (m, p) => { const bench = !['press', 'lathe', 'parts machine', 'steelworks', 'electric furnace', 'electric crafter', 'refinery', 'powder mill'].includes(m.name); return [p(1.45, bench ? 0.76 : 0.7, 1.5, 0.06, bench ? 0.38 : 0.35, 0, bench ? DARKER : TEAL), p(1.5, 0.08, 1.55, 0.06, bench ? 0.8 : 0.74, 0, bench ? WOOD : DARK)]; };
const worksOf = (m, p) => m.name === 'press' ? [p(0.2, 1.7, 0.4, -0.5, 1.6, 0, TEAL), p(0.2, 1.7, 0.4, 0.62, 1.6, 0, TEAL), p(1.42, 0.4, 0.55, 0.06, 2.4, 0, TEAL), p(1.43, 0.08, 0.57, 0.06, 2.4, 0, CREAM), p(0.7, 0.14, 0.7, 0.06, 0.85, 0, STEEL)]
      : m.name === 'parts machine' ? [...[-0.5, 0.62].map(x => p(0.18, 1.7, 0.36, x, 1.62, 0.38, TEAL)), p(1.42, 0.38, 0.5, 0.06, 2.4, 0.38, TEAL), p(1.43, 0.08, 0.52, 0.06, 2.4, 0.38, CREAM), p(0.6, 0.12, 0.58, 0.06, 0.84, 0.38, STEEL),
        p(0.36, 0.66, 0.5, -0.42, 1.1, -0.42, TEAL), p(0.37, 0.08, 0.52, -0.42, 1.26, -0.42, CREAM), p(0.22, 0.44, 0.32, 0.62, 0.99, -0.42, STEEL), p(0.86, 0.06, 0.1, 0.18, 0.81, -0.22, STEEL), p(0.86, 0.06, 0.1, 0.18, 0.81, -0.62, STEEL), [drum(0.27, 0.1, m.x - 0.18, 1.12, m.z - 0.42, 12, 'x'), STEEL], [drum(0.05, 0.64, m.x + 0.2, 1.12, m.z - 0.42, 6, 'x'), CREAM]]
      : m.name === 'saw' ? [p(0.12, 0.5, 0.5, -0.42, 1.09, 0, TEAL), p(0.13, 0.08, 0.52, -0.42, 1.2, 0, CREAM), ...[-0.62, 0.62].flatMap(z => [-0.55, 0.67].map(x => p(0.09, 0.95, 0.09, x, 1.31, z, TEAL))), ...[-0.62, 0.62].map(z => p(1.31, 0.1, 0.1, 0.06, 1.8, z, TEAL)), p(0.24, 0.12, 1.36, 0.06, 1.8, 0, CREAM), ...[-0.24, 0.36].map(x => p(0.07, 0.05, 1.5, x, 0.865, 0, STEEL))]
      : m.name === 'steelworks' ? [...[-0.5, 0.62].flatMap(x => [p(0.16, 1.02, 0.44, x, 1.29, -0.12, TEAL), p(0.17, 0.08, 0.46, x, 1.66, -0.12, CREAM)]), p(0.96, 0.14, 0.36, 0.06, 0.85, 0.52, STEEL), ...[-0.26, 0.06, 0.38].map(x => p(0.2, 0.03, 0.26, x, 0.925, 0.52, '#ff8a2c')), [drum(0.11, 1.5, m.x - 0.5, 1.53, m.z - 0.6, 8), STEEL], [drum(0.13, 0.1, m.x - 0.5, 2.28, m.z - 0.6, 8), CREAM]]
      // A rail between two posts, a board with a half made circuit on it, a screen with a line on it at the back, and a drum of wire beside it.
      : m.name === 'electric crafter' ? [...[-0.56, 0.68].map(x => p(0.12, 1.02, 0.2, x, 1.29, 0.1, TEAL)), p(1.36, 0.16, 0.26, 0.06, 1.78, 0.1, TEAL), p(1.37, 0.05, 0.27, 0.06, 1.78, 0.1, CREAM), p(0.82, 0.06, 0.62, 0.06, 0.81, 0.2, STEEL), p(0.46, 0.03, 0.32, 0.06, 0.855, 0.2, '#2f7d4f'), ...[[-0.06, 0.26], [0.16, 0.13], [0.18, 0.28]].map(([x, z]) => p(0.1, 0.03, 0.07, x, 0.88, z, DARK)), p(0.05, 0.03, 0.05, -0.06, 0.88, 0.12, '#e0b64a'),
        p(0.7, 0.5, 0.12, -0.16, 1.24, -0.6, DARK), p(0.6, 0.38, 0.02, -0.16, 1.25, -0.535, '#9fdcea'), p(0.2, 0.05, 0.02, -0.3, 1.25, -0.522, TEAL), p(0.05, 0.16, 0.02, -0.2, 1.305, -0.522, TEAL), p(0.24, 0.05, 0.02, -0.08, 1.36, -0.522, TEAL), p(0.12, 0.24, 0.1, -0.16, 0.89, -0.6, STEEL),
        [drum(0.17, 0.2, m.x + 0.5, 0.98, m.z - 0.52, 12, 'x'), '#c46a3c'], ...[0.38, 0.62].map(x => [drum(0.21, 0.035, m.x + x, 0.98, m.z - 0.52, 12, 'x'), CREAM])]
      : m.name === 'electric furnace' ? [[drum(0.6, 0.62, m.x + 0.06, 1.09, m.z + 0.08, 12), TEAL], [drum(0.62, 0.08, m.x + 0.06, 1.24, m.z + 0.08, 12), CREAM], [(() => { const g = new THREE.CylinderGeometry(0.34, 0.6, 0.2, 12); g.translate(m.x + 0.06, 1.5, m.z + 0.08); return g; })(), STEEL], [drum(0.31, 0.03, m.x + 0.06, 1.612, m.z + 0.08, 12), '#ff9a3a'],
        p(0.44, 0.36, 0.16, 0.06, 0.985, 0.62, STEEL), p(0.28, 0.2, 0.03, 0.06, 0.985, 0.71, '#ff8a2c'), p(0.18, 1.62, 0.16, 0.06, 1.59, -0.63, TEAL), p(0.19, 0.08, 0.17, 0.06, 2.1, -0.63, CREAM), p(0.32, 0.5, 0.22, 0.58, 1.03, -0.62, STEEL), p(0.2, 0.06, 0.02, 0.58, 1.14, -0.505, CREAM)]
      // A pan with black powder in it, a frame over it that turns the stones, and a funnel for the coal at the back.
      : m.name === 'powder mill' ? [[drum(0.54, 0.1, m.x + 0.06, 0.82, m.z + 0.12, 18), STEEL], [drum(0.49, 0.02, m.x + 0.06, 0.865, m.z + 0.12, 18), '#3f3e46'], ...[-0.57, 0.69].map(x => p(0.1, 0.9, 0.18, x, 1.23, 0.12, TEAL)), p(1.36, 0.14, 0.24, 0.06, 1.72, 0.12, TEAL), p(1.37, 0.05, 0.25, 0.06, 1.72, 0.12, CREAM), p(0.3, 0.2, 0.3, 0.06, 1.89, 0.12, RED),
        [(() => { const g = new THREE.CylinderGeometry(0.3, 0.09, 0.4, 4); g.rotateY(Math.PI / 4); g.translate(m.x + 0.4, 1.5, m.z - 0.56); return g; })(), STEEL], p(0.3, 0.04, 0.3, 0.4, 1.685, -0.56, '#4a4b54'), p(0.1, 0.54, 0.1, 0.4, 1.04, -0.56, DARK), [drum(0.05, 0.5, m.x - 0.18, 1.36, m.z - 0.62, 8, 'z'), RED], [drum(0.05, 0.62, m.x - 0.18, 1.1, m.z - 0.42, 8), RED]]
      // A tall column in which the oil parts, a lower one beside it, the heater in front, and pipes between them.
      : m.name === 'refinery' ? [[drum(0.33, 1.42, m.x - 0.24, 1.49, m.z - 0.22, 14), CREAM], ...[0.86, 1.32, 1.78].map(y => [drum(0.35, 0.09, m.x - 0.24, y, m.z - 0.22, 14), TEAL]), [(() => { const g = new THREE.CylinderGeometry(0.12, 0.33, 0.2, 14); g.translate(m.x - 0.24, 2.3, m.z - 0.22); return g; })(), STEEL], [drum(0.06, 0.24, m.x - 0.24, 2.5, m.z - 0.22, 8), DARK],
        [drum(0.2, 1, m.x + 0.46, 1.28, m.z - 0.42, 12), STEEL], [drum(0.215, 0.07, m.x + 0.46, 1.6, m.z - 0.42, 12), CREAM], [(() => { const g = new THREE.CylinderGeometry(0.08, 0.2, 0.1, 12); g.translate(m.x + 0.46, 1.83, m.z - 0.42); return g; })(), DARK],
        [drum(0.045, 0.44, m.x + 0.2, 1.55, m.z - 0.38, 8, 'x'), RED], [drum(0.045, 0.44, m.x + 0.2, 1.08, m.z - 0.38, 8, 'x'), RED],
        p(0.62, 0.36, 0.34, -0.26, 0.96, 0.5, TEAL), p(0.36, 0.16, 0.03, -0.26, 0.95, 0.68, '#ff8a2c'), p(0.42, 0.36, 0.36, 0.48, 0.96, 0.36, STEEL), [drum(0.05, 0.14, m.x + 0.48, 1.12, m.z + 0.54, 8, 'z'), DARK], [drum(0.04, 0.42, m.x + 0.48, 1.2, m.z + 0.02, 8, 'z'), RED]]
      : m.name === 'packing bench' ? [...[-0.55, 0.67].map(x => p(0.12, 1.3, 0.2, x, 1.49, 0, TEAL)), p(1.34, 0.2, 0.28, 0.06, 2.2, 0, TEAL), p(1.35, 0.06, 0.29, 0.06, 2.2, 0, CREAM), ...[-0.29, 0.06, 0.41].map(x => p(0.08, 0.08, 0.91, x, 0.88, 0, DARKER)), ...[-0.38, -0.19, 0, 0.19, 0.38].map(z => p(0.8, 0.03, 0.15, 0.06, 0.935, z, '#d2a76c'))]
      : m.name === 'lathe' ? [p(0.4, 0.75, 0.9, -0.42, 1.12, 0, TEAL), p(0.41, 0.08, 0.92, -0.42, 1.3, 0, CREAM), p(0.25, 0.5, 0.4, 0.64, 1, 0, STEEL), [drum(0.05, 0.5, m.x + 0.4, 1.12, m.z, 6, 'x'), CREAM], p(0.9, 0.07, 0.12, 0.2, 0.82, 0.3, STEEL), p(0.9, 0.07, 0.12, 0.2, 0.82, -0.3, STEEL)]
      : [p(0.14, 1.75, 0.14, 0.06, 1.68, -0.62, TEAL), p(0.14, 0.14, 1.25, 0.06, 2.5, -0.08, TEAL), p(0.5, 0.35, 0.12, 0.48, 1.05, -0.6, STEEL), p(0.4, 0.12, 0.6, 0.06, 0.88, 0.1, DARK), ...[-0.55, -0.4, -0.25].map((x, i) => p(0.05, 0.3, 0.05, x, 1.05, -0.62, [CREAM, RED, STEEL][i]))];
const GROUPS = ['left', 'right', 'back', 'front', 'roof', 'machines'], EARTH = layer(2), FLOOR = layer(3), PAINT = layer(4), LINE = layer(5);
/** One way to lay out a hall. site: the size of the yard. walls: [left, right, back, front], from the middle of the yard, x to the right and z to the front, before turning.
 *  doors: doorways in the front, from and to, or null when both sides are open. bays: { name, takes, u, v, wide, deep, color, flip }, u metres from the left wall and v metres
 *  behind the front; flip: planks lie across it. u: how far from the left wall the machines are, vs: how far behind the front. all: the whole yard has to stay free.
 *  name, cost: what it is called and built from. kinds: its machines. bring: what to bring first. roof: its two colours. */
function layout({ name, cost = HALL, kinds = MACHINES, bring = 'iron bars and planks', roof = [RED, DEEP], site, walls: [L, R, B, F], doors, bays, u, vs, all }) {
  const at = (u, v) => ({ x: L + u, z: F - v }), machines = kinds.map((m, k) => ({ ...m, ...at(u, vs[k]) }));
  // Where things lie: { name, x, z, y, hw, hl, takes, holds, bay or machine }. holds(kind): how many fit on it, across, along and on top of each other. Saves go by the place in this list.
  const STORES = [];
  for (const { name, takes, u, v, wide, deep, flip } of bays) for (let j = 0; j < deep; j++) for (let i = 0; i < wide; i++)
    STORES.push({ name, takes, bay: true, flip, col: wide > 1 ? i * 2 / (wide - 1) - 1 : 0, ...at(u + 0.5 + i, v + 0.5 + j), y: 0.041, hw: 0.5, hl: 0.5, out: !takes.some(isLong) ? 0 : flip ? i ? 0.5 : -0.5 : j ? -0.5 : 0.5, holds: HOLDS });      // out: pallets, logs and planks are longer than a spot, so they reach over the edge of the bay
  machines.forEach((m, k) => {
    const wood = !m.feeds && m.recipes.some(r => r.from.plank), slim = wood || !m.feeds && m.recipes.some(r => r.from.steel);      // slim: iron shares the table with something else
    if (m.feeds) STORES.push({ name: m.name, takes: Object.keys(m.feeds), machine: k, x: m.x - 1.35, z: m.z, y: TABLE, hw: 0.5, hl: 0.72, out: 0, holds: m.feeds });
    else STORES.push({ name: m.name, takes: ['iron'], machine: k, x: m.x - (slim ? 1.05 : 1.35), z: m.z, y: TABLE, hw: slim ? 0.25 : 0.5, hl: 0.72, out: 0, holds: { iron: slim ? [2, 4, 2] : [4, 4, 1] } });
    if (wood) STORES.push({ name: m.name, takes: ['plank'], machine: k, x: m.x - 1.6, z: m.z, y: TABLE, hw: 0.28, hl: 0.72, out: 0, holds: { plank: [1, 1, 8] } });
    m.tray = STORES.push({ name: m.name, takes: [], tray: true, machine: k, x: m.x + 1.4, z: m.z, y: TRAY, hw: 0.5, hl: m.trays?.pallet ? 0.72 : 0.6, out: 0, holds: m.trays }) - 1; m.outs = [m.tray];
  });
  machines.forEach((m, k) => { if (!m.feeds && m.recipes.some(r => r.from.steel)) STORES.push({ name: m.name, takes: ['steel'], machine: k, x: m.x - 1.6, z: m.z, y: TABLE, hw: 0.25, hl: 0.72, out: 0, holds: { steel: [2, 4, 2] } }); });      // last, since saves go by the place in the list

  // Pieces of the building: { of: the kind it takes, nth: which one of those, group, shapes, solid: [x0, x1, z0, z1, high] }.
  const PIECES = [];
  const n = { log: 0, plank: 0, stone: 0, iron: 0 }, piece = (of, group, shapes, solid) => PIECES.push({ of, nth: n[of]++, group, shapes, solid }), IN = 0.1;
  const post = (x, z, group) => piece('log', group, [[drum(0.16, WALL, x, WALL / 2, z, 7), LOG]], [x - 0.14, x + 0.14, z - 0.14, z + 0.14, 9]);
  const wall = (group, x0, x1, z0, z1, many) => { for (let i = 0; i < many; i++) { const p = (a, b, k) => a + (b - a) * k / many, a = [p(x0, x1, i), p(x0, x1, i + 1), p(z0, z1, i), p(z0, z1, i + 1)]; piece('plank', group, boards(...a, 0, WALL), [Math.min(a[0], a[1]) - T / 2, a[1] + T / 2, a[2] - T / 2, a[3] + T / 2, 9]); } };
  if (doors) {
    for (const [x, group] of [[L + IN, 'left'], [R - IN, 'right']]) for (const z of [B + IN, F - IN]) post(x, z, group);
    for (const d of doors) for (const [i, x] of d.entries()) post(x + (i ? 0.12 : -0.12), F - IN, 'front');
    for (const u of [16 / 3, 32 / 3]) post(L + u, B + IN, 'back');
    const [[a, b], [c, d]] = doors;
    wall('front', L + IN, a, F - IN, F - IN, 1); wall('front', b, c, F - IN, F - IN, 1); wall('front', d, R - IN, F - IN, F - IN, 1);
    wall('left', L + IN, L + IN, B + IN, F - IN, 4); wall('right', R - IN, R - IN, B + IN, F - IN, 4); wall('back', L + IN, R - IN, B + IN, B + IN, 5);
    for (const [x0, x1] of doors) piece('plank', 'front', [[box(x1 - x0, WALL - DOOR, T, (x0 + x1) / 2, (WALL + DOOR) / 2, F - IN), RED], [box(x1 - x0, 0.1, T + 0.05, (x0 + x1) / 2, DOOR + 0.05, F - IN), CREAM]]);
  } else {
    // Two walls of boards, and open sides with a post every 4 metres.
    for (const [x, group] of [[L + IN, 'left'], [R - IN, 'right']]) for (const z of [B + IN, B + 4, F - 4, F - IN]) post(x, z, group);
    for (const [z, group] of [[B + IN, 'back'], [F - IN, 'front']]) { post(0, z, group); wall(group, L + IN, R - IN, z, z, 8); }
    for (const [x, group] of [[L + IN, 'left'], [R - IN, 'right']]) piece('plank', group, [[box(T, WALL - DOOR - 0.1, F - B, x, (WALL + DOOR + 0.1) / 2, (F + B) / 2), roof[0]], [box(T + 0.05, 0.1, F - B, x, DOOR + 0.05, (F + B) / 2), CREAM]]);
  }
  // Four teeth of the roof, three planks each: the front end, the back end with the window frame, and the slope.
  const each = (R - L) / 4, slope = Math.atan2(TOOTH, each), long = Math.hypot(each, TOOTH), end = (x, z) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[0, 0], [each, 0], [0, TOOTH]].map(p => new THREE.Vector2(...p))), { depth: T, bevelEnabled: false }); g.translate(x, WALL, z - T / 2); return g; };
  for (let i = 0; i < 4; i++) {
    const x = L + i * each; piece('plank', 'roof', [[end(x, F - IN), WOOD]]);
    piece('plank', 'roof', [[end(x, B + IN), WOOD], ...[0, 1, 2, 3, 4].map(k => [box(0.08, TOOTH, 0.1, x + 0.05, WALL + TOOTH / 2, B + IN + k * (F - B - 2 * IN) / 4), LOG])]);
    piece('plank', 'roof', [[box(long + 0.12, 0.07, F - B + 0.4, x + each / 2 + 0.02, WALL + TOOTH / 2 + 0.05, (F + B) / 2, -slope), roof[i & 1]], [box(long, 0.03, F - B - 0.2, x + each / 2, WALL + TOOTH / 2 - 0.01, (F + B) / 2, -slope), CREAM]]);
  }
  // Low blocks of stone along the foot of the walls.
  const foot = (group, x0, x1, z0, z1) => piece('stone', group, [[box(x1 - x0, 0.4, z1 - z0, (x0 + x1) / 2, 0.2, (z0 + z1) / 2), STONES[n.stone * 7 % 4]]]);
  if (doors) {
    for (let i = 0; i < 3; i++) { const z0 = B + i * (F - B) / 3, z1 = z0 + (F - B) / 3 - 0.02; foot('left', L - 0.06, L + 0.03, z0, z1); foot('right', R - 0.03, R + 0.06, z0, z1); foot('back', L + i * 16 / 3, L + (i + 1) * 16 / 3 - 0.02, B - 0.06, B + 0.03); }
    const [[a, b], [c, d]] = doors; for (const [x0, x1] of [[L, a - 0.28], [b + 0.28, c - 0.28], [d + 0.28, R]]) foot('front', x0, x1, F - 0.03, F + 0.06);
  } else {
    for (let i = 0; i < 4; i++) { const x0 = L + i * (R - L) / 4, x1 = x0 + (R - L) / 4 - 0.02; foot('back', x0, x1, B - 0.06, B + 0.03); foot('front', x0, x1, F - 0.03, F + 0.06); }
    for (const [x, group] of [[L + IN, 'left'], [R - IN, 'right']]) for (const z of [B + 4, F - 4]) foot(group, x - 0.24, x + 0.24, z - 0.24, z + 0.24);
  }
  // Two iron bars for each machine: its frame with the table and the tray, and the part that works.
  for (const [k, m] of machines.entries()) {
    const p = (w, h, l, x, y, z, c) => [box(w, h, l, m.x + x, y, m.z + z), c], tray = m.trays?.pallet ? 1.46 : 1.3, legs = (x, w, l, h) => [-1, 1].flatMap(i => [-1, 1].map(j => p(0.09, h, 0.09, x + i * (w / 2 - 0.08), h / 2, j * (l / 2 - 0.08), DARK)));
    piece('iron', 'machines', [p(1.2, 0.07, 1.6, -1.35, TABLE - 0.035, 0, WOOD), ...legs(-1.35, 1.2, 1.6, TABLE - 0.07), p(1.1, 0.06, tray, 1.4, TRAY - 0.03, 0, STEEL), ...[-1, 1].map(i => p(1.1, 0.1, 0.05, 1.4, TRAY + 0.03, i * (tray / 2 + 0.01), TEAL)), ...legs(1.4, 1.1, tray, TRAY - 0.06), ...standOf(m, p)], [m.x - 1.95, m.x + 1.95, m.z - 0.8, m.z + 0.8, 1.1]);
    piece('iron', 'machines', worksOf(m, p));
  }
  const SPACE = { left: [L - 0.2, L + 0.3, B, F, -1, WALL], right: [R - 0.3, R + 0.2, B, F, -1, WALL], back: [L, R, B - 0.2, B + 0.3, -1, WALL], front: [L, R, F - 0.3, F + 0.2, -1, WALL], roof: [L - 0.2, R + 0.2, B - 0.2, F + 0.2, WALL - 0.05, WALL + TOOTH + 0.1] };      // where each group is, see clear
  const panes = (() => { const each = (R - L) / 4; return join([0, 1, 2, 3].map(i => box(0.03, TOOTH - 0.1, F - B - 0.3, L + i * each + 0.04, WALL + TOOTH / 2, (F + B) / 2))); })();
  const MOVES = machines.map(m => MAKE[m.name](m));
  // The yard of trodden earth, the floor of the hall, its bays, and the lines around their spots.
  const paving = (() => {
    const earth = new THREE.PlaneGeometry(site.wide, site.deep, site.wide, site.deep).toNonIndexed(); earth.rotateX(-Math.PI / 2); earth.translate(0, 0.025, 0); const n = earth.attributes.position.count, colors = new Float32Array(n * 3), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const k = Math.floor(i / 3); c.set(all ? '#978f84' : '#8a6a45').multiplyScalar(0.86 + ((k * 37 + Math.floor(k / 7) * 53) % 23) / 23 * 0.2).toArray(colors, i * 3); } earth.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const slabs = [], tints = [], lines = [], line = (x0, x1, z0, z1, w = 0.06) => lines.push([sheet(x0 - w / 2, x1 + w / 2, z0 - w / 2, z1 + w / 2, 0.041), CREAM]);
    const wide = (R - L) / 2, deep = Math.round((F - B) / 2.1), l = (F - B) / deep;
    for (let i = 0; i < wide; i++) for (let j = 0; j < deep; j++) slabs.push([sheet(L + i * 2, L + i * 2 + 2, B + j * l, B + j * l + l, 0.032), ['#a9a196', '#a39b90', '#aea69b'][(i * 5 + j * 3) % 3]]);
    for (const { u: u0, wide, v: v0, deep, color } of bays) { const u1 = u0 + wide, v1 = v0 + deep, x0 = L + u0, x1 = L + u1, z0 = F - v1, z1 = F - v0; tints.push([sheet(x0, x1, z0, z1, 0.037), color]); for (let u = u0; u <= u1; u++) line(L + u, L + u, z0, z1); for (let v = v0; v <= v1; v++) line(x0, x1, F - v, F - v); }
    if (!doors) for (const s of [-1, 1]) { const x0 = s * (R + site.wide / 2) / 2 - 1.5, x1 = x0 + 3; for (const x of [x0, x1]) line(x, x, B, F, 0.1); for (const z of [B, F]) line(x0, x1, z, z, 0.1); }      // where a truck stops
    const rim = all && merge([[box(site.wide, 0.335, site.deep, 0, -0.1525, 0), STONES[2]]]);      // the edge around a raised yard
    return { earth, rim, floor: merge(slabs), tint: merge(tints), lines: merge(lines) };
  })();
  const inHall = (p, more = 0) => p.x > L - more && p.x < R + more && p.z > B - more && p.z < F + more, inSite = (p, more) => Math.abs(p.x) < site.wide / 2 + more && Math.abs(p.z) < site.deep / 2 + more;
  return {
    name, cost, bring, site, high: all ? BASE : 0, L, R, B, F, doors, machines, STORES, PIECES, SPACE, panes, MOVES, paving, joined: new Map(), inHall,
    tables: k => STORES.map((s, i) => s.machine === k && !s.tray ? i : -1).filter(i => i >= 0),
    /** What has to stay free: the hall and its lanes. In an old one the open ground beside the hall is for the player to build on. */
    isKept: (p, more = 0) => inHall(p, more) || inSite(p, more) && (all || p.z > F - more),
  };
}
const PALE = '#8b979d', TAN = '#c2a273', SAND = '#b5ab98', LEAF = '#8fa58c', bay = (name, takes, u, v, deep, color, flip) => ({ name, takes, u, v, wide: 2, deep, color, flip });
const OPEN = {
  site: { wide: 28, deep: 14 }, walls: [-10, 10, -6, 6], doors: null, all: true, u: 10,
};
const NEW = layout({
  ...OPEN, name: 'Iron factory', vs: [2.25, 6, 9.75],
  bays: [bay('Iron bay', ['iron', 'steel'], 4, 1.25, 3, PALE, true), bay('Plank bay', ['plank'], 4, 4.5, 3, TAN, true), bay('Free bay', [...RAW, 'pallet', 'crate'], 4, 7.75, 3, SAND, true), bay('Parts bay', MADE, 14, 1.5, 9, LEAF)],
});
const WOODEN = layout({
  ...OPEN, name: 'Wood factory', cost: WOOD_HALL, kinds: SAWS, bring: 'logs', roof: [GREEN, MOSS], vs: [3.5, 8.5],
  bays: [bay('Log bay', ['log'], 4, 1.25, 3, '#a58a68', true), bay('Plank bay', ['plank'], 4, 4.5, 3, TAN, true), bay('Free bay', ['log', 'plank', 'pallet', 'crate'], 4, 7.75, 3, SAND, true), bay('Goods bay', ['pallet', 'crate', 'plank'], 14, 1.5, 9, LEAF, true)],
});
/** The tank of a refinery: three rings on a foot, a tap on both sides, a gauge beside each tap, and a pipe to the machine. */
const vatOf = color => {
  const { x, z, r, high, tap } = VAT, foot = 0.12, ring = (high - foot) / 3, out = [[drum(r + 0.05, foot, x, foot / 2, z, 18), PALE]];
  for (let i = 0; i < 3; i++) out.push([drum(r, ring, x, foot + ring * (i + 0.5), z, 18), i === 1 ? color : TEAL], [drum(r + 0.022, 0.05, x, foot + ring * (i + 1) - 0.02, z, 18), STEEL]);
  const lid = new THREE.CylinderGeometry(0.2, r, 0.2, 18); lid.translate(x, high + 0.105, z); out.push([lid, STEEL], [drum(0.16, 0.1, x, high + 0.24, z, 12), RED], [drum(0.06, 0.62, x - 0.24, 1.35, z + r + 0.2, 8, 'z'), RED]);
  for (const s of [1, -1]) out.push([drum(0.07, 0.34, x + s * (r + 0.1), tap, z, 10, 'x'), STEEL], [box(0.16, 0.2, 0.2, x + s * (r + 0.22), tap, z), DARK], [drum(0.03, 0.16, x + s * (r + 0.22), tap + 0.16, z, 8), PALE], [drum(0.13, 0.035, x + s * (r + 0.22), tap + 0.24, z, 10), RED], [drum(0.085, 0.12, x + s * (r + 0.35), tap, z, 10, 'x'), '#c46a3c'], [drum(0.06, 0.125, x + s * (r + 0.352), tap, z, 10, 'x'), '#17130f'],
    [box(0.05, 1.36, 0.2, x + s * (r - 0.06), 0.98, z + 0.34), CREAM], [box(0.07, 0.05, 0.24, x + s * (r - 0.06), 0.275, z + 0.34), DARK], [box(0.07, 0.05, 0.24, x + s * (r - 0.06), 1.685, z + 0.34), DARK]);
  return out;
}, LEVEL = Object.fromEntries([['oil', '#17130f'], ['sulfur', '#d9c21e']].map(([kind, color]) => [kind, merge([1, -1].map(s => [box(0.07, 1, 0.12, VAT.x + s * (VAT.r - 0.06), 0.5, VAT.z + 0.34), color]))]));
/** The tanks for fuel, bitumen and sulfur, each with a band in its color. */
const aside = (g, { x, z }) => g.translate(-x, 0, -z).rotateY(0.72).translate(x, 0, z);      // the gauge is beside the tap
const outsOf = OUTS.map(({ side, color, x, z, r, high, tap }) => {
  const foot = 0.12, ring = (high - foot) / 3, out = [[drum(r + 0.04, foot, x, foot / 2, z, 18), PALE]], lid = new THREE.CylinderGeometry(0.16, r, 0.17, 18); lid.translate(x, high + 0.09, z);
  for (let i = 0; i < 3; i++) out.push([drum(r, ring, x, foot + ring * (i + 0.5), z, 18), i === 1 ? color : CREAM], [drum(r + 0.02, 0.045, x, foot + ring * (i + 1) - 0.02, z, 18), STEEL]);
  out.push([lid, STEEL], [drum(0.13, 0.08, x, high + 0.2, z, 12), RED], [drum(0.05, 0.4, x, 1.2, z - r - 0.15, 8, 'z'), RED], [drum(0.07, 0.34, x, tap, z + r + 0.1, 10, 'z'), STEEL], [box(0.2, 0.2, 0.16, x, tap, z + r + 0.22), DARK], [drum(0.03, 0.16, x, tap + 0.16, z + r + 0.22, 8), PALE], [drum(0.13, 0.035, x, tap + 0.24, z + r + 0.22, 10), RED], [drum(0.085, 0.12, x, tap, z + r + 0.35, 10, 'z'), '#c46a3c'], [drum(0.06, 0.125, x, tap, z + r + 0.352, 10, 'z'), '#17130f'],
    ...[[box(0.2, 1.2, 0.05, x, 0.86, z + r - 0.005), PALE], [box(0.24, 0.05, 0.07, x, 0.235, z + r - 0.005), DARK], [box(0.24, 0.05, 0.07, x, 1.485, z + r - 0.005), DARK]].map(([g, c]) => [aside(g, { x, z }), c]));
  if (!side) out.push([drum(0.05, 2.26, OUTS[1].x, 1.2, z - r - 0.35, 8, 'x'), RED], [drum(0.05, 0.4, OUTS[1].x, 1.2, z - r - 0.55, 8, 'z'), RED]);      // the pipe that brings it to all three
  return out;
}), FILLED = OUTS.map(o => merge([[aside(box(0.12, 1, 0.07, o.x, 0.5, o.z + o.r - 0.005), o), { fuel: '#d08f1c', bitumen: '#17130f', sulfur: '#d9c21e' }[o.kind]]]));
/** The first kind of hall. */
const OLD = layout({
  name: 'Iron factory',
  site: { wide: 24, deep: 18 }, walls: [-12, 4, -9, 2], doors: [[-8.5, -5.5], [-1.5, 1.5]], u: 8.5, vs: [2, 5.5, 9],
  bays: [['Iron bay', ['iron', 'steel'], 1.5, '#8b979d'], ['Plank bay', ['plank'], 4.5, '#c2a273'], ['Free bay', RAW, 7.5, '#b5ab98']].map(([name, takes, v, color]) => ({ name, takes, u: 0.5, v, wide: 3, deep: 2, color })).concat({ name: 'Parts bay', takes: MADE, u: 13.5, v: 1.5, wide: 2, deep: 8, color: '#8fa58c' }),
});
// ---------- single machines ----------
/** A machine of its own, on 3 by 2 stone foundations of the houses: the machine in front in the middle, 2 by 4 metres for what it needs on its left, and as much for what it makes on its right.
 *  The foundation behind it stays free to walk, or has its tank. Its place, x and z, is the middle of the foundation it stands on itself. A refinery has tanks on both sides: it needs 3 by 3 foundations, with 2 by 2 metres on each side of it.
 *  pad: the middle and half the length of both sides, from the back to the front. Whatever the machine uses goes anywhere on the input: loose things lie in up to
 *  four rows, or six for logs, side by side and two metres long from the edge towards the machine, each with one kind. Pallets, crates and all else stand on the ground there, two pallets side by side. */
const sides2 = [1, -1];      // the middles of the metres on one side of a machine, times two, from the front
const OWN = { plank: 4, iron: 2 }, HIGH = 0.9, EDGE = 2.99, NAMES = { [CRUDE]: '#8d857a', coal: '#6b6965', iron: PALE, plank: TAN, log: '#a58a68' };      // HIGH: they are a bit lower than in a hall, so that they fit under one storey. EDGE: walls and pillars stand on the edge itself
function unit(kind, def) {
  const pad = def.tanks ? { z: 0, hl: 1 } : { z: -1, hl: 2 }, F = def.tanks ? 3 : 1, all = def.tanks ? sides2 : sides2.concat(-3, -5), m = { ...def, x: 0, z: 0 }, raw = [...new Set(m.recipes.flatMap(r => Object.keys(r.from)))].sort((a, b) => isLong(b) - isLong(a)), STORES = [];
  const pairs = m.makes.some(reaches), most = { ...HOLDS, coal: [9, 4, 4], iron: [10, 3, 4], plank: [2, 1, 20], log: [3, 1, 4], crate: [1, 4, 3] }, row = { iron: [10, 1, 6], steel: [10, 1, 6], copper: [10, 1, 6], zinc: [10, 1, 6], brass: [10, 1, 6], rubber: [8, 1, 4], plastic: [8, 1, 4], glass: [8, 1, 4], gunpowder: [8, 2, 3], wire: [6, 1, 6], circuit: [6, 2, 5], cable: [6, 1, 5], screen: [4, 1, 6], coal: [9, 2, 4], ore: [9, 2, 4], copperore: [9, 2, 4], zincore: [9, 2, 4], sand: [9, 2, 4], egg: [9, 2, 4], potato: [9, 2, 4], meat: [6, 1, 4], plank: [1, 1, 20], log: [1, 1, 4] };      // a lane holds as much as two spots. row: what a row of the input holds. pairs: what it makes is so long that it lies in lanes too
  const each = raw[0] === 'log' ? 6 : 4, many = each * pad.hl;      // logs lie closer together
  for (let i = 0; i < many; i++) STORES.push({ name: 'Input', takes: raw, bay: true, feed: true, spot: true, lane: true, flip: true, machine: 0, x: -2, z: 1 - (i * 2 + 1) / each, y: 0.041, hw: 1, hl: 1 / each, out: 0, holds: row });
  const ins = STORES.map((_, i) => i), first = ins.length;
  if (pairs) for (const z of all) STORES.push({ name: 'Output', takes: [], tray: true, spot: true, lane: true, flip: true, machine: 0, x: 2, z: z / 2, y: 0.041, hw: 1, hl: 0.5, out: 0, holds: most });
  else for (const half of [[1, -1], [-3, -5]].slice(0, pad.hl)) for (const x of [1.5, 2.5]) for (const z of half) STORES.push({ name: 'Output', takes: [], tray: true, spot: true, machine: 0, x, z: z / 2, y: 0.041, hw: 0.5, hl: 0.5, out: 0, holds: HOLDS });
  m.outs = STORES.map((_, i) => i).slice(first); m.tray = first;
  const p = (w, h, l, x, y, z, c) => [box(w, h, l, x, y, z), c], frame = (x, side) => [p(0.1, 0.03, pad.hl * 2 + 0.1, x + side, 0.035, pad.z, WOOD), p(2, 0.03, 0.1, x, 0.035, pad.z + side * pad.hl, DARKER)], from = pad.z - pad.hl, paint = [], lines = [], arrow = [];
  const PIECES = [-2, 2].flatMap(x => [1, -1].map(s => frame(x, s))).map((shapes, nth) => ({ of: 'plank', nth, group: 'machines', shapes }));
  PIECES.push({ of: 'iron', nth: 0, group: 'machines', shapes: standOf(m, p), solid: [-0.69, 0.81, -0.78, 0.78, 1.1] }, { of: 'iron', nth: 1, group: 'machines', shapes: worksOf(m, p) }); if (m.vat) PIECES.push({ of: 'iron', nth: 1, group: 'machines', shapes: vatOf(m.vat === 'sulfur' ? '#f0e04a' : CREAM), solid: [VAT.x - VAT.r, VAT.x + VAT.r, VAT.z - VAT.r, VAT.z + VAT.r, VAT.high] }); if (m.tanks) PIECES.push(...OUTS.map((o, i) => ({ of: 'iron', nth: 1, group: 'machines', shapes: outsOf[i], solid: [o.x - o.r, o.x + o.r, o.z - o.r, o.z + o.r, o.high] })));
  paint.push([sheet(-3, -1, from, 1, 0.034), raw.length > 1 ? SAND : NAMES[raw[0]]], [sheet(1, 3, from, 1, 0.034), LEAF]); for (const x of [2]) { if (!pairs) lines.push([sheet(x - 0.03, x + 0.03, from, 1, 0.039), CREAM]); for (const z of all.slice(1)) lines.push([sheet(x - 1, x + 1, (z + 1) / 2 - 0.03, (z + 1) / 2 + 0.03, 0.039), CREAM]); }
  for (const x of [-2, 2]) for (const z of def.tanks ? [-1.35, 1.35] : [-1.5]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x - 0.3, 0.04, z - 0.2, x - 0.3, 0.04, z + 0.2, x + 0.35, 0.04, z], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1], 2)); arrow.push(g); }      // which way the goods go
  lines.push(...arrow.map(g => [g, CREAM])); const inHall = (p, more = 0) => Math.abs(p.x) < 3 + more && p.z > -3 - more && p.z < F + more, rise = [[box(6, BASE, 3 + F, 0, BASE / 2 - LIFT, (F - 3) / 2), CREAM]];
  return { unit: kind, name: m.name.replace(/^./, l => l.toUpperCase()), cost: OWN, bring: raw.join(), site: { wide: 6, deep: 3 + F }, high: 0, L: -3, R: 3, B: -3, F, pad, tiles: [-2, 0, 2].flatMap(a => [-2, 0, 2].filter(b => b < F).map(b => [a, b])), doors: null, machines: [m], STORES, PIECES, SPACE: {}, MOVES: [MAKE[m.name](m)], paving: { tint: mergeFlat(paint), lines: mergeFlat(lines) }, joined: new Map(), inHall, rise, arrow, pairs,
    tables: () => ins, isKept: (p, more = 0) => Math.abs(p.x) < EDGE + more && p.z > -EDGE - more && p.z < F - 0.01 + more };
}
/** What lay on an input from before it had lanes: two spots for each kind became one. */
const laned = stock => Object.fromEntries([[0, 1], [2, 3], [4], [5], [6], [7]].map((from, i) => [i, from.flatMap(k => stock[k] ?? []).reduce((all, [kind, n]) => { const same = all.find(r => r[0] === kind); if (same) same[1] += n; else all.push([kind, n]); return all; }, [])]));
/** What lay on the spots of a saw or a packing bench: each two of them became a lane, on both sides. Every kind that was made gets one of its own. */
const paired = stock => {
  const add = (all, [kind, n]) => { const same = all.find(r => r[0] === kind); if (same) same[1] += n; else all.push([kind, n]); return all; }, [made, ...rest] = [4, 5, 6, 7].flatMap(k => stock[k] ?? []).reduce(add, []).sort((a, b) => (baseOf(a[0]) < baseOf(b[0]) ? -1 : 1));
  return { 0: [0, 2].flatMap(k => stock[k] ?? []).reduce(add, []), 1: [1, 3].flatMap(k => stock[k] ?? []).reduce(add, []), 2: made ? [made, ...rest.filter(r => baseOf(r[0]) === baseOf(made[0]))] : [], 3: made ? rest.filter(r => baseOf(r[0]) !== baseOf(made[0])) : [] };
};
/** What lay on a press or an engine bench: their four spots for iron became the lane for iron. */
const merged = stock => { const iron = [0, 1, 2, 3].flatMap(k => stock[k] ?? []).reduce((n, r) => n + r[1], 0); return { 1: iron ? [['iron', iron]] : [], 2: stock[4], 3: stock[5], 4: stock[6], 5: stock[7] }; };
/** What lay on the two lanes in front of a machine: they became the rows of one input, and what it made comes after those. were: how many rows it had. */
const rowed = (stock, { STORES, tables }, were) => {
  const many = tables().length; if (were === many) return stock;
  const out = {}, all = []; for (const k in stock) if (+k >= were) out[+k + many - were] = stock[k]; else for (const [kind, n] of stock[k]) { const same = all.find(r => r[0] === kind); if (same) same[1] += n; else all.push([kind, n]); } let i = 0;
  for (const [kind, n] of all) for (let left = n; left > 0; i++) { const [a, b, c] = STORES[0].holds[baseOf(kind)] ?? [1, 1, 1], m = i < many - 1 ? Math.min(left, a * b * c) : left; (out[Math.min(i, many - 1)] ??= []).push([kind, m]); left -= m; }
  return out;
};
/** Joins shapes that may have an index or not. */
const mergeFlat = parts => merge(parts.map(([g, c]) => [g.index ? g.toNonIndexed() : g, c]));
export const UNITS = Object.fromEntries([...SAWS, WHOLE, STEELWORKS, ELECTRIC, CRAFTER, REFINERY, MILL].map(m => [m.name, unit(m.name, m)])), UNIT = OWN;
export const SITE = NEW.site;
const flat = (g, mat) => { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; };
/** What there is of each group, joined, so that a hall takes few draws. have: what was brought so far. */
const shapesOf = list => list.flatMap(p => p.shapes);
function shape(group, have, real) {
  const { PIECES, joined } = have.plan;
  const list = PIECES.filter(p => p.group === group && have[p.of] > p.nth === real), key = group + real + list.map(p => p.of[0] + p.nth).join(); if (!list.length) return null;
  if (!joined.has(key)) { if (joined.size > 60) joined.clear(); joined.set(key, merge(shapesOf(list))); } return joined.get(key);
}
const MARK = new THREE.MeshBasicMaterial({ color: '#ff5a48' });      // a ring around each thing that is in the way

/** A point of a hall in the world, and the other way round. */
const point = (h, x, z) => ({ x: h.x + Math.cos(h.turn) * x + Math.sin(h.turn) * z, z: h.z - Math.sin(h.turn) * x + Math.cos(h.turn) * z });
const own = (h, p) => { const dx = p.x - h.x, dz = p.z - h.z; return { x: dx * Math.cos(h.turn) - dz * Math.sin(h.turn), z: dx * Math.sin(h.turn) + dz * Math.cos(h.turn) }; };
/** The tiles under a single machine. */
const tilesOf = h => h.plan.tiles.map(([a, b]) => { const p = point(h, a, b); return [Math.round(p.x), Math.round(p.z)]; });
const outside = (p, x0, x1, z0, z1) => Math.hypot(Math.max(0, x0 - p.x, p.x - x1), Math.max(0, z0 - p.z, p.z - z1));

export class Halls {
  constructor(scene, saved, calm) { this.scene = scene; this.calm = calm; this.list = []; this.blockers = []; this.reset(saved); }
  reset(saved) { this.hide(); for (const h of this.list) this.drop(h); this.list = (saved ?? []).map(s => this.make(s)); this.settle(true); }
  drop(h) { this.scene.remove(h.group); for (const k in h.pools) h.pools[k].dispose(); const i = solids.indexOf(h.solid); if (i >= 0) solids.splice(i, 1); }
  /** open: it has open sides, which the first halls didn't. kind: 'wood' for a wood factory. stock: what lies on each of the STORES, as lists of [kind, how many], from the bottom up. work: for each machine, jobs: what it makes, the first one now, and t: for how many seconds already, last: what was chosen last, which a worker goes on with. */
  make({ open, kind, unit, lanes, pairs, rows, set, crude = 0, goods = [], outs, x, z, turn = 0, log = 0, plank = 0, stone = 0, iron = 0, stock = {}, work = [] }) {
    if (RETIRED.includes(unit)) { if (unit !== 'lathe') { stock = merged(stock); lanes = true; } unit = WHOLE.name; }
    const plan = UNITS[unit] ?? (!open ? OLD : kind === 'wood' ? WOODEN : NEW); if (plan.unit) { if (!rows && plan.pairs && !pairs) stock = paired(stock); else if (!rows && !plan.pairs && !lanes) stock = laned(stock); stock = rowed(stock, plan, !rows ? 2 : rows === true ? 4 : rows); }
    // What a parts machine was still to make when the crafter took that over: it is on its output now.
    if (plan === UNITS[WHOLE.name]) for (const kind of (work[0]?.jobs ?? []).filter(j => CRAFTER.makes.includes(j))) { const { outs } = plan.machines[0], n = CRAFTER.recipes.find(r => r.makes === kind).count ?? 1, i = outs.find(i => !stock[i]?.length || stock[i].at(-1)[0] === kind) ?? outs[0]; stock = { ...stock, [i]: [...(stock[i] ?? []), [kind, n]] }; }
    const group = new THREE.Group(), h = { plan, ...(set && { set }), ...(plan.machines[0].vat && { crude }), ...(plan.machines[0].tanks && { goods: OUTS.map((_, i) => goods[i] ?? 0), ...(outs !== PLACED && stone + iron + plank > 0 && { crowded: true }) }), x, z, turn, log, plank, stone, iron, group, stock: plan.STORES.map((_, i) => (stock[i] ?? []).map(r => [...r])), work: plan.machines.map((m, k) => ({ jobs: (work[k]?.jobs ?? []).filter(j => m.makes.includes(j)), piped: [...(work[k]?.piped ?? [])], t: work[k]?.t ?? 0, paid: !!work[k]?.paid, heat: work[k]?.heat ?? 0, last: work[k]?.last, size: 0, spin: 0 })), sheer: new Set(), pools: {}, body: new THREE.Group() };
    h.body.scale.y = plan.unit ? HIGH : 1; group.position.set(x, open ? LIFT : 0, z); group.rotation.y = turn; h.solid = { get pos() { return group.position; }, sin: Math.sin(turn), cos: Math.cos(turn), parts: [] }; solids.push(h.solid);
    this.dress(h); this.scene.add(group); return h;
  }
  dress(h) {
    const { machines, panes, paving, MOVES } = h.plan; h.body.clear(); h.group.clear(); h.group.add(h.body); h.walls = {}; const done = this.done(h);
    for (const g of GROUPS) for (const real of [true, false]) { const geo = shape(g, h, real); if (!geo) continue; const m = new THREE.Mesh(geo, real ? SOLID : GHOST); m.castShadow = m.receiveShadow = real; h.body.add(m); if (real) h.walls[g] = m; }
    if (h.plan.unit) h.body.add(flat(paving.tint, PAINT), flat(paving.lines, LINE)); else if (done) { const glass = h.glass = new THREE.Mesh(panes, PANE); h.body.add(glass); h.body.add(flat(paving.floor, FLOOR), flat(paving.tint, PAINT), flat(paving.lines, LINE)); }
    if (paving.earth) h.body.add(flat(paving.earth, EARTH)); if (paving.rim) h.body.add(flat(paving.rim, SOLID)); h.moves = MOVES.map((m, k) => { if (h.iron < k * 2 + 2) return null; const o = new THREE.Mesh(m.geo, SOLID); o.position.set(m.x, m.y, m.z); o.castShadow = true; h.body.add(o); return o; });
    h.level = h.filled = null; if (h.crude !== undefined && done) { h.body.add(h.level = new THREE.Mesh(LEVEL[machines[0].vat], SOLID), ...(h.filled = !h.goods ? [] : FILLED.map(g => new THREE.Mesh(g, SOLID)))); h.level.position.y = 0.3; for (const m of h.filled) m.position.y = 0.26; this.gauge(h); }
    h.sheer = new Set(); for (const k in h.pools) h.group.add(h.pools[k]); this.heap(h);
  }
  /** Shows how full the tanks of a refinery or a powder mill are. */
  gauge(h) { if (h.level) { h.level.visible = h.crude > 0; h.level.scale.y = Math.max(0.001, 1.36 * h.crude / VAT.most); } h.filled?.forEach((m, i) => { m.visible = h.goods[i] > 0; m.scale.y = Math.max(0.001, 1.2 * h.goods[i] / OUTS[i].most); }); }
  /** Fills it, or takes from it, some tens of litres. */
  /** The same for one of the tanks for what it made. */
  stash(h, i, n) { if (!Number.isFinite(n)) return; h.goods[i] = Math.max(0, Math.min(OUTS[i].most, h.goods[i] + n)); this.gauge(h); }
  pump(h, n) { h.crude = Math.max(0, Math.min(VAT.most, h.crude + n)); this.gauge(h); }
  done(h) { const { cost } = h.plan; return Object.keys(cost).every(k => h[k] >= cost[k]); }
  /** Whether a single machine has all of its stone foundations. houses: set from outside. */
  floored(h) { return !h.plan.unit || tilesOf(h).every(([x, z]) => { const b = this.houses.has('base', x, z, 0); return b && b.mat === 'stone' && this.houses.done(b); }); }
  takes(h, kind) { return this.floored(h) && kind in h.plan.cost && h[kind] < h.plan.cost[kind]; }
  add(h, kind) { h[kind]++; this.dress(h); this.settle(); }
  left(h) { const { name, cost } = h.plan; if (h.plan.unit) return this.floored(h) ? `${name}: ${h.iron} of ${cost.iron} iron bars, ${h.plank} of ${cost.plank} planks` : `${name}: it needs all ${h.plan.tiles.length === 9 ? 'nine' : 'six'} stone foundations first`; return `${name}: ${h.log} of ${cost.log} logs, ${h.plank} of ${cost.plank} planks, ${h.stone} of ${cost.stone} stones, ${h.iron} of ${cost.iron} iron bars`; }
  loaded(h) { return h.stock.some(s => s.length); }
  remove(h) { this.drop(h); this.list.splice(this.list.indexOf(h), 1); this.settle(); const back = { log: h.log, plank: h.plank, stone: h.stone, iron: h.iron };
    if (h.plan.unit) for (const [i, kind] of h.work[0].jobs.entries()) { const r = h.plan.machines[0].recipes.find(r => r.makes === kind); if (h.work[0].piped[i]) { if (r.into && h.work[0].piped[i] === 1) back[r.into] = (back[r.into] ?? 0) + 1; continue; } const { from } = h.plan.machines[0].recipes.find(r => r.makes === kind); for (const k in from) back[k] = (back[k] ?? 0) + from[k]; }      // what it was working on without power
    return back; }
  /** Tells the world which yards are raised, and onLevel(new ones, gone ones) when that changes. */
  pads = []; onLevel = null;
  level(fresh) {
    const was = this.pads, same = (a, b) => a.x === b.x && a.z === b.z && a.turn === b.turn; this.pads = this.list.filter(h => h.plan.high).map(h => ({ x: h.x, z: h.z, turn: h.turn, hw: h.plan.site.wide / 2, hl: h.plan.site.deep / 2, high: h.plan.high })); setPads(this.pads);
    const come = fresh ? this.pads : this.pads.filter(p => !was.some(o => same(o, p))), gone = fresh ? [] : was.filter(p => !this.pads.some(o => same(o, p))); if (come.length || gone.length) this.onLevel?.(come, gone);
  }
  settle(fresh) {
    for (const h of this.list) h.solid.parts = [...h.plan.PIECES.filter(p => p.solid && h[p.of] > p.nth).map(p => p.solid), ...h.plan.STORES.flatMap((s, i) => (s.bay || s.spot) && h.stock[i].length ? [[...this.space(h, i), !!h.plan.unit]] : [])].map(([x0, x1, z0, z1, top, goods]) => ({ goods, x: (x0 + x1) / 2, z: (z0 + z1) / 2, hw: (x1 - x0) / 2, hl: (z1 - z0) / 2, top }));
    this.level(fresh);
    // Round shapes for everything that isn't the player.
    setPlaced('halls', this.list.flatMap(h => h.solid.parts.flatMap(b => { const thin = Math.min(b.hw, b.hl), long = Math.max(b.hw, b.hl), n = Math.max(1, Math.ceil((long - thin) * 2 / Math.max(0.35, thin)) + 1); return Array.from({ length: n }, (_, i) => { const d = n > 1 ? (i / (n - 1) * 2 - 1) * (long - thin) : 0; return { ...point(h, b.x + (b.hw > b.hl ? d : 0), b.z + (b.hw > b.hl ? 0 : d)), r: Math.max(0.1, thin), top: h.group.position.y + b.top, hall: true, goods: b.goods }; }); })));
  }

  // ---------- finding a place for it ----------
  /** What the ghost looks like. It marks what stands in the way. */
  ghost(kind) {
    const object = new THREE.Group(), body = new THREE.Mesh(merge(shapesOf((kind === 'wood' ? WOODEN : NEW).PIECES)), GHOST), ground = new THREE.Mesh(sheet(-SITE.wide / 2, SITE.wide / 2, -SITE.deep / 2, SITE.deep / 2, 0.05), GHOST), marks = new THREE.InstancedMesh(new THREE.TorusGeometry(0.75, 0.09, 6, 16).rotateX(Math.PI / 2), MARK, 60), m = new THREE.Matrix4(); marks.frustumCulled = false; marks.count = 0; body.position.y = ground.position.y = LIFT; object.add(body, ground, marks);
    return { object, allowed: yes => { body.material = ground.material = yes ? GHOST : BLOCKED; const h = { ...object.position, x: object.position.x, z: object.position.z, turn: object.rotation.y }, list = yes ? [] : this.blockers.slice(0, 60); marks.count = list.length; list.forEach((o, i) => { const p = own(h, o); marks.setMatrixAt(i, m.makeTranslation(p.x, 1, p.z)); }); marks.instanceMatrix.needsUpdate = true; } };
  }
  /** things: holes, saplings and bushes. taken(x, z): why a place can't be used. */
  check(x, z, turn, things, taken) {
    const h = { x, z, turn }, { isKept, inHall } = NEW; this.blockers = [];
    for (let a = -SITE.wide / 2 + 0.5; a < SITE.wide / 2; a++) for (let b = -SITE.deep / 2 + 0.5; b < SITE.deep / 2; b++) if (isKept({ x: a, z: b })) { const p = point(h, a, b); const no = taken(p.x, p.z); if (no) return no; if (Math.abs(groundAt(p.x, p.z)) > 0.1) return 'The ground is not level here'; }
    this.blockers = [...obstaclesNear(x, z).filter(o => !o.log && !o.pile && !((o.cart || o.truck) && !inHall(own(h, o), o.r))), ...things.map(o => ({ x: o.x, z: o.z, r: 0.3 }))].filter(o => isKept(own(h, o), Math.min(o.r, 0.6)));
    const trees = this.blockers.filter(o => o.tree || o.trunk || o.stump).length; return !this.blockers.length ? null : trees === this.blockers.length ? `${trees} ${trees === 1 ? 'tree or stump is' : 'trees or stumps are'} in the way` : 'Something is in the way';
  }
  /** What a single machine looks like before it is placed, with the foundations that come with it. */
  ghostUnit(kind) {
    const { PIECES, rise, arrow } = UNITS[kind], object = new THREE.Group(), body = new THREE.Mesh(merge(shapesOf(PIECES)), GHOST), floor = new THREE.Mesh(merge(rise), GHOST), signs = new THREE.Mesh(join(arrow.map(g => g.clone())), new THREE.MeshBasicMaterial({ color: '#fff4d2' })), marks = new THREE.InstancedMesh(new THREE.TorusGeometry(0.5, 0.07, 6, 14).rotateX(Math.PI / 2), MARK, 30), m = new THREE.Matrix4(); body.scale.y = HIGH; body.position.y = floor.position.y = LIFT; signs.position.y = LIFT + 0.05; marks.frustumCulled = false; marks.count = 0; object.add(body, floor, signs, marks);
    return { object, allowed: yes => { body.material = floor.material = yes ? GHOST : BLOCKED; const { x, z } = object.position, h = { x, z, turn: object.rotation.y }, list = yes ? [] : this.blockers.slice(0, 30); marks.count = list.length; list.forEach((o, i) => { const p = own(h, o); marks.setMatrixAt(i, m.makeTranslation(p.x, 0.8, p.z)); }); marks.instanceMatrix.needsUpdate = true; } };
  }
  /** Why a single machine can't stand somewhere, or null. Foundations that are missing come with it, those that are there have to be of stone. */
  checkUnit(kind, x, z, turn, things, taken) {
    const h = { x, z, turn, plan: UNITS[kind] }, { isKept } = h.plan, { houses } = this; this.blockers = []; let no = null;
    for (const [a, b] of tilesOf(h)) for (const i of [-0.5, 0.5]) for (const j of [-0.5, 0.5]) { const t = taken(a + i, b + j); if (t) return t; }
    this.blockers = [...obstaclesNear(x, z).filter(o => !o.log && !o.pile && !o.house), ...things.filter(o => !o.kind || !houses.has('base', Math.floor(o.x / 2) * 2 + 1, Math.floor(o.z / 2) * 2 + 1, 0) || Math.abs(o.x - x) < 1 && Math.abs(o.z - z) < 1).map(o => ({ x: o.x, z: o.z, r: 0.2 }))].filter(o => isKept(own(h, o), o.pole ? 0 : Math.min(o.r, 0.6) * 0.8));
    for (const [a, b] of tilesOf(h)) { const p = houses.has('base', a, b, 0); if (p && p.mat !== 'stone') return 'It needs stone foundations, there are wooden ones here'; if (!p) no ??= houses.check('base', a, b, 0, []); if (houses.raised(a, b)) return 'Stairs or a raised floor are in the way'; }
    if (houses.list.some(p => !p.level && !['base', 'stairs'].includes(p.type) && isKept(own(h, p)))) return 'A wall is in the way';
    const trees = this.blockers.filter(o => o.tree || o.trunk || o.stump).length; return !this.blockers.length ? no : trees === this.blockers.length ? `${trees} ${trees === 1 ? 'tree or stump is' : 'trees or stumps are'} in the way` : 'Something is in the way';
  }
  /** Puts down the blueprint of a single machine, with one for every foundation that is missing. They share a number, so that they can be taken away together. */
  layUnit(kind, x, z, turn, set) {
    const { houses } = this, gone = tilesOf({ x, z, turn, plan: UNITS[kind] }).filter(([a, b]) => !houses.has('base', a, b, 0)); for (const [a, b] of gone) houses.join({ type: 'base', mat: 'stone', x: a, z: b, level: 0, set }); if (gone.length) houses.settle();
    this.list.push(this.make({ open: true, unit: kind, set: gone.length ? set : undefined, x, z, turn })); this.settle();
  }
  /** The single machine that stands on a foundation, or null. */
  over(p) { return this.list.find(h => h.plan.unit && tilesOf(h).some(([x, z]) => Math.abs(x - p.x) < 1 && Math.abs(z - p.z) < 1)) ?? null; }
  lay(x, z, turn, kind) { this.list.push(this.make({ open: true, kind, x, z, turn })); this.settle(); }
  /** Whether the yard's edges lie between the tiles of the houses, so that foundations meet it. */
  onTiles(x, z, turn) { const f = fit(x, z, turn, [SITE.wide, SITE.deep], 0, 2); return Math.abs(f.x - x) + Math.abs(f.z - z) < 0.01; }
  /** Builds a hall of the first kind again the way they are now, where it stands or as close to that as there is room, with everything that is in it. Returns why it can't, or null, and then marks what is in the way. */
  rebuild(h, things, taken) {
    const [old] = this.save().slice(this.list.indexOf(h)), at = this.list.indexOf(h), { L, R, B, F } = OLD, mid = point(h, (L + R) / 2, (B + F) / 2); this.hide(); this.list.splice(at, 1); this.settle(); let best = null;
    for (const quarter of [0, 1]) for (let a = -8; a <= 8; a++) for (let b = -8; b <= 8; b++) {
      const { x, z } = point(h, a, b), turn = h.turn + quarter * Math.PI / 2, far = Math.hypot(x - mid.x, z - mid.z) + quarter * 4; if (!this.onTiles(x, z, turn) || best && !best.no && far >= best.far) continue;
      const no = this.check(x, z, turn, things, taken), many = no ? this.blockers.length || Infinity : 0; if (many < (best?.many ?? Infinity) || many === best?.many && far < best.far) best = { x, z, turn, far, many, no, blockers: this.blockers };
    }
    if (!best || best.no) { this.list.splice(at, 0, h); this.settle(); if (!best) return 'There is no room for the new factory here'; this.show(best); return best.no; }
    // The storage for parts has two spots more now, and the tables and trays come after it.
    const from = OLD.STORES.findIndex(s => !s.bay), more = NEW.STORES.findIndex(s => !s.bay) - from; this.drop(h);
    this.list.splice(at, 0, this.make({ ...old, open: true, x: best.x, z: best.z, turn: best.turn, stock: Object.fromEntries(Object.entries(old.stock).map(([i, s]) => [+i < from ? i : +i + more, s])) })); this.settle(); return null;
  }
  isOld(h) { return h.plan === OLD; }
  /** Shows for a while where the new hall would stand, and what is in the way there. */
  show({ x, z, turn, blockers }) { const g = this.ghost(); g.object.position.set(x, 0, z); g.object.rotation.y = turn; this.blockers = blockers; g.allowed(false); this.scene.add(g.object); this.shown = { object: g.object, left: 12 }; }
  hide() { if (!this.shown) return; this.scene.remove(this.shown.object); for (const o of this.shown.object.children) o.geometry.dispose(); this.shown = null; }
  /** Somewhere free in the hall for someone who would stand in a wall or a machine, or null. */
  free(h, pos) { const p = own(h, pos); return h.solid.parts.some(b => Math.abs(p.x - b.x) < b.hw + 0.4 && Math.abs(p.z - b.z) < b.hl + 0.4) ? point(h, Math.sign(p.x || 1) * 8, Math.max(-4.5, Math.min(4.5, p.z))) : null; }
  /** Whether a place is in a hall or on the lane in front of it. */
  covers(x, z, more = 0) { return this.list.some(h => h.plan.isKept(own(h, { x, z }), more)); }
  /** Why a place has to stay free, or null. up: for something on a higher storey, which can be over a single machine. */
  why(x, z, more = 0, up = false) { const h = this.list.find(h => !(up && h.plan.unit) && h.plan.isKept(own(h, { x, z }), more)); return !h ? null : h.plan.unit ? `Keep the space around the ${h.plan.machines[0].name} free` : 'Keep the factory and its lane free'; }
  /** Why a piece of ground on the grid can't be built on, or null. */
  keep({ x, z, hw, hl }, up = false) { if (!hw && !hl && this.list.some(h => this.isFree(h, x, z))) return null; const n = Math.ceil(hw * 2) + 1, m = Math.ceil(hl * 2) + 1, w = Math.max(0, hw - 0.1), l = Math.max(0, hl - 0.1); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const no = this.why(x + (i / Math.max(1, n - 1) * 2 - 1) * w, z + (j / Math.max(1, m - 1) * 2 - 1) * l, 0, up); if (no) return no; } return null; }      // a wall is only 0.1 wide on one side

  // ---------- using it ----------
  /** The foundation behind a machine without a tank: a pole may stand in the middle of it. */
  isFree(h, x, z) { const p = own(h, { x, z }); return !!h.plan.unit && h.plan.pad.z < 0 && Math.abs(p.x) < 0.5 && p.z > -3 && p.z < -1.5; }
  reach(pos) { return this.list.filter(h => h.plan.inHall(own(h, pos), 1.5)); }
  /** Points along the walls, close to the player. */
  points(h, pos) {
    const { L, R, B, F, doors, machines } = h.plan, done = this.done(h), p = own(h, pos), out = [], y = h.group.position.y, add = (x, z) => { if (Math.hypot(x - p.x, z - p.z) < 2.6) for (const up of [0.5, 1.2, 1.9]) out.push({ ...point(h, x, z), y: y + up }); };
    if (h.plan.unit) { for (const x of [-0.5, 0.06, 0.6]) add(x, 0); return out.length ? out : [{ ...point(h, 0, 0), y: y + 1 }]; }
    for (let x = L; x <= R; x += 0.5) if (!doors?.some(([a, b]) => x > a && x < b)) { add(x, F); add(x, B); } else add(x, B); for (let z = B; z <= F; z += 0.5) if (doors || !done || (z - B) % 4 === 0) { add(L, z); add(R, z); }
    if (!done) for (const m of machines) for (const d of [-1.4, -0.5, 0.5, 1.4]) add(m.x + d, m.z);
    return out.length ? out : [{ ...point(h, Math.max(L, Math.min(R, p.x)), Math.max(B, Math.min(F, p.z))), y: y + 1 }];
  }
  /** Everything that can be used from here, as [{ hall, store, machine }, points]. store: which of the STORES. machine: which of its machines. */
  near(h, pos) {
    const { STORES, machines, doors, inHall } = h.plan, p = own(h, pos), out = [], y = h.group.position.y, give = (x, up, z) => ({ ...point(h, x, z), y: y + up });
    if (!inHall(p, h.plan.unit ? 1.6 : 0) && !doors?.some(([a, b]) => p.x > a && p.x < b)) return out;      // not through the walls
    STORES.forEach((s, i) => {
      if (outside(p, s.x - s.hw, s.x + s.hw, s.z - s.hl, s.z + s.hl) > (s.bay || s.spot ? 2.6 : 1.6)) return; const up = s.y + this.high(h, i);
      out.push([{ hall: h, store: i, machine: s.machine ?? null }, [give(s.x, up, s.z), ...[-1, 1].flatMap(a => [-1, 1].map(b => give(s.x + a * s.hw * 0.55, up, s.z + b * s.hl * 0.55))), ...(up > 0.3 && (s.bay || s.spot) ? [give(s.x - s.hw, up / 2, s.z), give(s.x + s.hw, up / 2, s.z)] : [])]]);
    });
    machines.forEach((m, k) => { if (outside(p, m.x - 0.7, m.x + 0.8, m.z - 0.75, m.z + 0.75) < 1.7) out.push([{ hall: h, store: null, machine: k }, [0.9, 1.3, 1.7].flatMap(u => [-0.35, 0.06, 0.5].map(d => give(m.x + d, u, m.z)))]); });
    if (h.crude !== undefined && Math.hypot(p.x - VAT.x, p.z - VAT.z) < VAT.r + 2.1) out.push([{ hall: h, store: null, machine: 0 }, [0.5, 1, 1.5].flatMap(u => [-0.55, 0, 0.55].flatMap(a => [-0.55, 0, 0.55].map(b => give(VAT.x + a, u, VAT.z + b)))).concat([1, -1].flatMap(s => [0.45, VAT.tap, 1].map(u => give(VAT.x + s * (VAT.r + 0.25), u, VAT.z))))]);
    if (h.goods) OUTS.forEach((o, i) => { if (Math.hypot(p.x - o.x, p.z - o.z) < o.r + 2.4) out.push([{ hall: h, store: null, machine: 0, tank: i }, [0.45, 0.9, 1.35].flatMap(u => [-0.45, 0, 0.45].flatMap(a => [-0.45, 0, 0.45].map(b => give(o.x + a, u, o.z + b)))).concat([0.45, o.tap, 1].map(u => give(o.x, u, o.z + o.r + 0.25)))]); });
    return out;
  }
  /** The box around what lies on a store: [x0, x1, z0, z1, high]. */
  space(h, i) { const s = this.about(h, i), out = isLong(h.stock[i][0]?.[0]) ? s.out * 2 : 0, low = Math.min(0, out), up = Math.max(0, out), a = s.flip ? 1 : 0, b = 1 - a; return [s.x - s.hw + low * a, s.x + s.hw + up * a, s.z - s.hl + low * b, s.z + s.hl + up * b, s.y + this.high(h, i)]; }
  about(h, i) { return h.plan.STORES[i]; }
  each(h, i, kind) { const [a, b] = this.about(h, i).holds?.[baseOf(kind)] ?? [1, 1]; return a * b; }
  most(h, i, kind) { return this.about(h, i).holds[baseOf(kind)].reduce((a, b) => a * b, 1); }
  /** What lies on a store as [kind, all of them from the bottom up]: crates count as one kind, however full they are. */
  piles(h, i) { const out = []; for (const [kind, n] of h.stock[i]) { const base = baseOf(kind); if (out.at(-1)?.[0] !== base) out.push([base, []]); for (let k = 0; k < n; k++) out.at(-1)[1].push(kind); } return out; }
  high(h, i) { return this.piles(h, i).reduce((y, [kind, all]) => y + Math.ceil(all.length / this.each(h, i, kind)) * highOf(kind), 0); }
  /** The kind that would be taken off next, and how many there are of one. */
  top(h, i) { return h.stock[i].at(-1)?.[0] ?? null; }
  count(h, i, kind) { return h.stock[i].reduce((n, r) => n + (baseOf(r[0]) === baseOf(kind) ? r[1] : 0), 0); }
  /** Why a thing can't be put on a store, or null. name(kind) gives more than one of it. */
  refuses(h, i, kind, name) {
    const s = this.about(h, i), on = this.top(h, i); if (s.tray) return `${s.spot ? 'This side' : 'The tray'} is for what the machine makes`; if (s.feed) return !s.takes.includes(baseOf(kind)) ? `The ${h.plan.machines[0].name} only uses ${s.takes.map(name).join(' and ')}` : on && baseOf(on) !== baseOf(kind) || this.count(h, i, kind) >= this.most(h, i, kind) || (on ? this.struck(h, i, kind) : this.covered(h, i)) ? 'There is no room left on the input' : null;
    const other = s.bay ? null : h.plan.STORES.find(o => !o.bay && !o.tray && o.takes.includes(baseOf(kind)));
    if (!s.takes.includes(baseOf(kind))) return s.bay && s.takes === MADE ? 'This bay is for finished parts' : `${s.bay ? 'This bay' : `The ${s.name}`} is for ${s.takes.map(name).join(' or ')}${other ? `. ${name(baseOf(kind)).replace(/^./, l => l.toUpperCase())} go on the ${other.name}` : ''}`;
    if (on && baseOf(on) !== baseOf(kind)) return `There are ${name(baseOf(on))} on this spot`; if (s.out && reaches(kind) && h.plan.STORES.some((o, k) => o !== s && o.bay && o.out === -s.out && Math.hypot(o.x - s.x, o.z - s.z) < 1.01 && (s.flip ? o.z === s.z : o.x === s.x) && reaches(this.top(h, k) ?? 'stone'))) return 'There is no room left here';      // the spot beside it holds something as long
    return this.count(h, i, kind) >= this.most(h, i, kind) ? 'There is no room left here' : null;
  }
  /** The row of the input that a thing goes in: the one that is meant, if it can, else one with the same, else the closest free one. Anywhere else it is the store itself. */
  into(h, i, kind) {
    const { STORES } = h.plan; if (!STORES[i].feed || !this.refuses(h, i, kind, () => '')) return i;
    const far = k => Math.abs(STORES[k].z - STORES[i].z) + (h.stock[k].length ? 0 : 9); return h.plan.tables(0).filter(k => !this.refuses(h, k, kind, () => '')).sort((a, b) => far(a) - far(b))[0] ?? i;
  }
  /** A row of the input as if it was a plank or log there, to see what is in its way. */
  row(h, i) { const s = this.about(h, i); return { kind: s.hl < 0.2 ? 'log' : 'plank', ...point(h, s.x, s.z), y: h.group.position.y + s.y, turn: Math.PI / 2 - h.turn }; }
  /** Whether something that stands on the ground covers a row of the input. */
  covered(h, i) { return clash(this.standing(h).filter(o => reaches(o.kind) || isPart(o.kind)), [this.row(h, i)]); }
  /** The rows close to a place that something lies in. Nothing can stand there. */
  rows(p) { return this.list.flatMap(h => !h.plan.unit || Math.hypot(h.x - p.x, h.z - p.z) > 6 || !this.done(h) ? [] : [...h.plan.tables(0).filter(i => h.stock[i].length).map(i => this.row(h, i)), ...h.plan.machines[0].outs.filter(i => h.stock[i].length).flatMap(i => this.plot(h, i))]); }
  /** The room that the n-th of a kind takes on a row or spot of a single machine, seen from its middle, and that of a thing that stands there. */
  taken(h, i, kind, n, from = 0) { const p = this.lies(h, i, kind, n, from), f = reaches(kind) || isPart(kind) ? footOf(kind) : STEP[baseOf(kind)].map(d => d / 2); return { x: p.x, z: p.z, y: p.y, high: highOf(kind), hw: f[p.flip ? 1 : 0], hl: f[p.flip ? 0 : 1] }; }
  boxOf(h, o) { const p = own(h, o), f = footOf(o.kind), across = Math.abs(Math.sin(o.turn - h.turn)) > 0.7; return { x: p.x, z: p.z, y: o.y - h.group.position.y, high: highOf(o.kind), hw: f[across ? 1 : 0], hl: f[across ? 0 : 1] }; }
  /** Whether the next one of a kind on a row would lie in something that stands there. more: other things that are there soon. */
  struck(h, i, kind, more = []) { const s = this.about(h, i), t = this.taken(h, i, kind, this.count(h, i, kind)); return [...this.standing(h, Math.sign(s.x) * 2).filter(o => reaches(o.kind) || isPart(o.kind)), ...more].some(o => meet(t, this.boxOf(h, o))); }
  /** Makes room for things that are put down on the pad of a single machine: what lies there goes into the crate that is put down, or else to another row or spot beside it. box: the kind of that crate, or null, dry: only to see whether it can. Gives { problem, box }. */
  aside(list, box, dry) {
    for (const h of this.list) {
      if (!h.plan.unit || Math.hypot(h.x - list[0].x, h.z - list[0].z) > 6 || !this.done(h)) continue; const { STORES } = h.plan, was = h.stock, boxes = list.map(o => this.boxOf(h, o)), off = []; let moved = false;
      for (let i = 0; i < STORES.length; i++) {
        if (!(STORES[i].feed || STORES[i].tray) || !h.stock[i].length) continue; let from = 0, all = [], first = -1;
        for (const [base, pile] of this.piles(h, i)) { pile.forEach((kind, k) => { if (first < 0 && boxes.some(b => meet(this.taken(h, i, kind, k, from), b))) first = all.length; all.push(kind); }); from += Math.ceil(pile.length / this.each(h, i, base)) * highOf(base); }
        if (first < 0) continue; if (!moved) h.stock = was.map(s => s.map(r => [...r])); moved = true; off.push(...all.slice(first).map(kind => [i, kind]));
        h.stock[i] = all.slice(0, first).reduce((s, kind) => { if (s.at(-1)?.[0] === kind) s.at(-1)[1]++; else s.push([kind, 1]); return s; }, []);
      }
      let to = -1, last = null, no = false; const free = [], fits = (j, i, kind) => { const on = this.top(h, j); return !!STORES[j].feed === !!STORES[i].feed && !!STORES[j].tray === !!STORES[i].tray && (!on || baseOf(on) === baseOf(kind)) && this.count(h, j, kind) < this.most(h, j, kind) && !this.struck(h, j, kind, list); };
      for (const [i, kind] of off) {
        const full = box && packed(box, kind); if (full) { box = full; continue; } if (kind !== last || to < 0 || !fits(to, i, kind)) { to = STORES.findIndex((_, j) => fits(j, i, kind)); last = kind; } 
        if (to < 0) {      // a few small things can lie loose beside it on the input, the machine takes them from there too
          if (!STORES[i].feed || reaches(kind) || isPart(kind) || free.length >= 12) { no = true; break; }
          const [dx, dz] = STEP[baseOf(kind)], there = [...boxes, ...this.standing(h).map(o => reaches(o.kind) || isPart(o.kind) ? this.boxOf(h, o) : { ...own(h, o), y: o.y - h.group.position.y, high: 0.1, hw: dx / 2, hl: dz / 2 }), ...h.plan.tables(0).flatMap(j => { let up = 0; return this.piles(h, j).flatMap(([base, pile]) => { const from = up; up += Math.ceil(pile.length / this.each(h, j, base)) * highOf(base); return pile.map((k, n) => this.taken(h, j, k, n, from)); }); }), ...free]; let spot = null;
          for (let a = Math.floor(2 / dx) - 1; a >= 0 && !spot; a--) for (let b = Math.floor(2 / dz) * h.plan.pad.hl - 1; b >= 0 && !spot; b--) { const p = { kind, x: -3 + (a + 0.5) * 2 / Math.floor(2 / dx), z: h.plan.pad.z - h.plan.pad.hl + (b + 0.5) * 2 / Math.floor(2 / dz), y: 0.041, high: 0.1, hw: dx / 2, hl: dz / 2 }; if (!there.some(o => meet(p, o))) spot = p; }
          if (!spot) { no = true; break; } free.push(spot); continue;
        }
        const s = h.stock[to]; if (s.at(-1)?.[0] === kind) s.at(-1)[1]++; else s.push([kind, 1]);
      }
      if (no || dry) h.stock = was; else if (moved) { this.changed(h); for (const p of free) this.items.put({ kind: p.kind, ...point(h, p.x, p.z), turn: h.turn }); } if (no) return { problem: 'Too much lies here, take some of it away first', box };
    }
    return { problem: null, box };
  }
  /** A spot of the output as if a pallet or crates stood on all of it. */
  plot(h, i) { const s = this.about(h, i), y = h.group.position.y + s.y; return s.lane ? [{ kind: 'pallet', ...point(h, s.x, s.z), y, turn: h.turn + Math.PI / 2 }] : [-0.25, 0.25].map(d => ({ kind: 'crate', ...point(h, s.x, s.z + d), y, turn: h.turn })); }
  /** Whether a thing would lie in one of those. */
  meets(it) { const all = this.rows(it); return reaches(it.kind) || isPart(it.kind) ? clash([it], all) : all.some(r => { const dx = it.x - r.x, dz = it.z - r.z, sin = Math.sin(-r.turn), cos = Math.cos(r.turn); return Math.abs(it.y - r.y) < 0.3 && Math.abs(dx * sin + dz * cos) < 1 && Math.abs(dx * cos - dz * sin) < (r.kind === 'log' ? 0.17 : 0.25); }); }
  put({ hall: h, store: i }, { kind }) { const s = h.stock[i]; if (s.at(-1)?.[0] === kind) s.at(-1)[1]++; else s.push([kind, 1]); this.changed(h); }
  take({ hall: h, store: i }) { const s = h.stock[i], r = s.at(-1); if (!--r[1]) s.pop(); this.changed(h); return r[0]; }
  /** Fills or empties the crate on top of a store. */
  turnTop({ hall, store }, kind) { this.take({ hall, store }); this.put({ hall, store }, { kind }); }
  changed(h) { this.heap(h); this.settle(); }
  /** The store that the middle of the view is on, tables and piles as high as they are, or -1. pos: where the player is, who has to be close to it. */
  sighted(h, camera, pos) {
    const { STORES, inHall, doors } = h.plan, p = own(h, pos); if (!inHall(p, h.plan.unit ? 1.6 : 0) && !doors?.some(([a, b]) => p.x > a && p.x < b)) return -1;
    const look = camera.getWorldDirection(new THREE.Vector3()), a = own(h, camera.position), b = own(h, { x: camera.position.x + look.x, z: camera.position.z + look.z }), from = [a.x, camera.position.y - h.group.position.y, a.z], way = [b.x - a.x, look.y, b.z - a.z];
    let best = -1, first = Infinity;
    STORES.forEach((s, i) => {
      if (outside(p, s.x - s.hw, s.x + s.hw, s.z - s.hl, s.z + s.hl) > (s.bay || s.spot ? 2.6 : 1.6)) return;
      let near = 0, far = Infinity; [[s.x - s.hw, s.x + s.hw], [0, s.y + this.high(h, i) + 0.05], [s.z - s.hl, s.z + s.hl]].forEach(([low, high], k) => {
        const d = Math.abs(way[k]) < 1e-6 ? 1e-6 : way[k], t = [(low - from[k]) / d, (high - from[k]) / d]; near = Math.max(near, Math.min(...t)); far = Math.min(far, Math.max(...t));
      });
      if (near <= far && near < first) { first = near; best = i; }
    });
    return best;
  }
  /** Where the held thing would lie when it is placed: on the store that is looked at, or the one at p, a point on the ground. { on: these, holder, it, at, problem }, or null when no store is there. */
  spot(kind, p, name, camera, pos, open = () => true) {
    for (const h of this.list) {
      if (!this.done(h)) continue; const { STORES, inHall } = h.plan, q = own(h, p); let i = this.sighted(h, camera, pos);
      if (i < 0 && inHall(q)) i = STORES.findIndex(s => Math.abs(q.x - s.x) <= s.hw && Math.abs(q.z - s.z) <= s.hl); if (i < 0 || h.plan.unit && !open([{ ...point(h, STORES[i].x, STORES[i].z), y: h.group.position.y + 0.3 }])) continue;
      if (h.plan.unit && STORES[i].tray && (isSnap(kind) || isRowed(kind) && this.ready(h).some(o => o.kind === 'pallet'))) continue;      // crates and pallets stand on the ground there, for the machine to fill
      if (STORES[i].feed) { if (!STORES[i].takes.includes(baseOf(kind)) || !h.stock[i].length && this.covered(h, i)) continue; i = this.into(h, i, kind); }      // all else stands on the ground there, and the machine takes from pallets and crates too
      const problem = this.refuses(h, i, kind, name), c = problem ? { x: STORES[i].x, y: STORES[i].y + this.high(h, i), z: STORES[i].z } : this.lies(h, i, kind, this.count(h, i, kind), 0);
      return { on: this, holder: { hall: h, store: i }, it: {}, at: { kind, ...point(h, c.x, c.z), y: h.group.position.y + c.y, turn: (isLong(kind) ? -h.turn : h.turn) + (flips(STORES[i], kind) ? Math.PI / 2 : 0) }, problem };
    }
    return null;
  }
  /** Where the n-th of a kind lies on a store, above what is below. */
  lies(h, i, kind, n, from) {
    const s = this.about(h, i), [a, b] = s.holds?.[baseOf(kind)] ?? [1, 1], [dx, dz] = STEP[baseOf(kind)], k = n % (a * b), up = Math.floor(n / (a * b)), u = (k % a - (a - 1) / 2) * dx, v = (Math.floor(k / a) - (b - 1) / 2) * dz + (reaches(kind) ? s.out : 0), flip = flips(s, kind);
    return { x: s.x + (flip ? v : u), y: s.y + from + up * highOf(kind), z: s.z + (flip ? u : v), flip };
  }
  /** All that stands on it of some kinds, as { kind, x, y, z } with where its foot is. */
  allOf(h, suits) {
    const out = []; h.stock.forEach((s, i) => { if (!s.some(([kind]) => suits(kind))) return; let from = 0; for (const [base, pile] of this.piles(h, i)) { pile.forEach((kind, k) => { if (!suits(kind)) return; const c = this.lies(h, i, base, k, from); out.push({ kind, ...point(h, c.x, c.z), y: h.group.position.y + c.y }); }); from += Math.ceil(pile.length / this.each(h, i, base)) * highOf(base); } });
    return out;
  }
  /** Makes the piece brighter that would be taken off a store next, or none. */
  mark(o) {
    const was = this.glow; if (was?.hall === o?.hall && was?.store === o?.store) return; this.glow = o ? { hall: o.hall, store: o.store } : null;
    for (const h of new Set([was?.hall, o?.hall])) if (h && this.list.includes(h)) this.heap(h);
  }
  /** Draws everything that lies in the hall. */
  heap(h) {
    const all = {}; h.stock.forEach((s, i) => { let from = 0; for (const [base, pile] of this.piles(h, i)) { pile.forEach((kind, k) => (all[kind] ??= []).push({ ...this.lies(h, i, base, k, from), glow: this.glow?.hall === h && this.glow.store === i && k + 1 === pile.length && base === baseOf(this.top(h, i)) })); from += Math.ceil(pile.length / this.each(h, i, base)) * highOf(base); } });
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), across = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), bigger = new THREE.Vector3(1.04, 1.04, 1.04), tint = new THREE.Color();
    for (const k in h.pools) h.pools[k].visible = false;
    for (const kind in all) {
      const list = all[kind]; let p = h.pools[kind];
      if (!p || p.instanceMatrix.count < list.length) { if (p) { h.group.remove(p); p.dispose(); } const o = handItem(kind); p = h.pools[kind] = new THREE.InstancedMesh(o.geometry, o.material, Math.ceil(list.length / 64) * 64 + 32); p.castShadow = p.receiveShadow = true; p.frustumCulled = false; h.group.add(p); p.setColorAt(0, new THREE.Color()); }
      layDown(kind, Math.PI / 2, e); across.setFromEuler(e); const low = layDown(kind, 0, e); q.setFromEuler(e); list.forEach((o, i) => { p.setMatrixAt(i, m.compose(v.set(o.x, o.y + low, o.z), o.flip ? across : q, o.glow ? bigger : one)); p.setColorAt(i, tint.setScalar(o.glow ? 1.9 : 1)); }); p.instanceColor.needsUpdate = true; p.count = list.length; p.visible = p.instanceMatrix.needsUpdate = true;
    }
  }

  /** The spots and trays close to a place in the world, for the forklift: { hall, store, name, takes, tray, stock, at }. at: where a pallet stands and how it is turned. */
  docks(p, far) {
    const out = [];
    for (const h of this.list) if (this.done(h) && h.plan.inHall(own(h, p), far)) h.plan.STORES.forEach((s, i) => {
      if (!s.bay && !s.tray) return;
      if (s.feed) { const half = h.plan.tables(0).length / (2 * h.plan.pad.hl); if (i % half) return; const at = { ...point(h, s.x, 0.5 - i / half), y: h.group.position.y + s.y, turn: h.turn + Math.PI / 2 }; if (Math.hypot(at.x - p.x, at.z - p.z) <= far) out.push({ hall: h, store: i, name: s.name, takes: s.takes, tray: false, feed: true, stock: h.stock.slice(i, i + half).flat(), at }); return; }      // two rows, or three for logs, are as wide as a pallet
      const across = s.lane || !s.spot && !s.tray && (!!s.flip || !s.out), d = s.tray && !s.spot ? 0 : s.out || Math.sign(s.col ?? 0) * 0.5, at = { ...point(h, s.x + (across ? d : 0), s.z + (across ? 0 : d)), y: h.group.position.y + s.y, turn: h.turn + (across ? Math.PI / 2 : 0) }; if (Math.hypot(at.x - p.x, at.z - p.z) > far) return;
      out.push({ hall: h, store: i, name: s.name, takes: s.takes, tray: !!s.tray, stock: h.stock[i], at });
    });
    return out;
  }

  // ---------- making parts ----------
  /** How many of a kind lie on the table of a machine. */
  has(h, k, kind) { return h.plan.tables(k).reduce((n, i) => n + this.count(h, i, kind), 0) + this.standing(h).reduce((n, o) => n + (o.kind === kind ? 1 : inCrate(o.kind)?.kind === kind ? inCrate(o.kind).n : 0), 0); }
  /** Loose things that stand on the input of a single machine, like a loaded pallet that the forklift brought or a crate. The machine takes from them too. items: set from outside. */
  standing(h, side = -2) { return h.plan.unit && this.items ? this.items.loose.filter(o => { if (Math.abs(o.x - h.x) > 4 || Math.abs(o.z - h.z) > 4) return false; const p = own(h, o), { z, hl } = h.plan.pad; return Math.abs(p.x - side) < 1.05 && Math.abs(p.z - z) < hl + 0.15 && o.y < 3; }) : []; }
  /** The crates and pallets that stand on its output, also a crate on a pallet. */
  ready(h) { return this.standing(h, 2).filter(o => isSnap(o.kind)); }
  /** Whether someone may put a kind of thing in a crate or on a pallet: those on the output of a machine are only for what it makes. */
  allows(o, kind) { return !this.list.some(h => h.plan.unit && Math.abs(o.x - h.x) < 4 && Math.abs(o.z - h.z) < 4 && !h.plan.machines[0].makes.includes(kind) && this.done(h) && this.ready(h).includes(o)); }
  /** Where something a machine made goes before anything lies on the ground: gives what puts it in a crate or, planks and beams, on a pallet, or null. A crate that has some of it already comes first, then the lowest one. */
  vessel(h, kind) {
    const all = this.ready(h); if (!all.length) return this.onto(h, kind); const fill = o => inCrate(o.kind)?.n ?? 0;
    const box = all.filter(o => packed(o.kind, kind)).sort((a, b) => fill(b) - fill(a) || a.y - b.y)[0]; if (box) return () => { box.kind = packed(box.kind, kind); this.items.stale = true; };
    if (baseOf(kind) === 'barrel') for (const p of all) if (p.kind === 'pallet') {      // the lowest free place on a pallet
      const near = this.items.loose.filter(o => o !== p && Math.abs(o.x - p.x) < 2.5 && Math.abs(o.z - p.z) < 2.5);
      for (const at of placesOn(kind, p)) { const it = { kind, ...at, y: p.y + highOf('pallet') }; if (!clash([it], near)) return () => this.items.put(it); }
    }
    if (kind === 'pallet') {      // on the lowest pile of empty pallets, once it would be stacked anyway
      const i = this.room(h, 0, kind), low = i === undefined ? Infinity : h.group.position.y + this.about(h, i).y + this.high(h, i), near = this.items.loose, [p] = all.filter(p => p.kind === kind && !near.some(o => o !== p && Math.abs(o.x - p.x) < 2.5 && Math.abs(o.z - p.z) < 2.5 && clash([{ ...p, y: p.y + highOf(kind) }], [o])) && !this.items.towers([{ ...p, y: p.y + highOf(kind) }], near, p.y)).sort((a, b) => a.y - b.y);
      if (p && p.y + highOf(kind) < low - 0.05 && p.y - h.group.position.y < highOf(kind) * 7) return () => this.items.put({ kind, x: p.x, z: p.z, y: p.y + highOf(kind), turn: p.turn });
    }
    let spot = null, layer = STACKS.crate; if (baseOf(kind) === 'crate') for (const p of all) if (p.kind === 'pallet') {      // side by side first: one layer on every pallet, then the next
      const near = this.items.loose.filter(o => o !== p && Math.abs(o.x - p.x) < 2.5 && Math.abs(o.z - p.z) < 2.5); if (this.items.towers([p], near, p.y)) continue;
      for (let n = 0; n < layer; n++) for (const at of placesOn(kind, p)) { if (n >= layer) break; const it = { kind, ...at, y: p.y + highOf('pallet') + n * highOf(kind) }; if (!clash([it], near) && (!n || borne(it, near) > 0.6) && !tooHigh([it], near)) { spot = it; layer = n; } }
    }
    if (spot) return layer && this.onto(h, kind) || (() => this.items.put(spot));
    if (isRowed(kind)) for (const p of all) if (p.kind === 'pallet') { const { it, problem } = stacked(kind, p, this.items.loose.filter(o => Math.abs(o.x - p.x) < 2.5 && Math.abs(o.z - p.z) < 2.5), p); if (!problem) return () => this.items.put(it); }
    return this.onto(h, kind);
  }
  /** With no room left beside them, crates go on the pallets that the machine made: gives what does that, or null. Those pallets stand there by themselves from then on, like ones that were put there. */
  onto(h, kind) {
    if (baseOf(kind) !== 'crate' || this.room(h, 0, kind) !== undefined) return null; const i = h.plan.machines[0].outs.find(i => h.stock[i].length && h.stock[i].every(r => r[0] === 'pallet')); if (i === undefined) return null;
    return () => {
      const n = this.count(h, i, 'pallet'), pile = Array.from({ length: n }, (_, k) => this.lies(h, i, 'pallet', k, 0)); h.stock[i] = []; this.changed(h);
      for (const p of pile) this.items.put({ kind: 'pallet', ...point(h, p.x, p.z), y: h.group.position.y + p.y, turn: h.turn + (p.flip ? Math.PI / 2 : 0) }); const put = this.vessel(h, kind); if (put) put(); else this.put({ hall: h, store: i }, { kind });
    };
  }
  /** Whether a loose thing stands on the input of a machine. */
  feeds(o) { return this.list.some(h => h.plan.unit && Math.abs(o.x - h.x) < 4 && Math.abs(o.z - h.z) < 4 && this.done(h) && this.standing(h).includes(o)); }
  /** Takes one thing for a machine: off its table, or else from what stands there, the highest first. */
  use(h, k, kind) {      // one with something on it comes last
    const store = h.plan.tables(k).find(i => this.count(h, i, kind)); if (store !== undefined) return this.take({ hall: h, store });
    const all = this.standing(h).filter(o => o.kind === kind || inCrate(o.kind)?.kind === kind && inCrate(o.kind).n), loaded = o => this.standing(h).some(a => a !== o && a.y > o.y + 0.02 && clash([{ ...a, y: o.y }], [o])); const [o] = all.sort((a, b) => loaded(a) - loaded(b) || b.y - a.y); if (!o) return; if (o.kind === kind) this.items.forget(o); else { o.kind = unpacked(o.kind); this.items.stale = true; }
  }
  /** Where a machine can put something it made, or undefined when there is no room. Pallets and crates go side by side before they are stacked. */
  room(h, k, kind) { const base = baseOf(kind), there = h.plan.unit ? this.ready(h) : [], { outs } = h.plan.machines[k], level = i => Math.floor(this.count(h, i, kind) / this.each(h, i, kind)); return (h.plan.unit && (base === 'pallet' || base === 'crate') ? [...outs].sort((a, b) => level(a) - level(b)) : outs).find(i => { const on = this.top(h, i); return h.plan.unit ? !(there.length && clash(there, this.plot(h, i))) && (!on || baseOf(on) === base) && this.count(h, i, kind) < this.most(h, i, kind) : this.high(h, i) + highOf(kind) <= FULL; }); }
  /** Whether it can put down something it made, in a crate, on a pallet or on the ground. */
  holds(h, k, kind, piped) { const r = h.plan.machines[k].recipes.find(r => r.makes === kind); if ((piped ?? this.pipes(h, k, r)) === 2 && r) return h.goods[r.tank] + BARREL <= OUTS[r.tank].most; return r?.back || r?.sip ? this.outlets(h, k, (piped ?? this.pipes(h, k, r)) ? { ...r, back: null } : r) >= r.count : this.room(h, k, kind) !== undefined || h.plan.unit && !!this.vessel(h, kind); }
  /** The places of its output that take a kind, those that have some of it already first. */
  ways(h, k, kind) { const base = baseOf(kind), there = this.ready(h); return h.plan.machines[k].outs.filter(i => { const on = this.top(h, i); return (!on || baseOf(on) === base) && this.count(h, i, kind) < this.most(h, i, kind) && !(there.length && clash(there, this.plot(h, i))); }).sort((a, b) => !this.top(h, a) - !this.top(h, b)); }
  /** How many things there is room for when a job makes a lot of them and gives something back too, or none without room for that. */
  outlets(h, k, r) {
    const back = !r.back || this.vessel(h, r.back) ? null : this.ways(h, k, r.back)[0]; if (back === undefined) return 0;
    return this.ready(h).reduce((n, o) => n + (packed(o.kind, r.makes) ? crateRoom(r.makes) - inCrate(o.kind).n : 0), 0) + this.ways(h, k, r.makes).reduce((n, i) => n + (i === back ? 0 : this.most(h, i, r.makes) - this.count(h, i, r.makes)), 0);
  }
  /** Puts down something it made. */
  release(h, k, kind) { const into = h.plan.unit && this.vessel(h, kind); if (into) into(); else this.put({ hall: h, store: (h.plan.machines[k].vat ? this.ways(h, k, kind)[0] : this.room(h, k, kind)) ?? h.plan.machines[k].tray }, { kind }); }
  /** Whether a refinery can make something out of what is in its tank: 1, or 2 when it runs into another tank, since there is no empty barrel for it. */
  pipes(h, k, r) { if (!h.plan.machines[k].tanks || h.crude < BARREL) return 0; if (!r.into || this.has(h, k, r.into) > 0) return 1; const { jobs, piped } = h.work[k], due = jobs.filter((j, i) => j === r.makes && piped[i] === 2).length; return h.goods[r.tank] + (due + 1) * BARREL <= OUTS[r.tank].most ? 2 : 0; }
  lacks(h, k, r) { const { tanks, vat } = h.plan.machines[k]; if (tanks) { if (this.pipes(h, k, r) || this.has(h, k, CRUDE)) return []; return h.crude >= BARREL ? [[r.into, 1]] : [[CRUDE, 1]]; } const out = Object.entries(r.from).filter(([kind, n]) => this.has(h, k, kind) < n); if (r.sip && h.crude < r.sip) out.push([barrelOf(vat, BARREL), 1]); return out; }
  /** Barrels on the input of a powder mill run empty into its tank by themselves. */
  drain(h) { const { vat, tanks } = h.plan.machines[0]; if (!vat || tanks || h.crude >= VAT.most) return; for (const o of this.standing(h)) { const { kind, n } = inBarrel(o.kind) ?? {}; if (kind !== vat || !n) continue; const m = Math.min(n, VAT.most - h.crude); this.pump(h, m); o.kind = barrelOf(vat, n - m); this.items.stale = true; if (h.crude >= VAT.most) return; } }
  /** Starts on a part, or puts it in line. What it takes comes off the table. */
  start(h, k, r) { const w = h.work[k], piped = this.pipes(h, k, r); w.piped[w.jobs.length] = piped; if (piped) { this.pump(h, -BARREL); if (r.into && piped === 1) this.use(h, k, r.into); } else for (const kind in r.from) for (let n = 0; n < r.from[kind]; n++) this.use(h, k, kind); if (r.sip) this.pump(h, -r.sip); h.work[k].jobs.push(h.work[k].last = r.makes); }
  /** Sets a machine that needs nobody going, with whatever lies there. It stays with one kind until none of that is left. */
  begin(h, k) {
    const { recipes } = h.plan.machines[k], w = h.work[k], r = [...recipes].sort((a, b) => (b.makes === w.now) - (a.makes === w.now)).find(r => !this.lacks(h, k, r).length && !this.dark(h, r.makes) && this.holds(h, k, r.makes));
    if (r) { const { last } = w; this.start(h, k, r); w.now = r.makes; w.last = last; }      // last: what a worker was told to make there
  }
  timeOf(h, k) { return h.plan.machines[k].time ?? TIME; }
  wait(h, k) { return Math.ceil(this.timeOf(h, k) - h.work[k].t); }
  /** Whether a finished part has room on the tray. */
  fits(h, k) { const kind = h.work[k].jobs[0]; return !kind || this.holds(h, k, kind, h.work[k].piped[0] ?? 0); }
  /** How many things one job of a machine makes. */
  /** A machine with a batch makes that many pieces from one coal. heat: for how many more the last one is enough. */
  countOf(h, k, kind) { return h.plan.machines[k].recipes.find(r => r.makes === kind)?.count ?? 1; }
  /** Why a single machine can't work for lack of power, or null. Each thing that it makes takes one coal of a generator, which is burned when the machine begins with it. The machines in the big halls of older games work without. power: set from outside, see power.js. kind: what it would make, or else what it is on. */
  dark(h, kind = h.work[0].jobs[0]) { return h.plan.unit && this.power ? this.power.lacks(h, h.work[0].heat || h.work[0].jobs.length && h.work[0].paid ? 0 : this.countOf(h, 0, kind)) : null; }
  busy(h) { return h.work.some(w => w.jobs.length); }
  update(dt, pos, far) {
    if (this.shown && (this.shown.left -= dt) <= 0) this.hide();
    for (const h of this.list) {
      h.group.visible = Math.hypot(h.x - pos.x, h.z - pos.z) < far + 16; if (!this.done(h)) continue; if (h.crude !== undefined && (h.pour = (h.pour ?? 0) - dt) <= 0) { h.pour = 0.5; this.drain(h); }
      h.work.forEach((w, k) => {
        if (h.plan.machines[k].auto && !w.jobs.length && (w.look = (w.look ?? 0) - dt) <= 0) { w.look = 0.5; this.begin(h, k); }
        if (!w.jobs.length) w.ask = 0; else if ((w.ask = (w.ask ?? 0) - dt) <= 0) { w.ask = 0.25; w.free = this.fits(h, k); }      // not every frame, since it looks at what stands around
        const lit = w.jobs.length > 0 && w.free && !this.dark(h), on = lit; if (lit && h.plan.unit && this.power) { if (!w.paid) { if (w.heat > 0) w.heat--; else { this.power.burn(h, this.countOf(h, k, w.jobs[0])); w.heat = (h.plan.machines[k].batch ?? 1) - 1; } w.paid = true; } this.power.use(h); }
        w.size += ((on ? 1 : 0) - w.size) * (1 - Math.exp(-2.5 * dt)); w.spin += dt * w.size * (this.calm ? 1.5 : 7);
        if (on && (w.t += dt) >= this.timeOf(h, k) && (w.free = this.fits(h, k))) { w.ask = 0; const { recipes } = h.plan.machines[k], kind = w.jobs.shift(), piped = w.piped.shift(); w.t = w.look = 0; w.paid = false; const { count = 1, back, tank } = recipes.find(r => r.makes === kind); if (back && !piped) this.release(h, k, back); if (piped === 2) this.stash(h, tank, BARREL); else for (let n = count; n > 0; n--) this.release(h, k, kind); }
        if (h.group.visible && w.size > 0.01) h.plan.MOVES[k].go(h.moves[k], w.size * (0.5 - 0.5 * Math.cos(w.spin * 0.8)), w.spin);
      });
    }
    setSites(this.list.map(h => [Math.hypot(h.x - pos.x, h.z - pos.z), h]).sort((a, b) => a[0] - b[0]).map(o => o[1]));
  }
  /** Makes a wall or the roof see-through while it is between the camera and the player. */
  clear(eye, to) {
    for (const h of this.list) {
      const { SPACE } = h.plan, now = new Set(), a = own(h, eye), b = own(h, to), y = h.group.position.y;
      if (Math.hypot(eye.x - to.x, eye.z - to.z) > 0.05 && Math.hypot(a.x, a.z) < 40) for (const g in SPACE) {
        const [x0, x1, z0, z1, y0, y1] = SPACE[g], from = [a.x, eye.y - y, a.z], d = [b.x - a.x, to.y - eye.y, b.z - a.z], lo = [x0, y0, z0], hi = [x1, y1, z1]; let t0 = 0, t1 = 0.97;
        for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-6) { if (from[i] < lo[i] || from[i] > hi[i]) t1 = -1; continue; } const u = (lo[i] - from[i]) / d[i], v = (hi[i] - from[i]) / d[i]; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
        if (t0 <= t1) now.add(g);
      }
      if (now.size === h.sheer.size && [...now].every(g => h.sheer.has(g))) continue; h.sheer = now;
      for (const g in SPACE) if (h.walls[g]) h.walls[g].material = now.has(g) ? SHEER : SOLID; if (h.glass) h.glass.visible = !now.has('roof');
    }
  }
  save() { return this.list.map(({ plan, set, x, z, turn, log, plank, stone, iron, stock, work, crude, goods }) => ({ ...(crude && { crude }), ...(goods && { outs: PLACED }), ...(goods?.some(Boolean) && { goods: [...goods] }), ...(plan !== OLD && { open: true }), ...(plan === WOODEN && { kind: 'wood' }), ...(plan.unit && { unit: plan.unit }), ...(plan.unit && { lanes: true, rows: plan.tables().length }), ...(plan.pairs && { pairs: true }), ...(set && { set }), x, z, turn, log, plank, stone, iron, stock: Object.fromEntries(stock.map((s, i) => [i, s]).filter(s => s[1].length)), work: work.map(({ jobs, t, last, paid, piped, heat }) => ({ jobs, t, last, ...(paid && { paid }), ...(heat && { heat }), ...(piped.some(Boolean) && { piped: jobs.map((_, i) => piped[i] ?? 0) }) })) })); }
}
