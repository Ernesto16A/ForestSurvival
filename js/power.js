// Electricity: generators that burn coal or fuel, wooden poles, and what hangs between them and the machines. Whoever holds wire or cable clicks on
// two of them, one after the other, and it hangs between them. Only cables go on poles. Machines only work while wires lead to a generator with coal, and each
// thing that they make burns one coal. The clicking itself is in main.js.
import * as THREE from 'three';
import { TALL, groundAt, obstaclesNear, setPlaced } from './world.js';
import { BLOCKED, GHOST } from './fires.js';
import { barrelOf, handItem, inBarrel, inCrate, LITRES, unpacked } from './items.js';
import { box, CREAM, drum, KNOB, knob, merge, SOLID } from './shapes.js';
import { founded, layBases, noBase } from './silos.js';
import { dressLamp, LAMP, LAMP_PIECES, Lamps } from './lamps.js';
import { covered, DEPOT, dressStation, dropStation, partAt, runStation, spoutAt, STATION, STATION_HALF, STATION_PIECES, STATION_PLUG, STATION_POINTS, STATION_SOLID, STATION_TILES, stationText, tapOf, toStation } from './station.js';
import { dressPump, HALF, PLUG, PUMP, PUMP_PIECES, PUMP_POINTS, PUMP_SOLID, pumpText, runPump, TILES, toPump } from './oil.js';

