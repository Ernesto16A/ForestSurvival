// The oil pump: 6 by 6 metres on stone foundations. Along one side a pump nods up and down over a well, beside it the oil collects in a
// tank, and at the end barrels stand on the ground or on pallets, where a pipe on a mast fills one after the other. It needs
// electricity like the machines: every barrel's worth of oil takes one coal. The tank has a tap for a hose (hoses.js).
// Building it, its wires and the coal are in power.js, where it is one of the KINDS. Seen from above before turning, the pump is along -z with the well at -x, the tank is at +z and the barrels are at +x.
import * as THREE from 'three';
import { BARREL, barrelOf, highOf, inBarrel, LITRES } from './items.js';
import { bar, box, CREAM, drum, knob, KNOB, merge, SOLID } from './shapes.js';

/** What it is built from, and the middles of its foundations. */
export const PUMP = { beam: 4, steel: 6, iron: 10, wire: 4 }, TILES = [-2, 0, 2].flatMap(x => [-2, 0, 2].map(z => [x, z]));
/** Half its size. TANK: how much fits in the tank, in tens of litres. RISE: seconds for ten litres to come up. POUR: seconds for ten litres into a barrel. */
export const HALF = [3, 3], TANK = 10 * BARREL, RISE = 9, POUR = 0.4;
/** Where the barrels stand: from and to, along it and across it. */
const YARD = [1, 3, -2, 2];
/** Where the pump is that brings up the oil: its shapes and places are given from there. */
const JACK = [2, -2.2];
const TEAL = '#2c7486', STEEL = '#565f66', DARK = '#3b4247', PALE = '#8b979d', RED = '#b8432c', COPPER = '#c46a3c', OIL = '#17130f', LEAF = '#8fa58c', SAND = '#b5ab98';
const HUB = [-3.2, 2.15], NEAR = 1.4, FAR = 1.5, CRANK = [-1.82, 0.88], PIN = 0.34, LINK = 1.3;      // HUB: what the beam rocks on. NEAR, FAR: how long it is to the crank and to the well. PIN: how far from its middle the crank holds the link
const VAT = [-1.4, 1.12, 1], WALLS = 0.62, FOOT = 0.14, MAST = 0.2, HIGH = 2.62, REST = 1.6, POST = 2.95;      // VAT: the middle of the tank along the pump, how wide it is, and its middle across. WALLS: how high one of its three rings is. MAST, HIGH: where the pipe over the barrels turns. REST: how far it reaches when there is nothing to fill. POST: how high the wires are, so that they pass over the tank
const nose = (() => { const s = new THREE.Shape([[0.12, 0.42], [-0.1, 0.3], [-0.17, 0], [-0.13, -0.32], [-0.02, -0.56], [0.12, -0.3]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false }); g.translate(-FAR + 0.12, 0, -0.12); return g; })();
/** What moves, each around its own middle. */
const BEAM = [[box(NEAR + FAR - 0.1, 0.2, 0.14, (NEAR - FAR) / 2 + 0.02, 0, 0), TEAL], [box(0.5, 0.21, 0.15, -0.62, 0, 0), CREAM], [nose, RED], [box(0.12, 0.12, 0.72, NEAR, 0, 0), DARK], [drum(0.1, 0.34, 0, 0, 0, 10, 'z'), DARK]];
const TURNS = [...[-0.31, 0.31].flatMap(z => [[box(0.98, 0.14, 0.05, -0.12, 0, z), STEEL], [box(0.36, 0.44, 0.1, -0.5, 0, z + Math.sign(z) * 0.005), RED]]), [drum(0.07, 0.74, 0, 0, 0, 8, 'z'), DARK], ...[-0.36, 0.36].map(z => [drum(0.045, 0.09, PIN, 0, z, 8, 'z'), DARK])];
const LINKS = [-0.37, 0.37].map(z => [box(0.06, LINK, 0.05, 0, LINK / 2, z), PALE]), ROD = [[drum(0.028, 1.15, -4.7, 1.24, 0, 6), PALE], [drum(0.05, 0.07, -4.7, 1.72, 0, 6), DARK]];
/** Where the beam and the link are when the crank is turned by an angle. */
function pose(angle) {
  const px = CRANK[0] + Math.cos(angle) * PIN, py = CRANK[1] + Math.sin(angle) * PIN; let a = 0;
  for (let i = 0; i < 4; i++) { const ex = HUB[0] + Math.cos(a) * NEAR; a = Math.asin(Math.max(-0.6, Math.min(0.6, (py + Math.sqrt(Math.max(0.1, LINK * LINK - (ex - px) ** 2)) - HUB[1]) / NEAR))); }
  return { a, px, py, lean: Math.atan2(-(HUB[0] + Math.cos(a) * NEAR - px), HUB[1] + Math.sin(a) * NEAR - py), rod: -Math.sin(a) * FAR };
}
const START = pose(0.6), put = (parts, angle, x, y) => parts.map(([g, c]) => [g.clone().rotateZ(angle).translate(x, y, 0), c]);
/** Moves the shapes of pieces to where the pump is. */
const aside = pieces => pieces.map(p => Object.assign(p.map(([g, c]) => [g.clone().translate(JACK[0], 0, JACK[1]), c]), p.moves && { moves: true }));
const moving = parts => Object.assign(parts, { moves: true });
const vat = i => { const y = FOOT + WALLS * (i + 0.5), [x, r, z] = VAT; return [[drum(r, WALLS, x, y, z, 18), i === 1 ? CREAM : TEAL], [drum(r + 0.025, 0.05, x, FOOT + WALLS * (i + 1) - 0.02, z, 18), STEEL]]; };
/** The pipe from the tank to the mast. */
const across = (() => { const dx = MAST - VAT[0], d = Math.hypot(dx, VAT[2]), long = d - VAT[1] + 0.1, g = drum(0.055, long, d - long / 2, 0, 0, 8, 'x'); g.rotateY(Math.atan2(VAT[2], dx)); g.translate(VAT[0], 1.72, VAT[2]); return g; })();
/** For every material the shapes that each piece of it adds, as in power.js. moves: replaced by moving ones once all is there. */
export const PUMP_PIECES = {
  beam: aside([
    ...[-0.46, 0.46].map(z => [[box(3.5, 0.15, 0.13, -2.75, 0.075, z), DARK]]),
    ...[-1, 1].map(s => [[bar([HUB[0] + s * 0.62, 0.15, -0.46], [HUB[0] + s * 0.07, HUB[1] - 0.05, -0.13], 0.1), TEAL], [bar([HUB[0] + s * 0.62, 0.15, 0.46], [HUB[0] + s * 0.07, HUB[1] - 0.05, 0.13], 0.1), TEAL], [box(0.08, 0.08, 0.72, HUB[0] + s * 0.36, 1.05, 0), STEEL]]),
  ]),
  steel: [
    [[drum(VAT[1] + 0.08, FOOT, VAT[0], FOOT / 2, VAT[2], 18), PALE]], vat(0), vat(1), vat(2),
    [[drum(VAT[1], 0.26, VAT[0], FOOT + WALLS * 3 + 0.135, VAT[2], 18, 'y', 0.24), STEEL], [drum(0.22, 0.1, VAT[0], FOOT + WALLS * 3 + 0.29, VAT[2], 12), RED]],
    [[drum(0.075, HIGH, MAST, HIGH / 2, 0, 10), STEEL], [drum(0.15, 0.06, MAST, 0.03, 0, 10), DARK], [across, STEEL], [drum(0.11, 0.12, MAST, HIGH, 0, 10), DARK]],
  ],
  iron: [
    ...aside([[[drum(0.16, 0.16, -4.7, 0.08, 0, 10), DARK], [drum(0.1, 0.62, -4.7, 0.39, 0, 10), STEEL], [drum(0.15, 0.06, -4.7, 0.68, 0, 10), RED]],
    // The pipe to the tank lies on the floor, so that the player can step over it.
    [[drum(0.055, 0.34, -4.7, 0.36, 0.2, 8, 'z'), STEEL], [drum(0.055, 0.34, -4.7, 0.22, 0.37, 8), STEEL], [drum(0.055, 2.3, -4.7, 0.055, 1.47, 8, 'z'), STEEL], [drum(0.055, 0.42, -4.54, 0.055, 2.6, 8, 'x'), STEEL], ...[1, 1.9].map(z => [box(0.2, 0.05, 0.08, -4.7, 0.025, z), DARK])],
    [[box(0.62, 0.62, 0.36, CRANK[0], 0.46, 0), STEEL], [box(0.4, 0.2, 0.3, CRANK[0], 0.86, 0), STEEL]],
    [[drum(0.2, 0.5, -1.22, 0.36, 0, 12, 'x'), TEAL], [box(0.42, 0.06, 0.4, -1.22, 0.13, 0), DARK], ...[-1.36, -1.22, -1.08].map(x => [drum(0.215, 0.035, x, 0.36, 0, 12, 'x'), DARK])],
    moving(put(BEAM, START.a, ...HUB)), moving(put(TURNS, 0.6, ...CRANK)), moving(put(LINKS, START.lean, START.px, START.py)), moving(put(ROD, 0, 0, START.rod))]),
    // The tap, on both sides of the tank: a short pipe, a red wheel, and a coupling for a hose.
    [1, -1].flatMap(s => { const z = d => VAT[2] + s * (VAT[1] + d); return [[drum(0.07, 0.34, VAT[0], 0.72, z(0.12), 10, 'z'), STEEL], [box(0.2, 0.2, 0.16, VAT[0], 0.72, z(0.24)), DARK], [drum(0.03, 0.16, VAT[0], 0.88, z(0.24), 8), PALE], [drum(0.13, 0.035, VAT[0], 0.96, z(0.24), 10), RED], [drum(0.085, 0.12, VAT[0], 0.72, z(0.37), 10, 'z'), COPPER], [drum(0.06, 0.125, VAT[0], 0.72, z(0.372), 10, 'z'), OIL]]; }),
    moving([[drum(0.05, REST, MAST + REST / 2, HIGH, 0, 8, 'x'), TEAL], [drum(0.05, 0.3, MAST + REST, HIGH - 0.15, 0, 8), COPPER]]),
  ],
  wire: aside([0, 1, 2, 3].map(i => i < 3 ? [[drum(0.222, 0.05, -1.29 + i * 0.14, 0.36, 0, 12, 'x'), COPPER]] : [[box(0.07, POST - 0.125, 0.07, -1.22, POST / 2 + 0.0625, 0.62), STEEL], [box(0.09, 0.06, 0.5, -1.22, 0.16, 0.42), DARK], ...knob(-1.22, POST, 0.62)])),
};
/** Where its wires go to. */
export const PLUG = [JACK[0] - 1.22, POST + KNOB, JACK[1] + 0.62];
/** Where a hose goes to: along it, how high, the middle of the tank across it, and how far from that on both sides. */
export const TAP = [VAT[0], 0.72, VAT[2], VAT[1] + 0.43];
const flat = n => new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n }), sheet = (x0, x1, z0, z1, y) => { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g; };
const TINT = merge([[sheet(...YARD, 0.034), LEAF], [sheet(-3, 1, -3, -1.4, 0.034), SAND]]), LINES = merge([-2, -1, 0, 1, 2].map(z => [sheet(YARD[0], YARD[1], z - 0.03, z + 0.03, 0.039), CREAM]).concat([[sheet(YARD[0], YARD[0] + 0.06, -2, 2, 0.041), CREAM], [sheet(YARD[1] - 0.06, YARD[1], -2, 2, 0.041), CREAM]])), PAINT = flat(3), PALER = flat(4);
const SLOT = merge([1, -1].flatMap(s => [[box(0.2, 1.5, 0.05, VAT[0] - 0.42, FOOT + 0.95, VAT[2] + s * (VAT[1] - 0.05)), CREAM], [box(0.24, 0.05, 0.07, VAT[0] - 0.42, FOOT + 0.175, VAT[2] + s * (VAT[1] - 0.05)), DARK], [box(0.24, 0.05, 0.07, VAT[0] - 0.42, FOOT + 1.725, VAT[2] + s * (VAT[1] - 0.05)), DARK]]));
const LEVEL = merge([1, -1].map(s => [box(0.12, 1, 0.07, VAT[0] - 0.42, 0.5, VAT[2] + s * (VAT[1] - 0.05)), OIL])), PIPE = merge([[drum(0.05, 1, 0.5, 0, 0, 8, 'x'), TEAL]]), SPOUT = merge([[drum(0.065, 0.12, 0, 0, 0, 8), DARK], [drum(0.05, 0.3, 0, -0.15, 0, 8), COPPER]]), STREAM = merge([[drum(0.022, 1, 0, -0.5, 0, 6), OIL]]);
const parts = [BEAM, TURNS, LINKS, ROD].map(merge);