/** What makes or carries electricity. cost: what it is built from. burns, most: what a generator runs on, and how much of that it holds: another kind of generator only needs an entry here and its shapes in PIECES. each: how much of that one made thing takes, 1 if left out. liquid: it is poured in from a barrel or a canister, and counted in litres. base: it stands on a stone foundation. tiles: the middles of its foundations, when there are more. post: it carries cables, on two knobs. light: it shines at night, see lamps.js. big: how one that covers several foundations is made. serves: it fills vehicles, see station.js. pumps: it brings up oil, see oil.js, and uses electricity like a machine. */
export const KINDS = {
  generator: { name: 'Generator', cost: { iron: 8, wire: 6, plank: 4 }, burns: 'coal', most: 24, base: true },
  fuelgen: { name: 'Fuel generator', cost: { engine: 1, tank: 1, wire: 6, plank: 4 }, burns: 'fuel', most: 200, each: 10, liquid: true, base: true },
  pole: { name: 'Power pole', cost: { log: 1 }, post: true },
  lamp: { name: 'Light pole', cost: LAMP, post: true, light: true },
  pump: { name: 'Oil pump', cost: PUMP, base: true, tiles: TILES, pumps: true, big: { half: HALF, solid: PUMP_SOLID, points: PUMP_POINTS, to: toPump, plug: PLUG, room: 'Keep the space around the oil pump free' } },
  station: { name: 'Gas station', cost: STATION, most: DEPOT, base: true, tiles: STATION_TILES, serves: true, light: true, at: [0, 4.3, 3.2], strong: 1.7, big: { half: STATION_HALF, solid: STATION_SOLID, points: STATION_POINTS, to: toStation, plug: STATION_PLUG, room: 'Keep the lanes of the gas station free' } },
};
/** How long a wire can be, in metres, and how far down it hangs. */
export const REACH = 10; const ARM = 3.2, SAG = 0.045, RINGS = 12, THIN = 0.017, THICK = 0.027, WORDS = { iron: 'iron bars', wire: 'copper wires', plank: 'planks', log: 'log', beam: 'frame beam', glass: 'glass', steel: 'steel bars', engine: 'small engine', tank: 'medium fuel tank', hose: 'hoses', screen: 'screens' }, EVERY = 0.4;      // ARM: how far away a wire can be cut, seen from above. EVERY: how often it is looked at what changed, in seconds
const WOOD = '#7a573a', PALE = '#8f6a47', TEAL = '#2c7486', STEEL = '#565f66', DARK = '#3b4247', COPPER = '#c46a3c', RED = '#b8432c', BOARD = '#c99a5f', YELLOW = '#c98f2c';
const WIRE = new THREE.MeshLambertMaterial({ color: '#b5602f' }), CABLE = new THREE.MeshLambertMaterial({ color: '#33343b' }), GOOD = new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), BAD = new THREE.MeshBasicMaterial({ color: '#ff5a48' });
/** What someone hears who comes to a pole with wire. */
export const ONLY = 'Only cables go on poles. Make them from copper wire and rubber';
/** What each kind is made of: for every material, the shapes that each piece of it adds. */
const PIECES = {
  generator: {
    plank: [-0.45, -0.15, 0.15, 0.45].map((z, i) => [[box(1.8, 0.1, 0.285, 0, 0.05, z), i & 1 ? BOARD : '#b98a58']]),
    iron: [
      [[box(1, 0.3, 0.72, -0.34, 0.25, 0), DARK]],
      [[drum(0.37, 1, -0.34, 0.73, 0, 14, 'x'), TEAL]],
      [[drum(0.31, 0.08, -0.87, 0.73, 0, 14, 'x'), DARK], [box(0.03, 0.2, 0.26, -0.92, 0.68, 0), RED]],
      [[drum(0.1, 1, -0.7, 1.52, 0, 10), DARK]],
      [[drum(0.135, 0.09, -0.7, 2, 0, 10), CREAM]],
      [...[-1, 1].flatMap(s => [[box(0.6, 0.3, 0.04, -0.18, 1.2, s * 0.24), STEEL], [box(0.04, 0.3, 0.44, -0.18 + s * 0.28, 1.2, 0), STEEL]]), [box(0.52, 0.04, 0.44, -0.18, 1.08, 0), DARK]],
      [[box(0.5, 0.28, 0.5, 0.5, 0.24, 0), STEEL], [drum(0.25, 0.56, 0.48, 0.6, 0, 12, 'x'), STEEL]],
      [[box(0.09, 0.85, 0.09, 0.5, 1.22, 0), STEEL], ...knob(0.5, 1.645, 0)],
    ],
    wire: [0, 1, 2, 3, 4, 5].map(i => [[drum(0.272, 0.04, 0.31 + i * 0.068, 0.6, 0, 12, 'x'), i & 1 ? COPPER : '#d47a49']]),
  },
  pole: { log: [[[drum(0.103, 3.55, 0, 1.425, 0, 8, 'y', 0.075), WOOD], [box(1, 0.09, 0.1, 0, 2.98, 0.1), PALE], [drum(0.076, 0.03, 0, 3.21, 0, 8), PALE], ...[-0.42, 0.42].flatMap(x => knob(x, 3.02, 0.1))]] },
};
// The one for fuel: an engine with its tank on top, and the same coils and wheel.
PIECES.fuelgen = {
  plank: PIECES.generator.plank, wire: PIECES.generator.wire,
  engine: [[[box(1, 0.2, 0.62, -0.34, 0.2, 0), DARK], [box(0.92, 0.44, 0.5, -0.34, 0.52, 0), YELLOW], [box(0.86, 0.12, 0.36, -0.34, 0.8, 0), STEEL], ...[-0.62, -0.42, -0.22, -0.02].flatMap(x => [1, -1].map(s => [box(0.1, 0.24, 0.05, x, 0.56, s * 0.265), DARK])), [box(0.06, 0.56, 0.56, -0.86, 0.5, 0), STEEL], [box(0.03, 0.42, 0.42, -0.9, 0.5, 0), DARK],
    [drum(0.055, 1.1, -0.72, 1.36, 0, 10), DARK], [drum(0.09, 0.42, -0.72, 1.5, 0, 10), STEEL], [box(0.5, 0.28, 0.5, 0.5, 0.24, 0), STEEL], [drum(0.25, 0.56, 0.48, 0.6, 0, 12, 'x'), STEEL], [box(0.09, 0.85, 0.09, 0.5, 1.22, 0), STEEL], ...knob(0.5, 1.645, 0)]],
  tank: [[...[-0.4, 0.12].map(x => [box(0.06, 0.2, 0.36, x, 0.94, 0), DARK]), [drum(0.24, 0.8, -0.14, 1.22, 0, 14, 'x'), RED], ...[-0.42, 0.14].map(x => [drum(0.25, 0.05, x, 1.22, 0, 14, 'x'), DARK]), [drum(0.06, 0.08, -0.3, 1.48, 0, 10), CREAM], ...[1, -1].map(s => [box(0.12, 0.34, 0.03, -0.12, 1.22, s * 0.245), DARK])]],
};
const LEVEL = merge([1, -1].map(s => [box(0.07, 0.28, 0.02, 0, 0.14, s * 0.256), '#e2a72e']));      // how much fuel is in it, seen in the glass of its tank
PIECES.pump = PUMP_PIECES; PIECES.station = STATION_PIECES; PIECES.lamp = LAMP_PIECES;
/** The wheel of a generator, which turns while it is used. */
const WHEEL = merge([[drum(0.4, 0.07, 0, 0, 0, 16, 'x'), DARK], [drum(0.31, 0.08, 0, 0, 0, 16, 'x'), RED], [drum(0.07, 0.12, 0, 0, 0, 8, 'x'), CREAM], ...[0, 1, 2, 3].map(i => { const g = new THREE.BoxGeometry(0.095, 0.6, 0.05); g.rotateX(i * Math.PI / 4); return [g, CREAM]; })]);
const PUFF = new THREE.IcosahedronGeometry(0.15, 0), SMOKE = new THREE.MeshLambertMaterial({ color: '#77736f', transparent: true, opacity: 0.45, depthWrite: false, flatShading: true }), PUFFS = 5, LUMPS = 8;
/** Where a wire goes to on a machine, before it is turned: the machines are in halls.js. */
const ON = { saw: [0.06, 1.68, -0.62], 'packing bench': [0.06, 2.07, 0], 'parts machine': [0.06, 2.33, 0.38], steelworks: [0.62, 1.64, -0.12], 'electric furnace': [0.06, 2.16, -0.57], 'electric crafter': [0.06, 1.86, 0.1], refinery: [0.46, 1.68, -0.42], tower: [0, 2.9, 0], 'powder mill': [0.62, 1.79, 0.12] }, FOOT = merge(knob(0, 0, 0));
const joined = new Map();
/** The shapes of what is there, or of what is still missing. */
function shape(kind, have, real) {
  const all = PIECES[kind], key = kind + real + Object.keys(all).map(k => have[k] ?? 0).join(); if (joined.has(key)) return joined.get(key);
  const whole = Object.keys(all).every(k => (have[k] ?? 0) >= all[k].length), list = Object.entries(all).flatMap(([k, pieces]) => pieces.filter((p, i) => (have[k] ?? 0) > i === real && !(whole && p.moves)).flat()), g = list.length ? merge(list) : null; joined.set(key, g); return g;
}
export function ghostPower(kind) {
  const object = new THREE.Group(), m = new THREE.Mesh(shape(kind, {}, false), GHOST); object.add(m); return { object, allowed: yes => { m.material = yes ? GHOST : BLOCKED; } };
}
const at = (o, x, z) => ({ x: o.x + Math.cos(o.turn) * x + Math.sin(o.turn) * z, z: o.z - Math.sin(o.turn) * x + Math.cos(o.turn) * z });
const own = (o, p) => { const dx = p.x - o.x, dz = p.z - o.z; return { x: dx * Math.cos(o.turn) - dz * Math.sin(o.turn), z: dx * Math.sin(o.turn) + dz * Math.cos(o.turn) }; };
const apart = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** The middles of the foundations under one. */
const tilesOf = o => (KINDS[o.kind].tiles ?? [[0, 0]]).map(([a, b]) => { const p = at(o, a, b); return [Math.round(p.x), Math.round(p.z)]; });
/** Where wires go to on one: a pump is so big that it isn't its middle. */
const plug = o => o.plan?.big ? at(o, o.plan.big.plug[0], o.plan.big.plug[2]) : o;

/** Whether something round would stand in one. A generator keeps to its foundation, so that a wall can stand on the edge. */
function clash(kind, o, p, r) { const q = own(o, p); const { big } = KINDS[kind]; if (big) return Math.max(Math.abs(q.x) - big.half[0], Math.abs(q.z) - big.half[1]) < Math.min(r, 0.6) * 0.8 - 0.01; return KINDS[kind].post ? Math.hypot(q.x, q.z) < r + 0.16 : Math.hypot(Math.max(0, Math.abs(q.x) - 0.88), Math.max(0, Math.abs(q.z) - 0.55)) < Math.max(0.02, r - 0.02); }
/** A wire whose ends can be moved: a thin tube of four sides. */
function strand(material) {
  const g = new THREE.BufferGeometry(), index = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RINGS + 1) * 12), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((RINGS + 1) * 12), 3));
  for (let i = 0; i < RINGS; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; index.push(a, b, a + 4, b, b + 4, a + 4); } g.setIndex(index);
  const m = new THREE.Mesh(g, material); m.castShadow = material === WIRE || material === CABLE; return m;
}
/** Hangs it between two points. */
function hang(mesh, a, b, wide = THIN) {
  const p = mesh.geometry.attributes.position, n = mesh.geometry.attributes.normal, dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, flat = Math.hypot(dx, dz) || 1, sx = dz / flat, sz = -dx / flat, down = SAG * flat;
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS, x = a.x + dx * t, y = a.y + dy * t - down * 4 * t * (1 - t), z = a.z + dz * t;
    [[sx, 0, sz], [0, 1, 0], [-sx, 0, -sz], [0, -1, 0]].forEach(([u, v, w], k) => { p.setXYZ(i * 4 + k, x + u * wide, y + v * wide, z + w * wide); n.setXYZ(i * 4 + k, u, v, w); });
  }
  p.needsUpdate = n.needsUpdate = true; mesh.geometry.computeBoundingSphere();
}

/** An oil pump from before it was 6 by 6 metres: the barrels and the tank stay where they were. was: where its middle was, for the wires and hoses that were saved with it. */
const smaller = s => s.kind !== 'pump' || s.six ? s : { ...s, ...(p => ({ x: Math.round(p.x), z: Math.round(p.z) }))(at({ turn: 0, ...s }, 2, 0)), was: { x: s.x, z: s.z } };