/** What stands in the way of the player: { x, z, r }, before turning. */
export const PUMP_SOLID = [...[[-4.7, 0, 0.24], ...[-4, -3.4, -2.8, -2.2, -1.6, -1.1].map(x => [x, 0, 0.55]), [-1.22, 0.62, 0.08]].map(([x, z, r]) => [x + JACK[0], z + JACK[1], r]), [VAT[0], VAT[2], VAT[1] + 0.05], [MAST, 0, 0.1]];
/** Where it can be looked at. */
export const PUMP_POINTS = [...[0.5, 1.2].flatMap(y => [-0.8, 0, 0.8].flatMap(x => [-0.8, 0, 0.8].map(z => [VAT[0] + x, y, VAT[2] + z]))), ...[0.5, 1.1, 1.8].flatMap(y => [-3.6, -2.8, -2, -1.2].map(x => [x + JACK[0], y, JACK[1]])), [-4.7 + JACK[0], 0.6, JACK[1]]];
/** How far a place is from what can be used, before turning: the pump and the tank. */
export const toPump = p => Math.min(...[[-2.9, 1.1, JACK[1], 0.5], [VAT[0] - 1, VAT[0] + 1, VAT[2], 0.9]].map(([x0, x1, z, d]) => Math.hypot(Math.max(0, x0 - p.x, p.x - x1), Math.max(0, Math.abs(p.z - z) - d))));
export const inYard = (p, more = 0) => p.x > YARD[0] - more && p.x < YARD[1] + more && p.z > YARD[2] - more && p.z < YARD[3] + more;