export class Power {
  /** list: generators and poles. wires: { a, b, kind, mesh }, each from one of those or a machine to another, kind: 'wire' or 'cable'. halls: where the machines are. from: what a wire was begun at. drop(kind, place): puts a wire on the ground whose end is gone. */
  constructor(scene, saved, { calm, houses, halls, items, drop, tower }) { Object.assign(this, { scene, calm, houses, halls, items, drop, tower, list: [], wires: [], from: null, wait: 0, nets: null }); this.own = own; this.trial = strand(GOOD); this.trial.visible = false; this.trial.frustumCulled = false; scene.add(this.trial); this.lamps = new Lamps(this); scene.onBeforeRender = (r, s, camera) => this.lamps.show(camera); this.reset(saved); }
  reset(saved) {
    for (const o of this.list) this.scene.remove(o.group); for (const w of this.wires) this.unhang(w); this.list = (saved?.list ?? []).map(s => this.make(smaller(s))); this.wires = []; this.from = null; this.settle();
    const find = ([x, z]) => [...this.list, ...this.machines()].find(o => apart(o, { x, z }) < 0.1 || o.was && apart(o.was, { x, z }) < 0.1); for (const [p, q, kind] of saved?.wires ?? []) { const a = find(p), b = find(q); if (a && b) this.join(a, b, kind === 'cable' || this.poled(a, b) ? 'cable' : 'wire'); }      // in older games there were wires on poles: those are cables now
  }
  save() { return { list: this.list.map(({ kind, x, z, turn, have, fuel, oil, paid, set, lit, off }) => ({ kind, x, z, turn, have: { ...have }, ...(fuel && { fuel }), ...(oil && { oil }), ...(paid && { paid }), ...(set && { set }), ...(lit && { lit }), ...(off && { off }), ...(KINDS[kind].pumps && { six: true }) })), wires: this.wires.map(w => [[w.a.x, w.a.z], [w.b.x, w.b.z], ...(w.kind === 'cable' ? ['cable'] : [])]) }; }
  /** have: what was brought so far. fuel: how much coal is in it. set: a number that it shares with the foundation it was placed with. size: how much it is running, spin: how far its wheel turned.
   *  For a pump: oil: how much is in its tank, in tens of litres, paid: for how much more the last coal lasts, filling: the barrel under its pipe. */
  make({ kind, x, z, turn = 0, have = {}, fuel = 0, oil = 0, paid = 0, set, was, lit = false, off = false }) {
    const o = { kind, plan: KINDS[kind], x, z, turn, have: { ...have }, fuel, set, was, size: 0, spin: 0, used: 0, lit, off, bright: 0, share: 0, ...(KINDS[kind].pumps && { oil, paid, rise: 0, pour: 0, look: 0, filling: null, aim: null }), group: new THREE.Group() }; o.group.position.set(x, groundAt(x, z), z); o.group.rotation.y = turn; this.dress(o); this.scene.add(o.group); return o;
  }
  dress(o) {
    dropStation(o); o.group.clear(); o.wheel = o.puffs = o.lumps = o.level = o.rig = o.shine = null;
    for (const real of [true, false]) { const g = shape(o.kind, o.have, real); if (!g) continue; const m = new THREE.Mesh(real && o.plan.serves && this.done(o) ? shape(o.kind, { ...o.have, hose: 0 }, true) : g, real ? SOLID : GHOST); m.castShadow = m.receiveShadow = real; o.group.add(m); }
    if (this.done(o) && o.plan.pumps) return dressPump(o); if (this.done(o) && o.plan.serves) return dressStation(o); if (this.done(o) && o.plan.light) return dressLamp(o); if (!this.done(o) || !o.plan.burns) return;
    o.wheel = new THREE.Mesh(WHEEL, SOLID); o.wheel.position.set(0.84, 0.6, 0); o.wheel.castShadow = true; o.puffs = new THREE.Group(); for (let i = 0; i < PUFFS; i++) o.puffs.add(new THREE.Mesh(PUFF, SMOKE)); o.puffs.visible = false;
    if (o.plan.liquid) { o.level = new THREE.Mesh(LEVEL, SOLID); o.level.position.set(-0.12, 1.08, 0); o.group.add(o.wheel, o.puffs, o.level); return this.fill(o); }
    o.lumps = new THREE.Group(); for (let i = 0; i < LUMPS; i++) { const m = handItem(o.plan.burns); m.position.set(-0.18 + (i % 3 - 1) * 0.15, 1.2 + Math.floor(i / 6) * 0.1, (Math.floor(i / 3) % 2 - 0.5) * 0.2); if (i > 5) m.position.x += 0.07; m.rotation.y = i * 1.7; o.lumps.add(m); }
    o.group.add(o.wheel, o.puffs, o.lumps); this.fill(o);
  }
  fill(o) { if (o.level) { o.level.visible = o.fuel > 0; o.level.scale.y = Math.max(0.03, o.fuel / o.plan.most); } o.lumps?.children.forEach((m, i) => { m.visible = o.fuel > i * o.plan.most / LUMPS; }); }

  // ---------- building ----------
  nameOf(o) { return this.list.includes(o) ? o.plan.name.toLowerCase() : o.plan.machines[0].name; }
  done(o) { return Object.entries(o.plan.cost).every(([k, n]) => (o.have[k] ?? 0) >= n); }
  founded(o) { return !o.plan.base || founded(this.houses, tilesOf(o)); }
  takes(o, kind) { return this.done(o) ? kind === o.plan.burns && o.fuel < o.plan.most : kind in o.plan.cost && (o.have[kind] ?? 0) < o.plan.cost[kind] && this.founded(o); }
  /** For how many things what is in a generator is enough. */
  lasts(o) { return Math.floor(o.fuel / (o.plan.each ?? 1) + 1e-6); }
  // ---------- the gas station ----------
  /** Which part of it is meant by a place next to it: the number of a hose, or 0 for the tank. */
  partOf(o, pos) { return partAt(own(o, pos)); }
  /** Where hose n of a pump leaves it, or with tap the one on side s of the tank: { x, y, z, dx, dz }. */
  spout(o, n, tap) { const p = tap ? tapOf(n) : spoutAt(n); return { ...at(o, p.x, p.z), y: o.group.position.y + p.y, dx: Math.cos(o.turn) * p.dx, dz: -Math.sin(o.turn) * p.dx }; }
  /** The middle of its tank, on the ground. */
  depotAt(o) { return at(o, 0, STATION_PLUG[2] + 2.1); }
  /** Where a wire goes to on something, seen from above. */
  ground(o) { return plug(o); }
  under(p) { return this.list.some(o => { if (!o.plan.serves || !this.done(o)) return false; return covered(own(o, p)); }); }
  /** Pours litres from a canister into one that runs on fuel: gives how many went in. */
  pourIn(o, n) { const m = Math.max(0, Math.min(n, o.plan.most - o.fuel)); o.fuel += m; this.fill(o); return m; }
  /** Fills it from a barrel, ten litres at a time: gives what the barrel is then, or null when no more fits. */
  refuel(o, barrel) { const { n } = inBarrel(barrel), m = Math.min(n, Math.floor((o.plan.most - o.fuel) / LITRES)); if (m < 1) return null; o.fuel += m * LITRES; this.fill(o); return barrelOf('fuel', n - m); }
  tankText(o) { return o.plan.serves ? stationText(o) : `Fuel: ${o.fuel} of ${o.plan.most} L`; }
  add(o, kind) { if (this.done(o)) { o.fuel++; this.fill(o); return; } o.have[kind] = (o.have[kind] ?? 0) + 1; this.dress(o); this.settle(); this.nets = null; }
  left(o) {
    const { name, cost, burns, most } = o.plan; if (!this.founded(o)) return `${name}: finish the stone ${o.plan.tiles ? 'foundations' : 'foundation'} under it first`;
    if (!this.done(o)) return `${name}: ${Object.entries(cost).map(([k, n]) => `${o.have[k] ?? 0} of ${n} ${n === 1 && k === 'wire' ? 'copper wire' : n > 1 && k === 'beam' ? 'frame beams' : WORDS[k]}`).join(', ')}`;
    if (o.plan.pumps) return pumpText(o, this); if (o.plan.serves) return `Gas station: ${stationText(o)}${this.ends(o).length ? `. ${this.lamps.text(o)}` : ''}`; const wired = this.ends(o).length, runs = this.machinesOf(o).length, lamps = this.net(o)?.lamps ?? 0; if (o.plan.light) return this.lamps.text(o); if (!burns) return wired ? `${name}, ${wired} ${wired === 1 ? 'cable' : 'cables'}` : `${name}. Click it with a cable in your hand`;
    return `${name}: ${o.fuel} of ${most} ${o.plan.liquid ? `L${this.lasts(o) ? `, enough for ${this.lasts(o)} ${this.lasts(o) === 1 ? 'thing' : 'things'}` : ''}` : burns}. ${runs || lamps ? `It powers ${[runs && `${runs} ${runs === 1 ? 'machine' : 'machines'}`, lamps && `${lamps} ${this.net(o).roofs ? lamps === 1 ? 'light' : 'lights' : lamps === 1 ? 'light pole' : 'light poles'} (${o.plan.liquid ? `${lamps * o.plan.each} L` : `${lamps} coal`} a night)`].filter(Boolean).join(' and ')}` : 'Connect it with wire, or with cables over poles'}`;
  }
  /** Takes it away and gives what it was made of. Its wires come down by themselves, see sweep. */
  remove(o) { dropStation(o); this.scene.remove(o.group); this.list.splice(this.list.indexOf(o), 1); if (this.from === o) this.from = null; this.settle(); this.sweep(); return { ...o.have, ...(o.fuel && o.plan.burns && !o.plan.liquid && { [o.plan.burns]: o.fuel }) }; }
  settle() { setPlaced('power', this.list.filter(o => Object.values(o.have).some(Boolean)).flatMap(o => o.plan.big ? o.plan.big.solid.map(([a, b, r]) => ({ ...at(o, a, b), r, top: TALL })) : o.plan.burns ? [-0.5, 0, 0.5].map(d => ({ ...at(o, d, 0), r: 0.42, top: TALL })) : [{ x: o.x, z: o.z, r: 0.13, top: TALL, pole: true }])); this.nets = null; }
  lay(kind, x, z, turn, set) { const n = KINDS[kind].base ? layBases(this.houses, tilesOf({ kind, x, z, turn }), set) : 0; this.list.push(this.make({ kind, x, z, turn, set: n ? set : undefined })); this.settle(); }
  /** What stands on a foundation, or undefined. */
  on(p) { return this.list.find(o => o.plan.base && tilesOf(o).some(([x, z]) => Math.abs(x - p.x) < 1 && Math.abs(z - p.z) < 1)); }
  /** Why a place has to stay free, or null: all around an oil pump and in a gas station. */
  area(x, z, more = 0) { return this.list.find(o => { const { big } = o.plan; if (!big) return false; const q = own(o, { x, z }); return Math.abs(q.x) < big.half[0] - 0.01 + more && Math.abs(q.z) < big.half[1] - 0.01 + more; })?.plan.big.room ?? null; }
  keep({ x, z, hw, hl }) { const w = Math.max(0, hw - 0.1), l = Math.max(0, hl - 0.1), n = Math.max(1, Math.ceil(w * 2)), m = Math.max(1, Math.ceil(l * 2)); for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const no = this.area(x + (i / n * 2 - 1) * w, z + (j / m * 2 - 1) * l); if (no) return no; } return null; }
  blockers(x, z, turn, things, kind = 'generator') { return [...this.around(kind, x, z, turn).filter(o => !(o.house && o.top < 0.5)), ...things.map(o => ({ x: o.x, z: o.z, r: 0.12 }))].filter(o => clash(kind, { x, z, turn }, o, o.r)); }
  check(kind, x, z, turn, things) {
    // A pole stands on a corner of the grid, so up to four tiles meet there. Outside at the corner of a house it is not under the roof, and the ends of the walls are no trouble.
    const tile = v => Math.floor(v / 2) * 2 + 1, around = [-0.1, 0.1].flatMap(a => [-0.1, 0.1].map(b => [tile(x + a), tile(z + b)])), corner = KINDS[kind].post && !(x % 2) && !(z % 2);
    if (KINDS[kind].post && around.every(([a, b]) => [1 / 3, 2 / 3, 1, 2, 3].some(l => this.houses.has('floor', a, b, l) || this.houses.has('roof', a, b, l)))) return 'There is a roof or a floor above';
    if (KINDS[kind].tiles) {
      const all = tilesOf({ kind, x, z, turn }), has = (type, l) => all.some(([a, b]) => this.houses.has(type, a, b, l)); if ([1 / 3, 2 / 3, 1, 2, 3].some(l => has('floor', l) || has('roof', l))) return 'It needs the open sky above it';
      if (this.houses.list.some(p => !p.level && !['base', 'stairs'].includes(p.type) && clash(kind, { x, z, turn }, p, 0))) return 'A wall is in the way'; const no = all.reduce((no, [a, b]) => no ?? (this.area(a, b) || this.halls.why(a, b)), null); if (no) return no;
    }
    if (KINDS[kind].base) { const no = noBase(this.houses, tilesOf({ kind, x, z, turn }), things); if (no) return no; } return this.around(kind, x, z, turn).some(o => !(o.house && (o.top < 0.5 || corner || KINDS[kind].big)) && clash(kind, { x, z, turn }, o, o.pole && KINDS[kind].big ? 0 : o.r)) || things.some(o => clash(kind, { x, z, turn }, o, 0.1)) ? 'Something is in the way' : null;
  }
  /** What stands near a place for one. */
  around(kind, x, z, turn) { return KINDS[kind].tiles ? [...new Set([-4, 0, 4].flatMap(a => (KINDS[kind].serves ? [-8, -4, 0, 4, 8] : [0]).flatMap(b => { const p = at({ x, z, turn }, a, b); return obstaclesNear(p.x, p.z); })))] : obstaclesNear(x, z); }
  points(o) { if (o.plan.big) return o.plan.big.points.map(([x, y, z]) => ({ ...at(o, x, z), y: o.group.position.y + y })); return (o.plan.burns ? [0.3, 0.8, 1.3] : [0.5, 1, 1.5, 2, 2.6]).map(y => ({ x: o.x, z: o.z, y: o.group.position.y + y })); }
  reach(pos) { return this.list.filter(o => o.plan.big ? o.plan.big.to(own(o, pos)) < (o.plan.serves ? 2.2 : 1.5) : apart(o, pos) < (o.plan.burns ? 2.4 : 2)); }
  clearings() { return this.list.filter(o => o.plan.base).map(o => ({ x: o.x, z: o.z, wide: o.plan.serves ? 10 : o.plan.pumps ? 4.2 : 1.9 })); }

  // ---------- wires ----------
  /** Machines, and the socket of the monument. */
  machines() { return [...this.halls.list.filter(h => h.plan.unit && this.halls.done(h)), ...(this.tower?.list ?? []).filter(t => t.stage > 1).map(t => t.socket)]; }
  /** What a wire can go to, close to a place. */
  posts(pos) { return [...this.list.filter(o => this.done(o) && (o.plan.big ? o.plan.big.to(own(o, pos)) < 1.7 : apart(o, pos) < (o.plan.burns ? 3 : 2.8))), ...this.machines().filter(h => apart(h, pos) < 3.6)]; }
  postPoints(o) { return this.list.includes(o) ? this.points(o) : [0.5, 1.1, 1.7].flatMap(y => [-0.5, 0.06, 0.6].map(x => ({ ...at(o, x, 0), y: o.group.position.y + y }))); }
  ends(o) { return this.wires.filter(w => w.a === o || w.b === o); }
  between(a, b) { return this.wires.find(w => w.a === a && w.b === b || w.a === b && w.b === a) ?? null; }
  /** Where a wire that goes to a place is fixed: on the side of a pole that is closer. */
  knob(o, to) {
    const y = o.group.position.y; if (o.plan.burns) return { ...at(o, 0.5, 0), y: y + 1.645 + KNOB }; if (o.plan.big) return { ...at(o, o.plan.big.plug[0], o.plan.big.plug[2]), y: y + o.plan.big.plug[1] }; if (o.plan.post) { const s = own(o, to).x < 0 ? -1 : 1; return { ...at(o, s * 0.42, 0.1), y: y + 3.02 + KNOB }; }
    const [px, py, pz] = ON[o.plan.unit] ?? [0, 1.7, 0]; return { ...at(o, px, pz), y: y + py + KNOB };
  }
  poled(...ends) { return ends.some(o => o?.plan.post); }
  /** Why it can't go from one to another, or null. cable: whether there is a cable for it, and not only wire. */
  why(a, b, cable) { const d = apart(plug(a), plug(b)); return this.poled(a, b) && !cable ? ONLY : d > REACH ? `Too far, ${d.toFixed(0)} m. It reaches ${REACH} m` : null; }
  join(a, b, kind = 'wire') { const w = { a, b, kind, mesh: strand(kind === 'cable' ? CABLE : WIRE), knobs: [] }; for (const o of [a, b]) if (!this.list.includes(o)) { const m = new THREE.Mesh(FOOT, SOLID); w.knobs.push([m, o]); this.scene.add(m); } this.wires.push(w); this.scene.add(w.mesh); this.stretch(w); this.nets = null; }
  stretch(w) { const p = this.knob(w.a, w.b), q = this.knob(w.b, w.a), key = [p, q].flatMap(o => [o.x, o.y, o.z]).join(); if (w.key === key) return; w.key = key; hang(w.mesh, p, q, w.kind === 'cable' ? THICK : THIN); for (const [m, o] of w.knobs) { const k = o === w.a ? p : q; m.position.set(k.x, k.y - KNOB, k.z); } }
  unhang(w) { this.scene.remove(w.mesh, ...w.knobs.map(k => k[0])); w.mesh.geometry.dispose(); }
  part(w) { this.unhang(w); this.wires.splice(this.wires.indexOf(w), 1); this.nets = null; }
  /** The wire that the middle of the view is on, close to the player, and where on it: { wire, x, y, z }, or null. off(point): how far the look passes from a point. */
  aimed(pos, off) {
    let best = null, least = 0.15;
    for (const wire of this.wires) {
      const p = this.knob(wire.a, wire.b), q = this.knob(wire.b, wire.a), long = Math.hypot(q.x - p.x, q.z - p.z); if (Math.min(apart(p, pos), apart(q, pos)) > long + ARM) continue;
      for (let i = 1; i < 60; i++) { const t = i / 60, at = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t - SAG * long * 4 * t * (1 - t), z: p.z + (q.z - p.z) * t }; if (apart(at, pos) > ARM) continue; const d = off(at); if (d < least) { least = d; best = { wire, ...at }; } }
    }
    return best;
  }
  /** Wires whose end is gone fall down, the others follow when what they are on was lifted. */
  sweep() {
    const there = new Set([...this.list.filter(o => this.done(o)), ...this.machines()]); if (this.from && !there.has(this.from)) this.from = null;
    for (const w of [...this.wires]) if (there.has(w.a) && there.has(w.b)) this.stretch(w); else { this.part(w); const o = there.has(w.a) ? w.b : w.a; this.drop(w.kind, o); }
  }
  /** The wire that is being laid, from where it was begun to a place. */
  show(to, ok) { this.trial.visible = !!this.from && !!to; if (!this.trial.visible) return; this.trial.material = ok ? GOOD : BAD; hang(this.trial, this.knob(this.from, to), to); }

  // ---------- who is connected to what ----------
  /** All that hangs together with something, as { gens, machines }. */
  net(o) {
    if (!this.nets) { this.nets = new Map(); const next = new Map(); for (const { a, b } of this.wires) for (const [p, q] of [[a, b], [b, a]]) next.has(p) ? next.get(p).push(q) : next.set(p, [q]);
      for (const from of next.keys()) if (!this.nets.has(from)) { const all = [from], net = { gens: [], machines: [], lamps: 0, roofs: 0 }; this.nets.set(from, net); for (let i = 0; i < all.length; i++) for (const n of next.get(all[i])) if (!this.nets.has(n)) { this.nets.set(n, net); all.push(n); } for (const n of all) if (!this.list.includes(n) || n.plan.pumps) net.machines.push(n); else if (n.plan.burns) net.gens.push(n); else if (n.plan.light && !n.off) { net.lamps++; if (n.plan.serves) net.roofs++; } } }
    return this.nets.get(o) ?? null;
  }
  machinesOf(o) { return this.net(o)?.machines ?? []; }
  gensOf(h) { return this.net(h)?.gens ?? []; }
  fuelFor(h) { return this.gensOf(h).reduce((n, o) => n + this.lasts(o), 0); }
  /** Why a machine has no power for so many things, or null. */
  lacks(h, n = 1) { const gens = this.gensOf(h); return !gens.length ? 'it needs a wire or cable from a generator' : this.fuelFor(h) >= n ? null : `the generator needs ${this.fuelFor(h) ? `${gens[0].plan.liquid ? `${n * gens[0].plan.each} L of ` : `${n} `}${gens[0].plan.burns} for this` : [...new Set(gens.map(o => o.plan.burns))].join(' or ')}`; }
  /** Burns coal or fuel for so many things, from the fullest generator first. */
  burn(h, n) { for (; n > 0; n--) { const o = this.gensOf(h).reduce((a, b) => this.lasts(b) > this.lasts(a) ? b : a); o.fuel -= o.plan.each ?? 1; this.fill(o); } }
  /** Lets the wheels turn while a machine is at work. */
  use(h) { for (const o of this.gensOf(h)) o.used = 0.3; }

  /** A crate with coal beside a generator, also one on a pallet, or null. For one that runs on fuel: a barrel. */
  crate(o) { return this.items.loose.find(it => { if (Math.abs(it.x - o.x) > 2.6 || Math.abs(it.z - o.z) > 2.6 || it.y > 3) return false; const c = o.plan.liquid ? inBarrel(it.kind) : inCrate(it.kind); if (c?.kind !== o.plan.burns || !c.n) return false; const p = own(o, it); return Math.abs(p.x) < 1.9 && Math.abs(p.z) < 1.9 && !this.halls.feeds(it); }) ?? null; }
  update(dt, time, pos, far) {
    if ((this.wait -= dt) <= 0) {
      this.wait = EVERY; this.sweep();
      for (const o of this.list) if (o.plan.burns && this.done(o) && o.fuel < o.plan.most) { const it = this.crate(o); if (it && o.plan.liquid) { const now = this.refuel(o, barrelOf('fuel', 1)); if (now) { it.kind = barrelOf('fuel', inBarrel(it.kind).n - 1); this.items.stale = true; } } else if (it) { it.kind = unpacked(it.kind); this.items.stale = true; o.fuel++; this.fill(o); } }
    }
    this.lamps.update(dt, pos, far);
    for (const w of this.wires) w.mesh.visible = Math.min(apart(w.a, pos), apart(w.b, pos)) < far;
    const pace = this.calm ? 0.35 : 1; for (const o of this.list) if (o.rig) { o.group.visible = apart(o, pos) < far + 6; runPump(o, dt, this, this.calm); } else if (o.screens && apart(o, pos) < far) runStation(o, n => !!this.busy?.(o, n));
    for (const o of this.list) {
      if (o.rig) continue; o.group.visible = apart(o, pos) < far; if (!o.wheel) continue; o.used -= dt; o.size += ((o.used > 0 ? 1 : 0) - o.size) * (1 - Math.exp(-2.5 * dt)); o.puffs.visible = o.size > 0.03; if (!o.group.visible || !o.puffs.visible) continue;
      o.spin += dt * o.size * 9 * pace; o.wheel.rotation.x = o.spin;
      o.puffs.children.forEach((m, i) => { const u = (time * pace * 0.22 + i / PUFFS) % 1; m.position.set(-0.7 + Math.sin(i * 5 + u * 2) * 0.08 - u * 0.3, 2.08 + u * 1.6, Math.cos(i * 3 + u * 2) * 0.1); m.scale.setScalar(o.size * (0.3 + u * 1.1) * Math.min(1, (1 - u) * 4)); m.rotation.y = u * 2 + i; });
    }
  }
}