/** Adds what moves to a finished one. */
export function dressPump(o) {
  const mesh = (g, m = SOLID) => { const it = new THREE.Mesh(g, m); it.castShadow = m === SOLID; it.receiveShadow = true; return it; };
  o.rig = { beam: mesh(parts[0]), crank: mesh(parts[1]), link: mesh(parts[2]), rod: mesh(parts[3]), level: mesh(LEVEL), jack: new THREE.Group(), boom: new THREE.Group(), pipe: mesh(PIPE), spout: mesh(SPOUT), stream: mesh(STREAM), reach: REST, angle: 0 };
  const { beam, crank, boom, pipe, spout, stream, level, jack, link, rod } = o.rig; jack.position.set(JACK[0], 0, JACK[1]); jack.add(beam, crank, link, rod); beam.position.set(...HUB, 0); crank.position.set(...CRANK, 0); boom.position.set(MAST, HIGH, 0); boom.add(pipe, spout, stream); level.position.y = FOOT + 0.2; stream.visible = false;
  o.group.add(jack, level, boom, mesh(SLOT), mesh(TINT, PAINT), mesh(LINES, PALER)); move(o);
}
function move({ rig, spin, oil }) {
  const { a, px, py, lean, rod } = pose(spin + 0.6); rig.beam.rotation.z = a; rig.crank.rotation.z = spin + 0.6; rig.link.position.set(px, py, 0); rig.link.rotation.z = lean; rig.rod.position.y = rod;
  rig.level.visible = oil > 0; rig.level.scale.y = Math.max(0.001, 1.5 * oil / TANK); rig.boom.rotation.y = rig.angle; rig.pipe.scale.x = rig.reach; rig.spout.position.x = rig.stream.position.x = rig.reach;
}
/** The barrel that is filled next: one that was begun, else the highest, else the closest to the tank. o: the pump. own: gives where a place is from it. */
function chosen(o, items, own) {
  let best = null, least = Infinity;
  for (const it of items.loose) {
    if (Math.abs(it.x - o.x) > 6 || Math.abs(it.z - o.z) > 6) continue; const c = inBarrel(it.kind); if (!c || c.n >= BARREL || c.n && c.kind !== 'oil' || it.y > o.group.position.y + HIGH - 1) continue;
    const p = own(o, it); if (!inYard(p, 0.05)) continue; const cost = (it === o.filling ? -20 : 0) - (c.n ? 10 : 0) - it.y * 3 + p.x * 0.3 + Math.abs(p.z) * 0.1; if (cost < least) { least = cost; best = { it, p }; }
  }
  return best;
}
/** Lets one work. calm: with less movement. */
export function runPump(o, dt, power, calm) {
  const { items } = power, { rig } = o, soft = 1 - Math.exp(-4 * dt);
  // Oil comes up as long as there is room for it. A coal is burned for as much as fits in a barrel.
  const dark = o.paid <= 0 ? power.lacks(o) : null; o.works = o.oil < TANK && !dark; o.size += ((o.works ? 1 : 0) - o.size) * soft;
  if (o.works) { if (o.paid <= 0) { power.burn(o, 1); o.paid = BARREL; } power.use(o); o.rise += dt; while (o.rise >= RISE && o.paid > 0 && o.oil < TANK) { o.rise -= RISE; o.paid--; o.oil++; } o.rise = Math.min(o.rise, RISE); }
  // The pipe swings over a barrel, then the oil runs.
  if ((o.look -= dt) <= 0 || o.filling && !items.loose.includes(o.filling)) { o.look = 0.4; o.barrels = 0; const next = o.oil > 0 || o.filling ? chosen(o, items, power.own) : null; o.filling = next?.it ?? null; o.aim = next?.p ?? null; }
  const to = o.aim, angle = to ? Math.atan2(-to.z, to.x - MAST) : 0, reach = to ? Math.hypot(to.x - MAST, to.z) : REST; rig.angle += (angle - rig.angle) * soft; rig.reach += (reach - rig.reach) * soft;
  const there = !!to && Math.abs(angle - rig.angle) * reach < 0.05 && Math.abs(reach - rig.reach) < 0.05; o.pours = there && o.oil > 0;
  if (o.pours) { o.pour += dt; while (o.pour >= POUR && o.oil > 0 && o.filling) { o.pour -= POUR; const { it } = { it: o.filling }, n = inBarrel(it.kind).n + 1; it.kind = barrelOf('oil', n); items.stale = true; o.oil--; if (n === BARREL) { o.filling = o.aim = null; o.look = 0.25; } } }
  rig.stream.visible = o.pours && !!o.filling; if (rig.stream.visible) { const down = o.filling.y - o.group.position.y + highOf('barrel') * 0.6; rig.stream.position.y = -0.3; rig.stream.scale.y = Math.max(0.1, HIGH - 0.3 - down); }
  o.spin += dt * o.size * (calm ? 0.6 : 1.7); if (o.group.visible) move(o);
}
/** What it says when someone looks at it. */
export function pumpText(o, power) {
  const dark = o.paid <= 0 ? power.lacks(o) : null, much = `${(o.oil * LITRES).toLocaleString('en-US')} of ${(TANK * LITRES).toLocaleString('en-US')} L of crude oil`;
  return `Oil pump: ${o.oil >= TANK ? 'the tank is full' : much}. ${dark && o.oil < TANK ? `No power, ${dark}` : o.filling ? 'It fills a barrel' : 'Put empty barrels where the pipe is'}`;
}
/** What it looks like on the map, in metres: the pump, the tank and the place for barrels. */
export function drawPump(g) { g.fillStyle = '#cdb98a'; g.fillRect(YARD[0], YARD[2], YARD[1] - YARD[0], YARD[3] - YARD[2]); g.fillStyle = TEAL; g.fillRect(-2.9, JACK[1] - 0.5, 4, 1); g.beginPath(); g.arc(VAT[0], VAT[2], VAT[1], 0, 7); g.fill(); g.fillStyle = CREAM; g.beginPath(); g.arc(VAT[0], VAT[2], 0.45, 0, 7); g.fill(); }
